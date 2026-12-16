import { useEffect, useState } from 'react';
import { audioRunning, playIntro, soundPrefs, startMusic, stopMusic } from '../lib/ambient';

const SPARKS = [[8, 18, 0], [88, 12, .5], [4, 62, 1.1], [93, 58, .3], [20, 88, .8], [80, 90, 1.4]] as const;

/** Animación de entrada con el icono de la app: escudo de la peña, papeletas y destellos (una vez por sesión). */
export default function Intro() {
  const [show, setShow] = useState(() => { try { return !sessionStorage.getItem('pbl.intro'); } catch { return false; } });
  const [out, setOut] = useState(false);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    const again = () => { setOut(false); setShow(true); };
    window.addEventListener('pbl-intro', again);
    return () => window.removeEventListener('pbl-intro', again);
  }, []);

  const close = () => {
    setOut(true);
    if (!soundPrefs().music) stopMusic();
    setTimeout(() => setShow(false), 500);
  };

  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('pbl.intro', '1'); } catch { /* nada */ }
    const sound = () => { playIntro(); void startMusic(true); };
    sound();
    // Si el navegador aún no deja sonar, suena en el primer toque.
    const t0 = setTimeout(() => setQuiet(!audioRunning()), 300);
    const first = () => { sound(); setQuiet(false); };
    window.addEventListener('pointerdown', first, { once: true });
    const b = setTimeout(close, 4200);
    return () => { clearTimeout(t0); clearTimeout(b); window.removeEventListener('pointerdown', first); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show) return null;
  return (
    <div onClick={close}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#5a0f22_0%,#140a0d_72%)] transition-opacity duration-500 ${out ? 'opacity-0' : 'opacity-100'}`}>
      {SPARKS.map(([x, y, d], i) => (
        <span key={i} className="absolute text-2xl intro-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}>✨</span>))}
      <div className="relative intro-float">
        <div className="intro-escudo relative">
          <span className="absolute inset-0 rounded-full border-2 border-dorado/60 intro-ring" />
          <span className="absolute inset-0 rounded-full border-2 border-dorado/40 intro-ring2" />
          <div className="absolute inset-0 rounded-full blur-3xl bg-dorado/30 intro-glow" />
          <div className="relative overflow-hidden rounded-[2.2rem] shadow-[0_0_40px_rgba(212,175,55,.35)]">
            <img src="/icono-512.png" alt="" className="relative w-52 h-52 block" />
            <span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent intro-shine" />
          </div>
        </div>
      </div>
      <p className="mt-6 font-display text-5xl tracking-tight intro-texto"><span className="text-dorado">PBL</span> <span className="text-white">Sorteos</span></p>
      <p className="mt-1 text-sm text-white/60 intro-texto">Peña Bendita Locura</p>
      {quiet && <p className="absolute bottom-10 text-sm text-white/60">🔊 Toca la pantalla para activar el sonido</p>}
    </div>
  );
}
