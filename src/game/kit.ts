import * as THREE from "three";
import { PIECE_RNG as rng, SF, box, merge, piece, type PieceOpts } from "./props";

import { SURF, SURF_M } from "./surface";

// PADRÃO VISUAL — kit de construção. Casas, muros e barracas são montados só com estas peças:
//   box/cyl  → caixa e cilindro de quina chanfrada (nunca canto vivo: a quina pega luz)
//   roof     → água de telhado em fiadas com relevo, cumeeira, tábuas de borda
//   house    → casa completa (alvenaria embaixo, enxaimel/pedra/reboco, 1 ou 2 andares)
//   windowAt/doorAt/lantern/sign → acabamentos
// Origem no meio da planta, no chão, frente pra +z (é o lado que a câmera vê). Medidas em metros.

export { box };
export type V3 = [number, number, number];
export type Geo = THREE.BufferGeometry;

// ------------------------------------------------------------------ formas básicas
// tambor (torre, moinho, poço): textura em volta com número inteiro de repetições, normal lisa
export function drum(r0: number, r1: number, h: number, seg: number, surf: number, color: string, top: string, p: V3 = [0, 0, 0], rows = 1): Geo {
  const M = SURF_M[surf - 1], rep = Math.max(1, Math.round((6.283 * Math.max(r0, r1)) / M));
  const pos: number[] = [], nor: number[] = [], suv: number[] = [], col: number[] = [];
  const a = new THREE.Color(color), b = new THREE.Color(top), c = new THREE.Color(), sl = (r0 - r1) / h;
  const put = (i: number, j: number) => {
    const t = j / rows, r = r0 + (r1 - r0) * t, an = (i / seg) * 6.2832;
    pos.push(p[0] + Math.sin(an) * r, p[1] + h * t, p[2] + Math.cos(an) * r);
    const L = Math.hypot(1, sl);
    nor.push(Math.sin(an) / L, sl / L, Math.cos(an) / L);
    suv.push((i / seg) * rep, (-h * t) / M);
    c.copy(a).lerp(b, t);
    col.push(c.r, c.g, c.b);
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) put(i, j), put(i + 1, j), put(i + 1, j + 1), put(i, j), put(i + 1, j + 1), put(i, j + 1);
  return raw(pos, nor, suv, col, surf);
}
function raw(pos: number[], nor: number[] | null, suv: number[], col: number[], surf: number): Geo {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (nor) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(surf), 1));
  g.setAttribute("suv", new THREE.Float32BufferAttribute(suv, 2));
  return g;
}

// ------------------------------------------------------------------ paleta de construção
export const C = {
  oak: "#6b4a30", oakT: "#8a6442", dark: "#4a3424", darkT: "#684a32", plank: "#8f6a45", plankT: "#ae875a",
  stone: "#8d857c", stoneT: "#b0a79b", cut: "#968e84", cutT: "#b3a99c", brick: "#93503c", brickT: "#b06a50",
  iron: "#4b4c56", ironT: "#6d6f7c", gold: "#c39a45", goldT: "#ecca78", cream: "#dfd0ae", white: "#e6dfd0", ochre: "#d3a868", rose: "#d2a08a", sage: "#b3b894",
};
export const ROOFS = {
  telha: { surf: SURF.telha, rows: 5, off: 0.42, lift: 0.1, c: "#873c30", t: "#ac5644" },
  telhaVelha: { surf: SURF.telha, rows: 5, off: 0.42, lift: 0.1, c: "#7e5747", t: "#a27a62" },
  ardosia: { surf: SURF.lasca, rows: 5, off: 0.42, lift: 0.09, c: "#4a5468", t: "#677489" },
  lasca: { surf: SURF.lasca, rows: 5, off: 0.42, lift: 0.09, c: "#6b5a48", t: "#8b765e" },
  verde: { surf: SURF.lasca, rows: 5, off: 0.42, lift: 0.09, c: "#4e6456", t: "#6c8570" },
  neve: { surf: SURF.reboco, rows: 3, off: 0.3, lift: 0.2, c: "#8ca8c0", t: "#dde8f3" }, // Subida do Passo: não se vê mais o que tem embaixo
  barro: { surf: SURF.reboco, rows: 2, off: 0.2, lift: 0.08, c: "#8e6a50", t: "#c8a484" }, // Garganta: teto de barro batido, quase chato
  palha: { surf: SURF.palha, rows: 4, off: 0.25, lift: 0.17, c: "#8f7a50", t: "#b8a27a" },
};
export type RoofKind = keyof typeof ROOFS;

export const pc = (g: Geo, color: string, p: V3, o: PieceOpts & { surf?: number } = {}): Geo => piece(g, color, { vary: 0.05, ...o, p, tex: o.surf === undefined ? o.tex : SF + o.surf });
// parede contínua: textura presa ao mundo da peça (vizinhas emendam)
export const wall = (w: number, h: number, d: number, surf: number, color: string, top: string, p: V3, b = 0.03): Geo => {
  const m = SURF_M[surf - 1];
  return piece(box(w, h, d, b), color, { p, top, vary: 0, tex: SF + surf, at: [p[0] / m, -p[1] / m] });
};

