import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import db from '../db/database.js';
import config from '../config.js';
import { newId, nowIso, serializeApp } from '../utils/helpers.js';
import { logActivity } from './catalog.service.js';

const publishedDirFor = (slug) => path.join(config.paths.publishedDir, slug);
const releaseDirFor = (slug, version) => path.join(config.paths.releasesDir, slug, `v${version}`);
const repoDirFor = (appId) => path.join(config.paths.reposDir, appId);
const appUrlFor = (slug) => `${config.publicBaseUrl}/apps/${slug}/`;

const appendLog = (deploymentId, text) => {
  db.prepare('UPDATE deployments SET logs = logs || ? WHERE id = ?').run(text, deploymentId);
};

const setDeployment = (deploymentId, fields) => {
  const keys = Object.keys(fields);
  if (!keys.length) return;
  const set = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE deployments SET ${set} WHERE id = ?`).run(...keys.map((k) => fields[k]), deploymentId);
};

// Ejecuta un comando shell en cwd, transmitiendo la salida al log del deployment.
const runStep = (deploymentId, label, command, cwd) =>
  new Promise((resolve, reject) => {
    appendLog(deploymentId, `\n$ ${label}: ${command}\n`);
    const child = spawn(command, {
      cwd,
      shell: true,
      env: { ...process.env, CI: 'true', NODE_ENV: 'production' },
    });

    const timer = setTimeout(() => {
      appendLog(deploymentId, `\n[timeout] El paso superó ${config.buildStepTimeoutMs}ms y fue cancelado.\n`);
      child.kill('SIGKILL');
    }, config.buildStepTimeoutMs);

    child.stdout.on('data', (d) => appendLog(deploymentId, d.toString()));
    child.stderr.on('data', (d) => appendLog(deploymentId, d.toString()));
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`No se pudo ejecutar "${command}": ${err.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`El paso "${label}" terminó con código ${code}`));
    });
  });

/**
 * Crea un deployment y lo ejecuta en segundo plano.
 * Devuelve la fila del deployment (status inicial: queued).
 */
export const startDeployment = (appRow, { triggeredBy = null } = {}) => {
  const app = serializeApp(appRow);
  const deploymentId = newId('dep');
  const nextVersion = (app.current_version || 0) + 1;

  db.prepare(
    `INSERT INTO deployments (id, app_id, repo_url, branch, status, logs, started_at, version_number, triggered_by)
     VALUES (?, ?, ?, ?, 'queued', '', ?, ?, ?)`
  ).run(deploymentId, app.id, app.repo_url, app.branch, nowIso(), nextVersion, triggeredBy);

  // Ejecuta sin bloquear la respuesta HTTP
  runPipeline(deploymentId, app, nextVersion, triggeredBy).catch((err) => {
    console.error('[deploy] error no controlado:', err);
  });

  return db.prepare('SELECT * FROM deployments WHERE id = ?').get(deploymentId);
};

