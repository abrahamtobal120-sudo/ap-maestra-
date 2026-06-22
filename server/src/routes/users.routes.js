import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import config from '../config.js';
import { authRequired, adminRequired, superAdminRequired } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/error.js';
import { newId, serializeUser, normalizeUsername, isValidUsername, suggestUsername } from '../utils/helpers.js';
import { destroyUserSessions } from '../services/session.service.js';
import { logActivity } from '../services/catalog.service.js';

const router = Router();
const ROLES = ['super_admin', 'admin', 'tester', 'user'];

const getUserOr404 = (id) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!row) { const e = new Error('Usuario no encontrado'); e.status = 404; throw e; }
  return row;
};

// ¿Puede el actor administrar a este usuario objetivo?
const canActOn = (actor, target) => {
  if (actor.role === 'super_admin') return true;
  if (actor.role === 'admin') return ['user', 'tester'].includes(target.role); // admin no toca admin/super_admin
  return false;
};
// ¿Puede el actor asignar este rol?
const canAssignRole = (actor, role) => {
  if (actor.role === 'super_admin') return true;
  if (actor.role === 'admin') return ['user', 'tester'].includes(role); // sólo super_admin crea admins
  return false;
};

// --- Utilidad: sugerir usuario válido a partir de texto ---
router.get('/suggest-username', authRequired, adminRequired, (req, res) => {
  res.json({ username: suggestUsername(req.query.q || '') });
});

// --- Perfil propio (nombre visible / avatar) ---
router.put(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const { display_name, avatar_url } = req.body || {};
    const fields = [];
    const values = [];
    if (display_name) { fields.push('display_name = ?'); values.push(display_name); }
    if (avatar_url !== undefined) { fields.push('avatar_url = ?'); values.push(avatar_url); }
    if (!fields.length) return res.json({ user: req.user });
    fields.push("updated_at = datetime('now')");
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values, req.user.id);
    res.json({ user: serializeUser(getUserOr404(req.user.id)) });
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

// --- Listado de usuarios (admin + super_admin) ---
router.get(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map(serializeUser);
    res.json({ users: rows });
  })
);

// --- Crear usuario ---
router.post(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const { pin, display_name, role = 'user', active = true, allowed_apps = [] } = req.body || {};

    if (!isValidUsername(username)) {
      return res.status(422).json({ error: 'El usuario debe terminar en .zentrix, sin espacios ni correos.', suggestion: suggestUsername(req.body?.username) });
    }
    if (!display_name?.trim()) return res.status(400).json({ error: 'El nombre visible es obligatorio' });
    if (!pin || String(pin).length < 6) return res.status(400).json({ error: 'El PIN inicial debe tener al menos 6 caracteres' });
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Rol inválido' });
    if (!canAssignRole(req.user, role)) return res.status(403).json({ error: 'Sólo el super_admin puede crear administradores' });
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
      return res.status(409).json({ error: 'Ya existe un usuario con ese nombre' });
    }

    const id = newId('usr');
    db.prepare(
      `INSERT INTO users (id, username, pin_hash, display_name, role, active, blocked, allowed_apps, must_change_pin)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, 1)`
    ).run(id, username, await bcrypt.hash(String(pin), 10), display_name.trim(), role, active ? 1 : 0, JSON.stringify(allowed_apps));

    logActivity({ userId: req.user.id, action: 'create_user', metadata: { username, role } });
    res.status(201).json({ user: serializeUser(getUserOr404(id)) });
  })
);

