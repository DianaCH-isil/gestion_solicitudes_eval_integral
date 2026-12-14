require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { connectDB, disconnectDB, baseDeDatosConectada } = require('./config/database');
const { sembrar } = require('./seed/seedData');

const authRoutes = require('./routes/authRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const estudianteRoutes = require('./routes/estudianteRoutes');
const solicitudRoutes = require('./routes/solicitudRoutes');
//const metricasRoutes = require('./routes/metricasRoutes');
const alumnoRoutes = require('./routes/alumnoRoutes');

const app = express();
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

/* ===================== Logger interno =========================== */
const serverLogger = {
  info(mensaje, meta = {}) {
    if (!IS_PRODUCTION) {
      console.info(`[API_INFO] ${new Date().toISOString()} - ${mensaje}`, meta);
    }
  },
  warn(mensaje, meta = {}) {
    console.warn(`[API_WARN] ${new Date().toISOString()} - ${mensaje}`, meta);
  },
  error(mensaje, meta = {}) {
    console.error(`[API_ERROR] ${new Date().toISOString()} - ${mensaje}`, meta);
  }
};

/* ===================== Seguridad base y Helmet ================== */
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render está detrás de un proxy inverso.

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
  })
);

/* ===================== CORS ===================================== */
// Orígenes permitidos: estrictamente la URL del frontend en Vercel
// (FRONTEND_URL / CORS_ORIGINS) y localhost únicamente en desarrollo.
function obtenerOrigenesPermitidos() {
  const porDefecto = IS_PRODUCTION
    ? []
    : [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001'
      ];

  const configurados = [process.env.FRONTEND_URL, process.env.CORS_ORIGINS]
    .filter(Boolean)
    .join(',')
    .split(',')
    .map((origen) => origen.trim().replace(/\/+$/, ''))
    .filter((origen) => origen && origen !== '*');

  return [...new Set([...porDefecto, ...configurados])];
}

const origenesPermitidos = obtenerOrigenesPermitidos();

app.use(
  cors({
    origin(origen, callback) {
      // Sin cabecera Origin: healthchecks de Render o llamadas entre servidores.
      if (!origen) {
        return callback(null, true);
      }

      const origenNormalizado = origen.trim().replace(/\/+$/, '');
      if (origenesPermitidos.includes(origenNormalizado)) {
        return callback(null, true);
      }

      serverLogger.warn('Origen bloqueado por política CORS', {
        origin: origenNormalizado
      });

      const error = new Error('Origen no permitido por CORS');
      error.status = 403;
      error.isCorsError = true;
      return callback(error);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
  })
);

/* ===================== Middlewares ============================== */
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(morgan(IS_PRODUCTION ? 'combined' : 'dev'));

/* ===================== Health check ============================= */
app.get('/api/health', (_req, res) => {
  const conectada = baseDeDatosConectada();

  res.status(conectada ? 200 : 503).json({
    estado: conectada ? 'OK' : 'DEGRADADO',
    servicio: 'API REST - Gestión de Solicitudes Académicas ISIL',
    version: '1.0.0',
    baseDeDatos: conectada ? 'conectada' : 'desconectada',
    entorno: process.env.NODE_ENV || 'development',
    uptimeSegundos: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

/* ===================== Rutas REST =============================== */
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/estudiantes', estudianteRoutes);
app.use('/api/solicitudes', solicitudRoutes);
//app.use('/api/metricas', metricasRoutes);
app.use('/api/admin/alumnos', alumnoRoutes);

/* ===================== 404 ====================================== */
app.use((req, res) => {
  serverLogger.warn('Ruta no encontrada', {
    method: req.method,
    path: req.originalUrl
  });

  res.status(404).json({
    error: 'Ruta no encontrada',
    mensaje: 'El recurso solicitado no existe.'
  });
});

/* ===================== Manejo de errores ======================== */
app.use((error, req, res, _next) => {
  const rawStatus = Number(error?.status || error?.statusCode);
  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;

  serverLogger.error('Error capturado en Express', {
    method: req.method,
    path: req.originalUrl,
    status,
    nombre: error?.name || 'Error',
    detalle: error?.message || 'Sin detalle'
  });

  if (error?.isCorsError || status === 403) {
    return res.status(403).json({
      error: 'Acceso denegado',
      mensaje: 'No tienes autorización o el origen no está permitido por CORS.'
    });
  }

  return res.status(status).json({
    error: status >= 500 ? 'Error interno del servidor' : 'Solicitud inválida',
    mensaje:
      status >= 500
        ? 'Ocurrió un error interno al procesar la solicitud.'
        : 'No se pudo procesar la solicitud con los datos enviados.'
  });
});

/* ===================== Arranque ================================= */
async function iniciarServidor() {
  try {
    await connectDB();

    if (process.env.SEED_DB === 'true') {
      serverLogger.info('SEED_DB=true: cargando datos iniciales...');
      await sembrar();
    } else {
      serverLogger.info('Seed omitido (SEED_DB no es "true").');
    }

    const PORT = Number(process.env.PORT) || 3000;
    const HOST = process.env.HOST || '0.0.0.0';

    const servidor = app.listen(PORT, HOST, () => {
      console.log('================================================================');
      console.log('🚀 API REST de Solicitudes Académicas ISIL ejecutándose');
      console.log(`📡 Escuchando en http://${HOST}:${PORT}`);
      console.log(`🌐 Orígenes CORS permitidos: ${origenesPermitidos.join(', ') || '(ninguno configurado)'}`);
      console.log('================================================================');
    });

    // Render envía SIGTERM al reiniciar o detener el servicio.
    let cerrando = false;
    const cerrarServidor = async (senal) => {
      if (cerrando) return;
      cerrando = true;
      serverLogger.warn(`${senal} recibido: cerrando servidor...`);

      servidor.close(async () => {
        try {
          await disconnectDB();
          serverLogger.info('Conexión con MongoDB cerrada. Proceso finalizado.');
          process.exit(0);
        } catch (err) {
          serverLogger.error('Error al cerrar MongoDB', { detalle: err?.message });
          process.exit(1);
        }
      });

      setTimeout(() => {
        serverLogger.error('Cierre forzado después de 10 segundos.');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGTERM', () => cerrarServidor('SIGTERM'));
    process.on('SIGINT', () => cerrarServidor('SIGINT'));

    return servidor;
  } catch (err) {
    serverLogger.error('Error al iniciar el servidor', {
      detalle: err?.message || 'Error desconocido'
    });
    process.exit(1);
  }
}

if (require.main === module) {
  iniciarServidor();
}

module.exports = { app, iniciarServidor };
