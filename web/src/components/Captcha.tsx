import { useEffect, useRef, useState } from 'react';
import { platformFlags } from '../lib/extra';

type Turnstile = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<Turnstile> | null = null;
const load = () => loading ??= new Promise<Turnstile>((ok, ko) => {
  const s = document.createElement('script');
  s.src = SRC; s.async = true;
  s.onload = () => (window.turnstile ? ok(window.turnstile) : ko(new Error('sin turnstile')));
  s.onerror = () => { loading = null; s.remove(); ko(new Error('no carga')); };
  document.head.appendChild(s);
});

/** Clave de sitio (pública), la misma de ClubSorteo: se pone allí, en Equipo y privilegios. Vacía = CAPTCHA apagado. */
export function useCaptchaKey(): string | null {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => { platformFlags().then((f) => setKey(f.captcha ?? '')).catch(() => setKey('')); }, []);
  return key;
}

/**
 * Comprobación «no soy un robot» de Cloudflare. Casi siempre es invisible para la persona.
 * Cada código vale para un solo intento: cambia `round` para pedir otro.
 */
export default function Captcha({ siteKey, round, onToken }: { siteKey: string; round: number; onToken: (t: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [fail, setFail] = useState(false);
  useEffect(() => {
    let live = true;
    load().then((t) => {
      if (!live || !box.current) return;
      id.current = t.render(box.current, {
        sitekey: siteKey, theme: 'dark', language: 'auto', size: 'flexible',
        callback: (x: string) => { setFail(false); cb.current(x); },
        'expired-callback': () => cb.current(null),
        'error-callback': () => { setFail(true); cb.current(null); return true; },
      });
    }).catch(() => { if (live) setFail(true); });
    return () => { live = false; if (id.current) { try { window.turnstile?.remove(id.current); } catch { /* ya no está */ } id.current = null; } };
  }, [siteKey]);
  useEffect(() => { if (round > 0 && id.current) { cb.current(null); window.turnstile?.reset(id.current); } }, [round]);
  return (
    <div>
      <div ref={box} className="min-h-[65px]" data-captcha />
      {fail && <p className="text-xs text-amber-200">No se ha podido cargar la comprobación de seguridad. Revisa tu conexión o desactiva el bloqueador de anuncios y recarga la página.</p>}
    </div>);
}
