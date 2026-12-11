import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { osApi, pecasApi } from '../services/api.js';
import { dataHora, moeda } from '../utils/format.js';

const STATUS = ['Em Aberto', 'Em Andamento', 'Concluído'];
const ITEM_VAZIO = { descricao: '', quantidade: 1, valor_unitario: '', peca_id: '' };

export default function OrdemServicoDetalhe() {
  const { id } = useParams();
  const toast = useToast();

  const [os, setOs] = useState(null);
  const [pecas, setPecas] = useState([]);
  const [erro, setErro] = useState(false);

  const [tipo, setTipo] = useState('Serviço');
  const [item, setItem] = useState(ITEM_VAZIO);
  const [adicionando, setAdicionando] = useState(false);

  const [editandoDesc, setEditandoDesc] = useState(false);
  const [desc, setDesc] = useState('');

  async function carregar() {
    try {
      const [o, p] = await Promise.all([osApi.obter(id), pecasApi.listar('')]);
      setOs(o);
      setPecas(p);
    } catch (e) {
      toast.erro(e.mensagem);
      setErro(true);
    }
  }

  useEffect(() => {
    carregar();
  }, [id]);

  if (erro) return <div className="card">OS não encontrada. <Link to="/os">Voltar</Link></div>;
  if (!os) return <Loading />;

  const concluida = os.status === 'Concluído';
  const alterarItem = (campo) => (e) => setItem({ ...item, [campo]: e.target.value });

  function escolherPeca(e) {
    const p = pecas.find((x) => String(x.id) === e.target.value);
    setItem({ ...item, peca_id: e.target.value, valor_unitario: p ? p.preco_venda : '' });
  }

  async function mudarStatus(novo) {
    if (novo === os.status) return;
    if (novo === 'Concluído' && !window.confirm('Concluir a OS? Depois disso ela não poderá mais ser alterada.')) return;
    try {
      await osApi.alterarStatus(os.id, novo);
      toast.sucesso(`Status alterado para "${novo}".`);
      carregar();
    } catch (e) {
      toast.erro(e.mensagem);
    }
  }

  async function salvarDescricao() {
    try {
      await osApi.atualizar(os.id, { descricao_problema: desc });
      setEditandoDesc(false);
      toast.sucesso('Descrição atualizada.');
      carregar();
    } catch (e) {
      toast.erro(e.mensagem);
    }
  }

  async function adicionar(e) {
    e.preventDefault();
    const quantidade = Number(item.quantidade) || 1;
    let payload;

    if (tipo === 'Peça') {
      if (!item.peca_id) return toast.erro('Selecione uma peça.');
      payload = { peca_id: Number(item.peca_id), quantidade };
      if (item.valor_unitario !== '') payload.valor_unitario = Number(item.valor_unitario);
    } else {
      if (!item.descricao.trim() || item.valor_unitario === '')
        return toast.erro('Informe a descrição e o valor do serviço.');
      payload = { descricao: item.descricao.trim(), quantidade, valor_unitario: Number(item.valor_unitario) };
    }

    setAdicionando(true);
    try {
      await osApi.adicionarItem(os.id, payload);
      setItem(ITEM_VAZIO);
      toast.sucesso('Item adicionado.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setAdicionando(false);
    }
  }

  async function removerItem(i) {
    if (!window.confirm(`Remover "${i.descricao}"?${i.peca_id ? ' A peça volta ao estoque.' : ''}`)) return;
    try {
      await osApi.removerItem(os.id, i.id);
      toast.sucesso('Item removido.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo={`OS #${os.id}`} subtitulo={`Aberta em ${dataHora(os.data_abertura)}`}>
        <Link to="/os" className="btn no-print">← Voltar</Link>
        <button className="btn no-print" onClick={() => window.print()}>🖨️ Imprimir</button>
      </PageHeader>

      <div className="grid grid-2">
        <div className="card">
          <h2>Cliente e veículo</h2>
          <p><strong>{os.cliente_nome}</strong></p>
          <p className="muted">{os.cliente_telefone}</p>
          <p style={{ marginTop: 10 }}>
            <strong>{os.placa}</strong> · {os.marca} {os.modelo}
          </p>
          <p style={{ marginTop: 6 }}>
            <Link to={`/historico/${os.placa}`} className="no-print">Ver histórico do veículo</Link>
          </p>
        </div>

        <div className="card">
          <h2>Status</h2>
          <p style={{ marginBottom: 12 }}>
            <StatusBadge status={os.status} />
            {os.data_conclusao && <span className="muted"> · concluída em {dataHora(os.data_conclusao)}</span>}
          </p>
          <div className="page-actions no-print">
            {STATUS.map((s) => (
              <button
                key={s}
                className={`btn btn-sm ${s === os.status ? 'btn-primary' : ''}`}
                onClick={() => mudarStatus(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Problema relatado</h2>
        {editandoDesc ? (
          <>
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="form-acoes">
              <button className="btn" onClick={() => setEditandoDesc(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={salvarDescricao}>Salvar</button>
            </div>
          </>
        ) : (
          <>
            <p style={{ whiteSpace: 'pre-wrap' }}>{os.descricao_problema}</p>
            {!concluida && (
              <button
                className="btn btn-sm no-print"
                style={{ marginTop: 10 }}
                onClick={() => { setDesc(os.descricao_problema); setEditandoDesc(true); }}
              >
                Editar
              </button>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h2>Serviços e peças</h2>

        {os.itens.length === 0 ? (
          <EmptyState texto="Nenhum item lançado nesta OS." />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Descrição</th>
                  <th className="num">Qtd</th>
                  <th className="num">Valor unit.</th>
                  <th className="num">Subtotal</th>
                  <th className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                {os.itens.map((i) => (
                  <tr key={i.id}>
                    <td>{i.tipo}</td>
                    <td>{i.descricao}</td>
                    <td className="num">{i.quantidade}</td>
                    <td className="num">{moeda(i.valor_unitario)}</td>
                    <td className="num">{moeda(i.quantidade * i.valor_unitario)}</td>
                    <td className="acoes no-print">
                      {!concluida && (
                        <button className="btn btn-sm btn-perigo" onClick={() => removerItem(i)}>Remover</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="num"><strong>Total</strong></td>
                  <td className="num"><strong>{moeda(os.valor_total)}</strong></td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {concluida ? (
          <p className="muted no-print" style={{ marginTop: 14 }}>OS concluída: os itens não podem mais ser alterados.</p>
        ) : (
          <form onSubmit={adicionar} className="no-print" style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--cor-borda)' }}>
            <div className="page-actions" style={{ marginBottom: 12 }}>
              {['Serviço', 'Peça'].map((t) => (
                <button
                  type="button"
                  key={t}
                  className={`btn btn-sm ${tipo === t ? 'btn-primary' : ''}`}
                  onClick={() => { setTipo(t); setItem(ITEM_VAZIO); }}
                >
                  {t === 'Serviço' ? '🔧 Serviço (mão de obra)' : '📦 Peça do estoque'}
                </button>
              ))}
            </div>

            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
              {tipo === 'Serviço' ? (
                <div className="campo" style={{ gridColumn: 'span 2' }}>
                  <label>Descrição do serviço</label>
                  <input value={item.descricao} onChange={alterarItem('descricao')} maxLength={100} placeholder="Ex.: Troca de óleo" />
                </div>
              ) : (
                <div className="campo" style={{ gridColumn: 'span 2' }}>
                  <label>Peça</label>
                  <select value={item.peca_id} onChange={escolherPeca}>
                    <option value="">Selecione...</option>
                    {pecas.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.quantidade <= 0}>
                        {p.nome} (estoque: {p.quantidade})
                      </option>
                    ))}
                  </select>
                  {pecas.length === 0 && <small className="muted">Nenhuma peça cadastrada no estoque.</small>}
                </div>
              )}
              <div className="campo">
                <label>Quantidade</label>
                <input type="number" min="1" value={item.quantidade} onChange={alterarItem('quantidade')} />
              </div>
              <div className="campo">
                <label>Valor unitário (R$)</label>
                <input type="number" min="0" step="0.01" value={item.valor_unitario} onChange={alterarItem('valor_unitario')} />
              </div>
            </div>

            <div className="form-acoes">
              <button className="btn btn-primary" disabled={adicionando}>
                {adicionando ? 'Adicionando...' : '+ Adicionar item'}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
