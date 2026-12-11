import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { clientesApi } from '../services/api.js';

const VAZIO = { nome: '', telefone: '', cpf_cnpj: '' };

export default function Clientes() {
  const toast = useToast();
  const [lista, setLista] = useState([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [editId, setEditId] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar(termo = busca) {
    try {
      setLista(await clientesApi.listar(termo));
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  // Busca com pequeno atraso para não consultar a API a cada tecla
  useEffect(() => {
    const t = setTimeout(() => carregar(busca), 300);
    return () => clearTimeout(t);
  }, [busca]);

  function abrirNovo() {
    setForm(VAZIO);
    setEditId(null);
    setModal(true);
  }

  function abrirEdicao(c) {
    setForm({ nome: c.nome, telefone: c.telefone, cpf_cnpj: c.cpf_cnpj || '' });
    setEditId(c.id);
    setModal(true);
  }

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      if (editId) await clientesApi.atualizar(editId, form);
      else await clientesApi.criar(form);
      toast.sucesso(editId ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      setModal(false);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(c) {
    if (!window.confirm(`Excluir o cliente "${c.nome}"?\nOs veículos dele também serão removidos.`)) return;
    try {
      await clientesApi.remover(c.id);
      toast.sucesso('Cliente excluído.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo="Clientes" subtitulo="Cadastro de clientes da oficina">
        <input
          className="busca"
          placeholder="Buscar por nome, telefone ou CPF/CNPJ"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <button className="btn btn-primary" onClick={abrirNovo}>+ Novo cliente</button>
      </PageHeader>

      <div className="card">
        {loading ? (
          <Loading />
        ) : lista.length === 0 ? (
          <EmptyState texto="Nenhum cliente encontrado." />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>CPF/CNPJ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nome}</td>
                    <td>{c.telefone}</td>
                    <td>{c.cpf_cnpj || '—'}</td>
                    <td className="acoes">
                      <Link className="btn btn-sm" to={`/veiculos?cliente=${c.id}`}>Veículos</Link>
                      <button className="btn btn-sm" onClick={() => abrirEdicao(c)}>Editar</button>
                      <button className="btn btn-sm btn-perigo" onClick={() => remover(c)}>Excluir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal aberto={modal} titulo={editId ? 'Editar cliente' : 'Novo cliente'} onFechar={() => setModal(false)}>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo full">
              <label>Nome *</label>
              <input value={form.nome} onChange={alterar('nome')} required maxLength={100} />
            </div>
            <div className="campo">
              <label>Telefone *</label>
              <input value={form.telefone} onChange={alterar('telefone')} required maxLength={20} placeholder="(31) 99999-9999" />
            </div>
            <div className="campo">
              <label>CPF/CNPJ</label>
              <input value={form.cpf_cnpj} onChange={alterar('cpf_cnpj')} maxLength={20} />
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
