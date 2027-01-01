import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Move } from "../sim/data/monsters";
import { pingo, type Forma } from "../sim/formas";
import { ehCristal, moita } from "./cristais";
import { FxHeroi } from "./fx-heroi";
import { animeMaterial } from "./materials";
import { box, carve, cone, ell, paint, ring, sculpt, type Prim } from "./sculpt";
import { Terra, type Chao, type Rompe } from "./terra-fx";
import type { VFX } from "./vfx";

// Efeito próprio de cada golpe de chefe. A receita vem em `Move.v` (src/sim/data/chefes.ts), com partes separadas
// por espaço: "cai:ancora", "sobe:gelo", "garras", "raio"… O objeto que cai ou brota é esculpido aqui embaixo.
// Tudo sai do TAMANHO DA FORMA que machuca (sim/formas.ts): num círculo cai uma coisa só, que enche o círculo. O objeto pode ser esculpido
// em qualquer tamanho: quem cuida disso é `medida`.
type P3 = THREE.Vector3;
const { sin, cos, PI, random: rnd } = Math;
const both = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
const O = "#e6d9b8", AC = "#9aa6b8", FE = "#4a4e58", MA = "#7a5638", GO = "#e0b24a", IV = "#f6ecd4";
const R = (n: number, f: (a: number, i: number) => Prim) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i));
const CHATA = { fac: 24, reto: true } as Partial<Prim>;
export const MODELOS: Record<string, () => Prim[]> = {
  lapide: () => [box([0, 0.36, 0], [0.24, 0.38, 0.07], "#8a8c94", 0.03), ell([0, 0.74, 0], [0.24, 0.17, 0.07], "#8a8c94", 0.02), paint(box([0, 0.55, 0.07], [0.028, 0.17, 0.05], "#4a4c56", 0)), paint(box([0, 0.6, 0.07], [0.1, 0.026, 0.05], "#4a4c56", 0)), ell([0, 0.04, 0.1], [0.34, 0.1, 0.24], "#5a4634", 0.03)],
  mao: () => [cone([0, -0.1, 0], [0, 0.42, 0.03], 0.075, 0.06, O, 0.01), ell([0, 0.5, 0.04], [0.12, 0.12, 0.05], O, 0.02), ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => [cone([i * 0.06, 0.58, 0.05], [i * 0.095, 0.77 - Math.abs(i) * 0.03, 0.09], 0.032, 0.028, O, 0.004), cone([i * 0.095, 0.77 - Math.abs(i) * 0.03, 0.09], [i * 0.1, 0.84 - Math.abs(i) * 0.03, 0.22], 0.028, 0.006, O, 0.004)]), cone([0.1, 0.45, 0.05], [0.22, 0.56, 0.15], 0.032, 0.008, O, 0.006), ell([0, 0.02, 0], [0.24, 0.07, 0.24], "#5a4634", 0.03)],
  raiz: () => [...R(4, (a, i) => cone([sin(a) * 0.16, -0.05, cos(a) * 0.16], [sin(a + 0.8) * 0.12, 0.42 + i * 0.05, cos(a + 0.8) * 0.12], 0.085, 0.055, i % 2 ? "#6a4a30" : "#7a5a3a", 0.02)), cone([0.05, 0.42, 0.05], [-0.06, 0.9, 0.0], 0.09, 0.012, "#6a4a30", 0.03), cone([0.1, 0.35, 0.0], [0.3, 0.62, 0.05], 0.045, 0.008, "#7a5a3a", 0.01), ell([-0.06, 0.8, 0.05], [0.07, 0.03, 0.05], "#7ab04a", 0.006), ell([0.27, 0.6, 0.06], [0.06, 0.026, 0.05], "#94c85a", 0.006)],
  basalto: () => [[0, 0, 1.0], [0.19, 0.05, 0.7], [-0.17, 0.09, 0.8], [0.05, -0.19, 0.55], [-0.1, -0.15, 0.62]].flatMap(([x, z, h], i) => [cone([x, 0, z], [x, h - 0.1, z], 0.11, 0.105, i % 2 ? "#2a2830" : "#46444e", 0.003), ell([x, h, z], [0.085, 0.024, 0.085], i % 2 ? "#ff8a1a" : "#5a5862", 0.002)]),
  // ---- golpes do jogador: um objeto por habilidade, nenhum serve a duas (tools/confere-efeitos.mjs)
  // Totem de Brasa: roda de carvão com o miolo vivo
  carvao: () => [ell([0, 0.12, 0], [0.19, 0.13, 0.16], "#2a2220", 0.02), cone([0.1, 0.06, 0.08], [0.2, 0.2, 0.14], 0.1, 0.05, "#3a2e2a", 0.01, { fac: 5, reto: true } as Partial<Prim>), cone([-0.1, 0.05, 0.02], [-0.21, 0.17, 0.1], 0.09, 0.045, "#1e1816", 0.01, { fac: 5, reto: true } as Partial<Prim>), paint(ell([0.02, 0.22, 0.04], [0.13, 0.05, 0.1], "#ff7a1a")), cone([0.02, 0.2, 0], [-0.02, 0.62, 0.02], 0.1, 0.004, "#ff9a2a", 0.02), cone([0.03, 0.2, 0.03], [0.04, 0.44, 0.04], 0.06, 0.004, "#ffe08a", 0.01)],
  // Totem de Guerra: lança curta fincada com pano rasgado e penas
  estandarte: () => [cone([0, 0, 0], [0.03, 1.02, 0], 0.024, 0.02, MA, 0.003), cone([0.03, 1.0, 0], [0.036, 1.24, 0], 0.05, 0.003, "#d8dee8", 0.004), box([0.17, 0.78, 0.01], [0.14, 0.16, 0.014], "#a8282a", 0.008, [0, 0.16, 0.06]), cone([0.3, 0.7, 0.02], [0.44, 0.6, 0.05], 0.07, 0.006, "#8a1c20", 0.01), ...[0, 1].map((i) => cone([0.03, 0.94, 0.03], [-0.13 - i * 0.05, 0.72 - i * 0.05, 0.08], 0.03, 0.006, i ? "#f0e6d0" : "#e8a83a", 0.006))],
  // Bola de Fogo: línguas que se enrolam
  linguas: () => [0, 1, 2].flatMap((k) => { const a = k * 2.09; return [0, 1, 2, 3].map((i) => { const q = (j: number): [number, number, number] => [sin(a + j * 0.75) * (0.24 - j * 0.03), j * 0.2, cos(a + j * 0.75) * (0.24 - j * 0.03)]; return cone(q(i), q(i + 1), 0.1 - i * 0.022, 0.078 - i * 0.022, ["#ff5a1a", "#ff8a2a", "#ffb84a", "#ffe9a0"][i], 0.02); }); }),
  // Nova Gélida: flor de gelo deitada, pétala chata pra fora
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
  // vela acesa do tamanho de um joelho, com a cera escorrida; tubo de órgão; casulo de mortalha
  vela: () => [ell([0, 0.05, 0], [0.24, 0.05, 0.22], "#e4d8b6", 0.02), cone([0, 0, 0], [0, 0.62, 0], 0.105, 0.09, "#f6eed4", 0.008), ...R(7, (a, i) => cone([sin(a) * 0.085, 0.6, cos(a) * 0.085], [sin(a) * 0.115, 0.2 + ((i * 3) % 5) * 0.07, cos(a) * 0.115], 0.024, 0.03, "#fff8e4", 0.012)), cone([0, 0.62, 0], [0, 0.68, 0], 0.009, 0.007, "#1c1614", 0.001), ell([0, 0.76, 0], [0.05, 0.085, 0.05], "#4aa8ff", 0.004), cone([0, 0.76, 0], [0.01, 0.95, 0], 0.035, 0.003, "#d8f4ff", 0.01)],
  // grade de cela, chave de ogro, carimbo de cunhar e livro de contas
  grade: () => [...[-0.27, -0.09, 0.09, 0.27].map((x) => cone([x, 0, 0], [x, 1.15, 0], 0.028, 0.026, FE, 0.003)), ...[0.14, 0.62, 1.06].map((y) => box([0, y, 0], [0.33, 0.035, 0.035], FE, 0.008)), ...[-0.27, -0.09, 0.09, 0.27].map((x) => cone([x, 1.13, 0], [x, 1.3, 0], 0.036, 0.004, AC, 0.004)), box([0.2, 0.62, 0.04], [0.09, 0.1, 0.03], "#8a6a34", 0.012)],
  // engrenagem de pau que sobe do chão com os dentes; comporta de tábua com a corrente; peneira em pé
  // serraria: cunha de ferro na lasca, piso da roda, lampião de ronda, ripa de medir, caixão em pé
  // Castelo dos Desertores: o elo e o gancho da corrente do Fabrício, o contrapeso dele, dois pavês lado a lado, o pique que sai do chão,
  // baqueta de tambor-mor, e o brasão com o nome riscado
  // o que se arremessa da mão: a ponta é pra cima (`RETO`), voa de ponta e nunca girando
  punhal: () => [cone([0, 0, 0], [0, 0.2, 0], 0.03, 0.026, "#4a2e1e", 0.003), box([0, 0.22, 0], [0.11, 0.018, 0.026], GO, 0.006), cone([0, 0.24, 0], [0, 0.78, 0], 0.062, 0.004, "#dfe8f2", 0.003, { fac: 4, reto: true } as Partial<Prim>), ell([0, 0, 0], [0.036, 0.036, 0.036], GO, 0.003)],
  machadinha: () => [cone([0, 0, -0.34], [0, 0, 0.34], 0.03, 0.034, "#8a6644", 0.003), box([0, 0, 0.3], [0.03, 0.05, 0.07], "#7a8696", 0.004), cone([0.02, 0, 0.29], [0.24, 0, 0.31], 0.055, 0.15, "#c8d4e0", 0.004, { sz: 1, fac: 4 } as Partial<Prim>), box([0.235, 0, 0.31], [0.012, 0.02, 0.15], "#f4f9fd", 0.002)],
  // a lança do Nassim: comprida, de ponta em folha, com o pano ocre dele perto do ferro
  azagaia: () => [cone([0, -0.5, 0], [0, 0.86, 0], 0.028, 0.026, "#7a4c2c", 0.002), cone([0, 0.84, 0], [0, 0.98, 0], 0.07, 0.085, "#dfe6ee", 0.002, { fac: 4 } as Partial<Prim>), cone([0, 0.98, 0], [0, 1.34, 0], 0.085, 0.004, "#eef4fa", 0.002, { fac: 4 } as Partial<Prim>), ell([0, 0.8, 0], [0.05, 0.05, 0.05], "#e0a83a", 0.003), cone([0.02, 0.76, 0], [0.13, 0.5, 0.02], 0.05, 0.02, "#e0a03a", 0.004), cone([-0.02, 0.74, 0], [-0.1, 0.46, -0.03], 0.04, 0.016, "#f0be5c", 0.004)],
  virote: () => [cone([0, 0, 0], [0, 0.72, 0], 0.024, 0.024, "#8a6238", 0.002), cone([0, 0.7, 0], [0, 0.96, 0], 0.075, 0.004, "#dfe8f2", 0.002, { fac: 4, reto: true } as Partial<Prim>), ...[0, 1, 2].map((i) => box([sin(i * 2.09) * 0.05, 0.1, cos(i * 2.09) * 0.05], [0.006, 0.09, 0.05], "#c8402e", 0.003, [0, i * 2.09, 0]))],
  talher: () => [cone([0, 0, 0], [0, 0.4, 0], 0.03, 0.022, "#f4f0ff", 0.004), ell([0, 0, 0], [0.045, 0.06, 0.03], GO, 0.004), box([0, 0.46, 0], [0.085, 0.05, 0.016], "#f4f0ff", 0.01), ...[-1, 0, 1].map((x) => cone([x * 0.062, 0.48, 0], [x * 0.062, 0.8, 0], 0.017, 0.004, "#ffffff", 0.002))],
  novelo: () => [ell([0, 0.26, 0], [0.27, 0.26, 0.27], "#b8b0cc", 0.01), ...R(7, (a, i) => cone([sin(a) * 0.24, 0.12 + (i % 3) * 0.12, cos(a) * 0.24], [sin(a + 1.6) * 0.27, 0.36 - (i % 3) * 0.08, cos(a + 1.6) * 0.27], 0.022, 0.018, "#ffffff", 0.004)), ...R(4, (a) => cone([sin(a) * 0.2, 0.3, cos(a) * 0.2], [sin(a) * 0.46, 0.44, cos(a) * 0.46], 0.016, 0.003, "#d8d0ea", 0.004))],
  femur: () => [cone([-0.3, 0.12, 0], [0.3, 0.12, 0], 0.055, 0.055, "#d8c8a0", 0.02), ...both((q) => [ell([0.36 * q, 0.13, 0.065], [0.09, 0.08, 0.075], "#cbb98c", 0.03), ell([0.36 * q, 0.13, -0.065], [0.09, 0.08, 0.075], "#cbb98c", 0.03)])],
  lingote: () => [box([0, 0.16, 0], [0.34, 0.13, 0.17], "#ff8a2a", 0.03), box([0, 0.26, 0], [0.26, 0.05, 0.12], "#ffd070", 0.02), box([0, 0.07, 0], [0.35, 0.05, 0.18], "#8a3a1e", 0.02)],
  chumbo: () => [ell([0, 0.2, 0], [0.24, 0.19, 0.24], "#ff9a3a", 0.02), ell([0.08, 0.28, 0.06], [0.16, 0.12, 0.16], "#ffe0a0", 0.03), ell([-0.14, 0.12, 0.1], [0.13, 0.1, 0.13], "#b4bccb", 0.03), ell([0.1, 0.08, -0.14], [0.14, 0.08, 0.12], "#8d97a8", 0.03), ...R(5, (a) => ell([sin(a) * 0.32, 0.1 + 0.05 * sin(a * 2), cos(a) * 0.32], [0.05, 0.05, 0.05], "#ffc060", 0.01))],
  incenso: () => [ell([0, 0, 0.2], [0.17, 0.17, 0.19], GO, 0.006), ring([0, 0, 0.2], 0.175, 0.03, "#8a5a24", 0.004), ell([0, 0, 0.36], [0.11, 0.11, 0.08], "#ffb04a", 0.01), cone([0, 0, -0.04], [0, 0, 0.06], 0.03, 0.09, "#c8963c", 0.006)],
  elo: () => { const l = 10, q = (j: number): [number, number, number] => { const a = (j / l) * 2 * PI; return [cos(a) * 0.075, 0, sin(a) * 0.14]; }; return Array.from({ length: l }, (_, j) => cone(q(j), q(j + 1), 0.032, 0.032, "#8d97a8", 0.004)); },
  anzol: () => { const q = (j: number): [number, number, number] => { const a = -PI * 0.5 + (j / 8) * PI * 1.35; return [cos(a) * 0.2, 0, 0.2 + sin(a) * 0.2]; }; return [...Array.from({ length: 8 }, (_, j) => cone(q(j), q(j + 1), 0.05 - j * 0.004, 0.046 - j * 0.005, "#c8d2e0", 0.004)), ring([0, 0, -0.06], 0.07, 0.026, GO, 0.003)]; },
  prumo: () => [cone([0, 0, 0], [0, 0.46, 0], 0.26, 0.15, "#6b7280", 0.008), cone([0, 0.46, 0], [0, 0.54, 0], 0.07, 0.06, "#4a505c", 0.004), ring([0, 0.64, 0], 0.09, 0.026, "#8d97a8", 0.003), ring([0, 0.1, 0], 0.245, 0.022, GO, 0.003), box([0, 0.28, 0.2], [0.09, 0.06, 0.02], GO, 0.004, [-0.24, 0, 0])],
  paves: () => [-0.27, 0.27].flatMap((x, i) => [box([x, 0.52, 0], [0.24, 0.5, 0.05], i ? "#3f5788" : "#4a6498", 0.03), box([x, 0.52, 0.045], [0.045, 0.5, 0.045], "#c3ccd9", 0.012), ...[0.1, 0.94].map((y) => box([x, y, 0.03], [0.245, 0.035, 0.045], "#8b94a4", 0.006)), ell([x, 0.6, 0.09], [0.085, 0.085, 0.05], "#dfe6f0", 0.006), paint(box([x, 0.34, 0.05], [0.17, 0.02, 0.03], "#b03a34", 0.001, [0, 0, 0.5]))]),
  pique: () => [cone([0, 0, 0], [0.16, 1.15, 0.05], 0.03, 0.026, "#8a5f3c", 0.003), cone([0.16, 1.12, 0.05], [0.21, 1.5, 0.066], 0.07, 0.003, "#dfe8f2", 0.004), ring([0.15, 1.08, 0.047], 0.04, 0.02, "#8b94a4", 0.002), box([0.1, 0.96, 0.05], [0.08, 0.07, 0.01], "#b03a34", 0.006, [0, 0.2, 0.3]), ell([0, 0.02, 0], [0.16, 0.07, 0.15], "#77706a", 0.03)],
  brasao: () => [cone([0, 0.16, 0], [0, 0.2, 0], 0.3, 0.3, "#4a6498", 0.006, CHATA), ring([0, 0.19, 0], 0.3, 0.035, "#c3ccd9", 0.003), box([0, 0.215, 0], [0.04, 0.02, 0.26], "#e4e9f1", 0.004), box([0, 0.215, -0.05], [0.18, 0.02, 0.04], "#e4e9f1", 0.004), box([0.02, 0.24, 0.02], [0.3, 0.014, 0.022], "#c8352e", 0.003, [0, 0.7, 0]), box([-0.02, 0.24, 0.03], [0.28, 0.014, 0.02], "#c8352e", 0.003, [0, 0.95, 0])],
  // flecha de guerra inteira (ponta pra baixo) e a estaca da armadilha, com ponta de ferro e corda
  // flecha de guerra cravada: haste fina, três penas estreitas e a ponta enterrada
  seta: () => [cone([0, -0.12, 0], [0, 0.86, 0], 0.017, 0.015, "#a07850", 0.002), cone([0, 0.1, 0], [0, -0.12, 0], 0.034, 0.004, "#b8c2d0", 0.002), ...R(3, (a) => box([sin(a) * 0.036, 0.74, cos(a) * 0.036], [0.005, 0.11, 0.034], "#e9e2d0", 0.004, [0, a, 0])), ring([0, 0.6, 0], 0.018, 0.008, "#7a9a4a", 0.001)],
  estrepe: () => [cone([0, -0.1, 0], [0, 0.72, 0], 0.075, 0.06, "#7a5636", 0.006), cone([0, 0.7, 0], [0, 1.08, 0], 0.075, 0.004, "#c8d2de", 0.004, { fac: 6, reto: true } as Partial<Prim>), ring([0, 0.7, 0], 0.07, 0.018, "#5a6270", 0.003), ring([0, 0.3, 0], 0.074, 0.02, "#d2bf90", 0.004), ring([0, 0.35, 0], 0.073, 0.02, "#b8a474", 0.004), ell([0, 0, 0], [0.2, 0.08, 0.18], "#5a4634", 0.03)],
  // corrente de ferro da ponte, elo por elo; e o saco da ração, com o grão escorrendo pela costura
  elos: () => [0, 1, 2, 3, 4].flatMap((i) => { const y = 0.12 + i * 0.25, w = 0.1, h = 0.17, l = 12, q = (j: number): [number, number, number] => { const a = (j / l) * 2 * PI, x = cos(a) * w, yy = y + sin(a) * h; return i % 2 ? [x + i * 0.02, yy, 0] : [i * 0.02, yy, x]; }; return Array.from({ length: l }, (_, j) => cone(q(j), q(j + 1), 0.036, 0.036, i % 2 ? "#7d8796" : "#5c6472", 0.004)); }).concat([ell([0, 0, 0], [0.2, 0.07, 0.18], "#4a3a2e", 0.03)]),
  // Casulos do Breu: carretel que rebenta do piso; nó gordo de corda; armadilha de urso aberta; estaca de fosso com terra;
  // trouxa de renda; leito com o travesseiro; bilro com contas; rede de peso; lampião que ela apagou
  armadilha: () => [cone([0, 0.02, 0], [0, 0.07, 0], 0.13, 0.11, "#3a3c44", 0.004), ...both((s) => Array.from({ length: 7 }, (_, i) => { const q = (j: number): [number, number, number] => { const a = (j / 7) * PI; return [cos(a) * 0.38, 0.05 + sin(a) * 0.17, sin(a) * 0.33 * s]; }, m = q(i + 0.5); return [cone(q(i), q(i + 1), 0.034, 0.034, "#5a5e6a", 0.004), cone(m, [m[0] * 0.86, m[1] + 0.17, m[2] * 0.84], 0.036, 0.003, "#c8cfda", 0.004, { fac: 4, reto: true } as Partial<Prim>)]; }).flat()), box([0, 0.05, 0], [0.42, 0.02, 0.05], "#4a4e58", 0.006), ...[0, 1, 2].map((i) => ring([0.48 + i * 0.09, 0.04, i % 2 ? 0.03 : -0.02], 0.045, 0.014, "#7a7e8a", 0.003))],
  puas: () => [ell([0, 0.02, 0], [0.4, 0.07, 0.36], "#54402e", 0.02), ...[[-0.2, 0.06, 0.62, -0.1], [0.02, -0.12, 0.84, 0.04], [0.2, 0.1, 0.7, 0.12], [-0.04, 0.2, 0.52, -0.02]].flatMap(([x, z, h, d], i) => [cone([x, 0, z], [x + d * 0.7, h * 0.78, z + 0.03], 0.058, 0.05, i % 2 ? "#6a4e34" : "#7c5c3e", 0.004), cone([x + d * 0.7, h * 0.76, z + 0.03], [x + d, h + 0.12, z + 0.045], 0.052, 0.003, "#e8d2a4", 0.003, { fac: 5, reto: true } as Partial<Prim>)]), ...R(6, (a, i) => ell([sin(a) * 0.36, 0.05, cos(a) * 0.32], [0.09, 0.07 + (i % 2) * 0.03, 0.08], i % 2 ? "#6b523a" : "#463424", 0.02))],
  // ---- caem
  rede: () => [...[-0.36, -0.12, 0.12, 0.36].flatMap((q) => [cone([q, 0.16 - q * q * 0.5, -0.46], [q, 0.16 - q * q * 0.5, 0.46], 0.016, 0.016, "#d2bf90", 0.006), cone([-0.46, 0.16 - q * q * 0.5, q], [0.46, 0.16 - q * q * 0.5, q], 0.016, 0.016, "#b8a474", 0.006)]), ...R(12, (a, i) => ell([sin(a) * 0.54, 0.06, cos(a) * 0.54], [0.05, 0.06, 0.05], i % 2 ? "#70757f" : "#565a64", 0.004)), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI; return cone([sin(a) * 0.54, 0.09, cos(a) * 0.54], [sin(b) * 0.54, 0.09, cos(b) * 0.54], 0.024, 0.024, "#e0cfa2", 0.004); })],
  apagado: () => [cone([0, 0.0, 0], [0, 0.07, 0], 0.17, 0.15, "#6a5a3a", 0.004), ell([0, 0.27, 0], [0.125, 0.19, 0.125], "#c8d0c8", 0.004), ...R(4, (a) => cone([sin(a + 0.4) * 0.15, 0.06, cos(a + 0.4) * 0.15], [sin(a + 0.4) * 0.13, 0.47, cos(a + 0.4) * 0.13], 0.018, 0.016, "#8a7448", 0.003)), cone([0, 0.45, 0], [0, 0.58, 0], 0.17, 0.05, "#8a7448", 0.004), ring([0, 0.63, 0], 0.07, 0.016, "#a88e58", 0.003), cone([0, 0.62, 0], [0.05, 0.86, 0.02], 0.03, 0.075, "#e6e4ea", 0.03)],
  prego: () => [cone([0, 0.0, 0], [0, 0.74, 0], 0.01, 0.04, "#7a8698", 0.002, { fac: 4, reto: true } as Partial<Prim>), cone([0, 0.74, 0], [0, 0.78, 0], 0.075, 0.07, "#9aa6b8", 0.003, { fac: 6, reto: true } as Partial<Prim>)],
  pingo: () => [ell([0, 0.16, 0], [0.17, 0.15, 0.17], "#1e1714", 0.02), cone([0, 0.2, 0], [0.02, 0.5, 0], 0.13, 0.01, "#1e1714", 0.03), ell([0.07, 0.2, 0.12], [0.05, 0.05, 0.05], "#ff9a3a", 0.004), ell([-0.09, 0.14, 0.11], [0.04, 0.035, 0.04], "#ff7a1a", 0.004)],
  mo: () => [cone([0, 0.04, 0], [0, 0.24, 0], 0.42, 0.42, "#a09a90", 0.008, CHATA), carve(cone([0, 0.0, 0], [0, 0.4, 0], 0.075, 0.075, "#5a5650"), 0.004), ...R(8, (a) => carve(cone([sin(a) * 0.12, 0.25, cos(a) * 0.12], [sin(a + 0.35) * 0.4, 0.25, cos(a + 0.35) * 0.4], 0.016, 0.022, "#6e6a64"), 0.004)), ring([0, 0.14, 0], 0.42, 0.024, FE, 0.003)],
  gaiola: () => [ring([0, 0.06, 0], 0.27, 0.028, "#8a7a4a", 0.003), ring([0, 0.62, 0], 0.27, 0.022, "#8a7a4a", 0.003), ...R(10, (a) => cone([sin(a) * 0.27, 0.05, cos(a) * 0.27], [sin(a) * 0.27, 0.64, cos(a) * 0.27], 0.012, 0.012, "#a8925a", 0.002)), ...R(6, (a) => cone([sin(a) * 0.26, 0.62, cos(a) * 0.26], [0, 0.9, 0], 0.014, 0.014, "#a8925a", 0.002)), ring([0, 0.97, 0], 0.06, 0.016, "#8a7a4a", 0.002), ell([0, 0.05, 0], [0.26, 0.02, 0.26], "#5a4a30", 0.002)],
  pedra: () => [box([0, 0.3, 0], [0.3, 0.26, 0.27], "#8a857c", 0.05, [0.2, 0.4, 0.15], 0.03), box([0.14, 0.38, 0.05], [0.22, 0.2, 0.22], "#9c968b", 0.04, [0.5, -0.3, 0.6], 0.02), box([-0.16, 0.22, 0.08], [0.2, 0.2, 0.22], "#757068", 0.04, [-0.4, 0.7, 0.3], 0.02), box([0.02, 0.18, -0.16], [0.24, 0.16, 0.16], "#69645d", 0.04, [0.3, 0.2, -0.5], 0.02), ...R(5, (a, i) => carve(cone([sin(a) * 0.3, 0.12 + i * 0.09, cos(a) * 0.3], [sin(a + 0.9) * 0.32, 0.34 + i * 0.05, cos(a + 0.9) * 0.32], 0.02, 0.008, "#4e4a44"), 0.004))],
  // terra do teto do túnel, com a raiz junto; e o bloco claro que os ogros empilharam no portão
  torrao: () => [ell([0, 0.28, 0], [0.34, 0.27, 0.32], "#5c4632", 0.02), ell([0.17, 0.4, 0.07], [0.19, 0.16, 0.18], "#6e553c", 0.03), ell([-0.18, 0.2, 0.12], [0.19, 0.15, 0.17], "#4a3828", 0.03), ell([0.05, 0.2, 0.26], [0.09, 0.08, 0.08], "#8a8078", 0.004), ...[-1, 0, 1].map((i) => cone([i * 0.14, 0.48, 0], [i * 0.24, 0.78 - Math.abs(i) * 0.08, 0.06], 0.022, 0.005, "#c8b08a", 0.006))],
  bloco: () => [box([0, 0.3, 0], [0.42, 0.29, 0.33], "#9a8e78", 0.012), paint(box([0, 0.56, 0], [0.5, 0.05, 0.4], "#c4b89c", 0.002)), ...[-0.22, 0, 0.22].map((x) => paint(box([x, 0.34, 0.33], [0.016, 0.12, 0.03], "#5e5546", 0)))],
  neve: () => [ell([0, 0.32, 0], [0.33, 0.31, 0.33], "#c4dcf0", 0.02), ...R(9, (a, i) => ell([sin(a * 2.3) * 0.22, 0.18 + (i % 4) * 0.1, cos(a * 2.3) * 0.22], [0.15, 0.13, 0.15], i % 3 ? "#d8eaf8" : "#a4c4e0", 0.03)), ell([0.1, 0.52, 0.08], [0.15, 0.1, 0.15], "#eef8ff", 0.03), ...R(6, (a, i) => cone([sin(a) * 0.3, 0.3 + (i % 2) * 0.12, cos(a) * 0.3], [sin(a) * 0.42, 0.36 + (i % 2) * 0.12, cos(a) * 0.42], 0.05, 0.01, "#e4f6ff", 0.006))],
  estalactite: () => [cone([0, -0.12, 0], [0.02, 0.5, 0], 0.02, 0.13, "#7d7886", 0.004, CHATA), cone([0.02, 0.48, 0], [0, 0.98, 0], 0.13, 0.24, "#6a6574", 0.006, CHATA), cone([0, 0.95, 0], [0.03, 1.1, 0.02], 0.25, 0.2, "#8d8794", 0.01, CHATA), ...R(4, (a, i) => cone([sin(a) * 0.17, 0.62 - i * 0.06, cos(a) * 0.17], [sin(a) * 0.21, 1.02, cos(a) * 0.21], 0.01, 0.085, i % 2 ? "#746f7e" : "#847e8c", 0.004, CHATA))],
  // Poços: rebite cuspido, lingote que se solta do teto, e o ovo dela
  rebite: () => [cone([0, 0, 0], [0, 0.5, 0], 0.07, 0.06, "#a08478", 0.004), ell([0, 0.52, 0], [0.13, 0.07, 0.13], "#d8b8a4", 0.006), cone([0, -0.1, 0], [0, 0.02, 0], 0.02, 0.07, "#7a625a", 0.004)],
  lingoteira: () => [box([0, 0.34, 0], [0.3, 0.32, 0.24], "#6a5450", 0.05, [0.2, 0.4, 0.3], 0.02), box([0.16, 0.5, 0.08], [0.18, 0.16, 0.17], "#8a6e66", 0.04, [0.5, 0.2, 0.6], 0.02), box([-0.16, 0.16, -0.05], [0.2, 0.14, 0.18], "#574440", 0.04, [0.1, 0.9, 0.2], 0.02), ...[0, 1, 2].map((i) => ell([0.1 - i * 0.13, 0.42 + i * 0.07, 0.22], [0.06, 0.05, 0.05], "#c8a090", 0.012))],
  "ovo-dela": () => [ell([0, 0.42, 0], [0.3, 0.42, 0.3], "#6a5a62", 0.006), ...R(9, (a, i) => ell([sin(a) * 0.27, 0.3 + (i % 3) * 0.15, cos(a) * 0.27], [0.08, 0.09, 0.04], i % 2 ? "#8e767c" : "#7a666e", 0.008)), ...R(8, (a) => ell([sin(a) * 0.36, 0.04, cos(a) * 0.36], [0.13, 0.06, 0.1], "#a8a0a4", 0.03))],
  bala: () => [ell([0, 0.22, 0], [0.22, 0.22, 0.22], "#565e6c", 0.002), ring([0, 0.22, 0], 0.216, 0.012, "#3a404c", 0.003), paint(ell([-0.07, 0.37, 0.1], [0.08, 0.06, 0.07], "#9aa6b8"))],
  fardo: () => [box([0, 0.3, 0], [0.42, 0.27, 0.32], "#d0a850", 0.05), ...[-0.18, 0.18].map((x) => paint(box([x, 0.3, 0], [0.018, 0.4, 0.4], "#6a4e24", 0.001))), ...R(9, (a, i) => cone([sin(a) * 0.34, 0.3 + (i % 3) * 0.1, cos(a) * 0.28], [sin(a) * 0.58, 0.34 + (i % 2) * 0.2, cos(a) * 0.5], 0.014, 0.003, i % 2 ? "#e8ca78" : "#b88f3c", 0.003))],
  saco: () => [ell([0, 0.27, 0], [0.27, 0.28, 0.25], "#b39a6c", 0.02), ell([0, 0.12, 0], [0.29, 0.13, 0.27], "#a48a5e", 0.03), cone([0, 0.48, 0], [0.05, 0.66, 0.02], 0.08, 0.13, "#cbb488", 0.02), ring([0.01, 0.52, 0], 0.085, 0.02, "#6a4a30", 0.004), box([0, 0.28, 0.245], [0.09, 0.07, 0.02], "#8a6a44", 0.008)],
  // bloco cortado, com o risco do cinzel; lasca que sobe do chão em pé; pingente do lustre, de ponta pra baixo quando cai
  "bloco-sal": () => [box([0, 0.3, 0], [0.34, 0.29, 0.3], "#d6cace", 0.02), ...[-0.18, 0, 0.18].map((x) => paint(cone([x, 0.08, 0.31], [x + 0.05, 0.52, 0.31], 0.014, 0.012, "#968a94"))), paint(box([0, 0.58, 0], [0.3, 0.03, 0.26], "#fbf5f0"))],
  "lasca-sal": () => [[0, 0, 1.0, 0.04], [0.2, 0.08, 0.7, 0.4], [-0.2, 0.05, 0.76, -0.4], [0.03, -0.2, 0.58, 0.1], [-0.05, 0.22, 0.44, -0.1]].map(([x, z, h, t], i) => cone([x, -0.05, z], [x + t * 0.34, h, z * 1.3], 0.15, 0.01, i % 2 ? "#fbf5f0" : "#d6cace", 0.003, { fac: 5 })),
  pingente: () => [cone([0, 0.0, 0], [0, 0.26, 0], 0.004, 0.12, "#f4f8ff", 0.002, { fac: 6 }), cone([0, 0.26, 0], [0, 0.5, 0], 0.12, 0.05, "#d8e0f0", 0.002, { fac: 6 }), ell([0, 0.55, 0], [0.05, 0.05, 0.05], "#f0cc6a", 0.002), ring([0, 0.63, 0], 0.045, 0.014, "#b08430", 0.002)],
  // jarra de barro com cinta de cal; caco: o que sobra dela; caneco: o da medida, com a risca do meio
  jarra: () => [cone([0, 0.0, 0], [0, 0.2, 0], 0.13, 0.27, "#a85a38", 0.02), ell([0, 0.3, 0], [0.29, 0.22, 0.29], "#b8663e", 0.02), cone([0, 0.42, 0], [0, 0.6, 0], 0.2, 0.11, "#a85a38", 0.02), ring([0, 0.62, 0], 0.13, 0.034, "#d08a5c", 0.004), ring([0, 0.34, 0], 0.284, 0.02, "#efe4cc", 0.004), ...both((s) => [ring([0.21 * s, 0.5, 0], 0.08, 0.024, "#94523a", 0.004, { rot: [PI / 2, 0, 0] })])],
  caco: () => [[0, 0, 0.62, 0.1], [0.2, 0.12, 0.46, 0.5], [-0.19, 0.1, 0.5, -0.5], [0.04, -0.2, 0.42, 0.2]].flatMap(([x, z, h, t], i) => [cone([x, -0.04, z], [x + t * 0.3, h, z + 0.05 * i], 0.13, 0.012, i % 2 ? "#b8663e" : "#a85a38", 0.003, { fac: 4 }), paint(ell([x + t * 0.08, h * 0.3, z], [0.14, 0.03, 0.14], "#efe4cc"))]),
  caneco: () => [cone([0, 0.02, 0], [0, 0.42, 0], 0.17, 0.2, "#b8bcc8", 0.004, CHATA), paint(ell([0, 0.44, 0], [0.15, 0.03, 0.15], "#4a4c58")), paint(ring([0, 0.22, 0], 0.185, 0.014, "#d8584a", 0)), ring([0.23, 0.22, 0], 0.1, 0.026, "#8a8c98", 0.003, { rot: [PI / 2, 0, 0] })],
  barril: () => [cone([0, 0.06, 0], [0, 0.36, 0], 0.2, 0.26, "#9a6a3a", 0.01), cone([0, 0.36, 0], [0, 0.66, 0], 0.26, 0.2, "#9a6a3a", 0.01), ring([0, 0.17, 0], 0.235, 0.026, FE, 0.002), ring([0, 0.55, 0], 0.235, 0.026, FE, 0.002), ell([0, 0.78, 0], [0.16, 0.02, 0.16], "#c89a5a", 0.002), cone([0, 0.76, 0], [0.05, 0.95, 0], 0.014, 0.012, "#3a2a22", 0.002), ell([0.055, 0.97, 0], [0.045, 0.05, 0.045], "#ffd04a", 0.002)],
  ancora: () => [cone([0, 0.2, 0], [0, 1.15, 0], 0.052, 0.05, FE, 0.004), ring([0, 1.27, 0], 0.09, 0.028, FE, 0.004), box([0, 1.02, 0], [0.32, 0.036, 0.036], MA, 0.014), ...both((s) => [cone([0, 0.12, 0], [0.27 * s, 0.24, 0], 0.075, 0.055, FE, 0.02), cone([0.27 * s, 0.24, 0], [0.42 * s, 0.5, 0], 0.055, 0.04, FE, 0.02), cone([0.4 * s, 0.42, 0], [0.47 * s, 0.68, 0], 0.095, 0.005, "#6a7c84", 0.01)])],
  bigorna: () => [box([0, 0.42, 0], [0.27, 0.11, 0.17], FE, 0.03), cone([0.24, 0.44, 0], [0.56, 0.47, 0], 0.1, 0.012, FE, 0.02), box([0, 0.26, 0], [0.13, 0.12, 0.1], "#3a3e48", 0.03), box([0, 0.08, 0], [0.24, 0.085, 0.17], FE, 0.03), paint(box([0, 0.53, 0], [0.27, 0.02, 0.17], AC, 0)), ell([-0.12, 0.545, 0.03], [0.06, 0.012, 0.05], "#ff8a1a", 0.002)],
  coluna: () => [cone([0, 0.05, 0], [0, 1.05, 0], 0.18, 0.16, "#b8a888", 0.006), ...R(8, (a) => carve(cone([sin(a) * 0.19, 0.1, cos(a) * 0.19], [sin(a) * 0.17, 1.05, cos(a) * 0.17], 0.026, 0.026, "#b8a888"), 0.004)), box([0, 0.06, 0], [0.24, 0.06, 0.24], "#a0906e", 0.02), box([0, 1.14, 0], [0.24, 0.07, 0.24], "#a0906e", 0.02), paint(ell([0.1, 1.15, 0.1], [0.14, 0.1, 0.14], "#6aa84a"))],
  tronco: () => [cone([-0.5, 0.18, 0], [0.5, 0.2, 0], 0.17, 0.19, "#6a4a30", 0.01), ell([0.66, 0.2, 0], [0.03, 0.17, 0.17], "#c8a070", 0.002), cone([0.1, 0.3, 0.05], [0.18, 0.6, 0.1], 0.05, 0.03, "#553a26", 0.01), ell([-0.15, 0.36, 0], [0.2, 0.07, 0.15], "#5a8440", 0.02)],
  osso: () => [cone([-0.24, 0.3, 0], [0.24, 0.4, 0], 0.05, 0.05, O, 0.006), ...both((s) => [ell([0.27 * s, 0.35 + 0.055 * s + 0.045, 0.02], [0.065, 0.06, 0.06], O, 0.01), ell([0.3 * s, 0.35 + 0.055 * s - 0.045, 0.02], [0.065, 0.06, 0.06], O, 0.01)])],
  // rocha em brasa: pedra lascada escura, com o fogo aparecendo pelas rachas (a chama em si é partícula: VFX.fogo)
  brasa: () => [ell([0, 0.26, 0], [0.23, 0.22, 0.22], "#ff7a1c", 0.01), ...R(9, (a, i) => { const y = 0.1 + ((i * 4) % 9) * 0.04, r = 0.15 + (i % 3) * 0.02; return cone([sin(a) * 0.05, 0.26 + (y - 0.26) * 0.3, cos(a) * 0.05], [sin(a) * (r + 0.07), y, cos(a) * (r + 0.07)], 0.15, 0.085, i % 2 ? "#4c322c" : "#5e4038", 0.002, CHATA); }), cone([0, 0.3, 0], [0.03, 0.5, 0.02], 0.17, 0.08, "#54382f", 0.002, CHATA)],
  moeda: () => [ell([0, 0.1, 0], [0.13, 0.1, 0.13], GO, 0.01), ...R(7, (a, i) => ell([sin(a) * 0.2, 0.04 + (i % 3) * 0.05, cos(a) * 0.2], [0.07, 0.022, 0.07], i % 2 ? GO : "#ffd86a", 0.002)), ell([0, 0.24, 0], [0.07, 0.022, 0.07], "#ffe89a", 0.002)],
  flecha: () => [[0, 0], [0.18, 0.1], [-0.15, 0.14], [0.05, -0.17]].flatMap(([x, z], i) => [cone([x, 0, z], [x + 0.07, 0.62 + i * 0.03, z - 0.09], 0.013, 0.013, "#b98a52", 0.002), ...[0, 1].map((k) => box([x + 0.07, 0.6 + i * 0.03, z - 0.09], k ? [0.05, 0.075, 0.006] : [0.006, 0.075, 0.05], i % 2 ? "#a8303a" : IV, 0.004, [0.14, 0, -0.1]))]),
  ovo: () => [ell([0, 0.24, 0], [0.2, 0.25, 0.2], "#f4e8d0", 0.004), paint(ell([0.05, 0.3, 0.15], [0.07, 0.08, 0.08], "#c8a878")), ...R(6, (a) => cone([sin(a) * 0.14, 0.06, cos(a) * 0.14], [sin(a) * 0.4, 0.0, cos(a) * 0.4], 0.018, 0.01, "#fbf8f0", 0.006))],
