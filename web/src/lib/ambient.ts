// Sonidos y música de PBL Sorteos, generados al momento (sin ficheros ni derechos de autor).
// Los navegadores solo dejan sonar algo después de que el usuario toque la pantalla.

const KEY = 'clubsorteo.sonido';
interface Prefs { music: boolean; effects: boolean; volume: number }
const DEFAULT: Prefs = { music: false, effects: true, volume: 0.6 };

export function soundPrefs(): Prefs {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT; }
}
export function setSoundPrefs(p: Partial<Prefs>) {
  const next = { ...soundPrefs(), ...p };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
  if (next.music) void startMusic(); else stopMusic();
  if (master) master.gain.value = next.volume;
  window.dispatchEvent(new Event('clubsorteo-sound'));
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function audio(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = soundPrefs().volume; master.connect(ctx.destination);
  }
  return ctx;
}

function tone(freq: number, start: number, dur: number, gain = 0.25, type: OscillatorType = 'sine') {
  const a = audio(); if (!a || !master) return;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(gain, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(master); o.start(start); o.stop(start + dur + 0.05);
}

/** Sonido de «nuevo aviso»: dos campanitas. */
export function playNotify() {
  if (!soundPrefs().effects) return;
  const a = audio(); if (!a || a.state !== 'running') return;
  const t = a.currentTime;
  tone(1318.5, t, 0.35, 0.18, 'triangle'); tone(1760, t + 0.12, 0.5, 0.15, 'triangle');
}

/** Sonidos de recompensa, distintos del aviso: compra (caja registradora), cofre (brillo que sube) y premio (monedas). */
export function playReward(kind: 'buy' | 'chest' | 'prize' = 'prize') {
  if (!soundPrefs().effects) return;
  const a = audio(); if (!a) return;
  void a.resume().then(() => {
    if (a.state !== 'running') return;
    const t = a.currentTime;
    if (kind === 'buy') { tone(987.8, t, 0.12, 0.16, 'square'); tone(1318.5, t + 0.08, 0.35, 0.14, 'triangle'); }
    else if (kind === 'chest') { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, t + i * 0.06, 0.5, 0.11, 'sine')); }
    else { [1567.98, 2093, 1567.98, 2637].forEach((f, i) => tone(f, t + i * 0.07, 0.18, 0.1, 'triangle')); }
  }).catch(() => {});
}

/** Sonido de entrada futbolero (2 s): silbato del árbitro, murmullo de grada y redoble de bombo con palmas. */
export function playIntro() {
  if (!soundPrefs().effects) return;
  const a = audio(); if (!a || !master) return;
  void a.resume().then(() => {
    if (a.state !== 'running' || !master) return;
    const out = master;
    const t = a.currentTime + 0.03;
    // Grada: ruido filtrado que crece y se apaga
    const len = Math.floor(a.sampleRate * 2.2);
    const buf = a.createBuffer(1, len, a.sampleRate); const d = buf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
    const crowd = a.createBufferSource(); crowd.buffer = buf;
    const cf = a.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 700; cf.Q.value = 0.5;
    const cg = a.createGain(); cg.gain.setValueAtTime(0.0001, t);
    cg.gain.linearRampToValueAtTime(0.22, t + 1.1); cg.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    crowd.connect(cf); cf.connect(cg); cg.connect(out); crowd.start(t);
    // Silbato: tono agudo con trino
    const w = a.createOscillator(); const wg = a.createGain(); const lfo = a.createOscillator(); const lg = a.createGain();
    w.type = 'sine'; w.frequency.value = 3000; lfo.frequency.value = 32; lg.gain.value = 130;
    lfo.connect(lg); lg.connect(w.frequency);
    wg.gain.setValueAtTime(0.0001, t); wg.gain.linearRampToValueAtTime(0.16, t + 0.03);
    wg.gain.setValueAtTime(0.16, t + 0.32); wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    w.connect(wg); wg.connect(out); w.start(t); lfo.start(t); w.stop(t + 0.5); lfo.stop(t + 0.5);
    // Bombo de grada «tum, tum, tum-tum-tum» con palmas
    const hit = (when: number, f: number, v: number) => {
      const o = a.createOscillator(); const g = a.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f * 1.8, when); o.frequency.exponentialRampToValueAtTime(f, when + 0.12);
      g.gain.setValueAtTime(v, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
      o.connect(g); g.connect(out); o.start(when); o.stop(when + 0.3);
    };
    [0.55, 0.95, 1.35, 1.58, 1.8].forEach((x, k) => hit(t + x, 70, k < 3 ? 0.5 : 0.4));
    [0.75, 1.15, 1.45, 1.69].forEach((x) => tone(1800, t + x, 0.05, 0.08, 'square'));
  }).catch(() => {});
}

