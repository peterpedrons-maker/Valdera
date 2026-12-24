import * as THREE from "three";
import type { Obra, ObraCeleiro } from "../sim/data/mina";
import { DETAIL } from "./detail";
import { mv, osso, pau, viga } from "./estrada-marcos";
import { boulder, placed } from "./flora";
import { C, box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { barrelGeo, rng } from "./props";
import { SURF } from "./surface";
import { ball, carroca, cyl, lathe, sack, smooth } from "./village";

// Desenho das coisas do Celeiro Abandonado. A planta e o motivo de cada uma estão em sim/data/celeiro.ts.
type V3 = [number, number, number];
const FE = "#4b4c56", FT = "#6d6f7c", ACO = "#8f9aa8", ACT = "#c8d0da", BRZ = "#a8703a", BRT = "#dca05c", PAL = "#c8a24a", PALT = "#e8ca78", PRE = "#2c2420", PRT = "#5a4a3c", VER = "#3f7a4e", CRU = "#e9e0c4", OURO = "#d9b14a";
const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = FE, t = FT) => pc(g, c, p, { surf: SURF.ferro, top: t, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });

// monte de grão: cúpula baixa, borda espalhada, espigas soltas e os esporões pretos
function monte(R: number, preto: boolean, r: () => number): Geo[] {
  const c = preto ? "#4c3c2c" : "#a8843c", t = preto ? "#94784f" : "#e0be68";
  // três lombos que se fundem, pra não ficar um cone de torno
  const g = (q: number): Geo => { const l = lathe([[q, 0], [q * 0.86, q * 0.13], [q * 0.6, q * 0.34], [q * 0.32, q * 0.52], [q * 0.1, q * 0.6], [0.001, q * 0.61]], 30), a = l.attributes.position as THREE.BufferAttribute; for (let k = 0; k < a.count; k++) { const x = a.getX(k), z = a.getZ(k), w = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 5 + q * 9) + 0.04 * Math.sin(Math.atan2(z, x) * 11); a.setX(k, x * w), a.setZ(k, z * w); } l.computeVertexNormals(); return l; };
  const p: Geo[] = [pc(g(R), c, [0, 0, 0], { surf: SURF.cascalho, top: t }), pc(g(R * 0.66), c, [R * 0.5, 0, R * 0.3], { surf: SURF.cascalho, top: t }), pc(g(R * 0.56), c, [-R * 0.55, 0, R * 0.26], { surf: SURF.cascalho, top: t })];
  for (let k = 0; k < R * 22; k++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * R * 1.12, y = Math.max(0.03, (1 - q / R) * R * 0.6);
    p.push(k % 3 ? pc(box(0.03, 0.018, 0.2 + r() * 0.16, 0.004), PAL, [Math.cos(a) * q, y + 0.03, Math.sin(a) * q], { tex: 0, top: PALT, r: [(r() - 0.5) * 0.5, r() * 6, 0] }) : smooth(ball(0.045), "#241a2c", [Math.cos(a) * q, y + 0.03, Math.sin(a) * q], [0.8, 0.7, 2.6], "#54426a", DETAIL.none, [0, r() * 6, 0]));
  }
  return p;
}
function feno(R: number, r: () => number): Geo[] {
  const p: Geo[] = [pc(lathe([[R, 0], [R * 0.98, R * 0.35], [R * 0.72, R * 0.8], [R * 0.34, R * 1.08], [0.001, R * 1.16]], 16), PAL, [0, 0, 0], { surf: SURF.palha, top: PALT })];
  for (let k = 0; k < 34; k++) { const a = r() * 6.283, y = r(), q = R * (1.02 - y * 0.75); p.push(pc(box(0.022, 0.018, 0.4 + r() * 0.3, 0.004), k % 2 ? PAL : "#a8843a", [Math.cos(a) * q, 0.04 + y * R * 0.95, Math.sin(a) * q], { tex: 0, top: PALT, r: [r() * 0.9, -a + r(), 0] })); }
  return p;
}
const lanca = (h = 2.1): Geo[] => [pau([0, h / 2, 0], h, 0.028), ferro(new THREE.ConeGeometry(0.055, 0.3, 6), [0, h + 0.13, 0], [0, 0, 0], ACO, ACT)];
const espadaP = (): Geo[] => [ferro(box(0.075, 0.86, 0.02, 0.006), [0, 0.5, 0], [0, 0, 0], ACO, ACT), ferro(box(0.26, 0.05, 0.05, 0.01), [0, 0.96, 0], [0, 0, 0], BRZ, BRT), pau([0, 1.08, 0], 0.2, 0.022)];
const escudoP = (): Geo[] => [pc(cyl(0.34, 0.34, 0.06, 18), VER, [0, 0, 0], { surf: SURF.madeira, top: VER, r: [Math.PI / 2, 0, 0] }), pc(box(0.34, 0.66, 0.02, 0.005), CRU, [0.165, 0, 0.032], { tex: 0, top: CRU, s: [0.86, 0.86, 1] }), ferro(new THREE.TorusGeometry(0.34, 0.03, 6, 22), [0, 0, 0.01], [0, 0, 0], ACO, ACT), ferro(ball(0.08), [0, 0, 0.05], [0, 0, 0], ACO, ACT)];
// a espiga da milícia, bordada ou pintada
const espiga = (k: number, p: V3, c = OURO): Geo[] => [chato(box(0.03 * k, 0.62 * k, 0.012, 0.002), c, p), ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => chato(box(0.05 * k, 0.15 * k, 0.014, 0.003), c, [p[0] + s * 0.07 * k, p[1] + (0.02 + i * 0.1) * k, p[2]], [0, 0, -s * 0.6])))];

