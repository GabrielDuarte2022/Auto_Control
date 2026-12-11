import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { osApi, veiculosApi } from '../services/api.js';
import { data, moeda } from '../utils/format.js';

const STATUS = ['Em Aberto', 'Em Andamento', 'Concluído'];

export default function OrdensServico() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [lista, setLista] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(false);
  const [veiculos, setVeiculos] = useState([]);
  const [form, setForm] = useState({ veiculo_id: '', descricao_problema: '' });
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      setLista(await osApi.listar(status || undefined));
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [status]);

  async function abrirModal(veiculoId = '') {
    try {
      setVeiculos(await veiculosApi.listar());
      setForm({ veiculo_id: String(veiculoId), descricao_problema: '' });
      setModal(true);
    } catch (e) {
      toast.erro(e.mensagem);
    }
  }

  // Vindo de "Nova OS" na tela de veículos: abre o modal já com o veículo escolhido
  useEffect(() => {
    const v = params.get('veiculo');
    if (v) {
      abrirModal(v);
      setParams({});
    }
  }, []);

  async function criar(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      const nova = await osApi.criar({
        veiculo_id: Number(form.veiculo_id),
        descricao_problema: form.descricao_problema,
      });
      toast.sucesso(`OS #${nova.id} aberta.`);
      setModal(false);
      navigate(`/os/${nova.id}`);
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(o) {
    if (!window.confirm(`Excluir a OS #${o.id}? As peças usadas voltam ao estoque.`)) return;
    try {
      await osApi.remover(o.id);
      toast.sucesso('OS excluída.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo="Ordens de Serviço" subtitulo="Acompanhe os serviços da oficina">
        <select className="busca" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos os status</option>
          {STATUS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={() => abrirModal()}>+ Nova OS</button>
      </PageHeader>

      <div className="card">
        {loading ? (
          <Loading />
        ) : lista.length === 0 ? (
          <EmptyState texto="Nenhuma ordem de serviço encontrada." />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Abertura</th>
                  <th>Veículo</th>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th className="num">Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((o) => (
                  <tr key={o.id}>
                    <td><strong>#{o.id}</strong></td>
                    <td>{data(o.data_abertura)}</td>
                    <td>{o.placa} · {o.modelo}</td>
                    <td>{o.cliente_nome}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="num">{moeda(o.valor_total)}</td>
                    <td className="acoes">
                      <Link className="btn btn-sm" to={`/os/${o.id}`}>Abrir</Link>
                      <button className="btn btn-sm btn-perigo" onClick={() => remover(o)}>Excluir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal aberto={modal} titulo="Nova ordem de serviço" onFechar={() => setModal(false)}>
        <form onSubmit={criar}>
          <div className="form-grid">
            <div className="campo full">
              <label>Veículo *</label>
              <select
                value={form.veiculo_id}
                onChange={(e) => setForm({ ...form, veiculo_id: e.target.value })}
                required
              >
                <option value="">Selecione...</option>
                {veiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.placa} — {v.marca} {v.modelo} ({v.cliente_nome})
                  </option>
                ))}
              </select>
              {veiculos.length === 0 && <small className="muted">Nenhum veículo cadastrado ainda.</small>}
            </div>
            <div className="campo full">
              <label>Problema relatado *</label>
              <textarea
                value={form.descricao_problema}
                onChange={(e) => setForm({ ...form, descricao_problema: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-acoes">
            <button type="button" className="btn" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" disabled={salvando}>{salvando ? 'Abrindo...' : 'Abrir OS'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
