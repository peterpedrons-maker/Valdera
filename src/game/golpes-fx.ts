import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Move } from "../sim/data/monsters";
import { animeMaterial } from "./materials";
import { box, carve, cone, ell, paint, ring, sculpt, type Prim } from "./sculpt";
import type { VFX } from "./vfx";

// Efeito próprio de cada golpe de chefe. A receita vem em `Move.v` (src/sim/data/chefes.ts), com partes separadas
// por espaço: "cai:ancora", "sobe:gelo", "garras", "raio"… O objeto que cai ou brota é esculpido aqui embaixo.
type P3 = THREE.Vector3;
const { sin, cos, PI, random: rnd } = Math;
const both = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
const O = "#e6d9b8", AC = "#9aa6b8", FE = "#4a4e58", MA = "#7a5638", GO = "#e0b24a", IV = "#f6ecd4";
const R = (n: number, f: (a: number, i: number) => Prim) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i));
const lanca = (c1: string, c2: string, n = 5, h = 0.95): Prim[] => R(n, (a, i) => cone([sin(a) * 0.13, 0, cos(a) * 0.13], [sin(a) * 0.27, h * (0.62 + ((i * 3) % 5) * 0.09), cos(a) * 0.27], 0.12, 0.006, i % 2 ? c1 : c2, 0.006)).concat([cone([0, 0, 0], [0.03, h * 1.12, 0], 0.15, 0.006, c1, 0.006)]);
const CHATA = { fac: 24, reto: true } as Partial<Prim>;
export const MODELOS: Record<string, () => Prim[]> = {
  lapide: () => [box([0, 0.36, 0], [0.24, 0.38, 0.07], "#8a8c94", 0.03), ell([0, 0.74, 0], [0.24, 0.17, 0.07], "#8a8c94", 0.02), paint(box([0, 0.55, 0.07], [0.028, 0.17, 0.05], "#4a4c56", 0)), paint(box([0, 0.6, 0.07], [0.1, 0.026, 0.05], "#4a4c56", 0)), ell([0, 0.04, 0.1], [0.34, 0.1, 0.24], "#5a4634", 0.03)],
  mao: () => [cone([0, -0.1, 0], [0, 0.42, 0.03], 0.075, 0.06, O, 0.01), ell([0, 0.5, 0.04], [0.12, 0.12, 0.05], O, 0.02), ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => [cone([i * 0.06, 0.58, 0.05], [i * 0.095, 0.77 - Math.abs(i) * 0.03, 0.09], 0.032, 0.028, O, 0.004), cone([i * 0.095, 0.77 - Math.abs(i) * 0.03, 0.09], [i * 0.1, 0.84 - Math.abs(i) * 0.03, 0.22], 0.028, 0.006, O, 0.004)]), cone([0.1, 0.45, 0.05], [0.22, 0.56, 0.15], 0.032, 0.008, O, 0.006), ell([0, 0.02, 0], [0.24, 0.07, 0.24], "#5a4634", 0.03)],
  raiz: () => [...R(4, (a, i) => cone([sin(a) * 0.16, -0.05, cos(a) * 0.16], [sin(a + 0.8) * 0.12, 0.42 + i * 0.05, cos(a + 0.8) * 0.12], 0.085, 0.055, i % 2 ? "#6a4a30" : "#7a5a3a", 0.02)), cone([0.05, 0.42, 0.05], [-0.06, 0.9, 0.0], 0.09, 0.012, "#6a4a30", 0.03), cone([0.1, 0.35, 0.0], [0.3, 0.62, 0.05], 0.045, 0.008, "#7a5a3a", 0.01), ell([-0.06, 0.8, 0.05], [0.07, 0.03, 0.05], "#7ab04a", 0.006), ell([0.27, 0.6, 0.06], [0.06, 0.026, 0.05], "#94c85a", 0.006)],
  sal: () => lanca("#ffffff", "#ffc8d8", 5, 0.95),
  gelo: () => lanca("#e4f6ff", "#8ad0f0", 6, 1.05),
  cristal: () => lanca("#f0b8ff", "#a84aff", 5, 1.15),
  basalto: () => [[0, 0, 1.0], [0.19, 0.05, 0.7], [-0.17, 0.09, 0.8], [0.05, -0.19, 0.55], [-0.1, -0.15, 0.62]].flatMap(([x, z, h], i) => [cone([x, 0, z], [x, h - 0.1, z], 0.11, 0.105, i % 2 ? "#2a2830" : "#46444e", 0.003), ell([x, h, z], [0.085, 0.024, 0.085], i % 2 ? "#ff8a1a" : "#5a5862", 0.002)]),
  // ---- golpes do jogador: um objeto por habilidade, nenhum serve a duas (tools/confere-efeitos.mjs)
  // Abalo: a laje do piso levanta inteira, com o fio aceso na quebra
  laje: () => [box([0, 0.24, 0.06], [0.33, 0.3, 0.06], "#8d877c", 0.012, [-0.62, 0.1, 0]), box([0, 0.27, 0.1], [0.335, 0.27, 0.02], "#b4ad9e", 0.006, [-0.62, 0.1, 0]), box([0.2, 0.1, 0.28], [0.13, 0.09, 0.1], "#6f6a60", 0.02, [0.3, 0.5, 0.2]), box([-0.02, 0.045, -0.12], [0.3, 0.03, 0.035], "#ffd27a", 0.006)],
  // Linha: dois beiços de terra abertos pela lâmina, um de cada lado do corte
  sulco: () => both((s) => [-0.36, -0.12, 0.12, 0.36].flatMap((z, i) => [cone([0.1 * s, -0.02, z], [(0.27 + (i % 2) * 0.07) * s, 0.26 + ((i * 3) % 4) * 0.07, z + (i % 2 ? 0.07 : -0.05)], 0.15, 0.02, ["#5e4e3e", "#77644d", "#695744", "#826e55"][i], 0.012, { fac: 5, reto: true } as Partial<Prim>), ell([0.36 * s, 0.03, z + 0.05], [0.07, 0.05, 0.06], "#8d7a60", 0.008)])).concat([box([0, 0.015, 0], [0.045, 0.016, 0.5], "#fff0c0", 0.004)]),
  // Golpe Brutal: leque de lascas de aço e pedra, todas pra frente
  estilhaco: () => [-0.9, -0.45, 0, 0.45, 0.9].flatMap((a, i) => [cone([sin(a) * 0.1, -0.02, cos(a) * 0.05], [sin(a) * 0.52, 0.42 + (i % 2) * 0.2, cos(a) * 0.5 + 0.08], 0.085, 0.004, i % 2 ? "#c9d2de" : "#7d8796", 0.003, { fac: 4, reto: true } as Partial<Prim>)]),
  // Salto: torrão bruto que voa pra fora do buraco
  gleba: () => [ell([0, 0.2, 0], [0.2, 0.15, 0.17], "#5f4a36", 0.02), cone([0.06, 0.12, 0.04], [0.2, 0.34, 0.1], 0.13, 0.05, "#78604a", 0.012, { fac: 5, reto: true } as Partial<Prim>), cone([-0.08, 0.14, -0.02], [-0.24, 0.26, 0.05], 0.12, 0.04, "#4c3a2a", 0.012, { fac: 5, reto: true } as Partial<Prim>), ell([0.02, 0.3, -0.09], [0.08, 0.06, 0.07], "#96836a", 0.006), cone([-0.02, 0.1, 0.1], [0.06, -0.06, 0.2], 0.026, 0.006, "#8a6a48", 0.005)],
  // Machadada: a pedra racha no meio e as duas metades tombam
  cepo: () => both((s) => [cone([0.24 * s, -0.04, 0.05], [0.4 * s, 0.5, -0.05], 0.2, 0.07, "#6d655c", 0.01, { fac: 5, reto: true } as Partial<Prim>), cone([0.2 * s, -0.04, -0.2], [0.3 * s, 0.36, -0.28], 0.15, 0.05, "#58514a", 0.01, { fac: 5, reto: true } as Partial<Prim>), cone([0.22 * s, -0.04, 0.26], [0.33 * s, 0.24, 0.36], 0.13, 0.04, "#7d746a", 0.01, { fac: 5, reto: true } as Partial<Prim>)]).concat([box([0, 0.02, 0], [0.06, 0.02, 0.44], "#ffb27a", 0.006), box([0, 0.03, 0], [0.025, 0.024, 0.46], "#fff0d0", 0.004)]),
  // Totem de Brasa: roda de carvão com o miolo vivo
  carvao: () => [ell([0, 0.12, 0], [0.19, 0.13, 0.16], "#2a2220", 0.02), cone([0.1, 0.06, 0.08], [0.2, 0.2, 0.14], 0.1, 0.05, "#3a2e2a", 0.01, { fac: 5, reto: true } as Partial<Prim>), cone([-0.1, 0.05, 0.02], [-0.21, 0.17, 0.1], 0.09, 0.045, "#1e1816", 0.01, { fac: 5, reto: true } as Partial<Prim>), paint(ell([0.02, 0.22, 0.04], [0.13, 0.05, 0.1], "#ff7a1a")), cone([0.02, 0.2, 0], [-0.02, 0.62, 0.02], 0.1, 0.004, "#ff9a2a", 0.02), cone([0.03, 0.2, 0.03], [0.04, 0.44, 0.04], 0.06, 0.004, "#ffe08a", 0.01)],
  // Totem de Guerra: lança curta fincada com pano rasgado e penas
  estandarte: () => [cone([0, 0, 0], [0.03, 1.02, 0], 0.024, 0.02, MA, 0.003), cone([0.03, 1.0, 0], [0.036, 1.24, 0], 0.05, 0.003, "#d8dee8", 0.004), box([0.17, 0.78, 0.01], [0.14, 0.16, 0.014], "#a8282a", 0.008, [0, 0.16, 0.06]), cone([0.3, 0.7, 0.02], [0.44, 0.6, 0.05], 0.07, 0.006, "#8a1c20", 0.01), ...[0, 1].map((i) => cone([0.03, 0.94, 0.03], [-0.13 - i * 0.05, 0.72 - i * 0.05, 0.08], 0.03, 0.006, i ? "#f0e6d0" : "#e8a83a", 0.006))],
  // Arranque: barranco empurrado pra frente, com pedra solta e raiz
  aterro: () => [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const x = (i - 3) * 0.13, h = 0.42 - Math.abs(i - 3) * 0.08; return [cone([x, -0.04, -0.1], [x + ((i * 5) % 3 - 1) * 0.05, h, 0.14 + (i % 2) * 0.08], 0.13, 0.035, ["#6b523a", "#584230", "#806649"][i % 3], 0.014, { fac: 5, reto: true } as Partial<Prim>)]; }).concat([ell([0.16, 0.1, 0.24], [0.09, 0.07, 0.08], "#9a9284", 0.006), ell([-0.24, 0.08, 0.22], [0.07, 0.055, 0.06], "#857d70", 0.006), cone([-0.05, 0.3, 0.12], [0.14, 0.58, 0.24], 0.028, 0.008, "#8a6a48", 0.008)]),
  // Meteoro: rocha preta que ainda corre por dentro
  magma: () => [cone([0, 0, 0], [0.05, 0.42, 0.02], 0.27, 0.13, "#33221f", 0.02, { fac: 6, reto: true } as Partial<Prim>), cone([0.2, 0, 0.12], [0.3, 0.26, 0.18], 0.16, 0.07, "#46302a", 0.02), ell([0.05, 0.42, 0.02], [0.115, 0.03, 0.115], "#ffcf5a", 0.004), ...R(4, (a) => cone([sin(a) * 0.12 + 0.04, 0.4, cos(a) * 0.12], [sin(a) * 0.27, 0.03, cos(a) * 0.27], 0.03, 0.045, "#ff6a1a", 0.008))],
  // Bola de Fogo: línguas que se enrolam
  linguas: () => [0, 1, 2].flatMap((k) => { const a = k * 2.09; return [0, 1, 2, 3].map((i) => { const q = (j: number): [number, number, number] => [sin(a + j * 0.75) * (0.24 - j * 0.03), j * 0.2, cos(a + j * 0.75) * (0.24 - j * 0.03)]; return cone(q(i), q(i + 1), 0.1 - i * 0.022, 0.078 - i * 0.022, ["#ff5a1a", "#ff8a2a", "#ffb84a", "#ffe9a0"][i], 0.02); }); }),
  // Nova Gélida: flor de gelo deitada, pétala chata pra fora
  florgelo: () => [...R(6, (a, i) => cone([sin(a) * 0.05, 0.05, cos(a) * 0.05], [sin(a) * 0.44, 0.2 + (i % 2) * 0.08, cos(a) * 0.44], 0.1, 0.006, i % 2 ? "#bfe8ff" : "#eefaff", 0.004, { sz: 0.45 } as Partial<Prim>)), ell([0, 0.12, 0], [0.09, 0.1, 0.09], "#ffffff", 0.01)],
  // Geada: tufo de agulha branca, feito capim congelado
  tufogelo: () => R(11, (a, i) => cone([sin(a) * 0.07, 0, cos(a) * 0.07], [sin(a) * (0.16 + (i % 3) * 0.08), 0.34 + ((i * 5) % 4) * 0.12, cos(a) * (0.16 + (i % 3) * 0.08)], 0.03, 0.003, i % 3 ? "#e4f4ff" : "#9ad4f4", 0.004)),
  // Peso da Culpa: peso de balança, de ferro, com a argola
  peso: () => [cone([0, 0.02, 0], [0, 0.34, 0], 0.27, 0.2, "#3e424e", 0.01), cone([0, 0.34, 0], [0, 0.44, 0], 0.2, 0.09, "#4c515e", 0.01), ring([0, 0.04, 0], 0.265, 0.024, GO, 0.004), ...R(8, (a) => ell([sin(a) * 0.085, 0.55 + cos(a) * 0.085, 0], [0.032, 0.032, 0.026], "#5a606e", 0.02)), box([0, 0.19, 0.235], [0.018, 0.09, 0.02], GO, 0.003, [-0.2, 0, 0]), box([0, 0.23, 0.232], [0.06, 0.018, 0.02], GO, 0.003, [-0.2, 0, 0])],
  espinho: () => [...R(3, (a, i) => cone([sin(a) * 0.12, 0, cos(a) * 0.12], [sin(a) * 0.3, 0.8 + i * 0.07, cos(a) * 0.3], 0.085, 0.01, i % 2 ? "#3f7a3a" : "#27502a", 0.02)), ...R(9, (a, i) => cone([sin(a * 3) * 0.17, 0.2 + i * 0.065, cos(a * 3) * 0.17], [sin(a * 3) * 0.35, 0.27 + i * 0.065, cos(a * 3) * 0.35], 0.03, 0.003, IV, 0.004)), ell([0.05, 0.95, 0.1], [0.08, 0.075, 0.08], "#d8304a", 0.01)],
  lanca: () => [[0, 0, 0], [0.18, 0.12, 0.1], [-0.18, 0.08, -0.08]].flatMap(([x, z, r]) => [cone([x, 0, z], [x + r, 0.95, z + 0.05], 0.022, 0.022, MA, 0.003), cone([x + r, 0.92, z + 0.05], [x + r * 1.3, 1.22, z + 0.07], 0.055, 0.003, "#c8d4e2", 0.006), ring([x + r, 0.93, z + 0.05], 0.03, 0.012, GO, 0.002)]),
  costela: () => [...[0, 1, 2, 3].map((i) => cone([0.05 * sin(i * 1.6), 0.08 + i * 0.19, -0.08 + i * 0.05], [0.05 * sin(i * 1.6 + 1.6), 0.3 + i * 0.19, -0.03 + i * i * 0.032], 0.075 - i * 0.012, 0.062 - i * 0.012, O, 0.01)), cone([0, 0.84, 0.2], [0, 1.08, 0.46], 0.036, 0.004, O, 0.01), ell([0, 0.03, -0.05], [0.18, 0.08, 0.18], "#5a4634", 0.03)],
  tentaculo: () => [...[0, 1, 2, 3, 4].map((i) => cone([sin(i * 0.9) * 0.12, i * 0.22, cos(i * 0.7) * 0.07], [sin((i + 1) * 0.9) * 0.12, (i + 1) * 0.22, cos((i + 1) * 0.7) * 0.07], 0.13 - i * 0.023, 0.107 - i * 0.023, "#3a7480", 0.02)), ...[0, 1, 2, 3, 4, 5].map((i) => ell([sin(i * 0.75) * 0.12, 0.15 + i * 0.17, 0.15 - i * 0.012], [0.035 - i * 0.003, 0.035 - i * 0.003, 0.02], "#f0b8c8", 0.003)), ell([0, 0.02, 0], [0.26, 0.05, 0.26], "#8ad8e8", 0.02)],
  sombra: () => [cone([0, -0.1, 0], [0, 0.45, 0], 0.11, 0.07, "#2a1a4a", 0.03), ell([0, 0.55, 0.02], [0.14, 0.14, 0.06], "#6a3ab0", 0.03), ...[-1.5, -0.5, 0.5, 1.5].map((i) => cone([i * 0.07, 0.62, 0.03], [i * 0.13, 0.98 - Math.abs(i) * 0.05, 0.12], 0.036, 0.004, "#8a52d8", 0.01)), cone([0.12, 0.5, 0.03], [0.27, 0.66, 0.12], 0.036, 0.004, "#8a52d8", 0.01), ell([0, 0.02, 0], [0.28, 0.05, 0.28], "#120a22", 0.03)],
  labareda: () => [...R(5, (a, i) => cone([sin(a) * 0.14, 0, cos(a) * 0.14], [sin(a) * 0.18, 0.6 + (i % 3) * 0.17, cos(a) * 0.18], 0.13, 0.005, i % 2 ? "#ff7a1a" : "#ffb02a", 0.03)), cone([0, 0, 0], [0.02, 1.05, 0], 0.16, 0.005, "#ffe07a", 0.03)],
  estaca: () => [...[-1, 0, 1].map((i) => cone([i * 0.16, 0, 0], [i * 0.19, 0.8 + (i ? 0 : 0.18), 0.1], 0.06, 0.055, MA, 0.004)), ...[-1, 0, 1].map((i) => cone([i * 0.19, 0.78 + (i ? 0 : 0.18), 0.1], [i * 0.2, 1.0 + (i ? 0 : 0.18), 0.13], 0.058, 0.004, "#c8a070", 0.004)), cone([-0.26, 0.4, 0.05], [0.26, 0.44, 0.05], 0.035, 0.035, "#553a26", 0.004)],
  corrente: () => [0, 1, 2, 3, 4, 5].flatMap((i) => {
    // elos de pé, um virado pro outro, subindo e se fechando pra dentro
    const x = i * 0.07, y = 0.02 + i * 0.17, c = i % 2 ? "#c8b0ff" : "#8a6ad8", o = (a: number, b: number): [number, number, number] => (i % 2 ? [x + a, y + b, 0] : [x, y + b, a]);
    return [cone(o(-0.055, 0.03), o(-0.055, 0.17), 0.021, 0.021, c, 0.02), cone(o(0.055, 0.03), o(0.055, 0.17), 0.021, 0.021, c, 0.02), cone(o(-0.055, 0.03), o(0.055, 0.03), 0.021, 0.021, c, 0.02), cone(o(-0.055, 0.17), o(0.055, 0.17), 0.021, 0.021, c, 0.02)];
  }),
  // fita de nascimento: brota de pé, com o desenho da família e a ponta de ouro
  fita: () => [-0.2, 0.04, 0.24].flatMap((x, i) => { const c = ["#d9822e", "#2f8a8a", "#e6dac0"][i], d = ["#e2bf6a", "#f2e8d0", "#b8482e"][i], h = 1.0 + i * 0.14, z = (i - 1) * 0.12; return [cone([x, 0, z], [x + 0.05, h * 0.5, z + 0.05], 0.06, 0.075, c, 0.01, { sz: 0.3 } as Partial<Prim>), cone([x + 0.05, h * 0.5, z + 0.05], [x - 0.03, h, z], 0.075, 0.06, c, 0.01, { sz: 0.3 } as Partial<Prim>), ...[0.3, 0.55, 0.8].map((t) => paint(ell([x + 0.02, h * t, z + 0.03], [0.04, 0.05, 0.12], d))), ell([x - 0.03, h + 0.03, z], [0.05, 0.05, 0.03], GO, 0.003)]; }),
  ambar: () => [...lanca("#ffc04a", "#d8781a", 5, 1.0), ell([0, 0.16, 0], [0.2, 0.14, 0.19], "#e8942a", 0.03)],
  // vela acesa do tamanho de um joelho, com a cera escorrida; tubo de órgão; casulo de mortalha
  vela: () => [ell([0, 0.05, 0], [0.24, 0.05, 0.22], "#e4d8b6", 0.02), cone([0, 0, 0], [0, 0.62, 0], 0.105, 0.09, "#f6eed4", 0.008), ...R(7, (a, i) => cone([sin(a) * 0.085, 0.6, cos(a) * 0.085], [sin(a) * 0.115, 0.2 + ((i * 3) % 5) * 0.07, cos(a) * 0.115], 0.024, 0.03, "#fff8e4", 0.012)), cone([0, 0.62, 0], [0, 0.68, 0], 0.009, 0.007, "#1c1614", 0.001), ell([0, 0.76, 0], [0.05, 0.085, 0.05], "#4aa8ff", 0.004), cone([0, 0.76, 0], [0.01, 0.95, 0], 0.035, 0.003, "#d8f4ff", 0.01)],
  tubo: () => [cone([-0.03, 0.02, 0], [0.12, 1.45, 0.04], 0.12, 0.125, "#a8acb8", 0.004), ell([0.122, 1.46, 0.04], [0.118, 0.02, 0.118], "#2a2830", 0.002), ring([0.02, 0.5, 0.012], 0.128, 0.016, GO, 0.003), ring([0.11, 1.38, 0.037], 0.128, 0.016, GO, 0.003), box([0.0, 0.32, 0.115], [0.06, 0.05, 0.03], "#1c1a20", 0.01)],
  // grade de cela, chave de ogro, carimbo de cunhar e livro de contas
  grade: () => [...[-0.27, -0.09, 0.09, 0.27].map((x) => cone([x, 0, 0], [x, 1.15, 0], 0.028, 0.026, FE, 0.003)), ...[0.14, 0.62, 1.06].map((y) => box([0, y, 0], [0.33, 0.035, 0.035], FE, 0.008)), ...[-0.27, -0.09, 0.09, 0.27].map((x) => cone([x, 1.13, 0], [x, 1.3, 0], 0.036, 0.004, AC, 0.004)), box([0.2, 0.62, 0.04], [0.09, 0.1, 0.03], "#8a6a34", 0.012)],
  chave: () => [ring([0, 0.98, 0], 0.17, 0.045, "#a88a5a", 0.006), cone([0, 0.12, 0], [0, 0.82, 0], 0.042, 0.045, "#a88a5a", 0.004), ring([0, 0.76, 0], 0.035, 0.03, GO, 0.004), box([0.11, 0.14, 0], [0.1, 0.045, 0.028], "#a88a5a", 0.008), box([0.085, 0.29, 0], [0.075, 0.035, 0.028], "#a88a5a", 0.008)],
  cunho: () => [cone([0, 0.0, 0], [0, 0.2, 0], 0.3, 0.3, "#8a6a34", 0.004), cone([0, 0.2, 0], [0, 0.62, 0], 0.25, 0.22, FE, 0.006), ring([0, 0.2, 0], 0.29, 0.03, GO, 0.004), cone([0, 0.62, 0], [0, 0.78, 0], 0.13, 0.13, FE, 0.006), box([0, 0.8, 0], [0.34, 0.05, 0.06], MA, 0.014)],
  livro: () => [box([0, 0.3, 0], [0.32, 0.055, 0.42], "#7a2a34", 0.012, [0.15, 0.2, 0.1]), box([0.012, 0.3, 0.012], [0.3, 0.043, 0.4], "#ece6d6", 0.006, [0.15, 0.2, 0.1]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ell([0.29 * a, 0.3 - b * 0.06 + a * 0.03, 0.38 * b], [0.05, 0.05, 0.05], GO, 0.006)))],
  casulo: () => [ell([0, 0.42, 0], [0.2, 0.44, 0.19], "#d8ceb4", 0.01), ...[0, 1, 2, 3, 4, 5].map((i) => ring([0, 0.12 + i * 0.13, 0], 0.19 * Math.sqrt(1 - ((i - 2.3) / 3.6) ** 2), 0.022, i % 2 ? "#b8ac90" : "#f0e8d4", 0.006)), ...R(5, (a) => cone([sin(a) * 0.12, 0.3, cos(a) * 0.12], [sin(a) * 0.4, 0, cos(a) * 0.4], 0.02, 0.012, "#f0e8d4", 0.008))],
  // engrenagem de pau que sobe do chão com os dentes; comporta de tábua com a corrente; peneira em pé
  engrenagem: () => [cone([0, 0.5, -0.06], [0, 0.5, 0.06], 0.36, 0.36, "#7a5a3a", 0.006, CHATA), ...[0.4, 1.97, 3.54, 5.11].map((a) => carve(ell([sin(a) * 0.19, 0.5 + cos(a) * 0.19, 0], [0.085, 0.085, 0.3], "#5a4028"), 0.006)), ...[1.185, 2.756].map((a) => box([0, 0.5, 0], [0.26, 0.04, 0.075], "#94704c", 0.008, [0, 0, a])), cone([0, 0.5, -0.09], [0, 0.5, 0.09], 0.085, 0.085, FE, 0.004, CHATA), ...R(11, (a) => box([sin(a) * 0.41, 0.5 + cos(a) * 0.41, 0], [0.045, 0.06, 0.05], "#c8a06a", 0.008, [0, 0, -a]))],
  comporta: () => [...[-0.26, 0, 0.26].map((x, i) => box([x, 0.55 + (i % 2) * 0.03, 0], [0.122, 0.56, 0.055], i % 2 ? "#6a4e36" : "#7a5c40", 0.01)), ...[0.25, 0.86].map((y) => box([0, y, 0.05], [0.4, 0.05, 0.025], FE, 0.006)), ...[-0.26, 0, 0.26].flatMap((x) => [0.25, 0.86].map((y) => ell([x, y, 0.078], [0.022, 0.022, 0.014], "#9aa2ae", 0.001))), ring([0, 1.17, 0], 0.06, 0.02, FE, 0.003), ell([0.2, 0.06, 0.08], [0.14, 0.05, 0.08], "#5a7a4a", 0.02)],
  peneira: () => [ring([0, 0.5, 0], 0.001, 0.001, "#a07c4e"), ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, b = ((i + 1) / 16) * 2 * PI; return cone([sin(a) * 0.4, 0.46 + cos(a) * 0.4, 0], [sin(b) * 0.4, 0.46 + cos(b) * 0.4, 0], 0.045, 0.045, i % 4 ? "#a07c4e" : "#c8a06a", 0.006); }), ...[-0.24, -0.12, 0, 0.12, 0.24].flatMap((x) => { const h = Math.sqrt(0.16 - x * x) * 0.96; return [cone([x, 0.46 - h, 0], [x, 0.46 + h, 0], 0.012, 0.012, "#e8dcc0", 0.002), cone([-h, 0.46 + x, 0], [h, 0.46 + x, 0], 0.012, 0.012, "#e8dcc0", 0.002)]; })],
  // serraria: cunha de ferro na lasca, piso da roda, lampião de ronda, ripa de medir, caixão em pé
  cunha: () => [cone([0, 0.0, 0], [0, 0.62, 0], 0.03, 0.17, "#8b97a8", 0.004, { fac: 4, reto: true } as Partial<Prim>), box([0, 0.66, 0], [0.15, 0.05, 0.15], "#c8d0dc", 0.014), ...R(6, (a, i) => cone([sin(a) * 0.12, 0, cos(a) * 0.12], [sin(a) * 0.36, 0.24 + (i % 3) * 0.1, cos(a) * 0.36], 0.05, 0.004, i % 2 ? "#e0b47a" : "#b98a54", 0.004))],
  piso: () => [box([0, 0.42, 0], [0.44, 0.06, 0.2], "#7a5c42", 0.012, [0.5, 0, 0]), box([0, 0.2, 0.12], [0.44, 0.05, 0.16], "#5e4632", 0.012, [1.0, 0, 0]), ...both((s) => [box([0.38 * s, 0.34, 0.02], [0.05, 0.34, 0.07], "#4e3a2a", 0.012, [0.3, 0, 0]), ell([0.38 * s, 0.6, 0.06], [0.03, 0.03, 0.03], FE, 0.002)]), ...R(5, (a) => ell([sin(a) * 0.3, 0.05, cos(a) * 0.3], [0.1, 0.05, 0.09], "#8a6a4a", 0.02))],
  lampiaozinho: () => [cone([0, 0, 0], [0, 0.95, 0], 0.03, 0.026, MA, 0.003), cone([0, 0.94, 0], [0.16, 1.02, 0], 0.02, 0.016, MA, 0.006), cone([0.16, 0.92, 0], [0.16, 0.86, 0], 0.03, 0.09, FE, 0.003), ell([0.16, 0.74, 0], [0.075, 0.1, 0.075], "#ffc45a", 0.003), ell([0.16, 0.73, 0.04], [0.04, 0.06, 0.05], "#fff4c8", 0.001), box([0.16, 0.63, 0], [0.085, 0.016, 0.085], FE, 0.01)],
  ripa: () => [...[-0.2, 0.0, 0.2].map((x, i) => box([x, 0.5 + (i % 2) * 0.08, 0], [0.05, 0.5 + (i % 2) * 0.08, 0.022], i % 2 ? "#ecc68c" : "#d0a468", 0.006, [0, 0, (i - 1) * -0.1])), ...[0.3, 0.5, 0.7, 0.9].map((y) => box([0.0, y, 0.02], [0.056, 0.008, 0.012], "#6a3a24", 0.001))],
  caixao: () => [...[0, 1, 2, 3, 4].map((i) => box([0, 0.14 + i * 0.27, 0], [[0.18, 0.21, 0.24, 0.28, 0.2][i], 0.14, 0.13], i % 2 ? "#c08c58" : "#a87848", 0.014)), box([0, 0.78, 0.14], [0.02, 0.26, 0.012], "#5e3a24", 0.003), box([0, 0.9, 0.14], [0.1, 0.02, 0.012], "#5e3a24", 0.003), ...R(5, (a) => cone([sin(a) * 0.14, 0.06, cos(a) * 0.1], [sin(a) * 0.4, -0.02, cos(a) * 0.36], 0.05, 0.01, "#7a4a30", 0.012))],
  // ---- caem
  tampa: () => [...[0, 1, 2, 3, 4].map((i) => box([0, 0.1, -0.54 + i * 0.27], [[0.2, 0.23, 0.27, 0.31, 0.22][i], 0.05, 0.14], i % 2 ? "#ecc68c" : "#c89a60", 0.012)), box([0, 0.16, 0.1], [0.022, 0.016, 0.3], "#6a4228", 0.003), box([0, 0.16, 0.24], [0.12, 0.016, 0.022], "#6a4228", 0.003)],
  prego: () => [cone([0, 0.0, 0], [0, 0.74, 0], 0.012, 0.046, "#8b97a8", 0.002, { fac: 4, reto: true } as Partial<Prim>), cone([0, 0.74, 0], [0, 0.8, 0], 0.13, 0.12, "#c8d0dc", 0.004)],
  pingo: () => [ell([0, 0.16, 0], [0.17, 0.15, 0.17], "#1e1714", 0.02), cone([0, 0.2, 0], [0.02, 0.5, 0], 0.13, 0.01, "#1e1714", 0.03), ell([0.07, 0.2, 0.12], [0.05, 0.05, 0.05], "#ff9a3a", 0.004), ell([-0.09, 0.14, 0.11], [0.04, 0.035, 0.04], "#ff7a1a", 0.004)],
  mo: () => [cone([0, 0.04, 0], [0, 0.24, 0], 0.42, 0.42, "#a09a90", 0.008, CHATA), carve(cone([0, 0.0, 0], [0, 0.4, 0], 0.075, 0.075, "#5a5650"), 0.004), ...R(8, (a) => carve(cone([sin(a) * 0.12, 0.25, cos(a) * 0.12], [sin(a + 0.35) * 0.4, 0.25, cos(a + 0.35) * 0.4], 0.016, 0.022, "#6e6a64"), 0.004)), ring([0, 0.14, 0], 0.42, 0.024, FE, 0.003)],
  gaiola: () => [ring([0, 0.06, 0], 0.27, 0.028, "#8a7a4a", 0.003), ring([0, 0.62, 0], 0.27, 0.022, "#8a7a4a", 0.003), ...R(10, (a) => cone([sin(a) * 0.27, 0.05, cos(a) * 0.27], [sin(a) * 0.27, 0.64, cos(a) * 0.27], 0.012, 0.012, "#a8925a", 0.002)), ...R(6, (a) => cone([sin(a) * 0.26, 0.62, cos(a) * 0.26], [0, 0.9, 0], 0.014, 0.014, "#a8925a", 0.002)), ring([0, 0.97, 0], 0.06, 0.016, "#8a7a4a", 0.002), ell([0, 0.05, 0], [0.26, 0.02, 0.26], "#5a4a30", 0.002)],
  pedra: () => [ell([0, 0.3, 0], [0.36, 0.3, 0.33], "#8a8d92", 0.02), ell([0.17, 0.42, 0.06], [0.2, 0.17, 0.2], "#a0a3a8", 0.03), ell([-0.16, 0.2, 0.12], [0.2, 0.17, 0.18], "#75787e", 0.03), paint(ell([0.05, 0.55, 0], [0.22, 0.09, 0.2], "#6f9a4a"))],
  // terra do teto do túnel, com a raiz junto; e o bloco claro que os ogros empilharam no portão
  torrao: () => [ell([0, 0.28, 0], [0.34, 0.27, 0.32], "#5c4632", 0.02), ell([0.17, 0.4, 0.07], [0.19, 0.16, 0.18], "#6e553c", 0.03), ell([-0.18, 0.2, 0.12], [0.19, 0.15, 0.17], "#4a3828", 0.03), ell([0.05, 0.2, 0.26], [0.09, 0.08, 0.08], "#8a8078", 0.004), ...[-1, 0, 1].map((i) => cone([i * 0.14, 0.48, 0], [i * 0.24, 0.78 - Math.abs(i) * 0.08, 0.06], 0.022, 0.005, "#c8b08a", 0.006))],
  bloco: () => [box([0, 0.3, 0], [0.42, 0.29, 0.33], "#9a8e78", 0.012), paint(box([0, 0.56, 0], [0.5, 0.05, 0.4], "#c4b89c", 0.002)), ...[-0.22, 0, 0.22].map((x) => paint(box([x, 0.34, 0.33], [0.016, 0.12, 0.03], "#5e5546", 0)))],
  neve: () => [ell([0, 0.32, 0], [0.36, 0.34, 0.36], "#f4faff", 0.02), ell([0.14, 0.44, 0.1], [0.18, 0.17, 0.18], "#ffffff", 0.04), ell([-0.15, 0.24, 0.13], [0.17, 0.15, 0.15], "#d4e6f4", 0.04)],
  estalactite: () => [cone([0, 1.05, 0], [0, 0, 0], 0.26, 0.006, "#6a5a52", 0.01), cone([0.15, 1.05, 0.05], [0.13, 0.42, 0.05], 0.13, 0.006, "#7e6c62", 0.02), cone([-0.13, 1.05, -0.05], [-0.13, 0.55, -0.03], 0.12, 0.006, "#5a4a44", 0.02)],
  bala: () => [ell([0, 0.22, 0], [0.22, 0.22, 0.22], "#2e323c", 0.002), paint(ell([-0.07, 0.35, 0.1], [0.07, 0.05, 0.06], "#7a8494"))],
  fardo: () => [box([0, 0.3, 0], [0.42, 0.27, 0.32], "#d0a850", 0.05), ...[-0.18, 0.18].map((x) => paint(box([x, 0.3, 0], [0.018, 0.4, 0.4], "#6a4e24", 0.001))), ...R(9, (a, i) => cone([sin(a) * 0.34, 0.3 + (i % 3) * 0.1, cos(a) * 0.28], [sin(a) * 0.58, 0.34 + (i % 2) * 0.2, cos(a) * 0.5], 0.014, 0.003, i % 2 ? "#e8ca78" : "#b88f3c", 0.003))],
  saco: () => [ell([0, 0.27, 0], [0.27, 0.28, 0.25], "#8a7a5a", 0.02), cone([0, 0.48, 0], [0.05, 0.66, 0.02], 0.08, 0.13, "#a89470", 0.02), ring([0.01, 0.52, 0], 0.085, 0.02, "#5a4630", 0.004), ell([0.2, 0.08, 0.16], [0.2, 0.09, 0.17], "#2c2230", 0.03), ell([-0.16, 0.06, 0.2], [0.16, 0.07, 0.14], "#3e3044", 0.03)],
  barril: () => [cone([0, 0.06, 0], [0, 0.36, 0], 0.2, 0.26, "#9a6a3a", 0.01), cone([0, 0.36, 0], [0, 0.66, 0], 0.26, 0.2, "#9a6a3a", 0.01), ring([0, 0.17, 0], 0.235, 0.026, FE, 0.002), ring([0, 0.55, 0], 0.235, 0.026, FE, 0.002), ell([0, 0.78, 0], [0.16, 0.02, 0.16], "#c89a5a", 0.002), cone([0, 0.76, 0], [0.05, 0.95, 0], 0.014, 0.012, "#3a2a22", 0.002), ell([0.055, 0.97, 0], [0.045, 0.05, 0.045], "#ffd04a", 0.002)],
  ancora: () => [cone([0, 0.2, 0], [0, 1.15, 0], 0.052, 0.05, FE, 0.004), ring([0, 1.27, 0], 0.09, 0.028, FE, 0.004), box([0, 1.02, 0], [0.32, 0.036, 0.036], MA, 0.014), ...both((s) => [cone([0, 0.12, 0], [0.27 * s, 0.24, 0], 0.075, 0.055, FE, 0.02), cone([0.27 * s, 0.24, 0], [0.42 * s, 0.5, 0], 0.055, 0.04, FE, 0.02), cone([0.4 * s, 0.42, 0], [0.47 * s, 0.68, 0], 0.095, 0.005, "#6a7c84", 0.01)])],
  bigorna: () => [box([0, 0.42, 0], [0.27, 0.11, 0.17], FE, 0.03), cone([0.24, 0.44, 0], [0.56, 0.47, 0], 0.1, 0.012, FE, 0.02), box([0, 0.26, 0], [0.13, 0.12, 0.1], "#3a3e48", 0.03), box([0, 0.08, 0], [0.24, 0.085, 0.17], FE, 0.03), paint(box([0, 0.53, 0], [0.27, 0.02, 0.17], AC, 0)), ell([-0.12, 0.545, 0.03], [0.06, 0.012, 0.05], "#ff8a1a", 0.002)],
  coluna: () => [cone([0, 0.05, 0], [0, 1.05, 0], 0.18, 0.16, "#b8a888", 0.006), ...R(8, (a) => carve(cone([sin(a) * 0.19, 0.1, cos(a) * 0.19], [sin(a) * 0.17, 1.05, cos(a) * 0.17], 0.026, 0.026, "#b8a888"), 0.004)), box([0, 0.06, 0], [0.24, 0.06, 0.24], "#a0906e", 0.02), box([0, 1.14, 0], [0.24, 0.07, 0.24], "#a0906e", 0.02), paint(ell([0.1, 1.15, 0.1], [0.14, 0.1, 0.14], "#6aa84a"))],
  lustre: () => [ring([0, 0.4, 0], 0.32, 0.03, GO, 0.004), cone([0, 0.18, 0], [0, 0.95, 0], 0.035, 0.022, GO, 0.006), ell([0, 0.2, 0], [0.09, 0.09, 0.09], GO, 0.01), ...R(6, (a) => cone([0, 0.75, 0], [sin(a) * 0.32, 0.42, cos(a) * 0.32], 0.012, 0.012, GO, 0.002)), ...R(6, (a) => cone([sin(a) * 0.32, 0.42, cos(a) * 0.32], [sin(a) * 0.32, 0.58, cos(a) * 0.32], 0.026, 0.024, IV, 0.002)), ...R(6, (a) => cone([sin(a) * 0.32, 0.6, cos(a) * 0.32], [sin(a) * 0.32, 0.74, cos(a) * 0.32], 0.03, 0.003, "#ffb02a", 0.004))],
  bandeira: () => [cone([0, 0, 0], [0.04, 1.5, 0], 0.026, 0.024, MA, 0.003), cone([0.04, 1.48, 0], [0.045, 1.66, 0], 0.04, 0.004, GO, 0.004), box([0.27, 1.18, 0.02], [0.22, 0.24, 0.016], "#a8303a", 0.01, [0, 0.12, 0.04]), carve(cone([0.56, 1.18, 0.02], [0.4, 1.18, 0.02], 0.11, 0.01, "#a8303a"), 0.004), paint(ell([0.24, 1.19, 0.03], [0.08, 0.08, 0.08], GO)), ell([0, 0.02, 0], [0.18, 0.06, 0.18], "#5a4634", 0.03)],
  tronco: () => [cone([-0.5, 0.18, 0], [0.5, 0.2, 0], 0.17, 0.19, "#6a4a30", 0.01), ell([0.66, 0.2, 0], [0.03, 0.17, 0.17], "#c8a070", 0.002), cone([0.1, 0.3, 0.05], [0.18, 0.6, 0.1], 0.05, 0.03, "#553a26", 0.01), ell([-0.15, 0.36, 0], [0.2, 0.07, 0.15], "#5a8440", 0.02)],
  osso: () => [cone([-0.24, 0.3, 0], [0.24, 0.4, 0], 0.05, 0.05, O, 0.006), ...both((s) => [ell([0.27 * s, 0.35 + 0.055 * s + 0.045, 0.02], [0.065, 0.06, 0.06], O, 0.01), ell([0.3 * s, 0.35 + 0.055 * s - 0.045, 0.02], [0.065, 0.06, 0.06], O, 0.01)])],
  cranio: () => [ell([0, 0.3, 0], [0.2, 0.2, 0.22], O, 0.02), box([0, 0.12, 0.08], [0.11, 0.07, 0.1], O, 0.03), ...both((s) => [carve(ell([0.08 * s, 0.28, 0.2], [0.055, 0.055, 0.06], O), 0.006), ell([0.08 * s, 0.28, 0.14], [0.026, 0.026, 0.02], "#d08aff", 0)]), paint(ell([0, 0.19, 0.2], [0.022, 0.03, 0.06], "#2a1830")), ...[-2, -1, 0, 1, 2].map((i) => paint(box([i * 0.035, 0.1, 0.18], [0.006, 0.04, 0.05], "#2a1830", 0)))],
  brasa: () => [ell([0, 0.26, 0], [0.24, 0.23, 0.24], "#4a2018", 0.01), ell([0.1, 0.34, 0.1], [0.13, 0.12, 0.12], "#ff7a1a", 0.02), ell([-0.12, 0.2, 0.12], [0.1, 0.09, 0.09], "#ffb02a", 0.02), ...R(5, (a) => cone([sin(a) * 0.12, 0.42, cos(a) * 0.12], [sin(a) * 0.16, 0.78, cos(a) * 0.16], 0.08, 0.004, "#ff8a2a", 0.02))],
  moeda: () => [ell([0, 0.1, 0], [0.13, 0.1, 0.13], GO, 0.01), ...R(7, (a, i) => ell([sin(a) * 0.2, 0.04 + (i % 3) * 0.05, cos(a) * 0.2], [0.07, 0.022, 0.07], i % 2 ? GO : "#ffd86a", 0.002)), ell([0, 0.24, 0], [0.07, 0.022, 0.07], "#ffe89a", 0.002)],
  flecha: () => [[0, 0], [0.18, 0.1], [-0.15, 0.14], [0.05, -0.17]].flatMap(([x, z], i) => [cone([x, 0, z], [x + 0.07, 0.62 + i * 0.03, z - 0.09], 0.013, 0.013, "#b98a52", 0.002), ...[0, 1].map((k) => box([x + 0.07, 0.6 + i * 0.03, z - 0.09], k ? [0.05, 0.075, 0.006] : [0.006, 0.075, 0.05], i % 2 ? "#a8303a" : IV, 0.004, [0.14, 0, -0.1]))]),
  ovo: () => [ell([0, 0.24, 0], [0.2, 0.25, 0.2], "#f4e8d0", 0.004), paint(ell([0.05, 0.3, 0.15], [0.07, 0.08, 0.08], "#c8a878")), ...R(6, (a) => cone([sin(a) * 0.14, 0.06, cos(a) * 0.14], [sin(a) * 0.4, 0.0, cos(a) * 0.4], 0.018, 0.01, "#fbf8f0", 0.006))],
  corvo: () => [ell([0, 0.55, 0], [0.09, 0.09, 0.19], "#15131c", 0.02), ell([0, 0.62, 0.18], [0.07, 0.07, 0.075], "#1e1b28", 0.02), cone([0, 0.61, 0.24], [0, 0.58, 0.37], 0.03, 0.004, GO, 0.004), ...both((s) => [cone([0.06 * s, 0.58, 0.03], [0.36 * s, 0.72, -0.05], 0.055, 0.03, "#15131c", 0.02), cone([0.36 * s, 0.72, -0.05], [0.55 * s, 0.6, -0.16], 0.036, 0.006, "#2a2636", 0.01), ell([0.045 * s, 0.645, 0.225], [0.014, 0.014, 0.012], "#c8ff6a", 0)])],
};
const GEOS = new Map<string, THREE.BufferGeometry>();
export const geoOf = (id: string) => {
  let g = GEOS.get(id);
  if (!g) GEOS.set(id, (g = sculpt(MODELOS[id](), 0.024)));
  return g;
};

