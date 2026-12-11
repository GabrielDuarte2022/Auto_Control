// Cria um erro com status HTTP
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Encaminha erros de funções async para o middleware de erro
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Middleware global de tratamento de erros
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.status) return res.status(err.status).json({ erro: err.message });

  // Códigos de erro do PostgreSQL
  switch (err.code) {
    case '23505': return res.status(409).json({ erro: 'Registro duplicado (valor já cadastrado).' });
    case '23503': return res.status(409).json({ erro: 'Operação bloqueada: existem registros vinculados.' });
    case '23502': return res.status(400).json({ erro: 'Campo obrigatório não informado.' });
    case '23514': return res.status(400).json({ erro: 'Valor inválido para um dos campos.' });
    case '22P02': return res.status(400).json({ erro: 'Formato de dado inválido.' });
  }
  res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { httpError, wrap, errorHandler };
