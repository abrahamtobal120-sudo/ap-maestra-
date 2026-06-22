# Arquitectura de Zentrix App Hub

## Visión general

Un solo backend (Node + Express + SQLite) hace de:

1. **API** (`/api/*`) — auth, catálogo, admin, deploy.
2. **Servidor de la app madre** — sirve `web/dist` (la PWA) en producción.
3. **Servidor de mini apps** — sirve cada build publicado en `/apps/<slug>/`,
   protegido por una cookie de acceso firmada.
4. **Motor de build/deploy** — clona repos Git, ejecuta install/build y publica.

Todo en el **mismo origen**, por eso el APK (Capacitor) y el DMG (Tauri) sólo
apuntan a la URL del servidor y todo funciona (sesión, cookies, iframes).

```
            ┌────────────────────────────────────────────┐
   APK ───► │  https://apps.tuempresa.com                 │
   DMG ───► │  ├── /            app madre (web/dist, PWA)  │
   PWA ───► │  ├── /api/*       API (JWT)                  │
            │  ├── /apps/<slug> mini apps (cookie acceso)  │
            │  └── /downloads   APK / DMG                  │
            └───────────────┬────────────────────────────┘
                            │  motor de deploy
              clona repo ─► install ─► build ─► publica /apps/<slug>
```

## Modelo de datos (SQLite)

### `apps`
`id, slug, name, description, icon_url, repo_url, branch, install_command,
build_command, output_folder, app_url, category, status (stable|beta|maintenance),
active, featured, allowed_users (JSON), sort_order, open_count, current_version,
last_deploy_at, created_at, updated_at`

### `users` (login privado .zentrix)
`id, username (.zentrix, único), pin_hash (bcrypt), display_name,
role (super_admin|admin|tester|user), active, blocked, allowed_apps (JSON),
must_change_pin, avatar_url, last_login_at, created_at, updated_at`

### `login_logs`
`id, user_id, username, status (success|failed|blocked|inactive),
ip_address, device, error_message, created_at`

### `sessions`
`id, user_id, token (hash sha256), device, ip_address, expires_at, created_at`

### `deployments`
`id, app_id, repo_url, branch, status (queued|running|success|failed|rolledback),
logs, started_at, finished_at, deployed_url, version_number, triggered_by, created_at`

### `app_versions`
`id, app_id, version_number, deployed_url, release_path, changelog,
status (active|archived), created_at`

### `error_reports`
`id, app_id, user_id, message, screenshot_url, status (open|in_progress|resolved),
created_at`

### Soporte
- `favorites (user_id, app_id)` — apps favoritas.
- `activity_log (id, user_id, app_id, action, metadata, ip, created_at)` — auditoría
  y cálculo de "recientes".

## Motor de build / deploy

`server/src/services/deploy.service.js`:

1. Crea una fila en `deployments` (status `queued`) y responde de inmediato (async).
2. `git clone --depth 1 --branch <branch> <repo_url>` a `data/repos/<appId>`.
3. Ejecuta `install_command` y luego `build_command` (logs en streaming a la fila).
4. Toma `output_folder` (`dist`/`build`/`out`).
5. Guarda un **snapshot** en `data/releases/<slug>/v<n>/` (para rollback) y lo copia
   a `data/published/<slug>/` (versión activa que se sirve en `/apps/<slug>/`).
6. Actualiza `apps.app_url`, `current_version`, `last_deploy_at`; inserta `app_versions`.
7. Marca el deployment `success`/`failed` con su log completo.

**Rollback**: `rollbackToVersion()` re-publica el snapshot de una versión anterior
sin reconstruir, y marca esa versión como activa.

## Seguridad

- **Autenticación**: login privado `username .zentrix` + `PIN` (sin correos, sin
  registro público). PIN con hash bcrypt. La sesión es un **token opaco** guardado
  como hash en `sessions` (header `Authorization: Bearer` o cookie `zx_token`
  httpOnly), con expiración y revocación. Middleware `authRequired` valida la sesión
  y que el usuario esté `active` y no `blocked`. Roles via `adminRequired` /
  `superAdminRequired`.
- **Bloqueo por intentos**: 5 fallos en 15 min (configurable) bloquean el acceso
  temporalmente; todo intento se registra en `login_logs`.
- **Autorización por app** (`catalog.service.canSee`):
  - admin ve todo; app inactiva sólo admin.
  - `allowed_users` vacío ⇒ visible para todos los autenticados.
  - `allowed_users` con ids ⇒ sólo esos usuarios (o quien la tenga en `allowed_apps`).
  - apps `beta` ⇒ sólo testers o usuarios autorizados.
- **Mini apps privadas**: al abrir una app, el backend valida permiso, cuenta la
  apertura y emite una cookie firmada `zx_app_access` (path `/apps`, httpOnly) con la
  lista de slugs autorizados. El middleware `appAccessGate` valida esa cookie en cada
  petición a `/apps/<slug>/*`. Sin sesión válida ⇒ 401 y página de "acceso restringido".
- **Auditoría**: `activity_log` registra login, apertura de apps, reportes, deploys,
  rollbacks y cambios de catálogo (con IP).

### Cookies en WebView / escritorio remoto

Cuando el origen del shell difiere del API (cross-site), define en el servidor:

```
COOKIE_SAMESITE=none
COOKIE_SECURE=true     # requiere HTTPS
```

Con el **modo URL privada** (recomendado) el shell y el API comparten origen, por lo
que `lax` es suficiente.

> ⚠️ Los comandos `install_command`/`build_command` se ejecutan en el servidor. Sólo
> los administradores los configuran; trata el panel admin como un entorno de
> confianza (es, en la práctica, ejecución de CI). Aísla el servidor de build si lo
> expones a repos de terceros.

## Variables de entorno

Ver `.env.example`. Las más relevantes: `PORT`, `JWT_SECRET`, `ADMIN_*`,
`PUBLIC_BASE_URL`, `CORS_ORIGIN`, `COOKIE_SAMESITE`, `COOKIE_SECURE`,
`BUILD_STEP_TIMEOUT_MS`.
