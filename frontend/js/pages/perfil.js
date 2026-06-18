/**
 * perfil.js — Página de perfil del usuario (perfil.html).
 *
 * Requiere sesión. Precarga los datos con obtenerDatosUsuario, permite editarlos (con
 * validación en cliente) y los guarda con modificarUsuario. Reenvía el rol actual sin
 * tocarlo y refresca la sesión local para que el header muestre el nombre actualizado.
 */
import { usuariosApi } from '../api/usuarios.api.js';
import { isLogged, getUser, saveSession, getToken } from '../components/auth-guard.js';
import { openAuthModal } from '../components/auth-modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML } from '../utils/format.js';
import { validateEmail, validatePassword, validateRequired, validatePhone, firstError } from '../utils/validate.js';

const root = document.querySelector('[data-root]'); // contenedor del formulario / estados

/** Estado "sin sesión": invita a loguear y recarga el perfil al hacerlo. */
function renderLoginRequired() {
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="user"></i>
      <h3 class="empty-state__title">Iniciá sesión para ver tus datos</h3>
      <button type="button" class="btn btn--primary btn--lg" data-login-cta>
        <i data-lucide="log-in"></i> Ingresar
      </button>
    </div>
  `;
  root.querySelector('[data-login-cta]').addEventListener('click', () => {
    openAuthModal({ onSuccess: init });
  });
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Renderiza la tarjeta de perfil con el formulario precargado y engancha sus eventos:
 * "Descartar" vuelve a pintar el form con los datos originales y "Guardar" valida y
 * persiste los cambios. Todos los datos se escapan con escapeHTML.
 * @param {Object} usuario - datos actuales del usuario (incluye rol y password).
 */
function renderForm(usuario) {
  root.innerHTML = `
    <div class="profile-card">
      <header class="profile-card__header">
        <div class="profile-card__avatar">${escapeHTML(((usuario.nombre || '').charAt(0) + (usuario.apellido || '').charAt(0)).toUpperCase() || 'U')}</div>
        <div>
          <h2>${escapeHTML(usuario.nombre)} ${escapeHTML(usuario.apellido)}</h2>
          <p>${escapeHTML(usuario.email)}</p>
          <span class="chip">${escapeHTML(usuario.rol)}</span>
        </div>
      </header>

      <form class="form" data-profile-form>
        <div class="form-row">
          <div class="form-field">
            <label class="form-field__label" for="nombre">Nombre</label>
            <input type="text" id="nombre" name="nombre" class="form-control" required maxlength="50" value="${escapeHTML(usuario.nombre || '')}" />
          </div>
          <div class="form-field">
            <label class="form-field__label" for="apellido">Apellido</label>
            <input type="text" id="apellido" name="apellido" class="form-control" required maxlength="50" value="${escapeHTML(usuario.apellido || '')}" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-field__label" for="email">Email</label>
          <input type="email" id="email" name="email" class="form-control" required maxlength="50" value="${escapeHTML(usuario.email || '')}" />
        </div>
        <div class="form-row">
          <div class="form-field">
            <label class="form-field__label" for="telefono">Teléfono</label>
            <input type="tel" id="telefono" name="telefono" class="form-control" required maxlength="20" value="${escapeHTML(usuario.telefono || '')}" />
          </div>
          <div class="form-field">
            <label class="form-field__label" for="password">Contraseña</label>
            <input type="password" id="password" name="password" class="form-control" required minlength="4" maxlength="20" value="${escapeHTML(usuario.password || '')}" />
            <span class="form-field__hint">Dejá igual para conservar la actual.</span>
          </div>
        </div>
        <div class="form-field">
          <label class="form-field__label" for="direccion">Dirección</label>
          <input type="text" id="direccion" name="direccion" class="form-control" required maxlength="50" value="${escapeHTML(usuario.direccion || '')}" />
        </div>
        <div class="form-field__error" data-error></div>
        <div class="profile-card__actions">
          <button type="submit" class="btn btn--primary btn--lg" data-submit>
            <i data-lucide="save"></i> Guardar cambios
          </button>
          <button type="button" class="btn btn--ghost" data-reset>Descartar</button>
        </div>
      </form>
    </div>
  `;

  const form = root.querySelector('[data-profile-form]');
  const errorEl = root.querySelector('[data-error]');
  const submitBtn = root.querySelector('[data-submit]');

  // "Descartar": re-renderiza el form con los datos originales, perdiendo lo tipeado.
  root.querySelector('[data-reset]').addEventListener('click', () => renderForm(usuario));

  // "Guardar": valida, arma el payload y persiste con modificarUsuario.
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    const data = Object.fromEntries(new FormData(form));

    const err = firstError(
      validateRequired(data.nombre, 'El nombre'),
      validateRequired(data.apellido, 'El apellido'),
      validateEmail(data.email),
      validatePhone(data.telefono),
      validatePassword(data.password, 4),
      validateRequired(data.direccion, 'La dirección'),
    );
    if (err) {
      errorEl.textContent = err;
      return;
    }

    submitBtn.disabled = true;
    // Se reenvía el rol actual sin tocarlo: el backend espera el objeto completo.
    const payload = {
      nombre: data.nombre.trim(),
      apellido: data.apellido.trim(),
      direccion: data.direccion.trim(),
      email: data.email.trim(),
      telefono: data.telefono.trim(),
      password: data.password,
      rol: usuario.rol,
    };
    const sess = getUser();
    const res = await usuariosApi.update(sess.id, payload);
    submitBtn.disabled = false;
    if (!res.ok) {
      errorEl.textContent = res.error || 'No pudimos guardar los cambios.';
      return;
    }
    // Refresca la sesión local con el nombre nuevo para que el header lo muestre al instante.
    saveSession({
      jwt: getToken(),
      id_usuario: sess.id,
      nombre: payload.nombre,
      apellido: payload.apellido,
      rol: payload.rol,
    });
    toast.success('Datos actualizados');
    init();
  });

  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Punto de entrada. Sin sesión muestra el CTA de login. Con sesión trae los datos del
 * usuario (obtenerDatosUsuario, primera fila), arma el objeto y renderiza el formulario.
 */
async function init() {
  if (!isLogged()) {
    renderLoginRequired();
    return;
  }
  root.innerHTML = '<div class="spinner"></div>';
  const sess = getUser();
  const res = await usuariosApi.detail(sess.id);
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) {
    root.innerHTML = `<div class="empty-state"><i data-lucide="alert-triangle"></i><h3 class="empty-state__title">Error</h3><p>${escapeHTML(res.error || 'No pudimos cargar tus datos.')}</p></div>`;
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
    return;
  }
  const row = res.data[0];
  const usuario = {
    id_usuario: row.id_usuario,
    nombre: row.nombre,
    apellido: row.apellido,
    email: row.email,
    direccion: row.direccion,
    telefono: row.telefono,
    rol: row.rol,
    password: row.password,
  };
  renderForm(usuario);
}

// Recargar al cambiar la sesión y al iniciar la página.
document.addEventListener('authchange', init);
init();
