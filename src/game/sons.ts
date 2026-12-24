// Sintetizador dos golpes: cada camada é um material (lâmina no ar, metal, terra, fogo, gelo, raio, voz, corda) e
// cada habilidade é uma receita com as suas, no mesmo tempo do gesto. Nada de arquivo de áudio.
const { random: rnd, max } = Math;
type Tipo = OscillatorType;

export class Synth {
  private ruido: AudioBuffer;
  private seco: GainNode;
  private sala: GainNode;
  private t0 = 0;
  private k = 1; // afinação deste uso: nunca sai duas vezes igual
  private molhado: GainNode;
  private dir: AudioNode; // por onde sai este uso: no meio, ou de um lado e mais longe
  private rev: AudioNode;
  constructor(private c: BaseAudioContext, out: AudioNode) {
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    this.ruido = b;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14, (comp.ratio.value = 5), (comp.attack.value = 0.002), (comp.release.value = 0.16);
    const vol = c.createGain();
    vol.gain.value = 1.15;
    comp.connect(vol).connect(out);
    this.seco = c.createGain();
    this.seco.connect(comp);
    // eco curto de campo aberto com pedra em volta
    const ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.3), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0, lp = 0; i < q.length; i++) { const u = i / q.length; lp += ((rnd() * 2 - 1) - lp) * (0.6 - u * 0.45); q[i] = lp * (1 - u) ** 3.2; } }
    const conv = c.createConvolver();
    conv.buffer = ir;
    this.sala = c.createGain();
    const wet = c.createGain();
    wet.gain.value = 0.55;
    this.sala.connect(conv).connect(wet).connect(comp);
    this.molhado = wet;
    this.dir = this.seco, (this.rev = this.sala);
  }
  // pan: −1 esquerda, 1 direita; vol: distância. Longe chega mais eco do que som
  novo(pan = 0, vol = 1) {
    this.t0 = this.c.currentTime + 0.005;
    this.k = 0.96 + rnd() * 0.08;
    this.dir = this.seco, (this.rev = this.sala);
    if (pan || vol !== 1) {
      const lado = (v: number, para: AudioNode) => { const g = this.c.createGain(), p = this.c.createStereoPanner(); g.gain.value = v, (p.pan.value = max(-1, Math.min(1, pan))); g.connect(p).connect(para); return g; };
      this.dir = lado(vol, this.seco), (this.rev = lado(vol ** 0.7, this.sala));
    }
    return this;
  }
  // quanto o lugar responde: campo aberto, ou pedra em volta
  local(eco: number) {
    this.molhado.gain.setTargetAtTime(eco, this.c.currentTime, 0.4);
  }
  private saida(g: GainNode, eco: number) {
    g.connect(this.dir);
    if (eco) { const w = this.c.createGain(); w.gain.value = eco; g.connect(w).connect(this.rev); }
  }
  // envelope: sobe em `a`, cai até `d`
  private env(t: number, a: number, d: number, v: number) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(max(0.0002, v), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    return g;
  }
  private filt(tipo: BiquadFilterType, t: number, f0: number, f1: number, d: number, q: number) {
    const f = this.c.createBiquadFilter();
    f.type = tipo, (f.Q.value = q);
    f.frequency.setValueAtTime(max(30, f0 * this.k), t);
    f.frequency.exponentialRampToValueAtTime(max(30, f1 * this.k), t + d);
    return f;
  }
  rui(t: number, d: number, f0: number, f1: number, v: number, o: { q?: number; tipo?: BiquadFilterType; a?: number; eco?: number } = {}) {
    const T = this.t0 + t, s = this.c.createBufferSource(), banda = !o.tipo, g = this.env(T, o.a ?? 0.008, d, banda ? v * (1.7 + (o.q ?? 1) * 0.55) : v); // a banda estreita deixa passar pouco: compensa
    s.buffer = this.ruido;
    s.connect(this.filt(o.tipo ?? "bandpass", T, f0, f1, d, o.q ?? 1)).connect(g);
    this.saida(g, o.eco ?? 0.15);
    s.start(T, rnd()), s.stop(T + d + 0.05);
  }
  tom(t: number, d: number, f0: number, f1: number, v: number, o: { tipo?: Tipo; a?: number; eco?: number; corta?: number } = {}) {
    const T = this.t0 + t, s = this.c.createOscillator(), g = this.env(T, o.a ?? 0.006, d, v);
    s.type = o.tipo ?? "sine";
    s.frequency.setValueAtTime(max(20, f0 * this.k), T);
    s.frequency.exponentialRampToValueAtTime(max(20, f1 * this.k), T + d);
    o.corta ? s.connect(this.filt("lowpass", T, o.corta, o.corta * 0.6, d, 0.7)).connect(g) : s.connect(g);
    this.saida(g, o.eco ?? 0.2);
    s.start(T), s.stop(T + d + 0.05);
  }
  // lâmina no ar: o som incha no meio do golpe e passa
  corte(t: number, d: number, tam = 1, v = 0.5) {
    this.rui(t, d, 500 / tam, 3000 / tam, v, { q: 1.3, a: d * 0.45, eco: 0.12 });
    this.rui(t + d * 0.12, d * 0.8, 2600 / tam, 6400 / tam, v * 0.35, { q: 2.2, a: d * 0.35 });
    this.tom(t, d, 170 / tam, 300 / tam, v * 0.12, { tipo: "triangle", a: d * 0.45 });
  }
  // aço: parciais que não casam entre si
  metal(t: number, f: number, d: number, v: number, eco = 0.5) {
    [1, 1.51, 2.76, 4.07, 5.4, 8.93].forEach((m, i) => this.tom(t, d / (1 + i * 0.35), f * m, f * m * 0.996, (v * 0.5) / (1 + i * 0.7), { eco, a: 0.002 }));
    this.rui(t, 0.05, 6500, 4000, v * 0.7, { q: 0.8, a: 0.002 });
  }
  // pancada surda no corpo ou no chão
  baque(t: number, tam = 1, v = 0.8) {
    this.tom(t, 0.16 + 0.2 * tam, 150 / tam ** 0.4, 36, v * 0.7, { a: 0.003, eco: 0.12 });
    this.rui(t, 0.07 + 0.07 * tam, 1500, 260, v * 0.6, { tipo: "lowpass", q: 0.5, a: 0.002 });
  }
  // terra e pedra se partindo
  pedra(t: number, d = 0.5, v = 0.6) {
    this.rui(t, d, 700, 90, v, { tipo: "lowpass", q: 0.8, a: 0.004, eco: 0.35 });
    for (let i = 0; i < 9; i++) this.rui(t + 0.02 + rnd() * d * 0.8, 0.03 + rnd() * 0.05, 500 + rnd() * 2200, 300, v * 0.5 * (1 - i / 12), { q: 3, a: 0.002 });
  }
  estalos(t: number, d: number, n: number, v: number, f = 2600) {
    for (let i = 0; i < n; i++) this.rui(t + rnd() * d, 0.012 + rnd() * 0.03, f * (0.5 + rnd()), f * 0.4, v * (0.4 + rnd() * 0.6), { q: 2, a: 0.001 });
  }
  fogo(t: number, d: number, v = 0.5) {
    this.rui(t, d, 380, 1100, v, { q: 0.6, a: d * 0.22, eco: 0.25 });
    this.rui(t, d, 130, 80, v * 0.9, { tipo: "lowpass", q: 0.7, a: d * 0.15 });
    this.estalos(t, d, Math.round(d * 26), v * 0.55);
  }
  explode(t: number, tam = 1, v = 0.9) {
    this.tom(t, 0.5 * tam + 0.2, 95, 26, v, { a: 0.003, eco: 0.3 });
    this.rui(t, 0.55 * tam + 0.15, 3200, 110, v * 0.85, { tipo: "lowpass", q: 0.6, a: 0.003, eco: 0.5 });
    this.rui(t + 0.05, 0.9 * tam, 420, 60, v * 0.5, { tipo: "lowpass", q: 0.6, a: 0.05, eco: 0.5 });
  }
  gelo(t: number, v = 0.4, n = 7) {
    for (let i = 0; i < n; i++) { const f = 1900 + rnd() * 3600; this.tom(t + rnd() * 0.13, 0.16 + rnd() * 0.3, f, f * 0.985, v * (0.25 + rnd() * 0.25), { eco: 0.6, a: 0.002 }); }
    this.rui(t, 0.16, 7200, 3400, v * 0.8, { q: 0.9, a: 0.002 });
    this.estalos(t, 0.3, 9, v * 0.6, 5200);
  }
  raio(t: number, v = 0.6) {
    this.rui(t, 0.09, 8200, 1800, v, { q: 0.5, a: 0.001, eco: 0.3 });
    for (let i = 0; i < 6; i++) this.rui(t + 0.02 + i * 0.026 + rnd() * 0.012, 0.03, 5200 * (0.5 + rnd()), 1200, v * 0.7 * (1 - i / 8), { q: 1.4, a: 0.001 });
    this.tom(t, 0.22, 1500, 90, v * 0.24, { tipo: "sawtooth", a: 0.001, corta: 3600 });
  }
  trovao(t: number, v = 0.6) {
    this.rui(t, 1.1, 420, 50, v, { tipo: "lowpass", q: 0.6, a: 0.03, eco: 0.7 });
    this.tom(t, 0.7, 62, 30, v * 0.7, { a: 0.02 });
  }
  // sinos e brilho
  sinos(t: number, fs: number[], passo = 0.05, d = 0.7, v0 = 0.14) {
    const v = v0 * 1.7;
    fs.forEach((f, i) => (this.tom(t + i * passo, d, f, f, v, { eco: 0.8, a: 0.004 }), this.tom(t + i * passo, d * 0.5, f * 2.01, f * 2, v * 0.4, { eco: 0.8, a: 0.004 })));
  }
  // acorde que enche o ar, como um coro
  coro(t: number, fs: number[], d = 1, v0 = 0.1, claro = 1600) {
    const v = v0 * 1.5;
    for (const f of fs) for (const x of [0.994, 1.006]) this.tom(t, d, f * x, f * x, v, { tipo: "sawtooth", a: d * 0.35, corta: claro, eco: 0.9 });
  }
  arcano(t: number, d: number, f0: number, f1: number, v0 = 0.2) {
    const v = v0 * 1.7;
    this.tom(t, d, f0, f1, v, { a: d * 0.3, eco: 0.7 });
    this.tom(t, d, f0 * 1.5, f1 * 1.52, v * 0.5, { tipo: "triangle", a: d * 0.4, eco: 0.7 });
    this.rui(t, d, f0 * 4, f1 * 4, v * 0.5, { q: 4, a: d * 0.4, eco: 0.5 });
  }
  corda(t: number, tam = 1, v = 0.5) {
    this.tom(t, 0.16, 230 / tam, 120 / tam, v, { tipo: "triangle", a: 0.002 });
    this.tom(t, 0.09, 690 / tam, 420 / tam, v * 0.35, { tipo: "sawtooth", a: 0.001, corta: 2600 });
    this.rui(t, 0.035, 3600, 1500, v * 0.7, { q: 1, a: 0.001 });
  }
  flecha(t: number, d = 0.22, v = 0.25) {
    this.rui(t, d, 5200, 2200, v, { q: 3.4, a: d * 0.2 });
  }
  range(t: number, d: number, v = 0.12) {
    for (let i = 0; i < 6; i++) this.tom(t + (i / 6) * d, 0.04, 260 + i * 34, 300 + i * 34, v, { tipo: "sawtooth", corta: 1200, a: 0.004, eco: 0 });
  }
  passo(t: number, v = 0.35) {
    this.rui(t, 0.09, 700, 180, v, { tipo: "lowpass", q: 0.7, a: 0.002 });
  }
  bolhas(t: number, d: number, n: number, v = 0.2) {
    for (let i = 0; i < n; i++) { const f = 240 + rnd() * 520; this.tom(t + rnd() * d, 0.08, f, f * 2.1, v * (0.5 + rnd() * 0.5), { a: 0.006, eco: 0.1 }); }
  }
  // garganta: serra e ruído passando por três formantes, com a voz tremendo quando é urro
  voz(t: number, d: number, curva: number[], v = 0.5, o: { vogal?: [number, number, number]; rouco?: number; eco?: number } = {}) {
    const c = this.c, T = this.t0 + t, src = c.createGain(), out = this.env(T, d * 0.12, d, v * 1.7), rouco = o.rouco ?? 0.5;
    for (const x of [1, 1.007, 0.5]) {
      const s = c.createOscillator();
      s.type = "sawtooth";
      s.frequency.setValueAtTime(curva[0] * x * this.k, T);
      curva.slice(1).forEach((f, i) => s.frequency.linearRampToValueAtTime(f * x * this.k, T + (d * (i + 1)) / (curva.length - 1)));
      const g = c.createGain();
      g.gain.value = x === 0.5 ? 0.6 : 0.5;
      s.connect(g).connect(src);
      s.start(T), s.stop(T + d + 0.05);
    }
    const n = c.createBufferSource(), ng = c.createGain();
    n.buffer = this.ruido, (ng.gain.value = 0.5 * rouco);
    n.connect(ng).connect(src);
    n.start(T, rnd() * 0.8), n.stop(T + d + 0.05);
    const trem = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    trem.gain.value = 1 - rouco * 0.4, (lfo.type = "square"), (lfo.frequency.value = 31 + rnd() * 8), (lg.gain.value = rouco * 0.4);
    lfo.connect(lg).connect(trem.gain);
    lfo.start(T), lfo.stop(T + d + 0.05);
    src.connect(trem);
    (o.vogal ?? [650, 1080, 2400]).forEach((f, i) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = "bandpass", (b.frequency.value = f), (b.Q.value = 5 + i * 2), (g.gain.value = [1.6, 1, 0.5][i]); trem.connect(b).connect(g).connect(out); });
    this.saida(out, o.eco ?? 0.35);
  }
}

