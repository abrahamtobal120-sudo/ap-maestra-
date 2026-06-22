<div align="center">

<img src="web/public/icon.svg" width="96" alt="Zentrix App Hub" />

# Zentrix App Hub

**Plataforma privada (app madre) para conectar, construir y usar tus mini apps web desde repositorios Git — dentro de una sola app, en Android (APK) y Mac (DMG).**

</div>

---

## ¿Qué es esto?

Zentrix App Hub es una **app madre privada**. Instalas **una sola app** (APK en Android, DMG en Mac) y dentro aparecen todas tus mini apps internas. Cada mini app vive en un repositorio Git; desde el panel admin la conectas, el sistema la **construye** (`npm install` → `npm run build`) y la **publica** en una URL interna privada. La mini app aparece sola en el catálogo: **no se descarga, no se instala y no necesitas actualizar el APK/DMG** para verla.

```
   Repo Git  ──►  Build (install + build)  ──►  Publicar /apps/<slug>/  ──►  Catálogo
   (mini app)     (motor de deploy)             (URL privada protegida)      (app madre)
```

## Características principales

| Requisito | Implementado |
|---|---|
| App madre web (React + Vite + PWA) | ✅ `web/` |
| Android APK que abre la app madre y usa mini apps en WebView | ✅ Capacitor (`capacitor.config.ts`, `android/`) |
| Mac DMG que abre la app madre y usa mini apps en la misma ventana | ✅ Tauri (`desktop/`) |
| Login obligatorio + roles (admin / usuario / tester) | ✅ JWT + bcrypt |
| Catálogo con buscador, categorías, destacadas, recientes, favoritas | ✅ |
| Visor interno con barra (Volver, Recargar, Pantalla completa, Reportar) | ✅ `AppViewer` |
| Pantallas sin internet / app en mantenimiento / modo oscuro / perfil | ✅ |
| Panel admin: CRUD apps, usuarios, permisos, estadísticas, reportes | ✅ |
| Conexión con Git (repo, branch, install/build, output, URL final) | ✅ |
| Motor build/deploy: clonar, instalar, construir, publicar, logs | ✅ `deploy.service.js` |
| Versiones + redeploy manual + rollback | ✅ |
| Base de datos con apps, users, deployments, error_reports, app_versions | ✅ SQLite |
| Permisos por app y por usuario, apps beta sólo autorizados | ✅ |
| URLs privadas no expuestas sin autenticación | ✅ cookie de acceso firmada |
| Página privada de descarga (APK/DMG, versión, notas, requisitos) | ✅ `Download` |

## Arquitectura (monorepo)

```
zentrix-app-hub/
├── server/                 # API + base de datos (SQLite) + motor de build/deploy
│   ├── src/
│   │   ├── app.js          # Express: API, /apps protegido, sirve web/dist
│   │   ├── db/             # esquema, seed y mini apps demo
│   │   ├── routes/         # auth, apps, users, deployments, errors, stats, downloads
│   │   ├── services/       # deploy.service (build) + catalog.service (permisos)
│   │   └── middleware/     # auth (JWT), uploads, errores
│   └── data/               # (ignorado) sqlite, repos clonados, builds publicados
├── web/                    # App madre (React + Vite + PWA)
│   └── src/
│       ├── pages/          # Login, Home, Catalog, AppViewer, Profile, Download...
│       │   └── admin/      # Dashboard, Apps, AppForm (Git+deploy), Users, ...
│       ├── components/     # Layout, AppCard, Icon, ui, OfflineScreen
│       └── context/        # Auth, Theme, Toast
├── android/                # Proyecto nativo Capacitor (genera el APK)
├── capacitor.config.ts     # Config del APK (URL privada o bundle local)
├── desktop/                # Proyecto Tauri (genera el DMG)
│   └── src-tauri/          # Rust + tauri.conf.json + iconos
├── downloads/              # Aquí se colocan los binarios finales (APK/DMG)
└── docs/                   # Guías de build Android/Mac, arquitectura, mini apps
```

**Clave del diseño:** la app madre, el API (`/api`) y las mini apps (`/apps/<slug>/`) se sirven en el **mismo origen**. Por eso el APK/DMG sólo necesitan apuntar a la URL privada del servidor, y todo (sesión, cookies, mini apps en iframe) funciona sin fricción. Agregar mini apps no requiere reconstruir el APK/DMG.

## Arranque rápido (desarrollo)

Requisitos: **Node.js ≥ 20**.

```bash
# 1) Instalar dependencias
npm run install:all

# 2) Sembrar la base de datos (admin + usuarios + mini apps demo)
npm run seed

# 3) Levantar API (4000) + Web (5173) juntas
npm run dev
```

Abre **http://localhost:5173** e inicia sesión con tu **usuario `.zentrix` y PIN**
(sin correos, sin registro público):

