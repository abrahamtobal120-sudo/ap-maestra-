import crypto from 'node:crypto';
import db from '../db/database.js';
import config from '../config.js';
import { newId } from '../utils/helpers.js';

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const isoIn = (hours) => new Date(Date.now() + hours * 3600 * 1000).toISOString();

// Crea una sesión segura y devuelve el token en claro (sólo se entrega una vez).
export const createSession = (userId, { device = null, ip = null } = {}) => {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    `INSERT INTO sessions (id, user_id, token, device, ip_address, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(newId('ses'), userId, sha256(token), device, ip, isoIn(config.sessionTtlHours));
  return token;
};

// Devuelve la fila de sesión válida (no expirada) para un token en claro.
export const getValidSession = (token) => {
  if (!token) return null;
  const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(sha256(token));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.id);
    return null;
  }
  return row;
};

export const destroySession = (token) => {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(sha256(token));
};

export const destroyUserSessions = (userId) => {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
};

// Limpieza ocasional de sesiones expiradas
export const cleanupExpiredSessions = () => {
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
};
