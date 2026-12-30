import { ruaLivre } from "./ruas";
import { valeMarcos } from "./vale-marcos";
import * as THREE from "three";
import { DETAIL } from "./detail";
import { LOOK } from "./materials";
import { C, arch, box as bevel, drum, lantern, pc, spire, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo, hayGeo, merge, mushroomGeo, piece, rng, woodpileGeo } from "./props";
import { CELL, boulder, ivyPatch, oak, placed, rosette, standing, tube } from "./flora";
import type { Torch } from "./world";
import { BRIDGE, CAMP, CIDADE_Z, FARM, FOUNTAIN, LANDMARKS, NOVOS, PIER, RECANTO, STONES, WALL_Z, onRoad, roadX } from "../sim/data/vale";

// Construções e marcos do vale: portão e feira de Tresvias (com a cidade aparecendo por cima da
// muralha), sítio, acampamento, Pedras Antigas, cabana do lago, cachoeira, carvalho ancião, torre
// em ruínas e as tocas. Só desenho e colisão — nenhuma regra de jogo.

type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;

export interface Site {
  g: THREE.Group;
  mat: THREE.Material; // peças com cor por vértice
  leaf: THREE.Material; // cartões de folha
  block(x: number, z: number, r: number): void;
  shade(x: number, z: number, r: number, k: number): void;
  bare(x: number, z: number, r: number): void;
  flame(p: V3, size: number, light: number): Torch; // chama com luz que tremula
  glow: { mesh: THREE.Mesh; base: number }[]; // runas que pulsam
  mist: V3[]; // pontos que soltam névoa (cachoeira)
  lamps: V3[]; // luzes da noite (janelas, lampiões)
  smokes: V3[]; // bocas de chaminé
}

// com o 4º número, a quina sai chanfrada (peça grande, que pega luz); sem ele, caixa simples (miudeza)
export const box = (w: number, h: number, d: number, b?: number) => (b === undefined ? new THREE.BoxGeometry(w, h, d) : bevel(w, h, d, b));
export const cyl = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
export const ball = (r: number) => new THREE.SphereGeometry(r, 9, 6);
export const W1 = "#8a6440", W2 = "#6a4a2e", W3 = "#4e3422", WT = "#a88456", IRON = "#4a4a54", STONE = "#857d74", STONE_T = "#a1988c";

// normais suaves pra peças redondas (frutas, potes, sacos)
export function smooth(src: Geo, color: string, p: V3, s: V3 | number = 1, top?: string, tex: number = DETAIL.none, r: V3 = [0, 0, 0]): Geo {
  const g = src.index ? src.toNonIndexed() : src;
  const nrm = g.attributes.normal.clone();
  const out = piece(g, color, { p, s, r, top, tex, vary: 0.02 });
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
  nrm.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m));
  out.setAttribute("normal", nrm);
  return out;
}
export const lathe = (pts: [number, number][], seg = 10) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
export const pot = (color: string, p: V3, s = 1) => smooth(lathe([[0.001, 0], [0.13, 0], [0.2, 0.12], [0.2, 0.24], [0.11, 0.36], [0.15, 0.42], [0.12, 0.41]]), color, p, s, undefined, DETAIL.plaster);
export const sack = (color: string, p: V3, s = 1) => smooth(lathe([[0.001, 0], [0.26, 0.02], [0.3, 0.2], [0.22, 0.42], [0.09, 0.5], [0.14, 0.6], [0.001, 0.56]]), color, p, s, undefined, DETAIL.cloth);

// normal em 1 byte e cor em 2: um mapa grande tem dois milhões de pontos de construção, e assim eles ocupam três quartos do espaço,
// na memória e na placa de vídeo
export function compacta(g: Geo): Geo {
  const n = g.attributes.normal as THREE.BufferAttribute | undefined, c = g.attributes.color as THREE.BufferAttribute | undefined;
  if (n?.array instanceof Float32Array && n.itemSize === 3) {
    const a = new Int8Array(n.count * 4);
    for (let i = 0; i < n.count; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, n.array[i * 3 + k])) * 127);
    g.setAttribute("normal", new THREE.BufferAttribute(a, 4, true));
  }
  if (c?.array instanceof Float32Array && c.itemSize === 3) {
    const a = new Uint16Array(c.count * 4);
    for (let i = 0; i < c.count; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.round(Math.max(0, Math.min(1, c.array[i * 3 + k])) * 65535); a[i * 4 + 3] = 65535; }
    g.setAttribute("color", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true)); // 3 de 4: com quatro o three trocaria de programa
  }
  return g;
}
export const add = (S: Site, parts: Geo[], x = 0, z = 0, ry = 0, mat = S.mat) => {
  S.g.updateWorldMatrix(true, false);
  const l = ruaLivre(parts, new THREE.Matrix4().makeRotationY(ry).setPosition(x, -0.05, z).premultiply(S.g.matrixWorld), mat === S.leaf), m = new THREE.Mesh(l.length ? compacta(merge(l)) : new THREE.BufferGeometry(), mat);
  m.position.set(x, -0.05, z);
  m.rotation.y = ry;
  if (!l.length) return m; // era só coisa solta no meio da rua
  m.castShadow = m.receiveShadow = true;
  S.g.add(m);
  return m;
};
// o mesmo lugar, com o zero noutro ponto do mapa: o que é desenhado em medidas locais (uma cidade inteira) cai no lugar certo
export function desloca(S: Site, dx: number, dz: number): Site {
  const g = new THREE.Group(), lista = (l: V3[]) => ({ push: (...q: V3[]) => l.push(...q.map(([x, y, z]): V3 => [x + dx, y, z + dz])) }) as V3[];
  g.position.set(dx, 0, dz);
  S.g.add(g);
  return {
    ...S, g,
    block: (x, z, r) => S.block(x + dx, z + dz, r), shade: (x, z, r, k) => S.shade(x + dx, z + dz, r, k), bare: (x, z, r) => S.bare(x + dx, z + dz, r),
    flame: ([x, y, z], q, l) => S.flame([x + dx, y, z + dz], q, l),
    mist: lista(S.mist), lamps: lista(S.lamps), smokes: lista(S.smokes),
  };
}
// ponto local → mundo (mesma rotação do `add`)
export const at = (x: number, z: number, ry: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];

// ------------------------------------------------------------------ miudezas de quintal (as casas em que se entra ficam em casas.ts)
// ------------------------------------------------------------------ Tresvias
const MURO = WALL_Z - CIDADE_Z; // a cidade é desenhada em medidas locais (buildVillage põe no lugar)
function town(S: Site) {
  // muralha (vista de cima e por dentro da câmera): cantaria, passeio de lajes, ameias e torres
  {
    const p: Geo[] = [];
    const H = 6.2, D = 2.4, far = 172;
    for (const s of [-1, 1])
      for (let x = 6.4; x < far; x += 12) {
        const w = 12, cx = s * (x + w / 2);
        p.push(wall(w + 0.1, H, D, SURF.cantaria, "#8c857c", C.cutT, [cx, H / 2, MURO], 0.05));
        p.push(wall(w + 0.1, 0.16, D + 0.36, SURF.lajota, "#918a80", "#b0a89c", [cx, H + 0.06, MURO], 0.05));
        for (let k = 0; k < 9; k++) for (const dz of [-1, 1]) p.push(pc(box(0.8, 0.85, 0.42, 0.05), C.cut, [cx - w / 2 + 0.68 + k * 1.333, H + 0.54, MURO + dz * (D / 2 - 0.05)], { surf: SURF.pedra, top: C.cutT, seed: k + Math.round(x) }));
      }
    // casa do portão
    p.push(wall(5.4, 7.4, 3.4, SURF.cantaria, "#8c857c", C.cutT, [0, 3.7, MURO], 0.06), wall(5.8, 0.2, 3.8, SURF.lajota, "#918a80", "#b0a89c", [0, 7.45, MURO], 0.05));
    for (let k = 0; k < 5; k++) for (const dz of [-1, 1]) p.push(pc(box(0.72, 0.9, 0.45, 0.05), C.cut, [-2.4 + k * 1.2, 7.95, MURO + dz * 1.65], { surf: SURF.pedra, top: C.cutT, seed: k }));
    for (const x of [-4.7, 4.7, -48, 48, -96, 96, -144, 144]) {
      p.push(drum(2.3, 2.05, 8.6, 22, SURF.cantaria, "#8c857c", C.cutT, [x, 0, MURO], 3), drum(2.4, 2.5, 0.4, 22, SURF.pedra, C.cut, C.cutT, [x, 8.4, MURO]));
      p.push(spire(2.95, 3.6, 22, "ardosia", [x, 8.7, MURO], Math.round(Math.abs(x))));
      p.push(pc(cyl(0.05, 0.06, 1.8, 6), C.dark, [x, 13.0, MURO], { surf: SURF.madeira }), pc(new THREE.SphereGeometry(0.12, 8, 6), C.gold, [x, 13.95, MURO], { surf: SURF.ferro, top: C.goldT }));
      const flag = new THREE.PlaneGeometry(1.5, 0.8, 8, 1);
      const fp = flag.attributes.position;
      for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 4) * 0.1);
      p.push(pc(flag, "#2f55a8", [x + 0.78, 13.35, MURO], { surf: SURF.pano, top: "#4a74c8", vary: 0 }));
      S.block(x, MURO, 2.3);
    }
    add(S, p);
    const leaves: Geo[] = [], r = rng(404);
    for (let k = 0; k < 16; k++) leaves.push(placed(ivyPatch(k + 1, 2 + r() * 4.5, 2.4 + r() * 2.4), [(k % 2 ? -1 : 1) * (9 + r() * 120), 6.2, MURO - 1.25]));
    add(S, leaves, 0, 0, 0, S.leaf).castShadow = false;
  }
  fountain(S, FOUNTAIN[0], FOUNTAIN[1] - CIDADE_Z);
  yards(S);
  const p: Geo[] = [];
  const near = (q: Geo, x: number, z: number, ry = 0, r = 0.4) => {
    p.push(placed(q, [x, 0, z], 1, ry));
    S.block(x, z, r);
    S.shade(x, z, 0.95, 0.6);
    S.bare(x, z, 0.7);
  };
  near(barrelGeo(11), -36, 142, 0.3);
  near(barrelGeo(12), -37, 141, 1);
  near(crateGeo(13), -16, 142, 0.2);
  near(woodpileGeo(14), 28.5, 150, 1.5, 0.7);
  near(woodpileGeo(15), -28.4, 150, 1.5, 0.7);
  near(barrelGeo(16), 28.4, 153, 0.6);
  add(S, p);
}

// chafariz da praça: tanque oitavado, coluna com duas bacias e água caindo
function fountain(S: Site, x: number, z: number) {
  const p: Geo[] = [], k = Math.PI / 8;
  const oct = (r0: number, r1: number, h: number, y: number, c: string, t: string, surf: number = SURF.pedra) => p.push(pc(new THREE.CylinderGeometry(r0, r1, h, 8).rotateY(k), c, [0, y, 0], { surf, top: t }));
  oct(1.95, 2.05, 0.16, 0.08, "#8a8177", "#a89e91", SURF.lajota);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4) + k, R = 1.45;
    p.push(pc(box(1.3, 0.56, 0.24, 0.05), C.cut, [Math.sin(a) * R, 0.42, Math.cos(a) * R], { r: [0, a, 0], surf: SURF.pedra, top: C.cutT, seed: i }));
    p.push(pc(box(1.38, 0.12, 0.36, 0.05), C.cutT, [Math.sin(a) * R, 0.74, Math.cos(a) * R], { r: [0, a, 0], surf: SURF.pedra, top: "#c9bfb0", seed: i + 9 }));
  }
  p.push(pc(new THREE.CylinderGeometry(1.4, 1.4, 0.04, 8).rotateY(k), "#2f7d9a", [0, 0.56, 0], { tex: 0, top: "#5fb4c8", vary: 0 }));
  p.push(smooth(lathe([[0.001, 0], [0.34, 0], [0.26, 0.2], [0.17, 0.5], [0.2, 0.86], [0.62, 1.02], [0.7, 1.12], [0.6, 1.1], [0.16, 1.02], [0.12, 1.4], [0.32, 1.5], [0.36, 1.57], [0.1, 1.56], [0.001, 1.72]], 16), C.cut, [0, 0.5, 0], 1, C.cutT, DETAIL.plaster));
  p.push(pc(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 14), "#4fa6bf", [0, 1.58, 0], { tex: 0, top: "#8fd4e0", vary: 0 }), pc(new THREE.SphereGeometry(0.13, 10, 8), C.gold, [0, 2.3, 0], { surf: SURF.ferro, top: C.goldT }));
  add(S, p, x, z);
  // fios d'água
  const w: Geo[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    w.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.sin(a) * 0.62, 1.6, Math.cos(a) * 0.62), new THREE.Vector3(Math.sin(a) * 0.92, 1.52, Math.cos(a) * 0.92), new THREE.Vector3(Math.sin(a) * 1.02, 0.56, Math.cos(a) * 1.02)), 8, 0.035, 5));
  }
  const m = new THREE.Mesh(merge(w), new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, opacity: 0.62, depthWrite: false }));
  m.position.set(x, -0.05, z);
  S.g.add(m);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.block(x + i, z + j, 0.45);
  S.shade(x, z, 3, 0.6);
  S.bare(x, z, 2.2);
}

