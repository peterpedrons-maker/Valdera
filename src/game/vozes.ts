import { MONSTERS, type MonsterTpl } from "../sim/data/monsters";

import ACERTO from "./acerto.json";
import { cedo, toca, type Lugar, type Material } from "./audio";
import { PESSOAS, isPessoa } from "./pessoas";
import type { Synth } from "./sons";

// A voz de cada monstro: uma família (lobo, urso, gente, pedra...) com cinco falas, afinada pelo tamanho do bicho.
// Corpo novo: acrescente o nome dele em FAMILIA; gente e morto de forma humana se resolvem sozinhos.
export type Fala = "alerta" | "ataque" | "dor" | "morte" | "manso";
const { random: rnd } = Math;
type V3 = [number, number, number];
const v = (s: Synth, t: number, d: number, curva: number[], k: number, vol: number, vogal: V3, rouco: number, eco = 0.35) =>
  s.voz(t, d, curva.map((f) => f * k), vol, { vogal: vogal.map((f) => f * k ** 0.45) as V3, rouco, eco });
type Voz = (s: Synth, f: Fala, k: number) => void;

const CAO: V3 = [480, 950, 2300], URSO: V3 = [380, 760, 1900], GENTE: V3 = [650, 1100, 2450], MULHER: V3 = [820, 1450, 2850], AVE: V3 = [1100, 2300, 3700], CABRA: V3 = [720, 1550, 2700], OGRO: V3 = [500, 900, 2000], MORTO: V3 = [460, 820, 2100];
const latido = (s: Synth, t: number, k: number, vol: number) => (v(s, t, 0.15, [250, 340, 190], k, vol, [620, 1250, 2600], 0.75), s.rui(t, 0.05, 2200, 900, vol * 0.3, { q: 0.8, a: 0.002 }));
const humano = (vg: V3, g: number): Voz => (s, f, k) => {
  k *= g;
  if (f === "alerta") v(s, 0, 0.3, [135, 185, 150], k, 0.34, vg, 0.4);
  else if (f === "ataque") v(s, 0, 0.17, [140, 175, 130], k, 0.3, vg, 0.5);
  else if (f === "dor") v(s, 0, 0.16, [185, 150], k, 0.26, vg, 0.55);
  else if (f === "morte") v(s, 0, 0.75, [190, 150, 105, 82], k, 0.36, vg, 0.6, 0.5);
  else v(s, 0, 0.32, [118, 124, 112], k, 0.07, [480, 900, 2200], 0.2);
};
export const VOZ: Record<string, Voz> = {
  cao(s, f, k) {
    if (f === "alerta") v(s, 0, 0.55, [88, 112, 92], k, 0.4, CAO, 1), latido(s, 0.5, k, 0.5);
    else if (f === "ataque") v(s, 0, 0.22, [105, 135, 100], k, 0.36, CAO, 1), s.rui(0.16, 0.03, 3200, 1500, 0.3, { q: 1, a: 0.001 });
    else if (f === "dor") s.tom(0, 0.19, 980 * k, 620 * k, 0.16, { tipo: "triangle", a: 0.01, eco: 0.3 }), s.tom(0, 0.17, 1960 * k, 1240 * k, 0.05, { a: 0.01 });
    else if (f === "morte") s.tom(0, 0.6, 860 * k, 260 * k, 0.16, { tipo: "triangle", a: 0.02, eco: 0.5 }), v(s, 0.2, 0.5, [110, 70], k, 0.2, CAO, 0.9);
    else if (rnd() < 0.3) s.tom(0, 1.7, 330 * k, 470 * k, 0.05, { tipo: "triangle", a: 0.5, eco: 1 }), v(s, 0.1, 1.6, [320, 480, 470, 380], k, 0.09, [560, 980, 2300], 0.05, 1);
    else for (let i = 0; i < 4; i++) s.rui(i * 0.17, 0.12, 1500, 900, 0.07, { q: 0.8, a: 0.05, eco: 0 });
  },
  porco(s, f, k) {
    if (f === "alerta") for (const t of [0, 0.24]) v(s, t, 0.2, [88, 128, 84], k, 0.46, OGRO, 1);
    else if (f === "ataque") v(s, 0, 0.26, [120, 190, 110], k, 0.42, OGRO, 1);
    else if (f === "dor") v(s, 0, 0.26, [640, 900, 560], k, 0.24, [900, 1900, 3000], 0.55);
    else if (f === "morte") v(s, 0, 0.8, [780, 940, 520, 200], k, 0.26, [900, 1800, 3000], 0.65, 0.5);
    else for (const t of [0, 0.3]) v(s, t, 0.14, [74, 90, 70], k, 0.12, OGRO, 1, 0.1);
  },
  urso(s, f, k) {
    if (f === "alerta") v(s, 0, 0.95, [66, 108, 98, 62], k, 0.7, URSO, 1, 0.6);
    else if (f === "ataque") v(s, 0, 0.36, [86, 118, 74], k, 0.55, URSO, 1);
    else if (f === "dor") v(s, 0, 0.3, [122, 90], k, 0.4, URSO, 0.9);
    else if (f === "morte") v(s, 0, 1.2, [98, 86, 56, 40], k, 0.6, URSO, 0.95, 0.7);
    else v(s, 0, 0.6, [56, 62, 52], k, 0.14, URSO, 0.8, 0.2);
  },
  felino(s, f, k) {
    if (f === "alerta") s.rui(0, 0.45, 4800, 3000, 0.3, { q: 0.8, a: 0.08 }), v(s, 0.12, 0.45, [150, 210, 120], k, 0.34, [560, 1300, 2800], 1);
    else if (f === "ataque") v(s, 0, 0.26, [260, 380, 220], k, 0.32, [780, 1700, 3000], 0.85);
    else if (f === "dor") v(s, 0, 0.2, [430, 560, 330], k, 0.24, [820, 1700, 3000], 0.5);
    else if (f === "morte") v(s, 0, 0.7, [460, 520, 300, 170], k, 0.28, [760, 1600, 2900], 0.6, 0.5);
    else v(s, 0, 0.7, [46, 50, 46], k, 0.12, [420, 900, 2300], 1, 0.1);
  },
  corvo(s, f, k) {
    const n = f === "alerta" ? 3 : f === "manso" ? 2 : 1;
    if (f === "morte") return v(s, 0, 0.5, [470, 420, 260], k, 0.3, [950, 1750, 2900], 1, 0.6);
    for (let i = 0; i < n; i++) v(s, i * 0.3, 0.21, f === "dor" ? [560, 480] : [420, 500, 390], k, f === "manso" ? 0.12 : 0.3, [950, 1750, 2900], 1, f === "manso" ? 0.8 : 0.4);
    if (f === "ataque") for (const t of [0, 0.11]) s.rui(t, 0.1, 700, 1400, 0.24, { q: 0.7, a: 0.04 });
  },
  ave(s, f, k) {
    const grita = (t: number, d: number, a: number, b: number, vol: number) => (s.tom(t, d, a * k, b * k, vol, { tipo: "triangle", a: 0.02, eco: 0.8 }), s.tom(t, d * 0.8, a * 1.5 * k, b * 1.5 * k, vol * 0.4, { a: 0.02, eco: 0.8 }));
    if (f === "alerta") grita(0, 0.45, 2900, 1900, 0.13), v(s, 0, 0.4, [900, 1100, 760], k, 0.14, AVE, 0.8);
    else if (f === "ataque") for (const t of [0, 0.12]) s.rui(t, 0.12, 520, 1300, 0.3, { q: 0.7, a: 0.05 });
    else if (f === "dor") grita(0, 0.16, 2600, 1900, 0.1);
    else if (f === "morte") grita(0, 0.6, 2700, 900, 0.12);
    else grita(0, 0.5, 2500, 1750, 0.04);
  },
  morcego(s, f, k) {
    const n = f === "manso" ? 3 : f === "morte" ? 7 : 5;
    for (let i = 0; i < n; i++) s.tom(i * 0.045, 0.04, (5600 - (f === "morte" ? i * 420 : rnd() * 900)) * k, 3900 * k, f === "manso" ? 0.03 : 0.08, { a: 0.003, eco: 0.5 });
    if (f !== "dor") for (let i = 0; i < 4; i++) s.rui(i * 0.07, 0.06, 500, 900, 0.14, { q: 0.8, a: 0.02 });
  },
  inseto(s, f, k) {
    const d = f === "alerta" ? 0.6 : f === "manso" ? 0.8 : 0.28, vol = f === "manso" ? 0.03 : 0.09;
    if (f === "morte") return s.estalos(0, 0.2, 9, 0.4, 2400), s.rui(0, 0.2, 1400, 400, 0.3, { q: 0.8 });
    for (const x of [1, 1.03]) s.tom(0, d, 190 * x * k, (f === "ataque" ? 290 : 215) * x * k, vol, { tipo: "sawtooth", a: d * 0.3, corta: 2100, eco: 0.1 });
  },
  aranha(s, f, k) {
    if (f === "morte") return s.estalos(0, 0.4, 14, 0.4, 2600), s.rui(0, 0.5, 5200, 1400, 0.3, { q: 0.7, a: 0.03 });
    s.rui(0, f === "alerta" ? 0.5 : 0.22, 4600 * k, 6200 * k, f === "manso" ? 0.05 : 0.24, { q: 1.2, a: 0.06, eco: 0.3 });
    s.estalos(0, 0.3, f === "alerta" ? 9 : 5, f === "manso" ? 0.08 : 0.24, 3200);
  },
  reptil(s, f, k) {
    if (f === "morte") return s.rui(0, 0.8, 5600, 1500, 0.32, { q: 0.7, a: 0.05, eco: 0.4 }), v(s, 0, 0.4, [150, 80], k, 0.2, URSO, 1);
    s.rui(0, f === "alerta" ? 0.8 : f === "manso" ? 0.5 : 0.25, 6800, 5200, f === "manso" ? 0.05 : 0.28, { q: 0.8, a: 0.05, eco: 0.2 });
    if (f === "ataque" || f === "dor") v(s, 0.03, 0.2, [130, 170, 100], k, 0.22, OGRO, 1);
  },
  sapo(s, f, k) {
    for (let i = 0; i < (f === "alerta" ? 2 : 1); i++) v(s, i * 0.36, f === "morte" ? 0.7 : 0.28, f === "morte" ? [120, 60] : [92, 118, 96], k, f === "manso" ? 0.12 : 0.42, [300, 700, 1500], 1, 0.3);
    s.bolhas(0, 0.3, 4, f === "manso" ? 0.04 : 0.12);
  },
  cabra(s, f, k) {
    const d = f === "morte" ? 0.8 : f === "alerta" ? 0.5 : 0.28, c = f === "morte" ? [410, 380, 250] : f === "dor" ? [480, 400] : [370, 420, 390, 360];
    v(s, 0, d, c, k, f === "manso" ? 0.1 : 0.3, CABRA, 0.75, 0.4);
    if (f === "ataque") s.baque(0.1, 0.8, 0.4);
  },
  cavalo(s, f, k) {
    if (f === "alerta" || f === "morte") v(s, 0, 0.9, f === "morte" ? [820, 700, 420, 260] : [520, 980, 900, 640, 520], k, 0.26, [900, 1700, 2900], 0.55, 0.6);
    else if (f === "dor") v(s, 0, 0.25, [760, 560], k, 0.22, [900, 1700, 2900], 0.5);
    else if (f === "ataque") for (const t of [0, 0.09]) s.baque(t, 0.8, 0.45);
    else s.rui(0, 0.5, 420, 260, 0.2, { q: 0.8, a: 0.03 }), s.rui(0.06, 0.4, 1400, 900, 0.05, { q: 1.4, a: 0.04 });
  },
  // boi, camelo, mamute, morsa: peito grande
  boi(s, f, k) {
    if (f === "alerta") v(s, 0, 1, [120, 185, 170, 110], k, 0.55, [430, 860, 2100], 0.65, 0.7);
    else if (f === "ataque") s.rui(0, 0.3, 500, 260, 0.4, { q: 0.8, a: 0.03 }), v(s, 0.02, 0.3, [110, 150], k, 0.36, OGRO, 0.9);
    else if (f === "dor") v(s, 0, 0.35, [190, 140], k, 0.4, [430, 860, 2100], 0.7);
    else if (f === "morte") v(s, 0, 1.3, [170, 140, 90, 60], k, 0.5, [430, 860, 2100], 0.7, 0.7);
    else v(s, 0, 0.9, [112, 138, 120], k, 0.1, [380, 800, 2000], 0.2, 0.5);
  },
  rato(s, f, k) {
    const n = f === "manso" ? 2 : f === "morte" ? 1 : 3;
    for (let i = 0; i < n; i++) s.tom(i * 0.08, f === "morte" ? 0.4 : 0.06, 3100 * k, (f === "morte" ? 1300 : 4000) * k, f === "manso" ? 0.03 : 0.1, { tipo: "triangle", a: 0.006, eco: 0.2 });
    if (f === "ataque") s.estalos(0.02, 0.08, 4, 0.24, 3000);
  },
  foca(s, f, k) {
    for (let i = 0; i < (f === "alerta" ? 3 : 1); i++) v(s, i * 0.26, f === "morte" ? 0.8 : 0.2, f === "morte" ? [260, 150] : [210, 290, 200], k, f === "manso" ? 0.1 : 0.38, [560, 1050, 2400], 0.95, 0.4);
  },
  macaco(s, f, k) {
    const n = f === "alerta" ? 4 : f === "manso" ? 2 : 1;
    if (f === "morte") return v(s, 0, 0.8, [420, 330, 180], k, 0.36, GENTE, 0.8, 0.5);
    for (let i = 0; i < n; i++) v(s, i * 0.17, 0.14, [180 + i * 40, 300 + i * 45, 220], k, f === "manso" ? 0.1 : 0.4, [520, 1000, 2300], 0.7);
  },
  ogro(s, f, k) {
    if (f === "alerta") v(s, 0, 0.65, [74, 104, 92, 70], k, 0.62, OGRO, 0.8, 0.5);
    else if (f === "ataque") v(s, 0, 0.32, [84, 122, 80], k, 0.5, OGRO, 0.85);
    else if (f === "dor") v(s, 0, 0.26, [112, 84], k, 0.4, OGRO, 0.8);
    else if (f === "morte") v(s, 0, 1.2, [108, 92, 60, 44], k, 0.55, OGRO, 0.85, 0.6), s.baque(0.9, 2, 0.7);
    else v(s, 0, 0.5, [66, 74, 62], k, 0.13, OGRO, 0.5, 0.2);
  },
  homem: humano(GENTE, 1),
  mulher: humano(MULHER, 1.75),
  morto(s, f, k) {
    if (f === "alerta") v(s, 0, 1, [82, 108, 96, 70], k, 0.42, MORTO, 0.75, 0.9);
    else if (f === "ataque") v(s, 0, 0.35, [96, 126, 80], k, 0.34, MORTO, 0.9, 0.6);
    else if (f === "dor") v(s, 0, 0.28, [118, 86], k, 0.26, MORTO, 0.8, 0.6);
    else if (f === "morte") v(s, 0, 1.2, [100, 84, 58, 48], k, 0.36, MORTO, 0.7, 1), s.rui(0.3, 0.9, 900, 300, 0.12, { q: 0.8, a: 0.3, eco: 0.8 });
    else v(s, 0, 1.1, [70, 78, 66], k, 0.1, MORTO, 0.5, 1);
  },
  osso(s, f, k) {
    s.estalos(0, f === "morte" ? 0.6 : 0.24, f === "morte" ? 20 : 8, f === "manso" ? 0.1 : 0.36, 2100);
    if (f === "alerta" || f === "morte") v(s, 0.02, 0.6, [110, 128, 84], k, 0.24, MORTO, 1, 0.9);
    if (f === "morte") for (let i = 0; i < 5; i++) s.tom(0.12 + i * 0.07 + rnd() * 0.05, 0.06, 900 - i * 90, 620, 0.16, { tipo: "triangle", a: 0.001 });
  },
  vulto(s, f, k) {
    const d = f === "alerta" || f === "morte" ? 1.3 : f === "manso" ? 1.6 : 0.5, vol = f === "manso" ? 0.05 : 0.15;
    s.rui(0, d, 700, f === "morte" ? 260 : 1100, vol * 1.5, { q: 3, a: d * 0.4, eco: 1 });
    for (const x of [1, 1.19]) s.tom(0, d, 330 * x * k, (f === "morte" ? 150 : 400) * x * k, vol * 0.5, { a: d * 0.4, eco: 1 });
  },
  pedra(s, f, k) {
    const d = f === "alerta" ? 0.8 : f === "morte" ? 1.2 : 0.35;
    if (f === "manso") return s.pedra(0, 0.3, 0.12);
    s.pedra(0, d, 0.55), s.tom(0, d, 62 * k, 44 * k, 0.4, { a: d * 0.2, eco: 0.4 });
    if (f === "morte") s.baque(0.1, 2.2, 0.9), s.pedra(0.3, 1, 0.6);
  },
  metal(s, f, k) {
    if (f === "manso") return s.range(0, 0.5, 0.05);
    s.metal(0, 230 * k, f === "morte" ? 1.4 : 0.5, 0.3), s.range(0.02, 0.4, 0.09);
    if (f === "alerta") v(s, 0, 0.6, [70, 84, 66], k, 0.2, URSO, 1, 0.7);
    if (f === "morte") for (let i = 0; i < 6; i++) s.metal(0.1 + i * 0.09, 420 + rnd() * 900, 0.4, 0.16);
  },
  planta(s, f, k) {
    s.rui(0, f === "alerta" || f === "morte" ? 0.7 : 0.3, 2600, 1400, f === "manso" ? 0.08 : 0.3, { q: 0.6, a: 0.12 });
    if (f !== "manso") s.range(0, f === "morte" ? 0.9 : 0.4, 0.14), s.estalos(0, 0.4, 6, 0.3, 1500);
    if (f === "alerta" || f === "ataque") v(s, 0.05, 0.4, [58, 74, 54], k, 0.24, URSO, 0.9, 0.5);
  },
  palha(s, f, k) {
    s.rui(0, f === "morte" ? 0.7 : 0.32, 3600, 1900, f === "manso" ? 0.08 : 0.32, { q: 0.6, a: 0.06 }), s.range(0.02, 0.22, f === "manso" ? 0.03 : 0.1);
    if (f === "alerta" || f === "morte") v(s, 0.05, 0.6, [150, 120, 160, 90], k, 0.18, [600, 1300, 2600], 0.95, 0.9);
  },
  gosma(s, f) {
    s.bolhas(0, f === "morte" ? 0.6 : 0.3, f === "morte" ? 14 : 7, f === "manso" ? 0.05 : 0.2);
    s.rui(0, 0.3, 700, 200, f === "manso" ? 0.08 : 0.4, { tipo: "lowpass", a: 0.04 });
  },
  mar(s, f, k) {
    s.bolhas(0, 0.4, 7, f === "manso" ? 0.05 : 0.16), s.estalos(0, 0.25, 6, f === "manso" ? 0.08 : 0.26, 1900);
    if (f === "alerta" || f === "morte") v(s, 0, 0.7, [90, 130, 70], k, 0.3, URSO, 1, 0.6);
  },
  gelo(s, f, k) {
    s.gelo(0, f === "manso" ? 0.06 : 0.26, f === "morte" ? 14 : 6);
    if (f === "alerta") s.rui(0, 0.8, 900 * k, 1900 * k, 0.2, { q: 3, a: 0.4, eco: 0.9 });
    if (f === "morte") s.pedra(0.02, 0.5, 0.4);
  },
  fogo(s, f, k) {
    s.fogo(0, f === "alerta" || f === "morte" ? 0.8 : 0.32, f === "manso" ? 0.1 : 0.42);
    if (f === "alerta" || f === "ataque") v(s, 0.03, 0.45, [100, 150, 90], k, 0.28, OGRO, 1, 0.5);
    if (f === "morte") s.rui(0.2, 0.9, 5200, 1200, 0.24, { q: 0.7, a: 0.1 });
  },
  // cristal, rasgo no mundo, coisa que canta sem boca
  cristal(s, f, k) {
    s.sinos(0, [880 * k, 1245 * k, 1760 * k], 0.05, f === "morte" ? 1.6 : 0.8, f === "manso" ? 0.02 : 0.07);
    if (f !== "manso") s.gelo(0.02, 0.18, f === "morte" ? 12 : 4);
    if (f === "alerta" || f === "morte") s.arcano(0, 0.9, 160 * k, 90 * k, 0.12);
  },
};
export type Familia = keyof typeof VOZ;

