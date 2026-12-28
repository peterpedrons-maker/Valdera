import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, drum, pc, roof, wall } from "./kit";
import { rng } from "./props";
import { boulder, placed, tube } from "./flora";
import { SURF } from "./surface";
import { type Site, add as addW, box, carroca, cyl, lathe, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { animeMaterial } from "./materials";
import { vagonete } from "./mina";
import { GZ } from "../sim/data/ferrovale";

// Peças que se repetem nas Minas de Ferrovale. Duas mãos fizeram tudo aqui: a da Liga (tijolo, ferro, tudo reto e numerado) e a dos goblins,
// que consertaram com o que tinha à mão (viga, chapa, corda, tudo torto e funcionando).
type V3 = [number, number, number];
export type Geo = THREE.BufferGeometry;
export const FE = "#48424a", FET = "#7c747e", FG = "#64402f", FGT = "#8e5c46", TJ = "#74402f", TJT = "#a8624a", CV = "#2c282c", CVT = "#544c52", GB = "#6e7e34", GBT = "#a6b852", MO = "#b8862c", MOT = "#ecc25c", DM = "#4e3a2a", DMT = "#745a40";
export const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c): Geo => pc(g, c, p, { tex: 0, vary: 0, r, top: t });
export const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = FE, t = FET): Geo => pc(g, c, p, { surf: SURF.ferro, r, top: t, vary: 0.03 });
export const rubro = (g: Geo, p: V3, r: V3 = [0, 0, 0]): Geo => ferro(g, p, r, FG, FGT); // ferro que já enferrujou
export const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c): Geo => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (p.length && (add(S, p, x, lz, ry).userData.soft = true));
// o que está quente brilha sozinho: o mesmo material do resto, só com luz própria (nada de programa novo na placa de vídeo)
let BRASA: THREE.MeshToonMaterial | null = null;
export const comecaBrasa = () => void ((BRASA = animeMaterial({ vertexColors: true })), BRASA.emissive.set("#5a1804"));
export const quente = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => {
  if (!p.length) return;
  const m = addW(S, p, x, lz + GZ, ry, BRASA!);
  m.userData.soft = true, m.castShadow = false;
};
export const brasa = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = "#e2560e", t = "#ffa034"): Geo => pc(g, c, p, { tex: 0, vary: 0.1, r, top: t });

