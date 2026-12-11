import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// perfis (opcional): lista de perfis autorizados, ex.: ['dono']
export default function RotaProtegida({ perfis, children }) {
  const { usuario } = useAuth();
  const local = useLocation();

  if (!usuario) return <Navigate to="/login" state={{ de: local.pathname }} replace />;
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to="/os" replace />;
  return children;
}
