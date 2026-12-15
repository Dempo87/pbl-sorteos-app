// Verificación BOMBO-LIST-v1 en el navegador (misma lógica que pbl.list_compute).
import { drawCompute, sha256Hex } from './verify';
import type { ListDraw } from './extra';

const enc = new TextEncoder();
const fromHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

async function derive(seed: Uint8Array, label: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', seed as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`BOMBO-LIST-v1|${label}`)));
}
async function perm(n: number, seed: Uint8Array, label: string): Promise<number[]> {
  if (n === 0) return [];
  return drawCompute(Array.from({ length: n }, (_, i) => i + 1), await derive(seed, label), n);
}

export function listCanonical(d: Pick<ListDraw, 'id' | 'kind' | 'team_count' | 'pick_count' | 'items'>): string {
  return ['BOMBO-LIST-v1', d.id, d.kind, `teams=${d.team_count}`, `pick=${d.pick_count ?? ''}`,
    ...d.items.map((e) => `${e.pot ?? 1}\t${e.name}\t${e.group ?? ''}`)].join('\n');
}

export async function listCompute(d: ListDraw, seed: Uint8Array): Promise<NonNullable<ListDraw['result']>> {
  const n = d.items.length;
  const names = d.items.map((e) => e.name), groups = d.items.map((e) => e.group ?? ''), pots = d.items.map((e) => e.pot ?? 1);
  if (['letters', 'words', 'names', 'order'].includes(d.kind)) {
    let p = await perm(n, seed, 'MAIN|0');
    if (d.pick_count != null) p = p.slice(0, Math.min(d.pick_count, n));
    return { order: p.map((i) => names[i - 1]) };
  }
  if (d.kind === 'teams') {
    let teamOf: number[] = [], ok = false, att = 0;
    for (let a = 0; a < 200; a++) {
      teamOf = new Array(n).fill(0); let c = 0;
      for (const pj of [...new Set(pots)].sort((x, y) => x - y)) {
        const members = pots.map((p, i) => [p, i] as const).filter(([p]) => p === pj).map(([, i]) => i);
        for (const idx of await perm(members.length, seed, `POT|${pj}|TRY|${a}`)) { teamOf[members[idx - 1]] = (c % d.team_count) + 1; c++; }
      }
      ok = !names.some((_, i) => names.some((__, j) => i < j && teamOf[i] === teamOf[j] && groups[i] !== '' && groups[i] === groups[j]));
      att = a;
      if (ok) break;
    }
    return { attempt: att, restrictions_met: ok, teams: Array.from({ length: d.team_count }, (_, t) => ({
      team: t + 1, name: d.team_names[t] ?? `Equipo ${t + 1}`,
      members: names.map((nm, i) => ({ nm, i })).filter(({ i }) => teamOf[i] === t + 1)
        .sort((x, y) => pots[x.i] - pots[y.i] || x.i - y.i).map(({ nm }) => nm) })) };
  }
  let p: number[] = [], ok = false, att = 0;
  for (let a = 0; a < 200; a++) {
    p = await perm(n, seed, `SANTA|TRY|${a}`);
    ok = !p.some((v, k) => groups[v - 1] !== '' && groups[v - 1] === groups[p[(k + 1) % n] - 1]);
    att = a;
    if (ok) break;
  }
  return { attempt: att, restrictions_met: ok, pairs: p.map((v, k) => ({ giver: names[v - 1], receiver: names[p[(k + 1) % n] - 1] })) };
}

const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`
  : JSON.stringify(v);

export interface ListCheck { ok: boolean; label: string }
export async function verifyList(d: ListDraw): Promise<ListCheck[]> {
  const out: ListCheck[] = [];
  const canon = listCanonical(d);
  out.push({ ok: canon === d.canonical && (await sha256Hex(canon)) === d.items_hash, label: 'La lista coincide con la huella publicada al cerrarla' });
  if (!d.seed_hex) return out;
  const seed = fromHex(d.seed_hex);
  out.push({ ok: (await sha256Hex(seed)) === d.seed_commitment, label: 'La semilla revelada coincide con el compromiso publicado antes de sortear' });
  if (!d.hidden && d.result) {
    const mine = await listCompute(d, seed);
    out.push({ ok: stable(mine) === stable(d.result), label: 'Tu dispositivo ha recalculado el resultado y es idéntico' });
  }
  return out;
}
