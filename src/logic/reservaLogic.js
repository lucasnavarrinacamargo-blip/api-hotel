import { ErroAplicacao } from '../erroAplicacao.js';
import { Reserva } from '../models/reserva.js';
import { ConsumoRepository } from '../repositories/consumoRepository.js';
import { HospedeRepository } from '../repositories/hospedeRepository.js';
import { QuartoRepository } from '../repositories/quartoRepository.js';
import { ReservaRepository } from '../repositories/reservaRepository.js';

export class ReservaLogic {
  static async listar() {
    return await ReservaRepository.listar();
  }

  static async buscarPorId(id) {
    const numero = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(numero) || numero < 1) {
      throw new ErroAplicacao(400, 'O ID da reserva deve ser um inteiro positivo.');
    }

    const reserva = await ReservaRepository.buscarPorId(numero);
    if (!reserva) {
      throw new ErroAplicacao(404, 'Reserva não encontrada.');
    }

    return reserva;
  }

  static async criar(dados = {}) {
    const reserva = new Reserva(dados);
    reserva.validar();
    reserva.status = 'confirmada';

    const quarto = await ReservaLogic.validarQuartoEHospede(reserva);
    reserva.calcularValorTotal(quarto.diaria);
    return await ReservaRepository.criar(reserva);
  }

  static async atualizar(id, dados = {}) {
    const atual = await ReservaLogic.buscarPorId(id);
    const reserva = new Reserva({ ...atual, ...dados });
    reserva.validar();
    reserva.status = atual.status;

    const quarto = await ReservaLogic.validarQuartoEHospede(reserva, atual.id);
    reserva.valorTotal = atual.valorTotal;
    if (reserva.quartoId !== atual.quartoId || reserva.entrada !== atual.entrada || reserva.saida !== atual.saida) {
      reserva.calcularValorTotal(quarto.diaria);
    }

    const atualizada = await ReservaRepository.atualizar(atual.id, reserva);
    if (!atualizada) {
      throw new ErroAplicacao(404, 'Reserva não encontrada.');
    }

    return atualizada;
  }

  static async excluir(id) {
    const reserva = await ReservaLogic.buscarPorId(id);
    const consumos = await ConsumoRepository.buscarPorReserva(reserva.id);
    if (consumos.length > 0) {
      throw new ErroAplicacao(409, 'A reserva possui consumos vinculados.');
    }

    const excluida = await ReservaRepository.excluir(reserva.id);
    if (!excluida) {
      throw new ErroAplicacao(404, 'Reserva não encontrada.');
    }
  }

  static async validarQuartoEHospede(reserva, reservaId = null) {
    const hospede = await HospedeRepository.buscarPorId(reserva.hospedeId);
    if (!hospede) {
      throw new ErroAplicacao(400, 'Hóspede não encontrado.');
    }

    const quarto = await QuartoRepository.buscarPorId(reserva.quartoId);
    if (!quarto) {
      throw new ErroAplicacao(400, 'Quarto não encontrado.');
    }

    if (reserva.qtdHospedes > quarto.capacidade) {
      throw new ErroAplicacao(400, 'A quantidade de hóspedes ultrapassa a capacidade do quarto.');
    }

    if (reserva.status === 'cancelada') {
      return quarto;
    }

    if (quarto.status === 'manutencao') {
      throw new ErroAplicacao(409, 'O quarto está em manutenção.');
    }

    const sobreposicao = await ReservaRepository.verificarSobreposicao(reserva, reservaId);
    if (sobreposicao) {
      throw new ErroAplicacao(409, 'Já existe uma reserva para esse quarto no período informado.');
    }

    return quarto;
  }
}
