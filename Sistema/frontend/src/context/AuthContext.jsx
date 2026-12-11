import { createContext, useContext, useState } from 'react';
import { authApi, CHAVE_AUTH } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_AUTH));
    } catch {
      return null;
    }
  });

  async function login(email, senha) {
    const dados = await authApi.login(email, senha);
    localStorage.setItem(CHAVE_AUTH, JSON.stringify(dados));
    setAuth(dados);
  }

  function logout() {
    localStorage.removeItem(CHAVE_AUTH);
    setAuth(null);
  }

  const usuario = auth?.usuario || null;

  return (
    <AuthContext.Provider value={{ usuario, ehDono: usuario?.perfil === 'dono', login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
