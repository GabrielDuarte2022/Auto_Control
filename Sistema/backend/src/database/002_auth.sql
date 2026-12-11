-- Migração da Parte 5: usuários do sistema
-- Uso: psql -U postgres -d SEU_BANCO -f src/database/002_auth.sql
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  perfil VARCHAR(20) NOT NULL DEFAULT 'atendente' CHECK (perfil IN ('dono', 'atendente')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
