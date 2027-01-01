import { noPasso } from "../sim/data/passo";
import * as THREE from "three";
import type { Ponto } from "../sim/coleta";
import { CAVERNA_X } from "../sim/data/faixas";
import { NIVEL, naBrejo } from "../sim/data/brejo";
import type { OficioId } from "../sim/data/oficios";
import { terrainH } from "../sim/terrain";
import type { Grau } from "../sim/types";
import { SOLTA } from "./clips";
import { DETAIL } from "./detail";
import { CELL, boulder, floraAtlas, oak, pine, placed, standing } from "./flora";
import { pc } from "./kit";
import { animeMaterial } from "./materials";
import { box, merge, rng } from "./props";
import { SURF } from "./surface";
import type { VFX } from "./vfx";
import { smooth } from "./village";

// DESENHO DA COLETA: o que nasce no mundo (veio, árvore marcada, erva) e a ferramenta na mão. As regras estão em sim/coleta.ts.
// Cada recurso se reconhece de longe: o veio tem o metal à mostra, a árvore boa tem uma fita vermelha, a erva tem flor da cor dela.
type Geo = THREE.BufferGeometry;
const cyl = (a: number, b: number, h: number, s = 9) => new THREE.CylinderGeometry(a, b, h, s, 1);
const ico = (r: number, d = 0) => new THREE.IcosahedronGeometry(r, d);
// peça de quina viva (a `box` não tem normal própria: quem calcula é a `pc`)
const bloco = (g: Geo, cor: string, p: [number, number, number], s: number, topo: string, _t: number, r: [number, number, number] = [0, 0, 0]) => pc(g, cor, p, { tex: 0, top: topo, s: [s, s, s], r });
const METAL: Record<Grau, [string, string]> = { cru: ["#1f7a68", "#7fe0b8"], baixo: ["#a4502c", "#e89458"], medio: ["#8098b4", "#e2f0fc"], frio: ["#2a86b8", "#b8f4ff"], alto: ["#3a4358", "#8a9ac0"], topo: ["#8a3ad0", "#ffd0ff"] };

