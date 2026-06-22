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

db.exec(`
-- ============================================================
--  USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password      TEXT NOT NULL,           -- hash bcrypt
  role          TEXT NOT NULL DEFAULT 'user', -- admin | user | tester
  allowed_apps  TEXT NOT NULL DEFAULT '[]',   -- JSON array de app ids ([] = segun allowed_users de cada app)
  avatar_url    TEXT,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  APPS  (catalogo de mini apps)
-- ============================================================
CREATE TABLE IF NOT EXISTS apps (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,    -- usado en la URL interna /apps/<slug>
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  icon_url        TEXT,
  repo_url        TEXT,
  branch          TEXT NOT NULL DEFAULT 'main',
  install_command TEXT NOT NULL DEFAULT 'npm install',
  build_command   TEXT NOT NULL DEFAULT 'npm run build',
  output_folder   TEXT NOT NULL DEFAULT 'dist',
  app_url         TEXT,                    -- URL final publicada
  category        TEXT NOT NULL DEFAULT 'General',
  status          TEXT NOT NULL DEFAULT 'stable', -- stable | beta | maintenance
  active          INTEGER NOT NULL DEFAULT 1,
  featured        INTEGER NOT NULL DEFAULT 0,
  allowed_users   TEXT NOT NULL DEFAULT '[]',     -- JSON array de user ids ([] = todos los autenticados)
  sort_order      INTEGER NOT NULL DEFAULT 0,
  open_count      INTEGER NOT NULL DEFAULT 0,
  current_version INTEGER NOT NULL DEFAULT 0,
  last_deploy_at  TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  DEPLOYMENTS  (historial de builds)
-- ============================================================
CREATE TABLE IF NOT EXISTS deployments (
  id             TEXT PRIMARY KEY,
  app_id         TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  repo_url       TEXT,
  branch         TEXT,
  status         TEXT NOT NULL DEFAULT 'queued', -- queued | running | success | failed | rolledback
  logs           TEXT NOT NULL DEFAULT '',
  started_at     TEXT,
  finished_at    TEXT,
  deployed_url   TEXT,
  version_number INTEGER,
  triggered_by   TEXT,                    -- user id
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  APP_VERSIONS  (versiones publicadas, para rollback)
-- ============================================================
CREATE TABLE IF NOT EXISTS app_versions (
  id             TEXT PRIMARY KEY,
  app_id         TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  deployed_url   TEXT,
  release_path   TEXT,                    -- carpeta en disco con el snapshot del build
  changelog      TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'active', -- active | archived
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
--  ERROR_REPORTS  (reportes de problemas de usuarios)
-- ============================================================
CREATE TABLE IF NOT EXISTS error_reports (
  id             TEXT PRIMARY KEY,
  app_id         TEXT REFERENCES apps(id) ON DELETE SET NULL,
  user_id        TEXT REFERENCES users(id) ON DELETE SET NULL,
  message        TEXT NOT NULL,
  screenshot_url TEXT,
  status         TEXT NOT NULL DEFAULT 'open', -- open | in_progress | resolved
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
--  ACTIVITY_LOG  (auditoria de seguridad y "recientes")
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id         TEXT PRIMARY KEY,
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  app_id     TEXT REFERENCES apps(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,               -- login | open_app | report_error | deploy | ...
  metadata   TEXT,                        -- JSON
  ip         TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_deployments_app ON deployments(app_id);
CREATE INDEX IF NOT EXISTS idx_versions_app ON app_versions(app_id);
CREATE INDEX IF NOT EXISTS idx_errors_app ON error_reports(app_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_app ON activity_log(app_id);
`);

export default db;