// ------------------------------------------------------------------ telhado
// água que desce em +z a partir da cumeeira (eixo x) em y = 0: `run` pra fora, `drop` pra baixo.
// Cada fiada levanta na ponta e tem espelho, então a telha tem relevo até na silhueta.
const FRIO = new THREE.Color(0.8, 0.9, 1.16), QUENTE = new THREE.Color(1.14, 1.02, 0.86);
function slope(W: number, run: number, drop: number, kind: RoofKind, seed: number, sag: number): Geo {
  const K = ROOFS[kind], M = SURF_M[K.surf - 1], rh = M / K.rows, L = Math.hypot(run, drop);
  const n = Math.max(2, Math.round(L / rh)), nx = Math.max(2, Math.ceil(W / 0.5));
  const r = rng(seed * 53 + 11), dz = run / L, dy = -drop / L, nyy = run / L, nz = drop / L;
  const pos: number[] = [], suv: number[] = [], col: number[] = [];
  const a = new THREE.Color(K.c), b = new THREE.Color(K.t), c = new THREE.Color();
  const wave = Array.from({ length: (nx + 1) * (n + 2) }, () => (r() - 0.5) * 0.03);
  const u0 = r();
  const at = (i: number, s: number, lift: number, k: number): V3 => {
    const x = (i / nx - 0.5) * W, q = 1 - (i / nx - 0.5) ** 2 * 4;
    const l = lift + wave[(k * (nx + 1) + i) % wave.length];
    return [x, dy * s + nyy * l - sag * q * (1 - (s / L) * 0.6), dz * s + nz * l];
  };
  // tinta do telhado: claro e quente na cumeeira, fundo e frio no beiral, com manchas largas de pincel
  const f1 = r() * 6, f2 = r() * 6, frio = new THREE.Color(), quente = new THREE.Color();
  const tinta = (x: number, t: number, k: number) => {
    const m = Math.sin(x * 0.55 + f1 + Math.sin(t * 5 + f2)) * Math.sin(t * 4.2 + x * 0.23 + f2);
    c.copy(b).lerp(a, 0.15 + t * 0.75);
    frio.copy(c).multiply(FRIO), quente.copy(c).multiply(QUENTE);
    c.lerp(m > 0 ? quente : frio, Math.min(1, Math.abs(m) * 1.1)).multiplyScalar(k * (1.12 - 0.26 * t));
  };
  for (let k = 0; k < n; k++) {
    const s0 = (k / n) * L, s1 = ((k + 1) / n) * L;
    for (let i = 0; i < nx; i++) {
      const q = [at(i, s0, 0.01, k), at(i + 1, s0, 0.01, k), at(i, s1, K.lift, k + 1), at(i + 1, s1, K.lift, k + 1), at(i, s1, -0.03, k + 1), at(i + 1, s1, -0.03, k + 1)];
      const v0 = (k + K.off) / K.rows, v1 = (k + 0.985 + K.off) / K.rows, ua = ((i / nx - 0.5) * W) / M + u0, ub = (((i + 1) / nx - 0.5) * W) / M + u0;
      const uv = [[ua, v0], [ub, v0], [ua, v1], [ub, v1], [ua, v1], [ub, v1]];
      const shade = [0.84, 0.84, 1.06, 1.06, 0.34, 0.34];
      for (const j of [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]) {
        pos.push(...q[j]);
        suv.push(uv[j][0], uv[j][1]);
        tinta(q[j][0], (k + (j > 1 ? 1 : 0)) / n, shade[j]);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  return raw(pos, null, suv, col, K.surf);
}

export interface RoofOpts {
  w: number; // comprimento da cumeeira (planta, sem beiral)
  d: number; // largura das duas águas (planta)
  rise: number;
  y: number; // altura do beiral
  kind: RoofKind;
  seed?: number;
  over?: number; // beiral
  gable?: number; // sobra nas pontas
  turn?: boolean; // cumeeira em z (frontão virado pra câmera)
  sag?: number;
  trim?: string;
}
export function roof(o: RoofOpts): Geo[] {
  const { w, d, rise, y, kind, seed = 1, over = 0.5, gable = 0.45, sag = 0.08, trim = C.dark } = o;
  const p: Geo[] = [], K = ROOFS[kind];
  const W = w + gable * 2, run = d / 2 + over, drop = rise * (run / (d / 2)), L = Math.hypot(run, drop), ang = Math.atan2(drop, run), top = y + rise + 0.12;
  for (const s of [0, 1]) p.push(slope(W, run, drop, kind, seed + s * 7, sag).applyMatrix4(new THREE.Matrix4().makeRotationY(s * Math.PI).setPosition(0, top, 0)));
  const thick = kind === "palha" ? 0.26 : 0.13;
  for (const s of [-1, 1]) {
    // forro do beiral e tábuas de borda (testeira e pingadeira)
    p.push(pc(box(W - 0.06, thick, L - 0.05, 0.02), kind === "palha" ? "#7d6436" : C.dark, [0, top - drop / 2 - thick * 0.62 - sag * 1.1 - 0.05, (s * run) / 2], { r: [s * ang, 0, 0], surf: kind === "palha" ? SURF.palha : SURF.madeira }));
    for (const e of [-1, 1]) if (kind !== "palha") p.push(pc(box(0.11, 0.26, L + 0.05), trim, [e * (W / 2 - 0.02), top - drop / 2 - 0.02, (s * run) / 2], { r: [s * ang, 0, 0], top: C.darkT, seed: seed + e }));
    // tábuas da empena cruzadas acima da cumeeira: a silhueta do telhado se reconhece de longe
    for (const e of [-1, 1]) if (kind !== "palha") p.push(pc(box(0.15, 0.3, 1.15), trim, [e * (W / 2 + 0.04), top + Math.sin(ang) * 0.16, s * -0.2], { r: [s * ang, 0, 0], top: C.oakT, seed: seed + e }));
    if (kind !== "palha") p.push(pc(box(W, 0.12, 0.08), trim, [0, top - drop - 0.07, s * (run + 0.0)], { top: C.darkT }));
  }
  // cumeeira
  const dip = (x: number) => sag * (1 - ((2 * x) / W) ** 2);
  if (kind === "palha") {
    const q = new THREE.CylinderGeometry(0.2, 0.2, W + 0.1, 10, 6).rotateZ(Math.PI / 2);
    const ps = q.attributes.position;
    for (let i = 0; i < ps.count; i++) ps.setY(i, ps.getY(i) - dip(ps.getX(i)));
    p.push(pc(q, K.c, [0, top + 0.02, 0], { surf: SURF.palha, top: K.t }));
    for (let x = -W / 2 + 0.4; x < W / 2 - 0.2; x += 0.75) for (const s of [-1, 1]) p.push(pc(box(0.06, 0.8, 0.06), C.oak, [x, top + 0.1 - dip(x), s * 0.17], { r: [s * -0.85, 0, 0], top: C.oakT }));
  } else {
    const clay = kind.startsWith("telha");
    for (let x = -W / 2 + 0.16, i = 0; x < W / 2; x += 0.34, i++)
      p.push(pc(new THREE.CylinderGeometry(0.15, 0.17, 0.4, 9, 1, false).rotateZ(Math.PI / 2 + 0.05), clay ? K.t : K.c, [x, top + 0.0 - dip(x), 0], { surf: SURF.pedra, top: K.t, seed: seed + i, vary: 0.02, s: clay ? 1 : [1, 0.8, 1] }));
  }
  if (o.turn) {
    const m = new THREE.Matrix4().makeRotationY(Math.PI / 2);
    p.forEach((g) => g.applyMatrix4(m));
  }
  return p;
}
// telhado em cone/pirâmide (torre, moinho, campanário): fiadas que afinam
export function spire(r0: number, h: number, seg: number, kind: RoofKind, p: V3, seed = 1, ry = 0): Geo {
  const K = ROOFS[kind], M = SURF_M[K.surf - 1], rh = M / K.rows, L = Math.hypot(r0, h), n = Math.max(3, Math.round(L / rh)), r = rng(seed * 31 + 5);
  const pos: number[] = [], suv: number[] = [], col: number[] = [];
  const a = new THREE.Color(K.c), b = new THREE.Color(K.t), c = new THREE.Color();
  const rep = Math.max(2, Math.round((6.283 * r0) / M));
  for (let k = 0; k < n; k++)
    for (let i = 0; i < seg; i++) {
      const t0 = k / n, t1 = (k + 1) / n, tone = 0.93 + r() * 0.14;
      const q = (t: number, j: number, lift: number): V3 => {
        const an = ry + (j / seg) * 6.2832, R = r0 * t + lift;
        return [p[0] + Math.sin(an) * R, p[1] + h * (1 - t) + lift * 0.3, p[2] + Math.cos(an) * R];
      };
      const v = [q(t0, i, 0.005), q(t0, i + 1, 0.005), q(t1, i, K.lift), q(t1, i + 1, K.lift), q(t1, i, -0.05), q(t1, i + 1, -0.05)];
      // menos repetições perto da ponta (a telha não estica nem espreme demais)
      const ru = Math.max(1, Math.round(rep * Math.max(0.25, (t0 + t1) / 2) * 2) / 2);
      const uv = [[(i / seg) * ru, (k + K.off) / K.rows], [((i + 1) / seg) * ru, (k + K.off) / K.rows], [(i / seg) * ru, (k + 0.98 + K.off) / K.rows], [((i + 1) / seg) * ru, (k + 0.98 + K.off) / K.rows]];
      const sh = [0.88, 0.88, 1.04, 1.04, 0.45, 0.45];
      for (const j of [0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3]) {
        pos.push(...v[j]);
        const w = uv[Math.min(3, j > 3 ? j - 2 : j)];
        suv.push(w[0], w[1]);
        c.copy(a).lerp(b, 0.8 - 0.5 * t1).multiplyScalar(sh[j] * tone);
        col.push(c.r, c.g, c.b);
      }
    }
  return raw(pos, null, suv, col, K.surf);
}

// ------------------------------------------------------------------ acabamentos
// silhueta em arco (porta de igreja, janela)
const archShape = (w: number, h: number) => {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return s;
};
export const arch = (w: number, h: number, depth: number, seg = 8) => new THREE.ExtrudeGeometry(archShape(w, h), { depth, bevelEnabled: false, curveSegments: seg });

// moldura de pedra em arco, vazada (porta em que se passa)
const archRing = (w: number, h: number, W: number, H: number, depth: number, seg = 10) => {
  const s = new THREE.Shape(), r = w / 2, R = W / 2;
  s.moveTo(-R, 0);
  s.lineTo(-R, H - R);
  s.absarc(0, H - R, R, Math.PI, 0, true);
  s.lineTo(R, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
};

export interface WinOpts {
  w?: number;
  h?: number;
  shutter?: string | null;
  flowers?: boolean;
  arched?: boolean;
  trim?: string;
  lit?: boolean;
  seed?: number;
}
// janela na face +z em (x, y do meio, z da parede)
export function windowAt(x: number, y: number, zf: number, o: WinOpts = {}): Geo[] {
  const { w = 0.78, h = 0.95, shutter = "#4d6a78", flowers = false, arched = false, trim = C.dark, lit = true, seed = 1 } = o;
  const p: Geo[] = [];
  const g0 = lit ? "#e8b45c" : "#33485a", g1 = lit ? "#ffe2a0" : "#6f90a4";
  if (arched) {
    p.push(pc(arch(w + 0.26, h + 0.2, 0.12), C.cut, [x, y - h / 2 - 0.06, zf - 0.02], { surf: SURF.pedra, top: C.cutT }));
    p.push(pc(arch(w, h, 0.03), g0, [x, y - h / 2, zf + 0.09], { tex: 0, top: g1, vary: 0 }));
    p.push(pc(box(0.05, h, 0.05), C.iron, [x, y, zf + 0.12]), pc(box(w, 0.05, 0.05), C.iron, [x, y - 0.05, zf + 0.12]));
  } else {
    p.push(pc(box(w, h, 0.05), g0, [x, y, zf + 0.0], { tex: 0, top: g1, vary: 0 }));
    for (const s of [-1, 1]) p.push(pc(box(0.12, h + 0.2, 0.15), trim, [x + s * (w / 2 + 0.05), y, zf + 0.04], { top: C.darkT, seed: seed + s }));
    p.push(pc(box(w + 0.42, 0.15, 0.2), trim, [x, y + h / 2 + 0.07, zf + 0.06], { top: C.darkT }), pc(box(w + 0.46, 0.12, 0.28), trim, [x, y - h / 2 - 0.06, zf + 0.1], { top: C.oakT }));
    p.push(pc(box(0.055, h, 0.07), trim, [x, y, zf + 0.03]), pc(box(w, 0.055, 0.07), trim, [x, y + h * 0.12, zf + 0.03]));
  }
  if (shutter)
    for (const s of [-1, 1]) {
      const q: Geo[] = [pc(box(w * 0.52, h + 0.02, 0.06), shutter, [0, 0, 0], { surf: SURF.madeira, top: shutter, seed: seed + s + 5 })];
      for (const dy of [-0.32, 0.32]) q.push(pc(box(w * 0.5, 0.07, 0.04), shutter, [0, dy * h, 0.04], { surf: SURF.madeira }));
      const m = new THREE.Matrix4().makeRotationY(s * -0.22).setPosition(x + s * (w / 2 + 0.13 + w * 0.26), y, zf + 0.12);
      q.forEach((g) => p.push(g.applyMatrix4(m)));
    }
  if (flowers) {
    const r = rng(seed * 7 + 3);
    p.push(pc(box(w + 0.3, 0.2, 0.28), C.plank, [x, y - h / 2 - 0.2, zf + 0.25], { top: C.plankT }));
    const cs = ["#c8404e", "#e8c04a", "#d86a9a", "#e8e2d8"], c0 = Math.floor(r() * 4);
    for (let i = 0; i < 11; i++) {
      const fx = x - w / 2 - 0.05 + (i / 10) * (w + 0.1), green = i % 3 === 0;
      p.push(pc(new THREE.IcosahedronGeometry(green ? 0.1 : 0.075, 1), green ? "#4c7a38" : cs[(c0 + (i % 2)) % 4], [fx, y - h / 2 - 0.08 + r() * 0.07, zf + 0.25 + (r() - 0.5) * 0.16], { tex: 0, top: green ? "#7aa850" : undefined }));
    }
  }
  return p;
}
export function doorAt(x: number, zf: number, o: { w?: number; h?: number; color?: string; top?: string; arched?: boolean; frame?: string; y?: number; folha?: Geo[] } = {}): Geo[] {
  const { w = 1.05, h = 2.05, color = C.plank, top = C.plankT, arched = false, frame = C.dark, y = 0.18 } = o;
  const p: Geo[] = [], f = o.folha ?? p; // `folha` separa a porta do batente (porta que abre)
  if (arched) {
    p.push(pc(o.folha ? archRing(w, h + 0.1, w + 0.5, h + 0.28, 0.3) : arch(w + 0.5, h + 0.28, 0.2, 10), C.cut, [x, y - 0.1, zf - (o.folha ? 0.16 : 0.06)], { surf: SURF.pedra, top: C.cutT }));
    f.push(pc(arch(w, h, 0.06, 10), color, [x, y, zf + 0.12], { surf: SURF.madeira, top }));
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI, R = w / 2 + 0.16;
      p.push(pc(box(0.24, 0.27, 0.14), i === 4 ? C.goldT : C.cut, [x + Math.cos(a) * R, y + h - w / 2 + Math.sin(a) * R, zf + 0.14], { r: [0, 0, a - Math.PI / 2], surf: SURF.pedra, top: C.cutT, seed: i }));
    }
  } else {
    for (const s of [-1, 1]) p.push(pc(box(0.16, h + 0.14, 0.2), frame, [x + s * (w / 2 + 0.07), y + h / 2, zf + 0.05], { top: C.darkT, seed: s + 3 }));
    p.push(pc(box(w + 0.5, 0.2, 0.26), frame, [x, y + h + 0.08, zf + 0.07], { top: C.darkT }));
    const n = Math.round(w / 0.21);
    for (let i = 0; i < n; i++) f.push(pc(box(w / n - 0.012, h, 0.07), color, [x - w / 2 + ((i + 0.5) * w) / n, y + h / 2, zf + 0.03 + (i % 2) * 0.008], { surf: SURF.madeira, top, seed: i + 3, vary: 0.12 }));
  }
  const z = zf + (arched ? 0.2 : 0.09);
  for (const yy of [0.22, 0.72]) f.push(pc(box(w * 0.86, 0.075, 0.04), C.iron, [x - w * 0.05, y + h * yy, z], { surf: SURF.ferro, top: C.ironT }));
  f.push(pc(new THREE.TorusGeometry(0.065, 0.018, 5, 10), C.gold, [x + w * 0.33, y + h * 0.46, z + 0.03], { surf: SURF.ferro, top: C.goldT }));
  // degraus de pedra
  p.push(pc(box(w + 0.4, 0.16, 0.5, 0.04), "#857c72", [x, 0.12, zf + 0.34], { surf: SURF.pedra, top: "#a59a8d" }), pc(box(w + 0.75, 0.1, 0.82, 0.04), "#786f66", [x, 0.06, zf + 0.5], { surf: SURF.pedra, top: "#958b7f", seed: 4 }));
  return p;
}
// porta larga, de duas folhas: batente (ou arco de pedra), verga e degrau comprido
function portal(x: number, zf: number, w: number, h: number, arched: boolean, frame: string): Geo[] {
  const p: Geo[] = [];
  if (arched) {
    // o canto de parede entre o vão quadrado e o arco
    const r = w / 2 - 0.05, y0 = h + 0.62 - r, sh = new THREE.Shape();
    sh.moveTo(r, y0);
    sh.lineTo(w / 2 + 0.02, y0), sh.lineTo(w / 2 + 0.02, h + 0.7), sh.lineTo(-w / 2 - 0.02, h + 0.7), sh.lineTo(-w / 2 - 0.02, y0), sh.lineTo(-r, y0);
    sh.absarc(0, y0, r, Math.PI, 0, true);
    p.push(pc(new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: false, curveSegments: 14 }), "#978d80", [x, 0, zf - 0.29], { surf: SURF.cantaria, top: C.cutT }));
  }
  if (arched) p.push(pc(archRing(w - 0.1, h + 0.62, w + 0.55, h + 0.95, 0.34, 14), C.cut, [x, 0, zf - 0.18], { surf: SURF.pedra, top: C.cutT }), pc(box(0.36, 0.42, 0.44, 0.05), C.cutT, [x, h + 0.82, zf + 0.02], { surf: SURF.pedra, top: "#c9bfb0" }));
  else {
    for (const s of [-1, 1]) p.push(pc(box(0.24, h + 0.1, 0.3, 0.04), frame, [x + s * (w / 2 + 0.06), h / 2 + 0.05, zf + 0.06], { top: C.darkT, seed: s + 3 }), pc(box(0.36, 0.34, 0.42, 0.05), C.cut, [x + s * (w / 2 + 0.06), 0.18, zf + 0.06], { surf: SURF.pedra, top: C.cutT }), pc(box(0.12, 0.62, 0.12), frame, [x + s * (w / 2 - 0.2), h - 0.2, zf + 0.1], { r: [0, 0, s * 0.8], top: C.darkT }));
    p.push(pc(box(w + 0.72, 0.3, 0.36, 0.04), frame, [x, h + 0.12, zf + 0.08], { top: C.oakT }));
  }
  p.push(pc(box(w + 0.7, 0.14, 0.55, 0.04), "#857c72", [x, 0.09, zf + 0.36], { surf: SURF.pedra, top: "#a59a8d" }), pc(box(w + 1.1, 0.09, 0.9, 0.04), "#786f66", [x, 0.05, zf + 0.54], { surf: SURF.pedra, top: "#958b7f", seed: 4 }));
  return p;
}
function meiaFolha(x: number, zf: number, w: number, h: number, lado: number, arched: boolean, c: string, t: string): Geo[] {
  const g: Geo[] = [], n = Math.max(3, Math.round(w / 0.24));
  // no arco, cada tábua sobe até onde a curva deixa
  const R = w + 0.03, topo = (px: number) => (arched ? h + 0.62 + 0.2 - R + Math.sqrt(Math.max(0, R * R - px * px)) : h + 0.2);
  for (let i = 0; i < n; i++) {
    const px = ((i + 0.5) / n) * w, H = topo(px);
    g.push(pc(box(w / n - 0.012, H, 0.08), c, [x + (lado > 0 ? 1 : -1) * (px - w / 2), 0.12 + H / 2, zf + 0.02 + (i % 2) * 0.008], { surf: SURF.madeira, top: t, seed: i + 3, vary: 0.12 }));
  }
  for (const y of [0.5, 1.2, 1.95]) g.push(pc(box(w * 0.86, 0.085, 0.04), C.iron, [x + lado * w * 0.05, y, zf + 0.09], { surf: SURF.ferro, top: C.ironT }));
  g.push(pc(new THREE.TorusGeometry(0.09, 0.022, 6, 14), C.gold, [x - lado * w * 0.34, 1.15, zf + 0.12], { surf: SURF.ferro, top: C.goldT }));
  return g;
}
// lampião de parede (braço de ferro); devolve também onde fica a luz
export const lantern = (x: number, y: number, z: number): Geo[] => [
  pc(box(0.05, 0.05, 0.34), C.iron, [x, y + 0.26, z + 0.16], { tex: 0 }),
  pc(box(0.19, 0.25, 0.19, 0.03), "#ffc766", [x, y, z + 0.3], { tex: 0, top: "#ffeab0", vary: 0 }),
  pc(new THREE.ConeGeometry(0.17, 0.13, 4).rotateY(Math.PI / 4), C.iron, [x, y + 0.19, z + 0.3], { tex: 0, top: C.ironT }),
  pc(box(0.2, 0.04, 0.2, 0.01), C.iron, [x, y - 0.14, z + 0.3], { tex: 0 }),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => pc(box(0.025, 0.26, 0.025, 0.005), C.iron, [x + a * 0.095, y, z + 0.3 + b * 0.095], { tex: 0 }))),
];
// placa pendurada num braço de ferro, virada pra câmera
export function sign(x: number, y: number, z: number, color: string, icon: Geo[]): Geo[] {
  const p = [pc(box(0.06, 0.06, 1.15), C.iron, [x, y + 0.55, z + 0.55], { surf: SURF.ferro }), pc(box(0.05, 0.05, 0.75), C.iron, [x, y + 0.28, z + 0.32], { r: [-0.75, 0, 0], surf: SURF.ferro })];
  for (const s of [-1, 1]) p.push(pc(box(0.025, 0.2, 0.025, 0.005), C.iron, [x + s * 0.34, y + 0.44, z + 1.0], { tex: 0 }));
  p.push(pc(box(1.02, 0.78, 0.09, 0.05), C.dark, [x, y, z + 1.0], { surf: SURF.madeira, top: C.darkT }), pc(box(0.88, 0.64, 0.1, 0.04), color, [x, y, z + 1.01], { surf: SURF.madeira, top: color }));
  const m = new THREE.Matrix4().makeTranslation(x, y, z + 1.08);
  icon.forEach((g) => p.push(g.applyMatrix4(m)));
  return p;
}

