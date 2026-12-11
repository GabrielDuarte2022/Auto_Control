import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { dashboardApi } from '../services/api.js';
import { moeda } from '../utils/format.js';

const STATUS = ['Em Aberto', 'Em Andamento', 'Concluído'];
const mesLabel = (m) => `${m.slice(5, 7)}/${m.slice(2, 4)}`; // 2026-10 -> 10/26

export default function Dashboard() {
  const toast = useToast();
  const [resumo, setResumo] = useState(null);
  const [mensal, setMensal] = useState([]);
  const [vendidos, setVendidos] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [r, m, v] = await Promise.all([
          dashboardApi.resumo(),
          dashboardApi.faturamentoMensal(),
          dashboardApi.maisVendidos(),
        ]);
        setResumo(r);
        setMensal(m);
        setVendidos(v);
      } catch (e) {
        toast.erro(e.mensagem);
      }
    })();
  }, []);

  if (!resumo) return <Loading />;

  const contagem = (s) => resumo.os_por_status.find((x) => x.status === s)?.total || 0;
  const max = Math.max(...mensal.map((d) => d.faturamento), 1);

  return (
    <>
      <PageHeader titulo="Dashboard" subtitulo="Visão geral da oficina no mês atual" />

      <div className="grid grid-4">
        <div className="card stat">
          <span className="rotulo">Faturamento do mês</span>
          <span className="valor">{moeda(resumo.faturamento_mes)}</span>
          <span className="muted">OS concluídas</span>
        </div>
        <div className="card stat">
          <span className="rotulo">Lucro estimado do mês</span>
          <span className="valor" style={{ color: 'var(--cor-sucesso)' }}>{moeda(resumo.lucro_mes)}</span>
          <span className="muted">venda − custo das peças</span>
        </div>
        <Link to="/agenda" className="card stat">
          <span className="rotulo">Agendamentos hoje</span>
          <span className="valor">{resumo.agendamentos_hoje}</span>
          <span className="muted">Abrir agenda →</span>
        </Link>
        <Link to="/estoque" className="card stat">
          <span className="rotulo">Peças com estoque baixo</span>
          <span className="valor" style={{ color: resumo.pecas_estoque_baixo ? 'var(--cor-erro)' : undefined }}>
            {resumo.pecas_estoque_baixo}
          </span>
          <span className="muted">Ver estoque →</span>
        </Link>
      </div>

      <div className="grid grid-4">
        {STATUS.map((s) => (
          <Link key={s} to="/os" className="card stat">
            <span className="rotulo">OS · {s}</span>
            <span className="valor">{contagem(s)}</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Faturamento dos últimos 6 meses</h2>
          {mensal.length === 0 ? (
            <EmptyState texto="Ainda não há OS concluídas no período." />
          ) : (
            <div className="bars">
              {mensal.map((d) => (
                <div className="bar-col" key={d.mes}>
                  <span className="bar-val">{moeda(d.faturamento)}</span>
                  <div className="bar-area">
                    <div className="bar" style={{ height: `${(d.faturamento / max) * 100}%` }} />
                  </div>
                  <span className="bar-label">{mesLabel(d.mes)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Mais vendidos</h2>
          {vendidos.length === 0 ? (
            <EmptyState texto="Sem dados ainda." />
          ) : (
            <div className="tabela-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Tipo</th>
                    <th className="num">Qtd</th>
                    <th className="num">Receita</th>
                  </tr>
                </thead>
                <tbody>
                  {vendidos.map((v) => (
                    <tr key={`${v.tipo}-${v.descricao}`}>
                      <td>{v.descricao}</td>
                      <td>{v.tipo}</td>
                      <td className="num">{v.quantidade}</td>
                      <td className="num">{moeda(v.receita)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
