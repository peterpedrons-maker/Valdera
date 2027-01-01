import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Prim } from "../sculpt";
import type { Def, V3 } from "./base";
import { Kit, chapas, chifres, cinta, cogumelo, crista, cristal, flecha, musgo } from "./enfeites";

// DETALHE DE CADA VERSÃO (sim/data/versoes.ts): espinho no lombo, ombreira, cristal, musgo… As peças assentam na superfície do corpo, pelo mesmo raio das
// marcas dos raros, mas não entram na escultura: são malhas pequenas presas no osso. Assim a versão nova não pede outro corpo esculpido nem outra memória.
// Quem tem ombro (ogro, goblin, golem) guarda o tronco no osso 1 e a cabeça no 2; o resto, tronco no 0 e cabeça no 1.
const { sin, cos, PI } = Math, OSSO = ["#efe4cc", "#c8b494"], ACO = "#9aa4b4", FERRO = "#5e6674";
type Faz = (k: Kit, tronco: number, cab: number, ombro: [osso: number, x: number][], R: number) => void;
const MARCAS: Record<string, Faz> = {
  crista: (k, b, _c, o) => (o.length ? [0.25, 0.5, 0.75, 0.95].forEach((y, i) => { const p = k.back(b, 0, y); k.add(b, { kind: "cone", a: [p[0], p[1], p[2] + 0.03], b: [p[0], p[1] + 0.07, p[2] - 0.17 + i * 0.015], ra: 0.05, rb: 0.006, color: OSSO[i % 2] }); }) : crista(k, b, 0.92, 0.25, 7, 0.15, 0.045, OSSO, 0.6)),
  flechas: (k, b) => { flecha(k, b, k.up(b, 0.35, 0.5), [0.35, 0.85, -0.3]); flecha(k, b, k.up(b, -0.3, 0.3), [-0.4, 0.8, -0.35], "#f0ead8"); },
  chapas: (k, b) => chapas(k, b, [0.74, 0.54, 0.34], 0.17, ACO, FERRO),
  couraca: (k, b, c, o) => { MARCAS.ombreira(k, b, c, o, 1); MARCAS.crista(k, b, c, o, 1); },
  ombreira: (k, _b, _c, o) => o.forEach(([i, lado]) => {
    const p = k.up(i, (lado * 1.08) / Math.max(0.01, k.pos(i, 1, 0, 0)[0]), 0.5), x = Math.sign(lado);
    k.add(i, { kind: "ell", c: [p[0] + x * 0.02, p[1] - 0.03, p[2]], r: [0.15, 0.085, 0.16], color: ACO }, { kind: "ell", c: [p[0] + x * 0.07, p[1] - 0.1, p[2]], r: [0.14, 0.07, 0.15], color: FERRO });
    for (const z of [-0.08, 0.08]) k.add(i, { kind: "cone", a: [p[0] + x * 0.05, p[1] + 0.02, p[2] + z], b: [p[0] + x * 0.1, p[1] + 0.16, p[2] + z * 1.3], ra: 0.03, rb: 0.004, color: OSSO[0] });
  }),
  cristais: (k, b, _c, o) => { const cor = ["#8ad8ff", "#e0f6ff", "#5aa8e8"]; if (o.length) { cristal(k, b, k.back(b, 0.3, 0.8), [0.4, 1, -0.5], 0.26, cor); cristal(k, b, k.back(b, -0.35, 0.65), [-0.5, 0.9, -0.5], 0.22, cor); } else { cristal(k, b, k.up(b, 0.35, 0.4), [0.5, 1, -0.1], 0.24, cor); cristal(k, b, k.up(b, -0.3, 0.6), [-0.5, 1, 0], 0.2, cor); } },
  musgo: (k, b) => musgo(k, b, 11, ["#6a9a3a", "#8aba4a", "#4a7a2a"], 0.085),
  flores: (k, b) => { for (let i = 0; i < 7; i++) { const p = k.up(b, sin(i * 7.3) * 0.5, 0.15 + ((i * 0.618) % 1) * 0.7); for (let j = 0; j < 5; j++) { const a = (j / 5) * PI * 2; k.add(b, { kind: "ell", c: [p[0] + sin(a) * 0.035, p[1] + 0.02, p[2] + cos(a) * 0.035], r: [0.026, 0.014, 0.026], color: i % 2 ? "#ff9ac8" : "#ffd0e4" }); } k.add(b, { kind: "ell", c: [p[0], p[1] + 0.03, p[2]], r: [0.02, 0.016, 0.02], color: "#ffd24a" }); } },
  cogumelos: (k, b) => { musgo(k, b, 6, ["#6a9a3a", "#4a7a2a"], 0.07); cogumelo(k, b, 0.45, 0.5, 0.2, "#e0503a"), cogumelo(k, b, -0.45, 0.4, 0.16, "#e8a03a"), cogumelo(k, b, 0.15, 0.2, 0.18, "#e0503a"); },
  penacho: (k, _b, c) => crista(k, c, 0.6, 0.05, 5, 0.17, 0.028, ["#d8483a", "#8a2a24"], 0.9),
  chifres: (k, _b, c) => chifres(k, c, 0.5, 0.45, [[0.1, 0.1, -0.02], [0.05, 0.14, -0.04], [-0.02, 0.12, 0.04]], 0.05, "#3a3038", "#d8ccb8"),
  ferrao: (k) => { const p = k.back(2, 0, 0.45); k.add(2, { kind: "cone", a: [p[0], p[1], p[2] + 0.05], b: [p[0], p[1] - 0.08, p[2] - 0.2], ra: 0.05, rb: 0.004, color: "#2a1a18" }, { kind: "ell", c: [p[0], p[1] - 0.08, p[2] - 0.2], r: [0.018, 0.018, 0.018], color: "#d8483a" }); },
  lenco: (k, _b, c, _o, R) => { cinta(k, c, k.pos(c, 0, 0.3, 0.12), [0.11 * R, 0.12 * R], 0.95, 0.02, "#b83028"); const p = k.pos(c, 0, 0.05, 0.3); k.add(c, { kind: "cone", a: p, b: [p[0] + 0.02, p[1] - 0.12, p[2] + 0.02], ra: 0.04, rb: 0.006, color: "#d84a38" }); },
  coleira: (k, _b, c, _o, R) => cinta(k, c, k.pos(c, 0, 0.42, 0.28), [0.15 * R, 0.16 * R], 0.9, 0.026, "#4a3020", "#c8d2de"),
};
const geo = (p: Prim): THREE.BufferGeometry | null => {
  const g = p.kind === "ell" ? new THREE.SphereGeometry(1, 10, 7).scale(...p.r).translate(...p.c)
    : p.kind === "box" ? new THREE.BoxGeometry(p.h[0] * 2, p.h[1] * 2, p.h[2] * 2).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0])))).translate(...p.c)
    : p.kind === "cone" ? (() => {
      const a = new THREE.Vector3(...p.a), d = new THREE.Vector3(...p.b).sub(a), l = d.length() || 0.001;
      return new THREE.CylinderGeometry(p.rb, p.ra, l, 8, 1).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l))).translate(...p.a);
    })() : null;
  if (!g) return null;
  const n = g.attributes.position.count, c = new THREE.Color(p.color), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n).fill(5), 1));
  return g;
};
const prontas = new Map<string, { bone: number; geo: THREE.BufferGeometry }[]>();
export const temMarca = (det: string) => det in MARCAS;
export function marcaDe(det: string, body: string, def: Def): { bone: number; geo: THREE.BufferGeometry }[] {
  const ch = `${det}:${body}`, ja = prontas.get(ch);
  if (ja) return ja;
  // só o que é corpo: pintura e recorte não seguram peça
  const partes = def.bones.map((b) => b.prims.filter((p) => !p.paint && !p.sub)), n = partes.map((l) => l.length), ombro = Object.keys(def.abre ?? {}).map((i): [number, number] => [+i, def.bones[+i].at[0]]), t = ombro.length ? 1 : 0;
  const cab = partes[t + 1]?.length ? t + 1 : t;
  MARCAS[det]?.(new Kit(partes), t, cab, ombro, body === "touro" || body === "mula" ? 1.25 : 1);
  // o tronco do quadrúpede se dobra em lombo e peito: cada peça vai no osso mais perto dela
  const J = def.juntas?.J ?? {}, coluna = t ? [1, ...[J.peito].filter((q) => q != null)] : [0, ...[J.lombo, J.peito].filter((q) => q != null)];
  const por = new Map<number, THREE.BufferGeometry[]>();
  partes.forEach((l, b) => l.slice(n[b]).forEach((p) => {
    const g = geo(p); if (!g) return;
    const c: V3 = p.kind === "cone" ? p.a : (p as { c: V3 }).c, d = (i: number) => { const q = def.bones[i].at; return Math.hypot(q[1] - c[1], q[2] - c[2]); };
    const o = b === t && !ombro.some((q) => q[0] === b) ? coluna.reduce((m, i) => (d(i) < d(m) ? i : m)) : b, at = def.bones[o].at;
    g.translate(-at[0], -at[1], -at[2]);
    por.set(o, [...(por.get(o) ?? []), g]);
  }));
  const r = [...por].map(([bone, l]) => ({ bone, geo: mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))! }));
  return prontas.set(ch, r), r;
}
