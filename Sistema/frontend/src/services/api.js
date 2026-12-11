import axios from 'axios';

export const CHAVE_AUTH = 'caverley_auth';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333/api',
  timeout: 15000,
});

// Anexa o token de login em toda requisição
api.interceptors.request.use((config) => {
  try {
    const auth = JSON.parse(localStorage.getItem(CHAVE_AUTH));
    if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`;
  } catch {
    /* sem sessão */
  }
  return config;
});

// Padroniza a mensagem de erro (`err.mensagem`) e trata sessão expirada
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const ehLogin = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !ehLogin) {
      localStorage.removeItem(CHAVE_AUTH);
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    err.mensagem =
      err.response?.data?.erro ||
      (err.code === 'ECONNABORTED' ? 'Tempo de resposta esgotado.' : null) ||
      (err.request && !err.response ? 'Não foi possível conectar ao servidor.' : null) ||
      'Ocorreu um erro inesperado.';
    return Promise.reject(err);
  }
);

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body) => api.post(url, body).then((r) => r.data);
const put = (url, body) => api.put(url, body).then((r) => r.data);
const patch = (url, body) => api.patch(url, body).then((r) => r.data);
const del = (url) => api.delete(url).then((r) => r.data);

export const authApi = {
  login: (email, senha) => post('/auth/login', { email, senha }),
};

export const usuariosApi = {
  listar: () => get('/usuarios'),
  criar: (d) => post('/usuarios', d),
  atualizar: (id, d) => put(`/usuarios/${id}`, d),
  remover: (id) => del(`/usuarios/${id}`),
};

export const portalApi = {
  consultar: (d) => post('/portal/consulta', d),
  horarios: (data) => get('/portal/horarios', { data }),
  agendar: (d) => post('/portal/agendar', d),
  cancelar: (id, d) => post(`/portal/agendamentos/${id}/cancelar`, d),
};

export const clientesApi = {
  listar: (busca) => get('/clientes', { busca }),
  obter: (id) => get(`/clientes/${id}`),
  criar: (d) => post('/clientes', d),
  atualizar: (id, d) => put(`/clientes/${id}`, d),
  remover: (id) => del(`/clientes/${id}`),
};

export const veiculosApi = {
  listar: (cliente_id) => get('/veiculos', { cliente_id }),
  obter: (id) => get(`/veiculos/${id}`),
  criar: (d) => post('/veiculos', d),
  atualizar: (id, d) => put(`/veiculos/${id}`, d),
  remover: (id) => del(`/veiculos/${id}`),
  historico: (placa) => get(`/veiculos/placa/${encodeURIComponent(placa)}/historico`),
};

export const osApi = {
  listar: (status) => get('/os', { status }),
  obter: (id) => get(`/os/${id}`),
  criar: (d) => post('/os', d),
  atualizar: (id, d) => put(`/os/${id}`, d),
  alterarStatus: (id, status) => patch(`/os/${id}/status`, { status }),
  remover: (id) => del(`/os/${id}`),
  adicionarItem: (id, d) => post(`/os/${id}/itens`, d),
  removerItem: (id, itemId) => del(`/os/${id}/itens/${itemId}`),
};

export const pecasApi = {
  listar: (busca) => get('/pecas', { busca }),
  alertas: () => get('/pecas/alertas'),
  criar: (d) => post('/pecas', d),
  atualizar: (id, d) => put(`/pecas/${id}`, d),
  remover: (id) => del(`/pecas/${id}`),
};

export const agendaApi = {
  listar: (de, ate) => get('/agendamentos', { de, ate }),
  criar: (d) => post('/agendamentos', d),
  atualizar: (id, d) => put(`/agendamentos/${id}`, d),
  remover: (id) => del(`/agendamentos/${id}`),
};

export const dashboardApi = {
  resumo: () => get('/dashboard/resumo'),
  faturamentoMensal: () => get('/dashboard/faturamento-mensal'),
  maisVendidos: () => get('/dashboard/mais-vendidos'),
};

export default api;
