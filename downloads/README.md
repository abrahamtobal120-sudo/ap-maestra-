# Carpeta de descargas

Aquí se colocan los **binarios finales** que ofrece la página privada
**"Descargar Zentrix App Hub"** (`/download` en la app):

- `zentrix-app-hub.apk` — instalador de Android
- `zentrix-app-hub.dmg` — instalador de Mac

Estos archivos **no se versionan en Git** (los ignora `.gitignore`); se generan al
construir y se copian aquí. La metadata (versión, fecha, notas, requisitos, soporte)
se edita en [`release.json`](release.json) y la lee el endpoint `/api/downloads`.

## Cómo poblarlos

```bash
# Android (ver docs/ANDROID.md)
cp android/app/build/outputs/apk/release/app-release.apk downloads/zentrix-app-hub.apk

# Mac (ver docs/MACOS.md)
cp "desktop/src-tauri/target/release/bundle/dmg/"*.dmg downloads/zentrix-app-hub.dmg
```

Mientras un binario no exista, la página de descarga mostrará el botón como
"No disponible aún" automáticamente.
