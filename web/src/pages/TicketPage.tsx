import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage } from '../lib/api';
import { confirmPrize, euros, fmtDate, getTicket, ticketPrizes, type TicketInfo } from '../lib/extra';
import { Alert, Button, Card, Field, Input, Spinner } from '../components/ui';
import QrCode from '../components/QrCode';
import { PayMethodsView } from '../components/PaymentMethods';

const STATUS: Record<TicketInfo['status'], string> = {
  reserved: '⏳ Pendiente de pago', paid: '✅ Pagada', cancelled: '✖ Anulada', expired: '⌛ Caducada (sin pago)',
};

/** Papeleta y «¿He ganado?» */
export default function TicketPage() {
  const { id = '', code } = useParams();
  const nav = useNavigate();
  const [t, setT] = useState<TicketInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [prizes, setPrizes] = useState<Awaited<ReturnType<typeof ticketPrizes>>>(null);
  useEffect(() => { if (code) ticketPrizes(id, code).then(setPrizes).catch(() => {}); }, [id, code]);

  useEffect(() => {
    if (!code) return;
    setT(null); setError(null);
    getTicket(id, code).then(setT).catch((e) => setError(errorMessage(e)));
  }, [id, code]);

  if (!code) {
    const mine: { raffle: string; code: string }[] = JSON.parse(localStorage.getItem('bombo.tickets') ?? '[]').filter((x: { raffle: string }) => x.raffle === id);
    const go = (e: FormEvent) => { e.preventDefault(); nav(`/s/${id}/papeleta/${input.trim().toUpperCase()}`); };
    return (
      <main className="mx-auto max-w-md p-4 space-y-4">
        <Card className="space-y-3">
          <h1 className="font-display text-3xl">¿He ganado?</h1>
          <div className="rounded-xl bg-white/5 border border-borde p-3 text-sm text-white/75 space-y-1">
            <p>Escribe el <b>código de tu papeleta</b>: son 6 letras y números (p. ej. <span className="font-mono text-dorado">K7M2QX</span>).</p>
            <p>Lo ves en tu papeleta digital, justo debajo de tus números, y te llegó al reservar. Si reservaste en este móvil, abajo salen tus papeletas guardadas.</p>
            <p className="text-white/50">Si compraste en papel, pregunta a la peña por el resultado o mira la pantalla del sorteo: el código solo existe en las papeletas reservadas por la app.</p>
          </div>
          <form onSubmit={go} className="space-y-3">
            <Field label="Código de tu papeleta"><Input required value={input} onChange={(e) => setInput(e.target.value)} placeholder="ABC234" className="font-mono uppercase" /></Field>
            <Button type="submit" className="w-full">Comprobar</Button>
          </form>
          {mine.length > 0 && <div className="space-y-1"><p className="text-sm text-white/60">Papeletas guardadas en este móvil:</p>
            {mine.map((m) => <Link key={m.code} to={`/s/${id}/papeleta/${m.code}`} className="block font-mono text-dorado">{m.code}</Link>)}</div>}
        </Card>
      </main>
    );
  }
  if (error) return <main className="mx-auto max-w-md p-4 space-y-3"><Alert>{error}</Alert><Link to={`/s/${id}/papeleta`} className="text-dorado">Probar otro código</Link></main>;
  if (!t) return <Spinner />;
  const r = t.raffle;
  const won = (prizes ?? []).filter((x) => x.prize_index != null && x.status !== 'expired' && x.status !== 'disqualified');
  const winner = won[0] ?? (prizes ? undefined : t.results.find((x) => x.order === 1));
  const subs = t.results.filter((x) => x.status === 'substitute');

  return (
    <main className="mx-auto max-w-md p-4 space-y-4 print:p-0">
      {t.status === 'paid' && t.draw_done && (
        winner ? <div className="rounded-2xl bg-dorado text-noche p-4 text-center"><p className="text-4xl">🏆</p><p className="font-display text-3xl">¡Te ha tocado!</p>
          <p>Tu número {winner.number} {'prize' in winner && winner.prize ? <>gana: <b>{winner.prize}</b>.</> : 'es el ganador.'} {r.claim_conditions}</p></div>
        : subs.length ? <div className="rounded-2xl bg-white/10 p-4 text-center"><p className="font-display text-2xl">⭐ Eres suplente</p>
          <p className="text-sm">Número {subs.map((s) => s.number).join(', ')}. Te avisaremos si te llega el turno.</p></div>
        : <Alert kind="info">Esta vez no ha habido suerte. ¡Gracias por participar!</Alert>
      )}
      <Card className="space-y-3 border-dorado/50 print:border-black print:text-black print:bg-white">
        <div className="flex justify-between items-start">
          <div><p className="text-xs uppercase tracking-widest text-dorado">{r.organization_name}</p><h1 className="font-display text-2xl">{r.name}</h1></div>
          <span className="text-xs rounded-full bg-white/10 px-2 py-1">{STATUS[t.status]}</span>
        </div>
        <div className="flex items-center gap-4 py-2">
          <div className="flex-1 text-center">
            <p className="text-xs text-white/50">Números</p>
            <p className="font-display text-5xl text-dorado tracking-wide">{t.numbers.join(' · ')}</p>
          </div>
          <QrCode text={`${location.origin}/s/${id}/papeleta/${t.code}`} size={104} />
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <dt className="text-white/50">Código</dt><dd className="font-mono font-bold">{t.code}</dd>
          <dt className="text-white/50">A nombre de</dt><dd>{t.buyer_name}</dd>
          <dt className="text-white/50">Premio</dt><dd>{r.prize}{r.prize_value != null && ` (${euros(r.prize_value)})`}</dd>
          <dt className="text-white/50">Importe</dt><dd>{euros(t.amount)}</dd>
          <dt className="text-white/50">Sorteo</dt><dd>{r.draw_method === 'external' ? r.external_source || 'Lotería oficial' : fmtDate(r.draw_date)}</dd>
          <dt className="text-white/50">Números en juego</dt><dd>{r.number_min}–{r.number_max}</dd>
          {r.winner_claim_period && <><dt className="text-white/50">Plazo para reclamar</dt><dd>{r.winner_claim_period.replace('mons', 'meses').replace('mon', 'mes').replace('days', 'días').replace('year', 'año')}</dd></>}
          {r.legal_authorization && <><dt className="text-white/50">Autorización</dt><dd>{r.legal_authorization}</dd></>}
          {t.paid_at && <><dt className="text-white/50">Pagada</dt><dd>{fmtDate(t.paid_at)}</dd></>}
        </dl>
        {t.status === 'reserved' && <>
          <Alert kind="warn">Pendiente de pago: confírmalo antes del {fmtDate(t.expires_at)} o los números quedarán libres.</Alert>
          <PayMethodsView bizum={r.bizum_phone} methods={r.payment_methods ?? null} other={r.payment_instructions ?? ''} amount={t.amount} concept={`PBL ${t.code}`} />
        </>}
        {r.sales_terms && <details className="text-xs text-white/60"><summary>Bases</summary><p className="whitespace-pre-wrap">{r.sales_terms}</p></details>}
        <p className="text-[10px] text-white/40">Rifa organizada por {r.organization_name}, único responsable del premio. Comprobable en {location.host}.</p>
      </Card>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="ghost" onClick={() => window.print()}>Imprimir / PDF</Button>
        <Button variant="ghost" onClick={() => navigator.share?.({ title: r.name, url: location.href })}>Compartir</Button>
      </div>
      {won.length > 0 && t.status === 'paid' && <PrizeConfirm raffleId={id} code={t.code} />}
    </main>
  );
}