// --- Editar usuario (nombre, rol, estado, apps) ---
router.put(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    if (!canActOn(req.user, target)) return res.status(403).json({ error: 'No puedes administrar a este usuario' });

    const { display_name, role, active, blocked, allowed_apps } = req.body || {};
    const fields = [];
    const values = [];
    if (display_name) { fields.push('display_name = ?'); values.push(display_name); }
    if (role) {
      if (!ROLES.includes(role)) return res.status(400).json({ error: 'Rol inválido' });
      if (!canAssignRole(req.user, role)) return res.status(403).json({ error: 'No puedes asignar ese rol' });
      fields.push('role = ?'); values.push(role);
    }
    if (active !== undefined) { fields.push('active = ?'); values.push(active ? 1 : 0); }
    if (blocked !== undefined) {
      if (target.role === 'super_admin') return res.status(403).json({ error: 'No se puede bloquear a un super_admin' });
      fields.push('blocked = ?'); values.push(blocked ? 1 : 0);
      if (blocked) destroyUserSessions(target.id);
    }
    if (Array.isArray(allowed_apps)) { fields.push('allowed_apps = ?'); values.push(JSON.stringify(allowed_apps)); }
    if (!fields.length) return res.json({ user: serializeUser(target) });

    fields.push("updated_at = datetime('now')");
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values, target.id);
    logActivity({ userId: req.user.id, action: 'update_user', metadata: { target: target.username } });
    res.json({ user: serializeUser(getUserOr404(target.id)) });
  })
);

// --- Activar/desactivar y bloquear/desbloquear ---
router.patch(
  '/:id/status',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    if (!canActOn(req.user, target)) return res.status(403).json({ error: 'No autorizado' });
    const { active, blocked } = req.body || {};
    if (blocked !== undefined && target.role === 'super_admin') {
      return res.status(403).json({ error: 'No se puede bloquear a un super_admin' });
    }
    const fields = [];
    const values = [];
    if (active !== undefined) { fields.push('active = ?'); values.push(active ? 1 : 0); }
    if (blocked !== undefined) { fields.push('blocked = ?'); values.push(blocked ? 1 : 0); if (blocked) destroyUserSessions(target.id); }
    if (!fields.length) return res.status(400).json({ error: 'Nada que cambiar' });
    fields.push("updated_at = datetime('now')");
    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values, target.id);
    logActivity({ userId: req.user.id, action: 'user_status', metadata: { target: target.username, active, blocked } });
    res.json({ user: serializeUser(getUserOr404(target.id)) });
  })
);

// --- Cambiar PIN de un usuario (queda must_change_pin) ---
router.post(
  '/:id/pin',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    if (!canActOn(req.user, target) && target.id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado' });
    }
    const { pin } = req.body || {};
    if (!pin || String(pin).length < 6) return res.status(400).json({ error: 'El PIN debe tener al menos 6 caracteres' });
    db.prepare("UPDATE users SET pin_hash = ?, must_change_pin = 1, updated_at = datetime('now') WHERE id = ?")
      .run(await bcrypt.hash(String(pin), 10), target.id);
    destroyUserSessions(target.id);
    logActivity({ userId: req.user.id, action: 'reset_pin', metadata: { target: target.username } });
    res.json({ ok: true });
  })
);

// --- Eliminar usuario (sólo super_admin; no super_admin ni a sí mismo) ---
router.delete(
  '/:id',
  authRequired,
  superAdminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    if (target.id === req.user.id) return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
    if (target.role === 'super_admin') return res.status(403).json({ error: 'No se puede eliminar a un super_admin' });
    db.prepare('DELETE FROM users WHERE id = ?').run(target.id);
    logActivity({ userId: req.user.id, action: 'delete_user', metadata: { target: target.username } });
    res.json({ ok: true });
  })
);

// --- Intentos de login de un usuario ---
router.get(
  '/:id/login-logs',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    const logs = db
      .prepare('SELECT * FROM login_logs WHERE username = ? OR user_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(target.username, target.id);
    res.json({ logs });
  })
);

// --- Actividad de un usuario ---
router.get(
  '/:id/activity',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const target = getUserOr404(req.params.id);
    const activity = db
      .prepare(
        `SELECT l.*, a.name AS app_name FROM activity_log l
           LEFT JOIN apps a ON a.id = l.app_id
          WHERE l.user_id = ? ORDER BY l.created_at DESC LIMIT 50`
      )
      .all(target.id);
    res.json({ activity });
  })
);

export default router;
