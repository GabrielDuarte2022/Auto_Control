const pool = require('../config/database');
const { wrap } = require('../utils/http');

exports.resumo = wrap(async (req, res) => {
  const mes = `date_trunc('month', CURRENT_DATE)`;

  const [fat, lucro, status, estoque, hoje] = await Promise.all([
    pool.query(
      `SELECT COALESCE(SUM(valor_total),0) AS total FROM ordens_servico
       WHERE status='Concluído' AND data_conclusao >= ${mes}`),
    pool.query(
      `SELECT COALESCE(SUM(i.quantidade * (i.valor_unitario - i.custo_unitario)),0) AS total
       FROM itens_os i JOIN ordens_servico o ON o.id = i.os_id
       WHERE o.status='Concluído' AND o.data_conclusao >= ${mes}`),
    pool.query('SELECT status, COUNT(*)::int AS total FROM ordens_servico GROUP BY status'),
    pool.query('SELECT COUNT(*)::int AS total FROM pecas WHERE quantidade <= estoque_minimo'),
    pool.query(
      `SELECT COUNT(*)::int AS total FROM agendamentos
       WHERE status='Agendado' AND data_hora::date = CURRENT_DATE`),
  ]);

  res.json({
    faturamento_mes: Number(fat.rows[0].total),
    lucro_mes: Number(lucro.rows[0].total),
    os_por_status: status.rows,
    pecas_estoque_baixo: estoque.rows[0].total,
    agendamentos_hoje: hoje.rows[0].total,
  });
});

// Faturamento dos últimos 6 meses (para gráfico)
exports.faturamentoMensal = wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT to_char(date_trunc('month', data_conclusao), 'YYYY-MM') AS mes,
            SUM(valor_total)::float AS faturamento
     FROM ordens_servico
     WHERE status='Concluído' AND data_conclusao >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
     GROUP BY 1 ORDER BY 1`);
  res.json(rows);
});

// Peças e serviços mais vendidos
exports.maisVendidos = wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.descricao, i.tipo, SUM(i.quantidade)::int AS quantidade,
            SUM(i.quantidade * i.valor_unitario)::float AS receita
     FROM itens_os i JOIN ordens_servico o ON o.id = i.os_id
     WHERE o.status='Concluído'
     GROUP BY i.descricao, i.tipo ORDER BY quantidade DESC LIMIT 10`);
  res.json(rows);
});
