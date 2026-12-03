# API Hotel — Grupo 4

Trabalho Integrado de Programação Orientada a Objetos e Banco de Dados.

**Integrantes:** Lucas, Marvin e Vini.

**Tema:** Hotel.

Neste trabalho, desenvolvemos uma API para gerenciar as reservas de um hotel, consultar os quartos, fazer check-in e check-out, registrar consumos e cancelar reservas.

## Tecnologias

- Node.js 22
- Express
- PostgreSQL (Supabase)
- JavaScript (ES Modules) e biblioteca pg

## Como configurar o banco

1. Crie um projeto gratuito no Supabase, na região de São Paulo.
2. Abra o SQL Editor e execute o arquivo `data/banco.sql` fornecido pelo professor.
3. Confira as tabelas `tipos_quarto`, `quartos`, `hospedes`, `reservas`, `servicos` e `consumos` no Table Editor.
4. Clique em Connect e selecione URI e Session pooler (porta 5432).
5. Copie o endereço e troque `[YOUR-PASSWORD]` pela senha do banco.

Atenção: rodar o SQL novamente apaga os dados e recria as tabelas. Não altere a estrutura original do banco.

## Como executar a API

Com o Node.js 22 instalado, abra a pasta do projeto no terminal e execute:

```bash
npm ci
```

Crie o arquivo `.env` usando o `.env.example` como modelo:

```env
PORT=3000
DATABASE_URL=postgresql://postgres.REFERENCIA:SUA_SENHA@HOST_DO_POOLER:5432/postgres
```

Troque os valores de exemplo pelos dados do seu projeto. O `.env` não deve ir para o GitHub.

Depois, inicie a API:

```bash
npm start
```

A API estará em `http://localhost:3000` se estiver usando a porta 3000.

## Rotas

| Método | Rota | Descrição |
|---|---|---|
| GET | `/reservas` | Lista as reservas. |
| GET | `/reservas/:id` | Busca uma reserva pelo ID. |
| POST | `/reservas` | Cria uma reserva e calcula o valor das diárias. |
| PUT | `/reservas/:id` | Atualiza a reserva, preservando seu status. |
| DELETE | `/reservas/:id` | Exclui uma reserva sem dependências. |
| GET | `/quartos` | Lista os quartos com tipo, capacidade e status. |
| PATCH | `/reservas/:id/checkin` | Altera a reserva para hospedado e o quarto para ocupado. |
| PATCH | `/reservas/:id/checkout` | Finaliza a reserva, soma os consumos e libera o quarto. |
| POST | `/reservas/:id/consumos` | Registra um consumo na reserva. |
| PATCH | `/reservas/:id/cancelar` | Altera a reserva para cancelada. |

## Testes da API

Para testar as rotas, use o Postman ou o Insomnia. Nas requisições que precisam de um body, use JSON (`Content-Type: application/json`).

### Exemplo de reserva

```json
{
  "hospedeId": 1,
  "quartoId": 20,
  "entrada": "2026-12-03",
  "saida": "2026-12-05",
  "qtdHospedes": 1
}
```

O quarto de ID 20 é o quarto 405 no banco original. Ele tem capacidade para uma pessoa e diária de R$ 180,00. Duas noites ficam em R$ 360,00. Confira se o quarto está livre antes do teste. Para testar o check-in, use a data de entrada do dia do teste (horário de Brasília).

### Tabela de testes

Use o JSON acima como base e altere os campos indicados na tabela. No lugar de `:id`, coloque o ID da reserva usada no teste. As mensagens de erro abaixo indicam o resultado esperado; o texto exato deve ser conferido no código.

