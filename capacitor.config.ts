import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuración de Capacitor para generar el APK de Zentrix App Hub.
 *
 * MODO RECOMENDADO (URL privada):
 *   Define ZENTRIX_URL con la URL del servidor donde corre Zentrix App Hub
 *   (el backend sirve la app madre + /api + /apps en el mismo origen).
 *   El APK queda como una cápsula WebView que carga esa URL. Así, las mini
 *   apps nuevas aparecen solas SIN reinstalar el APK.
 *
 *   Ej:  ZENTRIX_URL=https://apps.miempresa.com  npm run android:sync
 *
 * MODO LOCAL (sin URL):
 *   Si no defines ZENTRIX_URL, se empaqueta web/dist dentro del APK. Útil
 *   para demo offline, pero las mini apps requieren el servidor en el mismo
 *   origen para cargarse, por lo que el modo URL privada es el indicado.
 */
const ZENTRIX_URL = process.env.ZENTRIX_URL;

const config: CapacitorConfig = {
  appId: 'com.zentrix.apphub',
  appName: 'Zentrix App Hub',
  webDir: 'web/dist',
  backgroundColor: '#0A1428',
  server: ZENTRIX_URL
    ? {
        url: ZENTRIX_URL,
        cleartext: ZENTRIX_URL.startsWith('http://'),
        // Permite que el WebView abra /apps/<slug>/ (mini apps) en el mismo origen
        allowNavigation: ['*'],
      }
    : {
        androidScheme: 'https',
      },
  android: {
    allowMixedContent: true,
  },
};

export default config;
