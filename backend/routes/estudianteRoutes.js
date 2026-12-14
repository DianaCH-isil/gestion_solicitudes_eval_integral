const express = require('express');
const router = express.Router();
const {
  listarEstudiantes,
  obtenerEstudiantePorCodigo,
  crearEstudiante,
  modificarEstudiante,
  eliminarEstudiante
} = require('../controllers/estudianteController');
const { verificarToken, verificarRol } = require('../middlewares/auth');
const { verificarCsrf } = require('../middlewares/csrf');
const v = require('../middlewares/validaciones');

router.use(verificarToken, verificarRol('administrador'));
router.use(verificarCsrf);

router.get('/', listarEstudiantes);
router.get('/:codigo', v.buscarEstudiante, obtenerEstudiantePorCodigo);

router.post('/', v.crearEstudiante, crearEstudiante);
router.put('/:id', v.modificarEstudiante, modificarEstudiante);
router.delete('/:id', v.idEstudiante, eliminarEstudiante);

module.exports = router;

