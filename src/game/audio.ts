import { SONS, Synth } from "./sons";

// Efeitos sonoros 100% sintetizados em Web Audio — nada de arquivo de áudio externo.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted = false;
let synth: Synth | null = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    synth = new Synth(ctx, master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

export function setMuted(m: boolean) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export function isMuted() {
  return muted;
}

// som próprio de cada habilidade (receitas em sons.ts)
export function som(id: string) {
  if (!synth || muted || !SONS[id]) return;
  SONS[id](synth.novo());
}

function noiseBurst(dur: number, f0: number, f1: number, q: number, vol: number, type: BiquadFilterType = "bandpass", delay = 0) {
  if (!ctx || !master || !noise || muted) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

function tone(dur: number, f0: number, f1: number, vol: number, type: OscillatorType = "square", delay = 0) {
  if (!ctx || !master || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  // interface: couro, metal leve e papel
  click() {
    tone(0.05, 1500, 900, 0.05, "triangle");
    noiseBurst(0.03, 3200, 2200, 1.4, 0.1);
  },
  open() {
    noiseBurst(0.13, 700, 1900, 0.8, 0.2);
  },
  close() {
    noiseBurst(0.11, 1700, 600, 0.8, 0.16);
  },
  coin() {
    tone(0.09, 2300, 2500, 0.07, "triangle");
    tone(0.12, 3100, 3000, 0.05, "triangle", 0.05);
  },
  swing(pitch = 1) {
    noiseBurst(0.16, 900 * pitch, 3800 * pitch, 1.2, 0.35);
  },
  heavySwing() {
    noiseBurst(0.26, 400, 2400, 0.9, 0.45);
  },
  // bigorna: três batidas e o brilho; falha: pancada surda e estalo
  forge() {
    for (const [d, k] of [[0, 1], [0.16, 1.06], [0.34, 1.5]]) tone(0.3, 1700 * k, 1500 * k, 0.1, "triangle", d), noiseBurst(0.07, 4200, 1800, 1.5, 0.25, "bandpass", d);
    tone(0.5, 2600, 3400, 0.05, "sine", 0.4);
  },
  crack() {
    noiseBurst(0.25, 1400, 160, 0.7, 0.6);
    tone(0.35, 210, 60, 0.25, "square", 0.04);
  },
  rare() {
    for (let i = 0; i < 4; i++) tone(0.5, [784, 988, 1175, 1568][i], [784, 988, 1175, 1568][i], 0.09, "triangle", i * 0.09);
  },
  bow() {
    noiseBurst(0.09, 2400, 700, 2.2, 0.3);
    tone(0.12, 190, 90, 0.2, "triangle");
  },
  magic(k = 1) {
    tone(0.22, 700 * k, 1300 * k, 0.09, "sine");
    noiseBurst(0.2, 2200 * k, 900 * k, 1.6, 0.16);
  },
  zap() {
    noiseBurst(0.22, 5200, 900, 0.5, 0.5);
    tone(0.16, 1900, 220, 0.12, "sawtooth");
  },
  hit(heavy = false) {
    noiseBurst(heavy ? 0.2 : 0.12, 2600, 500, 0.8, heavy ? 0.7 : 0.5);
    tone(heavy ? 0.22 : 0.12, heavy ? 160 : 220, 50, heavy ? 0.5 : 0.32, "square");
  },
  slam() {
    noiseBurst(0.6, 600, 60, 0.7, 0.9, "lowpass");
    tone(0.5, 110, 30, 0.7, "sine");
  },
  jump() {
    tone(0.12, 260, 520, 0.12, "square");
  },
  land() {
    noiseBurst(0.12, 500, 120, 0.8, 0.25, "lowpass");
  },
  roll() {
    noiseBurst(0.3, 300, 1200, 0.6, 0.25);
  },
  dash() {
    noiseBurst(0.3, 3000, 600, 0.7, 0.5);
    tone(0.25, 900, 200, 0.12, "sawtooth");
  },
  whirl() {
    noiseBurst(0.14, 1400, 2600, 2, 0.22);
  },
  charge() {
    tone(0.5, 200, 900, 0.14, "sawtooth");
    tone(0.5, 302, 1350, 0.08, "square", 0.02);
  },
  release() {
    noiseBurst(0.5, 4000, 300, 0.6, 0.6);
    tone(0.45, 1200, 120, 0.22, "sawtooth");
  },
  ko() {
    tone(0.35, 520, 90, 0.25, "square");
  },
  respawn() {
    tone(0.12, 400, 800, 0.12, "triangle");
    tone(0.16, 600, 1200, 0.1, "triangle", 0.08);
  },
};
