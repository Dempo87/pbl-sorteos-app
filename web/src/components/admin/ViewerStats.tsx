import { useEffect, useState } from 'react';
import { viewerStats } from '../../lib/api';

/** Público del sorteo: activos ahora (últimos 60 s), total que lo ha abierto y máximo a la vez. */
export default function ViewerStats({ raffleId }: { raffleId: string }) {
  const [s, setS] = useState<{ active_now: number; total: number; peak: number } | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => viewerStats(raffleId).then((v) => alive && setS(v)).catch(() => {});
    void load();
    const t = setInterval(load, 10000);
    return () => { alive = false; clearInterval(t); };
  }, [raffleId]);
  if (!s) return null;
  const items: [string, number, string][] = [
    ['Viendo ahora', s.active_now, 'text-emerald-300'],
    ['Máximo a la vez', s.peak, 'text-dorado'],
    ['Lo han abierto', s.total, 'text-white'],
  ];
  return (
    <div className="grid grid-cols-3 gap-2" aria-label="Público">
      {items.map(([label, n, cls]) => (
        <div key={label} className="rounded-xl bg-panel border border-borde p-3 text-center">
          <p className={`font-display text-3xl ${cls}`}>{label === 'Viendo ahora' && n > 0 ? '● ' : ''}{n.toLocaleString('es-ES')}</p>
          <p className="text-[11px] text-white/50">{label}</p>
        </div>
      ))}
    </div>
  );
}
