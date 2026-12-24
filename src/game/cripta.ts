import * as THREE from "three";
import type { Obra, ObraCripta } from "../sim/data/mina";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { tube } from "./flora";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas da Cripta da Vila Velha. A planta e o motivo de cada uma estão em sim/data/cripta.ts.
// Duas mãos: a cantaria clara do império; e, por cima dela, sessenta anos de cera escorrida, refeita e escorrida de novo.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const FE = "#4b4c56", FT = "#6d6f7c", BR = "#8a6a34", BRT = "#d2ac5c", CE = "#d8ccaa", CET = "#f6eed4", ES = "#4a3426", EST = "#6e5038", PE = "#8a867e", PET = "#b8b4aa", LI = "#c8c0ae", LIT = "#ece6d6", OS = "#cfc3a4", OST = "#ece2c8", HA = "#4c4a58", HAT = "#6c6a7c";
export const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = FE, t = FT) => pc(g, c, p, { surf: SURF.ferro, top: t, r });
export const bronze = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => ferro(g, p, r, BR, BRT);
export const pedra = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], c = PE, t = PET, seed = 1) => pc(box(w, h, d, 0.035), c, p, { surf: SURF.cantaria, top: t, r, seed });
export const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
export const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });
const cera = (g: Geo, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => smooth(g, CE, p, s, CET, DETAIL.none, r);
const disco = () => new THREE.SphereGeometry(1, 26, 8);
// pedra lisa, sem fiada: tampa, estátua
export const lisa = (g: Geo, p: V3, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], c = "#a29e94", t = "#d6d2c6") => pc(g, c, p, { tex: 0, top: t, r, s, vary: 0.06 });
export const corda = (pts: V3[], r = 0.018): Geo => tube(pts, pts.map(() => r), "#8a7448", "#b89c68", 6);
const rosto = (p: V3, k = 1): Geo[] => [chato(ball(0.05 * k), "#1c1614", [p[0] - 0.045 * k, p[1] + 0.02 * k, p[2] + 0.1 * k]), chato(ball(0.05 * k), "#1c1614", [p[0] + 0.045 * k, p[1] + 0.02 * k, p[2] + 0.1 * k])];
export const cranio = (p: V3, ry = 0, k = 1): Geo[] => mv([smooth(ball(0.13 * k), OS, [0, 0.13 * k, 0], [0.9, 0.95, 1.05], OST), pc(box(0.13 * k, 0.07 * k, 0.1 * k, 0.02), OS, [0, 0.03 * k, 0.06 * k], { tex: 0, top: OST }), ...rosto([0, 0.12 * k, 0], k * 0.72)], p[0], p[2], ry, p[1]);
// vela de verdade: corpo, cera escorrida e o pavio
export const vela = (x: number, y: number, z: number, h: number, r = 0.032, k = 0): Geo[] => [cera(cyl(r, r * 1.08, h, 9), [x, y + h / 2, z]), cera(ball(r * 1.25), [x, y + h, z], [1, 0.35, 1]), ...(k % 3 ? [cera(cyl(r * 0.36, r * 0.5, h * 0.5, 6), [x + cos(k) * r, y + h * 0.7, z + sin(k) * r])] : []), chato(cyl(0.005, 0.005, 0.035, 4), "#1c1614", [x, y + h + 0.018, z])];
// folha de cera no chão ou na borda de um móvel
const escorre = (w: number, n: number, y: number, z: number, r: () => number): Geo[] => Array.from({ length: n }, (_, i) => { const h = 0.1 + r() * 0.34; return cera(cyl(0.022, 0.012, h, 6), [(i / Math.max(1, n - 1) - 0.5) * w, y - h / 2, z]); });

