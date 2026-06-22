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

export const serializeUser = (row, { includePassword = false } = {}) => {
  if (!row) return row;
  const { password, ...rest } = row;
  const out = {
    ...rest,
    active: !!row.active,
    allowed_apps: parseJson(row.allowed_apps, []),
  };
  if (includePassword) out.password = password;
  return out;
};
