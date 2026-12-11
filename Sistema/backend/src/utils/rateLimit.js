const { httpError } = require('./http');

// Limitador simples em memória (suficiente para uma única instância da API)
module.exports = function rateLimit({ max, janelaMs, mensagem }) {
  const registros = new Map();

  setInterval(() => {
    const agora = Date.now();
    for (const [k, r] of registros) if (r.expira < agora) registros.delete(k);
  }, janelaMs).unref();

  return (req, res, next) => {
    const chave = req.ip;
    const agora = Date.now();
    const r = registros.get(chave);

    if (!r || r.expira < agora) {
      registros.set(chave, { n: 1, expira: agora + janelaMs });
      return next();
    }
    r.n += 1;
    if (r.n > max) return next(httpError(429, mensagem || 'Muitas tentativas. Aguarde alguns minutos.'));
    next();
  };
};
