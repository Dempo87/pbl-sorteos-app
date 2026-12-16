import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Button } from '../components/ui';
import { isIOS, useInstall } from '../lib/install';

export default function InstallPage() {
  const { canPrompt, installed, install } = useInstall();
  const [done, setDone] = useState(false);
  const ios = isIOS();
  return (
    <main className="mx-auto max-w-md p-4 space-y-4 text-center">
      <img src="/icono-192.png" alt="" className="mx-auto h-28 w-28 rounded-3xl" />
      <h1 className="font-display text-4xl">PBL Sorteos</h1>
      <p className="text-lg text-white/80">Ten los sorteos de la peña en tu móvil, a pantalla completa y sin anuncios.</p>
      {installed || done ? (
        <Card className="space-y-2"><p className="text-xl">✅ ¡Listo! Busca el escudo de PBL en tu pantalla de inicio.</p>
          <Link to="/" className="text-dorado underline">Entrar</Link></Card>
      ) : canPrompt ? (
        <Button big className="w-full !text-2xl !py-5" onClick={async () => { if (await install()) setDone(true); }}>📲 Instalar la aplicación</Button>
      ) : ios ? (
        <Card className="space-y-2 text-left text-lg">
          <p className="font-semibold">En iPhone / iPad (con Safari):</p>
          <p>1. Toca el botón <b>Compartir</b> (el cuadrado con la flecha ↑).</p>
          <p>2. Elige <b>«Añadir a pantalla de inicio»</b>.</p>
          <p>3. Toca <b>«Añadir»</b>.</p>
        </Card>
      ) : (
        <Card className="space-y-2 text-left text-lg">
          <p className="font-semibold">Si no aparece el botón de instalar:</p>
          <p>1. Abre este enlace con <b>Chrome</b>.</p>
          <p>2. Toca los <b>tres puntos ⋮</b> de arriba a la derecha.</p>
          <p>3. Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</p>
        </Card>
      )}
      <Link to="/" className="block text-sm text-white/50 underline">Prefiero seguir en el navegador</Link>
    </main>
  );
}
