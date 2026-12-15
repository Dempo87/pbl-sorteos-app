import { useEffect, useState } from 'react';
import type { PublicResult } from '../lib/types';
import * as sound from '../lib/sound';

/** Repetición del sorteo: vuelve a mostrar la extracción, número a número, con su suspense. */
export default function Replay({ results, prizes, title, min, onClose }: {
  results: PublicResult[]; prizes?: string[]; title: string; min: number; max: number; onClose: () => void;
}) {
  const ordered = [...results].sort((a, b) => a.order - b.order);
  const [i, setI] = useState(0);
  const [spin, setSpin] = useState(true);
  const [shown, setShown] = useState(min);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (i >= ordered.length) return;
    setSpin(true); setEndsAt(Date.now() + (i === 0 ? 4000 : 2500));
    const t = setTimeout(() => { setShown(ordered[i].number); setSpin(false); try { sound.revealHit(); if (i === 0) sound.fanfare(); } catch { /* sin sonido */ } }, i === 0 ? 4000 : 2500);
    const n = setTimeout(() => setI(i + 1), (i === 0 ? 4000 : 2500) + 2200);
    return () => { clearTimeout(t); clearTimeout(n); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = i >= ordered.length;
  const left = Math.max(0, endsAt - now);
  const label = (k: number) => prizes?.[k] ? `${k + 1}.º premio · ${prizes[k]}` : k === 0 ? 'Ganador' : `Suplente ${k}`;
  return (
    <div className="fixed inset-0 z-[85] bg-[radial-gradient(ellipse_at_top,#4a0f1c_0%,#0d0608_75%)] flex flex-col items-center justify-center p-6 pt-16 text-center overflow-y-auto">
      <button onClick={onClose} aria-label="Cerrar" className="absolute top-3 right-3 rounded-full bg-black/50 h-11 w-11 text-xl">✕</button>
      <p className="text-xs uppercase tracking-widest text-dorado">▶ Repetición</p>
      <h2 className="font-display text-3xl mb-6">{title}</h2>
      {!done ? <>
        <p className="text-white/70 mb-3">{label(i)}</p>
        <div className={`h-52 w-52 rounded-full bg-[radial-gradient(circle_at_30%_30%,#fff,#d9d2c3)] border-[10px] border-dorado flex items-center justify-center shadow-2xl ${spin ? 'animar-latido' : 'animar-rebote'}`}>
          {spin ? <span className="font-display text-8xl text-granate/50">?</span>
            : <span className={`font-display ${String(shown).length > 3 ? 'text-6xl' : 'text-8xl'} text-granate`}>{shown}</span>}
        </div>
        {spin && <p className="mt-4 text-xs text-white/60 tabular-nums">⏳ Siguiente número en {Math.ceil(left / 1000)} s</p>}
      </> : <p className="text-white/70">Fin de la repetición</p>}
      <ol className="mt-6 space-y-1 text-sm">
        {ordered.slice(0, done ? ordered.length : i + (spin ? 0 : 1)).map((r, k) => <li key={r.order}><b className="text-dorado">{r.number}</b> · {label(k)}</li>)}
      </ol>
      {!done && <div className="mt-6 flex gap-2">
        <button className="rounded-xl px-4 py-2.5 bg-white/10 border border-borde text-sm font-semibold" onClick={() => { setSpin(false); setI(i + 1); }}>⏭ Siguiente número</button>
        <button className="rounded-xl px-4 py-2.5 bg-dorado text-noche text-sm font-semibold" onClick={() => { setSpin(false); setI(ordered.length); }}>⏩ Saltar al resultado</button></div>}
      {done && <div className="mt-6 flex gap-2"><button className="rounded-xl px-4 py-2.5 bg-dorado text-noche font-semibold" onClick={() => setI(0)}>Ver otra vez</button>
        <button className="rounded-xl px-4 py-2.5 bg-white/10 border border-borde font-semibold" onClick={onClose}>Cerrar</button></div>}
    </div>
  );
}
