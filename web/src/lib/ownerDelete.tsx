import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { ask, tell } from './dialog';
import { errorMessage, rpc } from './api';
import { myStaff } from './extra';
import { supabase } from './supabase';

/** ¿Es la sesión actual la cuenta propietaria (el desarrollador)? Se consulta una vez por cuenta. */
let cache: { uid: string; p: Promise<boolean> } | null = null;
export async function checkOwner(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return false;
  if (!cache || cache.uid !== uid) cache = { uid, p: myStaff().then((m) => !!m?.owner).catch(() => false) };
  return cache.p;
}
export function useIsOwner(): boolean {
  const [owner, setOwner] = useState(false);
  useEffect(() => { let on = true; void checkOwner().then((v) => { if (on) setOwner(v); }); return () => { on = false; }; }, []);
  return owner;
}

/** Borra el sorteo para todo el mundo (solo el servidor lo permite a la cuenta propietaria). true si se borró. */
export async function ownerDeleteRaffle(id: string, name: string, reason = 'Borrado por el desarrollador'): Promise<boolean> {
  const ok = await ask(`¿Borrar «${name}» para todo el mundo?\n\nDesaparecerá de las listas y su enlace dejará de funcionar.`, { ok: 'Borrar', danger: true });
  if (!ok) return false;
  try { await rpc<void>('owner_delete_raffle', { p_raffle_id: id, p_reason: reason }); return true; }
  catch (e) { await tell(`No se ha podido borrar: ${errorMessage(e)}`); return false; }
}

/** Envuelve una fila de la lista: si eres el desarrollador, mantener pulsada la fila (0,7 s) pregunta si borrarla. */
export function OwnerLongPress({ id, name, onDeleted, children, className }: { id: string; name: string; onDeleted: (id: string) => void; children: ReactNode; className?: string }) {
  const owner = useIsOwner();
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const clear = () => { window.clearTimeout(timer.current); start.current = null; };
  if (!owner) return <div className={className}>{children}</div>;
  const style: CSSProperties = { WebkitTouchCallout: 'none', userSelect: 'none' };
  return (
    <div className={className} style={style}
      onPointerDown={(e: PointerEvent) => {
        fired.current = false; start.current = { x: e.clientX, y: e.clientY };
        timer.current = window.setTimeout(async () => {
          fired.current = true; start.current = null;
          try { navigator.vibrate?.(40); } catch { /* sin vibración */ }
          if (await ownerDeleteRaffle(id, name)) onDeleted(id);
        }, 700);
      }}
      onPointerMove={(e: PointerEvent) => { if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear(); }}
      onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear}
      onContextMenu={(e: MouseEvent) => e.preventDefault()}
      onClickCapture={(e: MouseEvent) => { if (fired.current) { e.preventDefault(); e.stopPropagation(); fired.current = false; } }}>
      {children}
    </div>
  );
}

/** Recordatorio para el desarrollador encima de las listas. */
export function OwnerHint() {
  const owner = useIsOwner();
  if (!owner) return null;
  return <p className="text-[11px] text-amber-300/80">🛠 Desarrollador: mantén pulsado un sorteo para borrarlo.</p>;
}