const DES: Record<ObraCripta, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= o trabalho
  // a escada vista de baixo: o sino pendurado lá em cima, amassado por dentro, e o dia entrando pela beirada
  "escada-sino"(o, c) {
    c.claro(o.x, o.z - 1.8, 4.4, 6.4, 0.85), c.luz(o.x, 1.4, o.z - 1.2, 6.4);
    const p: Geo[] = [];
    for (let i = 0; i < 5; i++) p.push(pedra(3.7, 0.24 * (i + 1), 0.34, [0, 0.12 * (i + 1), -0.1 + i * 0.32], [0, 0, 0], PE, PET, i));
    for (const s of [-1, 1]) p.push(pedra(0.4, 1.7, 1.9, [s * 2.05, 0.85, 0.5], [0, 0, 0], "#7d796f", "#a8a498", s + 4));
    p.push(smooth(lathe([[1.5, 0], [1.42, 0.12], [1.12, 0.62], [0.98, 0.9], [0.9, 0.9], [1.05, 0.6], [1.36, 0.02]], 30), "#6a5a3a", [0, 1.95, 1.0], 1, "#b09a62", DETAIL.metal, [0.16, 0, 0.05]));
    // as marcas da batida: bronze claro onde o castiçal pegou
    for (let k = 0; k < 9; k++) { const a = -2.2 + k * 0.17; p.push(smooth(ball(0.09), "#c8a85a", [sin(a) * 1.2, 2.24 + (k % 3) * 0.1, 1.0 + cos(a) * 1.2], [1, 0.8, 0.5], "#f0d890", DETAIL.metal, [0, a, 0])); }
    return p;
  },
  // grade de ferro de duas folhas, uma aberta
  grade(_o, _c) {
    const folha = (s: number, a: number): Geo[] => mv([...Array.from({ length: 6 }, (_, i) => ferro(cyl(0.022, 0.022, 1.95, 7), [s * (0.14 + i * 0.27), 0.99, 0])), ...[0.14, 1.0, 1.84].map((y) => ferro(box(1.66, 0.06, 0.05, 0.01), [s * 0.82, y, 0])), ...Array.from({ length: 6 }, (_, i) => ferro(new THREE.ConeGeometry(0.035, 0.16, 6), [s * (0.14 + i * 0.27), 2.04, 0])), ...(s > 0 ? [ferro(box(0.18, 0.24, 0.1, 0.02), [0.12, 1.02, 0.04], [0, 0, 0], BR, BRT), bronze(new THREE.TorusGeometry(0.05, 0.012, 5, 12), [0.12, 1.02, 0.16])] : [])].map((g) => g.translate(-s * 1.68, 0, 0)), s * 1.98, 0, a);
    return [...folha(1, 1.35), ...folha(-1, -1.15), ...[-1, 1].map((s) => pedra(0.34, 2.2, 0.4, [s * 2.02, 1.1, 0]))];
  },
  // círio de pé: é a luz da casa. Chama azul, que não esquenta
  cirio(o, c, r) {
    const h = 1.02 + r() * 0.16;
    c.chama(o.x, h + 0.5, o.z, 5.4, 0.62, true);
    return [ferro(cyl(0.028, 0.034, h, 8), [0, h / 2 + 0.05, 0]), ...[0, 1, 2].map((k) => ferro(box(0.3, 0.05, 0.05, 0.01), [cos(k * 2.09) * 0.14, 0.05, sin(k * 2.09) * 0.14], [0, -k * 2.09, 0])), ferro(lathe([[0.001, 0], [0.13, 0.02], [0.16, 0.06], [0.14, 0.05]], 14), [0, h + 0.03, 0]), ...[0.4, 0.7].map((y) => ferro(ball(0.05), [0, y, 0])), ...vela(0, h + 0.06, 0, 0.34, 0.06, 1), ...Array.from({ length: 6 }, (_, k) => { const a = k * 1.05 + r(), l = 0.12 + r() * 0.3; return cera(cyl(0.024, 0.01, l, 6), [cos(a) * 0.135, h + 0.05 - l / 2, sin(a) * 0.135]); }), cera(ball(0.24), [0.05, 0.02, 0.04], [1.2, 0.14, 1])];
  },
  pia: () => [pedra(0.5, 0.12, 0.5, [0, 0.06, 0]), smooth(cyl(0.13, 0.17, 0.72, 12), PE, [0, 0.46, 0], 1, PET), smooth(lathe([[0.1, 0], [0.32, 0.12], [0.4, 0.28], [0.34, 0.28], [0.24, 0.16], [0.001, 0.12]], 18), PE, [0, 0.8, 0], 1, PET), cera(cyl(0.31, 0.31, 0.03, 16), [0, 1.03, 0])],
  // o castiçal de bater no sino, gasto até o toco
  "castical-gasto": (_o, _c, r) => [viga(0.8, 0.09, 0.4, [0, 0.4, 0], [0, 0, 0], ES, EST), ...[-0.3, 0.3].map((x) => viga(0.08, 0.38, 0.3, [x, 0.19, 0], [0, 0, 0], ES, EST)), ...[0, 1, 2, 3].map((k) => bronze(cyl(0.03, 0.045, 0.22 + k * 0.07, 9), [-0.26 + k * 0.17, 0.48, (r() - 0.5) * 0.1], [PI / 2, 0, 0.5 + k * 0.3]))],
  "banco-igreja"(_o, _c, r) {
    const p: Geo[] = [viga(1.8, 0.07, 0.4, [0, 0.45, 0], [0, 0, 0], ES, EST), viga(1.8, 0.42, 0.06, [0, 0.76, -0.2], [-0.12, 0, 0], ES, EST), viga(1.7, 0.05, 0.16, [0, 0.14, 0.42], [0.2, 0, 0], ES, EST), ...[-0.84, 0.84].map((x) => viga(0.08, 0.98, 0.5, [x, 0.49, -0.02], [0, 0, 0], ES, EST))];
    if (r() < 0.6) p.push(...vela(-0.7 + r() * 1.3, 0.98, -0.22, 0.07 + r() * 0.08, 0.03, 2));
    return p;
  },
  // tacho de derreter, em cima de brasa azul
  tacho(o, c, r) {
    c.chama(o.x, 0.24, o.z + 0.1, 4.6, 0.8, true);
    return [pedra(1.5, 0.3, 1.2, [0, 0.13, 0]), ...[-1, 1].map((s) => pedra(0.3, 0.42, 1, [s * 0.55, 0.42, 0])), ferro(lathe([[0.001, 0], [0.36, 0.05], [0.52, 0.24], [0.54, 0.48], [0.6, 0.52], [0.5, 0.5]], 20), [0, 0.56, 0]), cera(cyl(0.5, 0.5, 0.03, 20), [0, 0.98, 0]), cera(ball(0.1), [0.18, 0.99, 0.1], [1, 0.3, 1]), ...Array.from({ length: 9 }, (_, k) => { const a = k * 0.7, l = 0.2 + r() * 0.4; return cera(cyl(0.035, 0.014, l, 6), [cos(a) * 0.58, 1.06 - l / 2, sin(a) * 0.58]); }), pau([0.36, 1.25, -0.1], 1.0, 0.022, [0.2, 0, -0.5], ES, EST)];
  },
  // varal de mergulhar pavio: três fileiras, cada uma num ponto
  moldes: () => [...[-1.1, 1.1].map((x) => viga(0.09, 1.9, 0.09, [x, 0.95, 0], [0, 0, 0], ES, EST)), ...[0, 1, 2].flatMap((k) => [viga(2.3, 0.05, 0.05, [0, 1.8 - k * 0.08, -0.3 + k * 0.3], [0, 0, 0], ES, EST), ...Array.from({ length: 11 }, (_, i) => cera(cyl(0.012 + k * 0.011, 0.016 + k * 0.013, 0.55, 7), [-1 + i * 0.2, 1.46 - k * 0.08, -0.3 + k * 0.3]))]), cera(disco(), [0, 0, 0.1], [1.1, 0.04, 0.5])],
  "bancada-cera": (_o, _c, r) => [viga(2.0, 0.09, 0.8, [0, 0.76, 0], [0, 0, 0], ES, EST), ...[-0.86, 0.86].flatMap((x) => [-0.3, 0.3].map((z) => viga(0.1, 0.74, 0.1, [x, 0.37, z], [0, 0, 0], ES, EST))), ...Array.from({ length: 14 }, (_, k) => cera(cyl(0.032, 0.032, 0.36, 8), [-0.76 + (k % 7) * 0.09, 0.84 + Math.floor(k / 7) * 0.06, 0.02], 1, [PI / 2, 0, 0])), ferro(box(0.3, 0.02, 0.08, 0.005), [0.3, 0.82, 0.12], [0, 0.6, 0]), cera(ball(0.17), [0.62, 0.86, -0.1], [1, 0.7, 1]), cera(ball(0.12), [0.42, 0.85, -0.2], [1, 0.7, 1]), ...escorre(1.8, 9, 0.74, 0.41, r)],
  aparas(o, _c, r) {
    const t = o.v === "pano";
    return Array.from({ length: t ? 7 : 10 }, () => { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 1.1; return t ? pano(0.16 + r() * 0.24, 0.02, 0.12 + r() * 0.2, LI, [x, 0.02, z], [0, r() * 6, (r() - 0.5) * 0.2], LIT) : cera(ball(0.06 + r() * 0.05), [x, 0.03, z], [1.4, 0.5, 1]); });
  },
  // beliche estreito de tábua, manta esticada
  catre: (o) => [...[0.32, 1.12].flatMap((y) => [viga(0.92, 0.07, 1.8, [0, y, 0.4], [0, 0, 0], ES, EST), pano(0.84, 0.09, 1.7, HA, [0, y + 0.08, 0.4], [0, 0, 0], HAT), pano(0.6, 0.1, 0.28, LI, [0, y + 0.14, -0.28], [0, 0, 0], LIT)]), ...[-0.44, 0.44].flatMap((x) => [-0.46, 1.28].map((z) => viga(0.08, 1.5, 0.08, [x, 0.75, z], [0, 0, 0], ES, EST))), chato(box(0.05, 0.3, 0.03, 0.004), "#2c2018", [0, 1.78, -0.42]), chato(box(0.18, 0.05, 0.03, 0.004), "#2c2018", [0, 1.83, -0.42]), ...(Math.round(o.x) % 2 ? [] : [bronze(cyl(0.06, 0.06, 0.1, 10), [0.3, 1.24, 1.1])])],
  // a vela que conta hora: um anel por hora. Em volta, os tocos das que já passaram
  "relogio-vela"(o, c, r) {
    c.chama(o.x, 1.62, o.z, 4.2, 0.5, true);
    return [pedra(0.7, 0.62, 0.7, [0, 0.31, 0]), cera(cyl(0.12, 0.13, 0.9, 14), [0, 1.07, 0]), ...Array.from({ length: 9 }, (_, k) => chato(new THREE.TorusGeometry(0.127, 0.008, 5, 20), "#7a3a2a", [0, 0.7 + k * 0.09, 0], [PI / 2, 0, 0])), ...Array.from({ length: 34 }, () => { const a = r() * 6.28, d = 0.45 + r() * 0.75; return cera(cyl(0.05, 0.06, 0.05 + r() * 0.1, 8), [cos(a) * d, 0.05, sin(a) * d]); }), ...escorre(0.6, 6, 0.64, 0.36, r)];
  },
  // hábitos no cabide, do maior pro menor
  habitos: () => [viga(2.1, 0.12, 0.08, [0, 1.72, -0.38], [0, 0, 0], ES, EST), ...Array.from({ length: 5 }, (_, k) => [ferro(cyl(0.012, 0.012, 0.12, 5), [-0.84 + k * 0.42, 1.68, -0.3], [PI / 2, 0, 0]), pano(0.36, 1.1 - k * 0.07, 0.12, HA, [-0.84 + k * 0.42, 1.12 + k * 0.035, -0.28], [0, 0, 0.02 * (k - 2)], HAT), pano(0.24, 0.24, 0.16, HA, [-0.84 + k * 0.42, 1.66, -0.24], [0.3, 0, 0], HAT), corda([[-0.9 + k * 0.42, 1.16, -0.2], [-0.84 + k * 0.42, 1.12, -0.19], [-0.8 + k * 0.42, 0.8, -0.2]], 0.012)]).flat()],
  // arquibancada de velas. `n` = largura; "apagado" é a vela pronta que ninguém acendeu
  velario(o, c, r) {
    const n = o.n ?? 2, nova = o.v === "apagado" || o.v === "nova", w = n * 0.98, p: Geo[] = [];
    for (let k = 0; k < 3; k++) {
      p.push(ferro(box(w, 0.045, 0.2, 0.01), [0, 0.5 + k * 0.27, 0.3 - k * 0.24]));
      const m = Math.round(w * 5.2);
      for (let i = 0; i < m; i++) {
        const x = ((i + 0.5) / m - 0.5) * (w - 0.1), h = nova ? 0.27 : 0.06 + r() * 0.17, y = 0.52 + k * 0.27, z = 0.3 - k * 0.24;
        p.push(...vela(x, y, z, h, nova ? 0.026 : 0.033, nova ? 0 : i));
        if (!nova && (i + k) % 3 === 0) c.chama(...girado(o, x, z, y + h + 0.05), 0, 0.2 + r() * 0.05, true);
      }
      if (!nova) p.push(...mv(escorre(w - 0.1, Math.round(w * 7), 0.5 + k * 0.27, 0, r), 0, 0.4 - k * 0.24));
      // o nome no pé de cada uma
      else for (let i = 0; i < m; i++) p.push(chato(box(0.1, 0.045, 0.01, 0.002), LIT, [((i + 0.5) / m - 0.5) * (w - 0.1), 0.5 + k * 0.27, 0.41 - k * 0.24]));
    }
    for (const s of [-1, 1]) p.push(ferro(box(0.05, 1.08, 0.05, 0.01), [s * (w / 2 - 0.04), 0.54, -0.24]), ferro(box(0.05, 0.5, 0.05, 0.01), [s * (w / 2 - 0.04), 0.25, 0.34]), ferro(box(0.045, 0.045, 0.8, 0.01), [s * (w / 2 - 0.04), 0.76, 0.05], [0.72, 0, 0]));
    if (nova) c.luz(o.x, 0.8, o.z, 2.2);
    else p.push(cera(disco(), [0, 0, 0.4], [w * 0.46, 0.03, 0.36])), c.luz(o.x, 1, o.z + 0.4, 5.6);
    return p;
  },
  // cera endurecida no chão, em camada
  "poca-cera": (o, _c, r) => { const k = o.n ?? 1; return [cera(disco(), [0, 0, 0], [0.78 * k, 0.035, 0.6 * k]), cera(disco(), [0.18 * k, 0.012, 0.1 * k], [0.46 * k, 0.045, 0.38 * k]), ...Array.from({ length: Math.round(4 * k) }, () => cera(ball(1), [(r() - 0.5) * 1.7 * k, 0, (r() - 0.5) * 1.3 * k], [0.16, 0.03, 0.12])), ...Array.from({ length: Math.round(2 * k) }, (_, i) => vela((r() - 0.5) * 0.8 * k, 0.02, (r() - 0.5) * 0.6 * k, 0.05 + r() * 0.07, 0.035, i + 1)).flat()]; },
  // a corda no chão, em rolo, e o pedaço que ficou no buraco do teto
  "corda-sino": (o, c) => { c.luz(o.x, 1.4, o.z, 3.4); return [...Array.from({ length: 5 }, (_, k) => smooth(new THREE.TorusGeometry(0.44 - k * 0.07, 0.036, 6, 24), "#8a7448", [0.04 * (k % 2), 0.04 + k * 0.055, 0.03 * (k % 3)], 1, "#b89c68", DETAIL.none, [PI / 2, 0, k])), corda([[0.4, 0.12, 0.1], [0.75, 0.05, 0.35], [1.1, 0.04, 0.2], [1.35, 0.04, 0.4]], 0.034), ...[0, 1, 2, 3].map((k) => corda([[1.35, 0.04, 0.4], [1.48 + k * 0.03, 0.05, 0.34 + k * 0.05]], 0.01)), corda([[0, 2.75, -0.3], [0.02, 2.2, -0.28], [0, 2.02, -0.26]], 0.034)]; },
  // o livro grande, na estante, com a mesma linha até o fim
  "livro-velas": () => [viga(0.7, 0.08, 0.5, [0, 0.04, 0], [0, 0, 0], ES, EST), viga(0.14, 1.0, 0.14, [0, 0.55, 0], [0, 0, 0], ES, EST), viga(0.95, 0.06, 0.6, [0, 1.1, 0.02], [0.5, 0, 0], ES, EST), ...[-1, 1].map((s) => pano(0.4, 0.06, 0.5, LIT, [s * 0.21, 1.18, 0.0], [0.5, 0, -s * 0.09], "#fffaf0")), chato(box(0.86, 0.03, 0.54, 0.01), "#5a2a24", [0, 1.13, 0.0], [0.5, 0, 0]), ...Array.from({ length: 12 }, (_, k) => chato(box(0.28, 0.004, 0.012, 0.001), "#4a3a34", [k < 6 ? -0.21 : 0.21, 1.3 - (k % 6) * 0.036, -0.12 + (k % 6) * 0.066], [0.5, 0, 0]))],

  // ================================================================= as famílias
  // parede de gavetas: três de altura, `n` de largura. "aberto": alguém saiu
  jazigo(o, _c, r) {
    const n = o.n ?? 3, p: Geo[] = [pedra(n * 1.12 + 0.3, 0.2, 0.5, [0, 2.12, -0.3]), pedra(n * 1.12 + 0.3, 0.16, 0.44, [0, 0.08, -0.3])];
    for (let i = 0; i <= n; i++) p.push(pedra(0.16, 2.0, 0.42, [(i - n / 2) * 1.12, 1.08, -0.3]));
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 1.12, y = 0.48 + k * 0.62, rota = o.v === "aberto" && (i + k * 2) % 4 === 1;
      p.push(pedra(1.0, 0.08, 0.4, [x, y - 0.29, -0.3]));
      if (rota) { p.push(chato(box(0.94, 0.52, 0.05, 0.01), "#0d0b0e", [x, y, -0.36]), pano(0.5, 0.05, 0.1, LI, [x + 0.1, y - 0.24, -0.14], [0.4, 0, 0.05], LIT)); for (let q = 0; q < 4; q++) p.push(pedra(0.2 + r() * 0.2, 0.06, 0.18 + r() * 0.12, [x + (r() - 0.5) * 1.1, 0.05, 0.1 + r() * 0.5], [r() * 0.4, r() * 6, r() * 0.3], "#a09c92", "#ccc8bc", q)); }
      else p.push(lisa(box(0.92, 0.5, 0.07, 0.02), [x, y, -0.16], [0, 0, 0], [1, 1, 1], (i + k) % 2 ? "#9a968c" : "#a5a197"), chato(box(0.4, 0.035, 0.012, 0.002), "#5c584f", [x, y + 0.08, -0.12]), chato(box(0.26, 0.03, 0.012, 0.002), "#5c584f", [x, y - 0.02, -0.12]), ...[-1, 1].map((s) => bronze(ball(0.026), [x + s * 0.4, y + 0.18, -0.12])), ...(r() < 0.4 ? vela(x + (r() - 0.5) * 0.5, y - 0.25, -0.08, 0.05 + r() * 0.05, 0.028, 1) : []));
    }
    return p;
  },
  // túmulo de pé de altar, com a figura deitada em cima
  tumulo(o) {
    const p: Geo[] = [pedra(1.25, 0.16, 2.3, [0, 0.08, 0]), pedra(1.0, 0.56, 2.0, [0, 0.44, 0]), pedra(1.16, 0.12, 2.2, [0, 0.76, 0]), ...[-0.7, 0, 0.7].flatMap((z) => [-1, 1].map((s) => pedra(0.05, 0.34, 0.4, [s * 0.5, 0.44, z], [0, 0, 0], "#a09c92", "#ccc8bc"))), pedra(0.5, 0.12, 0.34, [0, 0.87, -0.78], [0.1, 0, 0], "#a8a49a", "#d4d0c4")];
    if (o.v === "vazio") return [...p, chato(ball(0.13), "#6a665e", [0, 0.92, -0.78], [0, 0, 0]), pedra(0.3, 0.06, 0.2, [0.7, 0.04, 0.9], [0.1, 0.5, 0.1]), pedra(0.16, 0.05, 0.22, [-0.74, 0.03, 0.5], [0, 1, 0])];
    const s = (g: Geo, q: V3, k: V3 | number = 1, r: V3 = [0, 0, 0]) => lisa(g, q, r, typeof k === "number" ? [k, k, k] : k, "#a8a49a", "#e0dcd0");
    p.push(s(ball(0.15), [0, 0.99, -0.72], [0.9, 0.9, 1.1]), s(box(0.5, 0.2, 0.62, 0.08), [0, 0.93, -0.26]), s(box(0.42, 0.17, 1.0, 0.07), [0, 0.91, 0.46]), ...[-1, 1].map((q) => s(cyl(0.07, 0.06, 0.5, 9), [q * 0.27, 0.96, -0.2], 1, [PI / 2 - 0.2, 0, q * 0.5])), s(ball(0.09), [0, 1.06, -0.1], [1.4, 0.8, 1]));
    if (o.v === "cavaleiro") p.push(s(box(0.09, 0.05, 1.2, 0.01), [0, 1.06, 0.36]), s(box(0.36, 0.05, 0.08, 0.01), [0, 1.07, -0.16]));
    else p.push(s(lathe([[0.3, 0], [0.24, 0.5], [0.18, 0.9]], 12), [0, 0.86, 0.94], [1, 1, 0.4], [-PI / 2, 0, 0]), ...[-1, 1].map((q) => s(cyl(0.05, 0.03, 0.4, 7), [q * 0.13, 0.95, -0.58], 1, [PI / 2, 0, 0])));
    return p;
  },
  // prateleira de crânio em cima e fêmur embaixo
  ossario(o, _c, r) {
    const n = o.n ?? 3, w = n * 0.98, p: Geo[] = [pedra(w + 0.2, 0.14, 0.6, [0, 0.07, -0.16]), pedra(w + 0.2, 0.12, 0.56, [0, 1.0, -0.18]), pedra(w + 0.2, 0.12, 0.5, [0, 1.95, -0.2]), ...[-1, 1].map((s) => pedra(0.16, 1.95, 0.52, [s * (w / 2 + 0.03), 0.98, -0.18])), chato(box(w, 1.8, 0.04, 0.01), "#141114", [0, 1, -0.38])];
    for (let k = 0; k < 5; k++) for (let i = 0; i < Math.round(w * 7); i++) p.push(smooth(cyl(0.032, 0.032, 0.44, 7), OS, [(i / (w * 7) - 0.5) * w + 0.08 + (k % 2) * 0.05, 0.2 + k * 0.13, -0.14], 1, OST, DETAIL.none, [PI / 2, 0, 0]), smooth(ball(0.052), OS, [(i / (w * 7) - 0.5) * w + 0.08 + (k % 2) * 0.05, 0.2 + k * 0.13, 0.08], 1, OST));
    for (let k = 0; k < 2; k++) for (let i = 0; i < Math.round(w * 3.1); i++) p.push(...cranio([((i + 0.5) / Math.round(w * 3.1) - 0.5) * w + (r() - 0.5) * 0.05, 1.06 + k * 0.28, -0.12 - k * 0.04], (r() - 0.5) * 0.7), chato(box(0.1, 0.02, 0.01, 0.002), "#4a2a26", [((i + 0.5) / Math.round(w * 3.1) - 0.5) * w, 1.27 + k * 0.28, 0.0]));
    return p;
  },
  "arca-pano"(o, _c, r) {
    const p: Geo[] = [viga(1.4, 0.6, 0.72, [0, 0.34, 0], [0, 0, 0], ES, EST), ...[-0.5, 0.5].map((x) => ferro(box(0.07, 0.62, 0.76, 0.01), [x, 0.34, 0])), ...[-0.6, 0.6].map((x) => viga(0.12, 0.1, 0.76, [x, 0.05, 0], [0, 0, 0], ES, EST))];
    if (o.v !== "aberta") return [...p, viga(1.46, 0.12, 0.78, [0, 0.7, 0], [0, 0, 0], ES, EST), bronze(box(0.14, 0.16, 0.04, 0.01), [0, 0.58, 0.38])];
    return [...p, viga(1.46, 0.1, 0.74, [0, 1.0, -0.42], [1.35, 0, 0], ES, EST), chato(box(1.24, 0.02, 0.58, 0.004), "#17110e", [0, 0.62, 0]), ...Array.from({ length: 4 }, (_, k) => pano(0.4, 0.05, 0.3, k % 2 ? "#8a7a8a" : LI, [(r() - 0.5) * 0.9, 0.64, (r() - 0.3) * 0.5], [0.3, r() * 3, 0.1], LIT))];
  },
  // lençóis no varal, comidos. `n` lençóis
  mortalhas(o, _c, r) {
    const n = o.n ?? 2, w = n * 1.05, p: Geo[] = [...[-1, 1].map((s) => pau([s * (w / 2 + 0.1), 1.05, 0], 2.1, 0.05, [0, 0, 0], ES, EST)), pau([0, 2.0, 0], w + 0.5, 0.035, [0, 0, PI / 2], ES, EST)];
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * 1.05, L = 1.5 + r() * 0.25;
      // o pano desce em tiras: onde falta tira é buraco
      for (let i = 0; i < 6; i++) { const l = L * (r() < 0.35 ? 0.35 + r() * 0.3 : 0.86 + r() * 0.14); p.push(pano(0.155, l, 0.025, LI, [x - 0.4 + i * 0.16, 2.0 - l / 2, (r() - 0.5) * 0.05], [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.03], LIT)); if (l < L * 0.7 && r() < 0.7) p.push(pano(0.15, L - l - 0.3, 0.025, LI, [x - 0.4 + i * 0.16, 2.0 - L + (L - l - 0.3) / 2, 0.01], [0.04, 0, 0.02], LIT)); }
    }
    return p;
  },
  // casulo de pano e fio, do tamanho de gente
  casulo(o, _c, r) {
    const k = o.n ?? 1, p: Geo[] = [smooth(ball(1), "#b8ae98", [0, 0.62 * k, 0], [0.36 * k, 0.66 * k, 0.34 * k], "#e8e0cc", DETAIL.cloth)];
    for (let i = 0; i < 7; i++) p.push(smooth(new THREE.TorusGeometry(0.335 * k * Math.sqrt(1 - ((i - 3) / 4.4) ** 2), 0.03 * k, 5, 18), i % 2 ? "#a89c84" : "#c8bea6", [0, (0.62 + (i - 3) * 0.15) * k, 0], 1, "#f0e8d4", DETAIL.cloth, [PI / 2 + (r() - 0.5) * 0.35, (r() - 0.5) * 0.3, 0]));
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); p.push(tube([[cos(a) * 0.2 * k, (0.5 + r() * 0.7) * k, sin(a) * 0.2 * k], [cos(a) * 0.55 * k, 0.3 * k, sin(a) * 0.55 * k], [cos(a) * 0.8 * k, 0.01, sin(a) * 0.8 * k]], [0.014, 0.012, 0.02], "#c8bea6", "#f0e8d4", 4)); }
    return p;
  },
  // mesa de pedra com calha, e a mortalha pela metade
  "mesa-lavar": () => [pedra(2.5, 0.14, 1.0, [0, 0.8, 0], [0, 0, 0], "#a09c92", "#ccc8bc"), ...[-0.9, 0.9].map((x) => pedra(0.3, 0.74, 0.8, [x, 0.37, 0])), pano(1.5, 0.05, 0.8, LI, [-0.2, 0.89, 0], [0, 0.04, 0], LIT), pano(0.5, 0.5, 0.04, LI, [-0.7, 0.66, 0.5], [0.05, 0, 0], LIT), ...[0, 1, 2].map((k) => chato(cyl(0.03, 0.03, 0.02, 10), "#4a3a34", [-0.3 + k * 0.16, 0.925, 0.1])), smooth(cyl(0.05, 0.05, 0.1, 10), "#7a3a3a", [0.75, 0.92, 0.12], 1, "#a85a5a"), ferro(box(0.16, 0.01, 0.012, 0.002), [0.55, 0.9, 0.2], [0, 0.5, 0], "#c8ccd4", "#f0f4fa"), smooth(lathe([[0.001, 0], [0.16, 0.02], [0.24, 0.14], [0.22, 0.14], [0.001, 0.05]], 14), "#8a867e", [0.95, 0.87, -0.2], 1, "#c8c4b8")],

  // ================================================================= o coro
  // o órgão do império: três torres de tubo, dois teclados e a cera escorrida das velas de cima
  orgao(o, c, r) {
    const p: Geo[] = [viga(7.2, 1.0, 1.3, [0, 0.5, -0.1], [0, 0, 0], ES, EST), viga(7.4, 0.12, 1.4, [0, 1.04, -0.08], [0, 0, 0], ES, EST), viga(2.2, 0.5, 0.5, [0, 0.86, 0.7], [0, 0, 0], ES, EST)];
    for (let i = 0; i < 27; i++) {
      const u = i - 13, torre = Math.abs(u) < 4 ? 0 : Math.abs(u) > 9 ? 1 : 2, h = torre === 0 ? 3.0 - Math.abs(u) * 0.22 : torre === 1 ? 2.75 - (13 - Math.abs(u)) * 0.2 : 1.45 + (Math.abs(Math.abs(u) - 6.5) / 2.5) * 0.35, R = 0.1 + h * 0.012;
      p.push(smooth(cyl(R, R, h, 12), "#8a8c96", [u * 0.262, 1.1 + h / 2, torre === 2 ? -0.28 : -0.05], 1, "#dde0ea", DETAIL.metal), smooth(new THREE.ConeGeometry(R, 0.3, 12), "#8a8c96", [u * 0.262, 1.1 + 0.02, torre === 2 ? -0.28 : -0.05], [1, -1, 1], "#dde0ea", DETAIL.metal), chato(box(R * 1.2, 0.1, 0.03, 0.01), "#17151a", [u * 0.262, 1.42, (torre === 2 ? -0.28 : -0.05) + R]));
    }
    for (const x of [-3.5, -2.35, -1.05, 1.05, 2.35, 3.5]) p.push(viga(0.12, x * x > 11 || x * x < 2 ? 3.1 : 2.6, 0.3, [x, 1.1 + (x * x > 11 || x * x < 2 ? 1.5 : 1.25), -0.1], [0, 0, 0], ES, EST));
    for (const [k, y, z] of [[0, 1.14, 0.8], [1, 1.24, 0.62]] as const) { p.push(chato(box(1.7, 0.04, 0.2, 0.005), "#e8dcc0", [0, y, z])); for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) p.push(chato(box(0.045, 0.03, 0.12, 0.004), "#1c1614", [-0.8 + i * 0.094, y + 0.03, z - 0.04])); void k; }
    p.push(viga(1.4, 0.07, 0.36, [0, 0.55, 1.5], [0, 0, 0], ES, EST), ...[-0.6, 0.6].map((x) => viga(0.08, 0.52, 0.3, [x, 0.27, 1.5], [0, 0, 0], ES, EST)));
    for (const x of [-1.5, 1.5]) p.push(...vela(x, 1.1, 0.5, 0.2, 0.05, 1)), c.chama(o.x + x, 1.36, o.z + 0.5, 4.6, 0.45, true);
    return [...p, ...mv(escorre(6.6, 22, 1.0, 0, r), 0, 0.6)];
  },
  estante: (o, c) => { c.luz(o.x, 1, o.z, 3); return [pedra(1.5, 0.22, 1.2, [0, 0.11, 0]), bronze(cyl(0.05, 0.08, 1.0, 10), [0, 0.7, 0]), bronze(ball(0.1), [0, 0.7, 0]), viga(0.9, 0.05, 0.62, [0, 1.32, -0.02], [-0.6, 0, 0], ES, EST), ...[-1, 1].map((s) => pano(0.4, 0.03, 0.52, LIT, [s * 0.2, 1.37, -0.02], [-0.6, 0, 0], "#fffaf0")), ...Array.from({ length: 5 }, (_, k) => chato(box(0.72, 0.004, 0.008, 0.001), "#5a3a34", [0, 1.24 + k * 0.05, 0.12 - k * 0.075], [-0.6, 0, 0]))]; },
  // cadeiras do coro: fila alta, com braço e dossel
  cadeiral: () => [viga(2.9, 0.16, 1.0, [0, 0.08, 0], [0, 0, 0], ES, EST), viga(2.9, 1.7, 0.1, [0, 1.0, -0.42], [0, 0, 0], ES, EST), viga(3.0, 0.1, 0.6, [0, 1.9, -0.2], [0.12, 0, 0], ES, EST), viga(2.9, 0.08, 0.42, [0, 0.58, -0.16], [0, 0, 0], ES, EST), ...[0, 1, 2, 3, 4].map((k) => viga(0.09, 0.94, 0.56, [-1.4 + k * 0.7, 0.6, -0.14], [0, 0, 0], ES, EST)), ...[0, 1, 2, 3].flatMap((k) => [chato(box(0.42, 0.7, 0.02, 0.01), "#38261c", [-1.05 + k * 0.7, 1.3, -0.36]), bronze(ball(0.05), [-1.05 + k * 0.7, 1.72, -0.35])])],
  partituras: (_o, _c, r) => Array.from({ length: 9 }, () => pano(0.24, 0.006, 0.32, LIT, [(r() - 0.5) * 1.5, 0.02 + r() * 0.02, (r() - 0.5) * 1.1], [0, r() * 6, 0], "#fffaf0")),
  // fole de órgão: três gomos de couro remendado e a alavanca
  foles: (_o, _c, r) => [viga(2.2, 0.14, 1.7, [0, 0.12, 0], [0, 0, 0], ES, EST), ...[0, 1, 2].map((k) => pc(box(2.0 - k * 0.06, 0.2, 1.5 - k * 0.06, 0.08), k % 2 ? "#5a3a2a" : "#6e4a34", [0, 0.3 + k * 0.17, 0], { tex: 0, top: "#a07050", r: [k * 0.05, 0, 0] })), viga(2.1, 0.1, 1.6, [0, 0.84, 0.04], [0.14, 0, 0], ES, EST), ...[0, 1, 2, 3].map((k) => pano(0.34, 0.2, 0.03, k % 2 ? HA : "#8a5a3c", [-0.7 + k * 0.46, 0.32 + (k % 2) * 0.18, 0.77], [0, 0, (r() - 0.5) * 0.4], HAT)), pau([1.3, 1.0, 0.3], 1.8, 0.05, [PI / 2 - 0.5, 0, 0], ES, EST), pedra(0.5, 0.24, 0.4, [-0.5, 1.0, 0.1])],
  // refeitório: vinte e três pratos
  "mesa-irmaos"(_o, _c, r) {
    const p: Geo[] = [viga(1.1, 0.1, 6.2, [0, 0.76, 0], [0, 0, 0], ES, EST), ...[-2.6, 0, 2.6].flatMap((z) => [viga(0.8, 0.72, 0.12, [0, 0.36, z], [0, 0, 0], ES, EST)]), ...[-1, 1].map((s) => viga(0.34, 0.08, 5.9, [s * 0.95, 0.44, 0], [0, 0, 0], ES, EST)), ...[-1, 1].flatMap((s) => [-2.3, 2.3].map((z) => viga(0.26, 0.42, 0.1, [s * 0.95, 0.21, z], [0, 0, 0], ES, EST)))];
    for (let k = 0; k < 23; k++) { const s = k % 2 ? 1 : -1, z = k === 22 ? -2.95 : -2.7 + Math.floor(k / 2) * 0.5; p.push(smooth(lathe([[0.001, 0], [0.13, 0.01], [0.16, 0.035], [0.13, 0.02]], 14), "#b8ae98", [k === 22 ? 0 : s * 0.34, 0.81, z], 1, "#ece4d0")); if (k % 4 === 0) p.push(smooth(cyl(0.05, 0.04, 0.12, 9), "#7a6248", [s * 0.12, 0.87, z + 0.12], 1, "#a88a64")); }
    p.push(...vela(0, 0.81, 0.2 + r() * 0.2, 0.16, 0.05, 1));
    return p;
  },
  // o pé da pedra do altar: desce do teto inteira, com o âmbar no meio, morno
  "pe-altar"(o, c, r) {
    c.luz(o.x, 1.3, o.z + 0.9, 6.6);
    const p: Geo[] = [pedra(4.2, 0.22, 2.4, [0, 0.11, 0.2]), pedra(3.4, 0.2, 1.8, [0, 0.31, 0.05]), pc(box(1.7, 3.2, 0.9, 0.12), "#6a6258", [0, 1.95, -0.2], { surf: SURF.rocha, top: "#a89e8e", r: [0, 0, 0.02] }), pc(box(2.1, 0.9, 1.2, 0.2), "#6a6258", [0, 3.3, -0.25], { surf: SURF.rocha, top: "#a89e8e" }), viga(2.7, 0.1, 0.7, [0, 0.95, 0.62], [0, 0, 0], ES, EST), ...[-1.15, 1.15].map((x) => viga(0.12, 0.56, 0.56, [x, 0.66, 0.62], [0, 0, 0], ES, EST)), pano(1.4, 0.02, 0.74, LI, [0, 1.01, 0.62], [0, 0, 0], LIT), pano(1.4, 0.34, 0.02, LI, [0, 0.84, 0.99], [0, 0, 0], LIT)];
    for (let k = 0; k < 9; k++) { const a = k * 2.4, q = k ? 0.09 + r() * 0.1 : 0.24; c.brilho.push(new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x + (k ? cos(a) * (0.2 + r() * 0.3) : 0), 1.95 + (k ? sin(a) * (0.25 + r() * 0.45) : 0), o.z + 0.27), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.4, r() * 0.4, a)), new THREE.Vector3(q * 0.7, q, q * 0.5)))); }
    // veio dourado descendo até o chão
    for (let k = 0; k < 6; k++) c.brilho.push(new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x + sin(k * 1.7) * 0.14, 1.6 - k * 0.24, o.z + 0.26), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sin(k * 1.7) * 0.5)), new THREE.Vector3(0.035, 0.16, 0.03))));
    for (const x of [-1, -0.5, 0.5, 1]) p.push(...vela(x, 1.0, 0.5, 0.12 + r() * 0.14, 0.045, 2)), c.chama(o.x + x, 1.28, o.z + 0.5, x * x === 1 ? 4 : 0, 0.34, true);
    return [...p, ...mv(escorre(2.5, 12, 0.92, 0, r), 0, 0.98)];
  },
};
// ponto local da peça → tabuleiro, contando o giro dela
export function girado(o: Obra, x: number, z: number, y: number): [number, number, number] {
  const a = o.ry ?? 0;
  return [o.x + x * cos(a) + z * sin(a), y, o.z - x * sin(a) + z * cos(a)];
}
export const doCripta = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraCripta]?.(o, c, r, i) ?? null;
