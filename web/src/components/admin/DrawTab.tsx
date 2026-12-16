import { askText, ask } from '../../lib/dialog';
import { useEffect, useRef, useState } from 'react';
import type { Raffle, Snapshot } from '../../lib/types';
import { STATUS_LABEL } from '../../lib/types';
import {
  activeSnapshot, closeList, errorMessage, extractNext, pauseDraw, reopenList, resumeDraw, startDraw,
} from '../../lib/api';
import { usePublicState } from '../../lib/usePublicState';
import { Alert, Button, Card, Spinner } from '../ui';
import ViewerStats from './ViewerStats';

export default function DrawTab({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  return (
    <div className="space-y-4">
      {raffle.is_published && <ViewerStats raffleId={raffle.id} />}
      {raffle.status === 'drawn' || raffle.status === 'archived' ? <LiveControl raffle={raffle} onChanged={onChanged} />
        : raffle.status === 'closed' ? <Prepare raffle={raffle} onChanged={onChanged} />
        : <CloseList raffle={raffle} onChanged={onChanged} />}
    </div>
  );
}

function CloseList({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = async () => {
    if (!await ask('¿Cerrar la lista? Se sellará con una huella digital. Podrás reabrirla antes de iniciar el sorteo.')) return;
    setBusy(true); setError(null);
    try { await closeList(raffle.id); onChanged(); } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-2xl">1 · Cerrar la lista</h2>
      <p className="text-sm text-white/70">
        Cuando estén todos los números, cierra la lista. Se guarda una copia sellada con una huella SHA-256 y una
        semilla secreta: a partir de ahí nadie puede cambiar los participantes ni el resultado.
      </p>
      {raffle.draw_date && <p className="text-sm text-dorado">⏰ Si no la cierras tú, se sellará sola el {new Date(raffle.draw_date).toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'short' })} y el sorteo empezará en ese momento.</p>}
      {error && <Alert>{error}</Alert>}
      <Button big variant="gold" disabled={busy} onClick={close}>Cerrar y sellar la lista</Button>
    </Card>
  );
}

function Prepare({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  // La casilla de revisión se recuerda por sorteo y versión de la lista: no se pierde al cambiar de pestaña ni al recargar.
  const ckKey = `pbl.revisado.${raffle.id}`;
  const [checked, setCheckedRaw] = useState(() => { try { return localStorage.getItem(ckKey) === '1'; } catch { return false; } });
  const setChecked = (v: boolean) => { setCheckedRaw(v); try { if (v) localStorage.setItem(ckKey, '1'); else localStorage.removeItem(ckKey); } catch { /* sin almacenamiento */ } };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { activeSnapshot(raffle).then(setSnap).catch((e) => setError(errorMessage(e))); }, [raffle]);

  const reopen = async () => {
    const reason = await askText('Motivo de la reapertura (quedará registrado y será público):');
    if (!reason) return;
    try { await reopenList(raffle.id, reason); onChanged(); } catch (e) { setError(errorMessage(e)); }
  };
  const start = async () => {
    if (!snap) return;
    setBusy(true); setError(null);
    try { await startDraw(raffle.id, snap.sha256_hash); onChanged(); } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };

  if (!snap) return error ? <Alert>{error}</Alert> : <Spinner />;
  const rows: [string, string][] = [
    ['Sorteo', raffle.name],
    ['Premio', raffle.prize || '—'],
    ['Fecha', raffle.draw_date ? new Date(raffle.draw_date).toLocaleString('es-ES') : '—'],
    ['Participantes', snap.participant_count.toLocaleString('es-ES')],
    ['Números a extraer', String(Math.min(raffle.max_results, snap.participant_count))],
    ['Ritmo', `${raffle.delay_first_seconds} s · ${raffle.delay_top_seconds} s · ${raffle.delay_rest_seconds} s`],
    ['Lista cerrada', new Date(snap.closed_at).toLocaleString('es-ES') + ` (versión ${snap.version})`],
  ];
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <h2 className="font-display text-2xl">2 · Confirmar e iniciar</h2>
        <dl className="divide-y divide-borde text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-white/50">{k}</dt><dd className="text-right">{v}</dd></div>
          ))}
        </dl>
        <p className="text-xs text-white/40 break-all">Sello de la lista: {snap.sha256_hash}</p>
        <p className="text-sm text-emerald-300">✔ Lista cerrada y validada</p>
        <label className="flex items-start gap-3 rounded-xl bg-noche p-3 border border-borde">
          <input type="checkbox" className="mt-1 h-5 w-5" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          <span className="text-sm">He revisado los datos y son correctos. Entiendo que, al iniciar, la lista queda bloqueada definitivamente.</span>
        </label>
        {error && <Alert>{error}</Alert>}
        {raffle.draw_date && new Date(raffle.draw_date).getTime() > Date.now() + 30000 ? (
          <Countdown at={raffle.draw_date} instant={raffle.draw_style === 'instant'} />
        ) : (
          <Button big variant="gold" className="w-full text-xl" disabled={!checked || busy} onClick={start}>
            {busy ? 'Iniciando…' : '▶ INICIAR SORTEO'}
          </Button>
        )}
        <p className="text-xs text-white/50">Consejo: abre antes la pantalla pública en la tele (pestaña Compartir).</p>
      </Card>
      <Button variant="ghost" onClick={reopen}>Reabrir la lista para corregir un error</Button>
    </div>
  );
}

