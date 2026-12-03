const LIMITE_INTEIRO = 2147483647;

export class Consumo {
  constructor(dadosConsumo) {
    this.servicoId = dadosConsumo.servicoId;
    this.quantidade = dadosConsumo.quantidade;
  }

  validar() {
    if (!Number.isInteger(this.servicoId) || this.servicoId < 1) {
      const erro = new Error('Informe um servicoId inteiro e positivo.');
      erro.status = 400;
      throw erro;
    }

    if (this.servicoId > LIMITE_INTEIRO) {
      const erro = new Error('Serviço não encontrado.');
      erro.status = 400;
      throw erro;
    }

    if (!Number.isInteger(this.quantidade) || this.quantidade < 1 || this.quantidade > LIMITE_INTEIRO) {
      const erro = new Error('A quantidade de consumo deve ser um inteiro maior que zero.');
      erro.status = 400;
      throw erro;
    }
  }
}
