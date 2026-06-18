/**
 * client.js — Núcleo de comunicación con el backend.
 *
 * Es el único archivo que habla con `fetch`. Todos los demás módulos de `/api`
 * pasan por acá. Responsabilidades:
 *   - Arma cada request contra BASE_URL ('/api', servido por el proxy del dev-server).
 *   - Agrega el header `Authorization` cuando la llamada lo requiere (auth: true).
 *   - Normaliza el typo del backend `ulrImagen` -> `imagen` en respuestas de productos.
 *   - Centraliza el manejo de errores: red caída, 500, JSON inválido y token expirado.
 *   - Si el token venció (codigo -1 con mensaje de token), limpia la sesión y manda al login.
 *
 * Toda función devuelve un objeto uniforme `{ ok, data, jwt, error, ... }` para que
 * las páginas no tengan que repetir try/catch.
 */
import { getToken, clearSession } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';

// URL base de la API. Es relativa: el dev-server proxea /api/* al backend en :4000,
// así frontend y API comparten origen y no hay problemas de CORS.
const BASE_URL = '/api';

/**
 * Corrige el typo del backend: devuelve el campo de imagen como `ulrImagen` (sin la 'l').
 * Copia ese valor a `imagen` para que el resto del frontend use siempre `producto.imagen`.
 * Muta y devuelve el mismo objeto.
 * @param {Object} p - fila de producto.
 * @returns {Object}
 */
function normalizeProduct(p) {
  if (!p || typeof p !== 'object') return p;
  if ('ulrImagen' in p && !('imagen' in p)) {
    p.imagen = p.ulrImagen;
  }
  return p;
}

/**
 * Aplica normalizeProduct solo a las respuestas que traen productos (catálogo y detalle).
 * El resto de payloads se devuelve sin tocar.
 * @param {string} path - ruta llamada (para decidir si hay que normalizar).
 * @param {*} payload - cuerpo de la respuesta.
 * @returns {*}
 */
function normalizePayload(path, payload) {
  if (!Array.isArray(payload)) return payload;
  if (
    path.includes('obtenerProductos') ||
    path.includes('obtenerDatosProducto')
  ) {
    return payload.map(normalizeProduct);
  }
  return payload;
}

/**
 * Heurística para detectar si un mensaje de error del backend se debe a un token
 * inválido/expirado (el backend no usa un código específico, solo texto).
 * @param {string} msg
 * @returns {boolean}
 */
function isTokenError(msg) {
  if (!msg) return false;
  const m = String(msg).toLowerCase();
  return m.includes('token') || m.includes('jwt') || m.includes('expir') || m.includes('autoriz');
}

/**
 * Maneja una sesión caída: limpia la sesión local, avisa con un toast y redirige al login
 * tras un breve delay (para que el toast alcance a verse).
 */
function handleAuthFailure() {
  clearSession();
  toast.error('Tu sesión expiró. Volvé a iniciar sesión.');
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 600);
}

/**
 * Función central que ejecuta toda llamada HTTP a la API. Arma headers (Content-Type y
 * Authorization si auth=true), hace el fetch y traduce la respuesta a un objeto uniforme.
 * Distingue y maneja: fallo de red, status 500, JSON inválido, token expirado y el
 * contrato del backend (codigo 200 = ok; cualquier otro = error con `mensaje`).
 *
 * @param {string} path - ruta relativa a /api (ej: '/obtenerProductos').
 * @param {Object} [opts]
 * @param {'GET'|'POST'|'PUT'|'DELETE'} [opts.method='GET']
 * @param {Object} [opts.body] - cuerpo a serializar como JSON (si se define).
 * @param {boolean} [opts.auth=false] - si true, agrega el token; si no hay, falla como sesión caída.
 * @param {boolean} [opts.silentError=false] - si true, no muestra toasts (el llamador maneja el error).
 * @returns {Promise<{ok:boolean, data?:*, jwt?:string, message?:string, error?:string, ...}>}
 */
export async function apiRequest(path, {
  method = 'GET',
  body,
  auth = false,
  silentError = false,
} = {}) {
  // El backend espera el JWT crudo en Authorization (sin prefijo "Bearer").
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (!token) {
      handleAuthFailure();
      return { ok: false, error: 'No autenticado' };
    }
    headers['Authorization'] = token;
  }

  // 1) Error de red (backend apagado, sin conexión): el fetch tira excepción.
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    const message = 'No se pudo conectar con el servidor. ¿Está corriendo el backend en :4000?';
    if (!silentError) toast.error(message);
    return { ok: false, error: message, networkError: true };
  }

  // 2) Error interno del backend (los controllers responden 500 con texto plano).
  if (response.status === 500) {
    const message = 'Error interno del servidor.';
    if (!silentError) toast.error(message);
    return { ok: false, error: message, status: 500 };
  }

  // 3) Respuesta que no es JSON válido.
  let json;
  try {
    json = await response.json();
  } catch {
    const message = 'Respuesta inválida del servidor.';
    if (!silentError) toast.error(message);
    return { ok: false, error: message };
  }

  // 4) Éxito según el contrato del backend: codigo === 200.
  if (json.codigo === 200) {
    return {
      ok: true,
      data: normalizePayload(path, json.payload),
      jwt: json.jwt,
      message: json.mensaje,
    };
  }

  // 5) Llamada autenticada rechazada por token: limpiamos sesión y vamos al login.
  if (auth && isTokenError(json.mensaje)) {
    handleAuthFailure();
    return { ok: false, error: json.mensaje, expired: true };
  }

  // 6) Cualquier otro error de negocio (ej: usuario/contraseña incorrecta, codigo -1).
  if (!silentError) toast.error(json.mensaje || 'Algo salió mal.');
  return { ok: false, error: json.mensaje, code: json.codigo };
}

// Atajos por verbo HTTP. Es la interfaz que usan los módulos de /api (api.get, api.post, etc.).
export const api = {
  get: (path, opts) => apiRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => apiRequest(path, { ...opts, method: 'PUT', body }),
  del: (path, body, opts) => apiRequest(path, { ...opts, method: 'DELETE', body }),
};
