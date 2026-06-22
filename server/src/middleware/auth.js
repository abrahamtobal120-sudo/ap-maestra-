import db from '../db/database.js';
import { serializeUser } from '../utils/helpers.js';
import { getValidSession } from '../services/session.service.js';

// Roles con acceso de administración
export const ADMIN_ROLES = ['super_admin', 'admin'];

const extractToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies?.zx_token) return req.cookies.zx_token;
  return null;
};

export const authRequired = (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'No autenticado' });

  const session = getValidSession(token);
  if (!session) return res.status(401).json({ error: 'Sesión inválida o expirada' });

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id);
  if (!row) return res.status(401).json({ error: 'Sesión inválida' });
  if (row.blocked) return res.status(403).json({ error: 'Cuenta bloqueada. Contacta al super_admin.', blocked: true });
  if (!row.active) return res.status(403).json({ error: 'Cuenta inactiva. Contacta al super_admin.', inactive: true });

  req.user = serializeUser(row);
  req.sessionToken = token;
  next();
};

export const adminRequired = (req, res, next) => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    return res.status(403).json({ error: 'Se requieren permisos de administrador' });
  }
  next();
};

export const superAdminRequired = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Sólo el super_admin puede realizar esta acción' });
  }
  next();
};

export const roleRequired = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'No autorizado' });
  }
  next();
};
