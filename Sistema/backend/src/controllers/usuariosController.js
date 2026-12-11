const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

const PERFIS = ['dono', 'atendente'];
const CAMPOS = 'id, nome, email, perfil, ativo, created_at';

function validarSenha(senha) {
  if (!senha || String(senha).length < 8) throw httpError(400, 'A senha deve ter pelo menos 8 caracteres.');
}

exports.listar = wrap(async (req, res) => {
  const { rows } = await pool.query(`SELECT ${CAMPOS} FROM usuarios ORDER BY nome`);
  res.json(rows);
});

exports.criar = wrap(async (req, res) => {
  const { nome, email, senha, perfil = 'atendente' } = req.body;
  if (!nome || !email) throw httpError(400, 'Nome e e-mail são obrigatórios.');
  if (!PERFIS.includes(perfil)) throw httpError(400, 'Perfil inválido.');
  validarSenha(senha);

  const hash = await bcrypt.hash(senha, 10);
  const { rows } = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1,$2,$3,$4) RETURNING ${CAMPOS}`,
    [nome, String(email).trim().toLowerCase(), hash, perfil]);
  res.status(201).json(rows[0]);
});

exports.atualizar = wrap(async (req, res) => {
  const id = Number(req.params.id);
  const { nome, email, perfil, ativo, senha } = req.body;
  if (!nome || !email) throw httpError(400, 'Nome e e-mail são obrigatórios.');
  if (!PERFIS.includes(perfil)) throw httpError(400, 'Perfil inválido.');

  // Evita que o dono se tranque para fora do sistema
  if (id === req.usuario.id && (perfil !== 'dono' || ativo === false))
    throw httpError(400, 'Você não pode rebaixar ou desativar o seu próprio usuário.');

  let hash = null;
  if (senha) {
    validarSenha(senha);
    hash = await bcrypt.hash(senha, 10);
  }

  const { rows } = await pool.query(
    `UPDATE usuarios SET nome=$1, email=$2, perfil=$3, ativo=$4,
       senha_hash = COALESCE($5, senha_hash)
     WHERE id=$6 RETURNING ${CAMPOS}`,
    [nome, String(email).trim().toLowerCase(), perfil, ativo !== false, hash, id]);
  if (!rows[0]) throw httpError(404, 'Usuário não encontrado.');
  res.json(rows[0]);
});

exports.remover = wrap(async (req, res) => {
  if (Number(req.params.id) === req.usuario.id)
    throw httpError(400, 'Você não pode excluir o seu próprio usuário.');
  const { rowCount } = await pool.query('DELETE FROM usuarios WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'Usuário não encontrado.');
  res.status(204).end();
});