// muro baixo de pedra seca com capeamento, de quadrado em quadrado
export function lowWall(p: Geo[], S: Site, pts: [number, number][], seed: number, ox = 0, oz = 0) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = k ? 1 : 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, e = i === 0 || i === n;
      p.push(pc(box(1.02, 0.62, 0.42, 0.05), i % 2 ? "#857b6f" : "#7c7368", [x, 0.28, z], { r: [0, ry, 0], surf: SURF.alvenaria, top: "#a3988a", seed: seed + i + k * 20 }));
      p.push(pc(box(1.0, 0.13, 0.54, 0.05), C.cut, [x, 0.65, z], { r: [0, ry + ((i * 7) % 3) * 0.02 - 0.02, 0], surf: SURF.pedra, top: C.cutT, seed: seed + i }));
      if (e) p.push(pc(box(0.58, 0.98, 0.58, 0.06), C.cut, [x, 0.46, z], { surf: SURF.pedra, top: C.cutT, seed: seed + k }), pc(box(0.7, 0.13, 0.7, 0.05), C.cutT, [x, 1.0, z], { surf: SURF.pedra, top: "#c9bfb0" }));
      S.block(x + ox, z + oz, 0.42);
      S.shade(x + ox, z + oz, 1.0, 0.5);
      S.bare(x + ox, z + oz, 0.6);
    }
  }
}

// quintais e miudezas da vila: muros, varal, horta, bancos, lampiões e carrinho de mão
function yards(S: Site) {
  const p: Geo[] = [], lv: Geo[] = [], r = rng(77);
  // hortas: canteiro de tábua com verdura
  for (const [x, z, k] of [[-46, 132, 0], [-42, 132, 1], [50, 137, 2], [50, 140, 3]] as const) {
    p.push(pc(box(2.6, 0.24, 1.0, 0.04), "#5e432e", [x, 0.08, z], { surf: SURF.terra, top: "#73553a" }));
    for (const s of [-1, 1]) p.push(pc(box(2.8, 0.3, 0.09), C.oak, [x, 0.12, z + s * 0.54], { top: C.oakT }), pc(box(0.09, 0.3, 1.1), C.oak, [x + s * 1.36, 0.12, z], { top: C.oakT }));
    for (let i = 0; i < 4; i++) {
      if (k === 1) p.push(smooth(ball(0.24), "#d8701e", [x - 0.95 + i * 0.63, 0.36, z], [1, 0.78, 1], "#ffa84a"));
      lv.push(placed(rosette(i + k * 7, k === 2 ? CELL.fern : CELL.broad, k % 2 ? "green" : "lime", 6, 0.36, 0.9, 1.1), [x - 0.95 + i * 0.63, 0.2, z + (k === 1 ? 0.25 : 0)], 1, i));
    }
    for (let i = -1; i <= 1; i++) S.block(x + i, z, 0.42);
    S.bare(x, z, 1.6);
  }
  // varal
  for (const s of [-1, 1]) p.push(pc(cyl(0.06, 0.08, 2.1, 7), C.dark, [50 + s * 2, 1.05, 143], { surf: SURF.madeira, top: C.darkT }));
  p.push(pc(box(4, 0.025, 0.025, 0.005), "#d8ccb0", [50, 1.98, 143], { tex: 0 }));
  for (const [dx, w, h, c] of [[-1.3, 0.8, 1.05, "#ece4d4"], [-0.3, 0.6, 0.75, "#b8483e"], [0.55, 0.8, 1.1, "#dfd6c4"], [1.4, 0.55, 0.7, "#4a76a8"]] as const) p.push(pc(new THREE.BoxGeometry(w, h, 0.04, 3, 3, 1), c, [50 + dx, 1.97 - h / 2, 143], { surf: SURF.pano, top: c, vary: 0.02 }));
  // bancos da praça
  for (const [x, z, ry] of [[-6, 141, 0], [-9, 144, Math.PI / 2], [7, 147.4, 0]] as const) {
    const q = [pc(box(1.7, 0.1, 0.46), C.plank, [0, 0.5, 0], { top: C.plankT }), pc(box(1.7, 0.34, 0.08), C.plank, [0, 0.86, -0.24], { r: [-0.14, 0, 0], top: C.plankT }), ...[-1, 1].flatMap((s) => [pc(box(0.12, 0.5, 0.42), C.iron, [s * 0.68, 0.25, 0], { surf: SURF.ferro, top: C.ironT }), pc(box(0.08, 0.56, 0.08), C.iron, [s * 0.68, 0.74, -0.22], { surf: SURF.ferro, top: C.ironT })])];
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    q.forEach((g) => p.push(g.applyMatrix4(m)));
    S.block(x, z, 0.4);
    S.shade(x, z, 1.4, 0.5);
  }
  // lampiões de ferro nos cantos da praça
  for (const [x, z] of [[-12, 152], [6, 154], [15, 146], [-12, 137], [8, 137], [-37, 145], [33, 145], [29, 128]] as const) {
    p.push(pc(cyl(0.2, 0.28, 0.3, 8), C.cut, [x, 0.14, z], { surf: SURF.pedra, top: C.cutT }), pc(cyl(0.055, 0.075, 2.5, 8), C.iron, [x, 1.4, z], { surf: SURF.ferro, top: C.ironT }), pc(box(0.7, 0.05, 0.05), C.iron, [x, 2.45, z], { surf: SURF.ferro }));
    for (const s of [-1, 1]) p.push(...lantern(x + s * 0.32, 2.1, z - 0.3));
    S.block(x, z, 0.35);
    S.lamps.push([x, 2.1, z + 0.1]);
    S.shade(x, z, 0.9, 0.5);
  }
  // vasos de flor na porta da capela e da taverna
  for (const [x, z] of [[32, 128], [40, 128], [-30, 144], [-22, 144], [-9, 151], [12, 149], [38, 144], [44, 144], [12, 127], [20, 127]] as const) {
    p.push(pot("#a8583a", [x, 0, z], 1.5));
    lv.push(placed(standing([CELL.poppy, CELL.daisy, CELL.lavender][Math.floor(r() * 3)], 0.6, 0.6, 3, "#e8e8e0", "#ffffff", x), [x, 0.52, z]));
    S.block(x, z, 0.35);
  }
  add(S, p);
  add(S, lv, 0, 0, 0, S.leaf).castShadow = false;
}

// barraca de feira: toldo listrado, balcão e mercadoria de cada tipo
function stall(S: Site, x: number, z: number, ry: number, c1: string, c2: string, goods: "fruta" | "pano", seed: number) {
  const r = rng(seed * 91);
  const p: Geo[] = [];
  const W = 3.4, D = 1.9;
  for (const sx of [-1, 1]) {
    p.push(piece(cyl(0.06, 0.07, 2.75, 7), W2, { p: [sx * W / 2, 1.37, -D / 2], top: W1 }));
    p.push(piece(cyl(0.06, 0.07, 2.25, 7), W2, { p: [sx * W / 2, 1.12, D / 2 + 0.25], top: W1 }));
  }
  const n = 9, sw = (W + 0.5) / n;
  for (let i = 0; i < n; i++) {
    const cx = -(W + 0.5) / 2 + (i + 0.5) * sw, col = i % 2 ? c2 : c1;
    p.push(piece(box(sw, 0.05, D + 0.95), col, { p: [cx, 2.5, 0.2], r: [0.21, 0, 0], tex: DETAIL.cloth, vary: 0.03 }));
    p.push(piece(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.04, 8, 1, false, 0, Math.PI), col, { p: [cx, 2.21, D / 2 + 0.67], r: [Math.PI / 2, 0, Math.PI / 2 + Math.PI], tex: DETAIL.cloth }));
    p.push(piece(box(sw, 0.16, 0.04), col, { p: [cx, 2.27, D / 2 + 0.67], tex: DETAIL.cloth }));
  }
  // balcão de tábuas
  p.push(piece(box(W - 0.1, 0.08, 0.95), W1, { p: [0, 0.95, 0.45], top: WT }));
  for (let i = 0; i < 9; i++) p.push(piece(box(0.35, 0.86, 0.06), i % 2 ? W1 : "#7c5836", { p: [-1.48 + i * 0.37, 0.47, 0.9], top: WT, seed: i }));
  p.push(piece(box(W - 0.2, 0.06, 0.5), W1, { p: [0, 1.55, -0.72], top: WT }), piece(box(W - 0.2, 1.7, 0.05), W2, { p: [0, 0.85, -0.95] }));
  const tray = (tx: number, tz: number, col: string, top: string, rad: number, k: number) => {
    p.push(piece(box(0.78, 0.18, 0.6), W2, { p: [tx, 1.08, tz], r: [0.18, 0, 0], top: W1 }));
    for (let i = 0; i < k; i++) p.push(smooth(ball(rad), col, [tx - 0.28 + (i % 4) * 0.19 + (r() - 0.5) * 0.03, 1.18 + rad * 0.5 + (Math.floor(i / 4) % 3 === 1 ? 0.03 : 0) - (Math.floor(i / 4) - 1) * 0.035, tz - 0.18 + Math.floor(i / 4) * 0.17], 1, top));
  };
  if (goods === "fruta") {
    tray(-1.15, 0.5, "#c8281e", "#ff6a4a", 0.085, 12);
    tray(-0.3, 0.5, "#e88a1e", "#ffc05a", 0.085, 12);
    tray(0.55, 0.5, "#4e8a34", "#a8dc6a", 0.1, 11);
    for (let i = 0; i < 4; i++) p.push(smooth(ball(0.17), "#d8701e", [1.2 + (i % 2) * 0.3, 1.12, 0.35 + Math.floor(i / 2) * 0.32], [1, 0.75, 1], "#ffa84a"));
    for (let i = 0; i < 6; i++) p.push(smooth(ball(0.13), "#7a3a6a", [-1.3 + i * 0.5, 1.72, -0.72], [1, 0.9, 1], "#b06aa0"));
  } else {
    const cs = ["#b8283a", "#2f5fd0", "#e0a83a", "#3e8a5a", "#8a4ab0", "#e8e0d0"];
    for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.12, 0.12, 0.8, 12), cs[i], [-1.3 + i * 0.52, 1.12, 0.45], 1, undefined, DETAIL.cloth, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 4; i++) p.push(piece(box(0.6, 1.0, 0.05), cs[(i + 2) % 6], { p: [-1.1 + i * 0.75, 1.72, -0.9], tex: DETAIL.cloth, top: cs[(i + 2) % 6] }));
  }
  add(S, p, x, z, ry);
  for (const dx of [-1.1, 0, 1.1]) {
    const [bx, bz] = at(x, z, ry, dx, 0.35);
    S.block(bx, bz, 0.75);
  }
  S.shade(x, z, 3.0, 0.75);
  S.bare(x, z, 2.6);
}

function market(S: Site) {
  stall(S, -9.5, 147.6, 0, "#a8323a", "#e6dcc6", "fruta", 1);
  stall(S, 10.6, 149.6, -0.06, "#467a48", "#e6dcc6", "pano", 3);
  const p: Geo[] = [];
  const g0 = (geo: Geo, x: number, z: number, ry = 0, r = 0.4, y = 0) => {
    p.push(placed(geo, [x, y, z], 1, ry));
    if (r) S.block(x, z, r), S.shade(x, z, r * 2.4, 0.6), S.bare(x, z, r * 1.6);
  };
  const crate = crateGeo(1), barrel = barrelGeo(2);
  for (const [x, z, k] of [[-7.4, 154.0, 0], [-7.0, 154.7, 1], [-12.4, 148.4, 1], [-12.6, 149.4, 0], [7.8, 154.4, 1], [8.5, 154.9, 0], [11.4, 153, 0], [-12.4, 139.6, 0]] as const) g0(k ? barrel : crate, x, z, x * 3, 0.4);
  g0(crate, -7.3, 154.1, 0.5, 0, 0.62);
  for (const [x, z] of [[-11.8, 146.4], [-12.4, 146.0], [11.4, 153.6]] as const) {
    p.push(sack(x < -8.2 ? "#c8b48a" : "#d8c49a", [x, 0, z], 1.05));
    S.block(x, z, 0.3);
  }
  // quadro de avisos na beira da estrada
  p.push(piece(box(0.14, 2.3, 0.14), W2, { p: [5.2, 1.15, 139.5] }), piece(box(0.14, 2.3, 0.14), W2, { p: [6.8, 1.15, 139.1] }));
  const bd = (geo: Geo, color: string, o: V3, top?: string) => p.push(piece(geo, color, { p: [6.0 + o[0] * 0.97 + o[2] * -0.24, o[1], 139.3 - o[0] * 0.24 + o[2] * -0.97], r: [0, 0.245, 0], top }));
  bd(box(1.7, 1.05, 0.08), W1, [0, 1.55, 0], WT);
  bd(box(2.1, 0.12, 0.5), "#8a3a2e", [0, 2.35, 0], "#b04a36");
  for (const [dx, dy, c] of [[-0.5, 1.7, "#f4ecd4"], [0.05, 1.55, "#ecdcb4"], [0.52, 1.75, "#f4ecd4"], [-0.35, 1.28, "#ecdcb4"], [0.45, 1.25, "#f0c8a0"]] as const) bd(box(0.36, 0.42, 0.02), c, [dx, dy, 0.06]);
  S.block(5.4, 139.4, 0.4);
  S.block(6.6, 139.2, 0.4);
  // carroça com toldo parada
  const wag = carroca(true);
  add(S, wag, -11.6, 134.0, 0.5);
  for (const dz of [-1, 0, 1]) S.block(...at(-11.6, 134.0, 0.5, 0, dz * 1.1), 0.95);
  S.shade(-11.6, 134.0, 3, 0.75);
  S.bare(-11.6, 134.0, 1.8);
  add(S, p);
  // pedestal da estátua do primeiro rei (a figura vem de npcs.ts)
  const [sx, sz] = [LANDMARKS.statue[0], LANDMARKS.statue[1] - CIDADE_Z];
  const st: Geo[] = [];
  st.push(piece(cyl(2.3, 2.5, 0.35, 8), STONE, { p: [0, 0.17, 0], top: STONE_T }), piece(cyl(1.8, 1.95, 0.35, 8), STONE, { p: [0, 0.5, 0], top: STONE_T }));
  st.push(piece(box(1.7, 1.6, 1.7), "#8d857c", { p: [0, 1.45, 0], top: "#a59c90" }), piece(box(2.0, 0.24, 2.0), STONE_T, { p: [0, 2.3, 0], top: "#aea598" }));
  st.push(piece(box(1.0, 0.6, 0.05), "#c8a04a", { p: [0, 1.45, -0.88], tex: DETAIL.metal, top: "#f0d07a" }));
  add(S, st, sx, sz);
  S.block(sx, sz, 2.3);
  S.shade(sx, sz, 4.2, 0.7);
  S.bare(sx, sz, 2.5);
  const beds: Geo[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.1;
    beds.push(placed(standing(i % 2 ? CELL.poppy : CELL.daisy, 0.9, 0.62, 2, "#ffffff", "#ffffff", i), [sx + Math.cos(a) * 2.95, 0, sz + Math.sin(a) * 2.95], 1, a));
  }
  add(S, beds, 0, 0, 0, S.leaf).castShadow = false;
}

