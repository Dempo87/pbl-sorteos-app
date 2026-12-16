import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { deleteRaffle, errorMessage, getRaffle, setPublication } from '../lib/api';
import { ask } from '../lib/dialog';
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
import PublishBanner from '../components/admin/PublishBanner';
import DangerCard from '../components/admin/DangerCard';
import { useLeaveNotice } from '../lib/useUnsaved';

const TABS = [
  ['datos', 'Datos'],
  ['participantes', 'Números'],
  ['venta', 'Venta'],
  ['sorteo', 'Sorteo'],
  ['premio', 'Premio'],
  ['compartir', 'Publicar'],
] as const;
type Tab = (typeof TABS)[number][0];

export default function RaffleAdmin() {
  const { id = '' } = useParams();
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('datos');
  // Las pestañas visitadas siguen montadas (ocultas): nada de lo escrito o marcado se pierde al cambiar de pestaña.
  const [seen, setSeen] = useState<Set<Tab>>(() => new Set<Tab>(['datos']));
  const show = (t: Tab) => { setSeen((s) => (s.has(t) ? s : new Set(s).add(t))); setTab(t); };

  const reload = useCallback(async () => {
    try { setRaffle(await getRaffle(id)); } catch (e) { setError(errorMessage(e)); }
  }, [id]);
  useEffect(() => { void reload(); }, [reload]);
  useLeaveNotice(raffle ? leaveNotice(raffle, show, reload) : null);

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
      <PublishBanner raffle={raffle} onChanged={reload} goShare={() => show('compartir')} />
      {locked && <LockedBanner />}
      <OwnerTools raffle={raffle} onChanged={reload} />
      {!locked && raffle.status === 'draft' && <Checklist raffle={raffle} go={show} />}
      <nav className="sticky top-[61px] z-30 -mx-4 px-4 py-2 bg-noche/95 backdrop-blur grid grid-cols-6 gap-1">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => { if (k !== tab) show(k); }}
            className={`rounded-xl py-2.5 text-[11px] sm:text-sm font-semibold ${tab === k ? 'bg-granate text-white' : 'bg-white/5 text-white/60'}`}>
            {label}
          </button>
        ))}
      </nav>
      <Pane on={tab === 'datos'} seen={seen.has('datos')}><fieldset disabled={locked} className="contents"><SettingsTab raffle={raffle} onSaved={reload} /></fieldset><DangerCard raffle={raffle} onChanged={reload} /></Pane>
      <Pane on={tab === 'participantes'} seen={seen.has('participantes')}><fieldset disabled={locked} className="contents"><ParticipantsTab raffle={raffle} onChanged={reload} /></fieldset></Pane>
      <Pane on={tab === 'sorteo'} seen={seen.has('sorteo')}><DrawTab raffle={raffle} onChanged={reload} /></Pane>
      <Pane on={tab === 'venta'} seen={seen.has('venta')}><SalesTab raffle={raffle} onChanged={reload} /></Pane>
      <Pane on={tab === 'premio'} seen={seen.has('premio')}><fieldset disabled={locked} className="contents"><PrizeExtras raffle={raffle} onChanged={reload} /></fieldset><ClaimsTab raffle={raffle} onChanged={reload} /></Pane>
      <Pane on={tab === 'compartir'} seen={seen.has('compartir')}><ShareTab raffle={raffle} onChanged={reload} /></Pane>
    </main>
  );
}

/** Una pestaña: se monta la primera vez que se abre y después solo se oculta. */
function Pane({ on, seen, children }: { on: boolean; seen: boolean; children: ReactNode }) {
  if (!seen) return null;
  return <div hidden={!on} className="space-y-4">{children}</div>;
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

function leaveNotice(r: Raffle, go: (t: Tab) => void, reload: () => Promise<void>) {
  if (r.status !== 'draft' || (r.draw_date && new Date(r.draw_date) < new Date())) return null;
  const p = pending(r).filter((x) => !x.optional);
  return {
    title: '¿Qué hacemos con el sorteo?',
    text: `${r.is_published ? 'Ahora está publicado.' : 'Ahora no está publicado: queda guardado como borrador en tu panel.'}`
      + `${p.length ? `\nAún falta: ${p.map((x) => x.text.toLowerCase()).join('; ')}.` : ''}`,
    leaveLabel: r.is_published ? 'Salir y dejarlo publicado' : '📝 Dejar como borrador y salir',
    actions: [
      ...(r.is_published ? [{ label: '📝 Pasar a borrador (despublicar) y salir', run: async () => {
        await setPublication(r.id, false, r.visibility); await reload(); return true; } }] : []),
      { label: '🗑 Borrar el sorteo', variant: 'danger' as const, run: async () => {
        if (!await ask(`¿Eliminar «${r.name}»? Desaparecerá de tu lista y su enlace dejará de funcionar.`, { ok: 'Eliminar', danger: true })) return false;
        await deleteRaffle(r.id); return true; } },
    ],
    go: p.length ? { label: 'Terminarlo ahora', run: () => go(p[0].tab) } : undefined,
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
