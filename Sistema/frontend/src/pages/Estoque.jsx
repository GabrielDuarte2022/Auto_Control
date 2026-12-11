import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { pecasApi } from '../services/api.js';
import { moeda } from '../utils/format.js';

const VAZIO = { codigo: '', nome: '', quantidade: 0, estoque_minimo: 0, preco_custo: '', preco_venda: '' };

export default function Estoque() {
  const toast = useToast();
  const [lista, setLista] = useState([]);
  const [busca, setBusca] = useState('');
  const [soBaixo, setSoBaixo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [editId, setEditId] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar(termo = busca) {
    try {
      setLista(await pecasApi.listar(termo));
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => carregar(busca), 300);
    return () => clearTimeout(t);
  }, [busca]);

  const qtdBaixo = lista.filter((p) => p.estoque_baixo).length;
  const exibidas = soBaixo ? lista.filter((p) => p.estoque_baixo) : lista;

  function abrirNovo() {
    setForm(VAZIO);
    setEditId(null);
    setModal(true);
  }

  function abrirEdicao(p) {
    setForm({
      codigo: p.codigo || '',
      nome: p.nome,
      quantidade: p.quantidade,
      estoque_minimo: p.estoque_minimo,
      preco_custo: p.preco_custo,
      preco_venda: p.preco_venda,
    });
    setEditId(p.id);
    setModal(true);
  }

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    const dados = {
      ...form,
      quantidade: Number(form.quantidade) || 0,
      estoque_minimo: Number(form.estoque_minimo) || 0,
      preco_custo: Number(form.preco_custo) || 0,
      preco_venda: Number(form.preco_venda) || 0,
    };
    try {
      if (editId) await pecasApi.atualizar(editId, dados);
      else await pecasApi.criar(dados);
      toast.sucesso(editId ? 'Peça atualizada.' : 'Peça cadastrada.');
      setModal(false);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(p) {
    if (!window.confirm(`Excluir a peça "${p.nome}"?`)) return;
    try {
      await pecasApi.remover(p.id);
      toast.sucesso('Peça excluída.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo="Estoque" subtitulo="Peças e controle de quantidade (a baixa é automática ao lançar na OS)">
        <input
          className="busca"
          placeholder="Buscar por nome ou código"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <button className="btn btn-primary" onClick={abrirNovo}>+ Nova peça</button>
      </PageHeader>

      {qtdBaixo > 0 && (
        <div className="alerta">
          ⚠️ {qtdBaixo} {qtdBaixo === 1 ? 'peça está' : 'peças estão'} com estoque baixo ou zerado.
          <button className="btn btn-sm" onClick={() => setSoBaixo(!soBaixo)}>
            {soBaixo ? 'Mostrar todas' : 'Mostrar só essas'}
          </button>
        </div>
      )}

      <div className="card">
        {loading ? (
          <Loading />
        ) : exibidas.length === 0 ? (
          <EmptyState texto="Nenhuma peça encontrada." />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Peça</th>
                  <th className="num">Qtd</th>
                  <th className="num">Mínimo</th>
                  <th className="num">Custo</th>
                  <th className="num">Venda</th>
                  <th className="num">Margem</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {exibidas.map((p) => {
                  const margem = Number(p.preco_custo) > 0
                    ? ((p.preco_venda - p.preco_custo) / p.preco_custo) * 100
                    : null;
                  return (
                    <tr key={p.id} className={p.estoque_baixo ? 'linha-alerta' : ''}>
                      <td>{p.codigo || '—'}</td>
                      <td>{p.nome}</td>
                      <td className="num">
                        <strong>{p.quantidade}</strong>
                        {p.estoque_baixo && <span className="badge badge-cancelado" style={{ marginLeft: 6 }}>baixo</span>}
                      </td>
                      <td className="num">{p.estoque_minimo}</td>
                      <td className="num">{moeda(p.preco_custo)}</td>
                      <td className="num">{moeda(p.preco_venda)}</td>
                      <td className="num">{margem === null ? '—' : `${margem.toFixed(0)}%`}</td>
                      <td className="acoes">
                        <button className="btn btn-sm" onClick={() => abrirEdicao(p)}>Editar</button>
                        <button className="btn btn-sm btn-perigo" onClick={() => remover(p)}>Excluir</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal aberto={modal} titulo={editId ? 'Editar peça' : 'Nova peça'} onFechar={() => setModal(false)}>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo">
              <label>Código</label>
              <input value={form.codigo} onChange={alterar('codigo')} maxLength={30} />
            </div>
            <div className="campo">
              <label>Nome *</label>
              <input value={form.nome} onChange={alterar('nome')} required maxLength={100} />
            </div>
            <div className="campo">
              <label>Quantidade em estoque</label>
              <input type="number" min="0" value={form.quantidade} onChange={alterar('quantidade')} />
            </div>
            <div className="campo">
              <label>Estoque mínimo (alerta)</label>
              <input type="number" min="0" value={form.estoque_minimo} onChange={alterar('estoque_minimo')} />
            </div>
            <div className="campo">
              <label>Preço de custo (R$)</label>
              <input type="number" min="0" step="0.01" value={form.preco_custo} onChange={alterar('preco_custo')} />
            </div>
            <div className="campo">
              <label>Preço de venda (R$)</label>
              <input type="number" min="0" step="0.01" value={form.preco_venda} onChange={alterar('preco_venda')} />
            </div>
          </div>
          <div className="form-acoes">
            <button type="button" className="btn" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
