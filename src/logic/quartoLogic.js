import * as quartoRepository from '../repositories/quartoRepository.js';

export async function listar() {
  return await quartoRepository.listar();
}
