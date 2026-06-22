import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import config from '../config.js';
import { authRequired } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

// Carpeta donde se colocan los binarios finales (APK / DMG) y su metadata.
const downloadsDir = path.resolve(config.paths.serverRoot, '../downloads');
const metaFile = path.join(downloadsDir, 'release.json');

const defaultMeta = {
  version: '1.0.0',
  updated_at: '2026-06-22',
  changelog: [
    'Primera versión de Zentrix App Hub.',
    'Catálogo de mini apps con permisos por usuario.',
    'Panel admin con build/deploy desde Git y rollback.',
  ],
  requirements: {
    android: 'Android 7.0 (API 24) o superior. Permitir "instalar apps de orígenes desconocidos".',
    mac: 'macOS 11 Big Sur o superior. Apple Silicon o Intel.',
  },
  support: 'soporte@zentrix.local',
};

const fileInfo = (filename) => {
  const full = path.join(downloadsDir, filename);
  if (!fs.existsSync(full)) return { available: false, filename };
  const stat = fs.statSync(full);
  return {
    available: true,
    filename,
    size_mb: +(stat.size / (1024 * 1024)).toFixed(1),
    url: `${config.publicBaseUrl}/downloads/${filename}`,
  };
};

router.get(
  '/',
  authRequired,
  asyncHandler(async (req, res) => {
    let meta = defaultMeta;
    if (fs.existsSync(metaFile)) {
      try {
        meta = { ...defaultMeta, ...JSON.parse(fs.readFileSync(metaFile, 'utf8')) };
      } catch { /* usa default */ }
    }
    res.json({
      ...meta,
      android: fileInfo('zentrix-app-hub.apk'),
      mac: fileInfo('zentrix-app-hub.dmg'),
    });
  })
);

export default router;