// Chão de Espadas: lâmina fincada, com a guarda e o punho pra cima
  laminachao: () => [cone([0, -0.1, 0], [0, 0.5, 0], 0.05, 0.062, "#dfe8f2", 0.006, { sz: 1 } as Partial<Prim>), box([0, 0.3, 0], [0.066, 0.3, 0.016], "#c8d6e6", 0.008), box([0, 0.3, 0.012], [0.014, 0.28, 0.012], "#f6fbff", 0.004), box([0, 0.63, 0], [0.19, 0.03, 0.035], "#8a98ac", 0.012), ...both((s) => [ell([0.19 * s, 0.63, 0], [0.036, 0.036, 0.036], GO, 0.006)]), cone([0, 0.65, 0], [0, 0.88, 0], 0.03, 0.026, "#5a3a2a", 0.004), ell([0, 0.91, 0], [0.046, 0.046, 0.046], GO, 0.006)],
  // Martelo de Luz: a cabeça embaixo, como quem acabou de bater
  malho: () => [box([0, 0.24, 0], [0.34, 0.2, 0.2], "#ffe9a0", 0.05), ...both((s) => [box([0.35 * s, 0.24, 0], [0.05, 0.23, 0.23], "#fff8dc", 0.03), ell([0.2 * s, 0.24, 0.2], [0.05, 0.05, 0.03], "#ffffff", 0.004)]), ell([0, 0.24, 0.19], [0.1, 0.1, 0.05], "#ffffff", 0.006), cone([0, 0.4, 0], [0, 1.25, 0], 0.055, 0.048, "#ffd45a", 0.01), ...[0.62, 0.84, 1.06].map((y) => ell([0, y, 0], [0.075, 0.022, 0.075], "#fff2b8", 0.006)), ell([0, 1.3, 0], [0.085, 0.085, 0.085], "#fff8dc", 0.01)],
  // Raízes: ramo torto com espinho e folha
  rama: () => [cone([-0.16, -0.06, 0.02], [-0.08, 0.3, 0.06], 0.07, 0.055, "#6a5230", 0.02), cone([-0.08, 0.3, 0.06], [0.1, 0.56, -0.02], 0.055, 0.038, "#7a6238", 0.02), cone([0.1, 0.56, -0.02], [0.02, 0.8, -0.1], 0.038, 0.008, "#8a7444", 0.02), cone([0.14, -0.04, -0.08], [0.2, 0.34, 0.04], 0.055, 0.03, "#5e4a2c", 0.02), cone([0.2, 0.34, 0.04], [0.06, 0.48, 0.14], 0.03, 0.006, "#6a5230", 0.02), ...R(5, (a, i) => cone([sin(a) * 0.05 - 0.02, 0.2 + i * 0.1, cos(a) * 0.05], [sin(a) * 0.16 - 0.02, 0.26 + i * 0.1, cos(a) * 0.16], 0.018, 0.003, "#d8c890", 0.004)), ...both((s) => [ell([0.12 * s + 0.04, 0.6 + 0.08 * s, -0.04], [0.07, 0.02, 0.04], "#7a9a3a", 0.004)])],
  // Estrepes: quatro pontas, uma sempre pra cima
  abrolho: () => [cone([0, 0.1, 0], [0, 0.34, 0], 0.034, 0.003, "#e8eef6", 0.006), ...R(3, (a) => cone([0, 0.1, 0], [sin(a) * 0.2, 0.0, cos(a) * 0.2], 0.034, 0.005, "#9aa2b0", 0.006)), ell([0, 0.1, 0], [0.05, 0.05, 0.05], "#7a8290", 0.008)],
  corvo: () => [ell([0, 0.55, 0], [0.09, 0.09, 0.19], "#15131c", 0.02), ell([0, 0.62, 0.18], [0.07, 0.07, 0.075], "#1e1b28", 0.02), cone([0, 0.61, 0.24], [0, 0.58, 0.37], 0.03, 0.004, GO, 0.004), ...both((s) => [cone([0.06 * s, 0.58, 0.03], [0.36 * s, 0.72, -0.05], 0.055, 0.03, "#15131c", 0.02), cone([0.36 * s, 0.72, -0.05], [0.55 * s, 0.6, -0.16], 0.036, 0.006, "#2a2636", 0.01), ell([0.045 * s, 0.645, 0.225], [0.014, 0.014, 0.012], "#c8ff6a", 0)])],
};
const GEOS = new Map<string, THREE.BufferGeometry>();
// O grão com que cada peça é esculpida: o mais grosso que ainda guarda o tamanho (5%) e a pele (10%) da versão fina. Com 0.024 em tudo, uma pedra tinha 12 mil
// triângulos e uma chuva delas pesava mais que o cenário inteiro. Peça nova: comece em 0.05 e só afine se sumir ponta ou cabo fino
const SOMBRAS = 14;
const GRAO: Record<string, number> = { laminachao: 0.03, malho: 0.045, rama: 0.042, abrolho: 0.028, lapide: 0.075, mao: 0.048, raiz: 0.048, basalto: 0.075, carvao: 0.042, estandarte: 0.03, linguas: 0.056, peso: 0.065, espinho: 0.036, lanca: 0.03, costela: 0.036, tentaculo: 0.048, sombra: 0.056, labareda: 0.048, estaca: 0.056, corrente: 0.03, vela: 0.056, grade: 0.048, machadinha: 0.065, azagaia: 0.042, virote: 0.036, novelo: 0.036, femur: 0.056, lingote: 0.075, chumbo: 0.048, incenso: 0.065, prumo: 0.075, paves: 0.075, pique: 0.036, brasao: 0.048, estrepe: 0.065, elos: 0.056, armadilha: 0.042, puas: 0.065, rede: 0.03, apagado: 0.056, pingo: 0.048, mo: 0.075, pedra: 0.056, torrao: 0.048, bloco: 0.056, neve: 0.042, estalactite: 0.065, rebite: 0.048, lingoteira: 0.075, "ovo-dela": 0.075, bala: 0.044, saco: 0.075, "bloco-sal": 0.075, "lasca-sal": 0.036, pingente: 0.042, jarra: 0.075, caco: 0.048, caneco: 0.048, barril: 0.075, ancora: 0.056, bigorna: 0.075, coluna: 0.075, tronco: 0.065, osso: 0.042, brasa: 0.048, moeda: 0.042, corvo: 0.028 };
export const geoOf = (id: string) => {
  let g = GEOS.get(id);
  if (!g) GEOS.set(id, (g = ehCristal(id) ? moita(id) : sculpt((MODELOS[id] ?? MODELOS.pedra)(), GRAO[id] ?? 0.024)));
  return g;
};

