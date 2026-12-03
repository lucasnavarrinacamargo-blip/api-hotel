import pool from '../database/conexao.js';

const CAMPOS_RESERVA = `
  id,
  hospede_id AS "hospedeId",
  quarto_id AS "quartoId",
  to_char(entrada, 'YYYY-MM-DD') AS entrada,
  to_char(saida, 'YYYY-MM-DD') AS saida,
  qtd_hospedes AS "qtdHospedes",
  status,
  valor_total::double precision AS "valorTotal"
`;

export class ReservaRepository {
  static async listar() {
    const resultado = await pool.query(`SELECT ${CAMPOS_RESERVA} FROM reservas ORDER BY id`);
    return resultado.rows;
  }

  static async buscarPorId(id) {
    const resultado = await pool.query(`SELECT ${CAMPOS_RESERVA} FROM reservas WHERE id = $1::bigint`, [id]);
    return resultado.rows[0];
  }

  static async criar(reserva) {
    const resultado = await pool.query(`
      INSERT INTO reservas (hospede_id, quarto_id, entrada, saida, qtd_hospedes, valor_total)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING ${CAMPOS_RESERVA}
    `, [reserva.hospedeId, reserva.quartoId, reserva.entrada, reserva.saida, reserva.qtdHospedes, reserva.valorTotal]);
    return resultado.rows[0];
  }

  static async atualizar(id, reserva) {
    const resultado = await pool.query(`
      UPDATE reservas
      SET hospede_id = $1, quarto_id = $2, entrada = $3, saida = $4, qtd_hospedes = $5, valor_total = $6
      WHERE id = $7
      RETURNING ${CAMPOS_RESERVA}
    `, [reserva.hospedeId, reserva.quartoId, reserva.entrada, reserva.saida, reserva.qtdHospedes, reserva.valorTotal, id]);
    return resultado.rows[0];
  }

  static async excluir(id) {
    const resultado = await pool.query('DELETE FROM reservas WHERE id = $1', [id]);
    return resultado.rowCount > 0;
  }

  static async verificarSobreposicao(reserva, reservaId) {
    const resultado = await pool.query(`
      SELECT EXISTS (
        SELECT 1
        FROM reservas
        WHERE quarto_id = $1
          AND status <> 'cancelada'
          AND ($4::integer IS NULL OR id <> $4)
          AND daterange(entrada, saida) && daterange($2::date, $3::date)
      ) AS sobreposicao
    `, [reserva.quartoId, reserva.entrada, reserva.saida, reservaId]);
    return resultado.rows[0].sobreposicao;
  }
}