// ------------------------------------------------------------------ sítio
function farm(S: Site) {
  const { x: fx, z: fz } = FARM;
  // horta: canteiros com repolho, abóbora e folhas, cercada de vime
  {
    const hx = fx - 11, hz = fz - 5;
    const p: Geo[] = [], lv: Geo[] = [];
    for (let row = 0; row < 4; row++) {
      p.push(piece(box(5.6, 0.26, 0.95), "#5a3e28", { p: [0, 0.06, row * 1.35], top: "#6e4e34", tex: DETAIL.dirt, jitter: 0.06, seed: row }));
      for (let i = 0; i < 7; i++) {
        const px = -2.4 + i * 0.8;
        if (row === 0) p.push(smooth(ball(0.26), "#d8701e", [px, 0.34, row * 1.35], [1, 0.75, 1], "#ffa84a"), piece(cyl(0.03, 0.05, 0.14, 5), "#5a7a34", { p: [px, 0.58, row * 1.35] }));
        else if (row === 2) p.push(smooth(ball(0.2), "#5e9a44", [px, 0.34, row * 1.35], [1, 0.85, 1], "#c0e88a"));
        lv.push(placed(rosette(row * 9 + i, row === 3 ? CELL.fern : CELL.broad, row === 1 ? "lime" : "green", 5, row === 1 ? 0.4 : 0.42, 0.9, 1.1), [px, 0.18, row * 1.35], 1, i));
      }
    }
    for (let i = 0; i <= 12; i++) for (const zz of [-1.0, 5.1]) p.push(piece(cyl(0.05, 0.06, 0.8, 5), W2, { p: [-3.4 + i * 0.57, 0.38, zz], top: WT, r: [(i % 3) * 0.05, 0, 0] }));
    for (const zz of [-1.0, 5.1]) for (const y of [0.35, 0.6]) p.push(piece(box(6.9, 0.07, 0.07), W1, { p: [0, y, zz] }));
    add(S, p, hx, hz, 0.1);
    add(S, lv, hx, hz, 0.1, S.leaf);
    for (let i = -3; i <= 3; i++) for (const zz of [-1.0, 5.1]) S.block(...at(hx, hz, 0.1, i, zz), 0.35);
    S.bare(hx, hz + 2, 3.6);
  }
  // varal com roupa, colmeias, galinheiro, poço, feno
  {
    const p: Geo[] = [];
    const vx = 11.5, vz = 3.2;
    for (const s of [-1, 1]) p.push(piece(cyl(0.06, 0.08, 2.3, 6), W2, { p: [vx + s * 2.6, 1.15, vz], top: W1 }), piece(box(0.08, 0.08, 0.9), W2, { p: [vx + s * 2.6, 2.2, vz] }));
    p.push(piece(box(5.2, 0.025, 0.025), "#d8ccb0", { p: [vx, 2.12, vz] }));
    for (const [dx, w, h, c] of [[-1.9, 0.8, 1.1, "#f4f0e8"], [-0.9, 0.7, 0.8, "#c84a4a"], [0.0, 0.85, 1.2, "#f4f0e8"], [0.95, 0.6, 0.75, "#4a7ab8"], [1.8, 0.75, 1.0, "#e8c86a"]] as const) p.push(piece(new THREE.BoxGeometry(w, h, 0.04, 3, 3, 1), c, { p: [vx + dx, 2.1 - h / 2, vz], tex: DETAIL.cloth, jitter: 0.05, seed: Math.round(dx * 10) + 30 }));
    for (const [bx, bz] of [[-14.5, 3.4], [-13.3, 4.0], [-15.2, 4.8]] as const) {
      for (let i = 0; i < 5; i++) p.push(smooth(cyl(0.34 - i * 0.055 - (i === 4 ? 0.06 : 0), 0.38 - i * 0.05, 0.17, 12), "#d8a84a", [bx, 0.62 + i * 0.16, bz], 1, "#f4d07a", DETAIL.grass));
      p.push(piece(box(0.8, 0.1, 0.8), W1, { p: [bx, 0.5, bz] }), piece(box(0.12, 0.5, 0.12), W2, { p: [bx, 0.25, bz] }), piece(cyl(0.07, 0.07, 0.05, 8), "#2a1c14", { p: [bx, 0.72, bz + 0.37], r: [Math.PI / 2, 0, 0], tex: DETAIL.none }));
      S.block(fx + bx, fz + bz, 0.45);
    }
    // galinheiro
    const cx = -8.5, cz = 6.8;
    p.push(piece(box(2.2, 1.3, 1.6), "#a8623a", { p: [cx, 1.05, cz], tex: DETAIL.wood, top: "#c88a54" }));
    for (const s of [-1, 1]) p.push(piece(box(1.5, 0.1, 2.0), "#6a5a4a", { p: [cx + s * 0.62, 2.0, cz], r: [0, 0, s * -0.62], tex: DETAIL.shingle, top: "#8a7862" }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(piece(box(0.12, 0.5, 0.12), W3, { p: [cx + sx * 0.95, 0.22, cz + sz * 0.65] }));
    p.push(piece(box(0.55, 0.6, 0.06), "#20140e", { p: [cx, 0.85, cz + 0.8], tex: DETAIL.none }), piece(box(0.5, 0.06, 1.3), WT, { p: [cx, 0.28, cz + 1.35], r: [0.42, 0, 0] }));
    S.block(fx + cx, fz + cz, 1.2);
    // poço de pedra com telhado
    const wx = 6.5, wz = 7.0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) {
      const a = ((i + (j % 2) * 0.5) / 12) * 6.283;
      p.push(piece(box(0.5, 0.3, 0.3), j === 2 ? STONE_T : STONE, { p: [wx + Math.cos(a) * 0.95, 0.15 + j * 0.29, wz + Math.sin(a) * 0.95], r: [0, -a + Math.PI / 2, 0], top: STONE_T, jitter: 0.03, seed: i * 3 + j }));
    }
    p.push(piece(cyl(0.85, 0.85, 0.04, 12), "#1e4a5a", { p: [wx, 0.6, wz], tex: DETAIL.none }));
    for (const s of [-1, 1]) p.push(piece(box(0.14, 2.3, 0.14), W2, { p: [wx + s * 1.0, 1.4, wz] }), piece(box(1.5, 0.1, 1.9), "#94402e", { p: [wx + s * 0.55, 2.75, wz], r: [0, 0, s * -0.6], tex: DETAIL.shingle, top: "#c8644a" }));
    p.push(smooth(cyl(0.09, 0.09, 1.9, 8), W1, [wx, 2.1, wz], 1, undefined, DETAIL.wood, [0, 0, Math.PI / 2]), piece(cyl(0.015, 0.015, 0.8, 4), "#c8b48a", { p: [wx, 1.7, wz] }), smooth(cyl(0.17, 0.13, 0.28, 10), W1, [wx, 1.2, wz], 1, WT, DETAIL.wood));
    S.block(fx + wx, fz + wz, 1.15);
    // cocho e fardos
    p.push(piece(box(1.8, 0.4, 0.6), W2, { p: [14.6, 0.35, -2.0], top: W1 }), piece(box(1.6, 0.05, 0.42), "#4a8aa0", { p: [14.6, 0.53, -2.0], tex: DETAIL.none }));
    S.block(fx + 14.6, fz - 2.0, 0.8);
    add(S, p, fx, fz);
  }
  // pasto das ovelhas: cerca de troncos
  {
    const p: Geo[] = [];
    const [px, pz, pw, pd] = LANDMARKS.pen;
    const rail = (x0: number, z0: number, x1: number, z1: number) => {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.9);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        p.push(piece(cyl(0.09, 0.11, 1.15, 7), W2, { p: [x, 0.52, z], top: WT, jitter: 0.02, seed: i }));
        S.block(x, z, 0.3);
        if (i < n) {
          const mx = x + (x1 - x0) / n / 2, mz = z + (z1 - z0) / n / 2;
          S.block(mx, mz, 0.3);
          for (const y of [0.45, 0.85]) p.push(smooth(cyl(0.05, 0.06, 2.0, 6), W1, [mx, y + Math.sin(i * 5) * 0.03, mz], 1, undefined, DETAIL.wood, [Math.PI / 2, 0, Math.atan2(z1 - z0, x1 - x0) + Math.PI / 2].map((v, k) => (k === 2 ? -v : v)) as V3));
        }
      }
    };
    rail(px - pw, pz - pd, px + pw, pz - pd);
    rail(px + pw, pz - pd, px + pw, pz + pd);
    rail(px + pw, pz + pd, px - pw, pz + pd);
    rail(px - pw, pz + pd, px - pw, pz - pd);
    add(S, p);
  }
}

// barraca de lona com colchão, boca pra +z
export function tenda(c: string, ct: string): Geo[] {
  const q: Geo[] = [];
  const W = 1.5, L = 3.2, H = 2.1;
  // lona caída (com barriga) dos dois lados do varão
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(L, 1, 6, 5);
    const ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) {
      const u = ps.getX(i), v = 0.5 - ps.getY(i); // 0 no varão → 1 no chão
      const belly = Math.sin(v * Math.PI) * 0.14, sag = Math.cos((u / L) * Math.PI) * 0.1 * (1 - v);
      ps.setXYZ(i, s * (v * W - belly * 0.6), H * (1 - v) - belly - sag + 0.02, u * (1 + v * 0.08));
    }
    g.computeVertexNormals();
    const n = g.toNonIndexed();
    q.push(piece(n, c, { tex: DETAIL.cloth, top: ct, vary: 0.03 }));
  }
  q.push(piece(new THREE.ConeGeometry(W * 0.96, H * 0.97, 3), "#2a2018", { p: [0, H * 0.47, -L / 2 + 0.1], r: [0, 0, 0], s: [1, 1, 0.06], tex: DETAIL.none }));
  q.push(smooth(cyl(0.045, 0.045, L + 0.7, 6), W2, [0, H, 0], 1, undefined, DETAIL.wood, [Math.PI / 2, 0, 0]));
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) q.push(smooth(cyl(0.04, 0.05, H + 0.7, 6), W2, [sx * 0.36, (H + 0.3) / 2, sz * (L / 2 + 0.12)], 1, W1, DETAIL.wood, [0, 0, sx * 0.3]));
  q.push(piece(box(1.0, 0.1, 1.9), "#8a4a3a", { p: [0, 0.1, 0.3], tex: DETAIL.cloth, top: "#a8604a" }), smooth(ball(0.24), "#e8dcc4", [0, 0.2, -0.6], [1.4, 0.5, 0.8]));
  return q;
}
// carroça de viagem (varais pra +z), com ou sem o toldo
export function carroca(cover: boolean): Geo[] {
  const wag: Geo[] = [];
  wag.push(piece(box(1.7, 0.14, 3.2), W1, { p: [0, 0.95, 0], top: WT }));
  for (const s of [-1, 1]) wag.push(piece(box(0.08, 0.55, 3.2), "#7a4a2e", { p: [s * 0.85, 1.25, 0], top: W1 }));
  if (cover) for (let i = 0; i < 10; i++) {
    const a = (i / 9) * Math.PI;
    wag.push(piece(box(0.4, 0.05, 3.1), i % 2 ? "#e8dcc0" : "#f4ecd8", { p: [Math.cos(a) * 0.95, 1.5 + Math.sin(a) * 1.15, 0], r: [0, 0, a + Math.PI / 2], tex: DETAIL.cloth, s: [1.1, 1, 1] }));
  }
  for (const [sx, sz, rr] of [[-1, -1.05, 0.55], [1, -1.05, 0.55], [-1, 1.05, 0.48], [1, 1.05, 0.48]] as const) {
    wag.push(smooth(new THREE.TorusGeometry(rr, 0.07, 6, 18), W3, [sx * 0.98, rr, sz], 1, undefined, DETAIL.wood, [0, Math.PI / 2, 0]));
    for (let k = 0; k < 4; k++) wag.push(piece(box(0.05, rr * 1.9, 0.07), W2, { p: [sx * 0.98, rr, sz], r: [k * 0.785, 0, 0] }));
    wag.push(smooth(ball(0.11), IRON, [sx * 1.0, rr, sz]));
  }
  wag.push(sack("#d8c49a", [-0.4, 1.0, 1.2]), sack("#c8b48a", [0.35, 1.0, 1.25]));
  wag.push(piece(box(0.09, 0.09, 2.2), W2, { p: [-0.4, 0.75, 2.6], r: [0.12, 0, 0] }), piece(box(0.09, 0.09, 2.2), W2, { p: [0.4, 0.75, 2.6], r: [0.12, 0, 0] }));
  return wag;
}

