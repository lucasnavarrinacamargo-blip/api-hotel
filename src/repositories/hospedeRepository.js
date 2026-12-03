import pool from '../database/conexao.js';

export class HospedeRepository {
  static async buscarPorId(id) {
    const resultado = await pool.query('SELECT id FROM hospedes WHERE id = $1::bigint', [id]);
    return resultado.rows[0];
  }
}
