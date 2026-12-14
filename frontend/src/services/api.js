import {
  ApiError,
  ERROR_TYPES,
  extractServerMessage,
  formatValidationDetails,
  normalizeError,
  statusToType,
} from "../utils/errorHandler";
import { logger } from "../utils/logger";

// El navegador llama al mismo origen del frontend.
// Next.js reenvía /api/* a Render mediante el rewrite.
//
// BACKEND_URL se utiliza únicamente en next.config.mjs.
// NEXT_PUBLIC_API_URL ya no se utiliza.
export const API_BASE_URL = "";

const timeoutConfigurado = Number(
  process.env.NEXT_PUBLIC_API_TIMEOUT_MS
);

export const DEFAULT_TIMEOUT_MS =
  Number.isFinite(timeoutConfigurado) &&
  timeoutConfigurado > 0
    ? timeoutConfigurado
    : 60000;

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

  if (requestLog.length > MAX_LOG_ENTRIES) {
    requestLog.shift();
  }
}

const METODOS_CON_CSRF = [
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
];

const CLAVE_CSRF = "csrfToken";

let csrfTokenEnMemoria = null;

function leerSesion() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage.getItem(CLAVE_CSRF);
  } catch {
    return null;
  }
}

export function setCsrfToken(token) {
  csrfTokenEnMemoria = token || null;

  if (typeof window === "undefined") {
    return;
  }

  try {
    if (csrfTokenEnMemoria) {
      window.sessionStorage.setItem(
        CLAVE_CSRF,
        csrfTokenEnMemoria
      );
    } else {
      window.sessionStorage.removeItem(CLAVE_CSRF);
    }
  } catch {
    // sessionStorage puede estar bloqueado.
    // En ese caso se conserva el token en memoria.
  }
}

export function getCsrfToken() {
  if (csrfTokenEnMemoria) {
    return csrfTokenEnMemoria;
  }

  csrfTokenEnMemoria = leerSesion();

  return csrfTokenEnMemoria;
}

export function clearCsrfToken() {
  setCsrfToken(null);
}

export async function asegurarCsrfToken() {
  if (getCsrfToken()) {
    return getCsrfToken();
  }

  const data = await apiRequest("/api/auth/csrf");

  setCsrfToken(data?.csrfToken);

  return getCsrfToken();
}

export async function apiRequest(
  endpoint,
  options = {}
) {
  const {
    method = "GET",
    body,
    timeout = DEFAULT_TIMEOUT_MS,
    headers = {},
    baseUrl = API_BASE_URL,
    validate,
  } = options;

  const normalizedPath = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = baseUrl
    ? `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`
    : normalizedPath;

  const startedAt = Date.now();

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  let payload;

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  if (
    METODOS_CON_CSRF.includes(method.toUpperCase())
  ) {
    const csrfToken = getCsrfToken();

    if (csrfToken) {
      requestHeaders["X-CSRF-Token"] = csrfToken;
    }
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    timeout
  );

  let response;
  let data;

  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: payload,

      // Conserva la autenticación mediante cookies.
      credentials: "include",

      signal: controller.signal,
    });

    const contentType =
      response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }
  } catch (error) {
    const apiError = normalizeError(error, {
      endpoint,
      method,
    });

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

    logger.warn(
      "Error de red o tiempo de espera en petición API",
      {
        method,
        endpoint,
        status: apiError.status,
        type: apiError.type,
      }
    );

    throw apiError;
  } finally {
    clearTimeout(timer);
  }

  const durationMs = Date.now() - startedAt;

  if (!response.ok) {
    const apiError = new ApiError(
      extractServerMessage(data, response.status),
      {
        status: response.status,
        type: statusToType(response.status),
        endpoint,
        method,
        details: data?.detalles ?? null,
      }
    );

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

    if (response.status >= 500) {
      logger.error(
        "Respuesta de error del servidor en API",
        {
          method,
          endpoint,
          status: response.status,
        }
      );
    }

    throw apiError;
  }

  registerLog({
    timestamp: new Date().toISOString(),
    method,
    url,
    status: response.status,
    durationMs,
    ok: true,
    type: "OK",
    message: `Respuesta ${response.status}`,
  });

  if (typeof validate === "function") {
    try {
      validate(data);
    } catch (error) {
      const detalle =
        error instanceof Error
          ? error.message
          : "La respuesta no cumple el formato esperado.";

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
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      searchParams.append(key, String(value));
    }
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

function assertArray(data, nombre) {
  if (!Array.isArray(data)) {
    throw new Error(
      `La respuesta de "${nombre}" no es una lista válida.`
    );
  }
}

export function healthCheck() {
  return apiRequest("/api/health", {
    validate: (data) => {
      if (!data || data.estado !== "OK") {
        throw new Error(
          "El backend respondió pero no reporta estado OK."
        );
      }
    },
  });
}

export async function login(correo, password) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: {
      correo,
      password,
    },
    validate: (response) => {
      if (!response?.usuario) {
        throw new Error(
          "La API no devolvió los datos del usuario."
        );
      }
    },
  });

  setCsrfToken(data?.csrfToken);

  return data;
}