| Rol | Usuario | PIN |
|---|---|---|
| super_admin | `abraham.zentrix` | `abraham1234567` |
| admin | `admin.zentrix` | `admin1234567` |
| tester | `tester01.zentrix` | `tester123456` |
| user | `user01.zentrix` | `user12345678` |

> En el primer acceso del super_admin se recomienda **cambiar el PIN inicial**.
> Cambia los valores por defecto en `.env` (`ADMIN_USERNAME`, `ADMIN_PIN`).

## Despliegue del servidor (producción)

El backend sirve también la app web compilada, así que un solo proceso atiende todo:

```bash
npm run build                 # compila web/ -> web/dist
npm run seed                  # primera vez
PUBLIC_BASE_URL=https://apps.tuempresa.com NODE_ENV=production npm start
```

Pon el servidor detrás de HTTPS (Nginx/Caddy). Para que las cookies funcionen en
WebView/escritorio cuando el origen sea distinto, define `COOKIE_SAMESITE=none` y
`COOKIE_SECURE=true`.

## Generar el APK de Android

Requiere Android Studio / SDK. Resumen (detalle en [`docs/ANDROID.md`](docs/ANDROID.md)):

```bash
# Apunta el APK a tu servidor privado (recomendado) y sincroniza
ZENTRIX_URL=https://apps.tuempresa.com npm run android:sync
npm run android:open          # abre Android Studio -> Build APK
# o por línea de comandos:
cd android && ./gradlew assembleRelease
```

El APK final se renombra a **`zentrix-app-hub.apk`** y se coloca en `downloads/`.

## Generar el DMG de Mac

Requiere macOS + Rust. Resumen (detalle en [`docs/MACOS.md`](docs/MACOS.md)):

```bash
cd desktop && npm install
ZENTRIX_URL=https://apps.tuempresa.com npm run build   # genera .app y .dmg
```

El DMG queda en `desktop/src-tauri/target/release/bundle/dmg/`. Renómbralo a
**`zentrix-app-hub.dmg`** y colócalo en `downloads/`.

## Conectar una mini app desde Git (flujo admin)

1. Entra como **admin** → **Apps → Nueva app**.
2. Llena **nombre, descripción, icono, categoría**.
3. En **Conexión con Git**: URL del repo, **branch** (ej. `main`), **install command**
   (`npm install`), **build command** (`npm run build`), **output folder** (`dist`, `build` u `out`).
4. En **Usuarios permitidos** elige quién la verá (vacío = todos).
5. Guarda y pulsa **Desplegar ahora**: verás los **logs del build** en vivo.
6. Al terminar, la app obtiene su **URL publicada** y aparece en el catálogo.
7. Cualquier versión anterior queda disponible para **rollback** con un clic.

Detalles y tipos soportados (React/Vite, Vue, Svelte, Next export, HTML/CSS/JS, PWA)
en [`docs/MINI-APPS.md`](docs/MINI-APPS.md).

## Seguridad

- **Login privado `.zentrix` + PIN** (sin correos, sin Gmail, sin registro público).
  El usuario debe terminar en `.zentrix`; los correos se rechazan.
- **PIN nunca en texto plano**: hash bcrypt. Sesiones seguras en tabla `sessions`
  (token opaco guardado como hash, con expiración y revocación al cerrar sesión).
- **Bloqueo temporal** tras 5 intentos fallidos (configurable) y registro de cada
  intento en `login_logs` (éxito/fallo/bloqueo/inactivo, con IP y dispositivo).
- Roles **super_admin / admin / tester / user**; sólo el super_admin crea admins
  y nadie puede bloquear/eliminar al super_admin.
- `must_change_pin`: se recomienda cambiar el PIN inicial en el primer acceso.
- Permisos por app (lista de usuarios) y por usuario (apps asignadas). Apps **beta**
  sólo para testers o autorizados. Validación de `active`/`blocked` en cada request.
- Mini apps en `/apps/<slug>/` protegidas por **cookie de acceso firmada**: nadie
  abre una URL privada sin sesión válida.
- Registro de actividad (logins, aperturas, deploys, cambios) para auditoría.

Ver [`docs/AUTH.md`](docs/AUTH.md) para el detalle del sistema de login privado.

Ver [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) para el modelo de datos y el detalle de seguridad.

## Scripts útiles

| Comando | Acción |
|---|---|
| `npm run dev` | API + Web en modo desarrollo |
| `npm run seed` | Crea admin, usuarios y mini apps demo |
| `npm run build` | Compila la app web |
| `npm start` | Inicia el servidor (sirve API + web + mini apps) |
| `npm run android:sync` | Compila web y sincroniza el proyecto Android |
| `npm run desktop:dmg` | Compila web y genera la app/DMG de Mac |
| `node desktop/scripts/gen-icons.mjs` | Regenera los iconos de la app de escritorio |

---

<div align="center"><sub>Zentrix App Hub · plataforma privada de mini apps</sub></div>
