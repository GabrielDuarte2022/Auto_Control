const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

exports.listar = wrap(async (req, res) => {
  const busca = `%${req.query.busca || ''}%`;
  const { rows } = await pool.query(
    `SELECT *, (quantidade <= estoque_minimo) AS estoque_baixo
     FROM pecas WHERE nome ILIKE $1 OR COALESCE(codigo,'') ILIKE $1 ORDER BY nome`, [busca]);
  res.json(rows);
});

exports.alertas = wrap(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM pecas WHERE quantidade <= estoque_minimo ORDER BY quantidade');
  res.json(rows);
});

exports.obter = wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM pecas WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw httpError(404, 'Peça não encontrada.');
  res.json(rows[0]);
});

exports.criar = wrap(async (req, res) => {
  const { codigo, nome, quantidade = 0, estoque_minimo = 0, preco_custo = 0, preco_venda = 0 } = req.body;
  if (!nome) throw httpError(400, 'Nome da peça é obrigatório.');
  const { rows } = await pool.query(
    `INSERT INTO pecas (codigo, nome, quantidade, estoque_minimo, preco_custo, preco_venda)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [codigo || null, nome, quantidade, estoque_minimo, preco_custo, preco_venda]);
  res.status(201).json(rows[0]);
});

exports.atualizar = wrap(async (req, res) => {
  const { codigo, nome, quantidade, estoque_minimo, preco_custo, preco_venda } = req.body;
  if (!nome) throw httpError(400, 'Nome da peça é obrigatório.');
  const { rows } = await pool.query(
    `UPDATE pecas SET codigo=$1, nome=$2, quantidade=$3, estoque_minimo=$4,
       preco_custo=$5, preco_venda=$6 WHERE id=$7 RETURNING *`,
    [codigo || null, nome, quantidade, estoque_minimo, preco_custo, preco_venda, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Peça não encontrada.');
  res.json(rows[0]);
});

exports.remover = wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM pecas WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Peça não encontrada.');
  res.status(204).end();
});
