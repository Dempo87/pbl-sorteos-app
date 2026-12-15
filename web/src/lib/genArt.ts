// Ilustraciones generadas (sin fotos de personas reales): avatares de los usuarios de prueba y banners de anuncios de ejemplo.
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = <T,>(a: T[], n: number) => a[n % a.length];
const svg = (w: number, h: number, body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;

export function avatarSvg(seed: string): string {
  const h = hash(seed);
  const bg = pick(['#1e3a5f', '#6b1426', '#1f5f4a', '#5b3a8a', '#8a5a1e', '#25506b', '#7a2f4f', '#3d5a1e'], h);
  const skin = pick(['#f2d3b3', '#e8b98f', '#c68a5d', '#8d5a3b', '#f5dcc4', '#d9a274'], h >> 3);
  const hair = pick(['#2b1b12', '#5a3a1e', '#a8743a', '#e0c068', '#111', '#7a2e1a', '#888'], h >> 6);
  const shirt = pick(['#d4af37', '#e74c3c', '#3498db', '#2ecc71', '#ecf0f1', '#9b59b6', '#f39c12'], h >> 9);
  const style = (h >> 12) % 4;
  const hairShape = [
    `<path d="M28 44c0-16 10-26 22-26s22 10 22 26c-4-8-12-12-22-12s-18 4-22 12z" fill="${hair}"/>`,
    `<path d="M26 50c-2-20 8-32 24-32s26 12 24 32l-6-8c-4-10-30-10-36 0z" fill="${hair}"/><path d="M26 50c0 14 4 26 6 30h-8c-2-10-2-20 2-30zM74 50c0 14-4 26-6 30h8c2-10 2-20-2-30z" fill="${hair}"/>`,
    `<path d="M30 40c4-14 36-14 40 0-6-4-34-4-40 0z" fill="${hair}"/>`,
    `<circle cx="50" cy="20" r="9" fill="${hair}"/><path d="M28 44c0-16 10-24 22-24s22 8 22 24c-6-8-38-8-44 0z" fill="${hair}"/>`,
  ][style];
  return svg(100, 100, `<rect width="100" height="100" fill="${bg}"/>
    <path d="M18 100c4-20 18-28 32-28s28 8 32 28z" fill="${shirt}"/>
    <rect x="44" y="60" width="12" height="12" fill="${skin}"/>
    <ellipse cx="50" cy="46" rx="20" ry="23" fill="${skin}"/>${hairShape}
    <circle cx="42" cy="48" r="2.4" fill="#222"/><circle cx="58" cy="48" r="2.4" fill="#222"/>
    <path d="M43 58q7 6 14 0" stroke="#7a3b2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
}

export function adBannerSvg(seed: string): string {
  const n = (Number(seed) || hash(seed)) % 4;
  const [bg, fg, icon, txt] = [
    ['#0f2a44', '#f1c40f', '🎾', 'PÁDEL -15 %'], ['#1f5f4a', '#fff', '🏟', '1ª HORA GRATIS'],
    ['#6b1426', '#f5d76e', '🍻', 'MENÚ EQUIPO 9 €'], ['#25506b', '#fff', '💆', 'FISIO -50 %'],
  ][n];
  return svg(300, 300, `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#000"/></linearGradient></defs>
    <rect width="300" height="300" fill="url(#g)"/><circle cx="240" cy="60" r="90" fill="${fg}" opacity=".12"/>
    <text x="150" y="150" font-size="110" text-anchor="middle">${icon}</text>
    <text x="150" y="250" font-size="30" font-weight="bold" fill="${fg}" text-anchor="middle" font-family="sans-serif">${txt}</text>`);
}

/** Rutas especiales: «gen:<semilla>» (avatar) y «gen:ad:<n>» (banner). */
export function genArt(path: string): string | null {
  if (!path.startsWith('gen:')) return null;
  return path.startsWith('gen:ad:') ? adBannerSvg(path.slice(7)) : avatarSvg(path.slice(4));
}
