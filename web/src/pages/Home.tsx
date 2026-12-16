import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rpc } from '../lib/api';
import { PENA_ORG } from '../lib/brand';
import { mediaUrl } from '../lib/supabase';
import { raffleStatusLabel } from '../lib/types';
import { Spinner } from '../components/ui';
import { isInstalled } from '../lib/install';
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
            </OwnerLongPress>
            <div className="flex flex-wrap gap-2 px-3 pb-3">
              {!r.sales_open && r.status === 'draft' && <p className="w-full text-sm text-white/70">🎟️ Venta en papel: pide tus números a un peñista.</p>}
              {r.sales_open && <Link to={`/s/${r.id}/comprar`} className="rounded-xl px-3 py-2 bg-dorado text-noche font-semibold text-sm">🎟️ Comprar números</Link>}
              <Link to={`/s/${r.id}`} className="rounded-xl px-3 py-2 bg-granate font-semibold text-sm">📺 Ver el sorteo</Link>
              <Link to={`/s/${r.id}/papeleta`} className="rounded-xl px-3 py-2 bg-white/5 border border-borde text-sm">¿He ganado?</Link>
            </div>
          </li>))}
      </ul>
      {!isInstalled() && <Link to="/instalar" className="block mx-auto w-full max-w-sm rounded-2xl px-4 py-3 bg-dorado text-noche font-display text-xl text-center">📲 Instalar la aplicación</Link>}
      <p className="text-center text-xs text-white/40">
        <Link to="/reglas" className="underline">Normas</Link> · <Link to="/condiciones" className="underline">Condiciones</Link> · <Link to="/privacidad" className="underline">Privacidad</Link>
        <br />Peña Bendita Locura · una app de Dempo Studio87
      </p>
    </main>
  );
}
