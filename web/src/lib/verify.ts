// Verificación PBL-VERIFY-v1 en el navegador (WebCrypto). Misma lógica que
// tools/verificar-sorteo.mjs; ver docs/AUDITORIA.md.
import type { VerificationData } from './types';

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

export const canonicalSnapshot = (raffleId: string, numbers: number[]) =>
  `PBL-SNAPSHOT-v1|${raffleId}|${numbers.length}|${numbers.join(',')}`;

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  return hex(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
}

export async function drawCompute(numbers: number[], seed: Uint8Array, k: number): Promise<number[]> {
  const key = await crypto.subtle.importKey('raw', seed as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const pool = [...numbers];
  const n = pool.length;
  const out: number[] = [];
  let ctr = 0;
  for (let i = 0; i < Math.min(k, n); i++) {
    const m = n - i;
    const lim = Math.floor(4294967296 / m) * m;
    let r: number;
    do {
      const h = new DataView(await crypto.subtle.sign('HMAC', key, enc.encode(`PBL-DRAW-v1|${ctr}`)));
      ctr++;
      r = h.getUint32(0, false);
    } while (r >= lim);
    const j = i + (r % m);
    [pool[i], pool[j]] = [pool[j], pool[i]];
    out.push(pool[i]);
  }
  return out;
}

export interface Check { ok: boolean; label: string; detail?: string }

export async function verify(d: VerificationData) {
  const checks: Check[] = [];
  const s = d.snapshot;
  const sorted = s.participants.every((v, i) => i === 0 || s.participants[i - 1] < v);
  checks.push({ ok: d.format === 'PBL-VERIFY-v1' && d.algorithm === 'PBL-DRAW-v1', label: 'Datos completos y procedimiento reconocido' });
  checks.push({ ok: sorted && s.participants.length === s.participant_count,
    label: `${s.participant_count} números participantes, sin repetidos` });
  const listHash = await sha256Hex(canonicalSnapshot(d.raffle_id, s.participants));
  checks.push({ ok: listHash === s.sha256_hash, label: 'La lista de participantes es exactamente la que se cerró antes del sorteo', detail: s.sha256_hash });
  const seed = fromHex(d.seed_hex);
  checks.push({ ok: seed.length === 32 && (await sha256Hex(seed)) === s.seed_commitment,
    label: 'El azar del sorteo quedó sellado antes de empezar y no se cambió', detail: s.seed_commitment });
  const expected = await drawCompute(s.participants, seed, Math.min(d.max_results, s.participant_count));
  checks.push({ ok: JSON.stringify(expected) === JSON.stringify(d.results),
    label: 'Repitiendo el sorteo en tu dispositivo salen los mismos números, en el mismo orden', detail: expected.join(', ') });

  const invalidated = [];
  for (const x of d.invalidated_snapshots) {
    const xs = fromHex(x.revealed_seed);
    invalidated.push({
      version: x.version, reason: x.reason,
      ok: (await sha256Hex(xs)) === x.seed_commitment
        && (await sha256Hex(canonicalSnapshot(d.raffle_id, x.participants))) === x.sha256_hash,
      wouldHaveBeen: await drawCompute(x.participants, xs, Math.min(d.max_results, x.participants.length)),
    });
  }
  return { ok: checks.every((c) => c.ok), checks, invalidated };
}
