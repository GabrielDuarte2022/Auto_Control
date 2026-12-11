import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Loading from '../components/Loading.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { agendaApi, osApi, veiculosApi } from '../services/api.js';
import { paraInputDataHora } from '../utils/format.js';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function segundaDaSemana(d) {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  x.setHours(0, 0, 0, 0);
  return x;
}

const VAZIO = { veiculo_id: '', data_hora: '', servico: '', observacoes: '' };

export default function Agenda() {
  const toast = useToast();
  const navigate = useNavigate();

  const [inicio, setInicio] = useState(segundaDaSemana(new Date()));
  const [itens, setItens] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [editando, setEditando] = useState(null); // agendamento em edição
  const [salvando, setSalvando] = useState(false);

  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(d.getDate() + i);
    return d;
  });

  async function carregar() {
    try {
      const fim = dias[6];
      const [ag, v] = await Promise.all([
        agendaApi.listar(`${ymd(inicio)}T00:00:00`, `${ymd(fim)}T23:59:59`),
        veiculosApi.listar(),
      ]);
      setItens(ag);
      setVeiculos(v);
    } catch (e) {
      toast.erro(e.mensagem);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [inicio]);

  function mudarSemana(delta) {
    const d = new Date(inicio);
    d.setDate(d.getDate() + delta * 7);
    setInicio(d);
  }

  function abrirNovo(dia) {
    const base = dia ? new Date(dia) : new Date();
    base.setHours(8, 0, 0, 0);
    setForm({ ...VAZIO, data_hora: paraInputDataHora(base) });
    setEditando(null);
    setModal(true);
  }

  function abrirEdicao(a) {
    setForm({
      veiculo_id: String(a.veiculo_id),
      data_hora: paraInputDataHora(a.data_hora),
      servico: a.servico,
      observacoes: a.observacoes || '',
    });
    setEditando(a);
    setModal(true);
  }

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function salvar(e) {
    e.preventDefault();
    setSalvando(true);
    const dados = { ...form, veiculo_id: Number(form.veiculo_id) };
    try {
      if (editando) await agendaApi.atualizar(editando.id, { ...dados, status: editando.status });
      else await agendaApi.criar(dados);
      toast.sucesso(editando ? 'Agendamento atualizado.' : 'Agendamento criado.');
      setModal(false);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem); // inclui aviso de horário já ocupado
    } finally {
      setSalvando(false);
    }
  }

  async function mudarStatus(a, status) {
    try {
      await agendaApi.atualizar(a.id, {
        veiculo_id: a.veiculo_id,
        data_hora: paraInputDataHora(a.data_hora),
        servico: a.servico,
        observacoes: a.observacoes,
        status,
      });
      toast.sucesso(`Agendamento ${status.toLowerCase()}.`);
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  async function gerarOS(a) {
    if (!window.confirm(`Abrir uma OS para ${a.placa} com base neste agendamento?`)) return;
    try {
      const nova = await osApi.criar({
        veiculo_id: a.veiculo_id,
        descricao_problema: a.servico + (a.observacoes ? ` — ${a.observacoes}` : ''),
      });
      await agendaApi.atualizar(a.id, {
        veiculo_id: a.veiculo_id,
        data_hora: paraInputDataHora(a.data_hora),
        servico: a.servico,
        observacoes: a.observacoes,
        status: 'Concluído',
      });
      toast.sucesso(`OS #${nova.id} aberta.`);
      navigate(`/os/${nova.id}`);
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  async function remover(a) {
    if (!window.confirm('Excluir este agendamento?')) return;
    try {
      await agendaApi.remover(a.id);
      toast.sucesso('Agendamento excluído.');
      carregar();
    } catch (err) {
      toast.erro(err.mensagem);
    }
  }

  const hoje = ymd(new Date());
  const rotuloSemana = `${dias[0].toLocaleDateString('pt-BR')} a ${dias[6].toLocaleDateString('pt-BR')}`;

  return (
    <>
      <PageHeader titulo="Agenda" subtitulo="Horários não podem se sobrepor: o sistema bloqueia conflitos">
        <button className="btn" onClick={() => mudarSemana(-1)}>‹</button>
        <strong>{rotuloSemana}</strong>
        <button className="btn" onClick={() => mudarSemana(1)}>›</button>
        <button className="btn" onClick={() => setInicio(segundaDaSemana(new Date()))}>Hoje</button>
        <button className="btn btn-primary" onClick={() => abrirNovo()}>+ Agendar</button>
      </PageHeader>

      {loading ? (
        <Loading />
      ) : (
        dias.map((d) => {
          const doDia = itens.filter((a) => ymd(new Date(a.data_hora)) === ymd(d));
          return (
            <div key={ymd(d)} className={`card dia ${ymd(d) === hoje ? 'dia-hoje' : ''}`}>
              <div className="dia-topo">
                <h2>
                  {d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}
                  {ymd(d) === hoje && <span className="badge badge-andamento" style={{ marginLeft: 8 }}>hoje</span>}
                </h2>
                <button className="btn btn-sm" onClick={() => abrirNovo(d)}>+ Horário</button>
              </div>

              {doDia.length === 0 ? (
                <p className="muted">Sem agendamentos.</p>
              ) : (
                doDia.map((a) => (
                  <div key={a.id} className={`agenda-item ${a.status === 'Cancelado' ? 'cancelado' : ''}`}>
                    <div className="agenda-hora">
                      {new Date(a.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="agenda-info">
                      <strong>{a.servico}</strong>
                      <div className="muted">
                        {a.placa} · {a.modelo} · {a.cliente_nome} · {a.cliente_telefone}
                      </div>
                      {a.observacoes && <div className="muted">Obs.: {a.observacoes}</div>}
                    </div>
                    <div className="agenda-acoes">
                      <StatusBadge status={a.status} />
                      {a.status === 'Agendado' && (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => gerarOS(a)}>Gerar OS</button>
                          <button className="btn btn-sm" onClick={() => abrirEdicao(a)}>Editar</button>
                          <button className="btn btn-sm" onClick={() => mudarStatus(a, 'Cancelado')}>Cancelar</button>
                        </>
                      )}
                      {a.status === 'Cancelado' && (
                        <button className="btn btn-sm" onClick={() => mudarStatus(a, 'Agendado')}>Reativar</button>
                      )}
                      <button className="btn btn-sm btn-perigo" onClick={() => remover(a)}>Excluir</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })
      )}

      <Modal aberto={modal} titulo={editando ? 'Editar agendamento' : 'Novo agendamento'} onFechar={() => setModal(false)}>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo full">
              <label>Veículo *</label>
              <select value={form.veiculo_id} onChange={alterar('veiculo_id')} required>
                <option value="">Selecione...</option>
                {veiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.placa} — {v.marca} {v.modelo} ({v.cliente_nome})
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label>Data e hora *</label>
              <input type="datetime-local" value={form.data_hora} onChange={alterar('data_hora')} required />
            </div>
            <div className="campo">
              <label>Serviço *</label>
              <input value={form.servico} onChange={alterar('servico')} required maxLength={100} placeholder="Ex.: Revisão 40.000 km" />
            </div>
            <div className="campo full">
              <label>Observações</label>
              <textarea value={form.observacoes} onChange={alterar('observacoes')} />
            </div>
          </div>
          <div className="form-acoes">
            <button type="button" className="btn" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn btn-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
