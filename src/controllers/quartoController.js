import { QuartoLogic } from '../logic/quartoLogic.js';

export class QuartoController {
  static async listar(requisicao, resposta) {
    const quartos = await QuartoLogic.listar();
    return resposta.json(quartos);
  }
}
