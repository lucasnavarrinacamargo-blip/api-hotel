import pool from '../database/conexao.js';

export class ConsumoRepository {
  static async buscarPorReserva(reservaId) {
    const resultado = await pool.query('SELECT id FROM consumos WHERE reserva_id = $1', [reservaId]);
    return resultado.rows;
  }
}
