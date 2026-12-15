// Clip vertical (9:16) del momento del ganador para redes, generado en el propio móvil.
export async function makeWinnerClip(o: { title: string; prize: string; winner: number; org: string; seconds?: number }): Promise<Blob> {
  const W = 720, H = 1280, FPS = 30, total = (o.seconds ?? 7) * FPS;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const logo = new Image(); logo.src = '/escudo.png'; await logo.decode().catch(() => {});
  const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
  const rec = new MediaRecorder(c.captureStream(FPS), { mimeType: mime, videoBitsPerSecond: 3_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime.split(';')[0] })); });
  const confetti = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 4 + Math.random() * 6, s: 6 + Math.random() * 8,
    c: ['#d4af37', '#ffffff', '#b31b34', '#f5d77a'][Math.floor(Math.random() * 4)], r: Math.random() * 6 }));
  const wrap = (text: string, y: number, size: number, color: string, maxW = W - 100) => {
    g.font = `bold ${size}px system-ui, sans-serif`; g.fillStyle = color; g.textAlign = 'center';
    const words = text.split(' '); let line = ''; let yy = y;
    for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, W / 2, yy); yy += size * 1.15; line = w; } else line = t; }
    g.fillText(line, W / 2, yy); return yy;
  };
  rec.start();
  for (let f = 0; f < total; f++) {
    const t = f / FPS; const reveal = 3.2;
    const bg = g.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.45, H); bg.addColorStop(0, '#5a1222'); bg.addColorStop(1, '#0d0608');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (logo.width) { const s = 150; g.globalAlpha = Math.min(1, t * 2); g.drawImage(logo, W / 2 - s / 2, 90, s, s * logo.height / logo.width); g.globalAlpha = 1; }
    wrap(o.org.toUpperCase(), 330, 28, 'rgba(255,255,255,.6)');
    const end = wrap(o.title, 390, 50, '#ffffff');
    if (o.prize) wrap(`🎁 ${o.prize}`, end + 70, 36, '#d4af37');
    // bola
    const cx = W / 2, cy = 820, R = 190;
    const pop = t < reveal ? 1 : 1 + Math.max(0, 0.25 - (t - reveal)) ;
    g.save(); g.translate(cx, cy); g.scale(pop, pop);
    const ball = g.createRadialGradient(-60, -70, 20, 0, 0, R); ball.addColorStop(0, '#ffffff'); ball.addColorStop(1, '#d9d2c3');
    g.fillStyle = ball; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.lineWidth = 14; g.strokeStyle = '#d4af37'; g.stroke();
    const shown = t < reveal ? Math.floor(Math.random() * Math.max(99, o.winner * 2)) + 1 : o.winner;
    g.fillStyle = t < reveal ? '#7a1428' : '#b31b34'; g.font = `bold ${String(shown).length > 3 ? 120 : 160}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(shown), 0, 8); g.textBaseline = 'alphabetic';
    g.restore();
    if (t >= reveal) {
      wrap('¡NÚMERO GANADOR!', 1100, 58, '#d4af37');
      for (const p of confetti) { p.y += p.v; p.r += 0.1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    } else wrap('Sorteo en directo…', 1100, 44, 'rgba(255,255,255,.8)');
    g.font = '24px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.55)'; g.textAlign = 'center';
    g.fillText('Sorteo verificable · PBL Sorteos', W / 2, H - 50);
    await new Promise((r) => setTimeout(r, 1000 / FPS));
  }
  rec.stop();
  return done;
}
