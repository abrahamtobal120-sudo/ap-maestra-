import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carga .env de la raíz del monorepo y del propio server (este último gana).
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SERVER_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(SERVER_ROOT, 'data');

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),

  jwtSecret: process.env.JWT_SECRET || 'zentrix-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  // Token corto que viaja en la cookie de acceso a las mini apps publicadas
  appAccessExpiresIn: process.env.APP_ACCESS_EXPIRES_IN || '8h',

  // Sesión privada (tabla sessions). TTL en horas.
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 12),

  // Bloqueo temporal por intentos fallidos de login
  lockout: {
    maxAttempts: Number(process.env.LOGIN_MAX_ATTEMPTS || 5),
    windowMinutes: Number(process.env.LOGIN_LOCK_MINUTES || 15),
  },

  // Super administrador inicial (formato .zentrix, sin correos)
  admin: {
    username: (process.env.ADMIN_USERNAME || 'abraham.zentrix').toLowerCase(),
    pin: process.env.ADMIN_PIN || 'abraham1234567',
    displayName: process.env.ADMIN_DISPLAY_NAME || 'Abraham',
  },

  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 4000}`).replace(/\/$/, ''),
  corsOrigin: process.env.CORS_ORIGIN || '*',

  // Cookies cross-site (WebView/escritorio remoto) requieren SameSite=None; Secure.
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  cookieSecure: process.env.COOKIE_SECURE === 'true',

  paths: {
    serverRoot: SERVER_ROOT,
    dataDir: DATA_DIR,
    dbFile: path.join(DATA_DIR, 'zentrix.db'),
    reposDir: path.join(DATA_DIR, 'repos'),       // clones de git
    publishedDir: path.join(DATA_DIR, 'published'), // versión activa servida en /apps/<slug>
    releasesDir: path.join(DATA_DIR, 'releases'),   // versiones históricas (rollback)
    uploadsDir: path.join(DATA_DIR, 'uploads'),     // iconos, capturas
    webDist: path.resolve(SERVER_ROOT, '../web/dist'), // build de la app web (producción)
  },

  // Límite de tiempo (ms) para cada paso del build
  buildStepTimeoutMs: Number(process.env.BUILD_STEP_TIMEOUT_MS || 1000 * 60 * 10),
};

export default config;
