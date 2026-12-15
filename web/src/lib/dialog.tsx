import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** Ventanas de confirmación y aviso con la estética de PBL Sorteos (en lugar de las del navegador). */
type Req = { id: number; text: string; ok: string; cancel: string | null; danger: boolean; input?: string; resolve: (v: boolean, val?: string) => void };
let queue: Req[] = [];
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Pregunta Sí/No. Devuelve true si se acepta. */
export function ask(text: string, opts: { ok?: string; cancel?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const danger = opts.danger ?? /borrar|eliminar|anular|quitar|salir|cerrar la sesión|expulsar|suspender/i.test(text);
    queue = [...queue, { id: ++n, text, ok: opts.ok ?? 'Aceptar', cancel: opts.cancel ?? 'Cancelar', danger, resolve }];
    emit();
  });
}
/** Pide un texto (como «prompt», pero con nuestra estética). null si se cancela. */
export function askText(text: string, def = ''): Promise<string | null> {
  return new Promise((resolve) => {
    queue = [...queue, { id: ++n, text, ok: 'Aceptar', cancel: 'Cancelar', danger: false, input: def, resolve: (v, val) => resolve(v ? (val ?? '') : null) }];
    emit();
  });
}
/** Aviso con un solo botón. */
export function tell(text: string): Promise<void> {
  return new Promise((resolve) => { queue = [...queue, { id: ++n, text, ok: 'Entendido', cancel: null, danger: false, resolve: () => resolve() }]; emit(); });
}

export function DialogHost() {
  const [, set] = useState(0);
  const [val, setVal] = useState<string | null>(null);
  useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const r = queue[0];
  useEffect(() => {
    if (!r) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); if (e.key === 'Enter') close(true); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  if (!r) return null;
  const value = val ?? r.input ?? '';
  function close(v: boolean) { queue = queue.slice(1); r.resolve(r.cancel === null ? true : v, value); setVal(null); emit(); }
  return createPortal(
    <div className="fixed inset-0 z-[120] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={() => close(false)}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-panel border border-dorado/50 p-5 space-y-4 shadow-2xl animar-entrada">
        <div className="flex items-start gap-3">
          <img src="/escudo.png" alt="" className="h-9 w-auto shrink-0" />
          <p className="text-[15px] leading-relaxed whitespace-pre-line">{r.text}</p>
        </div>
        {r.input !== undefined && <input autoFocus value={value} onChange={(e) => setVal(e.target.value)}
          className="w-full rounded-xl bg-noche border border-borde px-3 py-2.5 text-white" />}
        <div className={`grid gap-2 ${r.cancel ? 'grid-cols-2' : ''}`}>
          {r.cancel && <button onClick={() => close(false)} className="rounded-xl py-2.5 bg-white/10 border border-borde font-semibold">{r.cancel}</button>}
          <button autoFocus={r.input === undefined} onClick={() => close(true)} className={`rounded-xl py-2.5 font-semibold ${r.danger ? 'bg-red-700' : 'bg-dorado text-noche'}`}>{r.ok}</button>
        </div>
      </div>
    </div>, document.body);
}
