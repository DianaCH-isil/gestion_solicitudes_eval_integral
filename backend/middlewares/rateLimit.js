const { rateLimit } = require('express-rate-limit');

// Limita los intentos de login por IP para frenar ataques de fuerza bruta.
// Render está detrás de un proxy: server.js ya define app.set('trust proxy', 1).
const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: Number(process.env.LOGIN_MAX_INTENTOS) || 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Demasiados intentos',
    mensaje: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en unos minutos.'
  }
});

module.exports = { limitarLogin };
