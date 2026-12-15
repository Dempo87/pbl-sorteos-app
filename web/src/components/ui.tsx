import { Children, Fragment, cloneElement, isValidElement, useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode, ReactElement, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from 'react';

type Variant = 'primary' | 'gold' | 'ghost' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-granate hover:bg-granate/85 text-white',
  gold: 'bg-dorado hover:bg-dorado-claro text-noche',
  ghost: 'bg-white/5 hover:bg-white/10 text-white border border-borde',
  danger: 'bg-red-800 hover:bg-red-700 text-white',
};

export function Button({ variant = 'primary', big, className = '', ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; big?: boolean }) {
  return (
    <button
      {...p}
      className={`rounded-xl font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed active:scale-[.98]
        ${big ? 'px-6 py-4 text-lg' : 'px-4 py-2.5'} ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-panel border border-borde p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function Field({ label, hint, children, optional }: { label: ReactNode; hint?: string; children: ReactNode; optional?: boolean }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-white/80">{label}{optional && <span className="font-normal text-white/40"> (opcional)</span>}</span>
      {children}
      {hint && <span className="block text-xs text-white/50">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-xl bg-noche border border-borde px-3 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-dorado';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ''}`} />;
export const TextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${inputCls} ${p.className ?? ''}`} />;
// Norma de la app: las opciones de los desplegables salen en orden alfabético (sin tener en cuenta
// emojis ni mayúsculas y con los números en su orden natural). La opción vacía («Elige…», «Todos»)
// queda arriba y «Otro/Otros» al final. `keepOrder` para listas con orden propio (días de la semana).
const textOf = (n: ReactNode): string => {
  if (n == null || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join('');
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children);
  return '';
};
const sortKey = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, '').trim();
const isLast = (s: string) => /^otr[oa]s?\b/i.test(sortKey(s));
const flat = (nodes: ReactNode): ReactNode[] => Children.toArray(nodes).flatMap((n) =>
  isValidElement(n) && n.type === Fragment ? flat((n.props as { children?: ReactNode }).children) : [n]);
export function sortOptions(nodes: ReactNode): ReactNode[] {
  const list = flat(nodes);
  const opts = list.map((n, i) => ({ n, i }));
  const val = (n: ReactNode) => isValidElement(n) ? (n.props as { value?: unknown }).value : undefined;
  const rank = (n: ReactNode) => {
    if (!isValidElement(n) || n.type !== 'option') return 1;
    const v = val(n); if (v === '' || v === 'all' || v === 'auto') return 0;
    return isLast(textOf(n)) ? 2 : 1;
  };
  return opts.sort((a, b) => rank(a.n) - rank(b.n) || (rank(a.n) === 1 && isValidElement(a.n) && a.n.type === 'option' && isValidElement(b.n) && b.n.type === 'option'
    ? sortKey(textOf(a.n)).localeCompare(sortKey(textOf(b.n)), 'es', { numeric: true, sensitivity: 'base' }) : a.i - b.i) || a.i - b.i)
    .map(({ n }) => isValidElement(n) && n.type === 'optgroup'
      ? cloneElement(n as ReactElement<{ children?: ReactNode }>, {}, sortOptions((n.props as { children?: ReactNode }).children)) : n);
}
export const Select = ({ keepOrder, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { keepOrder?: boolean }) =>
  <select {...p} className={`${inputCls} ${p.className ?? ''}`}>{keepOrder ? children : sortOptions(children)}</select>;

// Campo numérico que deja borrar todas las cifras mientras escribes (antes se quedaba siempre la primera).
// Si lo dejas vacío y sales, vuelve al mínimo o a `empty`.
export function NumInput({ value, onValue, decimals, min, empty, ...p }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min'> &
  { value: number | null | undefined; onValue: (v: number) => void; decimals?: boolean; min?: number; empty?: number }) {
  const show = (v: number | null | undefined) => v == null || Number.isNaN(v) ? '' : String(v).replace('.', decimals ? ',' : '.');
  const [txt, setTxt] = useState(show(value));
  useEffect(() => { setTxt((t) => (Number(t.replace(',', '.')) === value ? t : show(value))); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Input {...p} inputMode={decimals ? 'decimal' : 'numeric'} value={txt}
    onChange={(e) => {
      const raw = decimals ? e.target.value.replace(/[^\d.,]/g, '') : e.target.value.replace(/\D/g, '');
      setTxt(raw);
      if (raw !== '') { const n = Number(raw.replace(',', '.')); if (!Number.isNaN(n)) onValue(n); }
    }}
    onBlur={(e) => { if (txt === '') { const v = empty ?? min ?? 0; setTxt(show(v)); onValue(v); } else if (min != null && Number(txt.replace(',', '.')) < min) { setTxt(show(min)); onValue(min); } p.onBlur?.(e); }} />;
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'ok' | 'info' | 'warn'; children: ReactNode }) {
  const cls = {
    error: 'bg-red-950/60 border-red-800 text-red-100',
    ok: 'bg-emerald-950/60 border-emerald-800 text-emerald-100',
    info: 'bg-white/5 border-borde text-white/80',
    warn: 'bg-amber-950/60 border-amber-700 text-amber-100',
  }[kind];
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-3 py-2.5 text-sm ${cls}`}>{children}</div>;
}

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-white/60 p-6" role="status">
      <span className="h-5 w-5 rounded-full border-2 border-white/20 border-t-dorado animar-giro" />
      {label}
    </div>
  );
}

/** Logo de la organización, o el escudo de PBL Sorteos si no ha subido ninguno. */
export function OrgLogo({ url, size = 48, className = '' }: { url: string | null; size?: number; className?: string }) {
  if (url) return <img src={url} alt="Logo" width={size} height={size} className={`object-contain ${className}`} style={{ width: size, height: size }} />;
  return <img src="/escudo.png" alt="PBL Sorteos" width={size} height={size} className={`object-contain ${className}`} style={{ width: size, height: size }} />;
}

/** Copia al portapapeles; si el navegador no lo permite (algunas apps de Android), usa el método clásico. */
export async function copyText(text: string): Promise<boolean> {
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; } } catch { /* sigue con el método clásico */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
  } catch { return false; }
}

/** Al aparecer, lleva la vista hasta el bloque que lo contiene (formularios de edición, enlaces a una sección…). */
export function ScrollHere({ offset = 72 }: { offset?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current?.parentElement; if (!el) return;
    const t = setTimeout(() => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' }), 60);
    return () => clearTimeout(t);
  }, [offset]);
  return <span ref={ref} className="hidden" aria-hidden />;
}
