import * as THREE from "three";
import type { Floor } from "../sim/data/caves";
import type { Obra } from "../sim/data/mina";
import { doCeleiro } from "./celeiro";
import { doCripta } from "./cripta";
import { doEsconderijo } from "./esconderijo";
import { doMoinho } from "./moinho";
import { doCastelo } from "./castelo";
import { doAqueduto } from "./aqueduto";
import { doPatio } from "./patio";
import { doTerreno } from "./terreno";
import { doPedreira } from "./pedreira";
import { doForte } from "./forte";
import { doPocos } from "./pocos";
import { doCasulos } from "./casulos";
import { doSerraria } from "./serraria";
import { DETAIL } from "./detail";
import { doFortim } from "./fortim";
import { bau, caixas, mv, pau, viga } from "./estrada-marcos";
import { boulder, placed } from "./flora";
import { C, box, pc, type Geo } from "./kit";
import { barrelGeo, rng } from "./props";
import { SURF } from "./surface";
import { ball, cyl, lathe, sack, smooth } from "./village";

// Desenho do que foi construído, largado ou crescido na Mina do Corvo. A planta e o motivo de cada coisa estão em
// sim/data/mina.ts; aqui só se dá forma. Coordenadas do tabuleiro; a parede do norte fica uns 0,4 atrás do quadrado.
// peça que roda (ou balança) sozinha, em radianos por segundo
export interface Giro { obj: THREE.Object3D; eixo: "x" | "y" | "z" | "balanca" | "sobe"; v: number; y?: number }
export interface CenaMina {
  parts: Geo[]; // madeira, pedra, ferro
  brilho: Geo[]; // âmbar: acende sozinho
  escuro: Geo[]; // lasca da Pedra-Mãe
  luz(x: number, y: number, z: number, r: number): void;
  chama(x: number, y: number, z: number, r: number, size: number, fria?: boolean): void;
  espalha(x: number, z: number, w: number, d: number, cor: string, op: number, sem: number): void; // pó, serragem, borra: mancha de beira macia no chão
  claro(x: number, z: number, w: number, d: number, k?: number): void; // luz do dia no chão
  gira(g: Geo[], p: [number, number, number], eixo: Giro["eixo"], v: number): void; // o que se mexe: peças em volta do próprio centro
}
const FE = "#4b4c56", FT = "#6d6f7c", LA = "#a8843c", LT = "#dcb866", MD = "#5a4330", MT = "#80644a", CAL = "#b9ae96", CALT = "#d2c8b0";
const ferro = (g: Geo, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => pc(g, FE, p, { surf: SURF.ferro, top: FT, r });
const lat = (g: Geo, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => pc(g, LA, p, { surf: SURF.ferro, top: LT, r });

// âmbar: gomos facetados, um grande e os filhotes
function gomos(x: number, z: number, k: number, seed: number, r = rng(seed)): Geo[] {
  return Array.from({ length: 7 }, (_, i) => {
    const h = k * (i ? 0.35 + r() * 0.5 : 1.15), a = i * 2.4 + r(), d = i ? k * (0.22 + r() * 0.3) : 0, t = i ? 0.35 + r() * 0.3 : 0.08;
    return new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, h * 0.62, z + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * t, a, -Math.cos(a) * t)), new THREE.Vector3(0.16 * k + h * 0.12, h, 0.16 * k + h * 0.12)));
  });
}
const rodas = (y = 0.24): Geo[] => [-1, 1].flatMap((a) => [-1, 1].map((b) => smooth(cyl(0.2, 0.2, 0.08, 14), FE, [a * 0.37, y, b * 0.42], 1, FT, DETAIL.metal, [0, 0, Math.PI / 2])));
export function vagonete(v: string): { g: Geo[]; brilho: Geo[] } {
  const g: Geo[] = [], brilho: Geo[] = [];
  // caçamba de tábua com cinta de ferro, mais larga em cima
  for (const s of [-1, 1]) g.push(viga(0.08, 0.62, 1.5, [s * 0.48, 0.74, 0], [0, 0, s * -0.14], "#6b4a30", "#8f6a45", s + 3), viga(0.86, 0.62, 0.08, [0, 0.74, s * 0.72], [s * 0.1, 0, 0], "#6b4a30", "#8f6a45", s + 5));
  g.push(viga(0.86, 0.08, 1.4, [0, 0.44, 0]), ...[-1, 1].flatMap((s) => [ferro(box(0.09, 0.07, 1.66, 0.01), [s * 0.54, 1.05, 0]), ferro(box(1.0, 0.07, 0.09, 0.01), [0, 1.05, s * 0.79])]), viga(0.98, 0.05, 1.5, [0, 1.0, 0], [0, 0, 0], "#1a1512", "#241c16"));
  for (const s of [-1, 1]) g.push(ferro(box(0.05, 0.64, 0.09, 0.01), [s * 0.53, 0.74, 0.4], [0, 0, s * -0.14]), ferro(box(0.05, 0.64, 0.09, 0.01), [s * 0.53, 0.74, -0.4], [0, 0, s * -0.14]));
  g.push(...rodas(), ferro(box(0.07, 0.07, 0.3, 0.01), [0, 0.45, 0.9]));
  const r = rng(v.length * 77);
  if (v === "ferro" || v === "ambar") for (let i = 0; i < 12; i++) {
    const p: [number, number, number] = [(r() - 0.5) * 0.7, 1.08 + r() * 0.16, (r() - 0.5) * 1.15];
    if (v === "ambar" && i % 2) brilho.push(...gomos(p[0], p[2], 0.17, i + 4).map((q) => q.translate(0, 1.0, 0)));
    else g.push(placed(boulder(700 + i, 1, "#5d4a40", "#94705c", null), p, 0.17 + r() * 0.09, r() * 6));
  }
  if (v === "saque") g.push(...mv(caixas(141), -0.1, -0.2, 0.2, 1.02).slice(0, 2), sack("#c8b48a", [0.12, 1.02, 0.45], 0.8), smooth(cyl(0.13, 0.13, 0.9, 10), "#3a6a8a", [-0.25, 1.2, 0.35], 1, "#e8d8b8", DETAIL.cloth, [0.4, 0.5, Math.PI / 2]));
  return { g, brilho };
}
function escora(w: number, torta: boolean): Geo[] {
  // dois esteios encostados na rocha, travessa por cima e as cunhas
  const h = 2.12, a = torta ? 0.13 : 0, p: Geo[] = [];
  for (const s of [-1, 1]) p.push(pau([s * (w / 2 + 0.12), h / 2, 0], h, 0.13, [0, 0, s * 0.04 + a], "#5e4632", "#8a6a48"), viga(0.3, 0.1, 0.3, [s * (w / 2 + 0.12), 0.05, 0]));
  p.push(smooth(cyl(0.14, 0.15, w + 0.75, 9), "#5e4632", [torta ? -0.15 : 0, h + 0.05, 0], 1, "#8a6a48", DETAIL.bark, [0, 0, Math.PI / 2 + a]));
  for (const s of [-1, 1]) p.push(pau([s * (w / 2 - 0.22), h - 0.28, 0], 0.72, 0.07, [0, 0, s * 0.85]));
  return p;
}
function gaiola(v: string): Geo[] {
  const p: Geo[] = [ferro(new THREE.TorusGeometry(0.2, 0.018, 6, 18).rotateX(Math.PI / 2), [0, 0, 0]), ferro(new THREE.TorusGeometry(0.2, 0.014, 6, 18).rotateX(Math.PI / 2), [0, 0.4, 0]), viga(0.36, 0.03, 0.36, [0, -0.01, 0])];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283, torto = v === "aberta" && i < 4;
    if (torto && i === 2) continue;
    p.push(lat(cyl(0.008, 0.008, 0.4, 5), [Math.cos(a) * (torto ? 0.27 : 0.2), 0.2, Math.sin(a) * (torto ? 0.27 : 0.2)], torto ? [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] : [0, 0, 0]), lat(cyl(0.007, 0.007, 0.27, 5), [Math.cos(a) * 0.1, 0.49, Math.sin(a) * 0.1], [-Math.sin(a) * 0.85, 0, Math.cos(a) * 0.85]));
  }
  p.push(lat(new THREE.TorusGeometry(0.045, 0.012, 5, 12), [0, 0.63, 0]), pau([0, 0.16, 0], 0.36, 0.012, [0, 0, Math.PI / 2]));
  return p;
}
const plaquinha = (x: number, y: number, z: number, rz = 0) => lat(box(0.13, 0.17, 0.02, 0.01), [x, y, z], [0, 0, rz]);
function rack(): Geo[] {
  // travessa na parede com picaretas e pás penduradas
  const p: Geo[] = [viga(1.5, 0.1, 0.08, [0, 1.35, -0.36]), viga(1.5, 0.1, 0.08, [0, 0.45, -0.36])];
  [-0.5, -0.05, 0.4].forEach((x, i) => {
    p.push(pau([x, 0.82, -0.26], 1.25, 0.03, [0.04, 0, (i - 1) * 0.05]));
    if (i < 2) p.push(ferro(new THREE.TorusGeometry(0.42, 0.028, 5, 12, 1.5).rotateZ(0.82), [x, 1.02, -0.24]));
    else p.push(ferro(box(0.24, 0.32, 0.03, 0.02), [x, 1.5, -0.24]));
  });
  return p;
}
function carrinho(): Geo[] {
  return [viga(0.6, 0.06, 0.8, [0, 0.42, 0]), ...[-1, 1].flatMap((s) => [viga(0.05, 0.28, 0.8, [s * 0.32, 0.55, 0], [0, 0, s * -0.2]), pau([s * 0.24, 0.46, 0.75], 0.9, 0.03, [Math.PI / 2 - 0.1, 0, 0])]), viga(0.6, 0.28, 0.05, [0, 0.55, -0.4]), smooth(new THREE.TorusGeometry(0.22, 0.05, 6, 16), MD, [0, 0.26, -0.5], 1, MT, DETAIL.wood, [0, Math.PI / 2, 0])];
}
const capacete = (seed: number): Geo[] => [smooth(ball(0.17), "#8a6a30", [0, 0.09, 0], [1, 0.8, 1.1], "#c8a050", DETAIL.metal, [0.5, seed, 0.2]), smooth(cyl(0.22, 0.22, 0.02, 14), "#6a4a20", [0, 0.06, 0.02], [1, 1, 1.1], "#9a7838", DETAIL.metal, [0.5, seed, 0.2]), pc(cyl(0.02, 0.02, 0.09, 7), CAL, [0.02, 0.2, 0.1], { r: [0.6, 0, 0], tex: 0, top: CALT })];
function guincho(v: string | undefined, c: CenaMina, x: number, z: number): Geo[] {
  const p: Geo[] = [], quadro = (h: number) => {
    // cavalete em A com roldana
    for (const s of [-1, 1]) for (const d of [-1, 1]) p.push(pau([s * 0.86, h / 2, d * 0.42 - 0.1], h + 0.15, 0.085, [d * -0.16, 0, s * 0.06], "#5e4632", "#8a6a48"));
    p.push(smooth(cyl(0.1, 0.1, 2.1, 9), "#5e4632", [0, h + 0.02, -0.1], 1, "#8a6a48", DETAIL.bark, [0, 0, Math.PI / 2]), ferro(new THREE.TorusGeometry(0.2, 0.05, 7, 18), [0, h - 0.22, -0.1], [0, Math.PI / 2, 0]));
  };
  if (v === "corda") {
    // chegada: o estrado parado no fundo do poço, as cordas subindo e a escada de mão
    for (let i = 0; i < 5; i++) p.push(viga(0.27, 0.09, 1.3, [-0.56 + i * 0.28, 0.07, 0], [0, 0, 0], C.plank, C.plankT, i));
    for (const s of [-0.62, 0.62]) p.push(viga(0.1, 0.1, 1.4, [s, 0.14, 0]), pau([s, 1.6, -0.55], 3.2, 0.018, [0, 0, 0], "#b89a68", "#d8c090"));
    for (const s of [-0.22, 0.22]) p.push(pau([s, 1.3, -0.52], 2.7, 0.045, [-0.06, 0, 0]));
    for (let i = 0; i < 8; i++) p.push(pau([0, 0.3 + i * 0.32, -0.47 - i * 0.012], 0.5, 0.026, [0, 0, Math.PI / 2]));
    c.luz(x, 1, z, 4.6);
  } else {
    // boca do poço: buraco com bordo de madeira, cavalete e a ponta da escada
    p.push(pc(box(1.06, 0.03, 0.96, 0.01), "#050406", [0, 0.012, 0], { tex: 0, top: "#050406", vary: 0 }));
    for (const s of [-1, 1]) p.push(viga(0.16, 0.16, 1.24, [s * 0.6, 0.08, 0]), viga(1.36, 0.16, 0.16, [0, 0.08, s * 0.56]));
    for (const s of [-0.17, 0.17]) p.push(pau([s, 0.32, -0.36], 0.9, 0.04, [-0.12, 0, 0]));
    for (let i = 0; i < 2; i++) p.push(pau([0, 0.24 + i * 0.3, -0.37 - i * 0.03], 0.4, 0.025, [0, 0, Math.PI / 2]));
    quadro(2.2);
    p.push(pau([0, 1.1, -0.1], 1.9, 0.016, [0, 0, 0], "#b89a68", "#d8c090"));
    // tambor da manivela ao lado
    p.push(smooth(cyl(0.17, 0.17, 0.6, 12), "#7a5a3a", [1.3, 0.62, -0.1], 1, "#b89a68", DETAIL.wood, [0, 0, Math.PI / 2]), viga(0.1, 0.75, 0.1, [1.02, 0.36, -0.1]), viga(0.1, 0.75, 0.1, [1.6, 0.36, -0.1]), ferro(cyl(0.022, 0.022, 0.36, 6), [1.72, 0.76, -0.1]), ferro(cyl(0.022, 0.022, 0.2, 6), [1.8, 0.92, -0.1], [0, 0, Math.PI / 2]));
    c.luz(x, 0.4, z, 2.6);
  }
  return p;
}

