import { Router } from 'express';
import db from '../db/database.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

// Lista global de deployments (con nombre de app)
router.get(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const rows = db
      .prepare(
        `SELECT d.*, a.name AS app_name, a.slug AS app_slug
           FROM deployments d
           LEFT JOIN apps a ON a.id = d.app_id
          ORDER BY d.created_at DESC
          LIMIT 100`
      )
      .all();
    res.json({ deployments: rows });
  })
);

// Detalle + logs de un deployment (para refrescar logs en vivo)
router.get(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const row = db
      .prepare(
        `SELECT d.*, a.name AS app_name, a.slug AS app_slug
           FROM deployments d LEFT JOIN apps a ON a.id = d.app_id
          WHERE d.id = ?`
      )
      .get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Deployment no encontrado' });
    res.json({ deployment: row });
  })
);

export default router;