// ------------------------------------------------------------------ acampamento do caçador
function camp(S: Site) {
  const p: Geo[] = [];
  const tent = (x: number, z: number, ry: number, c: string, ct: string) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    for (const g of tenda(c, ct)) p.push(g.applyMatrix4(m));
    for (const d of [-0.9, 0.9]) S.block(...at(CAMP.x + x, CAMP.z + z, ry, 0, d), 1.0);
    S.shade(CAMP.x + x, CAMP.z + z, 3, 0.75);
    S.bare(CAMP.x + x, CAMP.z + z, 1.9);
  };
  tent(-5, -2.6, 2.2, "#b89a68", "#e4d0a0");
  tent(4.6, -4.0, 3.9, "#7a8a5a", "#b0bc84");
  tent(-2.4, 5.6, 0.45, "#a87a54", "#dcb488");
  // fogueira com tripé e caldeirão
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283;
    p.push(placed(boulder(70 + i, 1, "#6e6862", "#9d958b", null), [Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.85], 0.2 + (i % 3) * 0.03, a));
  }
  for (let i = 0; i < 5; i++) p.push(smooth(cyl(0.07, 0.09, 1.0, 7), "#3a2618", [Math.cos(i * 1.257) * 0.2, 0.25, Math.sin(i * 1.257) * 0.2], 1, "#6a3a1e", DETAIL.bark, [Math.sin(i * 1.257) * -0.9, 0, Math.cos(i * 1.257) * 0.9]));
  for (let i = 0; i < 3; i++) p.push(tube([[Math.cos(i * 2.09) * 0.95, 0, Math.sin(i * 2.09) * 0.95], [0, 1.9, 0]], [0.045, 0.035], W2, W1, 6));
  p.push(piece(cyl(0.015, 0.015, 0.6, 4), IRON, { p: [0, 1.6, 0] }), smooth(lathe([[0.001, 0], [0.2, 0.03], [0.32, 0.2], [0.29, 0.42], [0.33, 0.46], [0.28, 0.45], [0.001, 0.4]], 14), "#3a3a44", [0, 0.88, 0], 1, "#5a5a66", DETAIL.metal));
  p.push(piece(cyl(0.27, 0.27, 0.02, 12), "#b8703a", { p: [0, 1.28, 0], tex: DETAIL.none }));
  // troncos-banco
  for (const [dx, dz, ry] of [[2.2, 0.9, 1.2], [-2.0, 1.4, 2.0], [0.2, -2.2, 0.05]] as const) {
    p.push(smooth(cyl(0.27, 0.3, 1.9, 10), "#5e4632", [dx, 0.24, dz], 1, "#7a5c40", DETAIL.bark, [0, ry, Math.PI / 2]));
    S.block(CAMP.x + dx, CAMP.z + dz, 0.5);
  }
  // armação com peles esticadas, varal de carne e suporte de lanças
  for (const [dx, dz, ry, c, ct] of [[7.2, 1.2, -1.2, "#8a6242", "#c09468"], [7.0, 4.0, -1.6, "#6a6460", "#a89e94"]] as const) {
    const q: Geo[] = [];
    for (const s of [-1, 1]) q.push(piece(cyl(0.05, 0.06, 2.2, 6), W2, { p: [s * 0.95, 1.1, 0], r: [0, 0, s * 0.04] }), piece(box(2.1, 0.08, 0.08), W2, { p: [0, 1.15 + s * 0.85, 0] }));
    const hide = new THREE.Shape();
    const pts: [number, number][] = [[-0.3, 0.75], [0.3, 0.75], [0.42, 0.45], [0.78, 0.6], [0.6, 0.15], [0.55, -0.3], [0.8, -0.65], [0.35, -0.5], [0, -0.75], [-0.35, -0.5], [-0.8, -0.65], [-0.55, -0.3], [-0.6, 0.15], [-0.78, 0.6], [-0.42, 0.45]];
    hide.setFromPoints(pts.map((v) => new THREE.Vector2(...v)));
    q.push(piece(new THREE.ExtrudeGeometry(hide, { depth: 0.04, bevelEnabled: false }), c, { p: [0, 1.15, 0], tex: DETAIL.fur, top: ct }));
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(dx, 0, dz);
    for (const g of q) p.push(g.applyMatrix4(m));
    S.block(CAMP.x + dx, CAMP.z + dz, 0.9);
  }
  for (const s of [-1, 1]) p.push(piece(cyl(0.05, 0.06, 1.3, 6), W2, { p: [-7.0, 0.65, -0.2 + s * 0.8] }));
  p.push(piece(box(0.08, 0.08, 1.8), W2, { p: [-7.0, 1.2, -0.2] }));
  for (let i = 0; i < 4; i++) p.push(smooth(cyl(0.03, 0.03, 2.3, 6), W1, [-6.85, 1.1, -0.85 + i * 0.42], 1, undefined, DETAIL.wood, [0, 0, 0.14]), smooth(new THREE.ConeGeometry(0.07, 0.32, 6), "#b8c0cc", [-7.02, 2.36, -0.85 + i * 0.42], 1, "#f0f4fa", DETAIL.metal, [0, 0, 0.14]));
  S.block(CAMP.x - 7, CAMP.z - 0.2, 0.8);
  p.push(placed(crateGeo(3), [2.6, 0, 6.4], 1, 0.4), placed(barrelGeo(4), [3.5, 0, 6.0]), placed(woodpileGeo(5), [-6.6, 0, 3.0], 1, 1.4), sack("#b8a478", [3.1, 0, 7.2]));
  S.block(CAMP.x + 3, CAMP.z + 6.3, 0.9);
  S.block(CAMP.x - 6.6, CAMP.z + 3.0, 0.9);
  add(S, p, CAMP.x, CAMP.z);
  S.shade(CAMP.x, CAMP.z, 2, 0.6);
  S.bare(CAMP.x, CAMP.z, 3.6);
  S.block(CAMP.x, CAMP.z, 1.0);
  S.flame([CAMP.x, 0.42, CAMP.z], 1.5, 12);
}

// ------------------------------------------------------------------ Pedras Antigas
function stones(S: Site) {
  const p: Geo[] = [], runes: Geo[] = [];
  const menhir = (seed: number, x: number, z: number, h: number, w: number, ry: number, tilt: V3 = [0, 0, 0]) => {
    const b = boulder(seed, 3, "#736f6b", "#a8a29a", "#6a8a3c", 1, 5);
    p.push(placed(b, [x, h * 0.46, z], [w * 0.62, h * 0.56, w * 0.42], ry, tilt[0], tilt[2]));
    S.block(STONES.x + x, STONES.z + z, w * 0.6);
    S.shade(STONES.x + x, STONES.z + z, w * 1.8, 0.75);
    S.bare(STONES.x + x, STONES.z + z, w * 0.8);
  };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + 0.2, x = Math.cos(a) * 8.2, z = Math.sin(a) * 8.2;
    const h = 3.6 + ((i * 7) % 5) * 0.4;
    if (onRoad(STONES.x + x, STONES.z + z, 1.5)) continue; // a estrada passa por dentro do círculo
    if (i === 3) {
      menhir(90 + i, x, z, 1.1, 2.6, a);
      continue;
    }
    menhir(90 + i, x, z, h, 1.5, -a + Math.PI / 2, [(i % 3) * 0.05 - 0.05, 0, (i % 2) * 0.08 - 0.04]);
    // runa acesa na face de dentro
    const R = 8.2 - 0.75;
    for (let k = 0; k < 4; k++) {
      const y = 1.0 + k * 0.52, q = (i * 5 + k * 3) % 4;
      const seg = (dx: number, dy: number, w: number, hh: number, rz: number) => {
        const g = box(w, hh, 0.05).toNonIndexed();
        g.applyMatrix4(new THREE.Matrix4().makeRotationZ(rz).setPosition(dx, dy, 0));
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(-a - Math.PI / 2).setPosition(Math.cos(a) * R, y, Math.sin(a) * R));
        runes.push(g);
      };
      seg(0, 0, 0.05, 0.36, 0);
      if (q !== 1) seg(0.09, 0.08, 0.05, 0.24, 0.9);
      if (q !== 2) seg(-0.09, -0.04, 0.05, 0.22, -0.8);
      if (q === 3) seg(0, 0.17, 0.24, 0.05, 0);
    }
  }
  // dois trílitos: laje deitada em cima de um par
  for (const a of [1.6, 0.1]) {
    const c = [Math.cos(a) * 4.6, Math.sin(a) * 4.6];
    for (const s of [-1, 1]) menhir(120 + s + Math.round(a), c[0] - Math.sin(a) * s * 1.35, c[1] + Math.cos(a) * s * 1.35, 3.5, 1.15, -a + Math.PI / 2);
    p.push(placed(boulder(131 + Math.round(a), 3, "#77736e", "#aaa49b", "#6a8a3c", 1, 6), [c[0], 3.75, c[1]], [2.3, 0.42, 0.72], -a + Math.PI / 2, 0, 0.03));
  }
  // altar com lascas da Pedra-Mãe
  p.push(placed(boulder(140, 3, "#65615d", "#98928a", "#6a8a3c", 1, 5), [0, 0.4, 0], [1.9, 0.62, 1.3], 0.3));
  S.block(STONES.x, STONES.z, 1.7);
  add(S, p, STONES.x, STONES.z);
  for (const [dx, dy, dz, s, rz] of [[0, 1.35, 0, 0.42, 0.1], [0.42, 1.1, 0.2, 0.24, -0.4], [-0.38, 1.12, -0.12, 0.27, 0.45], [0.1, 1.05, -0.36, 0.2, -0.2]] as const) {
    const g = new THREE.OctahedronGeometry(1, 0);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(dx, dy, dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 1, rz)), new THREE.Vector3(s * 0.5, s * 1.5, s * 0.5)));
    runes.push(g);
  }
  for (const g of runes) for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
  const rm = new THREE.Mesh(merge(runes), new THREE.MeshBasicMaterial({ color: "#7ae0ff" }));
  rm.position.set(STONES.x, -0.05, STONES.z);
  S.g.add(rm);
  S.glow.push({ mesh: rm, base: 1.3 });
  const l = new THREE.PointLight("#6ad0ff", 9, 12, 1.5);
  l.position.set(STONES.x, 2.2, STONES.z);
  S.g.add(l);
  const fl: Geo[] = [];
  const r = rng(33);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = 2.4 + r() * 8.5;
    fl.push(placed(standing(CELL.lavender, 0.9, 0.75, 2, "#ffffff", "#ffffff", i), [Math.cos(a) * d, 0, Math.sin(a) * d], 0.8 + r() * 0.5, a));
  }
  add(S, fl, STONES.x, STONES.z, 0, S.leaf).castShadow = false;
}

// torre redonda em ruínas: anel de blocos com o topo quebrado, porta e hera
export function ruinTower(S: Site, x: number, z: number, R: number, H: number, breakA: number, seed: number) {
  const r = rng(seed);
  const p: Geo[] = [];
  const n = Math.round((R * 6.283) / 0.95), rows = Math.round(H / 0.52);
  const top = (a: number) => {
    let d = Math.abs(Math.atan2(Math.sin(a - breakA), Math.cos(a - breakA)));
    d = d / Math.PI;
    return H * (0.22 + 0.78 * Math.pow(d, 0.7)) + Math.sin(a * 7) * 0.5;
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5) / n) * 6.283, y = (j + 0.5) * 0.52;
      if (y > top(a) + (r() - 0.5) * 0.5) continue;
      const da = Math.abs(Math.atan2(Math.sin(a - 1.2), Math.cos(a - 1.2))) * R;
      if (da < 0.75 && y < 2.5) continue; // porta
      const v = r();
      p.push(piece(box(0.98, 0.5, 0.6), v < 0.33 ? "#7e7a80" : v < 0.66 ? "#8c867e" : "#76777e", { p: [x + Math.cos(a) * R, y - 0.05, z + Math.sin(a) * R], r: [0, -a + Math.PI / 2, 0], top: "#aaa6a8", jitter: 0.05, seed: Math.floor(r() * 999), moss: "#64843a" }));
    }
  // blocos caídos
  for (let i = 0; i < 16; i++) {
    const a = breakA + (r() - 0.5) * 1.5, d = R + 0.8 + r() * 3.6;
    const bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
    p.push(piece(box(0.9, 0.5, 0.6), "#86828a", { p: [bx, 0.15, bz], r: [r() * 0.8, r() * 6, r() * 0.6], top: "#aaa6a8", jitter: 0.05, seed: i, moss: "#64843a" }));
    if (i % 3 === 0) S.block(bx, bz, 0.4);
  }
  add(S, p);
  const iv: Geo[] = [];
  for (const a of [breakA + 2.2, breakA + 2.9, breakA - 2.4]) iv.push(placed(ivyPatch(Math.round(a * 10) + 50, 2.2, H * 0.6), [x + Math.cos(a) * (R + 0.3), top(a) * 0.92, z + Math.sin(a) * (R + 0.3)], 1, -a - Math.PI / 2));
  add(S, iv, 0, 0, 0, S.leaf);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    if (Math.abs(Math.atan2(Math.sin(a - 1.2), Math.cos(a - 1.2))) * R < 0.9) continue;
    S.block(x + Math.cos(a) * R, z + Math.sin(a) * R, 0.65);
  }
  S.shade(x, z, R + 2.2, 0.75);
  S.bare(x, z, R + 0.6);
}