// corpo → família e, se for fora do comum, afinação (menor que 1: mais grave)
const FAMILIA: Record<string, string> = {
  cao: "lobo:.95 cao-selvagem:1.05 raposa:1.5 lobo-negro:.85 mastim:.8 hiena:1.25 lobo-branco:.9 lobo-montado:.8 cao-morto:.85 cao-fuligem:.85 mastim-imperial:.75 lebreu:1.15 lobo-alfa:.72 uivo:.62 cadela-do-imperador:.7",
  porco: "javali:1 texugo:1.5 javali-musgo:.8 javali-cinzas:.8 toupeira:1.6 tatu:1.7 barriguda:.55",
  urso: "urso:1 urso-negro:.95 urso-branco:.85 olho-branco:.6",
  felino: "gatodomato:1.5 lince:1.2 pantera:.75 doninha:2 grifo-jovem:.9 grifo-serra:.6",
  corvo: "corvo:1 corvo-mina:1.1 abutre:.75 urubu-cinza:.7 papagaio:1.5 cala-bico:.7",
  ave: "gaviao-estrada:1 falcao-caca:1.1 aguia-serra:.8 gaivota:1.1 aguia-gigante:.65 harpia:.8 gaivota-morta:.9 ave-fogo:.75 coruja:.5 pinguim:.55",
  morcego: "morcego:1 morcego-tronco:.9 morcego-cego:.8",
  inseto: "vespa-trigal:1.2 mosquito:1.9 vespa-gigante:.8 besouro-brasa:.6",
  aranha: "aranha:1 aranha-gigante:.8 viuva-cinza:.9 aranha-papagaio:.8 escorpiao:.75 aranha-mae:.6 rainha-sal:.6",
  reptil: "boca-larga:.5 lagarto-brejo:.8 lagartixa-vidro:1.4 vibora:1.2 serpente-mare:.7 salamandra:.9 lagarto-lava:.7 jiboia:.8 serpente-emplumada:.9",
  sapo: "sapo-boi:1 sanguessuga:1.5",
  cabra: "bode:1 carneiro:.85 cabra-abismo:1 cabra-cega:.95 cervo:.8",
  cavalo: "mula:.9 cavalo-ossos:.7 baio:.75",
  boi: "touro:1 camelo:1.3 mamute:.6 morsa:.75 presa-longa:.45 galhada:.8",
  rato: "ratazana:.8 rato:1.1 marmota:1.3 ratazana-inchada:.55 homunculo:.7",
  foca: "foca:1",
  macaco: "macaco:1.4 gorila:.6 rei-gorila:.45",
  ogro: "ogro:1 ogro-atirador:1.1 ogro-filhote:1.7 capataz:.8 troll-gelo:.8 troll-arremessador:.85 xama-troll:1 avo-trolls:.62 brutamontes:1.35 cobaia:1.1",
  osso: "esqueleto:1 cao-ossos:1.4 rei-ossudo:.7",
  vulto: "vulto-nevasca:1 vulto-partido:.8 devorador:.5 vela:1.5 lampiao:1.3 morvan:.7",
  pedra: "rocha-rolante:1.2 golem-sal:.9 golem-sal-menor:1.4 bloco-vivo:1.1 golem-pedra:.8 guardiao-pedra:.75 anjo-pedra:.9 estatua-viva:.9 colosso-basalto:.5 coracao-pedra:.55 broca:.7",
  metal: "golem-ferro:.8 carrinho:1.3 ancora:.7 corrente:1.4 tenaz:1.2 automato:1 armadura-vazia:1 carroca-guerra:.7 fole:1.1",
  planta: "espinheiro:1 tronco-vivo:.7 cogumelo:1.4 planta-boca:.9 arbusto-chamas:1.1 rosa-brava:.7",
  palha: "espantalho:1 abobora:1.2 joao-palha:.8",
  gosma: "gosma:1 gosma-menor:1.4 agua-viva:1 bolha-enxofre:1 frasco:1.2",
  mar: "velho-casco:.55 caranguejo:1 caranguejo-carniceiro:.8 polvo:.7 peixe-lanterna:1.2 estrela-espinho:1.3",
  gelo: "gelo-vivo:1",
  fogo: "golem-brasa:.7 queimado:1 queimado-rei:.7 pavio:1",
  cristal: "estilhaco:1.2 raiz-cristal:.8 rasgo:.6",
};
const DE: Record<string, [Familia, number]> = {};
for (const [f, l] of Object.entries(FAMILIA)) for (const q of l.split(" ")) { const [id, k] = q.split(":"); DE[id] = [f, +k]; }