type S = Synth;
export const SONS: Record<string, (s: S) => void> = {
  // golpe automático de cada arma
  "auto-greatsword": (s) => s.corte(0.09, 0.22, 1.5, 0.4),
  "auto-katana": (s) => (s.corte(0.1, 0.13, 0.8, 0.36), s.tom(0.12, 0.2, 2900, 2860, 0.03, { eco: 0.4 })),
  "auto-sword": (s) => s.corte(0.1, 0.16, 1, 0.36),
  "auto-mace": (s) => s.corte(0.09, 0.2, 1.8, 0.38),
  "auto-axe": (s) => s.corte(0.09, 0.24, 1.9, 0.42),
  "auto-axes": (s) => s.corte(0.1, 0.15, 1.3, 0.36),
  "auto-bow": (s) => (s.range(0.02, 0.1, 0.05), s.corda(0.16, 1, 0.32), s.flecha(0.17, 0.2, 0.16)),
  "auto-crossbow": (s) => (s.corda(0.16, 1.4, 0.36), s.rui(0.16, 0.03, 2400, 900, 0.4), s.flecha(0.17, 0.16, 0.16), s.range(0.4, 0.14, 0.05)),
  "auto-staff": (s) => (s.corte(0.06, 0.14, 1.6, 0.16), s.arcano(0.15, 0.2, 620, 1100, 0.12)),
  "auto-wand": (s) => s.arcano(0.13, 0.16, 980, 1700, 0.1),

  // ---- Guerreiro
  brutal: (s) => (s.voz(0.03, 0.2, [130, 180, 150], 0.22, { rouco: 0.4 }), s.corte(0.1, 0.13, 1.9, 0.6), s.baque(0.2, 1.7, 0.9), s.pedra(0.21, 0.5, 0.55), s.metal(0.2, 310, 0.9, 0.5), s.metal(0.21, 437, 0.5, 0.25)),
  giro: (s) => { for (let i = 0; i < 3; i++) s.corte(0.08 + i * 0.16, 0.2, 1.5 - i * 0.12, 0.46); s.rui(0.06, 0.62, 300, 1500, 0.3, { q: 0.8, a: 0.3, eco: 0.2 }); s.metal(0.2, 520, 0.35, 0.14); },
  rasteira: (s) => (s.passo(0.06, 0.4), s.corte(0.12, 0.2, 1.2, 0.42), s.rui(0.13, 0.32, 1600, 500, 0.4, { q: 0.7, a: 0.08 }), s.baque(0.21, 0.8, 0.6)),
  quebra: (s) => (s.rui(0.09, 0.1, 2800, 4200, 0.25, { q: 5 }), s.corte(0.13, 0.12, 1.3, 0.5), s.metal(0.2, 430, 0.8, 0.5), s.metal(0.23, 610, 0.5, 0.28), s.rui(0.21, 0.35, 5200, 1200, 0.4, { q: 0.7 }), s.baque(0.2, 1, 0.7)),
  investida: (s) => { for (let i = 0; i < 4; i++) s.passo(i * 0.055, 0.4); s.rui(0, 0.3, 300, 2600, 0.36, { q: 0.9, a: 0.2 }); s.rui(0.17, 0.1, 5200, 2400, 0.4, { q: 2.4, a: 0.01 }); s.metal(0.2, 820, 0.35, 0.22); s.baque(0.21, 1.1, 0.85); },
  grito: (s) => (s.voz(0.24, 0.72, [150, 235, 225, 170], 0.75, { vogal: [720, 1180, 2600], rouco: 0.45, eco: 0.7 }), s.baque(0.26, 1.4, 0.5), s.coro(0.26, [147, 220, 294], 0.8, 0.045, 1100)),
  triplo: (s) => (s.corte(0.13, 0.13, 1.1, 0.45), s.metal(0.2, 640, 0.2, 0.18), s.corte(0.33, 0.13, 0.95, 0.48), s.metal(0.4, 760, 0.2, 0.2), s.rui(0.54, 0.09, 6000, 2600, 0.5, { q: 2.6 }), s.metal(0.6, 960, 0.45, 0.34), s.baque(0.6, 1.2, 0.85)),
  fio: (s) => (s.rui(0.22, 0.36, 2600, 7400, 0.34, { q: 7, a: 0.2, eco: 0.5 }), s.tom(0.22, 0.36, 1700, 3300, 0.07, { a: 0.25, eco: 0.8 }), s.metal(0.57, 1480, 1.1, 0.3, 0.9)),
  linha: (s) => { s.corte(0.09, 0.13, 1.7, 0.6); s.baque(0.18, 1.6, 0.95); for (let i = 0; i < 5; i++) s.pedra(0.18 + i * 0.05, 0.3, 0.4 - i * 0.03); s.rui(0.18, 0.4, 900, 2600, 0.34, { q: 1.2, a: 0.1 }); },
  ombro: (s) => (s.passo(0.04), s.passo(0.12), s.rui(0.05, 0.16, 400, 1300, 0.3, { a: 0.1 }), s.voz(0.12, 0.16, [120, 150, 110], 0.25), s.baque(0.2, 1.3, 1), s.rui(0.2, 0.09, 1100, 420, 0.5, { q: 1.4, a: 0.002 }), [0.22, 0.25, 0.29].map((t) => s.metal(t, 700 + t * 900, 0.08, 0.14, 0.1))),
  pele: (s) => { s.metal(0.26, 190, 0.7, 0.32); s.pedra(0.26, 0.4, 0.4); for (let i = 0; i < 7; i++) s.metal(0.34 + i * 0.035, 520 + i * 90, 0.16, 0.1, 0.3); s.metal(0.58, 260, 1.4, 0.5, 0.9); s.baque(0.58, 1.3, 0.6); },
  abalo: (s) => (s.voz(0.12, 0.2, [150, 200, 160], 0.2), s.rui(0.16, 0.17, 1800, 500, 0.35, { a: 0.1 }), s.metal(0.32, 380, 0.5, 0.3), s.explode(0.32, 1.1, 0.9), s.pedra(0.34, 0.9, 0.7)),

  // ---- Paladino
  sagrado: (s) => (s.sinos(0.04, [1047, 1319, 1568], 0.04, 0.5, 0.1), s.corte(0.13, 0.12, 1.1, 0.46), s.baque(0.2, 1.3, 0.8), s.coro(0.18, [262, 330, 392, 523], 0.8, 0.055, 2400), s.metal(0.2, 700, 0.6, 0.2, 0.8)),
  consagrar: (s) => (s.metal(0.24, 520, 0.9, 0.3, 0.9), s.baque(0.24, 1.2, 0.7), s.coro(0.26, [196, 294, 392, 494], 1.7, 0.06, 1500), s.sinos(0.32, [784, 988, 1175, 1568], 0.09, 1.1, 0.07)),
  pancada: (s) => (s.rui(0.09, 0.12, 500, 1500, 0.32, { a: 0.08 }), s.metal(0.2, 240, 0.9, 0.75, 0.5), s.metal(0.205, 388, 0.5, 0.35), s.baque(0.2, 1.5, 1)),
  arremesso: (s) => { s.rui(0.06, 0.12, 600, 2400, 0.4, { a: 0.06 }); for (let i = 0; i < 9; i++) s.rui(0.12 + i * 0.055, 0.06, 1500 + (i % 2) * 700, 2600, 0.24 * (1 - i / 12), { q: 3, a: 0.02 }); s.metal(0.2, 900, 0.3, 0.3); },
  cura: (s) => (s.sinos(0.1, [523, 659, 784, 1047, 1319], 0.11, 1.1, 0.12), s.coro(0.1, [262, 330, 392], 1.5, 0.05, 1300), s.arcano(0.3, 0.8, 500, 1000, 0.06)),
  escudo: (s) => (s.arcano(0.06, 0.28, 220, 660, 0.18), s.metal(0.27, 330, 1.2, 0.34, 1), s.coro(0.27, [220, 330, 440, 660], 1.1, 0.055, 2000)),
  julgamento: (s) => (s.rui(0, 0.2, 5200, 900, 0.4, { q: 1.4, a: 0.15, eco: 0.5 }), s.metal(0.2, 560, 1.1, 0.42, 1), s.explode(0.2, 0.8, 0.8), s.coro(0.2, [147, 220, 294, 440], 1.2, 0.07, 2200)),
  fulgor: (s) => (s.rui(0.16, 0.18, 3000, 6800, 0.5, { q: 4, a: 0.05, eco: 0.3 }), s.estalos(0.17, 0.18, 14, 0.3, 5200), s.fogo(0.32, 0.7, 0.42), s.metal(0.33, 1180, 0.8, 0.16, 0.8)),
  aurora: (s) => (s.corte(0.1, 0.2, 1, 0.42), s.sinos(0.14, [880, 1109, 1319, 1760, 2217], 0.03, 0.8, 0.09), s.coro(0.13, [220, 277, 330, 440], 0.9, 0.055, 3000), s.rui(0.14, 0.42, 1200, 5400, 0.26, { q: 0.9, a: 0.1, eco: 0.6 })),
  graca: (s) => (s.rui(0.12, 0.09, 4200, 1600, 0.4, { q: 2, a: 0.04 }), s.baque(0.2, 1, 0.8), s.metal(0.2, 740, 0.4, 0.22), s.sinos(0.3, [1568, 1319, 1047, 1319], 0.08, 0.8, 0.09)),
  bencao: (s) => (s.metal(0.3, 165, 1.5, 0.45, 1), s.baque(0.3, 1.3, 0.7), s.sinos(0.42, [659, 784, 988], 0.13, 1, 0.09), s.coro(0.34, [165, 247, 330], 1.2, 0.05, 1200)),
  clarao: (s) => (s.arcano(0, 0.2, 300, 1900, 0.2), s.rui(0.2, 0.7, 9000, 1500, 0.5, { q: 0.5, a: 0.004, eco: 0.8 }), s.sinos(0.2, [1760, 2093, 2637, 3520], 0.012, 1.1, 0.09), s.baque(0.2, 1.5, 0.7), s.coro(0.2, [294, 440, 587], 0.9, 0.05, 3600)),

  // ---- Caçadora
  certeiro: (s) => (s.range(0.0, 0.15, 0.13), s.corda(0.16, 1.15, 0.7), s.flecha(0.17, 0.32, 0.42), s.baque(0.17, 0.8, 0.35), s.tom(0.17, 0.25, 1900, 700, 0.06, { eco: 0.5 })),
  chuva: (s) => { s.range(0.03, 0.16, 0.1); for (let i = 0; i < 3; i++) s.corda(0.22 + i * 0.022, 1 - i * 0.08, 0.4), s.flecha(0.23 + i * 0.02, 0.34, 0.24); for (let i = 0; i < 16; i++) s.flecha(0.5 + i * 0.09 + rnd() * 0.05, 0.12, 0.12), s.rui(0.6 + i * 0.09 + rnd() * 0.05, 0.05, 900, 260, 0.2, { tipo: "lowpass" }); },
  perna: (s) => (s.corda(0.16, 0.9, 0.5), s.flecha(0.17, 0.14, 0.3), s.rui(0.34, 0.12, 1500, 300, 0.4, { q: 0.8 }), s.voz(0.36, 0.16, [210, 150], 0.12, { rouco: 0.7 })),
  perfurante: (s) => (s.range(0, 0.14, 0.15), s.corda(0.17, 1.6, 0.8), s.rui(0.17, 0.42, 7200, 1300, 0.46, { q: 1.8, a: 0.01, eco: 0.4 }), s.tom(0.17, 0.4, 1300, 260, 0.14, { tipo: "sawtooth", corta: 2600, eco: 0.4 }), s.baque(0.17, 1.2, 0.5)),
  recuo: (s) => (s.passo(0.06, 0.5), s.rui(0.08, 0.3, 500, 1900, 0.34, { a: 0.14 }), s.corte(0.14, 0.16, 1.4, 0.2), s.passo(0.36, 0.5), s.passo(0.4, 0.3)),
  marca: (s) => (s.arcano(0.16, 0.42, 420, 880, 0.13), s.tom(0.58, 0.5, 1400, 1390, 0.12, { eco: 0.8 }), s.tom(0.66, 0.6, 932, 925, 0.12, { eco: 0.8 }), s.baque(0.58, 0.8, 0.3)),
  trio: (s) => { for (let i = 0; i < 3; i++) s.corda(0.16 + i * 0.2, 1.05 - i * 0.12, 0.52), s.flecha(0.17 + i * 0.2, 0.18, 0.3), i && s.range(0.06 + i * 0.2, 0.08, 0.06); },
  // o grito de uma águia lá no alto
  aguia: (s) => { for (const [t, v] of [[0.18, 0.16], [0.52, 0.1]]) s.tom(t, 0.36, 2700, 1750, v, { tipo: "triangle", eco: 1, a: 0.02 }), s.tom(t, 0.34, 2780, 1700, v * 0.5, { tipo: "sawtooth", eco: 1, corta: 4200, a: 0.03 }); s.rui(0.1, 0.9, 700, 1500, 0.1, { q: 0.8, a: 0.4, eco: 0.5 }); },
  explosiva: (s) => (s.estalos(0, 0.16, 8, 0.24, 3600), s.corda(0.17, 1.3, 0.62), s.rui(0.17, 0.36, 1200, 2600, 0.36, { q: 1.2, a: 0.03 }), s.estalos(0.2, 0.3, 10, 0.2, 3000)),
  "explosiva!": (s) => (s.explode(0, 0.9, 0.95), s.fogo(0.06, 0.7, 0.34), s.pedra(0.04, 0.5, 0.3)),
  veneno: (s) => (s.corda(0.17, 0.85, 0.46), s.flecha(0.18, 0.16, 0.28), s.bolhas(0.36, 0.7, 16, 0.2), s.rui(0.36, 0.7, 4200, 2200, 0.2, { q: 0.8, a: 0.06 })),
  espinhos: (s) => (s.passo(0.12, 0.4), s.metal(0.28, 900, 0.14, 0.24, 0.15), s.range(0.33, 0.12, 0.09), s.metal(0.5, 640, 0.3, 0.42, 0.25), s.baque(0.5, 0.6, 0.4)),
  sumico: (s) => (s.rui(0.05, 0.6, 2800, 260, 0.44, { q: 0.8, a: 0.2, eco: 0.6 }), s.tom(0.06, 0.6, 420, 70, 0.16, { a: 0.2, eco: 0.7 }), s.rui(0.36, 0.5, 900, 200, 0.24, { tipo: "lowpass", a: 0.05 })),

  // ---- Bárbaro
  machadada: (s) => (s.voz(0.02, 0.24, [105, 150, 125], 0.34, { rouco: 0.7 }), s.corte(0.11, 0.13, 2.2, 0.65), s.baque(0.2, 2.2, 1), s.pedra(0.2, 1.1, 0.95), s.tom(0.2, 0.11, 420, 190, 0.5, { tipo: "triangle", a: 0.002 }), s.rui(0.2, 0.09, 900, 300, 0.7, { q: 2 })),
  ceifada: (s) => (s.corte(0.09, 0.32, 2.1, 0.7), s.corte(0.17, 0.2, 1.3, 0.35), [0.18, 0.22, 0.26].map((t) => s.baque(t, 0.9, 0.55))),
  berro: (s) => (s.voz(0.16, 0.8, [115, 205, 190, 130], 0.95, { vogal: [780, 1250, 2500], rouco: 0.85, eco: 0.6 }), s.baque(0.18, 1.8, 0.6), s.rui(0.18, 0.7, 500, 200, 0.3, { tipo: "lowpass", a: 0.1 })),
  "machado-voa": (s) => { s.voz(0.05, 0.15, [125, 160], 0.22, { rouco: 0.7 }); s.corte(0.1, 0.1, 1.6, 0.5); for (let i = 0; i < 12; i++) s.rui(0.17 + i * 0.07, 0.07, 420 + (i % 2) * 260, 1100, 0.34 * (1 - Math.abs(i - 5) / 9), { q: 2.2, a: 0.03 }); s.passo(1.02, 0.4); },
  salto: (s) => (s.voz(0.05, 0.3, [120, 190, 170], 0.34, { rouco: 0.7 }), s.passo(0.07, 0.6), s.rui(0.1, 0.3, 300, 1500, 0.34, { a: 0.2 }), s.corte(0.32, 0.1, 2, 0.5)),
  "salto!": (s) => (s.explode(0, 1.1, 1), s.pedra(0.02, 1, 0.85), s.baque(0, 2.4, 1)),
  furia: (s) => (s.baque(0.22, 1.1, 0.95), s.baque(0.42, 1.1, 1), s.voz(0.56, 0.62, [120, 215, 180], 0.8, { rouco: 0.9 }), s.fogo(0.58, 0.6, 0.32)),
  dilacerar: (s) => (s.corte(0.13, 0.1, 1.5, 0.45), s.baque(0.2, 1, 0.8), [0, 0.05, 0.1].map((t) => s.rui(0.25 + t, 0.14, 3400, 700, 0.5, { q: 1.6, a: 0.01 })), s.rui(0.3, 0.3, 700, 250, 0.4, { tipo: "lowpass", a: 0.03 })),
  "sede-guerra": (s) => { s.arcano(0.08, 0.5, 700, 140, 0.15); for (const t of [0.3, 0.42, 0.72, 0.84]) s.tom(t, 0.12, 74, 40, 0.75, { a: 0.006 }); s.voz(0.52, 0.45, [85, 70], 0.4, { rouco: 1, vogal: [420, 800, 2100] }); },
  frenesi: (s) => { for (let i = 0; i < 4; i++) s.corte(0.13 + i * 0.2, 0.13, 1.7 - i * 0.12, 0.5), s.baque(0.2 + i * 0.2, 0.8 + i * 0.25, 0.65 + i * 0.1), s.voz(0.12 + i * 0.2, 0.12, [110 + i * 18, 140 + i * 22], 0.2, { rouco: 0.8 }); s.pedra(0.8, 0.4, 0.4); },
  "totem-brasa": (s) => (s.baque(0.21, 1.6, 1), s.pedra(0.21, 0.5, 0.5), s.fogo(0.24, 0.9, 0.5), [0.4, 0.55, 0.7].map((t) => (s.tom(t, 0.18, 130, 78, 0.5), s.rui(t, 0.05, 900, 400, 0.24))), s.voz(0.3, 0.6, [98, 98, 92], 0.2, { rouco: 0.3, vogal: [430, 720, 2200] })),
  "pele-urso": (s) => (s.voz(0.2, 0.85, [62, 96, 84, 58], 0.95, { rouco: 1, vogal: [380, 760, 1900] }), s.baque(0.5, 1.7, 0.9), s.baque(0.78, 1.9, 1)),
  rugido: (s) => (s.rui(0, 0.18, 500, 1300, 0.24, { a: 0.14 }), s.voz(0.19, 1, [70, 130, 118, 60], 1.15, { rouco: 1, vogal: [520, 980, 2100], eco: 0.8 }), s.voz(0.2, 0.9, [52, 88, 76, 46], 0.7, { rouco: 1, vogal: [340, 700, 1700] }), s.explode(0.2, 0.7, 0.45)),

  // ---- Mago
  dardo: (s) => (s.rui(0.05, 0.12, 700, 2600, 0.3, { a: 0.09 }), s.fogo(0.16, 0.3, 0.5), s.tom(0.16, 0.2, 820, 300, 0.12, { tipo: "triangle" })),
  nova: (s) => (s.arcano(0.02, 0.3, 500, 1500, 0.15), s.baque(0.32, 1.4, 0.8), s.gelo(0.32, 0.5, 14), s.rui(0.32, 0.8, 6200, 900, 0.42, { q: 0.6, a: 0.005, eco: 0.7 })),
  raios: (s) => (s.raio(0.09, 0.45), s.raio(0.2, 0.85), s.trovao(0.2, 0.7), s.raio(0.36, 0.5), s.raio(0.52, 0.4)),
  estaca: (s) => (s.gelo(0.02, 0.22, 6), s.rui(0.16, 0.2, 3800, 1700, 0.4, { q: 2, a: 0.02 }), s.gelo(0.38, 0.6, 12), s.baque(0.38, 1, 0.75)),
  "passo-arcano": (s) => (s.tom(0, 0.12, 300, 2400, 0.2, { a: 0.01, eco: 0.6 }), s.rui(0, 0.1, 900, 6200, 0.34, { q: 1.2, a: 0.05 }), s.tom(0.12, 0.26, 2000, 420, 0.16, { eco: 0.8 }), s.sinos(0.12, [1568, 2093], 0.04, 0.5, 0.07)),
  "escudo-magico": (s) => (s.arcano(0.1, 0.5, 330, 990, 0.13), s.sinos(0.14, [660, 880, 990, 1320], 0.12, 0.8, 0.06), s.arcano(0.6, 0.8, 440, 430, 0.18), s.metal(0.6, 880, 1, 0.12, 1)),
  bola: (s) => (s.rui(0, 0.15, 260, 1200, 0.4, { a: 0.13 }), s.fogo(0.15, 0.55, 0.75), s.baque(0.165, 1.2, 0.6)),
  "bola!": (s) => (s.explode(0, 1.05, 1), s.fogo(0.04, 0.9, 0.5)),
  foco: (s) => (s.coro(0.1, [196, 294, 440], 1.3, 0.05, 1500), s.sinos(0.2, [587, 740, 880, 1175, 1480], 0.12, 1, 0.07), s.arcano(0.12, 0.8, 200, 800, 0.1)),
  meteoro: (s) => (s.arcano(0.1, 0.8, 90, 260, 0.26), s.rui(0.3, 0.72, 300, 2800, 0.5, { q: 1, a: 0.66, eco: 0.5 }), s.tom(0.3, 0.7, 900, 170, 0.14, { tipo: "sawtooth", corta: 1800, a: 0.4 }), s.fogo(0.4, 0.6, 0.3)),
  "meteoro!": (s) => (s.explode(0, 1.9, 1.25), s.trovao(0.03, 0.9), s.pedra(0.02, 1.4, 0.9), s.fogo(0.12, 1.2, 0.5)),
  orbe: (s) => (s.arcano(0, 0.16, 180, 520, 0.2), s.tom(0.16, 0.95, 130, 92, 0.34, { a: 0.08, eco: 0.5 }), s.arcano(0.16, 0.9, 392, 262, 0.14), s.rui(0.16, 0.9, 900, 400, 0.18, { q: 3, a: 0.2, eco: 0.5 })),
  familiar: (s) => (s.sinos(0.12, [1175, 1397, 1760], 0.12, 0.6, 0.06), s.arcano(0.4, 0.4, 700, 1760, 0.1), s.sinos(0.66, [1760, 2349, 2093, 2794], 0.07, 0.8, 0.08)),
  prisao: (s) => { s.arcano(0.02, 0.24, 260, 700, 0.18); for (let i = 0; i < 6; i++) s.metal(0.1 + i * 0.03, 1100 + rnd() * 900, 0.1, 0.12, 0.3); },
  "prisao!": (s) => { for (let i = 0; i < 9; i++) s.metal(i * 0.022, 620 + rnd() * 900, 0.16, 0.24, 0.4); s.metal(0.16, 210, 0.9, 0.5, 0.8); s.baque(0.16, 1.2, 0.7); s.arcano(0.05, 0.7, 330, 160, 0.16); },

  // ---- nível 30 e 40
  provocar: (s) => (s.voz(0.24, 0.12, [150, 190, 140], 0.3, { rouco: 0.4 }), s.voz(0.44, 0.14, [160, 210, 150], 0.36, { rouco: 0.4 }), s.corte(0.56, 0.12, 1.2, 0.36), s.voz(0.6, 0.34, [170, 230, 190, 150], 0.62, { rouco: 0.55, vogal: [700, 1150, 2500] }), s.metal(0.63, 720, 0.6, 0.24, 0.6), s.baque(0.63, 1, 0.5)),
  folego: (s) => (s.metal(0.16, 300, 0.4, 0.2), s.baque(0.16, 0.7, 0.4), [0.18, 0.5].forEach((t) => s.rui(t, 0.22, 1300, 500, 0.3, { q: 0.9, a: 0.05 })), s.rui(0.62, 0.26, 500, 2200, 0.36, { q: 0.9, a: 0.2 }), s.voz(0.84, 0.3, [120, 165, 150], 0.36, { rouco: 0.5 }), s.coro(0.84, [196, 294, 392], 1.6, 0.05, 1500), s.sinos(0.9, [659, 784, 988], 0.12, 0.9, 0.06)),
  sangria: (s) => (s.corte(0.12, 0.12, 1.1, 0.5), s.baque(0.2, 0.9, 0.7), s.rui(0.21, 0.22, 4200, 900, 0.5, { q: 1.4, a: 0.02 }), s.metal(0.2, 980, 0.35, 0.18), s.rui(0.3, 0.34, 600, 220, 0.44, { tipo: "lowpass", a: 0.03 }), s.bolhas(0.36, 0.4, 7, 0.1)),
  contra: (s) => (s.corte(0.1, 0.12, 0.9, 0.26), s.metal(0.27, 560, 1.1, 0.44, 0.8), s.metal(0.275, 845, 0.7, 0.24, 0.8), s.baque(0.27, 0.8, 0.5), s.tom(0.3, 1, 1130, 1120, 0.07, { a: 0.05, eco: 0.9 })),
  revide: (s) => (s.metal(0.0, 900, 0.16, 0.3, 0.3), s.corte(0.07, 0.1, 0.8, 0.5), s.metal(0.16, 620, 0.3, 0.32), s.baque(0.16, 0.9, 0.7)),
  avanco: (s) => { for (let i = 0; i < 4; i++) s.passo(i * 0.055, 0.45), s.metal(0.02 + i * 0.055, 480, 0.06, 0.08); s.rui(0, 0.2, 300, 1500, 0.34, { q: 0.9, a: 0.16 }); s.metal(0.2, 215, 1, 0.55, 0.6), s.metal(0.206, 352, 0.6, 0.26), s.baque(0.2, 1.7, 1), s.corte(0.26, 0.14, 1.5, 0.3); },
  voto: (s) => (s.metal(0.16, 420, 0.4, 0.18, 0.5), s.coro(0.2, [196, 247, 294], 0.7, 0.045, 1100), s.metal(0.58, 660, 1.4, 0.36, 1), s.baque(0.6, 1.4, 0.6), s.coro(0.6, [196, 294, 392, 494, 587], 1.5, 0.075, 2200), s.sinos(0.62, [784, 988, 1175, 1568, 1976], 0.06, 1.2, 0.08)),
  "lanca-luz": (s) => (s.arcano(0, 0.18, 330, 1300, 0.2), s.corte(0.14, 0.1, 1, 0.4), s.rui(0.18, 0.3, 4200, 700, 0.42, { q: 2.4, a: 0.008, eco: 0.6 }), s.tom(0.18, 0.4, 1760, 440, 0.3, { tipo: "triangle", eco: 0.7 }), s.baque(0.18, 1.2, 0.6), s.coro(0.2, [220, 330, 440], 0.6, 0.04, 1800)),
  manto: (s) => (s.arcano(0.06, 0.4, 260, 900, 0.14), s.coro(0.38, [330, 440, 554, 659], 1.5, 0.06, 2400), s.sinos(0.42, [2093, 1760, 1397, 1175, 880, 698], 0.06, 1, 0.08), s.rui(0.44, 0.5, 5200, 900, 0.2, { q: 0.7, a: 0.1, eco: 0.8 })),
  // dois tempos: sobe, segura e cai — e a resposta lá do outro lado
  assobio: (s) => (s.rui(0.06, 0.14, 700, 1900, 0.16, { a: 0.1 }), s.tom(0.22, 0.13, 1500, 2300, 0.44, { a: 0.012, eco: 0.6 }), s.tom(0.35, 0.22, 2300, 2280, 0.44, { a: 0.01, eco: 0.8 }), s.tom(0.56, 0.12, 2300, 1650, 0.36, { a: 0.01, eco: 0.9 }), s.tom(0.74, 0.12, 1500, 2300, 0.13, { a: 0.02, eco: 1 }), s.tom(0.86, 0.2, 2300, 2280, 0.13, { a: 0.02, eco: 1 }), s.rui(0.7, 0.2, 2600, 4200, 0.1, { a: 0.05, eco: 0.8 })),
  ervas: (s) => (s.rui(0.12, 0.14, 2600, 4200, 0.24, { a: 0.05 }), [0.38, 0.5, 0.62].forEach((t) => (s.estalos(t, 0.07, 6, 0.22, 2600), s.rui(t, 0.07, 1800, 900, 0.24, { q: 1.2, a: 0.01 }))), s.rui(0.72, 0.3, 500, 1700, 0.26, { a: 0.2 }), s.sinos(0.8, [523, 659, 784, 1047], 0.14, 0.9, 0.07)),
  "folego-arq": (s) => (s.range(0.06, 0.36, 0.12), s.rui(0.04, 0.4, 500, 1800, 0.24, { q: 1, a: 0.32 }), s.tom(0.3, 0.1, 62, 46, 0.6, { a: 0.006 }), s.tom(0.42, 0.1, 58, 44, 0.42, { a: 0.006 }), s.tom(0.68, 0.9, 1960, 1955, 0.09, { a: 0.01, eco: 0.9 }), s.tom(0.8, 0.1, 62, 46, 0.36, { a: 0.006 })),
  rede: (s) => (s.rui(0.0, 0.1, 700, 1500, 0.26, { a: 0.06 }), s.corte(0.07, 0.14, 1.7, 0.4), s.rui(0.13, 0.22, 900, 2400, 0.34, { q: 0.7, a: 0.08 }), s.range(0.14, 0.1, 0.06)),
  "rede!": (s) => { s.baque(0, 1.1, 1); for (let i = 0; i < 9; i++) s.pedra(i * 0.018, 0.12, 0.36); s.rui(0, 0.3, 1800, 500, 0.75, { q: 0.7, a: 0.01 }); s.range(0.12, 0.3, 0.12); s.range(0.4, 0.2, 0.08); },
  "chamar-briga": (s) => (s.voz(0.24, 0.42, [110, 170, 150, 120], 0.85, { vogal: [760, 1150, 2400], rouco: 0.75, eco: 0.5 }), s.baque(0.28, 1.2, 0.6), s.voz(0.64, 0.24, [130, 185, 120], 0.7, { rouco: 0.7, vogal: [600, 1000, 2300] }), s.tom(0.7, 0.16, 92, 58, 0.6, { a: 0.006 })),
  teimosia: (s) => (s.baque(0.24, 1.4, 0.9), s.pedra(0.24, 0.5, 0.5), s.baque(0.46, 2, 1), s.pedra(0.46, 0.8, 0.7), s.voz(0.44, 0.7, [82, 100, 92, 118], 0.7, { rouco: 1, vogal: [360, 800, 2000] }), [0.62, 0.74, 0.94, 1.06].forEach((t) => s.tom(t, 0.12, 66, 42, 0.55, { a: 0.006 }))),
  "teimosia!": (s) => (s.explode(0, 0.9, 0.8), s.voz(0.05, 0.8, [100, 190, 170, 110], 1, { rouco: 0.9, vogal: [760, 1200, 2500], eco: 0.7 }), [0.1, 0.24, 0.5, 0.64].forEach((t) => s.tom(t, 0.14, 70, 44, 0.8, { a: 0.006 })), s.coro(0.05, [110, 165, 220], 1.4, 0.07, 900)),
  arranque: (s) => { s.voz(0, 0.36, [120, 175, 190, 150], 0.6, { rouco: 0.8 }); for (let i = 0; i < 6; i++) s.passo(i * 0.06, 0.6), s.baque(i * 0.06, 0.6, 0.3); s.rui(0, 0.36, 250, 1500, 0.4, { q: 0.8, a: 0.26 }); s.baque(0.35, 2.1, 1), s.pedra(0.35, 0.8, 0.8), s.metal(0.355, 260, 0.6, 0.4), s.rui(0.36, 0.4, 900, 250, 0.4, { tipo: "lowpass", a: 0.01 }); },
  "totem-guerra": (s) => (s.corte(0.04, 0.16, 1.9, 0.5), s.baque(0.21, 1.9, 1), s.pedra(0.21, 0.6, 0.6), [0.38, 0.46, 0.54, 0.72, 0.8, 0.88].forEach((t, i) => (s.tom(t, 0.2, i % 3 === 2 ? 150 : 104, i % 3 === 2 ? 96 : 62, 0.62, { a: 0.004 }), s.rui(t, 0.05, 1100, 500, 0.22))), s.voz(0.52, 0.5, [120, 180, 165, 130], 0.7, { rouco: 0.7, eco: 0.6 })),
  "contra-magia": (s) => (s.arcano(0, 0.12, 1600, 300, 0.24), s.rui(0.1, 0.1, 6800, 2600, 0.5, { q: 2, a: 0.004 }), s.gelo(0.11, 0.5, 16), s.metal(0.11, 1320, 0.5, 0.26, 0.7), s.baque(0.11, 1.1, 0.7), s.tom(0.12, 0.5, 520, 70, 0.22, { eco: 0.7 })),
  "fonte-mana": (s) => { s.baque(0.2, 0.6, 0.3), s.arcano(0.2, 0.6, 180, 700, 0.14); for (let i = 0; i < 5; i++) s.bolhas(0.4 + i * 0.75, 0.7, 14, 0.16), s.rui(0.4 + i * 0.75, 0.8, 1600, 2600, 0.09, { q: 0.7, a: 0.3 }); s.sinos(0.5, [587, 740, 880, 1175, 1480], 0.12, 1.1, 0.07); },
  geada: (s) => (s.rui(0.06, 0.34, 2400, 6200, 0.3, { q: 1.2, a: 0.2, eco: 0.5 }), s.corte(0.2, 0.2, 1.4, 0.24), s.gelo(0.38, 0.4, 8), s.gelo(0.66, 0.9, 10), s.baque(0.42, 0.9, 0.45), s.rui(0.42, 1.2, 5200, 1400, 0.3, { q: 0.6, a: 0.02, eco: 0.8 }), s.sinos(0.44, [2093, 2637, 3136], 0.05, 1, 0.05)),
  silencio: (s) => (s.rui(0.14, 0.3, 5200, 4400, 0.24, { q: 1.4, a: 0.06 }), s.arcano(0.48, 0.12, 700, 240, 0.18), s.metal(0.6, 1500, 0.12, 0.3, 0.3), s.metal(0.66, 760, 0.3, 0.34, 0.5), s.tom(0.62, 0.9, 210, 52, 0.4, { a: 0.02, eco: 0.5 }), s.rui(0.62, 0.7, 1800, 120, 0.3, { tipo: "lowpass", a: 0.02 })),

  // ---- gerais
  socorros: (s) => (s.rui(0.1, 0.22, 2200, 3400, 0.16, { a: 0.1 }), s.rui(0.42, 0.22, 2400, 3600, 0.16, { a: 0.1 }), s.sinos(0.3, [659, 784], 0.14, 0.7, 0.05)),
  descansar: (s) => (s.rui(0.05, 0.3, 500, 260, 0.2, { tipo: "lowpass", a: 0.1 }), s.voz(0.2, 0.5, [150, 110], 0.07, { rouco: 0.9, vogal: [500, 900, 2300] })),
  retorno: (s) => (s.coro(0, [175, 262, 349, 523], 2.6, 0.05, 1500), s.sinos(0.2, [523, 698, 880, 1047], 0.3, 1.4, 0.06)),
  corrida: (s) => (s.passo(0.12, 0.5), s.rui(0.16, 0.4, 400, 2600, 0.34, { a: 0.14, eco: 0.3 }), s.passo(0.3, 0.4), s.passo(0.42, 0.35)),
};
