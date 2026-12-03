import pool from '../database/conexao.js';

export async function buscarPorId(id, cliente = pool) {
  const consulta = await cliente.query('SELECT id FROM hospedes WHERE id = $1::bigint', [id]);
  return consulta.rows[0];
}
