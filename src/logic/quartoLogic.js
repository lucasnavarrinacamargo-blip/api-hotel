import { QuartoRepository } from '../repositories/quartoRepository.js';

export class QuartoLogic {
  static async listar() {
    return await QuartoRepository.listar();
  }
}
