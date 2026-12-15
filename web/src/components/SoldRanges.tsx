import { useEffect, useState } from 'react';
import { rpc } from '../lib/api';

interface Ranges { closed: boolean; count: number; ranges: [number, number][]; hash: string | null; closed_at: string | null }

/** Números que entran en el bombo, agrupados en rangos (se publica al cerrar la lista, antes del sorteo). */
export default function SoldRanges({ raffleId, token }: { raffleId: string; token: string | null }) {
  const [d, setD] = useState<Ranges | null>(null);
  useEffect(() => { rpc<Ranges>('pbl_sold_ranges', { p_raffle_id: raffleId, p_token: token }).then(setD).catch(() => {}); }, [raffleId, token]);
  if (!d || !d.closed || d.count === 0) return null;
  const txt = d.ranges.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  return (
    <details className="w-full max-w-md text-left rounded-xl bg-white/5 border border-borde p-3 text-sm">
      <summary className="cursor-pointer font-semibold">🔢 Números que entran en el bombo ({d.count})</summary>
      <p className="mt-2 whitespace-pre-wrap break-words text-white/80">{txt}</p>
      {d.closed_at && <p className="mt-2 text-xs text-white/50">Lista cerrada el {new Date(d.closed_at).toLocaleString('es-ES')}. Huella SHA-256: <span className="font-mono break-all">{d.hash}</span></p>}
    </details>
  );
}
