import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import config from '../config.js';
import { signAuthToken } from '../utils/jwt.js';
import { serializeUser } from '../utils/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { logActivity, getFavoriteAppIds } from '../services/catalog.service.js';

const router = Router();

const cookieOpts = {
  httpOnly: true,
  sameSite: config.cookieSameSite,
  secure: config.cookieSecure,
  maxAge: 1000 * 60 * 60 * 12,
};

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son obligatorios' });
    }
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase().trim());
    if (!row || !row.active) return res.status(401).json({ error: 'Credenciales inválidas' });

    const ok = await bcrypt.compare(password, row.password);
    if (!ok) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = signAuthToken(row);
    res.cookie('zx_token', token, cookieOpts);
    logActivity({ userId: row.id, action: 'login', ip: req.ip });

    const user = serializeUser(row);
    user.favorites = getFavoriteAppIds(row.id);
    res.json({ token, user });
  })
);

router.post('/logout', (req, res) => {
  res.clearCookie('zx_token');
  res.clearCookie('zx_app_access', { path: '/apps' });
  res.json({ ok: true });
});

router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const user = req.user;
    user.favorites = getFavoriteAppIds(user.id);
    res.json({ user });
  })
);

export default router;