/** Cuenta atrás hasta el inicio automático. */
function Countdown({ at, instant }: { at: string; instant: boolean }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = Math.max(0, new Date(at).getTime() - now);
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return (
    <div className="rounded-xl bg-noche border border-dorado/50 p-3 text-center space-y-1">
      <p className="text-sm text-white/70">El sorteo empezará solo {instant ? 'y publicará el resultado al momento' : 'con la animación en directo'}:</p>
      <p className="font-display text-3xl text-dorado tabular-nums">{d > 0 && `${d} d `}{String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(sec).padStart(2, '0')}</p>
      <p className="text-xs text-white/50">{new Date(at).toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'short' })} · no hace falta que pulses nada.</p>
    </div>
  );
}

/** Control en directo: el navegador pide cada número cuando el servidor lo permite. */
function LiveControl({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const { state, offset, reload } = usePublicState(raffle.id, null, { fast: true });
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const requested = useRef<number>(0);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);

  const d = state?.draw;
  const due = d?.next_due_at ? Date.parse(d.next_due_at) - offset : null;

  // Pide el siguiente número en cuanto llega su hora (una sola vez por número)
  useEffect(() => {
    if (!d || d.status !== 'running' || !d.next_order || !due || now < due) return;
    if (requested.current === d.next_order) return;
    requested.current = d.next_order;
    extractNext(raffle.id, d.next_order)
      .then(() => reload())
      .catch((e) => { requested.current = 0; setError(errorMessage(e)); setTimeout(() => void reload(), 1500); });
  }, [d, due, now, raffle.id, reload]);

  useEffect(() => { if (d?.status === 'completed') onChanged(); }, [d?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!state || !d) return <Spinner />;
  const remaining = due ? Math.max(0, Math.ceil((due - now) / 1000)) : null;

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">
            {d.status === 'completed' ? 'Sorteo terminado' : d.status === 'paused' ? 'En pausa' : 'En directo'}
          </h2>
          <span className="text-sm text-white/60">{d.extracted_count} / {d.result_count}</span>
        </div>
        {d.status === 'running' && (
          <p className="text-lg">Número {d.next_order}: {remaining ? `en ${remaining} s` : 'extrayendo…'}</p>
        )}
        {d.status !== 'completed' && (
          <>
            <div className="flex gap-2">
              {d.status === 'running'
                ? <Button variant="ghost" onClick={() => pauseDraw(raffle.id).then(() => reload()).catch((e) => setError(errorMessage(e)))}>⏸ Pausar</Button>
                : <Button variant="gold" onClick={() => resumeDraw(raffle.id).then(() => reload()).catch((e) => setError(errorMessage(e)))}>▶ Reanudar</Button>}
            </div>
            <p className="text-xs text-white/50">
              Puedes dejar esta pantalla abierta. Si se cierra o pierdes la conexión, el servidor sigue extrayendo cada número a su hora.
            </p>
          </>
        )}
        {error && <Alert kind="warn">{error}</Alert>}
      </Card>

      <Card>
        <ol className="divide-y divide-borde">
          {state.results.map((r) => (
            <li key={r.order} className="flex items-center gap-3 py-2">
              <span className="w-8 text-white/50">{r.order}.º</span>
              <span className={`font-display text-3xl w-24 ${r.order === 1 ? 'text-dorado' : ''}`}>{r.number}</span>
              <span className="text-sm text-white/70 flex-1">{STATUS_LABEL[r.status]}</span>
              <span className="text-xs text-white/40">{new Date(r.extracted_at).toLocaleTimeString('es-ES')}</span>
            </li>
          ))}
          {state.results.length === 0 && <li className="py-2 text-white/50 text-sm">Aún no ha salido ningún número.</li>}
        </ol>
      </Card>
      <a href={`/s/${raffle.id}`} target="_blank" rel="noreferrer" className="block text-center text-dorado text-sm">Abrir la pantalla pública ↗</a>
    </div>
  );
}