interface Obj { m: THREE.Mesh; t: number; dur: number; mode: "cai" | "sobe" | "voa"; at: P3; from?: P3; s: number; rot: number; color: string; hit?: boolean }
export class GolpesFx {
  private list: Obj[] = [];
  private mat = animeMaterial({ vertexColors: true, char: true });
  constructor(private scene: THREE.Scene, private vfx: VFX) {}

  // deixa os modelos dos golpes de um chefe prontos antes da luta
  warm(moves: Move[]) {
    for (const q of moves) for (const p of (q.v ?? "").split(" ")) if (p.includes(":")) geoOf(p.split(":")[1]);
  }
  put(id: string, mode: Obj["mode"], at: P3, color: string, delay = 0, o: { s?: number; dur?: number; from?: P3; rot?: number } = {}) {
    if (this.list.length > 90) return;
    const m = new THREE.Mesh(geoOf(id), this.mat);
    m.castShadow = true;
    m.visible = false;
    this.scene.add(m);
    this.list.push({ m, t: -delay, dur: o.dur ?? (mode === "sobe" ? 1.05 : 0.95), mode, at: at.clone(), from: o.from, s: o.s ?? 0.9 + rnd() * 0.25, rot: o.rot ?? rnd() * 6.28, color });
  }
  private burst(p: P3, c: string, n = 10, up = 3, spread = 2, size = 3.6) {
    for (let i = 0; i < n; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (rnd() - 0.5) * 0.7, 0.12, p.z + (rnd() - 0.5) * 0.7), vel: new THREE.Vector3((rnd() - 0.5) * spread * 2, up * (0.4 + rnd()), (rnd() - 0.5) * spread * 2), color: "#ffffff", color2: c, life: 0.4 + rnd() * 0.35, size, drag: 1.6 });
  }

  // aviso: o que cai do céu já aparece caindo durante o preparo, e chega junto com a pancada
  warn(q: Move, tiles: [number, number][], t: number) {
    const cai = (q.v ?? "").split(" ").find((p) => p.startsWith("cai:"));
    if (!cai) return;
    const id = cai.slice(4), c = q.c ?? "#ffd0a0";
    for (const [x, z] of centers(q, tiles)) this.put(id, "cai", new THREE.Vector3(x, 0, z), c, Math.max(0, t - 0.55), { s: 1.05 + rnd() * 0.2 });
  }
  // pancada. `from` = onde está o chefe
  hit(q: Move, tiles: [number, number][], from: P3, facing: number) {
    const c = q.c ?? "#ffd0a0", V = this.vfx, pts = tiles.map(([x, z]) => new THREE.Vector3(x, 0, z)), far = (p: P3) => Math.hypot(p.x - from.x, p.z - from.z), fwd = new THREE.Vector3(sin(facing), 0, cos(facing));
    const few = pts.length <= 12 ? pts : pts.filter((_, i) => i % Math.ceil(pts.length / 12) === 0);
    for (const part of (q.v ?? "").split(" ")) {
      const [k, id] = part.split(":");
      if (k === "sobe") {
        // brota de dentro pra fora, um atrás do outro
        for (const p of pts.length <= 26 ? pts : pts.filter((_, i) => i % 2 === 0)) this.put(id, "sobe", p, c, Math.min(0.5, far(p) * 0.045));
        for (const p of few) V.dustBurst(p, 4, 1.4);
      } else if (k === "voa") for (const p of few) this.put(id, "voa", p, c, rnd() * 0.12, { from: from.clone().setY(1.6), dur: 0.42 });
      else if (k === "garras") {
        for (let i = -1; i <= 1; i++) V.zap([from.clone().add(fwd.clone().multiplyScalar(0.6)).add(new THREE.Vector3(fwd.z * i * 0.35 - fwd.z * 0.9, 1.9, -fwd.x * i * 0.35 + fwd.x * 0.9)), from.clone().add(fwd.clone().multiplyScalar(1.5)).add(new THREE.Vector3(fwd.z * i * 0.35 + fwd.z * 0.9, 0.25, -fwd.x * i * 0.35 - fwd.x * 0.9))], c, 0.3);
        for (const p of few) this.burst(p, c, 4, 1.4);
      } else if (k === "corte") {
        V.wave(from.clone().setY(0.9), fwd, c, 1.25).dur = 0.3;
        V.impact(from.clone().add(fwd).setY(1), true, c);
        for (const p of few) this.burst(p, c, 4, 2);
      } else if (k === "onda") {
        for (const p of few) V.ring(p, 0.95, 0.42, c, 0.2), this.burst(p, c, 6, 3.4, 0.8, 5);
      } else if (k === "terra") {
        for (const p of few) V.crack(p, 1), V.dustBurst(p, 7, 2.4), V.spike(p, rnd() * 0.08, 0.6);
      } else if (k === "raio") {
        for (const p of few) V.zap([new THREE.Vector3(p.x + 0.8, 6, p.z - 0.5), new THREE.Vector3(p.x - 0.35, 4, p.z), new THREE.Vector3(p.x + 0.3, 2, p.z), p], c, 0.34), this.burst(p, c, 5, 2.4);
      } else if (k === "fogo") {
        for (const p of pts) for (let i = 0; i < 4; i++) V.spark({ pos: new THREE.Vector3(p.x + (rnd() - 0.5) * 0.8, 0.1, p.z + (rnd() - 0.5) * 0.8), vel: new THREE.Vector3((rnd() - 0.5) * 0.6, 2.2 + rnd() * 2.4, (rnd() - 0.5) * 0.6), color: "#fff0a0", color2: i % 2 ? "#ff5a1a" : "#ffb02a", life: 0.6 + rnd() * 0.3, size: 7, drag: 1.4 });
        V.light(pts[pts.length >> 1].clone().setY(1), "#ff8a2a", 9, 0.5, 8);
      } else if (k === "vento") {
        for (const p of pts) for (let i = 0; i < 3; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.2 + rnd() * 0.9, p.z + (rnd() - 0.5)), vel: new THREE.Vector3(fwd.x * 6 + (rnd() - 0.5) * 2, 0.5 + rnd(), fwd.z * 6 + (rnd() - 0.5) * 2), color: "#ffffff", color2: c, life: 0.5, size: 4.5, drag: 1.2 });
      } else if (k === "nevoa") {
        for (const p of pts) for (let i = 0; i < 4; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.2 + rnd() * 0.5, p.z + (rnd() - 0.5)), vel: new THREE.Vector3((rnd() - 0.5) * 0.8, 0.3 + rnd() * 0.5, (rnd() - 0.5) * 0.8), color: c, color2: c, life: 1 + rnd() * 0.5, size: 8, drag: 1 });
      } else if (k === "farinha") {
        // pó: levanta de uma vez e demora a assentar. Baixo e ralo, pra não tapar o próximo aviso
        const n = pts.length > 24 ? 1 : 2;
        for (const p of pts) for (let i = 0; i < n; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.1 + rnd() * 0.5, p.z + (rnd() - 0.5)), vel: new THREE.Vector3(fwd.x * 1.6 + (rnd() - 0.5) * 2.4, 0.5 + rnd() * 0.8, fwd.z * 1.6 + (rnd() - 0.5) * 2.4), color: "#9c9486", color2: "#6e675c", life: 0.6 + rnd() * 0.5, size: 7 + rnd() * 5, drag: 2.8 });
        for (const p of few) V.dustBurst(p, 3, 1.6, "#a89f8e");
      } else if (k === "serragem") {
        // pó de madeira: dourado, baixo, com lasca voando
        const n = pts.length > 24 ? 1 : 2;
        for (const p of pts) for (let i = 0; i < n; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.1 + rnd() * 0.6, p.z + (rnd() - 0.5)), vel: new THREE.Vector3(fwd.x * 2 + (rnd() - 0.5) * 2.4, 0.6 + rnd(), fwd.z * 2 + (rnd() - 0.5) * 2.4), color: i ? "#f0d8a0" : "#d0a868", color2: "#a07c48", life: 0.5 + rnd() * 0.4, size: 5 + rnd() * 4, drag: 2.6 });
        for (const p of few) V.dustBurst(p, 4, 2, "#e8c890");
      } else if (k === "uivo") {
        for (let i = 0; i < 4; i++) setTimeout(() => V.ring(from, 2.2 + i * 1.1, 0.5, i % 2 ? "#ffffff" : c, 0.4, 0.5 + i * 0.35), i * 90);
        for (const p of few) this.burst(p, c, 3, 1.6);
      } else if (k === "vortice") {
        for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = 1 + rnd() * (q.r ?? 4); V.spark({ pos: new THREE.Vector3(from.x + cos(a) * r, 0.15 + rnd() * 0.6, from.z + sin(a) * r), vel: new THREE.Vector3(-cos(a) * 4 - sin(a) * 5, 0.6 + rnd(), -sin(a) * 4 + cos(a) * 5), color: "#ffffff", color2: c, life: 0.7, size: 4.4, drag: 0.8 }); }
        V.ring(from, 0.6, 0.6, c, (q.r ?? 4) + 0.5);
      } else if (k === "teia") {
        for (const p of few) for (let i = 0; i < 4; i++) { const a = (i / 4) * 3.14 + rnd(); V.zap([new THREE.Vector3(p.x + cos(a) * 0.5, 0.12, p.z + sin(a) * 0.5), new THREE.Vector3(p.x - cos(a) * 0.5, 0.12, p.z - sin(a) * 0.5)], "#f4f0ff", 0.7); }
      } else if (k === "fio") {
        // fios esticados: cada quadrado liga com os vizinhos marcados, e um fio sai da mão do dono
        const tem = new Set(tiles.map((t) => `${t}`)), g: THREE.BufferGeometry[] = [], cs = [c, "#f4e8cc", "#2fa8a8", "#e2bf6a"];
        const estica = (a: P3, b: P3, r: number, cor: string) => { const d = b.clone().sub(a), q = new THREE.CylinderGeometry(r, r, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), k2 = new THREE.Color(cor), col = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) k2.toArray(col, i); q.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.push(q); };
        for (const [x, z] of tiles) for (const [i, j] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (tem.has(`${[x + i, z + j]}`)) for (const e of [-0.22, 0.04, 0.27]) if (tiles.length < 40 || rnd() < 0.7) estica(new THREE.Vector3(x + j * e, 0.14 + rnd() * 0.12, z - i * e), new THREE.Vector3(x + i + j * e, 0.14 + rnd() * 0.12, z + j - i * e), 0.022, cs[Math.floor(rnd() * 4)]);
        const l = few.reduce((p, q2) => (far(q2) > far(p) ? q2 : p), few[0]);
        if (l) for (const e of [-0.12, 0.12]) estica(from.clone().add(new THREE.Vector3(e, 1.35, 0)), l.clone().setY(0.16), 0.024, c);
        if (g.length) {
          const m = new THREE.Mesh(mergeGeometries(g)!, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }));
          this.scene.add(m), this.fios.push({ m, t: 0 });
        }
        for (const p of few) this.burst(p, c, 2, 1.1);
      } else if (k === "tiro") {
        const g = from.clone().add(fwd.clone().multiplyScalar(1)).setY(1.4);
        V.impact(g, true, "#ffd070");
        for (let i = 0; i < 14; i++) V.puff({ pos: g.clone(), vel: new THREE.Vector3(fwd.x * 3 + (rnd() - 0.5) * 3, rnd() * 1.6, fwd.z * 3 + (rnd() - 0.5) * 3), color: "#d8d0c8", color2: "#8a8078", life: 0.8, size: 5, drag: 2 });
        for (const p of few) this.burst(p, "#ffd070", 5, 2.2);
      } else if (k === "chama") {
        // labareda baixa de vela: sobe da altura do joelho, sem tapar a luta
        for (const p of few) {
          for (let i = 0; i < 9; i++) V.spark({ pos: new THREE.Vector3(p.x + (rnd() - 0.5) * 0.5, 0.15 + rnd() * 0.3, p.z + (rnd() - 0.5) * 0.5), vel: new THREE.Vector3((rnd() - 0.5) * 0.7, 1.6 + rnd() * 2, (rnd() - 0.5) * 0.7), color: i % 3 ? c : "#ffffff", color2: c, life: 0.5 + rnd() * 0.3, size: 5.5, drag: 1.6 });
          V.ring(p, 0.7, 0.36, c, 0.16);
        }
        V.light(pts[pts.length >> 1].clone().setY(0.8), c, 5, 0.45, 6);
      } else if (k === "luz") for (const p of few) V.pillar(p, c, 0.55, 0.42, 0.85);
      else if (k === "sangue") for (const p of few) this.burst(p, "#e03a2a", 5, 2.2);
      else if (k === "folhas" || k === "petalas" || k === "penas" || k === "moedas") {
        const cs = k === "folhas" ? ["#94c85a", "#5a8a3a"] : k === "petalas" ? ["#ff6a88", "#ffc0d0"] : k === "penas" ? ["#f0d48a", "#8ab8f0"] : ["#ffd86a", "#e0a83a"];
        for (const p of pts) for (let i = 0; i < 3; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.3 + rnd() * 1.6, p.z + (rnd() - 0.5)), vel: new THREE.Vector3((rnd() - 0.5) * 4, 1.4 + rnd() * 2, (rnd() - 0.5) * 4), color: cs[i % 2], color2: cs[(i + 1) % 2], life: 0.9 + rnd() * 0.5, size: 4, drag: 1.8 });
      } else if (k === "sino") {
        for (let i = 0; i < 3; i++) setTimeout(() => (V.ring(from, 4.5, 0.7, c, 0.6, 1.6 - i * 0.5), V.ring(from, 3.4, 0.6, "#ffffff", 0.4, 0.2)), i * 170);
      }
    }
    if ((q.v ?? "").includes("cai:")) for (const [x, z] of centers(q, tiles)) { const p = new THREE.Vector3(x, 0, z); V.crack(p, 1.3), V.dustBurst(p, 12, 3), V.ring(p, 1.5, 0.35, c, 0.3); }
    V.light(from.clone().setY(1.4), c, 4, 0.35, 7);
  }

  private fios: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number }[] = []; // fio esticado: vibra, afrouxa e some
  private fio(dt: number) {
    for (const o of [...this.fios]) {
      o.t += dt;
      o.m.position.y = sin(o.t * 90) * 0.03 * Math.max(0, 1 - o.t * 3);
      o.m.material.opacity = Math.min(1, (0.75 - o.t) * 4);
      if (o.t < 0.75) continue;
      this.scene.remove(o.m), o.m.geometry.dispose(), o.m.material.dispose();
      this.fios.splice(this.fios.indexOf(o), 1);
    }
  }
  update(dt: number) {
    this.fio(dt);
    for (const o of [...this.list]) {
      o.t += dt;
      if (o.t < 0) continue;
      const m = o.m, k = o.t / o.dur;
      if (k >= 1) {
        this.scene.remove(m);
        this.list.splice(this.list.indexOf(o), 1);
        continue;
      }
      m.visible = true;
      m.rotation.set(0, o.rot, 0);
      if (o.mode === "cai") {
        // 0,55 s caindo, uma quicada e some no chão
        const f = Math.min(1, o.t / 0.55), y = o.t < 0.55 ? 9 * (1 - f * f) : Math.max(0, 0.32 * sin(Math.min(1, (o.t - 0.55) / 0.18) * PI));
        m.position.set(o.at.x, y - (k > 0.82 ? (k - 0.82) * 5 : 0), o.at.z);
        m.scale.setScalar(o.s);
        if (o.t < 0.55) m.rotation.z = (1 - f) * 0.6;
      } else if (o.mode === "sobe") {
        const u = Math.min(1, o.t / 0.13), over = u < 1 ? u * 1.12 : 1 + 0.12 * Math.max(0, 1 - (o.t - 0.13) / 0.12), d = k > 0.72 ? (k - 0.72) / 0.28 : 0;
        m.position.set(o.at.x, -d * 1.1, o.at.z);
        m.scale.set(o.s, o.s * Math.max(0.05, over), o.s);
      } else {
        m.position.lerpVectors(o.from!, o.at, k).setY(o.from!.y * (1 - k) + sin(k * PI) * 1.1);
        m.scale.setScalar(o.s * 0.8);
        m.rotation.y = Math.atan2(o.at.x - o.from!.x, o.at.z - o.from!.z);
        if (rnd() < dt * 30) this.vfx.spark({ pos: m.position.clone(), vel: new THREE.Vector3(0, 0.3, 0), color: "#ffffff", color2: o.color, life: 0.3, size: 3, drag: 1 });
      }
    }
  }
  clear() {
    for (const o of this.list) this.scene.remove(o.m);
    this.list = [];
    for (const o of this.fios) this.scene.remove(o.m), o.m.geometry.dispose(), o.m.material.dispose();
    this.fios = [];
  }
}
// onde cada objeto cai: no meio de cada pancada 3 × 3, ou espalhado se o desenho for outro
function centers(q: Move, tiles: [number, number][]): [number, number][] {
  if (!tiles.length) return [];
  if (q.s === "chuva" || q.s === "area" || q.s === "alvo") {
    const x = tiles.map((t) => t[0]), z = tiles.map((t) => t[1]);
    return [[(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2]];
  }
  const n = Math.ceil(tiles.length / 9);
  return tiles.filter((_, i) => i % n === 0);
}
