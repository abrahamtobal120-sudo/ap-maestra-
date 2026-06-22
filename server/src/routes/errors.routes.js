import { Router } from 'express';
import db from '../db/database.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/error.js';
import { newId } from '../utils/helpers.js';
import config from '../config.js';
import { logActivity } from '../services/catalog.service.js';

const router = Router();

// Crear reporte de error (cualquier usuario autenticado)
router.post(
  '/',
  authRequired,
  upload.single('screenshot'),
  asyncHandler(async (req, res) => {
    const { app_id, message } = req.body || {};
    if (!message?.trim()) return res.status(400).json({ error: 'El mensaje es obligatorio' });
    const screenshot_url = req.file ? `${config.publicBaseUrl}/uploads/${req.file.filename}` : null;
    const id = newId('err');
    db.prepare(
      `INSERT INTO error_reports (id, app_id, user_id, message, screenshot_url, status)
       VALUES (?, ?, ?, ?, ?, 'open')`
    ).run(id, app_id || null, req.user.id, message.trim(), screenshot_url);
    logActivity({ userId: req.user.id, appId: app_id || null, action: 'report_error' });
    res.status(201).json({ ok: true, id });
  })
);

// Listado (admin)
router.get(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const rows = db
      .prepare(
        `SELECT e.*, a.name AS app_name, u.display_name AS user_name, u.username AS user_email
           FROM error_reports e
           LEFT JOIN apps a ON a.id = e.app_id
           LEFT JOIN users u ON u.id = e.user_id
          ORDER BY e.created_at DESC
          LIMIT 200`
      )
      .all();
    res.json({ reports: rows });
  })
);

// Cambiar estado de un reporte (admin)
router.patch(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!['open', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }
    const r = db.prepare('UPDATE error_reports SET status = ? WHERE id = ?').run(status, req.params.id);
    if (!r.changes) return res.status(404).json({ error: 'Reporte no encontrado' });
    res.json({ ok: true });
  })
);

export default router;