// ------------------------------------------------------------------ casa
export interface HouseOpts {
  w: number;
  d: number;
  floors?: 1 | 2;
  h?: number; // pé-direito
  rise?: number;
  roof: RoofKind;
  walls: "enxaimel" | "pedra" | "reboco" | "cantaria";
  color?: string; // reboco
  turn?: boolean; // frontão pra câmera
  shutter?: string | null;
  door?: number | null; // x da porta (null = sem)
  doorColor?: [string, string];
  chimney?: [number, number] | null; // posição na planta
  dormers?: number[]; // x das água-furtadas (só sem `turn`)
  flowers?: boolean;
  seed?: number;
  trim?: string;
  dark?: boolean; // ninguém mora aqui: janela apagada
  back?: boolean; // casa de fundo: sem porta nem miudeza
  wing?: { x: number; w: number; d: number }; // ala avançada com frontão próprio (planta em L)
  porch?: { x: number; w: number; d: number }; // alpendre com pilares na frente
  moss?: number; // 0..1: musgo e remendo no telhado
  oca?: boolean; // casa em que se entra: parede fina e vão na porta (o que some com o jogador dentro sai em `geo`; o que fica, em `casca`)
  vao?: number; // largura da porta, na casa oca
}
export interface House {
  geo: Geo[];
  lamps: V3[]; // luzes à noite
  smoke: V3 | null;
  top: number;
  casca: Geo[]; // só na casa oca: fundo, lados e a mureta da frente
  folhas: { x: number; g: Geo[] }[]; // só na casa oca: cada folha da porta, com a dobradiça em x
  meio: Geo[]; // só no sobrado oco: frente do térreo e paredes de cima (somem só com o jogador no térreo)
}
export const PAREDE = 0.3, MURETA = 0.5; // casa oca: grossura da parede e altura que sobra da frente com o jogador dentro
export function house(o: HouseOpts): House {
  const win = (x: number, y: number, z: number, q: WinOpts = {}) => windowAt(x, y, z, { lit: !o.dark, ...q });
  const { w, d, floors = 1, h = 2.65, walls, color = C.cream, turn = false, shutter = "#4d6a78", door = 0, chimney = null, dormers = [], flowers = true, seed = 1, trim = C.dark } = o;
  const span = turn ? w : d, rise = o.rise ?? span * 0.46;
  const r = rng(seed * 911 + 7), p: Geo[] = [], lamps: V3[] = [];
  const base = walls === "pedra" || walls === "cantaria" ? 0.3 : 0.72;
  const jet = floors === 2 && walls === "enxaimel" ? 0.32 : 0; // andar de cima avança
  const H = h * floors, zf = d / 2, zu = zf + jet;
  const wallSurf = walls === "pedra" ? SURF.alvenaria : walls === "cantaria" ? SURF.cantaria : SURF.reboco;
  const wc = walls === "pedra" ? "#978a7a" : walls === "cantaria" ? C.cut : color;
  const wt = walls === "pedra" ? "#b3a592" : walls === "cantaria" ? C.cutT : color;
  // embasamento de pedra e corpo
  const casca: Geo[] = [], meio: Geo[] = [], folhas: House["folhas"] = [], oca = !!o.oca && door !== null, vao = o.vao ?? 1.1, larga = vao > 1.5, arco = larga && walls === "cantaria", vh = arco ? 3.04 : larga ? 2.42 : 2.18;
  const A = oca && floors === 2 ? meio : p; // onde cai o que é da frente do térreo
  if (oca) {
    const T = PAREDE, m = MURETA, a = door - vao / 2, b = door + vao / 2, X = w / 2, Z = d / 2, B = base + 0.1;
    const pd = (q: Geo[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, alto = false) => q.push(wall(x1 - x0, y1 - y0, z1 - z0, alto && walls === "pedra" ? SURF.reboco : wallSurf, alto && walls === "pedra" ? color : wc, alto && walls === "pedra" ? color : wt, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]));
    const pe = (x0: number, x1: number, y1: number, z0: number, z1: number) => casca.push(wall(x1 - x0, y1, z1 - z0, SURF.alvenaria, "#7c7166", "#a09384", [(x0 + x1) / 2, y1 / 2 - 0.05, (z0 + z1) / 2], 0.05));
    pd(casca, -X, X, 0, h, -Z, -Z + T), pd(casca, -X, -X + T, 0, h, -Z + T, Z), pd(casca, X - T, X, 0, h, -Z + T, Z);
    pd(casca, -X + T, a, 0, m, Z - T, Z), pd(casca, b, X - T, 0, m, Z - T, Z);
    pd(A, -X + T, a, m, h, Z - T, Z), pd(A, b, X - T, m, h, Z - T, Z), pd(A, a, b, vh, h, Z - T, Z);
    if (floors === 2) {
      // andar de cima: por fora avança com o balanço, por dentro a parede continua no mesmo quadrado
      const XX = X + jet / 2, ZZ = Z + jet;
      pd(meio, -XX, XX, h, h * 2, -ZZ, -Z + T, true), pd(meio, -XX, -X + T, h, h * 2, -Z + T, ZZ, true), pd(meio, X - T, XX, h, h * 2, -Z + T, ZZ, true);
      pd(meio, -X + T, X - T, h, h + m, Z - T, ZZ, true), pd(p, -X + T, X - T, h + m, h * 2, Z - T, ZZ, true);
    }
    // o pé de pedra, só do lado de fora
    pe(-X - 0.12, X + 0.12, B, -Z - 0.12, -Z + 0.02), pe(-X - 0.12, -X + 0.02, B, -Z, Z + 0.12), pe(X - 0.02, X + 0.12, B, -Z, Z + 0.12);
    pe(-X, a, Math.min(B, m), Z - 0.02, Z + 0.12), pe(b, X, Math.min(B, m), Z - 0.02, Z + 0.12);
    if (B > m) for (const [x0, x1] of [[-X, a], [b, X]]) A.push(wall(x1 - x0, B - m + 0.05, 0.14, SURF.alvenaria, "#7c7166", "#a09384", [(x0 + x1) / 2, (B + m) / 2 - 0.05, Z + 0.05], 0.05));
  } else {
    p.push(wall(w + 0.24, base + 0.1, d + 0.24, SURF.alvenaria, "#7c7166", "#a09384", [0, base / 2, 0], 0.05));
    p.push(wall(w, h + 0.1, d, wallSurf, wc, wt, [0, h / 2, 0]));
  }
  if (floors === 2 && !oca) p.push(wall(w + jet, h + 0.1, d + jet * 2, walls === "pedra" && seed % 2 ? SURF.reboco : wallSurf, walls === "pedra" && seed % 2 ? color : wc, walls === "pedra" && seed % 2 ? color : wt, [0, h * 1.5, 0]));
  // frontões
  {
    const W = turn ? w : d + jet * 2, dep = turn ? d + jet * 2 : w;
    const sh = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false });
    g.translate(0, 0, -dep / 2);
    if (!turn) g.rotateY(Math.PI / 2);
    p.push(pc(g, walls === "enxaimel" ? color : wt, [0, H, 0], { surf: walls === "enxaimel" ? SURF.reboco : wallSurf, vary: 0 }));
  }
  p.push(...roof({ w: turn ? d + jet * 2 : w + jet, d: turn ? w + jet : d + jet * 2, rise, y: H, kind: o.roof, seed, turn, trim, over: 0.45, sag: 0.05 + r() * 0.06 }));
  // quinas de pedra lavrada
  if (walls === "pedra" || walls === "cantaria")
    for (const s of [-1, 1]) for (let i = 0; i * 0.42 < h * (floors === 2 && walls === "pedra" ? 1 : floors) - 0.2; i++) A.push(pc(box(i % 2 ? 0.5 : 0.34, 0.39, 0.34, 0.04), C.cut, [s * (w / 2 - (i % 2 ? 0.17 : 0.09)), 0.35 + i * 0.42, zf - 0.09], { surf: SURF.pedra, top: C.cutT, seed: i + s * 9 }));
  // enxaimel na fachada (peças saltadas)
  let F = p; // de quem é o andar que está sendo desenhado
  const beam = (x: number, y: number, len: number, wd: number, z: number, rz = 0, s = 0) => F.push(pc(box(rz || wd < len ? wd : len, rz || wd < len ? len : wd, 0.13, 0.03), trim, [x, y, z + 0.03], { r: [0, 0, rz], top: C.darkT, seed: Math.round(x * 13 + y * 7) + s }));
  // musgo que desce do beiral e tábua de remendo: telhado velho conta história
  if (o.moss && !turn) {
    const half = (d + jet * 2) / 2, run = half + 0.45, drop = rise * (run / half), ang = Math.atan2(drop, run), top = H + rise + 0.12;
    const at = (x: number, t: number, up: number): V3 => [x, top - drop * t + up * Math.cos(ang), run * t + up * Math.sin(ang)];
    for (let i = 0; i < Math.round(o.moss * 15); i++) {
      const x = (r() - 0.5) * (w - 0.6), t = 1 - r() * r() * 0.6, s = 0.12 + r() * 0.2;
      for (let k = 0; k < 3; k++) p.push(pc(new THREE.IcosahedronGeometry(1, 1), "#3d5528", at(x + (r() - 0.5) * s * 2.8, Math.min(0.98, t + (r() - 0.5) * 0.1), 0.035), { r: [ang, r() * 3, 0], s: [s * (0.6 + r() * 0.6), 0.055 + r() * 0.03, s * (0.5 + r() * 0.4)], tex: 0, top: "#5b7638", vary: 0.1 }));
    }
    if (o.moss > 0.4) {
      const x = (r() - 0.5) * w * 0.6, t = 0.35 + r() * 0.3;
      for (let k = 0; k < 3; k++) p.push(pc(box(0.95 - k * 0.12, 0.05, 0.2), C.plank, at(x + (r() - 0.5) * 0.12, t + k * 0.055, 0.11), { r: [ang, 0, (r() - 0.5) * 0.12], top: C.plankT, seed: seed + k }));
    }
  }
  const doors = door === null || o.back ? [] : [door];
  const wx: number[][] = [];
  for (let f = 0; f < floors; f++) {
    F = f ? p : A;
    const z = f ? zu : zf, y0 = f ? h : base, y1 = h * (f + 1), ww = f ? w + jet : w;
    // janelas: espalhadas onde não há porta
    const slots = Math.max(1, Math.floor((ww - 0.8) / 2.05));
    const xs: number[] = [];
    for (let i = 0; i < slots; i++) {
      const x = ((i + 0.5) / slots - 0.5) * (ww - 0.7);
      if (f === 0 && doors.some((q) => Math.abs(q - x) < (oca ? vao / 2 + 0.9 : 1.45))) continue;
      if (o.wing && Math.abs(x - o.wing.x) < o.wing.w / 2 + 0.55) continue;
      xs.push(x);
    }
    wx.push(xs);
    if (walls === "enxaimel") {
      F.push(pc(box(ww + 0.16, 0.22, 0.2), trim, [0, y1 - 0.08, z + 0.03], { top: C.darkT }), ...(f === 0 && oca && door !== null ? [[-ww / 2 - 0.07, door - vao / 2], [door + vao / 2, ww / 2 + 0.07]] : [[-ww / 2 - 0.07, ww / 2 + 0.07]]).map(([a, b]) => pc(box(b - a, 0.2, 0.18), trim, [(a + b) / 2, y0 + 0.08, z + 0.03], { top: C.darkT, seed: 2 })));
      const posts = new Set<number>([-ww / 2 + 0.1, ww / 2 - 0.1]);
      xs.forEach((x) => [x - 0.82, x + 0.82].forEach((q) => Math.abs(q) < ww / 2 - 0.45 && posts.add(q)));
      if (f === 0) doors.forEach((q) => [q - (oca ? vao / 2 + 0.23 : 0.78), q + (oca ? vao / 2 + 0.23 : 0.78)].forEach((t) => Math.abs(t) < ww / 2 - 0.4 && posts.add(t)));
      const list = [...posts].sort((a, b) => a - b);
      list.forEach((x, i) => {
        if (i && x - list[i - 1] < 0.3) return;
        beam(x, (y0 + y1) / 2, y1 - y0 - 0.1, 0.18, z, 0, i);
      });
      // mãos-francesas nos vãos cegos
      for (let i = 0; i + 1 < list.length; i++) {
        const gap = list[i + 1] - list[i], m = (list[i] + list[i + 1]) / 2;
        if (gap < 0.5 || xs.some((x) => Math.abs(x - m) < 0.3) || (f === 0 && doors.some((x) => Math.abs(x - m) < 0.4))) continue;
        const hh = y1 - y0 - 0.3;
        beam(m, (y0 + y1) / 2, Math.hypot(gap, hh) - 0.12, 0.15, z - 0.02, (i % 2 ? 1 : -1) * Math.atan2(gap - 0.1, hh), i);
      }
      // peitoril embaixo das janelas
      xs.forEach((x) => beam(x, y0 + (y1 - y0) * 0.24, 1.5, 0.13, z - 0.01));
    }
    xs.forEach((x, i) => {
      const y = y0 + (y1 - y0) * (f ? 0.56 : 0.6);
      F.push(...win(x, y, z, { shutter: walls === "cantaria" ? null : shutter, flowers: flowers && (i + f + seed) % 2 === 0, arched: walls === "cantaria", trim, seed: seed + i + f * 5, h: walls === "cantaria" ? 1.25 : 0.95 }));
      if (i % 2 === 0) lamps.push([x, y, z + 0.4]);
    });
    // cabeças de viga sob o andar saltado
    if (f === 1 && jet) for (let x = -w / 2 + 0.35; x < w / 2; x += 0.62) F.push(pc(box(0.17, 0.2, jet + 0.22), trim, [x, h - 0.16, zf + jet / 2 + 0.04], { top: C.darkT, seed: Math.round(x * 9) }));
  }
  F = p;
  if (turn) {
    const z = floors === 2 ? zu : zf;
    if (walls === "enxaimel") {
      beam(0, H + rise * 0.42, rise * 0.84, 0.17, z);
      for (const s of [-1, 1]) beam(s * w * 0.19, H + rise * 0.26, rise * 0.62, 0.14, z - 0.01, s * 0.5);
    }
    p.push(...win(0, H + rise * 0.36, z + 0.02, { w: 0.62, h: 0.72, shutter: null, arched: walls === "cantaria", trim, seed: seed + 40 }));
    lamps.push([0, H + rise * 0.36, z + 0.4]);
  }
  for (const x of doors) {
    const [c1, c2] = o.doorColor ?? [C.plank, C.plankT], arched = walls === "cantaria" || (walls === "pedra" && seed % 2 === 0 && !larga), hp = arco ? vh - 0.62 : vh, lx = x + (oca ? vao / 2 + 0.5 : 1);
    if (oca && larga) A.push(...portal(x, zf, vao, hp, arched, trim)), folhas.push(...[-1, 1].map((k) => ({ x: x + k * (vao / 2 - 0.02), g: meiaFolha(x + (k * vao) / 4, zf, vao / 2 - 0.05, hp - 0.24, k, arched, c1, c2) })));
    else {
      const g: Geo[] = [];
      A.push(...doorAt(x, zf, { arched, color: c1, top: c2, frame: trim, folha: oca ? g : undefined }));
      if (oca) folhas.push({ x: x - 0.525, g });
    }
    A.push(...lantern(lx, 2.0, zf + 0.04));
    lamps.push([lx, 2.0, zf + 0.6]);
    if (larga && oca) A.push(...lantern(x - vao / 2 - 0.5, 2.0, zf + 0.04)), lamps.push([x - vao / 2 - 0.5, 2.0, zf + 0.6]);
  }
  // pináculo na ponta do frontão
  if (turn) p.push(pc(box(0.13, 0.9, 0.13), trim, [0, H + rise + 0.35, (d + jet * 2) / 2 + 0.36], { top: C.darkT }), pc(new THREE.SphereGeometry(0.11, 8, 6), C.gold, [0, H + rise + 0.86, (d + jet * 2) / 2 + 0.36], { surf: SURF.ferro, top: C.goldT }));
  if (o.porch) {
    const { x, w: pw, d: pd } = o.porch, rs = 0.55 + pd * 0.22, y = Math.min(2.45, h - 0.15);
    // meia-água apoiada na parede, com pilares, mãos-francesas e um degrau de laje
    roof({ w: pw, d: pd * 2, rise: rs, y, kind: o.roof, seed: seed + 80, over: 0.2, gable: 0.18, sag: 0.02, trim }).forEach((g) => A.push(g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, zf - 0.02))));
    A.push(wall(pw + 0.1, 0.12, pd, SURF.lajota, "#8d857a", "#aaa094", [x, 0.05, zf + pd / 2], 0.03));
    for (const s of [-1, 1]) {
      const px = x + s * (pw / 2 - 0.1), pz = zf + pd - 0.12;
      A.push(pc(box(0.17, y, 0.17), trim, [px, y / 2, pz], { top: C.darkT, seed: s + 4 }), pc(box(0.32, 0.26, 0.32, 0.05), C.cut, [px, 0.13, pz], { surf: SURF.pedra, top: C.cutT }));
      A.push(pc(box(0.1, 0.62, 0.1), trim, [px - s * 0.22, y - 0.28, pz], { r: [0, 0, s * -0.8], top: C.darkT }));
    }
    A.push(pc(box(pw + 0.1, 0.16, 0.16), trim, [x, y - 0.02, zf + pd - 0.12], { top: C.darkT }));
  }
  if (o.wing) {
    const { x, w: ww, d: wd } = o.wing, D = d / 2 + wd;
    const q = house({ w: ww, d: D, floors, h, rise: Math.min(rise * 0.92, ww * 0.62), roof: o.roof, walls, color, turn: true, shutter, door: null, seed: seed + 17, trim, flowers });
    const m = new THREE.Matrix4().makeTranslation(x, 0, D / 2);
    q.geo.forEach((g) => p.push(g.applyMatrix4(m)));
    q.lamps.forEach((l) => lamps.push([l[0] + x, l[1], l[2] + D / 2]));
  }
  // água-furtada
  for (const x of dormers) {
    const t = 0.42, y = H + rise * (1 - t) - 0.55, z = (d / 2 + jet) * t + 1.05;
    p.push(wall(1.25, 1.3, 1.9, SURF.reboco, color, color, [x, y + 0.5, z - 0.95]));
    p.push(...win(x, y + 0.55, z, { w: 0.6, h: 0.7, shutter: null, trim, seed: seed + 60 + Math.round(x) }));
    for (const s of [-1, 1]) p.push(pc(box(0.13, 1.2, 0.12), trim, [x + s * 0.6, y + 0.55, z + 0.02], { top: C.darkT }));
    const m = new THREE.Matrix4().makeTranslation(x, 0, z - 0.85);
    roof({ w: 1.7, d: 1.25, rise: 0.72, y: y + 1.12, kind: o.roof, seed: seed + 70, turn: true, over: 0.22, gable: 0.25, sag: 0, trim }).forEach((g) => p.push(g.applyMatrix4(m)));
    lamps.push([x, y + 0.5, z + 0.4]);
  }
  let smoke: V3 | null = null;
  if (chimney) {
    const [cx, cz] = chimney, y0 = H - 0.2, y1 = H + rise + 0.75;
    p.push(wall(0.86, y1 - y0, 0.78, walls === "enxaimel" ? SURF.tijolo : SURF.alvenaria, walls === "enxaimel" ? C.brick : "#85786a", walls === "enxaimel" ? C.brickT : "#a89a88", [cx, (y0 + y1) / 2, cz], 0.04));
    p.push(pc(box(1.08, 0.17, 1.0, 0.04), C.cut, [cx, y1 - 0.05, cz], { surf: SURF.pedra, top: C.cutT }), pc(box(0.62, 0.05, 0.54), "#1c1614", [cx, y1 + 0.03, cz], { tex: 0 }));
    for (const s of [-1, 1]) p.push(pc(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 9), C.brick, [cx + s * 0.2, y1 + 0.2, cz], { surf: SURF.pedra, top: C.brickT }));
    smoke = [cx, y1 + 0.45, cz];
  }
  return { geo: p, lamps, smoke, top: H + rise, casca, meio, folhas };
}

export const joined = (parts: Geo[]) => merge(parts);
