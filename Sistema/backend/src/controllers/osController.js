const pool = require('../config/database');
const { httpError, wrap } = require('../utils/http');

const STATUS = ['Em Aberto', 'Em Andamento', 'Concluído'];

async function recalcularTotal(client, osId) {
  await client.query(
    `UPDATE ordens_servico SET valor_total = COALESCE(
       (SELECT SUM(quantidade * valor_unitario) FROM itens_os WHERE os_id = $1), 0)
     WHERE id = $1`, [osId]);
}

async function buscarOsComItens(db, id) {
  const { rows } = await db.query(
    `SELECT o.*, v.placa, v.modelo, v.marca, c.nome AS cliente_nome, c.telefone AS cliente_telefone,
       COALESCE((SELECT json_agg(i ORDER BY i.id) FROM itens_os i WHERE i.os_id = o.id), '[]') AS itens
     FROM ordens_servico o
     JOIN veiculos v ON v.id = o.veiculo_id
     JOIN clientes c ON c.id = v.cliente_id
     WHERE o.id = $1`, [id]);
  return rows[0];
}

exports.listar = wrap(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.status) { params.push(req.query.status); where = 'WHERE o.status = $1'; }
  const { rows } = await pool.query(
    `SELECT o.*, v.placa, v.modelo, c.nome AS cliente_nome
     FROM ordens_servico o
     JOIN veiculos v ON v.id = o.veiculo_id
     JOIN clientes c ON c.id = v.cliente_id
     ${where} ORDER BY o.data_abertura DESC`, params);
  res.json(rows);
});

exports.obter = wrap(async (req, res) => {
  const os = await buscarOsComItens(pool, req.params.id);
  if (!os) throw httpError(404, 'Ordem de serviço não encontrada.');
  res.json(os);
});

exports.criar = wrap(async (req, res) => {
  const { veiculo_id, descricao_problema } = req.body;
  if (!veiculo_id || !descricao_problema)
    throw httpError(400, 'Veículo e descrição do problema são obrigatórios.');
  const { rows } = await pool.query(
    'INSERT INTO ordens_servico (veiculo_id, descricao_problema) VALUES ($1,$2) RETURNING *',
    [veiculo_id, descricao_problema]);
  res.status(201).json(rows[0]);
});

exports.atualizar = wrap(async (req, res) => {
  const { descricao_problema } = req.body;
  if (!descricao_problema) throw httpError(400, 'Descrição é obrigatória.');
  const { rows } = await pool.query(
    'UPDATE ordens_servico SET descricao_problema=$1 WHERE id=$2 RETURNING *',
    [descricao_problema, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Ordem de serviço não encontrada.');
  res.json(rows[0]);
});

exports.atualizarStatus = wrap(async (req, res) => {
  const { status } = req.body;
  if (!STATUS.includes(status)) throw httpError(400, `Status inválido. Use: ${STATUS.join(', ')}.`);
  const { rows } = await pool.query(
    `UPDATE ordens_servico
     SET status = $1::varchar,
         data_conclusao = CASE WHEN $1::varchar = 'Concluído' THEN CURRENT_TIMESTAMP ELSE NULL END
     WHERE id = $2 RETURNING *`, [status, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Ordem de serviço não encontrada.');
  res.json(rows[0]);
});

// Adiciona item/serviço. Se vier peca_id, dá baixa automática no estoque.
exports.adicionarItem = wrap(async (req, res) => {
  const osId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const os = (await client.query(
      'SELECT status FROM ordens_servico WHERE id = $1 FOR UPDATE', [osId])).rows[0];
    if (!os) throw httpError(404, 'Ordem de serviço não encontrada.');
    if (os.status === 'Concluído') throw httpError(400, 'OS concluída não pode ser alterada.');

    let { descricao, valor_unitario, peca_id } = req.body;
    const quantidade = parseInt(req.body.quantidade, 10) || 1;
    let tipo = 'Serviço';
    let custo = 0;

    if (peca_id) {
      const upd = await client.query(
        `UPDATE pecas SET quantidade = quantidade - $1
         WHERE id = $2 AND quantidade >= $1
         RETURNING nome, preco_venda, preco_custo`, [quantidade, peca_id]);
      if (!upd.rowCount) throw httpError(400, 'Peça inexistente ou estoque insuficiente.');
      const p = upd.rows[0];
      tipo = 'Peça';
      descricao = descricao || p.nome;
      valor_unitario = valor_unitario ?? p.preco_venda;
      custo = p.preco_custo;
    }

    if (!descricao || valor_unitario == null)
      throw httpError(400, 'Descrição e valor unitário são obrigatórios.');

    const item = (await client.query(
      `INSERT INTO itens_os (os_id, peca_id, tipo, descricao, quantidade, valor_unitario, custo_unitario)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [osId, peca_id || null, tipo, descricao, quantidade, valor_unitario, custo])).rows[0];

    await recalcularTotal(client, osId);
    await client.query('COMMIT');
    res.status(201).json(item);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// Remove item e devolve a peça ao estoque
exports.removerItem = wrap(async (req, res) => {
  const { id: osId, itemId } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const os = (await client.query(
      'SELECT status FROM ordens_servico WHERE id = $1 FOR UPDATE', [osId])).rows[0];
    if (!os) throw httpError(404, 'Ordem de serviço não encontrada.');
    if (os.status === 'Concluído') throw httpError(400, 'OS concluída não pode ser alterada.');

    const del = await client.query(
      'DELETE FROM itens_os WHERE id = $1 AND os_id = $2 RETURNING peca_id, quantidade',
      [itemId, osId]);
    if (!del.rowCount) throw httpError(404, 'Item não encontrado.');

    const { peca_id, quantidade } = del.rows[0];
    if (peca_id)
      await client.query('UPDATE pecas SET quantidade = quantidade + $1 WHERE id = $2', [quantidade, peca_id]);

    await recalcularTotal(client, osId);
    await client.query('COMMIT');
    res.status(204).end();
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

exports.remover = wrap(async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Devolve peças ao estoque antes de excluir a OS
    await client.query(
      `UPDATE pecas p SET quantidade = p.quantidade + s.qtd
       FROM (SELECT peca_id, SUM(quantidade) AS qtd FROM itens_os
             WHERE os_id = $1 AND peca_id IS NOT NULL GROUP BY peca_id) s
       WHERE p.id = s.peca_id`, [req.params.id]);
    const del = await client.query('DELETE FROM ordens_servico WHERE id = $1', [req.params.id]);
    if (!del.rowCount) throw httpError(404, 'Ordem de serviço não encontrada.');
    await client.query('COMMIT');
    res.status(204).end();
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});
