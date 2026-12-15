#!/usr/bin/env node
// =====================================================================
// Verificador independiente de sorteos PBL (PBL-VERIFY-v1)
// Sin dependencias: solo Node.js >= 18.
//
// Uso:
//   node tools/verificar-sorteo.mjs verificacion.json
//   (el JSON es la respuesta de get_draw_verification, descargable
//    desde la pantalla pública cuando termina la presentación)
//
// Comprueba:
//   1. Que el hash SHA-256 de la lista coincide con la instantánea publicada.
//   2. Que la semilla revelada coincide con el compromiso publicado al cerrar.
//   3. Que recalculando PBL-DRAW-v1 salen exactamente los mismos números.
//   4. Lo mismo para cada instantánea invalidada por reapertura
//      (muestra qué habría salido, para detectar reaperturas sospechosas).
// =====================================================================
import { createHash, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const canonicalSnapshot = (raffleId, numbers) =>
  `PBL-SNAPSHOT-v1|${raffleId}|${numbers.length}|${numbers.join(',')}`;

export const sha256Hex = (data) => createHash('sha256').update(data).digest('hex');

export function drawCompute(numbers, seed, k) {
  const pool = [...numbers];
  const n = pool.length;
  const out = [];
  let ctr = 0n;
  for (let i = 0; i < Math.min(k, n); i++) {
    const m = BigInt(n - i);
    const lim = (4294967296n / m) * m;
    let r;
    do {
      const h = createHmac('sha256', seed).update(`PBL-DRAW-v1|${ctr}`, 'utf8').digest();
      ctr++;
      r = BigInt(h.readUInt32BE(0));
    } while (r >= lim);
    const j = i + Number(r % m);
    [pool[i], pool[j]] = [pool[j], pool[i]];
    out.push(pool[i]);
  }
  return out;
}

function isSortedUnique(a) {
  return a.every((v, i) => Number.isInteger(v) && (i === 0 || a[i - 1] < v));
}

export function verify(data) {
  const checks = [];
  const add = (ok, msg) => checks.push({ ok, msg });
  const s = data.snapshot;

  add(data.format === 'PBL-VERIFY-v1' && data.algorithm === 'PBL-DRAW-v1', 'Formato y algoritmo reconocidos');
  add(isSortedUnique(s.participants) && s.participants.length === s.participant_count,
      `Lista ordenada, sin duplicados (${s.participant_count} participantes)`);
  add(sha256Hex(canonicalSnapshot(data.raffle_id, s.participants)) === s.sha256_hash,
      `Hash de la lista coincide: ${s.sha256_hash}`);
  const seed = Buffer.from(data.seed_hex, 'hex');
  add(seed.length === 32 && sha256Hex(seed) === s.seed_commitment,
      'La semilla revelada coincide con el compromiso publicado al cerrar la lista');
  const k = Math.min(data.max_results, s.participant_count);
  const expected = drawCompute(s.participants, seed, k);
  add(JSON.stringify(expected) === JSON.stringify(data.results),
      `Resultados recalculados idénticos: ${expected.join(', ')}`);

  const invalidated = (data.invalidated_snapshots || []).map((x) => {
    const xs = Buffer.from(x.revealed_seed, 'hex');
    return {
      version: x.version,
      reason: x.reason,
      commitmentOk: sha256Hex(xs) === x.seed_commitment,
      hashOk: sha256Hex(canonicalSnapshot(data.raffle_id, x.participants)) === x.sha256_hash,
      wouldHaveBeen: drawCompute(x.participants, xs, Math.min(data.max_results, x.participants.length)),
    };
  });
  return { ok: checks.every((c) => c.ok), checks, invalidated };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error('Uso: node verificar-sorteo.mjs <verificacion.json>');
    process.exit(2);
  }
  const result = verify(JSON.parse(readFileSync(file, 'utf8')));
  for (const c of result.checks) console.log(`${c.ok ? '✔' : '✘'} ${c.msg}`);
  for (const x of result.invalidated) {
    console.log(`ℹ Instantánea v${x.version} invalidada («${x.reason}») — compromiso ${x.commitmentOk ? 'correcto' : 'INCORRECTO'}, ` +
                `hash ${x.hashOk ? 'correcto' : 'INCORRECTO'}; habría salido: ${x.wouldHaveBeen.join(', ')}`);
  }
  console.log(result.ok ? '\nVERIFICACIÓN CORRECTA' : '\nVERIFICACIÓN FALLIDA');
  process.exit(result.ok ? 0 : 1);
}
