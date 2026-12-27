import * as THREE from "three";
import type { Obra, ObraSerraria } from "../sim/data/mina";
import { bronze, chato, ferro, pano, pedra } from "./cripta";
import { DETAIL } from "./detail";
import { tora } from "./breu-marcos";
import { mv, pau, viga } from "./estrada-marcos";
import { tube } from "./flora";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas da Serraria Velha. A planta e o motivo de cada uma estão em sim/data/serraria.ts.
// Três madeiras: a velha e escura da casa, a clara do corte de hoje (a serra nunca parou) e a avermelhada do Pinheiro-Mãe, que ainda sangra
// âmbar. Aço sempre limpo: é a única coisa aqui que não envelheceu.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const VE = "#4e3a2a", VT = "#7a5c42", CL = "#a87c4a", CLT = "#d0a468", MA = "#70402a", MAT = "#a4633e", SE = "#ac8048", SET = "#d6ac6c", AC = "#a8b4c2", ACT = "#eef4fa", BR = "#1c1512", BRT = "#4a382c";
const velha = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, VE, VT, s);
const nova = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, CL, CLT, s);
const mae = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, MA, MAT, s);
const po = (p: V3, s: V3) => smooth(ball(1), SE, p, s, SET, DETAIL.none);
const aco = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => pc(g, AC, p, { tex: 0, top: ACT, vary: 0.02, r });
const luzinha = (p: V3): Geo[] => [ferro(cyl(0.09, 0.11, 0.05, 10), [p[0], p[1] - 0.15, p[2]]), chato(cyl(0.07, 0.075, 0.2, 10), "#ffc25a", [p[0], p[1] - 0.02, p[2]]), ferro(new THREE.ConeGeometry(0.13, 0.12, 10), [p[0], p[1] + 0.14, p[2]]), ...[0, 1, 2, 3].map((k) => ferro(cyl(0.009, 0.009, 0.24, 5), [p[0] + cos(k * 1.57 + 0.78) * 0.085, p[1] - 0.02, p[2] + sin(k * 1.57 + 0.78) * 0.085]))];
// lâmina de serra com os dentes virados pra -y, ao longo de x
const serra = (L: number, h: number, dentes: number): Geo[] => [aco(box(L, h, 0.025, 0.004), [0, 0, 0]), ...Array.from({ length: dentes }, (_, i) => aco(new THREE.ConeGeometry((L / dentes) * 0.52, h * 0.5, 4), [-L / 2 + ((i + 0.5) / dentes) * L, -h * 0.68, 0], [PI, PI / 4, 0]))];
// caixão de seis lados deitado ao longo de z; `cor` e `tampa`
const caixao = (c: string, t: string, tampa = true, k = 1): Geo[] => {
  const pts: [number, number][] = [[-0.2, -0.96], [0.2, -0.96], [0.36, -0.46], [0.25, 0.96], [-0.25, 0.96], [-0.36, -0.46]], q: Geo[] = [];
  pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % 6], L = Math.hypot(a - x, b - z); q.push(viga(L + 0.04, 0.36, 0.045, [((a + x) / 2) * k, 0.2, ((b + z) / 2) * k], [0, -Math.atan2(b - z, a - x), 0], c, t, i + 1)); });
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x * 1.07 * k, -z * 1.03 * k)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }).rotateX(-PI / 2);
  q.push(pc(g, tampa ? c : BR, [0, tampa ? 0.38 : 0.05, 0], { surf: SURF.madeira, top: tampa ? t : BRT }));
  return q;
};
const soTampa = (c = CL, t = CLT, k = 0.94): Geo[] => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.2, -0.96], [0.2, -0.96], [0.36, -0.46], [0.25, 0.96], [-0.25, 0.96], [-0.36, -0.46]].map(([x, z]) => new THREE.Vector2(x * k, -z * k))), { depth: 0.045, bevelEnabled: false }).rotateX(-PI / 2); return [pc(g, c, [0, 0, 0], { surf: SURF.madeira, top: t })]; };
const risco = (w: number, h: number, p: V3, c = "#ece2cc"): Geo => chato(box(w, h, 0.012, 0.002), c, p);
const raiz = (pts: V3[], r0: number): Geo => tube(pts, pts.map((_, i) => r0 * (1 - (i / pts.length) * 0.8)), MA, MAT, 7);
const boiCanga = (cor = VE, t = VT): Geo[] => [smooth(cyl(0.085, 0.085, 1.25, 10), cor, [0, 0, 0], 1, t, DETAIL.wood, [0, 0, PI / 2]), ...[-1, 1].flatMap((s) => [smooth(ball(0.11), cor, [s * 0.36, 0.03, 0], [1.5, 0.9, 1], t, DETAIL.wood), smooth(new THREE.TorusGeometry(0.17, 0.025, 6, 16, PI), cor, [s * 0.36, -0.05, 0], [1, 1.5, 1], t, DETAIL.wood, [PI, 0, 0])]), ferro(new THREE.TorusGeometry(0.06, 0.018, 6, 12), [0, -0.11, 0.02])];

