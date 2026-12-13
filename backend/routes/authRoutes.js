const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { registrar, login, logout, perfil } = require('../controllers/authController');
const { verificarToken } = require('../middlewares/auth');
const { verificarCsrf } = require('../middlewares/csrf');

router.post(
  '/register',
  [
    body('nombre').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('correo').isEmail().withMessage('Debe ser un correo válido'),
    body('password')
      .isString()
      .isLength({ min: 3 })
      .withMessage('La contraseña debe tener al menos 3 caracteres'),
    body('rol')
      .optional()
      .equals('estudiante')
      .withMessage('El registro público solo permite el rol estudiante')
  ],
  registrar
);

router.post(
  '/login',
  [
    body('correo').isEmail().withMessage('Debe ser un correo válido'),
    body('password').isString().notEmpty().withMessage('La contraseña es obligatoria')
  ],
  login
);

router.post('/logout', verificarCsrf, logout);

router.get('/me', verificarToken, perfil);

module.exports = router;
