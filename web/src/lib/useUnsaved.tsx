import { useEffect, useState, useSyncExternalStore } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button } from '../components/ui';

/**
 * Avisos al salir de una página: formularios con cambios sin guardar y avisos de «no está publicado».
 * Hay un único vigilante (LeaveGuard, montado en el Layout) porque el router solo admite un bloqueo a la vez.
 */
type Dirty = { onSave?: () => Promise<unknown> | unknown; onDiscard?: () => void; saveLabel?: string; note?: string; strict?: boolean };
type Notice = { title: string; text: string; leaveLabel?: string; go?: { label: string; run: () => void };
  /** Botones extra al salir (p. ej. dejar como borrador o borrar). run devuelve true si se puede salir ya. */
  actions?: { label: string; variant?: 'gold' | 'ghost' | 'danger'; run: () => Promise<boolean> | boolean }[] };
const dirtyForms = new Map<symbol, Dirty>();
const notices = new Map<symbol, Notice>();
const listeners = new Set<() => void>();
let version = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };

/** Al cambiar de pestaña: si hay cambios sin guardar, pide confirmación. Devuelve true si se puede cambiar. */
export function canLeaveTab(): boolean {
  if (dirtyForms.size === 0) return true;
  return confirm('Tienes cambios sin guardar en esta pestaña. Si cambias, se perderán. ¿Cambiar de pestaña?');
}

/** ¿Hay cambios sin guardar en alguna pestaña? */
export const hasUnsaved = () => dirtyForms.size > 0;

/** Guarda todos los formularios con cambios. Lanza si alguno falla. */
export async function saveAllDirty() {
  for (const d of [...dirtyForms.values()]) await d.onSave?.();
}

/** Tras enviar con éxito: deja salir sin preguntar. */
export function releaseDirty() { dirtyForms.clear(); notices.clear(); emit(); }

/** Registra un formulario con cambios sin guardar. Devuelve null (el diálogo lo pinta LeaveGuard); se mantiene por compatibilidad. */
export function useUnsaved(dirty: boolean, onSave?: () => Promise<unknown> | unknown, opts?: { saveLabel?: string; note?: string; onDiscard?: () => void; strict?: boolean }) {
  const [key] = useState(() => Symbol('form'));
  useEffect(() => {
    if (dirty) dirtyForms.set(key, { onSave, saveLabel: opts?.saveLabel, note: opts?.note, onDiscard: opts?.onDiscard, strict: opts?.strict }); else dirtyForms.delete(key);
    return () => { dirtyForms.delete(key); };
  });
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [dirty]);
  return null;
}

/** Aviso que se muestra una vez al salir de la página (p. ej. «tu sorteo no está publicado»). null = sin aviso. */
export function useLeaveNotice(notice: Notice | null) {
  const [key] = useState(() => Symbol('notice'));
  const sig = notice ? notice.title + notice.text : '';
  useEffect(() => {
    if (notice) notices.set(key, notice); else notices.delete(key);
    return () => { notices.delete(key); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function LeaveGuard() {
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => version);
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    (currentLocation.pathname !== nextLocation.pathname && (dirtyForms.size > 0 || notices.size > 0))
    || (currentLocation.search !== nextLocation.search && [...dirtyForms.values()].some((d) => d.strict)));
  const [busy, setBusy] = useState(false);
  if (blocker.state !== 'blocked') return null;
  const dirty = [...dirtyForms.values()][0];
  const notice = [...notices.values()][0];
  const leave = () => { notices.clear(); dirtyForms.clear(); emit(); blocker.proceed(); };
  return (
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-panel border border-borde p-5 space-y-3">
        {dirty ? <>
          <h2 className="font-display text-2xl">¿Salir sin guardar?</h2>
          <p className="text-sm text-white/70">Tienes cambios sin guardar. Si sales ahora se perderán.</p>
          {dirty.note && <p className="text-xs text-amber-200">{dirty.note}</p>}
          {notice && <p className="text-xs text-white/60 whitespace-pre-line">{notice.text}</p>}
        </> : notice && <>
          <h2 className="font-display text-2xl">{notice.title}</h2>
          <p className="text-sm text-white/70 whitespace-pre-line">{notice.text}</p>
        </>}
        <div className="grid gap-2">
          {dirty?.onSave && <Button variant="gold" disabled={busy} onClick={async () => {
            setBusy(true);
            try { await dirty.onSave!(); setBusy(false); leave(); } catch { setBusy(false); blocker.reset(); }
          }}>{busy ? 'Guardando…' : dirty.saveLabel ?? 'Guardar y salir'}</Button>}
          {notice?.actions?.map((a) => (
            <Button key={a.label} variant={a.variant ?? 'ghost'} disabled={busy} onClick={async () => {
              setBusy(true);
              try { if (await a.run()) { setBusy(false); leave(); } else { setBusy(false); } } catch { setBusy(false); }
            }}>{a.label}</Button>))}
          {!dirty && notice?.go && <Button variant="gold" onClick={() => { blocker.reset(); notice.go!.run(); }}>{notice.go.label}</Button>}
          <Button variant={dirty ? 'danger' : 'ghost'} onClick={() => { dirtyForms.forEach((d) => d.onDiscard?.()); leave(); }}>{dirty ? 'Salir sin guardar' : notice?.leaveLabel ?? 'Salir igualmente'}</Button>
          <Button variant="ghost" onClick={() => blocker.reset()}>{dirty ? 'Seguir editando' : 'Quedarme'}</Button>
        </div>
      </div>
    </div>
  );
}
