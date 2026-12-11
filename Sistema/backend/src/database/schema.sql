-- =====================================================
-- Caverley AutoManager - Schema PostgreSQL
-- Uso: psql -U postgres -d caverley -f src/database/schema.sql
-- =====================================================

-- 1. Clientes
CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  cpf_cnpj VARCHAR(20) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Veículos
CREATE TABLE IF NOT EXISTS veiculos (
  id SERIAL PRIMARY KEY,
  cliente_id INT NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  placa VARCHAR(10) UNIQUE NOT NULL,
  modelo VARCHAR(50) NOT NULL,
  marca VARCHAR(50) NOT NULL,
  ano INT
);

-- 3. Ordens de Serviço
-- RESTRICT: não permite apagar veículo que tenha OS (preserva o histórico)
CREATE TABLE IF NOT EXISTS ordens_servico (
  id SERIAL PRIMARY KEY,
  veiculo_id INT NOT NULL REFERENCES veiculos(id) ON DELETE RESTRICT,
  data_abertura TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_conclusao TIMESTAMP,
  status VARCHAR(20) NOT NULL DEFAULT 'Em Aberto'
    CHECK (status IN ('Em Aberto', 'Em Andamento', 'Concluído')),
  descricao_problema TEXT NOT NULL,
  valor_total DECIMAL(10,2) DEFAULT 0.00
);

-- 4. Estoque de peças
CREATE TABLE IF NOT EXISTS pecas (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(30) UNIQUE,
  nome VARCHAR(100) NOT NULL,
  quantidade INT NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  estoque_minimo INT NOT NULL DEFAULT 0,
  preco_custo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  preco_venda DECIMAL(10,2) NOT NULL DEFAULT 0.00
);

-- 5. Itens e serviços da OS (peca_id preenchido => baixa automática no estoque)
CREATE TABLE IF NOT EXISTS itens_os (
  id SERIAL PRIMARY KEY,
  os_id INT NOT NULL REFERENCES ordens_servico(id) ON DELETE CASCADE,
  peca_id INT REFERENCES pecas(id) ON DELETE SET NULL,
  tipo VARCHAR(10) NOT NULL DEFAULT 'Serviço' CHECK (tipo IN ('Serviço', 'Peça')),
  descricao VARCHAR(100) NOT NULL,
  quantidade INT NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  valor_unitario DECIMAL(10,2) NOT NULL,
  custo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00
);

-- 6. Agendamentos
CREATE TABLE IF NOT EXISTS agendamentos (
  id SERIAL PRIMARY KEY,
  veiculo_id INT NOT NULL REFERENCES veiculos(id) ON DELETE CASCADE,
  data_hora TIMESTAMP NOT NULL,
  servico VARCHAR(100) NOT NULL,
  observacoes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Agendado'
    CHECK (status IN ('Agendado', 'Concluído', 'Cancelado'))
);

-- Impede dois agendamentos ativos no mesmo horário (resolve o problema de conflitos)
CREATE UNIQUE INDEX IF NOT EXISTS ux_agendamento_horario
  ON agendamentos (data_hora) WHERE status <> 'Cancelado';

-- Índices de apoio
CREATE INDEX IF NOT EXISTS idx_veiculos_cliente ON veiculos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_os_veiculo ON ordens_servico(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_os_status ON ordens_servico(status);
CREATE INDEX IF NOT EXISTS idx_itens_os ON itens_os(os_id);

-- 7. Usuários do sistema (Parte 5)
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  perfil VARCHAR(20) NOT NULL DEFAULT 'atendente' CHECK (perfil IN ('dono', 'atendente')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
