// El verificador del navegador (WebCrypto) y el de línea de comandos (Node)
// deben dar exactamente el mismo resultado.
import { describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';
import { drawCompute as webDraw, sha256Hex, canonicalSnapshot } from '../src/lib/verify';
// @ts-expect-error módulo JS sin tipos
import { drawCompute as nodeDraw, sha256Hex as nodeSha } from '../../tools/verificar-sorteo.mjs';

describe('verificador web = verificador Node', () => {
  it('mismos números en 200 sorteos aleatorios', async () => {
    for (let t = 0; t < 200; t++) {
      const n = 1 + Math.floor(Math.random() * 3000);
      const nums = Array.from({ length: n }, (_, i) => i + 1);
      const seed = randomBytes(32);
      const k = 1 + Math.floor(Math.random() * 10);
      expect(await webDraw(nums, new Uint8Array(seed), k)).toEqual(nodeDraw(nums, seed, k));
    }
  });
  it('mismo hash canónico', async () => {
    const txt = canonicalSnapshot('00000000-0000-0000-0000-000000000001', [1, 5, 9]);
    expect(await sha256Hex(txt)).toBe(nodeSha(txt));
  });
});
