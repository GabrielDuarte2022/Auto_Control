import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remover = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const mostrar = useCallback(
    (mensagem, tipo = 'sucesso') => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, mensagem, tipo }]);
      setTimeout(() => remover(id), 4000);
    },
    [remover]
  );

  const toast = {
    sucesso: (m) => mostrar(m, 'sucesso'),
    erro: (m) => mostrar(m, 'erro'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`} onClick={() => remover(t.id)}>
            {t.mensagem}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
