import { Router } from 'express';
import db from '../db/database.js';
import config from '../config.js';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/error.js';
import { newId, slugify, serializeApp, parseJson } from '../utils/helpers.js';
import { signAppAccessToken } from '../utils/jwt.js';
import {
  canSee,
  getVisibleApps,
  getAllowedSlugs,
  getRecentAppsForUser,
  getFavoriteAppIds,
  logActivity,
} from '../services/catalog.service.js';
import { startDeployment, rollbackToVersion } from '../services/deploy.service.js';

const router = Router();

const getAppOr404 = (id) => {
  const row = db.prepare('SELECT * FROM apps WHERE id = ? OR slug = ?').get(id, id);
  if (!row) {
    const err = new Error('App no encontrada');
    err.status = 404;
    throw err;
  }
  return row;
};

// ---------------------------------------------------------------------------
//  CATÁLOGO (usuario autenticado)
// ---------------------------------------------------------------------------
router.get(
  '/',
  authRequired,
  asyncHandler(async (req, res) => {
    const apps = getVisibleApps(req.user);
    const favorites = new Set(getFavoriteAppIds(req.user.id));
    res.json({
      apps: apps.map((a) => ({ ...a, is_favorite: favorites.has(a.id) })),
    });
  })
);

// Secciones de inicio: destacadas, recientes, favoritas, categorías
router.get(
  '/catalog/sections',
  authRequired,
  asyncHandler(async (req, res) => {
    const apps = getVisibleApps(req.user);
    const favoriteIds = new Set(getFavoriteAppIds(req.user.id));
    const decorate = (a) => ({ ...a, is_favorite: favoriteIds.has(a.id) });

    const categoriesMap = {};
    for (const a of apps) categoriesMap[a.category] = (categoriesMap[a.category] || 0) + 1;

    res.json({
      featured: apps.filter((a) => a.featured).map(decorate),
      recent: getRecentAppsForUser(req.user).map(decorate),
      favorites: apps.filter((a) => favoriteIds.has(a.id)).map(decorate),
      all: apps.map(decorate),
      categories: Object.entries(categoriesMap).map(([name, count]) => ({ name, count })),
    });
  })
);

// Detalle de una app (sólo si el usuario puede verla)
router.get(
  '/:id',
  authRequired,
  asyncHandler(async (req, res) => {
    const app = serializeApp(getAppOr404(req.params.id));
    if (!canSee(req.user, app)) return res.status(403).json({ error: 'No autorizado para esta app' });
    const favorites = new Set(getFavoriteAppIds(req.user.id));
    res.json({ app: { ...app, is_favorite: favorites.has(app.id) } });
  })
);

// ---------------------------------------------------------------------------
//  ABRIR APP: valida permiso, cuenta apertura y emite cookie de acceso a /apps
// ---------------------------------------------------------------------------
router.post(
  '/:id/open',
  authRequired,
  asyncHandler(async (req, res) => {
    const app = serializeApp(getAppOr404(req.params.id));
    if (!canSee(req.user, app)) return res.status(403).json({ error: 'No autorizado para esta app' });
    if (!app.app_url) return res.status(409).json({ error: 'La app aún no ha sido publicada (sin URL)' });
    if (app.status === 'maintenance') {
      return res.status(503).json({ error: 'La app está en mantenimiento', maintenance: true });
    }

    db.prepare("UPDATE apps SET open_count = open_count + 1 WHERE id = ?").run(app.id);
    logActivity({ userId: req.user.id, appId: app.id, action: 'open_app', ip: req.ip });

    // Cookie firmada, válida sólo en el path /apps, con los slugs autorizados
    const slugs = getAllowedSlugs(req.user);
    const accessToken = signAppAccessToken(req.user, slugs);
    res.cookie('zx_app_access', accessToken, {
      httpOnly: true,
      path: '/apps',
      sameSite: config.cookieSameSite,
      secure: config.cookieSecure,
      maxAge: 1000 * 60 * 60 * 8,
    });

    res.json({ app_url: app.app_url, slug: app.slug });
  })
);

// ---------------------------------------------------------------------------
//  FAVORITOS
// ---------------------------------------------------------------------------
router.post(
  '/:id/favorite',
  authRequired,
  asyncHandler(async (req, res) => {
    const app = serializeApp(getAppOr404(req.params.id));
    if (!canSee(req.user, app)) return res.status(403).json({ error: 'No autorizado' });
    db.prepare('INSERT OR IGNORE INTO favorites (user_id, app_id) VALUES (?, ?)').run(req.user.id, app.id);
    res.json({ ok: true, favorite: true });
  })
);

router.delete(
  '/:id/favorite',
  authRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND app_id = ?').run(req.user.id, app.id);
    res.json({ ok: true, favorite: false });
  })
);

// ---------------------------------------------------------------------------
//  REPORTE DE PROBLEMA desde la barra superior de la app
// ---------------------------------------------------------------------------
router.post(
  '/:id/report',
  authRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    const { message } = req.body || {};
    if (!message?.trim()) return res.status(400).json({ error: 'Describe el problema' });
    const id = newId('err');
    db.prepare(
      `INSERT INTO error_reports (id, app_id, user_id, message, status) VALUES (?, ?, ?, ?, 'open')`
    ).run(id, app.id, req.user.id, message.trim());
    logActivity({ userId: req.user.id, appId: app.id, action: 'report_error' });
    res.status(201).json({ ok: true, id });
  })
);

