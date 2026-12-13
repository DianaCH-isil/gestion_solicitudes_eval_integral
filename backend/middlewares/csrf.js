const crypto = require('crypto');

function generarTokenCsrf() {
  return crypto.randomBytes(32).toString('hex');
}

const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

function verificarCsrf(req, res, next) {
  if (METODOS_SEGUROS.includes(req.method)) return next();

  const tokenCookie = req.cookies?.csrfToken;
  const tokenCabecera = req.get('X-CSRF-Token');

  if (!tokenCookie || !tokenCabecera) {
    return res.status(403).json({
      error: 'Token CSRF inválido',
      mensaje: 'Debe enviar el token CSRF en la cabecera X-CSRF-Token'
    });
  }

  const a = Buffer.from(tokenCookie);
  const b = Buffer.from(tokenCabecera);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({
      error: 'Token CSRF inválido',
      mensaje: 'El token CSRF no coincide'
    });
  }

  next();
}

module.exports = { generarTokenCsrf, verificarCsrf };
