# Caverley AutoManager - Backend

## Como rodar
1. Crie o banco:   `createdb -U postgres caverley`
2. Crie as tabelas: `psql -U postgres -d caverley -f src/database/schema.sql`
3. Copie `.env.example` para `.env` e ajuste as credenciais
4. `npm install`
5. `npm run dev`  -> http://localhost:3333

## Principais endpoints (prefixo /api)
| Recurso | Rotas |
|---|---|
| Clientes | GET/POST /clientes, GET/PUT/DELETE /clientes/:id (?busca=) |
| Veículos | GET/POST /veiculos, GET/PUT/DELETE /veiculos/:id (?cliente_id=) |
| Histórico | GET /veiculos/placa/:placa/historico |
| OS | GET/POST /os, GET/PUT/DELETE /os/:id, PATCH /os/:id/status |
| Itens da OS | POST /os/:id/itens, DELETE /os/:id/itens/:itemId |
| Estoque | GET/POST /pecas, GET /pecas/alertas, GET/PUT/DELETE /pecas/:id |
| Agenda | GET/POST /agendamentos, PUT/DELETE /agendamentos/:id (?de=&ate=) |
| Dashboard | GET /dashboard/resumo, /faturamento-mensal, /mais-vendidos |
