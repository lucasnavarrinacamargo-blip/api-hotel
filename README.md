# API Hotel — Grupo 4

## Integrantes

Lucas, Vini e Marvin.

## Tema

Hotel — Grupo 4.

## Como subir o banco

1. Crie um projeto gratuito no Supabase.
2. Abra o SQL Editor do projeto novo.
3. Execute o `data/banco.sql` original. O script recria as tabelas e os dados iniciais.
4. Em **Connect**, copie a URI do **Session Pooler**.
5. Copie `.env.example` para `.env` e configure `DATABASE_URL` com a URI e a senha do projeto.

## Como executar a API

Use Node.js 22. Com o `.env` configurado, execute:

```sh
npm ci
npm start
```

A API usa `http://localhost:3000` por padrão.

## Rotas

| Método | Caminho | Finalidade |
| --- | --- | --- |
| GET | `/reservas` | Listar as reservas. |
| GET | `/reservas/:id` | Buscar uma reserva pelo ID. |
| POST | `/reservas` | Cadastrar uma reserva confirmada e calcular as diárias. |
| PUT | `/reservas/:id` | Atualizar hóspede, quarto, datas ou quantidade de hóspedes. |
| DELETE | `/reservas/:id` | Excluir uma reserva sem consumos. |
| GET | `/quartos` | Listar os quartos com tipo, capacidade, diária e status. |
| PATCH | `/reservas/:id/checkin` | Registrar a chegada e marcar o quarto como ocupado. |
| PATCH | `/reservas/:id/checkout` | Somar consumos às diárias, finalizar a reserva e liberar o quarto. |
| POST | `/reservas/:id/consumos` | Registrar um consumo pelo preço cadastrado do serviço. |
| PATCH | `/reservas/:id/cancelar` | Cancelar a reserva e liberar o período. |

O `PUT` preserva o status e recalcula o total quando mudam o quarto ou as datas. Enquanto a reserva está hospedada, o quarto é mantido. O check-in exige uma reserva confirmada e um quarto disponível. O check-out exige uma reserva hospedada e, se repetido, devolve o total já finalizado. Reservas finalizadas ou canceladas ficam fechadas para novos consumos. Cancelar ou excluir uma reserva hospedada também libera o quarto. As datas de check-in e consumo seguem o horário de Brasília.

## Testes para a apresentação

Os exemplos usam os dados iniciais do SQL. O corpo base para criar uma reserva é `{"hospedeId":1,"quartoId":1,"entrada":"2099-06-10","saida":"2099-06-12","qtdHospedes":1}`. Envie JSON com `Content-Type: application/json`. Em cada linha que altera o corpo base, mantenha os demais campos. Substitua `R` pelo `id` retornado ao criar a sua reserva de teste. Use períodos livres e limpe as reservas de teste entre os cenários quando possível.

| Requisição | Dados enviados ou condição necessária | HTTP | Mensagem ou resposta esperada |
| --- | --- | --- | --- |
| `POST /reservas` | `{}` | 400 | `Informe um hospedeId inteiro e positivo.` |
| `POST /reservas` | Corpo base com `"hospedeId":2147483647` | 400 | `Hóspede não encontrado.` |
| `POST /reservas` | Corpo base com `"quartoId":2147483647` | 400 | `Quarto não encontrado.` |
| `POST /reservas/R/consumos` | `{"servicoId":2147483647,"quantidade":1}` em reserva confirmada | 400 | `Serviço não encontrado.` |
| `POST /reservas` | Corpo base com `"entrada":"2099-02-29"` | 400 | `Informe datas válidas no formato AAAA-MM-DD.` |
| `POST /reservas` | Corpo base com `"saida":"2099-06-10"` | 400 | `A data de saída deve ser posterior à entrada.` |
| `POST /reservas` | Corpo base com `"qtdHospedes":0` | 400 | `A quantidade de hóspedes deve ser um inteiro maior que zero.` |
| `POST /reservas` | Corpo base com `"saida":"2099-07-11"` | 400 | `A estadia pode ter no máximo 30 noites.` |
| `POST /reservas` | Crie a reserva do corpo base e repita a requisição | 409 | `Já existe uma reserva para esse quarto no período informado.` |
| `POST /reservas` | Corpo base com `"qtdHospedes":3` para o quarto 1 | 400 | `A quantidade de hóspedes ultrapassa a capacidade do quarto.` |
| `POST /reservas` | Corpo base com `"quartoId":8` | 409 | `O quarto está em manutenção.` |
| `PATCH /reservas/R/checkin` | Reserva com entrada futura | 409 | `O check-in só pode ser realizado a partir da data de entrada.` |
| `POST /reservas/R/consumos` | `{"servicoId":1,"quantidade":0}` em reserva confirmada | 400 | `A quantidade de consumo deve ser um inteiro maior que zero.` |
| `DELETE /reservas/R` | Registre um consumo válido na própria reserva de teste | 409 | `A reserva possui consumos vinculados.` |
| `GET /reservas/2147483648` | ID fora do intervalo de registros existentes | 404 | `Reserva não encontrada.` |
| `POST /reservas` | Corpo base com `"status":"invalido"` | 400 | `O status da reserva é inválido.` |
| `POST /reservas` | Corpo base em período livre | 201 | Reserva `confirmada`, com `valorTotal` igual a `480` para duas diárias do quarto 1. |
| `POST /reservas/R/consumos` | `{"servicoId":1,"quantidade":2}` em reserva aberta | 201 | Consumo com `precoUnitario` igual a `35` e `consumidoEm` com a data atual. |
| `PATCH /reservas/R/checkout` | No quarto 1, crie uma reserva com entrada hoje e saída dois dias depois. Faça o check-in e registre duas unidades do serviço 1. Repita o check-out. | 200 | Reserva `finalizada`. Duas diárias e esse consumo totalizam `550` nas duas respostas. |
| `POST /reservas` | Com a reserva base ativa, use `"entrada":"2099-06-12"` e `"saida":"2099-06-13"` no mesmo quarto | 201 | Reserva criada na data de saída da anterior. |
| `POST /reservas` | Cancele a reserva base com `PATCH /reservas/R/cancelar` e envie o mesmo corpo base | 201 | Nova reserva confirmada no período liberado. |

Os status persistidos são o padrão `confirmada` do banco e os valores definidos pelas operações de check-in, check-out e cancelamento. O total e o preço unitário vêm das diárias e dos preços cadastrados no banco. A API valida o total antes de gravá-lo e gera a data de consumo.
