import { Reserva } from '../models/reserva.js';
import { Consumo } from '../models/consumo.js';
import * as consumoRepository from '../repositories/consumoRepository.js';
import * as hospedeRepository from '../repositories/hospedeRepository.js';
import * as quartoRepository from '../repositories/quartoRepository.js';
import * as reservaRepository from '../repositories/reservaRepository.js';
import * as servicoRepository from '../repositories/servicoRepository.js';

export async function listar() {
  return await reservaRepository.listar();
}

export async function buscarPorId(id) {
  const numero = validarId(id);
  const reserva = await reservaRepository.buscarPorId(numero);
  return exigirReserva(reserva);
}

function validarId(id) {
  const numero = Number(id);

  if (!/^\d+$/.test(id) || !Number.isInteger(numero) || numero < 1) {
    const erro = new Error('O ID da reserva deve ser um inteiro positivo.');
    erro.status = 400;
    throw erro;
  }

  if (numero > 2147483647) {
    const erro = new Error('Reserva não encontrada.');
    erro.status = 404;
    throw erro;
  }

  return numero;
}

function exigirReserva(reserva) {
  if (!reserva) {
    const erro = new Error('Reserva não encontrada.');
    erro.status = 404;
    throw erro;
  }
  return reserva;
}

async function buscarReservaBloqueada(id, cliente) {
  const numero = validarId(id);
  const reserva = await reservaRepository.buscarParaAlterar(numero, cliente);
  return exigirReserva(reserva);
}

export async function criar(dadosReserva) {
  if (!dadosReserva || typeof dadosReserva !== 'object' || Array.isArray(dadosReserva)) {
    const erro = new Error('Informe os dados da reserva.');
    erro.status = 400;
    throw erro;
  }

  const reserva = new Reserva(dadosReserva);
  const quantidadeNoites = reserva.validar();
  reserva.status = 'confirmada';

  const quarto = await validarQuartoEHospede(reserva, null);
  reserva.calcularValorTotal(quarto.diaria, quantidadeNoites);
  return await reservaRepository.criar(reserva);
}

export async function atualizar(id, dadosReserva) {
  return await reservaRepository.emTransacao(async (cliente) => {
    const reservaAtual = await buscarReservaBloqueada(id, cliente);

    if (!dadosReserva || typeof dadosReserva !== 'object' || Array.isArray(dadosReserva)) {
      const erro = new Error('Informe os dados da reserva.');
      erro.status = 400;
      throw erro;
    }

    const reserva = new Reserva(reservaAtual);
    aplicarAlteracoes(reserva, dadosReserva);
    const quantidadeNoites = reserva.validar();
    reserva.status = reservaAtual.status;
    reserva.valorTotal = reservaAtual.valorTotal;

    const mudouQuarto = reserva.quartoId !== reservaAtual.quartoId;
    if (mudouQuarto && reserva.status === 'hospedado') {
      const erro = new Error('Não é possível trocar o quarto de uma reserva hospedada.');
      erro.status = 409;
      throw erro;
    }

    const quarto = await validarQuartoEHospede(reserva, reservaAtual.id, cliente);
    const mudouPeriodo = reserva.entrada !== reservaAtual.entrada || reserva.saida !== reservaAtual.saida;
    if (mudouQuarto || mudouPeriodo) {
      reserva.calcularValorTotal(quarto.diaria, quantidadeNoites);
      if (reserva.status === 'finalizada') {
        const valorConsumos = await calcularValorConsumos(reservaAtual.id, cliente);
        reserva.definirValorTotal(reserva.valorTotal + valorConsumos);
      }
    }

    return await reservaRepository.atualizar(reservaAtual.id, reserva, cliente);
  });
}

function aplicarAlteracoes(reserva, dadosReserva) {
  if (dadosReserva.hospedeId !== undefined) {
    reserva.hospedeId = dadosReserva.hospedeId;
  }
  if (dadosReserva.quartoId !== undefined) {
    reserva.quartoId = dadosReserva.quartoId;
  }
  if (dadosReserva.entrada !== undefined) {
    reserva.entrada = dadosReserva.entrada;
  }
  if (dadosReserva.saida !== undefined) {
    reserva.saida = dadosReserva.saida;
  }
  if (dadosReserva.qtdHospedes !== undefined) {
    reserva.qtdHospedes = dadosReserva.qtdHospedes;
  }
  if (dadosReserva.status !== undefined) {
    reserva.status = dadosReserva.status;
  }
}

export async function excluir(id) {
  await reservaRepository.emTransacao(async (cliente) => {
    const reserva = await buscarReservaBloqueada(id, cliente);
    const consumos = await consumoRepository.buscarPorReserva(reserva.id, cliente);
    if (consumos.length > 0) {
      const erro = new Error('A reserva possui consumos vinculados.');
      erro.status = 409;
      throw erro;
    }

    await reservaRepository.excluir(reserva.id, cliente);
    if (reserva.status === 'hospedado') {
      await quartoRepository.alterarStatus(reserva.quartoId, 'disponivel', cliente);
    }
  });
}

