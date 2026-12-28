import * as THREE from "three";
import type { Obra, ObraCasulos } from "../sim/data/mina";
import { casulo, chapeu } from "./breu-marcos";
import { bronze, chato, corda, cranio, ferro, pano, pedra } from "./cripta";
import { DETAIL } from "./detail";
import { mv, osso, pau, viga } from "./estrada-marcos";
import { tube } from "./flora";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas dos Casulos do Breu. A planta e o motivo de cada uma estão em sim/data/casulos.ts.
// Três matérias: a madeira cor de mel da cordoaria, o fio branco que foi tomando tudo, e o ferro escuro do armador. Não há fogo em lugar
// nenhum (as aranhas vêm pela luz): quem alumia é vaga-lume no vidro. A única chama é a do lampião do Valente, do lado de fora.
type V3 = [number, number, number];
const { sin, cos, PI, hypot } = Math;
const MA = "#5e4630", MT = "#a08058", ME = "#8a6a42", MET = "#d0ac74", FI = "#aaa392", FIT = "#e2d8c0", LU = "#dcf27a", COU = "#5a3c28", COT = "#8e6440", OS = "#c9bfa4", OST = "#efe6cc", SA = "#8a3a2a";
const mad = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, MA, MT, s);
const mel = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, ME, MET, s);
const vara = (p: V3, h: number, r = 0.05, rot: V3 = [0, 0, 0]) => pau(p, h, r, rot, MA, MT);
const seda = (g: Geo, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => smooth(g, FI, p, s, FIT, DETAIL.cloth, r);
const fio = (pts: V3[], r = 0.012) => tube(pts, pts.map(() => r), FI, FIT, 5);
const risco = (w: number, h: number, p: V3, c = "#ece2cc", g = 0): Geo => chato(box(w, h, 0.012, 0.002), c, p, [0, 0, g]);
const couro = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => pano(w, h, d, COU, p, r, COT);
// rolo de corda deitado
const rolo = (x: number, z: number, y: number, R: number, n = 3): Geo[] => Array.from({ length: n }, (_, k) => smooth(new THREE.TorusGeometry(R, 0.055, 6, 20), FI, [x, y + k * 0.09, z], 1, FIT, DETAIL.cloth, [PI / 2, 0, 0]));
// carretel: dois discos e o miolo cheio de fio; em pé por padrão
const carretel = (p: V3, k = 1, cheio = 1, r: V3 = [0, 0, 0]): Geo[] => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(k, k, k)); return [smooth(cyl(0.17, 0.17, 0.035, 14), ME, [0, -0.16, 0], 1, MET, DETAIL.wood), smooth(cyl(0.17, 0.17, 0.035, 14), ME, [0, 0.16, 0], 1, MET, DETAIL.wood), smooth(cyl(0.05, 0.05, 0.4, 8), MA, [0, 0, 0], 1, MT, DETAIL.wood), ...(cheio ? [seda(cyl(0.07 + 0.07 * cheio, 0.07 + 0.07 * cheio, 0.27, 14), [0, 0, 0])] : [])].map((g) => g.applyMatrix4(m)); };
// lampião da milícia, apagado, de vidro limpo; `luz` acende
const lampiao = (p: V3, luz = false): Geo[] => [ferro(cyl(0.1, 0.12, 0.05, 10), [p[0], p[1] - 0.15, p[2]]), chato(cyl(0.075, 0.08, 0.2, 10), luz ? "#ffc25a" : "#8fa0a8", [p[0], p[1] - 0.02, p[2]]), chato(box(0.03, 0.16, 0.01), luz ? "#fff6d0" : "#e6f0f4", [p[0] - 0.03, p[1] - 0.01, p[2] + 0.078]), ferro(new THREE.ConeGeometry(0.13, 0.11, 10), [p[0], p[1] + 0.13, p[2]]), ferro(new THREE.TorusGeometry(0.06, 0.01, 4, 12), [p[0], p[1] + 0.22, p[2]])];
// arco sem dono, em pé contra a parede: barriga pra frente
const arco = (x: number, y: number, z: number, h: number, c = ME, t = MET): Geo[] => { const pts = Array.from({ length: 9 }, (_, i): V3 => { const u = (i / 8) * 2 - 1; return [x + 0.2 * (1 - u * u) - (Math.abs(u) > 0.9 ? 0.05 : 0), y + (u * h) / 2, z]; }); return [tube(pts, pts.map((_, i) => 0.03 - Math.abs(i - 4) * 0.0045), c, t, 6), smooth(cyl(0.036, 0.036, 0.16, 8), COU, [x + 0.2, y, z], 1, COT, DETAIL.cloth), fio([[x, y - h / 2 + 0.03, z], [x, y + h / 2 - 0.03, z]], 0.009)]; };
const flecha = (p: V3, r: V3, L = 0.8): Geo[] => mv([pau([0, 0, 0], L, 0.012, [0, 0, 0], "#a88452", "#d8b47c"), ...[0, 1].map((k) => chato(box(0.075, 0.14, 0.006), k ? "#d8d0bc" : "#b8543c", [0, L / 2 - 0.09, 0], [0, k * 1.57, 0])), ferro(new THREE.ConeGeometry(0.022, 0.07, 4), [0, -L / 2 - 0.02, 0], [PI, 0, 0])], p[0], p[2], r[1], p[1], r[0], r[2]);
// boca de ferro: dois arcos de dente e a chapa; `f` de 0 (aberta no chão) a 1 (fechada em pé)
const boca = (f: number, k = 1): Geo[] => { const q: Geo[] = [ferro(box(0.9 * k, 0.04, 0.12, 0.01), [0, 0.03, 0]), ferro(cyl(0.14 * k, 0.14 * k, 0.03, 12), [0, 0.06, 0])]; for (const s of [-1, 1]) { const a = f * 1.35; for (let i = 0; i <= 10; i++) { const t = (i / 10) * PI, x = -cos(t) * 0.42 * k, d = sin(t) * 0.42 * k; q.push(ferro(ball(0.035 * k), [x, 0.05 + d * sin(a), s * d * cos(a)])); if (i % 2 === 1) q.push(ferro(new THREE.ConeGeometry(0.03 * k, 0.15 * k, 4), [x * 0.94, 0.05 + d * sin(a) + 0.07 * k * cos(a), s * d * cos(a) - s * 0.07 * k * sin(a)], [-s * a, 0, 0])); } } return q; };
// casulo deitado na padiola: é cama. `v` mexe na pose
const LEITO = (i: number, v = ""): Geo[] => {
  const q: Geo[] = [...[-1, 1].map((s) => mel(0.09, 0.09, 2.1, [s * 0.44, 0.42, 0], [0, 0, 0], i)), ...[-0.95, 0.95].flatMap((z) => [-1, 1].map((s) => mad(0.09, 0.46, 0.09, [s * 0.44, 0.22, z]))), mel(0.94, 0.08, 0.08, [0, 0.42, -1.02]), mel(0.94, 0.08, 0.08, [0, 0.42, 1.02])];
  for (let k = 0; k < 8; k++) q.push(fio([[-0.44, 0.42, -0.9 + k * 0.26], [0, 0.34, -0.84 + k * 0.26], [0.44, 0.42, -0.9 + k * 0.26]], 0.014));
  if (v !== "vazio") q.push(...casulo([0, 0.62, 0.04], 1.02, i, [-PI / 2, 0, 0.0]));
  // a placa no pé: nome, e como acordar
  q.push(mel(0.5, 0.26, 0.04, [0, 0.72, 1.1], [-0.25, 0, 0]), ...[0.06, 0, -0.06].map((y, k) => risco(0.34 - k * 0.07, 0.018, [0, 0.72 + y, 1.135 - y * 0.25], "#2c2018")), mad(0.05, 0.3, 0.04, [0, 0.52, 1.08]));
  return q;
};
const mesa = (w: number, d: number, h = 0.8): Geo[] => [mel(w, 0.1, d, [0, h, 0]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.1, h, 0.1, [a * (w / 2 - 0.12), h / 2, b * (d / 2 - 0.12)])))];

