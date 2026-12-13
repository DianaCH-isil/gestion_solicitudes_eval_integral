const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const Usuario = require('../models/usuario');
const { generarTokenCsrf } = require('../middlewares/csrf');

const DURACION_SESION_MS = 2 * 60 * 60 * 1000;

const opcionesCookie = {
  secure: true,
  sameSite: 'lax',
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
    return res.status(500).json({ error: 'Error al registrar', mensaje: error.message });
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
        mensaje: 'No existe un usuario con ese correo.'
      });
    }

    const ok = await usuario.compararPassword(password);
    if (!ok) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        mensaje: 'La contraseña es incorrecta.'
      });
    }

    const token = generarToken(usuario);

    res.cookie('token', token, { ...opcionesCookieToken, maxAge: DURACION_SESION_MS });
    res.cookie('csrfToken', generarTokenCsrf(), { ...opcionesCookieCsrf, maxAge: DURACION_SESION_MS });

    return res.status(200).json({
      mensaje: 'Inicio de sesión exitoso',
      usuario: usuario.toJSON()
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error al iniciar sesión', mensaje: error.message });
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
