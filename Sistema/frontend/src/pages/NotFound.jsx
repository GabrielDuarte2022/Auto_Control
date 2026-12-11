import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';

export default function NotFound() {
  return (
    <>
      <PageHeader titulo="Página não encontrada" />
      <div className="card">
        <Link to="/" className="btn btn-primary">Voltar ao início</Link>
      </div>
    </>
  );
}
