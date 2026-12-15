// El QR propio se puede leer con un lector independiente (jsQR, se instala solo en la integración continua).
import { describe, expect, it } from 'vitest';
import { qrMatrix } from '../src/lib/qr';

type JsQR = (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null;
let jsQR: JsQR | null = null;
try { jsQR = (await import(/* @vite-ignore */ 'jsqr' as string)).default as JsQR; } catch { jsQR = null; }

function decode(text: string): string | null {
  const m = qrMatrix(text);
  const scale = 4, q = 4, n = (m.length + q * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, y) => row.forEach((d, x) => {
    if (!d) return;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + q) * scale + dy) * n + (x + q) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }));
  return jsQR!(px, n, n)?.data ?? null;
}

const samples = ['HOLA', 'https://clubsorteo.pages.dev/s/0b9c1d2e-3f40-4a5b-8c6d-7e8f90a1b2c3/papeleta/ABC234',
  'Peña Bendita Locura · número 1234 · ¡suerte!', 'x'.repeat(150)];

describe('código QR', () => {
  it('tamaños correctos', () => {
    expect(qrMatrix('HOLA').length).toBe(21);
    expect(qrMatrix(samples[1]).length).toBeGreaterThan(21);
  });
  it('tiene los tres patrones de esquina', () => {
    const m = qrMatrix('HOLA');
    for (const [x, y] of [[0, 0], [14, 0], [0, 14]]) {
      expect(m[y][x] && m[y + 6][x + 6] && m[y + 3][x + 3] && !m[y + 1][x + 1]).toBe(true);
    }
  });
  for (const s of samples) {
    it.skipIf(!jsQR)(`se lee: ${s.slice(0, 30)}`, () => expect(decode(s)).toBe(s));
  }
});
