const router = require('express').Router();
const rateLimit = require('../utils/rateLimit');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const auth = require('../controllers/authController');
const usuarios = require('../controllers/usuariosController');
const portal = require('../controllers/portalController');
const clientes = require('../controllers/clientesController');
const veiculos = require('../controllers/veiculosController');
const os = require('../controllers/osController');
const estoque = require('../controllers/estoqueController');
const agenda = require('../controllers/agendamentosController');
const dash = require('../controllers/dashboardController');

const limiteLogin = rateLimit({ max: 10, janelaMs: 15 * 60 * 1000, mensagem: 'Muitas tentativas de login. Aguarde 15 minutos.' });
const limitePortal = rateLimit({ max: 30, janelaMs: 15 * 60 * 1000 });
const limiteHorarios = rateLimit({ max: 200, janelaMs: 15 * 60 * 1000 });

// ======================= ROTAS PÚBLICAS =======================
router.post('/auth/login', limiteLogin, auth.login);

router.post('/portal/consulta', limitePortal, portal.consultar);
router.get('/portal/horarios', limiteHorarios, portal.horarios);
router.post('/portal/agendar', limitePortal, portal.agendar);
router.post('/portal/agendamentos/:id/cancelar', limitePortal, portal.cancelar);

// ================= A PARTIR DAQUI: EXIGE LOGIN =================
router.use(autenticar);

router.get('/auth/me', auth.me);

// Usuários (somente dono)
router.use('/usuarios', exigirPerfil('dono'));
router.get('/usuarios', usuarios.listar);
router.post('/usuarios', usuarios.criar);
router.put('/usuarios/:id', usuarios.atualizar);
router.delete('/usuarios/:id', usuarios.remover);

// Dashboard financeiro (somente dono)
router.use('/dashboard', exigirPerfil('dono'));
router.get('/dashboard/resumo', dash.resumo);
router.get('/dashboard/faturamento-mensal', dash.faturamentoMensal);
router.get('/dashboard/mais-vendidos', dash.maisVendidos);

// Clientes
router.get('/clientes', clientes.listar);
router.get('/clientes/:id', clientes.obter);
router.post('/clientes', clientes.criar);
router.put('/clientes/:id', clientes.atualizar);
router.delete('/clientes/:id', exigirPerfil('dono'), clientes.remover);

// Veículos
router.get('/veiculos', veiculos.listar);
router.get('/veiculos/placa/:placa/historico', veiculos.historicoPorPlaca);
router.get('/veiculos/:id', veiculos.obter);
router.post('/veiculos', veiculos.criar);
router.put('/veiculos/:id', veiculos.atualizar);
router.delete('/veiculos/:id', exigirPerfil('dono'), veiculos.remover);

// Ordens de Serviço
router.get('/os', os.listar);
router.get('/os/:id', os.obter);
router.post('/os', os.criar);
router.put('/os/:id', os.atualizar);
router.patch('/os/:id/status', os.atualizarStatus);
router.delete('/os/:id', exigirPerfil('dono'), os.remover);
router.post('/os/:id/itens', os.adicionarItem);
router.delete('/os/:id/itens/:itemId', os.removerItem);

// Estoque
router.get('/pecas', estoque.listar);
router.get('/pecas/alertas', estoque.alertas);
router.get('/pecas/:id', estoque.obter);
router.post('/pecas', estoque.criar);
router.put('/pecas/:id', estoque.atualizar);
router.delete('/pecas/:id', exigirPerfil('dono'), estoque.remover);

// Agendamentos
router.get('/agendamentos', agenda.listar);
router.post('/agendamentos', agenda.criar);
router.put('/agendamentos/:id', agenda.atualizar);
router.delete('/agendamentos/:id', agenda.remover);

module.exports = router;
