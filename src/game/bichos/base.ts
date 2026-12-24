import * as THREE from "three";
import { cone, ell, type Prim } from "../sculpt";

// Oficina de monstros: peças comuns a todos os construtores de corpo desta pasta. Um monstro é uma
// lista de ossos (`Bone`), cada um com as suas formas, mais uma função de animação. Quem desenha é o
// CreatureView (creature.ts).
export type V3 = [number, number, number];
export interface Sheet { pts: V3[]; color: string; back: string } // membrana ou pano: polígono plano em leque
export interface Bone {
  at: V3; // articulação na pose de descanso (coordenadas do modelo)
  parent: number;
  prims: Prim[]; // também em coordenadas do modelo
  sheet?: Sheet;
  sheets?: Sheet[];
}
export interface Pose {
  t: number; // relógio do bicho
  phase: number; // passada (radianos)
  run: number; // 0 parado … 1 correndo
  st: string;
  k: number; // 0..1 dentro do estado (preparo, golpe, queda)
  B: THREE.Bone[];
  root: THREE.Object3D;
}
// Pose própria de um golpe de chefe. Cada osso tem três momentos: armando, na pancada e no fim do movimento.
// Os giros são os mesmos de `E` (x pra frente, y torce, z abre). O corpo todo sobe (`up`), avança (`fwd`),
// inclina (`tip`), tomba de lado (`roll`), gira (`spin`, em voltas) e achata (`sq`).
export interface Act {
  b?: Record<number, V3[]>;
  up?: number[];
  fwd?: number[];
  tip?: number[];
  roll?: number[];
  spin?: number[];
  sq?: number[];
  wob?: number; // tremor enquanto arma
  dur?: number; // tempo da pancada até soltar a pose
  f?: (p: Pose, w: number, s: number) => void; // o que não cabe na tabela
}
export interface Def {
  acts?: Record<string, Act>;
  bones: Bone[];
  voxel: number;
  blend: number;
  top: number; // altura do alto da cabeça, sem a escala
  scale: number;
  lean: number;
  stride: number;
  big?: [number, number][]; // osso → escala (cabeça e mão grandes, como no resto da gente)
  tex: (hex: string) => number;
  anim: (p: Pose) => void;
  glow?: string; // acende sozinho (brasa, cristal, fantasma)
  alpha?: number; // transparente (vulto)
  k?: number; // fusão entre ossos
  pele?: Iterable<string>; // tons da mesma pele ou pelagem: viram degradê
  pelo?: Pelo | Pelo[]; // tufos espalhados pela superfície
  dorso?: number; // costas mais escuras que a barriga, com mancha (0 = nada)
}
// Tufos de pelo (ou de musgo, de pena curta): cunhas deitadas na superfície, no sentido `flow`.
export interface Pelo {
  cols: string[]; // onde nasce (cor da peça)
  n: number; // quantos por osso grande
  len: number; r: number;
  flow?: V3;
  ossos?: number[]; // só nestes
  cor?: string[]; // tons do tufo (senão, os da pele)
  y?: [number, number]; // só nesta faixa de altura
  sai?: number; // quanto a ponta levanta (0.25)
  sz?: number;
}
export const E = (B: THREE.Object3D, x: number, y = 0, z = 0) => void B.rotation.set(x, y, z);
export const { sin, cos, max, min, abs, PI } = Math;
export const both = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
export const DK = "#1c1216", IV = "#f6ecd4";
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mv = (p: Prim, o: V3): Prim => (p.kind === "cone" ? { ...p, a: add(p.a, o), b: add(p.b, o) } : ({ ...p, c: add(p.c, o), m: undefined } as Prim));
export const mvAll = (l: Prim[], o: V3) => l.map((p) => mv(p, o));
// aumenta tudo em volta da origem (as peças de cabeça são escritas num tamanho só)
export const grow = (l: Prim[], k: number): Prim[] =>
  k === 1 ? l : l.map((p) => {
    const v = (a: V3): V3 => [a[0] * k, a[1] * k, a[2] * k];
    if (p.kind === "saia") return p;
    if (p.kind === "cone") return { ...p, a: v(p.a), b: v(p.b), ra: p.ra * k, rb: p.rb * k };
    if (p.kind === "ring") return { ...p, c: v(p.c), R: p.R * k, r: p.r * k };
    if (p.kind === "box") return { ...p, c: v(p.c), h: v(p.h), round: p.round * k, m: undefined };
    return { ...p, c: v(p.c), r: v(p.r) };
  });
// olho saltado com pupila e sobrancelha de bravo
export const eyes = (x: number, y: number, z: number, r: number, color: string, brow: string, dark = DK): Prim[] =>
  both((s) => [
    ell([x * s, y, z], [r, r * 1.08, r * 0.8], color, 0.004),
    ell([x * s * 0.95, y - r * 0.05, z + r * 0.62], [r * 0.44, r * 0.62, r * 0.4], dark, 0.003),
    cone([x * s * 0.42, y + r * 0.72, z + r * 0.75], [x * s * 1.5, y + r * 1.75, z - r * 0.35], r * 0.5, r * 0.36, brow, 0.012),
  ]);
// olho aceso, sem pupila (morto-vivo, pedra, fogo)
export const glowEyes = (x: number, y: number, z: number, r: number, color: string): Prim[] => both((s) => [ell([x * s, y, z], [r, r * 0.8, r * 0.7], color, 0.003)]);
export const flat = () => 0;
// linha de cones encadeados (cauda, chifre, tentáculo, galho)
export function chain(pts: V3[], r0: number, r1: number, col: string, k = 0.02): Prim[] {
  const n = pts.length - 1;
  return Array.from({ length: n }, (_, i) => cone(pts[i], pts[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, col, k));
}

// mistura de duas cores (pele mais clara na barriga, mais escura nas costas)
export function mistura(a: string, b: string, t: number): string {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}
export const entre = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// sorteio repetível, pra espalhar verruga, mancha e cicatriz sempre no mesmo lugar
export function dado(seed: number) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
}
