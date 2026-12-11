import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usuariosApi } from '../services/api.js';

const VAZIO = { nome: '', email: '', senha: '', perfil: 'atendente', ativo: true };

export default function Usuarios() {
  const toast = useToast();
  const { usuario: eu } = useAuth();
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [editId, setEditId] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      setLista(await usuariosApi.listar());
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNovo() {
    setForm(VAZIO);
    setEditId(null);
    setModal(true);
  }

  function abrirEdicao(u) {
    setForm({ nome: u.nome, email: u.email, senha: '', perfil: u.perfil, ativo: u.ativo });
    setEditId(u.id);
    setModal(true);
  }

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      const dados = { ...form };
      if (editId && !dados.senha) delete dados.senha; // vazio = manter a senha atual
      if (editId) await usuariosApi.atualizar(editId, dados);
      else await usuariosApi.criar(dados);
      toast.sucesso(editId ? 'Usuário atualizado.' : 'Usuário criado.');
      setModal(false);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(u) {
    if (!window.confirm(`Excluir o usuário "${u.nome}"?`)) return;
    try {
      await usuariosApi.remover(u.id);
      toast.sucesso('Usuário excluído.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <>
      <PageHeader titulo="Usuários" subtitulo="Quem pode acessar o sistema da oficina">
        <button className="btn btn-primary" onClick={abrirNovo}>+ Novo usuário</button>
      </PageHeader>

      <div className="card">
        <p className="muted" style={{ marginBottom: 12 }}>
          <strong>Dono:</strong> acesso total (dashboard financeiro, usuários e exclusões).{' '}
          <strong>Atendente:</strong> OS, agenda, clientes, veículos e estoque, sem acesso ao financeiro nem a exclusões.
        </p>
        {loading ? (
          <Loading />
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Situação</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((u) => (
                  <tr key={u.id}>
                    <td>{u.nome} {u.id === eu.id && <span className="muted">(você)</span>}</td>
                    <td>{u.email}</td>
                    <td>{u.perfil === 'dono' ? 'Dono' : 'Atendente'}</td>
                    <td>
                      <span className={`badge ${u.ativo ? 'badge-concluido' : 'badge-cancelado'}`}>
                        {u.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="acoes">
                      <button className="btn btn-sm" onClick={() => abrirEdicao(u)}>Editar</button>
                      {u.id !== eu.id && (
                        <button className="btn btn-sm btn-perigo" onClick={() => remover(u)}>Excluir</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal aberto={modal} titulo={editId ? 'Editar usuário' : 'Novo usuário'} onFechar={() => setModal(false)}>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo">
              <label>Nome *</label>
              <input value={form.nome} onChange={alterar('nome')} required maxLength={100} />
            </div>
            <div className="campo">
              <label>E-mail *</label>
              <input type="email" value={form.email} onChange={alterar('email')} required />
            </div>
            <div className="campo">
              <label>{editId ? 'Nova senha (deixe vazio para manter)' : 'Senha * (mín. 8 caracteres)'}</label>
              <input
                type="password"
                value={form.senha}
                onChange={alterar('senha')}
                required={!editId}
                minLength={8}
                autoComplete="new-password"
              />
            </div>
            <div className="campo">
              <label>Perfil</label>
              <select value={form.perfil} onChange={alterar('perfil')} disabled={editId === eu.id}>
                <option value="atendente">Atendente</option>
                <option value="dono">Dono</option>
              </select>
            </div>
            {editId && editId !== eu.id && (
              <div className="campo full">
                <label>
                  <input
                    type="checkbox"
                    style={{ width: 'auto', marginRight: 8 }}
                    checked={form.ativo}
                    onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  />
                  Usuário ativo
                </label>
              </div>
            )}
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
