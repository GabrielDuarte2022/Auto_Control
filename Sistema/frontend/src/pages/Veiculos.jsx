import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { veiculosApi, clientesApi } from '../services/api.js';
import { formatarPlaca } from '../utils/format.js';

const VAZIO = { cliente_id: '', placa: '', marca: '', modelo: '', ano: '' };

export default function Veiculos() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filtroCliente = params.get('cliente') || '';

  const [lista, setLista] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [editId, setEditId] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      const [v, c] = await Promise.all([
        veiculosApi.listar(filtroCliente || undefined),
        clientesApi.listar(''),
      ]);
      setLista(v);
      setClientes(c);
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [filtroCliente]);

  function mudarFiltro(valor) {
    if (valor) setParams({ cliente: valor });
    else setParams({});
  }

  function abrirNovo() {
    setForm({ ...VAZIO, cliente_id: filtroCliente });
    setEditId(null);
    setModal(true);
  }

  function abrirEdicao(v) {
    setForm({
      cliente_id: String(v.cliente_id),
      placa: v.placa,
      marca: v.marca,
      modelo: v.modelo,
      ano: v.ano || '',
    });
    setEditId(v.id);
    setModal(true);
  }

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    const dados = { ...form, cliente_id: Number(form.cliente_id), ano: form.ano ? Number(form.ano) : null };
    try {
      if (editId) await veiculosApi.atualizar(editId, dados);
      else await veiculosApi.criar(dados);
      toast.sucesso(editId ? 'Veículo atualizado.' : 'Veículo cadastrado.');
      setModal(false);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(v) {
    if (!window.confirm(`Excluir o veículo ${v.placa}?`)) return;
    try {
      await veiculosApi.remover(v.id);
      toast.sucesso('Veículo excluído.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo="Veículos" subtitulo="Veículos vinculados aos clientes">
        <select className="busca" value={filtroCliente} onChange={(e) => mudarFiltro(e.target.value)}>
          <option value="">Todos os clientes</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={abrirNovo} disabled={clientes.length === 0}>
          + Novo veículo
        </button>
      </PageHeader>

      {!loading && clientes.length === 0 && (
        <div className="card">
          Cadastre um cliente antes de adicionar veículos. <Link to="/clientes">Ir para Clientes</Link>
        </div>
      )}

      <div className="card">
        {loading ? (
          <Loading />
        ) : lista.length === 0 ? (
          <EmptyState texto="Nenhum veículo encontrado." />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Placa</th>
                  <th>Veículo</th>
                  <th>Ano</th>
                  <th>Cliente</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.placa}</strong></td>
                    <td>{v.marca} {v.modelo}</td>
                    <td>{v.ano || '—'}</td>
                    <td>{v.cliente_nome}</td>
                    <td className="acoes">
                      <Link className="btn btn-sm" to={`/historico/${v.placa}`}>Histórico</Link>
                      <Link className="btn btn-sm" to={`/os?veiculo=${v.id}`}>Nova OS</Link>
                      <button className="btn btn-sm" onClick={() => abrirEdicao(v)}>Editar</button>
                      <button className="btn btn-sm btn-perigo" onClick={() => remover(v)}>Excluir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal aberto={modal} titulo={editId ? 'Editar veículo' : 'Novo veículo'} onFechar={() => setModal(false)}>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo full">
              <label>Cliente *</label>
              <select value={form.cliente_id} onChange={alterar('cliente_id')} required>
                <option value="">Selecione...</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label>Placa *</label>
              <input
                value={form.placa}
                onChange={(e) => setForm({ ...form, placa: formatarPlaca(e.target.value) })}
                required
                placeholder="ABC1D23"
              />
            </div>
            <div className="campo">
              <label>Ano</label>
              <input type="number" min="1950" max="2100" value={form.ano} onChange={alterar('ano')} />
            </div>
            <div className="campo">
              <label>Marca *</label>
              <input value={form.marca} onChange={alterar('marca')} required maxLength={50} />
            </div>
            <div className="campo">
              <label>Modelo *</label>
              <input value={form.modelo} onChange={alterar('modelo')} required maxLength={50} />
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
