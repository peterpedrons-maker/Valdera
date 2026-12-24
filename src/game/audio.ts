import ACERTO from "./acerto.json";
import { SONS, Synth } from "./sons";

// A mesa de som: três canais com volume próprio (música, ambiente, efeitos), guardados no navegador.
// Efeitos e ambiente são sintetizados na hora (sons.ts, vozes.ts, ambiente.ts); a música é gravada (musica.ts).
export type Canal = "musica" | "ambiente" | "efeitos";
export interface Volumes extends Record<Canal, number> {
  mudo: boolean;
}
const SALVO = "valdera-classico:som:v1";
const FORCA: Record<Canal, number> = { musica: 0.85, ambiente: 0.85, efeitos: 0.62 }; // com o botão no máximo
export const volumes: Volumes = { mudo: false, musica: 0.8, ambiente: 0.8, efeitos: 0.8 };
try {
  Object.assign(volumes, JSON.parse(localStorage.getItem(SALVO) ?? "{}"));
} catch { /* sem armazenamento: vale o padrão */ }

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let synth: Synth | null = null;
const canais = {} as Record<Canal, GainNode>;
const prontos: (() => void)[] = [];

const curva = (v: number) => v * v; // o ouvido é logarítmico: meio botão soa metade
function aplica() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(volumes.mudo ? 0 : 1, t, 0.04);
  for (const c of Object.keys(canais) as Canal[]) canais[c].gain.setTargetAtTime(curva(volumes[c]) * FORCA[c], t, 0.05);
}
export function setVolume(c: Canal, v: number) {
  volumes[c] = v;
  guarda();
}
export function setMuted(m: boolean) {
  volumes.mudo = m;
  guarda();
}
export const isMuted = () => volumes.mudo;
function guarda() {
  try {
    localStorage.setItem(SALVO, JSON.stringify(volumes));
  } catch { /* segue só nesta visita */ }
  aplica();
}

// o navegador só deixa tocar depois de um toque ou tecla
export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  master = ctx.createGain();
  master.gain.value = volumes.mudo ? 0 : 1;
  const teto = ctx.createDynamicsCompressor(); // segura a soma de tudo antes de estourar
  teto.threshold.value = -4, (teto.ratio.value = 12), (teto.knee.value = 4), (teto.attack.value = 0.002), (teto.release.value = 0.12);
  master.connect(teto).connect(ctx.destination);
  for (const c of ["musica", "ambiente", "efeitos"] as Canal[]) {
    canais[c] = ctx.createGain();
    canais[c].gain.value = curva(volumes[c]) * FORCA[c];
    canais[c].connect(master);
  }
  synth = new Synth(ctx, canais.efeitos);
  document.addEventListener("visibilitychange", () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
  prontos.splice(0).forEach((f) => f());
}
export const audio = () => (ctx ? { ctx, canais, synth: synth! } : null);
export const quandoTocar = (f: () => void) => (ctx ? f() : void prontos.push(f));

// ---------------------------------------------------------------- de onde vem o som
export const ouvinte = { x: 0, z: 0 };
export type Lugar = { x: number; z: number } | null | undefined;
const ALCANCE = 17;
export function daqui(p: Lugar, alcance = ALCANCE): [number, number] {
  if (!p) return [0, 1];
  const dx = p.x - ouvinte.x, dz = p.z - ouvinte.z, d = Math.hypot(dx, dz);
  return [Math.max(-0.8, Math.min(0.8, dx / 11)), Math.max(0, 1 - Math.max(0, d - 1.5) / alcance) ** 1.6];
}
// não deixa o mesmo som se empilhar (dez corvos batendo juntos)
const ultimo = new Map<string, number>();
export function cedo(chave: string, espera: number) {
  const t = performance.now() / 1000;
  if (t - (ultimo.get(chave) ?? -9) < espera) return true;
  ultimo.set(chave, t);
  return false;
}
export function toca(f: (s: Synth) => void, onde?: Lugar, vol = 1) {
  if (!synth || volumes.mudo || !volumes.efeitos || ctx!.state !== "running") return;
  const [pan, v] = daqui(onde);
  if (v * vol > 0.02) f(synth.novo(pan, v * vol));
}

