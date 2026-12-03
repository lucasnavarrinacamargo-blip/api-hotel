import * as quartoLogic from '../logic/quartoLogic.js';

export async function listar(request, response) {
  const quartos = await quartoLogic.listar();
  return response.json(quartos);
}