// ===========================================================================
//  ADMIN
// ===========================================================================
const buildAppPayload = (body, existing = {}) => {
  const name = body.name ?? existing.name;
  return {
    name,
    description: body.description ?? existing.description ?? '',
    icon_url: body.icon_url ?? existing.icon_url ?? null,
    repo_url: body.repo_url ?? existing.repo_url ?? null,
    branch: body.branch ?? existing.branch ?? 'main',
    install_command: body.install_command ?? existing.install_command ?? 'npm install',
    build_command: body.build_command ?? existing.build_command ?? 'npm run build',
    output_folder: body.output_folder ?? existing.output_folder ?? 'dist',
    app_url: body.app_url ?? existing.app_url ?? null,
    category: body.category ?? existing.category ?? 'General',
    status: body.status ?? existing.status ?? 'stable',
    active: body.active !== undefined ? (body.active ? 1 : 0) : (existing.active ?? 1),
    featured: body.featured !== undefined ? (body.featured ? 1 : 0) : (existing.featured ?? 0),
    allowed_users: JSON.stringify(
      Array.isArray(body.allowed_users) ? body.allowed_users : parseJson(existing.allowed_users, [])
    ),
    sort_order: body.sort_order !== undefined ? Number(body.sort_order) : (existing.sort_order ?? 0),
  };
};

router.post(
  '/',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const p = buildAppPayload(req.body);
    if (!p.name?.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });

    const id = newId('app');
    let slug = slugify(req.body.slug || p.name);
    // Garantiza unicidad del slug
    let n = 1;
    while (db.prepare('SELECT 1 FROM apps WHERE slug = ?').get(slug)) slug = `${slugify(p.name)}-${++n}`;

    db.prepare(
      `INSERT INTO apps (id, slug, name, description, icon_url, repo_url, branch, install_command,
                         build_command, output_folder, app_url, category, status, active, featured,
                         allowed_users, sort_order)
       VALUES (@id, @slug, @name, @description, @icon_url, @repo_url, @branch, @install_command,
               @build_command, @output_folder, @app_url, @category, @status, @active, @featured,
               @allowed_users, @sort_order)`
    ).run({ id, slug, ...p });

    logActivity({ userId: req.user.id, appId: id, action: 'create_app' });
    res.status(201).json({ app: serializeApp(db.prepare('SELECT * FROM apps WHERE id = ?').get(id)) });
  })
);

router.put(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const existing = getAppOr404(req.params.id);
    const p = buildAppPayload(req.body, existing);
    db.prepare(
      `UPDATE apps SET name=@name, description=@description, icon_url=@icon_url, repo_url=@repo_url,
              branch=@branch, install_command=@install_command, build_command=@build_command,
              output_folder=@output_folder, app_url=@app_url, category=@category, status=@status,
              active=@active, featured=@featured, allowed_users=@allowed_users, sort_order=@sort_order,
              updated_at=datetime('now')
       WHERE id=@id`
    ).run({ id: existing.id, ...p });
    logActivity({ userId: req.user.id, appId: existing.id, action: 'update_app' });
    res.json({ app: serializeApp(db.prepare('SELECT * FROM apps WHERE id = ?').get(existing.id)) });
  })
);

router.delete(
  '/:id',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    db.prepare('DELETE FROM apps WHERE id = ?').run(app.id);
    logActivity({ userId: req.user.id, appId: app.id, action: 'delete_app' });
    res.json({ ok: true });
  })
);

// Subir icono y devolver su URL
router.post(
  '/upload/icon',
  authRequired,
  adminRequired,
  upload.single('icon'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
    res.json({ url: `${config.publicBaseUrl}/uploads/${req.file.filename}` });
  })
);

// Lanzar un deploy / redeploy manual
router.post(
  '/:id/deploy',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    const deployment = startDeployment(app, { triggeredBy: req.user.id });
    res.status(202).json({ deployment });
  })
);

// Rollback a una versión anterior
router.post(
  '/:id/rollback',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    const versionNumber = Number(req.body?.version_number);
    if (!versionNumber) return res.status(400).json({ error: 'version_number es obligatorio' });
    const deployment = await rollbackToVersion(app, versionNumber, { triggeredBy: req.user.id });
    res.json({ deployment });
  })
);

// Deployments y versiones de una app
router.get(
  '/:id/deployments',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    const rows = db
      .prepare('SELECT * FROM deployments WHERE app_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(app.id);
    res.json({ deployments: rows });
  })
);

router.get(
  '/:id/versions',
  authRequired,
  adminRequired,
  asyncHandler(async (req, res) => {
    const app = getAppOr404(req.params.id);
    const rows = db
      .prepare('SELECT * FROM app_versions WHERE app_id = ? ORDER BY version_number DESC')
      .all(app.id);
    res.json({ versions: rows });
  })
);

export default router;
