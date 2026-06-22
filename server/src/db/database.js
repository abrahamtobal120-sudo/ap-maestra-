import Database from 'better-sqlite3';
import fs from 'node:fs';
import config from '../config.js';

// Asegura que existan los directorios de datos
for (const dir of [
  config.paths.dataDir,
  config.paths.reposDir,
  config.paths.publishedDir,
  config.paths.releasesDir,
  config.paths.uploadsDir,
]) {
  fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(config.paths.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- Migración: si existe un esquema de auth antiguo (con 'email'), recrea ---
try {
  const cols = db.prepare("PRAGMA table_info(users)").all();
  const isOld = cols.length > 0 && cols.some((c) => c.name === 'email') && !cols.some((c) => c.name === 'username');
  if (isOld) {
    db.exec('DROP TABLE IF EXISTS sessions; DROP TABLE IF EXISTS login_logs; DROP TABLE IF EXISTS users;');
    console.warn('[migración] Esquema de login antiguo detectado: se recrearon users/sessions/login_logs (.zentrix + PIN).');
  }
} catch { /* primera ejecución */ }

db.exec(`
-- ============================================================
--  USERS  (login privado .zentrix + PIN con hash)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  username        TEXT NOT NULL UNIQUE,        -- termina obligatoriamente en .zentrix
  pin_hash        TEXT NOT NULL,               -- hash bcrypt del PIN (nunca texto plano)
  display_name    TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'user', -- super_admin | admin | tester | user
  active          INTEGER NOT NULL DEFAULT 1,
  blocked         INTEGER NOT NULL DEFAULT 0,
  allowed_apps    TEXT NOT NULL DEFAULT '[]',   -- JSON array de app ids
  must_change_pin INTEGER NOT NULL DEFAULT 0,
  avatar_url      TEXT,
  last_login_at   TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  LOGIN_LOGS  (intentos de acceso, éxito y fallo)
-- ============================================================
CREATE TABLE IF NOT EXISTS login_logs (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
  username      TEXT NOT NULL,
  status        TEXT NOT NULL,               -- success | failed | blocked | inactive
  ip_address    TEXT,
  device        TEXT,
  error_message TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  SESSIONS  (sesión segura tras el login)
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,           -- hash sha256 del token entregado
  device     TEXT,
  ip_address TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  APPS  (catalogo de mini apps)
-- ============================================================
CREATE TABLE IF NOT EXISTS apps (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  icon_url        TEXT,
  repo_url        TEXT,
  branch          TEXT NOT NULL DEFAULT 'main',
  install_command TEXT NOT NULL DEFAULT 'npm install',
  build_command   TEXT NOT NULL DEFAULT 'npm run build',
  output_folder   TEXT NOT NULL DEFAULT 'dist',
  app_url         TEXT,
  category        TEXT NOT NULL DEFAULT 'General',
  status          TEXT NOT NULL DEFAULT 'stable',
  active          INTEGER NOT NULL DEFAULT 1,
  featured        INTEGER NOT NULL DEFAULT 0,
  allowed_users   TEXT NOT NULL DEFAULT '[]',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  open_count      INTEGER NOT NULL DEFAULT 0,
  current_version INTEGER NOT NULL DEFAULT 0,
  last_deploy_at  TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  DEPLOYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS deployments (
  id             TEXT PRIMARY KEY,
  app_id         TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  repo_url       TEXT,
  branch         TEXT,
  status         TEXT NOT NULL DEFAULT 'queued',
  logs           TEXT NOT NULL DEFAULT '',
  started_at     TEXT,
  finished_at    TEXT,
  deployed_url   TEXT,
  version_number INTEGER,
  triggered_by   TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  APP_VERSIONS  (rollback)
-- ============================================================
CREATE TABLE IF NOT EXISTS app_versions (
  id             TEXT PRIMARY KEY,
  app_id         TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  deployed_url   TEXT,
  release_path   TEXT,
  changelog      TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'active',
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  ERROR_REPORTS
-- ============================================================
CREATE TABLE IF NOT EXISTS error_reports (
  id             TEXT PRIMARY KEY,
  app_id         TEXT REFERENCES apps(id) ON DELETE SET NULL,
  user_id        TEXT REFERENCES users(id) ON DELETE SET NULL,
  message        TEXT NOT NULL,
  screenshot_url TEXT,
  status         TEXT NOT NULL DEFAULT 'open',
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  FAVORITES
-- ============================================================
CREATE TABLE IF NOT EXISTS favorites (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  app_id     TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, app_id)
);

-- ============================================================
--  ACTIVITY_LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id         TEXT PRIMARY KEY,
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  app_id     TEXT REFERENCES apps(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,
  metadata   TEXT,
  ip         TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_login_logs_user ON login_logs(username, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_deployments_app ON deployments(app_id);
CREATE INDEX IF NOT EXISTS idx_versions_app ON app_versions(app_id);
CREATE INDEX IF NOT EXISTS idx_errors_app ON error_reports(app_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_app ON activity_log(app_id);
`);

export default db;
