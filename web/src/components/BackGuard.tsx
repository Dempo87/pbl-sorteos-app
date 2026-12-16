import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isInstalled } from '../lib/install';

/** En la app instalada, el botón «atrás» del móvil no la cierra: se sale solo con el botón central. */
export default function BackGuard() {
  const nav = useNavigate();
  useEffect(() => {
    if (!isInstalled()) return;
    history.pushState({ guard: true }, '', location.href);
    const onPop = () => {
      if (location.pathname === '/') { history.pushState({ guard: true }, '', location.href); return; }
      // Pantalla suelta sin historial dentro de la app: vuelve a la portada en vez de salir.
      if (!(history.state && typeof history.state.idx === 'number' && history.state.idx > 0)) nav('/', { replace: true });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [nav]);
  return null;
}
