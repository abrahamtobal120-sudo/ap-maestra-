# Generar el APK de Zentrix App Hub (Android)

El APK es una **cápsula WebView** (Capacitor) que abre Zentrix App Hub. Las mini
apps se abren **dentro de la misma app** (en un iframe interno). El usuario sólo
instala este APK: las mini apps nuevas aparecen solas, sin reinstalar nada.

## Requisitos

- Node.js ≥ 20
- Android Studio (incluye el SDK y la JDK) o, como mínimo, Android SDK + JDK 17
- Variable `ANDROID_HOME` configurada

## 1. Elegir el modo de carga

**Modo recomendado — URL privada.** El APK carga la app madre desde tu servidor
privado. Como la app madre, el API y las mini apps están en el mismo origen, todo
funciona y las apps nuevas aparecen sin reinstalar el APK.

```bash
ZENTRIX_URL=https://apps.tuempresa.com npm run android:sync
```

**Modo local (demo).** Sin `ZENTRIX_URL` se empaqueta `web/dist` dentro del APK.
Útil para una demo de la interfaz, pero las mini apps necesitan el servidor en el
mismo origen, por lo que en producción usa siempre el modo URL privada.

```bash
npm run android:sync
```

> `android:sync` ejecuta `npm run build` (compila la web) y `npx cap sync android`
> (copia los assets y la config al proyecto nativo).

## 2. Compilar el APK

### Opción A — Android Studio (recomendada la primera vez)

```bash
npm run android:open
```

En Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Al terminar,
pulsa **locate** para encontrar el `.apk`.

### Opción B — Línea de comandos

```bash
cd android
./gradlew assembleDebug      # APK de prueba (firmado con la clave debug)
# o, para release:
./gradlew assembleRelease
```

- **Debug**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release**: `android/app/build/outputs/apk/release/app-release.apk`

## 3. Firmar el APK de release (para distribuir)

Crea una keystore una sola vez:

```bash
keytool -genkey -v -keystore zentrix.keystore -alias zentrix \
  -keyalg RSA -keysize 2048 -validity 10000
```

Configura la firma en `android/app/build.gradle` (bloque `signingConfigs`) o usa
Android Studio → **Build → Generate Signed Bundle / APK**.

## 4. Entregar el archivo final

Renombra el APK a **`zentrix-app-hub.apk`** y colócalo en la carpeta `downloads/`
del servidor. Aparecerá automáticamente en la página **Descargar Zentrix App Hub**.

```bash
cp android/app/build/outputs/apk/release/app-release.apk downloads/zentrix-app-hub.apk
```

## 5. Instalar en el teléfono (instrucciones para el usuario)

1. Descarga `zentrix-app-hub.apk` desde la página de descarga.
2. Ábrelo. Si Android lo pide, permite **"instalar apps de orígenes desconocidos"**
   para tu navegador/gestor de archivos.
3. Confirma la instalación y abre **Zentrix App Hub**.
4. Inicia sesión con tu cuenta autorizada.

## Notas

- Permiso de red (`INTERNET`) ya incluido en el manifiesto.
- Si tu servidor usa `http://` (no `https`), Capacitor permite *cleartext* sólo en
  modo URL; en producción usa HTTPS.
- Para volver a apuntar el APK a otra URL, repite el paso 1 con el nuevo `ZENTRIX_URL`
  y recompila.
