import db from '../db/database.js';
import { newId, serializeApp } from '../utils/helpers.js';

/**
 * Determina si un usuario puede VER/ABRIR una app según permisos y estado.
 * Reglas:
 *  - admin ve todo.
 *  - app inactiva: sólo admin.
 *  - app beta: sólo testers o usuarios explícitamente autorizados.
 *  - allowed_users vacío  => visible para todos los autenticados.
 *  - allowed_users con ids => sólo esos usuarios (o quien la tenga en allowed_apps).
 */
export const canSee = (user, app) => {
  if (!user) return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (!app.active) return false;

  const inAllowedUsers = (app.allowed_users || []).includes(user.id);
  const inUserApps = (user.allowed_apps || []).includes(app.id);
  const explicit = inAllowedUsers || inUserApps;
  const publicToAll = (app.allowed_users || []).length === 0;

  if (app.status === 'beta') {
    return user.role === 'tester' || explicit;
  }
  return explicit || publicToAll;
};

export const getVisibleApps = (user) => {
  const rows = db
    .prepare('SELECT * FROM apps ORDER BY sort_order ASC, name ASC')
    .all()
    .map(serializeApp);
  return rows.filter((app) => canSee(user, app));
};

export const getAllowedSlugs = (user) =>
  getVisibleApps(user)
    .filter((a) => a.app_url)
    .map((a) => a.slug);

export const logActivity = ({ userId = null, appId = null, action, metadata = null, ip = null }) => {
  try {
    db.prepare(
      `INSERT INTO activity_log (id, user_id, app_id, action, metadata, ip)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(newId('act'), userId, appId, action, metadata ? JSON.stringify(metadata) : null, ip);
  } catch (e) {
    console.error('[activity_log] error:', e.message);
  }
};

// Apps recientes del usuario, derivadas del log de actividad (acción open_app)
export const getRecentAppsForUser = (user, limit = 12) => {
  const rows = db
    .prepare(
      `SELECT a.*, MAX(l.created_at) AS opened_at
         FROM activity_log l
         JOIN apps a ON a.id = l.app_id
        WHERE l.user_id = ? AND l.action = 'open_app'
        GROUP BY a.id
        ORDER BY opened_at DESC
        LIMIT ?`
    )
    .all(user.id, limit)
    .map(serializeApp);
  return rows.filter((app) => canSee(user, app));
};

export const getFavoriteAppIds = (userId) =>
  db.prepare('SELECT app_id FROM favorites WHERE user_id = ?').all(userId).map((r) => r.app_id);
