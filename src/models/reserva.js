const STATUS_VALIDOS = ['confirmada', 'hospedado', 'finalizada', 'cancelada'];
const MILISSEGUNDOS_POR_DIA = 86_400_000;
const LIMITE_INTEIRO = 2147483647;
const LIMITE_VALOR = 99_999_999.99;

export class Reserva {
  constructor(dadosReserva) {
    this.hospedeId = dadosReserva.hospedeId;
    this.quartoId = dadosReserva.quartoId;
    this.entrada = dadosReserva.entrada;
    this.saida = dadosReserva.saida;
    this.qtdHospedes = dadosReserva.qtdHospedes;
    this.status = dadosReserva.status;
  }

  validar() {
    if (!Number.isInteger(this.hospedeId) || this.hospedeId < 1) {
      const erro = new Error('Informe um hospedeId inteiro e positivo.');
      erro.status = 400;
      throw erro;
    }
    if (this.hospedeId > LIMITE_INTEIRO) {
      const erro = new Error('Hóspede não encontrado.');
      erro.status = 400;
      throw erro;
    }

    if (!Number.isInteger(this.quartoId) || this.quartoId < 1) {
      const erro = new Error('Informe um quartoId inteiro e positivo.');
      erro.status = 400;
      throw erro;
    }
    if (this.quartoId > LIMITE_INTEIRO) {
      const erro = new Error('Quarto não encontrado.');
      erro.status = 400;
      throw erro;
    }

    if (!Number.isInteger(this.qtdHospedes) || this.qtdHospedes < 1 || this.qtdHospedes > LIMITE_INTEIRO) {
      const erro = new Error('A quantidade de hóspedes deve ser um inteiro maior que zero.');
      erro.status = 400;
      throw erro;
    }

    if (this.status !== undefined && !STATUS_VALIDOS.includes(this.status)) {
      const erro = new Error('O status da reserva é inválido.');
      erro.status = 400;
      throw erro;
    }

    return this.quantidadeDeNoites();
  }

  quantidadeDeNoites() {
    const entrada = this.converterData(this.entrada);
    const saida = this.converterData(this.saida);
    const quantidadeNoites = (saida - entrada) / MILISSEGUNDOS_POR_DIA;

    if (quantidadeNoites <= 0) {
      const erro = new Error('A data de saída deve ser posterior à entrada.');
      erro.status = 400;
      throw erro;
    }

    if (quantidadeNoites > 30) {
      const erro = new Error('A estadia pode ter no máximo 30 noites.');
      erro.status = 400;
      throw erro;
    }

    return quantidadeNoites;
  }

  calcularValorTotal(diaria, quantidadeNoites) {
    const valorDiarias = quantidadeNoites * diaria;
    this.definirValorTotal(valorDiarias);
  }

  definirValorTotal(valorTotal) {
    if (!(valorTotal >= 0)) {
      const erro = new Error('O valor total da reserva deve ser maior ou igual a zero.');
      erro.status = 400;
      throw erro;
    }

    const valorArredondado = Math.round(valorTotal * 100) / 100;
    if (valorArredondado > LIMITE_VALOR) {
      const erro = new Error('O valor total da reserva ultrapassa o limite do banco.');
      erro.status = 400;
      throw erro;
    }

    this.valorTotal = valorArredondado;
  }

  converterData(valor) {
    const erro = new Error('Informe datas válidas no formato AAAA-MM-DD.');
    erro.status = 400;

    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith('0000')) {
      throw erro;
    }

    const data = new Date(`${valor}T00:00:00Z`);
    if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor) {
      throw erro;
    }

    return data.getTime();
  }
}
