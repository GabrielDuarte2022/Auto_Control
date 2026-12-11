const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

const STATUS = ['Agendado', 'Concluído', 'Cancelado'];

exports.listar = wrap(async (req, res) => {
  const params = [];
  const filtros = [];
  if (req.query.de)  { params.push(req.query.de);  filtros.push(`a.data_hora >= $${params.length}`); }
  if (req.query.ate) { params.push(req.query.ate); filtros.push(`a.data_hora <= $${params.length}`); }
  const where = filtros.length ? 'WHERE ' + filtros.join(' AND ') : '';
  const { rows } = await pool.query(
    `SELECT a.*, v.placa, v.modelo, c.nome AS cliente_nome, c.telefone AS cliente_telefone
     FROM agendamentos a
     JOIN veiculos v ON v.id = a.veiculo_id
     JOIN clientes c ON c.id = v.cliente_id
     ${where} ORDER BY a.data_hora`, params);
  res.json(rows);
});

exports.criar = wrap(async (req, res) => {
  const { veiculo_id, data_hora, servico, observacoes } = req.body;
  if (!veiculo_id || !data_hora || !servico)
    throw httpError(400, 'Veículo, data/hora e serviço são obrigatórios.');
  try {
    const { rows } = await pool.query(
      `INSERT INTO agendamentos (veiculo_id, data_hora, servico, observacoes)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [veiculo_id, data_hora, servico, observacoes || null]);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') throw httpError(409, 'Já existe um agendamento nesse horário.');
    throw e;
  }
});

exports.atualizar = wrap(async (req, res) => {
  const { veiculo_id, data_hora, servico, observacoes, status = 'Agendado' } = req.body;
  if (!STATUS.includes(status)) throw httpError(400, 'Status inválido.');
  try {
    const { rows } = await pool.query(
      `UPDATE agendamentos SET veiculo_id=$1, data_hora=$2, servico=$3, observacoes=$4, status=$5
       WHERE id=$6 RETURNING *`,
      [veiculo_id, data_hora, servico, observacoes || null, status, req.params.id]);
    if (!rows[0]) throw httpError(404, 'Agendamento não encontrado.');
    res.json(rows[0]);
  } catch (e) {
    if (e.code === '23505') throw httpError(409, 'Já existe um agendamento nesse horário.');
    throw e;
  }
});

exports.remover = wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM agendamentos WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Agendamento não encontrado.');
  res.status(204).end();
});
