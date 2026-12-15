// Sonido generado en el navegador con Web Audio: sin archivos ni licencias.
// Los navegadores exigen un toque del usuario antes de reproducir audio:
// llama a unlock() desde un botón ("Entrar al sorteo").

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let suspense: { stop: () => void } | null = null;
let muted = false;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
  }
  void ctx.resume();
}
export const isUnlocked = () => ctx !== null && ctx.state === 'running';
export function setMuted(m: boolean) {
  muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05);
}
export const isMuted = () => muted;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.25) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, start + dur);
  o.connect(g).connect(master);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function noiseHit(start: number, dur: number, vol: number, freq = 900) {
  if (!ctx || !master) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(start);
}

/**
 * Fondo de suspense hasta `endsAt` (ms de reloj local): pulso grave + redoble de
 * caja que se acelera en los últimos segundos. `intensity` 1 = número estrella.
 */
export function startSuspense(endsAt: number, intensity = 1) {
  stopSuspense();
  if (!ctx) return;
  let stopped = false;
  let timer = 0;
  const schedule = () => {
    if (stopped || !ctx) return;
    const remaining = (endsAt - Date.now()) / 1000;
    if (remaining <= 0) return;
    const now = ctx.currentTime;
    // Pulso grave cada segundo (latido)
    if (remaining > 3) {
      tone(55, now, 0.35, 'sine', 0.35 * intensity);
      tone(82.4, now + 0.5, 0.25, 'sine', 0.15 * intensity);
    }
    // Redoble: más denso cuanto menos queda
    const rate = remaining > 3 ? 4 : remaining > 1.5 ? 12 : 20;
    for (let i = 0; i < rate; i++) noiseHit(now + i / rate, 0.05, (remaining > 3 ? 0.08 : 0.18) * intensity, 1800);
    timer = window.setTimeout(schedule, 1000);
  };
  schedule();
  suspense = { stop: () => { stopped = true; clearTimeout(timer); } };
}

export function stopSuspense() {
  suspense?.stop();
  suspense = null;
}

/** Golpe al aparecer un número. */
export function revealHit() {
  if (!ctx) return;
  const t = ctx.currentTime;
  noiseHit(t, 0.4, 0.5, 300);
  tone(196, t, 0.6, 'square', 0.15);
  tone(392, t + 0.05, 0.5, 'triangle', 0.15);
}

/** Fanfarria de ganador. */
export function fanfare() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.1;
  const notes: [number, number, number][] = [
    [523.25, 0, 0.18], [523.25, 0.2, 0.18], [523.25, 0.4, 0.18], [659.25, 0.6, 0.5],
    [587.33, 1.15, 0.18], [659.25, 1.35, 0.18], [783.99, 1.55, 1.2],
  ];
  for (const [f, s, d] of notes) {
    tone(f, t + s, d + 0.2, 'sawtooth', 0.12);
    tone(f / 2, t + s, d + 0.2, 'triangle', 0.12);
  }
  for (const f of [261.63, 329.63, 392, 523.25]) tone(f, t + 1.55, 2, 'triangle', 0.08);
  for (let i = 0; i < 8; i++) noiseHit(t + 1.55 + i * 0.06, 0.3, 0.25, 6000);
}
