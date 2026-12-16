import { euros, sponsorsOf, type RaffleExtras } from '../lib/extra';
import { jurisdictionByCode } from '../lib/jurisdictions';

/** Ficha completa del sorteo para el comprador: premios, reglas, venta, plazos, lugar y marco legal. */
export default function RaffleInfo({ extras }: { extras: RaffleExtras }) {
  const i = extras.info; if (!i) return null;
  const o = extras.organization; const j = jurisdictionByCode(i.jurisdiction);
  const row = (k: string, v: React.ReactNode) => v == null || v === '' ? null : (
    <div className="flex gap-3 py-1.5 border-b border-white/5 last:border-0"><dt className="w-36 shrink-0 text-white/50">{k}</dt><dd className="flex-1 min-w-0">{v}</dd></div>);
  const prizes = extras.prizes_mode === 'ranked' ? extras.prize_items : [{ title: i.prize, value: i.prize_value }, ...extras.prize_items];
  return (
    <details className="w-full max-w-lg rounded-2xl bg-panel/80 border border-borde text-left text-sm">
      <summary className="cursor-pointer list-none px-4 py-3 font-semibold flex justify-between">ℹ️ Toda la información y bases <span className="text-white/40">▾</span></summary>
      <dl className="px-4 pb-4 seleccionable">
        {row('Organiza', <>{o.name}{o.city || o.province ? ` · ${[o.city, o.province].filter(Boolean).join(', ')}` : ''}{o.contact ? <span className="block text-white/60">{o.contact}</span> : null}</>)}
        {row('Descripción', i.description && <span className="whitespace-pre-wrap">{i.description}</span>)}
        {row(extras.prizes_mode === 'ranked' ? 'Premios por puesto' : 'Premios (lote)', <ol className="list-decimal pl-4">{prizes.filter((p) => p.title).map((p, k) => <li key={k}>{p.title}{p.value != null ? ` · ${euros(p.value)}` : ''}</li>)}</ol>)}
        {row('Fecha del sorteo', i.draw_date && new Date(i.draw_date).toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'short' }))}
        {row('Cómo se decide', i.draw_method === 'external' ? `Según ${i.external_source || 'el sorteo oficial (Lotería Nacional / ONCE)'}${i.external_unsold_rule === 'next_sold' ? '; si el número no se vendió, gana el siguiente vendido' : '; si el número no se vendió, queda desierto'}` : 'Sorteo en directo con la app, verificable por cualquiera')}
        {row('Números', `Del ${i.number_min} al ${i.number_max} · se extraen ${i.max_results} (${i.max_results > 1 ? `ganador${extras.prizes_mode === 'ranked' ? 'es' : ''} y suplentes` : 'solo ganador'})`)}
        {row('Precio', i.sales_enabled && i.ticket_price != null ? `${euros(i.ticket_price)} por número` : null)}
        {row('Reservas', i.sales_enabled ? `Caducan a las ${i.reservation_hours ?? 24} h si no se pagan · máximo ${i.max_tickets_per_order ?? 10} números por reserva` : null)}
        {row('Otras formas de pago', i.payment_instructions)}
        {row('Plazo del ganador', i.winner_claim_days ? `${i.winner_claim_days} días desde el sorteo` : null)}
        {row('Plazo de suplentes', i.substitute_claim_days ? `${i.substitute_claim_days} días cada uno` : null)}
        {row('Si nadie reclama', i.after_expiry === 'prize_void' ? 'El premio queda extinguido' : 'Pasa al siguiente suplente')}
        {row('Entrega del premio', i.delivery_commitment_at ? `Comprometida antes del ${new Date(i.delivery_commitment_at).toLocaleDateString('es-ES')}` : null)}
        {row('Condiciones', i.claim_conditions && <span className="whitespace-pre-wrap">{i.claim_conditions}</span>)}
        {row('Bases de la rifa', i.sales_terms && <span className="whitespace-pre-wrap">{i.sales_terms}</span>)}
        {row('Marco legal', j ? `${j.name} · ${j.authority}` : null)}
        {row('Autorización', i.legal_authorization)}
        {row('Patrocina', sponsorsOf(i.sponsor).length ? <>{sponsorsOf(i.sponsor).map((s, k) => <span key={k}>{k > 0 && ', '}{s.url ? <a href={s.url.startsWith('http') ? s.url : `https://${s.url}`} target="_blank" rel="noreferrer" className="underline text-dorado">{s.name}</a> : s.name}</span>)}</> : null)}
        {row('Publicado', i.published_at && new Date(i.published_at).toLocaleDateString('es-ES'))}
      </dl>
    </details>
  );
}
