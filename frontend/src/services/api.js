
import {
  ApiError,
  ERROR_TYPES,
  extractServerMessage,
  formatValidationDetails,
  normalizeError,
  statusToType,
} from '../utils/errorHandler';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const DEFAULT_TIMEOUT_MS = 10000;

const MAX_LOG_ENTRIES = 60;

const requestLog = [];

export function getRequestLog() {
  return [...requestLog].reverse();
}

export function clearRequestLog() {
  requestLog.length = 0;
}

function registerLog(entry) {
  requestLog.push(entry);
  if (requestLog.length > MAX_LOG_ENTRIES) requestLog.shift();
}

const METODOS_CON_CSRF = ['POST', 'PUT', 'PATCH', 'DELETE'];

const CLAVE_CSRF = 'csrfToken';

// El backend vive en otro dominio (Render) y el frontend en otro (Vercel):
// document.cookie no puede leer la cookie csrfToken. Por eso el token se
// recibe en el cuerpo del login y se guarda en memoria + sessionStorage.
let csrfTokenEnMemoria = null;

function leerSesion() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(CLAVE_CSRF);
  } catch {
    return null;
  }
}

export function setCsrfToken(token) {
  csrfTokenEnMemoria = token || null;

  if (typeof window === 'undefined') return;
  try {
    if (csrfTokenEnMemoria) {
      window.sessionStorage.setItem(CLAVE_CSRF, csrfTokenEnMemoria);
    } else {
      window.sessionStorage.removeItem(CLAVE_CSRF);
    }
  } catch {
    // sessionStorage puede estar bloqueado (modo privado); basta la memoria.
  }
}

export function getCsrfToken() {
  if (csrfTokenEnMemoria) return csrfTokenEnMemoria;

  csrfTokenEnMemoria = leerSesion();
  return csrfTokenEnMemoria;
}

export function clearCsrfToken() {
  setCsrfToken(null);
}

// Tras una recarga o en una pestaña nueva se pierde el sessionStorage, pero la
// cookie sigue en el navegador: se pide el token al backend una sola vez.
export async function asegurarCsrfToken() {
  if (getCsrfToken()) return getCsrfToken();

  const data = await apiRequest('/api/auth/csrf');
  setCsrfToken(data?.csrfToken);
  return getCsrfToken();
}

export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    timeout = DEFAULT_TIMEOUT_MS,
    headers = {},
    baseUrl = API_BASE_URL,
    validate,
  } = options;

  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const startedAt = Date.now();

  const requestHeaders = { Accept: 'application/json', ...headers };
  let payload;

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  if (METODOS_CON_CSRF.includes(method.toUpperCase())) {
    const csrfToken = getCsrfToken();
    if (csrfToken) requestHeaders['X-CSRF-Token'] = csrfToken;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  let response;
  let data;

  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: payload,
      credentials: 'include',
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }
  } catch (error) {
    const apiError = normalizeError(error, { endpoint, method });
    registerLog({
      timestamp: new Date().toISOString(),
      method,
      url,
      status: apiError.status,
      durationMs: Date.now() - startedAt,
      ok: false,
      type: apiError.type,
      message: apiError.message,
    });
    throw apiError;
  } finally {
    clearTimeout(timer);
  }

  const durationMs = Date.now() - startedAt;

  if (!response.ok) {
    const apiError = new ApiError(extractServerMessage(data, response.status), {
      status: response.status,
      type: statusToType(response.status),
      endpoint,
      method,
      details: data?.detalles ?? null,
    });
    registerLog({
      timestamp: new Date().toISOString(),
      method,
      url,
      status: response.status,
      durationMs,
      ok: false,
      type: apiError.type,
      message: apiError.message,
    });
    throw apiError;
  }

  registerLog({
    timestamp: new Date().toISOString(),
    method,
    url,
    status: response.status,
    durationMs,
    ok: true,
    type: 'OK',
    message: `Respuesta ${response.status}`,
  });

  if (typeof validate === 'function') {
    try {
      validate(data);
    } catch (error) {
      const detalle =
        error instanceof Error
          ? error.message
          : 'La respuesta no cumple el formato esperado.';
      throw new ApiError(detalle, {
        status: response.status,
        type: ERROR_TYPES.VALIDATION,
        endpoint,
        method,
        details: data?.detalles ?? null,
      });
    }
  }

  return data;
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.append(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

function assertArray(data, nombre) {
  if (!Array.isArray(data)) {
    throw new Error(`La respuesta de "${nombre}" no es una lista válida.`);
  }
}

export function healthCheck() {
  return apiRequest('/api/health', {
    validate: (data) => {
      if (!data || data.estado !== 'OK') {
        throw new Error('El backend respondió pero no reporta estado OK.');
      }
    },
  });
}

export async function login(correo, password) {
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { correo, password },
    validate: (response) => {
      if (!response?.usuario) {
        throw new Error('La API no devolvió los datos del usuario.');
      }
    },
  });

  // El backend entrega el token CSRF en el cuerpo porque la cookie pertenece a
  // su dominio y el navegador no la expone a este origen.
  setCsrfToken(data?.csrfToken);
  return data;
}

