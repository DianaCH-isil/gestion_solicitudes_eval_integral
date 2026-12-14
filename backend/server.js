import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PRODUCTION = NODE_ENV === "production";

const serverLogger = {
  info(message, meta = {}) {
    if (!IS_PRODUCTION) {
      console.info(`[INFO] ${new Date().toISOString()} - ${message}`, meta);
    }
  },
  warn(message, meta = {}) {
    console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, meta);
  },
  error(message, meta = {}) {
    console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, meta);
  },
};

const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.CORS_ORIGIN,
  "http://localhost:3000",
  "http://localhost:3001",
]
  .filter(Boolean)
  .map((origin) => origin.trim().replace(/\/+$/, ""));

app.disable("x-powered-by");

if (IS_PRODUCTION) {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      // Permite peticiones server-to-server o herramientas sin cabecera Origin (ej. healthchecks)
      if (!origin) {
        return callback(null, true);
      }

      const cleanOrigin = origin.trim().replace(/\/+$/, "");
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }

      serverLogger.warn("Origen bloqueado por política CORS", {
        origin: cleanOrigin,
      });

      const corsError = new Error("Origen no permitido por política CORS");
      corsError.status = 403;
      corsError.isCorsError = true;
      return callback(corsError);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Healthcheck para Render y monitoreo
app.get("/api/health", (req, res) => {
  return res.status(200).json({
    estado: "OK",
    service: "backend",
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// RUTAS DEL PROYECTO (conecta aquí los routers de tu equipo si aún no están)
// Ejemplo:
// app.use("/api/auth", authRoutes);
// app.use("/api/solicitudes", solicitudesRoutes);
// ============================================================================

// Ruta 404 para endpoints inexistentes
app.use((req, res) => {
  serverLogger.warn("Ruta no encontrada", {
    method: req.method,
    path: req.originalUrl,
  });
  return res.status(404).json({
    ok: false,
    message: "Recurso no encontrado.",
  });
});

// Manejador global de errores: registra detalle en logs internos y responde mensaje genérico
app.use((err, req, res, next) => {
  const statusCode =
    Number(err?.status || err?.statusCode) >= 400 &&
    Number(err?.status || err?.statusCode) < 600
      ? Number(err.status || err.statusCode)
      : 500;

  serverLogger.error("Error capturado en middleware global", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    errorName: err?.name || "Error",
    errorMessage: err?.message || "Sin detalle",
  });

  if (res.headersSent) {
    return next(err);
  }

  if (err?.isCorsError) {
    return res.status(403).json({
      ok: false,
      message: "Acceso denegado por política de origen (CORS).",
    });
  }

  if (statusCode === 400) {
    return res.status(400).json({
      ok: false,
      message: "La solicitud contiene datos inválidos o mal formados.",
    });
  }

  if (statusCode === 401) {
    return res.status(401).json({
      ok: false,
      message: "Autenticación requerida o sesión inválida.",
    });
  }

  if (statusCode === 403) {
    return res.status(403).json({
      ok: false,
      message: "No tienes permisos para realizar esta acción.",
    });
  }

  return res.status(statusCode).json({
    ok: false,
    message:
      statusCode >= 500
        ? "Error interno del servidor."
        : "No se pudo completar la solicitud.",
  });
});

app.listen(PORT, () => {
  serverLogger.info(`Servidor Express escuchando en el puerto ${PORT}`, {
    env: NODE_ENV,
    allowedOrigins,
  });
});

export default app;