// som próprio de cada habilidade (receitas em sons.ts)
export function som(id: string) {
  if (SONS[id]) toca(SONS[id]);
}

// de que o alvo é feito, pra pancada soar certa
export type Material = "carne" | "osso" | "pedra" | "metal" | "madeira" | "palha" | "gelo" | "gosma" | "cristal" | "nada";
export const PANCADA: Record<Material, (s: Synth, v: number) => void> = {
  carne: (s, v) => (s.baque(0, 0.7, 0.55 * v), s.rui(0.004, 0.08, 2400, 700, 0.4 * v, { q: 0.9, a: 0.002 })),
  osso: (s, v) => (s.baque(0, 0.5, 0.35 * v), s.estalos(0, 0.06, 5, 0.42 * v, 2200), s.tom(0, 0.06, 820, 610, 0.14 * v, { tipo: "triangle", a: 0.001 })),
  pedra: (s, v) => (s.baque(0, 0.8, 0.5 * v), s.pedra(0, 0.22, 0.42 * v), s.tom(0, 0.05, 1500, 1200, 0.08 * v, { a: 0.001 })),
  metal: (s, v) => (s.metal(0, 520, 0.32, 0.26 * v), s.baque(0, 0.6, 0.34 * v)),
  madeira: (s, v) => (s.tom(0, 0.09, 330, 210, 0.34 * v, { tipo: "triangle", a: 0.001 }), s.estalos(0, 0.07, 4, 0.3 * v, 1500), s.baque(0, 0.5, 0.3 * v)),
  palha: (s, v) => (s.rui(0, 0.16, 3400, 1700, 0.4 * v, { q: 0.6, a: 0.006 }), s.baque(0, 0.5, 0.26 * v)),
  gelo: (s, v) => (s.gelo(0, 0.3 * v, 4), s.baque(0, 0.5, 0.3 * v)),
  gosma: (s, v) => (s.bolhas(0, 0.12, 4, 0.22 * v), s.rui(0, 0.12, 900, 260, 0.5 * v, { tipo: "lowpass", a: 0.004 })),
  cristal: (s, v) => (s.gelo(0, 0.2 * v, 3), s.metal(0, 1500, 0.3, 0.16 * v)),
  nada: (s, v) => s.rui(0, 0.22, 1500, 420, 0.3 * v, { q: 1.2, a: 0.02, eco: 0.6 }),
};

export type Piso = "capim" | "terra" | "pedra" | "madeira" | "agua" | "folhas" | "palha";
export const PASSO: Record<Piso, (s: Synth, v: number) => void> = {
  capim: (s, v) => (s.rui(0, 0.11, 2600, 1300, 0.12 * v, { q: 0.7, a: 0.02, eco: 0 }), s.rui(0, 0.06, 420, 160, 0.22 * v, { tipo: "lowpass", a: 0.003, eco: 0 })),
  terra: (s, v) => (s.rui(0, 0.08, 620, 170, 0.36 * v, { tipo: "lowpass", a: 0.003, eco: 0.05 }), s.rui(0.01, 0.05, 2100, 1200, 0.07 * v, { q: 0.8, a: 0.006, eco: 0 })),
  pedra: (s, v) => (s.rui(0, 0.045, 1900, 700, 0.2 * v, { q: 0.8, a: 0.001, eco: 0.3 }), s.tom(0, 0.05, 190, 110, 0.14 * v, { a: 0.001, eco: 0.3 })),
  madeira: (s, v) => (s.tom(0, 0.09, 180, 120, 0.3 * v, { tipo: "triangle", a: 0.002, eco: 0.2 }), s.rui(0, 0.04, 1200, 500, 0.12 * v, { q: 0.8, a: 0.001 })),
  agua: (s, v) => (s.rui(0, 0.2, 1500, 700, 0.24 * v, { q: 0.6, a: 0.015, eco: 0.15 }), s.bolhas(0.02, 0.12, 3, 0.05 * v)),
  folhas: (s, v) => (s.rui(0, 0.15, 3900, 2100, 0.17 * v, { q: 0.6, a: 0.02, eco: 0 }), s.estalos(0.01, 0.09, 2, 0.1 * v, 3000)),
  palha: (s, v) => (s.rui(0, 0.14, 3200, 1700, 0.14 * v, { q: 0.6, a: 0.02, eco: 0 }), s.rui(0, 0.06, 360, 150, 0.2 * v, { tipo: "lowpass", a: 0.003, eco: 0 })),
};

