let activeModal = null;

function handleKeydown(e) {
  if (e.key === 'Escape') closeModal();
}

export function openModal({ title, body, footer, size, onClose, dismissible = true } = {}) {
  closeModal();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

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

  if (body instanceof Node) bodyEl.appendChild(body);
  else if (typeof body === 'string') bodyEl.innerHTML = body;

  if (footer) {
    if (footer instanceof Node) footerEl.appendChild(footer);
    else if (typeof footer === 'string') footerEl.innerHTML = footer;
  }

  if (dismissible) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    overlay.querySelector('.modal__close')?.addEventListener('click', () => closeModal());
  }

  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', handleKeydown);

  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });

  activeModal = { overlay, onClose };

  return { overlay, modalEl, bodyEl, footerEl, close: closeModal };
}

export function closeModal() {
  if (!activeModal) return;
  const { overlay, onClose } = activeModal;
  activeModal = null;
  document.body.style.overflow = '';
  document.removeEventListener('keydown', handleKeydown);
  overlay.remove();
  if (typeof onClose === 'function') onClose();
}
