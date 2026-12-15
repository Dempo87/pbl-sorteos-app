// El verificador de listas del navegador recalcula exactamente lo que calculó el servidor.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { verifyList } from '../src/lib/verifyList';
import type { ListDraw } from '../src/lib/extra';

const draws: ListDraw[] = JSON.parse(readFileSync(join(__dirname, 'fixtures-listas.json'), 'utf8'));

describe('verificador BOMBO-LIST-v1', () => {
  it('hay ejemplos de todos los tipos', () => expect(new Set(draws.map((d) => d.kind)).size).toBeGreaterThanOrEqual(4));
  for (const d of draws) {
    it(`${d.kind}: ${d.name}`, async () => {
      const checks = await verifyList(d);
      expect(checks.length).toBe(3);
      for (const c of checks) expect(c.ok, c.label).toBe(true);
    });
  }
  it('detecta un resultado manipulado', async () => {
    const d = structuredClone(draws.find((x) => x.kind === 'teams')!);
    const t = d.result!.teams!;
    [t[0].members[0], t[1].members[0]] = [t[1].members[0], t[0].members[0]];
    expect((await verifyList(d)).every((c) => c.ok)).toBe(false);
  });
});
