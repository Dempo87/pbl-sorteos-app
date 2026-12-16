import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Card, Button } from '../components/ui';
import { isIOS, useInstall } from '../lib/install';

/** Pantalla completa sin barra del navegador (Android/Chrome). Solo funciona tras un toque. */
const goFull = () => { try { void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* no disponible */ } };

export default function InstallPage() {
  const { canPrompt, installed, install } = useInstall();
  const [done, setDone] = useState(false);
  const nav = useNavigate();
  const ios = isIOS();
  const [already, setAlready] = useState(false);
  useEffect(() => {
    // Chrome Android: ¿ya está instalada la app? (el manifiesto la declara como app relacionada)
    const g = (navigator as { getInstalledRelatedApps?: () => Promise<unknown[]> }).getInstalledRelatedApps;
    void g?.call(navigator).then((r) => setAlready(r.length > 0)).catch(() => {});
  }, []);
  if (installed) return <Navigate to="/" replace />;
  const open = () => { goFull(); nav('/'); window.dispatchEvent(new Event('pbl-intro')); };
  return (
    <main className="mx-auto max-w-md p-4 space-y-4 text-center">
      <img src="/icono-192.png" alt="" className="mx-auto h-28 w-28 rounded-3xl" />
      <h1 className="font-display text-4xl">PBL Sorteos</h1>
      <p className="text-lg text-white/80">Ten los sorteos de la peña en tu móvil, a pantalla completa y sin anuncios.</p>
      {already && !done ? (
        <Card className="space-y-2"><p className="text-xl">✅ Ya tienes la aplicación instalada.</p>
          <p className="text-white/70">Ábrela desde el icono del escudo en tu pantalla de inicio.</p></Card>
      ) : done ? (
        <Card className="space-y-3">
          <p className="text-xl">✅ ¡Instalada! Ya tienes el escudo de PBL en tu pantalla de inicio.</p>
          <Button big className="w-full !text-2xl !py-5" onClick={open}>▶ Entrar ahora a pantalla completa</Button>
          <p className="text-sm text-white/60">Otro día, entra con el icono del escudo.</p>
        </Card>
      ) : canPrompt ? (
        <Button big className="w-full !text-2xl !py-5" onClick={async () => { if (await install()) setDone(true); }}>📲 Instalar la aplicación</Button>
      ) : ios ? (
        <Card className="space-y-2 text-left text-lg">
          <p className="font-semibold">En iPhone / iPad (con Safari):</p>
          <p>1. Toca el botón <b>Compartir</b> (el cuadrado con la flecha ↑).</p>
          <p>2. Elige <b>«Añadir a pantalla de inicio»</b>.</p>
          <p>3. Toca <b>«Añadir»</b> y abre la app desde el icono.</p>
        </Card>
      ) : (
        <Card className="space-y-2 text-left text-lg">
          <p className="font-semibold">Si no aparece el botón de instalar:</p>
          <p>1. Abre este enlace con <b>Chrome</b>.</p>
          <p>2. Toca los <b>tres puntos ⋮</b> de arriba a la derecha.</p>
          <p>3. Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</p>
        </Card>
      )}
    </main>
  );
}
