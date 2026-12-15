/**
 * Motor de sonido 100% sintetizado con Web Audio (no requiere archivos).
 * - Efectos: click, select, correct, wrong, pass, bonus, tick, lock, reveal, whoosh, start, win, whistle.
 * - Música: archivo propio (URL) o una melodía alegre generada en tiempo real.
 */

export type Sfx =
  | 'click'
  | 'select'
  | 'correct'
  | 'wrong'
  | 'pass'
  | 'bonus'
  | 'tick'
  | 'lock'
  | 'reveal'
  | 'whoosh'
  | 'start'
  | 'win'
  | 'whistle'
  | 'lifeline';

const MUTE_KEY = 'playhugs:muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
const listeners = new Set<(m: boolean) => void>();

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master! };
}

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
  if (fileMusic) fileMusic.muted = m;
  listeners.forEach((fn) => fn(m));
}

export function onMuteChange(fn: (m: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Desbloquea el audio en el primer gesto del usuario. */
export function unlockAudio() {
  audio();
}

function tone(
  freq: number,
  start: number,
  dur: number,
  opts: { type?: OscillatorType; gain?: number; slideTo?: number; attack?: number; dest?: AudioNode } = {},
) {
  const a = audio();
  if (!a) return;
  const { type = 'sine', gain = 0.25, slideTo, attack = 0.01, dest = a.out } = opts;
  const t = a.ctx.currentTime + start;
  const osc = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
function noise(start: number, dur: number, opts: { gain?: number; freq?: number; q?: number; sweepTo?: number; dest?: AudioNode } = {}) {
  const a = audio();
  if (!a) return;
  const { gain = 0.2, freq = 1200, q = 1, sweepTo, dest = a.out } = opts;
  if (!noiseBuf) {
    noiseBuf = a.ctx.createBuffer(1, a.ctx.sampleRate, a.ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.ctx.currentTime + start;
  const src = a.ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = a.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.05, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/** Acorde sostenido suave con trémolo (volumen que ondula a `tremHz`). */
function pad(freqs: number[], start: number, dur: number, tremHz: number) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + start;
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.15);
  g.gain.setValueAtTime(0.09, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const trem = a.ctx.createGain();
  trem.gain.value = 0.75;
  const lfo = a.ctx.createOscillator();
  const lfoG = a.ctx.createGain();
  lfo.frequency.value = tremHz;
  lfoG.gain.value = 0.25;
  lfo.connect(lfoG).connect(trem.gain);
  trem.connect(g).connect(a.out);
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
  freqs.forEach((f, i) => {
    const o = a.ctx.createOscillator();
    o.type = i % 2 ? 'sine' : 'triangle';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 4; // leve desafinación = brillo
    o.connect(trem);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}

const N = (semi: number) => 440 * Math.pow(2, (semi - 9) / 12); // semi 0 = C4

export function play(s: Sfx) {
  if (!audio()) return;
  switch (s) {
    case 'click':
      tone(880, 0, 0.06, { type: 'triangle', gain: 0.15 });
      break;
    case 'select':
      // "Bloop" amable de dos notas ascendentes (tercera mayor)
      tone(N(16), 0, 0.12, { type: 'triangle', gain: 0.16 });
      tone(N(20), 0.07, 0.2, { type: 'triangle', gain: 0.16 });
      tone(N(28), 0.07, 0.25, { type: 'sine', gain: 0.05 });
      break;
    case 'correct':
      [0, 4, 7, 12].forEach((n, i) => tone(N(n + 12), i * 0.08, 0.25, { type: 'triangle', gain: 0.22 }));
      tone(N(24), 0.32, 0.5, { type: 'sine', gain: 0.15 });
      break;
    case 'wrong':
      tone(220, 0, 0.25, { type: 'sawtooth', gain: 0.15, slideTo: 160 });
      tone(165, 0.22, 0.45, { type: 'sawtooth', gain: 0.15, slideTo: 90 });
      break;
    case 'pass':
      noise(0, 0.35, { gain: 0.25, freq: 600, sweepTo: 3000, q: 2 });
      tone(N(7), 0, 0.12, { type: 'triangle', gain: 0.15 });
      tone(N(2), 0.12, 0.2, { type: 'triangle', gain: 0.15 });
      break;
    case 'bonus':
      for (let i = 0; i < 10; i++) tone(N(12 + ((i * 5) % 24)), i * 0.05, 0.25, { type: 'sine', gain: 0.12 });
      tone(N(36), 0.5, 0.6, { type: 'triangle', gain: 0.1 });
      break;
    case 'tick':
      tone(1500, 0, 0.03, { type: 'square', gain: 0.06 });
      break;
    case 'lock': {
      // Selección de respuesta: alegre pero en suspenso (aún no se sabe si es correcta).
      // 1) Destello ascendente en escala pentatónica (suena feliz, nunca "equivocado").
      [0, 2, 4, 7, 9, 12, 14].forEach((n, i) =>
        tone(N(n + 12), i * 0.05, 0.3, { type: 'triangle', gain: 0.1 }),
      );
      // 2) Acorde suspendido (Do-Fa-Sol) que queda flotando sin resolver, con trémolo suave = misterio.
      pad([N(12), N(17), N(19), N(24)], 0.3, 1.2, 7);
      // 3) Brillo de "magia" que sube.
      noise(0.3, 1.0, { gain: 0.05, freq: 3000, sweepTo: 9000, q: 2 });
      tone(N(31), 0.55, 0.5, { type: 'sine', gain: 0.05 });
      tone(N(36), 0.8, 0.5, { type: 'sine', gain: 0.04 });
      break;
    }
    case 'reveal':
      noise(0, 0.25, { gain: 0.15, freq: 4000, q: 0.7 });
      tone(N(19), 0.02, 0.4, { type: 'sine', gain: 0.15 });
      break;
    case 'whoosh':
      noise(0, 0.45, { gain: 0.18, freq: 300, sweepTo: 2500, q: 1.5 });
      break;
    case 'start':
      [0, 4, 7, 12, 16].forEach((n, i) => tone(N(n), i * 0.07, 0.3, { type: 'square', gain: 0.08 }));
      tone(N(19), 0.38, 0.6, { type: 'triangle', gain: 0.18 });
      break;
    case 'win': {
      const seq = [0, 4, 7, 12, 7, 12, 16, 19, 24];
      seq.forEach((n, i) => tone(N(n + 12), i * 0.11, 0.35, { type: 'triangle', gain: 0.2 }));
      [0, 4, 7].forEach((n) => tone(N(n + 24), 1.0, 1.2, { type: 'sine', gain: 0.12 }));
      break;
    }
    case 'whistle': {
      // Silbato: tono agudo con trino
      const a = audio()!;
      const t = a.ctx.currentTime;
      const osc = a.ctx.createOscillator();
      const lfo = a.ctx.createOscillator();
      const lfoG = a.ctx.createGain();
      const g = a.ctx.createGain();
      osc.frequency.value = 2400;
      lfo.frequency.value = 28;
      lfoG.gain.value = 140;
      lfo.connect(lfoG).connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.setValueAtTime(0.18, t + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(g).connect(a.out);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.75);
      lfo.stop(t + 0.75);
      break;
    }
    case 'lifeline':
      [12, 7, 12, 19].forEach((n, i) => tone(N(n), i * 0.09, 0.2, { type: 'square', gain: 0.07 }));
      noise(0.1, 0.4, { gain: 0.1, freq: 2000, sweepTo: 500 });
      break;
  }
}

/* ------------------------------------------------------------------ */
/*                              MÚSICA                                 */
/* ------------------------------------------------------------------ */

let fileMusic: HTMLAudioElement | null = null;
let synthTimer: number | null = null;
let synthBus: GainNode | null = null;

/** Progresión alegre I–V–vi–IV en Do mayor */
const CHORDS = [
  [0, 4, 7],
  [7, 11, 14],
  [9, 12, 16],
  [5, 9, 12],
];
const MELODY = [12, 16, 19, 16, 14, 19, 23, 19, 16, 21, 24, 21, 17, 21, 24, 26];

export interface MusicOptions {
  url?: string;
  volume?: number;
}

export function startMusic({ url, volume = 0.7 }: MusicOptions = {}) {
  stopMusic(0);
  const a = audio();
  if (url) {
    fileMusic = new Audio(url);
    fileMusic.loop = true;
    fileMusic.volume = volume;
    fileMusic.muted = muted;
    fileMusic.currentTime = 0;
    fileMusic.play().catch(() => {
      // Si falla la URL, usamos la música sintetizada
      fileMusic = null;
      startSynth(volume);
    });
    return;
  }
  if (a) startSynth(volume);
}

function startSynth(volume: number) {
  const a = audio();
  if (!a) return;
  synthBus = a.ctx.createGain();
  synthBus.gain.value = volume * 0.8;
  synthBus.connect(a.out);
  const bus = synthBus;
  const bpm = 132;
  const step = 60 / bpm / 2; // corcheas
  let next = a.ctx.currentTime + 0.05;
  let i = 0;

  const schedule = () => {
    if (!ctx || synthBus !== bus) return;
    while (next < ctx.currentTime + 0.2) {
      const rel = next - ctx.currentTime;
      const bar = Math.floor(i / 8) % CHORDS.length;
      const beat = i % 8;
      const chord = CHORDS[bar];
      // Bajo saltarín
      if (beat % 2 === 0) tone(N(chord[beat % 4 === 0 ? 0 : 2] - 24), rel, step * 1.6, { type: 'triangle', gain: 0.35, dest: bus });
      // Bombo
      if (beat % 4 === 0) tone(150, rel, 0.18, { type: 'sine', gain: 0.6, slideTo: 45, dest: bus });
      // Caja / palmas
      if (beat % 4 === 2) noise(rel, 0.12, { gain: 0.25, freq: 1800, q: 0.8, dest: bus });
      // Hi-hat
      noise(rel, 0.04, { gain: 0.08, freq: 8000, q: 1, dest: bus });
      // Acordes staccato en contratiempo
      if (beat % 2 === 1) chord.forEach((n) => tone(N(n), rel, step * 0.7, { type: 'square', gain: 0.035, dest: bus }));
      // Melodía
      const m = MELODY[(i + bar * 3) % MELODY.length] + (bar === 2 ? -3 : bar === 3 ? -2 : 0);
      if (beat !== 7) tone(N(m), rel, step * 0.9, { type: 'triangle', gain: 0.12, dest: bus });
      next += step;
      i++;
    }
  };
  schedule();
  synthTimer = window.setInterval(schedule, 40);
}

/** Detiene la música (con un pequeño fundido). */
export function stopMusic(fade = 0.15) {
  if (synthTimer !== null) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
  if (synthBus && ctx) {
    const bus = synthBus;
    bus.gain.setTargetAtTime(0, ctx.currentTime, Math.max(0.001, fade / 3));
    setTimeout(() => bus.disconnect(), fade * 1000 + 300);
    synthBus = null;
  }
  if (fileMusic) {
    const fm = fileMusic;
    fileMusic = null;
    if (fade <= 0) {
      fm.pause();
    } else {
      const v0 = fm.volume;
      const t0 = performance.now();
      const fadeStep = () => {
        const k = 1 - (performance.now() - t0) / (fade * 1000);
        if (k <= 0) {
          fm.pause();
          return;
        }
        fm.volume = v0 * k;
        requestAnimationFrame(fadeStep);
      };
      fadeStep();
    }
  }
}
