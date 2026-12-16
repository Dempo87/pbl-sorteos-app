import { useState } from 'react';
import { tell } from '../lib/dialog';
import { isIOS, isInstalled, useInstall } from '../lib/install';
import { copyText } from './ui';

const FLAG = 'pbl.instalada';
const hasFlag = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };

/** Navegadores que sí ofrecen instalar con un toque (Chrome y derivados que lanzan «beforeinstallprompt»). */
const chromeLike = () => /Chrome\//.test(navigator.userAgent) && !/OPR\/|SamsungBrowser|Edg\/|MiuiBrowser|HeyTapBrowser|UCBrowser|Vivaldi|Brave/i.test(navigator.userAgent);

/**
 * Botón de instalar. Sale siempre que la app no esté ya abierta como aplicación:
 *  · con instalación directa (Chrome) → un toque y listo;
 *  · en cualquier otro navegador → explica el paso concreto, sin dejar a nadie sin botón.
 */
export default function InstallButton() {
  const { canPrompt, install } = useInstall();
  const [hidden, setHidden] = useState(hasFlag);
  if (isInstalled() || hidden) return null;

  const go = async () => {
    if (canPrompt) {
      if (await install()) {
        try { localStorage.setItem(FLAG, '1'); } catch { /* nada */ }
        try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* sin pantalla completa */ }
      }
      return;
    }
    if (isIOS()) {
      await tell('En iPhone, con Safari: toca Compartir (el cuadrado con la flecha ↑), elige «Añadir a pantalla de inicio» y toca «Añadir». Después ábrela desde el icono del escudo.');
    } else if (chromeLike()) {
      await tell('Toca los tres puntos ⋮ de arriba a la derecha y elige «Instalar aplicación» (o «Añadir a pantalla de inicio»). Después ábrela desde el icono del escudo.');
    } else {
      await copyText(location.origin);
      await tell('Este navegador no instala con un toque. Te he copiado el enlace: ábrelo en Chrome y pulsa «Instalar la aplicación». También puedes buscar «Añadir a pantalla de inicio» en el menú de este navegador.');
    }
  };
  return (
    <div className="space-y-1">
      <button onClick={go} className="block mx-auto w-full max-w-sm rounded-2xl px-4 py-4 bg-dorado text-noche font-display text-2xl text-center">
        📲 Instalar la aplicación
      </button>
      <button onClick={() => { try { localStorage.setItem(FLAG, '1'); } catch { /* nada */ } setHidden(true); }}
        className="block mx-auto text-xs text-white/40 underline">Ya la tengo instalada</button>
    </div>
  );
}
