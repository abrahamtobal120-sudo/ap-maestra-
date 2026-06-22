import { Router } from 'express';
import db from '../db/database.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

router.get(
  '/dashboard',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const count = (sql, ...args) => db.prepare(sql).get(...args)?.c ?? 0;

    res.json({
      totals: {
        apps: count('SELECT COUNT(*) c FROM apps'),
        apps_active: count('SELECT COUNT(*) c FROM apps WHERE active = 1'),
        apps_beta: count("SELECT COUNT(*) c FROM apps WHERE status = 'beta'"),
        apps_maintenance: count("SELECT COUNT(*) c FROM apps WHERE status = 'maintenance'"),
        users: count('SELECT COUNT(*) c FROM users'),
        deployments: count('SELECT COUNT(*) c FROM deployments'),
        deployments_failed: count("SELECT COUNT(*) c FROM deployments WHERE status = 'failed'"),
        open_errors: count("SELECT COUNT(*) c FROM error_reports WHERE status = 'open'"),
        total_opens: count('SELECT COALESCE(SUM(open_count),0) c FROM apps'),
      },
      top_apps: db
        .prepare('SELECT id, name, slug, icon_url, open_count, category FROM apps ORDER BY open_count DESC LIMIT 8')
        .all(),
      recent_deployments: db
        .prepare(
          `SELECT d.id, d.status, d.version_number, d.created_at, a.name AS app_name
             FROM deployments d LEFT JOIN apps a ON a.id = d.app_id
            ORDER BY d.created_at DESC LIMIT 8`
        )
        .all(),
      recent_errors: db
        .prepare(
          `SELECT e.id, e.message, e.status, e.created_at, a.name AS app_name
             FROM error_reports e LEFT JOIN apps a ON a.id = e.app_id
            ORDER BY e.created_at DESC LIMIT 6`
        )
        .all(),
    });
  })
);

router.get(
  '/activity',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const rows = db
      .prepare(
        `SELECT l.*, u.display_name AS user_name, a.name AS app_name
           FROM activity_log l
           LEFT JOIN users u ON u.id = l.user_id
           LEFT JOIN apps a ON a.id = l.app_id
          ORDER BY l.created_at DESC
          LIMIT 150`
      )
      .all();
    res.json({ activity: rows });
  })
);

export default router;
