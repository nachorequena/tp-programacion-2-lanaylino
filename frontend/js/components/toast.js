const ICONS = {
  success: 'check-circle',
  error: 'alert-circle',
  warning: 'alert-triangle',
  info: 'info',
};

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

  const remove = () => {
    if (!toast.parentNode) return;
    toast.classList.add('toast--leaving');
    setTimeout(() => toast.remove(), 220);
  };
  toast.querySelector('.toast__close').addEventListener('click', remove);
  if (duration > 0) setTimeout(remove, duration);
}

export const toast = {
  success: (msg, opts) => showToast(msg, 'success', opts),
  error: (msg, opts) => showToast(msg, 'error', opts),
  warning: (msg, opts) => showToast(msg, 'warning', opts),
  info: (msg, opts) => showToast(msg, 'info', opts),
};