function uma(o: Obra, c: CenaMina, i: number): Geo[] {
  const r = rng(i * 131 + 17), n = o.n ?? 1, { x, z, v } = o;
  switch (o.k) {
    case "escora": return escora(n, v === "torta");
    case "vagonete": {
      const q = vagonete(v === "tombado" ? "vazio" : v ?? "vazio");
      for (const b of mv(q.brilho, x, z, o.ry ?? 0)) c.brilho.push(b);
      if (v === "ambar") c.luz(x, 1, z, 3);
      return v === "tombado" ? [...mv(q.g, 0, 0, 0, 0.62, 0, 1.45), placed(boulder(820, 2, "#6b645c", "#9c9388", null), [-0.3, 0.75, 0.1], 0.6, 1)] : q.g;
    }
    case "quadro": {
      const p = [viga(2.3, 1.15, 0.07, [0, 1.32, -0.42], [0, 0, 0], "#4e3a2a", "#6e563e"), viga(2.46, 0.1, 0.11, [0, 1.92, -0.4]), viga(2.46, 0.1, 0.11, [0, 0.74, -0.4])];
      for (let k = 0; k < 14; k++) {
        const X = -0.95 + (k % 7) * 0.317, Y = 1.62 - Math.floor(k / 7) * 0.5;
        p.push(ferro(cyl(0.012, 0.012, 0.09, 5), [X, Y + 0.12, -0.35], [Math.PI / 2, 0, 0]), plaquinha(X, Y, -0.34, (r() - 0.5) * 0.24));
      }
      return p;
    }
    case "gaiola": return v === "vazia" ? [...mv(gaiola(v), 0, -0.12, 0.3, 1.0), viga(0.07, 0.07, 0.5, [0, 1.74, -0.3]), ferro(cyl(0.01, 0.01, 0.12, 5), [0, 1.68, -0.12])] : mv(gaiola(v ?? "aberta"), 0, 0, i, 0.17, 0.2, 1.2 + r() * 0.5);
    case "lampiao": {
      const apag = v === "apagado", amb = v === "ambar", side = v === "esq" ? 0.2 : 0;
      const p = [ferro(box(0.05, 0.05, 0.42, 0.01), [side, 1.72, -0.24]), ferro(cyl(0.012, 0.012, 0.14, 5), [side, 1.64, -0.06]), ferro(new THREE.ConeGeometry(0.13, 0.1, 8), [side, 1.55, -0.06]), ferro(cyl(0.11, 0.12, 0.05, 8), [side, 1.24, -0.06])];
      for (let k = 0; k < 4; k++) p.push(ferro(box(0.018, 0.27, 0.018, 0.004), [side + Math.cos(k * 1.571 + 0.785) * 0.115, 1.38, -0.06 + Math.sin(k * 1.571 + 0.785) * 0.115]));
      if (amb) c.brilho.push(...gomos(0, 0, 0.2, i).map((q) => q.translate(x + side, 1.22, z - 0.06)));
      else p.push(pc(cyl(0.075, 0.085, 0.22, 10), apag ? "#2c3034" : "#ffcf78", [side, 1.37, -0.06], { tex: 0, top: apag ? "#4a5054" : "#fff0c0", vary: 0 }));
      if (!apag) c.luz(x + side, 1.4, z + 0.2, amb ? 6.2 : 6.4);
      return p;
    }
    case "beliche": {
      const p: Geo[] = [], um = v === "uma";
      for (const s of [-1, 1]) for (const d of [-1, 1]) p.push(pau([s * 0.42, um ? 0.4 : 0.85, d * 0.72 + 0.35], um ? 0.8 : 1.75, 0.05));
      for (const y of um ? [0.42] : [0.36, 1.18]) {
        p.push(viga(0.86, 0.07, 1.5, [0, y, 0.35]), pc(box(0.78, 0.12, 1.4, 0.04), um ? "#8a3a34" : "#7a7258", [0, y + 0.09, 0.35], { surf: SURF.pano, top: um ? "#a84e44" : "#a09878", r: [0, 0, um ? 0 : (r() - 0.5) * 0.08] }), smooth(ball(0.2), "#d8ccb0", [0, y + 0.18, -0.18], [1.4, 0.45, 0.8], "#efe6d2", DETAIL.cloth));
        if (!um && r() < 0.7) p.push(pc(box(0.5, 0.06, 0.6, 0.02), ["#8a3a2e", "#4a5a6a", "#6a6a3a"][i % 3], [0.1, y + 0.17, 0.75], { surf: SURF.pano, r: [0, 0.3, 0] }));
      }
      return p;
    }
    case "mesa-cartas": {
      const p = [smooth(cyl(0.62, 0.62, 0.07, 18), C.plank, [0, 0.72, 0], 1, C.plankT, DETAIL.wood), smooth(cyl(0.12, 0.16, 0.7, 10), MD, [0, 0.36, 0], 1, MT, DETAIL.wood)];
      for (let k = 0; k < 4; k++) p.push(smooth(cyl(0.2, 0.22, 0.4, 10), "#6a4a30", [Math.cos(k * 1.57 + 0.6) * 1.0, 0.2, Math.sin(k * 1.57 + 0.6) * 0.95], 1, "#94703f", DETAIL.wood));
      for (let k = 0; k < 9; k++) p.push(pc(box(0.1, 0.012, 0.15, 0.002), k % 4 ? "#efe6d2" : "#a83a2e", [(r() - 0.5) * 0.8, 0.765, (r() - 0.5) * 0.8], { r: [0, r() * 6, 0], tex: 0 }));
      for (let k = 0; k < 7; k++) p.push(lat(cyl(0.035, 0.035, 0.02 + r() * 0.05, 9), [(r() - 0.5) * 0.4, 0.78, (r() - 0.5) * 0.4]));
      p.push(smooth(cyl(0.07, 0.06, 0.17, 9), "#6d6f7c", [0.36, 0.84, -0.1], 1, "#9a9cab", DETAIL.metal), smooth(lathe([[0.001, 0], [0.09, 0], [0.1, 0.16], [0.035, 0.24], [0.04, 0.32], [0.001, 0.32]]), "#3a5a3a", [-0.32, 0.75, -0.24], 1, "#6a8a5a", DETAIL.none));
      return p;
    }
    case "mesa-longa": {
      // quatorze lugares: tigela, colher e o banco no lugar
      const p = [viga(6.6, 0.09, 0.95, [0, 0.76, 0], [0, 0, 0], C.plank, C.plankT, 3), ...[-2.6, 0, 2.6].flatMap((d) => [viga(0.12, 0.72, 0.8, [d, 0.37, 0])]), ...[-1, 1].flatMap((s) => [viga(6.4, 0.08, 0.32, [0, 0.42, s * 0.86]), ...[-2.6, 2.6].map((d) => viga(0.1, 0.4, 0.28, [d, 0.2, s * 0.86]))])];
      for (let k = 0; k < 14; k++) {
        const X = -2.85 + (k % 7) * 0.95, Z = k < 7 ? -0.28 : 0.28;
        p.push(smooth(lathe([[0.001, 0], [0.07, 0], [0.13, 0.08], [0.115, 0.08], [0.06, 0.025], [0.001, 0.025]], 14), "#8a7a62", [X, 0.8, Z], 1, "#b8a888", DETAIL.wood), pc(box(0.025, 0.012, 0.16, 0.004), "#6d6f7c", [X + 0.18, 0.81, Z], { r: [0, (r() - 0.5) * 0.4, 0], tex: 0 }));
      }
      for (const d of [-1.6, 1.4]) p.push(pc(cyl(0.045, 0.055, 0.07, 9), "#cfc3a2", [d, 0.83, 0.02], { tex: 0, top: "#efe6ca" }));
      return p;
    }
    case "escrivaninha": {
      const p = [viga(1.5, 0.08, 0.75, [0, 0.76, 0]), viga(0.4, 0.7, 0.68, [-0.5, 0.36, 0]), viga(0.08, 0.7, 0.68, [0.68, 0.36, 0]), pc(box(0.42, 0.05, 0.32, 0.01), "#5a2e24", [0.05, 0.82, 0.06], { surf: SURF.couro, r: [0, 0.12, 0] }), pc(box(0.39, 0.045, 0.29, 0.005), "#e8dcc0", [0.05, 0.85, 0.06], { tex: 0, top: "#f6eed8", r: [0, 0.12, 0] }), pc(cyl(0.035, 0.05, 0.09, 8), "#22242c", [0.42, 0.84, -0.12], { tex: 0 }), pc(cyl(0.004, 0.012, 0.3, 4), "#f0ece0", [0.45, 0.98, -0.12], { r: [0.2, 0, -0.35], tex: 0 })];
      p.push(viga(0.5, 0.07, 0.46, [0.1, 0.46, 0.85]), ...[-0.2, 0.2].flatMap((a) => [0.67, 1.03].map((b) => pau([0.1 + a, 0.23, b], 0.46, 0.03))), viga(0.5, 0.55, 0.05, [0.1, 0.78, 1.08]));
      return p;
    }
    case "braseiro": c.chama(x, 0.62, z, 4.2, 0.8); return [...[0, 1, 2].map((k) => ferro(cyl(0.022, 0.03, 0.62, 6), [Math.cos(k * 2.09) * 0.24, 0.3, Math.sin(k * 2.09) * 0.24], [Math.sin(k * 2.09) * 0.2, 0, -Math.cos(k * 2.09) * 0.2])), smooth(lathe([[0.001, 0.02], [0.2, 0.04], [0.36, 0.2], [0.33, 0.2], [0.18, 0.08], [0.001, 0.08]], 16), FE, [0, 0.44, 0], 1, FT, DETAIL.metal), ...Array.from({ length: 6 }, (_, k) => pc(new THREE.IcosahedronGeometry(0.08, 0), k % 2 ? "#ff7a2a" : "#3a2420", [Math.cos(k * 1.05) * 0.15, 0.58, Math.sin(k * 1.05) * 0.15], { tex: 0 }))];
    case "varal": return [pau([-1.5, 1, 0], 2, 0.05), pau([1.5, 1, 0], 2, 0.05), pau([0, 1.85, 0], 3, 0.012, [0, 0, Math.PI / 2], "#b89a68", "#d8c090"), ...["#8a3a2e", "#c8b898", "#4a5a4a", "#7a6a48"].map((k, q) => pc(box(0.5, 0.62, 0.03, 0.01), k, [-1.05 + q * 0.7, 1.52 + (q % 2) * 0.03, 0], { surf: SURF.pano, top: k, r: [0.05, 0, (q - 1.5) * 0.03] }))];
    case "caixas": return [...caixas(i * 3 + 7), ...(n > 3 ? mv(caixas(i * 3 + 21), 0.1, 1.05, 1.4) : n < 3 ? [] : mv(caixas(i + 50), 0.2, 0.95, 2.6).slice(0, 2))];
    case "polvora": {
      const p: Geo[] = [];
      for (let k = 0; k < n; k++) {
        const X = ((k % 2) - 0.5) * 0.8, Z = Math.floor(k / 2) * 0.75, a = k === 4 ? 0.62 : 0;
        p.push(placed(barrelGeo(k + i), [a ? 0 : X, a, a ? 0.35 : Z], 1, k));
        if (v !== "agua") p.push(pc(box(0.3, 0.16, 0.02, 0.01), "#a83224", [a ? 0 : X, a + 0.36, (a ? 0.35 : Z) + 0.31], { tex: 0, top: "#c8503a" }), pau([a ? 0 : X + 0.05, a + 0.8, a ? 0.35 : Z], 0.2, 0.012, [0.3, 0, 0.4], "#d8ccb0", "#efe6d2"));
      }
      return p;
    }
    case "sacos": return [sack("#c8b48a", [0, 0, 0]), sack("#b8a478", [0.5, 0, 0.12]), sack("#d8c49a", [0.24, 0.42, 0.04], 0.9), sack("#a8946a", [-0.45, 0, 0.18])];
    case "rolos": return ["#8a3a5a", "#3a6a8a", "#b08a3a", "#5a7a4a", "#7a4a8a"].map((k, q) => smooth(cyl(0.16, 0.16, 1.3, 12), k, [0, 0.17 + Math.floor(q / 3) * 0.29, (q % 3) * 0.34 - 0.34 + Math.floor(q / 3) * 0.17], 1, "#e8d8b8", DETAIL.cloth, [0, 0, Math.PI / 2]));
    case "bau": return bau(0, 0, 0, r() < 0.4);
    case "rack": return rack();
    case "monte": {
      const p: Geo[] = [], [a, b] = v === "ambar" ? ["#6b5236", "#a88450"] : v === "ferro" ? ["#5d4236", "#a4705a"] : ["#6b645c", "#a39a8e"];
      for (let k = 0; k < 24; k++) { const q = Math.sqrt(r()) * n, t = r() * 6.28; p.push(placed(boulder(850 + (k % 9), 1, a, b, null), [Math.cos(t) * q, (1 - q / n) * n * 0.62 + 0.05, Math.sin(t) * q * 0.75], 0.16 + r() * 0.17, r() * 6)); }
      if (v === "ambar") c.brilho.push(...gomos(x + 0.2, z + 0.2, 0.35, i));
      return p;
    }
    case "calha": {
      // mesa inclinada com ripas: o minério descia e se separava
      const p = [viga(1.2, 0.08, 3.4, [0, 0.85, 0], [0.16, 0, 0], C.plank, C.plankT), ...[-1, 1].map((s) => viga(0.09, 0.26, 3.4, [s * 0.6, 0.96, 0], [0.16, 0, 0]))];
      for (let k = 0; k < 6; k++) p.push(viga(1.1, 0.07, 0.06, [0, 0.93 - (k - 2.5) * 0.09, (k - 2.5) * 0.56], [0.16, 0, 0]));
      for (const s of [-1, 1]) p.push(pau([s * 0.5, 0.55, -1.4], 1.15, 0.07), pau([s * 0.5, 0.3, 1.4], 0.62, 0.07));
      for (let k = 0; k < 9; k++) p.push(placed(boulder(870 + k, 1, "#5d4236", "#a4705a", null), [(r() - 0.5) * 0.9, 0.98 - (k / 9 - 0.5) * 0.5, (k / 9 - 0.5) * 3], 0.09 + r() * 0.06, r() * 6));
      return p;
    }
    case "guincho": return guincho(v, c, x, z);
    case "lacre": {
      // o lacre das famílias, arrombado: batente, tábuas partidas no chão, corrente e as cruzes
      const p: Geo[] = [];
      for (const [a, b, t, l] of [[-1.7, 0.9, 0.5, 1.5], [1.6, 1.2, -0.7, 1.7], [-1.2, 1.7, 1.9, 1.2], [2.1, 0.5, 1.2, 1.1], [0.7, 2, 0.2, 1.3]] as const) p.push(viga(l, 0.08, 0.26, [a, 0.06, b], [0, t, 0.04], "#6b5238", "#93754f", l * 10));
      for (let k = 0; k < 8; k++) p.push(ferro(new THREE.TorusGeometry(0.07, 0.02, 5, 8), [-1.25 + k * 0.1, 0.04, 1.15 + Math.sin(k) * 0.07], [k % 2 ? 1.57 : 0.25, 0, 0.7]));
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const X = s * (1.75 + k * 0.34), rz = k === 1 ? s * 0.35 : 0.05; p.push(viga(0.06, 0.44, 0.05, [X, 0.95 + (k % 2) * 0.35, -0.42], [0, 0, rz]), viga(0.26, 0.055, 0.05, [X, 1.03 + (k % 2) * 0.35, -0.41], [0, 0, rz])); }
      for (let k = 0; k < 9; k++) p.push(pc(new THREE.CircleGeometry(0.5 - k * 0.03, 10).rotateX(-Math.PI / 2), "#40322a", [(r() - 0.5) * 2.6, 0.016 + k * 0.001, 1 + (r() - 0.5) * 1.6], { tex: 0, vary: 0 }));
      return p;
    }
    case "entulho": {
      // a galeria entupida: `n` = +1 cai pro norte, −1 pro sul
      const p: Geo[] = [];
      for (let k = 0; k < 30; k++) { const t = r(), h = (1 - t) * 1.7; p.push(placed(boulder(900 + k, 2, "#665d53", "#9c9184", null), [(r() - 0.5) * 4, h * r() + 0.1, -n * t * 2.1 + n * 0.55], 0.3 + (1 - t) * 0.42 * (0.6 + r() * 0.6), r() * 6)); }
      p.push(pau([-0.9, 0.85, -n * 0.5], 2.7, 0.13, [n * 0.8, 0, 0.7], "#5e4632", "#8a6a48"), pau([1.1, 0.7, -n * 0.8], 2.3, 0.13, [n * 0.9, 0, -0.5], "#5e4632", "#8a6a48"), smooth(cyl(0.14, 0.15, 2.4, 9), "#5e4632", [0.2, 0.55, -n * 1.3], 1, "#8a6a48", DETAIL.bark, [0.2, 0.7, 1.3]));
      return p;
    }
    case "veio-ferro": return Array.from({ length: Math.round(n * 9) }, (_, k) => placed(boulder(930 + (k % 9), 2, "#5e3428", "#94573f", null), [((k + 0.5) / (n * 9) - 0.5) * n, 0.75 + Math.sin(k * 0.55 + i) * 0.42 + (r() - 0.5) * 0.3, -0.52], [0.2 + r() * 0.12, 0.15 + r() * 0.1, 0.13], r() * 6));
    case "veio-ambar":
      for (let k = 0; k < n * 4; k++) c.brilho.push(...gomos(0, 0, 0.2 + r() * 0.24, i * 10 + k).slice(0, 3).map((q) => q.applyMatrix4(new THREE.Matrix4().makeRotationX(0.9 + r() * 0.4).setPosition(x + (r() - 0.5) * n, 0.35 + r() * 1.1, z - 0.55))));
      for (let k = 0; k < n; k += 2.4) c.luz(x - n / 2 + k + 1, 0.9, z + 0.4, 3.8);
      return [];
    case "ambar": c.brilho.push(...gomos(x, z, n, i + 60)); c.luz(x, 0.6 * n, z, 2.4 + n * 1.5); return [0, 1, 2, 3].map((k) => placed(boulder(960 + k, 1, "#6d5a42", "#a08558", null), [Math.cos(k * 1.7) * 0.55 * n, 0.05, Math.sin(k * 1.7) * 0.5 * n], 0.2 * n + 0.08, k));
    case "bomba": {
      // roda de andar por dentro, caixa e a calha que levava a água embora
      const p: Geo[] = [], R = 1.25;
      for (const d of [-0.32, 0.32]) p.push(smooth(new THREE.TorusGeometry(R, 0.07, 7, 30), MD, [0, 1.42, d], 1, MT, DETAIL.wood));
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; p.push(viga(0.1, 0.06, 0.7, [Math.cos(a) * R, 1.42 + Math.sin(a) * R, 0], [0, 0, a])); }
      for (let k = 0; k < 4; k++) for (const d of [-0.32, 0.32]) p.push(viga(R * 2, 0.08, 0.07, [0, 1.42, d], [0, 0, (k * Math.PI) / 4 + 0.2]));
      p.push(smooth(cyl(0.09, 0.09, 1.5, 9), FE, [0, 1.42, 0], 1, FT, DETAIL.metal, [Math.PI / 2, 0, 0]));
      for (const d of [-0.62, 0.62]) for (const s of [-1, 1]) p.push(pau([s * 0.42, 0.72, d], 1.55, 0.08, [0, 0, s * 0.5]));
      p.push(viga(0.7, 0.9, 0.7, [2.1, 0.45, 0]), ferro(cyl(0.12, 0.12, 1.5, 10), [2.1, 1.2, 0]), viga(2.2, 0.08, 0.4, [3.4, 0.86, 0], [0, 0, -0.05]), ...[-1, 1].map((s) => viga(2.2, 0.2, 0.06, [3.4, 0.95, s * 0.2], [0, 0, -0.05])));
      return p;
    }
    case "riscos": {
      // contagem dos dias, de cinco em cinco
      const p: Geo[] = [], grupos = n > 1 ? 2 : 3;
      for (let g = 0; g < grupos; g++) for (let k = 0; k < (n > 1 && g === 1 ? 3 : 5); k++)
        p.push(k < 4 ? pc(box(0.035, 0.42, 0.03, 0.005), "#d8cdb8", [-0.8 + g * 0.68 + k * 0.1, 1.2 + (r() - 0.5) * 0.05, -0.28], { tex: 0, r: [-0.12, 0, (r() - 0.5) * 0.12] }) : pc(box(0.52, 0.035, 0.03, 0.005), "#d8cdb8", [-0.65 + g * 0.68, 1.2, -0.27], { tex: 0, r: [-0.12, 0, 0.5] }));
      return p;
    }
    case "capacete": return capacete(i);
    case "ninho-corvo": {
      // galho e escora por fora; por dentro, o que brilha: plaquinha, colher, fivela, moeda
      const p: Geo[] = [];
      for (let k = 0; k < 90; k++) { const a = r() * 6.283, R = 1.35 + r() * 0.55; p.push(pau([Math.cos(a) * R, 0.1 + r() * 0.5, Math.sin(a) * R * 0.8], 1 + r() * 0.7, 0.02 + r() * 0.03, [(r() - 0.5) * 0.5, -a + (r() - 0.5) * 0.7, Math.PI / 2 + (r() - 0.5) * 0.5], "#4a3a2a", "#7a6044")); }
      p.push(smooth(cyl(1.4, 1.2, 0.18, 16), "#3a3028", [0, 0.1, 0], [1, 1, 0.8], "#5a4a3a", DETAIL.cloth));
      for (let k = 0; k < 14; k++) { const a = k * 0.449, R = 0.35 + (k % 3) * 0.28; p.push(...mv([lat(box(0.13, 0.02, 0.17, 0.008), [0, 0, 0])], Math.cos(a) * R, Math.sin(a) * R * 0.8, k, 0.23, 0.1 * (k % 3), 0.1)); }
      for (let k = 0; k < 40; k++) { const a = r() * 6.28, R = Math.sqrt(r()) * 1.15; p.push(k % 4 ? lat(cyl(0.05, 0.05, 0.02, 9), [Math.cos(a) * R, 0.21 + r() * 0.05, Math.sin(a) * R * 0.8], [(r() - 0.5) * 0.6, 0, 0]) : pc(box(0.03, 0.02, 0.2, 0.005), "#b8bcc8", [Math.cos(a) * R, 0.24, Math.sin(a) * R * 0.8], { r: [0, r() * 6, 0], tex: 0, top: "#e8ecf4" })); }
      p.push(...mv(gaiola("aberta"), 0.7, -0.5, 1, 0.3, 0.3, 0.9), ...mv(capacete(3), -0.8, -0.35, 1, 0.24));
      return p;
    }
    case "lasca":
      // pedra escura, partida, dentro de um âmbar maior que gente
      for (let k = 0; k < 3; k++) c.escuro.push(new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + (k - 1) * 0.42, 1.6 - Math.abs(k - 1) * 0.5, z + 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, k, (k - 1) * -0.3)), new THREE.Vector3(0.34, 1.6 - Math.abs(k - 1) * 0.55, 0.3))));
      c.brilho.push(...gomos(x - 1.1, z, 1.2, 71), ...gomos(x + 1.1, z, 1.3, 72), ...gomos(x - 0.4, z + 0.5, 0.5, 73), ...gomos(x + 0.5, z + 0.45, 0.45, 74));
      c.luz(x, 1.2, z + 0.6, 6);
      return [];
    case "penas": return Array.from({ length: 9 }, () => pc(box(0.05, 0.012, 0.3, 0.004), "#1c1a26", [(r() - 0.5) * 1.8, 0.03, (r() - 0.5) * 1.5], { r: [0, r() * 6.28, (r() - 0.5) * 0.2], tex: 0, top: "#38344a" }));
    case "carrinho": return carrinho();
    case "boca": {
      // a boca da mina vista de dentro: última escora, soleira e o claro do dia entrando
      c.claro(x, z - 0.4, 4.2, 8.6);
      c.luz(x, 1.2, z - 0.4, 7.5), c.luz(x, 1, z - 4, 4.5);
      return mv(escora(4, false), 0, -0.6);
    }
    default: return doAqueduto(o, c, r, i) ?? doPatio(o, c, r, i) ?? doTerreno(o, c, r, i) ?? doPedreira(o, c, r, i) ?? doForte(o, c, r, i) ?? doPocos(o, c, r, i) ?? doCastelo(o, c, r, i) ?? doCasulos(o, c, r, i) ?? doSerraria(o, c, r, i) ?? doMoinho(o, c, r, i) ?? doEsconderijo(o, c, r, i) ?? doCripta(o, c, r, i) ?? doFortim(o, c, r, i) ?? doCeleiro(o, c, r, i);
  }
}

