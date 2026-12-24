import ACERTO from "./acerto.json";
import { audio, daqui, volumes, type Lugar } from "./audio";
import { Synth } from "./sons";

// O som do lugar: camas contínuas (vento, folhas, água, fogo, caverna) que mudam de volume devagar, e o que acontece de vez em
// quando por cima (passarinho, grilo, goteira, madeira que range). Tudo sintetizado na hora; quem decide o quanto é o sonoplasta.ts.
export type Cama = "vento" | "folhas" | "agua" | "fogo" | "caverna";
const { random: rnd } = Math;

class Mesa {
  private g = {} as Record<Cama, { g: GainNode; p: StereoPannerNode }>;
  readonly s: Synth;
  constructor(private c: AudioContext, out: AudioNode) {
    this.s = new Synth(c, out);
    // ruído rosa de 9 s que emenda nele mesmo
    const n = c.sampleRate * 9, x = c.sampleRate, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), w = new Float32Array(n + x);
      let a = 0, e = 0, f = 0;
      for (let i = 0; i < n + x; i++) { const r = rnd() * 2 - 1; a = 0.99765 * a + r * 0.099, (e = 0.963 * e + r * 0.2965), (f = 0.57 * f + r * 1.0526); w[i] = (a + e + f + r * 0.1848) * 0.12; }
      for (let i = 0; i < n; i++) d[i] = i < x ? w[i] * Math.sqrt(i / x) + w[n + i] * Math.sqrt(1 - i / x) : w[i];
    }
    const cama = (nome: Cama, f: [BiquadFilterType, number, number][], ondas: [number, number][], vel = 1) => {
      const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), corpo = c.createGain();
      src.buffer = b, (src.loop = true), (src.playbackRate.value = vel);
      let no: AudioNode = src;
      for (const [tipo, hz, q] of f) { const k = c.createBiquadFilter(); k.type = tipo, (k.frequency.value = hz), (k.Q.value = q); no.connect(k), (no = k); }
      no.connect(corpo).connect(g).connect(p).connect(out);
      // rajadas: ondas lentas que não casam entre si
      for (const [hz, v] of ondas) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = hz, (og.gain.value = v); o.connect(og).connect(corpo.gain); o.start(); }
      g.gain.value = 0;
      src.start(0, rnd() * 8);
      this.g[nome] = { g, p };
    };
    cama("vento", [["lowpass", 520, 0.6], ["highpass", 70, 0.5]], [[0.071, 0.34], [0.113, 0.26], [0.29, 0.1]], 0.9);
    cama("folhas", [["bandpass", 3400, 0.45], ["lowpass", 7200, 0.5]], [[0.083, 0.36], [0.19, 0.24]], 1);
    cama("agua", [["bandpass", 900, 0.35], ["highpass", 180, 0.5]], [[0.37, 0.08], [1.7, 0.07]], 1.25);
    cama("fogo", [["lowpass", 380, 0.7]], [[3.1, 0.2], [7.3, 0.14]], 0.8);
    cama("caverna", [["lowpass", 170, 0.8], ["highpass", 34, 0.5]], [[0.047, 0.3]], 0.5);
  }
  nivel(nome: Cama, v: number, pan = 0) {
    const q = this.g[nome], t = this.c.currentTime;
    q.g.gain.setTargetAtTime(v, t, 0.8), q.p.pan.setTargetAtTime(pan, t, 0.5);
  }
}
let mesa: Mesa | null = null;
export function mesaAmbiente() {
  const a = audio();
  if (!a) return null;
  return (mesa ??= new Mesa(a.ctx, a.canais.ambiente));
}
export function silencio() {
  if (mesa) for (const c of ["vento", "folhas", "agua", "fogo", "caverna"] as Cama[]) mesa.nivel(c, 0);
}

