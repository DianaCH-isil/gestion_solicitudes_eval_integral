const { responderError } = require('../utils/errores');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const Usuario = require('../models/usuario');
const { generarTokenCsrf } = require('../middlewares/csrf');

const DURACION_SESION_MS = 2 * 60 * 60 * 1000;

// En producción el frontend (Vercel) y el backend (Render) viven en dominios
// distintos, así que las cookies deben viajar en peticiones cross-site:
// SameSite=None + Secure. En localhost ambos son el mismo sitio y se mantiene
// Lax. Render define RENDER=true automáticamente; se usa como respaldo por si
// NODE_ENV no está configurado en el panel.
const esProduccion =
  process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

const opcionesCookie = {
  secure: esProduccion,
  sameSite: esProduccion ? 'none' : 'lax',
  path: '/'
};

const opcionesCookieToken = { ...opcionesCookie, httpOnly: true };
const opcionesCookieCsrf = { ...opcionesCookie, httpOnly: false };


function generarToken(usuario) {
  return jwt.sign(
    {
      sub: usuario._id.toString(),
      correo: usuario.correo,
      rol: usuario.rol
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

exports.registrar = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ error: 'Error de validación', detalles: errores.array() });
  }

  try {
    const { nombre, correo, password } = req.body;

    const existente = await Usuario.findOne({ correo: correo.toLowerCase() });
    if (existente) {
      return res.status(409).json({
        error: 'Correo duplicado',
        mensaje: 'Ya existe un usuario registrado con ese correo.'
      });
    }

    const nuevoUsuario = new Usuario({ nombre, correo, password, rol: 'estudiante' });
    await nuevoUsuario.save(); // el pre-save hashea la contraseña

    return res.status(201).json({
      mensaje: 'Usuario registrado correctamente',
      usuario: nuevoUsuario.toJSON()
    });
  } catch (error) {
    return responderError(res, error, 500, 'Error al registrar');
  }
};


exports.login = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ error: 'Error de validación', detalles: errores.array() });
  }

  try {
    const { correo, password } = req.body;
    const usuario = await Usuario.findOne({ correo: correo.toLowerCase() });

    if (!usuario) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    const ok = await usuario.compararPassword(password);
    if (!ok) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    const token = generarToken(usuario);
    const csrfToken = generarTokenCsrf();

    res.cookie('token', token, { ...opcionesCookieToken, maxAge: DURACION_SESION_MS });
    res.cookie('csrfToken', csrfToken, { ...opcionesCookieCsrf, maxAge: DURACION_SESION_MS });

    // El frontend está en otro dominio y no puede leer la cookie csrfToken con
    // document.cookie: por eso el token también viaja en el cuerpo. La cookie
    // sigue siendo la fuente de verdad que valida el middleware CSRF.
    return res.status(200).json({
      mensaje: 'Inicio de sesión exitoso',
      usuario: usuario.toJSON(),
      csrfToken
    });
  } catch (error) {
    return responderError(res, error, 500, 'Error al iniciar sesión');
  }
};

exports.logout = (_req, res) => {
  res.clearCookie('token', opcionesCookieToken);
  res.clearCookie('csrfToken', opcionesCookieCsrf);
  return res.status(200).json({ mensaje: 'Sesión cerrada correctamente' });
};

exports.perfil = async (req, res) => {
  return res.status(200).json({ usuario: req.usuario.toJSON() });
};

// Rehidrata el token CSRF en el frontend cuando se pierde el sessionStorage
// (pestaña nueva, recarga o reinicio del navegador). No genera tokens: si no
// hay sesión activa simplemente devuelve null.
exports.csrf = (req, res) => {
  return res.status(200).json({ csrfToken: req.cookies?.csrfToken || null });
};
