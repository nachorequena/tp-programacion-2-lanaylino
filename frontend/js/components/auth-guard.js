/**
 * auth-guard.js — Estado de sesión del lado del cliente.
 *
 * La sesión vive en localStorage (jwt + datos básicos del usuario). Este módulo es
 * la única fuente de verdad sobre "¿hay alguien logueado y qué rol tiene?".
 *
 *   isLogged() / isAdmin() / getUser() / getToken()  -> consultas
 *   saveSession(...) / clearSession() / logout(...)   -> mutaciones
 *   requireAdmin(redirect)                            -> guard de páginas solo-admin
 *
 * Cada cambio de sesión dispara el evento `authchange`, que el header y las páginas
 * escuchan para re-renderizarse sin recargar.
 */
// Nombres de las claves usadas en localStorage para guardar la sesión.
const KEYS = {
  jwt: 'jwt',
  id: 'id_usuario',
  nombre: 'nombre',
  apellido: 'apellido',
  rol: 'rol',
};

/**
 * ¿Hay una sesión iniciada? Se considera logueado si existe un token guardado.
 * @returns {boolean}
 */
export function isLogged() {
  return !!localStorage.getItem(KEYS.jwt);
}

/**
 * ¿El usuario actual es administrador? Compara el rol guardado contra "admin".
 * Es solo una comprobación de UI: el backend igual valida el token en cada endpoint.
 * @returns {boolean}
 */
export function isAdmin() {
  return localStorage.getItem(KEYS.rol) === 'admin';
}

/**
 * Devuelve los datos del usuario logueado leídos de localStorage, o null si no hay sesión.
 * El id se castea a número porque los endpoints lo esperan así.
 * @returns {{id:number, nombre:string, apellido:string, rol:string}|null}
 */
export function getUser() {
  if (!isLogged()) return null;
  return {
    id: Number(localStorage.getItem(KEYS.id)),
    nombre: localStorage.getItem(KEYS.nombre) || '',
    apellido: localStorage.getItem(KEYS.apellido) || '',
    rol: localStorage.getItem(KEYS.rol) || 'usuario',
  };
}

/**
 * Devuelve el JWT crudo para mandarlo en el header Authorization.
 * @returns {string|null}
 */
export function getToken() {
  return localStorage.getItem(KEYS.jwt);
}

/**
 * Guarda la sesión tras un login/registro exitoso y notifica con el evento `authchange`
 * para que el header y las páginas se actualicen sin recargar.
 * @param {{jwt:string, id_usuario:number, nombre:string, apellido:string, rol:string}} sesion
 */
export function saveSession({ jwt, id_usuario, nombre, apellido, rol }) {
  localStorage.setItem(KEYS.jwt, jwt);
  localStorage.setItem(KEYS.id, String(id_usuario));
  localStorage.setItem(KEYS.nombre, nombre || '');
  localStorage.setItem(KEYS.apellido, apellido || '');
  localStorage.setItem(KEYS.rol, rol || 'usuario');
  document.dispatchEvent(new CustomEvent('authchange', { detail: { logged: true } }));
}

/**
 * Borra todos los datos de sesión de localStorage y dispara `authchange`.
 * La usa client.js cuando detecta que el token expiró, y logout().
 */
export function clearSession() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  document.dispatchEvent(new CustomEvent('authchange', { detail: { logged: false } }));
}

/**
 * Cierra la sesión y, salvo que se pase redirectTo vacío, navega a esa página.
 * @param {string} [redirectTo='index.html']
 */
export function logout(redirectTo = 'index.html') {
  clearSession();
  if (redirectTo) window.location.href = redirectTo;
}

/**
 * Guard para páginas solo-admin: si no hay sesión o el rol no es admin, redirige y
 * devuelve false; si pasa, devuelve true. (admin.js además renderiza un aviso propio.)
 * @param {string} [redirectTo='index.html']
 * @returns {boolean} true si el usuario puede continuar.
 */
export function requireAdmin(redirectTo = 'index.html') {
  if (!isLogged() || !isAdmin()) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}
