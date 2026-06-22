# Generar el DMG de Zentrix App Hub (Mac)

La app de Mac es un wrapper **Tauri** (ligero, sin Chromium completo) que abre
Zentrix App Hub en su ventana principal. Las mini apps se abren **dentro de la
misma ventana**. El usuario sólo instala este DMG.

## Requisitos (en una Mac)

- macOS 11 (Big Sur) o superior
- [Rust](https://www.rust-lang.org/tools/install): `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
- Xcode Command Line Tools: `xcode-select --install`
- Node.js ≥ 20

## 1. Instalar dependencias del wrapper

```bash
cd desktop
npm install            # instala @tauri-apps/cli
```

Los iconos ya vienen generados en `desktop/src-tauri/icons/`. Para regenerarlos:

```bash
node ../desktop/scripts/gen-icons.mjs      # generador propio (sin dependencias)
# o, con el CLI de Tauri:
npm run icons                              # tauri icon icons/icon-source.png
```

## 2. Elegir el modo de carga

**Modo recomendado — URL privada.** La app carga la app madre desde tu servidor
privado (mismo origen para app madre + API + mini apps). Las apps nuevas aparecen
sin reinstalar el DMG.

```bash
ZENTRIX_URL=https://apps.tuempresa.com npm run build
```

**Modo local (demo).** Sin `ZENTRIX_URL` se empaqueta `web/dist` dentro de la app.

```bash
npm run build
```

> El valor de `ZENTRIX_URL` se "hornea" en el binario en tiempo de compilación
> (ver `desktop/src-tauri/src/lib.rs`).

## 3. Resultado

Tras compilar encontrarás:

- App: `desktop/src-tauri/target/release/bundle/macos/Zentrix App Hub.app`
- DMG: `desktop/src-tauri/target/release/bundle/dmg/Zentrix App Hub_1.0.0_*.dmg`

## 4. Entregar el archivo final

Renombra el DMG a **`zentrix-app-hub.dmg`** y colócalo en la carpeta `downloads/`
del servidor; aparecerá en la página de descarga.

```bash
cp "desktop/src-tauri/target/release/bundle/dmg/"*.dmg downloads/zentrix-app-hub.dmg
```

## 5. Instalar en la Mac (instrucciones para el usuario)

1. Descarga `zentrix-app-hub.dmg`.
2. Haz doble clic para abrir el DMG.
3. Arrastra **Zentrix App Hub** a la carpeta **Aplicaciones**.
4. Ábrela desde Launchpad. La primera vez, si macOS bloquea por ser de un
   desarrollador no identificado: **clic derecho → Abrir**, o
   **Ajustes → Privacidad y seguridad → Abrir de todas formas**.
5. Inicia sesión con tu cuenta.

## Firma y notarización (opcional, para distribución amplia)

Para evitar la advertencia de Gatekeeper, firma y notariza con tu cuenta de Apple
Developer. Configura en `tauri.conf.json` (`bundle.macOS.signingIdentity`) y usa las
variables `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`. Ver la
[guía de firma de Tauri](https://tauri.app/distribute/sign/macos/).

## Compilar para Apple Silicon e Intel

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run build -- --target universal-apple-darwin   # binario universal
```
