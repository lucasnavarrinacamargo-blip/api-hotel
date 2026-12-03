import * as quartoLogic from '../logic/quartoLogic.js';

export async function listar(requisicao, resposta) {
  const quartos = await quartoLogic.listar();
  return resposta.json(quartos);
}
