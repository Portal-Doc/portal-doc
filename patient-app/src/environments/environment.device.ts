/**
 * Build para móvil físico (APK de demo): la API corre en el PC de desarrollo, en la misma WiFi.
 * Cambia la IP si tu PC tiene otra (`hostname -I`). Cuando la API esté en la nube, usar su URL HTTPS.
 */
export const environment = {
  production: true,
  apiUrl: 'http://192.168.1.102:3000/api',
  androidApiUrl: 'http://192.168.1.102:3000/api',
  demo: {
    email: 'maria.garcia@email.com',
    code: '123456',
  },
};
