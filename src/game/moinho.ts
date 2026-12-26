import * as THREE from "three";
import type { Obra, ObraMoinho } from "../sim/data/mina";
import { bronze, chato, corda, cranio, ferro, lisa, pano, pedra } from "./cripta";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas do Moinho Submerso. A planta e o motivo de cada uma estão em sim/data/moinho.ts.
// Uma regra só: madeira escura por baixo, farinha por cima. Sessenta anos de pó assentado em tudo que é plano.
type V3 = [number, number, number];
const { sin, cos, PI, abs } = Math;
const MA = "#5f4a38", MF = "#b8aa90", NO = "#4c3a2c", FA = "#cfc8b8", FAT = "#f0ebde", MO = "#8f8b84", MOT = "#d2cdc2", SA = "#a2967c", SAT = "#d6ccb2", AV = "#8a9290", AVT = "#c4cac4", CV = "#c8b48a";
const mad = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], seed = 1) => viga(w, h, d, p, r, MA, MF, seed);
const crua = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => viga(w, h, d, p, r, NO, "#7a6248");
const torno = (g: Geo, p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) => smooth(g, MA, p, s, MF, DETAIL.wood, r);
const farinha = (p: V3, s: V3) => smooth(ball(1), FA, p, s, FAT, DETAIL.none);
const mo = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => smooth(g, MO, p, 1, MOT, DETAIL.plaster, r);
// saco cheio, costurado em cima, com o nome do freguês numa tira
const saco = (p: V3, k = 1, ry = 0, deitado = false, nome = true): Geo[] => {
  const g = [smooth(lathe([[0.001, 0], [0.25, 0.02], [0.3, 0.16], [0.3, 0.42], [0.26, 0.56], [0.13, 0.62], [0.001, 0.63]], 14), SA, [0, 0, 0], [1, 1, 0.8], SAT, DETAIL.cloth), pano(0.34, 0.09, 0.06, SA, [0, 0.64, 0], [0, 0, 0], SAT), ...[-1, 1].map((q) => pano(0.07, 0.12, 0.05, SA, [q * 0.17, 0.66, 0], [0, 0, q * -0.5], SAT)), ...(nome ? [chato(box(0.2, 0.1, 0.01, 0.002), "#ece4d0", [0.02, 0.3, 0.238], [0, 0, 0.06]), chato(box(0.13, 0.014, 0.01, 0.001), "#8a7a68", [0.02, 0.3, 0.246], [0, 0, 0.06])] : [])];
  g.forEach((q) => q.scale(k, k, k));
  return deitado ? mv(mv(g, 0, 0, 0, 0.24 * k, -PI / 2 + 0.08), p[0], p[2], ry, p[1]) : mv(g, p[0], p[2], ry, p[1]);
};
const lampada = (p: V3): Geo[] => [bronze(cyl(0.075, 0.09, 0.05, 12), [p[0], p[1] - 0.13, p[2]]), chato(cyl(0.062, 0.062, 0.18, 12), "#ffe6a8", [p[0], p[1], p[2]]), bronze(new THREE.ConeGeometry(0.1, 0.1, 12), [p[0], p[1] + 0.14, p[2]]), ...[0, 1, 2, 3].map((k) => bronze(cyl(0.008, 0.008, 0.2, 5), [p[0] + cos(k * 1.57 + 0.78) * 0.075, p[1], p[2] + sin(k * 1.57 + 0.78) * 0.075]))];
// roda dentada de madeira no plano XY: aro, raios em cruz e o dente de pau encaixado
export const dentada = (R: number, n: number, e = 0.22, raios = 4): Geo[] => [
  ...Array.from({ length: 16 }, (_, k) => { const a = ((k + 0.5) / 16) * 2 * PI; return mad((2 * PI * R) / 16 + 0.05, 0.3, e, [cos(a) * (R - 0.15), sin(a) * (R - 0.15), 0], [0, 0, a + PI / 2], k); }),
  ...Array.from({ length: raios }, (_, k) => mad(R * 2 - 0.4, 0.2, e * 0.7, [0, 0, 0], [0, 0, (k / raios) * PI], k + 3)),
  ...Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * PI; return pc(box(0.24, 0.12, e * 0.8, 0.02), "#a07c4e", [cos(a) * (R + 0.09), sin(a) * (R + 0.09), 0], { surf: SURF.madeira, top: "#d0b080", r: [0, 0, a] }); }),
  ferro(cyl(0.2, 0.2, e + 0.12, 14), [0, 0, 0], [PI / 2, 0, 0]),
];
// pedra de mó deitada, com os sulcos picados em gomos e o olho no meio
const pedraMo = (R: number, h: number): Geo[] => [mo(lathe([[0.16, 0], [R - 0.04, 0], [R, 0.05], [R, h - 0.05], [R - 0.05, h], [0.17, h - 0.03], [0.16, 0]], 34), [0, 0, 0]), ferro(new THREE.TorusGeometry(R, 0.035, 5, 36), [0, h * 0.55, 0], [PI / 2, 0, 0]),
  ...Array.from({ length: 24 }, (_, k) => { const g = Math.floor(k / 3), j = k % 3, a = (g / 8) * 2 * PI; return chato(box(R * (0.72 - j * 0.2), 0.012, 0.03, 0.002), "#6e6a64", [cos(a) * R * (0.56 + j * 0.08) + sin(a) * j * 0.17, h, sin(a) * R * (0.56 + j * 0.08) - cos(a) * j * 0.17], [0, -a, 0]); }),
  ferro(box(0.42, 0.05, 0.1, 0.01), [0, h - 0.03, 0]), ferro(cyl(0.05, 0.06, 0.3, 8), [0, h + 0.05, 0])];
const tigela = (p: V3, k = 1, c = "#a8623e", t = "#d08a5c") => smooth(lathe([[0.001, 0], [0.06, 0], [0.12, 0.07], [0.11, 0.07], [0.055, 0.02], [0.001, 0.02]], 14), c, p, k, t);
const letra = (w: number, h: number, p: V3, c = "#1e1a1a"): Geo => chato(box(w, h, 0.012, 0.002), c, p);

