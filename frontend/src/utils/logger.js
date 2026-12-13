/**
 * Utilidad centralizada de Logs y Monitoreo para Producción
 * Integrante 4 — Configuración de Producción, Logs y Vercel
 */

const isProduction = process.env.NODE_ENV === "production";
const monitoringEnabled = process.env.NEXT_PUBLIC_ENABLE_MONITORING !== "false";

export function info(mensaje, meta = {}) {
  if (!isProduction && monitoringEnabled) {
    console.info(`[INFO] ${new Date().toISOString()} - ${mensaje}`, meta);
  }
}

export function warn(mensaje, meta = {}) {
  if (monitoringEnabled) {
    console.warn(`[WARN] ${new Date().toISOString()} - ${mensaje}`, meta);
  }
}

export function error(mensaje, meta = {}) {
  console.error(`[PROD_ERROR_LOG] ${new Date().toISOString()} - ${mensaje}`, {
    environment: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV,
    ...meta,
  });
}

export const logger = {
  info,
  warn,
  error,
};

export default logger;
