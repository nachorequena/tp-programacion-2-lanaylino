import { authApi } from '../api/auth.api.js';
import { isLogged, saveSession } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';
import { validateEmail, validatePassword, validateRequired, validatePhone, firstError } from '../utils/validate.js';

if (isLogged()) {
  window.location.replace('index.html');
}

const form = document.querySelector('[data-register-form]');
const errorEl = document.querySelector('[data-error]');
const submitBtn = document.querySelector('[data-submit]');

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  errorEl.textContent = '';

  const err = firstError(
    validateRequired(data.nombre, 'El nombre'),
    validateRequired(data.apellido, 'El apellido'),
    validateEmail(data.email),
    validatePhone(data.telefono),
    validatePassword(data.password, 6),
    validateRequired(data.direccion, 'La dirección'),
  );
  if (err) {
    errorEl.textContent = err;
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creando…';

  const payload = { ...data, email: data.email.trim() };
  const res = await authApi.register(payload);
  if (!res.ok) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Crear cuenta';
    errorEl.textContent = res.error || 'No pudimos crear la cuenta. Probá con otro email.';
    return;
  }

  const loginRes = await authApi.login(payload.email, data.password);
  submitBtn.disabled = false;
  submitBtn.textContent = 'Crear cuenta';

  if (loginRes.ok) {
    const user = (loginRes.data && loginRes.data[0]) || {};
    saveSession({
      jwt: loginRes.jwt,
      id_usuario: user.id_usuario,
      nombre: user.nombre,
      apellido: user.apellido,
      rol: user.rol,
    });
    toast.success('Cuenta creada. Te llevamos al catálogo.');
    setTimeout(() => window.location.replace('index.html'), 600);
  } else {
    toast.success('Cuenta creada. Ahora iniciá sesión.');
    setTimeout(() => window.location.replace('login.html'), 600);
  }
});
