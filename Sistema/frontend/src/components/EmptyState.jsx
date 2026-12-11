export default function EmptyState({ texto = 'Nenhum registro encontrado.' }) {
  return <div className="empty">{texto}</div>;
}
