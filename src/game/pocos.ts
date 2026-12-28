import * as THREE from "three";
import type { Obra, ObraPocos } from "../sim/data/mina";
import { corda, girado } from "./cripta";
import { DETAIL } from "./detail";
import { mv, osso, pau, viga } from "./estrada-marcos";
import { CV, CVT, DM, DMT, FE, FET, FG, FGT, GB, GBT, MO, MOT, TJ, TJT, cadinho, cano, chato, engrenagem, ferro, lingotes, pano, picareta, pote, rubro, type Geo } from "./ferrovale-pecas";
import { boulder, placed, tube } from "./flora";
import { C, pc, wall } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, box, cyl, lathe, smooth } from "./village";

// Desenho das coisas dos Poços de Ferrovale. A planta e o motivo de cada uma estão em sim/data/pocos.ts.
// Três mãos: os goblins (madeira torta, chapa, pano remendado, cogumelo aceso no pote), a Liga (cobre, tijolo, tudo reto) e ela, que
// não constrói nada: derrete, alisa e cobre de cinza. Quanto mais fundo, menos coisa feita e mais coisa gasta.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const CO = "#9a5a34", COT = "#e0966a", PR = "#aeb6c4", PRT = "#f0f4fa", OV = "#6a5a62", OVT = "#a8949a", CI = "#777176", CIT = "#a8a1a4", BS = "#4a4550", BST = "#837a88", VE = "#a8322a", VET = "#dc6a50";
const tab = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, DM, DMT, s);
const cru = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, "#7a5a3a", "#b08a5a", s);
const cobre = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => ferro(g, p, r, CO, COT);
const prata = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => ferro(g, p, r, PR, PRT);
const pedra = (sem: number, p: V3, s: V3 | number, ry = 0, c = "#5e5248", t = "#9a8a78") => placed(boulder(sem, 2, c, t, null), p, s, ry);
const FURO = "#120c0e";
// põe um punhado de peças acesas no lugar certo (o brilho vai direto pro tabuleiro, sem passar pelo giro da obra)
const acende = (c: CenaMina, o: Obra, g: Geo[]) => void c.brilho.push(...mv(g, o.x, o.z, o.ry ?? 0));
const nu = (g: Geo, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]): Geo => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
const cogu = (p: V3, k: number, aceso = true): Geo[] => [smooth(cyl(0.035 * k, 0.05 * k, 0.22 * k, 8), "#d8ccb0", [p[0], p[1] + 0.11 * k, p[2]], 1, "#f4ecd8"), smooth(new THREE.SphereGeometry(0.15 * k, 12, 6, 0, 2 * PI, 0, PI / 2), aceso ? "#86b83a" : "#8a6a3a", [p[0], p[1] + 0.2 * k, p[2]], [1, 0.75, 1], aceso ? "#e4f08a" : "#b8965a")];
const trapo = (x: number, y: number, z: number, w: number, h: number, c: string, t: string, g = 0): Geo => pano(w, h, 0.03, c, [x, y - h / 2, z], [0, 0, g], t);
const CORES: [string, string][] = [["#6e7e34", "#a6b852"], ["#8a4a34", "#c8785a"], ["#4a5a7a", "#8296bc"], ["#a8823a", "#e2be6a"], ["#6a4a7a", "#a07cb4"]];
// laje de casca de ferro frio boiando no metal quente
const crosta = (r: () => number, w: number, d: number, n: number, y: number): Geo[] => Array.from({ length: n }, () => chato(cyl(0.12 + r() * 0.2, 0.16 + r() * 0.2, 0.03, 6), "#3a2420", [(r() - 0.5) * w, y, (r() - 0.5) * d], [0, r() * 6, 0], "#6a4030"));
const ovoD = (k: number, sem: number): Geo[] => {
  const g = new THREE.SphereGeometry(0.42 * k, 18, 14).scale(1, 1.34, 1), q: Geo[] = [pc(g, OV, [0, 0.5 * k, 0], { surf: SURF.rocha, top: OVT })];
  // escama: fileiras de placas, menores perto da ponta
  for (let j = 0; j < 6; j++) { const y = -0.42 + j * 0.17, R = Math.sqrt(Math.max(0, 1 - (y / 0.56) ** 2)) * 0.43, n = Math.max(5, Math.round(R * 26)); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * 2 * PI + sem; q.push(pc(ball(1), (i + j) % 4 ? "#7a666e" : "#8e767c", [sin(a) * R * k, (0.5 + y) * k, cos(a) * R * k], { tex: 0, top: OVT, vary: 0.05, s: [0.075 * k, 0.085 * k, 0.03 * k], r: [-y * 1.2, a, 0] })); } }
  return q;
};
// rachadura acesa: um risco que quebra de lado e se abre em dois, com a pedra queimada em volta. `sobe`: na parede
function fenda(c: CenaMina, o: Obra, r: () => number, x: number, y: number, z: number, L: number, a: number, sobe = false): Geo[] {
  const q: Geo[] = [];
  const ramo = (px: number, pz: number, an: number, l: number, w: number, n: number) => {
    for (let k = 0; k < n; k++) { const t = l / n, b = an + (r() - 0.5) * 1.5, nx = px + cos(b) * t, nz = pz + sin(b) * t, m: V3 = sobe ? [x + (px + nx) / 2, y + (pz + nz) / 2, z] : [x + (px + nx) / 2, y, z + (pz + nz) / 2], rot: V3 = sobe ? [0, 0, b] : [0, -b, 0], ww = w * (1 - (k / n) * 0.7);
      acende(c, o, [nu(box(t * 1.12, sobe ? ww : 0.012, sobe ? 0.03 : ww, 0.004), m, [1, 1, 1], rot)]), q.push(chato(box(t * 1.2, sobe ? ww * 2.6 : 0.008, sobe ? 0.02 : ww * 2.6, 0.003), "#2a1a18", [m[0], m[1] - (sobe ? 0 : 0.004), m[2] - (sobe ? 0.012 : 0)], rot));
      if (k === Math.floor(n / 2) && n > 3) ramo(nx, nz, an + (r() < 0.5 ? 0.9 : -0.9), l * 0.45, w * 0.7, 3); (px = nx), (pz = nz); }
  };
  ramo(0, 0, a, L, 0.055, 6);
  return q;
}
// casa cavada na parede: porta redonda, janela de roda, chaminé e o número do turno. Nenhuma é igual à outra
function casa(o: Obra, c: CenaMina, r: () => number): Geo[] {
  const n = o.n ?? 0, q: Geo[] = [], w = [2.9, 3.1, 2.7, 3.2, 3.0, 2.6][n % 6], [cor, corT] = CORES[n % 5], px = [-0.6, 0.55, 0, -0.75, 0.6, 0.35][n % 6], jx = px > 0 ? px - 1.15 : px + 1.2, Z = -0.4;
  // frente de tábua torta, com uma viga gorda em cima e o telhadinho de chapa
  const N = Math.round(w / 0.28); for (let i = 0; i < N; i++) { const x = -w / 2 + 0.14 + i * (w / N); if (Math.abs(x - px) < 0.46) { q.push(tab(0.27, 0.72, 0.12, [x, 1.72, Z], [0, 0, (r() - 0.5) * 0.06], i)); continue; } q.push(tab(0.27, 2.0 + r() * 0.16, 0.12, [x, 1.02, Z], [0, 0, (r() - 0.5) * 0.07], i + n)); }
  q.push(tab(w + 0.4, 0.24, 0.3, [0, 2.12, Z + 0.06], [0, 0, (r() - 0.5) * 0.08], n + 3)); for (let i = 0; i < 4; i++) q.push(ferro(box(w / 4 + 0.16, 0.05, 0.86), [-w / 2 + (i + 0.5) * (w / 4), 2.26 + (i % 2) * 0.05, Z + 0.36], [0.34, (r() - 0.5) * 0.1, (r() - 0.5) * 0.08], i % 2 ? FG : "#5a5a4a", i % 2 ? FGT : "#8c8c74"));
  // porta redonda, aberta um palmo
  q.push(chato(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), FURO, [px, 0.72, Z + 0.07], [PI / 2, 0, 0]), chato(box(1.0, 0.72, 0.05), FURO, [px, 0.36, Z + 0.07]), rubro(new THREE.TorusGeometry(0.53, 0.07, 6, 18, PI), [px, 0.72, Z + 0.12]), ...[-1, 1].map((s) => rubro(box(0.13, 0.72, 0.13), [px + s * 0.53, 0.36, Z + 0.12])));
  q.push(...mv([smooth(new THREE.CylinderGeometry(0.47, 0.47, 0.07, 20), cor, [0.44, 0.72, 0], 1, corT, DETAIL.wood, [PI / 2, 0, 0]), viga(0.94, 0.72, 0.07, [0.44, 0.36, 0], [0, 0, 0], cor, corT), ferro(cyl(0.05, 0.05, 0.09, 8), [0.74, 0.66, 0.06], [PI / 2, 0, 0], MO, MOT)], px - 0.46, Z + 0.14, -0.62 - (n % 3) * 0.3));
  // janela que era roda, com a luz de dentro
  if (Math.abs(jx) < w / 2 - 0.2) { q.push(...engrenagem(0.36, 0.08, [jx, 1.24, Z + 0.12]), chato(cyl(0.28, 0.28, 0.04, 14), "#ffd060", [jx, 1.24, Z + 0.08], [PI / 2, 0, 0], "#fff2a8"), cru(0.86, 0.14, 0.24, [jx, 0.78, Z + 0.2], [0, 0, 0.02]), ...cogu([jx - 0.2, 0.84, Z + 0.22], 0.7, false), pote(jx + 0.18, 0.84, Z + 0.22, 0.5, TJ, TJT)); c.luz(o.x + jx, 1.1, o.z + 0.9, 3.4); }
  // o número do turno: um, dois ou três cortes na placa
  q.push(cru(0.42, 0.3, 0.05, [px, 1.52, Z + 0.12], [0, 0, 0.06 - r() * 0.12]), ...Array.from({ length: (n % 3) + 1 }, (_, i) => chato(box(0.04, 0.18, 0.02), VE, [px - 0.08 * (n % 3) + i * 0.16, 1.52, Z + 0.155], [0, 0, 0.12])));
  q.push(...cano([[w / 2 - 0.3, 1.9, Z], [w / 2 - 0.3, 2.7, Z], [w / 2 - 0.02, 2.95, Z + 0.1]], 0.1), ...(n % 2 ? [tab(0.7, 0.08, 0.36, [w / 2 - 0.5, 0.34, Z + 0.4]), ...[-0.25, 0.25].map((d) => tab(0.08, 0.32, 0.3, [w / 2 - 0.5 + d, 0.16, Z + 0.4]))] : [pote(w / 2 - 0.3, 0, Z + 0.44, 1.1, MO, MOT), pote(w / 2 - 0.72, 0, Z + 0.4, 0.8, "#5a6a8a", "#8ea0c0")]));
  return q;
}

