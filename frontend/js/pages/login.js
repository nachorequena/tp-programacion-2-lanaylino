import { authApi } from '../api/auth.api.js';
import { isLogged, saveSession } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';
import { validateEmail, validateRequired } from '../utils/validate.js';

if (isLogged()) {
  window.location.replace('index.html');
}

const form = document.querySelector('[data-login-form]');
const errorEl = document.querySelector('[data-error]');
const submitBtn = document.querySelector('[data-submit]');

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  errorEl.textContent = '';

  const err = validateEmail(data.email) || validateRequired(data.password, 'La contraseña');
  if (err) {
    errorEl.textContent = err;
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Ingresando…';

  const res = await authApi.login(data.email.trim(), data.password);

  submitBtn.disabled = false;
  submitBtn.textContent = 'Ingresar';

  if (!res.ok) {
    errorEl.textContent = res.error || 'No pudimos iniciar sesión.';
    return;
  }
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
