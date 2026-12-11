import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { veiculosApi } from '../services/api.js';
import { dataHora, formatarPlaca, moeda } from '../utils/format.js';

export default function Historico() {
  const { placa } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [busca, setBusca] = useState(placa || '');
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [naoEncontrado, setNaoEncontrado] = useState(false);

  useEffect(() => {
    setBusca(placa || '');
    setResultado(null);
    setNaoEncontrado(false);
    if (!placa) return;

    (async () => {
      setLoading(true);
      try {
        setResultado(await veiculosApi.historico(placa));
      } catch (e) {
        if (e.response?.status === 404) setNaoEncontrado(true);
        else toast.erro(e.mensagem);
      } finally {
        setLoading(false);
      }
    })();
  }, [placa]);

  function buscar(e) {
    e.preventDefault();
    if (busca) navigate(`/historico/${busca}`);
  }

  const totalGasto = resultado
    ? resultado.ordens_servico
        .filter((o) => o.status === 'Concluído')
        .reduce((s, o) => s + Number(o.valor_total), 0)
    : 0;

  return (
    <>
      <PageHeader titulo="Histórico por Placa" subtitulo="Consulte todas as manutenções já feitas em um veículo">
        <form onSubmit={buscar} className="page-actions">
          <input
            className="busca"
            placeholder="Digite a placa (ex.: ABC1D23)"
            value={busca}
            onChange={(e) => setBusca(formatarPlaca(e.target.value))}
          />
          <button className="btn btn-primary">Consultar</button>
        </form>
      </PageHeader>

      {loading && <Loading />}

      {naoEncontrado && (
        <div className="card">
          <EmptyState texto={`Nenhum veículo cadastrado com a placa ${placa}.`} />
        </div>
      )}

      {!placa && !loading && (
        <div className="card">
          <EmptyState texto="Digite uma placa para ver o histórico de manutenções." />
        </div>
      )}

      {resultado && (
        <>
          <div className="grid grid-4">
            <div className="card stat">
              <span className="rotulo">Veículo</span>
              <span className="valor" style={{ fontSize: '1.3rem' }}>{resultado.veiculo.placa}</span>
              <span className="muted">
                {resultado.veiculo.marca} {resultado.veiculo.modelo}
                {resultado.veiculo.ano ? ` · ${resultado.veiculo.ano}` : ''}
              </span>
            </div>
            <div className="card stat">
              <span className="rotulo">Proprietário</span>
              <span className="valor" style={{ fontSize: '1.3rem' }}>{resultado.veiculo.cliente_nome}</span>
              <span className="muted">{resultado.veiculo.cliente_telefone}</span>
            </div>
            <div className="card stat">
              <span className="rotulo">Ordens de serviço</span>
              <span className="valor">{resultado.ordens_servico.length}</span>
            </div>
            <div className="card stat">
              <span className="rotulo">Total gasto (concluídas)</span>
              <span className="valor">{moeda(totalGasto)}</span>
            </div>
          </div>

          {resultado.ordens_servico.length === 0 ? (
            <div className="card"><EmptyState texto="Este veículo ainda não possui ordens de serviço." /></div>
          ) : (
            resultado.ordens_servico.map((o) => (
              <div className="card" key={o.id}>
                <div className="dia-topo">
                  <h2>
                    <Link to={`/os/${o.id}`}>OS #{o.id}</Link> · {dataHora(o.data_abertura)}
                  </h2>
                  <div>
                    <StatusBadge status={o.status} />{' '}
                    <strong>{moeda(o.valor_total)}</strong>
                  </div>
                </div>
                <p style={{ whiteSpace: 'pre-wrap', marginBottom: 10 }}>{o.descricao_problema}</p>
                {o.itens.length > 0 && (
                  <ul className="lista-itens">
                    {o.itens.map((i) => (
                      <li key={i.id}>
                        {i.quantidade}× {i.descricao}
                        <span className="muted"> ({i.tipo}) — {moeda(i.quantidade * i.valor_unitario)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {o.data_conclusao && <p className="muted">Concluída em {dataHora(o.data_conclusao)}</p>}
              </div>
            ))
          )}
        </>
      )}
    </>
  );
}
