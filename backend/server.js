```javascript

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
const esProduccion = process.env.NODE_ENV === 'production';

const logger = {
  info(mensaje, meta = {}) {
    if (!esProduccion) {
      console.info(`[INFO] ${new Date().toISOString()} - ${mensaje}`, meta);
    }
  },
  warn(mensaje, meta = {}) {
    console.warn(`[WARN] ${new Date().toISOString()} - ${mensaje}`, meta);
  },
  error(mensaje, meta = {}) {
    console.error(`[ERROR] ${new Date().toISOString()} - ${mensaje}`, meta);
  }
};

/* ===================== CORS ===================================== */
// Orígenes permitidos: localhost en desarrollo y la URL del frontend
// desplegado (Vercel) configurada en FRONTEND_URL / CORS_ORIGINS.
function obtenerOrigenesPermitidos() {
  const porDefecto = esProduccion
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
    .map((origen) => origen.trim().replace(/\/$/, ''))
    .filter((origen) => origen && origen !== '*');

  return [...new Set([...porDefecto, ...configurados])];
}

const origenesPermitidos = obtenerOrigenesPermitidos();

app.use(
  cors({
    origin(origen, callback) {
      // Sin cabecera Origin: Postman, curl o llamadas entre servidores.
      if (!origen) {
        return callback(null, true);
      }

      const origenNormalizado = origen.replace(/\/$/, '');
      if (origenesPermitidos.includes(origenNormalizado)) {
        return callback(null, true);
      }

      logger.warn('Origen bloqueado por CORS', { origen: origenNormalizado });
      const error = new Error(`Origen no permitido por CORS: ${origenNormalizado}`);
      error.status = 403;
      return callback(error);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
  })
);

/* ===================== Middlewares ============================== */
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render está detrás de un proxy inverso.
app.use(helmet({
  contentSecurityPolicy: false,
  strictTransportSecurity: esProduccion ? { maxAge: 31536000, includeSubDomains: true } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));
// No almacenar respuestas privadas de la API en cachés compartidas.
app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use(express.json({ limit: '100kb' }));
// Restaurar lectura de cookies existente: no cambiar el contrato de José.
app.use(cookieParser());
app.use(morgan(':method :status :response-time ms'));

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
  res.status(404).json({
    error: 'Ruta no encontrada',
    mensaje: `No existe el endpoint ${req.method} ${req.originalUrl}`
  });
});

/* ===================== Manejo de errores ======================== */
app.use((error, _req, res, _next) => {
  if (error?.status === 403) {
    return res.status(403).json({
      error: 'Origen no permitido',
      mensaje: 'El dominio que realiza la petición no está autorizado por CORS.'
    });
  }

  const status = Number(error?.status || error?.statusCode) || 500;
  if (status >= 500) {
    logger.error('Error no controlado en servidor', {
      status,
      nombre: error?.name || 'Error'
    });
  }

  return res.status(status).json({
    error: status >= 500 ? 'Error interno del servidor' : 'Solicitud inválida'
  });
});

/* ===================== Arranque ================================= */
async function iniciarServidor() {
  try {
    await connectDB();

    if (process.env.SEED_DB === 'true') {
      logger.info('SEED_DB=true: cargando datos iniciales...');
      await sembrar();
    } else {
      logger.info('Seed omitido (SEED_DB no es "true").');
    }

    const PORT = Number(process.env.PORT) || 3000;
    const HOST = process.env.HOST || '0.0.0.0';

    const servidor = app.listen(PORT, HOST, () => {
      console.log('================================================================');
      console.log('🚀 API REST de Solicitudes Académicas ISIL ejecutándose');
      console.log(`📡 Escuchando en http://${HOST}:${PORT}`);
      console.log(`🌐 Orígenes CORS permitidos: ${origenesPermitidos.join(', ')}`);
      console.log('📋 Endpoints principales:');
      console.log('   - GET    /api/health');
      console.log('   - POST   /api/auth/register');
      console.log('   - POST   /api/auth/login');
      console.log('   - GET    /api/auth/me                 (JWT)');
      console.log('   - GET    /api/solicitudes             (JWT admin/personal)');
      console.log('   - GET    /api/solicitudes/mias        (JWT estudiante)');
      console.log('   - POST   /api/solicitudes             (JWT)');
      console.log('   - PATCH  /api/solicitudes/:id/estado  (JWT admin/personal)');
      console.log('   - GET    /api/estudiantes             (JWT admin)');
      console.log('   - GET    /api/usuarios                (JWT admin)');
      console.log('   - POST   /api/admin/alumnos           (JWT admin)');
      console.log('================================================================');
    });

    // Render envía SIGTERM al reiniciar o detener el servicio.
    let cerrando = false;
    const cerrarServidor = async (senal) => {
      if (cerrando) return;
      cerrando = true;
      logger.warn(`${senal} recibido: cerrando servidor...`);

      servidor.close(async () => {
        try {
          await disconnectDB();
          logger.info('Conexión con MongoDB cerrada. Proceso finalizado.');
          process.exit(0);
        } catch (err) {
          logger.error('Error al cerrar MongoDB', { nombre: err?.name || 'Error' });
          process.exit(1);
        }
      });

      setTimeout(() => {
        logger.error('Cierre forzado después de 10 segundos.');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGTERM', () => cerrarServidor('SIGTERM'));
    process.on('SIGINT', () => cerrarServidor('SIGINT'));

    return servidor;
  } catch (error) {
    logger.error('Error al iniciar el servidor', {
      nombre: error?.name || 'Error'
    });
    process.exit(1);
  }
}

if (require.main === module) {
  iniciarServidor();
}

module.exports = { app, iniciarServidor };

```
