/**
 * Configuración de entorno (desarrollo).
 *
 * - Navegador / iOS simulator: la API corre en tu máquina → http://localhost:3000/api
 * - Emulador Android: "localhost" apunta al propio emulador; la máquina anfitriona
 *   es 10.0.2.2 → se usa `androidApiUrl` automáticamente en plataforma Android nativa.
 * - Dispositivo físico: sustituye por la IP LAN de tu PC (p. ej. http://192.168.1.50:3000/api).
 */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  androidApiUrl: 'http://10.0.2.2:3000/api',
  demo: {
    email: 'maria.garcia@email.com',
    code: '123456',
  },
};
