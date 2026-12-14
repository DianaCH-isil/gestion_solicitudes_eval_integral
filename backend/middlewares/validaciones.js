const { body, param, validationResult } = require('express-validator');

const ROLES = ['estudiante', 'administrador', 'personal'];

// Responde 400 con el mismo formato que usa el resto de la API.
function validar(req, res, next) {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ error: 'Error de validación', detalles: errores.array() });
  }
  return next();
}

const idMongo = param('id').isMongoId().withMessage('El id no es válido');

/* ---------------------------- Usuarios ---------------------------- */
const crearUsuario = [
  body('nombre').isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('correo').isEmail().withMessage('Debe ser un correo válido').normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 72 })
    .withMessage('La contraseña debe tener entre 8 y 72 caracteres'),
  body('rol').optional().isIn(ROLES).withMessage(`El rol debe ser: ${ROLES.join(', ')}`),
  validar
];

const modificarUsuario = [
  idMongo,
  body('nombre').optional().isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('correo').optional().isEmail().withMessage('Debe ser un correo válido').normalizeEmail(),
  body('password').optional().isString().isLength({ min: 8, max: 72 })
    .withMessage('La contraseña debe tener entre 8 y 72 caracteres'),
  body('rol').optional().isIn(ROLES).withMessage(`El rol debe ser: ${ROLES.join(', ')}`),
  validar
];

const idUsuario = [idMongo, validar];

/* --------------------------- Estudiantes -------------------------- */
const codigoEstudiante = param('codigo')
  .matches(/^[A-Za-z0-9-]{3,20}$/)
  .withMessage('El código del estudiante no es válido');

const crearEstudiante = [
  body('codigo').isString().trim().matches(/^[A-Za-z0-9-]{3,20}$/)
    .withMessage('El código debe tener entre 3 y 20 letras, números o guiones'),
  body('nombre').isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('carrera').isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('La carrera debe tener entre 2 y 100 caracteres'),
  body('email').isEmail().withMessage('Debe ser un correo válido').normalizeEmail(),
  body('usuarioId').optional({ values: 'null' }).isMongoId()
    .withMessage('usuarioId no es válido'),
  validar
];

const modificarEstudiante = [
  idMongo,
  body('nombre').optional().isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('carrera').optional().isString().trim().isLength({ min: 2, max: 100 })
    .withMessage('La carrera debe tener entre 2 y 100 caracteres'),
  validar
];

const buscarEstudiante = [codigoEstudiante, validar];
const idEstudiante = [idMongo, validar];

module.exports = {
  validar,
  crearUsuario,
  modificarUsuario,
  idUsuario,
  crearEstudiante,
  modificarEstudiante,
  buscarEstudiante,
  idEstudiante
};
