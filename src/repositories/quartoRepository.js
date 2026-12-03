import pool from '../database/conexao.js';

const CONSULTA_QUARTOS = `
  SELECT quartos.id, quartos.numero, quartos.andar, quartos.tipo_id AS "tipoId", quartos.status,
    tipos_quarto.nome AS tipo, tipos_quarto.capacidade, tipos_quarto.diaria::double precision AS diaria
  FROM quartos
  JOIN tipos_quarto ON tipos_quarto.id = quartos.tipo_id
`;

export class QuartoRepository {
  static async listar() {
    const resultado = await pool.query(`${CONSULTA_QUARTOS} ORDER BY quartos.id`);
    return resultado.rows;
  }

  static async buscarPorId(id) {
    const resultado = await pool.query(`${CONSULTA_QUARTOS} WHERE quartos.id = $1::bigint`, [id]);
    return resultado.rows[0];
  }
}