export function familia(t: MonsterTpl): [Familia, number] {
  const corpo = t.body ?? t.id, d = DE[t.id] ?? DE[corpo];
  const tam = 1 / Math.max(0.6, Math.min(2.2, t.scale || 1)) ** 0.35; // grande fala grosso
  if (d) return [d[0], d[1] * (t.rare || t.boss ? 0.92 : 1)];
  if (/osso/.test(corpo)) return ["osso", tam];
  if (t.undead) return ["morto", tam];
  const p = isPessoa(corpo) ? PESSOAS[t.id] ?? PESSOAS[corpo] : null;
  return [p?.app.female || /dama|curandeira|ferrugem|sarnai|tecela|duquesa|queimada|viuva|contramestra/.test(t.id) ? "mulher" : "homem", tam];
}
export const semVoz = () => Object.values(MONSTERS).filter((t) => !DE[t.id] && !DE[t.body ?? t.id] && !isPessoa(t.body ?? t.id) && !t.undead).map((t) => t.id); // conferência

const FEITO: Partial<Record<Familia, Material>> = { osso: "osso", pedra: "pedra", metal: "metal", planta: "madeira", palha: "palha", gosma: "gosma", gelo: "gelo", cristal: "cristal", vulto: "nada", mar: "gosma", aranha: "osso" };
export const material = (t: MonsterTpl): Material => FEITO[familia(t)[0]] ?? "carne";

