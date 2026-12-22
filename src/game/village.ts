import * as THREE from "three";
import { DETAIL, stoneBlockTexture } from "./detail";
import { LOOK, animeMaterial } from "./materials";
import { barrelGeo, crateGeo, hayGeo, merge, piece, rng, texturedBox, woodpileGeo } from "./props";
import { CELL, boulder, ivyPatch, oak, placed, rosette, standing, tube } from "./flora";
import { BRIDGE, CAMP, FARM, LANDMARKS, PIER, STONES, WALL_Z, onRoad, roadX } from "../sim/data/vale";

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
  flame(p: V3, size: number, light: number): void; // chama com luz que tremula
  glow: { mesh: THREE.Mesh; base: number }[]; // runas que pulsam
  mist: V3[]; // pontos que soltam névoa (cachoeira)
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
const ball = (r: number) => new THREE.SphereGeometry(r, 9, 6);
const W1 = "#8a6440", W2 = "#6a4a2e", W3 = "#4e3422", WT = "#a88456", IRON = "#4a4a54", STONE = "#8a8790", STONE_T = "#b4b0b6";

// normais suaves pra peças redondas (frutas, potes, sacos)
function smooth(src: Geo, color: string, p: V3, s: V3 | number = 1, top?: string, tex: number = DETAIL.none, r: V3 = [0, 0, 0]): Geo {
  const g = src.index ? src.toNonIndexed() : src;
  const nrm = g.attributes.normal.clone();
  const out = piece(g, color, { p, s, r, top, tex, vary: 0.02 });
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
  nrm.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m));
  out.setAttribute("normal", nrm);
  return out;
}
const lathe = (pts: [number, number][], seg = 10) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
const pot = (color: string, p: V3, s = 1) => smooth(lathe([[0.001, 0], [0.13, 0], [0.2, 0.12], [0.2, 0.24], [0.11, 0.36], [0.15, 0.42], [0.12, 0.41]]), color, p, s, undefined, DETAIL.plaster);
const sack = (color: string, p: V3, s = 1) => smooth(lathe([[0.001, 0], [0.26, 0.02], [0.3, 0.2], [0.22, 0.42], [0.09, 0.5], [0.14, 0.6], [0.001, 0.56]]), color, p, s, undefined, DETAIL.cloth);

