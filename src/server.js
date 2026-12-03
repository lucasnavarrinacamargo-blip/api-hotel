import express from 'express';
import { pathToFileURL } from 'node:url';
import * as reservaController from './controllers/reservaController.js';
import * as quartoController from './controllers/quartoController.js';

export const aplicacao = express();

aplicacao.use(express.json());

aplicacao.get('/reservas', reservaController.listar);
aplicacao.get('/reservas/:id', reservaController.buscarPorId);
aplicacao.post('/reservas', reservaController.criar);
aplicacao.put('/reservas/:id', reservaController.atualizar);
aplicacao.delete('/reservas/:id', reservaController.excluir);
aplicacao.get('/quartos', quartoController.listar);
aplicacao.patch('/reservas/:id/checkin', reservaController.fazerCheckin);
aplicacao.patch('/reservas/:id/checkout', reservaController.fazerCheckout);
aplicacao.post('/reservas/:id/consumos', reservaController.registrarConsumo);
aplicacao.patch('/reservas/:id/cancelar', reservaController.cancelar);

aplicacao.use((requisicao, resposta) => {
  resposta.status(404).json({ erro: 'Rota não encontrada.' });
});

aplicacao.use((erro, requisicao, resposta, proximo) => {
  if (resposta.headersSent) {
    return proximo(erro);
  }

  if (erro.status === 400 || erro.status === 404 || erro.status === 409) {
    if (erro.type === 'entity.parse.failed') {
      return resposta.status(400).json({ erro: 'O corpo da requisição deve ser um JSON válido.' });
    }
    return resposta.status(erro.status).json({ erro: erro.message });
  }

  switch (erro.code) {
    case '23505':
      return resposta.status(409).json({ erro: 'Já existe um registro com esses dados.' });
    case '23503':
      if (requisicao.method === 'DELETE') {
        return resposta.status(409).json({ erro: 'O registro possui vínculos que impedem a exclusão.' });
      }
      if (requisicao.route?.path === '/reservas/:id/consumos') {
        return resposta.status(400).json({ erro: 'A reserva ou o serviço informado não existe.' });
      }
      return resposta.status(400).json({ erro: 'O hóspede ou o quarto informado não existe.' });
    case '23P01':
      return resposta.status(409).json({ erro: 'Já existe uma reserva para esse quarto no período informado.' });
    case '23514':
      return resposta.status(400).json({ erro: 'Os dados não atendem às regras do banco.' });
    case '23502':
      return resposta.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
  }

  return resposta.status(500).json({ erro: 'Ocorreu um erro interno no servidor.' });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const porta = Number(process.env.PORT || 3000);
  aplicacao.listen(porta, () => {
    console.log(`API disponível na porta ${porta}.`);
  });
}
