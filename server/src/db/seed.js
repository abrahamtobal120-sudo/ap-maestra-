import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import db from './database.js';
import config from '../config.js';
import { newId, nowIso } from '../utils/helpers.js';
import { publishStaticFolder } from '../services/deploy.service.js';
import { demoApps } from './demo-apps.js';

const upsertUser = async ({ name, email, password, role, allowed_apps = [] }) => {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  const hash = await bcrypt.hash(password, 10);
  if (existing) {
    db.prepare("UPDATE users SET name=?, password=?, role=?, active=1, updated_at=datetime('now') WHERE id=?")
      .run(name, hash, role, existing.id);
    return existing.id;
  }
  const id = newId('usr');
  db.prepare(
    `INSERT INTO users (id, name, email, password, role, allowed_apps, active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  ).run(id, name, email, hash, role, JSON.stringify(allowed_apps));
  return id;
};

const publishDemo = async (app) => {
  const releaseDir = path.join(config.paths.releasesDir, app.slug, 'v1');
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.writeFileSync(path.join(releaseDir, 'index.html'), app.html);

  const url = await publishStaticFolder(app.slug, releaseDir);

  db.prepare(
    `INSERT INTO apps (id, slug, name, description, icon_url, repo_url, branch, install_command,
                       build_command, output_folder, app_url, category, status, active, featured,
                       allowed_users, sort_order, current_version, last_deploy_at)
     VALUES (@id, @slug, @name, @description, @icon_url, @repo_url, @branch, @install_command,
             @build_command, @output_folder, @app_url, @category, @status, @active, @featured,
             @allowed_users, @sort_order, 1, @last_deploy_at)`
  ).run({
    id: app.id,
    slug: app.slug,
    name: app.name,
    description: app.description,
    icon_url: app.icon_url ?? null,
    repo_url: app.repo_url ?? null,
    branch: 'main',
    install_command: 'npm install',
    build_command: 'npm run build',
    output_folder: 'dist',
    app_url: url,
    category: app.category,
    status: app.status ?? 'stable',
    active: app.active === false ? 0 : 1,
    featured: app.featured ? 1 : 0,
    allowed_users: JSON.stringify(app.allowed_users ?? []),
    sort_order: app.sort_order ?? 0,
    last_deploy_at: nowIso(),
  });

  // Versión activa
  db.prepare(
    `INSERT INTO app_versions (id, app_id, version_number, deployed_url, release_path, changelog, status)
     VALUES (?, ?, 1, ?, ?, 'Versión inicial', 'active')`
  ).run(newId('ver'), app.id, url, releaseDir);

  // Deployment exitoso de ejemplo
  db.prepare(
    `INSERT INTO deployments (id, app_id, repo_url, branch, status, logs, started_at, finished_at, deployed_url, version_number)
     VALUES (?, ?, ?, 'main', 'success', ?, ?, ?, ?, 1)`
  ).run(
    newId('dep'),
    app.id,
    app.repo_url ?? null,
    `=== Deploy de "${app.name}" (v1) ===\n$ build: npm run build\n[ok] Publicado en ${url}\n`,
    nowIso(),
    nowIso(),
    url
  );

  return app.id;
};

const run = async () => {
  console.log('→ Sembrando base de datos Zentrix App Hub...');

  // ¿Ya hay apps? Si el seed ya corrió, no duplicar.
  const appsCount = db.prepare('SELECT COUNT(*) c FROM apps').get().c;

  // Admin
  const adminId = await upsertUser({
    name: config.admin.name,
    email: config.admin.email.toLowerCase(),
    password: config.admin.password,
    role: 'admin',
  });
  console.log(`  ✓ Admin: ${config.admin.email} / ${config.admin.password}`);

  // Usuarios de ejemplo
  await upsertUser({ name: 'María Tester', email: 'tester@zentrix.local', password: 'Tester2026!', role: 'tester' });
  const userId = await upsertUser({ name: 'Juan Usuario', email: 'usuario@zentrix.local', password: 'Usuario2026!', role: 'user' });
  console.log('  ✓ Usuarios demo: tester@zentrix.local / usuario@zentrix.local');

  if (appsCount > 0) {
    console.log('  • Ya existen apps, se omite la creación de demos.');
    console.log('✓ Seed completado.');
    return;
  }

  // Mini apps demo (ya publicadas como HTML estático)
  for (const app of demoApps(userId)) {
    await publishDemo(app);
    console.log(`  ✓ Mini app publicada: ${app.name}  ->  /apps/${app.slug}/`);
  }

  // Una app conectada a Git SIN desplegar aún (para probar el flujo de build)
  db.prepare(
    `INSERT INTO apps (id, slug, name, description, repo_url, branch, install_command, build_command,
                       output_folder, category, status, active, featured, allowed_users, sort_order)
     VALUES (?, 'demo-react-vite', 'Demo React (sin desplegar)',
             'Ejemplo de app conectada desde Git. Pulsa "Deploy" en el panel admin para construirla y publicarla.',
             'https://github.com/usuario/mi-app-react.git', 'main', 'npm install', 'npm run build',
             'dist', 'Ejemplos', 'stable', 1, 0, '[]', 99)`
  ).run(newId('app'));
  console.log('  ✓ App de ejemplo conectada a Git (pendiente de deploy).');

  console.log('✓ Seed completado.');
};

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('✗ Error en seed:', err);
    process.exit(1);
  });