interface Obj { m: THREE.Mesh; t: number; dur: number; mode: "cai" | "sobe" | "voa" | "rola"; at: P3; from?: P3; s: P3; rot: number; tomba: number; color: string; r: number }
// o tamanho em que o objeto foi esculpido
const MEDIDAS = new Map<string, [number, number]>();
function medida(id: string): [number, number] {
  let m = MEDIDAS.get(id);
  if (!m) { const g = geoOf(id); g.computeBoundingBox(); const b = g.boundingBox!; MEDIDAS.set(id, (m = [Math.max(b.max.x - b.min.x, b.max.z - b.min.z), b.max.y - Math.min(0, b.min.y)])); }
  return m;
}
interface Ponto { x: number; z: number; r: number; a: number } // onde vai um objeto, a folga que ele tem, e pra que lado fica o golpe
// onde ficam os objetos numa forma: um só no círculo pequeno; em roda, em leque ou em fila quando ela é grande
function pontos(f: Forma, folga = 1.05): Ponto[] {
  const l: Ponto[] = [], em = (a: number, d: number, r: number) => l.push({ x: f.x + sin(a) * d, z: f.z + cos(a) * d, r, a });
  if (f.k === "faixa") {
    const r = Math.max(0.72, Math.min(folga, f.hw * 0.95)), L = f.f1 - f.f0, n = Math.max(1, Math.round(L / (r * 1.75)));
    for (let i = 0; i < n; i++) em(f.a, f.f0 + ((i + 0.5) / n) * L, r);
    return l;
  }
  const cheio = f.ha >= PI, w = f.r1 - f.r0, a0 = cheio ? rnd() * 6 : f.a - f.ha, dA = cheio ? 2 * PI : f.ha * 2;
  if (cheio && f.r0 < 0.3 && f.r1 <= 1.9) return em(0, 0, f.r1 * 0.86), l;
  if (cheio && f.r0 < 0.3) em(0, 0, folga);
  const r = Math.min(folga, Math.max(0.6, w * 0.5)), n = Math.max(1, Math.round(w / (r * 2)));
  for (let k = 0; k < n; k++) {
    const d = f.r0 + ((k + 0.5) / n) * w + (cheio && f.r0 < 0.3 ? r * 0.5 : 0);
    if (d > f.r1 - r * 0.35 && k) continue;
    const m = Math.max(1, Math.round((dA * d) / (r * 2.1)));
    for (let i = 0; i < m; i++) em(a0 + ((i + 0.5) / m) * dA, d, r);
  }
  return l;
}
const meio = (f: Forma) => { const d = f.k === "faixa" ? (f.f0 + f.f1) / 2 : f.ha < PI ? (f.r0 + f.r1) * 0.55 : 0; return new THREE.Vector3(f.x + sin(f.a) * d, 0, f.z + cos(f.a) * d); };
// menos objetos quando são muitas formas de uma vez (estrela de oito pontas, xadrez)
const poucos = <T>(l: T[], n: number) => (l.length <= n ? l : l.filter((_, i) => Math.floor((i * n) / l.length) !== Math.floor(((i - 1) * n) / l.length)));

