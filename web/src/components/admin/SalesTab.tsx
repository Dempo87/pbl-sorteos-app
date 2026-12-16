import { ask } from '../../lib/dialog';
import { useCallback, useEffect, useState } from 'react';
import type { Raffle } from '../../lib/types';
import { errorMessage } from '../../lib/api';
import {
  cancelOrder, confirmOrder, euros, fmtDate, listOrders, parseNumbers, recordExternalResult, sellTickets, updateSalesSettings,
  type Order, type OrdersData,
} from '../../lib/extra';
import { Alert, Button, Card, Field, Input, Select, TextArea, copyText } from '../ui';
import { PayMethodsEditor, checkPayMethods, hasPayment, type PayMethods } from '../PaymentMethods';

const STATUS: Record<Order['status'], [string, string]> = {
  reserved: ['Pendiente de pago', 'bg-amber-900/60 text-amber-100'],
  paid: ['Pagado', 'bg-emerald-900/60 text-emerald-100'],
  cancelled: ['Anulado', 'bg-white/10 text-white/50'],
  expired: ['Caducado', 'bg-white/10 text-white/50'],
};

export default function SalesTab({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [data, setData] = useState<OrdersData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | Order['status']>('reserved');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    try { setData(await listOrders(raffle.id)); } catch (e) { setError(errorMessage(e)); }
  }, [raffle.id]);
  useEffect(() => { void load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const act = async (f: () => Promise<unknown>) => {
    setError(null);
    try { await f(); await load(); onChanged(); } catch (e) { setError(errorMessage(e)); }
  };

  const orders = (data?.orders ?? []).filter((o) => (filter === 'all' || o.status === filter)
    && (!q || `${o.code} ${o.buyer_name} ${o.buyer_contact} ${o.numbers.join(' ')}`.toLowerCase().includes(q.toLowerCase())));
  const buyLink = `${location.origin}/s/${raffle.id}/comprar${raffle.visibility === 'private' ? `?t=${raffle.access_token}` : ''}`;

  return (
    <div className="space-y-4">
      <SalesSettings raffle={raffle} onSaved={onChanged} />
      {raffle.sales_enabled && (
        <Card className="space-y-2">
          <h2 className="font-display text-2xl">Enlace de compra</h2>
          <Input readOnly value={buyLink} onFocus={(e) => e.target.select()} />
          <div className="flex gap-2">
            <Button variant="gold" onClick={() => copyText(buyLink)}>Copiar</Button>
            <Button variant="ghost" onClick={() => navigator.share?.({ title: raffle.name, url: buyLink })}>Compartir…</Button>
          </div>
          {!raffle.is_published && <Alert kind="warn">Publica el sorteo (pestaña Compartir) para que el público pueda reservar.</Alert>}
        </Card>
      )}
      {data && (raffle.sales_enabled || data.orders.length > 0) && (
        <Card className="space-y-3">
          <h2 className="font-display text-2xl">Pedidos</h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Kpi label="Pagados" value={`${data.summary.paid_numbers} nº`} sub={euros(data.summary.collected)} />
            <Kpi label="Pendientes" value={`${data.summary.reserved_numbers} nº`} sub={euros(data.summary.pending_amount)} />
            <Kpi label="Compradores" value={String(data.summary.buyers)} sub={`${data.summary.expired_orders} caducados`} />
          </div>
          <div className="flex gap-2">
            <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="!w-auto">
              <option value="reserved">Pendientes</option><option value="paid">Pagados</option>
              <option value="expired">Caducados</option><option value="cancelled">Anulados</option><option value="all">Todos</option>
            </Select>
            <Input placeholder="Buscar código, nombre, número…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <p className="text-xs text-white/50">Busca en tu app del banco el Bizum con el concepto «PBL código» y marca el pedido como pagado.</p>
          {orders.length === 0 && <p className="text-sm text-white/50">No hay pedidos en esta vista.</p>}
          <ul className="space-y-2">
            {orders.map((o) => (
              <li key={o.id} className="rounded-xl bg-noche border border-borde p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-dorado">{o.code}</span>
                  <span className={`text-xs rounded-full px-2 py-0.5 ${STATUS[o.status][1]}`}>{STATUS[o.status][0]}</span>
                </div>
                <p className="text-sm"><b>{o.buyer_name}</b> · {o.buyer_contact}{o.channel === 'organizer' && ' · venta en mano'}</p>
                <p className="text-sm">Números: <b>{o.numbers.join(', ')}</b> · {euros(o.amount)}</p>
                <p className="text-xs text-white/50">
                  {fmtDate(o.created_at)}{o.status === 'reserved' && o.expires_at && ` · caduca ${fmtDate(o.expires_at)}`}
                  {o.paid_at && ` · pagado ${fmtDate(o.paid_at)}`}{o.note && ` · ${o.note}`}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {o.status !== 'paid' && raffle.status === 'draft' &&
                    <Button variant="gold" onClick={() => act(() => confirmOrder(o.id))}>✔ Marcar pagado</Button>}
                  {(o.status === 'reserved' || (o.status === 'paid' && raffle.status === 'draft')) &&
                    <Button variant="ghost" onClick={async () => { if (await ask('¿Anular este pedido? Los números quedarán libres.')) void act(() => cancelOrder(o.id, 'Anulado por el organizador')); }}>Anular</Button>}
                  {/^\+?\d[\d ]{8,}$/.test(o.buyer_contact) &&
                    <a className="rounded-xl px-3 py-2 bg-white/5 border border-borde text-sm" target="_blank" rel="noreferrer"
                      href={`https://wa.me/${o.buyer_contact.replace(/\D/g, '').replace(/^(\d{9})$/, '34$1')}?text=${encodeURIComponent(
                        o.status === 'paid' ? `¡Hola! Confirmado tu pago de los números ${o.numbers.join(', ')} para «${raffle.name}». Tu papeleta: ${location.origin}/s/${raffle.id}/papeleta/${o.code}`
                          : `¡Hola! Tienes reservados los números ${o.numbers.join(', ')} para «${raffle.name}». Para confirmarlos haz un Bizum de ${euros(o.amount)} al ${raffle.bizum_phone ?? ''} con el concepto PBL ${o.code}.`)}`}>WhatsApp</a>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {raffle.sales_enabled && raffle.status === 'draft' && <SellInHand raffle={raffle} onDone={() => { void load(); onChanged(); }} />}
      {raffle.draw_method === 'external' && raffle.status === 'closed' && <ExternalResult raffle={raffle} onDone={onChanged} />}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-noche border border-borde p-2">
      <div className="text-xs text-white/50">{label}</div>
      <div className="font-display text-xl">{value}</div>
      {sub && <div className="text-xs text-dorado">{sub}</div>}
    </div>
  );
}

function SalesSettings({ raffle, onSaved }: { raffle: Raffle; onSaved: () => void }) {
  const [f, setF] = useState({
    sales_enabled: !!raffle.sales_enabled, ticket_price: raffle.ticket_price?.toString() ?? '', bizum_phone: raffle.bizum_phone ?? '',
    payment_instructions: raffle.payment_instructions ?? '', reservation_hours: String(raffle.reservation_hours ?? 24),
    max_tickets_per_order: (raffle.max_tickets_per_order ?? 10) >= 100000 ? '' : String(raffle.max_tickets_per_order ?? 10), sales_terms: raffle.sales_terms ?? '',
    payment_methods: ((raffle as unknown as { payment_methods?: PayMethods }).payment_methods ?? {}) as PayMethods,
    legal_authorization: raffle.legal_authorization ?? '', draw_method: raffle.draw_method ?? 'app',
    external_source: raffle.external_source ?? '', external_unsold_rule: raffle.external_unsold_rule ?? 'void',
  });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const set = (k: keyof typeof f, v: unknown) => setF({ ...f, [k]: v });
  const locked = raffle.status !== 'draft' && raffle.status !== 'closed';
  const online = f.sales_enabled;
  const save = async () => {
    try {
      const rh = +f.reservation_hours, mx = +f.max_tickets_per_order || 0;
      if (!(+String(f.ticket_price).replace(',', '.') > 0)) throw new Error('Indica el precio por número (€).');
      if (online) {
        if (!rh || rh < 1 || rh > 336) throw new Error('La reserva debe caducar entre 1 y 336 horas.');
        if (f.bizum_phone.trim() && f.bizum_phone.replace(/\D/g, '').length < 9) throw new Error('El teléfono de Bizum debe tener 9 cifras.');
        const pe = checkPayMethods(f.payment_methods); if (pe) throw new Error(pe);
        if (!hasPayment(f.bizum_phone, f.payment_methods, f.payment_instructions)) throw new Error('Indica al menos una forma de pago: Bizum, PayPal, transferencia, tarjeta u otra.');
      }
      const p: Record<string, unknown> = { ...f, ticket_price: String(f.ticket_price).replace(',', '.'), reservation_hours: rh, max_tickets_per_order: mx };
      if (locked) { delete p.draw_method; delete p.external_unsold_rule; }
      await updateSalesSettings(raffle.id, p);
      setMsg({ kind: 'ok', text: 'Guardado.' }); onSaved();
    } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };
  return (
    <Card className="space-y-3">
      <fieldset disabled={!!raffle.draw_date && new Date(raffle.draw_date) < new Date()} className="contents">
      <h2 className="font-display text-2xl">Venta de papeletas</h2>
      <h3 className="font-semibold">¿Cómo se venden los números?</h3>
      <div className="grid gap-2">
        {([
          [false, '📄 Venta en papel', 'Los peñistas venden los talonarios y tú cargas los números vendidos en la pestaña «Números». No se vende nada en la app.'],
          [true, '📱 Venta en la app', 'El público reserva sin cuenta y paga por Bizum o transferencia; la app marca los números al confirmar el pago.'],
        ] as const).map(([k, title, text]) => (
          <button type="button" key={String(k)} onClick={() => set('sales_enabled', k)} aria-pressed={online === k}
            className={`text-left rounded-xl border p-3 ${online === k ? 'border-dorado bg-dorado/10' : 'border-borde bg-white/5'}`}>
            <b>{online === k ? '● ' : '○ '}{title}</b><span className="block text-xs text-white/60 mt-0.5">{text}</span>
          </button>))}
      </div>
      <p className="text-xs text-amber-300">Elige una sola: mezclar papel y app obliga a llevar al día lo que vende cada peñista y puede repetir un mismo número.</p>
      {online
        ? <Alert kind="info">
            El público reserva sus números aquí y te paga <b>directamente a ti</b> (Bizum, PayPal, transferencia o tarjeta): la app nunca toca el dinero.
            Una rifa con pago suele necesitar autorización de tu comunidad autónoma; la responsabilidad legal es del organizador.
          </Alert>
        : <Alert kind="info">En este sorteo no se compra en la app. La página del sorteo avisa de que los números se piden a un peñista, y solo participan los que cargues en «Números».</Alert>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio por número (€) *"><Input required type="number" min={0} step="0.5" value={f.ticket_price} onChange={(e) => set('ticket_price', e.target.value)} /></Field>
        {online && <Field label="📱 Teléfono de Bizum"><Input inputMode="tel" value={f.bizum_phone} onChange={(e) => set('bizum_phone', e.target.value)} placeholder="600 000 000" /></Field>}
        {online && <Field label="La reserva caduca en (horas)"><Input inputMode="numeric" value={f.reservation_hours} onChange={(e) => set('reservation_hours', e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="24" /></Field>}
        {online && <Field label="Máx. números por reserva" hint="Vacío o 0 = sin límite"><Input inputMode="numeric" value={f.max_tickets_per_order} onChange={(e) => set('max_tickets_per_order', e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="Sin límite" /></Field>}
      </div>
      {online && <>
        <PayMethodsEditor value={f.payment_methods} onChange={(v) => set('payment_methods', v)} />
        <Field label="Otra forma de pago u observaciones"><Input value={f.payment_instructions} onChange={(e) => set('payment_instructions', e.target.value)} placeholder="Ej.: también en efectivo en la barra del club" /></Field>
        <p className="text-[11px] text-white/45">* Obligatorio: el precio y al menos una forma de pago.</p>
      </>}
      <Field label="N.º y fecha de autorización (si la tiene)"
        hint="Las rifas con dinero suelen necesitar permiso de juego de tu comunidad autónoma (o del organismo de tu país). Si te lo han dado, escribe aquí el número de expediente y la fecha de la resolución, p. ej. «Exp. RJ-123/2026, 12/11/2026». Aparece en la papeleta y en el acta.">
        <Input value={f.legal_authorization} onChange={(e) => set('legal_authorization', e.target.value)} placeholder="Exp. RJ-123/2026, 12/11/2026" /></Field>
      <Field label="Bases de la rifa" hint={online ? 'Se muestran al comprador y en la papeleta.' : 'Se muestran en la página del sorteo.'}><TextArea rows={4} value={f.sales_terms} onChange={(e) => set('sales_terms', e.target.value)} /></Field>
      <h3 className="font-semibold pt-2">Cómo se decide el ganador</h3>
      <Select disabled={locked} value={f.draw_method} onChange={(e) => set('draw_method', e.target.value)}>
        <option value="app">Sorteo en directo con la app (verificable)</option>
        <option value="external">Según la Lotería Nacional / ONCE (últimas cifras)</option>
      </Select>
      {f.draw_method === 'external' && (
        <>
          <Field label="Sorteo oficial de referencia"><Input disabled={locked} value={f.external_source} onChange={(e) => set('external_source', e.target.value)} placeholder="Cupón de la ONCE del viernes 18/12/2026" /></Field>
          <Field label="Si el número premiado no se ha vendido">
            <Select disabled={locked} value={f.external_unsold_rule} onChange={(e) => set('external_unsold_rule', e.target.value)}>
              <option value="void">El premio queda desierto</option>
              <option value="next_sold">Gana el siguiente número vendido</option>
            </Select>
          </Field>
          <p className="text-xs text-white/50">Gana el número que coincide con las últimas {String(raffle.number_max).length} cifras del número oficial. Cierra la lista antes del sorteo oficial: la hora del cierre queda registrada.</p>
        </>
      )}
      <Button onClick={save}>Guardar</Button>
      </fieldset>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </Card>
  );
}

function SellInHand({ raffle, onDone }: { raffle: Raffle; onDone: () => void }) {
  const [nums, setNums] = useState(''); const [name, setName] = useState(''); const [contact, setContact] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const sell = async () => {
    const n = parseNumbers(nums);
    if (!n.length) return setMsg({ kind: 'error', text: 'Escribe los números (p. ej. 5, 8, 10-12).' });
    try { const r = await sellTickets(raffle.id, n, name, contact); setMsg({ kind: 'ok', text: `Vendido. Papeleta ${r.code}.` }); setNums(''); setName(''); setContact(''); onDone(); }
    catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-2xl">Venta en mano</h2>
      <p className="text-sm text-white/60">Para lo que vendes en persona: queda pagado y con su papeleta.</p>
      <Field label="Números"><Input value={nums} onChange={(e) => setNums(e.target.value)} placeholder="5, 8, 10-12" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nombre"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Teléfono"><Input value={contact} onChange={(e) => setContact(e.target.value)} /></Field>
      </div>
      <Button onClick={sell}>Registrar venta</Button>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </Card>
  );
}

function ExternalResult({ raffle, onDone }: { raffle: Raffle; onDone: () => void }) {
  const [num, setNum] = useState(''); const [url, setUrl] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const save = async () => {
    if (!await ask(`¿Confirmas que el número oficial es ${num}? No se puede cambiar.`)) return;
    try {
      const r = await recordExternalResult(raffle.id, num, url || null);
      setMsg({ kind: 'ok', text: r.void ? `Sale el ${r.matched_number}, que no se vendió: premio desierto.` : `Sale el ${r.matched_number}. Ganador: número ${r.winning_number}.` });
      onDone();
    } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-2xl">Resultado oficial</h2>
      <p className="text-sm text-white/60">{raffle.external_source || 'Sorteo oficial'}: introduce el número premiado tal como se publica.</p>
      <Field label="Número premiado"><Input inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value)} placeholder="45007" /></Field>
      <Field label="Enlace al resultado oficial (opcional)"><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></Field>
      <Button variant="gold" onClick={save} disabled={!num}>Publicar resultado</Button>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </Card>
  );
}