// ------------------------------------------------------------------ pontos
function veio(t: Grau, seed: number): Geo {
  const r = rng(seed * 17 + 3), [a, b] = METAL[t], p: Geo[] = [], [pe, pt] = t === "cru" ? ["#6a5a4c", "#a89480"] : t === "baixo" ? ["#4e5662", "#8f98a6"] : t === "topo" ? ["#2a2438", "#5a4e78"] : ["#4a4a58", "#8a8a9c"];
  // três pedras encostadas, mais frias que as do cenário
  for (const [i, [x, y, z, s]] of ([[0, 0.52, -0.1, 0.74], [0.5, 0.28, 0.14, 0.44], [-0.5, 0.32, 0.08, 0.48]] as [number, number, number, number][]).entries()) p.push(placed(boulder(seed * 7 + i, 2, pe, pt, null, 1.12), [x, y, z], s, r() * 6));
  // o metal corre em faixas tortas pela face que a câmera vê: cada lasca pousa onde o olhar toca a pedra
  const pedra = new THREE.Mesh(merge(p.map((g) => g.clone())), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), raio = new THREE.Raycaster(), olho = new THREE.Vector3(0, 0.84, 0.545), cima = new THREE.Vector3(0, 0.545, -0.84);
  const lasca = (u: number, v: number, s: number, giro: number) => {
    raio.set(new THREE.Vector3(u, 0.45, 0).addScaledVector(cima, v).addScaledVector(olho, 4), olho.clone().negate());
    const h = raio.intersectObject(pedra)[0];
    if (h && h.point.y > 0.12) p.push(pc(ico(s), a, h.point.toArray() as [number, number, number], { tex: 0, top: b, s: [1.5, 0.9, 0.9], r: [r(), r() * 3, giro], seed: p.length }));
  };
  for (const [u0, v0] of [[-0.42, 0.3], [-0.05, 0.42]]) for (let i = 0; i < 5; i++) lasca(u0 + i * 0.13 + (r() - 0.5) * 0.05, v0 - i * 0.14 + (r() - 0.5) * 0.05, 0.075 + r() * 0.04, -0.85);
  lasca(0.5, 0.02, 0.07, 0.4), lasca(-0.55, 0, 0.065, 0.2);
  for (let i = 0; i < 4; i++) p.push(pc(ico(0.05 + r() * 0.03), i === 1 ? a : pe, [-0.45 + i * 0.3, 0.04, 0.58 + r() * 0.12], { tex: 0, top: i === 1 ? b : pt }));
  return merge(p);
}
// casca (sombra e luz) e o pano amarrado: é por eles que se sabe de longe que madeira é
const MADEIRA: Record<Grau, [string, string, string, string]> = { cru: ["#c8c0b0", "#f4f0e4", "#3a8a4a", "#7ad08a"], baixo: ["#9a6c46", "#c4946a", "#c22a34", "#f0626a"], medio: ["#7a5a40", "#a8805c", "#c22a34", "#f0626a"], frio: ["#4a2c24", "#7a4a3a", "#2a6ac0", "#7ab0f0"], alto: ["#8a8478", "#c0b8a8", "#7a3ac0", "#c08af0"], topo: ["#2c2420", "#5a4438", "#d8a020", "#ffe07a"] };
function arvore(t: Grau, seed: number, serra = false): [Geo, Geo] {
  const pinho = t === "baixo" || serra, [cs, ct, pano, panoT] = MADEIRA[t], q = pinho ? pine(seed, serra ? "pinhoNeve" : undefined) : oak(seed, "deep"), p: Geo[] = [], y = pinho ? 1.05 : 0.95, R = pinho ? 0.175 : 0.235;
  // árvore de corte: alta, de tronco limpo e copa pequena. Assim a câmera vê o pano que alguém amarrou nela
  if (pinho) q.leaves.scale(0.62, 0.7, 0.62).translate(0, 2.5, 0), p.push(pc(cyl(0.1, 0.2, 3.7, 11), cs, [0, 1.8, 0], { surf: SURF.casca, top: ct }));
  else {
    // o pé alargado do carvalho some dentro do tronco novo
    const w = q.wood!.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < w.count; i++) if (w.getY(i) < 0.7) w.setX(i, w.getX(i) * 0.35), w.setZ(i, w.getZ(i) * 0.35);
    q.leaves.scale(0.72, 0.95, 0.72).translate(0, 1.95, 0), p.push(q.wood!.scale(0.72, 0.95, 0.72).translate(0, 1.9, 0), pc(cyl(0.17, 0.27, 3.3, 12), cs, [0, 1.6, 0], { surf: SURF.casca, top: ct }));
  }
  p.push(smooth(cyl(R, R + 0.015, 0.22, 14), pano, [0, y, 0], 1, panoT, DETAIL.none), smooth(ico(0.085, 1), pano, [0.03, y, R + 0.03], 1, panoT, DETAIL.none), bloco(box(0.12, 0.5, 0.03), pano, [0.12, y - 0.28, R + 0.09], 1, panoT, 0, [0.16, 0, 0.24]), bloco(box(0.11, 0.4, 0.03), "#a8222c", [-0.08, y - 0.22, R + 0.08], 1, "#d8444e", 0, [0.16, 0, -0.26]));
  return [merge(p), q.leaves];
}
function toco(t: Grau): Geo {
  const a = MADEIRA[t][0], b = t === "cru" ? "#fff0d0" : t === "topo" ? "#c87a3a" : t === "frio" ? "#a86a4a" : "#e8c48a";
  return merge([pc(cyl(0.2, 0.27, 0.34, 11), a, [0, 0.16, 0], { surf: SURF.casca, top: a }), smooth(cyl(0.185, 0.185, 0.03, 14), b, [0, 0.335, 0], 1, b, DETAIL.none), smooth(cyl(0.09, 0.09, 0.03, 12), a, [0, 0.342, 0], 1, a, DETAIL.none)]);
}
const ERVA: Record<Grau, [string, string, string, string]> = { cru: ["#6a9a3a", "#cfe88a", "#ffd84a", "#fff4b0"], baixo: ["#4f8a3c", "#a8d068", "#e8dcf4", "#ffffff"], medio: ["#1f5a58", "#5ab09a", "#f0982a", "#ffe49a"], frio: ["#2c4a34", "#6a9a6a", "#e84a7a", "#ffb0c8"], alto: ["#4a8a9a", "#c8f0f8", "#8ac8ff", "#f0ffff"], topo: ["#4a2a6a", "#a07ad0", "#ffd84a", "#fffbe0"] };
function erva(t: Grau, seed: number): [Geo, Geo] {
  const r = rng(seed * 29 + 1), p: Geo[] = [], b = t === "baixo" || t === "cru" || t === "alto";
  const [folha, folhaT, flor, florT] = ERVA[t];
  // roseta de folha larga e hastes com a flor da espécie
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + r() * 0.3, L = 0.34 + (i % 3) * 0.05;
    p.push(smooth(new THREE.SphereGeometry(1, 9, 6), folha, [Math.sin(a) * L * 0.72, 0.13 + (i % 2) * 0.05, Math.cos(a) * L * 0.72], [0.115, 0.03, L * 0.62], folhaT, DETAIL.none, [-0.42, a, 0]));
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + r(), d = i ? 0.16 : 0, h = 0.42 + r() * 0.2, x = Math.sin(a) * d, z = Math.cos(a) * d;
    p.push(smooth(cyl(0.014, 0.02, h, 5), folha, [x, h / 2, z], 1, folhaT, DETAIL.none));
    if (b) for (let k = 0; k < 5; k++) p.push(smooth(ico(0.06, 1), flor, [x + Math.sin(k * 1.257) * 0.07, h + 0.01, z + Math.cos(k * 1.257) * 0.07], [1, 0.5, 1], florT, DETAIL.none));
    else p.push(smooth(ico(0.085, 1), flor, [x, h - 0.02, z], [0.85, 1.25, 0.85], florT, DETAIL.none), smooth(new THREE.ConeGeometry(0.075, 0.07, 8), folha, [x, h + 0.09, z], 1, folhaT, DETAIL.none));
    if (b) p.push(smooth(ico(0.035, 1), "#c86a9a", [x, h + 0.035, z], 1, "#f0a8c8", DETAIL.none));
  }
  return [merge(p), standing(CELL.grass, 0.8, 0.42, 2, b ? "#5f9040" : "#2a5a4c", b ? "#b4d070" : "#5a9a84", seed)];
}

