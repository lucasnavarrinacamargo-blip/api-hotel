export async function buscarPorId(id, cliente) {
  const consulta = await cliente.query('SELECT id, preco::double precision AS preco FROM servicos WHERE id = $1', [id]);
  return consulta.rows[0];
}
