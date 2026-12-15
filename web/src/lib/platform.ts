// ¿Se está usando dentro de la app de Android (TWA)? Se detecta al abrir y se recuerda en la sesión.
const KEY = 'clubsorteo.android';
try {
  if (document.referrer.startsWith('android-app://com.dempo87.clubsorteo')) sessionStorage.setItem(KEY, '1');
} catch { /* sin almacenamiento */ }
export const isAndroidApp = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
