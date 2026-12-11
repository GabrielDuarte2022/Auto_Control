const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { httpError } = require('../utils/http');

// Valida o token e confere no banco se o usuário ainda existe e está ativo
async function autenticar(req, res, next) {
  try {
    const [tipo, token] = (req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) throw httpError(401, 'Não autenticado.');

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw httpError(401, 'Sessão expirada. Faça login novamente.');
    }

    const { rows } = await pool.query(
      'SELECT id, nome, perfil, ativo FROM usuarios WHERE id = $1', [payload.id]);
    const u = rows[0];
    if (!u || !u.ativo) throw httpError(401, 'Usuário inativo ou removido.');

    req.usuario = { id: u.id, nome: u.nome, perfil: u.perfil };
    next();
  } catch (e) {
    next(e);
  }
}

const exigirPerfil = (...perfis) => (req, res, next) =>
  perfis.includes(req.usuario.perfil)
    ? next()
    : next(httpError(403, 'Você não tem permissão para esta ação.'));

module.exports = { autenticar, exigirPerfil };
