/**
 * toast.js — Notificaciones flotantes no intrusivas (esquina superior derecha).
 *
 * Crea un "stack" único en el body y va apilando mensajes que se autodescartan.
 *
 *   toast.success(msg) / toast.error(msg) / toast.warning(msg) / toast.info(msg)
 *
 * Lo usa client.js para errores de red/servidor y las páginas para confirmaciones.
 */
// Icono de Lucide para cada tipo de notificación.
const ICONS = {
  success: 'check-circle',
  error: 'alert-circle',
  warning: 'alert-triangle',
  info: 'info',
};

/**
 * Devuelve el contenedor donde se apilan los toasts, creándolo en el body la primera vez.
 * Tiene role="status" + aria-live="polite" para que los lectores de pantalla anuncien
 * los mensajes sin interrumpir. Reutiliza el mismo stack en llamadas siguientes.
 * @returns {HTMLElement}
 */
function ensureStack() {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('role', 'status');
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  return stack;
}

/**
 * Muestra una notificación. Crea el elemento, lo inserta en el stack e inicializa su icono.
 * El mensaje se asigna con textContent (no innerHTML) para que sea seguro ante cualquier texto.
 * Se autodescarta tras `duration` ms (con animación de salida) y también con el botón de cerrar.
 * @param {string} message - texto a mostrar.
 * @param {'success'|'error'|'warning'|'info'} [type='info'] - estilo/icono.
 * @param {{duration?: number}} [opts] - duración en ms; 0 o negativo = no se autodescarta.
 */
export function showToast(message, type = 'info', { duration = 3500 } = {}) {
  const stack = ensureStack();
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <i class="toast__icon" data-lucide="${ICONS[type] || ICONS.info}"></i>
    <div class="toast__body"></div>
    <button type="button" class="toast__close" aria-label="Cerrar">
      <i data-lucide="x"></i>
    </button>
  `;
  toast.querySelector('.toast__body').textContent = message;
  stack.appendChild(toast);
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });

  // Saca el toast con una animación de salida; protege contra doble-remoción.
  const remove = () => {
    if (!toast.parentNode) return;
    toast.classList.add('toast--leaving');
    setTimeout(() => toast.remove(), 220);
  };
  toast.querySelector('.toast__close').addEventListener('click', remove);
  if (duration > 0) setTimeout(remove, duration);
}

// Atajos por tipo: la forma habitual de usar el módulo (toast.success('...'), etc.).
export const toast = {
  success: (msg, opts) => showToast(msg, 'success', opts),
  error: (msg, opts) => showToast(msg, 'error', opts),
  warning: (msg, opts) => showToast(msg, 'warning', opts),
  info: (msg, opts) => showToast(msg, 'info', opts),
};
