const mongoose = require('mongoose');

/**
 * Contador atómico de secuencias.
 *
 * Se usa para generar códigos correlativos (por ejemplo SOL-2026-001) sin
 * depender de countDocuments(). El documento nunca se elimina, así que borrar
 * una solicitud no hace que el siguiente código se repita.
 *
 * _id: identificador de la secuencia, por ejemplo "radicado-2026".
 * secuencia: último número entregado (0 si todavía no se ha generado ninguno).
 */
const contadorSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    secuencia: { type: Number, required: true, default: 0, min: 0 }
  },
  {
    versionKey: false,
    collection: 'contadores'
  }
);

module.exports = mongoose.model('Contador', contadorSchema);
