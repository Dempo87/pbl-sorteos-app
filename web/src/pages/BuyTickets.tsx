import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../lib/api';
import { euros, fmtDate, raffleExtras, reserveTickets, salesBoard, type RaffleExtras, type Reservation, type SalesBoard } from '../lib/extra';
import RaffleInfo from '../components/RaffleInfo';
import { Alert, Button, Card, Field, Input, Spinner } from '../components/ui';
import { PayMethodsView } from '../components/PaymentMethods';

export default function BuyTickets() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('t');
  const [board, setBoard] = useState<SalesBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const ls = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
  const [name, setName] = useState(ls('bombo.name'));
  const [contact, setContact] = useState(ls('bombo.contact'));
  const [remember, setRemember] = useState(!!ls('bombo.name'));
  const [rFrom, setRFrom] = useState(''); const [rTo, setRTo] = useState(''); const [rMsg, setRMsg] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Reservation | null>(null);
  const [jump, setJump] = useState('');
  const [page, setPage] = useState(0);
  const [extras, setExtras] = useState<RaffleExtras | null>(null);
  useEffect(() => { raffleExtras(id, token).then(setExtras).catch(() => {}); }, [id, token]);

  const load = async () => { try { setBoard(await salesBoard(id, token)); } catch (e) { setError(errorMessage(e)); } };
  useEffect(() => { void load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [id]);

  const taken = useMemo(() => new Set([...(board?.sold ?? []), ...(board?.reserved ?? [])]), [board]);
  if (error && !board) return <main className="p-6"><Alert>{/no disponible/.test(error) ? 'Este sorteo no está disponible.' : error}</Alert></main>;
  if (!board) return <Spinner />;
  const PAGE = 200;
  const total = board.number_max - board.number_min + 1;
  const pages = Math.ceil(total / PAGE);
  const from = board.number_min + page * PAGE;
  const nums = Array.from({ length: Math.min(PAGE, board.number_max - from + 1) }, (_, i) => from + i);
  const free = total - taken.size;

  const toggle = (n: number) => {
    if (taken.has(n)) return;
    setPicked((p) => p.includes(n) ? p.filter((x) => x !== n) : p.length >= board.max_per_order ? p : [...p, n].sort((a, b) => a - b));
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      try {
        if (remember) { localStorage.setItem('bombo.name', name); localStorage.setItem('bombo.contact', contact); }
        else { localStorage.removeItem('bombo.name'); localStorage.removeItem('bombo.contact'); }
      } catch { /* sin almacenamiento */ }
      const r = await reserveTickets(id, token, picked, name, contact);
      try {
        const mine = JSON.parse(localStorage.getItem('bombo.tickets') ?? '[]');
        localStorage.setItem('bombo.tickets', JSON.stringify([{ raffle: id, code: r.code }, ...mine].slice(0, 50)));
      } catch { /* sin almacenamiento */ }
      setRes(r); setPicked([]); void load();
    } catch (err) { setError(errorMessage(err)); void load(); } finally { setBusy(false); }
  };

  if (res) return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <Card className="space-y-3 text-center">
        <p className="text-5xl">🎟️</p>
        <h1 className="font-display text-3xl">¡Reservado!</h1>
        <p>Números <b className="text-dorado">{res.numbers.join(', ')}</b></p>
        <PayMethodsView bizum={res.bizum_phone} methods={board.payment_methods ?? null} other={board.payment_instructions} amount={res.amount} concept={`PBL ${res.code}`} />
        <Alert kind="warn">Si no se confirma el pago antes del {fmtDate(res.expires_at)}, los números quedarán libres.</Alert>
        <p className="text-sm">Tu código de papeleta: <b className="font-mono text-xl text-dorado">{res.code}</b></p>
        <Link to={`/s/${id}/papeleta/${res.code}`} className="block rounded-xl bg-granate py-3 font-semibold">Ver mi papeleta</Link>
        <p className="text-xs text-white/50">Guarda el código: sirve para comprobar si has ganado.</p>
      </Card>
    </main>
  );

  return (
    <main className="mx-auto max-w-2xl p-4 space-y-4 pb-40">
      <h1 className="font-display text-3xl">Elige tus números</h1>
      {!board.open && <Alert kind="warn">La venta está cerrada.</Alert>}
      <p className="text-sm text-white/70">{board.price != null && <>Cada número: <b>{euros(board.price)}</b> · </>}{free} libres de {total} · {board.max_per_order >= 100000 ? 'sin límite por reserva' : `máximo ${board.max_per_order} por reserva`}</p>
      {board.draw_method === 'external' && <Alert kind="info">El ganador se decide con {board.external_source || 'el sorteo oficial de la Lotería Nacional / ONCE'}.</Alert>}
      {board.legal_authorization && <p className="text-xs text-white/50">Autorización: {board.legal_authorization}</p>}
      {extras && <RaffleInfo extras={extras} />}
      <div className="flex gap-2 items-end">
        <Field label="Buscar un número"><Input inputMode="numeric" value={jump} onChange={(e) => setJump(e.target.value)} /></Field>
        <Button variant="ghost" onClick={() => { const n = +jump; if (n >= board.number_min && n <= board.number_max) { setPage(Math.floor((n - board.number_min) / PAGE)); toggle(n); } }}>Elegir</Button>
        <Button variant="ghost" onClick={() => {
          const freeNums = Array.from({ length: total }, (_, i) => board.number_min + i).filter((n) => !taken.has(n) && !picked.includes(n));
          if (freeNums.length) toggle(freeNums[Math.floor(Math.random() * freeNums.length)]);
        }}>🎲 Al azar</Button>
      </div>
      <div className="rounded-xl bg-panel border border-borde p-3 space-y-2">
        <p className="text-sm font-semibold">🔢 Elegir un rango</p>
        <div className="flex gap-2 items-center">
          <Input inputMode="numeric" placeholder="Desde" value={rFrom} onChange={(e) => setRFrom(e.target.value.replace(/\D/g, ''))} />
          <span className="text-white/50">a</span>
          <Input inputMode="numeric" placeholder="Hasta" value={rTo} onChange={(e) => setRTo(e.target.value.replace(/\D/g, ''))} />
          <Button variant="ghost" onClick={() => {
            const a = Math.max(board.number_min, Math.min(+rFrom, +rTo)), b = Math.min(board.number_max, Math.max(+rFrom, +rTo));
            if (!rFrom || !rTo || a > b) { setRMsg(`Indica dos números entre ${board.number_min} y ${board.number_max}.`); return; }
            const add = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((n) => !taken.has(n) && !picked.includes(n));
            const room = board.max_per_order - picked.length;
            const take = add.slice(0, Math.max(0, room));
            setPicked([...picked, ...take].sort((x, y) => x - y));
            setRMsg(add.length === 0 ? 'En ese rango no queda ninguno libre.'
              : take.length < add.length ? `Añadidos ${take.length}: has llegado al máximo de ${board.max_per_order} por reserva.`
              : `Añadidos ${take.length} números libres${b - a + 1 > add.length ? ` (${b - a + 1 - add.length} ya estaban cogidos)` : ''}.`);
          }}>Añadir</Button>
        </div>
        {rMsg && <p className="text-xs text-white/60">{rMsg}</p>}
        {picked.length > 0 && <button className="text-xs underline text-white/50" onClick={() => { setPicked([]); setRMsg(null); }}>Quitar todos los elegidos ({picked.length})</button>}
      </div>
      {pages > 1 && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {Array.from({ length: pages }, (_, p) => (
            <button key={p} onClick={() => setPage(p)} className={`shrink-0 rounded-lg px-3 py-1.5 text-xs ${p === page ? 'bg-granate' : 'bg-white/5'}`}>
              {board.number_min + p * PAGE}–{Math.min(board.number_max, board.number_min + p * PAGE + PAGE - 1)}
            </button>))}
        </div>
      )}
      <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
        {nums.map((n) => {
          const sold = board.sold.includes(n), res = board.reserved.includes(n), mine = picked.includes(n);
          return (
            <button key={n} disabled={!board.open || sold || res} onClick={() => toggle(n)}
              className={`rounded-lg py-2 text-sm font-semibold ${mine ? 'bg-dorado text-noche' : sold ? 'bg-white/5 text-white/20 line-through' : res ? 'bg-amber-900/40 text-white/30' : 'bg-panel border border-borde'}`}>
              {n}
            </button>);
        })}
      </div>
      <p className="text-xs text-white/50">Tachado: vendido · Ámbar: reservado por otra persona</p>
      {board.sales_terms && <details className="text-sm"><summary className="cursor-pointer text-white/70">Bases de la rifa</summary><p className="whitespace-pre-wrap mt-2 text-white/70">{board.sales_terms}</p></details>}
      {picked.length > 0 && board.open && (
        <form onSubmit={submit} className="fixed bottom-0 inset-x-0 z-40 bg-noche/95 backdrop-blur border-t border-borde p-3 space-y-2">
          <div className="mx-auto max-w-2xl space-y-2">
            <p className="text-sm max-h-16 overflow-y-auto">Elegidos ({picked.length}): <b className="text-dorado">{picked.join(', ')}</b>{board.price != null && <> · Total <b>{euros(board.price * picked.length)}</b></>}</p>
            <div className="grid grid-cols-2 gap-2">
              <Input required minLength={2} placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} />
              <Input required minLength={5} placeholder="Teléfono o correo" value={contact} onChange={(e) => setContact(e.target.value)} />
            </div>
            <label className="flex gap-2 text-xs text-white/70"><input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              Soy mayor de edad y acepto las bases. Mis datos solo los ve el organizador para gestionar la compra (<a href="/privacidad" target="_blank" className="underline">privacidad</a>).</label>
            <label className="flex gap-2 text-xs text-white/70"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Guardar mis datos en este móvil para las próximas compras</label>
            {error && <Alert>{error}</Alert>}
            <Button type="submit" variant="gold" className="w-full" disabled={busy}>{busy ? 'Reservando…' : 'Reservar'}</Button>
          </div>
        </form>
      )}
    </main>
  );
}