const DES: Record<ObraCasulos, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= a cordoaria
  // a cortina vista de dentro: fio grosso de batente a batente, o rasgo no meio e o dia passando por ele
  "cortina-rasgada"(o, c, r) {
    c.claro(o.x, o.z - 1.4, 3.6, 5, 0.8), c.luz(o.x, 1.1, o.z - 1.4, 6);
    const p: Geo[] = [mad(0.32, 1.9, 0.34, [-2.9, 0.95, 0]), mad(0.32, 1.9, 0.34, [2.9, 0.95, 0])];
    for (let k = 0; k < 17; k++) { const x = -2.7 + k * 0.34, abre = Math.max(0, 1 - Math.abs(x) / 1.1), s = x < 0 ? -1 : 1; if (abre > 0.55) continue; p.push(seda(cyl(0.13, 0.19, 1.15 - abre * 0.5, 7), [x + s * abre * 0.4, 0.5 - abre * 0.1, (r() - 0.5) * 0.14], [1, 1, 0.42], [0, 0, -s * abre * 0.35])); }
    for (let k = 0; k < 9; k++) p.push(fio([[-2.8, 0.2 + k * 0.11, 0.05], [-1.2, 0.1 + k * 0.1, 0.1], [-0.6, 0.02 + k * 0.05, 0.16]]), fio([[2.8, 0.2 + k * 0.11, 0.05], [1.2, 0.1 + k * 0.1, 0.1], [0.6, 0.02 + k * 0.05, 0.16]]));
    return p;
  },
  // dezoito pares, dois a dois no gancho; as pontas dos dedos escuras
  "luvas-fila": () => [mel(3.7, 0.14, 0.1, [0, 1.9, -0.42]), ...Array.from({ length: 18 }, (_, k) => { const x = -1.68 + (k % 9) * 0.42, y = k > 8 ? 1.2 : 1.66, g = ((k * 5) % 3 - 1) * 0.08; return [ferro(cyl(0.012, 0.012, 0.1, 5), [x, y + 0.2, -0.36], [PI / 2, 0, 0]), ...[-0.07, 0.07].flatMap((d) => [couro(0.11, 0.24, 0.06, [x + d, y, -0.34], [0, 0, g]), chato(box(0.1, 0.06, 0.05, 0.02), "#1c1512", [x + d + g * 0.14, y - 0.14, -0.33], [0, 0, g])])]; }).flat(), mel(3.7, 0.1, 0.08, [0, 1.42, -0.44])],
  // vidro de boca larga com vaga-lume dentro, pendurado na parede. É a luz da casa
  "vidro-lume"(o, c, r) {
    c.luz(o.x, 1.5, o.z + 0.2, 5.6);
    const p: Geo[] = [mad(0.09, 0.09, 0.42, [0, 1.92, -0.32]), fio([[0, 1.9, -0.16], [0, 1.72, -0.16]], 0.014), ferro(new THREE.TorusGeometry(0.11, 0.014, 5, 14), [0, 1.7, -0.16], [PI / 2, 0, 0]), pano(0.24, 0.05, 0.24, "#a89a78", [0, 1.7, -0.16], [0, 0.4, 0], "#dccfa8")];
    p.push(chato(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 12), "#5a7458", [0, 1.52, -0.16]), chato(ball(0.105), "#a8c860", [0, 1.5, -0.13], [0, 0, 0]), chato(box(0.03, 0.2, 0.01), "#e6f4d8", [-0.07, 1.53, -0.02]));
    for (let k = 0; k < 7; k++) p.push(chato(ball(0.02 + r() * 0.014), k % 3 ? LU : "#fdffd8", [(r() - 0.5) * 0.2, 1.4 + r() * 0.24, -0.02 + r() * 0.04]));
    return p;
  },
  // mesa com o livro de contas aberto, a pena e o pires de sal
  "mesa-trato": () => [...mesa(1.7, 0.9), pc(box(0.36, 0.05, 0.46, 0.01), "#cbb88c", [-0.2, 0.88, 0], { tex: 0, top: "#f2e6c4", r: [0, 0, 0.05] }), pc(box(0.36, 0.05, 0.46, 0.01), "#cbb88c", [0.17, 0.88, 0], { tex: 0, top: "#f2e6c4", r: [0, 0, -0.05] }), ...Array.from({ length: 11 }, (_, k) => chato(box(0.24, 0.006, 0.012), k > 5 ? "#8a2a1e" : "#4a3a2a", [k > 5 ? 0.17 : -0.2, 0.915, -0.16 + (k % 6) * 0.06])), smooth(lathe([[0.001, 0], [0.1, 0.01], [0.14, 0.06], [0.001, 0.03]], 14), "#a89c88", [0.62, 0.85, 0.1], 1, "#fdfaf0"), pau([0.5, 0.98, -0.2], 0.34, 0.01, [0.5, 0, 0.6], "#d8d0bc", "#ffffff"), mad(0.44, 0.08, 0.44, [0, 0.44, 0.85]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.06, 0.44, 0.06, [a * 0.17, 0.22, 0.85 + b * 0.17])))],
  // casulo em pé, do tamanho de gente, preso no chão e no teto por fios
  "casulo-pe"(o, _c, r) { const k = o.n ?? 1, q = casulo([0, 0.82 * k, 0], k, Math.round(o.x * 3 + o.z), [0, r() * 6, (r() - 0.5) * 0.16]); for (let i = 0; i < 6; i++) { const a = i * 1.05; q.push(fio([[cos(a) * 0.18 * k, 0.35 * k, sin(a) * 0.18 * k], [cos(a) * 0.46 * k, 0.1, sin(a) * 0.46 * k], [cos(a) * 0.72 * k, 0.02, sin(a) * 0.72 * k]], 0.018)); } q.push(fio([[0, 1.75 * k, 0], [0.05, 2.5, -0.1]], 0.026)); return q; },
  // fio velho no chão: poeira de seda e uns fiapos por cima. Pisa-se nela
  "seda-chao"(o, c, r) {
    const n = o.n ?? 1;
    for (let k = 0; k < 3; k++) c.espalha(o.x + (r() - 0.5) * 2.6 * n, o.z + (r() - 0.5) * 1.6 * n, (1 + r() * 0.8) * n, (0.6 + r() * 0.5) * n, "#cfcabb", 0.5, r() * 9);
    return Array.from({ length: Math.round(9 * n) }, () => { const x = (r() - 0.5) * 4 * n, z = (r() - 0.5) * 2.4 * n, a = r() * 6.28, L = 0.3 + r() * 0.7; return fio([[x, 0.03, z], [x + cos(a) * L * 0.5, 0.035, z + sin(a) * L * 0.5 + 0.06], [x + cos(a) * L, 0.03, z + sin(a) * L]], 0.009); });
  },
  // a roda que torce: manivela, quatro ganchos girando no topo
  "roda-torcer"(o, c) {
    const q: Geo[] = [smooth(new THREE.TorusGeometry(0.86, 0.06, 7, 30), ME, [0, 0, 0], 1, MET, DETAIL.wood, [0, PI / 2, 0]), ...[0, 1, 2].map((k) => mel(0.07, 1.7, 0.09, [0, 0, 0], [(k * PI) / 3, 0, 0], k)), smooth(cyl(0.13, 0.13, 0.3, 12), MA, [0, 0, 0], 1, MT, DETAIL.wood, [0, 0, PI / 2]), ferro(cyl(0.025, 0.025, 0.3, 6), [0.2, 0.42, 0], [0, 0, PI / 2])];
    c.gira(q, [o.x + 0.35, 1.05, o.z], "x", 1.5);
    const g: Geo[] = [smooth(cyl(0.12, 0.12, 0.1, 10), ME, [0, 0, 0], 1, MET, DETAIL.wood, [0, 0, PI / 2]), ...[0, 1, 2].map((k) => ferro(new THREE.TorusGeometry(0.05, 0.014, 5, 10, 4.6), [-0.12, cos(k * 2.09) * 0.08, sin(k * 2.09) * 0.08], [0, PI / 2, 0]))];
    c.gira(g, [o.x - 0.5, 1.16, o.z], "x", 6);
    return [mad(1.7, 0.16, 0.9, [0, 0.12, 0]), ...[-0.4, 0.4].map((z) => mad(0.16, 1.2, 0.14, [0.35, 0.66, z], [z * 0.16, 0, 0])), mad(0.2, 1.1, 0.5, [-0.4, 0.66, 0]), mad(0.8, 0.1, 0.14, [0, 0.5, 0], [0, 0, 0.3]), fio([[0.35, 1.92, 0.05], [-0.4, 1.28, 0.05]], 0.02), fio([[0.35, 0.2, 0.05], [-0.4, 1.04, 0.05]], 0.02), couro(0.4, 0.05, 0.4, [1.0, 0.03, 0.4])];
  },
  // a corda esticada: três fios que viram um, em cima dos cavaletes de pente
  "corda-longa"(o) {
    const L = o.n ?? 6, q: Geo[] = [];
    for (let k = 0; k < 3; k++) { const pts = Array.from({ length: L * 4 + 1 }, (_, i): V3 => { const x = -L / 2 + i / 4, a = i * 0.9 + k * 2.09; return [x, 1.1 + cos(a) * 0.05 - sin(((i % 14) / 14) * PI) * 0.03, sin(a) * 0.05]; }); q.push(tube(pts, pts.map(() => 0.042), k ? FI : "#b8b2a0", FIT, 6)); }
    for (let x = -L / 2 + 0.6; x <= L / 2 - 0.4; x += (L - 1.2) / Math.max(1, Math.round((L - 1.2) / 3))) q.push(mad(0.14, 0.12, 0.9, [x, 0.06, 0]), mad(0.12, 0.96, 0.12, [x, 0.5, 0]), mel(0.1, 0.1, 0.56, [x, 0.98, 0]), ...[-0.22, -0.08, 0.08, 0.22].map((z) => vara([x, 1.1, z], 0.24, 0.018)));
    return q;
  },
  // o carro do cordoeiro: anda de costas, com pedra de peso em cima
  "carro-cordoeiro": () => [...[-0.32, 0.32].map((z) => mad(1.9, 0.14, 0.13, [0, 0.1, z])), mel(1.3, 0.1, 0.8, [-0.1, 0.32, 0]), ...[-0.55, 0.35].flatMap((x) => [-0.3, 0.3].map((z) => mad(0.1, 0.24, 0.1, [x, 0.22, z]))), mad(0.18, 1.1, 0.4, [0.5, 0.74, 0]), smooth(cyl(0.06, 0.06, 0.5, 8), MA, [0.7, 1.12, 0], 1, MT, DETAIL.wood, [0, 0, PI / 2]), ferro(new THREE.TorusGeometry(0.08, 0.02, 5, 12, 4.8), [0.98, 1.12, 0], [0, PI / 2, 0]), pedra(0.42, 0.3, 0.5, [-0.45, 0.52, 0.08], [0, 0.2, 0]), pedra(0.36, 0.26, 0.4, [-0.05, 0.5, -0.12], [0, -0.3, 0]), ...rolo(-0.4, 0, 0.72, 0.24, 2)],
  // o caminho de quem anda de costas: calcanhar fundo, ponta rasa, sempre no mesmo lugar
  "trilha-costas": (o, c, r) => { c.espalha(o.x, o.z, 9, 0.6, "#4a3726", 0.45, 3); return Array.from({ length: 34 }, (_, k) => { const x = -8.6 + k * 0.52, z = (k % 2 ? 0.16 : -0.16) + (r() - 0.5) * 0.06; return [chato(box(0.13, 0.01, 0.1, 0.004), "#3e2c1e", [x - 0.09, 0.022, z]), chato(box(0.17, 0.008, 0.11, 0.004), "#5a4430", [x + 0.07, 0.02, z])]; }).flat(); },
  carreteis: (_o, _c, r) => [...[1.95, 1.35, 0.75].map((y) => mel(2.6, 0.08, 0.36, [0, y - 0.24, -0.3])), ...[-1.28, 1.28].map((x) => mad(0.1, 2.0, 0.36, [x, 1.0, -0.3])), ...Array.from({ length: 18 }, (_, k) => carretel([-1.02 + (k % 6) * 0.41, 1.93 - Math.floor(k / 6) * 0.6, -0.28], 0.92, r() < 0.16 ? 0 : 0.6 + r() * 0.5)).flat()],
  // pano de teia que desce da parede e se espalha no chão
  "manta-seda"(o, c, r) { const k = o.n ?? 1, q: Geo[] = []; for (let i = 0; i < 9; i++) { const x = (-1.3 + i * 0.32) * k, h = 1.9 - Math.abs(i - 4) * 0.16 * r() * 1.6; q.push(seda(cyl(0.1, 0.24 * k, h, 7), [x, h / 2 + 0.05 + (2.1 - h) * 0.5, -0.4], [1, 1, 0.34], [0.03, 0, (i - 4) * 0.035])); } c.espalha(o.x, o.z - 0.05, 1.5 * k, 0.62, "#d8ceb4", 0.5, o.x + o.z); for (let i = 0; i < 6; i++) q.push(fio([[(-1.2 + i * 0.48) * k, 0.24, -0.34], [(-1.25 + i * 0.5) * k, 0.03, -0.14], [(-1.5 + i * 0.56 + r() * 0.2) * k, 0.015, 0.16 + r() * 0.2]])); for (let i = 0; i < 7; i++) q.push(fio([[(-1.6 + i * 0.5) * k, 2.12, -0.44], [(-1.3 + i * 0.42) * k, 1.5, -0.2], [(-1.7 + i * 0.6) * k, 0.8, -0.3]])); return q; },
  // as cordas que não prestaram, cada uma no prego, rebentada; e a que entortou o prego
  amostras: (_o, _c, r) => [mel(3.0, 0.7, 0.06, [0, 1.62, -0.44]), ...["#a8844e", "#8a4a3a", "#c8b88a", "#b0906a", FIT].flatMap((c, k) => { const x = -1.2 + k * 0.6, L = k === 4 ? 1.1 : 0.34 + r() * 0.3; return [ferro(cyl(0.018, 0.018, 0.16, 5), [x, 1.84, -0.36], [PI / 2 - (k === 4 ? 0.7 : 0), 0, 0]), smooth(cyl(0.022, k === 4 ? 0.02 : 0.034, L, 6), c, [x, 1.82 - L / 2, -0.35], 1, c, DETAIL.cloth), ...(k < 4 ? [-0.05, 0, 0.05].map((d) => smooth(cyl(0.006, 0.009, 0.12, 4), c, [x + d, 1.78 - L, -0.34], 1, c, DETAIL.none, [0, 0, d * 6])) : [ferro(cyl(0.12, 0.14, 0.24, 10), [x, 0.66, -0.3])])]; })],
  "caixas-corda": (o) => [mel(1.5, 0.5, 0.8, [0, 0.26, 0], [0, 0.05, 0]), mel(1.56, 0.06, 0.86, [0, 0.52, 0], [0, 0.05, 0]), ...rolo(-0.3, 0, 0.62, 0.27, 3), ...rolo(0.36, 0.05, 0.62, 0.22, 2), ...((o.n ?? 1) > 1 ? [...rolo(0.98, 0.3, 0.06, 0.3, 4)] : [])],
  // roca de pedal: roda grande, fuso e o tufo na ponta da vara. `n` = o que ficou nela
  roca(o, c, r) {
    const q: Geo[] = [smooth(new THREE.TorusGeometry(0.48, 0.045, 6, 24), ME, [0, 0, 0], 1, MET, DETAIL.wood), ...Array.from({ length: 6 }, (_, k) => pau([0, 0, 0], 0.92, 0.018, [0, 0, (k * PI) / 6], ME, MET)), smooth(cyl(0.06, 0.06, 0.14, 8), MA, [0, 0, 0], 1, MT, DETAIL.wood, [PI / 2, 0, 0])];
    if (o.n === 1) c.gira(q, [o.x + 0.25, 0.86, o.z], "z", 0.7); // uma ainda anda sozinha, devagar
    const p: Geo[] = o.n === 1 ? [] : mv(q, 0.25, 0, 0, 0.86);
    p.push(mad(1.35, 0.1, 0.34, [0, 0.42, 0], [0, 0, -0.08]), ...[[-0.5, 0.16], [-0.5, -0.16], [0.55, 0]].map(([x, z]) => mad(0.07, 0.44, 0.07, [x, 0.2, z], [z * 1.2, 0, x * 0.3])), ...[-0.12, 0.12].map((z) => mad(0.06, 0.56, 0.05, [0.25, 0.68, z])), vara([-0.52, 0.98, 0], 1.1, 0.02, [0, 0, 0.1]), seda(ball(0.15), [-0.58, 1.52, 0], [0.85, 1.35, 0.85]), ...carretel([-0.36, 0.62, 0.02], 0.55, o.n === 2 ? 0 : 0.9, [PI / 2, 0, 0]), fio([[-0.58, 1.4, 0], [-0.36, 0.72, 0], [0.25, 1.34, 0]], 0.008), mad(0.42, 0.07, 0.42, [-0.5, 0.4, 0.85]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.05, 0.4, 0.05, [-0.5 + a * 0.15, 0.2, 0.85 + b * 0.15]))));
    c.espalha(o.x, o.z + 0.5, 0.9, 0.5, "#cfcabb", 0.45, r() * 9);
    return p;
  },
  // meadas compridas penduradas pra secar
  "meada-varal": () => [vara([0, 2.02, -0.3], 4.2, 0.045, [0, 0, PI / 2]), ...[-2.0, 2.0].map((x) => mad(0.1, 0.12, 0.4, [x, 2.0, -0.32])), ...Array.from({ length: 9 }, (_, k) => { const x = -1.72 + k * 0.43, h = 1.05 + (k % 3) * 0.12; return [seda(new THREE.TorusGeometry(0.13, 0.045, 6, 14), [x, 1.9 - h / 2, -0.3], [1, h / 0.32, 1]), pano(0.2, 0.06, 0.12, SA, [x, 1.66 - h * 0.35, -0.3], [0, 0, 0], "#c86a50")]; }).flat()],
  "tina-lavar": () => [smooth(lathe([[0.001, 0.04], [0.62, 0.04], [0.74, 0.5], [0.66, 0.5], [0.58, 0.12]], 20), ME, [0, 0, 0], 1, MET, DETAIL.wood), ...[0.14, 0.4].map((y) => ferro(new THREE.TorusGeometry(0.63 + y * 0.22, 0.022, 5, 24), [0, y, 0], [PI / 2, 0, 0])), smooth(cyl(0.66, 0.66, 0.02, 20), "#7a9aa0", [0, 0.42, 0], 1, "#bcd4d4", DETAIL.none), seda(ball(1), [0.12, 0.42, 0.05], [0.36, 0.08, 0.26]), mel(0.12, 1.1, 0.05, [0.5, 0.62, 0.2], [0, 0, -0.5])],
  // arcos em fila no suporte; `n` = suporte menor, com falta
  "arcos-fila": (o) => { const n = o.n ? 4 : 9, w = n * 0.42; return [mel(w + 0.4, 0.1, 0.16, [0, 1.98, -0.4]), mel(w + 0.4, 0.12, 0.3, [0, 0.36, -0.34]), ...Array.from({ length: n }, (_, k) => (o.n && k === 2 ? [] : arco(-w / 2 + 0.1 + k * 0.42, 1.18, -0.3, 1.42 + (k % 3) * 0.08, k % 3 === 1 ? "#6a4030" : k % 3 ? ME : "#4e5a3a", k % 3 === 1 ? "#b87a56" : k % 3 ? MET : "#94a468"))).flat()]; },
  "bestas-fila": () => [mel(2.3, 0.12, 0.12, [0, 1.96, -0.42]), mel(2.3, 0.12, 0.12, [0, 1.16, -0.42]), ...[-0.75, 0, 0.75].flatMap((x, k) => { const y = 1.5; return [mel(0.09, 0.78, 0.09, [x, y - 0.02, -0.32], [0, 0, 0], k), tube([[x - 0.36, y + 0.2, -0.3], [x - 0.16, y + 0.34, -0.3], [x, y + 0.36, -0.3], [x + 0.16, y + 0.34, -0.3], [x + 0.36, y + 0.2, -0.3]], [0.018, 0.03, 0.036, 0.03, 0.018], "#4a4e58", "#a8b0bc", 6), fio([[x - 0.35, y + 0.2, -0.28], [x, y + 0.06, -0.26], [x + 0.35, y + 0.2, -0.28]], 0.009), ferro(new THREE.TorusGeometry(0.05, 0.012, 4, 10), [x, y + 0.45, -0.3])]; })],
  // arco na forma, entre dois calços, com a corda por amarrar
  "bancada-arco": () => [...mesa(2.7, 1.3), ...mv(arco(0, 0, 0, 1.7).slice(0, 2), -0.1, -0.1, 0, 0.92, PI / 2, PI / 2), ...[-0.62, 0.62].map((x) => mad(0.16, 0.16, 0.3, [x, 0.93, -0.1])), ...rolo(0.95, 0.3, 0.9, 0.14, 2), ferro(box(0.06, 0.03, 0.34, 0.008), [-0.9, 0.88, 0.32], [0, 0.6, 0]), smooth(cyl(0.09, 0.08, 0.16, 10), "#6a5a48", [0.95, 0.94, -0.35], 1, "#a8967c", DETAIL.none), pau([0.95, 1.1, -0.35], 0.26, 0.014, [0.2, 0, 0.3], "#c8b48a", "#f0e4c4"), ...Array.from({ length: 6 }, (_, k) => chato(box(0.12, 0.01, 0.04), "#d8b880", [-0.5 + k * 0.2, 0.87, 0.42 + (k % 2) * 0.08], [0, k, 0]))],
  // a prova: a corda no cavalete segurando a pedra maior de todas
  "prova-peso": () => [...[-0.8, 0.8].flatMap((x) => [-0.35, 0.35].map((z) => mad(0.13, 2.1, 0.13, [x, 1.02, z], [z * 0.28, 0, 0]))), mel(2.0, 0.2, 0.2, [0, 2.06, 0]), fio([[0, 2.0, 0], [0, 1.1, 0]], 0.026), ferro(new THREE.TorusGeometry(0.09, 0.024, 6, 14), [0, 1.06, 0]), pedra(0.9, 0.62, 0.72, [0, 0.66, 0], [0, 0.3, 0]), ...[0, 1, 2, 3].map((k) => risco(0.03, 0.14, [-0.18 + k * 0.1, 0.72, 0.4], "#efe6d2"))],
  "barril-flecha": (o, _c, r) => [smooth(lathe([[0.001, 0], [0.26, 0], [0.32, 0.34], [0.27, 0.68], [0.22, 0.68], [0.001, 0.6]], 14), MA, [0, 0, 0], 1, MT, DETAIL.wood), ...[0.14, 0.52].map((y) => ferro(new THREE.TorusGeometry(0.3, 0.018, 5, 18), [0, y, 0], [PI / 2, 0, 0])), ...Array.from({ length: o.n ? 4 : 11 }, () => flecha([(r() - 0.5) * 0.28, 0.82, (r() - 0.5) * 0.28], [(r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3])).flat()],
  // cervo de palha, com flecha no lugar certo
  "cervo-alvo": () => [...[[-0.42, 0.16], [-0.42, -0.16], [0.4, 0.16], [0.4, -0.16]].map(([x, z]) => vara([x, 0.36, z], 0.74, 0.04)), smooth(ball(1), "#a8843e", [0, 0.92, 0], [0.62, 0.3, 0.26], "#e4c47c", DETAIL.cloth), smooth(cyl(0.12, 0.18, 0.56, 10), "#a8843e", [0.62, 1.24, 0], 1, "#e4c47c", DETAIL.cloth, [0, 0, -0.5]), smooth(ball(1), "#a8843e", [0.86, 1.52, 0], [0.24, 0.13, 0.12], "#e4c47c", DETAIL.cloth), ...[-0.3, 0, 0.3].map((x) => smooth(new THREE.TorusGeometry(0.29, 0.024, 5, 16), COU, [x, 0.92, 0], [0.9, 1, 1], COT, DETAIL.none, [0, PI / 2, 0])), ...[-1, 1].flatMap((s) => [pau([0.78, 1.8, s * 0.16], 0.5, 0.02, [s * 0.5, 0, 0.2], "#8a6a44", "#c8a474"), pau([0.72, 1.86, s * 0.28], 0.24, 0.014, [s * 1.1, 0, 0], "#8a6a44", "#c8a474")]), chato(cyl(0.12, 0.12, 0.01, 14), "#b83a2e", [0.12, 0.96, 0.27], [PI / 2, 0, 0]), ...flecha([0.12, 0.96, 0.6], [-PI / 2, 0, 0], 0.7), ...flecha([0.2, 0.9, 0.6], [-PI / 2 + 0.12, 0, 0], 0.7)],

  // ================================================================= o viveiro
  // corda de guizo na altura da mão: cada tratador tinha o seu toque
  guizos: () => [vara([0, 1.5, -0.34], 2.9, 0.03, [0, 0, PI / 2]), ...Array.from({ length: 9 }, (_, k) => { const x = -1.24 + k * 0.31, h = 0.24 + (k % 3) * 0.09; return [couro(0.05, h, 0.02, [x, 1.5 - h / 2, -0.32]), bronze(ball(0.065), [x, 1.44 - h, -0.3]), chato(box(0.06, 0.014, 0.02), "#2a1e10", [x, 1.42 - h, -0.24])]; }).flat()],
  "balde-sal": () => [smooth(lathe([[0.001, 0.02], [0.22, 0.02], [0.28, 0.4], [0.24, 0.4], [0.18, 0.08]], 14), ME, [0, 0, 0], 1, MET, DETAIL.wood), smooth(ball(1), "#d8d4c8", [0, 0.32, 0], [0.23, 0.12, 0.23], "#ffffff", DETAIL.none), ferro(new THREE.TorusGeometry(0.25, 0.012, 4, 16, PI), [0, 0.4, 0], [0.5, 0, 0]), smooth(ball(1), "#d8d4c8", [0.62, 0.12, 0.2], [0.24, 0.16, 0.2], "#ffffff", DETAIL.none)],
  "placa-nomes": (_o, _c, r) => [mel(1.5, 1.0, 0.06, [0, 1.5, -0.44]), ...[1.92, 1.08].map((y) => mad(1.6, 0.08, 0.08, [0, y, -0.42])), ...Array.from({ length: 5 }, (_, k) => [risco(0.34 + r() * 0.2, 0.045, [-0.36, 1.78 - k * 0.15, -0.4], "#2c2018"), risco(0.3 + r() * 0.24, 0.02, [0.34, 1.78 - k * 0.15, -0.4], "#6a4a34"), chato(ball(0.024), "#b8543c", [-0.66, 1.78 - k * 0.15, -0.4])]).flat()],
  dentada: (o, c) => (c.espalha(o.x, o.z, 0.8, 0.7, "#4a3a2c", 0.4, o.x), [...boca(0, 1.05), ...Array.from({ length: 4 }, (_, k) => ferro(new THREE.TorusGeometry(0.05, 0.014, 4, 8), [0.5 + k * 0.08, 0.03, 0.1 * (k % 2)], [k % 2 ? PI / 2 : 0.4, 0, 0]))]),
  // a que pegou o soldado: fechada, com a bota dentro e o cadarço desamarrado
  "bota-valente": () => [...boca(0.82, 1.1), couro(0.16, 0.42, 0.2, [0, 0.28, 0], [0, 0, 0.12]), couro(0.16, 0.13, 0.38, [0, 0.08, 0.14]), ...[0, 1, 2].map((k) => fio([[-0.06, 0.24 + k * 0.08, 0.12], [0.06, 0.26 + k * 0.08, 0.12]], 0.008)), fio([[0.06, 0.42, 0.12], [0.24, 0.2, 0.24], [0.34, 0.02, 0.4]], 0.008), smooth(ball(1), "#4a1c16", [0.14, 0.01, 0.2], [0.3, 0.02, 0.2], "#6a2a20", DETAIL.none)],
  // fosso com a tampa de galho meio caída; embaixo, a ponta das estacas
  fosso: (_o, _c, r) => [chato(box(1.7, 0.02, 1.7, 0.01), "#0c0907", [0, 0.012, 0]), ...[-1, 1].flatMap((s) => [pedra(1.95, 0.16, 0.16, [0, 0.07, s * 0.92], [0, 0, 0], "#6e665c", "#a89c8a"), pedra(0.16, 0.16, 1.7, [s * 0.92, 0.07, 0], [0, 0, 0], "#6e665c", "#a89c8a")]), ...Array.from({ length: 9 }, (_, k) => smooth(new THREE.ConeGeometry(0.06, 0.5, 6), "#6a5236", [-0.5 + (k % 3) * 0.5, 0.2, -0.5 + Math.floor(k / 3) * 0.5], 1, "#e8cc94", DETAIL.wood, [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2])), ...Array.from({ length: 5 }, (_, k) => vara([-0.5 + k * 0.22, 0.26, 0.55 + (k % 2) * 0.1], 1.4, 0.026, [PI / 2 - 0.2, 0, (r() - 0.5) * 0.7]))],
  "bancada-quirino": () => [...mesa(2.0, 1.0), pc(box(1.0, 0.015, 0.7, 0.004), "#b8a47c", [-0.36, 0.86, 0], { tex: 0, top: "#ecdcb4", r: [0, 0.08, 0] }), ...Array.from({ length: 12 }, (_, k) => chato(new THREE.TorusGeometry(0.03, 0.008, 4, 8), SA, [-0.72 + (k % 6) * 0.14, 0.88, -0.18 + Math.floor(k / 6) * 0.3 + (k % 2) * 0.06], [PI / 2, 0, 0])), ...mv(boca(0.35, 0.6), 0.62, 0, 0.4, 0.86), ferro(box(0.05, 0.04, 0.4, 0.01), [0.3, 0.88, 0.36], [0, 1.1, 0]), ...rolo(-0.8, 0.9, 0.05, 0.24, 2)],
  "rede-teto": () => { const q: Geo[] = [], h = (x: number, z: number): V3 => [x, 2.15 - 0.55 * (1 - (x * x) / 2.2) * (1 - (z * z) / 1.2) - (z > 0.4 ? 0.1 : 0), -0.3 + z]; for (let k = 0; k <= 7; k++) { const x = -1.4 + k * 0.4; q.push(corda([h(x, -0.2), h(x + 0.1, 0.3), h(x, 0.9)], 0.014)); } for (let k = 0; k <= 4; k++) q.push(corda(Array.from({ length: 8 }, (_, i) => h(-1.4 + i * 0.4, -0.2 + k * 0.28)), 0.014)); for (let k = 0; k < 5; k++) { const p = h(-1.2 + k * 0.6, 0.9); q.push(smooth(ball(0.06), "#6e665c", [p[0], p[1] - 0.08, p[2]], 1, "#a89c8a")); } return q; },
  // cogumelo de miolo aceso: verde-água, no canto úmido
  "lume-chao"(o, c, r) { const k = o.n ?? 1, q: Geo[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(), d = i ? 0.42 * k : 0; q.push(...chapeu(cos(a) * d, sin(a) * d, (i ? 0.4 + r() * 0.3 : 0.86) * k, Math.round(o.x * 7) + i, true)); } c.luz(o.x, 0.6, o.z + 0.2, 4.2 * k); return q; },
  // a renda: um desenho só, da parede à porta. Dezoito mãos abertas em roda, e a malha que liga uma na outra
  renda(o, c) {
    c.espalha(o.x, o.z, 6.6, 5.6, "#cfcabb", 0.3, 5), c.luz(o.x, 1.4, o.z, 7);
    const q: Geo[] = [], Y = 0.032, L = (a: [number, number], b: [number, number], e = 0.05) => q.push(chato(box(hypot(b[0] - a[0], b[1] - a[1]), 0.01, e), FIT, [(a[0] + b[0]) / 2, Y, (a[1] + b[1]) / 2], [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]));
    const P = (R: number, a: number): [number, number] => [cos(a) * R * 1.12, sin(a) * R * 0.92];
    for (const [R, n, e] of [[1.0, 18, 0.05], [2.1, 27, 0.05], [3.3, 36, 0.05], [4.9, 45, 0.07], [5.9, 54, 0.09]]) for (let k = 0; k < n; k++) L(P(R, (k / n) * 2 * PI), P(R, ((k + 1) / n) * 2 * PI), e);
    for (let k = 0; k < 36; k++) { const a = (k / 36) * 2 * PI; L(P(k % 2 ? 0.2 : 1, a), P(3.3, a + (k % 2 ? 0.09 : -0.09)), 0.028); L(P(4.9, a), P(5.9, a + 0.0872), 0.028), L(P(4.9, a), P(5.9, a - 0.0872), 0.028); }
    for (let k = 0; k < 18; k++) { const a = (k / 18) * 2 * PI, m = P(3.95, a); for (let f = -2; f <= 2; f++) { const g = a + f * 0.052; L(P(3.95, a + f * 0.026), P(4.62 - Math.abs(f) * 0.12, g), 0.075); } q.push(chato(cyl(0.2, 0.2, 0.012, 10), FIT, [m[0], Y, m[1]])); L(P(3.3, a), m, 0.1), L(m, P(3.75, a + 0.1), 0.07); }
    return q;
  },
  // coluna de fio torcido que segura o teto
  "coluna-fio": (_o, _c, r) => { const q: Geo[] = []; for (let k = 0; k < 8; k++) { const a0 = (k / 8) * 2 * PI + r() * 0.3, pts = Array.from({ length: 7 }, (_, i): V3 => { const t = i / 6, R = 0.18 + 0.5 * (2 * t - 1) ** 4, a = a0 + t * 2.4; return [cos(a) * R, t * 2.4, sin(a) * R]; }); q.push(tube(pts, pts.map(() => 0.1), FI, FIT, 6, 0, DETAIL.cloth)); } return q; },
  // o canto dela: almofada funda de fio e, em volta, tudo o que ela ganhou e guardou
  "ninho-rendeira": (_o, _c, r) => [seda(ball(1), [0, 0.02, 0], [2.0, 0.34, 1.1]), seda(ball(1), [0, 0.18, -0.3], [1.5, 0.3, 0.7]), ...Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * 2 * PI; return seda(ball(1), [cos(a) * 1.8, 0.1, sin(a) * 0.95], [0.36, 0.2, 0.26]); }), ...Array.from({ length: 5 }, (_, k) => bronze(ball(0.07), [-1.3 + k * 0.62, 0.32, 0.62 + (r() - 0.5) * 0.2])), couro(0.2, 0.05, 0.26, [0.7, 0.36, 0.3], [0, 0.6, 0]), ...fitaDe([-0.6, 0.36, 0.3], SA)],
  // baia baixa, só pra marcar de quem é o lugar, com o cocho e a placa do nome
  "baia-aranha": (o) => [...[-1.2, 0, 1.2].map((x) => mad(0.14, 0.8, 0.14, [x, 0.4, -0.3])), ...[0.3, 0.62].map((y) => mel(2.6, 0.12, 0.07, [0, y, -0.3])), mel(0.66, 0.24, 0.05, [0, 0.96, -0.3], [-0.1, 0, 0]), risco(0.42 - (o.n ?? 0) * 0.06, 0.05, [0, 0.97, -0.26], "#2c2018"), mad(0.9, 0.2, 0.36, [-0.6, 0.12, 0.1]), ...osso(-0.6, 0.1, 0.5, 0.6).map((g) => g.translate(0, 0.2, 0))],
  // fio que desce do teto com um pingo na ponta: enfeite que se mexe
  "fios-teto"(o, c, r) { for (let k = 0; k < 7; k++) { const h = 0.7 + r() * 0.8, x = (k - 3) * 0.62 + (r() - 0.5) * 0.3, z = (r() - 0.5) * 1.6; c.gira([fio([[0, 0, 0], [0.01, -h, 0]], 0.009), seda(ball(0.05 + r() * 0.05), [0.01, -h, 0], [1, 1.5, 1])], [o.x + x, 2.45, o.z + z], "balanca", 0.5 + r() * 0.5); } return []; },
  "ganchos-cervo": () => [mad(4.6, 0.18, 0.16, [0, 2.0, -0.36]), ...Array.from({ length: 8 }, (_, k) => [ferro(cyl(0.012, 0.012, 0.3, 5), [-2.0 + k * 0.57, 1.8, -0.28]), ferro(new THREE.TorusGeometry(0.09, 0.02, 5, 12, 4.4), [-2.0 + k * 0.57 + 0.03, 1.58, -0.28], [0, 0, 2.4])]).flat(), ...Array.from({ length: 11 }, (_, k) => risco(0.025, 0.2, [1.15 + (k % 6) * 0.1, 1.2 - Math.floor(k / 6) * 0.28, -0.45]))],
  "ossada-cervo": (o) => [...cranio([0, 0.02, 0.2], 0.5, 1.1), ...[-1, 1].flatMap((s) => [smooth(cyl(0.02, 0.034, 0.5, 6), OS, [s * 0.2, 0.42, 0.1], 1, OST, DETAIL.none, [-0.2, 0, -s * 0.5]), smooth(cyl(0.012, 0.02, 0.26, 5), OS, [s * 0.34, 0.56, 0.16], 1, OST, DETAIL.none, [0.5, 0, -s * 1.1])]), ...[0, 1, 2, 3].flatMap((k) => osso((k - 1.5) * 0.36, -0.3 + (k % 2) * 0.24, k * 1.3 + o.x, 0.8)), ...[0, 1, 2].map((k) => smooth(new THREE.TorusGeometry(0.22, 0.022, 5, 14, 3.6), OS, [-0.7 + k * 0.17, 0.16, -0.1], 1, OST, DETAIL.none, [0, PI / 2, 0]))],
  // o cervo que chegou no décimo segundo dia: enrolado inteiro, só o galho de fora, com o bilhete
  "ultimo-cervo": () => [...casulo([0, 0.5, 0], 1.45, 31, [0, 0, PI / 2]), ...[-1, 1].flatMap((s) => [pau([1.5, 0.86, s * 0.2], 0.7, 0.026, [s * 0.5, 0, -0.5], OS, OST), pau([1.72, 1.0, s * 0.34], 0.34, 0.018, [s * 1.0, 0, -0.9], OS, OST)]), mel(0.02, 0.3, 0.24, [0.2, 0.86, 0.46], [0.5, 0, 0]), risco(0.2, 0.03, [0.2, 0.98, 0.54], "#2c2018"), fio([[0.2, 1.0, 0.4], [0.1, 0.9, 0.2]], 0.01)],
  // ninhada: ovos de seda em cacho, claros por dentro
  ovos(o, c, r) { const k = o.n ?? 1, q: Geo[] = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.62 * k * Math.sqrt(i / 15), s = (0.2 + r() * 0.1) * k; q.push(seda(ball(1), [cos(a) * d, s * 0.95 + (0.62 * k - d) * 0.34, sin(a) * d], [s, s * 1.25, s])); if (i % 4 === 1) q.push(chato(ball(s * 0.42), "#f0ecc8", [cos(a) * d, s + (0.62 * k - d) * 0.34, sin(a) * d + s * 0.72])); } for (let i = 0; i < 7; i++) { const a = i * 0.9; q.push(fio([[cos(a) * 0.4 * k, 0.4 * k, sin(a) * 0.4 * k], [cos(a) * 1.15 * k, 0.03, sin(a) * 1.0 * k]], 0.016)); } c.luz(o.x, 0.6, o.z + 0.5, 2.6); return q; },
  // corda de mão no caminho da descida, com um nó a cada braça
  "corda-guia": () => [...[-3, 0, 3].map((x) => mad(0.12, 0.96, 0.12, [x, 0.48, 0])), corda([[-3, 0.92, 0], [-1.5, 0.74, 0], [0, 0.92, 0], [1.5, 0.74, 0], [3, 0.92, 0]], 0.03), ...[-2.2, -0.8, 0.8, 2.2].map((x) => smooth(ball(0.06), "#8a7448", [x, 0.8, 0], 1, "#b89c68", DETAIL.none))],

  // ================================================================= o dormitório
  // dezoito placas em arco e uma seta que parou na última
  "quadro-turno": (_o, _c, r) => [mel(3.6, 1.1, 0.07, [0, 1.5, -0.44]), ...[2.06, 0.94].map((y) => mad(3.8, 0.1, 0.1, [0, y, -0.42])), ...Array.from({ length: 18 }, (_, k) => { const x = -1.5 + (k % 9) * 0.375, y = k > 8 ? 1.26 : 1.76, f = k === 17; return [pc(box(0.31, 0.3, 0.03, 0.01), f ? "#8a3a2a" : "#c8b48a", [x, y, -0.39], { tex: 0, top: f ? "#c86a50" : "#efe0b8" }), risco(0.2, 0.022, [x, y + 0.06, -0.37], "#2c2018"), risco(0.1 + r() * 0.08, 0.014, [x, y - 0.02, -0.37], "#6a4a34"), ...(k < 17 ? [risco(0.03, 0.1, [x + 0.08, y - 0.08, -0.37], "#3a6a3a", 0.7), risco(0.03, 0.05, [x + 0.03, y - 0.1, -0.37], "#3a6a3a", -0.7)] : [])]; }).flat(), ferro(new THREE.ConeGeometry(0.07, 0.2, 4), [1.5, 1.0, -0.36])],
  "anos-parede": (_o, _c, r) => Array.from({ length: 60 }, (_, k) => risco(0.022, (k < 17 ? 0.14 + r() * 0.12 : 0.18), [-1.1 + (k % 20) * 0.115 + (k < 17 ? (r() - 0.5) * 0.03 : 0), 1.94 - Math.floor(k / 20) * 0.32, -0.455], k < 17 ? "#ece2cc" : "#d8a898", k < 17 ? (r() - 0.5) * 0.4 : 0)),
  // mapa da mata com quarenta alfinetes e um fio saindo de cada um, pra lugar nenhum
  "mesa-busca": (_o, _c, r) => [...mesa(2.9, 1.8), pc(box(2.4, 0.015, 1.4, 0.004), "#b8a47c", [0, 0.86, 0], { tex: 0, top: "#ecdcb4" }), ...Array.from({ length: 12 }, () => smooth(new THREE.ConeGeometry(0.05, 0.03, 5), "#5a7048", [(r() - 0.5) * 2, 0.88, (r() - 0.5) * 1.1], 1, "#7a9460")), ...Array.from({ length: 40 }, () => { const x = (r() - 0.5) * 2.1, z = (r() - 0.5) * 1.15, a = r() * 6.28; return [pau([x, 0.92, z], 0.12, 0.007, [0, 0, 0], "#4a4e58", "#a8b0bc"), chato(ball(0.02), "#d84a34", [x, 0.985, z]), fio([[x, 0.97, z], [x + cos(a) * 0.18, 0.9, z + sin(a) * 0.18], [x + cos(a) * 0.3, 0.875, z + sin(a) * 0.3]], 0.005)]; }).flat()],
  "pilha-mapa": (_o, _c, r) => Array.from({ length: 9 }, (_, k) => smooth(cyl(0.05, 0.05, 0.9 + r() * 0.3, 8), "#c0ac80", [(k % 4) * 0.12 - 0.2, 0.06 + Math.floor(k / 4) * 0.1, (r() - 0.5) * 0.1], 1, "#efe0b8", DETAIL.none, [PI / 2, 0, (r() - 0.5) * 0.2])),
  leito(o, c, i) { void i; c.espalha(o.x, o.z + 0.4, 0.9, 0.9, "#cfcabb", 0.35, o.x + o.z); return LEITO(o.n ?? 1); },
  // os do fundo: em pé, encostados, com a mesma placa
  "casulo-parede": (o) => [...casulo([0, 1.0, -0.16], 1.12, o.n ?? 1, [0.05, o.n ?? 0, 0]), ...[0.5, 1.4].map((y) => fio([[-0.6, y + 0.1, -0.46], [-0.3, y, 0.1], [0.3, y, 0.1], [0.6, y + 0.1, -0.46]], 0.02)), mel(0.44, 0.22, 0.04, [0, 0.16, 0.32], [-0.5, 0, 0]), risco(0.3, 0.02, [0, 0.2, 0.33], "#2c2018")],
  // o Valente: aberto do peito pra cima, a perna sem bota na tala, manta da milícia dobrada
  "casulo-valente": () => [...LEITO(41, "vazio"), ...casulo([0, 0.6, 0.34], 0.82, 41, [-PI / 2, 0, 0]), smooth(ball(0.15), "#c89468", [0, 0.68, -0.66], [0.9, 1, 1.08], "#e8b88a"), smooth(ball(0.155), "#4a3020", [0, 0.7, -0.72], [0.95, 0.92, 1.0], "#6a4a30"), pano(0.62, 0.2, 0.4, "#3a5070", [0, 0.6, -0.36], [0, 0, 0], "#7a98c0"), pano(0.6, 0.1, 0.34, "#d8d0bc", [0, 0.52, -0.72], [0, 0, 0], "#fbf6ea"), ...[-0.1, 0.1].map((x) => mel(0.04, 0.04, 0.7, [0.26 + x, 0.74, 0.86])), couro(0.17, 0.34, 0.2, [-0.75, 0.18, 0.7]), couro(0.17, 0.12, 0.36, [-0.75, 0.06, 0.8])],
  "prateleira-remedio": (_o, _c, r) => [...[-1.1, 1.1].map((x) => mad(0.1, 2.0, 0.36, [x, 1.0, -0.28])), ...[0.5, 1.05, 1.6].map((y) => mel(2.3, 0.07, 0.38, [0, y, -0.28])), ...Array.from({ length: 16 }, (_, k) => { const x = -0.92 + (k % 6) * 0.37, y = 1.68 - Math.floor(k / 6) * 0.55; return k % 5 === 4 ? rolo(x, -0.26, y - 0.02, 0.08, 1) : [smooth(lathe([[0.001, 0], [0.07, 0], [0.085, 0.12], [0.035, 0.2], [0.045, 0.24], [0.001, 0.24]], 10), ["#5a7a5a", "#8a5a3a", "#4a6a8a", "#a89a78"][Math.floor(r() * 4)], [x, y - 0.04, -0.26], 1, "#e0e8d8")]; }).flat()],
  bacia: () => [mad(0.5, 0.08, 0.5, [0, 0.62, 0]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.06, 0.62, 0.06, [a * 0.18, 0.31, b * 0.18]))), bronze(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 16), [0, 0.72, 0]), smooth(cyl(0.21, 0.21, 0.01, 16), "#8ab0b4", [0, 0.775, 0], 1, "#cfe4e4", DETAIL.none), pano(0.2, 0.05, 0.34, "#d8d0bc", [0.2, 0.78, 0.02], [0, 0, -0.5], "#fbf6ea")],
  // cadeira de quem vela, com a almofada gasta
  "cadeira-vela": () => [mel(0.52, 0.08, 0.5, [0, 0.46, 0]), ...[-1, 1].flatMap((a) => [mad(0.07, 0.46, 0.07, [a * 0.21, 0.23, 0.2]), mad(0.07, 1.16, 0.07, [a * 0.21, 0.58, -0.22])]), ...[0.74, 0.92, 1.08].map((y) => mel(0.44, 0.07, 0.04, [0, y, -0.22])), pano(0.44, 0.08, 0.42, SA, [0, 0.53, 0], [0, 0, 0], "#a86450"), pano(0.5, 0.44, 0.05, "#6a7080", [0, 0.86, -0.17], [0.06, 0, 0], "#a8b0c0")],
  // prateleira com dez dos quarenta: vidro que brilha, pavio nenhum
  "lampioes-quarenta": (o, c) => (c.luz(o.x, 1.3, o.z + 0.6, 3.6), [...[1.62, 0.86].flatMap((y) => [mel(3.3, 0.08, 0.42, [0, y, -0.26]), ...[-1.4, 1.4].map((x) => mad(0.08, 0.24, 0.3, [x, y - 0.14, -0.3]))]), ...Array.from({ length: 10 }, (_, k) => lampiao([-1.28 + (k % 5) * 0.64, k > 4 ? 1.08 : 1.84, -0.24])).flat()]),
  // a cama da última: esticada, travesseiro, e a placa sem recado
  "leito-vazio": () => [...LEITO(18, "vazio"), seda(ball(1), [0, 0.46, 0], [0.4, 0.07, 0.9]), pano(0.56, 0.12, 0.34, "#e0dac8", [0, 0.56, -0.74], [0, 0, 0], "#ffffff"), pano(0.7, 0.05, 0.7, "#8a8fa4", [0, 0.54, 0.5], [0, 0, 0], "#c0c6d8")],
  "mesa-pano": () => [...mesa(1.5, 0.8), ...lampiao([-0.3, 1.04, 0]), pano(0.5, 0.05, 0.36, "#d8d0bc", [0.3, 0.88, 0.04], [0, 0.3, 0], "#fbf6ea"), pano(0.36, 0.3, 0.04, "#d8d0bc", [0.4, 0.68, 0.41], [0, 0, 0], "#fbf6ea"), smooth(cyl(0.08, 0.07, 0.14, 10), "#a89a78", [0.62, 0.94, -0.2], 1, "#dccfa8", DETAIL.none), mad(0.44, 0.08, 0.44, [0, 0.44, 0.8]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mad(0.06, 0.44, 0.06, [a * 0.17, 0.22, 0.8 + b * 0.17])))],
};
function fitaDe(p: V3, c: string): Geo[] { return [0, 1, 2].map((k) => pano(0.05, 0.02, 0.5, c, [p[0] + k * 0.05, p[1], p[2] + k * 0.03], [0, k * 0.5, 0], "#c86a50")); }

export const doCasulos = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraCasulos]?.(o, c, r, i) ?? null;