const runPipeline = async (deploymentId, app, version, triggeredBy) => {
  setDeployment(deploymentId, { status: 'running', started_at: nowIso() });
  appendLog(deploymentId, `=== Deploy de "${app.name}" (v${version}) ===\n`);
  appendLog(deploymentId, `Repo: ${app.repo_url || '(sin repo)'} | Branch: ${app.branch}\n`);

  try {
    if (!app.repo_url) {
      throw new Error('La app no tiene repo_url configurado. Agrega la URL del repositorio Git.');
    }

    const repoDir = repoDirFor(app.id);
    // 1) Clonar (limpio) el repositorio
    await fsp.rm(repoDir, { recursive: true, force: true });
    await fsp.mkdir(path.dirname(repoDir), { recursive: true });
    await runStep(
      deploymentId,
      'clone',
      `git clone --depth 1 --branch ${shellQuote(app.branch)} ${shellQuote(app.repo_url)} ${shellQuote(repoDir)}`,
      config.paths.reposDir
    );

    // 2) Instalar dependencias
    if (app.install_command?.trim()) {
      await runStep(deploymentId, 'install', app.install_command, repoDir);
    }

    // 3) Build
    if (app.build_command?.trim()) {
      await runStep(deploymentId, 'build', app.build_command, repoDir);
    }

    // 4) Localizar carpeta de salida
    const outDir = path.join(repoDir, app.output_folder || 'dist');
    if (!fs.existsSync(outDir)) {
      throw new Error(
        `No se encontró la carpeta de salida "${app.output_folder}". Revisa el build command y el output folder.`
      );
    }

    // 5) Snapshot de versión (para rollback) + publicar como versión activa
    const releaseDir = releaseDirFor(app.slug, version);
    await fsp.rm(releaseDir, { recursive: true, force: true });
    await fsp.mkdir(path.dirname(releaseDir), { recursive: true });
    await fsp.cp(outDir, releaseDir, { recursive: true });

    await publishRelease(app.slug, releaseDir);
    appendLog(deploymentId, `\n[ok] Publicado en ${appUrlFor(app.slug)}\n`);

    const deployedUrl = appUrlFor(app.slug);

    // 6) Registrar versión y actualizar app
    db.prepare(
      `INSERT INTO app_versions (id, app_id, version_number, deployed_url, release_path, changelog, status)
       VALUES (?, ?, ?, ?, ?, ?, 'active')`
    ).run(newId('ver'), app.id, version, deployedUrl, releaseDir, `Deploy automático v${version}`);

    db.prepare('UPDATE app_versions SET status = ' + "'archived'" + ' WHERE app_id = ? AND version_number != ?')
      .run(app.id, version);

    db.prepare(
      `UPDATE apps SET app_url = ?, current_version = ?, last_deploy_at = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(deployedUrl, version, nowIso(), app.id);

    setDeployment(deploymentId, {
      status: 'success',
      finished_at: nowIso(),
      deployed_url: deployedUrl,
    });

    logActivity({ userId: triggeredBy, appId: app.id, action: 'deploy', metadata: { version, status: 'success' } });
  } catch (err) {
    appendLog(deploymentId, `\n[fallo] ${err.message}\n`);
    setDeployment(deploymentId, { status: 'failed', finished_at: nowIso() });
    logActivity({ userId: triggeredBy, appId: app.id, action: 'deploy', metadata: { version, status: 'failed', error: err.message } });
  }
};

// Copia un release a la carpeta servida en /apps/<slug>
const publishRelease = async (slug, releaseDir) => {
  const target = publishedDirFor(slug);
  await fsp.rm(target, { recursive: true, force: true });
  await fsp.mkdir(path.dirname(target), { recursive: true });
  await fsp.cp(releaseDir, target, { recursive: true });
};

/**
 * Rollback: vuelve a publicar una versión anterior ya construida.
 */
export const rollbackToVersion = async (appRow, versionNumber, { triggeredBy = null } = {}) => {
  const app = serializeApp(appRow);
  const version = db
    .prepare('SELECT * FROM app_versions WHERE app_id = ? AND version_number = ?')
    .get(app.id, versionNumber);

  if (!version) throw Object.assign(new Error('Versión no encontrada'), { status: 404 });
  if (!version.release_path || !fs.existsSync(version.release_path)) {
    throw Object.assign(new Error('El snapshot de esa versión ya no existe en disco'), { status: 410 });
  }

  const deploymentId = newId('dep');
  db.prepare(
    `INSERT INTO deployments (id, app_id, repo_url, branch, status, logs, started_at, finished_at, deployed_url, version_number, triggered_by)
     VALUES (?, ?, ?, ?, 'running', ?, ?, ?, ?, ?, ?)`
  ).run(
    deploymentId, app.id, app.repo_url, app.branch,
    `Rollback a la versión v${versionNumber}\n`,
    nowIso(), nowIso(), version.deployed_url, versionNumber, triggeredBy
  );

  await publishRelease(app.slug, version.release_path);

  db.prepare("UPDATE app_versions SET status = 'archived' WHERE app_id = ?").run(app.id);
  db.prepare("UPDATE app_versions SET status = 'active' WHERE id = ?").run(version.id);
  db.prepare(
    `UPDATE apps SET app_url = ?, current_version = ?, last_deploy_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
  ).run(version.deployed_url, versionNumber, app.id);

  setDeployment(deploymentId, { status: 'rolledback', finished_at: nowIso() });
  logActivity({ userId: triggeredBy, appId: app.id, action: 'rollback', metadata: { version: versionNumber } });

  return db.prepare('SELECT * FROM deployments WHERE id = ?').get(deploymentId);
};

// Escapa argumentos para el shell (comillas simples)
const shellQuote = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// Publica un build ya existente en disco (usado por el seed para apps demo)
export const publishStaticFolder = async (slug, sourceDir) => {
  await publishRelease(slug, sourceDir);
  return appUrlFor(slug);
};

export { appUrlFor };