// ---------------------------------------------------------------- o que acontece de vez em quando
type Coisa = (s: Synth, v: number) => void;
const f = (a: number, b: number) => a + rnd() * (b - a);
const CANTOS: Coisa[] = [
  // três jeitos de passarinho: trinado, duas notas que repetem, e um que desce
  (s, v) => { const b = f(3200, 4600), n = 5 + Math.floor(rnd() * 6); for (let i = 0; i < n; i++) s.tom(i * 0.075, 0.055, b * (i % 2 ? 1.12 : 1), b * (i % 2 ? 1.02 : 1.16), 0.055 * v, { a: 0.012, eco: 0.5 }); },
  (s, v) => { const b = f(2300, 3200), n = 2 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) s.tom(i * 0.42, 0.13, b, b * 1.24, 0.06 * v, { a: 0.02, eco: 0.6 }), s.tom(i * 0.42 + 0.16, 0.17, b * 0.84, b * 0.8, 0.055 * v, { a: 0.02, eco: 0.6 }); },
  (s, v) => { const b = f(4200, 5400); for (let i = 0; i < 6; i++) s.tom(i * 0.13 - i * i * 0.006, 0.09, b * 0.93 ** i, b * 0.86 ** i * 0.9, 0.05 * v, { a: 0.01, eco: 0.5 }); },
];
const berra = (s: Synth, t: number, d: number, c: number[], v: number, vogal: [number, number, number], rouco: number, eco = 0.6) => s.voz(t, d, c, v, { vogal, rouco, eco });
export const COISAS = {
  passaro: (s, v) => CANTOS[Math.floor(rnd() * CANTOS.length)](s, v),
  pomba: (s, v) => { for (const t of [0, 0.42, 0.95]) s.tom(t, 0.3, 410, 385, 0.06 * v, { tipo: "triangle", a: 0.07, eco: 0.5 }); },
  // grilo: três raspadas, sempre no mesmo passo
  grilo: (s, v) => { const b = f(4100, 4700); for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) s.tom(k * 0.62 + i * 0.042, 0.032, b, b, 0.03 * v, { a: 0.006, eco: 0.15 }); },
  coruja: (s, v) => { for (const [t, d] of [[0, 0.22], [0.42, 0.16], [0.62, 0.55]]) s.tom(t, d, 372, 338, 0.12 * v, { a: 0.05, eco: 1 }), s.tom(t, d, 744, 676, 0.014 * v, { a: 0.05, eco: 1 }); },
  sapo: (s, v) => { for (let i = 0; i < 3; i++) berra(s, i * 0.44, 0.24, [f(118, 150), 104], 0.14 * v, [340, 760, 1700], 1, 0.4); },
  corvo: (s, v) => { const n = 1 + Math.floor(rnd() * 3), b = f(380, 470); for (let i = 0; i < n; i++) berra(s, i * 0.36, 0.24, [b, b * 1.16, b * 0.9], 0.17 * v, [950, 1750, 2900], 1, 1); },
  gaviao: (s, v) => { s.tom(0, 0.9, 2700, 1750, 0.045 * v, { tipo: "triangle", a: 0.06, eco: 1 }), s.tom(0, 0.7, 4050, 2600, 0.014 * v, { a: 0.06, eco: 1 }); },
  caoLonge: (s, v) => { const n = 2 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) berra(s, i * 0.4 + rnd() * 0.1, 0.16, [230, 300, 180], 0.14 * v, [600, 1200, 2500], 0.8, 1); },
  // uivo de vento em fresta
  uivo: (s, v) => { const b = f(330, 460); s.rui(0, 3.6, b, b * 1.35, 0.13 * v, { q: 14, a: 1.7, eco: 1 }), s.rui(0.4, 3.4, b * 1.5, b * 1.9, 0.07 * v, { q: 16, a: 1.8, eco: 1 }); },
  goteira: (s, v) => { const b = f(700, 1300), n = rnd() < 0.3 ? 2 : 1; for (let i = 0; i < n; i++) s.tom(i * f(0.18, 0.3), 0.07, b, b * 1.9, 0.12 * v, { a: 0.002, eco: 1 }), s.tom(i * 0.2 + 0.02, 0.16, b * 2.1, b * 2, 0.02 * v, { a: 0.002, eco: 1 }); },
  pedrinha: (s, v) => { for (let i = 0; i < 5; i++) s.rui(i * 0.09 + rnd() * 0.05, 0.03, f(900, 2600), 500, 0.24 * v * (1 - i / 7), { q: 3, a: 0.001, eco: 1 }); },
  madeira: (s, v) => { const b = f(80, 130); for (let i = 0; i < 9; i++) s.tom(i * 0.055 + rnd() * 0.02, 0.045, b + i * 4, b + i * 4 + 9, 0.13 * v, { tipo: "sawtooth", corta: 700, a: 0.006, eco: 0.7 }); },
  picareta: (s, v) => { for (let i = 0; i < 3; i++) s.metal(i * 0.95, f(820, 940), 0.4, 0.05 * v, 1), s.baque(i * 0.95, 0.5, 0.08 * v); },
  rato: (s, v) => { for (let i = 0; i < 3; i++) s.tom(i * 0.09, 0.05, 3300, 4100, 0.03 * v, { tipo: "triangle", a: 0.005, eco: 0.6 }); s.estalos(0, 0.5, 6, 0.07 * v, 3200); },
  // o malho dos ogros, lá longe: pedra e tambor
  malho: (s, v) => { for (const t of [0, 1.6, 3.2]) s.baque(t, 2, 0.3 * v), s.tom(t + 0.02, 0.35, 620, 600, 0.03 * v, { a: 0.002, eco: 1 }), s.pedra(t + 0.02, 0.2, 0.07 * v); },
  // conversa de feira: gente falando longe, sem palavra
  conversa: (s, v) => { const b = f(105, 215), n = 4 + Math.floor(rnd() * 7); let t = 0; for (let i = 0; i < n; i++) { const d = f(0.09, 0.2), p = b * f(0.88, 1.2); berra(s, t, d, [p, p * f(0.9, 1.1)], 0.06 * v, [f(420, 760), f(950, 1700), 2500], 0.12, 0.6); t += d + f(0.01, 0.09); } },
  bigorna: (s, v) => { const n = 3 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) s.metal(i * 0.52, 760 + (i % 2) * 30, 0.5, 0.2 * v, 0.6), s.baque(i * 0.52, 0.5, 0.2 * v); },
  estalo: (s, v) => { s.estalos(0, 0.5, 4 + Math.floor(rnd() * 5), 0.3 * v, 2300), rnd() < 0.3 && s.baque(rnd() * 0.3, 0.3, 0.12 * v); },
  // bichos mansos
  galinha: (s, v) => { const n = 2 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) berra(s, i * 0.21, 0.1, [520, 640, 470], 0.14 * v, [950, 1900, 3000], 0.35, 0.2); if (rnd() < 0.3) berra(s, n * 0.21, 0.4, [560, 860, 720], 0.16 * v, [950, 1900, 3000], 0.35, 0.3); },
  galo: (s, v) => { [[0, 0.16, 620, 760], [0.2, 0.16, 760, 900], [0.4, 0.8, 1040, 700]].forEach(([t, d, a, b]) => berra(s, t, d, [a, (a + b) / 2 + 60, b], 0.2 * v, [1000, 2000, 3100], 0.3, 0.8)); },
  ovelha: (s, v) => berra(s, 0, f(0.5, 0.8), [f(320, 400), 390, 345], 0.17 * v, [720, 1550, 2700], 0.7, 0.4),
  vaca: (s, v) => berra(s, 0, 1.2, [124, 176, 168, 112], 0.24 * v, [420, 850, 2100], 0.25, 0.6),
  cao: (s, v) => { for (let i = 0; i < 2; i++) berra(s, i * 0.26, 0.15, [270, 360, 210], 0.24 * v, [640, 1280, 2600], 0.7, 0.3); },
  cavalo: (s, v) => { s.rui(0, 0.5, 420, 250, 0.18 * v, { q: 0.8, a: 0.03, eco: 0.2 }), rnd() < 0.3 && [0.7, 0.95].forEach((t) => s.baque(t, 0.5, 0.2 * v)); },
  pato: (s, v) => { for (let i = 0; i < 3; i++) berra(s, i * 0.24, 0.14, [300, 330, 250], 0.17 * v, [800, 1500, 2700], 0.85, 0.3); },
} satisfies Record<string, Coisa>;
export type CoisaId = keyof typeof COISAS;

export function acontece(id: CoisaId, onde?: Lugar, vol = 1) {
  const m = mesaAmbiente(), a = audio();
  if (!m || a!.ctx.state !== "running" || volumes.mudo || !volumes.ambiente) return;
  const [pan, v] = onde ? daqui(onde, 15) : [f(-0.75, 0.75), 1];
  if (v * vol > 0.03) (COISAS as Record<string, Coisa>)[id](m.s.novo(pan, v * ((ACERTO.amb as Record<string, number>)[id] ?? 1)), vol);
}