export async function fazerCheckin(id) {
  return await reservaRepository.emTransacao(async (cliente) => {
    const reserva = await buscarReservaBloqueada(id, cliente);
    if (dataAtual() < reserva.entrada) {
      const erro = new Error('O check-in só pode ser realizado a partir da data de entrada.');
      erro.status = 409;
      throw erro;
    }

    if (reserva.status === 'hospedado') {
      return reserva;
    }
    if (reserva.status !== 'confirmada') {
      const erro = new Error('O check-in exige uma reserva confirmada.');
      erro.status = 409;
      throw erro;
    }

    const quarto = await quartoRepository.buscarParaAlterar(reserva.quartoId, cliente);
    if (quarto.status === 'manutencao') {
      const erro = new Error('O quarto está em manutenção.');
      erro.status = 409;
      throw erro;
    }
    if (quarto.status === 'ocupado') {
      const erro = new Error('O quarto já está ocupado.');
      erro.status = 409;
      throw erro;
    }

    const reservaHospedada = await reservaRepository.alterarStatus(reserva.id, 'hospedado', cliente);
    await quartoRepository.alterarStatus(reserva.quartoId, 'ocupado', cliente);
    return reservaHospedada;
  });
}

export async function fazerCheckout(id) {
  return await reservaRepository.emTransacao(async (cliente) => {
    const reservaAtual = await buscarReservaBloqueada(id, cliente);
    if (reservaAtual.status === 'finalizada') {
      return reservaAtual;
    }
    if (reservaAtual.status !== 'hospedado') {
      const erro = new Error('O check-out exige uma reserva hospedada.');
      erro.status = 409;
      throw erro;
    }

    const valorConsumos = await calcularValorConsumos(reservaAtual.id, cliente);
    const reserva = new Reserva(reservaAtual);
    reserva.definirValorTotal(reservaAtual.valorTotal + valorConsumos);

    const reservaFinalizada = await reservaRepository.finalizar(reservaAtual.id, reserva.valorTotal, cliente);
    await quartoRepository.alterarStatus(reservaAtual.quartoId, 'disponivel', cliente);
    return reservaFinalizada;
  });
}

export async function registrarConsumo(id, dadosConsumo) {
  return await reservaRepository.emTransacao(async (cliente) => {
    const reservaAtual = await buscarReservaBloqueada(id, cliente);
    if (reservaAtual.status === 'finalizada' || reservaAtual.status === 'cancelada') {
      const erro = new Error('A reserva finalizada ou cancelada não aceita consumos.');
      erro.status = 409;
      throw erro;
    }
    if (!dadosConsumo || typeof dadosConsumo !== 'object' || Array.isArray(dadosConsumo)) {
      const erro = new Error('Informe os dados do consumo.');
      erro.status = 400;
      throw erro;
    }

    const consumo = new Consumo(dadosConsumo);
    consumo.validar();
    const servico = await servicoRepository.buscarPorId(consumo.servicoId, cliente);
    if (!servico) {
      const erro = new Error('Serviço não encontrado.');
      erro.status = 400;
      throw erro;
    }

    const valorConsumos = await calcularValorConsumos(reservaAtual.id, cliente);
    const reserva = new Reserva(reservaAtual);
    reserva.definirValorTotal(reservaAtual.valorTotal + valorConsumos + consumo.quantidade * servico.preco);

    consumo.reservaId = reservaAtual.id;
    consumo.precoUnitario = servico.preco;
    consumo.consumidoEm = dataAtual();
    return await consumoRepository.criar(consumo, cliente);
  });
}

export async function cancelar(id) {
  return await reservaRepository.emTransacao(async (cliente) => {
    const reserva = await buscarReservaBloqueada(id, cliente);
    if (reserva.status === 'cancelada') {
      return reserva;
    }

    const reservaCancelada = await reservaRepository.alterarStatus(reserva.id, 'cancelada', cliente);
    if (reserva.status === 'hospedado') {
      await quartoRepository.alterarStatus(reserva.quartoId, 'disponivel', cliente);
    }
    return reservaCancelada;
  });
}

async function calcularValorConsumos(reservaId, cliente) {
  const consumos = await consumoRepository.buscarPorReserva(reservaId, cliente);
  let valorConsumos = 0;
  for (const consumo of consumos) {
    valorConsumos += consumo.quantidade * consumo.precoUnitario;
  }
  return valorConsumos;
}

function dataAtual() {
  const formato = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
  return formato.format(new Date());
}

async function validarQuartoEHospede(reserva, reservaId, cliente) {
  const hospede = await hospedeRepository.buscarPorId(reserva.hospedeId, cliente);
  if (!hospede) {
    const erro = new Error('Hóspede não encontrado.');
    erro.status = 400;
    throw erro;
  }

  const quarto = await quartoRepository.buscarPorId(reserva.quartoId, cliente);
  if (!quarto) {
    const erro = new Error('Quarto não encontrado.');
    erro.status = 400;
    throw erro;
  }

  if (reserva.qtdHospedes > quarto.capacidade) {
    const erro = new Error('A quantidade de hóspedes ultrapassa a capacidade do quarto.');
    erro.status = 400;
    throw erro;
  }

  if (reserva.status === 'cancelada') {
    return quarto;
  }

  if (quarto.status === 'manutencao') {
    const erro = new Error('O quarto está em manutenção.');
    erro.status = 409;
    throw erro;
  }

  const sobreposicao = await reservaRepository.verificarSobreposicao(reserva, reservaId, cliente);
  if (sobreposicao) {
    const erro = new Error('Já existe uma reserva para esse quarto no período informado.');
    erro.status = 409;
    throw erro;
  }

  return quarto;
}
