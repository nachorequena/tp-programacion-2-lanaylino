/**
 * login.js — Lógica de la página de inicio de sesión (login.html).
 *
 * Si ya hay sesión, redirige al inicio. Valida email y contraseña en el cliente, llama a
 * /login, guarda la sesión (jwt + datos) y redirige al catálogo. Los errores se muestran
 * dentro del formulario, no como toast.
 */
import { authApi } from '../api/auth.api.js';
import { isLogged, saveSession } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';
import { validateEmail, validateRequired } from '../utils/validate.js';

// Si ya hay sesión, no tiene sentido mostrar el login: se va directo al catálogo.
if (isLogged()) {
  window.location.replace('index.html');
}

const form = document.querySelector('[data-login-form]');
const errorEl = document.querySelector('[data-error]');
const submitBtn = document.querySelector('[data-submit]');

// Manejo del envío del formulario de login.
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  errorEl.textContent = '';

  // Validación en cliente: email con formato y contraseña no vacía.
  const err = validateEmail(data.email) || validateRequired(data.password, 'La contraseña');
  if (err) {
    errorEl.textContent = err;
    return;
  }

  // Estado "cargando" para evitar doble envío mientras responde el backend.
  submitBtn.disabled = true;
  submitBtn.textContent = 'Ingresando…';

  const res = await authApi.login(data.email.trim(), data.password);

  submitBtn.disabled = false;
  submitBtn.textContent = 'Ingresar';

  // Credenciales incorrectas u otro error: se muestra dentro del formulario.
  if (!res.ok) {
    errorEl.textContent = res.error || 'No pudimos iniciar sesión.';
    return;
  }

  // OK: el backend devuelve los datos del usuario en payload[0] + el jwt. Guardamos sesión.
  const user = (res.data && res.data[0]) || {};
  saveSession({
    jwt: res.jwt,
    id_usuario: user.id_usuario,
    nombre: user.nombre,
    apellido: user.apellido,
    rol: user.rol,
  });
  toast.success(`Hola, ${user.nombre || 'bienvenido'}!`);
  setTimeout(() => window.location.replace('index.html'), 400);
});