const DES: Record<ObraSerraria, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= o galpão
  // rampa de serragem que desce da bica; a luz de fora entra por ela
  bica(o, c, r) {
    c.claro(o.x, o.z - 0.6, 3.4, 6), c.luz(o.x, 1.1, o.z - 0.6, 6);
    const p: Geo[] = [velha(0.3, 1.5, 0.3, [-2.6, 0.75, 0.2]), velha(0.3, 1.5, 0.3, [2.6, 0.75, 0.2]), velha(1.5, 0.08, 2.0, [0, 0.1, 1.0], [-0.12, 0, 0]), ...[-1, 1].map((s) => velha(0.1, 0.4, 2.0, [s * 0.8, 0.25, 1.0], [-0.12, 0, 0]))];
    p.push(po([0, 0.02, 0.7], [1.9, 0.3, 1.5]), po([-1.0, 0, -0.5], [0.8, 0.12, 0.7]), po([1.2, 0, -0.2], [0.9, 0.16, 0.6]));
    for (let k = 0; k < 9; k++) p.push(nova(0.16 + r() * 0.2, 0.03, 0.07, [(r() - 0.5) * 3.4, 0.06, -0.9 - r() * 0.8], [0, r() * 3, 0]));
    return p;
  },
  "monte-serragem": (o, _c, r) => { const k = o.n ?? 1; return [po([0, 0, 0], [0.95 * k, 0.62 * k, 0.8 * k]), po([0.6 * k, 0, 0.25 * k], [0.62 * k, 0.3 * k, 0.5 * k]), po([-0.6 * k, 0, 0.1 * k], [0.55 * k, 0.26 * k, 0.6 * k]), ...Array.from({ length: 6 }, () => nova(0.12 + r() * 0.12, 0.02, 0.06, [(r() - 0.5) * 2 * k, 0.05, 0.4 + r() * 0.6 * k], [0, r() * 3, 0.2]))]; },
  // a porta vista de dentro: a metade de baixo, com a escora, a trave e a cabeça dos pregos
  "porta-pregada"(_o, c, r) {
    void c;
    const p: Geo[] = [];
    for (let k = 0; k < 14; k++) p.push(velha(0.46, 1.0 + (k % 3) * 0.05, 0.1, [-3.0 + k * 0.46, 0.5, 0.1], [0, 0, (r() - 0.5) * 0.02], k));
    p.push(nova(6.2, 0.2, 0.08, [0, 0.34, -0.02], [0, 0, 0.015], 3), nova(5.8, 0.2, 0.08, [0.1, 0.78, -0.02], [0, 0, -0.03], 5), ...[-1.9, 0.2, 2.2].map((x, i) => nova(0.14, 1.3, 0.14, [x, 0.42, -0.55], [0.75, 0, (i - 1) * 0.08], i)));
    for (let k = 0; k < 44; k++) p.push(ferro(cyl(0.022, 0.022, 0.03, 6), [-2.9 + (k % 22) * 0.275, k > 21 ? 0.78 + (r() - 0.5) * 0.1 : 0.34 + (r() - 0.5) * 0.1, -0.075], [PI / 2, 0, 0]));
    return p;
  },
  // chão de quem trabalha: pó fino espalhado, lasca e casca de pinheiro. Pisa-se por cima
  "chao-serraria": (o, c, r) => {
    const n = o.n ?? 1;
    for (let k = 0; k < 3; k++) c.espalha(o.x + (r() - 0.5) * 3 * n, o.z + (r() - 0.5) * 1.6, (1.1 + r() * 0.9) * n, (0.6 + r() * 0.5) * n, "#c49a5e", 0.62, r() * 9);
    return Array.from({ length: Math.round(18 * n) }, (_, k) => viga(0.08 + r() * 0.2, 0.014, 0.025 + r() * 0.05, [(r() - 0.5) * 5 * n, 0.024, (r() - 0.5) * 2.6], [0, r() * 3, 0], k % 3 ? CL : "#4c3626", k % 3 ? CLT : "#7a5c40", k));
  },
  "prego-chao": (_o, _c, r) => [...Array.from({ length: 12 }, () => ferro(cyl(0.012, 0.016, 0.2, 5), [(r() - 0.5) * 0.8, 0.03, (r() - 0.5) * 0.6], [PI / 2, r() * 6, r() * 3])), velha(0.42, 0.22, 0.32, [0.5, 0.12, 0.1], [0, 0.4, 0]), pau([-0.4, 0.05, 0.1], 0.5, 0.025, [PI / 2, 0, 0.7], "#7a5c3a", "#c8a878"), ferro(box(0.24, 0.1, 0.1, 0.02), [-0.22, 0.07, 0.28], [0, 0.7, 0])],
  // a tora no carro de madeira, já meio aberta pela serra
  "carro-tora"(_o, _c, _r) {
    const p: Geo[] = [];
    for (const s of [-1, 1]) p.push(velha(11.6, 0.18, 0.22, [0, 0.14, s * 0.55]));
    for (let k = 0; k < 8; k++) p.push(velha(0.2, 0.16, 1.5, [-5.2 + k * 1.5, 0.3, 0], [0, 0, 0], k));
    p.push(...tora(10.4, 0.52, [-0.3, 0.92, 0], 0, 3), ...[-4.2, -0.6, 3.2].flatMap((x) => [ferro(new THREE.TorusGeometry(0.55, 0.035, 5, 20), [x, 0.92, 0], [0, PI / 2, 0]), ...[-1, 1].map((s) => velha(0.14, 0.6, 0.14, [x, 0.6, s * 0.6], [s * 0.2, 0, 0]))]));
    // o corte já feito na ponta: três tábuas abrindo feito livro
    p.push(...[-0.3, 0, 0.3].map((z) => nova(1.4, 0.92, 0.05, [5.3, 0.94, z], [0, z * 0.2, 0], 2)));
    return p;
  },
  // o quadro sobe e desce sozinho, no compasso da roda lá embaixo
  "quadro-serra"(o, c) {
    c.luz(o.x, 1.6, o.z + 1.8, 4.6);
    const q: Geo[] = [...[-1, 1].map((s) => velha(0.16, 2.0, 0.18, [0, 0, s * 0.92])), ...[-1, 1].map((s) => velha(0.2, 0.18, 2.0, [0, s * 0.95, 0]))];
    for (const z of [-0.3, 0, 0.3]) q.push(...mv(serra(1.75, 0.17, 13), 0, z, 0, 0, 0, PI / 2));
    c.gira(q, [o.x, 1.28, o.z], "sobe", 2.4);
    const p: Geo[] = [];
    for (const s of [-1, 1]) for (const x of [-0.24, 0.24]) p.push(velha(0.2, 2.75, 0.2, [x, 1.37, s * 1.25]));
    p.push(...[-1, 1].map((s) => velha(0.8, 0.24, 0.3, [0, 2.62, s * 1.25])), velha(0.3, 0.26, 3.1, [0, 2.8, 0]), velha(1.6, 0.16, 3.0, [0, 0.08, 0]), ...[-1, 1].map((s) => velha(0.14, 1.4, 0.14, [-0.75, 0.7, s * 1.25], [0, 0, -0.5])), ferro(cyl(0.07, 0.07, 3.2, 8), [0, 2.95, 0], [PI / 2, 0, 0]));
    p.push(po([0.1, 0.1, 0.9], [0.5, 0.2, 0.4]), po([0, 0.1, -0.8], [0.4, 0.16, 0.4])), c.espalha(o.x, o.z + 0.4, 1.9, 1.9, "#c49a5e", 0.8, 2);
    return p;
  },
  "tabuas-saindo": (o, c) => [...[-2.4, 0, 2.4].map((x) => velha(0.2, 0.5, 1.7, [x, 0.25, 0])), ...Array.from({ length: 11 }, (_, k) => nova(5.6 - (k % 3) * 0.2, 0.06, 0.42, [(k % 3) * 0.12 - 0.1, 0.54 + Math.floor(k / 3) * 0.075, -0.5 + (k % 3) * 0.5], [0, ((k * 7) % 5 - 2) * 0.008, 0], k))].concat((c.espalha(o.x + 0.4, o.z + 0.9, 2.2, 0.7, "#c49a5e", 0.7, 4), [])),
  "lampiao-breu"(o, c) {
    const ap = o.v === "apagado", p: Geo[] = [velha(0.1, 0.1, 0.4, [0, 1.86, -0.32]), velha(0.08, 0.34, 0.07, [0, 1.7, -0.42], [0.5, 0, 0]), ferro(cyl(0.008, 0.008, 0.14, 5), [0, 1.77, -0.2])];
    if (ap) return [...p, ferro(cyl(0.09, 0.11, 0.05, 10), [0, 1.42, -0.2]), chato(cyl(0.07, 0.075, 0.2, 10), "#2a2420", [0, 1.55, -0.2]), ferro(new THREE.ConeGeometry(0.13, 0.12, 10), [0, 1.71, -0.2])];
    c.chama(o.x, 1.58, o.z - 0.18, 5.4, 0.4);
    return [...p, ...luzinha([0, 1.57, -0.2])];
  },
  "quadro-turma": () => [velha(2.4, 0.9, 0.06, [0, 1.4, -0.44]), ...Array.from({ length: 9 }, (_, k) => [ferro(cyl(0.012, 0.012, 0.1, 5), [-0.96 + k * 0.24, 1.62, -0.38], [PI / 2, 0, 0]), nova(0.17, 0.3, 0.03, [-0.96 + k * 0.24, 1.44, -0.37], [0, 0, (k % 3 - 1) * 0.05]), chato(box(0.1, 0.03, 0.01, 0.001), "#2a1e16", [-0.96 + k * 0.24, 1.46, -0.35])]).flat()],
  "ganchos-tora": () => [velha(2.4, 0.14, 0.1, [0, 1.86, -0.42]), ...[-0.9, -0.3, 0.3, 0.9].flatMap((x, k) => [pau([x, 1.2, -0.34], 1.3, 0.026, [0.06, 0, (k % 2 - 0.5) * 0.08], "#7a5c3a", "#b8905c"), ferro(new THREE.TorusGeometry(0.13, 0.024, 6, 12, 4), [x + 0.08, 0.6, -0.3], [0, 0, 1])])],
  "pilha-ripa": (_o, _c, r) => Array.from({ length: 16 }, (_, k) => nova(1.9 - r() * 0.3, 0.05, 0.07, [(r() - 0.5) * 0.2, 0.05 + Math.floor(k / 5) * 0.06, -0.24 + (k % 5) * 0.12], [0, (r() - 0.5) * 0.12, 0], k)),
  "caixao-pilha": (o, _c, r) => Array.from({ length: o.n ?? 3 }, (_, y) => mv(caixao(y % 2 ? "#a87c4c" : CL, y % 2 ? "#d8ae78" : CLT), 0, 0, PI / 2 + (r() - 0.5) * 0.08, y * 0.45)).flat().concat(risco(0.05, 0.16, [0.05, 0.22, 0.4]), risco(0.05, 0.16, [0.14, 0.22, 0.4])),
  // fatia do Pinheiro-Mãe em pé, com os anéis e a resina que ainda corre do miolo
  "fatia-mae"(o, c) {
    c.luz(o.x, 1.3, o.z + 1.2, 4.4);
    const p: Geo[] = [smooth(cyl(1.32, 1.34, 0.42, 30), "#4a2c1e", [0, 1.3, 0], 1, "#7a4c32", DETAIL.bark, [PI / 2, 0, 0])];
    [1.24, 1.02, 0.8, 0.6, 0.4, 0.2].forEach((R, i) => p.push(smooth(cyl(R, R, 0.02, 34), i % 2 ? "#a85c34" : MA, [i * 0.03, 1.3 + i * 0.02, 0.215 + i * 0.012], 1, i % 2 ? "#e09a62" : MAT, DETAIL.none, [PI / 2, 0, 0])));
    c.brilho.push(new THREE.SphereGeometry(0.14, 10, 8).translate(o.x + 0.16, 1.42, o.z + 0.3), new THREE.CylinderGeometry(0.05, 0.03, 0.9, 7).translate(o.x + 0.18, 0.92, o.z + 0.31), new THREE.SphereGeometry(0.2, 10, 6).scale(1.5, 0.2, 1).translate(o.x + 0.2, 0.03, o.z + 0.55));
    p.push(...[-1, 1].map((s) => velha(0.3, 0.3, 1.2, [s * 0.9, 0.15, 0], [0, 0, s * 0.25])));
    return p;
  },
  "pilha-tora": (o) => { const n = o.n ?? 3, q: Geo[] = []; for (let y = 0; y < n; y++) for (let i = 0; i < n - y; i++) q.push(...tora(3.6, 0.33, [0, 0.33 + y * 0.57, (i - (n - y - 1) / 2) * 0.66], 0, i + y)); return q; },
  "machado-toco": () => [smooth(cyl(0.4, 0.48, 0.5, 12), "#4c3626", [0, 0.25, 0], 1, "#7a5c40", DETAIL.bark), smooth(cyl(0.37, 0.37, 0.03, 14), CL, [0, 0.51, 0], 1, CLT, DETAIL.none), pau([0.28, 0.85, 0], 0.95, 0.03, [0, 0, -0.7], "#8a6440", "#b88e5e"), aco(box(0.3, 0.2, 0.05, 0.02), [-0.02, 0.6, 0], [0, 0, -0.7])],
  // tábuas com ripa atravessada entre uma camada e outra; na pilha da Mãe, broto
  "pilha-tabua"(o, _c, r) {
    const n = o.n ?? 4, b = o.v === "broto", t = b ? mae : nova, p: Geo[] = [];
    for (let y = 0; y < n; y++) { for (let k = 0; k < 3; k++) p.push(t(4.7, 0.09, 0.52, [(r() - 0.5) * 0.12, 0.14 + y * 0.21, -0.58 + k * 0.58], [0, 0, 0], y * 3 + k)); for (const x of [-1.9, 0, 1.9]) p.push(velha(0.09, 0.09, 1.7, [x, 0.05 + y * 0.21, 0])); }
    if (b) for (let k = 0; k < 7; k++) { const x = (r() - 0.5) * 4, z = (r() - 0.5) * 1.2, h = 0.16 + r() * 0.24, y = 0.18 + (n - 1) * 0.21; p.push(pau([x, y + h / 2, z], h, 0.016, [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4], "#5a7a3a", "#8ab050"), ...[0, 1, 2, 3].map((q) => smooth(new THREE.ConeGeometry(0.03, 0.18, 4), "#4a8038", [x + cos(q * 1.57) * 0.05, y + h, z + sin(q * 1.57) * 0.05], 1, "#9ad060", DETAIL.none, [sin(q * 1.57) * 0.9, 0, -cos(q * 1.57) * 0.9]))); }
    return p;
  },
  "giz-datas": (_o, _c, r) => [velha(2.0, 0.8, 0.05, [0, 1.4, -0.46]), ...Array.from({ length: 5 }, (_, k) => Array.from({ length: 6 }, (_, j) => risco(0.03 + r() * 0.05, 0.03 + r() * 0.07, [-0.8 + j * 0.14 + (k % 2) * 0.86, 1.66 - Math.floor(k / 2) * 0.2, -0.42]))).flat()],
  "laminas-parede": () => [velha(3.8, 0.12, 0.1, [0, 2.06, -0.42]), ...[0, 1, 2, 3].flatMap((k) => [...mv(serra(3.0 - k * 0.45, 0.2, 18 - k * 2), 0, -0.4, 0, 1.82 - k * 0.36), ...[-1, 1].map((s) => pau([s * (1.5 - k * 0.22), 1.86 - k * 0.36, -0.36], 0.24, 0.03, [0, 0, 0], "#7a5c3a", "#c8a878"))])],
  "cavalete-afiar": () => [...[-0.5, 0.5].flatMap((x) => [velha(0.1, 0.9, 0.1, [x, 0.45, -0.24], [0.2, 0, 0]), velha(0.1, 0.9, 0.1, [x, 0.45, 0.24], [-0.2, 0, 0])]), velha(1.5, 0.12, 0.24, [0, 0.88, 0]), ...mv(serra(1.7, 0.18, 12), 0, 0, 0, 1.06, 0, 0).map((g) => g), pedra(0.3, 0.1, 0.12, [0.4, 0.99, 0.12]), pau([-0.5, 1.0, 0.12], 0.36, 0.02, [0, 0, PI / 2], "#7a5c3a", "#c8a878")],
  // caixa comprida de serragem com as lâminas deitadas: é o aço que se veio buscar
  "caixa-aco"(o, _c, r) {
    const p: Geo[] = [];
    for (let y = 0; y < (o.n ?? 2); y++) {
      const b = y * 0.42, top = y === (o.n ?? 2) - 1;
      p.push(...[-1, 1].map((s) => velha(2.0, 0.36, 0.06, [0, b + 0.2, s * 0.36], [0, 0, 0], y + 2)), ...[-1, 1].map((s) => velha(0.06, 0.36, 0.7, [s * 0.98, b + 0.2, 0])), velha(1.96, 0.05, 0.7, [0, b + 0.05, 0]));
      if (top) p.push(po([0, b + 0.24, 0], [0.96, 0.1, 0.34]), ...[-0.2, 0, 0.2].flatMap((z) => mv(serra(1.6, 0.13, 13), (r() - 0.5) * 0.1, z, (r() - 0.5) * 0.06, b + 0.37, PI / 2 - 0.2, 0)));
      else p.push(velha(2.04, 0.05, 0.8, [0, b + 0.4, 0]));
    }
    return p;
  },

  // ================================================================= a casa da roda
  cangas: () => [velha(5.6, 0.14, 0.12, [0, 2.0, -0.42]), ...Array.from({ length: 8 }, (_, k) => { const x = -2.45 + k * 0.7; return k === 5 ? [ferro(cyl(0.02, 0.02, 0.16, 6), [x, 1.96, -0.34], [PI / 2, 0, 0]), chato(box(0.4, 0.5, 0.012, 0.002), "#8a6a4a", [x, 1.5, -0.462])] : mv(boiCanga().map((g) => g.scale(0.62, 0.62, 0.62)), x, -0.3, 0, 1.62 + (k % 2) * 0.12, 0, PI / 2); }).flat()],
  // roda de pisar em pé, no plano da parede: dois aros, piso de tábua por dentro e o eixo que sobe pro galpão
  "roda-pisar"(o, c) {
    c.luz(o.x, 1.8, o.z + 2.4, 7);
    const R = 2.55, q: Geo[] = [], N = 22;
    for (const z of [-0.95, 0.95]) { for (let k = 0; k < N; k++) { const a = ((k + 0.5) / N) * 2 * PI; q.push(velha((2 * PI * R) / N + 0.05, 0.3, 0.16, [cos(a) * R, sin(a) * R, z], [0, 0, a + PI / 2], k)); } for (let k = 0; k < 4; k++) q.push(velha(R * 2 - 0.2, 0.2, 0.14, [0, 0, z], [0, 0, (k / 4) * PI], k)); }
    for (let k = 0; k < N * 2; k++) { const a = (k / (N * 2)) * 2 * PI; q.push((k % 9 === 0 ? nova : velha)(0.34, 0.07, 1.86, [cos(a) * (R - 0.14), sin(a) * (R - 0.14), 0], [0, 0, a + PI / 2], k)); if (k % 2) q.push(velha(0.07, 0.12, 1.7, [cos(a) * (R - 0.24), sin(a) * (R - 0.24), 0], [0, 0, a + PI / 2])); }
    q.push(smooth(cyl(0.22, 0.22, 3.1, 14), VE, [0, 0, 0], 1, VT, DETAIL.wood, [PI / 2, 0, 0]), ...[-1.2, 1.2].map((z) => ferro(new THREE.TorusGeometry(0.24, 0.04, 6, 18), [0, 0, z])));
    c.gira(q, [o.x, 2.1, o.z], "z", -0.34);
    const p: Geo[] = [];
    for (const s of [-1, 1]) p.push(...[-1, 1].map((x) => velha(0.26, 2.5, 0.26, [x * 0.62, 1.15, s * 1.45], [0, 0, x * 0.24])), velha(0.7, 0.3, 0.34, [0, 2.12, s * 1.45]));
    // a correia do eixo pro andar de cima
    p.push(...[-0.18, 0.18].map((x) => pano(0.12, 1.0, 0.05, "#4a3426", [x, 2.75, 1.36], [0, 0, 0], "#7a5a40")), ...[-2.9, 2.9].map((x) => pedra(0.6, 0.34, 2.4, [x, 0.17, 0], [0, 0, 0], "#6e665c", "#a89c8a")));
    return p;
  },
  "trilha-casco": (_o, _c, r) => Array.from({ length: 26 }, (_, k) => { const x = -6 + (k % 13) * 1.0 + (r() - 0.5) * 0.3, z = (k > 12 ? 0.5 : -0.4) + (r() - 0.5) * 0.4; return [-1, 1].map((s) => chato(box(0.09, 0.012, 0.2, 0.004), "#4a3626", [x + s * 0.06, 0.012, z], [0, 1.4 + s * 0.12, 0])); }).flat(),
  divisa: () => [...[-1.4, 0, 1.4].map((z) => velha(0.16, 1.2, 0.16, [0, 0.6, z])), ...[0.35, 0.75, 1.1].map((y) => velha(0.09, 0.2, 3.0, [0, y, 0]))],
  "sinos-boi": () => [velha(2.6, 0.12, 0.1, [0, 1.9, -0.42]), ...Array.from({ length: 8 }, (_, k) => { const x = -1.1 + k * 0.31; return k === 7 ? [ferro(cyl(0.014, 0.014, 0.12, 5), [x, 1.84, -0.35], [PI / 2, 0, 0])] : [pano(0.05, 0.22, 0.02, "#6a4a32", [x, 1.74, -0.35], [0, 0, 0], "#94704c"), bronze(lathe([[0.001, 0.2], [0.05, 0.19], [0.075, 0.02], [0.085, 0], [0.07, 0]], 12), [x, 1.44, -0.34])]; }).flat()],
  // tacho de ferro na fornalha de pedra; `n` = aceso
  "tacho-breu"(o, c) {
    const on = !!o.n, p: Geo[] = [pedra(1.9, 0.62, 1.9, [0, 0.31, 0], [0, 0, 0], "#6e6258", "#a89a88"), smooth(lathe([[0.001, 0], [0.5, 0.04], [0.78, 0.34], [0.84, 0.62], [0.76, 0.62], [0.7, 0.36], [0.001, 0.1]], 22), "#34343c", [0, 0.6, 0], 1, "#6a6c78", DETAIL.metal), smooth(cyl(0.74, 0.74, 0.03, 22), BR, [0, 1.1, 0], 1, on ? "#6a4426" : BRT, DETAIL.none), ferro(new THREE.TorusGeometry(0.82, 0.04, 6, 24), [0, 1.22, 0], [PI / 2, 0, 0]), chato(box(0.6, 0.34, 0.02, 0.004), on ? "#ff8a2a" : "#17120f", [0, 0.28, 0.96]), pau([0.4, 1.5, 0.1], 1.4, 0.03, [0.3, 0, -0.5], "#7a5c3a", "#b8905c")];
    if (on) { c.chama(o.x, 0.36, o.z + 0.9, 6.4, 0.5); for (let k = 0; k < 5; k++) p.push(smooth(ball(0.09 + (k % 3) * 0.03), BR, [cos(k * 1.4) * 0.4, 1.12, sin(k * 1.4) * 0.4], [1, 0.5, 1], "#8a5a30", DETAIL.none)); }
    for (let k = 0; k < 4; k++) p.push(smooth(cyl(0.05, 0.025, 0.4 + (k % 2) * 0.2, 6), BR, [cos(k * 1.3) * 0.86, 0.95 - (k % 2) * 0.1, sin(k * 1.3) * 0.86], 1, BRT, DETAIL.none));
    return p;
  },
  "barrica-breu": () => [smooth(lathe([[0.001, 0], [0.34, 0], [0.42, 0.4], [0.34, 0.84], [0.28, 0.84], [0.001, 0.76]], 16), VE, [0, 0, 0], 1, VT, DETAIL.wood), ...[0.14, 0.42, 0.7].map((y) => ferro(new THREE.TorusGeometry(y === 0.42 ? 0.425 : 0.385, 0.022, 5, 20), [0, y, 0], [PI / 2, 0, 0])), smooth(cyl(0.28, 0.28, 0.03, 14), BR, [0, 0.8, 0], 1, BRT, DETAIL.none), smooth(cyl(0.05, 0.03, 0.5, 6), BR, [0.3, 0.56, 0.24], 1, BRT, DETAIL.none)],
  "caixao-vedar": () => [...[-0.6, 0.6].map((z) => velha(0.9, 0.5, 0.14, [0, 0.25, z])), ...mv(caixao(CL, CLT, false), 0, 0, 0, 0.5), smooth(cyl(0.14, 0.12, 0.2, 10), "#3a3a42", [0.62, 0.1, 0.3], 1, "#6a6c78", DETAIL.metal), ...[-0.4, 0.1, 0.5].map((z) => smooth(cyl(0.035, 0.02, 0.3, 6), BR, [0.33, 0.68, z], 1, BRT, DETAIL.none))],
  "poca-breu": (_o, _c, r) => Array.from({ length: 5 }, (_, k) => smooth(ball(1), BR, [(r() - 0.5) * 1.1, 0.0, (r() - 0.5) * 0.8], [0.3 + r() * 0.36, 0.035, 0.24 + r() * 0.24], k % 2 ? "#5a4230" : BRT, DETAIL.none)),
  // sete ganchos: as capas azuis secas no lugar, com o lampião de cada um embaixo
  "capas-vigia": () => [velha(3.6, 0.14, 0.1, [0, 1.96, -0.42]), ...Array.from({ length: 7 }, (_, k) => { const x = -1.56 + k * 0.52; return [pano(0.4, 1.12, 0.1, k % 2 ? "#2e4260" : "#364c6c", [x, 1.36, -0.34], [0.03, 0, (k % 3 - 1) * 0.03], "#7a98c0"), pano(0.26, 0.14, 0.14, "#8a9ab0", [x, 1.88, -0.33], [0, 0, 0], "#c8d4e4"), ferro(cyl(0.08, 0.1, 0.05, 8), [x, 0.05, -0.2]), chato(cyl(0.06, 0.065, 0.16, 8), "#5a4a34", [x, 0.16, -0.2]), ferro(new THREE.ConeGeometry(0.11, 0.1, 8), [x, 0.29, -0.2])]; }).flat()],
  "mesa-ronda": (_o, _c, r) => [velha(3.6, 0.12, 1.5, [0, 0.8, 0]), ...[-1.5, 1.5].flatMap((x) => [-0.55, 0.55].map((z) => velha(0.14, 0.78, 0.14, [x, 0.39, z]))), pc(box(2.6, 0.02, 1.2, 0.006), "#b8a47c", [0, 0.88, 0], { tex: 0, top: "#ecdcb4" }), ...Array.from({ length: 7 }, (_, k) => Array.from({ length: 6 }, (_, j) => { const a = -1.3 + k * 0.42; return chato(box(0.13, 0.006, 0.025, 0.001), ["#a83a2a", "#3a5a8a", "#4a7a3a"][k % 3], [cos(a - 1.57) * (0.1 + j * 0.18) * 1.1, 0.894, sin(a - 1.57) * (0.1 + j * 0.1) + 0.45], [0, -a + r() * 0.3, 0]); })).flat(), ...Array.from({ length: 7 }, (_, k) => bronze(cyl(0.035, 0.04, 0.08, 8), [-1.0 + k * 0.33, 0.93, -0.48])), ...luzinha([1.5, 1.06, -0.3])],
  // cano de lata que atravessa a parede; na ponta de cá, a boca de escutar
  "cano-escuta": () => [smooth(cyl(0.09, 0.09, 1.4, 10), "#7a6a4a", [0, 1.9, -0.36], 1, "#c8b07a", DETAIL.metal), smooth(lathe([[0.09, 0], [0.11, 0.1], [0.26, 0.34], [0.23, 0.34], [0.07, 0.1]], 18), "#a8843c", [0, 1.24, -0.32], 1, "#f0d080", DETAIL.metal, [2.5, 0, 0]), velha(0.5, 0.08, 0.4, [0, 0.46, -0.1]), ...[-0.18, 0.18].map((x) => velha(0.07, 0.44, 0.3, [x, 0.22, -0.1]))],
  "escudos-vigia": () => [-0.9, 0, 0.9].flatMap((x, k) => [smooth(cyl(0.4, 0.4, 0.07, 22), "#3a5070", [x, 1.42, -0.42], 1, "#7a98c0", DETAIL.metal, [PI / 2, 0, 0]), aco(new THREE.TorusGeometry(0.4, 0.04, 6, 26), [x, 1.42, -0.4]), bronze(new THREE.SphereGeometry(0.1, 10, 7), [x, 1.42, -0.37]), ...(k === 1 ? [] : [pau([x + 0.46, 1.1, -0.38], 2.0, 0.024, [0, 0, 0.04], "#7a5c3a", "#b8905c"), aco(new THREE.ConeGeometry(0.06, 0.34, 4), [x + 0.42, 2.2, -0.38])])]),
  "conta-toque": (_o, _c, r) => Array.from({ length: 90 }, (_, k) => risco(0.018, 0.13 + r() * 0.05, [-0.86 + (k % 18) * 0.1 + (r() - 0.5) * 0.02, 2.0 - Math.floor(k / 18) * 0.27, -0.44])),

  // ================================================================= sob medida
  "prateleira-alca": (_o, _c, r) => [...[-1.2, 1.2].map((x) => velha(0.1, 2.0, 0.4, [x, 1.0, -0.26])), ...[0.4, 0.95, 1.5, 2.0].map((y) => velha(2.5, 0.07, 0.42, [0, y, -0.26])), ...Array.from({ length: 27 }, (_, k) => bronze(new THREE.TorusGeometry(0.075, 0.017, 5, 12, PI), [-1.05 + (k % 9) * 0.26, 0.46 + Math.floor(k / 9) * 0.55, -0.2 + r() * 0.1], [0, r(), 0]))],
  // caixão pela metade no cavalete: `n` = quanto já foi feito
  "bancada-caixao"(o, c, r) {
    c.espalha(o.x + 0.2, o.z + 0.9, 1.9, 0.75, "#c49a5e", 0.8, o.x);
    const n = o.n ?? 0, p: Geo[] = [velha(2.9, 0.12, 1.6, [0, 0.62, 0]), ...[-1.2, 1.2].flatMap((x) => [-0.6, 0.6].map((z) => velha(0.14, 0.6, 0.14, [x, 0.3, z])))];
    if (n === 0) p.push(...[0, 1, 2, 3].map((k) => nova(1.9, 0.05, 0.26, [0, 0.71 + (k % 2) * 0.05, -0.5 + k * 0.3], [0, (r() - 0.5) * 0.1, 0], k)));
    else p.push(...mv(caixao(CL, CLT, n > 1), 0, 0, PI / 2, 0.68));
    p.push(po([-0.9, 0.68, 0.5], [0.4, 0.06, 0.2]), pau([1.0, 0.72, 0.5], 0.4, 0.024, [PI / 2, 0, 0.8], "#7a5c3a", "#c8a878"), aco(box(0.2, 0.08, 0.08, 0.02), [1.16, 0.74, 0.36], [0, 0.8, 0]), ...Array.from({ length: 7 }, () => smooth(new THREE.TorusGeometry(0.05, 0.016, 5, 9, 5), CL, [(r() - 0.5) * 2.4, 0.08, 0.8 + r() * 0.4], [1, 1, 1.8], CLT, DETAIL.none, [r() * 3, r() * 3, 0])));
    return p;
  },
  // a encomenda na parede: 212 linhas em três tábuas; as entregues riscadas, e na ponta algumas com nome
  "rol-medidas"(o, c, r) {
    c.luz(o.x, 1.5, o.z + 0.6, 4);
    const p: Geo[] = [-1.75, 0, 1.75].map((x, k) => pc(box(1.6, 1.8, 0.05, 0.01), "#a08c68", [x, 1.32, -0.45], { surf: SURF.madeira, top: "#d8c49a", seed: k }));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 24; i++) { const x = -1.75 + k * 1.75 + (i % 2) * 0.76 - 0.4, y = 2.08 - Math.floor(i / 2) * 0.135; p.push(risco(0.4 + r() * 0.2, 0.022, [x, y, -0.415], "#3a2a20")); if (k === 0 || (k === 1 && i < 9)) p.push(risco(0.66, 0.014, [x, y + 0.004, -0.408], "#a83a2a")); else if (r() < 0.3) p.push(risco(0.16, 0.05, [x + 0.34, y, -0.41], "#1a1210")); }
    return p;
  },
  "ripas-medida": (_o, _c, r) => [velha(3.0, 0.1, 0.16, [0, 0.16, -0.34]), velha(3.0, 0.08, 0.12, [0, 1.9, -0.42]), ...Array.from({ length: 17 }, (_, k) => { const h = k % 5 === 2 ? 0.9 + r() * 0.3 : 1.4 + r() * 0.42; return [nova(0.09, h, 0.04, [-1.36 + k * 0.17, 0.2 + h / 2, -0.36], [-0.03, 0, (r() - 0.5) * 0.03], k), ...(k % 5 === 2 ? [0.5, 0.64, 0.78].map((y) => chato(box(0.1, 0.014, 0.05, 0.001), "#6a4a2e", [-1.36 + k * 0.17, 0.2 + y * h, -0.35])) : [])]; }).flat()],
  ferramentas: () => [velha(2.2, 1.1, 0.06, [0, 1.42, -0.45]), ...mv(serra(0.9, 0.16, 10), -0.5, -0.38, 0, 1.76), pau([-1.02, 1.8, -0.36], 0.26, 0.035, [0, 0, 0.3], "#7a5c3a", "#c8a878"), aco(box(0.06, 0.62, 0.02, 0.004), [0.3, 1.5, -0.4]), aco(box(0.4, 0.06, 0.02, 0.004), [0.47, 1.22, -0.4]), ...[0.8, 0.94, 1.02].map((x, k) => pau([x, 1.5 - k * 0.06, -0.38], 0.4, 0.02, [0, 0, 0], "#7a5c3a", "#c8a878")), aco(cyl(0.05, 0.05, 0.12, 8), [-0.2, 1.2, -0.38]), pau([-0.7, 1.24, -0.38], 0.5, 0.026, [0, 0, 1.2], "#7a5c3a", "#c8a878")],
  // fileira de caixões da Mãe: a raiz saiu do fundo, agarrou o chão e levantou alguns
  enraizados(o, c, r) {
    const n = o.n ?? 4, p: Geo[] = [], on = o.v === "aceso";
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * 1.12, y = 0.06 + (k % 3) * 0.12, rz = (r() - 0.5) * 0.16, rx = (r() - 0.5) * 0.12;
      p.push(...mv(caixao(MA, MAT), x, 0, (r() - 0.5) * 0.1, y, rx, rz));
      for (let j = 0; j < 5; j++) { const a = r() * 6.28, L = 0.5 + r() * 0.5; p.push(raiz([[x + cos(a) * 0.2, y + 0.16, sin(a) * 0.6], [x + cos(a) * 0.42, y + 0.26, sin(a) * 0.9], [x + cos(a) * (0.42 + L * 0.5), 0.08, sin(a) * (0.9 + L * 0.4)], [x + cos(a + 0.3) * (0.42 + L), -0.04, sin(a + 0.3) * (0.9 + L * 0.7)]], 0.075)); }
      if (on && k % 2 === 0) c.brilho.push(new THREE.BoxGeometry(0.03, 0.02, 1.2).translate(o.x + x + 0.18, y + 0.44, o.z), new THREE.SphereGeometry(0.06, 8, 6).translate(o.x + x + 0.3, y + 0.34, o.z + 0.5));
    }
    if (on) c.luz(o.x, 0.9, o.z + 0.6, 3.8);
    return p;
  },
  // todas puxam pro mesmo lado (o poço, no fundo da sala): correm rente, somem na tábua e voltam a sair
  raizes: (o, _c, r) => Array.from({ length: 4 }, (_, k) => {
    const L = (o.n ?? 1) * (2.2 + r() * 1.6), z0 = (k - 1.5) * 0.34, f = r() * 6, q: V3[] = Array.from({ length: 9 }, (_, i) => [-L / 2 + (i / 8) * L, i === 0 || i === 8 ? -0.08 : 0.035 + Math.max(0, sin(i * 1.9 + f)) * 0.06, z0 * (1 + i * 0.1) + sin(i * 0.9 + f) * 0.2]);
    const m = q[4], ramo = raiz([m, [m[0] + 0.3, 0.05, m[2] + (k % 2 ? 0.3 : -0.3)], [m[0] + 0.75, 0.03, m[2] + (k % 2 ? 0.42 : -0.42)], [m[0] + 1.05, -0.06, m[2] + (k % 2 ? 0.62 : -0.62)]], 0.045);
    return [raiz(q, 0.085 - k * 0.01), ramo];
  }).flat(),
  // resina que ainda escorre: poça grossa e gotas, com luz própria
  resina(o, c, r) {
    const p: Geo[] = [], g = (x: number, y: number, z: number, a: number, b: number, d: number) => void p.push(smooth(ball(1), "#7a3208", [x, y, z], [a, b, d], "#e08a2c", DETAIL.none));
    g(0, 0, 0, 0.62, 0.07, 0.42), g(0.4, 0, 0.16, 0.34, 0.06, 0.26), g(-0.44, 0, -0.1, 0.28, 0.05, 0.2);
    for (let k = 0; k < 5; k++) g((r() - 0.5) * 1.5, 0.02, (r() - 0.5) * 1.0, 0.07 + r() * 0.06, 0.05, 0.07 + r() * 0.05);
    c.espalha(o.x, o.z, 1.3, 0.9, "#8a4212", 0.7, 3), c.luz(o.x, 0.5, o.z + 0.2, 3.4);
    return p;
  },
  // o da medida dele, no meio da sala, sem tampa, com o travesseiro
  "ultimo-caixao"(o, c) {
    c.luz(o.x, 1.4, o.z + 0.6, 5.4), c.espalha(o.x, o.z + 1.2, 2.1, 1, "#c49a5e", 0.85, 1), c.espalha(o.x - 1.1, o.z - 0.2, 0.8, 1.2, "#c49a5e", 0.8, 5);
    return [...[-0.95, 0.95].map((z) => velha(1.7, 0.6, 0.18, [0, 0.3, z])), ...mv(caixao(CL, CLT, false, 1.32), 0, 0, 0, 0.6), pano(0.42, 0.13, 0.34, "#d8d0bc", [0, 0.78, -0.92], [0, 0, 0], "#fbf6ea"), ...[-0.3, 0.5].flatMap((z) => [-1, 1].map((s) => bronze(new THREE.TorusGeometry(0.07, 0.018, 5, 12), [s * 0.5, 0.8, z], [0, PI / 2, 0]))), ...luzinha([0.9, 0.18, 1.6]), ];
  },
  tampas: (o, _c, r) => Array.from({ length: o.n ?? 6 }, (_, k) => mv(soTampa(k % 3 ? CL : "#9a7448", k % 3 ? CLT : "#c8a070", 0.9 + r() * 0.06), (r() - 0.5) * 0.3, (r() - 0.5) * 0.2, r() * 0.7 + (k % 2) * 1.2, 0.02 + k * 0.055, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05)).flat(),
  "cama-mestre": () => [velha(1.1, 0.12, 2.0, [0, 0.32, -0.4]), ...[-1, 1].flatMap((s) => [-1.3, 0.5].map((z) => velha(0.1, 0.4, 0.1, [s * 0.5, 0.2, z]))), pano(1.0, 0.12, 1.9, "#8a7a5c", [0, 0.44, -0.4], [0, 0, 0], "#c8b48a"), pano(0.5, 0.1, 0.3, "#d8d0bc", [-0.1, 0.54, -1.14], [0, 0, 0], "#fbf6ea"), pano(0.5, 0.1, 0.3, "#d8d0bc", [0.36, 0.54, -1.14], [0, 0.1, 0], "#fbf6ea")],
  "riscos-tampa": (_o, _c, r) => Array.from({ length: 150 }, (_, k) => risco(0.014, 0.1 + r() * 0.03, [-2.2 + (k % 50) * 0.09, 2.05 - Math.floor(k / 50) * 0.2 - (k % 7) * 0.004, -0.44])),
};

export const doSerraria = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraSerraria]?.(o, c, r, i) ?? null;
