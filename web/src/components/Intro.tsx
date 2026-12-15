import { useEffect, useState } from 'react';
import { playIntro } from '../lib/ambient';

/** Animación de entrada con el escudo (una vez por sesión). */
export default function Intro() {
  const [show, setShow] = useState(() => { try { return !sessionStorage.getItem('pbl.intro'); } catch { return false; } });
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('pbl.intro', '1'); } catch { /* nada */ }
    playIntro();
    const a = setTimeout(() => setOut(true), 1700);
    const b = setTimeout(() => setShow(false), 2200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [show]);
  if (!show) return null;
  return (
    <div onClick={() => { playIntro(); setOut(true); setTimeout(() => setShow(false), 400); }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#4a0f1c_0%,#140a0d_70%)] transition-opacity duration-500 ${out ? 'opacity-0' : 'opacity-100'}`}>
      <div className="relative intro-escudo">
        <div className="absolute inset-0 rounded-full blur-3xl bg-dorado/30 intro-glow" />
        <img src="/escudo.png" alt="" className="relative w-40 h-auto drop-shadow-[0_0_25px_rgba(212,175,55,.45)]" />
      </div>
      <p className="mt-5 font-display text-5xl tracking-tight intro-texto"><span className="text-dorado">PBL</span> <span className="text-white">Sorteos</span></p>
      <p className="mt-1 text-sm text-white/60 intro-texto">Peña Bendita Locura</p>
    </div>
  );
}
