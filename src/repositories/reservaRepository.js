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

export async function listar() {
  const consulta = await pool.query(`SELECT ${CAMPOS_RESERVA} FROM reservas ORDER BY id`);
  return consulta.rows;
}

export async function buscarPorId(id) {
  const consulta = await pool.query(`SELECT ${CAMPOS_RESERVA} FROM reservas WHERE id = $1::bigint`, [id]);
  return consulta.rows[0];
}

export async function criar(reserva) {
  const consulta = await pool.query(`
    INSERT INTO reservas (hospede_id, quarto_id, entrada, saida, qtd_hospedes, valor_total)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING ${CAMPOS_RESERVA}
  `, [reserva.hospedeId, reserva.quartoId, reserva.entrada, reserva.saida, reserva.qtdHospedes, reserva.valorTotal]);
  return consulta.rows[0];
}

export async function atualizar(id, reserva, cliente) {
  const consulta = await cliente.query(`
    UPDATE reservas
    SET hospede_id = $1, quarto_id = $2, entrada = $3, saida = $4, qtd_hospedes = $5, valor_total = $6
    WHERE id = $7
    RETURNING ${CAMPOS_RESERVA}
  `, [reserva.hospedeId, reserva.quartoId, reserva.entrada, reserva.saida, reserva.qtdHospedes, reserva.valorTotal, id]);
  return consulta.rows[0];
}

export async function excluir(id, cliente) {
  const consulta = await cliente.query('DELETE FROM reservas WHERE id = $1', [id]);
  return consulta.rowCount > 0;
}

export async function verificarSobreposicao(reserva, reservaId, cliente = pool) {
  const consulta = await cliente.query(`
    SELECT EXISTS (
      SELECT 1
      FROM reservas
      WHERE quarto_id = $1
        AND status <> 'cancelada'
        AND ($4::integer IS NULL OR id <> $4)
        AND daterange(entrada, saida) && daterange($2::date, $3::date)
    ) AS sobreposicao
  `, [reserva.quartoId, reserva.entrada, reserva.saida, reservaId]);
  return consulta.rows[0].sobreposicao;
}

export async function emTransacao(operacao) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resposta = await operacao(cliente);
    await cliente.query('COMMIT');
    return resposta;
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw erro;
  } finally {
    cliente.release();
  }
}

export async function buscarParaAlterar(id, cliente) {
  const consulta = await cliente.query(`SELECT ${CAMPOS_RESERVA} FROM reservas WHERE id = $1 FOR UPDATE`, [id]);
  return consulta.rows[0];
}

export async function alterarStatus(id, status, cliente) {
  const consulta = await cliente.query(`UPDATE reservas SET status = $1 WHERE id = $2 RETURNING ${CAMPOS_RESERVA}`, [status, id]);
  return consulta.rows[0];
}

export async function finalizar(id, valorTotal, cliente) {
  const consulta = await cliente.query(`
    UPDATE reservas SET status = 'finalizada', valor_total = $1 WHERE id = $2 RETURNING ${CAMPOS_RESERVA}
  `, [valorTotal, id]);
  return consulta.rows[0];
}
