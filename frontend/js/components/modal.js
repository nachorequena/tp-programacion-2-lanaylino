/**
 * modal.js — Ventana modal genérica y reutilizable.
 *
 * Una sola instancia activa a la vez. Acepta título, cuerpo (string o nodo DOM),
 * footer opcional, tamaño (md/lg) y si se puede cerrar (dismissible).
 * Se cierra con la X, click en el fondo o tecla Escape.
 *
 *   openModal({...}) -> { overlay, modalEl, bodyEl, footerEl, close }
 *   closeModal()
 *
 * Sobre esta primitiva se construye auth-modal.js (login/registro) y los diálogos de pago.
 */
// Referencia al modal abierto actualmente (solo puede haber uno a la vez), o null.
let activeModal = null;

// Handler global de teclado: Escape cierra el modal. Se registra al abrir y se quita al cerrar.
function handleKeydown(e) {
  if (e.key === 'Escape') closeModal();
}

/**
 * Abre un modal. Primero cierra cualquiera que estuviera abierto (instancia única).
 * El cuerpo y el footer aceptan tanto un nodo DOM (se appendea, conservando sus listeners)
 * como un string (se asigna por innerHTML). Bloquea el scroll del body mientras está abierto.
 *
 * @param {Object} opts
 * @param {string} [opts.title]            - título del header (si falta y es dismissible, igual hay header con la X).
 * @param {Node|string} [opts.body]        - contenido principal.
 * @param {Node|string} [opts.footer]      - contenido del footer (si se omite, no se renderiza footer).
 * @param {'md'|'lg'} [opts.size]          - ancho del modal (por defecto, tamaño base).
 * @param {Function} [opts.onClose]        - callback que se ejecuta al cerrar.
 * @param {boolean} [opts.dismissible=true]- si false, no se puede cerrar con X/fondo (sí con Escape).
 * @returns {{overlay:HTMLElement, modalEl:HTMLElement, bodyEl:HTMLElement, footerEl:HTMLElement, close:Function}}
 */
export function openModal({ title, body, footer, size, onClose, dismissible = true } = {}) {
  closeModal();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  // Clase de tamaño opcional. El header solo se arma si hay título o si es cerrable (para la X).
  const sizeClass = size === 'md' ? ' modal--md' : size === 'lg' ? ' modal--lg' : '';
  overlay.innerHTML = `
    <div class="modal${sizeClass}" role="dialog" aria-modal="true">
      ${title || dismissible ? `
        <div class="modal__header">
          <h3 class="modal__title">${title || ''}</h3>
          ${dismissible ? `<button type="button" class="modal__close" aria-label="Cerrar"><i data-lucide="x"></i></button>` : ''}
        </div>
      ` : ''}
      <div class="modal__body"></div>
      ${footer ? '<div class="modal__footer"></div>' : ''}
    </div>
  `;

  const modalEl = overlay.querySelector('.modal');
  const bodyEl = overlay.querySelector('.modal__body');
  const footerEl = overlay.querySelector('.modal__footer');

  // Cuerpo: si es nodo se appendea (mantiene eventos ya enganchados, como en auth-modal); si es string, innerHTML.
  if (body instanceof Node) bodyEl.appendChild(body);
  else if (typeof body === 'string') bodyEl.innerHTML = body;

  if (footer) {
    if (footer instanceof Node) footerEl.appendChild(footer);
    else if (typeof footer === 'string') footerEl.innerHTML = footer;
  }

  // Cierre por click en el fondo (no en el contenido) y por la X, solo si es dismissible.
  if (dismissible) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    overlay.querySelector('.modal__close')?.addEventListener('click', () => closeModal());
  }

  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';   // evita scroll del fondo mientras el modal está abierto
  document.addEventListener('keydown', handleKeydown);

  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });

  activeModal = { overlay, onClose };

  // Se devuelven referencias para que el llamador manipule el contenido y pueda cerrarlo.
  return { overlay, modalEl, bodyEl, footerEl, close: closeModal };
}

/**
 * Cierra el modal activo (si lo hay): restaura el scroll del body, quita el listener de
 * Escape, elimina el overlay del DOM y ejecuta el callback onClose que se haya pasado.
 * Es idempotente: llamarla sin modal abierto no hace nada.
 */
export function closeModal() {
  if (!activeModal) return;
  const { overlay, onClose } = activeModal;
  activeModal = null;
  document.body.style.overflow = '';
  document.removeEventListener('keydown', handleKeydown);
  overlay.remove();
  if (typeof onClose === 'function') onClose();
}