const add = (S: Site, parts: Geo[], x = 0, z = 0, ry = 0, mat = S.mat) => {
  const m = new THREE.Mesh(merge(parts), mat);
  m.position.set(x, -0.05, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  S.g.add(m);
  return m;
};
// ponto local → mundo (mesma rotação do `add`)
const at = (x: number, z: number, ry: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];

// ------------------------------------------------------------------ casa de enxaimel (peças)
function house(w: number, d: number, h: number, rh: number, wall: string, roof: string, roofT: string, seed: number, detail = true): Geo[] {
  const r = rng(seed * 17 + 3);
  const p: Geo[] = [];
  p.push(piece(box(w + 0.3, 0.7, d + 0.3), STONE, { p: [0, 0.35, 0], top: STONE_T }));
  p.push(piece(box(w, h, d), wall, { p: [0, h / 2 + 0.3, 0], tex: DETAIL.plaster, vary: 0.02 }));
  const gable = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
  p.push(piece(new THREE.ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }), wall, { p: [0, h + 0.3, -d / 2], tex: DETAIL.plaster, vary: 0.02 }));
  // telhado em fiadas de telha: cada fiada é uma tábua um pouco levantada (dá relevo à silhueta)
  const ang = Math.atan2(rh, w / 2), len = Math.hypot(w / 2, rh) + 0.55, rows = detail ? 6 : 3;
  for (const s of [-1, 1])
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) / rows, q = len * (1 - t);
      p.push(piece(box(len / rows + 0.12, 0.13, d + 0.9), roof, { tex: DETAIL.shingle, p: [s * Math.cos(ang) * q, h + 0.3 + rh - Math.sin(ang) * q + 0.1, 0], r: [0, 0, s * -(ang - 0.07)], top: roofT, vary: 0.08, seed: seed + i }));
    }
  p.push(piece(box(0.24, 0.2, d + 1.0), W3, { p: [0, h + rh + 0.4, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(piece(box(0.22, h, 0.22), W3, { p: [sx * (w / 2), h / 2 + 0.3, sz * (d / 2)] }));
  if (!detail) return p;
  for (const sz of [-1, 1]) {
    for (const y of [h + 0.25, h * 0.5 + 0.3]) p.push(piece(box(w, 0.18, 0.1), W3, { p: [0, y, sz * (d / 2 + 0.02)] }));
    p.push(piece(box(0.16, rh * 0.9, 0.1), W3, { p: [0, h + rh * 0.45 + 0.3, sz * (d / 2 + 0.02)] }));
    // mãos-francesas do enxaimel
    for (const sx of [-1, 1]) p.push(piece(box(0.13, h * 0.62, 0.08), W2, { p: [sx * w * 0.36, h * 0.27 + 0.3, sz * (d / 2 + 0.02)], r: [0, 0, sx * 0.6] }));
  }
  p.push(piece(box(0.75, rh + 1.5, 0.75), "#8a7f7c", { p: [w * 0.26, h + rh * 0.65 + 0.3, -d * 0.2], top: "#a89c98" }));
  p.push(piece(box(0.95, 0.2, 0.95), "#6e6462", { p: [w * 0.26, h + rh * 1.15 + 1.05, -d * 0.2] }));
  void r;
  return p;
}
// janela com moldura, veneziana e floreira (na face +z de profundidade zf)
function windowAt(x: number, y: number, zf: number, shutter: string, flowers = true): Geo[] {
  const p = [
    piece(box(0.86, 0.96, 0.08), W3, { p: [x, y, zf] }),
    piece(box(0.66, 0.76, 0.1), "#ffdc92", { p: [x, y, zf + 0.01], tex: DETAIL.none, top: "#fff0c0" }),
    piece(box(0.06, 0.76, 0.12), W3, { p: [x, y, zf + 0.015] }),
    piece(box(0.66, 0.06, 0.12), W3, { p: [x, y, zf + 0.015] }),
  ];
  for (const s of [-1, 1]) p.push(piece(box(0.36, 0.92, 0.06), shutter, { p: [x + s * 0.64, y, zf + 0.06], r: [0, s * -0.25, 0], tex: DETAIL.wood }));
  if (flowers) {
    p.push(piece(box(0.95, 0.18, 0.26), W1, { p: [x, y - 0.6, zf + 0.18], top: WT }));
    for (let i = 0; i < 6; i++) p.push(smooth(ball(0.09), i % 2 ? "#e8485a" : "#5a9a3c", [x - 0.4 + i * 0.16, y - 0.46 + (i % 2) * 0.06, zf + 0.2], 1, i % 2 ? "#ff8a8a" : "#8ac858"));
  }
  return p;
}
const door = (x: number, zf: number, h = 2.1): Geo[] => [
  piece(box(1.35, h + 0.15, 0.12), W3, { p: [x, h / 2 + 0.3, zf] }),
  ...[-0.4, -0.13, 0.13, 0.4].map((dx, i) => piece(box(0.25, h - 0.08, 0.1), W1, { p: [x + dx, h / 2 + 0.3, zf + 0.05], top: WT, seed: i, vary: 0.14 })),
  piece(box(1.05, 0.09, 0.05), IRON, { p: [x, 0.75, zf + 0.11] }),
  piece(box(1.05, 0.09, 0.05), IRON, { p: [x, h - 0.05, zf + 0.11] }),
  smooth(new THREE.TorusGeometry(0.07, 0.018, 5, 10), "#c8a04a", [x + 0.36, 1.25, zf + 0.13]),
  piece(box(1.7, 0.16, 0.7), STONE, { p: [x, 0.12, zf + 0.35], top: STONE_T }),
];

// ------------------------------------------------------------------ Tresvias
function town(S: Site) {
  const stone = animeMaterial({ vertexColors: false, detail: DETAIL.stone });
  stone.map = stoneBlockTexture();
  // portão: arco de pedra maciço entre as torres, portas de tábua com ferragem
  {
    const sh = new THREE.Shape();
    sh.moveTo(-3.4, 0);
    sh.lineTo(-2.15, 0);
    sh.lineTo(-2.15, 3.1);
    sh.absarc(0, 3.1, 2.15, Math.PI, 0, true);
    sh.lineTo(2.15, 0);
    sh.lineTo(3.4, 0);
    sh.lineTo(3.4, 6.45);
    sh.lineTo(-3.4, 6.45);
    sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 2.3, bevelEnabled: false, curveSegments: 14 });
    const uv = eg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4);
    const arch = new THREE.Mesh(eg, stone);
    arch.position.set(0, -0.05, WALL_Z - 1.25);
    arch.castShadow = arch.receiveShadow = true;
    S.g.add(arch);
    const p: Geo[] = [];
    // aduelas claras em volta do arco
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      p.push(piece(box(0.5, 0.62, 0.3), i === 6 ? "#d8c08a" : "#a8a2a4", { p: [Math.cos(a) * 2.42, 3.1 + Math.sin(a) * 2.42, WALL_Z - 1.32], r: [0, 0, a - Math.PI / 2], top: "#c8c2c2", jitter: 0.02, seed: i }));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.push(piece(box(i % 2 ? 0.46 : 0.62, 0.6, 0.3), "#a8a2a4", { p: [s * 2.42, 0.3 + i * 0.62, WALL_Z - 1.32], top: "#c8c2c2", jitter: 0.02, seed: i + 20 }));
    // portas
    for (let i = 0; i < 13; i++) {
      const x = -2.0 + i * 0.333, top = 3.1 + Math.sqrt(Math.max(0, 2.15 ** 2 - x * x));
      p.push(piece(box(0.345, top, 0.16), "#7a5436", { p: [x, top / 2, WALL_Z - 0.55 + (i % 2) * 0.02], top: "#96703f", seed: i, vary: 0.12 }));
    }
    for (const y of [0.7, 2.2, 3.7]) {
      p.push(piece(box(4.1, 0.2, 0.08), IRON, { p: [0, y, WALL_Z - 0.68], tex: DETAIL.metal, top: "#74747e" }));
      for (let i = 0; i < 10; i++) p.push(smooth(ball(0.06), "#8a8a96", [-1.9 + i * 0.42, y, WALL_Z - 0.73], [1, 1, 0.6]));
    }
    for (const s of [-1, 1]) p.push(smooth(new THREE.TorusGeometry(0.2, 0.035, 6, 14), "#c8a04a", [s * 0.4, 1.7, WALL_Z - 0.75]));
    p.push(piece(box(0.08, 5.2, 0.12), "#2e2018", { p: [0, 2.6, WALL_Z - 0.66] }));
    // brasão da coroa em cima do arco: escudo com sol
    p.push(piece(cyl(0.75, 0.75, 0.14, 6), "#2a52b8", { p: [0, 6.0, WALL_Z - 1.36], r: [Math.PI / 2, 0, 0], top: "#3a6ad8", tex: DETAIL.metal }));
    for (let i = 0; i < 8; i++) p.push(piece(new THREE.ConeGeometry(0.09, 0.3, 4), "#f0c84a", { p: [Math.cos(i * 0.785) * 0.4, 6.0 + Math.sin(i * 0.785) * 0.4, WALL_Z - 1.45], r: [0, 0, i * 0.785 - Math.PI / 2] }));
    p.push(smooth(ball(0.26), "#f0c84a", [0, 6.0, WALL_Z - 1.44], [1, 1, 0.4], "#ffe48a"));
    add(S, p);
  }
  // contrafortes, seteiras e hera ao longo da muralha
  {
    const p: Geo[] = [], tb: Geo[] = [], leaves: Geo[] = [];
    const r = rng(404);
    for (let x = -156; x <= 156; x += 12) {
      if (Math.abs(x) < 9 || [48, 96, 144].some((t) => Math.abs(Math.abs(x) - t) < 4)) continue;
      tb.push(texturedBox(1.3, 4.4, 1.0, new THREE.Vector3(x, 2.15, WALL_Z - 1.2), 2.4));
      p.push(piece(box(1.5, 0.35, 1.2), "#a8a2a4", { p: [x, 4.45, WALL_Z - 1.2], top: "#c4bebe", r: [0.25, 0, 0] }));
    }
    for (let x = -150; x <= 150; x += 6) if (Math.abs(x) > 8) p.push(piece(box(0.16, 1.1, 0.1), "#17131c", { p: [x + 3, 4.0, WALL_Z - 0.86], tex: DETAIL.none }));
    add(S, tb, 0, 0, 0, stone);
    add(S, p);
    for (let k = 0; k < 20; k++) {
      const x = (r() < 0.5 ? -1 : 1) * (9 + r() * 120), w = 2 + r() * 4.5;
      leaves.push(placed(ivyPatch(k + 1, w, 2.4 + r() * 3.2), [x, 6.2, WALL_Z - 0.86]));
    }
    leaves.push(placed(ivyPatch(31, 2.4, 3.4), [-4.7, 6.8, WALL_Z - 1.75]), placed(ivyPatch(34, 1.8, 2.6), [4.9, 5.4, WALL_Z - 1.72]));
    const lm = add(S, leaves, 0, 0, 0, S.leaf);
    lm.castShadow = false;
  }
  // a cidade por cima da muralha: telhados, igreja e o castelo de Tresvias (cenário de fundo)
  {
    const p: Geo[] = [], tw: Geo[] = [];
    const r = rng(77);
    const roofs: [string, string][] = [["#9a4632", "#c86a48"], ["#8a3a2e", "#b85240"], ["#6a5a72", "#8e7c96"], ["#a8603a", "#d08a54"]];
    for (let i = 0; i < 26; i++) {
      const x = -92 + (i % 13) * 15 + r() * 5, z = WALL_Z + 12 + Math.floor(i / 13) * 17 + r() * 6;
      const [a, b] = roofs[Math.floor(r() * 4)];
      const hs = house(6 + r() * 3, 6 + r() * 3, 5.2 + r() * 3 + Math.floor(i / 13) * 2, 3.4 + r() * 1.4, ["#e8dcc0", "#e2cfae", "#d8d2c8"][i % 3], a, b, i, false);
      const m = new THREE.Matrix4().makeRotationY((r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.3).setPosition(x, 0, z);
      for (const q of hs) p.push(q.applyMatrix4(m));
    }
    const tower = (x: number, z: number, rad: number, h: number, roof: string, roofT: string, flag: string) => {
      const t = cyl(rad, rad * 1.08, h, 14);
      const uv = t.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(rad * 2.6), (uv.getY(i) * h) / 2.6);
      tw.push(t.translate(x, h / 2, z));
      p.push(piece(cyl(rad * 1.22, rad * 1.02, 0.9, 14), "#a8a2a4", { p: [x, h, z], top: "#c4bebe" }));
      for (let i = 0; i < 9; i++) p.push(piece(box(rad * 0.42, 0.9, 0.5), "#a8a2a4", { p: [x + Math.cos(i * 0.698) * rad * 1.12, h + 0.8, z + Math.sin(i * 0.698) * rad * 1.12], r: [0, -i * 0.698 + Math.PI / 2, 0], top: "#c4bebe" }));
      p.push(piece(new THREE.ConeGeometry(rad * 1.15, rad * 2.5, 14), roof, { p: [x, h + 0.6 + rad * 1.25, z], top: roofT, tex: DETAIL.shingle }));
      p.push(piece(cyl(0.05, 0.05, 2.4, 4), W3, { p: [x, h + rad * 2.5 + 1.6, z] }), piece(box(1.5, 0.8, 0.05), flag, { p: [x + 0.8, h + rad * 2.5 + 2.3, z], tex: DETAIL.cloth }));
      for (const y of [0.45, 0.72]) for (const a of [-1.2, -1.9]) p.push(piece(box(0.5, 1.2, 0.3), "#ffdf9a", { p: [x + Math.cos(a) * rad, h * y, z + Math.sin(a) * rad], r: [0, -a + Math.PI / 2, 0], tex: DETAIL.none }));
    };
    const BL = "#3e4f86", BT = "#6a80bc";
    const kx = 20, kz = WALL_Z + 58;
    tw.push(texturedBox(24, 24, 16, new THREE.Vector3(kx, 12, kz), 2.6), texturedBox(13, 33, 12, new THREE.Vector3(kx + 2, 16.5, kz + 3), 2.6));
    for (let i = 0; i < 12; i++) p.push(piece(box(1.2, 1.4, 0.8), "#a8a2a4", { p: [kx - 11.4 + i * 2.07, 24.6, kz - 8], top: "#c4bebe" }));
    p.push(piece(new THREE.ConeGeometry(10.4, 9, 4), BL, { p: [kx + 2, 37.5, kz + 3], r: [0, Math.PI / 4, 0], top: BT, tex: DETAIL.shingle }));
    for (let i = 0; i < 5; i++) p.push(piece(box(1.1, 3.0, 0.3), "#ffdf9a", { p: [kx - 8 + i * 4, 17, kz - 8.05], tex: DETAIL.none }));
    tower(kx - 13, kz - 7, 3.4, 29, BL, BT, "#2f5fd0");
    tower(kx + 13, kz - 7, 3.4, 27, BL, BT, "#2f5fd0");
    tower(kx + 9, kz + 8, 3.0, 38, BL, BT, "#d8b03a");
    // igreja
    const cx = -34, cz = WALL_Z + 44;
    tw.push(texturedBox(7, 22, 7, new THREE.Vector3(cx, 11, cz), 2.6), texturedBox(10, 13, 20, new THREE.Vector3(cx, 6.5, cz + 12), 2.6));
    p.push(piece(new THREE.ConeGeometry(5.6, 13, 4), "#4a6a62", { p: [cx, 28.4, cz], r: [0, Math.PI / 4, 0], top: "#7aa294", tex: DETAIL.shingle }));
    p.push(piece(box(0.25, 2.6, 0.25), "#e8c04a", { p: [cx, 36, cz] }), piece(box(1.5, 0.25, 0.25), "#e8c04a", { p: [cx, 36.3, cz] }));
    p.push(piece(cyl(1.6, 1.6, 0.3, 14), "#f4ecd4", { p: [cx, 17.5, cz - 3.55], r: [Math.PI / 2, 0, 0], tex: DETAIL.none }));
    const m1 = add(S, p), m2 = add(S, tw, 0, 0, 0, stone);
    m1.castShadow = m2.castShadow = false;
  }
}

