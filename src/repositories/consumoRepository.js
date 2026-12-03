export async function buscarPorReserva(reservaId, cliente) {
  const consulta = await cliente.query(`
    SELECT quantidade, preco_unitario::double precision AS "precoUnitario"
    FROM consumos WHERE reserva_id = $1
  `, [reservaId]);
  return consulta.rows;
}

export async function criar(consumo, cliente) {
  const consulta = await cliente.query(`
    INSERT INTO consumos (reserva_id, servico_id, quantidade, preco_unitario, consumido_em)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, reserva_id AS "reservaId", servico_id AS "servicoId", quantidade,
      preco_unitario::double precision AS "precoUnitario", to_char(consumido_em, 'YYYY-MM-DD') AS "consumidoEm"
  `, [consumo.reservaId, consumo.servicoId, consumo.quantidade, consumo.precoUnitario, consumo.consumidoEm]);
  return consulta.rows[0];
}