// ------------------------------------------------------------------ rochedos com toca
export function den(S: Site, x: number, z: number, face: number, scale: number, seed: number, bones: boolean) {
  const r = rng(seed);
  const p: Geo[] = [];
  const put = (lx: number, y: number, lz: number, s: V3) => {
    const [wx, wz] = at(x, z, face, lx * scale, lz * scale);
    p.push(placed(boulder(Math.floor(r() * 900), 3, "#6d6863", "#a19a90", "#5e7a36", 1), [wx, y * scale, wz], [s[0] * scale, s[1] * scale, s[2] * scale], face + r() * 0.5));
    if (y < 1.2) S.block(wx, wz, Math.max(s[0], s[2]) * scale * 0.85);
  };
  put(-1.9, 0.8, 0, [1.35, 1.7, 1.5]);
  put(1.9, 0.75, 0.1, [1.3, 1.6, 1.5]);
  put(0, 2.45, -0.2, [2.5, 0.95, 1.7]);
  put(0, 1.0, -2.0, [2.4, 2.1, 1.3]);
  put(-3.2, 0.4, 0.4, [1.0, 1.0, 1.1]);
  put(3.3, 0.45, -0.5, [1.2, 1.1, 1.2]);
  put(0.9, 3.2, -0.9, [1.2, 0.7, 1.0]);
  put(-2.9, 0.15, 1.7, [0.55, 0.45, 0.5]);
  const [mx, mz] = at(x, z, face, 0, 0.35 * scale);
  p.push(piece(new THREE.SphereGeometry(1, 12, 8), "#0c0a10", { p: [mx, 0.5 * scale, mz], s: [1.05 * scale, 1.35 * scale, 0.6 * scale], r: [0, face, 0], tex: DETAIL.none }));
  if (bones) {
    for (let i = 0; i < 12; i++) {
      const [bx, bz] = at(x, z, face, (r() - 0.5) * 4.5, 2 * scale + r() * 3.4);
      const g = [smooth(cyl(0.035, 0.035, 0.5, 6), "#b9ae96", [0, 0, 0], 1, undefined, DETAIL.none, [0, 0, Math.PI / 2]), smooth(ball(0.065), "#c9bfa8", [0.26, 0, 0]), smooth(ball(0.065), "#c9bfa8", [-0.26, 0, 0])];
      for (const q of g) p.push(placed(q, [bx, 0.05, bz], 1, r() * 6));
    }
    const [sx, sz] = at(x, z, face, 1.5, 2.6 * scale);
    p.push(smooth(ball(0.24), "#c9bfa8", [sx, 0.2, sz], [1, 0.9, 1.25]), smooth(ball(0.13), "#b9ae96", [sx, 0.12, sz + 0.3], [0.9, 0.7, 1.3]));
    for (const s of [-1, 1]) p.push(smooth(ball(0.06), "#1a1418", [sx + s * 0.1, 0.24, sz + 0.2]));
  }
  add(S, p);
  S.shade(x, z, 5 * scale, 0.75);
  S.bare(x, z, 4 * scale);
}

