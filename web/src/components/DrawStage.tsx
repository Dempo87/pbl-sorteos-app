import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { PublicState, PublicResult } from '../lib/types';
import { STATUS_LABEL } from '../lib/types';
import { OrgLogo } from './ui';
import { embedUrl } from '../lib/stream';
import * as sound from '../lib/sound';

interface Props {
  state: PublicState;
  /** Diferencia (ms) entre el reloj del servidor y el local. */
  serverOffset: number;
  logoUrl: string | null;
  prizeImageUrl: string | null;
  /** Etiqueta visible para demostraciones (nunca se muestra en sorteos reales). */
  demoLabel?: string;
  compact?: boolean;
  verifyHref?: string;
  /** Premios por puestos: el 1.º para el 1.er número, el 2.º para el 2.º… */
  prizes?: string[];
  /** Ver la animación del sorteo ya terminado (opcional). */
  onReplay?: () => void;
}

/** Texto para el número extraído en la posición «order». */
function label(order: number, prizes?: string[]): string {
  const n = prizes && prizes.length > 1 ? prizes.length : 1;
  if (order <= n) return n > 1 ? `${order}.º premio · ${prizes![order - 1]}` : '¡Ganador!';
  return `Suplente ${order - n}`;
}

const REVEAL_MS = 2600;
const WINNER_MS = 7000;

