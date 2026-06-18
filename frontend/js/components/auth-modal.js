/**
 * auth-modal.js — Modal con pestañas de login / registro.
 *
 * Es la pieza clave del patrón "auth-gating": cuando un usuario sin sesión intenta una
 * acción protegida (agregar al carrito, marcar favorito, pagar), en vez de redirigir se
 * abre este modal. Al loguearse, ejecuta el callback `onSuccess` para retomar la acción.
 *
 *   openAuthModal({ defaultTab, onSuccess, title }) -> { close }
 *
 * Valida los campos en el cliente (validate.js) antes de llamar al backend, y tras un
 * registro exitoso inicia sesión automáticamente.
 */
import { authApi } from '../api/auth.api.js';
import { saveSession } from './auth-guard.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';
import { validateEmail, validatePassword, validateRequired, validatePhone, firstError } from '../utils/validate.js';

/**
 * Arma el contenido del modal: las dos pestañas y los dos formularios (login y registro).
 * El formulario que no corresponde a la pestaña inicial arranca con [hidden].
 * Devuelve un contenedor suelto (aún sin eventos); openModal lo inserta y openAuthModal
 * engancha los listeners.
 * @param {'login'|'registro'} defaultTab - pestaña visible al abrir.
 * @returns {HTMLDivElement}
 */