const PEIXE: Record<Grau, [string, string]> = { cru: ["#8a9a6a", "#eef4d8"], baixo: ["#6f8f9c", "#e4f2f2"], medio: ["#c87a1a", "#ffe08a"], frio: ["#6a6a7a", "#d8d8e4"], alto: ["#2f4a7a", "#a8c0e8"], topo: ["#8a6a1a", "#ffe49a"] };
const LOMBO: Record<Grau, [string, string]> = { cru: ["#3a4a2a", "#6a7a4a"], baixo: ["#22424e", "#467684"], medio: ["#6a3e0a", "#c08426"], frio: ["#2a2a38", "#5a5a6a"], alto: ["#14213c", "#2c4470"], topo: ["#3a2a08", "#8a6a20"] };
// peixe nadando pra +Z, comprimento 1
function peixeGeo(t: Grau, fora = false): Geo {
  // na água só se vê o lombo, escuro; fora dela, a barriga brilha
  const [a, b] = fora ? PEIXE[t] : LOMBO[t];
  return merge([
    smooth(new THREE.SphereGeometry(0.5, 12, 8), a, [0, 0, 0.08], [0.3, 0.42, 0.86], b, DETAIL.none), smooth(new THREE.ConeGeometry(0.2, 0.34, 6), a, [0, 0, -0.46], [0.3, 1, 1.25], b, DETAIL.none, [Math.PI / 2, 0, 0]),
    smooth(new THREE.ConeGeometry(0.13, 0.26, 5), a, [0, 0.24, 0], [0.25, 1, 1.5], b, DETAIL.none, [-0.5, 0, 0]), smooth(ico(0.05, 1), "#14181c", [0.12, 0.07, 0.36], 1, "#14181c", DETAIL.none), smooth(ico(0.05, 1), "#14181c", [-0.12, 0.07, 0.36], 1, "#14181c", DETAIL.none),
  ]);
}
export type FasePesca = "lanca" | "espera" | "puxa";
export const VOO_BOIA = 0.44;
export const PONTA_VARA = 1.72; // de onde sai a linha