export class GolpesFx {
  private list: Obj[] = [];
  private mat = animeMaterial({ vertexColors: true }); // do cenário, nunca `char`: veja terra-fx.ts
  private fx: FxHeroi;
  private lado = 1;
  readonly terra: Terra;
  chao: (x: number, z: number) => Chao = () => "pedra"; // o que se pisa ali: Game.ts responde
  lotado: () => boolean = () => false; // tem aviso vermelho no chão agora?
  constructor(private scene: THREE.Scene, private vfx: VFX) {
    this.terra = new Terra(scene, vfx), (this.fx = new FxHeroi(vfx));
  }

  // deixa os modelos dos golpes de um chefe prontos antes da luta
  warm(moves: Move[], objs: string[] = []) {
    objs.forEach(medida);
    for (const v of moves.flatMap((q) => [q.v, q.then?.v])) for (const p of (v ?? "").split(" ")) {
      if (p.includes(":")) medida(p.split(":")[1]);
      if (p.startsWith("gancho")) geoOf("elo"), p === "gancho" && geoOf("anzol");
      if (p === "peso") geoOf("elo"), geoOf("prumo");
    }
  }
  put(id: string, mode: Obj["mode"], at: P3, color: string, delay = 0, o: { s?: number; dur?: number; from?: P3; rot?: number; tomba?: number; r?: number; raiz?: boolean } = {}) {
    if (this.list.length > 90) return;
    const m = new THREE.Mesh(geoOf(id), this.mat), s = o.s ?? 1;
    m.castShadow = this.list.length < SOMBRAS; // golpe que enche o chão: as primeiras fazem sombra, o resto não (cada sombra é a peça desenhada outra vez)
    m.visible = false;
    if (mode === "voa" || mode === "cai") m.userData.reto = RETO[id];
    this.scene.add(m);
    if (o.raiz !== false && (mode === "sobe" || mode === "cai")) { const [w] = medida(id); this.pes.push({ x: at.x, z: at.z, r: Math.min(1.3, Math.max(0.16, w * s * 0.42)), t: delay + (mode === "cai" ? (o.from ? VOO : QUEDA) : 0), dur: o.dur ?? 1 }); }
    this.list.push({ m, t: -delay, dur: o.dur ?? (mode === "sobe" ? 0.95 : mode === "cai" ? 1.05 : 0.95), mode, at: at.clone(), from: o.from, s: new THREE.Vector3(s, s, s), rot: o.rot ?? rnd() * 6.28, tomba: o.tomba ?? 0, color, r: o.r ?? 0 });
  }
  // flecha, lança, prego: voa de ponta, em linha reta, e fica fincada no mesmo ângulo em que chegou, tremendo um instante.
  // `rot` é o lado de onde ela vem; `tomba`, quanto ela vem inclinada
  private finca(o: Obj, f: number, Q: number, k: number) {
    const m = o.m, reto = m.userData.reto as number, g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!, L = (b.max.y - b.min.y) * o.s.y, a = o.tomba || 0.34, u = U3.set(sin(o.rot) * sin(a), cos(a), cos(o.rot) * sin(a)), p = P3A.copy(o.at);
    if (o.from) { const dy = -o.from.y + cos(f * PI) * PI * 2.6; u.set(o.from.x - o.at.x, -dy, o.from.z - o.at.z).normalize(), p.set(o.from.x + (o.at.x - o.from.x) * f, o.from.y * (1 - f) + sin(f * PI) * 2.6, o.from.z + (o.at.z - o.from.z) * f); }
    else p.addScaledVector(u, 13 * (1 - f));
    const depois = Math.max(0, o.t - Q), some = Math.max(0, (k - 0.78) / 0.22) ** 2;
    p.addScaledVector(u, -f * Math.min(0.2, L * 0.14) - some * L * 1.05); // a ponta entra na terra; no fim ela afunda pelo próprio buraco
    if (depois) u.x += sin(depois * 62) * 0.085 * Math.exp(-depois * 9), u.normalize();
    m.quaternion.setFromUnitVectors(Y3.set(0, -reto, 0), u), m.scale.copy(o.s);
    m.position.copy(p).addScaledVector(u, reto < 0 ? -b.min.y * o.s.y : b.max.y * o.s.y);
  }
  // o pé do que brota ou crava: o piso racha e levanta em volta dele, tudo o que nasceu no mesmo quadro numa malha só
  private pes: { x: number; z: number; r: number; t: number; dur: number }[] = [];
  private enraiza() {
    if (!this.pes.length) return;
    const l = poucos(this.pes, 14), p = l[0], fs = l.map((q) => ({ f: { k: "arco", x: q.x, z: q.z, r0: q.r * 0.62, r1: q.r * 1.28 + 0.2, a: 0, ha: PI } as Forma, atraso: q.t }));
    this.pes = [];
    if (this.lotado() && l.length > 5) return;
    this.terra.rompe(fs, { chao: this.chao(p.x, p.z), alto: 0.5, dur: Math.max(...l.map((q) => q.dur)) + 0.25, pedras: Math.min(14, 3 * l.length), vel: 30, so: "placas" });
  }
  // o mesmo objeto, no tamanho do lugar: enche o círculo de raio `r`, até `alto` metros de altura
  cabe(id: string, mode: Obj["mode"], at: P3, r: number, alto: number, color: string, delay = 0, o: { dur?: number; from?: P3; rot?: number; tomba?: number } = {}) {
    const [w, h] = medida(id), s = Math.min((r * 2) / w, alto / h);
    this.put(id, mode, at, color, delay, { ...o, s: s * (0.93 + rnd() * 0.14), r });
  }
  // o chão quebra do tamanho da forma, na cor do que se pisa ali. Com outro aviso na tela, quebra baixo e some logo: ler o próximo golpe
  // vem antes de admirar este
  rompe(f: Forma, o: Partial<Rompe> = {}) {
    const p = meio(f), q: Rompe = { chao: this.chao(p.x, p.z), ...o };
    if (this.lotado()) (q.alto = (q.alto ?? 1) * 0.55), (q.dur = 0.6), (q.pedras = Math.min(4, q.pedras ?? 4)), (q.so = "placas");
    this.terra.rompe(f, q);
  }
  // tem aviso no chão: o que o golpe anterior deixou sai da frente depressa
  baixa() {
    this.terra.baixa();
    for (const o of this.list) if (o.r && o.mode !== "voa" && o.mode !== "rola" && o.t > (o.mode === "cai" ? (o.from ? VOO : QUEDA) + 0.16 : 0.24)) o.t = Math.max(o.t, o.dur * 0.72);
  }
  // nuvem de poeira que rola pra fora, do tamanho do golpe
  poeira(p: P3, r: number, c = "#b9a68a", c2 = "#6f6251") {
    const n = Math.min(20, Math.round(6 + r * 4));
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + rnd() * 0.4, d = r * (0.35 + rnd() * 0.5), v = 1.4 + r * (0.7 + rnd() * 0.7); this.vfx.puff({ pos: new THREE.Vector3(p.x + sin(a) * d, 0.2 + rnd() * 0.3, p.z + cos(a) * d), vel: new THREE.Vector3(sin(a) * v, 0.5 + rnd() * 1.3, cos(a) * v), color: c, color2: c2, life: 0.5 + rnd() * 0.45, size: 13 + Math.min(16, r * 6) * (0.6 + rnd() * 0.6), drag: 3.4, fumo: true }); }
  }
  private burst(p: P3, c: string, n = 10, up = 3, spread = 2, size = 5) {
    for (let i = 0; i < n; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (rnd() - 0.5) * 0.7, 0.12, p.z + (rnd() - 0.5) * 0.7), vel: new THREE.Vector3((rnd() - 0.5) * spread * 2, up * (0.4 + rnd()), (rnd() - 0.5) * spread * 2), color: "#ffffff", color2: c, life: 0.4 + rnd() * 0.35, size, drag: 1.6 });
  }

  // aviso: o que cai do céu já aparece caindo durante o preparo, e chega junto com a pancada
  // `de`: quem bate. O que ele arremessa sai da mão dele e chega junto com a pancada
  warn(q: Move, formas: Forma[], t: number, de?: { x: number; z: number }) {
    const f = formas[0], v = q.v ?? "";
    // o gancho sai um instante antes, pra chegar na ponta junto com a pancada; o contrapeso já vem rodando curto
    if (v.startsWith("gancho") && f?.k === "faixa") return void this.laco.push({ x: f.x, z: f.z, a: f.a, L: f.f1, t: 0.13 - t, m: [], p: /^gancho:([a-z]+)/.exec(v)?.[1] ?? "anzol" });
    if (v.startsWith("peso") && f?.k === "arco" && f.r0 < 0.3) return this.pesa(new THREE.Vector3(f.x, 0, f.z), 1, t + 0.1, q.c ?? "#ffffff");
    const obj = v.split(" ").find((p) => /^(cai|joga|rola):/.test(p));
    if (!obj) return;
    const [k, id] = obj.split(":"), c = q.c ?? "#ffd0a0";
    // rola pelo chão, da ponta de quem empurrou até o fim da faixa, e passa por você na hora da pancada
    if (k === "rola") {
      for (const f of poucos(formas, 6)) if (f.k === "faixa") { const at = (d: number) => new THREE.Vector3(f.x + sin(f.a) * d, 0, f.z + cos(f.a) * d); this.cabe(id, "rola", at(f.f1), Math.min(1.15, f.hw * 0.95), 1.9, c, Math.max(0, t - 0.24), { from: at(f.f0), dur: 0.5 + (f.f1 - f.f0) * 0.02, rot: f.a }); }
      return;
    }
    const joga = k === "joga" && de, cai = joga ? VOO : QUEDA;
    for (const [f, p] of poucos(formas.flatMap((f) => pontos(f, 1.3).map((p) => [f, p] as const)), 16)) this.cabe(id, "cai", new THREE.Vector3(p.x, 0, p.z), p.r * (joga ? PORTE[id] ?? 0.68 : 0.92), joga ? 1.8 : 2.6, c, Math.max(0, t - cai) + (f.k === "faixa" || formas.length < 3 ? rnd() * 0.05 : 0), { rot: f.k === "faixa" ? f.a + (rnd() - 0.5) * 0.3 : undefined, tomba: (rnd() - 0.5) * 0.5, from: joga ? new THREE.Vector3(de.x, 2.3, de.z) : undefined, dur: joga ? VOO + 0.7 : undefined });
  }
  // pancada. `from` = onde está o chefe
  hit(q: Move, tiles: [number, number][], from: P3, facing: number, formas?: Forma[]) {
    const c = q.c ?? "#ffd0a0", V = this.vfx, pts = tiles.map(([x, z]) => new THREE.Vector3(x, 0, z)), F = formas?.length ? formas : tiles.map(([x, z]) => pingo(x, z)), far = (p: P3) => Math.hypot(p.x - from.x, p.z - from.z), fwd = new THREE.Vector3(sin(facing), 0, cos(facing)), partes = (q.v ?? "").split(" ");
    if (!pts.length) return;
    const few = poucos(pts, 9), forte = q.p >= 1.3 ? 1 : 0.75, tem = (...l: string[]) => partes.some((p) => l.some((k) => p.startsWith(k))), alcance = Math.max(1.4, Math.max(...pts.map(far))), P = (n: number, folga = 1.05) => poucos(F.flatMap((f) => pontos(f, folga)), n);
    // o chão abre: uma quebra por forma; no xadrez, só o risco de luz debaixo
    // caiu coisa grande e já tem outro aviso na tela: a coisa basta, o chão fica quieto
    const cheio = tem("cai:", "joga:") && this.lotado(), abre = (o: Partial<Rompe> = {}) => { if (!cheio) for (const f of poucos(F, 8)) this.rompe(f, { luz: tem("terra") ? c : undefined, alto: forte, ...o }); };
    for (const part of partes) {
      const [k, id] = part.split(":");
      if (k === "sobe" && id === "labareda") {
        // chama não é objeto: é fogo pintado, na área inteira
        for (const p of P(6, 1.7)) V.fogo(new THREE.Vector3(p.x, 0, p.z), p.r * 0.95, 0.9, 1.4);
        if (!tem("terra")) abre({ so: "risco", luz: "#ff7a2a", chao: "brasa" });
      } else if (k === "sobe") {
        // brota de dentro pra fora, já no tamanho da área, tombado pra longe de quem bateu
for (const p of P(24, 0.95)) {
          const em = (x: number, z: number, r: number, alto: number, t: number, tomba: number, rot: number) => this.cabe(id, "sobe", new THREE.Vector3(x, 0, z), r, alto, c, Math.min(0.45, far(new THREE.Vector3(x, 0, z)) * 0.05) + t, { rot, tomba });
          const fora = Math.atan2(p.x - from.x, p.z - from.z), [w, h] = medida(id), R = p.r * 1.06, cobre = (w * Math.min((R * 2) / w, (2.7 * forte) / h)) / 2;
          em(p.x, p.z, R, 2.7 * forte, 0, 0.12 + rnd() * 0.14, fora + (rnd() - 0.5) * 0.5);
          // coisa fina num círculo largo: os irmãos menores enchem o resto, tombados pra fora. O tamanho do perigo é o que se vê
          if (cobre < R * 0.62 && R > 0.9 && !SO_UM.has(id)) { const n = Math.min(9, Math.max(4, Math.round((2 * PI * R * 0.68) / Math.max(0.75, cobre * 1.5)))), g = rnd() * 6; for (let i = 0; i < n; i++) { const a = g + ((i + (rnd() - 0.5) * 0.5) / n) * 2 * PI, d = R * (0.62 + rnd() * 0.16); em(p.x + sin(a) * d, p.z + cos(a) * d, R * 0.5, 2.7 * forte * (0.42 + rnd() * 0.26) * (cos(a) > 0.4 ? 0.8 : 1), 0.05 + rnd() * 0.05, 0.3 + rnd() * 0.16, a); } }
        }
        if (!tem("terra") && F.length <= 8) abre({ so: "risco", vel: 20 });
        for (const p of P(8)) this.poeira(new THREE.Vector3(p.x, 0, p.z), p.r);
      } else if (k === "voa") {
        // uma coisa grande, da mão dele até o fim do golpe; no leque, três
        for (const f of poucos(F, 8)) for (const g of f.k === "arco" && f.ha < PI && f.r1 > 2.5 ? [-0.6, 0, 0.6] : [0]) { const a = f.a + g * (f.k === "arco" ? f.ha : 0), d = f.k === "faixa" ? f.f1 - 0.4 : f.ha < PI ? f.r1 * 0.88 : 0, at = new THREE.Vector3(f.x + sin(a) * d, 0, f.z + cos(a) * d); this.cabe(id, "voa", at, f.k === "faixa" ? Math.max(0.8, Math.min(1.15, f.hw)) : Math.max(0.8, Math.min(1.2, f.r1 * 0.6)), 1.7, c, 0, { from: from.clone().setY(1.5), dur: 0.16 + far(at) * 0.03 }); }
      } else if (k === "garras") {
        // quatro riscos curvos, juntos, um atrás do outro: marca de pata. (Eram feitos com o raio elétrico: pareciam choque, e cada patada montava dezenas de peças)
        this.lado = -this.lado;
        const yaw = F[0].a, R = Math.min(3.4, alcance * 0.95), g = Math.min(80, F[0].k === "arco" ? Math.max(48, (F[0].ha * 180) / PI) : 52) * this.lado;
        for (let i = 0; i < 4; i++) this.fx.lua(from, yaw, i === 1 ? "#ffffff" : c, { r: R - i * 0.34, de: -g + i * 5 * this.lado, ate: g + i * 5 * this.lado, y: 0.75 + i * 0.07, tilt: 24 * this.lado, larg: 0.2 - i * 0.02, dur: 0.24 + i * 0.03 });
        abre({ so: "risco", luz: c, pedras: 5 });
      } else if (k === "corte") {
        // a lâmina varre a própria área, de um lado pro outro (e volta, no golpe seguinte): nada de meia-lua que sai voando
        this.lado = -this.lado;
        for (const f of poucos(F, 6)) {
          const p = new THREE.Vector3(f.x, 0, f.z);
          if (f.k === "arco") {
            const g = Math.min(175, (f.ha * 180) / PI) * this.lado, w = Math.min(1.7, (f.r1 - f.r0) * 0.55);
            this.fx.lua(p, f.a, c, { r: f.r1, de: -g, ate: g, y: 0.55, larg: w, dur: 0.3 }), this.fx.lua(p, f.a, "#ffffff", { r: f.r1 * 0.97, de: -g, ate: g, y: 0.6, larg: w * 0.35, dur: 0.24 });
          } else { const d = new THREE.Vector3(sin(f.a), 0, cos(f.a)); this.fx.lanca(p.clone().setY(1).addScaledVector(d, f.f0), d, c, f.f1 - f.f0, Math.min(1.3, f.hw * 1.7), 0.28), this.fx.lanca(p.clone().setY(1).addScaledVector(d, f.f0), d, "#ffffff", (f.f1 - f.f0) * 0.94, 0.3, 0.2); }
        }
        { const f = F[0], d = f.k === "arco" ? f.r1 * 0.6 : f.f1 * 0.5; if (F.length < 3) V.impact(new THREE.Vector3(f.x + sin(f.a) * d, 0.9, f.z + cos(f.a) * d), true, c); }
        if (F[0].k === "arco" && F[0].ha >= PI) V.ring(from, F[0].r1, 0.32, c, 0.6, 0.8);
        if (!tem("terra") && !tem("sobe") && !tem("cai")) abre({ so: "risco", luz: c, pedras: 6 });
      } else if (k === "onda") {
        for (const p of P(9, 1.4)) { const at = new THREE.Vector3(p.x, 0, p.z); V.ring(at, p.r * 1.25, 0.5, c, 0.3), this.burst(at, c, 12, 5.4, 1.2, 8), this.poeira(at, p.r, "#c4e2f0", c); }
      } else if (k === "terra") {
        abre(tem("sobe", "cai:", "joga:") ? { so: "risco" } : {});
        for (const f of poucos(F, 6)) f.k === "faixa" ? pontos(f, 1.4).forEach((p) => this.poeira(new THREE.Vector3(p.x, 0, p.z), p.r)) : this.poeira(meio(f), Math.min(3, f.r1 * 0.8));
      } else if (k === "raio") {
        for (const p of P(7, 1.5)) { const at = new THREE.Vector3(p.x, 0, p.z); for (const e of [0, 0.16]) V.zap([new THREE.Vector3(p.x + 1.2 - e, 8, p.z - 0.8), new THREE.Vector3(p.x - 0.55 + e, 5, p.z), new THREE.Vector3(p.x + 0.45, 2.4, p.z), at], c, 0.38); V.ring(at, p.r * 1.3, 0.3, c, 0.3), this.burst(at, c, 8, 4.4, 2, 7); }
        abre({ so: "risco", luz: c, chao: "brasa" });
      } else if (k === "fogo" || k === "chama") {
        // labareda alta, no tamanho do lugar, e o chão rachado em brasa
        const cs = k === "fogo" ? ["#fff0a0", "#ffb02a", "#ff5a1a"] : ["#ffffff", c, c];
for (const p of P(6, 1.7)) V.fogo(new THREE.Vector3(p.x, 0, p.z), p.r * 0.92, 0.75, 1.15, cs);
        abre({ so: "risco", luz: k === "fogo" ? "#ff7a2a" : c, chao: "brasa" });
        V.light(meio(F[0]).setY(1), k === "fogo" ? "#ff8a2a" : c, 11, 0.55, 9);
      } else if (k === "vento") {
        // rajada: riscos finos do tamanho do golpe, nunca um borrão branco. Com `corte` junto, a lâmina já se vê: fica só o pó correndo
        if (!tem("corte")) for (const f of poucos(F, 4)) {
          if (f.k === "arco" && f.ha >= PI) { V.ring(meio(f), f.r1, 0.34, c, 0.5); continue; }
          const L = f.k === "faixa" ? f.f1 : f.r1, ab = f.k === "faixa" ? 0 : f.ha * 0.7;
          for (const g of f.k === "faixa" && f.hw < 0.8 ? [0] : [-1, 0, 1]) { const a = f.a + g * ab, d = new THREE.Vector3(sin(a), 0, cos(a)), lado = f.k === "faixa" ? g * f.hw * 0.6 : 0; this.fx.lanca(new THREE.Vector3(f.x + d.z * lado, 0.8, f.z - d.x * lado).addScaledVector(d, 0.5), d, c, L - 0.4, 0.5, 0.3); }
        }
        for (const p of poucos(pts, 34)) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.2 + rnd() * 1.1, p.z + (rnd() - 0.5)), vel: new THREE.Vector3(fwd.x * 8 + (rnd() - 0.5) * 2, 0.5 + rnd(), fwd.z * 8 + (rnd() - 0.5) * 2), color: c, color2: "#d8d2c8", life: 0.5, size: 20 + rnd() * 16, drag: 1.4, fumo: true });
      } else if (k === "nevoa") {
        for (const p of pts) for (let i = 0; i < 2; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.2 + rnd() * 0.5, p.z + (rnd() - 0.5)), vel: new THREE.Vector3((rnd() - 0.5) * 0.8, 0.3 + rnd() * 0.5, (rnd() - 0.5) * 0.8), color: c, color2: c, life: 1 + rnd() * 0.5, size: 26, drag: 1, fumo: true });
      } else if (k === "farinha" || k === "serragem") {
        // pó: levanta de uma vez e demora a assentar. Baixo, pra não tapar o próximo aviso
        const cs = k === "farinha" ? ["#a89f90", "#6e675c"] : ["#dcb878", "#8a6a40"];
        for (const p of P(10, 1.5)) this.poeira(new THREE.Vector3(p.x, 0, p.z), p.r * 1.15, cs[0], cs[1]);
      } else if (k === "uivo") {
        const R1 = Math.max(3.2, alcance);
        for (let i = 0; i < 4; i++) setTimeout(() => V.ring(from, R1 * (0.55 + i * 0.18), 0.5, i % 2 ? "#ffffff" : c, 0.4, 0.5 + i * 0.35), i * 90);
        this.poeira(from, Math.min(3, R1 * 0.5));
      } else if (k === "gancho") {
        // a corrente já saiu da mão durante o fim do preparo (`warn`): aqui ela pega e volta
        const f = F[0], fim = new THREE.Vector3(f.x + sin(f.a) * (f.k === "faixa" ? f.f1 : f.r1), 1, f.z + cos(f.a) * (f.k === "faixa" ? f.f1 : f.r1));
        V.impact(fim, true, "#ffffff"), this.burst(fim, c, 10, 2.4, 2, 6);
      } else if (k === "peso") {
        const f = F[0]; if (f.k === "arco") { const r = f.r0 > 0.3 ? (f.r0 + f.r1) / 2 : f.r1 * 0.7; this.pesa(from, r, (q.wave?.[1] ?? 0.4) + 0.12, c), V.ring(from, f.r1, 0.3, c, 0.35, Math.max(0.3, f.r0)); for (let i = 0; i < 10; i++) { const a = rnd() * 6.28; this.vfx.puff({ pos: new THREE.Vector3(from.x + sin(a) * r, 0.2, from.z + cos(a) * r), vel: new THREE.Vector3(cos(a) * 4, 0.6, -sin(a) * 4), color: "#b9a68a", color2: "#6f6251", life: 0.5, size: 13, drag: 3, fumo: true }); } }
      } else if (k === "lascas") {
        // estilhaço que sai da pancada e abre na direção do golpe, na cor do que quebrou
        for (let i = 0; i < 60; i++) { const f = F[i % F.length], a = f.a + (rnd() - 0.5) * 2 * (f.k === "arco" ? Math.min(f.ha, PI) : 0.35), v = 3 + rnd() * alcance * 2; V.spark({ pos: from.clone().add(new THREE.Vector3(sin(a) * 0.7, 0.4 + rnd() * 0.8, cos(a) * 0.7)), vel: new THREE.Vector3(sin(a) * v, 1 + rnd() * 3, cos(a) * v), color: "#ffffff", color2: c, life: 0.35 + rnd() * 0.35, size: 4 + rnd() * 5, drag: 2 }); }
      } else if (k === "brasas") {
        // pá de brasa: sai do chão na frente dele e abre em leque, quicando
        for (let i = 0; i < 70; i++) { const f = F[0], a = f.a + (rnd() - 0.5) * 2 * (f.k === "arco" ? f.ha : 0.4), v = 4 + rnd() * alcance * 2.4; V.spark({ pos: from.clone().add(new THREE.Vector3(sin(a) * 0.6, 0.3 + rnd() * 0.6, cos(a) * 0.6)), vel: new THREE.Vector3(sin(a) * v, 1.5 + rnd() * 3.4, cos(a) * v), color: "#fff0b0", color2: rnd() < 0.5 ? "#ff8a2a" : "#ff4a1a", life: 0.5 + rnd() * 0.45, size: 5 + rnd() * 5, drag: 1.6 }); }
      } else if (k === "vortice") {
        for (let i = 0; i < 80; i++) { const a = rnd() * 6.28, r = 1 + rnd() * (q.r ?? 4); V.spark({ pos: new THREE.Vector3(from.x + cos(a) * r, 0.15 + rnd() * 1.1, from.z + sin(a) * r), vel: new THREE.Vector3(-cos(a) * 4 - sin(a) * 6, 0.6 + rnd() * 1.6, -sin(a) * 4 + cos(a) * 6), color: "#ffffff", color2: c, life: 0.7, size: 8, drag: 0.8 }); }
        for (let i = 0; i < 3; i++) setTimeout(() => V.ring(from, 0.6, 0.5, c, (q.r ?? 4) + 0.5 - i * 0.6, 0.1 + i * 0.4), i * 90);
      } else if (k === "fio" || k === "renda" || k === "teia") {
        // fios esticados: cada quadrado liga com os vizinhos marcados, e um fio sai da mão do dono
        const tem = new Set(tiles.map((t) => `${t}`)), g: THREE.BufferGeometry[] = [], cs = /^#(2fa8a8|d9822e|e2bf6a|e04a5a)$/.test(c) ? [c, "#f4e8cc", "#2fa8a8", "#e2bf6a"] : ["#efe2c2", "#f4e8cc", "#cdbc92", "#e2d4b0"]; // fita tingida, ou corda crua
        const estica = (a: P3, b: P3, r: number, cor: string) => { const d = b.clone().sub(a), q = new THREE.CylinderGeometry(r, r, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), k2 = new THREE.Color(cor), col = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) k2.toArray(col, i); q.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.push(q); };
        // renda: uma roseta de fio por quadrado, aro duplo e oito raios
        // teia inteira, do tamanho do golpe, de fio de verdade: oito raios e três voltas
        if (k === "teia") for (const p of P(6, 1.6)) {
          const em = (n: number, r: number) => new THREE.Vector3(p.x + cos((n / 8) * 2 * PI + 0.2) * r, 0.12 + (r < 0.5 ? 0.05 : 0), p.z + sin((n / 8) * 2 * PI + 0.2) * r);
          for (let n = 0; n < 8; n++) for (const [q, w] of [[1, 0.026], [0.68, 0.02], [0.36, 0.018]]) estica(em(n, p.r * 1.1 * q), em(n + 1, p.r * 1.1 * q), w, "#e4deee"), q === 1 && estica(em(n, 0.05), em(n, p.r * 1.2), 0.024, "#f2eefa");
        }
        else if (k === "renda") for (const [x, z] of tiles.filter((_, i) => i % Math.ceil(tiles.length / 34) === 0)) {
          const g0 = rnd() * 0.7, em = (n: number, r: number) => new THREE.Vector3(x + cos(g0 + (n / 8) * 2 * PI) * r, 0.13 + (r < 0.3 ? 0.05 : 0), z + sin(g0 + (n / 8) * 2 * PI) * r);
          for (let n = 0; n < 8; n++) estica(em(n, 0.46), em(n + 1, 0.46), 0.02, cs[n % 4]), estica(em(n, 0.24), em(n + 1, 0.24), 0.017, cs[1]), estica(em(n, 0.06), em(n + (n % 2 ? 0.5 : -0.5), 0.6), 0.015, cs[0]);
        }
        else for (const [x, z] of tiles) for (const [i, j] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (tem.has(`${[x + i, z + j]}`)) for (const e of [-0.22, 0.04, 0.27]) if (tiles.length < 40 || rnd() < 0.7) estica(new THREE.Vector3(x + j * e, 0.14 + rnd() * 0.12, z - i * e), new THREE.Vector3(x + i + j * e, 0.14 + rnd() * 0.12, z + j - i * e), 0.022, cs[Math.floor(rnd() * 4)]);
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
        for (let i = 0; i < 16; i++) V.puff({ pos: g.clone(), vel: new THREE.Vector3(fwd.x * 4 + (rnd() - 0.5) * 3.4, rnd() * 1.8, fwd.z * 4 + (rnd() - 0.5) * 3.4), color: "#d8d0c8", color2: "#8a8078", life: 0.8, size: 18, drag: 2, fumo: true });
        if (!tem("terra") && !tem("cai")) abre({ alto: 0.55 });
      } else if (k === "luz") for (const p of P(5, 1.5)) V.pillar(new THREE.Vector3(p.x, 0, p.z), c, 0.32, p.r * 0.34, 0.6), V.ring(new THREE.Vector3(p.x, 0, p.z), p.r * 1.4, 0.4, c, 0.3), this.burst(new THREE.Vector3(p.x, 0, p.z), c, 16, 4, p.r, 7);
      else if (k === "sangue") for (const p of few) this.burst(p, "#e03a2a", 8, 3, 2, 7);
      else if (k === "folhas" || k === "petalas" || k === "penas" || k === "moedas") {
        const cs = k === "folhas" ? ["#94c85a", "#5a8a3a"] : k === "petalas" ? ["#ff6a88", "#ffc0d0"] : k === "penas" ? ["#f0d48a", "#8ab8f0"] : ["#ffd86a", "#e0a83a"];
        for (const p of pts) for (let i = 0; i < 3; i++) V.puff({ pos: new THREE.Vector3(p.x + (rnd() - 0.5), 0.3 + rnd() * 1.6, p.z + (rnd() - 0.5)), vel: new THREE.Vector3((rnd() - 0.5) * 5, 2 + rnd() * 3, (rnd() - 0.5) * 5), color: cs[i % 2], color2: cs[(i + 1) % 2], life: 0.9 + rnd() * 0.5, size: 7, drag: 1.8 });
      } else if (k === "sino") {
        for (let i = 0; i < 3; i++) setTimeout(() => (V.ring(from, Math.max(4.5, alcance), 0.7, c, 0.6, 1.6 - i * 0.5), V.ring(from, Math.max(3.4, alcance * 0.75), 0.6, "#ffffff", 0.4, 0.2)), i * 170);
      }
    }
    // o que caiu do céu levanta pó (o piso em volta já abriu com ele: `enraiza`)
    if (tem("cai:", "joga:") && !cheio) for (const p of P(8, 1.3)) this.poeira(new THREE.Vector3(p.x, 0, p.z), p.r * 1.2);
    V.light(from.clone().setY(1.4), c, 4, 0.35, 7);
  }
  // bicho comum, sem receita própria: a mesma ideia, mais simples
  comum(q: Move, tiles: [number, number][], from: P3, c: string, formas?: Forma[]) {
    const V = this.vfx, F = formas?.length ? formas : tiles.map(([x, z]) => pingo(x, z)), pesado = q.p >= 1.3 && !q.pool;
    for (const f of poucos(F, 8)) this.rompe(f, { alto: pesado ? 0.8 : 0.45, so: pesado ? undefined : "risco", luz: q.c || !pesado ? c : undefined, pedras: pesado ? undefined : 3, dur: 1 });
    for (const p of poucos(F.flatMap((f) => pontos(f, 1.4)), 9)) { const at = new THREE.Vector3(p.x, 0, p.z); this.burst(at, c, 6, 3.4, 1.6, 6.5), pesado && this.poeira(at, p.r); }
    if (F[0]?.k === "arco" && F[0].ha >= PI) V.ring(meio(F[0]), F[0].r1 * 1.1, 0.36, c, 0.3);
    if (q.go) this.poeira(from, 1.2);
    if (q.s === "tabuleiro") for (const p of poucos(tiles, 9)) V.zap([new THREE.Vector3(p[0] + 0.5, 5, p[1]), new THREE.Vector3(p[0] - 0.25, 2.8, p[1]), new THREE.Vector3(p[0], 0, p[1])], c, 0.26);
  }

  // ---- corrente de verdade: gancho que vai e volta, e contrapeso que roda em volta do dono
  private laco: { x: number; z: number; a: number; L: number; t: number; m: THREE.Mesh[]; p: string }[] = [];
  private roda: { x: number; z: number; r: number; alvo: number; a: number; fim: number; c: string; m: THREE.Mesh[] } | null = null;
  // uma peça solta, pra quem quiser pôr na cena (mec-fx.ts)
  peca(id: string) { const m = new THREE.Mesh(geoOf(id), this.mat); (m.castShadow = true), this.scene.add(m); return m; }
  corrente(m: THREE.Mesh[], a: P3, b: P3, ponta: string, s: number) {
    const L = a.distanceTo(b), n = Math.max(1, Math.min(34, Math.round(L / 0.3))), d = b.clone().sub(a), yaw = Math.atan2(d.x, d.z), tip = Math.atan2(-d.y, Math.hypot(d.x, d.z));
    while (m.length < n + 1) { const q = new THREE.Mesh(geoOf(m.length ? "elo" : ponta), this.mat); q.castShadow = true, this.scene.add(q), m.push(q); }
    m.forEach((q, i) => {
      q.visible = i <= n;
      if (!i) return q.position.copy(b), q.rotation.set(tip - (ponta === "ancora" ? PI / 2 : 0), yaw, 0, "YXZ"), q.scale.setScalar(s), void 0;
      q.position.lerpVectors(a, b, (i - 0.5) / n).setY(a.y + (b.y - a.y) * ((i - 0.5) / n) - sin(((i - 0.5) / n) * PI) * 0.12);
      q.rotation.set(tip, yaw, (i % 2) * (PI / 2), "YXZ"), q.scale.setScalar(1.25);
    });
  }
  private pesa(p: P3, r: number, dura: number, c: string) {
    const o = (this.roda ??= { x: p.x, z: p.z, r: 0.7, alvo: r, a: rnd() * 6, fim: 0, c, m: [] });
    (o.x = p.x), (o.z = p.z), (o.alvo = r), (o.fim = Math.max(o.fim, dura));
  }
  private correntes(dt: number) {
    for (const o of [...this.laco]) {
      if ((o.t += dt) < 0) continue;
      const k = o.t < 0.13 ? o.t / 0.13 : 1 - Math.min(1, (o.t - 0.19) / 0.3 < 0 ? 0 : (o.t - 0.19) / 0.3), at = (d: number, y: number) => new THREE.Vector3(o.x + sin(o.a) * d, y, o.z + cos(o.a) * d);
      if (o.t > 0.49) { o.m.forEach((q) => this.scene.remove(q)), this.laco.splice(this.laco.indexOf(o), 1); continue; }
      const b = at(0.8 + (o.L - 0.8) * k, 1);
      this.corrente(o.m, at(0.55, 1.35), b, o.p, o.p === "anzol" ? 1.9 : 1.6);
      this.vfx.spark({ pos: b, color: "#ffffff", color2: "#c8d8f0", life: 0.18, size: 6, drag: 0 });
    }
    const o = this.roda;
    if (!o) return;
    if ((o.fim -= dt) <= 0) return o.m.forEach((q) => this.scene.remove(q)), void (this.roda = null);
    (o.r += (o.alvo - o.r) * Math.min(1, dt * 7)), (o.a += dt * 15);
    const em = (a: number, r: number, y: number) => new THREE.Vector3(o.x + sin(a) * r, y, o.z + cos(a) * r), b = em(o.a, o.r, 0.75);
    this.corrente(o.m, em(o.a, 0.6, 1.3), b, "prumo", 1.9);
    for (let i = 0; i < 4; i++) this.vfx.spark({ pos: em(o.a - i * 0.09, o.r, 0.8), color: "#ffffff", color2: o.c, life: 0.2, size: 9 - i, drag: 0 });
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
  get quantos() { return this.list.length; }
  update(dt: number) {
    this.enraiza(), this.fio(dt), this.correntes(dt), this.terra.update(dt);
    if (this.lotado()) this.baixa();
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
      m.rotation.set(0, o.rot, 0), m.scale.copy(o.s);
      if (o.mode === "cai") {
        // cai do alto acelerando, crava torto e fica um instante; depois afunda no chão
        const Q = o.from ? VOO : QUEDA, f = Math.min(1, o.t / Q), h = medidaAlta(o);
        const soco = o.t < Q ? 0 : Math.max(0, 1 - (o.t - Q) / 0.16);
        m.position.set(o.at.x, 9 * (1 - f * f) - (h * 0.09 + 0.05) * f - Math.max(0, (k - 0.72) / 0.28) ** 2 * (h + 0.3), o.at.z);
        m.rotation.set(o.tomba * (0.25 + f * 0.5), o.rot, (1 - f) * 0.7 + o.tomba * 0.5 * f);
        m.scale.set(o.s.x * (1 + soco * 0.12), o.s.y * (1 - soco * 0.16), o.s.z * (1 + soco * 0.12));
        if (m.userData.reto) this.finca(o, f, Q, k);
        else if (o.from && f < 1) {
          // arremesso: sai da mão, sobe em arco, roda no ar e chega onde o vermelho está
          m.position.set(o.from.x + (o.at.x - o.from.x) * f, o.from.y * (1 - f) + sin(f * PI) * 2.6, o.from.z + (o.at.z - o.from.z) * f);
          m.rotation.set(o.tomba * f + (1 - f) * 7, o.rot, (1 - f) * 3), m.scale.multiplyScalar(0.55 + 0.45 * Math.min(1, f * 2.2));
        }
      } else if (o.mode === "rola") {
        const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
        const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()).multiply(o.s), raio = ((b.max.z - b.min.z) / 2) * o.s.z, d = o.at.clone().sub(o.from!), L = d.length(), p = o.from!.clone().addScaledVector(d, k), frente = d.normalize(), lado = new THREE.Vector3(frente.z, 0, -frente.x), deitado = b.max.x - b.min.x > (b.max.z - b.min.z) * 1.5;
        // o eixo do que rola fica atravessado: no tronco é o x do modelo, no resto é a altura
        const X = deitado ? lado : new THREE.Vector3(0, 1, 0), Y = deitado ? new THREE.Vector3(0, 1, 0) : lado, q = new THREE.Quaternion().setFromAxisAngle(lado, (k * L) / Math.max(0.3, raio)).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))));
        m.quaternion.copy(q), m.position.copy(p).setY(raio + Math.abs(sin(k * 9)) * 0.12).sub(c.applyQuaternion(q));
        if (rnd() < dt * 40) this.vfx.puff({ pos: p.clone().setY(0.2), vel: new THREE.Vector3((rnd() - 0.5) * 2, 0.8, (rnd() - 0.5) * 2), color: "#b9a68a", color2: "#6f6251", life: 0.5, size: 13, drag: 3, fumo: true });
      } else if (o.mode === "sobe") {
        const u = Math.min(1, o.t / 0.11), over = u < 1 ? u * u * 1.16 : 1 + 0.16 * Math.max(0, 1 - (o.t - 0.11) / 0.14), d = k > 0.7 ? (k - 0.7) / 0.3 : 0;
        m.position.set(o.at.x, -FUNDO - pesada(o) * Math.abs(sin(o.tomba)) - d * d * (medidaAlta(o) + 0.2), o.at.z);
        m.rotation.set(o.tomba, o.rot, 0, "YXZ"), m.scale.y *= Math.max(0.05, over);
      } else {
        const reto = o.m.userData.reto as number | undefined;
        m.position.lerpVectors(o.from!, o.at, k).setY(reto ? o.from!.y * (1 - k * 0.75) : o.from!.y * (1 - k * k) + sin(k * PI) * 0.5);
        if (reto) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, reto, 0), o.at.clone().sub(o.from!).setY(-o.from!.y * 0.75).normalize());
        else m.rotation.set(0, Math.atan2(o.at.x - o.from!.x, o.at.z - o.from!.z) + o.t * 16 * (o.r ? 1 : 0), 0);
        if (rnd() < dt * 50) this.vfx.spark({ pos: m.position.clone(), vel: new THREE.Vector3(0, 0.3, 0), color: "#ffffff", color2: o.color, life: 0.35, size: 7, drag: 1 });
      }
    }
  }
  clear() {
    for (const o of this.list) this.scene.remove(o.m);
    for (const o of [...this.laco, ...(this.roda ? [this.roda] : [])]) o.m.forEach((q) => this.scene.remove(q));
    this.laco = [], this.roda = null;
    this.list = [], this.pes = [], this.terra.clear();
    for (const o of this.fios) this.scene.remove(o.m), o.m.geometry.dispose(), o.m.material.dispose();
    this.fios = [];
  }
}
const RETO: Record<string, number> = { azagaia: 1, punhal: 1, virote: 1, talher: 1, lanca: 1, flecha: -1, seta: -1, prego: -1, rebite: -1 }; // voa de ponta: onde fica a ponta no modelo
const QUEDA = 0.36; // segundos caindo
const U3 = new THREE.Vector3(), P3A = new THREE.Vector3(), Y3 = new THREE.Vector3();
const PORTE: Record<string, number> = { bala: 0.4, lingote: 0.5, femur: 0.8, rede: 0.95 }; // arremesso menor (ou maior) que o normal
const VOO = 0.5; // segundos da mão até o chão
const SO_UM = new Set(["ovo", "armadilha", "paves", "tentaculo", "brasao"]); // peça única: não se repete em volta
const FUNDO = 0.05; // tudo que brota nasce um palmo enterrado
const pesada = (o: Obj) => { const g = o.m.geometry; if (!g.boundingBox) g.computeBoundingBox(); return Math.max(g.boundingBox!.max.z * o.s.z, 0) * 0.8; }; // da base até a beira que o tombo levanta
const medidaAlta = (o: Obj) => { const g = o.m.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox!.max.y * o.s.y; };
