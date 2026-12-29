import * as THREE from "three";
import { box, cone, ell, type Prim } from "../sculpt";
import { cresceForma, moveForma } from "../forma";
import type { Anat, Juntas } from "./juntas";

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
  s?: number; // segundos desde que entrou no estado (a queda continua depois do k = 1)
  B: THREE.Bone[];
  root: THREE.Object3D;
  J?: Record<string, number>; // ossos de juntas.ts, pelo nome
  vira?: number; // quanto está virando (rad/s)
  id?: number; // número do bicho: cada um tem as suas manias, no seu tempo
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
  anat?: Anat; // medidas do esqueleto: juntas.ts monta os ossos que faltam
  juntas?: Juntas;
  fur?: boolean; // pelo de fera (materials.ts)
  cabSolta?: V3; // a marca de raro da cabeça foi escrita com a cabeça na origem
  passo?: (run: number) => number; // comprimento da passada conforme a pressa (galope cobre mais chão)
  acts?: Record<string, Act>;
  bones: Bone[];
  voxel: number;
  sela?: V3; // onde o cavaleiro senta, a partir do osso do tronco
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
  abre?: Record<number, number>; // osso → ângulo: esculpido de braço aberto, volta pro descanso ao pesar (axila limpa)
  fino?: Record<number, number>; // osso → grão (0.5 = metade do voxel): rosto e mão com detalhe de verdade, o resto do corpo leve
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
  z?: [number, number]; // e nesta de comprimento (fora da cara)
  alt?: string; // um tufo em cada três sai neste tom
  sai?: number; // quanto a ponta levanta (0.25)
  sz?: number;
}
export const E = (B: THREE.Object3D, x: number, y = 0, z = 0) => void B.rotation.set(x, y, z);
export const { sin, cos, max, min, abs, PI } = Math;
export const both = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
export const DK = "#1c1216", IV = "#f6ecd4";
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mv = (p: Prim, o: V3): Prim => (p.kind === "forma" ? moveForma(p, o) : p.kind === "cone" ? { ...p, a: add(p.a, o), b: add(p.b, o), q: undefined } : ({ ...p, c: add(p.c, o), m: undefined } as Prim));
export const mvAll = (l: Prim[], o: V3) => l.map((p) => mv(p, o));
// aumenta tudo em volta da origem (as peças de cabeça são escritas num tamanho só)
export const grow = (l: Prim[], k: number): Prim[] =>
  k === 1 ? l : l.map((p) => {
    const v = (a: V3): V3 => [a[0] * k, a[1] * k, a[2] * k];
    if (p.kind === "saia") return p;
    if (p.kind === "forma") return cresceForma(p, k);
    if (p.kind === "cone") return { ...p, a: v(p.a), b: v(p.b), ra: p.ra * k, rb: p.rb * k, q: undefined };
    if (p.kind === "ring") return { ...p, c: v(p.c), R: p.R * k, r: p.r * k };
    if (p.kind === "box") return { ...p, c: v(p.c), h: v(p.h), round: p.round * k, m: undefined };
    return { ...p, c: v(p.c), r: v(p.r) };
  });
// olho de bicho: órbita escura, íris na cor do bicho, pupila, brilho, pálpebra pesada e a sobrancelha de bravo
export const eyes = (x: number, y: number, z: number, r: number, color: string, brow: string, dark = DK, fenda = false): Prim[] => [
  ...both((s) => [
    ell([x * s, y, z], [r * 1.02, r * 1.0, r * 0.78], dark, 0.004),
    ell([x * s * 0.985, y - r * 0.02, z + r * 0.22], [r * 0.84, r * 0.84, r * 0.66], color, 0.002),
    ell([x * s * 0.96, y - r * 0.02, z + r * 0.62], [r * (fenda ? 0.17 : 0.36), r * (fenda ? 0.6 : 0.42), r * 0.33], dark, 0.001),
    ell([x * s, y + r * 0.82, z - r * 0.02], [r * 1.14, r * 0.42, r * 0.94], brow, 0.006), ell([x * s, y - r * 0.95, z - r * 0.06], [r * 1.0, r * 0.26, r * 0.74], brow, 0.008),
    cone([x * s * 0.5, y + r * 0.9, z + r * 0.58], [x * s * 1.45, y + r * 1.62, z - r * 0.4], r * 0.38, r * 0.24, brow, 0.012),
  ]),
  ...[1, -1].map((s) => ell([x * s + r * 0.24, y + r * 0.2, z + r * 0.86], [r * 0.14, r * 0.14, r * 0.1], "#ffffff", 0)),
];
// olho aceso, sem pupila (morto-vivo, pedra, fogo): brasa no fundo da órbita
export const glowEyes = (x: number, y: number, z: number, r: number, color: string): Prim[] => both((s) => [ell([x * s, y, z - r * 0.2], [r * 1.25, r * 1.05, r * 0.7], DK, 0.004), ell([x * s, y, z + r * 0.06], [r * 0.95, r * 0.74, r * 0.66], color, 0.002), ell([x * s, y, z + r * 0.42], [r * 0.45, r * 0.38, r * 0.36], mistura(color, "#ffffff", 0.6), 0.001)]);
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
// folha, pétala ou pena de `a` até `b`: `w` é meia-largura; `gira` roda em volta do próprio eixo
export function folha(a: V3, b: V3, w: number, cor: string, o: { haste?: string; ponta?: string; esp?: number; gira?: number; k?: number } = {}): Prim {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), d.normalize());
  // a face larga fica virada pra cima
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), alvo = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y);
  if (alvo.lengthSq() > 1e-4) q.premultiply(new THREE.Quaternion().setFromUnitVectors(up, alvo.normalize()));
  if (o.gira) q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, o.gira));
  const e = new THREE.Euler().setFromQuaternion(q);
  return { ...box(entre(a, b, 0.5), [w, o.esp ?? 0.011, L / 2], cor, 0.008, [e.x, e.y, e.z], o.k ?? 0.004), pena: { haste: o.haste ?? mistura(cor, "#101408", 0.3), ponta: o.ponta } } as Prim;
}
// cristal: prisma de seis lados com a ponta lapidada
export const cristal = (a: V3, b: V3, r: number, cor: string, luz?: string, fac = 6): Prim[] => { const m = entre(a, b, 0.62); return [cone(a, m, r * 0.86, r, cor, 0.004, { fac, reto: true } as Partial<Prim>), cone(m, b, r, 0.004, luz ?? mistura(cor, "#ffffff", 0.35), 0, { fac, reto: true, q: undefined } as Partial<Prim>)]; };
// touceira de folhas em volta de um ponto
export function copa(c: V3, r: number, n: number, w: number, cores: string[], seed: number): Prim[] {
  const rnd = dado(seed);
  return Array.from({ length: n }, (_, i) => { const u = rnd() * 1.5 - 0.5, a = i * 2.4 + rnd(), q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.75 + rnd() * 0.5, v: V3 = [Math.cos(a) * q, u, Math.sin(a) * q]; return folha([c[0] + v[0] * r * 0.15, c[1] + v[1] * r * 0.15, c[2] + v[2] * r * 0.15], [c[0] + v[0] * r * k, c[1] + v[1] * r * k * 0.85, c[2] + v[2] * r * k], w * k, cores[i % cores.length]); });
}