export async function logout() {
  try {
    await asegurarCsrfToken().catch(() => null);

    return await apiRequest("/api/auth/logout", {
      method: "POST",
    });
  } finally {
    clearCsrfToken();
  }
}

export function register(payload) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: payload,
  });
}

export function getPerfil() {
  return apiRequest("/api/auth/me", {
    validate: (data) => {
      if (!data?.usuario) {
        throw new Error(
          "El backend no devolvió el perfil del usuario."
        );
      }
    },
  });
}

export function listarSolicitudes(
  filtros = {},
  opciones = {}
) {
  return apiRequest(
    `/api/solicitudes${buildQuery(filtros)}`,
    {
      ...opciones,
      validate: (data) =>
        assertArray(data, "solicitudes"),
    }
  );
}

export function listarMisSolicitudes() {
  return apiRequest("/api/solicitudes/mias", {
    validate: (data) =>
      assertArray(data, "mis solicitudes"),
  });
}

export function obtenerSolicitud(id) {
  return apiRequest(
    `/api/solicitudes/${encodeURIComponent(id)}`,
    {
      validate: (data) => {
        if (!data || !data.codigoRadicado) {
          throw new Error(
            "No se encontró la solicitud solicitada."
          );
        }
      },
    }
  );
}

export function crearSolicitud(payload) {
  return apiRequest("/api/solicitudes", {
    method: "POST",
    body: payload,
  });
}

export function actualizarEstadoSolicitud(
  id,
  estado
) {
  return apiRequest(
    `/api/solicitudes/${encodeURIComponent(id)}/estado`,
    {
      method: "PATCH",
      body: {
        estado,
      },
    }
  );
}

export function eliminarSolicitud(id) {
  return apiRequest(
    `/api/solicitudes/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}

export function listarUsuarios() {
  return apiRequest("/api/usuarios", {
    validate: (data) =>
      assertArray(data, "usuarios"),
  });
}

export function listarEstudiantes() {
  return apiRequest("/api/estudiantes", {
    validate: (data) =>
      assertArray(data, "estudiantes"),
  });
}

export function simularErrorServidor() {
  const apiError = new ApiError(
    "Error interno del servidor (500) - inyección de fallo controlada para verificación.",
    {
      status: 500,
      type: ERROR_TYPES.SERVER,
      endpoint: "/api/solicitudes",
      method: "GET",
    }
  );

  registerLog({
    timestamp: new Date().toISOString(),
    method: "GET",
    url: `${API_BASE_URL}/api/solicitudes`,
    status: 500,
    durationMs: 0,
    ok: false,
    type: apiError.type,
    message: apiError.message,
  });

  logger.error(
    "Simulación controlada de error 500 ejecutada",
    {
      endpoint: "/api/solicitudes",
    }
  );

  throw apiError;
}

export function getErrorDetails(error) {
  const details = error?.details;

  if (!details) {
    return null;
  }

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
  simularErrorServidor,
};

export default api;
