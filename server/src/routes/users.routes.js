import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import config from '../config.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/error.js';
import { newId, serializeUser } from '../utils/helpers.js';

const router = Router();
const ROLES = ['admin', 'user', 'tester'];

// --- Perfil propio ---------------------------------------------------------
router.put(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const { name, password, avatar_url } = req.body || {};
    const fields = [];
    const values = [];
    if (name) { fields.push('name = ?'); values.push(name); }
    if (avatar_url !== undefined) { fields.push('avatar_url = ?'); values.push(avatar_url); }
    if (password) { fields.push('password = ?'); values.push(await bcrypt.hash(password, 10)); }
    if (!fields.length) return res.json({ user: req.user });
    fields.push("updated_at = datetime('now')");
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values, req.user.id);
    res.json({ user: serializeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  })
);

router.post(
  '/me/avatar',
  authRequired,
  upload.single('avatar'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
    const url = `${config.publicBaseUrl}/uploads/${req.file.filename}`;
    db.prepare("UPDATE users SET avatar_url = ?, updated_at = datetime('now') WHERE id = ?").run(url, req.user.id);
    res.json({ url });
  })
);

// --- Administración de usuarios -------------------------------------------
router.get(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map((u) => serializeUser(u));
    res.json({ users: rows });
  })
);

router.post(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const { name, email, password, role = 'user', allowed_apps = [], active = true } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Nombre, email y contraseña son obligatorios' });
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Rol inválido' });
    const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(String(email).toLowerCase());
    if (exists) return res.status(409).json({ error: 'Ya existe un usuario con ese email' });

    const id = newId('usr');
    db.prepare(
      `INSERT INTO users (id, name, email, password, role, allowed_apps, active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, name, String(email).toLowerCase().trim(), await bcrypt.hash(password, 10), role, JSON.stringify(allowed_apps), active ? 1 : 0);
    res.status(201).json({ user: serializeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
  })
);

router.put(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });
    const { name, email, role, active, allowed_apps, password } = req.body || {};
    if (role && !ROLES.includes(role)) return res.status(400).json({ error: 'Rol inválido' });

    const fields = [];
    const values = [];
    if (name) { fields.push('name = ?'); values.push(name); }
    if (email) { fields.push('email = ?'); values.push(String(email).toLowerCase().trim()); }
    if (role) { fields.push('role = ?'); values.push(role); }
    if (active !== undefined) { fields.push('active = ?'); values.push(active ? 1 : 0); }
    if (Array.isArray(allowed_apps)) { fields.push('allowed_apps = ?'); values.push(JSON.stringify(allowed_apps)); }
    if (password) { fields.push('password = ?'); values.push(await bcrypt.hash(password, 10)); }
    fields.push("updated_at = datetime('now')");
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values, existing.id);
    res.json({ user: serializeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id)) });
  })
);

router.delete(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  })
);

export default router;