const DES: Record<ObraCeleiro, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ------------------------------------------------------------ térreo
  portao(o, c, r) {
    // as duas folhas abertas pra dentro, a trave partida no chão e o claro do dia
    c.claro(o.x, o.z - 0.6, 4.4, 9), c.luz(o.x, 1.2, o.z - 0.4, 7.5), c.luz(o.x, 1, o.z - 4, 5);
    const p: Geo[] = [];
    for (const s of [-1, 1]) {
      p.push(...mv([...[0, 1, 2, 3].map((k) => viga(0.44, 2.5, 0.08, [s * (-0.9 + k * 0.46), 1.27, 0], [0, 0, 0], "#5a3e28", "#7a583a", k + 3)), viga(1.9, 0.16, 0.08, [s * -0.2, 0.6, -0.07]), viga(1.9, 0.16, 0.08, [s * -0.2, 1.95, -0.07]), viga(2.2, 0.14, 0.07, [s * -0.2, 1.27, -0.08], [0, 0, s * 0.62])], s * 2.35, -0.9, s * -1.25));
      p.push(viga(0.26, 2.7, 0.26, [s * 2.2, 1.35, 0.2]));
    }
    p.push(viga(1.7, 0.16, 0.2, [-0.9, 0.09, -1.5], [0, 0.4, 0]), viga(1.2, 0.16, 0.2, [1.2, 0.09, -1.9], [0, -0.7, 0.05]));
    for (let k = 0; k < 7; k++) p.push(viga(0.3 + r() * 0.4, 0.04, 0.08, [(r() - 0.5) * 3, 0.03, -1 - r() * 1.6], [0, r() * 3, 0]));
    return p;
  },
  // mesa tombada, tábua pregada e estaca pra fora
  barricada(_o, _c, r) {
    const p: Geo[] = [viga(1.9, 0.95, 0.09, [0, 0.52, 0], [-0.16, 0, 0], C.plank, C.plankT, 4), viga(0.1, 0.7, 0.1, [-0.8, 0.5, -0.36], [1.4, 0, 0]), viga(0.1, 0.7, 0.1, [0.8, 0.5, -0.36], [1.4, 0, 0]), viga(2.2, 0.2, 0.07, [0.1, 0.92, 0.12], [0, 0, 0.13]), viga(2.0, 0.18, 0.07, [-0.1, 0.42, 0.14], [0, 0, -0.1])];
    for (let k = 0; k < 4; k++) p.push(pau([-0.75 + k * 0.5, 0.62, 0.42], 1.35, 0.045, [0.85, 0, (r() - 0.5) * 0.3]), smooth(new THREE.ConeGeometry(0.05, 0.22, 7), "#c8a070", [-0.75 + k * 0.5, 1.12, 0.98], 1, "#e0c090", DETAIL.wood, [0.85, 0, 0]));
    return p;
  },
  esteio: () => [pc(box(0.62, 0.22, 0.62, 0.06), C.cut, [0, 0.11, 0], { surf: SURF.pedra, top: C.cutT }), viga(0.3, 2.45, 0.3, [0, 1.35, 0], [0, 0, 0], "#5e4632", "#8a6a48"), ...[-1, 1].map((s) => viga(0.14, 0.95, 0.14, [s * 0.36, 2.15, 0], [0, 0, s * -0.8], "#5e4632", "#8a6a48")), viga(1.5, 0.22, 0.24, [0, 2.6, 0], [0, 0, 0], "#5e4632", "#8a6a48"), ferro(new THREE.TorusGeometry(0.07, 0.014, 5, 12), [0, 1.35, 0.17])],
  // parede de fardos: `n` quadrados de comprimento por dois de fundo, duas ou três camadas
  fardos(o, _c, r) {
    const p: Geo[] = [], n = o.n ?? 4;
    const um = (x: number, y: number, z: number, ry: number) => {
      const t = r();
      p.push(pc(box(0.98, 0.52, 0.94, 0.06), t < 0.5 ? PAL : "#b8933f", [x, y, z], { surf: SURF.palha, top: PALT, r: [0, ry, 0], vary: 0.09 }));
      for (const s of [-0.26, 0.26]) p.push(...mv([chato(box(0.03, 0.54, 0.96, 0.004), "#6a4e24", [s, 0, 0])], x, z, ry, y));
    };
    for (let k = 0; k < n; k++) for (const d of [-0.5, 0.5]) {
      const x = k - (n - 1) / 2;
      um(x, 0.27, d, (r() - 0.5) * 0.06);
      if (r() < 0.93) um(x + (r() - 0.5) * 0.1, 0.8, d, (r() - 0.5) * 0.12);
      if (r() < 0.38) um(x + (r() - 0.5) * 0.2, 1.33, d * 0.7, (r() - 0.5) * 0.4);
    }
    for (let k = 0; k < n * 9; k++) p.push(pc(box(0.02, 0.014, 0.35, 0.003), PAL, [(r() - 0.5) * (n + 0.7), 0.02, (r() < 0.5 ? -1 : 1) * (1.02 + r() * 0.35)], { tex: 0, top: PALT, r: [0, r() * 6, 0] }));
    return p;
  },
  // sol entrando entre as tábuas
  fresta(o, c) {
    for (let k = 0; k < 3; k++) c.claro(o.x + (k - 1) * 0.62, o.z + 1.5, 0.4 + (k % 2) * 0.14, 3.6 - k * 0.5, 0.42);
    c.luz(o.x, 1.4, o.z + 1.2, 4);
    return [];
  },
  grao(o, c, r) {
    // na tulha, o grão caía de um buraco no assoalho do celeiro: é por ele que entra a luz
    if ((o.n ?? 1) > 2) c.claro(o.x, o.z + 1.2, 3.4, 4.6, 0.5), c.luz(o.x, 2, o.z + 1, 8.5), c.luz(o.x, 1, o.z + 5, 5.5);
    return monte(o.n ?? 1, o.v === "preto", r);
  },
  mangual: () => [pau([0, 0.05, 0], 1.5, 0.026, [Math.PI / 2, 0, 0]), pau([0.16, 0.05, 1.0], 0.62, 0.036, [Math.PI / 2, 0.5, 0]), ferro(new THREE.TorusGeometry(0.035, 0.01, 5, 10), [0.02, 0.05, 0.76])],
  peneira: () => [smooth(new THREE.TorusGeometry(0.42, 0.055, 7, 24), "#8a6440", [0, 0.07, 0], [1, 1, 1], "#b88a5a", DETAIL.wood, [Math.PI / 2, 0, 0]), pc(cyl(0.41, 0.41, 0.02, 20), "#b8a070", [0, 0.05, 0], { surf: SURF.pano, top: "#c8b080" }), ...monte(0.3, true, rng(5))],
  baia: () => [...[0.32, 0.72, 1.12].map((y, k) => viga(2.9, 0.26, 0.09, [0.05, y, 0], [0, 0, (k - 1) * 0.02], "#6b5238", "#93754f", k + 7)), viga(0.2, 1.5, 0.2, [1.45, 0.75, 0], [0, 0, 0], "#5e4632", "#8a6a48"), viga(0.2, 1.35, 0.2, [-1.3, 0.68, 0], [0, 0, 0], "#5e4632", "#8a6a48")],
  cocho: (o) => [viga(1.8, 0.42, 0.62, [0, 0.36, 0], [0, 0, 0], "#6b5238", "#93754f"), pc(box(1.56, 0.06, 0.42, 0.01), o.v === "preto" ? PRE : "#8a7040", [0, 0.56, 0], { surf: SURF.terra, top: o.v === "preto" ? PRT : "#c8a85c" }), ...[-0.7, 0.7].map((x) => viga(0.14, 0.3, 0.74, [x, 0.14, 0]))],
  arreio: () => [viga(2.2, 0.12, 0.09, [0, 1.6, -0.4]), ...[-0.8, 0, 0.8].flatMap((x, k) => [pau([x, 1.58, -0.28], 0.26, 0.026, [Math.PI / 2, 0, 0]), pc(new THREE.TorusGeometry(0.2, 0.055, 7, 18), ["#5a3420", "#6e4428", "#4a2a1a"][k], [x, 1.32, -0.28], { surf: SURF.couro, top: "#8a5a38", s: [0.85, 1.25, 1] })])],
  meda: (o, _c, r) => feno(o.n ?? 1, r),
  foices() {
    const p: Geo[] = [viga(3.4, 0.14, 0.09, [0, 1.75, -0.4], [0, 0, 0], "#5a4330", "#80644a")];
    for (let k = 0; k < 6; k++) {
      const x = -1.4 + k * 0.56;
      p.push(ferro(cyl(0.016, 0.016, 0.16, 6), [x, 1.74, -0.3], [Math.PI / 2, 0, 0]));
      if (k === 4) { p.push(chato(box(0.34, 0.03, 0.02, 0.004), "#e8dcc0", [x, 1.56, -0.36]), ...[-0.11, -0.03, 0.05, 0.12].map((d) => chato(box(0.035, 0.11, 0.02, 0.004), "#e8dcc0", [x + d, 1.47, -0.36]))); continue; }
      p.push(pau([x, 1.02, -0.26], 1.35, 0.024, [0.05, 0, 0]));
      p.push(ferro(new THREE.TorusGeometry(0.34, 0.022, 4, 14, 1.9), [x + 0.02, 1.36, -0.24], [0, 0, 0.3], ACO, ACT));
    }
    return p;
  },
  arado: () => [viga(0.13, 0.13, 2.1, [0, 0.5, 0.2], [-0.12, 0, 0]), pau([-0.2, 0.72, -1.05], 1.25, 0.04, [-0.7, 0, 0.2]), pau([0.2, 0.72, -1.05], 1.25, 0.04, [-0.7, 0, -0.2]), viga(0.12, 0.62, 0.12, [0, 0.3, -0.35], [0.3, 0, 0]), ferro(new THREE.ConeGeometry(0.17, 0.62, 4), [0, 0.12, 0.05], [Math.PI / 2, 0.78, 0]), pau([0, 0.52, 1.25], 1, 0.045, [0, 0, Math.PI / 2])],
  tonel: (_o, _c, _r, i) => [placed(barrelGeo(i + 3), [0, 0, 0], [1.45, 1.4, 1.45], i)],
  alcapao(o, c, r) {
    // buraco com moldura, a tampa virada pra trás e a ponta da escada de mão
    const p: Geo[] = [chato(box(1.1, 0.02, 1.0, 0.004), "#050406", [0, 0.014, 0]), ...[-1, 1].flatMap((s) => [viga(0.14, 0.1, 1.24, [s * 0.6, 0.05, 0]), viga(1.32, 0.1, 0.14, [0, 0.05, s * 0.56])]), ...mv([...[-0.4, 0, 0.4].map((x, k) => viga(0.39, 1.06, 0.07, [x, 0.53, 0], [0, 0, 0], "#5a3e28", "#7a583a", k + 2)), viga(1.1, 0.12, 0.06, [0, 0.25, 0.06]), viga(1.1, 0.12, 0.06, [0, 0.82, 0.06]), ferro(new THREE.TorusGeometry(0.09, 0.016, 5, 12), [0, 0.95, 0.08])], 0, -0.62, 0, 0.05, -0.22)];
    for (const s of [-0.19, 0.19]) p.push(pau([s, 0.3, -0.3], 0.8, 0.035, [-0.14, 0, 0]));
    p.push(pau([0, 0.42, -0.32], 0.42, 0.024, [0, 0, Math.PI / 2]));
    for (let k = 0; k < 26; k++) p.push(pc(box(0.02, 0.014, 0.4, 0.003), PAL, [(r() - 0.5) * 2.6, 0.02, (r() - 0.3) * 2], { tex: 0, top: PALT, r: [0, r() * 6, 0] }));
    c.luz(o.x, 0.3, o.z, 2.2);
    return p;
  },
  "saco-podre": (_o, _c, r) => [sack("#8a7a5a", [0, 0, 0], 1.1), smooth(lathe([[0.001, 0], [0.3, 0.03], [0.34, 0.16], [0.24, 0.3], [0.1, 0.36], [0.001, 0.36]]), "#7a6a4c", [0.52, 0.02, 0.12], 1.05, "#a89470", DETAIL.cloth, [0, 0, 1.2]), ...mv(monte(0.42, true, r), 0.95, 0.24)],
  balanca: () => [pau([0, 0.75, 0], 1.5, 0.05), viga(0.8, 0.08, 0.5, [0, 0.04, 0]), viga(1.3, 0.06, 0.06, [0, 1.46, 0], [0, 0, 0.12]), ...[-1, 1].flatMap((s) => [pau([s * 0.6, 1.18 + s * 0.07, 0], 0.56, 0.008), ferro(lathe([[0.001, 0], [0.16, 0.02], [0.22, 0.08], [0.2, 0.08], [0.001, 0.03]], 14), [s * 0.6, 0.86 + s * 0.07, 0], [0, 0, 0], BRZ, BRT)])],
  carroca: (_o, _c, r) => [...carroca(false), ...Array.from({ length: 30 }, () => pc(box(0.022, 0.016, 0.45, 0.003), PAL, [(r() - 0.5) * 1.7, 1.05 + r() * 0.22, (r() - 0.5) * 2.6], { tex: 0, top: PALT, r: [0, r() * 6, r() * 0.4] })), ...mv(feno(0.62, r), 0, -0.4, 0, 1)],
  // ------------------------------------------------------------ porão
  "escada-mao"(o, c) {
    const p: Geo[] = [];
    for (const s of [-0.26, 0.26]) p.push(pau([s, 1.45, -0.42], 3, 0.045, [-0.1, 0, 0]));
    for (let k = 0; k < 9; k++) p.push(pau([0, 0.28 + k * 0.31, -0.3 - k * 0.031], 0.56, 0.026, [0, 0, Math.PI / 2]));
    c.claro(o.x, o.z + 0.2, 1.6, 2.4), c.luz(o.x, 1.4, o.z, 5);
    return p;
  },
  prateleira(o, _c, r) {
    const p: Geo[] = [...[-0.86, 0.86].map((x) => viga(0.09, 1.75, 0.42, [x, 0.88, -0.2])), ...[0.4, 0.95, 1.5].map((y) => viga(1.8, 0.06, 0.44, [0, y, -0.2]))];
    for (const y of [0.43, 0.98, 1.53]) for (let k = 0; k < 4; k++) {
      if (r() < 0.22) continue;
      const x = -0.62 + k * 0.41;
      if (o.v === "queijo") p.push(smooth(cyl(0.17, 0.17, 0.13, 16), r() < 0.4 ? "#8a8a5a" : "#d8a848", [x, y + 0.065, -0.18], 1, r() < 0.4 ? "#b0b47c" : "#f0cc78", DETAIL.none));
      else p.push(smooth(lathe([[0.001, 0], [0.1, 0], [0.13, 0.1], [0.12, 0.2], [0.07, 0.25], [0.08, 0.29], [0.001, 0.29]], 12), ["#8a5a3a", "#6a7a5a", "#a88a5a"][k % 3], [x, y, -0.18], 1, "#c8a070", DETAIL.none));
    }
    return p;
  },
  botas: () => [-0.12, 0.12].flatMap((x) => [smooth(cyl(0.085, 0.075, 0.34, 10), "#3a2418", [x, 0.2, -0.03], 1, "#6a4630", DETAIL.leather ?? DETAIL.none), smooth(ball(0.09), "#3a2418", [x, 0.06, 0.07], [0.85, 0.65, 1.5], "#6a4630", DETAIL.none)]),
  // o grão que vazou da tulha e entupiu o corredor: `n` = +1 desce pro norte, −1 pro sul
  derrame: (o, _c, r) => { const n = o.n ?? 1; return [...mv(monte(1.9, true, r), -0.2, n * 1.15), ...mv(monte(1.2, true, r), 0.9, n * 0.5), ...mv(monte(0.9, true, r), -1.1, n * 0.3), chato(cyl(0.2, 0.2, 0.02, 14), "#060405", [0.35, 0.56, n * 0.12], [n * -1.05, 0, 0]), chato(cyl(0.16, 0.16, 0.02, 14), "#060405", [-0.8, 0.28, n * -0.12], [n * -1.05, 0, 0])]; },
  "tonel-deitado": (_o, _c, r) => [...mv([placed(barrelGeo(9), [0, -0.62, 0], [1.75, 1.45, 1.75], 0)], 0, 0, 0, 0.62, Math.PI / 2), viga(1.3, 0.2, 0.16, [0, 0.1, -0.35]), viga(1.3, 0.2, 0.16, [0, 0.1, 0.35]), chato(cyl(0.13, 0.13, 0.03, 10), "#0a0605", [0.14, 0.42, 0.66], [Math.PI / 2, 0, 0]), chato(new THREE.CircleGeometry(0.5 + r() * 0.15, 16).rotateX(-Math.PI / 2), "#4a2430", [0.2, 0.017, 1.05])],
  queijos: (_o, _c, r) => Array.from({ length: 4 }, (_, k) => smooth(cyl(0.17, 0.17, 0.13, 16, ), k % 2 ? "#a8a060" : "#d8a848", [(r() - 0.5) * 1.3, k === 2 ? 0.17 : 0.07, (r() - 0.5) * 1], 1, "#f0d488", DETAIL.none, k === 2 ? [1.4, r() * 6, 0] : [0, r() * 6, 0.05])),
  // boca de túnel de rato: a parede furada, terra pra fora
  buraco: (_o, _c, r) => Array.from({ length: 13 }, (_, k) => placed(boulder(500 + k, 1, "#5a4a3c", "#8a7560", null), [(r() - 0.5) * 2.6, 0.03, (r() - 0.5) * 1.5], 0.09 + r() * 0.15, r() * 6)),
  esteira: (o, _c, r) => [pano(0.72, 0.07, 1.7, "#7a6a4a", [0, 0.04, 0.4], [0, (r() - 0.5) * 0.12, 0], "#a08e64"), pano(0.7, 0.09, 0.95, o.x % 2 > 1 ? VER : "#6a6e5a", [0.03 + r() * 0.08, 0.1, 0.7], [0, (r() - 0.5) * 0.5, 0], o.x % 2 > 1 ? "#5c9a6a" : "#8a9078"), smooth(ball(0.17), "#d8ccb0", [0, 0.14, -0.22], [1.35, 0.5, 0.9], "#efe6d2", DETAIL.cloth)],
  caldeirao(_o, _c, r) {
    const p: Geo[] = [ferro(lathe([[0.001, 0], [0.3, 0.05], [0.42, 0.24], [0.38, 0.5], [0.43, 0.54], [0.36, 0.54], [0.001, 0.42]], 18), [0, 0.14, 0]), chato(cyl(0.35, 0.35, 0.02, 18), "#1c1614", [0, 0.6, 0])];
    for (let k = 0; k < 3; k++) p.push(ferro(cyl(0.03, 0.03, 0.2, 6), [Math.cos(k * 2.09) * 0.26, 0.1, Math.sin(k * 2.09) * 0.26]));
    for (let k = 0; k < 13; k++) { const a = k * 0.483, q = 0.8 + r() * 0.2; p.push(pc(box(0.03, 0.02, 0.26, 0.005), "#8a6a48", [Math.cos(a) * q, 0.02, Math.sin(a) * q], { tex: 0, top: "#b08a60", r: [0, -a + Math.PI / 2 + (r() - 0.5) * 0.5, 0] })); }
    return p;
  },
  // olhos a carvão, dezenas, do tamanho que o braço alcançava
  olhos: (_o, _c, r) => Array.from({ length: 17 }, () => { const x = (r() - 0.5) * 3.2, y = 0.5 + r() * 1.2, k = 0.7 + r() * 0.8, z = -0.38; return [chato(new THREE.TorusGeometry(0.1 * k, 0.013, 4, 14).scale(1.5, 0.8, 0.6), "#0c0a0a", [x, y, z + 0.02], [-0.12, 0, 0]), chato(ball(0.042 * k).scale(1, 1, 0.4), "#0c0a0a", [x + (r() - 0.5) * 0.05, y, z + 0.03])]; }).flat(),
  "ninho-rato"(_o, _c, r) {
    const p: Geo[] = [pc(lathe([[1.1, 0], [1.05, 0.22], [0.82, 0.3], [0.5, 0.14], [0.001, 0.1]], 18), "#6a5a40", [0, 0, 0], { surf: SURF.palha, top: "#a08a5c" })];
    for (let k = 0; k < 26; k++) { const a = r() * 6.283, q = 0.7 + r() * 0.5; p.push(pano(0.34, 0.03, 0.12, ["#8a7a5a", "#5a6a4a", "#a89a7a", VER][k % 4], [Math.cos(a) * q, 0.2 + r() * 0.12, Math.sin(a) * q], [(r() - 0.5) * 0.6, -a, (r() - 0.5) * 0.6])); }
    p.push(...osso(0.3, 0.2, 1, 0.6), ...osso(-0.35, -0.1, 2.4, 0.5));
    for (let k = 0; k < 5; k++) p.push(ferro(cyl(0.045, 0.045, 0.016, 9), [(r() - 0.5) * 0.9, 0.17, (r() - 0.5) * 0.9], [r() * 0.6, 0, 0], BRZ, OURO));
    return p;
  },
  "parede-rota"(_o, _c, r) {
    const p: Geo[] = [], bl = (x: number, y: number, z: number, ry = 0, rz = 0) => p.push(pc(box(0.62, 0.36, 0.46, 0.05), "#8d867e", [x, y, z], { surf: SURF.cantaria, top: "#b8b0a4", r: [0, ry, rz], vary: 0.08 }));
    for (const s of [-1, 1]) for (let y = 0; y < 5; y++) for (let k = 0; k < 2 - (y > 2 ? 1 : 0); k++) bl(s * (1.75 + k * 0.6 + (y % 2) * 0.16), 0.19 + y * 0.37, 0);
    for (let k = 0; k < 11; k++) bl((r() - 0.5) * 4.4, 0.17, 0.7 + r() * 1.3, r() * 3, (r() - 0.5) * 0.5);
    return p;
  },
  marretas: () => [0, 1].flatMap((k) => mv([pau([0, 0.52, 0], 1.05, 0.03), ferro(box(0.4, 0.17, 0.17, 0.03), [0, 1.03, 0])], k * 0.4 - 0.2, -0.3, k * 0.5, 0.02, -0.28)),
  // ------------------------------------------------------------ paiol
  // espiga dentro da roda: "come do império"
  brasao(_o, c) {
    c.luz(_o.x, 1.3, _o.z + 0.5, 4);
    const p: Geo[] = [pc(cyl(0.72, 0.72, 0.12, 28), "#9a9286", [0, 1.25, -0.44], { surf: SURF.pedra, top: "#c4bbac", r: [Math.PI / 2, 0, 0] }), pc(new THREE.TorusGeometry(0.58, 0.06, 6, 28), "#a8a094", [0, 1.25, -0.37], { surf: SURF.pedra, top: "#d4cbbc" })];
    for (let k = 0; k < 8; k++) p.push(pc(box(0.05, 0.2, 0.05, 0.01), "#a8a094", [Math.sin(k * 0.785) * 0.47, 1.25 + Math.cos(k * 0.785) * 0.47, -0.37], { surf: SURF.pedra, top: "#d4cbbc", r: [0, 0, -k * 0.785] }));
    p.push(...espiga(1.05, [0, 1.12, -0.36], "#d4cbbc"));
    return p;
  },
  bigorna: () => [smooth(cyl(0.36, 0.42, 0.5, 14), "#6a4c32", [0, 0.25, 0], 1, "#b08a5c", DETAIL.bark), ferro(box(0.3, 0.12, 0.3, 0.03), [0, 0.56, 0]), ferro(box(0.62, 0.2, 0.28, 0.04), [0, 0.72, 0]), ferro(new THREE.ConeGeometry(0.12, 0.42, 10), [0.5, 0.74, 0], [0, 0, -Math.PI / 2]), ferro(box(0.075, 0.02, 0.7, 0.005), [-0.05, 0.835, 0.1], [0, 0.35, 0], ACO, ACT), ...mv([pau([0, 0.3, 0], 0.6, 0.028), ferro(box(0.24, 0.12, 0.12, 0.02), [0, 0.6, 0])], -0.55, 0.45, 0.8, 0.03, -1.45)],
  bancada: (_o, _c, r) => [viga(2.9, 0.1, 0.9, [0, 0.82, 0], [0, 0, 0], C.plank, C.plankT, 5), ...[-1.3, 1.3].flatMap((x) => [-0.35, 0.35].map((z) => viga(0.12, 0.8, 0.12, [x, 0.4, z]))), ...mv(espadaP(), -0.4, 0.05, 1.2, 0.9, Math.PI / 2 - 0.03), ...mv(escudoP(), 0.75, 0.1, 0, 0.93, -Math.PI / 2), ...[0, 1, 2, 3].map((k) => ferro(box(0.05, 0.04, 0.28, 0.008), [-1.2 + k * 0.17, 0.89, -0.2 + r() * 0.1], [0, (r() - 0.5) * 0.3, 0])), smooth(cyl(0.1, 0.09, 0.16, 10), "#5a3a28", [1.25, 0.95, -0.2], 1, "#8a6040", DETAIL.none)],
  lingotes(o) {
    const [a, b] = o.v === "bronze" ? [BRZ, BRT] : ["#7c8694", "#c0cad6"], p: Geo[] = [viga(1.75, 0.09, 0.2, [0, 0.05, -0.3]), viga(1.75, 0.09, 0.2, [0, 0.05, 0.3])];
    for (let y = 0; y < 4; y++) for (let k = 0; k < 5 - y; k++) for (const d of y % 2 ? [0] : [-0.24, 0.24]) p.push(ferro(box(0.28, 0.15, y % 2 ? 0.86 : 0.44, 0.04), [(k - (4 - y) / 2) * 0.33, 0.18 + y * 0.155, d], [0, 0, 0], a, b));
    return p;
  },
  armeiro(o) {
    const p: Geo[] = [viga(1.9, 0.1, 0.1, [0, 1.25, -0.36]), viga(1.9, 0.14, 0.34, [0, 0.1, -0.24]), ...[-0.9, 0.9].map((x) => viga(0.12, 1.5, 0.12, [x, 0.75, -0.36]))];
    if (o.v !== "vazio") {
      for (const x of [-0.62, -0.32, 0.62]) p.push(...mv(lanca(1.9), x, -0.24, 0, 0.12, -0.05));
      p.push(...mv(espadaP(), 0.02, -0.24, 0, 0.16, -0.05), ...mv(espadaP(), 0.3, -0.24, 0, 0.16, -0.05), ...mv(escudoP(), 0.42, 0.0, 0, 0.42, -0.2));
    } else p.push(...mv(lanca(1.9), 0.4, 0.5, 1.2, 0.04, Math.PI / 2));
    return p;
  },
  pilastra: () => [pc(box(0.94, 0.26, 0.94, 0.05), "#8a8278", [0, 0.13, 0], { surf: SURF.cantaria, top: "#b8b0a4" }), pc(box(0.7, 1.75, 0.7, 0.05), "#8d867e", [0, 1.12, 0], { surf: SURF.cantaria, top: "#b8b0a4" }), pc(box(0.98, 0.24, 0.98, 0.06), "#8a8278", [0, 2.1, 0], { surf: SURF.cantaria, top: "#c4bbac" })],
  // cota da milícia no cabide, com o chapéu de ferro em cima
  manequim: () => [pau([0, 0.8, 0], 1.6, 0.045), viga(0.6, 0.07, 0.6, [0, 0.04, 0]), viga(0.7, 0.07, 0.07, [0, 1.38, 0]), pano(0.3, 0.78, 0.3, VER, [-0.15, 1.02, 0], [0, 0, 0.05], "#5c9a6a"), pano(0.3, 0.78, 0.3, CRU, [0.15, 1.02, 0], [0, 0, -0.05], "#ffffff"), chato(box(0.62, 0.07, 0.33, 0.01), "#46311c", [0, 0.92, 0]), ...espiga(0.42, [0, 1.12, 0.17]), ferro(ball(0.2), [0, 1.72, 0], [0, 0, 0], ACO, ACT), ferro(cyl(0.34, 0.36, 0.04, 20), [0, 1.68, 0], [0, 0, 0], ACO, ACT)],
  ordens(o, c, r) {
    c.luz(o.x, 1.1, o.z + 0.3, 5), c.chama(o.x + 0.95, 1.18, o.z - 0.1, 0, 0.3);
    const p: Geo[] = [viga(2.6, 0.1, 1.1, [0, 0.82, 0], [0, 0, 0], C.plank, C.plankT, 8), viga(2.4, 0.66, 0.08, [0, 0.45, 0.42]), ...[-1.1, 1.1].map((x) => viga(0.12, 0.78, 0.9, [x, 0.4, 0])), chato(box(1.25, 0.012, 0.75, 0.002), "#d8c69a", [-0.25, 0.88, 0], [0, 0.06, 0]), pc(cyl(0.04, 0.05, 0.22, 9), "#e8dfc6", [0.95, 0.98, -0.1], { tex: 0, top: "#fff6e0" }), chato(box(0.34, 0.014, 0.44, 0.002), "#f4ecd8", [0.6, 0.885, 0.12], [0, -0.25, 0])];
    for (const [a, b, l, t] of [[-0.5, 0.05, 0.7, 0.3], [-0.2, -0.1, 0.6, -0.8], [0.05, 0.1, 0.4, 1.3]] as const) p.push(chato(box(l, 0.006, 0.025, 0.001), "#8a4a34", [a, 0.891, b], [0, t, 0]));
    for (let k = 0; k < 7; k++) p.push(ferro(cyl(0.03, 0.035, 0.08, 8), [-0.75 + r(), 0.93, (r() - 0.5) * 0.5], [0, 0, 0], k % 2 ? "#a8303a" : VER, k % 2 ? "#d8606a" : "#6ab07a"));
    return p;
  },
  estandarte: () => [pau([0, 2.0, -0.34], 1.3, 0.035, [0, 0, Math.PI / 2]), pano(0.52, 1.35, 0.03, VER, [-0.26, 1.3, -0.35], [0.03, 0, 0]), pano(0.52, 1.35, 0.03, CRU, [0.26, 1.3, -0.35], [0.03, 0, 0]), ...espiga(1.1, [0, 1.12, -0.31]), ...[-0.4, 0, 0.4].map((x) => chato(box(0.2, 0.12, 0.03, 0.005), OURO, [x, 0.6, -0.33]))],
};
export const doCeleiro = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] => DES[o.k as ObraCeleiro](o, c, r, i);
