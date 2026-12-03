import { ErroAplicacao } from '../erroAplicacao.js';

const STATUS_VALIDOS = ['confirmada', 'hospedado', 'finalizada', 'cancelada'];
const MILISSEGUNDOS_POR_DIA = 86_400_000;

export class Reserva {
  constructor(dados) {
    this.hospedeId = dados.hospedeId;
    this.quartoId = dados.quartoId;
    this.entrada = dados.entrada;
    this.saida = dados.saida;
    this.qtdHospedes = dados.qtdHospedes;
    this.status = dados.status;
  }

  validar() {
    if (!Number.isSafeInteger(this.hospedeId) || this.hospedeId < 1) {
      throw new ErroAplicacao(400, 'Informe um hospedeId inteiro e positivo.');
    }

    if (!Number.isSafeInteger(this.quartoId) || this.quartoId < 1) {
      throw new ErroAplicacao(400, 'Informe um quartoId inteiro e positivo.');
    }

    if (!Number.isSafeInteger(this.qtdHospedes) || this.qtdHospedes < 1) {
      throw new ErroAplicacao(400, 'A quantidade de hóspedes deve ser um inteiro maior que zero.');
    }

    if (this.status !== undefined && !STATUS_VALIDOS.includes(this.status)) {
      throw new ErroAplicacao(400, 'O status da reserva é inválido.');
    }

    this.quantidadeDeNoites();
  }

  quantidadeDeNoites() {
    const entrada = Reserva.converterData(this.entrada);
    const saida = Reserva.converterData(this.saida);
    const noites = (saida - entrada) / MILISSEGUNDOS_POR_DIA;

    if (noites <= 0) {
      throw new ErroAplicacao(400, 'A data de saída deve ser posterior à entrada.');
    }

    if (noites > 30) {
      throw new ErroAplicacao(400, 'A estadia pode ter no máximo 30 noites.');
    }

    return noites;
  }

  calcularValorTotal(diaria) {
    const valorTotal = this.quantidadeDeNoites() * Number(diaria);

    if (!Number.isFinite(valorTotal) || valorTotal < 0) {
      throw new ErroAplicacao(400, 'O valor total da reserva deve ser maior ou igual a zero.');
    }

    this.valorTotal = valorTotal;
  }

  static converterData(valor) {
    const mensagem = 'Informe datas válidas no formato AAAA-MM-DD.';

    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith('0000')) {
      throw new ErroAplicacao(400, mensagem);
    }

    const data = new Date(`${valor}T00:00:00Z`);

    if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor) {
      throw new ErroAplicacao(400, mensagem);
    }

    return data.getTime();
  }
}
