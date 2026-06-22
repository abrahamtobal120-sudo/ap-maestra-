import crypto from 'node:crypto';

export const newId = (prefix = '') =>
  (prefix ? `${prefix}_` : '') + crypto.randomUUID().replace(/-/g, '').slice(0, 20);

export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48) || 'app';

export const parseJson = (value, fallback) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const nowIso = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

// Normaliza la fila de app: convierte enteros<->booleanos y parsea JSON
export const serializeApp = (row) => {
  if (!row) return row;
  return {
    ...row,
    active: !!row.active,
    featured: !!row.featured,
    allowed_users: parseJson(row.allowed_users, []),
  };
};

// Devuelve el usuario seguro (sin pin_hash) con campos normalizados.
export const serializeUser = (row) => {
  if (!row) return row;
  const { pin_hash, ...rest } = row; // nunca exponer el hash
  return {
    ...rest,
    active: !!row.active,
    blocked: !!row.blocked,
    must_change_pin: !!row.must_change_pin,
    allowed_apps: parseJson(row.allowed_apps, []),
  };
};

// ---------------------------------------------------------------------------
//  Validación de usuarios privados .zentrix (sin correos, sin registro público)
// ---------------------------------------------------------------------------
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?\.zentrix$/;

export const normalizeUsername = (raw) => String(raw ?? '').trim().toLowerCase();

export const isValidUsername = (u) => {
  if (typeof u !== 'string') return false;
  if (u.includes('@')) return false;          // no correos
  if (/\s/.test(u)) return false;             // no espacios
  if (!u.endsWith('.zentrix')) return false;  // debe terminar en .zentrix
  return USERNAME_RE.test(u);
};

// Sugiere un usuario válido a partir de un texto libre (ej: "juan" -> "juan.zentrix")
export const suggestUsername = (raw) => {
  let base = normalizeUsername(raw)
    .replace(/@.*/g, '')          // quita cualquier parte de correo
    .replace(/\.zentrix$/g, '')   // evita duplicar el sufijo
    .replace(/[^a-z0-9._-]/g, '') // sólo caracteres válidos
    .replace(/^[._-]+|[._-]+$/g, '');
  if (!base) base = 'usuario';
  return `${base}.zentrix`;
};
