import * as THREE from "three";
import type { Obra, ObraAqueduto } from "../sim/data/mina";
import { bronze, chato, corda, ferro, lisa, pano, pedra } from "./cripta";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { box, drum, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas do Aqueduto Afogado. A planta e o motivo de cada uma estão em sim/data/aqueduto.ts.
// Três matérias: pedra clara do império com limo no pé, bronze esverdeado (o que tocou a água) e vidro com luz fria. Madeira, só a que alguém trouxe pra trabalhar.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const PA = "#6c776c", PAT = "#949f8c", LI = "#4c6a40", LIT = "#8aa862", VE = "#4a7a6a", VET = "#8cc4a8", AG = "#2c7c88", AGT = "#a8ecec", MD = "#5a4636", MDT = "#8c7258";
const ES = "#7a8478", EST = "#a8b09c";
const cant = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => pedra(w, h, d, p, r, PA, PAT, s);
const verdete = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => ferro(g, p, r, VE, VET);
const limo = (p: V3, s: V3) => smooth(ball(1), LI, p, s, LIT, DETAIL.none);
const tab = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, MD, MDT, s);
const agua = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => chato(g, AG, p, r);
const espuma = (p: V3, k: number) => smooth(ball(k), "#7ab8b8", p, [1, 0.4, 1], "#b4dcd8", DETAIL.none);
const balde = (p: V3, k = 1, cheio = true): Geo[] => [pc(lathe([[0.001, 0], [0.16 * k, 0], [0.22 * k, 0.34 * k], [0.2 * k, 0.34 * k], [0.15 * k, 0.03 * k], [0.001, 0.03 * k]], 14), MD, p, { surf: SURF.madeira, top: MDT }), ...[0.07, 0.27].map((y) => verdete(new THREE.TorusGeometry((0.17 + y * 0.16) * k, 0.012 * k, 5, 16), [p[0], p[1] + y * k, p[2]], [PI / 2, 0, 0])), verdete(new THREE.TorusGeometry(0.2 * k, 0.01 * k, 4, 14, PI), [p[0], p[1] + 0.33 * k, p[2]], [0, 0.5, 0]), ...(cheio ? [agua(new THREE.CircleGeometry(0.19 * k, 16).rotateX(-PI / 2), [p[0], p[1] + 0.3 * k, p[2]])] : [])];
const jarro = (k: number): Geo[] => [lisa(lathe([[0.001, 0], [0.2, 0], [0.22, 0.04], [0.4, 0.42], [0.36, 0.78], [0.18, 0.98], [0.16, 1.1], [0.24, 1.18], [0.2, 1.18], [0.12, 1.06], [0.001, 1.02]], 20), [0, 0, 0], [0, 0, 0], [k, k, k], "#9a8a70", "#d8c8a8"), ...[-1, 1].map((s) => lisa(new THREE.TorusGeometry(0.14, 0.03, 6, 12, PI), [s * 0.28 * k, 0.86 * k, 0], [0, 0, s * -1.2], [k, k, k], "#9a8a70", "#d8c8a8"))];
// roda de registro no plano XY, com o miolo e seis raios
const roda = (R: number): Geo[] => [verdete(new THREE.TorusGeometry(R, R * 0.12, 9, 28), [0, 0, 0]), ...Array.from({ length: 3 }, (_, k) => verdete(box(R * 0.13, R * 1.9, R * 0.12, 0.01), [0, 0, 0], [0, 0, k * 1.047])), verdete(cyl(R * 0.22, R * 0.22, R * 0.34, 14), [0, 0, 0.02], [PI / 2, 0, 0]), ...Array.from({ length: 6 }, (_, k) => verdete(ball(R * 0.12), [cos(k * 1.047 + 0.52) * R, sin(k * 1.047 + 0.52) * R, 0]))];
const elos = (x: number, y0: number, y1: number, z: number, k = 1): Geo[] => Array.from({ length: Math.ceil((y1 - y0) / (0.2 * k)) }, (_, i) => verdete(new THREE.TorusGeometry(0.075 * k, 0.02 * k, 5, 10), [x, y0 + i * 0.2 * k, z], [0, (i % 2) * (PI / 2), 0]).scale(1, 1, 1));