export async function logout() {
  try {
    // Si el usuario viene de una pestaña nueva, el token aún no está en
    // memoria: se recupera antes de enviar el POST (que exige CSRF).
    await asegurarCsrfToken().catch(() => null);
    return await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    clearCsrfToken();
  }
}

export function register(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function getPerfil() {
  return apiRequest('/api/auth/me', {
    validate: (data) => {
      if (!data?.usuario) throw new Error('El backend no devolvió el perfil del usuario.');
    },
  });
}

export function listarSolicitudes(filtros = {}, opciones = {}) {
  return apiRequest(`/api/solicitudes${buildQuery(filtros)}`, {
    ...opciones,
    validate: (data) => assertArray(data, 'solicitudes'),
  });
}

export function listarMisSolicitudes() {
  return apiRequest('/api/solicitudes/mias', {
    validate: (data) => assertArray(data, 'mis solicitudes'),
  });
}

export function obtenerSolicitud(id) {
  return apiRequest(`/api/solicitudes/${encodeURIComponent(id)}`, {
    validate: (data) => {
      if (!data || !data.codigoRadicado) {
        throw new Error('No se encontró la solicitud solicitada.');
      }
    },
  });
}

export function crearSolicitud(payload) {
  return apiRequest('/api/solicitudes', { method: 'POST', body: payload });
}

export function actualizarEstadoSolicitud(id, estado) {
  return apiRequest(`/api/solicitudes/${encodeURIComponent(id)}/estado`, {
    method: 'PATCH',
    body: { estado },
  });
}

export function eliminarSolicitud(id) {
  return apiRequest(`/api/solicitudes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function listarUsuarios() {
  return apiRequest('/api/usuarios', {
    validate: (data) => assertArray(data, 'usuarios'),
  });
}

export function listarEstudiantes() {
  return apiRequest('/api/estudiantes', {
    validate: (data) => assertArray(data, 'estudiantes'),
  });
}

export function listarSolicitudesSinToken() {
  return apiRequest('/api/solicitudes', {
    auth: false,
    validate: (data) => assertArray(data, 'solicitudes'),
  });
}

export async function obtenerPrimeraSolicitud() {
  let solicitudes;

  try {
    solicitudes = await listarSolicitudesSinToken();
  } catch (error) {
    if (error?.status !== 401) throw error;
    const correo = process.env.NEXT_PUBLIC_DEMO_CORREO || 'admin@isil.pe';
    const password = process.env.NEXT_PUBLIC_DEMO_PASSWORD || '';
    const { token } = await login(correo, password);
    solicitudes = await listarSolicitudes({}, { token });
  }

  return solicitudes[0] || null;
}

export function simularErrorServidor() {
  const apiError = new ApiError(
    'Error interno del servidor (500) - inyección de fallo controlada para verificación.',
    {
      status: 500,
      type: ERROR_TYPES.SERVER,
      endpoint: '/api/solicitudes',
      method: 'GET',
    }
  );
  registerLog({
    timestamp: new Date().toISOString(),
    method: 'GET',
    url: `${API_BASE_URL}/api/solicitudes`,
    status: 500,
    durationMs: 0,
    ok: false,
    type: apiError.type,
    message: apiError.message,
  });
  throw apiError;
}

export function getErrorDetails(error) {
  const details = error?.details;
  if (!details) return null;
  return formatValidationDetails(details);
}

export const api = {
  healthCheck,
  login,
  logout,
  register,
  getPerfil,
  listarSolicitudes,
  listarMisSolicitudes,
  obtenerSolicitud,
  crearSolicitud,
  actualizarEstadoSolicitud,
  eliminarSolicitud,
  listarUsuarios,
  listarEstudiantes,
  listarSolicitudesSinToken,
  obtenerPrimeraSolicitud,
  simularErrorServidor,
};

export default api;
