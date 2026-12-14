```javascript

/** Aaron: logs sin credenciales, cuerpos de petición ni mensajes internos. */
const isProduction = process.env.NODE_ENV === 'production';
const monitoringEnabled = process.env.NEXT_PUBLIC_ENABLE_MONITORING !== 'false';
const allowedFields = ['method', 'status', 'type', 'durationMs', 'environment'];
function safeMeta(meta = {}) {
  return Object.fromEntries(allowedFields.filter((key) =>
    ['string', 'number', 'boolean'].includes(typeof meta?.[key])
  ).map((key) => [key, meta[key]]));
}
export function info(message, meta = {}) {
  if (!isProduction && monitoringEnabled) console.info(`[INFO] ${message}`, safeMeta(meta));
}
export function warn(message, meta = {}) {
  if (monitoringEnabled) console.warn(`[WARN] ${message}`, safeMeta(meta));
}
export function error(message, meta = {}) {
  console.error(`[ERROR] ${message}`, safeMeta(meta));
}
// El llamador entrega la bitácora: logger no importa el servicio que lo utiliza.
export function flushApiLogs(entries = []) {
  const safeEntries = Array.isArray(entries) ? entries.map(safeMeta) : [];
  if (monitoringEnabled && safeEntries.length) console.warn('[API_AUDIT_LOG]', safeEntries);
  return safeEntries;
}
export const logger = { info, warn, error, flushApiLogs };
export default logger;

```
