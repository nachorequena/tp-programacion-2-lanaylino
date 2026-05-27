const STORAGE_KEY = 'lanaylino:theme';

export function getCurrentTheme() {
  return document.documentElement.getAttribute('data-theme') || 'light';
}

export function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_KEY, next);
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
}

export function toggleTheme() {
  const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

export function bindThemeToggle(button) {
  if (!button) return;
  const refreshIcon = () => {
    const isDark = getCurrentTheme() === 'dark';
    button.setAttribute('data-icon', isDark ? 'sun' : 'moon');
    button.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    const icon = button.querySelector('[data-lucide]');
    if (icon) {
      icon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
      if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
    }
  };
  button.addEventListener('click', () => {
    toggleTheme();
    refreshIcon();
  });
  refreshIcon();
}