| Requisição | Dados ou condição | HTTP | Resultado ou mensagem esperada |
|---|---|---:|---|
| GET `/reservas` | Sem corpo. | 200 | Lista de reservas. |
| GET `/reservas/:id` | ID de reserva existente. | 200 | Dados da reserva. |
| GET `/reservas/:id` | ID inexistente. | 404 | Reserva não encontrada. |
| GET `/quartos` | Sem corpo. | 200 | Quartos com tipo, capacidade e status. |
| POST `/reservas` | Corpo válido de exemplo. | 201 | Reserva confirmada e valor calculado. |
| POST `/reservas` | Omitir `hospedeId`. | 400 | Campo obrigatório ausente. |
| POST `/reservas` | `hospedeId: 999999` (conferir se não existe). | 400 | Hóspede não encontrado. |
| POST `/reservas` | `quartoId: 999999` (conferir se não existe). | 400 | Quarto não encontrado. |
| POST `/reservas` | `entrada: "2026-02-30"`. | 400 | Data inválida. |
| POST `/reservas` | Entrada e saída no mesmo dia, ou saída anterior à entrada. | 400 | A saída deve ser posterior à entrada. |
| POST `/reservas` | Entrada `2026-12-03` e saída `2027-01-03` (31 noites). | 400 | A estadia não pode ultrapassar 30 noites. |
| POST `/reservas` | `qtdHospedes: 0`, `-1` ou `1.5`. | 400 | Quantidade de hóspedes inválida. |
| POST `/reservas` | `quartoId: 20`, `qtdHospedes: 2`. | 400 | Capacidade do quarto excedida. |
| POST `/reservas` | `quartoId: 8`, `qtdHospedes: 1` (quarto 203 em manutenção no banco inicial). | 409 | Quarto em manutenção. |
| POST `/reservas` | Mesmo quarto e período de outra reserva não cancelada. | 409 | Já existe reserva sobreposta para o quarto. |
| POST `/reservas` | Entrada na data de saída de outra reserva, em período livre. | 201 | Reserva criada, sem sobreposição. |
| POST `/reservas` | Reutilizar o período de uma reserva cancelada, sem outro conflito. | 201 | Reserva criada. |
| PUT `/reservas/:id` | Atualizar uma reserva confirmada com datas válidas e período livre. | 200 | Reserva atualizada, status preservado e total recalculado quando necessário. |
| PUT `/reservas/:id` | Alterar a reserva para um período em conflito com outra. | 409 | Já existe reserva sobreposta para o quarto. |
| DELETE `/reservas/:id` | Reserva temporária sem consumos. | 204 | Reserva excluída, sem corpo de resposta. |
| DELETE `/reservas/:id` | Reserva com consumos vinculados (ex.: ID 1 no banco inicial). | 409 | Reserva possui consumos vinculados. |
| PATCH `/reservas/:id/checkin` | Reserva confirmada com entrada no futuro. | 409 | Check-in não permitido antes da entrada. |
| PATCH `/reservas/:id/checkin` | Reserva confirmada, quarto disponível e entrada no dia atual. | 200 | Reserva hospedada e quarto ocupado. |
| POST `/reservas/:id/consumos` | Reserva hospedada, `{"servicoId": 1, "quantidade": 0}`. | 400 | Quantidade de consumo inválida. |
| POST `/reservas/:id/consumos` | Reserva hospedada, `{"servicoId": 999999, "quantidade": 1}`; serviço inexistente. | 400 | Serviço não encontrado. |
| POST `/reservas/:id/consumos` | Reserva hospedada, omitir `servicoId` ou `quantidade`. | 400 | Campo obrigatório ausente. |
| POST `/reservas/:id/consumos` | Reserva hospedada, `{"servicoId": 1, "quantidade": 2}`. | 201 | Consumo registrado (R$ 70,00 no banco inicial). |
| PATCH `/reservas/:id/checkout` | Reserva hospedada do exemplo, após registrar os dois cafés. | 200 | Reserva finalizada, quarto disponível e total de R$ 430,00. |
| PATCH `/reservas/:id/cancelar` | Reserva confirmada de teste. | 200 | Reserva cancelada e período liberado. |

Para as operações de check-in, check-out, consumo e cancelamento, um ID de reserva inexistente deve retornar 404. As respostas de erro seguem o formato `{ "erro": "Mensagem em português." }`.

A API controla os status das reservas e dos quartos. Os preços vêm do banco, e a API calcula os valores da reserva e dos consumos. Não há rotas de cadastro de hóspedes, quartos, tipos de quarto ou serviços, pois elas não fazem parte das dez rotas obrigatórias.

### Tradução de erros do PostgreSQL

| Código | Restrição | Status HTTP |
|---|---|---:|
| 23505 | UNIQUE | 409 |
| 23503 | Chave estrangeira | 400 para referência inexistente; 409 para exclusão de registro em uso |
| 23P01 | EXCLUDE (sobreposição de reservas) | 409 |
| 23514 | CHECK | 400 |
| 23502 | NOT NULL | 400 |

### Demonstração completa

1. Crie uma reserva com `POST /reservas` e guarde o ID retornado.
2. Faça o check-in com `PATCH /reservas/:id/checkin`.
3. Registre dois cafés da manhã com `POST /reservas/:id/consumos`, enviando `{"servicoId": 1, "quantidade": 2}`.
4. Faça o check-out com `PATCH /reservas/:id/checkout` e confira o total.
5. Use `GET /quartos` para conferir se o quarto ficou disponível.