// monte: minério, carvão, cinza ou refugo, com pedra grande na barra
export function monte(S: Site, x: number, z: number, R: number, H: number, c: string, t: string, seed: number): Geo[] {
  const r = rng(seed), p: Geo[] = [], n = 14, pos: [number, number][] = [[0.001, 0], [R, 0], [R * 0.82, H * 0.22], [R * 0.55, H * 0.6], [R * 0.24, H * 0.93], [0.001, H]];
  const g = new THREE.LatheGeometry(pos.map((q) => new THREE.Vector2(...q)), n), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.sin(an * 3 + seed) * 0.1 + Math.sin(an * 5 + seed * 2) * 0.06; a.setXYZ(i, a.getX(i) * k, a.getY(i) * (0.92 + Math.sin(an * 2 + seed) * 0.08), a.getZ(i) * k * 0.86); }
  g.computeVertexNormals();
  p.push(pc(g, c, [x, -0.05, z], { surf: SURF.cascalho, top: t, vary: 0.08 }));
  for (let i = 0; i < R * 6; i++) { const an = r() * 6.28, d = R * (0.35 + r() * 0.75), y = Math.max(0, H * (1 - d / R) * 0.9); p.push(placed(boulder(seed + i, 1, c, t, null), [x + Math.cos(an) * d, y, z + Math.sin(an) * d * 0.86], 0.18 + r() * 0.3, r() * 6)); }
  sombra(S, x, z, R * 1.3, 0.6);
  return p;
}
// chaminé de tijolo com cinta de ferro
export function chamine(S: Site, x: number, z: number, H: number, R: number, fuma = true): Geo[] {
  const p: Geo[] = [drum(R * 1.35, R * 1.25, 0.9, 16, SURF.tijolo, "#5e3428", TJ, [x, 0, z]), drum(R, R * 0.72, H - 0.9, 16, SURF.tijolo, TJ, TJT, [x, 0.9, z], 5), drum(R * 0.9, R * 0.95, 0.5, 16, SURF.tijolo, "#5e3428", TJT, [x, H, z]), chato(cyl(R * 0.7, R * 0.7, 0.06, 14), "#141012", [x, H + 0.5, z])];
  for (let i = 1; i < 4; i++) { const u = i / 4; p.push(rubro(new THREE.TorusGeometry(R * (1 - 0.28 * u) + 0.03, 0.05, 5, 18), [x, 0.9 + (H - 0.9) * u, z], [Math.PI / 2, 0, 0])); }
  S.block(x, z + GZ, R * 1.2), sombra(S, x, z, R * 2.4, 0.75);
  if (fuma) S.smokes.push([x, H + 0.8, z + GZ]);
  return p;
}
// roda dentada, deitada no plano xy
export function engrenagem(R: number, T: number, p: V3, r: V3 = [0, 0, 0], velha = true): Geo[] {
  const n = Math.max(8, Math.round(R * 11)), q: Geo[] = [], f = velha ? rubro : ferro;
  q.push(f(new THREE.TorusGeometry(R * 0.86, T * 0.55, 6, 24), [0, 0, 0]), f(cyl(R * 0.2, R * 0.2, T * 1.7, 12), [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; q.push(f(box((R * 3.1) / n, R * 0.2, T), [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a - Math.PI / 2])); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; q.push(f(box(R * 0.14, R * 0.8, T * 0.6), [Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46, 0], [0, 0, a - Math.PI / 2])); }
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p);
  return q.map((g) => g.applyMatrix4(m));
}
// cano com flange em cada curva
export function cano(pts: V3[], R: number, velho = true): Geo[] {
  const q: Geo[] = [tube(pts, pts.map(() => R), velho ? FG : FE, velho ? FGT : FET, 9, 0, DETAIL.metal)], v = new THREE.Vector3(), e = new THREE.Euler(), Q = new THREE.Quaternion();
  pts.forEach((p, i) => {
    v.set(...pts[Math.min(i + 1, pts.length - 1)]).sub(new THREE.Vector3(...pts[Math.max(0, i - 1)])).normalize();
    e.setFromQuaternion(Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)), q.push(ferro(cyl(R * 1.4, R * 1.4, R * 0.6, 10), p, [e.x, e.y, e.z]));
  });
  return q;
}
// torre de poço: quatro pernas, duas polias no alto, o esticador e o cabo que desce
export function torrePoco(S: Site, x: number, z: number, H: number, ry = 0, roda = true): Geo[] {
  const q: Geo[] = [], L = H * 0.2;
  for (const a of [-1, 1]) for (const b of [-1, 1]) q.push(tube([[a * L, 0, b * L], [a * L * 0.42, H, b * L * 0.42]], [0.2, 0.15], DM, DMT, 7));
  for (const u of [0.28, 0.55, 0.8]) { const w = L * (1 - 0.58 * u) * 2 + 0.3, y = H * u; for (const s of [-1, 1]) q.push(viga(w, 0.17, 0.14, [0, y, (s * w) / 2 - s * 0.12]), viga(0.14, 0.17, w, [(s * w) / 2 - s * 0.12, y, 0])); }
  for (const s of [-1, 1]) q.push(viga(0.12, H * 0.34, 0.1, [0, H * 0.41, s * L * 0.78], [0, 0, s * 0.55]), viga(0.12, H * 0.3, 0.1, [0, H * 0.67, s * L * 0.62], [0, 0, -s * 0.5]));
  q.push(viga(L * 1.7, 0.2, L * 1.7, [0, H, 0]), ...roof({ w: L * 1.9, d: L * 1.7, rise: 0.9, y: H + 2, kind: "lasca", seed: 5, over: 0.2, gable: 0.2 }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => pau([a * L * 0.7, H + 1, b * L * 0.62], 2, 0.07))));
  if (roda) for (const s of [-0.34, 0.34]) q.push(ferro(new THREE.TorusGeometry(0.8, 0.09, 6, 20), [s, H + 0.9, 0], [0, Math.PI / 2, 0]), ...[0, 1, 2].map((i) => ferro(box(0.06, 1.5, 0.08), [s, H + 0.9, 0], [i * 1.047, 0, 0])));
  q.push(tube([[0, H + 1.6, 0.4], [0, H * 0.6, H * 0.5], [0, 0.3, H * 0.92]], [0.035, 0.035, 0.035], CV, CVT, 5), tube([[0, H + 0.2, 0], [0, 0.4, 0]], [0.04, 0.04], CV, CVT, 5));
  for (const a of [-1, 1]) for (const b of [-1, 1]) S.block(x + a * L, z + b * L + GZ, 0.4);
  sombra(S, x, z, L * 2.2, 0.7);
  return mv(q, x, z, ry);
}
export const vagao = (x: number, z: number, ry: number, v = "ferro", tomba = 0): Geo[] => mv(vagonete(v).g, x, z, ry, tomba ? 0.42 : 0.1, 0, tomba);
// carreta de minério: a carroça comum da estrada, carregada. Quem puxa é mula
export function carreta(S: Site, x: number, z: number, ry: number, cheia = true) {
  add(S, carroca(false), x, z, ry), sombra(S, x, z, 2.4);
  if (cheia) add(S, Array.from({ length: 15 }, (_, i) => placed(boulder(60 + i, 1, "#6a4034", "#b87850", null), [((i * 7) % 5) * 0.24 - 0.48, 1.12 + (i > 9 ? 0.26 : 0), ((i * 3) % 7) * 0.26 - 0.78], 0.27 + (i % 3) * 0.05, i)), x, z, ry);
}
// correia de carga: sobe de um ponto a outro em cima de cavalete
export function correia(S: Site, a: V3, b: V3, w = 1.1, carga = "#5d4a40", cargaT = "#94705c"): Geo[] {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), D = Math.hypot(L, b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[2] - a[2]), rx = -Math.atan2(b[1] - a[1], L), q: Geo[] = [], r = rng(Math.round(a[0] * 3 + b[2]));
  q.push(chato(box(w * 0.86, 0.07, D), "#2e2826", [0, 0.1, 0], [0, 0, 0], "#4a423e"), ...[-1, 1].map((s) => viga(0.12, 0.3, D, [s * w * 0.5, 0.05, 0])));
  for (let i = 0; i < D / 1.1; i++) q.push(ferro(cyl(0.09, 0.09, w, 7), [0, -0.03, -D / 2 + 0.4 + i * 1.1], [0, 0, Math.PI / 2])), r() < 0.75 && q.push(placed(boulder(40 + i, 1, carga, cargaT, null), [(r() - 0.5) * 0.4, 0.22, -D / 2 + 0.5 + i * 1.1], 0.2 + r() * 0.13, r() * 6));
  const m = new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(rx)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), out = q.map((g) => g.applyMatrix4(m));
  for (let i = 1; i < L / 2.4; i++) { const u = (i * 2.4) / L, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u; if (y < 0.5) continue; for (const s of [-1, 1]) out.push(...mv([pau([s * w * 0.6, y / 2, 0], y, 0.08, [0, 0, s * 0.08])], x, z, ry)); if (y < 1.9) S.block(x, z + GZ, 0.45); }
  return out;
}
// ------------------------------------------------------------------ a mão dos goblins
// lampião de pote no pau torto
export function lampG(S: Site, x: number, z: number, k = 1) {
  const t = Math.sin(x * 3.1 + z) * 0.12;
  add(S, [pau([t * 0.5, 0.85 * k, 0], 1.7 * k, 0.06, [0, 0, -t]), viga(0.6, 0.07, 0.07, [0.22, 1.62 * k, 0], [0, 0, 0.12]), pau([0.46, 1.5 * k, 0], 0.24, 0.012), smooth(cyl(0.13, 0.11, 0.24, 9), "#e8a83c", [0.46, 1.27 * k, 0], 1, "#fff0a8"), ferro(cyl(0.15, 0.15, 0.05, 9), [0.46, 1.41 * k, 0])], x, z);
  S.lamps.push([x + 0.46, 1.35 * k, z + GZ]), S.shade(x, z + GZ, 0.6, 0.7);
}
// aviso: tábua pintada, porque nem todo mundo no turno lê. mao = não entre, bomba, relogio, moeda, seta, dragao
export function aviso(x: number, z: number, ry: number, que: "mao" | "bomba" | "relogio" | "moeda" | "seta" | "dragao" | "toupeira", h = 1.5): Geo[] {
  const q: Geo[] = [pau([-0.4, h / 2, -0.04], h, 0.05, [0, 0, 0.03]), pau([0.42, h / 2, -0.04], h, 0.05, [0, 0, -0.05]), viga(1.2, 0.36, 0.06, [0, h - 0.2, 0], [0, 0, 0.03]), viga(1.24, 0.36, 0.06, [0.02, h + 0.17, 0], [0, 0, -0.02], "#7a5a3a", "#a88456", 3)], T = "#f0e2b8", R = "#c23a24", y = h, z0 = 0.05;
  if (que === "mao") q.push(chato(box(0.26, 0.24, 0.02), R, [0, y - 0.1, z0]), ...[-0.1, -0.03, 0.04, 0.11].map((d, i) => chato(box(0.05, 0.2, 0.02), R, [d, y + 0.1 + (i % 3) * 0.015, z0])), chato(box(0.05, 0.16, 0.02), R, [0.18, y - 0.05, z0], [0, 0, -0.7]));
  if (que === "bomba") q.push(chato(cyl(0.17, 0.17, 0.02, 14), "#1c1a1e", [0, y - 0.05, z0], [Math.PI / 2, 0, 0]), chato(box(0.04, 0.16, 0.02), T, [0.13, y + 0.16, z0], [0, 0, -0.7]), chato(box(0.12, 0.12, 0.02), "#ff9a30", [0.2, y + 0.25, z0], [0, 0, 0.8]));
  if (que === "relogio") q.push(chato(cyl(0.21, 0.21, 0.02, 16), T, [0, y, z0], [Math.PI / 2, 0, 0]), chato(box(0.03, 0.16, 0.02), "#2a2226", [0, y + 0.06, z0 + 0.02]), chato(box(0.12, 0.03, 0.02), "#2a2226", [0.05, y, z0 + 0.02]));
  if (que === "moeda") q.push(...[-0.2, 0.05, 0.3].map((d, i) => chato(cyl(0.12, 0.12, 0.02, 12), i < 2 ? MOT : R, [d - 0.05, y, z0], [Math.PI / 2, 0, 0])));
  if (que === "seta") q.push(chato(box(0.5, 0.1, 0.02), T, [-0.08, y, z0]), chato(box(0.24, 0.24, 0.02), T, [0.2, y, z0], [0, 0, Math.PI / 4]));
  if (que === "dragao") q.push(chato(box(0.5, 0.16, 0.02), "#4a4448", [0, y - 0.04, z0]), chato(box(0.2, 0.2, 0.02), "#4a4448", [0.3, y + 0.05, z0], [0, 0, 0.7]), ...[-0.2, 0, 0.2].map((d) => chato(new THREE.ConeGeometry(0.06, 0.14, 3), "#4a4448", [d, y + 0.1, z0])), chato(box(0.2, 0.07, 0.02), "#ff7a1c", [0.5, y + 0.02, z0 + 0.01]));
  if (que === "toupeira") q.push(chato(new THREE.SphereGeometry(0.2, 12, 6, 0, 6.283, 0, 1.571).scale(1.2, 1, 0.1), "#3a3034", [0, y - 0.12, z0]), chato(box(0.7, 0.04, 0.02), T, [0, y - 0.14, z0 + 0.01]), chato(box(0.08, 0.06, 0.03), "#e89a90", [0, y, z0 + 0.02]));
  return mv(q, x, z, ry);
}
// sino do turno e o quadro de plaquinhas: uma por cabeça, virada quando a pessoa chega. Todo lugar de trabalho tem um
export const ponto = (x: number, z: number, ry = 0): Geo[] => mv([
  pau([-0.34, 0.95, 0], 1.9, 0.07, [0, 0, 0.04]), pau([0.34, 0.95, 0], 1.9, 0.07, [0, 0, -0.04]), viga(1.0, 0.12, 0.14, [0, 1.86, 0]), smooth(lathe([[0.26, 0], [0.2, 0.08], [0.16, 0.26], [0.09, 0.36], [0.001, 0.4]], 14), MO, [0, 1.36, 0], 1, MOT, DETAIL.metal), chato(cyl(0.045, 0.045, 0.08, 8), FE, [0, 1.34, 0]), pau([0, 1.12, 0.02], 0.34, 0.012),
  viga(1.1, 1.0, 0.1, [1.1, 1.1, -0.06], [0, 0, 0], "#6a4a34", "#94704c"), ...Array.from({ length: 12 }, (_, i) => viga(0.17, 0.2, 0.04, [0.74 + (i % 4) * 0.24, 1.42 - Math.floor(i / 4) * 0.3, 0.02], [0, 0, ((i * 7) % 5) * 0.03 - 0.06], i % 5 === 3 ? "#8a2a24" : "#b08c5c", i % 5 === 3 ? "#c04a3a" : "#e0c08a", i)), pau([0.7, 0.4, -0.06], 0.8, 0.04), pau([1.5, 0.4, -0.06], 0.8, 0.04),
], x, z, ry);
// barraco de goblin: parede de viga em pé, telhado de chapa remendada, porta baixa redonda e a janela que era roda
export function barraco(S: Site, x: number, z: number, ry: number, k: number, seed: number, luz = true) {
  const r = rng(seed), q: Geo[] = [], w = 3.4, d = 2.6, h = 1.75;
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const X = -w / 2 + 0.2 + i * 0.375; if (s > 0 && Math.abs(X) < 0.6) continue; q.push(viga(0.36, h + r() * 0.3, 0.2, [X, h / 2, (s * d) / 2], [0, 0, (r() - 0.5) * 0.08], DM, DMT, i + seed)); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) q.push(viga(0.2, h + r() * 0.24, 0.4, [(s * w) / 2, h / 2, -d / 2 + 0.3 + i * 0.41], [(r() - 0.5) * 0.08, 0, 0], DM, DMT, i + seed + 20));
  // telhado de uma água só, de chapa que não combina
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) q.push(ferro(box(1.12, 0.05, 1.24), [-w / 2 + 0.3 + i * 0.95, h + 0.72 - j * 0.23 + (i % 2) * 0.05, -d / 2 + 0.1 + j * 1.05], [0.22, (r() - 0.5) * 0.12, (r() - 0.5) * 0.05], [FE, FG, "#5a5a4a", FG][(i + j * 3 + seed) % 4], [FET, FGT, "#8c8c74", FGT][(i + j * 3 + seed) % 4]));
  q.push(chato(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 16), "#1a1214", [0, 0.62, d / 2 + 0.02], [Math.PI / 2, 0, 0]), chato(box(1.04, 0.62, 0.06), "#1a1214", [0, 0.31, d / 2 + 0.02]), rubro(new THREE.TorusGeometry(0.55, 0.07, 5, 14, Math.PI), [0, 0.62, d / 2 + 0.06]), ...[-1, 1].map((s) => rubro(box(0.13, 0.62, 0.12), [s * 0.55, 0.31, d / 2 + 0.06])));
  q.push(...engrenagem(0.32, 0.09, [1.1, 1.1, d / 2 + 0.13]), chato(cyl(0.24, 0.24, 0.04, 12), luz ? "#ffc850" : "#241c20", [1.1, 1.1, d / 2 + 0.1], [Math.PI / 2, 0, 0], luz ? "#fff0a0" : "#241c20"));
  q.push(...cano([[-1.1, 1.8, -0.5], [-1.1, 2.9, -0.5], [-0.7, 3.2, -0.5]], 0.13));
  add(S, q.map((g) => g.scale(k, k, k)), x, z, ry), sombra(S, x, z, 2.8 * k, 0.7);
  if (luz) S.smokes.push([x - 1 * k, 3.3 * k, z + GZ]), S.lamps.push([x + Math.cos(ry) * 1.1 * k + Math.sin(ry) * 1.8 * k, 1.1, z + GZ + Math.cos(ry) * 1.8 * k - Math.sin(ry) * 1.1 * k]);
}
// muro da Liga: tijolo com pilar numerado
export function muroT(S: Site, a: [number, number], b: [number, number], H: number, falta = 0): Geo[] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2)), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), q: Geo[] = [], r = rng(Math.round(a[0] * 7 + b[1]));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, h = r() < falta ? H * (0.25 + r() * 0.4) : H;
    q.push(...mv([wall(L / n + 0.03, h, 0.5, SURF.tijolo, TJ, TJT, [0, h / 2, 0], 0.04), wall(L / n + 0.03, 0.16, 0.66, SURF.pedra, C.cut, C.cutT, [0, h + 0.06, 0], 0.04), ...(i % 2 ? [] : [wall(0.6, h + 0.5, 0.74, SURF.tijolo, "#5e3428", TJ, [0, (h + 0.5) / 2, 0], 0.05)])], x, z, ry)), S.block(x, z + GZ, 0.9), S.shade(x, z + GZ, 1.4, 0.7);
  }
  return q;
}
// cadinho e lingote
export const lingotes = (x: number, z: number, n: number, ry = 0): Geo[] => mv(Array.from({ length: n }, (_, i) => { const y = Math.floor(i / 6), k = i % 6; return ferro(box(y % 2 ? 0.3 : 0.86, 0.18, y % 2 ? 0.86 : 0.3), y % 2 ? [(k % 6) * 0.33 - 0.8, 0.1 + y * 0.19, 0] : [(k % 2) * 0.9 - 0.45, 0.1 + y * 0.19, Math.floor(k / 2) * 0.33 - 0.33], [0, 0, 0], i % 4 ? "#5a5660" : FG, i % 4 ? "#a09aa8" : FGT); }), x, z, ry);
export const cadinho = (x: number, z: number, k: number, y = 0): Geo[] => mv([smooth(lathe([[0.001, 0], [0.5, 0.02], [0.72, 0.4], [0.8, 1.1], [0.92, 1.16], [0.9, 1.26], [0.72, 1.22], [0.7, 1]], 16), CV, [0, 0, 0], k, CVT, DETAIL.metal), ...[-1, 1].map((s) => ferro(cyl(0.09, 0.09, 0.5, 8), [s * 0.98 * k, 0.8 * k, 0], [0, 0, Math.PI / 2]))], x, z, 0, y);
export const picareta = (x: number, z: number, ry: number, deita = false): Geo[] => mv([pau([0, 0.5, 0], 1, 0.03), ferro(box(0.62, 0.07, 0.07), [0, 0.98, 0]), ...[-1, 1].map((s) => ferro(new THREE.ConeGeometry(0.045, 0.2, 5), [s * 0.4, 0.96, 0], [0, 0, -s * 1.8]))], x, z, ry, deita ? 0.06 : 0, deita ? Math.PI / 2 : -0.16);
export const pote = (x: number, y: number, z: number, k: number, c: string, t: string): Geo => smooth(lathe([[0.001, 0], [0.2, 0.02], [0.26, 0.2], [0.18, 0.36], [0.22, 0.42], [0.001, 0.38]], 10), c, [x, y, z], k, t);
// ovo de escória: casca de pedra preta rachada, e o que tem dentro aparece pela rachadura
export function ovo(p: Geo[], q: Geo[], x: number, z: number, k: number, aberto: boolean, seed: number) {
  const r = rng(seed);
  if (aberto) { p.push(pc(new THREE.SphereGeometry(0.6 * k, 10, 6, 0, 6.283, 1.45, 1.7), CV, [x, 0.42 * k, z], { surf: SURF.rocha, top: CVT, r: [r() * 0.3, r() * 6, 0.1] }), placed(boulder(seed, 1, CV, CVT, null), [x + 0.9 * k, 0.05, z + 0.3], 0.3 * k)); q.push(brasa(cyl(0.44 * k, 0.4 * k, 0.05, 10), [x, 0.4 * k, z])); return; }
  p.push(pc(new THREE.SphereGeometry(0.6 * k, 12, 9).scale(1, 1.32, 1), CV, [x, 0.72 * k, z], { surf: SURF.rocha, top: CVT, r: [r() * 0.3, r() * 6, r() * 0.3 - 0.15] }));
  for (let i = 0; i < 4; i++) { const a = r() * 6.28; q.push(brasa(box(0.05 * k, 0.42 * k, 0.06), [x + Math.sin(a) * 0.59 * k, (0.5 + r() * 0.5) * k, z + Math.cos(a) * 0.59 * k], [0, a, (r() - 0.5) * 1.6])); }
}