// ---- Música de fondo: ambiente sobrio y continuo (sin percusión ni sobresaltos) ----
// Acordes largos y suaves con un filtro cálido, y alguna nota aislada de «piano» muy baja.
// Acompaña sin llamar la atención: no hay golpes, subidas bruscas ni melodías pegadizas.
let musicTimer: number | undefined;
let musicGain: GainNode | null = null;
let musicFilter: BiquadFilterNode | null = null;
// Lam7 – Famaj7 – Domaj7 – Sol6 (notas graves y medias, voicings abiertos)
const PADS: readonly (readonly number[])[] = [
  [110.0, 164.81, 196.0, 261.63],   // La · Mi · Sol · Do
  [87.31, 130.81, 164.81, 220.0],   // Fa · Do · Mi · La
  [130.81, 196.0, 246.94, 329.63],  // Do · Sol · Si · Mi
  [98.0, 146.83, 196.0, 246.94],    // Sol · Re · Sol · Si
];
const CHORD_SECONDS = 8;

function padVoice(a: AudioContext, out: AudioNode, f: number, t: number, dur: number, gain: number) {
  // Dos osciladores ligeramente desafinados = sonido de «cuerdas» lejano
  [0, 3].forEach((cents, i) => {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = cents;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 2.5);           // entrada lenta
    g.gain.setValueAtTime(gain, t + dur - 2.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.5);   // salida que se funde con el siguiente acorde
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 1.6);
  });
}

function softKey(a: AudioContext, out: AudioNode, f: number, t: number) {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 3.6);
}

export async function startMusic(force = false) {
  if ((!force && !soundPrefs().music) || musicTimer) return;
  const a = audio(); if (!a || !master) return;
  try { await a.resume(); } catch { return; }
  if (a.state !== 'running') return;
  musicFilter = a.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 1200; musicFilter.Q.value = 0.3;
  musicGain = a.createGain(); musicGain.gain.value = 0.0001;
  musicFilter.connect(musicGain); musicGain.connect(master);
  musicGain.gain.exponentialRampToValueAtTime(0.16, a.currentTime + 4);
  let bar = 0;
  const play = () => {
    if (!musicGain || !musicFilter || !ctx) return;
    const t0 = ctx.currentTime + 0.05;
    const chord = PADS[bar % PADS.length];
    chord.forEach((f, i) => padVoice(ctx!, musicFilter!, f, t0, CHORD_SECONDS, i === 0 ? 0.05 : 0.03));
    // Dos notas sueltas por acorde, en posiciones tranquilas
    softKey(ctx, musicFilter, chord[2] * 2, t0 + 2);
    if (bar % 2 === 0) softKey(ctx, musicFilter, chord[3] * 2, t0 + 5.5);
    bar++;
  };
  play(); musicTimer = window.setInterval(play, CHORD_SECONDS * 1000);
}

export function stopMusic() {
  window.clearInterval(musicTimer); musicTimer = undefined;
  if (musicGain && ctx) { const g = musicGain; g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.5); setTimeout(() => g.disconnect(), 1800); }
  musicGain = null; musicFilter = null;
}

/** Arranca el audio en el primer toque (requisito de los navegadores). */
export const audioRunning = () => ctx?.state === 'running';

export function armAudioOnFirstTouch() {
  const go = () => {
    const a = audio(); void a?.resume();
    if (soundPrefs().music) void startMusic();
    window.removeEventListener('pointerdown', go);
  };
  window.addEventListener('pointerdown', go);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); else if (soundPrefs().music && ctx?.state === 'running') void startMusic(); });
}
