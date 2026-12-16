import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorMessage, rpc } from '../../lib/api';
import { myStaff } from '../../lib/extra';
import type { Raffle } from '../../lib/types';
import { Alert, Button, Field, Input, TextArea } from '../ui';

const days = (iv: string | null | undefined) => { const m = /(\d+)\s*day/.exec(iv ?? ''); return m ? m[1] : ''; };
const local = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/** Solo para la cuenta propietaria: modificar o borrar el sorteo en cualquier estado, con motivo y auditado. */
export default function OwnerTools({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const nav = useNavigate();
  const [owner, setOwner] = useState(false);
  useEffect(() => { myStaff().then((m) => setOwner(!!m?.owner)).catch(() => setOwner(false)); }, []);
  const init = () => ({
    name: raffle.name, prize: raffle.prize, description: raffle.description,
    prize_value: raffle.prize_value == null ? '' : String(raffle.prize_value),
    ticket_price: raffle.ticket_price == null ? '' : String(raffle.ticket_price),
    draw_date: local(raffle.draw_date), winner: days(raffle.winner_claim_period), sub: days(raffle.substitute_claim_period),
    claim_conditions: raffle.claim_conditions ?? '',
  });
  const [f, setF] = useState(init);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  useEffect(() => { setF(init()); }, [raffle]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!owner) return null;

  const set = (k: keyof ReturnType<typeof init>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const num = (s: string) => s.trim() === '' ? '' : String(Number(s.replace(',', '.')));

  const save = async () => {
    if (!reason.trim()) return setMsg({ kind: 'error', text: 'Escribe el motivo del cambio.' });
    const o = init(); const p: Record<string, unknown> = {};
    if (f.name.trim() && f.name !== o.name) p.name = f.name;
    if (f.prize !== o.prize) p.prize = f.prize;
    if (f.description !== o.description) p.description = f.description;
    if (f.prize_value !== o.prize_value) p.prize_value = num(f.prize_value);
    if (f.ticket_price !== o.ticket_price) p.ticket_price = num(f.ticket_price);
    if (f.draw_date !== o.draw_date) p.draw_date = f.draw_date ? new Date(f.draw_date).toISOString() : '';
    if (f.winner !== o.winner) p.winner_claim_period = f.winner ? `${+f.winner} days` : '';
    if (f.sub !== o.sub) p.substitute_claim_period = f.sub ? `${+f.sub} days` : '';
    if (f.claim_conditions !== o.claim_conditions) p.claim_conditions = f.claim_conditions;
    if (!Object.keys(p).length) return setMsg({ kind: 'error', text: 'No has cambiado nada.' });
    setBusy(true); setMsg(null);
    try {
      await rpc<void>('owner_update_raffle', { p_raffle_id: raffle.id, p, p_reason: reason });
      setReason(''); setMsg({ kind: 'ok', text: 'Cambios guardados como desarrollador.' }); onChanged();
    } catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); }
    setBusy(false);
  };

  const remove = async () => {
    if (!reason.trim()) return setMsg({ kind: 'error', text: 'Escribe el motivo del borrado.' });
    if (!window.confirm(`¿Borrar «${raffle.name}»? Desaparecerá para todo el mundo.`)) return;
    setBusy(true); setMsg(null);
    try { await rpc<void>('owner_delete_raffle', { p_raffle_id: raffle.id, p_reason: reason }); nav('/panel'); }
    catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); setBusy(false); }
  };

  return (
    <details className="rounded-2xl border border-amber-500/60 bg-amber-950/30 p-4">
      <summary className="cursor-pointer font-semibold text-amber-300">🛠 Herramientas del desarrollador</summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs text-white/60">Solo las ves tú. Puedes cambiar o borrar este sorteo en cualquier estado, aunque esté publicado o ya realizado.
          Los números sorteados no se tocan, para que el resultado siga pudiéndose verificar. Todo queda registrado con el motivo.</p>
        <Field label="Nombre"><Input value={f.name} onChange={set('name')} /></Field>
        <Field label="Premio"><Input value={f.prize} onChange={set('prize')} /></Field>
        <Field label="Descripción"><TextArea rows={3} value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor del premio (€)"><Input inputMode="decimal" value={f.prize_value} onChange={set('prize_value')} /></Field>
          <Field label="Precio por número (€)"><Input inputMode="decimal" value={f.ticket_price} onChange={set('ticket_price')} /></Field>
        </div>
        <Field label="Fecha y hora del sorteo"><Input type="datetime-local" value={f.draw_date} onChange={set('draw_date')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plazo del ganador (días)"><Input inputMode="numeric" value={f.winner} onChange={set('winner')} /></Field>
          <Field label="Plazo de cada suplente (días)"><Input inputMode="numeric" value={f.sub} onChange={set('sub')} /></Field>
        </div>
        <Field label="Condiciones para reclamar"><TextArea rows={3} value={f.claim_conditions} onChange={set('claim_conditions')} /></Field>
        <Field label="Motivo *"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: corregir una errata" /></Field>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy} onClick={() => void save()}>💾 Guardar como desarrollador</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void remove()} className="!text-red-400">🗑 Borrar sorteo</Button>
        </div>
      </div>
    </details>
  );
}

/** Acceso directo desde la pantalla pública (solo la cuenta propietaria). */
export function OwnerLink({ id }: { id: string }) {
  const [owner, setOwner] = useState(false);
  useEffect(() => { myStaff().then((m) => setOwner(!!m?.owner)).catch(() => setOwner(false)); }, []);
  if (!owner) return null;
  return <a href={`/panel/sorteo/${id}`} aria-label="Editar o borrar como desarrollador" title="Editar o borrar como desarrollador"
    className="fixed bottom-16 right-3 z-40 grid place-items-center rounded-full bg-amber-500/80 border border-amber-300 h-11 w-11 text-lg">🛠</a>;
}
