// Portal público do cliente: acompanhar o reparo e agendar horário.
// O acesso exige placa + telefone completo cadastrado na oficina.
const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

const HORARIOS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const MAX_AGENDAMENTOS_ATIVOS = 3;

const soDigitos = (v) => String(v || '').replace(/\D/g, '');
const normalizarPlaca = (p) => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function validarCliente(placa, telefone) {
  const p = normalizarPlaca(placa);
  const t = soDigitos(telefone);
  if (!p || t.length < 8) throw httpError(400, 'Informe a placa e o telefone completo (com DDD).');

  const { rows } = await pool.query(
    `SELECT v.id, v.placa, v.marca, v.modelo, c.nome AS cliente_nome, c.telefone
     FROM veiculos v JOIN clientes c ON c.id = v.cliente_id WHERE v.placa = $1`, [p]);
  const v = rows[0];
  const cadastrado = soDigitos(v && v.telefone);

  // Aceita com ou sem o código do país (55)
  const confere = v && (cadastrado.endsWith(t) || t.endsWith(cadastrado));
  if (!confere) throw httpError(404, 'Placa ou telefone não conferem com o cadastro.');
  return v;
}

async function montarResposta(v) {
  const [os, ag] = await Promise.all([
    pool.query(
      `SELECT id, data_abertura, data_conclusao, status, descricao_problema, valor_total
       FROM ordens_servico WHERE veiculo_id = $1 ORDER BY data_abertura DESC LIMIT 10`, [v.id]),
    pool.query(
      `SELECT id, data_hora, servico FROM agendamentos
       WHERE veiculo_id = $1 AND status = 'Agendado' AND data_hora > NOW() ORDER BY data_hora`, [v.id]),
  ]);
  return {
    veiculo: { placa: v.placa, marca: v.marca, modelo: v.modelo },
    cliente: v.cliente_nome.split(' ')[0], // só o primeiro nome
    ordens_servico: os.rows,
    agendamentos: ag.rows,
  };
}

exports.consultar = wrap(async (req, res) => {
  const v = await validarCliente(req.body.placa, req.body.telefone);
  res.json(await montarResposta(v));
});

exports.horarios = wrap(async (req, res) => {
  const data = String(req.query.data || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) throw httpError(400, 'Data inválida.');

  const dia = new Date(`${data}T00:00`);
  if (isNaN(dia) || dia.getDay() === 0) return res.json({ livres: [] }); // domingo fechado

  const { rows } = await pool.query(
    `SELECT to_char(data_hora, 'HH24:MI') AS h FROM agendamentos
     WHERE data_hora::date = $1::date AND status <> 'Cancelado'`, [data]);
  const ocupados = new Set(rows.map((r) => r.h));
  const agora = new Date();

  const livres = HORARIOS.filter((h) => !ocupados.has(h) && new Date(`${data}T${h}`) > agora);
  res.json({ livres });
});

exports.agendar = wrap(async (req, res) => {
  const v = await validarCliente(req.body.placa, req.body.telefone);
  const { data_hora, observacoes } = req.body;
  const servico = String(req.body.servico || '').trim().slice(0, 100);

  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(data_hora || '');
  if (!m || !HORARIOS.includes(m[2])) throw httpError(400, 'Horário inválido.');
  if (!servico) throw httpError(400, 'Descreva o serviço desejado.');

  const dt = new Date(data_hora);
  if (isNaN(dt) || dt <= new Date()) throw httpError(400, 'Escolha um horário futuro.');
  if (dt.getDay() === 0) throw httpError(400, 'A oficina não abre aos domingos.');

  const ativos = await pool.query(
    `SELECT COUNT(*)::int AS n FROM agendamentos
     WHERE veiculo_id = $1 AND status = 'Agendado' AND data_hora > NOW()`, [v.id]);
  if (ativos.rows[0].n >= MAX_AGENDAMENTOS_ATIVOS)
    throw httpError(400, `Limite de ${MAX_AGENDAMENTOS_ATIVOS} agendamentos ativos por veículo.`);

  const obs = `Agendado pelo portal do cliente.${observacoes ? ' ' + String(observacoes).slice(0, 500) : ''}`;
  try {
    await pool.query(
      'INSERT INTO agendamentos (veiculo_id, data_hora, servico, observacoes) VALUES ($1,$2,$3,$4)',
      [v.id, data_hora, servico, obs]);
  } catch (e) {
    if (e.code === '23505') throw httpError(409, 'Esse horário acabou de ser ocupado. Escolha outro.');
    throw e;
  }
  res.status(201).json(await montarResposta(v));
});

exports.cancelar = wrap(async (req, res) => {
  const v = await validarCliente(req.body.placa, req.body.telefone);
  const { rowCount } = await pool.query(
    `UPDATE agendamentos SET status = 'Cancelado'
     WHERE id = $1 AND veiculo_id = $2 AND status = 'Agendado'`, [req.params.id, v.id]);
  if (!rowCount) throw httpError(404, 'Agendamento não encontrado.');
  res.json(await montarResposta(v));
});