// ------------------------------------------------------------------ cachoeira na nascente do rio
function waterfall(S: Site) {
  const [x, z] = LANDMARKS.fall;
  const r = rng(212);
  const p: Geo[] = [];
  const H = 11;
  const rock = (dx: number, y: number, dz: number, sx: number, sy: number, sz: number, solid = true) => {
    p.push(placed(boulder(Math.floor(r() * 900), 3, "#686460", "#9d978e", "#55803a", 1), [x + dx, y, z + dz], [sx, sy, sz], r() * 6));
    if (solid) S.block(x + dx, z + dz, Math.max(sx, sz) * 0.85);
  };
  for (const s of [-1, 1]) {
    rock(-3.6, 3.2, s * 5.0, 3.2, 5.2, 2.9);
    rock(-3.0, 8.2, s * 4.8, 2.9, 3.4, 2.5, false);
    rock(-1.2, 1.2, s * 8.4, 2.6, 3.0, 2.6);
    rock(-5.0, 6.0, s * 9.2, 3.6, 5.0, 3.6);
    rock(0.4, 0.3, s * 4.2, 1.1, 1.0, 1.2);
    rock(-3.6, 11.0, s * 3.6, 1.7, 1.3, 1.5, false);
    rock(-4.6, 2.6, s * 13.2, 3.2, 3.8, 3.2);
  }
  rock(-5.6, 4.4, 0, 3.6, 7.2, 4.0);
  rock(1.7, 0.1, 1.2, 0.7, 0.6, 0.8, false);
  rock(1.4, 0.05, -1.6, 0.8, 0.55, 0.7, false);
  add(S, p);
  // lençol d'água: faixa curva com véus brancos correndo pra baixo
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const NX = 10, NY = 16;
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const u = i / NX - 0.5, v = j / NY;
      const w = 4.6 + v * 1.5;
      pos.push(x - 2.7 + 2.5 * Math.pow(v, 0.45) + Math.cos(u * 9) * 0.14, H * (1 - v) - 0.1, z + u * w);
      uv.push(u + 0.5, v);
    }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i;
    idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uTime: LOOK.uTime },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vU;
      float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.0); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float t = uTime * 1.7;
        float a = n(vec2(vU.x * 16.0, vU.y * 2.6 - t)) * 0.6 + n(vec2(vU.x * 42.0, vU.y * 5.0 - t * 1.5)) * 0.4;
        float edge = smoothstep(0.0, 0.1 + 0.08 * n(vec2(vU.y * 6.0 - t, 1.0)), vU.x) * smoothstep(1.0, 0.9 - 0.08 * n(vec2(vU.y * 6.0 - t, 7.0)), vU.x);
        float white = smoothstep(0.38, 0.72, a + vU.y * vU.y * 0.3);
        vec3 c = mix(vec3(0.1, 0.32, 0.38), vec3(0.86, 0.94, 0.97), white);
        gl_FragColor = vec4(c, edge * (0.72 + white * 0.28));
      }`,
  }));
  m.renderOrder = 2;
  S.g.add(m);
  for (let i = 0; i < 4; i++) S.mist.push([x + 0.6, 0.3, z - 2.2 + i * 1.45]);
  const f: Geo[] = [];
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1;
    f.push(placed(rosette(i + 60, i % 3 ? CELL.fern : CELL.broad, "green", 8, 1.0, 0.55, 1.2), [x + 1 + r() * 4, 0, z + s * (4.8 + r() * 4)], 1 + r() * 0.5, r() * 6));
  }
  add(S, f, 0, 0, 0, S.leaf);
}

// ------------------------------------------------------------------ carvalho ancião
function greatOak(S: Site) {
  const [x, z] = LANDMARKS.oak;
  const o = oak(41, "green", true);
  const s = 6.6;
  const m = new THREE.Matrix4().makeScale(s, s * 0.92, s);
  add(S, [o.wood!.applyMatrix4(m)], x, z);
  add(S, [o.leaves.applyMatrix4(m)], x, z, 0, S.leaf);
  S.block(x, z, 1.9);
  S.shade(x, z, 11, 0.6);
  S.bare(x, z, 2.6);
  const p: Geo[] = [];
  const r = rng(9);
  // raízes grossas
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + r() * 0.4, d = 2.6 + r() * 1.7;
    p.push(tube([[Math.cos(a) * 1.0, 1.1, Math.sin(a) * 1.0], [Math.cos(a) * 1.9, 0.32, Math.sin(a) * 1.9], [Math.cos(a + 0.2) * d, 0.02, Math.sin(a + 0.2) * d], [Math.cos(a + 0.3) * (d + 0.9), -0.25, Math.sin(a + 0.3) * (d + 0.9)]], [0.5, 0.32, 0.18, 0.05], "#5c4632", "#7a5e42", 8, 0, DETAIL.bark, i));
  }
  // balanço, bancos e lanternas penduradas
  for (const sx of [-0.45, 0.45]) p.push(piece(cyl(0.02, 0.02, 7.4, 5), "#b89a68", { p: [5.2 + sx, 4.35, 1.4] }));
  p.push(piece(box(1.15, 0.08, 0.42), W1, { p: [5.2, 0.68, 1.4], top: WT }));
  for (const [a, d] of [[2.4, 5.4], [3.9, 5.8], [5.3, 5.2]] as const) {
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
    const q = [piece(box(2.0, 0.12, 0.5), W1, { p: [0, 0.52, 0], top: WT }), piece(box(0.2, 0.5, 0.42), STONE, { p: [-0.75, 0.25, 0], top: STONE_T }), piece(box(0.2, 0.5, 0.42), STONE, { p: [0.75, 0.25, 0], top: STONE_T })];
    const mm = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(bx, 0, bz);
    for (const g of q) p.push(g.applyMatrix4(mm));
    S.block(x + bx, z + bz, 0.7);
  }
  for (const [a, d, y] of [[0.4, 4.4, 5.4], [1.9, 5.0, 5.9], [3.2, 4.2, 5.2], [4.6, 5.2, 6.0], [5.7, 3.6, 5.0]] as const) {
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d;
    p.push(piece(cyl(0.012, 0.012, 3.0, 4), "#3a2a20", { p: [lx, y + 1.7, lz] }), piece(box(0.3, 0.06, 0.3), IRON, { p: [lx, y + 0.2, lz] }), piece(box(0.3, 0.05, 0.3), IRON, { p: [lx, y - 0.2, lz] }), piece(box(0.22, 0.34, 0.22), "#ffd88a", { p: [lx, y, lz], tex: DETAIL.none }), piece(new THREE.ConeGeometry(0.24, 0.18, 4), IRON, { p: [lx, y + 0.32, lz], r: [0, 0.785, 0] }));
  }
  add(S, p, x, z);
}

// ------------------------------------------------------------------ cabana do pescador e ponte
function lakeside(S: Site) {
  const [x, z] = LANDMARKS.hut;
  const ry = 0;
  const p: Geo[] = [];
  // pilha de redes, remos, peixes secando
  for (const s of [-1, 1]) p.push(piece(cyl(0.05, 0.06, 1.9, 6), W2, { p: [4.4 + s * 1.2, 0.95, 1.4] }));
  p.push(piece(box(2.6, 0.06, 0.06), W2, { p: [4.4, 1.82, 1.4] }));
  for (let i = 0; i < 7; i++) p.push(smooth(ball(0.12), "#8aa0b0", [3.5 + i * 0.3, 1.52, 1.4], [0.45, 1.7, 0.8], "#d0dce4", DETAIL.metal), piece(new THREE.ConeGeometry(0.09, 0.14, 4), "#7a90a0", { p: [3.5 + i * 0.3, 1.28, 1.4], s: [0.4, 1, 1] }));
  p.push(placed(barrelGeo(8), [-2.0, 0, 3.0]), placed(crateGeo(9), [-3.3, 0, 1.6], 1, 0.4), placed(woodpileGeo(6), [-3.9, 0, -0.6], 1, 1.57));
  for (const s of [0, 1]) p.push(smooth(cyl(0.03, 0.03, 2.4, 6), WT, [2.6 + s * 0.2, 1.2, 2.45], 1, undefined, DETAIL.wood, [-0.12, 0, 0.05 - s * 0.12]), piece(box(0.18, 0.55, 0.04), W1, { p: [2.65 + s * 0.35, 2.35, 2.35], r: [-0.12, 0, 0.05 - s * 0.12] }));
  add(S, p, x, z, ry);
  for (const [a, b] of [[4.4, 1.4], [-3.4, 0.6], [-2, 3]] as const) S.block(...at(x, z, ry, a, b), a > 4 ? 1.0 : 0.6);
  S.shade(x, z, 5, 0.75);
  S.bare(x, z, 3.6);
  // píer: lampião na ponta, balde e vara
  const q: Geo[] = [];
  const tip = (t: number, s: number): [number, number] => [PIER.x + PIER.fx * t + PIER.fz * s, PIER.z + PIER.fz * t - PIER.fx * s];
  const [lx, lz] = tip(PIER.len - 0.4, 0.75);
  q.push(piece(cyl(0.05, 0.06, 2.2, 6), W3, { p: [lx, 1.0, lz] }), piece(box(0.22, 0.28, 0.22), "#ffd88a", { p: [lx, 2.2, lz], tex: DETAIL.none }), piece(new THREE.ConeGeometry(0.22, 0.16, 4), IRON, { p: [lx, 2.42, lz], r: [0, 0.785, 0] }));
  const [bx, bz] = tip(PIER.len - 1.6, -0.55);
  q.push(smooth(cyl(0.17, 0.13, 0.28, 10), W1, [bx, 0.3, bz], 1, WT, DETAIL.wood), smooth(ball(0.1), "#8aa0b0", [bx, 0.45, bz], [0.5, 1.2, 0.7], "#d0dce4", DETAIL.metal));
  add(S, q);
  // cabeceiras de pedra e lampiões na ponte
  const b: Geo[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lxx = sx * (BRIDGE.halfW + 0.55), lzz = sz * (BRIDGE.halfLen + 0.1);
    for (let i = 0; i < 4; i++) b.push(piece(box(0.75 - (i === 3 ? -0.12 : 0), 0.42, 0.75 - (i === 3 ? -0.12 : 0)), STONE, { p: [lxx, 0.18 + i * 0.4, lzz], top: STONE_T, jitter: 0.03, seed: i + sx * 3 + sz, moss: "#64843a" }));
    b.push(piece(box(0.24, 0.32, 0.24), "#ffd88a", { p: [lxx, 1.85, lzz], tex: DETAIL.none }), piece(box(0.32, 0.05, 0.32), IRON, { p: [lxx, 1.67, lzz] }), piece(new THREE.ConeGeometry(0.27, 0.2, 4), IRON, { p: [lxx, 2.1, lzz], r: [0, 0.785, 0] }));
    S.block(...at(BRIDGE.x, BRIDGE.z, BRIDGE.ang, lxx, lzz), 0.5);
  }
  add(S, b, BRIDGE.x, BRIDGE.z, BRIDGE.ang);
}

// ------------------------------------------------------------------ beira de estrada
function roadside(S: Site) {
  const r = rng(808);
  const p: Geo[] = [];
  // muretas baixas de pedra solta em trechos
  for (const [z0, z1, side] of [[424, 412, 1], [396, 384, -1], [340, 326, 1], [318, 306, -1], [280, 268, 1], [226, 212, -1], [176, 164, 1], [140, 130, -1], [2, -12, 1], [-28, -40, -1], [-112, -124, 1], [-176, -190, -1], [-240, -254, 1], [-306, -318, -1], [-356, -370, 1], [-444, -456, -1]] as const) {
    for (let z = z0; z > z1; z -= 0.62) {
      const x = roadX(z) + side * 3.3;
      const gap = Math.min(1, (z0 - z) / 1.5, (z - z1) / 1.5);
      for (let j = 0; j < 3; j++) {
        if (r() > 0.45 + gap * 0.6 - j * 0.12) continue;
        p.push(piece(box(0.68, 0.26, 0.5), r() < 0.5 ? "#8a868a" : "#928a80", { p: [x + (r() - 0.5) * 0.08, 0.1 + j * 0.25, z + (j % 2) * 0.3], r: [0, Math.PI / 2 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.08], top: "#b4b0ae", jitter: 0.06, seed: Math.floor(r() * 999), moss: "#64843a" }));
      }
      if (Math.round(z * 10) % 2 === 0) S.block(x, z, 0.4);
      S.bare(x, z, 0.5);
    }
  }
  // marcos de légua
  for (const z of [400, 312, 236, 160, 60, -24, -100, -168, -262, -346, -420]) {
    const x = roadX(z) - 2.9;
    p.push(piece(box(0.5, 1.0, 0.32), "#9a969a", { p: [x, 0.45, z], top: "#c0bcbe", jitter: 0.03, moss: "#64843a" }), piece(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 10, 1, false, 0, Math.PI), "#b0acae", { p: [x, 0.94, z], r: [Math.PI / 2, 0, Math.PI / 2] }));
    S.block(x, z, 0.35);
  }
  // carroça tombada: sinal de que o norte é perigoso
  {
    const z = -224, x = roadX(z) + 5.2;
    const q: Geo[] = [];
    q.push(piece(box(1.5, 0.12, 2.6), W1, { p: [0, 0.75, 0], r: [0, 0, 1.15], top: WT }), piece(box(0.08, 0.6, 2.6), W2, { p: [0.55, 1.35, 0], r: [0, 0, 1.15] }), piece(box(0.08, 0.6, 2.6), W2, { p: [-0.45, 0.3, 0], r: [0, 0, 1.15] }));
    q.push(smooth(new THREE.TorusGeometry(0.5, 0.07, 6, 16), W3, [-0.95, 0.75, 0.8], 1, undefined, DETAIL.wood, [0, 1.2, 0.3]), smooth(new THREE.TorusGeometry(0.5, 0.07, 6, 16), W3, [1.9, 0.08, 1.6], 1, undefined, DETAIL.wood, [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 4; k++) q.push(piece(box(0.05, 0.95, 0.06), W2, { p: [1.9, 0.08, 1.6], r: [Math.PI / 2, 0, k * 0.785] }));
    q.push(placed(crateGeo(5), [1.6, 0, -0.8], 1, 0.7), placed(crateGeo(6), [2.3, -0.1, 0.1], 0.9, 1.9, 0.3), placed(barrelGeo(5), [1.4, 0.3, 0.7], 1, 0.3, Math.PI / 2), sack("#c8b48a", [2.6, 0, -1.1]));
    for (const [ax, ay, az, rx] of [[0.1, 1.5, 0.6, 0.5], [-0.2, 1.4, -0.5, -0.3]] as const) q.push(smooth(cyl(0.014, 0.014, 0.8, 5), WT, [ax, ay, az], 1, undefined, DETAIL.wood, [rx, 0, -0.6]), piece(new THREE.ConeGeometry(0.05, 0.16, 3), "#c8303c", { p: [ax + 0.24, ay + 0.34, az + rx * 0.3], r: [rx, 0, -0.6] }));
    add(S, q, x, z, 0.4);
    S.block(x, z, 1.2);
    S.block(...at(x, z, 0.4, 1.8, 0), 1.0);
    S.shade(x, z, 3, 0.7);
  }
  add(S, p);
}

// ------------------------------------------------------------------ cenas do campo
// Cada área do vale tem uma cena pequena que conta alguma coisa. Tudo aqui é sólido (solid.ts).
function scenes(S: Site) {
  const r = rng(515);
  const log = (len: number, rad: number, p: V3, ry: number): Geo[] => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(...p);
    return [smooth(cyl(rad, rad * 1.06, len, 11), "#6a4c35", [0, rad, 0], 1, "#8a6a4a", DETAIL.bark, [0, 0, Math.PI / 2]), ...[-1, 1].map((s) => pc(cyl(rad * 0.93, rad * 0.93, 0.05, 11).rotateZ(Math.PI / 2), "#c79a63", [s * (len / 2 + 0.01), rad, 0], { surf: SURF.madeira, top: "#e2bd88" }))].map((g) => g.applyMatrix4(m));
  };
  // serraria na orla da mata: pilha de toras, cavalete com serra e tábuas
  {
    const [x, z] = NOVOS.serraria, p: Geo[] = [];
    for (const [i, y] of [[0, 0], [1, 0], [2, 0], [0.5, 0.62], [1.5, 0.62], [1, 1.24]] as const) p.push(...log(4.2, 0.36, [0, y, i * 0.76 - 0.76], 0));
    for (const s of [-1, 1]) p.push(pc(box(0.16, 1.1, 0.16, 0.03), C.dark, [s * 1.4, 0.5, 1.35], { top: C.darkT }));
    for (const s of [-1, 1]) for (const a of [-1, 1]) p.push(pc(box(0.12, 1.3, 0.12, 0.02), C.oak, [5 + s * 0.8, 0.5, 1 + a * 0.24], { r: [a * 0.42, 0, 0], top: C.oakT }));
    p.push(...log(2.6, 0.2, [5, 0.82, 1], 0), pc(box(1.1, 0.34, 0.03, 0.01), "#b8c0cc", [5.2, 1.5, 1], { surf: SURF.ferro, top: "#e6ecf4" }), pc(box(0.1, 0.3, 0.08), C.oak, [5.8, 1.52, 1], { top: C.oakT }));
    for (let i = 0; i < 6; i++) p.push(pc(box(3.0, 0.09, 0.34, 0.02), C.plank, [4.8 + (i % 2) * 0.12, 0.08 + i * 0.1, -1.8 + (i % 3) * 0.05], { r: [0, (i % 2) * 0.05, 0], top: C.plankT, seed: i, vary: 0.1 }));
    p.push(placed(woodpileGeo(31), [-3.4, 0, 1.6], 1, 1.4), placed(barrelGeo(32), [7.4, 0, -1.4]));
    add(S, p, x, z);
    for (const [dx, dz, q] of [[0, 0, 2.6], [5, 1, 1.6], [4.8, -1.8, 1.8]] as const) S.shade(x + dx, z + dz, q, 0.6), S.bare(x + dx, z + dz, q);
  }
  // casa abandonada na Campina: paredes quebradas, chaminé de pé e hera
  {
    const [x, z] = [-176, 386], p: Geo[] = [], lv: Geo[] = [];
    const run = (x0: number, z0: number, x1: number, z1: number, hs: number[]) =>
      hs.forEach((h, i) => {
        const t = hs.length > 1 ? i / (hs.length - 1) : 0;
        if (h > 0) p.push(wall(z0 === z1 ? 1.02 : 0.42, h, z0 === z1 ? 0.42 : 1.02, SURF.alvenaria, "#81776b", "#a59a8b", [x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t], 0.06));
      });
    run(-3, -2, 3, -2, [2.4, 2.6, 2.1, 1.5, 1.8, 1.1, 0.7]);
    run(-3, -1, -3, 2, [2.2, 1.6, 1.0, 0.7]);
    run(3, -1, 3, 2, [0.6, 0, 0.8, 1.0]);
    run(-2, 2, 2, 2, [0.6, 0, 0, 0.9, 1.1]);
    p.push(wall(1.1, 4.2, 0.95, SURF.tijolo, C.brick, C.brickT, [-1, 2.1, -2.2], 0.05), pc(box(1.3, 0.16, 1.15, 0.04), C.cut, [-1, 4.2, -2.2], { surf: SURF.pedra, top: C.cutT }));
    for (let i = 0; i < 5; i++) p.push(pc(box(0.18, 0.16, 2.4 + r() * 1.4, 0.03), C.dark, [-1.6 + i * 0.85, 0.25 + r() * 0.5, 0.2 + r() * 0.4], { r: [0.12 + r() * 0.25, r() * 1.2 - 0.6, 0], top: C.darkT, seed: i }));
    for (let i = 0; i < 9; i++) p.push(pc(box(0.42, 0.3, 0.36, 0.06), "#81776b", [-3 + r() * 6, 0.12, 2.8 + r() * 1.4], { r: [r(), r() * 3, 0], surf: SURF.pedra, top: "#a59a8b", seed: i }));
    lv.push(placed(ivyPatch(61, 2.4, 2.1), [-2, 2.3, -1.74], 1, Math.PI), placed(ivyPatch(62, 1.8, 1.6), [1, 1.6, -1.74], 1, Math.PI), placed(rosette(63, CELL.fern, "green", 8, 0.6, 0.5, 1.2), [1, 0, 0.6]), placed(rosette(64, CELL.fern, "deep", 8, 0.6, 0.5, 1.2), [-2, 0, 1]));
    add(S, p, x, z);
    add(S, lv, x, z, 0, S.leaf);
    S.shade(x, z, 5, 0.55);
    S.bare(x, z, 3);
  }
  // cemitério velho, perto da cripta do Urso-Rei
  {
    const [x, z] = NOVOS.cemiterio, p: Geo[] = [], lv: Geo[] = [];
    for (let i = 0; i < 9; i++) {
      const gx = (i % 3) * 2 - 2, gz = Math.floor(i / 3) * 2 - 2, tilt = (r() - 0.5) * 0.22;
      if (i === 4) p.push(pc(box(1.1, 0.4, 1.1, 0.06), C.cut, [gx, 0.18, gz], { surf: SURF.pedra, top: C.cutT }), pc(box(0.24, 1.9, 0.24, 0.05), C.cut, [gx, 1.3, gz], { surf: SURF.pedra, top: C.cutT }), pc(box(1.0, 0.24, 0.24, 0.05), C.cut, [gx, 1.65, gz], { surf: SURF.pedra, top: C.cutT }));
      else p.push(pc(arch(0.72, 1.05 + r() * 0.2, 0.2), "#87827c", [gx, -0.04, gz], { r: [tilt * 0.5, (r() - 0.5) * 0.3, tilt], surf: SURF.pedra, top: "#aaa49c", seed: i }), pc(box(0.8, 0.12, 1.3, 0.05), "#5c4a36", [gx, 0.03, gz + 0.85], { surf: SURF.terra, top: "#6f5b40" }));
      if (i % 3 === 0) lv.push(placed(standing(CELL.lavender, 0.6, 0.5, 2, "#ffffff", "#ffffff", i), [gx + 0.3, 0, gz + 0.5]));
    }
    lowWall(p, S, [[-5, -4], [5, -4]], 41, x, z);
    lowWall(p, S, [[-5, -3], [-5, 4]], 43, x, z);
    lowWall(p, S, [[5, -3], [5, 1]], 47, x, z);
    add(S, p, x, z);
    add(S, lv, x, z, 0, S.leaf).castShadow = false;
    S.shade(x, z, 5, 0.5);
  }
  // atalaia de madeira nas Colinas do Leste
  {
    const [x, z] = NOVOS.atalaia, p: Geo[] = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pc(box(0.24, 5.0, 0.24, 0.04), C.dark, [a * 1.45, 2.45, b * 1.45], { r: [b * -0.05, 0, a * 0.05], top: C.darkT }), pc(box(0.17, 1.9, 0.17, 0.03), C.dark, [a * 1.35, 5.3, b * 1.35], { top: C.darkT }));
    for (const s of [-1, 1]) for (const t of [-1, 1]) p.push(pc(box(0.13, 3.6, 0.13, 0.02), C.oak, [0, 2.2, s * 1.5], { r: [0, 0, t * 0.86], top: C.oakT }), pc(box(0.13, 3.6, 0.13, 0.02), C.oak, [s * 1.5, 2.2, 0], { r: [t * 0.86, 0, 0], top: C.oakT }));
    for (let i = 0; i < 9; i++) p.push(pc(box(0.38, 0.12, 3.6, 0.02), C.plank, [-1.6 + i * 0.4, 4.45, 0], { top: C.plankT, seed: i, vary: 0.1 }));
    for (const s of [-1, 1]) p.push(pc(box(3.3, 0.14, 0.12, 0.02), C.oak, [0, 5.3, s * 1.45], { top: C.oakT }), pc(box(0.12, 0.14, 3.3, 0.02), C.oak, [s * 1.45, 5.3, 0], { top: C.oakT }));
    p.push(spire(2.7, 1.7, 4, "lasca", [0, 6.2, 0], 5, Math.PI / 4), pc(cyl(0.04, 0.05, 1.4, 6), C.dark, [0, 8.4, 0], { surf: SURF.madeira }));
    const f = new THREE.PlaneGeometry(1.2, 0.65, 8, 1), fp = f.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 4) * 0.09);
    p.push(pc(f, "#a33a2e", [0.62, 8.7, 0], { surf: SURF.pano, top: "#cf5a48", vary: 0 }));
    for (const s of [-1, 1]) p.push(pc(box(0.09, 4.9, 0.09, 0.02), C.oak, [0.75 + s * 0.24, 2.3, 1.95], { r: [-0.1, 0, 0], top: C.oakT }));
    for (let i = 0; i < 11; i++) p.push(pc(box(0.52, 0.07, 0.07, 0.01), C.plank, [0.75, 0.35 + i * 0.4, 2.14 - i * 0.04], { top: C.plankT }));
    p.push(placed(crateGeo(51), [-2.6, 0, 1.4], 1, 0.5), placed(barrelGeo(52), [-2.6, 0, 0.2]), sack("#c8b48a", [2.6, 0, 1.0]));
    add(S, p, x, z);
    S.lamps.push([x, 5.4, z + 1.5]);
    S.shade(x, z, 3.4, 0.65);
    S.bare(x, z, 2.6);
  }
  // carro de feno esquecido no trigal pequeno
  {
    const p: Geo[] = [];
    p.push(pc(box(1.9, 0.14, 3.0, 0.03), C.plank, [0, 0.8, 0], { top: C.plankT }));
    for (const s of [-1, 1]) {
      for (const y of [1.05, 1.3]) p.push(pc(box(0.08, 0.14, 3.0, 0.02), C.oak, [s * 0.95, y, 0], { top: C.oakT }));
      p.push(smooth(new THREE.TorusGeometry(0.62, 0.075, 7, 20), C.dark, [s * 1.12, 0.62, -0.2], 1, C.darkT, DETAIL.wood, [0, Math.PI / 2, 0]), smooth(ball(0.13), C.iron, [s * 1.14, 0.62, -0.2]));
      for (let k = 0; k < 4; k++) p.push(pc(box(0.05, 1.16, 0.07, 0.01), C.oak, [s * 1.12, 0.62, -0.2], { r: [k * 0.785, 0, 0], top: C.oakT }));
      p.push(pc(box(0.1, 0.1, 2.0, 0.02), C.oak, [s * 0.4, 0.52, 2.3], { r: [0.28, 0, 0], top: C.oakT }));
    }
    p.push(pc(box(1.7, 0.75, 2.8, 0.2), "#8a6c30", [0, 1.2, 0], { surf: SURF.palha, top: "#a8873f" }), pc(box(1.2, 0.5, 2.0, 0.2), "#937335", [0.05, 1.68, -0.1], { r: [0, 0.12, 0], surf: SURF.palha, top: "#b8954a" }));
    for (let i = 0; i < 46; i++) p.push(pc(box(0.035, 0.035, 0.5 + r() * 0.4, 0.005), "#9a7a38", [(r() - 0.5) * 1.9, 1.25 + r() * 0.72, (r() - 0.5) * 2.9], { r: [(r() - 0.5) * 1.4, r() * 6, 0], tex: 0, top: "#cfae62", seed: i }));
    p.push(pc(cyl(0.035, 0.035, 1.9, 6), C.plankT, [0.5, 1.9, 0.6], { r: [0.5, 0, 0.35], surf: SURF.madeira }));
    add(S, p, 62, 250, 0.5);
    S.shade(62, 250, 2.6, 0.6);
    S.bare(62, 250, 1.8);
  }
  // roda de cogumelos gigantes no Bosque dos Ursos
  {
    const [x, z] = NOVOS.cogumelos, p: Geo[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283, h = 0.55 + ((i * 5) % 4) * 0.22, gx = Math.round(Math.cos(a) * 3), gz = Math.round(Math.sin(a) * 3), c = i % 3 === 1 ? ["#7c5230", "#a87a4a"] : ["#7e2a24", "#a8443a"];
      p.push(smooth(lathe([[0.001, 0], [0.24, 0], [0.17, h * 0.5], [0.15, h]], 12), "#d9cbb0", [gx, 0, gz], 1, "#f4ead4", DETAIL.none), smooth(lathe([[0.5 + h * 0.2, 0], [0.54 + h * 0.2, 0.07], [0.46 + h * 0.17, 0.2], [0.28 + h * 0.1, 0.34], [0.12, 0.42], [0.001, 0.44]], 18), c[0], [gx, h * 0.92, gz], 1, c[1], DETAIL.none), smooth(lathe([[0.15, 0.02], [0.5 + h * 0.2, 0]], 18), "#b9a688", [gx, h * 0.92, gz], 1, undefined, DETAIL.none));
      for (let k = 0; k < 6; k++) p.push(smooth(ball(0.085 + (k % 3) * 0.025), "#d6c8ac", [gx + Math.cos(k * 1.05 + i) * (0.24 + (k % 2) * 0.17), h * 0.92 + (k % 2 ? 0.24 : 0.35), gz + Math.sin(k * 1.05 + i) * (0.24 + (k % 2) * 0.17)], [1, 0.45, 1], "#efe4cc", DETAIL.none));
    }
    p.push(placed(boulder(66, 3, "#6b6761", "#a09a90", "#5e8a3a", 1), [0, 0.35, 0], [0.9, 0.7, 0.8]));
    add(S, p, x, z);
    S.bare(x, z, 2.4);
    S.shade(x, z, 4, 0.45);
  }
  // acampamento de bandido largado às pressas, a oeste da estrada depois da ponte
  {
    const [x, z] = NOVOS.bandidos, p: Geo[] = [];
    for (let i = 0; i < 9; i++) p.push(placed(boulder(80 + i, 1, "#6e6862", "#9d958b", null), [Math.cos(i * 0.7) * 0.7, 0.05, Math.sin(i * 0.7) * 0.7], 0.18 + (i % 3) * 0.03, i));
    for (let i = 0; i < 4; i++) p.push(smooth(cyl(0.06, 0.08, 0.9, 7), "#241a16", [Math.cos(i * 1.57) * 0.15, 0.16, Math.sin(i * 1.57) * 0.15], 1, "#4a342a", DETAIL.bark, [Math.sin(i * 1.57) * -1.1, 0, Math.cos(i * 1.57) * 1.1]));
    p.push(...log(2.2, 0.27, [0.2, 0, -2], 0.1));
    for (const [dx, dz, ry, c, t] of [[-2.6, 0.4, 0.3, "#7a3a34", "#a35a4e"], [2.4, 0.8, -0.5, "#4a5a40", "#74865e"]] as const) p.push(pc(box(0.9, 0.12, 1.9, 0.05), c, [dx, 0.08, dz], { r: [0, ry, 0], surf: SURF.pano, top: t }), pc(box(0.7, 0.2, 0.4, 0.08), "#cbbf9f", [dx - Math.sin(ry) * 0.7, 0.18, dz - Math.cos(ry) * 0.7], { r: [0, ry, 0], surf: SURF.pano, top: "#e8dec4" }));
    p.push(placed(crateGeo(53), [3, 0, -1.6], 1, 0.4), placed(crateGeo(54), [2.6, 0.02, -2.6], 0.9, 1.2, 0.5), placed(barrelGeo(55), [-2.6, 0.3, -1.8], 1, 0.5, Math.PI / 2), sack("#c8b48a", [3.6, 0, -0.6]));
    p.push(pc(box(0.09, 1.0, 0.03, 0.01), "#c0c6d0", [-1.2, 0.5, 1.6], { r: [0.2, 0.4, 0.25], surf: SURF.ferro, top: "#eef2f8" }), pc(box(0.34, 0.07, 0.07, 0.02), C.gold, [-1.1, 0.98, 1.68], { r: [0.2, 0.4, 0.25], top: C.goldT }));
    add(S, p, x, z);
    S.shade(x, z, 2.6, 0.5);
    S.bare(x, z, 2.2);
  }
  // árvore gigante tombada, atravessada na orla
  {
    const [x, z] = [-352, 296], p: Geo[] = [tube([[-3.7, 0.62, 0], [-1.5, 0.6, 0.08], [1, 0.5, -0.05], [3.2, 0.42, 0.1], [4.6, 0.55, 0.35]], [0.78, 0.66, 0.56, 0.44, 0.2], "#5c4632", "#80624a", 12, 0, DETAIL.bark, 3)], lv: Geo[] = [];
    for (const [bx, bz, a] of [[0.4, 0.4, 0.9], [1.9, -0.35, -1.0], [2.9, 0.35, 0.8], [-0.8, -0.5, -0.7]] as const) p.push(tube([[bx, 0.7, bz], [bx + 0.5, 1.15, bz + a * 0.7], [bx + 1.1, 1.5, bz + a * 1.2]], [0.17, 0.1, 0.025], "#5c4632", "#80624a", 7, 0, DETAIL.bark, Math.round(bx * 9)));
    for (let i = 0; i < 16; i++) p.push(pc(new THREE.IcosahedronGeometry(1, 1), "#3d5528", [-3.2 + i * 0.42, 1.2 - i * 0.022, (r() - 0.5) * 0.5], { s: [0.22 + r() * 0.2, 0.07, 0.16 + r() * 0.14], tex: 0, top: "#62803c", vary: 0.1, seed: i }));
    for (let i = 0; i < 9; i++) p.push(tube([[-3.6, 0.6, 0], [-4.3, 0.6 + Math.sin(i * 0.7) * 0.7, Math.cos(i * 0.7) * 0.7], [-4.7 - r() * 0.4, 0.6 + Math.sin(i * 0.7) * 1.35, Math.cos(i * 0.7) * 1.35]], [0.2, 0.12, 0.03], "#5c4632", "#7a5e42", 6, 0, DETAIL.bark, i));
    for (const [dx, dy, s] of [[-1, 1.12, 0.3], [0.6, 1.14, 0.4], [2, 1.1, 0.26]] as const) p.push(placed(mushroomGeo(Math.round(dx * 10) + 40), [dx, dy, 0.1], s * 3));
    for (let i = 0; i < 5; i++) lv.push(placed(rosette(i + 90, CELL.fern, "gold", 8, 0.55, 0.5, 1.2), [-2.6 + i * 1.4, 0, 0.95 - (i % 2) * 1.9]));
    add(S, p, x, z);
    add(S, lv, x, z, 0, S.leaf);
    S.shade(x, z, 3, 0.6);
    S.shade(x + 2.4, z, 2, 0.5);
  }
}

// ------------------------------------------------------------------ poleiro de grifo (viagem rápida: sim/data/voo.ts)
// estrado redondo de tronco sobre pedra, ninho de palha, mourão com a argola e a flâmula da cidade; o grifo mesmo é um bicho (voo.ts)
export function poleiro(S: Site, x: number, z: number, cor: string, corT: string) {
  const p: Geo[] = [];
  p.push(drum(2.35, 2.5, 0.3, 20, SURF.alvenaria, "#7c7166", "#a09384", [0, 0, 0]));
  for (let i = 0; i < 11; i++) { const a = -2 + i * 0.4, L = 2 * Math.sqrt(Math.max(0.1, 2.2 * 2.2 - a * a)); p.push(pc(bevel(L, 0.1, 0.37, 0.02), i % 2 ? "#7a5a3a" : "#846242", [0, 0.36, a], { surf: SURF.madeira, top: i % 2 ? "#98744c" : "#a27e54", seed: i })); }
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 * 6.28, r = 1.5 + (i % 3) * 0.1; p.push(pc(cyl(0.05, 0.05, 0.95, 5), i % 2 ? "#a88a4a" : "#c0a05c", [Math.cos(a) * r, 0.47 + (i % 3) * 0.06, Math.sin(a) * r], { r: [Math.PI / 2 + (i % 3) * 0.1, 0, a + 0.2], surf: SURF.palha, top: "#e0c078" })); }
  p.push(pc(cyl(0.1, 0.14, 4.3, 9), C.dark, [-2.0, 2.15, -1.7], { surf: SURF.madeira, top: C.oakT }), pc(bevel(1.7, 0.12, 0.12), C.dark, [-1.3, 4.0, -1.7], { top: C.oakT }), pc(new THREE.TorusGeometry(0.16, 0.03, 6, 14), C.gold, [-1.95, 1.2, -1.5], { surf: SURF.ferro, top: C.goldT }));
  p.push(pc(bevel(1.1, 1.7, 0.05), cor, [-1.2, 3.05, -1.68], { surf: SURF.pano, top: corT }));
  // o desenho da flâmula: uma asa em três penas
  for (let i = 0; i < 3; i++) p.push(pc(bevel(0.62 - i * 0.13, 0.12, 0.03), C.gold, [-1.2 + i * 0.05, 3.3 - i * 0.24, -1.64], { r: [0, 0, 0.4 - i * 0.08], tex: 0, top: C.goldT }));
  p.push(smooth(cyl(0.42, 0.36, 0.42, 14), "#6e4a2c", [2.05, 0.24, 2.1], 1, "#8e6540", DETAIL.wood), smooth(ball(0.13), "#8aa0b0", [1.95, 0.5, 2.05], [0.5, 0.45, 1.7], "#dce8f0", DETAIL.metal), smooth(ball(0.13), "#8aa0b0", [2.2, 0.52, 2.15], [0.5, 0.45, 1.6], "#dce8f0", DETAIL.metal));
  add(S, p, x, z);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.6) S.block(x + i, z + j, 0.45);
  S.block(x + 2, z + 2, 0.45);
  S.shade(x, z, 3.4, 0.7), S.bare(x, z, 3.2);
}

// ------------------------------------------------------------------ Recanto das Ervas: vilarejo de quatro pessoas, que vive de poção
function recanto(S: Site) {
  const p: Geo[] = [], lv: Geo[] = [], r = rng(515);
  // canteiros compridos, um por erva
  const beds: [number, number, number, number, string, string][] = [[-93, 57, 6, CELL.lavender, "#d0d0e0", "#ffffff"], [-93, 60, 6, CELL.daisy, "#e0e0d0", "#ffffff"], [-93, 63, 6, CELL.poppy, "#e0d0d0", "#ffffff"], [-93, 54, 6, CELL.mixed, "#d8e0d0", "#ffffff"]];
  for (const [x, z, w, cel, a, b] of beds) {
    p.push(pc(box(w, 0.26, 1.15, 0.05), "#5e432e", [x, 0.1, z], { surf: SURF.terra, top: "#73553a" }));
    for (const s of [-1, 1]) p.push(pc(box(w + 0.2, 0.32, 0.1), C.oak, [x, 0.13, z + s * 0.6], { top: C.oakT }), pc(box(0.1, 0.32, 1.25), C.oak, [x + s * (w / 2 + 0.05), 0.13, z], { top: C.oakT }));
    for (let i = 0; i < w * 3; i++) lv.push(placed(standing(cel, 0.66, 0.66 + r() * 0.2, 2, a, b, i + z), [x - w / 2 + 0.25 + r() * (w - 0.5), 0.2, z + (r() - 0.5) * 0.7], 1, r() * 6));
    for (let i = -w / 2 + 0.5; i < w / 2; i++) S.block(Math.round(x + i), z, 0.42);
    S.bare(x, z, 2.6);
  }
  // varais de secar: erva em maço, de cabeça pra baixo
  for (const [x, z] of [[-75.4, 51.4], [-64, 67]] as const) {
    for (const s of [-1, 1]) p.push(pc(cyl(0.06, 0.08, 2.0, 7), C.dark, [x + s * 1.9, 1, z], { surf: SURF.madeira, top: C.darkT }));
    p.push(pc(box(4.1, 0.07, 0.07), C.dark, [x, 1.92, z], { top: C.oakT }));
    for (let i = 0; i < 9; i++) p.push(pc(new THREE.ConeGeometry(0.15, 0.62, 7), ["#5a7a3a", "#8a6ab0", "#b8983a"][i % 3], [x - 1.65 + i * 0.41, 1.58, z], { surf: SURF.palha, top: "#3e5228" }));
    S.shade(x, z, 2.2, 0.6);
  }
  // colmeias de palha do Elpídio, num banco comprido
  p.push(pc(box(3.6, 0.1, 0.8), C.plank, [-93, 0.5, 67.4], { top: C.plankT }), ...[-1.5, 0, 1.5].map((k) => pc(box(0.12, 0.5, 0.6), C.dark, [-93 + k, 0.25, 67.4], { top: C.darkT })));
  for (const k of [-1.25, 0, 1.25]) {
    for (let i = 0; i < 5; i++) p.push(smooth(cyl(0.34 - i * 0.055 - (i === 4 ? 0.06 : 0), 0.38 - i * 0.05, 0.17, 12), "#c89a44", [-93 + k, 0.64 + i * 0.16, 67.4], 1, "#ecc46a", DETAIL.grass));
    p.push(pc(cyl(0.07, 0.07, 0.05, 8), "#2a1c14", [-93 + k, 0.76, 67.78], { r: [Math.PI / 2, 0, 0], tex: 0 }));
  }
  // cerca de ripa na frente, banco, cesto e o tacho de fora
  for (let x = -87; x <= -60; x += 0.34) if (Math.abs(x + 82) > 2.4 && Math.abs(x + 68) > 1.6 && Math.abs(x + 75) > 1.6) p.push(pc(box(0.17, 0.72 + ((Math.round(x * 10) * 7) % 5) * 0.015, 0.05), "#a8977c", [x, 0.38, 66], { top: "#c8b898", seed: Math.round(x * 10) }));
  p.push(pc(box(1.9, 0.1, 0.46), C.plank, [-73, 0.5, 63.4], { top: C.plankT }), ...[-0.75, 0.75].map((k) => pc(box(0.12, 0.5, 0.4), C.dark, [-73 + k, 0.25, 63.4], { top: C.darkT })));
  p.push(smooth(cyl(0.3, 0.22, 0.3, 14), "#b08a4a", [-74.6, 0.18, 63.6], 1, "#d8b878", DETAIL.grass), ...[0, 1, 2, 3].map((i) => smooth(ball(0.12), i % 2 ? "#6a9a44" : "#8a6ab0", [-74.6 + Math.sin(i * 1.6) * 0.13, 0.38, 63.6 + Math.cos(i * 1.6) * 0.13], [1, 0.6, 1], "#c0e080", DETAIL.foliage)));
  for (let i = 0; i < 9; i++) p.push(placed(boulder(700 + i, 1, "#6e685f", "#9c958a", null), [-76.5 + Math.cos(i * 0.7) * 0.72, 0.05, 64.6 + Math.sin(i * 0.7) * 0.72], 0.22, i));
  p.push(smooth(lathe([[0.001, 0], [0.3, 0.04], [0.46, 0.28], [0.42, 0.54], [0.48, 0.58], [0.4, 0.58], [0.36, 0.46], [0.001, 0.44]], 18), "#2c2a30", [-76.5, 0.42, 64.6], 1, "#55525e", DETAIL.metal), pc(cyl(0.37, 0.37, 0.02, 18), "#3e2458", [-76.5, 0.9, 64.6], { tex: 0, top: "#5a3a7c" }));
  S.flame([-76.5, 0.05, 64.35], 0.26, 1), S.block(-76, 65, 0.6), S.block(-77, 65, 0.6), S.block(-76, 64, 0.5), S.block(-77, 64, 0.5);
  for (const [x, z] of [[-79, 67.4], [-62.4, 64]] as const) {
    p.push(pc(cyl(0.055, 0.075, 2.5, 8), C.iron, [x, 1.25, z], { surf: SURF.ferro, top: C.ironT }), ...lantern(x, 2.1, z - 0.2));
    S.block(x, z, 0.35), S.lamps.push([x, 2.1, z + 0.1]);
  }
  add(S, p), add(S, lv, 0, 0, 0, S.leaf).castShadow = false;
  for (const [x, z, q] of [[-75, 62, 4.5], [-82, 65, 3.4], [-68, 66, 3.2], [-75, 68, 3]] as const) S.bare(x, z, q);
}

// os dois postos da praça: a bigorna do Brás (reforço) e o balcão da Valéria (leilão). Um de cada lado, encostados nas casas, fora do caminho
function postos(S: Site) {
  const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = C.iron, t = "#a4aab8") => pc(g, c, p, { surf: SURF.ferro, top: t, r }), pau = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => pc(box(w, h, d, 0.02), C.oak, p, { surf: SURF.madeira, top: C.oakT, r });
  { // Brás: cepo e bigorna na frente dele, tina de têmpera, braseiro e a placa do martelo
    const p: Geo[] = [], x = 16.05, z = 137.2;
    p.push(smooth(cyl(0.34, 0.4, 0.5, 14), "#6a4a30", [x, 0.25, z], 1, "#9a7650", DETAIL.bark), ferro(box(0.3, 0.16, 0.26, 0.03), [x, 0.58, z]), ferro(box(0.72, 0.17, 0.3, 0.03), [x, 0.74, z]), ferro(new THREE.ConeGeometry(0.12, 0.4, 9).rotateZ(-Math.PI / 2), [x + 0.54, 0.75, z]), ferro(box(0.5, 0.035, 0.08), [x - 0.05, 0.85, z], [0, 0.25, 0], "#e0622a", "#ffb060"));
    p.push(smooth(cyl(0.36, 0.31, 0.6, 16), "#6e4a2c", [x + 0.6, 0.3, z + 1.5], 1, "#8e6540", DETAIL.wood), smooth(cyl(0.32, 0.32, 0.03, 16), "#234a58", [x + 0.6, 0.58, z + 1.5], 1, "#5a98a8"), ...[0.16, 0.46].map((y) => ferro(new THREE.TorusGeometry(0.355, 0.02, 6, 20).rotateX(Math.PI / 2), [x + 0.6, y, z + 1.5])));
    p.push(ferro(lathe([[0.001, 0.34], [0.2, 0.36], [0.34, 0.5], [0.38, 0.62], [0.33, 0.62], [0.001, 0.5]], 14), [x + 0.55, 0, z - 1.3]), ...[0, 1, 2].map((k) => ferro(cyl(0.025, 0.03, 0.42, 6), [x + 0.55 + Math.cos(k * 2.09) * 0.24, 0.2, z - 1.3 + Math.sin(k * 2.09) * 0.24], [Math.sin(k * 2.09) * 0.16, 0, -Math.cos(k * 2.09) * 0.16])), ...[0, 1, 2, 3, 4, 5].map((k) => pc(new THREE.DodecahedronGeometry(0.1 + (k % 3) * 0.02, 0), k % 2 ? "#ff8a2a" : "#7a2a18", [x + 0.55 + Math.cos(k) * 0.16, 0.6 + (k % 2) * 0.04, z - 1.3 + Math.sin(k) * 0.16], { top: k % 2 ? "#ffd070" : "#c8502a" })));
    p.push(pau(0.12, 2.5, 0.12, [x + 1, 1.25, z - 2.2]), pau(0.9, 0.09, 0.09, [x + 0.65, 2.4, z - 2.2]), pau(0.7, 0.5, 0.05, [x + 0.55, 2.0, z - 2.2]), ferro(box(0.34, 0.14, 0.05), [x + 0.5, 2.1, z - 2.15], [0, 0, 0.5]), pc(box(0.05, 0.36, 0.04), "#c8955c", [x + 0.57, 1.95, z - 2.15], { r: [0, 0, 0.5], top: "#e8bc80" }));
    add(S, p);
    S.block(x, z, 0.42), S.block(x + 0.6, z + 1.5, 0.36), S.block(x + 0.55, z - 1.3, 0.36), S.block(x + 1, z - 2.2, 0.12), S.shade(x, z, 1.1, 0.5);
  }
  { // Valéria: balcão de pano vermelho com o martelinho, a arca do que está à venda e o estandarte
    const p: Geo[] = [], x = -15, z = 138.9;
    p.push(pau(2.3, 0.1, 0.62, [x, 0.98, z]), pau(2.1, 0.86, 0.5, [x, 0.5, z]), pc(box(2.34, 0.05, 0.66, 0.02), "#8a2233", [x, 1.045, z], { surf: SURF.pano, top: "#c8465a" }), pc(box(2.34, 0.4, 0.03, 0.01), "#8a2233", [x, 0.84, z + 0.33], { surf: SURF.pano, top: "#c8465a" }), ...[-1, -0.5, 0, 0.5, 1].map((k) => pc(new THREE.ConeGeometry(0.2, 0.16, 4), "#d8a83e", [x + k * 0.95, 0.58, z + 0.34], { r: [Math.PI, Math.PI / 4, 0], top: "#ffe08a" })));
    p.push(pc(cyl(0.12, 0.13, 0.04, 14), "#6a4a30", [x + 0.55, 1.09, z + 0.05], { top: "#a87a4c" }), pc(cyl(0.05, 0.05, 0.16, 10).rotateZ(Math.PI / 2), "#7a5232", [x + 0.55, 1.17, z + 0.05], { top: "#c8955c" }), pc(cyl(0.014, 0.018, 0.26, 6).rotateX(Math.PI / 2), "#7a5232", [x + 0.55, 1.16, z + 0.2], { top: "#c8955c" }), pc(box(0.42, 0.05, 0.3, 0.01), "#e8dcc0", [x - 0.5, 1.09, z + 0.02], { r: [0, 0.2, 0], top: "#fff8e4" }), ...[0, 1, 2, 3].map((k) => pc(cyl(0.055, 0.055, 0.03, 12), "#c89a3e", [x - 0.02 + (k % 2) * 0.1, 1.085 + k * 0.03, z], { surf: SURF.ferro, top: "#ffe08a" })));
    p.push(pau(0.9, 0.42, 0.5, [x - 1.75, 0.21, z - 0.8]), pc(cyl(0.25, 0.25, 0.9, 12).rotateZ(Math.PI / 2), C.oak, [x - 1.75, 0.42, z - 0.8], { surf: SURF.madeira, top: C.oakT }), ...[-0.3, 0.3].map((k) => ferro(box(0.06, 0.5, 0.54, 0.01), [x - 1.75 + k, 0.27, z - 0.8], [0, 0, 0], "#8a6a30", "#e2bf6a")));
    p.push(pau(0.11, 2.9, 0.11, [x - 1.85, 1.45, z - 2.2]), pau(0.9, 0.07, 0.07, [x - 1.85, 2.75, z - 2.2]), pc(box(0.76, 1.3, 0.03, 0.01), "#8a2233", [x - 1.85, 2.05, z - 2.17], { surf: SURF.pano, top: "#b8384c" }), pc(cyl(0.2, 0.2, 0.03, 18).rotateX(Math.PI / 2), "#d8a83e", [x - 1.85, 2.15, z - 2.14], { surf: SURF.ferro, top: "#ffe08a" }));
    add(S, p);
    for (const k of [-0.8, 0, 0.8]) S.block(x + k, z, 0.52);
    S.block(x - 1.75, z - 0.8, 0.45), S.block(x - 1.85, z - 2.2, 0.12), S.shade(x, z, 1.5, 0.5);
  }
}
export function buildVillage(S: Site) {
  const cid = desloca(S, 0, CIDADE_Z);
  poleiro(cid, 12, 134, "#8a2f3a", "#b84a54");
  recanto(desloca(S, RECANTO.x, RECANTO.z));
  town(cid);
  market(cid);
  postos(cid);
  farm(S);
  camp(S);
  stones(S);
  waterfall(S);
  greatOak(S);
  lakeside(S);
  roadside(S);
  scenes(S);
  ruinTower(S, LANDMARKS.tower[0], LANDMARKS.tower[1], 3.6, 9.5, 2.6, 5);
  valeMarcos(S);
  ruinTower(S, STONES.x + 17, STONES.z - 9, 2.6, 5.2, 3.6, 6);
  den(S, LANDMARKS.bearCave[0], LANDMARKS.bearCave[1], 0, 1.75, 31, true);
  den(S, LANDMARKS.wolfDen[0], LANDMARKS.wolfDen[1], -0.9, 1.25, 57, true);
  // fardos de feno perto dos trigais
  const h: Geo[] = [];
  const hay = hayGeo(4);
  for (const [dx, dz, ry] of [[17, 9, 0.3], [18.4, 9.8, 1.4], [17.6, 11, 2.2], [-17, -9, 0.9], [-18.2, -8.1, 2.0]] as const) {
    h.push(placed(hay, [FARM.x + dx, 0, FARM.z + dz], 1.15, ry));
    S.block(FARM.x + dx, FARM.z + dz, 0.7);
    S.shade(FARM.x + dx, FARM.z + dz, 1.6, 0.6);
  }
  add(S, h);
}
