// Cria (ou redefine) um usuário DONO.
// Uso: node src/scripts/criarAdmin.js "Nome" email@exemplo.com senhaComPeloMenos8
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');

(async () => {
  const [, , nome, email, senha] = process.argv;
  if (!nome || !email || !senha || senha.length < 8) {
    console.log('Uso: node src/scripts/criarAdmin.js "Nome" email@exemplo.com senha(min. 8 caracteres)');
    process.exit(1);
  }
  const hash = await bcrypt.hash(senha, 10);
  await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1,$2,$3,'dono')
     ON CONFLICT (email) DO UPDATE SET senha_hash = $3, nome = $1, perfil = 'dono', ativo = TRUE`,
    [nome, email.trim().toLowerCase(), hash]);
  console.log(`Usuário dono "${email}" criado/atualizado com sucesso.`);
  await pool.end();
})().catch((e) => {
  console.error('Erro:', e.message);
  process.exit(1);
});
