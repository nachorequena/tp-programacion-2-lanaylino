/**
 * theme.js — Modo claro/oscuro.
 *
 * El tema se aplica con el atributo `data-theme` en <html> y se guarda en localStorage.
 * El <head> de cada página tiene un script inline que lo lee ANTES de pintar para evitar
 * el "flash" de tema incorrecto; este módulo maneja el cambio manual posterior.
 *
 *   getCurrentTheme() / applyTheme() / toggleTheme()
 *   bindThemeToggle(button) -> conecta un botón y mantiene su icono (sol/luna) sincronizado
 */
// Clave bajo la que se persiste el tema elegido por el usuario en localStorage.
const STORAGE_KEY = 'lanaylino:theme';

/**
 * Lee el tema activo del atributo data-theme de <html>. Si no hay, asume "light".
 * @returns {'light'|'dark'}
 */
export function getCurrentTheme() {
  return document.documentElement.getAttribute('data-theme') || 'light';
}

/**
 * Aplica un tema: actualiza el atributo en <html>, lo persiste en localStorage y avisa
 * al resto de la app con el evento `themechange` (por si algún componente necesita reaccionar).
 * Cualquier valor distinto de "dark" se normaliza a "light".
 * @param {'light'|'dark'} theme
 */
export function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_KEY, next);
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
}

/**
 * Alterna entre claro y oscuro y devuelve el tema resultante.
 * @returns {'light'|'dark'} el tema que quedó activo.
 */
export function toggleTheme() {
  const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

/**
 * Conecta un botón al toggle de tema. Al hacer click cambia el tema y, además, mantiene
 * sincronizado el icono del botón (sol cuando está en oscuro, luna cuando está en claro)
 * y su aria-label. Llama a refreshIcon() una vez al inicio para dejar el icono correcto.
 * Es tolerante: si el botón es null no hace nada (algunos layouts no lo tienen).
 * @param {HTMLElement|null} button
 */
export function bindThemeToggle(button) {
  if (!button) return;
  // Pone el icono/label acorde al tema actual. Se reusa al inicio y tras cada toggle.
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
