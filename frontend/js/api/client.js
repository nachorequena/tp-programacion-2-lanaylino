import { getToken, clearSession } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';

const BASE_URL = '/api';

function normalizeProduct(p) {
  if (!p || typeof p !== 'object') return p;
  if ('ulrImagen' in p && !('imagen' in p)) {
    p.imagen = p.ulrImagen;
  }
  return p;
}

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

function isTokenError(msg) {
  if (!msg) return false;
  const m = String(msg).toLowerCase();
  return m.includes('token') || m.includes('jwt') || m.includes('expir') || m.includes('autoriz');
}

function handleAuthFailure() {
  clearSession();
  toast.error('Tu sesión expiró. Volvé a iniciar sesión.');
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 600);
}

export async function apiRequest(path, {
  method = 'GET',
  body,
  auth = false,
  silentError = false,
} = {}) {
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

  if (response.status === 500) {
    const message = 'Error interno del servidor.';
    if (!silentError) toast.error(message);
    return { ok: false, error: message, status: 500 };
  }

  let json;
  try {
    json = await response.json();
  } catch {
    const message = 'Respuesta inválida del servidor.';
    if (!silentError) toast.error(message);
    return { ok: false, error: message };
  }

  if (json.codigo === 200) {
    return {
      ok: true,
      data: normalizePayload(path, json.payload),
      jwt: json.jwt,
      message: json.mensaje,
    };
  }

  if (auth && isTokenError(json.mensaje)) {
    handleAuthFailure();
    return { ok: false, error: json.mensaje, expired: true };
  }

  if (!silentError) toast.error(json.mensaje || 'Algo salió mal.');
  return { ok: false, error: json.mensaje, code: json.codigo };
}

export const api = {
  get: (path, opts) => apiRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => apiRequest(path, { ...opts, method: 'PUT', body }),
  del: (path, body, opts) => apiRequest(path, { ...opts, method: 'DELETE', body }),
};
