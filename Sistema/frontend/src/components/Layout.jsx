import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const MENU = [
  { to: '/', label: 'Dashboard', icon: '📊', somenteDono: true },
  { to: '/os', label: 'Ordens de Serviço', icon: '🔧' },
  { to: '/agenda', label: 'Agenda', icon: '📅' },
  { to: '/clientes', label: 'Clientes', icon: '👤' },
  { to: '/veiculos', label: 'Veículos', icon: '🚗' },
  { to: '/historico', label: 'Histórico por Placa', icon: '🔎' },
  { to: '/estoque', label: 'Estoque', icon: '📦' },
  { to: '/usuarios', label: 'Usuários', icon: '🔑', somenteDono: true },
];

export default function Layout() {
  const [aberto, setAberto] = useState(false);
  const { usuario, ehDono, logout } = useAuth();
  const navigate = useNavigate();

  function sair() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="btn-menu" onClick={() => setAberto(!aberto)} aria-label="Abrir menu">
          ☰
        </button>
        <strong>Caverley AutoManager</strong>
      </header>

      <aside className={`sidebar ${aberto ? 'aberta' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-icon">⚙️</span>
          <div>
            <strong>Caverley</strong>
            <small>AutoManager</small>
          </div>
        </div>

        <nav>
          {MENU.filter((i) => !i.somenteDono || ehDono).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setAberto(false)}
              className={({ isActive }) => (isActive ? 'nav-link ativo' : 'nav-link')}
            >
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
          <a className="nav-link" href="/portal" target="_blank" rel="noreferrer">
            <span>🌐</span> Portal do cliente
          </a>
        </nav>

        <div className="sidebar-user">
          <div>
            <strong>{usuario?.nome}</strong>
            <small>{ehDono ? 'Dono' : 'Atendente'}</small>
          </div>
          <button className="btn btn-sm" onClick={sair}>Sair</button>
        </div>
      </aside>

      {aberto && <div className="overlay" onClick={() => setAberto(false)} />}

      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  );
}
