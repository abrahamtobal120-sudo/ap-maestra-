# Conectar mini apps desde Git

Cada mini app es un proyecto web que vive en su propio repositorio Git. Zentrix la
clona, la construye y publica su carpeta de salida como una URL interna privada.
**No se generan APK/DMG/EXE por mini app**: se usan dentro de Zentrix App Hub.

## Campos al conectar una app (panel admin)

| Campo | Ejemplo | Notas |
|---|---|---|
| Nombre | `Panel de Ventas` | |
| Descripción | `Tablero de KPIs` | |
| Icono | (subir imagen) | opcional; si no, se usa un tile con la inicial |
| URL del repositorio | `https://github.com/org/ventas.git` | HTTPS o SSH |
| Branch | `main` | |
| Install command | `npm install` | o `pnpm install`, `yarn`, etc. |
| Build command | `npm run build` | |
| Output folder | `dist` | `dist`, `build` u `out` |
| Categoría | `Negocio` | |
| Estado | `stable` / `beta` / `maintenance` | beta = sólo autorizados |
| Usuarios permitidos | (lista) | vacío = todos los autenticados |

## Tipos soportados y configuración típica

| Framework | Build command | Output |
|---|---|---|
| **React + Vite** | `npm run build` | `dist` |
| **Vue (Vite)** | `npm run build` | `dist` |
| **Svelte / SvelteKit (static)** | `npm run build` | `build` |
| **HTML / CSS / JS** | *(vacío o un copy)* | carpeta con `index.html` |
| **Next.js (export estático)** | `next build` | `out` |
| **PWA** | `npm run build` | `dist` |

### Importante: rutas relativas

Como las apps se sirven bajo `/apps/<slug>/`, configura tu build para usar **rutas
relativas** a los assets:

- **Vite** (`vite.config.js`): `base: './'`
- **Next.js** (`next.config.js`): export estático con `images: { unoptimized: true }`
  y, si hace falta, `basePath`. Preferible para apps simples.
- **Create React App** (`package.json`): `"homepage": "."`

Si los assets cargan desde `/` absoluto, no se encontrarán bajo `/apps/<slug>/`.

## Repositorios privados

- **HTTPS con token**: incluye el token en la URL del repo, p. ej.
  `https://<token>@github.com/org/app-privada.git`.
- **SSH**: configura una llave de despliegue en el servidor y usa la URL `git@...`.

## Flujo completo

1. Admin → **Apps → Nueva app** → llena los campos → **Crear**.
2. En la ficha de la app, **Desplegar ahora**. Verás los **logs en vivo**:
   `clone → install → build → publicado en /apps/<slug>/`.
3. La app obtiene su **URL final** y entra al catálogo automáticamente.
4. Para actualizarla: **Desplegar ahora** otra vez (genera una nueva versión).
5. Si una versión falla, usa **Rollback** a la versión anterior (sin reconstruir).

## Redeploy y versiones

Cada deploy exitoso crea una versión incremental (`v1`, `v2`, …) con su snapshot en
disco. El historial está en la ficha de la app y en **Admin → Deployments** (con
logs). El rollback re-publica un snapshot previo al instante.

## Buenas prácticas

- Mantén el build determinista (lockfile commiteado).
- Fija `base`/`homepage` a relativo desde el primer commit.
- Marca como `beta` mientras pruebas y asígnala sólo a testers.
- Usa categorías consistentes para un catálogo ordenado.