function conchaGeo(t: Grau): Geo {
  const [a, b] = ({ cru: ["#b0a890", "#fffbe8"], baixo: ["#c89078", "#fbe6d8"], medio: ["#3a68b8", "#a8d0ff"], frio: ["#2a8a5a", "#a8f0c0"], alto: ["#2a2a34", "#8a8aa0"], topo: ["#c08a1a", "#ffe89a"] } as Record<Grau, [string, string]>)[t];
  return merge([-2, -1, 0, 1, 2].map((i) => smooth(new THREE.SphereGeometry(1, 8, 6), i % 2 ? a : b, [Math.sin(i * 0.38) * 0.1, 0, -Math.cos(i * 0.38) * 0.1], [0.035, 0.028, 0.11], b, DETAIL.none, [0, -i * 0.38, 0])));
}

// ------------------------------------------------------------------ ferramentas: cabo em +Z, corte em +X (como as armas)
// chapa recortada: contorno no plano (x, z) da ferramenta, com a grossura em y
const chapa = (l: [number, number][], esp: number, cor: string, topo: string) => bloco(new THREE.ExtrudeGeometry(new THREE.Shape(l.map(([x, z]) => new THREE.Vector2(x, z))), { depth: esp, bevelEnabled: false }).translate(0, 0, -esp / 2).rotateX(Math.PI / 2), cor, [0, 0, 0], 1, topo, 0);
const FERRO: [string, string][] = [["#8a5a34", "#d89a62"], ["#5a5c66", "#a4a8b4"], ["#8a98ac", "#eef6ff"], ["#2a7ca8", "#b0ecff"], ["#2e3648", "#8494b8"], ["#7a34b8", "#f0c0ff"]];
export function ferramentaGeo(of: OficioId, n: number): Geo {
  const [a, b] = FERRO[Math.max(0, n - 1)], p: Geo[] = [], cabo = n > 1 ? "#5a3a26" : "#8a6240", ct = n > 1 ? "#8a5c3c" : "#b88a5c";
  const ponta = (x: number, z: number, L: number, ang: number, r = 0.045) => smooth(new THREE.CylinderGeometry(0.008, r, L, 6), a, [x, 0, z], [1, 1, 0.8], b, DETAIL.none, [0, ang, -Math.PI / 2 * Math.sign(x)]);
  if (of === "couro") {
    // faca de esfolar: curta, de barriga redonda
    p.push(smooth(cyl(0.022, 0.026, 0.17, 8), cabo, [0, 0, 0.02], [1.25, 1, 0.8], ct, DETAIL.none, [Math.PI / 2, 0, 0]), bloco(box(0.09, 0.045, 0.025), a, [0.005, 0, 0.11], 1, b, 0));
    p.push(chapa([[-0.025, 0.11], [0.03, 0.11], [0.062, 0.2], [0.05, 0.29], [-0.012, 0.38], [-0.032, 0.27]], 0.016, a, b), chapa([[0.03, 0.12], [0.044, 0.12], [0.076, 0.2], [0.062, 0.295], [-0.012, 0.392], [0.046, 0.285], [0.058, 0.2]], 0.01, b, "#ffffff"));
    return merge(p).scale(1.6, 1.6, 1.6);
  }
  if (of === "pesca") {
    // vara comprida, que afina e verga um pouco pra baixo; a de prata tem anéis de metal
    const N = 7, y = (k: number) => -0.10 * (k / N) ** 2.2, z = (k: number) => -0.2 + (k / N) * 1.92;
    for (let k = 0; k < N; k++) { const dy = y(k + 1) - y(k), dz = z(k + 1) - z(k); p.push(smooth(cyl(0.021 - k * 0.0024, 0.0235 - k * 0.0024, Math.hypot(dy, dz) + 0.01, 7), k % 2 ? "#a87a44" : "#93683a", [0, (y(k) + y(k + 1)) / 2, (z(k) + z(k + 1)) / 2], 1, "#d8b070", DETAIL.none, [Math.PI / 2 - Math.atan2(dy, dz), 0, 0]), smooth(cyl(0.026 - k * 0.0022, 0.026 - k * 0.0022, 0.022, 7), n > 1 ? a : "#6a4426", [0, y(k + 1), z(k + 1)], 1, n > 1 ? b : "#8a5c3c", DETAIL.none, [Math.PI / 2, 0, 0])); }
    p.push(smooth(cyl(0.031, 0.031, 0.32, 9), "#8a5a34", [0, 0, 0], 1, "#c08a58", DETAIL.none, [Math.PI / 2, 0, 0]), smooth(cyl(0.045, 0.045, 0.05, 12), a, [0, -0.06, 0.24], 1, b, DETAIL.none, [0, 0, Math.PI / 2]), smooth(cyl(0.012, 0.012, 0.06, 6), a, [0.05, -0.06, 0.24], 1, b, DETAIL.none, [0, 0, Math.PI / 2]));
    return merge(p);
  }
  const L = of === "ervas" ? 0.34 : of === "lenhador" ? 0.72 : 0.84;
  p.push(smooth(cyl(0.024, 0.03, L, 8), cabo, [0, 0, L / 2 - 0.12], 1, ct, DETAIL.none, [Math.PI / 2, 0, 0]), smooth(cyl(0.034, 0.034, 0.05, 8), a, [0, 0, -0.1], 1, b, DETAIL.none, [Math.PI / 2, 0, 0]));
  if (of === "mineracao") p.push(bloco(box(0.13, 0.085, 0.11), a, [0, 0, 0.66], 1, b, DETAIL.none), ponta(0.2, 0.635, 0.3, 0.16), ponta(-0.2, 0.635, 0.3, -0.16));
  else if (of === "lenhador") {
    // lâmina que abre em leque, com o fio claro na beirada
    p.push(bloco(box(0.1, 0.075, 0.13), a, [0.0, 0, 0.53], 1, b, 0), chapa([[0.03, 0.47], [0.1, 0.455], [0.175, 0.39], [0.215, 0.45], [0.225, 0.53], [0.215, 0.61], [0.175, 0.67], [0.1, 0.605], [0.03, 0.59]], 0.036, a, b));
    p.push(chapa([[0.175, 0.385], [0.22, 0.445], [0.235, 0.53], [0.22, 0.615], [0.175, 0.675], [0.2, 0.53]], 0.02, b, "#ffffff"));
  } else {
    // meia-lua inteira: grossa no cabo, fina na ponta
    const fora: [number, number][] = [], dentro: [number, number][] = [];
    for (let i = 0; i <= 12; i++) {
      const g = Math.PI * (1.02 - (i / 12) * 1.12), w = 0.052 * (1 - i / 12) ** 0.7 + 0.004;
      fora.push([0.15 + Math.cos(g) * 0.165, 0.27 + Math.sin(g) * 0.165]), dentro.push([0.15 + Math.cos(g) * (0.165 - w), 0.27 + Math.sin(g) * (0.165 - w)]);
    }
    p.push(chapa([...fora, ...dentro.reverse()], 0.022, a, b));
  }
  const g = merge(p);
  return of === "ervas" ? g.scale(1.3, 1.3, 1.3) : g;
}

