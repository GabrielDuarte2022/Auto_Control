const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

// Hash falso para manter o tempo de resposta parecido quando o e-mail não existe
const HASH_FALSO = bcrypt.hashSync('senha-invalida', 10);

exports.login = wrap(async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) throw httpError(400, 'Informe e-mail e senha.');

  const { rows } = await pool.query('SELECT * FROM usuarios WHERE email = $1', [
    String(email).trim().toLowerCase(),
  ]);
  const u = rows[0];

  const senhaOk = await bcrypt.compare(senha, u ? u.senha_hash : HASH_FALSO);
  if (!u || !u.ativo || !senhaOk) throw httpError(401, 'E-mail ou senha inválidos.');

  const token = jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({
    token,
    usuario: { id: u.id, nome: u.nome, email: u.email, perfil: u.perfil },
  });
});

exports.me = wrap(async (req, res) => {
  res.json(req.usuario);
});
