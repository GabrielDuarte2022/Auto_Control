export const moeda = (v) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const data = (v) => (v ? new Date(v).toLocaleDateString('pt-BR') : '—');

export const dataHora = (v) =>
  v
    ? new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—';

// Converte timestamp do banco para o formato do <input type="datetime-local">
export const paraInputDataHora = (v) => {
  if (!v) return '';
  const d = new Date(v);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatarPlaca = (p) =>
  String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);

export const classeStatus = (status) =>
  ({
    'Em Aberto': 'badge-aberto',
    'Em Andamento': 'badge-andamento',
    'Concluído': 'badge-concluido',
    Agendado: 'badge-andamento',
    Cancelado: 'badge-cancelado',
  }[status] || 'badge-aberto');