const acerto = (fam: Familia, f: Fala) => (ACERTO.voz as Record<string, Record<string, number>>)[fam]?.[f] ?? 1; // volume medido (tools/volumes.mjs)
const ESPERA: Record<Fala, number> = { alerta: 0.35, ataque: 0.5, dor: 0.45, morte: 0.12, manso: 1.2 };
export function fala(t: MonsterTpl, f: Fala, onde: Lugar) {
  const [fam, k] = familia(t);
  if (cedo(fam + f, ESPERA[f])) return;
  toca((s) => VOZ[fam](s, f, k * (0.94 + rnd() * 0.12)), onde, acerto(fam, f) * (t.boss ? 1.25 : 1));
}
// o herói: grita pouco, só no que dói
export const HEROI: Record<string, [Familia, number]> = { guerreiro: ["homem", 0.95], paladino: ["homem", 1], cacador: ["mulher", 0.95], barbaro: ["homem", 0.8], mago: ["homem", 1.1] };
export function falaHeroi(cls: string, f: "dor" | "morte") {
  if (cedo("heroi" + f, f === "dor" ? 1.4 : 0)) return;
  const [fam, k] = HEROI[cls] ?? HEROI.guerreiro;
  toca((s) => VOZ[fam](s, f, k), null, acerto(fam, f) * 0.8);
}
