import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const local = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await login(email, senha);
      navigate(local.state?.de || '/', { replace: true });
    } catch (err) {
      setErro(err.mensagem);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="publico-wrap">
      <form className="card login-card" onSubmit={entrar}>
        <div className="login-topo">
          <span className="brand-icon">⚙️</span>
          <h1>Caverley AutoManager</h1>
          <p className="muted">Acesso da equipe da oficina</p>
        </div>

        <div className="campo" style={{ marginBottom: 14 }}>
          <label>E-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </div>
        <div className="campo" style={{ marginBottom: 14 }}>
          <label>Senha</label>
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </div>

        {erro && <p className="erro-form">{erro}</p>}

        <button className="btn btn-primary" style={{ width: '100%' }} disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>

        <p className="muted" style={{ textAlign: 'center', marginTop: 16 }}>
          É cliente? <a href="/portal">Acompanhe seu veículo aqui</a>
        </p>
      </form>
    </div>
  );
}
