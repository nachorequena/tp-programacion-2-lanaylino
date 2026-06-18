/**
 * format.js — Utilidades de formato y datos compartidas.
 *
 *   escapeHTML(v)          : escapa caracteres peligrosos antes de inyectar en innerHTML (anti-XSS)
 *   formatPrice(v)         : formatea números como moneda ARS ($)
 *   imageOrPlaceholder(url): devuelve la URL o el SVG de placeholder si está vacía
 *   capitalize(str)        : Primera mayúscula, resto minúscula
 *   uniq(arr) / uniqBy()   : quitar duplicados (por valor o por clave)
 */
// Mapa de caracteres que rompen el HTML -> su entidad segura.
const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapa un texto para poder insertarlo en innerHTML sin riesgo de XSS.
 * Reemplaza & < > " ' por sus entidades HTML. Como todo el frontend arma el DOM con
 * template strings + innerHTML, cualquier dato que venga del backend o del usuario
 * debe pasar por acá antes de inyectarse.
 * @param {*} value - valor a escapar (null/undefined devuelven cadena vacía).
 * @returns {string} texto seguro para HTML.
 */
export function escapeHTML(value) {
  if (value == null) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

// Formateador de moneda reutilizable (se crea una sola vez por costo de Intl).
const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formatea un número como precio en pesos argentinos (ej: 38500 -> "$38.500").
 * Sin decimales. Si el valor no es numérico devuelve "$0" para no mostrar "NaN".
 * @param {number|string} value
 * @returns {string}
 */
export function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return '$0';
  return priceFormatter.format(n);
}

/**
 * Devuelve la URL de imagen recibida, o el placeholder local si viene vacía/ inválida.
 * Evita <img> rotos cuando el backend no tiene imagen cargada para un producto.
 * @param {string} url
 * @returns {string} URL utilizable en un src.
 */
export function imageOrPlaceholder(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return 'assets/placeholder.svg';
  return url;
}

/**
 * Pone la primera letra en mayúscula y el resto en minúscula ("CRUDO" -> "Crudo").
 * Se usa para mostrar colores/talles de forma prolija sin depender de cómo se cargaron.
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
  if (!str) return '';
  return String(str).charAt(0).toUpperCase() + String(str).slice(1).toLowerCase();
}

/**
 * Quita duplicados de un array de valores simples y descarta los "falsy" (null, "", 0).
 * Útil para derivar listas de géneros/categorías/colores únicos desde el catálogo.
 * @param {Array} arr
 * @returns {Array} valores únicos preservando el orden de aparición.
 */
export function uniq(arr) {
  return [...new Set(arr.filter(Boolean))];
}

/**
 * Como uniq() pero para objetos: descarta duplicados según una clave calculada.
 * @param {Array} arr
 * @param {(item:any) => any} keyFn - función que devuelve la clave de comparación.
 * @returns {Array} primer elemento de cada clave, en orden de aparición.
 */
export function uniqBy(arr, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const k = keyFn(item);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(item);
    }
  }
  return out;
}