const DES: Record<ObraMoinho, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= a casa da roda
  // quatro degraus secos; o resto da escada continua por baixo da água
  "escada-dagua"(o, c, r) {
    c.luz(o.x, 1.2, o.z - 1.4, 5.6);
    const p: Geo[] = [];
    for (let i = 0; i < 4; i++) p.push(pedra(5.2, 0.12, 0.62, [0, 0.03 - i * 0.045, 0.1 + i * 0.6], [0, 0, 0], "#6e7068", "#9a9c90", i));
    for (const s of [-1, 1]) p.push(pedra(0.44, 1.5, 3.0, [s * 2.85, 0.6, 1.3], [0, 0, 0], "#6a6c66", "#a09c90", s + 4), smooth(ball(0.26), "#4f6a3c", [s * 2.6, 0.12, 0.7], [0.6, 0.5, 1.6], "#86a05a"));
    // a tábua com a data, pregada no degrau
    p.push(...mv([crua(0.7, 0.32, 0.05, [0, 0, 0]), ...[-0.2, -0.05, 0.12, 0.23].map((x) => letra(0.05, 0.12, [x, 0, 0.032], "#e8dcc0"))], -1.7, 0.12, 0.12, 0.4, -0.3), pau([-1.7, 0.18, 0.06], 0.4, 0.03, [0, 0, 0], NO, "#7a6248"));
    for (let k = 0; k < 7; k++) p.push(smooth(ball(0.05 + r() * 0.05), "#5a6a4a", [(r() - 0.5) * 4.4, 0.1, 0.1 + r() * 0.5], [1.6, 0.4, 1], "#8aa06a"));
    return p;
  },
  "corda-catador": () => [ferro(new THREE.TorusGeometry(0.1, 0.03, 6, 14), [0, 0.09, 0], [PI / 2, 0, 0]), corda([[0, 0.12, 0], [-0.4, 0.05, 0.5], [-1.0, 0.05, 1.1], [-1.5, 0.02, 2.0], [-1.7, -0.1, 3.0]], 0.035), ...[0, 1, 2].map((k) => corda(Array.from({ length: 13 }, (_, i): V3 => [0.5 + cos(i * 0.52) * (0.28 - k * 0.03), 0.05 + k * 0.055, -0.1 + sin(i * 0.52) * (0.28 - k * 0.03)]), 0.028))],
  // o que o catador já tinha separado pra levar
  achados: (_o, _c, r) => [pano(1.5, 0.03, 1.1, "#5a6a5e", [0, 0.03, 0], [0, 0.1, 0], "#7c8c7a"), bronze(lathe([[0.001, 0], [0.16, 0.01], [0.2, 0.2], [0.19, 0.2], [0.15, 0.03], [0.001, 0.03]], 16), [-0.4, 0.05, 0.1]), ...[0, 1, 2].map((k) => ferro(box(0.05, 0.03, 0.34, 0.01), [0.1 + k * 0.12, 0.07, (r() - 0.5) * 0.3], [0, 0.2 - k * 0.2, 0])), ...mv([mo(cyl(0.2, 0.2, 0.1, 18), [0, 0, 0])], 0.42, -0.3, 0, 0.1), tigela([0.1, 0.05, 0.32], 1.2, "#e0dccc", "#ffffff")],
  lamparina(o, c) {
    const fraca = o.v === "fraca";
    if (o.v === "poste") {
      // de pé, no meio da sala: braço de pau com a lamparina pendurada
      c.chama(o.x + 0.34, 1.52, o.z, 6, 0.42);
      return [mad(0.5, 0.1, 0.5, [0, 0.05, 0]), torno(cyl(0.05, 0.065, 1.9, 9), [0, 0.95, 0]), mad(0.46, 0.07, 0.07, [0.2, 1.84, 0]), ferro(cyl(0.008, 0.008, 0.14, 5), [0.34, 1.74, 0]), ...lampada([0.34, 1.52, 0])];
    }
    c.chama(o.x, 1.5, o.z - 0.22, fraca ? 3.2 : 5.2, fraca ? 0.3 : 0.44);
    return [mad(0.1, 0.1, 0.36, [0, 1.74, -0.34]), mad(0.08, 0.3, 0.07, [0, 1.6, -0.42], [0.5, 0, 0]), ferro(cyl(0.008, 0.008, 0.12, 5), [0, 1.67, -0.22]), ...lampada([0, 1.5, -0.22])];
  },
  // nove pares, e um lugar a mais
  "botas-fila": (_o, _c, r) => [mad(2.0, 0.06, 0.4, [0, 0.1, 0]), ...Array.from({ length: 5 }, (_, k) => [-1, 1].flatMap((s) => { const x = -0.8 + k * 0.4 + s * 0.075, a = (r() - 0.5) * 0.2; return [pc(cyl(0.055, 0.06, 0.26, 9), "#4a3628", [x, 0.27, -0.05], { surf: SURF.pano, top: "#7a6448" }), smooth(ball(0.07), "#4a3628", [x, 0.17, 0.05], [0.8, 0.7, 1.6], "#8a7860", DETAIL.none, [0, a, 0])]; })).flat()],
  "balcao-maquia": (_o, _c, r) => [mad(7.0, 0.12, 0.86, [0, 0.98, 0]), mad(6.8, 0.9, 0.1, [0, 0.5, 0.32]), ...Array.from({ length: 8 }, (_, k) => mad(0.1, 0.92, 0.16, [-3.4 + k * 0.97, 0.48, 0.34])), mad(6.6, 0.08, 0.6, [0, 0.42, -0.05]),
    // o caderno, parado no meio da linha; tinteiro seco; as moedas do troco
    ...mv([pc(box(0.62, 0.05, 0.44, 0.01), "#6a3a2a", [0, 0, 0], { tex: 0 }), ...[-1, 1].map((s) => pc(box(0.29, 0.05, 0.4, 0.01), "#d8ceb4", [s * 0.15, 0.03, 0], { tex: 0, top: "#f0e8d2", r: [0, 0, -s * 0.05] })), ...Array.from({ length: 11 }, (_, k) => chato(box(k === 10 ? 0.09 : 0.22, 0.004, 0.012, 0.001), "#3a302c", [k < 6 ? -0.15 : k === 10 ? 0.08 : 0.15, 0.064, -0.15 + (k % 6) * 0.056]))], -0.6, 0.02, 0.1, 1.07),
    ferro(cyl(0.05, 0.07, 0.1, 10), [0, 1.09, -0.12]), ...Array.from({ length: 6 }, () => bronze(cyl(0.035, 0.035, 0.012, 10), [1.6 + (r() - 0.5) * 0.4, 1.05, (r() - 0.5) * 0.3])), ...saco([2.7, 1.04, 0], 0.62, 0.2), farinha([0.9, 1.03, 0.05], [0.4, 0.05, 0.22])],
  "saco-nome": (o, _c, r) => Array.from({ length: Math.max(1, o.n ?? 1) }, (_, k) => saco([k === 2 ? 0.05 : k * 0.62 - 0.1, k === 2 ? 0.52 : 0, k === 2 ? 0.02 : (r() - 0.5) * 0.14], 0.96 + r() * 0.12, (r() - 0.5) * 0.5, k === 2)).flat(),
  // as medidas do império, da maior pra menor, penduradas
  medidas: () => [mad(2.6, 0.08, 0.24, [0, 1.3, -0.4]), ...[0.24, 0.19, 0.15, 0.115, 0.085].flatMap((R, k) => [smooth(lathe([[0.001, 0], [R, 0], [R, R * 1.5], [R * 0.9, R * 1.5], [R * 0.9, 0.03], [0.001, 0.03]], 18), "#7a5c3a", [-1 + k * 0.5, 1.34, -0.36], 1, "#c8a878", DETAIL.wood), ferro(new THREE.TorusGeometry(R, 0.012, 5, 20), [-1 + k * 0.5, 1.34 + R * 1.1, -0.36], [PI / 2, 0, 0])])],
  "banco-espera": () => [mad(2.2, 0.09, 0.42, [0, 0.46, 0]), ...[-0.85, 0.85].map((x) => mad(0.12, 0.44, 0.36, [x, 0.22, 0])), mad(1.7, 0.08, 0.06, [0, 0.2, 0])],
  // a roda dentada do eixo e a lanterna em pé que leva a força pros andares
  coroa(o, c) {
    const x = o.x, z = o.z;
    c.gira([...dentada(1.62, 30, 0.26), torno(cyl(0.17, 0.17, 2.7, 14), [0, 0, 0.1], [PI / 2, 0, 0]), ...[-0.9, 0.7].map((d) => ferro(new THREE.TorusGeometry(0.18, 0.03, 5, 18), [0, 0, d]))], [x, 1.86, z], "z", 0.5);
    c.gira([torno(cyl(0.13, 0.13, 3.1, 12), [0, 0, 0]), ...[-0.42, 0.42].map((y) => torno(cyl(0.5, 0.5, 0.12, 20), [0, y, 0])), ...Array.from({ length: 9 }, (_, k) => pau([cos((k / 9) * 2 * PI) * 0.41, 0, sin((k / 9) * 2 * PI) * 0.41], 0.8, 0.045, [0, 0, 0], "#a07c4e", "#d0b080"))], [x + 2.2, 1.86, z], "y", 1.6);
    c.luz(x, 1.6, z + 1.8, 4.2);
    const p: Geo[] = [];
    for (const d of [-1.05, 1.2]) p.push(mad(0.34, 1.7, 0.34, [0, 0.85, d]), mad(0.9, 0.24, 0.42, [0, 1.62, d]), ...[-1, 1].map((s) => mad(0.16, 1.7, 0.2, [s * 0.62, 0.75, d], [0, 0, s * 0.42])));
    // o eixo vem de fora, da roda d'água: calha e pingo
    p.push(mad(0.5, 0.3, 0.5, [2.2, 0.15, 0]), mad(5.6, 0.2, 0.2, [0.1, 0.1, 1.5]), mad(5.6, 0.2, 0.2, [0.1, 0.1, -1.4]), farinha([-1.8, 0.04, 1.0], [0.7, 0.07, 0.4]));
    return p;
  },
  // o cano por onde a roda sopra: água desce, ar vem junto
  "trompa-ar": () => [...[0, 1, 2].map((k) => smooth(cyl(0.3 + k * 0.03, 0.3 + k * 0.03, 0.8, 18), "#6a7068", [0, 0.4 + k * 0.7, -0.1], 1, "#a8aca0", DETAIL.metal)), ...[0.42, 1.1, 1.8].map((y) => ferro(new THREE.TorusGeometry(0.36, 0.04, 6, 20), [0, y, -0.1], [PI / 2, 0, 0])), smooth(lathe([[0.2, 0], [0.26, 0.2], [0.5, 0.42], [0.46, 0.42], [0.22, 0.2], [0.16, 0]], 20), "#8a7a4a", [0, 0.75, 0.15], 1, "#d8c078", DETAIL.metal, [PI / 2, 0, 0]),
    // tiras de pano na boca, sempre de pé: é assim que se sabe que ainda tem ar
    ...[-0.24, -0.08, 0.08, 0.24].map((x, k) => pano(0.07, 0.03, 0.62, k % 2 ? "#b8483a" : "#d8ccb0", [x, 0.86 + (k % 2) * 0.12, 0.86], [-0.12 - k * 0.06, x * 0.6, 0], k % 2 ? "#e07a62" : "#f4ecd8"))],
  // o que tentaram calçar na roda, partido
  calco: (_o, _c, r) => [0, 1, 2, 3, 4].map((k) => crua(0.8 + r() * 0.5, 0.16, 0.2, [(r() - 0.5) * 1.2, 0.08 + (k > 2 ? 0.14 : 0), (r() - 0.5) * 0.9], [0, r() * 3, 0])),
  "dentes-troca": (_o, _c, r) => [mad(0.9, 0.08, 0.6, [0, 0.05, 0]), ...[-1, 1].flatMap((s) => [mad(0.9, 0.4, 0.05, [0, 0.24, s * 0.28]), mad(0.05, 0.4, 0.6, [s * 0.43, 0.24, 0])]), ...Array.from({ length: 12 }, () => pc(box(0.24, 0.11, 0.17, 0.02), "#a07c4e", [(r() - 0.5) * 0.6, 0.36 + r() * 0.1, (r() - 0.5) * 0.36], { surf: SURF.madeira, top: "#d0b080", r: [r(), r() * 3, r()] }))],
  "carrinho-saco": (_o, _c) => [...[-1, 1].flatMap((s) => [mad(0.07, 0.07, 1.9, [s * 0.3, 0.42, 0.1], [0.16, 0, 0]), torno(new THREE.TorusGeometry(0.22, 0.05, 7, 18), [s * 0.42, 0.24, -0.62], [0, PI / 2, 0]), mad(0.05, 0.4, 0.05, [s * 0.42, 0.24, -0.62]), mad(0.07, 0.42, 0.07, [s * 0.3, 0.24, 0.6])]), ...[-0.5, -0.1, 0.3].map((z) => mad(0.62, 0.05, 0.1, [0, 0.47 - z * 0.15, z])), ...saco([0, 0.52, 0.42], 0.95, 0, true)],
  // tulha: caixão de tábua do tamanho de um quarto, vazio. Numa delas rasparam o fundo com colher
  tulha: (o, _c, r) => {
    const p: Geo[] = [];
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) p.push(mad(3.9, 0.34, 0.12, [0, 0.2 + k * 0.33, s * 1.42], [0, 0, 0], k + 1), mad(0.12, 0.34, 2.8, [s * 1.9, 0.2 + k * 0.33, 0], [0, 0, 0], k + 5)); for (const x of [-1.96, 0, 1.96]) p.push(mad(0.18, 1.62, 0.18, [x, 0.8, s * 1.5])); }
    p.push(mad(3.8, 0.06, 2.8, [0, 0.34, 0]), chato(box(3.7, 0.02, 2.7, 0.004), "#3a2c22", [0, 0.38, 0]));
    if (o.v === "raspada") { for (let k = 0; k < 30; k++) p.push(chato(box(0.3 + r() * 0.3, 0.012, 0.035, 0.002), "#8a6a48", [(r() - 0.5) * 3, 0.4, (r() - 0.5) * 2.1], [0, (r() - 0.5) * 0.9, 0])); p.push(ferro(cyl(0.014, 0.018, 0.26, 6), [0.7, 0.42, 0.6], [PI / 2, 0, 0.8]), ferro(ball(0.05), [0.8, 0.42, 0.72])); }
    else for (let k = 0; k < 5; k++) p.push(farinha([(r() - 0.5) * 2.6, 0.38, (r() - 0.5) * 1.8], [0.26 + r() * 0.3, 0.03, 0.16 + r() * 0.2]));
    // a bica, com a tábua corrediça erguida
    p.push(mad(0.56, 0.5, 0.1, [0, 0.62, 1.56]), mad(0.5, 0.05, 0.5, [0, 0.36, 1.72], [0.4, 0, 0]), ...[-0.08, 0.08].map((x) => letra(0.05, 0.16, [x, 1.2, 1.5], "#e8dcc0")));
    return p;
  },
  "rodo-grao": () => [pau([-0.2, 0.95, -0.38], 1.9, 0.028, [-0.18, 0, 0.1], "#7a5c3a", "#c8a878"), mad(0.7, 0.18, 0.05, [-0.3, 0.12, -0.2], [0.2, 0, 0.1]), pau([0.45, 0.95, -0.38], 1.8, 0.028, [-0.18, 0, -0.08], "#7a5c3a", "#c8a878"), mad(0.42, 0.42, 0.05, [0.52, 0.2, -0.2], [0.2, 0, -0.08])],
  "pilha-saco": (o, _c, r) => {
    const n = o.n ?? 3, p: Geo[] = [];
    for (let y = 0; y < n; y++) for (let k = 0; k < 4 - (y > 1 ? 1 : 0); k++) p.push(...saco([-1.05 + k * 0.66 + (y % 2) * 0.3 + (r() - 0.5) * 0.06, y * 0.4, 0.42 + (r() - 0.5) * 0.08], 1.0, (r() - 0.5) * 0.16, true, y === n - 1));
    return p;
  },
  // onde se fecha o saco: agulha, barbante e a lista de nomes
  "mesa-costura": (_o, _c, r) => [mad(2.2, 0.1, 1.0, [0, 0.8, 0]), ...[-0.95, 0.95].flatMap((x) => [-0.38, 0.38].map((z) => mad(0.11, 0.78, 0.11, [x, 0.39, z]))), ...saco([-0.5, 0.85, 0], 0.9, 0.3, true), smooth(cyl(0.09, 0.09, 0.16, 12), CV, [0.35, 0.93, 0.2], 1, "#ece0c0", DETAIL.cloth), ...Array.from({ length: 5 }, (_, k) => chato(box(0.24, 0.006, 0.09, 0.001), "#ece4d0", [0.55 + r() * 0.3, 0.86 + k * 0.004, -0.25 + r() * 0.3], [0, r() - 0.5, 0])), ferro(cyl(0.006, 0.01, 0.2, 5), [0.4, 0.87, -0.05], [PI / 2, 0, 0.7]), mad(0.42, 0.06, 0.42, [0.2, 0.44, 0.95]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.05, 0.42, 0.05, [0.2 + a * 0.16, 0.21, 0.95 + b * 0.16])))],
  // peneira de balanço, pendurada em quatro correias; `n`: 0 grossa, 2 fina
  peneirao(o, c, r) {
    const n = o.n ?? 0, p: Geo[] = [];
    for (const s of [-1, 1]) p.push(mad(0.16, 2.3, 0.16, [s * 1.55, 1.15, -0.5]), mad(0.16, 2.3, 0.16, [s * 1.55, 1.15, 0.7]), mad(0.14, 0.14, 1.4, [s * 1.55, 2.24, 0.1]));
    p.push(mad(3.3, 0.16, 0.16, [0, 2.3, 0.1]));
    const q: Geo[] = [torno(lathe([[1.08, -0.12], [1.14, -0.12], [1.14, 0.14], [1.08, 0.14], [1.08, -0.12]], 34), [0, 0, 0]), chato(cyl(1.08, 1.08, 0.015, 32), ["#8a7a62", "#a89a80", "#cfc4ac"][n], [0, -0.04, 0])], m = [7, 11, 17][n];
    for (let k = 0; k < m; k++) { const t = ((k + 0.5) / m - 0.5) * 2, L = Math.sqrt(1 - t * t) * 2.1; q.push(chato(box(L, 0.012, 0.014, 0.002), "#5a4a3a", [0, -0.028, t * 1.06]), chato(box(0.014, 0.012, L, 0.002), "#5a4a3a", [t * 1.06, -0.026, 0])); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) q.push(corda([[a * 0.78, 0.1, b * 0.72], [a * 1.4, 1.2, b * 0.62]], 0.02));
    c.gira(q, [o.x, 1.02, o.z + 0.1], "balanca", 2.2 + n * 0.5);
    p.push(farinha([0, 0.02, 0.1], [1.0 - n * 0.1, 0.1 + n * 0.09, 0.8])); void r;
    return p;
  },
  "monte-farinha": (o, _c, r) => [farinha([0, 0, 0], [0.8 * (o.n ?? 1), 0.42 * (o.n ?? 1), 0.6 * (o.n ?? 1)]), farinha([0.5, 0, 0.3], [0.5 * (o.n ?? 1), 0.2, 0.36]), farinha([-0.55, 0, 0.18], [0.44, 0.16, 0.4]), mad(0.34, 0.04, 0.44, [0.24, 0.4 * (o.n ?? 1), 0.1], [0.5, 0.6 + r(), 0]), pau([0.42, 0.72 * (o.n ?? 1), -0.18], 0.9, 0.024, [-0.9, 0.6, 0.2], "#7a5c3a", "#c8a878")],
  // separados por tamanho, em cima de um banco
  botoes: (_o, _c, r) => [mad(1.3, 0.07, 0.4, [0, 0.4, 0]), ...[-0.55, 0.55].map((x) => mad(0.08, 0.38, 0.34, [x, 0.19, 0])), ...Array.from({ length: 21 }, (_, k) => { const R = 0.016 + (k % 7) * 0.005; return pc(cyl(R, R, 0.014, 9), ["#d8ccb0", "#8a94a2", "#c8a04a", "#7a4a34"][Math.floor(r() * 4)], [-0.45 + (k % 7) * 0.14, 0.445, -0.1 + Math.floor(k / 7) * 0.1], { tex: 0 }); }), bronze(box(0.09, 0.02, 0.07, 0.01), [0.5, 0.45, 0.02])],

  // ================================================================= as mós
  "marca-direita": () => [chato(new THREE.TorusGeometry(0.42, 0.035, 5, 26, 4.6), "#e8dcc0", [0, 1.25, -0.44], [0, 0, 0.5]), chato(new THREE.ConeGeometry(0.11, 0.2, 3), "#e8dcc0", [0.37, 1.5, -0.44], [0, 0, 2.6]), crua(1.3, 0.09, 0.03, [0.02, 1.24, -0.42], [0, 0, 0.7])],
  "casal-mo"(o, c, r) {
    const p: Geo[] = [mad(2.9, 0.3, 2.9, [0, 0.15, 0], [0, 0, 0], o.n), mo(cyl(1.22, 1.24, 0.24, 34), [0, 0.42, 0])];
    // o tambor de aduelas, aberto na frente pra se ver a pedra andar
    for (let k = 0; k < 17; k++) { const a = -PI * 0.5 - 1.95 + (k / 16) * 3.9; p.push(mad(0.31, 0.62, 0.05, [cos(a) * 1.36, 0.6, sin(a) * 1.36], [0, -a + PI / 2, 0], k)); }
    c.gira(pedraMo(1.13, 0.34), [o.x, 0.56, o.z], "y", 0.75 + r() * 0.12);
    // moega em cima de quatro pés, com a calha que treme
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.push(mad(0.1, 1.5, 0.1, [a * 0.98, 1.0, b * 0.72 - 0.35]));
    p.push(mad(2.1, 0.09, 0.09, [0, 1.7, 0.37]), mad(2.1, 0.09, 0.09, [0, 1.7, -1.07]), ...mv([smooth(new THREE.CylinderGeometry(0.86, 0.2, 0.7, 4, 1, true).rotateY(PI / 4), MA, [0, 0, 0], 1, MF, DETAIL.wood), chato(cyl(0.2, 0.2, 0.02, 4), "#2a201a", [0, -0.3, 0], [0, PI / 4, 0]), farinha([0, -0.12, 0], [0.34, 0.1, 0.34])], 0, -0.35, 0, 1.92), mad(0.26, 0.06, 0.62, [0, 1.42, -0.18], [0.22, 0, 0]));
    // a bica da farinha, seca: rodando pra esquerda nada sai
    p.push(mad(0.36, 0.06, 0.5, [0.7, 0.36, 1.5], [0.5, 0, 0]), ...[-1, 1].map((s) => mad(0.04, 0.14, 0.5, [0.7 + s * 0.17, 0.42, 1.5], [0.5, 0, 0])));
    if ((o.n ?? 0) % 3 === 0) p.push(...saco([-1.05, 0.3, 1.2], 0.72, 0.4));
    return p;
  },
  "base-vazia": (_o, _c, r) => [mad(2.9, 0.06, 2.9, [0, 0.03, 0]), chato(cyl(1.2, 1.2, 0.012, 34), "#3c3026", [0, 0.066, 0]), ferro(cyl(0.05, 0.06, 0.16, 8), [0, 0.12, 0], [0.5, 0, 0]), ...[-0.32, 0.32].map((x) => chato(box(0.2, 0.012, 5.2, 0.004), "#b0a48c", [0.3 + x * 1.6, 0.064, 3.0])), ...[0, 1, 2, 3].map((k) => mad(0.5, 0.06, 0.24, [(r() - 0.5) * 2.4, 0.09, (r() - 0.5) * 2], [0, r() * 3, 0.1], k))],
  // picão de afiar a pedra: gasto dos dois lados
  picao: () => [mo(cyl(0.7, 0.7, 0.22, 26), [0.2, 0.36, -0.22], [1.25, 0, 0.1]), pau([-0.6, 0.12, 0.3], 0.8, 0.03, [PI / 2, 0, 0.7], "#7a5c3a", "#c8a878"), ferro(new THREE.ConeGeometry(0.06, 0.34, 4), [-0.88, 0.14, 0.06], [PI / 2, 0, 0.7])],
  "mesa-nove": (_o, _c, r) => [mad(6.0, 0.12, 1.7, [0, 0.8, 0]), ...[-2.6, 0, 2.6].flatMap((x) => [mad(0.16, 0.78, 1.3, [x, 0.39, 0])]), ...[-1, 1].flatMap((s) => [mad(5.6, 0.08, 0.34, [0, 0.44, s * 1.22]), ...[-2.2, 2.2].map((x) => mad(0.1, 0.42, 0.3, [x, 0.21, s * 1.22]))]),
    ...Array.from({ length: 9 }, (_, k) => { const x = k < 5 ? -2.3 + k * 1.15 : -1.75 + (k - 5) * 1.15, z = k < 5 ? 0.52 : -0.52; return [smooth(cyl(0.2, 0.15, 0.04, 16), "#8a94a0", [x, 0.88, z], 1, "#c8d0d8", DETAIL.metal), farinha([x, 0.9, z], [0.1, 0.02, 0.1]), ferro(box(0.03, 0.012, 0.22, 0.004), [x + 0.28, 0.87, z], [0, (r() - 0.5) * 0.1, 0])]; }).flat(),
    // a jarra com a flor de papel
    smooth(lathe([[0.001, 0], [0.1, 0], [0.13, 0.12], [0.07, 0.26], [0.09, 0.3], [0.001, 0.28]], 14), "#3a5a7a", [0, 0.86, 0], 1, "#7a9ab8"), pau([0.01, 1.28, 0], 0.34, 0.012, [0, 0, -0.05], "#5a7a4a", "#8aa86a"), ...Array.from({ length: 7 }, (_, k) => pano(0.13, 0.03, 0.08, "#d8543e", [cos(k * 0.9) * 0.08, 1.46, sin(k * 0.9) * 0.08], [0, -k * 0.9, 0.5], "#f49a80")), chato(ball(0.04), "#f0d070", [0, 1.48, 0])],
  "cama-moleiro": (_o, _c, r) => { const c = ["#7a6a58", "#5e6e6a", "#8a6a50", "#6a6478"][Math.floor(r() * 4)]; return [mad(1.1, 0.12, 2.0, [0, 0.32, 0.2]), ...[-1, 1].flatMap((s) => [mad(0.1, 0.5, 0.1, [s * 0.5, 0.25, -0.76]), mad(0.1, 0.4, 0.1, [s * 0.5, 0.2, 1.16])]), mad(1.1, 0.4, 0.08, [0, 0.56, -0.8]), pano(1.0, 0.16, 1.9, "#c8c0a8", [0, 0.44, 0.2], [0, 0, 0], "#e8e2d0"), pano(1.06, 0.1, 1.3, c, [0, 0.52, 0.5], [0, 0, 0], AVT), pano(0.62, 0.13, 0.34, "#d8d2c0", [0, 0.57, -0.52], [0.1, 0, 0], "#f4f0e4")]; },
  // o rol: nove riscos de nome, e nenhum cortado
  "rol-nove": (_o, _c, r) => [pc(box(1.5, 1.3, 0.05, 0.01), "#a89c84", [0, 1.2, -0.46], { surf: SURF.madeira, top: "#d0c4a8" }), ...Array.from({ length: 9 }, (_, k) => { const w = 0.34 + r() * 0.36; return Array.from({ length: Math.round(w / 0.085) }, (_, j) => letra(0.055, 0.03 + r() * 0.05, [-0.6 + j * 0.085, 1.72 - k * 0.125, -0.428])); }).flat()],
  "varal-avental": (_o, _c, r) => [...[-1.9, 1.9].map((x) => mad(0.1, 1.9, 0.1, [x, 0.95, 0])), corda(Array.from({ length: 9 }, (_, k): V3 => [-1.9 + k * 0.475, 1.8 - sin((k / 8) * PI) * 0.12, 0]), 0.014), ...[-1.3, -0.5, 0.35, 1.2].map((x, k) => pano(0.52, 0.78, 0.03, [AV, "#b0a88e", "#9a8f7c", AV][k], [x, 1.32, 0], [0.03, 0, (r() - 0.5) * 0.06], AVT))],
  "forno-pao"(o, c) {
    const aceso = !!o.n, p: Geo[] = [pc(box(2.0, 0.8, 1.9, 0.05), "#8a7a68", [0, 0.4, 0], { surf: SURF.cantaria, top: "#c4b8a4" }), smooth(new THREE.SphereGeometry(1.0, 20, 12, 0, 6.29, 0, 1.6), "#a8866a", [0, 0.78, -0.05], [1, 0.86, 0.94], "#dcc8ac", DETAIL.plaster), pc(cyl(0.2, 0.26, 1.1, 10), "#8a7a68", [0, 2.0, -0.5], { surf: SURF.pedra, top: "#c4b8a4" }),
      chato(new THREE.CircleGeometry(0.36, 18, 0, PI), aceso ? "#ff9a3a" : "#1a1412", [0, 0.82, 0.92]), ...Array.from({ length: 7 }, (_, k) => { const a = (k / 6) * PI; return pc(box(0.2, 0.17, 0.2, 0.02), "#7a6a5a", [cos(a) * 0.46, 0.82 + sin(a) * 0.46, 0.9], { surf: SURF.pedra, r: [0, 0, a], top: "#b8aa96" }); }), pc(box(1.1, 0.1, 0.4, 0.02), "#7a6a5a", [0, 0.8, 1.06], { surf: SURF.pedra, top: "#c4b8a4" })];
    if (aceso) c.chama(o.x, 0.98, o.z + 0.8, 5, 0.5);
    // pão que ninguém comeu
    p.push(...[-0.3, 0.05, 0.36].map((x) => smooth(ball(0.14), "#7a7064", [x, 0.9, 1.1], [1.1, 0.6, 0.8], "#a89c88")));
    return p;
  },
  masseira: () => [...[-1, 1].flatMap((s) => [mad(2.0, 0.5, 0.08, [0, 0.72, s * 0.36], [s * 0.35, 0, 0]), mad(0.08, 0.5, 0.7, [s * 0.98, 0.72, 0]), ...[-1, 1].map((q) => mad(0.1, 0.56, 0.1, [s * 0.8, 0.26, q * 0.3], [q * -0.2, 0, 0]))]), mad(1.9, 0.08, 0.5, [0, 0.5, 0]), farinha([-0.3, 0.72, 0], [0.62, 0.3, 0.32]), farinha([0.42, 0.74, 0.04], [0.5, 0.24, 0.3]), farinha([0.1, 0.62, 0.42], [0.2, 0.32, 0.12]), farinha([0.12, 0.2, 0.5], [0.14, 0.2, 0.1])],
  "pote-fermento": () => [smooth(lathe([[0.001, 0], [0.3, 0.02], [0.44, 0.34], [0.36, 0.7], [0.3, 0.74], [0.001, 0.7]], 20), "#9a5a3a", [0, 0, 0], 1, "#cf9068", DETAIL.plaster), farinha([0, 0.74, 0], [0.34, 0.16, 0.34]), farinha([0.3, 0.6, 0.12], [0.14, 0.22, 0.12]), torno(cyl(0.36, 0.36, 0.05, 20), [0.06, 0.92, 0], [0.12, 0, -0.2]), letra(0.4, 0.13, [0, 0.36, 0.44], "#e8dcc0"), ...[-0.12, -0.04, 0.05, 0.12].map((x) => letra(0.04, 0.08, [x, 0.36, 0.45]))],
  "pas-forno": () => [-0.5, 0, 0.45].flatMap((x, k) => [pau([x, 1.05, -0.4 + k * 0.02], 2.0, 0.026, [-0.12, 0, 0.05 - k * 0.05], "#7a5c3a", "#c8a878"), mad(0.38, 0.5, 0.04, [x - 0.05, 2.1, -0.5], [-0.12, 0, 0.05])]),
  // o risco que a pedra faz, indo e voltando
  "rastro-pedra": (_o, _c, r) => Array.from({ length: 5 }, (_, k) => { const R = 2.2 + k * 0.5, a0 = r() * 6; return Array.from({ length: 9 }, (_, j) => { const a = a0 + j * 0.17; return chato(box(R * 0.18, 0.01, 0.16, 0.002), "#a89c88", [cos(a) * R, 0.012, sin(a) * R * 1.25], [0, -a + PI / 2, 0]); }); }).flat(),

  // ================================================================= a levada
  "nao-abram": () => [..."NAOABRAM"].flatMap((ch, k) => {
    const T: Record<string, [number, number, number, number, number][]> = { N: [[-0.13, 0, 0.05, 0.4, 0], [0.13, 0, 0.05, 0.4, 0], [0, 0, 0.05, 0.44, 0.58]], A: [[-0.07, 0, 0.05, 0.42, -0.34], [0.07, 0, 0.05, 0.42, 0.34], [0, -0.06, 0.16, 0.045, 0]], O: [[-0.12, 0, 0.05, 0.34, 0], [0.12, 0, 0.05, 0.34, 0], [0, 0.18, 0.2, 0.05, 0], [0, -0.18, 0.2, 0.05, 0]], B: [[-0.1, 0, 0.05, 0.4, 0], [0.02, 0.18, 0.2, 0.05, 0], [0.02, 0, 0.2, 0.05, 0], [0.02, -0.18, 0.2, 0.05, 0], [0.12, 0.09, 0.05, 0.16, 0], [0.12, -0.09, 0.05, 0.16, 0]], R: [[-0.1, 0, 0.05, 0.4, 0], [0.02, 0.18, 0.2, 0.05, 0], [0.02, 0, 0.2, 0.05, 0], [0.12, 0.09, 0.05, 0.16, 0], [0.06, -0.11, 0.05, 0.24, 0.45]], M: [[-0.16, 0, 0.05, 0.4, 0], [0.16, 0, 0.05, 0.4, 0], [-0.07, 0.05, 0.05, 0.3, 0.5], [0.07, 0.05, 0.05, 0.3, -0.5]] };
    const x = k < 3 ? -2.3 + k * 0.5 : -0.4 + (k - 3) * 0.55;
    return [...T[ch].map(([a, b, w, h, g]) => chato(box(w, h, 0.02, 0.003), "#14100e", [x + a, 1.35 + b, -0.23], [0, 0, g])), ...(k === 1 ? [chato(box(0.2, 0.045, 0.02, 0.003), "#14100e", [x, 1.64, -0.23], [0, 0, 0.15])] : [])];
  }),
  // costela de pedra que segura a galeria: dois pés e o começo da volta (de cima, o arco inteiro tapava quem passa)
  "arco-levada": () => [-1, 1].flatMap((s) => [pedra(0.5, 1.7, 0.7, [s * 2.45, 0.85, 0], [0, 0, 0], "#5e665e", "#98a094", s + 3), pedra(0.6, 0.5, 0.74, [s * 2.3, 1.9, 0], [0, 0, s * 0.35], "#5e665e", "#98a094", s + 6), chato(box(0.53, 0.3, 0.73, 0.03), "#3c4c38", [s * 2.45, 0.16, 0])]),
  "calha-farelo": () => [mad(0.9, 0.08, 1.9, [0, 1.6, 0.1], [0.5, 0, 0]), ...[-1, 1].map((s) => mad(0.07, 0.3, 1.9, [s * 0.44, 1.7, 0.1], [0.5, 0, 0])), ...[-1, 1].map((s) => mad(0.1, 1.2, 0.1, [s * 0.4, 0.6, 0.7])), farinha([0, 1.5, 0.4], [0.34, 0.08, 0.6])],
  // a gamela dele: do tamanho de um palmo, no meio de uma marca de mordida
  comedouro: (_o, _c, r) => [mad(0.5, 0.1, 0.3, [0, 0.14, 0]), ...[-1, 1].map((s) => mad(0.5, 0.14, 0.04, [0, 0.2, s * 0.14])), ...Array.from({ length: 7 }, () => crua(0.5 + r() * 0.5, 0.1, 0.14, [(r() - 0.5) * 2, 0.12, (r() - 0.5) * 1.4], [0, r() * 3, r() * 0.3]))],
  "ossada-peixe": (_o, _c, r) => [...cranio([0.9, 0.05, 0.3], 0.8, 0.9), ...Array.from({ length: 9 }, (_, k) => smooth(cyl(0.014, 0.02, 0.5 - abs(k - 3) * 0.06, 5), "#cfc3a4", [-0.7 + k * 0.17, 0.12, 0], 1, "#ece2c8", DETAIL.none, [1.2, 0, (r() - 0.5) * 0.2])), smooth(cyl(0.025, 0.03, 1.7, 6), "#cfc3a4", [0, 0.12, 0], 1, "#ece2c8", DETAIL.none, [0, 0, PI / 2])],
  "pilar-levada": () => [pc(box(0.72, 2.3, 0.72, 0.05), "#6c746c", [0, 1.15, 0], { surf: SURF.cantaria, top: "#a8aea2" }), pc(box(1.0, 0.24, 1.0, 0.06), "#727a70", [0, 2.32, 0], { surf: SURF.cantaria, top: "#b4baac" }), pc(box(0.96, 0.24, 0.96, 0.05), "#5e665e", [0, 0.12, 0], { surf: SURF.cantaria, top: "#8a927e" }), chato(box(0.75, 0.42, 0.75, 0.05), "#3c4c38", [0, 0.34, 0])],
  // portas de casa em pé, na ordem das ruas, cada uma com a etiqueta de quem morava
  "fila-portas": (_o, _c, r) => ["#5a7a6a", "#8a4a3a", "#4a5a7a", "#a88a4a", "#6a5a48", "#7a5a6a"].flatMap((cor, k) => mv([pc(box(0.86, 1.8, 0.09, 0.02), cor, [0, 0.9, 0], { surf: SURF.madeira, top: "#d8d0bc" }), ...[0.35, 1.4].map((y) => pc(box(0.74, 0.12, 0.05, 0.01), cor, [0, y, 0.06], { surf: SURF.madeira, top: "#d8d0bc" })), bronze(ball(0.045), [0.32, 0.9, 0.09]), chato(box(0.26, 0.13, 0.012, 0.002), "#ece4d0", [0, 1.15, 0.06]), ...[-0.06, 0.03].map((x) => letra(0.05, 0.05, [x, 1.15, 0.07])),
    // a do Ramiro: riscos de altura no batente
    ...(k === 2 ? Array.from({ length: 6 }, (_, j) => chato(box(0.12, 0.018, 0.01, 0.001), "#e8dcc0", [-0.34, 0.5 + j * 0.15, 0.052])) : [])], -2.4 + k * 0.94, (r() - 0.5) * 0.08, (r() - 0.5) * 0.1, 0, -0.14)),
  // cinco cadeiras em roda e a tuba areada
  "coisas-coreto": () => [...[0, 1, 2, 3, 4].flatMap((k) => { const a = PI * 0.05 + (k / 4) * PI * 0.9; return mv([crua(0.44, 0.06, 0.42, [0, 0.46, 0]), crua(0.44, 0.5, 0.05, [0, 0.76, 0.19]), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => crua(0.05, 0.45, 0.05, [s * 0.18, 0.22, q * 0.17])))], -cos(a) * 1.7, sin(a) * 1.3, -(a - PI / 2)); }),
    smooth(lathe([[0.05, 0], [0.06, 0.5], [0.12, 0.78], [0.34, 1.0], [0.31, 1.0], [0.09, 0.76], [0.03, 0.5]], 22), "#c8983a", [0, 0.24, 0.1], 1, "#ffe09a", DETAIL.metal, [-0.14, 0, 0.12]), ...[0, 1].map((k) => smooth(new THREE.TorusGeometry(0.24 - k * 0.07, 0.045, 8, 22), "#c8983a", [0.12, 0.42 + k * 0.1, 0.12], [1, 1.35, 1], "#ffe09a", DETAIL.metal)), ...[0, 1, 2].map((k) => smooth(cyl(0.035, 0.035, 0.3, 8), "#c8983a", [0.02 + k * 0.09, 0.56, 0.24], 1, "#ffe09a", DETAIL.metal))],
  // as que a Cândida achou de corda partida
  "canoas-vazias": (_o, _c) => [0, 1, 2].flatMap((k) => mv([smooth(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, PI / 2, PI / 2), "#5a4636", [0, 0.52, 0], [0.42, 0.5, 1.6], "#8a745a", DETAIL.wood), chato(new THREE.CircleGeometry(1, 26).rotateX(-PI / 2).scale(0.38, 1, 1.52), "#1c1612", [0, 0.5, 0]), ...[-0.6, 0.6].map((z) => crua(0.74, 0.05, 0.14, [0, 0.53, z])), corda([[0, 0.5, 1.5], [0.1, 0.3, 1.8], [0.2, 0.05, 1.9]], 0.018)], -1.9 + k * 1.5, 0.3, 0.08 - k * 0.1)),
  "sino-vila": () => [crua(1.2, 0.12, 1.0, [0, 0.06, 0]), smooth(lathe([[0.52, 0], [0.48, 0.08], [0.34, 0.44], [0.26, 0.66], [0.001, 0.76]], 24), "#6a5a3a", [0, 0.12, 0], 1, "#c8b070", DETAIL.metal), ferro(new THREE.TorusGeometry(0.1, 0.03, 6, 14), [0, 0.95, 0]), chato(box(0.3, 0.14, 0.012, 0.002), "#ece4d0", [0, 0.3, 0.52], [-0.2, 0, 0])],
  // a comporta de dentro: porta de tábua em trilho de pedra, corrente nos dois lados e o sarilho com a manivela
  sarilho(o, c) {
    c.luz(o.x, 1.4, o.z + 2.4, 6.2);
    const p: Geo[] = [];
    for (const s of [-1, 1]) p.push(pedra(1.1, 3.0, 1.5, [s * 3.3, 1.5, -0.4], [0, 0, 0], "#66706a", "#a8b0a4", s + 3), pedra(1.3, 0.26, 1.7, [s * 3.3, 3.1, -0.4], [0, 0, 0], "#727c74", "#b8c0b2", s + 6));
    for (let k = 0; k < 7; k++) p.push(crua(0.8, 2.3, 0.2, [-2.4 + k * 0.8, 1.15, -0.5 + (k % 2) * 0.03]));
    for (const y of [0.5, 1.7]) p.push(ferro(box(5.5, 0.18, 0.08, 0.02), [0, y, -0.34]));
    for (let k = 0; k < 14; k++) p.push(ferro(ball(0.05), [-2.5 + (k % 7) * 0.83, k < 7 ? 0.5 : 1.7, -0.29]));
    // água que ainda vaza pelas frestas
    for (let k = 0; k < 6; k++) p.push(chato(box(0.05, 1.3 - (k % 3) * 0.3, 0.02, 0.004), "#8ac0b8", [-2.0 + k * 0.8, 0.6, -0.32 + (k % 2) * 0.02]));
    // tambor de madeira com a corrente enrolada
    p.push(torno(cyl(0.34, 0.34, 5.4, 20), [0, 2.75, 0.2], [0, 0, PI / 2]), ...[-1.9, 1.9].flatMap((x) => [...Array.from({ length: 5 }, (_, k) => ferro(new THREE.TorusGeometry(0.38, 0.05, 6, 18), [x + (k - 2) * 0.11, 2.75, 0.2], [0, PI / 2, 0])), ...Array.from({ length: 7 }, (_, k) => ferro(new THREE.TorusGeometry(0.075, 0.025, 5, 10), [x, 2.3 - k * 0.12, -0.18], [0, k % 2 ? PI / 2 : 0, 0]))]));
    // a manivela: ferro claro onde a mão pega
    p.push(...[-1, 1].flatMap((s) => [ferro(cyl(0.07, 0.07, 0.8, 8), [s * 3.1, 2.75, 0.5], [0, 0, PI / 2]), ...mv([ferro(box(0.12, 1.0, 0.1, 0.02), [0, -0.45, 0]), smooth(cyl(0.055, 0.055, 0.5, 10), "#c8ccd0", [s * 0.24, -0.92, 0], 1, "#ffffff", DETAIL.metal, [0, 0, PI / 2])], s * 3.5, 0.62, 0, 2.75, s * 0.5)]));
    p.push(pedra(6.6, 0.24, 0.8, [0, 0.12, 1.15], [0, 0, 0], "#66706a", "#a8b0a4", 9));
    return p;
  },
  "riscos-fechei": (_o, _c, r) => [...[-0.5, -0.32, -0.14, 0.04, 0.22, 0.4].flatMap((x, k) => [letra(0.03, 0.24, [x, 1.5, -0.44], "#d8d0bc"), ...(k !== 4 ? [letra(0.1, 0.03, [x + 0.05, 1.6, -0.44], "#d8d0bc")] : []), ...(k % 2 ? [letra(0.1, 0.03, [x + 0.05, 1.5, -0.44], "#d8d0bc")] : [])]), ...[-0.2, 0, 0.16].map((x) => letra(0.05, 0.15, [x, 1.18, -0.44], "#d8d0bc")), ...Array.from({ length: 6 }, () => chato(box(0.5, 0.05, 0.012, 0.002), "#f4f0e4", [(r() - 0.5) * 0.4, 0.86 + r() * 0.1, -0.44], [0, 0, (r() - 0.5) * 0.3])), chato(cyl(0.02, 0.02, 0.1, 7), "#ffffff", [0.4, 0.04, -0.1], [PI / 2, 0, 0.5])],
  "cama-damasia": () => [mad(1.4, 0.14, 2.2, [0, 0.36, 0.2]), ...[-1, 1].flatMap((s) => [torno(cyl(0.07, 0.08, 1.1, 10), [s * 0.66, 0.55, -0.84]), torno(cyl(0.07, 0.08, 0.7, 10), [s * 0.66, 0.35, 1.24])]), mad(1.3, 0.56, 0.09, [0, 0.72, -0.86]), pano(1.3, 0.18, 2.1, "#d0c8b2", [0, 0.5, 0.2], [0, 0, 0], "#f0eadc"), pano(1.36, 0.12, 1.4, "#5a6e78", [0, 0.6, 0.55], [0, 0, 0], "#93a8ae"), ...[-0.32, 0.32].map((x) => pano(0.54, 0.16, 0.34, "#e0dac8", [x, 0.64, -0.56], [0.1, 0, 0], "#fbf8ee")),
    // o avental dele, dobrado em quatro
    pano(0.36, 0.05, 0.3, "#8a6a48", [0.32, 0.75, -0.55], [0.08, 0.06, 0], "#c49a70"), pano(0.3, 0.02, 0.05, "#5a4030", [0.32, 0.785, -0.5], [0, 0.06, 0], "#8a6a50")],
  // desenho a carvão de um homem de barba, feito de memória
  "retrato-moleiro": () => [mad(0.9, 1.1, 0.06, [0, 1.35, -0.45]), chato(box(0.74, 0.94, 0.02, 0.004), "#e4dcc6", [0, 1.35, -0.41]), chato(new THREE.TorusGeometry(0.17, 0.014, 5, 22), "#2a2422", [0, 1.45, -0.395], [0, 0, 0]), ...[-0.06, 0.06].map((x) => chato(ball(0.018), "#2a2422", [x, 1.49, -0.392])), ...Array.from({ length: 9 }, (_, k) => chato(box(0.012, 0.16 - abs(k - 4) * 0.02, 0.01, 0.001), "#3a322e", [-0.14 + k * 0.035, 1.27, -0.392], [0, 0, (k - 4) * 0.06])), lisa(ball(0.02), [0, 1.93, -0.42])],
};
export const doMoinho = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraMoinho]?.(o, c, r, i) ?? null;
