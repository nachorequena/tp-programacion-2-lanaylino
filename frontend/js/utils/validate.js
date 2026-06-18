/**
 * validate.js — Validaciones básicas de formularios (lado cliente).
 *
 * Cada validador devuelve un string con el mensaje de error, o `null` si el valor es válido.
 * `firstError(...)` corta en el primer error encontrado para mostrar uno a la vez.
 * Lo usan login, registro, perfil y el auth-modal antes de pegarle al backend.
 *
 *   validateEmail / validatePassword / validateRequired / validatePhone / firstError
 */
// Patrón mínimo de email: algo@algo.dom (sin espacios, con punto y TLD de 2+ letras).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valida que el email no esté vacío y tenga formato razonable.
 * @param {string} value
 * @returns {string|null} mensaje de error, o null si es válido.
 */
export function validateEmail(value) {
  if (!value || !String(value).trim()) return 'El email es obligatorio.';
  if (!EMAIL_RE.test(String(value).trim())) return 'Ingresá un email con formato válido (ej: nombre@dominio.com).';
  return null;
}

/**
 * Valida una contraseña por longitud mínima (no impone complejidad).
 * El mínimo es parametrizable: registro usa 6, perfil/login aceptan 4 por compatibilidad
 * con cuentas viejas.
 * @param {string} value
 * @param {number} [min=6] - largo mínimo permitido.
 * @returns {string|null} mensaje de error, o null si es válida.
 */
export function validatePassword(value, min = 6) {
  if (!value) return 'La contraseña es obligatoria.';
  if (String(value).length < min) return `La contraseña debe tener al menos ${min} caracteres.`;
  return null;
}

/**
 * Valida que un campo de texto no esté vacío (ni solo espacios).
 * @param {string} value
 * @param {string} label - nombre del campo, para armar el mensaje ("El nombre es obligatorio/a.").
 * @returns {string|null} mensaje de error, o null si tiene contenido.
 */
export function validateRequired(value, label) {
  if (!value || !String(value).trim()) return `${label} es obligatorio/a.`;
  return null;
}

/**
 * Valida un teléfono: ignora espacios, guiones, paréntesis y "+", y exige 7 a 15 dígitos.
 * @param {string} value
 * @returns {string|null} mensaje de error, o null si es válido.
 */
export function validatePhone(value) {
  if (!value || !String(value).trim()) return 'El teléfono es obligatorio.';
  const clean = String(value).replace(/[\s\-\(\)\+]/g, '');
  if (!/^\d{7,15}$/.test(clean)) return 'Ingresá un teléfono válido (7 a 15 dígitos).';
  return null;
}

/**
 * Devuelve el primer error real de una lista de resultados de validación.
 * Permite encadenar varios validadores y mostrar un solo mensaje a la vez:
 *   firstError(validateEmail(a), validateRequired(b, 'B'))
 * @param  {...(string|null)} errors
 * @returns {string|null} primer mensaje no nulo, o null si todo es válido.
 */
export function firstError(...errors) {
  return errors.find((e) => e !== null && e !== undefined) ?? null;
}
