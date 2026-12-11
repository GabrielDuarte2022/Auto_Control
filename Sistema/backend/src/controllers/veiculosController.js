const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

const normalizarPlaca = (p) => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

exports.listar = wrap(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.cliente_id) {
    params.push(req.query.cliente_id);
    where = 'WHERE v.cliente_id = $1';
  }
  const { rows } = await pool.query(
    `SELECT v.*, c.nome AS cliente_nome
     FROM veiculos v JOIN clientes c ON c.id = v.cliente_id
     ${where} ORDER BY v.placa`, params);
  res.json(rows);
});

exports.obter = wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT v.*, c.nome AS cliente_nome FROM veiculos v
     JOIN clientes c ON c.id = v.cliente_id WHERE v.id = $1`, [req.params.id]);
  if (!rows[0]) throw httpError(404, 'Veículo não encontrado.');
  res.json(rows[0]);
});

exports.criar = wrap(async (req, res) => {
  const { cliente_id, modelo, marca, ano } = req.body;
  const placa = normalizarPlaca(req.body.placa);
  if (!cliente_id || !placa || !modelo || !marca)
    throw httpError(400, 'Cliente, placa, modelo e marca são obrigatórios.');
  const { rows } = await pool.query(
    `INSERT INTO veiculos (cliente_id, placa, modelo, marca, ano)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [cliente_id, placa, modelo, marca, ano || null]);
  res.status(201).json(rows[0]);
});

exports.atualizar = wrap(async (req, res) => {
  const { cliente_id, modelo, marca, ano } = req.body;
  const placa = normalizarPlaca(req.body.placa);
  const { rows } = await pool.query(
    `UPDATE veiculos SET cliente_id=$1, placa=$2, modelo=$3, marca=$4, ano=$5
     WHERE id=$6 RETURNING *`,
    [cliente_id, placa, modelo, marca, ano || null, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Veículo não encontrado.');
  res.json(rows[0]);
});

exports.remover = wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM veiculos WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Veículo não encontrado.');
  res.status(204).end();
});

// Histórico completo de manutenções por placa
exports.historicoPorPlaca = wrap(async (req, res) => {
  const placa = normalizarPlaca(req.params.placa);
  const v = await pool.query(
    `SELECT v.*, c.nome AS cliente_nome, c.telefone AS cliente_telefone
     FROM veiculos v JOIN clientes c ON c.id = v.cliente_id WHERE v.placa = $1`, [placa]);
  if (!v.rows[0]) throw httpError(404, 'Nenhum veículo encontrado com essa placa.');

  const os = await pool.query(
    `SELECT o.*,
       COALESCE((SELECT json_agg(i ORDER BY i.id) FROM itens_os i WHERE i.os_id = o.id), '[]') AS itens
     FROM ordens_servico o WHERE o.veiculo_id = $1
     ORDER BY o.data_abertura DESC`, [v.rows[0].id]);

  res.json({ veiculo: v.rows[0], ordens_servico: os.rows });
});
