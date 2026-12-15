import { useState } from 'react';
import type { Raffle } from '../../lib/types';
import { qrMatrix } from '../../lib/qr';
import { Button, Card, copyText } from '../ui';

/** Sello «Sorteo verificado en PBL Sorteos»: imagen para redes con QR y texto para copiar. */
export default function SealCard({ raffle }: { raffle: Raffle }) {
  const [done, setDone] = useState<string | null>(null);
  const tq = raffle.visibility === 'private' ? `?t=${raffle.access_token}` : '';
  const url = `${location.origin}/s/${raffle.id}${tq}`;
  const verifyUrl = `${location.origin}/s/${raffle.id}/verificar${tq}`;
  const text = `✅ Sorteo verificado en PBL Sorteos: «${raffle.name}». Se hace en directo y cualquiera puede comprobar que es limpio 👉 ${url}`;

  const image = async () => {
    const W = 1080, H = 1350; const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    const bg = g.createRadialGradient(W / 2, 200, 50, W / 2, 400, 1100); bg.addColorStop(0, '#5a1222'); bg.addColorStop(1, '#140a0d');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const logo = new Image(); logo.src = '/escudo.png'; await logo.decode().catch(() => {});
    if (logo.width) g.drawImage(logo, W / 2 - 110, 90, 220, 220 * logo.height / logo.width);
    g.textAlign = 'center'; g.fillStyle = '#d4af37'; g.font = 'bold 54px system-ui, sans-serif';
    g.fillText('SORTEO VERIFICADO', W / 2, 420);
    g.fillStyle = '#fff'; g.font = 'bold 64px system-ui, sans-serif';
    const words = raffle.name.split(' '); let line = ''; let y = 520;
    for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > W - 160) { g.fillText(line, W / 2, y); y += 76; line = w; } else line = t; }
    g.fillText(line, W / 2, y);
    if (raffle.prize) { g.fillStyle = '#d4af37'; g.font = '44px system-ui, sans-serif'; g.fillText(`🎁 ${raffle.prize}`, W / 2, y + 80); }
    const m = qrMatrix(verifyUrl); const size = 380; const cell = size / m.length; const qx = W / 2 - size / 2; const qy = 820;
    g.fillStyle = '#fff'; g.fillRect(qx - 24, qy - 24, size + 48, size + 48);
    g.fillStyle = '#000'; m.forEach((row, r) => row.forEach((on, col) => { if (on) g.fillRect(qx + col * cell, qy + r * cell, cell + 0.5, cell + 0.5); }));
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '30px system-ui, sans-serif';
    g.fillText('Escanea para comprobar el resultado', W / 2, 1270); g.fillText('PBL Sorteos · Peña Bendita Locura', W / 2, 1312);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'sorteo-verificado.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }).catch(() => {}); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); }
    setDone('Imagen lista.');
  };
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-2xl">✅ Sello para redes</h2>
      <p className="text-sm text-white/70">Demuestra en Instagram, Facebook o WhatsApp que tu sorteo es limpio: imagen con el sello y un QR que lleva a la comprobación.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="gold" onClick={image}>🖼 Crear imagen</Button>
        <Button variant="ghost" onClick={async () => { await copyText(text); setDone('Texto copiado.'); }}>📋 Copiar texto</Button>
      </div>
      {done && <p className="text-xs text-white/60">{done}</p>}
    </Card>
  );
}
