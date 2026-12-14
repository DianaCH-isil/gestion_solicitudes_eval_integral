// Responde un error sin filtrar al navegador el mensaje interno (error.message).
// El detalle técnico solo se registra en el servidor.
function responderError(res, error, statusPorDefecto, titulo) {
  console.error(`[${titulo}]`, error?.message || error);

  if (error?.code === 11000) {
    return res.status(409).json({
      error: titulo,
      mensaje: 'Ya existe un registro con esos datos.'
    });
  }

  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return res.status(400).json({
      error: titulo,
      mensaje: 'Los datos enviados no son válidos.'
    });
  }

  return res.status(statusPorDefecto).json({
    error: titulo,
    mensaje:
      statusPorDefecto >= 500
        ? 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.'
        : 'No se pudo completar la operación.'
  });
}

module.exports = { responderError };
