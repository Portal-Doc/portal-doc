import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.portaldoc.patient',
  appName: 'Portal Doc',
  webDir: 'dist/patient-app/browser',
  server: {
    // Demo: la API local se sirve por HTTP plano. En producción, usar HTTPS y eliminar esto.
    androidScheme: 'http',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    // Android 15 dibuja la app bajo las barras del sistema: Capacitor deja márgenes para que no se solapen
    adjustMarginsForEdgeToEdge: 'force',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#0B2230',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'LIGHT', // iconos oscuros sobre fondo claro
      backgroundColor: '#F4F7F6',
      overlaysWebView: false,
    },
  },
};

export default config;
