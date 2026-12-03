import pool from '../database/conexao.js';

const CONSULTA_QUARTOS = `
  SELECT quartos.id, quartos.numero, quartos.andar, quartos.tipo_id AS "tipoId", quartos.status,
    tipos_quarto.nome AS tipo, tipos_quarto.capacidade, tipos_quarto.diaria::double precision AS diaria
  FROM quartos
  JOIN tipos_quarto ON tipos_quarto.id = quartos.tipo_id
`;

export async function listar() {
  const consulta = await pool.query(`${CONSULTA_QUARTOS} ORDER BY quartos.id`);
  return consulta.rows;
}

export async function buscarPorId(id, cliente = pool) {
  const consulta = await cliente.query(`${CONSULTA_QUARTOS} WHERE quartos.id = $1::bigint`, [id]);
  return consulta.rows[0];
}

export async function buscarParaAlterar(id, cliente) {
  const consulta = await cliente.query('SELECT id, status FROM quartos WHERE id = $1 FOR UPDATE', [id]);
  return consulta.rows[0];
}

export async function alterarStatus(id, status, cliente) {
  await cliente.query('UPDATE quartos SET status = $1 WHERE id = $2', [status, id]);
}