function PrizeConfirm({ raffleId, code }: { raffleId: string; code: string }) {
  const [step, setStep] = useState<'ask' | 'no' | 'done'>('ask');
  const [comment, setComment] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const send = async (received: boolean) => {
    try { await confirmPrize(raffleId, code, received, comment); setStep('done'); } catch (e) { setErr(errorMessage(e)); }
  };
  return (
    <Card className="space-y-2 print:hidden">
      <h2 className="font-display text-xl">¿Has recibido tu premio?</h2>
      {step === 'done' ? <p className="text-sm text-white/70">¡Gracias! Tu respuesta ayuda a que los demás sepan qué organizadores cumplen.</p>
        : step === 'ask' ? <>
          <p className="text-sm text-white/60">Confírmalo cuando lo tengas. Si el organizador no te lo entrega en el plazo de las bases, avísanos.</p>
          <div className="flex gap-2"><Button variant="gold" onClick={() => send(true)}>🤝 Sí, lo he recibido</Button>
            <Button variant="ghost" onClick={() => setStep('no')}>Todavía no / no me lo dan</Button></div>
        </> : <>
          <textarea className="w-full rounded-xl bg-noche border border-borde p-3 text-sm" rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="Cuéntanos qué ha pasado (cuándo lo reclamaste, qué te dijeron…)" />
          <div className="flex gap-2"><Button variant="danger" onClick={() => send(false)}>Avisar de que no lo he recibido</Button>
            <Button variant="ghost" onClick={() => setStep('ask')}>Volver</Button></div>
        </>}
      {err && <Alert>{err}</Alert>}
    </Card>
  );
}
