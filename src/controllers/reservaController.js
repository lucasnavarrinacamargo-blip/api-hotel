import * as reservaLogic from '../logic/reservaLogic.js';

export async function listar(request, response) {
  const reservas = await reservaLogic.listar();
  return response.json(reservas);
}

export async function buscarPorId(request, response) {
  const reserva = await reservaLogic.buscarPorId(request.params.id);
  return response.json(reserva);
}

export async function criar(request, response) {
  const reserva = await reservaLogic.criar(request.body);
  return response.status(201).json(reserva);
}

export async function atualizar(request, response) {
  const reserva = await reservaLogic.atualizar(request.params.id, request.body);
  return response.json(reserva);
}

export async function excluir(request, response) {
  await reservaLogic.excluir(request.params.id);
  return response.status(204).end();
}

export async function fazerCheckin(request, response) {
  const reserva = await reservaLogic.fazerCheckin(request.params.id);
  return response.json(reserva);
}

export async function fazerCheckout(request, response) {
  const reserva = await reservaLogic.fazerCheckout(request.params.id);
  return response.json(reserva);
}

export async function registrarConsumo(request, response) {
  const consumo = await reservaLogic.registrarConsumo(request.params.id, request.body);
  return response.status(201).json(consumo);
}

export async function cancelar(request, response) {
  const reserva = await reservaLogic.cancelar(request.params.id);
  return response.json(reserva);
}
