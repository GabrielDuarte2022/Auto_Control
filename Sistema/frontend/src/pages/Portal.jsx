import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import { portalApi } from '../services/api.js';
import { data as fData, dataHora, formatarPlaca, moeda } from '../utils/format.js';

// Linguagem simples para o cliente
const ETAPAS = [
  { status: 'Em Aberto', rotulo: 'Recebido' },
  { status: 'Em Andamento', rotulo: 'Em reparo' },
  { status: 'Concluído', rotulo: 'Pronto' },
];

const pad = (n) => String(n).padStart(2, '0');
const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function Portal() {
  const toast = useToast();
  const [form, setForm] = useState({ placa: '', telefone: '' });
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [dia, setDia] = useState('');
  const [livres, setLivres] = useState([]);
  const [hora, setHora] = useState('');
  const [servico, setServico] = useState('');
  const [obs, setObs] = useState('');
  const [agendando, setAgendando] = useState(false);

  async function consultar(e) {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      setDados(await portalApi.consultar(form));
    } catch (err) {
      setDados(null);
      setErro(err.mensagem);
    } finally {
      setLoading(false);
    }
  }

  async function carregarHorarios(d) {
    setHora('');
    if (!d) return setLivres([]);
    try {
      setLivres((await portalApi.horarios(d)).livres);
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  useEffect(() => {
    carregarHorarios(dia);
  }, [dia]);

  async function agendar(e) {
    e.preventDefault();
    if (!dia || !hora) return toast.erro('Escolha o dia e o horário.');
    setAgendando(true);
    try {
      setDados(await portalApi.agendar({ ...form, data_hora: `${dia}T${hora}`, servico, observacoes: obs }));
      toast.sucesso('Horário agendado com sucesso!');
      setServico('');
      setObs('');
      carregarHorarios(dia);
    } catch (err) {
      toast.erro(err.mensagem);
      carregarHorarios(dia);
    } finally {
      setAgendando(false);
    }
  }

  async function cancelar(id) {
    if (!window.confirm('Cancelar este agendamento?')) return;
    try {
      setDados(await portalApi.cancelar(id, form));
      toast.sucesso('Agendamento cancelado.');
      carregarHorarios(dia);
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  return (
    <div className="publico-wrap portal">
      <div className="portal-conteudo">
        <div className="login-topo">
          <span className="brand-icon">⚙️</span>
          <h1>Oficina Mecânica Caverley</h1>
          <p className="muted">Acompanhe o seu veículo e agende um horário</p>
        </div>

        <form className="card" onSubmit={consultar}>
          <div className="form-grid">
            <div className="campo">
              <label>Placa do veículo</label>
              <input
                value={form.placa}
                onChange={(e) => setForm({ ...form, placa: formatarPlaca(e.target.value) })}
                placeholder="ABC1D23"
                required
              />
            </div>
            <div className="campo">
              <label>Telefone cadastrado (com DDD)</label>
              <input
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                placeholder="(31) 99999-9999"
                required
              />
            </div>
          </div>
          {erro && <p className="erro-form" style={{ marginTop: 12 }}>{erro}</p>}
          <div className="form-acoes">
            <button className="btn btn-primary" disabled={loading}>{loading ? 'Consultando...' : 'Consultar'}</button>
          </div>
        </form>

        {dados && (
          <>
            <div className="card">
              <h2>Olá, {dados.cliente}!</h2>
              <p>
                <strong>{dados.veiculo.placa}</strong> · {dados.veiculo.marca} {dados.veiculo.modelo}
              </p>
            </div>

            <h2 style={{ margin: '4px 0 12px' }}>Seus serviços</h2>
            {dados.ordens_servico.length === 0 && (
              <div className="card"><p className="muted">Nenhum serviço registrado para este veículo.</p></div>
            )}
            {dados.ordens_servico.map((o) => {
              const atual = ETAPAS.findIndex((e) => e.status === o.status);
              return (
                <div className="card" key={o.id}>
                  <div className="dia-topo">
                    <strong>OS #{o.id} · {fData(o.data_abertura)}</strong>
                    <strong>{moeda(o.valor_total)}</strong>
                  </div>
                  <p style={{ margin: '4px 0 14px', whiteSpace: 'pre-wrap' }}>{o.descricao_problema}</p>
                  <div className="etapas">
                    {ETAPAS.map((e, i) => (
                      <div key={e.status} className={`etapa ${i <= atual ? 'feita' : ''} ${i === atual ? 'atual' : ''}`}>
                        <span className="etapa-bola">{i < atual || o.status === 'Concluído' ? '✓' : i + 1}</span>
                        <span>{e.rotulo}</span>
                      </div>
                    ))}
                  </div>
                  {o.status === 'Concluído' && (
                    <p className="muted" style={{ marginTop: 10 }}>
                      Seu veículo está pronto para retirada
                      {o.data_conclusao ? ` desde ${dataHora(o.data_conclusao)}` : ''}.
                    </p>
                  )}
                </div>
              );
            })}

            <h2 style={{ margin: '20px 0 12px' }}>Seus agendamentos</h2>
            {dados.agendamentos.length === 0 ? (
              <div className="card"><p className="muted">Você não tem horários agendados.</p></div>
            ) : (
              dados.agendamentos.map((a) => (
                <div className="card dia-topo" key={a.id}>
                  <div>
                    <strong>{dataHora(a.data_hora)}</strong>
                    <div className="muted">{a.servico}</div>
                  </div>
                  <button className="btn btn-sm btn-perigo" onClick={() => cancelar(a.id)}>Cancelar</button>
                </div>
              ))
            )}

            <form className="card" onSubmit={agendar}>
              <h2>Agendar um horário</h2>
              <div className="form-grid">
                <div className="campo">
                  <label>Dia</label>
                  <input type="date" min={hojeISO()} value={dia} onChange={(e) => setDia(e.target.value)} required />
                </div>
                <div className="campo">
                  <label>Serviço desejado</label>
                  <input value={servico} onChange={(e) => setServico(e.target.value)} maxLength={100} placeholder="Ex.: Troca de óleo" required />
                </div>
                <div className="campo full">
                  <label>Horários disponíveis</label>
                  {!dia ? (
                    <span className="muted">Escolha um dia para ver os horários.</span>
                  ) : livres.length === 0 ? (
                    <span className="muted">Sem horários livres neste dia (domingo fechado).</span>
                  ) : (
                    <div className="slots">
                      {livres.map((h) => (
                        <button
                          type="button"
                          key={h}
                          className={`btn btn-sm ${hora === h ? 'btn-primary' : ''}`}
                          onClick={() => setHora(h)}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="campo full">
                  <label>Observações (opcional)</label>
                  <textarea value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
                </div>
              </div>
              <div className="form-acoes">
                <button className="btn btn-primary" disabled={agendando || !hora}>
                  {agendando ? 'Agendando...' : 'Confirmar agendamento'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