const DES: Record<ObraAqueduto, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // roda de mosaico no chão, com as três ondas do canal: marca o meio dos lugares importantes
  "piso-roda"(o) {
    const R = o.n ?? 2.2, anel = (a: number, b: number, cor: string, y: number) => chato(new THREE.RingGeometry(a * R, b * R, 56).rotateX(-PI / 2), cor, [0, y, 0]), N = Math.round(R * 17);
    return [anel(0.001, 1, "#6c7c70", 0.012), anel(0.95, 1, "#8c7a4c", 0.015), anel(0.66, 0.7, "#8c7a4c", 0.015), anel(0.001, 0.66, "#7c8e82", 0.014),
      ...Array.from({ length: N }, (_, k) => { const a = (k / N) * PI * 2; return chato(box(R * 0.17, 0.012, ((PI * 2 * R * 0.825) / N) * 0.8, 0.002), k % 3 === 0 ? "#a4ac90" : k % 3 === 1 ? "#2f6a70" : "#4a8a88", [cos(a) * R * 0.825, 0.014, sin(a) * R * 0.825], [0, -a, 0]); }),
      ...[-0.26, 0, 0.26].flatMap((z) => [-2, -1, 0, 1, 2].filter((x) => Math.hypot(x * 0.2, z) < 0.56).map((x) => chato(new THREE.RingGeometry(R * 0.068, R * 0.115, 16, 1, 0, PI).rotateX(-PI / 2), z ? "#3a7a7e" : "#a4ac90", [x * 0.2 * R, 0.018, z * R], [0, x % 2 ? PI : 0, 0])))];
  },
  // lanterna de vidro presa na parede por um braço de bronze: a luz é fria
  "lume-dagua"(o, c) {
    c.chama(o.x, 1.5, o.z - 0.16, 5.8, 0.4, true);
    return [cant(0.34, 0.5, 0.1, [0, 1.36, -0.46]), verdete(box(0.06, 0.06, 0.34, 0.01), [0, 1.74, -0.3]), verdete(new THREE.TorusGeometry(0.12, 0.018, 5, 12, PI), [0, 1.62, -0.36], [0, PI / 2, 0]), verdete(new THREE.ConeGeometry(0.15, 0.12, 8), [0, 1.72, -0.16]), verdete(cyl(0.13, 0.1, 0.05, 8), [0, 1.32, -0.16]), ...[0, 1, 2, 3].map((k) => verdete(cyl(0.01, 0.01, 0.34, 5), [cos(k * PI / 2 + 0.78) * 0.12, 1.5, -0.16 + sin(k * PI / 2 + 0.78) * 0.12]))];
  },
  // cheios até a borda, em linha, na distância de um braço
  "balde-fila": (o, _c, r) => Array.from({ length: o.n ?? 4 }, (_, k) => balde([(k - ((o.n ?? 4) - 1) / 2) * 0.56, 0, (r() - 0.5) * 0.06], 0.95 + r() * 0.1, k !== 2)).flat(),
  "placa-canal": (o) => [verdete(box(1.1, 0.72, 0.05, 0.02), [0, 1.3, -0.44]), ...[-0.46, 0.46].flatMap((x) => [-0.28, 0.28].map((y) => bronze(ball(0.035), [x, 1.3 + y, -0.41]))), ...Array.from({ length: o.v === "turno" ? 14 : 5 }, (_, k) => chato(box(o.v === "turno" ? 0.3 : 0.5 + ((k * 7) % 3) * 0.12, 0.028, 0.01, 0.002), k === 2 && !o.v ? "#2e4a40" : "#d8f0dc", o.v === "turno" ? [k % 2 ? 0.24 : -0.24, 1.54 - Math.floor(k / 2) * 0.08, -0.41] : [0, 1.5 - k * 0.1, -0.41]))],
  "jarro-canal": (o) => (o.n ? [...mv(jarro(0.8), 0, 0, 0.4, 0.3, 1.35), agua(new THREE.CircleGeometry(0.62, 22).rotateX(-PI / 2).scale(1.3, 1, 0.8), [0.3, 0.014, 0.8])] : jarro(1)),
  // o pilar do império: base, fuste canelado, e o limo que sobe até onde a água chegou
  "pilar-limo": (_o, _c, r) => [cant(1.06, 0.24, 1.06, [0, 0.12, 0]), pc(cyl(0.36, 0.42, 1.7, 16), PA, [0, 1.06, 0], { surf: SURF.cantaria, top: PAT }), ...Array.from({ length: 10 }, (_, k) => lisa(cyl(0.035, 0.04, 1.62, 6), [cos(k * 0.628) * 0.39, 1.06, sin(k * 0.628) * 0.39], [0, 0, 0], [1, 1, 1], "#626e62", "#8a9680")), cant(0.92, 0.2, 0.92, [0, 1.98, 0]), cant(1.08, 0.12, 1.08, [0, 2.12, 0]), ...Array.from({ length: 9 }, (_, k) => { const a = k * 0.7 + r() * 0.3, h = 0.2 + r() * 0.5; return limo([cos(a) * 0.4, 0.24 + h * 0.5, sin(a) * 0.4], [0.13, h, 0.13]); })],
  // cano que sai da parede e nunca parou de correr
  "cano-bronze"(o, c) {
    c.luz(o.x, 0.7, o.z + 0.5, 3);
    const q = Array.from({ length: 9 }, (_, k) => { const t = k / 8; return agua(cyl(0.13 - t * 0.03, 0.14 - t * 0.02, 0.24, 9), [0, 1.18 - t * t * 1.12, 0.1 + t * 0.42], [0.3 + (1 - t) * 1.1, 0, 0]); });
    return [cant(0.96, 0.96, 0.16, [0, 1.24, -0.44]), verdete(cyl(0.24, 0.24, 0.46, 18), [0, 1.24, -0.2], [PI / 2, 0, 0]), verdete(new THREE.TorusGeometry(0.25, 0.05, 8, 20), [0, 1.24, 0.04]), ...[0, 1, 2, 3, 4, 5].map((k) => bronze(ball(0.03), [cos(k * 1.047) * 0.38, 1.24 + sin(k * 1.047) * 0.38, -0.35])), chato(new THREE.CircleGeometry(0.2, 16), "#0e2a2e", [0, 1.24, 0.045]), ...q, ...[0, 1, 2, 3, 4].map((k) => espuma([cos(k * 1.3) * 0.2, 0.05, 0.56 + sin(k * 1.3) * 0.12], 0.09)), limo([0.3, 0.74, -0.38], [0.1, 0.3, 0.06]), limo([-0.26, 0.7, -0.38], [0.08, 0.36, 0.06])];
  },
  nenufar: (o, _c, r) => Array.from({ length: o.n ?? 3 }, (_, k) => { const a = k * 2.2 + r(), d = k ? 0.42 + r() * 0.2 : 0, x = cos(a) * d * 1.3, z = sin(a) * d * 0.5, R = 0.24 + r() * 0.1; return [chato(new THREE.CircleGeometry(R, 20, 0.3, 5.7).rotateX(-PI / 2), k % 2 ? "#5c8c4c" : "#4c7a48", [x, 0.12 + k * 0.004, z], [0, a, 0]), ...(k === 0 ? [0, 1, 2, 3, 4, 5].map((j) => smooth(ball(0.07), "#e8c8d8", [x + cos(j * 1.047) * 0.07, 0.19, z + sin(j * 1.047) * 0.07], [0.6, 1.1, 0.6], "#fff4fa", DETAIL.none)).concat([smooth(ball(0.045), "#e8b840", [x, 0.22, z], 1, "#ffe08a", DETAIL.none)]) : [])]; }).flat(),
  // a mesa do mestre: a planta aberta, com os dois traços
  "mesa-planta": () => [tab(1.8, 0.1, 1, [0, 0.86, 0]), ...[-0.78, 0.78].flatMap((x) => [-0.38, 0.38].map((z) => tab(0.1, 0.84, 0.1, [x, 0.42, z]))), tab(1.6, 0.08, 0.08, [0, 0.3, 0.38]), chato(box(1.4, 0.012, 0.76, 0.003), "#d8d4b8", [0, 0.92, 0], [0, 0.04, 0]), chato(box(1.1, 0.006, 0.03, 0.001), "#2c6a9a", [-0.06, 0.93, 0.1], [0, 0.22, 0]), chato(box(0.8, 0.006, 0.04, 0.001), "#a8342a", [0.12, 0.93, -0.14], [0, -0.4, 0]), bronze(cyl(0.05, 0.07, 0.1, 10), [0.74, 0.97, 0.34]), ...[-1, 1].map((s) => bronze(box(0.02, 0.012, 0.3, 0.003), [-0.6 + s * 0.05, 0.935, 0.2], [0, s * 0.24, 0])), ...balde([-1.3, 0, 0.3], 0.9)],
  // corrente que desce do teto com um gancho: por ela desciam as barcas
  "corrente-teto": () => [...elos(0, 0.9, 2.5, 0, 1.2), verdete(new THREE.TorusGeometry(0.16, 0.035, 7, 14, 4.4), [0, 0.7, 0], [0, 0, 2.2])],
  // registro de bairro: a roda gira devagar, menos a do meio
  "registro-roda"(o, c) {
    const preso = o.n === 1;
    if (!preso) c.gira(roda(0.52), [o.x, 1.24, o.z - 0.16], "z", o.n ? -0.5 : 0.6);
    c.luz(o.x, 1.2, o.z + 0.4, 2.6);
    return [cant(1.7, 1.7, 0.14, [0, 1.16, -0.46]), verdete(cyl(0.16, 0.16, 0.4, 14), [0, 1.24, -0.32], [PI / 2, 0, 0]), ...[-1, 1].map((s) => verdete(cyl(0.12, 0.12, 2.1, 12), [s * 0.98, 1.05, -0.36])), ...[-1, 1].flatMap((s) => [0.3, 1.9].map((y) => verdete(cyl(0.17, 0.17, 0.1, 12), [s * 0.98, y, -0.36]))), ...(preso ? mv(roda(0.52), 0, -0.14, 0, 1.24, 0).map((g) => g.scale(1, 1, 1)) : []), ...(preso ? [ferro(box(1.3, 0.09, 0.07, 0.01), [0.04, 1.3, -0.02], [0, 0, 0.5]), chato(box(0.62, 0.05, 0.012, 0.002), "#a8342a", [0, 0.5, -0.37])] : [chato(box(0.62, 0.05, 0.012, 0.002), "#8ad8e8", [0, 0.5, -0.37])])];
  },
  // a mulher com o cântaro: a água que ela derrama cai na bacia aos pés
  "estatua-agua"(o, c) {
    const k = o.n ?? 1; c.luz(o.x, 1.1, o.z + 0.5, 3.6);
    const g = [drum(0.86, 0.94, 0.34, 20, SURF.cantaria, PA, PAT, [0, 0, 0], 3), agua(new THREE.CircleGeometry(0.76, 26).rotateX(-PI / 2), [0, 0.35, 0]), cant(0.62, 0.5, 0.62, [0, 0.5, -0.14]),
      lisa(lathe([[0.001, 0], [0.3, 0], [0.27, 0.3], [0.19, 0.62], [0.22, 0.86], [0.15, 1.02], [0.07, 1.08], [0.001, 1.09]], 18), [0, 0.74, -0.14], [0, 0, 0], [1, 1, 1], ES, EST), lisa(ball(0.13), [0, 1.93, -0.12], [0, 0, 0], [0.9, 1.1, 0.95], ES, EST), lisa(ball(0.12), [0, 2.0, -0.18], [0, 0, 0], [1.05, 0.8, 1], ES, EST),
      ...[-1, 1].map((s) => lisa(cyl(0.045, 0.055, 0.5, 9), [s * 0.2, 1.6, 0.06], [-0.9, 0, s * 0.35], [1, 1, 1], ES, EST)), ...mv(jarro(0.42), 0.02, 0.3, 0, 1.5, 1.9),
      ...Array.from({ length: 7 }, (_, j) => agua(cyl(0.045, 0.055, 0.2, 7), [0, 1.36 - j * 0.15, 0.4 + sin(j * 0.2) * 0.05], [0.1, 0, 0])), espuma([0, 0.37, 0.44], 0.14), limo([0.5, 0.2, 0.5], [0.3, 0.2, 0.2]), limo([-0.62, 0.16, 0.2], [0.18, 0.2, 0.3])];
    g.forEach((q) => q.scale(k, k, k)); return g;
  },
  // o que sobrou de uma barca de serviço: o casco aberto no cavalete
  "barco-canal": () => [...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => tab(0.06, 0.2, 2.9 - k * 0.2, [s * (0.34 + k * 0.13), 0.62 + k * 0.17, 0], [0, 0, s * (-0.7 + k * 0.18)], k + 2))), tab(0.5, 0.07, 2.6, [0, 0.5, 0]), ...[-0.9, 0, 0.9].map((z) => tab(1.1, 0.06, 0.16, [0, 0.9, z])), ...[-0.8, 0.8].flatMap((z) => [tab(1.3, 0.12, 0.14, [0, 0.4, z]), ...[-0.5, 0.5].map((x) => tab(0.1, 0.4, 0.1, [x, 0.2, z]))]), pau([0.9, 0.5, 0.4], 2.3, 0.035, [0.9, 0, 0.4], MD, MDT), pano(0.7, 0.03, 0.5, "#5a7a78", [-0.1, 0.94, 0.45], [0, 0.2, 0.05], "#8ab0a8")],
  // cama de turno, arrumada; o balde no pé
  "cama-turno": () => [tab(1.0, 0.14, 2.0, [0, 0.36, 0]), ...[-0.44, 0.44].flatMap((x) => [-0.9, 0.9].map((z) => tab(0.1, z < 0 ? 0.9 : 0.5, 0.1, [x, z < 0 ? 0.45 : 0.25, z]))), tab(0.9, 0.3, 0.06, [0, 0.72, -0.92]), pano(0.92, 0.14, 1.8, "#8aa09a", [0, 0.48, 0.02], [0, 0, 0], "#c0d4cc"), pano(0.94, 0.06, 0.4, "#b8c8c0", [0, 0.56, -0.36], [0, 0, 0], "#e0ece4"), pano(0.6, 0.13, 0.3, "#c0ccc4", [0, 0.6, -0.7], [0, 0, 0], "#e8f0e8"), ...balde([0.76, 0, 0.7], 0.85)],
  // a comporta grande: duas folhas de bronze do tamanho da parede, a alavanca para baixo, e a água passando por cima
  "comporta-mor"(o, c) {
    c.luz(o.x, 1.3, o.z + 1.2, 6), c.luz(o.x - 3, 1, o.z + 1, 3.6), c.luz(o.x + 3, 1, o.z + 1, 3.6);
    return [...[-1, 1].flatMap((s) => [cant(0.7, 2.5, 0.5, [s * 3.2, 1.25, -0.3], [0, 0, 0], s + 4), verdete(box(2.7, 2.1, 0.16, 0.03), [s * 1.42, 1.1, -0.34]), ...[0, 1, 2].map((k) => bronze(box(2.6, 0.12, 0.1, 0.02), [s * 1.42, 0.4 + k * 0.7, -0.24])), ...Array.from({ length: 12 }, (_, k) => bronze(ball(0.045), [s * (0.34 + (k % 4) * 0.72), 0.4 + Math.floor(k / 4) * 0.7, -0.18]))]), cant(7.3, 0.34, 0.6, [0, 2.4, -0.28]),
      // o medalhão do canal no meio, partido
      bronze(new THREE.TorusGeometry(0.62, 0.07, 8, 28), [0, 1.2, -0.2]), verdete(new THREE.CircleGeometry(0.6, 26), [0, 1.2, -0.2]), ...[0, 1, 2].map((k) => chato(new THREE.TorusGeometry(0.16, 0.026, 5, 14, PI), "#bcecdc", [-0.3 + k * 0.3, 1.14 + (k % 2) * 0.1, -0.18], [0, 0, k % 2 ? PI : 0])),
      // o que passa por cima e pela fresta
      ...Array.from({ length: 11 }, (_, k) => agua(box(0.34, 2.0 - (k % 3) * 0.2, 0.03, 0.01), [-2.6 + k * 0.52, 1.24, -0.12 + (k % 2) * 0.02])), ...Array.from({ length: 13 }, (_, k) => espuma([-3 + k * 0.5, 0.06, 0.1 + (k % 3) * 0.1], 0.16)),
      // a alavanca
      cant(0.6, 0.5, 0.6, [4, 0.25, 0.4]), pau([4.1, 0.86, 0.7], 1.3, 0.05, [1.1, 0, 0], VE, VET), bronze(ball(0.1), [4.1, 1.14, 1.26])];
  },
};
void corda, void AGT;
export const doAqueduto = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraAqueduto]?.(o, c, r, i) ?? null;
