import { useCallback, useEffect, useRef, useState } from 'react';
import { publicState, errorMessage, registerViewer } from './api';
import type { PublicState } from './types';

/**
 * Estado público del sorteo SIN conexiones en tiempo real (el plan gratuito
 * limita a 200 conexiones simultáneas). Como el servidor informa de la hora
 * exacta del siguiente número, solo se consulta cuando hace falta:
 *   · justo después de la hora prevista (+ un pequeño reparto aleatorio para
 *     no saturar la base de datos si hay mucho público),
 *   · cada pocos segundos si el número aún no ha llegado,
 *   · cada 20 s mientras el sorteo no ha empezado.
 * Con countViewer, cuenta este navegador en las estadísticas de público.
 */
/** Identificador anónimo y aleatorio de este navegador (sin datos personales). */
function viewerId(): string {
  try {
    let v = localStorage.getItem('pbl.viewer');
    if (!v) { v = crypto.randomUUID(); localStorage.setItem('pbl.viewer', v); }
    return v;
  } catch { return crypto.randomUUID(); }
}

export function usePublicState(id: string, token: string | null, opts: { fast?: boolean; countViewer?: boolean } = {}) {
  const [state, setState] = useState<PublicState | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const alive = useRef(true);
  const lastBeat = useRef(0);

  const load = useCallback(async () => {
    window.clearTimeout(timer.current);
    let next = 20000;
    try {
      const t0 = Date.now();
      const s = await publicState(id, token);
      const t1 = Date.now();
      if (!alive.current) return;
      const off = s.draw ? Date.parse(s.draw.server_now) - (t0 + t1) / 2 : 0;
      setOffset(off);
      setState(s);
      setError(null);
      // Latido para las estadísticas de público (como mucho cada 20 s)
      if (opts.countViewer && Date.now() - lastBeat.current > 20000) {
        lastBeat.current = Date.now();
        registerViewer(id, token, viewerId()).catch(() => {});
      }
      const d = s.draw;
      if (d?.status === 'running' && d.next_due_at) {
        const dueLocal = Date.parse(d.next_due_at) - off;
        const wait = dueLocal - Date.now();
        const jitter = opts.fast ? 150 : 300 + Math.random() * 1500;
        next = wait > 0 ? wait + jitter : opts.fast ? 1000 : 1500 + Math.random() * 1000;
      } else if (d?.status === 'paused') next = 5000;
      else if (d?.status === 'completed') next = 30000;
      else if (s.status === 'closed') next = opts.fast ? 3000 : 8000;
      else next = opts.fast ? 5000 : 20000;
    } catch (e) {
      if (!alive.current) return;
      setError(errorMessage(e));
      next = 5000;
    }
    if (opts.countViewer) next = Math.min(next, 25000); // mantener vivo el latido
    timer.current = window.setTimeout(load, next);
  }, [id, token, opts.fast, opts.countViewer]);

  useEffect(() => {
    alive.current = true;
    void load();
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  return { state, offset, error, reload: load };
}
