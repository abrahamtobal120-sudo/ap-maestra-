import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import config from '../config.js';
import { serializeUser, normalizeUsername, isValidUsername, newId } from '../utils/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { createSession, destroySession, destroyUserSessions } from '../services/session.service.js';
import { logActivity, getFavoriteAppIds } from '../services/catalog.service.js';

const router = Router();

const cookieOpts = {
  httpOnly: true,
  sameSite: config.cookieSameSite,
  secure: config.cookieSecure,
  maxAge: config.sessionTtlHours * 3600 * 1000,
};

const logLogin = ({ userId = null, username, status, ip, device, error = null }) => {
  db.prepare(
    `INSERT INTO login_logs (id, user_id, username, status, ip_address, device, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(newId('log'), userId, username, status, ip || null, device || null, error);
};

const recentFailures = (username) =>
  db
    .prepare(
      `SELECT COUNT(*) c FROM login_logs
        WHERE username = ? AND status IN ('failed','blocked')
          AND created_at > datetime('now', ?)`
    )
    .get(username, `-${config.lockout.windowMinutes} minutes`).c;

// ---------------------------------------------------------------------------
//  LOGIN  (usuario .zentrix + PIN)
// ---------------------------------------------------------------------------
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const pin = req.body?.pin || '';
    const ip = req.ip;
    const device = (req.headers['user-agent'] || '').slice(0, 200);

    if (!username || !pin) {
      return res.status(400).json({ error: 'Usuario y PIN son obligatorios' });
    }
    if (!isValidUsername(username)) {
      return res.status(422).json({ error: 'El usuario debe terminar en .zentrix (ej: abraham.zentrix). No se permiten correos.' });
    }

    // Bloqueo temporal por demasiados intentos
    if (recentFailures(username) >= config.lockout.maxAttempts) {
      logLogin({ username, status: 'blocked', ip, device, error: 'lockout temporal' });
      return res.status(423).json({
        error: `Demasiados intentos fallidos. Acceso bloqueado temporalmente ${config.lockout.windowMinutes} minutos.`,
        locked: true,
      });
    }

    const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!row) {
      logLogin({ username, status: 'failed', ip, device, error: 'usuario inexistente' });
      return res.status(401).json({ error: 'Usuario o PIN incorrectos' });
    }
    if (row.blocked) {
      logLogin({ userId: row.id, username, status: 'blocked', ip, device, error: 'cuenta bloqueada' });
      return res.status(403).json({ error: 'Cuenta bloqueada. Contacta al super_admin.', blocked: true });
    }
    if (!row.active) {
      logLogin({ userId: row.id, username, status: 'inactive', ip, device, error: 'cuenta inactiva' });
      return res.status(403).json({ error: 'Cuenta inactiva. Contacta al super_admin.', inactive: true });
    }

    const ok = await bcrypt.compare(pin, row.pin_hash);
    if (!ok) {
      logLogin({ userId: row.id, username, status: 'failed', ip, device, error: 'PIN incorrecto' });
      const left = config.lockout.maxAttempts - recentFailures(username);
      return res.status(401).json({
        error: left > 0 ? `Usuario o PIN incorrectos. Intentos restantes: ${left}.` : 'Usuario o PIN incorrectos',
      });
    }

    // Éxito: crea sesión, registra acceso y actualiza last_login_at
    const token = createSession(row.id, { device, ip });
    db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(row.id);
    logLogin({ userId: row.id, username, status: 'success', ip, device });
    logActivity({ userId: row.id, action: 'login', ip });

    res.cookie('zx_token', token, cookieOpts);
    const user = serializeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(row.id));
    user.favorites = getFavoriteAppIds(row.id);
    res.json({ token, user });
  })
);

// ---------------------------------------------------------------------------
//  LOGOUT
// ---------------------------------------------------------------------------
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    if (req.cookies?.zx_token) destroySession(req.cookies.zx_token);
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) destroySession(header.slice(7));
    res.clearCookie('zx_token');
    res.clearCookie('zx_app_access', { path: '/apps' });
    res.json({ ok: true });
  })
);

// ---------------------------------------------------------------------------
//  SESIÓN ACTUAL
// ---------------------------------------------------------------------------
router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const user = req.user;
    user.favorites = getFavoriteAppIds(user.id);
    res.json({ user });
  })
);

// ---------------------------------------------------------------------------
//  CAMBIAR MI PIN  (también limpia must_change_pin)
// ---------------------------------------------------------------------------
router.post(
  '/change-pin',
  authRequired,
  asyncHandler(async (req, res) => {
    const { current_pin = '', new_pin = '' } = req.body || {};
    if (new_pin.length < 6) {
      return res.status(400).json({ error: 'El nuevo PIN debe tener al menos 6 caracteres' });
    }
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const ok = await bcrypt.compare(current_pin, row.pin_hash);
    if (!ok) return res.status(401).json({ error: 'El PIN actual es incorrecto' });

    const hash = await bcrypt.hash(new_pin, 10);
    db.prepare("UPDATE users SET pin_hash = ?, must_change_pin = 0, updated_at = datetime('now') WHERE id = ?")
      .run(hash, req.user.id);
    logActivity({ userId: req.user.id, action: 'change_pin' });

    // Cierra otras sesiones y mantiene la actual
    destroyUserSessions(req.user.id);
    const token = createSession(req.user.id, { device: (req.headers['user-agent'] || '').slice(0, 200), ip: req.ip });
    res.cookie('zx_token', token, cookieOpts);
    res.json({ ok: true, token });
  })
);

export default router;