// Efeitos gerais: couro, papel, ferro, madeira e terra. Nada de bipe.
export const sfx = {
  click: () => toca((s) => (s.rui(0, 0.035, 1900, 900, 0.34, { q: 1, a: 0.001, eco: 0 }), s.tom(0, 0.06, 340, 230, 0.26, { tipo: "triangle", a: 0.001, eco: 0 }))),
  // livro de couro que abre e fecha
  open: () => toca((s) => (s.rui(0, 0.14, 900, 2600, 0.16, { q: 0.7, a: 0.05, eco: 0 }), s.rui(0.09, 0.09, 2600, 1600, 0.1, { q: 0.8, a: 0.02, eco: 0 }), s.range(0, 0.07, 0.03))),
  close: () => toca((s) => (s.rui(0, 0.1, 2000, 700, 0.14, { q: 0.7, a: 0.03, eco: 0 }), s.baque(0.07, 0.35, 0.16))),
  coin: () => toca((s) => { for (const t of [0, 0.045, 0.1]) s.metal(t, 2300 + Math.random() * 900, 0.2, 0.15, 0.25); s.rui(0, 0.06, 5200, 3600, 0.05, { q: 1 }); }),
  // pegou alguma coisa do chão: pano, ferro, vidro ou pedra
  pega: (de: "pano" | "ferro" | "vidro" | "pedra") => toca((s) => (s.rui(0, 0.09, 1100, 2200, 0.14, { q: 0.7, a: 0.03, eco: 0 }), de === "ferro" ? s.metal(0.05, 760, 0.2, 0.1, 0.2) : de === "vidro" ? s.metal(0.05, 2600, 0.14, 0.06, 0.2) : de === "pedra" ? s.estalos(0.05, 0.05, 3, 0.2, 1700) : s.rui(0.05, 0.1, 1500, 700, 0.12, { eco: 0 }))),
  veste: (ferro: boolean) => toca((s) => { s.rui(0, 0.18, 700, 1900, 0.2, { q: 0.7, a: 0.07, eco: 0 }); if (ferro) for (const [t, f] of [[0.08, 620], [0.13, 880], [0.21, 540]]) s.metal(t, f, 0.18, 0.09, 0.2); else s.range(0.06, 0.12, 0.05); s.baque(0.2, 0.4, 0.16); }),
  bebe: () => toca((s) => { s.tom(0, 0.07, 420, 900, 0.24, { a: 0.002, eco: 0.1 }); for (const t of [0.14, 0.28, 0.42]) s.tom(t, 0.09, 210, 430, 0.24, { a: 0.02, eco: 0 }), s.bolhas(t, 0.08, 2, 0.05); }),
  swing: (k = 1) => toca((s) => s.corte(0, 0.15, 1 / k, 0.26)),
  errou: (onde?: Lugar) => !cedo("errou", 0.06) && toca((s) => s.corte(0, 0.13, 0.9, 0.36), onde),
  hit(crit = false, mat: Material = "carne", onde?: Lugar) {
    if (cedo("hit", 0.035)) return;
    toca((s) => (PANCADA[mat](s, crit ? 1.25 : 0.9), crit && (s.baque(0, 1.4, 0.6), s.rui(0.01, 0.16, 3600, 700, 0.3, { q: 0.9, a: 0.003 }))), onde, (ACERTO.hit as Record<string, number>)[mat] ?? 1);
  },
  // o escudo ou a lâmina segurou
  apara: (escudo: boolean) => toca((s) => (s.metal(0, escudo ? 310 : 860, escudo ? 0.5 : 0.28, 0.3), s.baque(0, 0.8, escudo ? 0.45 : 0.18))),
  forge: () => toca((s) => { for (const [t, k] of [[0, 1], [0.24, 1.02], [0.48, 1.2]]) s.metal(t, 780 * k, 0.6, 0.34), s.baque(t, 0.5, 0.3), s.estalos(t, 0.12, 5, 0.12, 4200); s.rui(0.72, 0.7, 5200, 2400, 0.2, { q: 0.6, a: 0.02 }); }),
  crack: () => toca((s) => (s.metal(0, 380, 0.25, 0.3), s.metal(0.03, 1270, 0.12, 0.3), s.pedra(0.03, 0.5, 0.5), s.baque(0.02, 1.2, 0.5))),
  slam: (onde?: Lugar) => !cedo("slam", 0.05) && toca((s) => (s.baque(0, 1.9, 0.9), s.pedra(0.01, 0.6, 0.6)), onde),
  dash: (onde?: Lugar) => !cedo("dash", 0.05) && toca((s) => (s.rui(0, 0.32, 380, 2100, 0.36, { q: 0.8, a: 0.16 }), s.passo(0.02, 0.4), s.passo(0.13, 0.4)), onde),
  // golpe leve do inimigo passando
  release: (onde?: Lugar) => !cedo("release", 0.05) && toca((s) => (s.corte(0, 0.2, 1.3, 0.4), s.baque(0.09, 0.8, 0.4)), onde),
  // vem golpe forte: um tambor surdo e o ar puxando
  aviso: (onde?: Lugar) => !cedo("aviso", 0.25) && toca((s) => (s.tom(0, 0.34, 92, 58, 0.55, { a: 0.004, eco: 0.5 }), s.rui(0, 0.42, 260, 1300, 0.2, { q: 1, a: 0.36, eco: 0.3 })), onde),
  zap: () => toca((s) => s.raio(0, 0.5)),
  magic: (k = 1) => toca((s) => s.arcano(0, 0.22, 520 * k, 980 * k, 0.12)),
  cura: () => toca((s) => (s.sinos(0, [523, 659, 784, 1047], 0.07, 0.9, 0.07), s.coro(0, [262, 330, 392], 0.9, 0.035, 1300))),
  renasce: () => toca((s) => (s.coro(0, [196, 294, 392, 494], 1.8, 0.05, 1500), s.sinos(0.3, [784, 988, 1175], 0.14, 1.2, 0.05))),
  treino: () => toca((s) => (s.metal(0, 990, 0.5, 0.12, 0.6), s.sinos(0.06, [784, 1175], 0.1, 0.8, 0.05))),
  viagem: () => toca((s) => { for (let i = 0; i < 6; i++) s.passo(i * 0.16, 0.9), s.baque(i * 0.16, 0.4, 0.2), s.range(i * 0.16, 0.1, 0.1); s.metal(0.1, 1250, 0.3, 0.09, 0.4); }),
  escada: () => toca((s) => { for (let i = 0; i < 4; i++) s.tom(i * 0.15, 0.07, 170 - i * 9, 100, 0.26, { a: 0.002, eco: 0.7 }), s.rui(i * 0.15, 0.05, 1500, 600, 0.18, { q: 0.8, a: 0.001, eco: 0.7 }); }),
  // ferida que queima, efeito ruim que pega
  mal: () => !cedo("mal", 0.4) && toca((s) => (s.tom(0, 0.4, 220, 130, 0.16, { tipo: "triangle", a: 0.02, eco: 0.5 }), s.rui(0, 0.3, 900, 300, 0.22, { q: 1.4, a: 0.03 }))),
  passo: (piso: Piso, v = 1, onde?: Lugar) => toca((s) => PASSO[piso](s, v), onde, (ACERTO.passo as Record<string, number>)[piso] ?? 1),
  baque: (tam: number, v: number, onde?: Lugar) => toca((s) => s.baque(0, tam, v), onde),
  papel: () => toca((s) => (s.rui(0, 0.16, 2400, 4200, 0.12, { q: 0.7, a: 0.06, eco: 0 }), s.rui(0.14, 0.09, 3800, 2400, 0.1, { q: 0.7, a: 0.02, eco: 0 }))),
};
