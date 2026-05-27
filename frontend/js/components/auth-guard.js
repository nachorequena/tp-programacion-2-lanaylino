const KEYS = {
  jwt: 'jwt',
  id: 'id_usuario',
  nombre: 'nombre',
  apellido: 'apellido',
  rol: 'rol',
};

export function isLogged() {
  return !!localStorage.getItem(KEYS.jwt);
}

export function isAdmin() {
  return localStorage.getItem(KEYS.rol) === 'admin';
}

export function getUser() {
  if (!isLogged()) return null;
  return {
    id: Number(localStorage.getItem(KEYS.id)),
    nombre: localStorage.getItem(KEYS.nombre) || '',
    apellido: localStorage.getItem(KEYS.apellido) || '',
    rol: localStorage.getItem(KEYS.rol) || 'usuario',
  };
}

export function getToken() {
  return localStorage.getItem(KEYS.jwt);
}

export function saveSession({ jwt, id_usuario, nombre, apellido, rol }) {
  localStorage.setItem(KEYS.jwt, jwt);
  localStorage.setItem(KEYS.id, String(id_usuario));
  localStorage.setItem(KEYS.nombre, nombre || '');
  localStorage.setItem(KEYS.apellido, apellido || '');
  localStorage.setItem(KEYS.rol, rol || 'usuario');
  document.dispatchEvent(new CustomEvent('authchange', { detail: { logged: true } }));
}

export function clearSession() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  document.dispatchEvent(new CustomEvent('authchange', { detail: { logged: false } }));
}

export function logout(redirectTo = 'index.html') {
  clearSession();
  if (redirectTo) window.location.href = redirectTo;
}

export function requireAdmin(redirectTo = 'index.html') {
  if (!isLogged() || !isAdmin()) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}
