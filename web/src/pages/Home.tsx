import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rpc } from '../lib/api';
import { PENA_ORG } from '../lib/brand';
import { mediaUrl } from '../lib/supabase';
import { raffleStatusLabel } from '../lib/types';
import { Spinner } from '../components/ui';
import InstallButton from '../components/InstallButton';
import { OwnerHint, OwnerLongPress } from '../lib/ownerDelete';

export interface PeñaRaffle {
  id: string; name: string; prize: string; draw_date: string | null; status: string; ended_reason: string | null;
  prize_image_path: string | null; ticket_price: number | null; sales_open: boolean; sold: number; number_max: number;
}

/** Portada: los sorteos publicados de la peña, los próximos primero. */
export default function Home() {
  const [list, setList] = useState<PeñaRaffle[] | null>(null);
  const [error, setError] = useState(false);
  const [gone, setGone] = useState<string[]>([]);
  useEffect(() => { rpc<PeñaRaffle[]>('pbl_public_raffles', { p_org: PENA_ORG }).then(setList).catch(() => setError(true)); }, []);
  const fmt = (d: string) => new Date(d).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return (
    <main className="mx-auto max-w-3xl p-4 pb-24 space-y-5">
      <section className="text-center space-y-2 pt-4">
        <img src="/escudo.png" alt="Escudo de la Peña Bendita Locura" className="mx-auto h-28 w-auto drop-shadow-[0_0_25px_rgba(212,175,55,.35)]" />
        <h1 className="font-display text-4xl"><span className="text-dorado">PBL</span> Sorteos</h1>
        <p className="text-white/70">Los sorteos de la Peña Bendita Locura, en directo y comprobables por cualquiera.</p>
      </section>
      {error && <p className="text-center text-sm text-white/60">No se han podido cargar los sorteos. Recarga en un momento.</p>}
      {!list && !error && <Spinner />}
      {list && list.length === 0 && <p className="text-center text-sm text-white/60">Ahora mismo no hay sorteos publicados.</p>}
      <OwnerHint />
      <ul className="space-y-3">
        {list?.filter((r) => !gone.includes(r.id)).map((r) => (
          <li key={r.id} className="rounded-2xl bg-panel border border-borde overflow-hidden">
            <OwnerLongPress id={r.id} name={r.name} onDeleted={(id) => setGone((g) => [...g, id])}>
            <Link to={`/s/${r.id}`} className="flex gap-3 p-3">
              {r.prize_image_path
                ? <img src={mediaUrl(r.prize_image_path) ?? ''} alt="" className="h-24 w-24 rounded-xl object-cover shrink-0" />
                : <div className="h-24 w-24 rounded-xl bg-white/5 grid place-items-center text-4xl shrink-0">🎟️</div>}
              <div className="min-w-0 space-y-1">
                <p className="text-xs rounded-full bg-white/10 px-2 py-0.5 inline-block">{raffleStatusLabel(r)}</p>
                <h2 className="font-display text-2xl leading-tight">{r.name}</h2>
                {r.prize && <p className="text-sm text-white/70 line-clamp-2">🎁 {r.prize}</p>}
                {r.draw_date && <p className="text-xs text-dorado">🗓 {fmt(r.draw_date)}</p>}
                <p className="text-xs text-white/50">{r.sold} números en el bombo{r.ticket_price != null && ` · ${r.ticket_price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })} el número`}</p>
              </div>
            </Link>
            {(r.status === 'draft' || r.status === 'closed') && r.draw_date && <Cuenta at={r.draw_date} />}
            </OwnerLongPress>
            <div className="flex flex-wrap gap-2 px-3 pb-3">
              {!r.sales_open && r.status === 'draft' && <p className="w-full text-sm text-white/70">🎟️ Venta en papel: pide tus números a un peñista.</p>}
              {r.sales_open && <Link to={`/s/${r.id}/comprar`} className="rounded-xl px-3 py-2 bg-dorado text-noche font-semibold text-sm">🎟️ Comprar números</Link>}
              <Link to={`/s/${r.id}`} className="rounded-xl px-3 py-2 bg-granate font-semibold text-sm">📺 Ver el sorteo</Link>
              <Link to={`/s/${r.id}/papeleta`} className="rounded-xl px-3 py-2 bg-white/5 border border-borde text-sm">¿He ganado?</Link>
            </div>
          </li>))}
      </ul>
      <InstallButton />
      <p className="text-center text-xs text-white/40">
        <Link to="/reglas" className="underline">Normas</Link> · <Link to="/condiciones" className="underline">Condiciones</Link> · <Link to="/privacidad" className="underline">Privacidad</Link>
        <br />Peña Bendita Locura · una app de Dempo Studio87
      </p>
    </main>
  );
}

/** Cuenta atrás hasta el inicio del sorteo (se actualiza cada segundo). */
function Cuenta({ at }: { at: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = new Date(at).getTime() - now;
  if (ms <= 0) return <p className="mt-3 rounded-xl bg-granate/40 border border-dorado/40 px-3 py-2 text-center text-sm font-semibold text-dorado">🔴 El sorteo está a punto de empezar…</p>;
  const s = Math.floor(ms / 1000);
  const parts: [number, string][] = [[Math.floor(s / 86400), 'días'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']];
  return (
    <div className="mt-3 rounded-xl bg-granate/30 border border-dorado/40 px-3 py-2" aria-label="Tiempo que falta para el sorteo">
      <p className="text-center text-[11px] uppercase tracking-widest text-white/60">⏳ El sorteo empieza en</p>
      <div className="mt-1 flex justify-center gap-3">
        {parts.map(([n, l]) => (
          <div key={l} className="text-center min-w-[3.2rem]">
            <span className="block font-display text-3xl leading-none text-dorado tabular-nums">{String(n).padStart(2, '0')}</span>
            <span className="text-[10px] uppercase tracking-wider text-white/50">{l}</span>
          </div>))}
      </div>
    </div>);
}
