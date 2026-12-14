const express = require('express');
const router = express.Router();
const {
  listarUsuarios,
  obtenerUsuario,
  crearUsuario,
  modificarUsuario,
  eliminarUsuario
} = require('../controllers/usuarioController');
const { verificarToken, verificarRol } = require('../middlewares/auth');
const { verificarCsrf } = require('../middlewares/csrf');
const v = require('../middlewares/validaciones');

router.use(verificarToken, verificarRol('administrador'));
router.use(verificarCsrf);

router.get('/', listarUsuarios);
router.get('/:id', v.idUsuario, obtenerUsuario);
router.post('/', v.crearUsuario, crearUsuario);
router.put('/:id', v.modificarUsuario, modificarUsuario);
router.delete('/:id', v.idUsuario, eliminarUsuario);

module.exports = router;

