import { askText, ask } from '../../lib/dialog';
import { useCallback, useEffect, useState } from 'react';
import type { ClaimsDetail, ClaimRow, Raffle } from '../../lib/types';
import { STATUS_LABEL } from '../../lib/types';
import { claimAction, errorMessage, getClaims, type ClaimActionKind } from '../../lib/api';
import { Alert, Button, Card, Spinner } from '../ui';

const fmt = (s: string | null) => (s ? new Date(s).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function remaining(deadline: string | null): { text: string; overdue: boolean } | null {
  if (!deadline) return null;
  const ms = Date.parse(deadline) - Date.now();
  const d = Math.floor(Math.abs(ms) / 86400000);
  const h = Math.floor((Math.abs(ms) % 86400000) / 3600000);
  const t = d > 0 ? `${d} d ${h} h` : `${h} h`;
  return ms < 0 ? { text: `vencido hace ${t}`, overdue: true } : { text: `quedan ${t}`, overdue: false };
}

const STATUS_STYLE: Record<string, string> = {
  provisional_winner: 'bg-dorado/20 text-dorado', confirmed_winner: 'bg-dorado/30 text-dorado-claro',
  claimed: 'bg-emerald-800/60 text-emerald-200', substitute: 'bg-white/10 text-white/70',
  expired: 'bg-red-900/50 text-red-200', disqualified: 'bg-red-900/50 text-red-200', no_right: 'bg-white/5 text-white/40',
};

export default function ClaimsTab({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [c, setC] = useState<ClaimsDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => getClaims(raffle.id).then(setC).catch((e) => setError(errorMessage(e))), [raffle.id]);
  useEffect(() => { void load(); }, [load]);

  if (raffle.status !== 'drawn' && raffle.status !== 'archived') {
    return <Card><p className="text-white/70">La gestión del premio estará disponible cuando termine el sorteo.</p></Card>;
  }
  if (!c) return error ? <Alert>{error}</Alert> : <Spinner />;
  if (!c.summary) return <Card><p className="text-white/70">El sorteo aún no ha terminado.</p></Card>;

  const act = async (row: ClaimRow, action: ClaimActionKind, ask?: string, required = false) => {
    let note: string | null = null;
    if (ask) {
      note = await askText(ask);
      if (note === null || (required && !note.trim())) return;
    }
    setBusy(true); setError(null);
    try { await claimAction(raffle.id, row.order, action, note); await load(); onChanged(); }
    catch (e) { setError(errorMessage(e)); }
    setBusy(false);
  };

  const s = c.summary;
  const ranked = s.prizes_mode === 'ranked';
  const holders = c.results.filter((r) => r.status === 'provisional_winner' || r.status === 'confirmed_winner');
  const prizeOf = (r: ClaimRow) => s.prizes?.find((p) => p.holder?.order === r.order);

  return (
    <div className="space-y-4">
      {/* Estado general */}
      {ranked && s.prizes && (
        <Card className="space-y-1">
          <h2 className="font-display text-xl">Premios</h2>
          {s.prizes.map((p) => (
            <p key={p.index} className="text-sm"><b>{p.index}.º {p.title}</b>: {p.holder ? <>número {p.holder.number} · {STATUS_LABEL[p.holder.status]}</> : <span className="text-red-300">desierto</span>}</p>))}
        </Card>
      )}
      {s.outcome === 'claimed' && (
        <Card className="border-emerald-700"><p className="font-display text-2xl text-emerald-300">🏆 {ranked ? 'Reclamación cerrada' : 'Premio entregado'}</p>
          <p className="text-sm text-white/70">{ranked ? 'Todos los premios están resueltos.' : <>Al número <b>{s.claimed_number}</b>. La reclamación está cerrada.</>}</p></Card>
      )}
      {s.outcome === 'void' && (
        <Card className="border-red-800"><p className="font-display text-2xl text-red-300">Premio desierto</p>
          <p className="text-sm text-white/70">Nadie lo reclamó a tiempo{c.after_expiry === 'prize_void' ? ' y las reglas indican que el premio se extingue' : ' y no quedan suplentes'}.</p></Card>
      )}
      {s.outcome === 'pending' && holders.map((current) => { const rem = remaining(current.deadline); const pz = prizeOf(current); return (
        <Card key={current.order} className={rem?.overdue ? 'border-red-700' : 'border-dorado/60'}>
          <p className="text-sm text-white/60">Tiene el turno</p>
          <p className="font-display text-5xl text-dorado">{current.number}</p>
          <p className="text-sm">{ranked && pz ? <><b>{pz.index}.º premio: {pz.title}</b> · </> : null}{current.order <= (ranked ? (s.prizes?.length ?? 1) : 1) ? `${current.order}.er número extraído` : `Suplente ${current.order - (ranked ? (s.prizes?.length ?? 1) : 1)}`} · {STATUS_LABEL[current.status]}</p>
          <p className={`mt-2 text-sm ${rem?.overdue ? 'text-red-300 font-semibold' : 'text-white/70'}`}>
            {current.deadline ? <>Plazo hasta el <b>{fmt(current.deadline)}</b> ({rem?.text})</> : 'Sin plazo configurado (ponlo en Datos → Reglas)'}
          </p>
          {rem?.overdue && (
            <Alert kind="warn">
              El plazo ha vencido. {c.after_expiry === 'prize_void'
                ? 'Según las reglas, si lo confirmas el premio queda desierto.'
                : 'Si lo confirmas, el turno pasa al siguiente suplente.'}
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-2 mt-3">
            {current.status === 'provisional_winner' && (
              <Button variant="ghost" disabled={busy} onClick={() => act(current, 'confirm', 'Nota opcional (p. ej. «boleto físico comprobado»):')}>✔ Boleto comprobado</Button>
            )}
            <Button variant="gold" disabled={busy} onClick={async () => await ask(`¿Confirmas que el número ${current.number} ha recogido el premio?${ranked ? '' : ' Esto cierra la reclamación.'}`)
              && act(current, 'claim', 'Nota opcional (dónde, quién lo recogió…):')}>🏆 Premio entregado</Button>
            <Button variant="ghost" disabled={busy || !rem?.overdue} onClick={async () => await ask('¿Dar el plazo por vencido?') && act(current, 'expire')}>⏱ Plazo vencido</Button>
            <Button variant="danger" disabled={busy} onClick={() => act(current, 'disqualify', 'Motivo de la descalificación (obligatorio):', true)}>✖ Descalificar</Button>
          </div>
        </Card>
      ); })}
      {error && <Alert>{error}</Alert>}

      {/* Lista de números premiados */}
      <Card>
        <h2 className="font-display text-xl mb-2">Orden de reclamación</h2>
        <ol className="divide-y divide-borde">
          {c.results.map((r) => (
            <li key={r.order} className="py-2.5 space-y-1">
              <div className="flex items-center gap-3">
                <span className="w-8 text-white/50">{r.order}.º</span>
                <span className="font-display text-2xl w-16">{r.number}</span>
                <span className={`text-xs rounded-full px-2 py-0.5 ${STATUS_STYLE[r.status] ?? ''}`}>{STATUS_LABEL[r.status]}</span>
                <button className="ml-auto text-xs text-white/50 underline" onClick={() => act(r, 'note', `Nota para el número ${r.number}:`, true)}>+ nota</button>
              </div>
              <p className="text-xs text-white/40 pl-11">
                Extraído {fmt(r.extracted_at)}
                {r.turn_started_at && ` · turno desde ${fmt(r.turn_started_at)}`}
                {r.deadline && ` · plazo ${fmt(r.deadline)}`}
                {r.resolved_at && ` · resuelto ${fmt(r.resolved_at)}`}
              </p>
              {r.notes && <p className="text-xs text-white/70 whitespace-pre-line pl-11">{r.notes}</p>}
            </li>
          ))}
        </ol>
      </Card>
      <p className="text-xs text-white/40">
        Plazos: ganador {c.winner_claim_period ?? 'sin definir'}, cada suplente {c.substitute_claim_period ?? 'sin definir'}.
        El ganador debe presentar el boleto físico. Todos los cambios quedan en el historial de auditoría.
      </p>
    </div>
  );
}