export function montaMina(f: Floor, c: CenaMina) {
  // trilhos: dormente a cada passo, dois ferros por cima, sem quina nas curvas
  for (const t of f.trilhos ?? []) {
    let l = t;
    for (let k = 0; k < 2; k++) l = l.flatMap((p, i) => (i === 0 ? [p] : i === l.length - 1 ? [[(l[i - 1][0] + p[0] * 3) / 4, (l[i - 1][1] + p[1] * 3) / 4] as [number, number], p] : [[(l[i - 1][0] + p[0] * 3) / 4, (l[i - 1][1] + p[1] * 3) / 4] as [number, number], [(l[i + 1][0] + p[0] * 3) / 4, (l[i + 1][1] + p[1] * 3) / 4] as [number, number]]));
    let sobra = 0;
    for (let i = 0; i + 1 < l.length; i++) {
      const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
      if (L < 0.02) continue;
      for (const s of [-0.36, 0.36]) c.parts.push(...mv([pc(box(0.06, 0.08, L + 0.05, 0.01), "#6a5a52", [s, 0.1, 0], { surf: SURF.ferro, top: "#a8a0a0" })], (ax + bx) / 2, (az + bz) / 2, ry));
      let d = sobra;
      for (; d < L; d += 0.62) c.parts.push(...mv([viga(1.05, 0.07, 0.2, [0, 0.035, 0], [0, 0, 0], "#4e3a2a", "#6e563e", Math.round(d * 10) + i)], ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L, ry));
      sobra = d - L;
    }
  }
  (f.obras ?? []).forEach((o, i) => c.parts.push(...mv(uma(o, c, i), o.x, o.z, o.ry ?? 0)));
}
