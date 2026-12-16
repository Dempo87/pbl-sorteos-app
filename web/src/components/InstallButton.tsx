import { tell } from '../lib/dialog';
import { isIOS, isInstalled, useInstall } from '../lib/install';

/** Botón de instalar: solo sale si el móvil permite instalar y la app aún no está instalada. */
export default function InstallButton() {
  const { canPrompt, install } = useInstall();
  const ios = isIOS() && !isInstalled();
  if (!canPrompt && !ios) return null;
  const go = async () => {
    if (!canPrompt) {
      await tell('En iPhone: toca Compartir (el cuadrado con la flecha) y elige «Añadir a pantalla de inicio». Luego ábrela desde el icono del escudo.');
      return;
    }
    if (await install()) { try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* sin pantalla completa */ } }
  };
  return (
    <button onClick={go} className="block mx-auto w-full max-w-sm rounded-2xl px-4 py-4 bg-dorado text-noche font-display text-2xl text-center">
      📲 Instalar la aplicación
    </button>
  );
}
