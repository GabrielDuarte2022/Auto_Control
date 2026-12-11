const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

exports.listar = wrap(async (req, res) => {
  const busca = `%${req.query.busca || ''}%`;
  const { rows } = await pool.query(
    `SELECT * FROM clientes
     WHERE nome ILIKE $1 OR telefone ILIKE $1 OR COALESCE(cpf_cnpj,'') ILIKE $1
     ORDER BY nome`, [busca]);
  res.json(rows);
});

exports.obter = wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM clientes WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw httpError(404, 'Cliente não encontrado.');
  res.json(rows[0]);
});

exports.criar = wrap(async (req, res) => {
  const { nome, telefone, cpf_cnpj } = req.body;
  if (!nome || !telefone) throw httpError(400, 'Nome e telefone são obrigatórios.');
  const { rows } = await pool.query(
    'INSERT INTO clientes (nome, telefone, cpf_cnpj) VALUES ($1,$2,$3) RETURNING *',
    [nome, telefone, cpf_cnpj || null]);
  res.status(201).json(rows[0]);
});

exports.atualizar = wrap(async (req, res) => {
  const { nome, telefone, cpf_cnpj } = req.body;
  if (!nome || !telefone) throw httpError(400, 'Nome e telefone são obrigatórios.');
  const { rows } = await pool.query(
    'UPDATE clientes SET nome=$1, telefone=$2, cpf_cnpj=$3 WHERE id=$4 RETURNING *',
    [nome, telefone, cpf_cnpj || null, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Cliente não encontrado.');
  res.json(rows[0]);
});

exports.remover = wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM clientes WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Cliente não encontrado.');
  res.status(204).end();
});
