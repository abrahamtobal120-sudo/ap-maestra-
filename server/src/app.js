import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';

import config from './config.js';
import './db/database.js'; // inicializa la base de datos
import { notFound, errorHandler } from './middleware/error.js';
import { verifyAppAccessToken } from './utils/jwt.js';

import authRoutes from './routes/auth.routes.js';
import appsRoutes from './routes/apps.routes.js';
import usersRoutes from './routes/users.routes.js';
import deploymentsRoutes from './routes/deployments.routes.js';
import errorsRoutes from './routes/errors.routes.js';
import statsRoutes from './routes/stats.routes.js';
import downloadsRoutes from './routes/downloads.routes.js';

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false, // las mini apps traen su propio CSS/JS
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    // Permite incrustar las mini apps en un iframe del mismo origen (app madre)
    frameguard: { action: 'sameorigin' },
  })
);
app.use(
  cors({
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(','),
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (config.env !== 'test') app.use(morgan('dev'));

// --- Salud ---
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'zentrix-app-hub', version: '1.0.0' }));

// --- API ---
app.use('/api/auth', authRoutes);
app.use('/api/apps', appsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/deployments', deploymentsRoutes);
app.use('/api/error-reports', errorsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/downloads', downloadsRoutes);

// --- Archivos subidos (iconos, capturas) ---
app.use('/uploads', express.static(config.paths.uploadsDir));

// --- Binarios descargables (APK / DMG) ---
const downloadsDir = path.resolve(config.paths.serverRoot, '../downloads');
fs.mkdirSync(downloadsDir, { recursive: true });
app.use('/downloads', express.static(downloadsDir));

// ===========================================================================
//  MINI APPS PUBLICADAS  ->  /apps/<slug>/...
//  Protegidas por la cookie de acceso firmada (zx_app_access).
// ===========================================================================
const appAccessGate = (req, res, next) => {
  const slug = req.path.split('/').filter(Boolean)[0];
  if (!slug) return res.status(404).end();

  const token = req.cookies?.zx_app_access;
  if (!token) {
    return res.status(401).type('html').send(unauthorizedPage('Inicia sesión en Zentrix App Hub para abrir esta app.'));
  }
  try {
    const payload = verifyAppAccessToken(token);
    if (payload.role === 'super_admin' || payload.role === 'admin' || (payload.slugs || []).includes(slug)) {
      req.appSlug = slug;
      return next();
    }
    return res.status(403).type('html').send(unauthorizedPage('No tienes permiso para abrir esta app.'));
  } catch {
    return res.status(401).type('html').send(unauthorizedPage('Tu sesión expiró. Vuelve a abrir la app desde el catálogo.'));
  }
};

app.use('/apps', appAccessGate, express.static(config.paths.publishedDir, { fallthrough: true }));

// Fallback SPA para mini apps con enrutado del lado del cliente
app.use('/apps', (req, res, next) => {
  const slug = req.path.split('/').filter(Boolean)[0];
  const indexFile = path.join(config.paths.publishedDir, slug, 'index.html');
  if (!path.extname(req.path) && fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  next();
});

// ===========================================================================
//  APP WEB (shell) en producción: sirve web/dist con fallback SPA
// ===========================================================================
if (fs.existsSync(config.paths.webDist)) {
  app.use(express.static(config.paths.webDist));
  app.get(/^(?!\/api|\/apps|\/uploads|\/downloads).*/, (req, res, next) => {
    const index = path.join(config.paths.webDist, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    next();
  });
}

app.use('/api', notFound);
app.use(errorHandler);

function unauthorizedPage(message) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Acceso restringido · Zentrix</title>
  <style>
    body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
      background:#0A1428;color:#E6EAF0;display:grid;place-items:center;height:100vh}
    .card{max-width:420px;text-align:center;padding:40px;background:#0E1B33;border:1px solid #1d2c4a;
      border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.4)}
    h1{font-size:20px;margin:0 0 8px} p{color:#9aa6bd;line-height:1.5}
    .dot{width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#1E5BFF,#0A1F44);margin:0 auto 18px}
  </style></head><body><div class="card"><div class="dot"></div>
  <h1>Acceso restringido</h1><p>${message}</p></div></body></html>`;
}

export default app;
