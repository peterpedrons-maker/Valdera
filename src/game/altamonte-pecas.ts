import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, arch, drum, pc, spire, windowAt } from "./kit";
import { rng } from "./props";
import { SURF } from "./surface";
import { type Site, ball, box, cyl, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { AZ } from "../sim/data/altamonte";
import type { WorldBuild } from "./world";

// Peças que se repetem nos Campos de Altamonte. Azul e prata são as cores da Coroa: inteiras na vila, desbotadas no que ficou pra trás.
type V3 = [number, number, number];
export type Geo = THREE.BufferGeometry;
export const AZUL = "#2f4a94", AZULT = "#5876c4", VELHO = "#4a5578", VELHOT = "#7886a8", PRATA = "#a8b2c0", PRATAT = "#e4ecf4", CLARA = "#a88454", CLARAT = "#d8b480", OURO = "#c8a24a", OUROT = "#f0d488";
// chapa lisa, de uma cor só
export const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c): Geo => pc(g, c, p, { tex: 0, vary: 0, r, top: t });
export const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = C.iron, t = C.ironT): Geo => pc(g, c, p, { surf: SURF.ferro, r, top: t, vary: 0.02 });
export const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c): Geo => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (add(S, p, x, lz, ry).userData.soft = true);
// a etiqueta do leilão: papel branco com um risco de número, presa por barbante. Está em tudo
export const etiqueta = (x: number, y: number, z: number, ry = 0): Geo[] => mv([chato(box(0.2, 0.26, 0.015), "#f0e8d4", [0, 0, 0], [0, 0, 0.12], "#fffaf0"), chato(box(0.1, 0.035, 0.006), "#3a2e28", [0.01, 0.02, 0.012], [0, 0, 0.12]), chato(box(0.02, 0.16, 0.01), "#8a7a5a", [-0.02, 0.2, 0], [0, 0, 0.1])], x, z, ry, y);
export const cadeira = (x: number, z: number, ry: number, c = "#6a4630", t = "#946a46", fina = false): Geo[] => mv([viga(0.5, 0.07, 0.5, [0, 0.46, 0], [0, 0, 0], c, t), viga(0.5, 0.62, 0.06, [0, 0.82, -0.23], [-0.08, 0, 0], fina ? "#7a2a34" : c, fina ? "#a84a54" : t), ...[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([a, b]) => pau([a, 0.22, b], 0.46, 0.032, [0, 0, 0], c, t))], x, z, ry);
export const mesa = (x: number, z: number, w: number, d: number, ry = 0, c = "#6a4630", t = "#946a46"): Geo[] => mv([viga(w, 0.09, d, [0, 0.8, 0], [0, 0, 0], c, t), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => pau([a * (w / 2 - 0.12), 0.4, b * (d / 2 - 0.12)], 0.78, 0.045, [0, 0, 0], c, t)))], x, z, ry);
export const espada = (x: number, z: number, ry: number, tomba = 0, c = AZUL, fita = false): Geo[] => mv([ferro(box(0.09, 0.95, 0.025), [0, 0.46, 0], [0, 0, 0], PRATA, PRATAT), ferro(box(0.4, 0.06, 0.07), [0, 0.95, 0], [0, 0, 0], OURO, OUROT), smooth(cyl(0.03, 0.03, 0.26, 7), "#4a3426", [0, 1.1, 0], 1, "#6e5038"), smooth(ball(0.05), OURO, [0, 1.25, 0], 1, OUROT, DETAIL.metal), ...(fita ? [pano(0.1, 0.42, 0.03, c, [0.08, 0.82, 0.04], [0, 0, 0.2], AZULT)] : [])], x, z, ry, 0, tomba, tomba * 0.6);
// estandarte pendurado de uma travessa (o da casa: campo azul, faixa de prata e um falcão que é só um bico e duas asas)
export const estandarte = (x: number, y: number, z: number, w: number, h: number, velho = false): Geo[] => {
  const a = velho ? VELHO : AZUL, b = velho ? VELHOT : AZULT, f = velho ? "#8a8f98" : PRATAT, q: Geo[] = [viga(w + 0.3, 0.08, 0.08, [x, y, z]), pano(w, h, 0.05, a, [x, y - h / 2 - 0.05, z + 0.02], [0, 0, 0], b), pano(w, h * 0.12, 0.06, f, [x, y - h * 0.72, z + 0.025], [0, 0, 0], f)];
  for (const s of [-1, 1]) q.push(chato(box(w * 0.32, 0.09, 0.02), f, [x + s * w * 0.17, y - h * 0.36, z + 0.06], [0, 0, s * 0.5]));
  q.push(chato(new THREE.ConeGeometry(w * 0.09, h * 0.16, 4), f, [x, y - h * 0.44, z + 0.06], [Math.PI, 0, 0]));
  return q;
};
// moinho de vento: torre de reboco e quatro velas de pano. As velas são outra malha, que o jogo gira
export function moinho(S: Site, spin: WorldBuild["spinners"], x: number, lz: number, k: number, vel: number, seed: number, rasgo = 0) {
  const p: Geo[] = [drum(2.5 * k, 2.35 * k, 1.3 * k, 18, SURF.alvenaria, "#74695e", "#a09384"), drum(2.3 * k, 1.7 * k, 5.4 * k, 18, SURF.reboco, "#d6cbb0", "#f0e8d2", [0, 1.3 * k, 0], 4), drum(2.42 * k, 2.42 * k, 0.2, 18, SURF.pedra, C.cut, C.cutT, [0, 1.22 * k, 0]), drum(1.86 * k, 1.86 * k, 0.26, 18, SURF.madeira, C.dark, C.darkT, [0, 6.6 * k, 0]), spire(2.3 * k, 2.4 * k, 18, "lasca", [0, 6.8 * k, 0], seed)];
  p.push(chato(arch(1.05, 2, 0.1), "#1c1512", [0, 0, 2.38 * k]), ...windowAt(0.7, 4.2 * k, 1.92 * k, { shutter: null, w: 0.5, h: 0.65, lit: false }), pc(cyl(0.18, 0.18, 1.3, 10), C.dark, [0, 5.8 * k, 2.1 * k], { surf: SURF.madeira, top: C.darkT, r: [Math.PI / 2, 0, 0] }));
  add(S, p, x, lz), sombra(S, x, lz, 4.6 * k, 0.8), S.block(x, lz + AZ, 2.5 * k);
  const q: Geo[] = [pc(cyl(0.3, 0.3, 0.36, 12), C.dark, [0, 0, 0], { surf: SURF.madeira, top: C.darkT, r: [Math.PI / 2, 0, 0] })], r = rng(seed * 7 + 1);
  for (let i = 0; i < 4; i++) {
    const v: Geo[] = [viga(0.17, 4.2 * k, 0.12, [0, 2.1 * k, 0.05])];
    for (let j = 0; j < 8; j++) v.push(viga(0.95 * k, 0.06, 0.05, [0.45 * k, (0.85 + j * 0.44) * k, 0.09]));
    v.push(viga(0.06, 3.3 * k, 0.06, [0.9 * k, 2.4 * k, 0.09])); for (let j = 0; j < 7; j++) if (r() >= rasgo) v.push(pano(0.84 * k, 0.43 * k, 0.03, "#d8caa8", [0.46 * k, (1.07 + j * 0.44) * k, 0.14], [0, 0, 0], "#f4ead2"));
    const m = new THREE.Matrix4().makeRotationZ((i / 4) * Math.PI * 2 + 0.3); q.push(...v.map((g) => g.applyMatrix4(m)));
  }
  const velas = add(S, q, x, lz); velas.position.y = 5.8 * k, velas.position.z += 2.75 * k, velas.userData.soft = true;
  spin.push({ obj: velas, speed: vel });
}