export default function DrawStage({ state, serverOffset, logoUrl, prizeImageUrl, demoLabel, compact, verifyHref, prizes, onReplay }: Props) {
  const results = state.results;
  const draw = state.draw;
  const [shown, setShown] = useState<number | null>(null); // nº de resultados ya presentados
  const [revealing, setRevealing] = useState<PublicResult | null>(null);
  const [now, setNow] = useState(Date.now());
  const firstLoad = useRef(true);

  // Reloj local para la cuenta atrás
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  // Presentación de números nuevos (los que ya existían al entrar se muestran sin animación)
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      setShown(results.length);
      return;
    }
    if (revealing || shown === null || results.length <= shown) return;
    const next = results[shown];
    setRevealing(next);
    sound.stopSuspense();
    sound.revealHit();
    if (next.order === 1) {
      setTimeout(() => sound.fanfare(), 350);
      celebrate();
    }
  }, [results, shown, revealing]);

  // Fin de la animación del número que se está presentando
  useEffect(() => {
    if (!revealing) return;
    const t = setTimeout(() => {
      setRevealing(null);
      setShown((s) => (s ?? 0) + 1);
    }, revealing.order === 1 ? WINNER_MS : REVEAL_MS);
    return () => clearTimeout(t);
  }, [revealing]);

  const dueLocal = draw?.next_due_at ? Date.parse(draw.next_due_at) - serverOffset : null;
  const remaining = dueLocal ? Math.max(0, Math.ceil((dueLocal - now) / 1000)) : null;
  const waitingNext = draw?.status === 'running' && !revealing && shown === results.length && dueLocal !== null;
  const isStar = (draw?.next_order ?? 99) <= 3;
  // Espera total de este número (la mayor cuenta vista), para la barra de progreso
  const waitFor = useRef<{ order: number; max: number }>({ order: 0, max: 0 });
  if (draw?.next_order !== waitFor.current.order) waitFor.current = { order: draw?.next_order ?? 0, max: remaining ?? 0 };
  else if ((remaining ?? 0) > waitFor.current.max) waitFor.current.max = remaining ?? 0;

  // Música de suspense mientras se espera el siguiente número
  useEffect(() => {
    if (waitingNext && dueLocal && dueLocal > Date.now()) sound.startSuspense(dueLocal, isStar ? 1 : 0.6);
    else sound.stopSuspense();
  }, [waitingNext, dueLocal, isStar]);
  useEffect(() => () => sound.stopSuspense(), []);

  const visible = results.slice(0, shown ?? 0);
  const winner = visible.find((r) => r.order === 1);
  const substitutes = visible.filter((r) => r.order > 1);
  const ranked = !!prizes && prizes.length > 1;
  const video = state.stream_mode === 'external' ? embedUrl(state.stream_url) : null;

  return (
    <div className={`relative ${compact ? '' : 'min-h-dvh'} flex flex-col bg-[radial-gradient(ellipse_at_top,#4a0f1c_0%,#140a0d_70%)]`}>
      {demoLabel && (
        <div className="bg-amber-500 text-noche text-center text-sm font-bold py-1.5 px-2">{demoLabel}</div>
      )}

      {/* Cabecera */}
      <header className="flex items-center gap-3 px-4 sm:px-8 pt-4 sm:pt-6">
        <OrgLogo url={logoUrl} size={compact ? 40 : 64} />
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm uppercase tracking-widest text-dorado truncate">{state.organization_name}</p>
          <h1 className="font-display text-2xl sm:text-4xl leading-tight line-clamp-2">{state.name}</h1>
        </div>
        <StatusPill state={state} />
      </header>

      <div className={`flex-1 grid gap-4 sm:gap-6 px-4 sm:px-8 py-4 ${video ? 'lg:grid-cols-[1fr_1.1fr]' : ''}`}>
        {video && (
          <div className="aspect-video w-full rounded-2xl overflow-hidden border border-borde bg-black">
            <iframe src={video} title="Directo" className="h-full w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        )}

        <div className="flex flex-col gap-4">
          {/* Premio */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 border border-borde p-3">
            {prizeImageUrl && <img src={prizeImageUrl} alt="" className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl object-cover" />}
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider text-white/50">Premio</p>
              <p className="font-semibold text-lg sm:text-xl">{state.prize || '—'}</p>
              <p className="text-xs text-white/50">
                {state.participant_count.toLocaleString('es-ES')} números participan
                {state.pool_mode === 'full_range' && ` (del ${state.number_min} al ${state.number_max})`}
              </p>
            </div>
          </div>

          {/* Escenario */}
          <div className="rounded-3xl border border-borde bg-black/30 p-4 sm:p-8 flex flex-col items-center justify-center min-h-[260px] text-center">
            {state.status === 'draft' || state.status === 'closed' ? (
              <Waiting state={state} />
            ) : revealing ? (
              <Reveal r={revealing} text={label(revealing.order, prizes)} />
            ) : draw?.status === 'completed' ? (
              <Finished winner={winner} verifyHref={verifyHref} onReplay={results.length ? onReplay : undefined} />
            ) : draw?.status === 'paused' ? (
              <p className="font-display text-4xl text-white/70">Sorteo en pausa</p>
            ) : (
              <Countdown order={draw?.next_order ?? 1} total={draw?.result_count ?? 0} remaining={remaining} totalWait={waitFor.current.max} star={isStar} prizeText={ranked && (draw?.next_order ?? 1) <= prizes!.length ? label(draw?.next_order ?? 1, prizes) : undefined} />
            )}
          </div>

          {/* Resultados */}
          {winner && !(revealing?.order === 1) && (
            <div className="rounded-2xl border-2 border-dorado bg-gradient-to-br from-dorado/25 to-transparent p-4 flex items-center gap-4 animar-entrada">
              <span className="font-display text-6xl sm:text-7xl texto-oro">{winner.number}</span>
              <div>
                <p className="font-display text-2xl text-dorado">{STATUS_LABEL[winner.status]}</p>
                <p className="text-sm text-white/60">1.er número extraído</p>
              </div>
            </div>
          )}
          {state.claim && draw?.status === 'completed' && !revealing && <ClaimBanner claim={state.claim} />}
          {substitutes.length > 0 && (
            <ol className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {substitutes.map((r) => (
                <li key={r.order} className="rounded-xl bg-white/5 border border-borde p-2 text-center animar-entrada">
                  <span className="block text-[11px] text-white/50">{r.status === 'substitute' || ranked ? label(r.order, prizes) : STATUS_LABEL[r.status]}</span>
                  <span className="font-display text-3xl">{r.number}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {state.snapshot && !compact && (
        <footer className="px-4 sm:px-8 pb-4 text-[11px] text-white/35 break-all">
          Sello de la lista de participantes: {state.snapshot.sha256_hash} · Sello del azar del sorteo: {state.snapshot.seed_commitment}
        </footer>
      )}
      {revealing?.order === 1 && <WinnerOverlay n={revealing.number} />}
    </div>
  );
}

function ClaimBanner({ claim }: { claim: NonNullable<PublicState['claim']> }) {
  const fecha = (d: string) => new Date(d).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
  if (claim.outcome === 'claimed')
    return <p className="rounded-xl bg-emerald-900/50 border border-emerald-700 px-3 py-2 text-sm">🏆 Premio entregado al número <b>{claim.claimed_number}</b></p>;
  if (claim.outcome === 'void')
    return <p className="rounded-xl bg-white/5 border border-borde px-3 py-2 text-sm">El premio ha quedado desierto: nadie lo reclamó a tiempo.</p>;
  if (!claim.current_number) return null;
  return (
    <p className="rounded-xl bg-white/5 border border-borde px-3 py-2 text-sm">
      {claim.current_order === 1 ? 'El ganador' : `Ahora puede reclamarlo el suplente ${(claim.current_order ?? 1) - 1}:`} número <b>{claim.current_number}</b>
      {claim.deadline && <> · plazo hasta el <b>{fecha(claim.deadline)}</b></>}. Hay que presentar el boleto.
    </p>
  );
}

function StatusPill({ state }: { state: PublicState }) {
  const d = state.draw;
  if (d?.status === 'running')
    return <span className="shrink-0 rounded-full bg-red-600 px-3 py-1 text-xs font-bold animar-latido">● EN DIRECTO</span>;
  if (d?.status === 'completed') return <span className="shrink-0 rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold">FINALIZADO</span>;
  return null;
}

function Waiting({ state }: { state: PublicState }) {
  return (
    <div className="space-y-3">
      <div className="mx-auto h-28 w-28 rounded-full bg-gradient-to-br from-granate to-granate-oscuro border-4 border-dorado/60 flex items-center justify-center animar-latido">
        <span className="font-display text-5xl text-dorado">?</span>
      </div>
      <p className="font-display text-3xl">El sorteo comenzará pronto</p>
      {state.draw_date && (
        <p className="text-white/60">{new Date(state.draw_date).toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'short' })}</p>
      )}
      {state.status === 'closed' && <p className="text-sm text-emerald-300">Lista de participantes cerrada y sellada</p>}
    </div>
  );
}

function Countdown({ order, total, remaining, star, prizeText }: { order: number; total: number; remaining: number | null; totalWait?: number; star: boolean; prizeText?: string }) {
  return (
    <div className="space-y-4">
      <p className="text-white/70 text-lg">{prizeText ? `Ahora: ${prizeText}` : order === 1 ? 'Primer número · ¡el ganador!' : `Número ${order} de ${total}`}</p>
      <div className={`mx-auto rounded-full border-4 ${star ? 'border-dorado h-40 w-40 sm:h-52 sm:w-52' : 'border-white/30 h-32 w-32'}
        bg-[conic-gradient(from_0deg,#7a1428,#d4a933,#7a1428,#4a0f1c,#7a1428)] animar-giro flex items-center justify-center`}>
        <span className="h-3/4 w-3/4 rounded-full bg-noche/90" />
      </div>
      <p className="text-sm text-white/60 tabular-nums">{remaining && remaining > 0 ? `⏳ Siguiente número en ${remaining} s` : '⏳ Sacando el número…'}</p>
    </div>
  );
}

function Reveal({ r, text }: { r: PublicResult; text: string }) {
  return (
    <div className="space-y-2">
      <p className="text-white/70 text-lg">{text}</p>
      <div className={`mx-auto flex items-center justify-center rounded-full animar-rebote shadow-2xl
        ${r.order === 1 ? 'h-52 w-52 bg-gradient-to-br from-dorado-claro to-dorado text-noche' : 'h-40 w-40 bg-white text-granate-oscuro'}`}>
        <span className="font-display text-7xl sm:text-8xl">{r.number}</span>
      </div>
    </div>
  );
}

function Finished({ winner, verifyHref, onReplay }: { winner?: PublicResult; verifyHref?: string; onReplay?: () => void }) {
  return (
    <div className="space-y-3">
      <p className="font-display text-3xl">Sorteo finalizado</p>
      {winner && <p className="text-white/70">Número premiado: <b className="text-dorado text-2xl">{winner.number}</b></p>}
      {onReplay && <button onClick={onReplay} className="block mx-auto rounded-xl px-4 py-2.5 bg-dorado text-noche font-semibold">▶ Ver la animación del sorteo</button>}
      {verifyHref && (
        <a href={verifyHref} className="inline-block rounded-xl border border-dorado/60 px-4 py-2 text-dorado hover:bg-dorado/10">
          Comprobar que el sorteo es legítimo
        </a>
      )}
    </div>
  );
}

function WinnerOverlay({ n }: { n: number }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle,#7a5a12_0%,#2a1a05_60%,#0a0603_100%)] animar-entrada">
      <p className="font-display text-4xl sm:text-6xl text-dorado-claro tracking-wider">¡ENHORABUENA!</p>
      <p className="font-display texto-oro leading-none text-[38vw] sm:text-[24vw] animar-rebote">{n}</p>
      <p className="text-xl sm:text-2xl text-white/80">Número ganador</p>
    </div>
  );
}

function celebrate() {
  const end = Date.now() + 4000;
  const colors = ['#d4a933', '#f3d77a', '#ffffff', '#7a1428'];
  (function frame() {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors, zIndex: 60 });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors, zIndex: 60 });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  setTimeout(() => confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 }, colors, zIndex: 60 }), 300);
}
