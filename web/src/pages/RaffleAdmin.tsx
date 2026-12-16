import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { errorMessage, getRaffle } from '../lib/api';
import type { Raffle } from '../lib/types';
import { raffleStatusLabel } from '../lib/types';
import { Alert, Spinner } from '../components/ui';
import SettingsTab from '../components/admin/SettingsTab';
import ParticipantsTab from '../components/admin/ParticipantsTab';
import DrawTab from '../components/admin/DrawTab';
import ShareTab from '../components/admin/ShareTab';
import ClaimsTab from '../components/admin/ClaimsTab';
import SalesTab from '../components/admin/SalesTab';
import PrizeExtras from '../components/admin/PrizeExtras';
import OwnerTools from '../components/admin/OwnerTools';
import DangerCard from '../components/admin/DangerCard';
import { canLeaveTab, useLeaveNotice } from '../lib/useUnsaved';

const TABS = [
  ['datos', 'Datos'],
  ['participantes', 'Números'],
  ['venta', 'Venta'],
  ['sorteo', 'Sorteo'],
  ['premio', 'Premio'],
  ['compartir', 'Compartir'],
] as const;
type Tab = (typeof TABS)[number][0];

export default function RaffleAdmin() {
  const { id = '' } = useParams();
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('datos');

  const reload = useCallback(async () => {
    try { setRaffle(await getRaffle(id)); } catch (e) { setError(errorMessage(e)); }
  }, [id]);
  useEffect(() => { void reload(); }, [reload]);
  useLeaveNotice(raffle ? leaveNotice(raffle, (t) => setTab(t)) : null);

  if (error) return <main className="p-6"><Alert>{error}</Alert></main>;
  if (!raffle) return <Spinner />;
  const locked = !!raffle.draw_date && new Date(raffle.draw_date) < new Date();

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6 space-y-4 pb-24">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-display text-3xl leading-tight">{raffle.name}</h1>
        <span className="text-xs rounded-full bg-white/10 px-2.5 py-1 shrink-0 mt-2">{raffleStatusLabel(raffle)}</span>
      </div>
      <p className="text-xs text-white/50 -mt-2">
        Creado {fmt(raffle.created_at)}
        {raffle.published_at ? ` · Publicado ${fmt(raffle.published_at)}` : ' · Sin publicar'}
        {raffle.draw_date ? ` · ${locked ? 'Venció' : 'Vence (sorteo)'} ${fmt(raffle.draw_date, true)}` : ' · Sin fecha de sorteo'}
      </p>
      {locked && <LockedBanner />}
      <OwnerTools raffle={raffle} onChanged={reload} />
      {!locked && raffle.status === 'draft' && <Checklist raffle={raffle} go={(t) => { if (canLeaveTab()) setTab(t); }} />}
      <nav className="sticky top-[61px] z-30 -mx-4 px-4 py-2 bg-noche/95 backdrop-blur grid grid-cols-6 gap-1">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => { if (k !== tab && canLeaveTab()) setTab(k); }}
            className={`rounded-xl py-2.5 text-[11px] sm:text-sm font-semibold ${tab === k ? 'bg-granate text-white' : 'bg-white/5 text-white/60'}`}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'datos' && <fieldset disabled={locked} className="contents"><SettingsTab raffle={raffle} onSaved={reload} /></fieldset>}
      {tab === 'datos' && <DangerCard raffle={raffle} onChanged={reload} />}
      {tab === 'participantes' && <fieldset disabled={locked} className="contents"><ParticipantsTab raffle={raffle} onChanged={reload} /></fieldset>}
      {tab === 'sorteo' && <DrawTab raffle={raffle} onChanged={reload} />}
      {tab === 'venta' && <SalesTab raffle={raffle} onChanged={reload} />}
      {tab === 'premio' && <><fieldset disabled={locked} className="contents"><PrizeExtras raffle={raffle} onChanged={reload} /></fieldset><ClaimsTab raffle={raffle} onChanged={reload} /></>}
      {tab === 'compartir' && <ShareTab raffle={raffle} onChanged={reload} />}
    </main>
  );
}

const fmt = (d: string, time = false) => new Date(d).toLocaleString('es-ES', time ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'short' });

/** Pasada la fecha, el sorteo es de solo consulta (ni siquiera se puede aplazar: evita amaños). */
function LockedBanner() {
  return (
    <div className="rounded-xl border border-amber-700 bg-amber-950/40 p-3 text-sm">
      🔒 La fecha de este sorteo ya pasó: sus datos son <b>de solo consulta</b> y ya no se pueden cambiar (tampoco la fecha).
      El sorteo se hace solo a su hora (míralo en la pestaña «Sorteo»). Puedes gestionar la entrega de premios y confirmar pagos ya hechos.
    </div>
  );
}

/** Qué le falta al sorteo para que la gente lo encuentre y pueda comprar. */
function pending(r: Raffle) {
  const out: { text: string; tab: Tab; optional?: boolean }[] = [];
  if (!r.prize?.trim() || !r.draw_date || r.prize_value == null || !r.winner_claim_period) out.push({ text: 'Completar los datos obligatorios (premio, valor, fecha y plazos)', tab: 'datos' });
  if (r.pool_mode === 'sold_only' && !r.sales_enabled) out.push({ text: 'Activar la venta de números (precio y forma de pago) para que se puedan comprar desde el anuncio', tab: 'venta' });
  if (!(r as Raffle & { delivery_commitment_at?: string | null }).delivery_commitment_at) out.push({ text: 'Opcional: aceptar el compromiso de entrega del premio (más confianza: tu anuncio sale con la etiqueta 🤝)', tab: 'compartir', optional: true });
  if (!r.is_published) out.push({ text: 'Publicarlo', tab: 'compartir' });
  else if (r.visibility !== 'public') out.push({ text: 'Ponerlo con acceso público para que salga en la portada de PBL Sorteos', tab: 'compartir' });
  return out;
}

function leaveNotice(r: Raffle, go: (t: Tab) => void) {
  if (r.status !== 'draft' || (r.draw_date && new Date(r.draw_date) < new Date())) return null;
  const p = pending(r).filter((x) => !x.optional);
  if (!p.length) return null;
  return {
    title: r.is_published ? 'Tu sorteo aún no está listo' : 'Se queda como borrador',
    text: `${r.is_published ? '' : 'El sorteo no está publicado: queda guardado como borrador en tu panel.\n'}`
      + `${r.visibility !== 'public' || !r.is_published ? 'Si no se publica con acceso público no saldrá en la portada.\n' : ''}`
      + `Falta: ${p.map((x) => x.text.toLowerCase()).join('; ')}.`,
    go: { label: 'Terminarlo ahora', run: () => go(p[0].tab) },
  };
}

function Checklist({ raffle, go }: { raffle: Raffle; go: (t: Tab) => void }) {
  const p = pending(raffle);
  if (!p.some((x) => !x.optional)) return null;
  return (
    <div className="rounded-xl border border-dorado/60 bg-dorado/10 p-3 text-sm space-y-2">
      <p className="font-semibold">✅ Para que la gente pueda verlo y comprar números te falta:</p>
      <ul className="space-y-1.5">
        {p.map((x) => (
          <li key={x.text}><button onClick={() => go(x.tab)} className="text-left w-full rounded-lg bg-noche/60 border border-borde px-3 py-2">
            {x.optional ? '☆' : '☐'} {x.text} <span className="text-dorado">→</span></button></li>))}
      </ul>
    </div>);
}
