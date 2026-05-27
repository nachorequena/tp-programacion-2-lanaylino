const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value) {
  if (!value || !String(value).trim()) return 'El email es obligatorio.';
  if (!EMAIL_RE.test(String(value).trim())) return 'Ingresá un email con formato válido (ej: nombre@dominio.com).';
  return null;
}

export function validatePassword(value, min = 6) {
  if (!value) return 'La contraseña es obligatoria.';
  if (String(value).length < min) return `La contraseña debe tener al menos ${min} caracteres.`;
  return null;
}

export function validateRequired(value, label) {
  if (!value || !String(value).trim()) return `${label} es obligatorio/a.`;
  return null;
}

export function validatePhone(value) {
  if (!value || !String(value).trim()) return 'El teléfono es obligatorio.';
  const clean = String(value).replace(/[\s\-\(\)\+]/g, '');
  if (!/^\d{7,15}$/.test(clean)) return 'Ingresá un teléfono válido (7 a 15 dígitos).';
  return null;
}

export function firstError(...errors) {
  return errors.find((e) => e !== null && e !== undefined) ?? null;
}
