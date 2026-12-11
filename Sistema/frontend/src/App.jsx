import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RotaProtegida from './components/RotaProtegida.jsx';
import Login from './pages/Login.jsx';
import Portal from './pages/Portal.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Clientes from './pages/Clientes.jsx';
import Veiculos from './pages/Veiculos.jsx';
import OrdensServico from './pages/OrdensServico.jsx';
import OrdemServicoDetalhe from './pages/OrdemServicoDetalhe.jsx';
import Estoque from './pages/Estoque.jsx';
import Agenda from './pages/Agenda.jsx';
import Historico from './pages/Historico.jsx';
import Usuarios from './pages/Usuarios.jsx';
import NotFound from './pages/NotFound.jsx';
import { useAuth } from './context/AuthContext.jsx';

// Página inicial: dono vê o Dashboard; atendente vai direto para as OS
function Inicio() {
  const { ehDono } = useAuth();
  return ehDono ? <Dashboard /> : <Navigate to="/os" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Públicas */}
      <Route path="/login" element={<Login />} />
      <Route path="/portal" element={<Portal />} />

      {/* Área interna (exige login) */}
      <Route
        element={
          <RotaProtegida>
            <Layout />
          </RotaProtegida>
        }
      >
        <Route path="/" element={<Inicio />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/veiculos" element={<Veiculos />} />
        <Route path="/os" element={<OrdensServico />} />
        <Route path="/os/:id" element={<OrdemServicoDetalhe />} />
        <Route path="/estoque" element={<Estoque />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/historico" element={<Historico />} />
        <Route path="/historico/:placa" element={<Historico />} />
        <Route
          path="/usuarios"
          element={
            <RotaProtegida perfis={['dono']}>
              <Usuarios />
            </RotaProtegida>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