function buildBody(defaultTab) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="auth-modal__tabs" role="tablist">
      <button type="button" class="auth-modal__tab" data-tab="login" data-active="${defaultTab === 'login'}">
        Iniciar sesión
      </button>
      <button type="button" class="auth-modal__tab" data-tab="registro" data-active="${defaultTab === 'registro'}">
        Crear cuenta
      </button>
    </div>

    <form class="form" data-form="login" ${defaultTab !== 'login' ? 'hidden' : ''}>
      <div class="form-field">
        <label class="form-field__label" for="auth-login-email">Email</label>
        <input type="email" id="auth-login-email" name="email" class="form-control" required autocomplete="email" />
      </div>
      <div class="form-field">
        <label class="form-field__label" for="auth-login-password">Contraseña</label>
        <input type="password" id="auth-login-password" name="password" class="form-control" required autocomplete="current-password" minlength="4" />
      </div>
      <div class="form-field__error" data-error="login"></div>
      <button type="submit" class="btn btn--primary btn--block btn--lg" data-submit="login">Ingresar</button>
    </form>

    <form class="form" data-form="registro" ${defaultTab !== 'registro' ? 'hidden' : ''}>
      <div class="form-row">
        <div class="form-field">
          <label class="form-field__label" for="auth-reg-nombre">Nombre</label>
          <input type="text" id="auth-reg-nombre" name="nombre" class="form-control" required />
        </div>
        <div class="form-field">
          <label class="form-field__label" for="auth-reg-apellido">Apellido</label>
          <input type="text" id="auth-reg-apellido" name="apellido" class="form-control" required />
        </div>
      </div>
      <div class="form-field">
        <label class="form-field__label" for="auth-reg-email">Email</label>
        <input type="email" id="auth-reg-email" name="email" class="form-control" required autocomplete="email" />
      </div>
      <div class="form-row">
        <div class="form-field">
          <label class="form-field__label" for="auth-reg-telefono">Teléfono</label>
          <input type="tel" id="auth-reg-telefono" name="telefono" class="form-control" required />
        </div>
        <div class="form-field">
          <label class="form-field__label" for="auth-reg-password">Contraseña</label>
          <input type="password" id="auth-reg-password" name="password" class="form-control" required minlength="6" autocomplete="new-password" />
          <span class="form-field__hint">Mínimo 6 caracteres.</span>
        </div>
      </div>
      <div class="form-field">
        <label class="form-field__label" for="auth-reg-direccion">Dirección</label>
        <input type="text" id="auth-reg-direccion" name="direccion" class="form-control" required />
      </div>
      <div class="form-field__error" data-error="registro"></div>
      <button type="submit" class="btn btn--primary btn--block btn--lg" data-submit="registro">Crear cuenta</button>
    </form>
  `;
  return wrap;
}

/**
 * Cambia la pestaña visible: marca el tab activo, muestra el form correspondiente (oculta
 * el otro con [hidden]) y limpia los mensajes de error de ambos.
 * @param {HTMLElement} modalEl - raíz del modal.
 * @param {'login'|'registro'} tab
 */
function switchTab(modalEl, tab) {
  modalEl.querySelectorAll('.auth-modal__tab').forEach((b) => {
    b.setAttribute('data-active', String(b.dataset.tab === tab));
  });
  modalEl.querySelectorAll('[data-form]').forEach((f) => {
    f.toggleAttribute('hidden', f.dataset.form !== tab);
  });
  modalEl.querySelectorAll('[data-error]').forEach((e) => {
    e.textContent = '';
  });
}

/**
 * Pone/saca el estado "cargando" de un botón de submit mientras se espera al backend.
 * Guarda el texto original en un data-attribute para poder restaurarlo, y deshabilita el
 * botón para evitar envíos dobles.
 * @param {HTMLButtonElement|null} btn
 * @param {boolean} loading
 */
function setButtonLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.dataset.originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Procesando…';
  } else {
    btn.disabled = false;
    if (btn.dataset.originalText) btn.textContent = btn.dataset.originalText;
  }
}

/**
 * Abre el modal de autenticación y conecta toda la interacción: cambio de pestañas,
 * validación + envío del login y del registro. Tras un login (o registro con auto-login)
 * exitoso, guarda la sesión, cierra el modal y ejecuta onSuccess para reanudar la acción
 * que el usuario quería hacer.
 * @param {Object} [opts]
 * @param {'login'|'registro'} [opts.defaultTab='login'] - pestaña inicial.
 * @param {(ctx:{user:Object}) => void} [opts.onSuccess]  - callback al autenticar con éxito.
 * @param {string} [opts.title] - título del modal (si no, se deriva de la pestaña).
 * @returns {{close: Function}}
 */
export function openAuthModal({ defaultTab = 'login', onSuccess, title } = {}) {
  const body = buildBody(defaultTab);
  const { modalEl, close } = openModal({
    title: title || (defaultTab === 'registro' ? 'Creá tu cuenta' : 'Iniciar sesión'),
    body,
    size: 'md',
  });

  // Click en cada pestaña: alterna formularios y actualiza el título del modal.
  modalEl.querySelectorAll('.auth-modal__tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const next = tabBtn.dataset.tab;
      switchTab(modalEl, next);
      const titleEl = modalEl.querySelector('.modal__title');
      if (titleEl) titleEl.textContent = next === 'registro' ? 'Creá tu cuenta' : 'Iniciar sesión';
    });
  });

  // --- Submit del formulario de LOGIN ---
  const loginForm = modalEl.querySelector('[data-form="login"]');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(loginForm));
    const errorEl = modalEl.querySelector('[data-error="login"]');
    errorEl.textContent = '';

    // Validación en cliente antes de llamar al backend; el error se muestra en el form.
    const err = validateEmail(data.email) || validateRequired(data.password, 'La contraseña');
    if (err) {
      errorEl.textContent = err;
      return;
    }

    const submitBtn = modalEl.querySelector('[data-submit="login"]');
    setButtonLoading(submitBtn, true);

    const res = await authApi.login(data.email.trim(), data.password);
    setButtonLoading(submitBtn, false);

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
    close();
    if (typeof onSuccess === 'function') onSuccess({ user });
  });

  // --- Submit del formulario de REGISTRO ---
  const registroForm = modalEl.querySelector('[data-form="registro"]');
  registroForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(registroForm));
    const errorEl = modalEl.querySelector('[data-error="registro"]');
    errorEl.textContent = '';

    // Valida todos los campos y corta en el primer error.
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

    const submitBtn = modalEl.querySelector('[data-submit="registro"]');
    setButtonLoading(submitBtn, true);

    const payload = { ...data, email: data.email.trim() };
    const res = await authApi.register(payload);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      errorEl.textContent = res.error || 'No pudimos crear la cuenta. Probá con otro email.';
      return;
    }

    // Registro OK: intentamos loguear automáticamente para no pedir los datos de nuevo.
    toast.success('Cuenta creada. Iniciamos sesión por vos.');
    const loginRes = await authApi.login(payload.email, data.password);
    if (loginRes.ok) {
      const user = (loginRes.data && loginRes.data[0]) || {};
      saveSession({
        jwt: loginRes.jwt,
        id_usuario: user.id_usuario,
        nombre: user.nombre,
        apellido: user.apellido,
        rol: user.rol,
      });
      close();
      if (typeof onSuccess === 'function') onSuccess({ user });
    } else {
      // Si el auto-login falla, pasamos a la pestaña de login con el email ya cargado.
      switchTab(modalEl, 'login');
      const emailField = modalEl.querySelector('[data-form="login"] input[name="email"]');
      if (emailField) emailField.value = payload.email;
    }
  });

  return { close };
}

/**
 * Azúcar sintáctico sobre openAuthModal para los casos donde solo se quiere "exigir login"
 * antes de continuar. Equivale a abrir el modal con un onSuccess.
 * @param {Object} [opts] - mismas opciones que openAuthModal.
 * @returns {{close: Function}}
 */
export function requireLogin({ onSuccess, defaultTab = 'login', title } = {}) {
  return openAuthModal({ defaultTab, onSuccess, title });
}
