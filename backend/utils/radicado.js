const Contador = require('../models/contador');
const Solicitud = require('../models/solicitud');

const PREFIJO_RADICADO = 'SOL';

/**
 * Devuelve el año con el que se construye el código (SOL-AAAA-NNN).
 */
function obtenerAnioActual() {
  return new Date().getFullYear();
}

/**
 * Busca el número más alto que ya exista en la base para un prefijo dado.
 *
 * Sirve para inicializar/migrar el contador cuando la base ya tiene códigos
 * creados antes de este cambio. El cálculo se hace en JavaScript porque los
 * códigos tienen un prefijo fijo y el volumen de este proyecto es pequeño.
 */
async function obtenerMaximoSecuencia(prefijo) {
  const documentos = await Solicitud.find(
    { codigoRadicado: { $regex: `^${prefijo}\\d+$` } },
    { codigoRadicado: 1, _id: 0 }
  ).lean();

  return documentos.reduce((maximo, { codigoRadicado }) => {
    const numero = Number.parseInt(String(codigoRadicado).slice(prefijo.length), 10);
    return Number.isFinite(numero) && numero > maximo ? numero : maximo;
  }, 0);
}

/**
 * Genera el siguiente código correlativo del año en curso.
 *
 * Usa un documento contador y una actualización atómica con pipeline:
 *   secuencia = max(secuencia_actual, maximo_existente) + 1
 *
 * De este modo:
 *  - dos peticiones simultáneas nunca reciben el mismo número;
 *  - borrar solicitudes no reinicia ni repite el correlativo;
 *  - si la base ya tenía códigos del año, el contador continúa desde el mayor.
 */
async function generarProximoRadicado() {
  const anio = obtenerAnioActual();
  const clave = `radicado-${anio}`;
  const prefijo = `${PREFIJO_RADICADO}-${anio}-`;
  const maximoExistente = await obtenerMaximoSecuencia(prefijo);

  const contador = await Contador.findOneAndUpdate(
    { _id: clave },
    [
      {
        $set: {
          secuencia: {
            $add: [{ $max: [{ $ifNull: ['$secuencia', 0] }, maximoExistente] }, 1]
          }
        }
      }
    ],
    { returnDocument: 'after', upsert: true, updatePipeline: true }
  );

  return `${prefijo}${String(contador.secuencia).padStart(3, '0')}`;
}

/**
 * Detecta el error de índice único de MongoDB (código 11000).
 */
function esErrorDuplicado(error) {
  return error?.code === 11000 || error?.code === 11001;
}

module.exports = {
  generarProximoRadicado,
  obtenerMaximoSecuencia,
  esErrorDuplicado,
  obtenerAnioActual
};
