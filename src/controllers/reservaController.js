import { ReservaLogic } from '../logic/reservaLogic.js';

export class ReservaController {
  static async listar(requisicao, resposta) {
    const reservas = await ReservaLogic.listar();
    return resposta.json(reservas);
  }

  static async buscarPorId(requisicao, resposta) {
    const reserva = await ReservaLogic.buscarPorId(requisicao.params.id);
    return resposta.json(reserva);
  }

  static async criar(requisicao, resposta) {
    const reserva = await ReservaLogic.criar(requisicao.body);
    return resposta.status(201).json(reserva);
  }

  static async atualizar(requisicao, resposta) {
    const reserva = await ReservaLogic.atualizar(requisicao.params.id, requisicao.body);
    return resposta.json(reserva);
  }

  static async excluir(requisicao, resposta) {
    await ReservaLogic.excluir(requisicao.params.id);
    return resposta.status(204).end();
  }
}
