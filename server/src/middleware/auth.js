import { verifyAuthToken } from '../utils/jwt.js';
import db from '../db/database.js';
import { serializeUser } from '../utils/helpers.js';

// Extrae el token del header Authorization: Bearer o de la cookie zx_token
const extractToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies?.zx_token) return req.cookies.zx_token;
  return null;
};

export const authRequired = (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'No autenticado' });
  try {
    const payload = verifyAuthToken(token);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row || !row.active) return res.status(401).json({ error: 'Sesión inválida' });
    req.user = serializeUser(row);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

export const adminRequired = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Se requieren permisos de administrador' });
  }
  next();
};

// Permite roles específicos
export const roleRequired = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'No autorizado' });
  }
  next();
};