// barraca de feira: toldo listrado, balcão e mercadoria de cada tipo
function stall(S: Site, x: number, z: number, ry: number, c1: string, c2: string, goods: "fruta" | "pano" | "pao" | "arma" | "pote", seed: number) {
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
  } else if (goods === "pao") {
    for (let i = 0; i < 9; i++) p.push(smooth(ball(0.15), "#b8743a", [-1.35 + (i % 5) * 0.62, 1.1, 0.3 + Math.floor(i / 5) * 0.32], [1.5, 0.75, 0.9], "#eab46a", DETAIL.leather, [0, r() * 0.6, 0]));
    for (let i = 0; i < 4; i++) p.push(smooth(cyl(0.2, 0.2, 0.14, 14), "#e8b83a", [-1.1 + i * 0.7, 1.66, -0.72], 1, "#ffe08a"));
    p.push(sack("#d8c8a0", [1.3, 1.0, 0.45], 0.5));
  } else if (goods === "pano") {
    const cs = ["#b8283a", "#2f5fd0", "#e0a83a", "#3e8a5a", "#8a4ab0", "#e8e0d0"];
    for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.12, 0.12, 0.8, 12), cs[i], [-1.3 + i * 0.52, 1.12, 0.45], 1, undefined, DETAIL.cloth, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 4; i++) p.push(piece(box(0.6, 1.0, 0.05), cs[(i + 2) % 6], { p: [-1.1 + i * 0.75, 1.72, -0.9], tex: DETAIL.cloth, top: cs[(i + 2) % 6] }));
  } else if (goods === "arma") {
    for (let i = 0; i < 4; i++) {
      p.push(piece(box(0.09, 0.95, 0.025), "#c8ccd8", { p: [-1.2 + i * 0.5, 1.75, -0.85], tex: DETAIL.metal, top: "#f0f4fa" }));
      p.push(piece(box(0.32, 0.06, 0.06), "#c8a04a", { p: [-1.2 + i * 0.5, 1.26, -0.85] }), piece(box(0.06, 0.24, 0.05), W3, { p: [-1.2 + i * 0.5, 1.12, -0.85] }));
    }
    for (let i = 0; i < 3; i++) p.push(smooth(cyl(0.3, 0.3, 0.07, 16), ["#8a3a2e", "#2f5fd0", W1][i], [-1.0 + i * 0.75, 1.12, 0.45], 1, undefined, DETAIL.wood, [0.25, 0, 0]), smooth(ball(0.09), "#c8ccd8", [-1.0 + i * 0.75, 1.17, 0.46]));
    p.push(smooth(ball(0.19), "#a8b0c0", [1.25, 1.12, 0.4], [1, 1.1, 1], "#e8eef8", DETAIL.metal));
  } else {
    const cs = ["#b8603a", "#5a7aa0", "#d8b07a", "#6a8a5a"];
    for (let i = 0; i < 7; i++) p.push(pot(cs[i % 4], [-1.35 + i * 0.45, 0.99, 0.4 + (i % 2) * 0.22], 0.75 + r() * 0.45));
    for (let i = 0; i < 5; i++) p.push(pot(cs[(i + 1) % 4], [-1.2 + i * 0.6, 1.58, -0.72], 0.7 + r() * 0.3));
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
  stall(S, -9.2, 151.5, 1.15, "#c8303c", "#f4ead8", "fruta", 1);
  stall(S, -11.2, 145.2, 1.45, "#2f6a9a", "#f4ead8", "pote", 2);
  stall(S, 9.6, 151.8, -1.1, "#3e8a4a", "#f4ead8", "pao", 3);
  stall(S, 11.4, 145.4, -1.4, "#d8942a", "#f4ead8", "pano", 4);
  stall(S, 13.0, 138.6, -1.55, "#7a4aa8", "#f4ead8", "arma", 5);
  const p: Geo[] = [];
  const g0 = (geo: Geo, x: number, z: number, ry = 0, r = 0.4, y = 0) => {
    p.push(placed(geo, [x, y, z], 1, ry));
    if (r) S.block(x, z, r), S.shade(x, z, r * 2.4, 0.6), S.bare(x, z, r * 1.6);
  };
  const crate = crateGeo(1), barrel = barrelGeo(2);
  for (const [x, z, k] of [[-7.4, 154.0, 0], [-7.0, 154.7, 1], [-13.4, 148.6, 1], [-13.0, 149.4, 0], [7.8, 154.4, 1], [8.5, 154.9, 0], [13.6, 148.8, 0], [13.9, 142.0, 1], [-12.6, 141.8, 0]] as const) g0(k ? barrel : crate, x, z, x * 3, 0.4);
  g0(crate, -7.3, 154.1, 0.5, 0, 0.62);
  for (const [x, z] of [[-8.0, 148.6], [-8.5, 148.2], [8.4, 148.4], [15.0, 136.2]] as const) {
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
  // varal de bandeirolas entre as barracas, por cima da estrada
  const line = (a: V3, b: V3, n: number) => {
    const cs = ["#c8303c", "#f0c84a", "#2f5fd0", "#f4ead8", "#3e8a4a"];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, sag = Math.sin(t * Math.PI) * 0.9;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag, z = a[2] + (b[2] - a[2]) * t;
      const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
      p.push(piece(new THREE.ConeGeometry(0.2, 0.42, 3), cs[i % 5], { p: [x, y - 0.22, z], r: [Math.PI, ry, 0], s: [1, 1, 0.12], tex: DETAIL.cloth }));
      p.push(piece(box(Math.hypot(b[0] - a[0], b[2] - a[2]) / n + 0.05, 0.018, 0.018), "#8a6a4a", { p: [x, y, z], r: [0, ry, Math.cos(t * Math.PI) * -0.25] }));
    }
  };
  const poles: V3[] = [[-6.6, 5.2, 147.5], [7.0, 5.2, 148.5], [-7.8, 5.2, 139.5], [8.6, 5.2, 140.5]];
  for (const q of poles) {
    p.push(piece(cyl(0.08, 0.11, 5.3, 7), W2, { p: [q[0], 2.65, q[2]], top: W1 }), smooth(ball(0.14), "#f0c84a", [q[0], 5.35, q[2]]));
    S.block(q[0], q[2], 0.22);
  }
  line(poles[0], poles[1], 17);
  line(poles[2], poles[3], 19);
  // carroça com toldo parada
  const wag: Geo[] = [];
  wag.push(piece(box(1.7, 0.14, 3.2), W1, { p: [0, 0.95, 0], top: WT }));
  for (const s of [-1, 1]) wag.push(piece(box(0.08, 0.55, 3.2), "#7a4a2e", { p: [s * 0.85, 1.25, 0], top: W1 }));
  for (let i = 0; i < 10; i++) {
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
  add(S, wag, -14.6, 137.4, 0.5);
  for (const dz of [-1, 0, 1]) S.block(...at(-14.6, 137.4, 0.5, 0, dz * 1.1), 0.95);
  S.shade(-14.6, 137.4, 3, 0.75);
  S.bare(-14.6, 137.4, 1.8);
  add(S, p);
  // pedestal da estátua do primeiro rei (a figura vem de npcs.ts)
  const [sx, sz] = LANDMARKS.statue;
  const st: Geo[] = [];
  st.push(piece(cyl(2.3, 2.5, 0.35, 8), STONE, { p: [0, 0.17, 0], top: STONE_T }), piece(cyl(1.8, 1.95, 0.35, 8), STONE, { p: [0, 0.5, 0], top: STONE_T }));
  st.push(piece(box(1.7, 1.6, 1.7), "#98949a", { p: [0, 1.45, 0], top: "#c4c0c4" }), piece(box(2.0, 0.24, 2.0), STONE_T, { p: [0, 2.3, 0], top: "#d0ccce" }));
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

// calçamento: pedras chatas na estrada perto do portão, rareando pra fora
function paving(S: Site) {
  const r = rng(515);
  const geos = [boulder(61, 1, "#8e887e", "#bcb4a6", null, 1), boulder(62, 1, "#86828a", "#b0acb2", null, 1), boulder(63, 1, "#968c7c", "#c4b8a2", null, 1)];
  const lists: THREE.Matrix4[][] = [[], [], []];
  const step = 0.62;
  for (let z = WALL_Z - 1.6; z > 118; z -= step * 0.92) {
    const cx = roadX(z), k = Math.min(1, (z - 118) / 26);
    const hw = 1.9 + Math.max(0, z - 150) * 0.28;
    for (let x = -hw; x <= hw; x += step) {
      const off = (Math.round(z / step) % 2) * step * 0.5;
      if (r() > 0.25 + k * 0.72) continue;
      const s = step * (0.52 + r() * 0.1);
      lists[Math.floor(r() * 3)].push(new THREE.Matrix4().compose(new THREE.Vector3(cx + x + off + (r() - 0.5) * 0.1, -0.055 + r() * 0.02, z + (r() - 0.5) * 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.08, r() * 6.28, (r() - 0.5) * 0.08)), new THREE.Vector3(s, 0.085, s * (0.85 + r() * 0.25))));
    }
  }
  geos.forEach((g, i) => {
    const m = new THREE.InstancedMesh(g, S.mat, lists[i].length);
    lists[i].forEach((q, k) => m.setMatrixAt(k, q));
    m.receiveShadow = true;
    m.frustumCulled = false;
    S.g.add(m);
  });
}

// ------------------------------------------------------------------ sítio
function farm(S: Site) {
  const { x: fx, z: fz } = FARM;
  const ry = 0; // alinhada aos quadrados
  {
    const p = house(10.4, 7.4, 4.3, 3.6, "#eadfc4", "#94402e", "#c8644a", 9);
    p.push(...door(0, 3.74), ...windowAt(-3.3, 2.3, 3.74, "#3e6a8a"), ...windowAt(3.3, 2.3, 3.74, "#3e6a8a"), ...windowAt(0, 6.0, 3.74, "#3e6a8a", false));
    // alpendre com telhadinho e banco
    p.push(piece(box(3.4, 0.12, 1.9), "#94402e", { p: [0, 3.15, 4.55], r: [0.3, 0, 0], tex: DETAIL.shingle, top: "#c8644a" }));
    for (const s of [-1, 1]) p.push(piece(box(0.16, 2.9, 0.16), W2, { p: [s * 1.5, 1.45, 5.3], top: W1 }));
    p.push(piece(box(1.8, 0.1, 0.45), W1, { p: [-3.3, 0.55, 4.5], top: WT }), piece(box(0.1, 0.5, 0.4), W2, { p: [-4.0, 0.28, 4.5] }), piece(box(0.1, 0.5, 0.4), W2, { p: [-2.6, 0.28, 4.5] }));
    add(S, p, fx, fz, ry);
    const iv = placed(ivyPatch(5, 2.6, 3.2), [0, 0, 0], 1, Math.PI);
    add(S, [placed(iv, [4.2, 4.5, 3.7]), placed(ivyPatch(8, 3.4, 3.6), [-5.25, 4.4, 0.4], 1, Math.PI / 2)], fx, fz, ry, S.leaf);
    for (const [dx, dz] of [[-3.4, -1.6], [0, -1.6], [3.4, -1.6], [-3.4, 1.6], [0, 1.6], [3.4, 1.6]] as const) S.block(...at(fx, fz, ry, dx, dz), 2.3);
  }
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

// ------------------------------------------------------------------ acampamento do caçador
function camp(S: Site) {
  const p: Geo[] = [];
  const tent = (x: number, z: number, ry: number, c: string, ct: string) => {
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
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    for (const g of q) p.push(g.applyMatrix4(m));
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
    p.push(placed(boulder(70 + i, 1, "#6e6a70", "#a09ca2", null), [Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.85], 0.2 + (i % 3) * 0.03, a));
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
    const b = boulder(seed, 3, "#6e7078", "#aeb0b8", "#6a8a3c", 1, 5);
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
    p.push(placed(boulder(131 + Math.round(a), 3, "#74767e", "#b4b6be", "#6a8a3c", 1, 6), [c[0], 3.75, c[1]], [2.3, 0.42, 0.72], -a + Math.PI / 2, 0, 0.03));
  }
  // altar com lascas da Pedra-Mãe
  p.push(placed(boulder(140, 3, "#5e606a", "#9ea0aa", "#6a8a3c", 1, 5), [0, 0.4, 0], [1.9, 0.62, 1.3], 0.3));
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
function ruinTower(S: Site, x: number, z: number, R: number, H: number, breakA: number, seed: number) {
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
function den(S: Site, x: number, z: number, face: number, scale: number, seed: number, bones: boolean) {
  const r = rng(seed);
  const p: Geo[] = [];
  const put = (lx: number, y: number, lz: number, s: V3) => {
    const [wx, wz] = at(x, z, face, lx * scale, lz * scale);
    p.push(placed(boulder(Math.floor(r() * 900), 3, "#6c6a6e", "#aaa6a6", "#5e7a36", 1), [wx, y * scale, wz], [s[0] * scale, s[1] * scale, s[2] * scale], face + r() * 0.5));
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
      const g = [smooth(cyl(0.035, 0.035, 0.5, 6), "#e8e0cc", [0, 0, 0], 1, undefined, DETAIL.none, [0, 0, Math.PI / 2]), smooth(ball(0.065), "#f4eedc", [0.26, 0, 0]), smooth(ball(0.065), "#f4eedc", [-0.26, 0, 0])];
      for (const q of g) p.push(placed(q, [bx, 0.05, bz], 1, r() * 6));
    }
    const [sx, sz] = at(x, z, face, 1.5, 2.6 * scale);
    p.push(smooth(ball(0.24), "#f0e8d4", [sx, 0.2, sz], [1, 0.9, 1.25]), smooth(ball(0.13), "#e8e0cc", [sx, 0.12, sz + 0.3], [0.9, 0.7, 1.3]));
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
    p.push(placed(boulder(Math.floor(r() * 900), 3, "#66686e", "#a6a8aa", "#55803a", 1), [x + dx, y, z + dz], [sx, sy, sz], r() * 6));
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
  // copa mais cheia: a folhagem repetida, menor e girada
  const l2 = o.leaves.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(1.9)).applyMatrix4(new THREE.Matrix4().makeScale(s * 0.86, s * 0.94, s * 0.86));
  add(S, [o.leaves.applyMatrix4(m), l2], x, z, 0, S.leaf);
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
  const ry = 2.15; // de frente pro lago
  const p = house(5.4, 4.4, 2.7, 2.0, "#a88a62", "#5a6a5a", "#86987e", 21);
  p.push(...door(0, 2.24, 1.95), ...windowAt(1.75, 1.75, 2.24, "#8a3a2e", false));
  // pilha de redes, remos, peixes secando
  for (const s of [-1, 1]) p.push(piece(cyl(0.05, 0.06, 1.9, 6), W2, { p: [4.4 + s * 1.2, 0.95, 1.4] }));
  p.push(piece(box(2.6, 0.06, 0.06), W2, { p: [4.4, 1.82, 1.4] }));
  for (let i = 0; i < 7; i++) p.push(smooth(ball(0.12), "#8aa0b0", [3.5 + i * 0.3, 1.52, 1.4], [0.45, 1.7, 0.8], "#d0dce4", DETAIL.metal), piece(new THREE.ConeGeometry(0.09, 0.14, 4), "#7a90a0", { p: [3.5 + i * 0.3, 1.28, 1.4], s: [0.4, 1, 1] }));
  p.push(placed(barrelGeo(8), [-2.0, 0, 3.0]), placed(crateGeo(9), [-3.3, 0, 1.6], 1, 0.4), placed(woodpileGeo(6), [-3.9, 0, -0.6], 1, 1.57));
  for (const s of [0, 1]) p.push(smooth(cyl(0.03, 0.03, 2.4, 6), WT, [2.6 + s * 0.2, 1.2, 2.45], 1, undefined, DETAIL.wood, [-0.12, 0, 0.05 - s * 0.12]), piece(box(0.18, 0.55, 0.04), W1, { p: [2.65 + s * 0.35, 2.35, 2.35], r: [-0.12, 0, 0.05 - s * 0.12] }));
  add(S, p, x, z, ry);
  for (const [a, b] of [[-1.4, 0], [1.4, 0], [4.4, 1.4], [-3.4, 0.6], [-2, 3]] as const) S.block(...at(x, z, ry, a, b), a > 4 ? 1.0 : Math.abs(a) < 1.5 ? 2.0 : 0.6);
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
  for (const [z0, z1, side] of [[126, 116, 1], [108, 98, -1], [84, 74, 1], [52, 44, -1], [-18, -28, 1], [-62, -72, -1], [-98, -108, 1]] as const) {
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
  for (const z of [100, 48, -10, -56, -106]) {
    const x = roadX(z) - 2.9;
    p.push(piece(box(0.5, 1.0, 0.32), "#9a969a", { p: [x, 0.45, z], top: "#c0bcbe", jitter: 0.03, moss: "#64843a" }), piece(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 10, 1, false, 0, Math.PI), "#b0acae", { p: [x, 0.94, z], r: [Math.PI / 2, 0, Math.PI / 2] }));
    S.block(x, z, 0.35);
  }
  // carroça tombada: sinal de que o norte é perigoso
  {
    const z = -84, x = roadX(z) + 5.2;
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

export function buildVillage(S: Site) {
  town(S);
  market(S);
  paving(S);
  farm(S);
  camp(S);
  stones(S);
  waterfall(S);
  greatOak(S);
  lakeside(S);
  roadside(S);
  ruinTower(S, LANDMARKS.tower[0], LANDMARKS.tower[1], 3.6, 9.5, 2.6, 5);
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
