# Portal Doc · App del paciente

Angular 20 (standalone) + Ionic 8 (modo iOS) + Capacitor 7.

## Arrancar
```bash
npm install
npm start            # ng serve en http://localhost:8100 (API en http://localhost:3000/api)
npm run build        # dist/patient-app/browser
npm run cap:sync     # build + npx cap sync (android/ios)
npx cap open android # Android Studio
```
Acceso demo: `maria.garcia@email.com` · código `123456`.

En escritorio (>640px) la app se muestra dentro de un marco de iPhone; en móvil, a pantalla completa.

## Entornos
`src/environments/environment.ts`: `apiUrl` (navegador/iOS) y `androidApiUrl` (`10.0.2.2`, emulador Android,
se elige automáticamente en plataforma Android nativa). En dispositivo físico, usa la IP LAN del PC.
Android permite HTTP en claro para la demo (`usesCleartextTraffic`, `server.cleartext`); quitar en producción.

## iOS
La plataforma `ios/` está generada, pero en Linux no hay CocoaPods ni Xcode: en un Mac ejecuta
`cd ios/App && pod install` (o `npx cap sync ios`) y abre con `npx cap open ios`.

## Estructura
- `src/app/core`: modelos (copia de `shared/models.ts`), API, auth (token en localStorage, interceptor 401 → logout), store con signals, catálogos y formato es-ES.
- `src/app/shared`: componentes reutilizables (caras SVG, gráfico de dolor SVG, progreso por etapas, estados vacío/error, hoja de indicación).
- `src/app/pages`: login, tabs, inicio, tratamiento, consultas (lista, nueva, detalle chat), diario, perfil.
