import * as reservaLogic from '../logic/reservaLogic.js';

export async function listar(requisicao, resposta) {
  const reservas = await reservaLogic.listar();
  return resposta.json(reservas);
}

export async function buscarPorId(requisicao, resposta) {
  const reserva = await reservaLogic.buscarPorId(requisicao.params.id);
  return resposta.json(reserva);
}

export async function criar(requisicao, resposta) {
  const reserva = await reservaLogic.criar(requisicao.body);
  return resposta.status(201).json(reserva);
}

export async function atualizar(requisicao, resposta) {
  const reserva = await reservaLogic.atualizar(requisicao.params.id, requisicao.body);
  return resposta.json(reserva);
}

export async function excluir(requisicao, resposta) {
  await reservaLogic.excluir(requisicao.params.id);
  return resposta.status(204).end();
}

export async function fazerCheckin(requisicao, resposta) {
  const reserva = await reservaLogic.fazerCheckin(requisicao.params.id);
  return resposta.json(reserva);
}

export async function fazerCheckout(requisicao, resposta) {
  const reserva = await reservaLogic.fazerCheckout(requisicao.params.id);
  return resposta.json(reserva);
}

export async function registrarConsumo(requisicao, resposta) {
  const consumo = await reservaLogic.registrarConsumo(requisicao.params.id, requisicao.body);
  return resposta.status(201).json(consumo);
}

export async function cancelar(requisicao, resposta) {
  const reserva = await reservaLogic.cancelar(requisicao.params.id);
  return resposta.json(reserva);
}