const DES: Record<ObraPocos, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= a boca e a roleta
  // roleta de quatro braços, feita com o raio de uma roda. Gira com o vento que sobe
  catraca(o, c) {
    c.gira([0, 1].flatMap((k) => [cru(1.5, 0.12, 0.12, [0, 0, 0], [0, k * PI / 2, 0], k)]).concat([ferro(cyl(0.14, 0.14, 0.34, 12), [0, 0, 0])]), [o.x, 0.86, o.z], "y", 0.25);
    return [ferro(cyl(0.1, 0.14, 1.1, 12), [0, 0.5, 0]), ferro(cyl(0.3, 0.34, 0.1, 14), [0, 0.05, 0]), ...[-1, 1].flatMap((s) => [tab(0.2, 1.15, 0.5, [s * 1.2, 0.57, 0]), tab(0.3, 0.12, 0.6, [s * 1.2, 1.18, 0]), ...cogu([s * 1.2, 1.22, 0], 0.8)])];
  },
  "guiche-goblin": () => [tab(1.8, 0.9, 0.5, [0, 0.45, 0], [0, 0, 0], 4), cru(2.0, 0.09, 0.7, [0, 0.94, 0.04]), ...[-0.88, 0.88].map((x) => tab(0.13, 2.0, 0.13, [x, 1.0, -0.14])), tab(2.0, 0.3, 0.14, [0, 1.94, -0.1]), pano(2.0, 0.36, 0.05, GB, [0, 1.66, 0], [0.1, 0, 0], GBT), ...[-0.6, -0.2, 0.2, 0.6].map((x) => pano(0.26, 0.2, 0.04, GBT, [x, 1.44, 0.03], [0.1, 0, 0])), ...[0, 1, 2].map((k) => ferro(cyl(0.07, 0.07, 0.03, 10), [-0.5 + k * 0.04, 1.0 + k * 0.03, 0.1], [0, 0, 0], MO, MOT)), smooth(lathe([[0.13, 0], [0.12, 0.05], [0.05, 0.12], [0.001, 0.13]], 12), MO, [0.5, 0.99, 0.14], 1, MOT, DETAIL.metal), chato(box(0.5, 0.02, 0.34), "#e8dcb8", [0, 1.0, 0.12], [0, 0.1, 0])],
  // ampulheta de areia quente: o ponto. As plaquinhas penduradas são dentes de toupeira
  "ponto-goblin"(o, c) {
    acende(c, o, [nu(cyl(0.02, 0.2, 0.24, 12), [0, 1.02, -0.1]), nu(cyl(0.16, 0.02, 0.2, 12), [0, 1.6, -0.1])]), c.luz(o.x, 1.3, o.z + 0.6, 3.6);
    return [tab(1.9, 1.9, 0.1, [0, 1.1, -0.38], [0, 0, 0.015], 2), ...[-0.3, 0.3].map((x) => cobre(cyl(0.03, 0.03, 1.1, 8), [x, 1.32, -0.1])), cobre(cyl(0.36, 0.36, 0.08, 16), [0, 0.82, -0.1]), cobre(cyl(0.36, 0.36, 0.08, 16), [0, 1.84, -0.1]), cobre(new THREE.TorusGeometry(0.07, 0.03, 6, 12), [0, 1.33, -0.1], [PI / 2, 0, 0]), ...Array.from({ length: 12 }, (_, k) => { const x = (k % 2 ? 1 : -1) * (0.5 + (Math.floor(k / 2) % 2) * 0.24), y = 1.8 - Math.floor(k / 4) * 0.36; return [chato(cyl(0.012, 0.012, 0.08, 5), "#2a2020", [x, y, -0.32]), smooth(new THREE.ConeGeometry(0.05, 0.2, 7), k % 5 ? "#e4d8b8" : VE, [x, y - 0.13, -0.3], 1, k % 5 ? "#fff8e4" : VET, DETAIL.none, [PI, 0, 0])]; }).flat()];
  },
  // o aviso, na língua deles e em desenho: uma pá riscada. E “por favor”
  "placa-nao-cavar": () => [...[-0.7, 0.7].map((x) => tab(0.14, 1.9, 0.14, [x, 0.95, -0.24], [0, 0, x * 0.05])), cru(1.8, 0.9, 0.1, [0, 1.44, -0.16], [0, 0, 0.03], 6), pau([-0.16, 1.46, -0.08], 0.5, 0.025, [0, 0, 0.7]), ferro(box(0.2, 0.24, 0.03, 0.01), [0.1, 1.24, -0.08], [0, 0, 0.7]), chato(new THREE.TorusGeometry(0.34, 0.035, 6, 22), VE, [0, 1.42, -0.09]), chato(box(0.64, 0.06, 0.02), VE, [0, 1.42, -0.06], [0, 0, -0.75]), ...[0, 1, 2, 3, 4].map((k) => chato(box(0.08, 0.03, 0.02), "#3a2a20", [0.44 + (k % 3) * 0.12, 1.16 - Math.floor(k / 3) * 0.08, -0.09])), ...cogu([0.72, 0, 0.1], 0.9, false)],
  // o tributo: barris de sopa, a pá embrulhada, o laço do bode
  "monte-tributo"(o) {
    const n = o.n ?? 0, bar = (x: number, z: number, k: number): Geo[] => mv([smooth(lathe([[0.001, 0], [0.3, 0], [0.37, 0.3], [0.38, 0.46], [0.34, 0.78], [0.001, 0.76]], 16), "#7a5236", [0, 0, 0], k, "#b08258", DETAIL.wood), ...[0.14, 0.62].map((y) => ferro(new THREE.TorusGeometry(0.35 * k, 0.022, 5, 18), [0, y * k, 0], [PI / 2, 0, 0]))], x, z);
    return [...bar(-0.5, -0.4, 1), ...(n ? [] : bar(0.36, -0.52, 0.9)), smooth(ball(0.36), "#b89a68", [0.3, 0.28, 0.24], [1.1, 0.9, 0.9], "#e4cc98", DETAIL.cloth), pano(0.2, 0.2, 0.2, VE, [0.3, 0.62, 0.22], [0.2, 0.5, 0], VET), ...mv([pau([0, 0.6, 0], 1.2, 0.05, [0, 0, 0], "#d8ccb0", "#f4ecd8"), pano(0.4, 0.5, 0.12, "#d8ccb0", [0, 0.2, 0], [0, 0, 0], "#e2d8c0"), corda([[-0.2, 0.2, 0.09], [0, 0.24, 0.1], [0.2, 0.2, 0.09]], 0.025)], -0.5, 0.42, 0.4, 0.1, -0.3), ...(n ? [cru(0.8, 0.5, 0.6, [0.4, 0.25, -0.5]), ...[0, 1, 2, 3].map((k) => ferro(cyl(0.06, 0.06, 0.03, 9), [0.2 + k * 0.14, 0.53, -0.4 - (k % 2) * 0.14], [0, 0, 0], MO, MOT))] : [corda([[0.6, 0.03, 0.6], [0.9, 0.03, 0.4], [0.8, 0.03, 0.8], [0.5, 0.03, 0.72], [0.62, 0.03, 0.5]], 0.025)])];
  },
  // lampião da cidade: um tronco oco com cogumelo aceso dentro e em cima
  "luz-cogumelo"(o, c, r) {
    const k = o.n ? 0.86 : 1; c.luz(o.x, 1.1, o.z, 4.6);
    return [smooth(cyl(0.2, 0.28, 0.7 * k, 10), DM, [0, 0.34 * k, 0], 1, DMT, DETAIL.bark), ...cogu([0, 0.66 * k, 0], 2.1 * k), ...cogu([0.2, 0.5 * k, 0.12], 1.1), ...cogu([-0.2, 0.4 * k, 0.16], 0.9), ...cogu([0.12 + r() * 0.1, 0, 0.34], 0.8), chato(cyl(0.3 * k, 0.24 * k, 0.03, 12), "#f4ffa0", [0, 1.05 * k, 0], [0, 0, 0], "#f8ffc0")];
  },
  // ================================================================= a Rua de Baixo
  "casa-goblin": casa,
  // o rombo da Broca: pedra moída num arco perfeito, uma cortina remendada e a florzinha
  "rombo-broca"(o, c, r) {
    c.espalha(o.x, o.z + 0.9, 1.7, 0.9, "#7a6a58", 0.6, 4);
    const q: Geo[] = [chato(new THREE.CylinderGeometry(1.02, 1.02, 0.05, 26), FURO, [0, 1.0, -0.44], [PI / 2, 0, 0])];
    for (let k = 0; k < 13; k++) { const a = -0.35 + (k / 12) * (PI + 0.7); q.push(pedra(200 + k, [cos(a) * 1.14, 1.0 + sin(a) * 1.14, -0.36], [0.2, 0.17, 0.2], r() * 6)); }
    for (let k = 0; k < 6; k++) { const [a, b] = CORES[(k * 2) % 5]; q.push(pano(0.34, 1.56 + (k % 2) * 0.1, 0.05, a, [-0.84 + k * 0.33, 0.95, -0.3 + (k % 2) * 0.05], [0, (k % 2 ? 1 : -1) * 0.3, 0], b)); }
    q.push(pau([0, 1.82, -0.28], 2.3, 0.035, [0, 0, PI / 2]), ...[0, 1, 2, 3, 4].map((k) => smooth(ball(0.045), "#f4c8d8", [0.3 + cos(k * 1.257) * 0.07, 1.2 + sin(k * 1.257) * 0.07, -0.2], [1, 1, 0.5], "#ffe8f0")), smooth(ball(0.035), MO, [0.3, 1.2, -0.18], 1, MOT), ferro(new THREE.ConeGeometry(0.16, 0.5, 6), [-0.8, 0.12, 0.3], [0, 0.4, 1.4]));
    return q;
  },
  // varal que atravessa a rua: a roupa é toda pequena, menos uma
  "varal-goblin"(o, _c, r) {
    const n = o.n ?? 0, q: Geo[] = [...[-2.1, 2.1].map((x) => pau([x, 1.0, 0], 2.0, 0.05, [0, 0, x * 0.03])), corda([[-2.1, 1.96, 0], [-0.8, 1.78, 0], [0.7, 1.76, 0], [2.1, 1.96, 0]], 0.018)];
    for (let k = 0; k < 6; k++) { const x = -1.7 + k * 0.66, grande = n === 1 && k === 3, [a, b] = CORES[(k + n * 2) % 5], y = 1.9 - (1 - (Math.abs(x) / 2.1) ** 2) * 0.15; q.push(k % 3 === 2 ? trapo(x, y, 0, 0.14, 0.34, a, b, 0.05) : trapo(x, y, 0, grande ? 0.62 : 0.36, grande ? 0.9 : 0.36 + r() * 0.12, a, b, (r() - 0.5) * 0.1)); if (k % 3 === 2) q.push(trapo(x + 0.17, y, 0, 0.14, 0.34, a, b, -0.05)); else q.push(pano(0.12, 0.12, 0.04, b, [x + 0.06, y - 0.16, 0.012], [0, 0, 0.3])); }
    return q;
  },
  "sino-turno"(o, c) { c.gira([smooth(lathe([[0.4, -0.5], [0.32, -0.38], [0.26, -0.1], [0.15, 0.06], [0.001, 0.1]], 18), MO, [0, 0, 0], 1, MOT, DETAIL.metal), chato(cyl(0.06, 0.06, 0.12, 8), FE, [0, -0.52, 0])], [o.x, 1.62, o.z], "balanca", 0.5); return [...[-0.62, 0.62].map((x) => tab(0.18, 2.0, 0.18, [x, 1.0, 0], [0, 0, x * -0.08])), tab(1.6, 0.18, 0.22, [0, 1.98, 0], [0, 0, 0.04]), tab(1.6, 0.14, 0.5, [0, 0.07, 0]), corda([[0, 1.1, 0], [0.02, 0.6, 0.05]], 0.02)]; },
  // banca de feira: 0 vende parafuso por peso, 1 vende cogumelo e uma coisa que ninguém quer
  "banca-goblin"(o, _c, r) {
    const n = o.n ?? 0, q: Geo[] = [cru(2.6, 0.1, 0.9, [0, 0.72, 0], [0, 0, 0.01], 5), ...[-1.15, 1.15].flatMap((x) => [tab(0.12, 0.7, 0.7, [x, 0.36, 0]), tab(0.1, 1.9, 0.1, [x, 1.0, -0.38])])];
    for (let k = 0; k < 5; k++) { const [a, b] = n ? CORES[k % 2 ? 1 : 3] : CORES[k % 2 ? 0 : 3]; q.push(pano(0.55, 0.05, 1.2, a, [-1.08 + k * 0.54, 1.94 - (k % 2) * 0.02, -0.02], [0.2, 0, 0], b)); }
    for (let k = 0; k < 4; k++) { const x = -0.95 + k * 0.62; q.push(tab(0.54, 0.16, 0.6, [x, 0.84, 0.04], [0.12, 0, 0], k)); for (let j = 0; j < 7; j++) { const p: V3 = [x - 0.17 + (j % 3) * 0.17, 0.95 + (j > 5 ? 0.06 : 0), -0.12 + Math.floor(j / 3) * 0.18]; q.push(...(n ? (k === 3 ? [smooth(ball(0.09), "#7a4a8a", p, [1, 0.7, 1], "#b48ac4")] : cogu([p[0], p[1] - 0.06, p[2]], 0.75, k === 1)) : [ferro(k % 2 ? cyl(0.05, 0.05, 0.05, 6) : box(0.05, 0.05, 0.17, 0.01), p, [r(), r() * 3, 0], k === 2 ? MO : FE, k === 2 ? MOT : FET)])); } }
    if (n) q.push(cru(0.5, 0.24, 0.05, [1.0, 1.24, 0.34], [-0.2, 0, 0.1]), chato(box(0.3, 0.03, 0.02), VE, [1.0, 1.25, 0.37], [-0.2, 0, 0.1])); else q.push(cobre(cyl(0.02, 0.02, 0.5, 6), [-0.1, 1.24, 0.2]), cobre(box(0.6, 0.03, 0.03), [-0.1, 1.48, 0.2], [0, 0, 0.16]), ...[-0.28, 0.28].map((x) => cobre(cyl(0.12, 0.08, 0.04, 12), [-0.1 + x, 1.3 + x * 0.16, 0.2])));
    return q;
  },
  "quadro-multa": (_o, _c, r) => [tab(2.0, 1.4, 0.1, [0, 1.32, -0.38], [0, 0, 0.02], 3), tab(2.2, 0.14, 0.18, [0, 2.06, -0.36]), ...Array.from({ length: 11 }, (_, k) => chato(box(0.3, 0.26 + r() * 0.08, 0.02), k === 10 ? "#f0a090" : "#e8dcb8", [-0.76 + (k % 5) * 0.38, 1.72 - Math.floor(k / 5) * 0.4, -0.31], [0, 0, (r() - 0.5) * 0.24], k === 10 ? "#ffc0b0" : "#ece2c8")), ...Array.from({ length: 11 }, (_, k) => chato(box(0.2, 0.025, 0.02), "#4a3a30", [-0.76 + (k % 5) * 0.38, 1.74 - Math.floor(k / 5) * 0.4, -0.295]))],
  "tina-goblin": () => [smooth(lathe([[0.001, 0.04], [0.46, 0.04], [0.56, 0.5], [0.52, 0.52], [0.5, 0.4], [0.001, 0.4]], 18), "#7a5a3a", [0, 0, 0], [1.4, 1, 0.9], "#b08a5a", DETAIL.wood), smooth(ball(0.2), "#e8eef0", [0.2, 0.46, 0], [1.6, 0.5, 1.2], "#ffffff"), smooth(ball(0.14), "#e8eef0", [-0.24, 0.46, 0.1], [1.5, 0.6, 1.2], "#ffffff"), smooth(ball(0.1), "#d8a83a", [-0.36, 0.52, -0.08], [1, 0.8, 1.3], "#ffe08a")],
  "bigorna-goblin": () => [smooth(cyl(0.3, 0.34, 0.42, 12), DM, [0, 0.21, 0], 1, DMT, DETAIL.bark), ferro(box(0.62, 0.17, 0.28, 0.04), [0, 0.6, 0]), ferro(box(0.24, 0.16, 0.2, 0.03), [0, 0.47, 0]), ferro(new THREE.ConeGeometry(0.11, 0.3, 9), [0.44, 0.61, 0], [0, 0, -PI / 2]), pau([-0.1, 0.72, 0.05], 0.44, 0.022, [PI / 2, 0, 0.8]), ferro(box(0.12, 0.12, 0.22, 0.02), [-0.26, 0.74, 0.18], [0, 0.8, 0])],
  // ================================================================= o alojamento
  // três andares de cama, um pra cada turno, com o pé do que está dormindo pra fora
  "beliche-goblin"(o) {
    const n = o.n ?? 0, q: Geo[] = [...[-1.15, 1.15].flatMap((x) => [-0.4, 0.4].map((z) => tab(0.12, 2.0, 0.12, [x, 1.0, z], [0, 0, (x + z) * 0.02])))];
    for (let k = 0; k < 3; k++) { const y = 0.3 + k * 0.62, [a, b] = CORES[(n + k) % 5]; q.push(cru(2.3, 0.08, 0.86, [0, y, 0], [0, 0, (k - 1) * 0.015], k), pano(1.5, 0.1, 0.8, a, [0.24, y + 0.1, 0], [0, 0, 0], b), pano(0.2, 0.05, 0.82, b, [-0.3, y + 0.16, 0]), smooth(ball(0.18), "#d8ccb0", [-0.84, y + 0.12, 0], [1.3, 0.5, 1.6], "#f4ecd8", DETAIL.cloth)); if (k === n) q.push(smooth(ball(0.3), a, [0.0, y + 0.2, 0], [1.9, 0.62, 0.9], b, DETAIL.cloth), smooth(ball(0.12), "#86a84e", [-0.78, y + 0.26, 0.05], [1.1, 0.95, 1], "#c6d08a"), ...[-1, 1].map((s) => smooth(new THREE.ConeGeometry(0.045, 0.3, 6), "#86a84e", [-0.78, y + 0.3, 0.05 + s * 0.22], 1, "#c6d08a", DETAIL.none, [s * PI / 2, 0, 0])), ...[-0.1, 0.1].map((z) => smooth(ball(0.07), "#86a84e", [1.06, y + 0.2, z], [1.6, 0.9, 0.7], "#c6d08a"))); }
    return [...q, ...[0, 1, 2, 3].map((k) => cru(0.05, 0.05, 0.4, [1.24, 0.4 + k * 0.4, 0]))];
  },
  "escala-turno": (_o, _c, r) => [cru(1.9, 1.3, 0.08, [0, 1.36, -0.4], [0, 0, -0.02], 5), ...[0, 1, 2].flatMap((k) => [chato(cyl(0.16, 0.16, 0.02, 16), ["#ffd860", "#e88a3a", "#5a6a9a"][k], [-0.6 + k * 0.6, 1.76, -0.34], [PI / 2, 0, 0]), ...[0, 1, 2, 3].map((j) => chato(box(0.3 + r() * 0.12, 0.05, 0.015), "#3a2a20", [-0.6 + k * 0.6, 1.5 - j * 0.15, -0.35]))])],
  "mesa-goblin"(o, _c, r) { const n = o.n ?? 0; return [cru(1.8, 0.08, 0.9, [0, 0.56, 0], [0, 0, 0.012], n), ...[-0.75, 0.75].map((x) => tab(0.14, 0.54, 0.7, [x, 0.28, 0])), ...[0, 1, 2].flatMap((k) => { const p: V3 = [-0.56 + k * 0.54 + r() * 0.08, 0.6, (k % 2 ? 0.2 : -0.18)]; return [smooth(lathe([[0.001, 0], [0.06, 0], [0.15, 0.08], [0.14, 0.09], [0.001, 0.05]], 12), "#8a6a44", p, 1, "#c0986a", DETAIL.wood), smooth(ball(0.1), "#a8b84a", [p[0], p[1] + 0.05, p[2]], [1, 0.3, 1], "#d8e07a")]; }), ...(n === 1 ? [osso(0.5, 0.2, 0.7, 0.7)[0]].map((g) => g.translate(0, 0.62, 0)) : cogu([0.62, 0.6, -0.2], 0.8, false)), ...[-1, 1].flatMap((s) => [-0.5, 0.4].map((x) => smooth(cyl(0.17, 0.2, 0.34, 10), DM, [x, 0.17, s * 0.72], 1, DMT, DETAIL.bark)))]; },
  "botas-goblin": (_o, _c, r) => Array.from({ length: 7 }, (_, k) => k).flatMap((k) => [-0.08, 0.08].flatMap((d) => mv([smooth(cyl(0.07, 0.08, 0.24, 9), "#5a3a26", [0, 0.14, 0], 1, "#8a6044", DETAIL.cloth), smooth(ball(0.085), "#5a3a26", [0, 0.06, 0.09], [0.9, 0.7, 1.5], "#8a6044", DETAIL.cloth)], -1.2 + k * 0.4 + d, 0.1 + r() * 0.06, (r() - 0.5) * 0.6))),
  // ================================================================= a cozinha
  // caldeirão da altura de dois goblins, encostado no chão quente. A colher é um remo
  sopao(o, c, r) {
    c.luz(o.x, 1.4, o.z, 5.4), c.gira([pau([0.34, 0.5, 0], 1.7, 0.05, [0, 0, -0.42], "#a8845a", "#d8b488")], [o.x, 1.0, o.z], "y", 0.7);
    acende(c, o, [nu(new THREE.TorusGeometry(1.06, 0.06, 6, 26), [0, 0.05, 0], [1, 1, 1], [PI / 2, 0, 0])]);
    return [ferro(lathe([[0.001, 0.02], [0.7, 0.04], [1.0, 0.36], [1.04, 0.9], [0.98, 1.14], [1.08, 1.2], [1.06, 1.28], [0.92, 1.24], [0.9, 1.0]], 26), [0, 0, 0], [0, 0, 0], CV, CVT), smooth(cyl(0.93, 0.93, 0.05, 26), "#93a83c", [0, 1.1, 0], 1, "#c8d862"), ...Array.from({ length: 11 }, () => { const a = r() * 6.28, d = r() * 0.75; return smooth(ball(0.06 + r() * 0.07), ["#d8783a", "#c8d862", "#e8dcb8", "#8a4a5a"][Math.floor(r() * 4)], [cos(a) * d, 1.13, sin(a) * d], [1, 0.6, 1], "#fff0c0"); }), ...[-1, 1].map((s) => ferro(new THREE.TorusGeometry(0.2, 0.05, 6, 14), [s * 1.08, 0.86, 0], [0, PI / 2, 0])), ...[0, 1, 2].map((k) => cru(0.7, 0.14 * (k + 1), 0.24, [-0.3, 0.07 * (k + 1), 1.72 - k * 0.24]))];
  },
  "prateleira-goblin": (o, _c, r) => [0, 1, 2].flatMap((k) => [cru(2.8, 0.07, 0.34, [0, 0.6 + k * 0.56, -0.32], [0, 0, (k - 1) * 0.02], k), ...Array.from({ length: 8 }, (_, j) => { const x = -1.2 + j * 0.34, y = 0.64 + k * 0.56; return (j + k + (o.n ?? 0)) % 3 ? pote(x, y, -0.3, 0.55 + r() * 0.35, ...(CORES[(j * 2 + k) % 5])) : smooth(ball(0.1 + r() * 0.05), "#a8602e", [x, y + 0.09, -0.3], [1.3, 0.8, 1], "#e2a864"); })]).concat([-1.4, 1.4].map((x) => tab(0.1, 2.0, 0.3, [x, 1.0, -0.34]))),
  // ================================================================= a casa do troll
  // cama pra um corpo só, com dois travesseiros: um bem afofado, o outro mordido
  "cama-troll": () => [...[-1, 1].map((s) => tab(0.26, 0.5, 2.0, [s * 1.4, 0.3, 0], [0, 0, 0], 2)), tab(2.9, 1.3, 0.2, [0, 0.66, -0.96], [0, 0, 0], 4), tab(2.7, 0.24, 1.8, [0, 0.28, 0]), smooth(ball(1), "#8a7a4a", [0, 0.44, 0.1], [1.3, 0.2, 0.95], "#c0ac74", DETAIL.cloth), pano(2.5, 0.16, 1.1, "#5a4a6a", [0, 0.6, 0.42], [0, 0, 0], "#8a78a0"), pano(1.24, 0.17, 1.12, "#7a4a34", [0.63, 0.605, 0.42], [0, 0, 0], "#b0745a"), smooth(ball(0.4), "#d8ccb0", [-0.62, 0.68, -0.6], [1.2, 0.5, 0.8], "#e6dcc4", DETAIL.cloth), smooth(ball(0.4), "#a89878", [0.62, 0.64, -0.58], [1.15, 0.36, 0.8], "#cfc0a0", DETAIL.cloth), ...[0, 1, 2, 3].map((k) => smooth(ball(0.07), "#f0e8d8", [0.9 + k * 0.1, 0.6, -0.2 + (k % 2) * 0.12], [1.4, 0.5, 1], "#ffffff"))],
  // o guincho do cesto: desce o tributo, e sobe com o que ninguém comenta
  "guincho-cesto"(o, c, r) {
    c.gira([corda([[0, 0.9, 0], [0, 0, 0]], 0.03), smooth(lathe([[0.001, 0], [0.42, 0.02], [0.54, 0.4], [0.5, 0.42], [0.4, 0.1], [0.001, 0.08]], 16), "#a8844a", [0, -0.5, 0], 1, "#dcb878", DETAIL.cloth), smooth(ball(0.36), "#d8ccb0", [0, -0.3, 0], [1.1, 0.5, 1.1], "#e2d8be", DETAIL.cloth), ...[0, 1, 2].map((k) => corda([[0, 0.1, 0], [cos(k * 2.1) * 0.5, -0.1, sin(k * 2.1) * 0.5]], 0.02))], [o.x, 1.3, o.z], "balanca", 0.8);
    const q: Geo[] = [chato(cyl(0.92, 0.92, 0.03, 24), FURO, [0, 0.01, 0]), ...Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * 2 * PI; return pedra(300 + k, [cos(a) * 1.02, 0.1, sin(a) * 1.02], [0.24, 0.18, 0.2], r() * 6); }), ...[-1, 1].map((s) => tab(0.18, 2.3, 0.18, [s * 1.2, 1.15, -0.2], [0, 0, -s * 0.06])), tab(2.7, 0.2, 0.22, [0, 2.26, -0.2]), smooth(cyl(0.17, 0.17, 1.5, 14), DM, [0, 2.0, -0.2], 1, DMT, DETAIL.wood, [0, 0, PI / 2])];
    for (let k = 0; k < 8; k++) q.push(ferro(new THREE.TorusGeometry(0.19, 0.025, 5, 12), [-0.4 + k * 0.1, 2.0, -0.2], [0, PI / 2, 0], "#a08a54", "#d8c08a"));
    if (!o.n) q.push(ferro(new THREE.TorusGeometry(0.32, 0.035, 6, 16), [1.4, 1.7, -0.2], [0, PI / 2, 0]), ...[0, 1].map((k) => ferro(box(0.03, 0.6, 0.04), [1.4, 1.7, -0.2], [k * 1.57, 0, 0])));
    return q;
  },
  // risca de giz no meio da sala: de um lado arrumado, do outro não
  "risca-meio": (_o, _c, r) => [...Array.from({ length: 11 }, (_, k) => chato(box(0.1, 0.008, 0.82), "#e4dcc4", [sin(k * 0.8) * 0.12, 0.016, -5 + k * 0.98], [0, sin(k) * 0.12, 0])), ...Array.from({ length: 9 }, (_, k) => osso(1.2 + r() * 4, -3 + r() * 8, r() * 6, 0.8 + r() * 0.8)[k % 1]), ...osso(2.4, 1.2, 0.6, 1.4), ...osso(3.6, -2, 2, 1.2)],
  "escala-troll": () => [tab(1.6, 1.2, 0.1, [0, 1.4, -0.38], [0, 0, 0.02], 2), ...[-1, 1].flatMap((s) => [chato(cyl(0.2, 0.2, 0.02, 16), s < 0 ? "#ffd860" : "#5a6a9a", [s * 0.4, 1.72, -0.32], [PI / 2, 0, 0]), chato(cyl(0.14, 0.14, 0.02, 14), "#8aa06a", [s * 0.4, 1.34, -0.32], [PI / 2, 0, 0]), chato(box(s < 0 ? 0.14 : 0.16, 0.03, 0.02), "#2a2020", [s * 0.4, 1.3, -0.305], [0, 0, 0]), ...[-0.05, 0.05].map((d) => chato(box(0.03, s < 0 ? 0.05 : 0.015, 0.02), "#2a2020", [s * 0.4 + d, 1.38, -0.305]))]), chato(box(0.03, 1.0, 0.02), "#e4dcc4", [0, 1.4, -0.32])],
  "prato-dois": () => [cru(1.5, 0.1, 0.7, [0, 0.3, 0]), ...[-0.5, 0.5].map((x) => tab(0.16, 0.28, 0.5, [x, 0.14, 0])), ...[-0.38, 0.38].map((x) => ferro(lathe([[0.001, 0], [0.16, 0], [0.32, 0.12], [0.3, 0.13], [0.001, 0.05]], 16), [x, 0.35, 0])), ...osso(0.4, 0.04, 0.6, 0.9).map((g) => g.translate(0, 0.44, 0)), smooth(ball(0.1), "#a8602e", [-0.38, 0.45, 0], [1.4, 0.8, 1], "#e2a864")],
  // o chão morno: uma mancha avermelhada e umas rachaduras que brilham
  "calor-chao"(o, c, r) { const k = o.n ?? 2; c.espalha(o.x, o.z, k, k * 0.8, "#8a3e22", 0.3, o.x), c.luz(o.x, 0.4, o.z, 3); return [0, 1, 2].flatMap((j) => fenda(c, o, r, (r() - 0.5) * 0.3, 0.012, (r() - 0.5) * 0.3, k * (0.75 + r() * 0.3), j * 2.1 + r() * 0.8)); },
  // ================================================================= a fornalha
  // tijolo da Liga, três chaminés e uma boca que respira. Por baixo entra o cano de cobre
  "fornalha-mestra"(o, c, r) {
    const q: Geo[] = [wall(8.4, 2.5, 2.4, SURF.tijolo, TJ, TJT, [0, 1.25, -0.1], 0.06), wall(8.8, 0.34, 2.7, SURF.pedra, "#5a4a44", "#8a7468", [0, 0.17, 0], 0.05), wall(8.8, 0.26, 2.7, SURF.pedra, "#5a4a44", "#8a7468", [0, 2.58, -0.05], 0.05)];
    // a boca, em arco, com a brasa dentro
    q.push(chato(new THREE.CylinderGeometry(1.25, 1.25, 0.1, 26), "#2a0c06", [0, 1.05, 1.1], [PI / 2, 0, 0]), chato(box(2.5, 1.0, 0.1), "#2a0c06", [0, 0.55, 1.1]));
    for (let k = 0; k < 13; k++) { const a = (k / 12) * PI; q.push(wall(0.4, 0.42, 0.44, SURF.tijolo, "#5e3428", TJT, [0, 0, 0], 0.04).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(cos(a) * 1.42, 1.05 + sin(a) * 1.42, 1.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a - PI / 2)), new THREE.Vector3(1, 1, 1)))); }
    for (const s of [-1, 1]) q.push(wall(0.44, 1.1, 0.44, SURF.tijolo, "#5e3428", TJT, [s * 1.42, 0.55, 1.18], 0.04), ...engrenagem(0.62, 0.14, [s * 3.0, 1.5, 1.2]), ...cano([[s * 4.0, 0.4, 0.9], [s * 4.0, 1.9, 0.9], [s * 2.2, 2.2, 1.15]], 0.15), ferro(box(1.4, 0.16, 0.1), [s * 2.9, 0.62, 1.16]), wall(1.2, 1.2, 1.2, SURF.tijolo, "#5e3428", TJ, [s * 2.9, 3.1, -0.3], 0.06));
    q.push(wall(1.6, 1.7, 1.4, SURF.tijolo, TJ, TJT, [0, 3.4, -0.3], 0.06), ...Array.from({ length: 5 }, (_, k) => ferro(box(0.07, 0.9, 0.07), [-0.8 + k * 0.4, 0.5, 1.3])), ferro(box(2.2, 0.1, 0.1), [0, 0.95, 1.3]));
    // a brasa: língua de fogo alta no meio, e o leito
    acende(c, o, [nu(box(2.3, 0.16, 0.2), [0, 0.16, 1.14]), ...Array.from({ length: 9 }, (_, k) => nu(new THREE.ConeGeometry(0.2 + r() * 0.1, 0.7 + (1 - Math.abs(k - 4) / 4) * 1.1, 7), [-0.92 + k * 0.23, 0.55 + (1 - Math.abs(k - 4) / 4) * 0.4, 1.14], [1, 1, 0.3])), ...[-1, 1].map((s) => nu(cyl(0.18, 0.18, 0.06, 12), [s * 3.0, 1.5, 1.24], [1, 1, 1], [PI / 2, 0, 0]))]);
    c.chama(o.x - 0.5, 0.5, o.z + 1.3, 7, 1.7), c.chama(o.x + 0.5, 0.5, o.z + 1.3, 0, 1.7), c.luz(o.x, 1.2, o.z + 3.4, 7);
    c.espalha(o.x, o.z + 2.4, 3.4, 1.4, "#3a2a26", 0.6, 3);
    // o cano que ninguém comenta: cobre novo, entra por baixo e vem do fundo
    q.push(cobre(cyl(0.34, 0.34, 1.6, 16), [3.6, 0.36, 1.2], [0, 0, PI / 2]), ...[-0.6, 0, 0.6].map((d) => cobre(cyl(0.42, 0.42, 0.12, 16), [3.6 + d, 0.36, 1.2], [0, 0, PI / 2])));
    return q;
  },
  // calha: rio estreito de metal, com beirada de tijolo
  "calha-metal"(o, c, r) {
    const L = o.n ?? 6; acende(c, o, [nu(box(1.3, 0.05, L - 0.2), [0, 0.1, 0]), ...Array.from({ length: L * 2 }, () => nu(cyl(0.1 + r() * 0.12, 0.14 + r() * 0.14, 0.04, 8), [(r() - 0.5) * 0.9, 0.13, (r() - 0.5) * (L - 0.8)]))]);
    for (let k = 0; k < L; k += 2) c.luz(o.x, 0.6, o.z - L / 2 + 1 + k, 3.8);
    return [...[-1, 1].flatMap((s) => [wall(0.32, 0.3, L, SURF.tijolo, "#5e3428", TJ, [s * 0.8, 0.13, 0], 0.05), wall(1.9, 0.3, 0.32, SURF.tijolo, "#5e3428", TJ, [0, 0.13, (s * L) / 2], 0.05)]), ...crosta(r, 1.0, L - 0.8, L * 2, 0.15)];
  },
  "fole-gigante"(o, c) {
    const s = o.n ? -1 : 1; c.gira([cru(1.0, 0.1, 1.5, [0, 0, 0.1], [0, 0, 0], 3), pau([0, 0.05, 1.1], 1.0, 0.05, [PI / 2, 0, 0])], [o.x, 1.06, o.z + 0.2], "balanca", 0.9);
    return [cru(1.1, 0.12, 1.7, [0, 0.3, 0.1]), ...[-1, 1].map((k) => tab(0.14, 0.3, 1.5, [k * 0.4, 0.15, 0.1])), ...Array.from({ length: 5 }, (_, k) => smooth(box(0.98 - Math.abs(k - 2) * 0.05, 0.12, 1.5, 0.05), "#6a4030", [0, 0.42 + k * 0.13, 0.1], 1, "#a87054", DETAIL.cloth)), cobre(new THREE.ConeGeometry(0.2, 0.9, 12), [0, 0.6, -1.0], [-PI / 2, 0, 0]), tab(0.16, 1.7, 0.16, [s * 0.66, 0.85, 0.4])];
  },
  "panela-ferro"(o, c) { acende(c, o, [nu(cyl(0.4, 0.4, 0.05, 16), [0, 0.66, 0])]), c.luz(o.x, 1, o.z, 3.4); return [...cadinho(0, 0, 0.56), ...(o.n ? [pau([0.3, 0.95, 0], 1.1, 0.03, [0, 0, -0.7]), ferro(ball(0.1), [0.02, 0.74, 0])] : [])]; },
  // cano de cobre da Liga, na parede: o mesmo do teto ao chão, em todos os andares
  "cano-parede"(o) { const L = o.n ?? 4; return [...cano([[-L / 2, 1.7, -0.3], [0, 1.7, -0.3], [L / 2, 1.7, -0.3]], 0.16, false).map((g) => g), ...Array.from({ length: L }, (_, k) => cobre(cyl(0.2, 0.2, 0.09, 12), [-L / 2 + 0.5 + k, 1.7, -0.3], [0, 0, PI / 2])), ...cano([[-L / 2 + 0.6, 0.1, -0.3], [-L / 2 + 0.6, 1.2, -0.3], [L / 2 - 0.4, 1.24, -0.3]], 0.08)]; },
  "valvula-mestra"(o, c) { c.gira([ferro(new THREE.TorusGeometry(0.34, 0.045, 7, 22), [0, 0, 0], [0, 0, 0], VE, VET), ...[0, 1, 2].map((k) => ferro(box(0.05, 0.64, 0.05), [0, 0, 0], [0, 0, k * 1.047], VE, VET))], [o.x, 1.06, o.z + 0.34], "balanca", 0.3); return [cobre(cyl(0.26, 0.26, 1.7, 16), [0, 0.85, 0]), ...[0.2, 0.7, 1.4].map((y) => cobre(cyl(0.34, 0.34, 0.12, 16), [0, y, 0])), cobre(cyl(0.12, 0.12, 0.34, 12), [0, 1.06, 0.2], [PI / 2, 0, 0]), chato(box(0.44, 0.2, 0.02), "#e8dcb8", [0, 1.62, 0.28], [0, 0, 0.04]), chato(box(0.32, 0.04, 0.02), VE, [0, 1.62, 0.3], [0, 0, 0.04])]; },
  "lingotes-pilha": (o) => lingotes(0, 0, o.n ? 24 : 34, 0).map((g) => g.scale(0.86, 0.86, 0.72)),
  "livro-carvao": () => [tab(0.7, 1.0, 0.6, [0, 0.5, 0], [0, 0, 0]), cru(0.84, 0.07, 0.7, [0, 1.04, 0.04], [0.3, 0, 0]), ...[-1, 1].map((s) => chato(box(0.32, 0.04, 0.44), "#efe6c8", [s * 0.17, 1.1, 0.05], [0.3, 0, s * -0.08], "#e8dfc6")), ...Array.from({ length: 10 }, (_, k) => chato(new THREE.TorusGeometry(0.022, 0.007, 4, 8), "#3a2a20", [(k % 2 ? 0.17 : -0.17), 1.17 - Math.floor(k / 2) * 0.022, -0.1 + Math.floor(k / 2) * 0.075], [-1.27, 0, 0]))],
  // queimado em leque no chão, onde alguma coisa grande dança
  "risco-fogo"(o, c) { c.espalha(o.x, o.z, 3.2, 2.4, "#2a1c1a", 0.42, 6); return []; },
  "luz-brasa"(o, c) { c.chama(...girado(o, 0, 0.08, 1.3), 5, 0.7); return [ferro(box(0.14, 0.5, 0.06), [0, 1.1, -0.38]), ferro(box(0.08, 0.08, 0.4), [0, 1.05, -0.14]), ferro(lathe([[0.001, 0], [0.14, 0.02], [0.24, 0.2], [0.21, 0.2], [0.001, 0.12]], 12), [0, 1.06, 0.08]), ...[0, 1, 2].map((k) => smooth(ball(0.07), "#e2560e", [cos(k * 2.1) * 0.08, 1.24, 0.08 + sin(k * 2.1) * 0.08], 1, "#ffb84a"))]; },
  // ================================================================= a chocadeira
  // molde de fundição cheio de areia quente, com um ovo e um pano. Alguém bordou o pano
  "molde-ovo"(o, c, r) {
    const ov = mv(ovoD(0.8, o.x), 0.1, 0, 0.3, 0.3, 0.1); acende(c, o, [nu(cyl(0.7, 0.7, 0.02, 20), [0, 0.38, 0], [1.05, 1, 0.62])]), c.luz(o.x, 0.9, o.z, 3.4);
    return [wall(1.9, 0.42, 1.0, SURF.tijolo, "#5e3428", TJT, [0, 0.21, 0], 0.06), ...[-1, 1].map((s) => ferro(box(0.1, 0.46, 1.06), [s * 0.8, 0.23, 0])), smooth(ball(1), "#c08a54", [0, 0.36, 0], [0.8, 0.14, 0.42], "#f0c48a", DETAIL.cloth), ...ov, ...(o.n ? [pano(0.72, 0.4, 0.1, "#7a4a8a", [0.1, 0.62, 0.34], [-0.3, 0, 0.06], "#b48ac4"), ...[0, 1, 2].map((k) => smooth(ball(0.03), MO, [-0.08 + k * 0.17, 0.6, 0.41], 1, MOT))] : [pano(0.74, 0.12, 0.5, "#6e7e34", [0.08, 0.92, 0.0], [0.1, 0.2, 0.1], "#a6b852")]), ...Array.from({ length: 5 }, () => chato(ball(0.03), "#e8b878", [(r() - 0.5) * 1.8, 0.44, (r() - 0.5) * 0.9]))];
  },
  "carro-ovo": () => [...[-1, 1].flatMap((a) => [-1, 1].map((b) => cru(0.1, 0.1, 0.1, [a * 0.6, 0.5, b * 0.3]))), ...[-1, 1].flatMap((s) => [ferro(new THREE.TorusGeometry(0.28, 0.04, 6, 18), [s * 0.62, 0.28, 0.46]), ferro(new THREE.TorusGeometry(0.28, 0.04, 6, 18), [s * 0.62, 0.28, -0.46])]), cru(1.7, 0.1, 0.8, [0, 0.42, 0]), ...[-0.5, -0.17, 0.17, 0.5].flatMap((x) => [0, 1, 2, 3].map((k) => ferro(new THREE.TorusGeometry(0.08, 0.016, 5, 10), [x, 0.5 + k * 0.05, 0], [PI / 2, 0.15, 0]))), smooth(lathe([[0.001, 0], [0.5, 0], [0.62, 0.34], [0.56, 0.36], [0.001, 0.16]], 18), "#a8844a", [0, 0.7, 0], [1.15, 1, 0.7], "#dcb878", DETAIL.cloth), smooth(ball(0.5), "#d8ccb0", [0, 0.94, 0], [1.05, 0.34, 0.68], "#e6dcc4", DETAIL.cloth)],
  "livro-ninhada": () => [smooth(cyl(0.3, 0.36, 0.7, 12), DM, [0, 0.35, 0], 1, DMT, DETAIL.bark), ...[-1, 1].map((s) => chato(box(0.28, 0.05, 0.4), "#efe6c8", [s * 0.15, 0.75, 0], [0.1, 0, s * -0.12], "#e8dfc6")), ...[0, 1, 2, 3].map((k) => chato(cyl(0.035, 0.035, 0.012, 9), k === 3 ? VE : "#8a6a7a", [-0.2 + (k % 2) * 0.12, 0.79, -0.08 + Math.floor(k / 2) * 0.13])), pau([0.3, 0.84, 0.1], 0.3, 0.012, [0.3, 0, -0.8], "#e8e0d0", "#ffffff")],
  // berços feitos de rede e lata, com um chocalho pendurado
  "berco-pano": () => [...[-0.9, 0.9].flatMap((x) => [tab(0.1, 1.7, 0.1, [x - 0.4, 0.85, -0.26], [0, 0, 0.05]), tab(0.1, 1.7, 0.1, [x + 0.4, 0.85, -0.26], [0, 0, -0.05]), pano(0.8, 0.26, 0.5, x < 0 ? "#6e7e34" : "#8a4a34", [x, 0.8, -0.1], [0.1, 0, 0], x < 0 ? "#a6b852" : "#c8785a"), smooth(ball(0.24), "#d8ccb0", [x, 0.92, -0.1], [1.4, 0.4, 0.8], "#e6dcc4", DETAIL.cloth), corda([[x - 0.4, 1.5, -0.2], [x - 0.36, 0.9, -0.1]], 0.02), corda([[x + 0.4, 1.5, -0.2], [x + 0.36, 0.9, -0.1]], 0.02), smooth(ball(0.06), MO, [x, 1.4, -0.1], 1, MOT), corda([[x, 1.66, -0.2], [x, 1.42, -0.1]], 0.012)])],
  "pegadas-goblin": () => Array.from({ length: 12 }, (_, k) => chato(ball(1), "#2e2420", [(k % 2 ? 0.14 : -0.14) + sin(k * 0.7) * 0.2, 0.012, -2 + k * 0.42], [0, 0, 0])).map((g, k) => nu(g, [0, 0, 0], [1, 1, 1]).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0)).applyMatrix4(encolhe((k % 2 ? 0.14 : -0.14) + sin(k * 0.7) * 0.2, -2 + k * 0.42))),
  // ================================================================= o veio roído
  "minerio-roido"(o, _c, r) {
    // o que sobrou do ferro: coluna lisa, cavada em meia-lua, brilhante de lambida
    const L = o.n ? 2 : 1.4, q: Geo[] = [];
    for (let k = 0; k < 5; k++) { const x = -L + (k / 4) * 2 * L; q.push(smooth(lathe([[0.001, 0], [0.62, 0.02], [0.5, 0.3], [0.26, 0.7 + (k % 2) * 0.2], [0.34, 1.2 + (k % 3) * 0.24], [0.2, 1.5 + (k % 3) * 0.3], [0.001, 1.56 + (k % 3) * 0.3]], 14), "#5c4a48", [x, 0, (r() - 0.5) * 0.4], [1.05, 1, 0.85], "#a8908a", DETAIL.metal)); }
    for (let k = 0; k < 14; k++) q.push(ferro(ball(0.05), [(r() - 0.5) * L * 2.2, 0.03, 0.5 + r() * 0.4], [0, 0, 0], "#8a5a48", "#c08a70"));
    return q;
  },
  // parede com mordida em meia-lua, uma do lado da outra
  "parede-roida"(o, _c, r) { const L = o.n ?? 5; return Array.from({ length: L * 2 }, (_, k) => { const x = -L / 2 + 0.25 + k * 0.5, y = 0.5 + (k % 3) * 0.56 + r() * 0.12; return [smooth(new THREE.TorusGeometry(0.24 + r() * 0.08, 0.07, 7, 14, PI * 1.3), "#6a5450", [x, y, -0.42], [1, 1, 0.8], "#b89a90", DETAIL.metal, [0, 0, r() * 1.2 - 0.6]), chato(cyl(0.23, 0.23, 0.03, 12), "#33282a", [x, y, -0.45], [PI / 2, 0, 0], "#4a3a3c")]; }).flat(); },
  "toca-lacraia"(o, c, r) { c.espalha(o.x, o.z + 0.8, 1.6, 0.8, "#6a5248", 0.6, 2); const k = o.n ? 0.7 : 1; return [chato(new THREE.CylinderGeometry(0.95 * k, 0.95 * k, 0.05, 24), FURO, [0, 0.9 * k, -0.43], [PI / 2, 0, 0]), ...Array.from({ length: 13 }, (_, j) => { const a = -0.4 + (j / 12) * (PI + 0.8); return smooth(ball(0.2 * k), "#5c4a48", [cos(a) * 1.04 * k, (0.9 + sin(a) * 1.04) * k, -0.36], [1, 1, 0.8], "#a8908a", DETAIL.metal); }), ...[0, 1, 2, 3].map(() => ferro(ball(0.06), [(r() - 0.5) * 1.6, 0.04, 0.2 + r() * 0.6], [0, 0, 0], "#8a5a48", "#c08a70"))]; },
  // casca largada: gomos ocos de ferro fino, com as pernas ainda encolhidas
  "casca-lacraia"(o) { const n = o.n ? 7 : 10, q: Geo[] = []; for (let k = 0; k < n; k++) { const x = -1.6 + k * 0.36, z = sin(k * 0.7) * 0.3, R = 0.34 - Math.abs(k - n / 2) * 0.012; q.push(ferro(new THREE.SphereGeometry(R, 12, 7, 0, 2 * PI, 0, PI * 0.55).scale(0.72, 0.8, 1.15), [x, 0.1, z], [0, 0, (k % 3 - 1) * 0.08], "#8a6a5c", "#cfa88e"), ...[-1, 1].map((s) => ferro(new THREE.ConeGeometry(0.03, 0.36, 5), [x, 0.1, z + s * (R + 0.16)], [s * 1.2, 0, 0.3], "#8a6a5c", "#cfa88e"))); } return q; },
  "farelo-ferro"(o, c, r) { c.espalha(o.x, o.z, 2, 1.4, "#7a4a38", 0.55, o.n ?? 0); return Array.from({ length: 18 }, () => ferro(box(0.05 + r() * 0.1, 0.04, 0.04 + r() * 0.06, 0.01), [(r() - 0.5) * 3, 0.03, (r() - 0.5) * 2], [0, r() * 3, 0], "#8a5a48", "#c08a70")); },
  // ela comeu o ferro e deixou o cabo, com educação
  "picareta-roida": () => [...picareta(0, 0, 0.4).slice(0, 1), ...picareta(0.5, -0.1, -0.3).slice(0, 1), ...picareta(-0.45, 0, 0.9).slice(0, 1), smooth(new THREE.TorusGeometry(0.1, 0.03, 6, 10, 3), "#6a5450", [0.06, 0.94, 0.12], 1, "#b89a90", DETAIL.metal)],
  // ================================================================= as pás
  "luz-fresta"(o, c, r) { const k = o.n ? 0.8 : 1; c.luz(o.x, 1.0, o.z + 0.6, 5.4); return [...fenda(c, o, r, 0, 0.2, -0.2, 1.7 * k, 1.5, true), ...Array.from({ length: 8 }, (_, j) => pedra(420 + j, [(j % 2 ? 0.4 : -0.4) + (r() - 0.5) * 0.12, 0.2 + j * 0.23 * k, -0.4], [0.24, 0.2, 0.2], r() * 6, BS, BST))]; },
  "cinza-chao"(o, c) { const k = o.n ?? 2; for (const [q, op] of [[1, 0.5], [0.66, 0.6], [0.34, 0.6]] as const) c.espalha(o.x + q, o.z, k * q, k * q * 0.8, "#8e888e", op * 0.8, o.x + q * 5); return []; },
  "coluna-basalto": (o) => { const n = o.n ?? 0; return [[0, 0, 2.6], [0.34, 0.1, 2.0], [-0.3, 0.16, 2.2], [0.1, -0.32, 2.4], [-0.16, 0.4, 1.3], [0.36, 0.44, 0.9]].map(([x, z, h], k) => pc(new THREE.CylinderGeometry(0.24, 0.25, h - n * 0.24, 6), k % 2 ? BS : "#524a58", [x, (h - n * 0.24) / 2, z], { surf: SURF.pedra, top: BST, r: [0, k * 0.3 + n, 0], seed: k + n })); },
  "pano-porta": () => [pau([0, 1.95, 0], 3.6, 0.045, [PI / 2, 0, 0]), ...Array.from({ length: 5 }, (_, k) => k === 2 ? pano(0.04, 0.5, 0.6, "#8a4a34", [0, 1.66, 0], [0, 0, 0], "#c8785a") : pano(0.05, 1.5 - Math.abs(k - 2) * 0.1, 0.62, CORES[k][0], [0, 1.2, -1.36 + k * 0.68], [0, 0, 0], CORES[k][1]))],
  // pás de prata em pé na parede, em ordem de chegada; as do canto continuam embrulhadas
  "pas-prata"(o) {
    const n = o.n ?? 0, q: Geo[] = [cru(n === 3 ? 1.5 : 5.2, 0.1, 0.16, [0, 1.34, -0.36]), cru(n === 3 ? 1.5 : 5.2, 0.12, 0.3, [0, 0.06, -0.3])], N = n === 3 ? 3 : 11;
    for (let k = 0; k < N; k++) { const x = (k - (N - 1) / 2) * 0.46, t = sin(k * 2.7 + n) * 0.05; if (n === 3) { q.push(pano(0.26, 1.7, 0.12, "#d8ccb0", [x, 0.96, -0.26], [0, 0, t], "#e2d8c0"), pano(0.42, 0.5, 0.14, "#d8ccb0", [x, 1.6, -0.26], [0, 0, t], "#e2d8c0"), corda([[x - 0.16, 1.3, -0.18], [x, 1.28, -0.16], [x + 0.16, 1.3, -0.18]], 0.02), smooth(ball(0.05), VE, [x, 1.28, -0.14], 1, VET)); continue; }
      const m = new THREE.Shape([[-0.15, 0], [0.15, 0], [0.16, 0.3], [0.09, 0.44], [0, 0.5], [-0.09, 0.44], [-0.16, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)));
      q.push(pau([x, 0.72, -0.26], 1.3, 0.026, [0, 0, t], "#6a4a34", "#a07a54"), prata(new THREE.ExtrudeGeometry(m, { depth: 0.03, bevelEnabled: false }), [x - t * 1.3, 1.34, -0.27], [0, 0, t]), prata(cyl(0.045, 0.05, 0.16, 9), [x - t * 1.2, 1.3, -0.26], [0, 0, t])); }
    return q;
  },
  "tapete-bode": () => [...Array.from({ length: 7 }, (_, k) => pano(0.9, 0.03, 1.5, k % 2 ? "#5a4a6a" : "#8a4a34", [-2.7 + k * 0.9, 0.02, 0], [0, 0, 0], k % 2 ? "#8a78a0" : "#c8785a")), ...[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, k) => chato(box(0.03, 0.02, 0.12), "#e8dcb8", [s * 3.2, 0.02, -0.66 + k * 0.19], [0, PI / 2, 0])))],
  "monte-moeda-velha": (o, _c, r) => Array.from({ length: 60 }, (_, k) => { const a = r() * 6.28, d = Math.sqrt(r()); return ferro(cyl(0.08, 0.08, 0.025, 10), [cos(a) * d * 0.9, 0.03 + (1 - d) * 0.42 * r(), sin(a) * d * 0.5], [(r() - 0.5) * 1.1, 0, (r() - 0.5) * 1.1], k % 4 ? MO : PR, k % 4 ? MOT : PRT); }).concat(o.n ? [prata(lathe([[0.001, 0], [0.12, 0], [0.05, 0.1], [0.05, 0.2], [0.16, 0.34], [0.14, 0.34]], 14), [0.2, 0.3, 0.1], [0.3, 0, 0.5])] : [ferro(new THREE.TorusGeometry(0.17, 0.03, 6, 16), [-0.2, 0.42, 0.1], [1.2, 0.3, 0], MO, MOT)]),
  // a cadeirinha de contar fofoca, e o chão gasto do outro lado
  "cadeira-fofoca"(o, c) { c.espalha(o.x - 1.5, o.z - 0.2, 1.2, 0.8, "#c8c0c0", 0.5, 2); return [cru(0.5, 0.08, 0.5, [0, 0.38, 0]), ...[-0.18, 0.18].flatMap((x) => [-0.18, 0.18].map((z) => tab(0.07, 0.38, 0.07, [x, 0.19, z]))), cru(0.08, 0.6, 0.5, [0.24, 0.7, 0], [0, 0, -0.1]), pano(0.44, 0.09, 0.44, VE, [0, 0.45, 0], [0, 0, 0], VET), smooth(lathe([[0.001, 0], [0.06, 0], [0.07, 0.13], [0.06, 0.13], [0.001, 0.03]], 10), "#8a6a44", [0.5, 0, 0.3], 1, "#c0986a", DETAIL.wood)]; },
  // ================================================================= os bodes
  // cada um de uma cor, com o sininho; `n` escolhe a pose: em pé, deitado, comendo
  "bode-dona"(o, c) {
    const n = o.n ?? 0, [m, t] = ([["#d8d0c0", "#fffaf0"], ["#6a5244", "#a4826a"], ["#8a8088", "#c4bac0"], ["#c09468", "#ecc896"], ["#4a4248", "#7e747c"]] as const)[n % 5], deita = n % 2 === 1, y = deita ? 0.3 : 0.62, come = n === 2, cab: V3 = [0, y + (come ? 0.02 : 0.42), 0.62];
    const pelo = (g: Geo, p: V3, s: V3, r: V3 = [0, 0, 0]) => smooth(g, m, p, s, t, DETAIL.cloth, r), q: Geo[] = [pelo(ball(1), [0, y, 0], [0.3, 0.29, 0.48]), pelo(ball(1), [0, y + 0.02, 0.26], [0.27, 0.3, 0.26]), pelo(cyl(0.11, 0.16, 0.44, 10), [0, y + (come ? 0.06 : 0.24), 0.48], [1, 1, 1], [come ? 1.7 : 0.6, 0, 0]), pelo(ball(1), cab, [0.12, 0.13, 0.16]), pelo(ball(1), [cab[0], cab[1] - 0.06, cab[2] + 0.14], [0.08, 0.075, 0.12]), pelo(new THREE.ConeGeometry(0.05, 0.2, 7), [cab[0], cab[1] - 0.2, cab[2] + 0.14], [1, 1, 0.7], [PI, 0, 0]), pelo(new THREE.ConeGeometry(0.06, 0.18, 7), [0, y + 0.24, -0.46], [1, 1, 0.7], [-0.7, 0, 0])];
    for (const s of [-1, 1]) q.push(pelo(new THREE.ConeGeometry(0.045, 0.2, 7), [cab[0] + s * 0.16, cab[1] + 0.03, cab[2] - 0.02], [1, 1, 0.5], [0.2, 0, s * -1.9]), tube([[cab[0] + s * 0.05, cab[1] + 0.1, cab[2] - 0.02], [cab[0] + s * 0.09, cab[1] + 0.26, cab[2] - 0.08], [cab[0] + s * 0.14, cab[1] + 0.3, cab[2] - 0.24]], [0.035, 0.026, 0.008], "#a8987c", "#e0d4b8", 8), chato(ball(0.022), "#f0c84a", [cab[0] + s * 0.095, cab[1] + 0.03, cab[2] + 0.09]), chato(box(0.03, 0.01, 0.01), "#1a1214", [cab[0] + s * 0.105, cab[1] + 0.03, cab[2] + 0.107]));
    for (const a of [-1, 1]) for (const b of [-1, 1]) q.push(...(deita ? [pelo(ball(1), [a * 0.24, 0.12, b * 0.3], [0.09, 0.1, 0.22])] : [pelo(cyl(0.055, 0.045, 0.5, 8), [a * 0.17, 0.3, b * 0.3], [1, 1, 1]), chato(cyl(0.05, 0.06, 0.08, 8), "#2a2224", [a * 0.17, 0.04, b * 0.3])]));
    q.push(ferro(new THREE.TorusGeometry(0.15, 0.025, 6, 14), [0, y + (come ? 0.04 : 0.22), 0.46], [come ? 0.2 : -0.9, 0, 0], VE, VET), smooth(lathe([[0.07, 0], [0.05, 0.05], [0.001, 0.11]], 10), MO, [0, y + (come ? -0.16 : 0.02), 0.6], 1, MOT, DETAIL.metal)); void c;
    return q;
  },
  "cocho-bode": (_o, _c, r) => [cru(1.7, 0.1, 0.5, [0, 0.18, 0]), ...[-1, 1].map((s) => cru(1.7, 0.3, 0.08, [0, 0.32, s * 0.25], [s * 0.15, 0, 0])), ...[-1, 1].map((s) => cru(0.08, 0.34, 0.52, [s * 0.84, 0.28, 0])), ...Array.from({ length: 16 }, () => smooth(ball(0.1), "#8a9a3a", [(r() - 0.5) * 1.4, 0.4, (r() - 0.5) * 0.3], [1.3, 0.5, 1], "#c8d46a"))],
  "musgo-quente"(o, c, r) { const k = o.n ?? 2; c.espalha(o.x, o.z, k, k * 0.8, "#6a7a34", 0.75, 3), c.espalha(o.x - 1, o.z + 0.6, k * 0.6, k * 0.5, "#93a848", 0.6, 7); return Array.from({ length: 16 }, () => { const a = r() * 6.28, d = r() * k * 0.8; return smooth(ball(0.1 + r() * 0.12), "#6a7a34", [cos(a) * d, 0.02, sin(a) * d * 0.8], [1.3, 0.5, 1.1], "#a8b858", DETAIL.cloth); }); },
  // ================================================================= a cama
  // o que ainda está aceso nela: brasa por baixo da cinza
  "brasa-fundo"(o, c, r) { const k = o.n ?? 3; c.espalha(o.x, o.z, k, k * 0.76, "#c85a24", 0.5, 4), c.espalha(o.x, o.z, k * 0.5, k * 0.4, "#ffa84a", 0.4, 8); acende(c, o, Array.from({ length: 26 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * k * 0.85; return nu(ball(0.05 + r() * 0.07), [cos(a) * d, 0.02, sin(a) * d * 0.76], [1.4, 0.4, 1]); })); for (const [x, z] of [[-1.6, 0], [1.6, 0], [0, 1.2], [0, -1.2]]) c.luz(o.x + x, 0.7, o.z + z, 5); for (let j = 0; j < 22; j++) { const a = (j / 22) * 2 * PI, d = k * (1.4 + r() * 0.16); c.espalha(o.x + cos(a) * d, o.z + sin(a) * d * 0.8, 0.95 + r() * 0.3, 0.7 + r() * 0.2, j % 2 ? "#a49da2" : "#8e888e", 0.62, j); } return Array.from({ length: 26 }, (_, j) => { const a = r() * 6.28, d = k * (1.32 + r() * 0.3); return smooth(ball(0.1 + r() * 0.07), CI, [cos(a) * d, 0, sin(a) * d * 0.8], [1.6, 0.45, 1.2], CIT, DETAIL.cloth, [0, j, 0]); }); },
  // o cano da Liga: entra pelo teto, atravessa a cama e puxa. Tudo em volta virou cinza fria
  "cano-cravado"(o, c, r) {
    c.espalha(o.x, o.z + 0.4, 2.2, 1.6, "#5a565c", 0.75, 2);
    const q: Geo[] = [cobre(cyl(0.5, 0.5, 5.4, 22), [0, 2.4, 0], [-0.14, 0, 0.16]), ...[0.5, 1.5, 2.5, 3.6].map((y) => cobre(cyl(0.62, 0.62, 0.2, 22), [-0.16 * (y - 2.4), y, -0.14 * (y - 2.4)], [-0.14, 0, 0.16])), ferro(new THREE.TorusGeometry(0.66, 0.09, 8, 24), [0.3, 0.12, 0.3], [PI / 2 - 0.1, 0, 0])];
    // mordida no cobre, e o dente que ficou
    for (let k = 0; k < 5; k++) q.push(chato(ball(0.09), "#4a2a20", [-0.26 + k * 0.13, 1.06 + sin(k * 0.8) * 0.12, 0.56], [0, 0, 0], "#6a3a28")); q.push(smooth(new THREE.ConeGeometry(0.09, 0.42, 9), "#f0e6cc", [0.14, 1.12, 0.66], 1, "#ffffff", DETAIL.none, [1.9, 0, 0.3]));
    for (let k = 0; k < 9; k++) { const a = r() * 6.28; q.push(pedra(500 + k, [cos(a) * 1.0, 0.08, sin(a) * 0.9], 0.2 + r() * 0.2, r() * 6, "#565058", "#8c848c")); }
    return q;
  },
  "ovo-dragao"(o, c) { const n = o.n ?? 0; c.espalha(o.x, o.z, 1.1, 0.9, "#c8683a", 0.5, n); c.luz(o.x, 0.6, o.z, 2.6); acende(c, o, Array.from({ length: 9 }, (_, k) => nu(ball(0.06), [cos(k * 0.7) * 0.62, 0.03, sin(k * 0.7) * 0.5], [1.5, 0.5, 1]))); return [...mv(ovoD(1.06, n * 2), 0, 0, 0, 0, (n - 1) * 0.12, n * 0.08), ...Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * 2 * PI; return smooth(ball(0.17), CI, [cos(a) * 0.72, 0.04, sin(a) * 0.62], [1.4, 0.6, 1], CIT, DETAIL.cloth); })]; },
  // cova alisada, com um pouco de brasa no fundo, para o caso de voltar
  "cova-vazia"(o, c) { c.espalha(o.x, o.z, 1.0, 0.8, "#6a6066", 0.8, 5); acende(c, o, [0, 1, 2, 3].map((k) => nu(ball(0.05), [cos(k * 1.7) * 0.16, 0.03, sin(k * 1.7) * 0.13], [1.4, 0.5, 1]))); return Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * 2 * PI + (o.n ?? 0); return smooth(ball(0.18), CI, [cos(a) * 0.74, 0.03, sin(a) * 0.62], [1.4, 0.55 + (k % 3) * 0.12, 1], CIT, DETAIL.cloth); }); },
  // a conta: doze, doze, onze, dez… cinco, riscado muitas vezes
  "risco-conta": () => [placed(boulder(333, 2, BS, BST, null, 0.9, 1), [0, 1.2, -0.52], [2.5, 1.5, 0.34], 0) as Geo].concat([12, 11, 9, 7, 5].flatMap((n, l) => Array.from({ length: n }, (_, k) => chato(box(0.045, 0.17, 0.03), l === 4 ? "#ff9a4a" : "#e0d4cc", [-1.6 + k * 0.29, 2.26 - l * 0.215, -0.12], [0, 0, 0.14], l === 4 ? "#ffc888" : "#ffffff")))).concat([0, 1, 2].map((k) => chato(box(1.5, 0.04, 0.03), "#ff9a4a", [-1.0, 1.35 + k * 0.045, -0.1], [0, 0, (k - 1) * 0.07], "#ffc888"))),
  "escama-solta": (o) => [0, 1, 2].map((k) => smooth(new THREE.SphereGeometry(0.2, 10, 5, 0, 2 * PI, 0, 1.1), "#5e565c", [k * 0.4 - 0.3, -0.06, (k % 2) * 0.3], [1, 0.5, 1.4], "#968c90", DETAIL.metal, [0.2, k * 1.3 + (o.n ?? 0), 0.1])),
};
function encolhe(x: number, z: number): THREE.Matrix4 { return new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeScale(0.07, 0.004, 0.13)).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z)); }
void C;

export const doPocos = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraPocos]?.(o, c, r, i) ?? null;