// ------------------------------------------------------------------ no mundo
interface Vista { p: Ponto; g: THREE.Group; abalo: number; some: number }
// altura da água: a do Vale fica rente ao chão, a da cisterna é um tanque, a do Brejo tem fundo de verdade.
// Tudo que se desenha já soma o relevo
const nivelAgua = (x: number, z: number) => (x >= CAVERNA_X ? 0.12 : naBrejo(z) ? NIVEL - terrainH(x, z) : 0);
export class Coleta {
  private vistas = new Map<number, Vista>();
  private indo: Vista[] = [];
  private tocos: { m: THREE.Mesh; t: number }[] = [];
  private geos = new Map<string, Geo[]>();
  private mat = animeMaterial();
  private folha: THREE.MeshToonMaterial;
  private brilhoT = 0;
  constructor(private onde: THREE.Object3D, private vfx: VFX) {
    this.folha = animeMaterial({ vertexColors: true, leaf: true });
    this.folha.map = floraAtlas(), this.folha.alphaTest = 0.45, this.folha.alphaToCoverage = true;
  }
  private geo(p: Ponto): Geo[] {
    const v = p.seed % 2, serra = p.of === "lenhador" && noPasso(p.z), k = `${p.of}-${p.tier}-${v}${serra ? "-serra" : ""}`; // na serra de neve quem se corta é pinheiro
    let g = this.geos.get(k);
    if (!g) this.geos.set(k, (g = p.of === "mineracao" ? [veio(p.tier, v + 1)] : p.of === "lenhador" ? arvore(p.tier, v + 3, serra) : p.of === "pesca" ? [peixeGeo(p.tier), peixeGeo(p.tier, true)] : erva(p.tier, v + 1)));
    return g;
  }
  private malha(g: Geo, folha: boolean) {
    const m = new THREE.Mesh(g, folha ? this.folha : this.mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  update(dt: number, pontos: Ponto[], x: number, z: number, visto: (x: number, z: number) => boolean) {
    const vivos = new Set<number>();
    this.brilhoT -= dt;
    const brilha = this.brilhoT < 0 && !!(this.brilhoT = 0.12);
    for (const p of pontos) {
      if (Math.abs(p.x - x) > 26 || Math.abs(p.z - z) > 24) continue;
      vivos.add(p.id);
      let v = this.vistas.get(p.id);
      if (!v) {
        const g = new THREE.Group();
        // cardume: três peixes rondando, com o lombo de fora
        if (p.of === "pesca") for (let k = 0; k < 3; k++) { const m = this.malha(this.geo(p)[0], false); m.castShadow = false; m.scale.setScalar(({ cru: 0.4, baixo: 0.44, medio: 0.52, frio: 0.58, alto: 0.62, topo: 0.68 } as Record<Grau, number>)[p.tier]); g.add(m); }
        else this.geo(p).forEach((q, i) => g.add(this.malha(q, i > 0)));
        g.position.set(p.x, p.of === "pesca" ? nivelAgua(p.x, p.z) : 0, p.z);
        g.rotation.y = p.of === "ervas" ? p.seed : 0; // veio e fita olham pra câmera
        this.onde.add(g);
        this.vistas.set(p.id, (v = { p, g, abalo: 0, some: 0 }));
      }
      v.g.visible = visto(p.x, p.z);
      v.abalo = Math.max(0, v.abalo - dt * 3.2);
      const s = Math.sin(v.abalo * 26) * v.abalo * (p.of === "mineracao" ? 0.03 : 0.05);
      v.g.rotation.x = s, v.g.rotation.z = s * 0.6;
      if (p.of === "pesca") {
        v.g.rotation.set(0, 0, 0);
        const T = performance.now() / 1000 + p.seed;
        for (const [k, m] of v.g.children.entries()) {
          const a = T * (0.55 + k * 0.13) + k * 2.1, R = 0.34 + k * 0.1;
          m.position.set(Math.sin(a) * R, -0.075 + Math.sin(T * 1.7 + k * 2) * 0.035, Math.cos(a) * R);
          m.rotation.set(0, a + Math.PI / 2 + Math.sin(T * 7 + k) * 0.14, 0);
        }
        if (brilha && v.g.visible && Math.random() < 0.14) this.vfx.ring(new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.7, 0, p.z + (Math.random() - 0.5) * 0.6), 0.34 + Math.random() * 0.3, 0.9, "#dff4f8", 0.05, nivelAgua(p.x, p.z) + 0.02);
        continue;
      }
      // um brilho de vez em quando: de longe se sabe que ali tem coisa
      if (brilha && v.g.visible && Math.random() < 0.09) this.vfx.spark({ pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.7, p.of === "lenhador" ? 0.7 + Math.random() * 0.5 : 0.3 + Math.random() * 0.6, p.z + 0.4), vel: new THREE.Vector3(0, 0.35, 0), color: "#ffffff", color2: p.of === "ervas" ? "#c8ff9a" : "#ffe28a", life: 0.7, size: 3.2, drag: 1 });
    }
    for (const [id, v] of this.vistas) if (!vivos.has(id)) this.vistas.delete(id), v.some ? this.indo.push(v) : v.g.removeFromParent();
    // esgotou: a árvore tomba e deixa o toco; o veio esfarela; a erva murcha
    for (const v of [...this.indo]) {
      v.some += dt;
      const k = v.some / (v.p.of === "lenhador" ? 1.1 : 0.4);
      if (v.p.of === "lenhador") v.g.rotation.set(0, 0, -Math.min(1, k * k * 1.3) * 1.5, "ZYX"), v.g.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1);
      else v.g.scale.set(1 + k * 0.2, Math.max(0.01, 1 - k), 1 + k * 0.2);
      if (k >= 1) v.g.removeFromParent(), this.indo.splice(this.indo.indexOf(v), 1);
    }
    for (const q of [...this.tocos]) if ((q.t -= dt) < 0) q.m.removeFromParent(), this.tocos.splice(this.tocos.indexOf(q), 1);
  }
  // ---- pesca: a linha sai da ponta da vara e a boia fica na água
  private fio: THREE.Mesh | null = null;
  private boia: THREE.Mesh | null = null;
  private puxao = 0;
  private solta = 0; // -1: a boia balança na ponta · 1: voando
  private sai = new THREE.Vector3();
  private pego: { m: THREE.Mesh; s: number; pende: number } | null = null;
  // devolve true no instante em que a boia cai na água
  linha(ponta: THREE.Vector3 | null, p: Ponto | null, dt: number, fase: FasePesca = "espera", t = 0): boolean {
    let caiu = false;
    if (ponta && !this.fio) {
      this.fio = this.malha(pc(new THREE.BoxGeometry(0.009, 0.009, 1), "#f0ece0", [0, 0, 0.5], { tex: 0, top: "#ffffff" }), false);
      this.boia = this.malha(merge([smooth(ico(0.06, 2), "#d8382e", [0, 0.02, 0], 1, "#ff7a6a", DETAIL.none), smooth(ico(0.055, 2), "#f4f0e4", [0, -0.012, 0], 1, "#ffffff", DETAIL.none), smooth(cyl(0.008, 0.008, 0.09, 5), "#2a2420", [0, 0.09, 0], 1, "#4a4038", DETAIL.none)]), false);
      this.fio.castShadow = this.boia.castShadow = false;
      this.fio.frustumCulled = false;
      this.onde.add(this.fio, this.boia);
    }
    if (this.fio) this.fio.visible = this.boia!.visible = !!ponta;
    if (ponta && p) {
      this.puxao = Math.max(0, this.puxao - dt * 2.6);
      const y = nivelAgua(p.x, p.z) + 0.03 + Math.sin(performance.now() / 420) * 0.012 - Math.sin(this.puxao * Math.PI) * 0.09;
      const b = this.boia!.position, nagua = new THREE.Vector3(p.x, y, p.z), pende = ponta.clone().add(new THREE.Vector3(0, -0.5, 0));
      if (fase === "lanca" && t < SOLTA) b.lerp(pende, this.solta < 0 ? 1 - Math.exp(-14 * dt) : 1), (this.solta = -1); // pendurada, balançando atrás da ponta
      else if (fase === "lanca" && t < SOLTA + VOO_BOIA) {
        if (this.solta < 0) (this.solta = 1), this.sai.copy(b);
        const k = (t - SOLTA) / VOO_BOIA;
        b.lerpVectors(this.sai, nagua, k).y += Math.sin(k * Math.PI) * 0.75;
      } else if (fase === "puxa") b.lerp(pende, 1 - Math.exp(-7 * dt)), (this.solta = 0);
      else {
        if (fase === "lanca" && this.solta === 1) {
          caiu = true;
          this.solta = 0;
          this.vfx.ring(new THREE.Vector3(p.x, 0, p.z), 0.7, 0.6, "#ffffff", 0.06, nivelAgua(p.x, p.z) + 0.02);
          for (let i = 0; i < 8; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x, y + 0.05, p.z), vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 1.4), color: "#ffffff", color2: "#8ad0e8", life: 0.4, size: 3, drag: 1.5 });
        }
        b.copy(nagua);
      }
      this.fio!.position.copy(ponta);
      const f = b.clone().setY(b.y + 0.13);
      this.fio!.lookAt(f);
      this.fio!.scale.set(1, 1, Math.max(0.01, ponta.distanceTo(f)));
    } else this.solta = 0;
    // o que veio no anzol sobe pendurado na linha e vai pro saco
    const f = this.pego;
    if (f && fase === "puxa" && ponta && t < 0.98) {
      const b = this.boia!.position, k = Math.max(0, (t - 0.84) / 0.14);
      f.m.position.set(b.x, b.y - 0.1 - f.pende, b.z);
      f.m.rotation.set(-Math.PI / 2 + Math.sin(t * 9) * 0.25, 0, Math.sin(t * 30) * 0.35 * Math.max(0, 1 - t));
      f.m.scale.setScalar(f.s * (1 - k));
    } else if (f) f.m.removeFromParent(), (this.pego = null);
    return caiu;
  }
  // mordeu: a boia afunda aos solavancos
  morde() {
    if (this.puxao < 0.35) this.puxao = 1;
  }
  // fisgou: peixe, ou concha enroscada
  fisga(p: Ponto, id: string) {
    const y = nivelAgua(p.x, p.z), casca = /^(concha|perola)/.test(id), k = casca ? `concha-${p.tier}` : `pesca-${p.tier}-${p.seed % 2}`;
    if (casca && !this.geos.has(k)) this.geos.set(k, [conchaGeo(p.tier)]);
    const m = this.malha(casca ? this.geos.get(k)![0] : this.geos.get(k)?.[1] ?? this.geo(p)[1], false), t = casca ? 0.9 : ({ cru: 0.42, baixo: 0.46, medio: 0.56, frio: 0.62, alto: 0.66, topo: 0.72 } as Record<Grau, number>)[p.tier];
    this.pego?.m.removeFromParent();
    m.position.set(p.x, y - 0.2, p.z);
    this.onde.add(m);
    this.pego = { m, s: t, pende: casca ? 0.1 : t * 0.5 };
    this.vfx.ring(new THREE.Vector3(p.x, 0, p.z), 0.9, 0.6, "#ffffff", 0.1, y + 0.03);
    for (let i = 0; i < 14; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x, y + 0.1, p.z), vel: new THREE.Vector3((Math.random() - 0.5) * 2.2, 1.6 + Math.random() * 2, (Math.random() - 0.5) * 2.2), color: "#ffffff", color2: "#8ad0e8", life: 0.5, size: 3.6, drag: 1.5 });
  }
  // a ferramenta bateu
  bate(p: Ponto) {
    if (p.of === "pesca") {
      this.puxao = 1;
      return this.vfx.ring(new THREE.Vector3(p.x, 0, p.z), 0.5, 0.7, "#e8f8fc", 0.06, nivelAgua(p.x, p.z) + 0.02);
    }
    const v = this.vistas.get(p.id);
    if (v) v.abalo = 1;
    const cor = p.of === "mineracao" ? METAL[p.tier][1] : p.of === "lenhador" ? "#e8c48a" : p.of === "couro" ? "#d8a878" : "#a8d068", y = p.of === "mineracao" ? 0.6 : p.of === "lenhador" ? 0.55 : 0.25;
    for (let i = 0; i < 9; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.4, y, p.z + (Math.random() - 0.5) * 0.4), vel: new THREE.Vector3((Math.random() - 0.5) * 3, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 3), color: i % 3 ? cor : "#ffffff", color2: cor, life: 0.45, size: 3.4, drag: 2 });
  }
  acaba(p: Ponto) {
    const v = this.vistas.get(p.id);
    if (v) v.some = 0.001;
    if (p.of !== "lenhador") return;
    const m = this.malha(this.geos.get("toco-" + p.tier)?.[0] ?? (this.geos.set("toco-" + p.tier, [toco(p.tier)]), this.geos.get("toco-" + p.tier)![0]), false);
    m.position.set(p.x, 0, p.z);
    this.onde.add(m);
    this.tocos.push({ m, t: 40 });
  }
}
// quanto o cabo gira na mão: a picareta desce de ponta, a machadinha e a foice cortam de lado
export const GIRO: Partial<Record<OficioId, number>> = { mineracao: -Math.PI / 2, lenhador: 0, ervas: 0, couro: 0, pesca: 0 };
export const ALTURA: Partial<Record<OficioId, number>> = { mineracao: 1.4, lenhador: 3, ervas: 0.95, couro: 0.5, pesca: 0.5 };
