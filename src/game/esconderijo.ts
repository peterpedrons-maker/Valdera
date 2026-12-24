import * as THREE from "three";
import type { Obra, ObraEsconderijo } from "../sim/data/mina";
import { bronze, chato, corda, cranio, ferro, girado, lisa, pano, pedra, vela } from "./cripta";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas do Esconderijo dos Bandidos. A planta e o motivo de cada uma estão em sim/data/esconderijo.ts.
// Três mãos: o cárcere do império, tudo no tamanho de ogro; a quadrilha, que se ajeitou com o que achou; e Dona Brites,
// que gosta de madeira encerada e de cada coisa com a sua etiqueta.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const MA = "#6a4a30", MAT = "#94703f", NO = "#4a2e22", NOT = "#7a5238", OU = "#c8963c", OUT = "#ffe08a", PR = "#8a94a2", PRT = "#e0e8f0", CH = "#6a6e76", CHT = "#a8adb6", LI = "#c8c0ae", LIT = "#ece6d6", VE = "#7a2a34", VET = "#a84a52", AZ = "#3a4660", AZT = "#5a6a8c";
const metal = (g: Geo, c: string, p: V3, t: string, s: V3 | number = 1, r: V3 = [0, 0, 0]) => smooth(g, c, p, s, t, DETAIL.metal, r);
const mad = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => viga(w, h, d, p, r, MA, MAT);
const nobre = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => pc(box(w, h, d, 0.02), NO, p, { surf: SURF.madeira, top: NOT, r });
const elo = (p: V3, R: number, e: number, r: V3) => metal(new THREE.TorusGeometry(R, e, 6, 14), "#4b4c56", p, "#7d808e", 1, r);
// corrente pendurada: elos de través, um sim, um não
const corrente = (a: V3, b: V3, n: number, R = 0.055, cai = 0): Geo[] => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return elo([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sin(u * PI) * cai, a[2] + (b[2] - a[2]) * u], R, R * 0.3, [i % 2 ? PI / 2 : 0.2, i % 2 ? 0 : PI / 2, 0]); });
const etiqueta = (p: V3, r: V3 = [0, 0, 0]): Geo[] => [chato(box(0.17, 0.11, 0.012, 0.002), LIT, p, r), ...[0.02, -0.02].map((y) => chato(box(0.11, 0.008, 0.006, 0.001), "#4a3a34", [p[0], p[1] + y, p[2] + 0.009], r))];
const caixa = (w: number, h: number, d: number, p: V3, ry = 0): Geo[] => mv([mad(w, h, d, [0, h / 2, 0]), ...[-1, 1].flatMap((s) => [mad(0.07, h + 0.02, d + 0.03, [s * (w / 2 - 0.05), h / 2, 0])]), mad(w + 0.02, 0.06, d + 0.03, [0, h - 0.05, 0]), ...etiqueta([0, h * 0.5, d / 2 + 0.02])], p[0], p[2], ry, p[1]);
const garrafa = (p: V3, c = "#2f4a34", r: V3 = [0, 0, 0], k = 1) => smooth(lathe([[0.001, 0], [0.055, 0.01], [0.055, 0.17], [0.022, 0.23], [0.02, 0.31], [0.001, 0.31]], 10), c, p, k, "#6a8a6a", DETAIL.none, r);
const moedas = (n: number, r: () => number, R: number, y: number, falsa = false): Geo[] => Array.from({ length: n }, (_, k) => { const a = r() * 6.28, d = Math.sqrt(r()) * R; return metal(cyl(0.05, 0.05, 0.016, 10), falsa ? CH : OU, [cos(a) * d, y + (1 - d / R) * 0.16 * r(), sin(a) * d * 0.8], falsa ? CHT : OUT, 1, [(r() - 0.5) * 0.9, k, (r() - 0.5) * 0.9]); });
const livro = (w: number, h: number, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(box(w, h, 0.2, 0.008), c, p, { tex: 0, top: LIT, r });
const chaveG = (p: V3, k: number, c = "#8a7a5a", t = "#c8b890", r: V3 = [0, 0, 0]): Geo[] => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(k, k, k));
  return [metal(new THREE.TorusGeometry(0.07, 0.02, 6, 14), c, [0, 0, 0], t), metal(cyl(0.018, 0.018, 0.3, 7), c, [0, -0.22, 0], t), metal(box(0.09, 0.05, 0.025, 0.004), c, [0.05, -0.34, 0], t), metal(box(0.06, 0.035, 0.025, 0.004), c, [0.04, -0.27, 0], t)].map((g) => g.applyMatrix4(m));
};
// folha de grade de cela, deitada no plano XY, com a dobradiça em x = 0
const folha = (w: number, h: number, r: () => number, torta = 0): Geo[] => {
  const n = Math.round(w / 0.27);
  return [...Array.from({ length: n }, (_, i) => { const x = ((i + 0.5) / n) * w, m = torta * sin((x / w) * PI); return m ? pc(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0, 0), new THREE.Vector3(x + (r() - 0.5) * 0.12, h * 0.5, m), new THREE.Vector3(x, h, 0)]), 8, 0.038, 7), "#4b4c56", [0, 0, 0], { surf: SURF.ferro, top: "#6d6f7c" }) : ferro(cyl(0.038, 0.038, h, 8), [x, h / 2, 0]); }),
    ...[0.12, h * 0.5, h - 0.06].map((y) => ferro(box(w, 0.1, 0.07, 0.01), [w / 2, y, torta ? torta * (y > 0.2 && y < h - 0.1 ? 0.9 : 0) : 0])), ...[0, w].map((x) => ferro(box(0.1, h, 0.09, 0.015), [x, h / 2, 0])), ferro(box(0.34, 0.42, 0.14, 0.02), [w - 0.24, h * 0.5, 0.02]), bronze(cyl(0.06, 0.06, 0.03, 12), [w - 0.24, h * 0.5 + 0.03, 0.1], [PI / 2, 0, 0])];
};

const DES: Record<ObraEsconderijo, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= o corpo da guarda
  // a escada por baixo do cofre: degrau de ogro, gasto no meio, e o dia caindo do fundo arrancado
  "escada-casa"(o, c) {
    c.claro(o.x, o.z - 1.6, 4.2, 6, 0.8), c.luz(o.x, 1.4, o.z - 1.2, 6.2);
    const p: Geo[] = [];
    for (let i = 0; i < 4; i++) p.push(pedra(3.7, 0.3 * (i + 1), 0.42, [0, 0.15 * (i + 1), 0.1 + i * 0.4], [0, 0, 0], "#8a7c68", "#b8aa92", i), lisa(ball(1), [0, 0.3 * (i + 1) + 0.005, 0.06 + i * 0.4], [0, 0, 0], [0.7, 0.012, 0.17], "#9a8c76", "#cabca2"));
    for (const s of [-1, 1]) p.push(pedra(0.4, 1.8, 1.9, [s * 2.05, 0.9, 0.6], [0, 0, 0], "#7d705e", "#a89a84", s + 4));
    // o fundo do cofre, dobrado e encostado
    return [...p, ferro(box(1.5, 1.2, 0.07, 0.03), [-1.0, 0.62, -0.45], [-0.3, 0.12, 0.05]), ...[-0.55, 0.55].map((x) => bronze(ball(0.05), [-1.0 + x, 1.1, -0.56]))];
  },
  // garrafeira de parede, com mais buraco vazio que cheio
  garrafeira(_o, _c, r) {
    const p: Geo[] = [mad(2.5, 0.1, 0.5, [0, 0.08, -0.3]), mad(2.5, 0.1, 0.5, [0, 1.86, -0.3]), ...[-1.2, 0, 1.2].map((x) => mad(0.1, 1.8, 0.5, [x, 0.96, -0.3])), chato(box(2.4, 1.75, 0.03, 0.005), "#1c1410", [0, 0.96, -0.52])];
    for (let k = 0; k < 4; k++) { p.push(mad(2.4, 0.05, 0.46, [0, 0.46 + k * 0.4, -0.3])); for (let i = 0; i < 8; i++) if (r() < 0.62) p.push(garrafa([-1.02 + i * 0.29 + (i > 3 ? 0.06 : 0), 0.2 + k * 0.4, -0.42], r() < 0.5 ? "#2f4a34" : "#5a2a30", [PI / 2, 0, 0], 1.1)); }
    return p;
  },
  // estante aberta pra dentro da passagem, com o regulamento de trinco
  "estante-falsa"(_o, _c, r) {
    const f: Geo[] = [nobre(1.7, 0.08, 0.34, [0.85, 0.06, 0]), nobre(1.7, 0.08, 0.34, [0.85, 2.0, 0]), nobre(0.08, 2.0, 0.34, [0.04, 1.02, 0]), nobre(0.08, 2.0, 0.34, [1.66, 1.02, 0]), nobre(1.62, 1.9, 0.05, [0.85, 1.02, -0.14])];
    for (let k = 0; k < 4; k++) { f.push(nobre(1.6, 0.05, 0.3, [0.85, 0.5 + k * 0.48, 0])); for (let i = 0; i < 9; i++) if (r() < 0.86) { const h = 0.27 + r() * 0.1; f.push(livro(0.09 + r() * 0.05, h, ["#5a2a2a", "#2f4a44", "#6a5030", "#3a3a52"][(i + k) % 4], [0.18 + i * 0.165, 0.12 + k * 0.48 + h / 2, 0.02], [0, 0, (r() - 0.5) * 0.14])); } }
    f.push(livro(0.13, 0.36, "#c8a04a", [1.5, 1.3, 0.05], [0.5, 0, 0]));
    return [...mv(f, -1.75, 0.1, 1.35), ...[-1, 1].map((s) => mad(0.16, 2.1, 0.3, [s * 1.95, 1.05, 0])), mad(4.1, 0.16, 0.3, [0, 2.12, 0])];
  },
  // argolas de parede, grossas como braço, com o que sobrou de corrente
  argolas(o, _c, r) {
    const n = o.n ?? 3, p: Geo[] = [];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 1.1, L = 3 + Math.floor(r() * 5);
      p.push(ferro(box(0.3, 0.3, 0.08, 0.03), [x, 1.5, -0.46]), elo([x, 1.36, -0.38], 0.14, 0.035, [0.25, 0, 0]), ...corrente([x, 1.22, -0.36], [x + (r() - 0.5) * 0.1, 1.22 - L * 0.13, -0.38], L, 0.075));
      if (i === 1 && n === 3) p.push(smooth(lathe([[0.001, 0], [0.07, 0], [0.075, 0.14], [0.065, 0.14]], 12), "#8a94a2", [x + 0.16, 1.12, -0.33], 1, "#d0d8e2", DETAIL.metal, [0, 0, 0.3]));
    }
    return p;
  },
  "caixas-etiqueta": (_o, _c, r) => [...caixa(0.9, 0.62, 0.66, [0, 0, 0], (r() - 0.5) * 0.3), ...caixa(0.6, 0.46, 0.5, [0.12, 0.62, -0.05], (r() - 0.5) * 0.8), ...caixa(0.55, 0.42, 0.5, [-0.72, 0, 0.22], 0.4)],
  // uniforme passado, com o nome na gola: túnica, cinto, capacete no gancho de cima
  "cabides-guarda"(o) {
    const n = (o.n ?? 3) + 1, w = n * 0.74, p: Geo[] = [mad(w + 0.2, 0.1, 0.1, [0, 1.62, -0.36]), mad(w + 0.2, 0.06, 0.34, [0, 1.94, -0.3])];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.74;
      p.push(ferro(cyl(0.014, 0.014, 0.16, 5), [x, 1.6, -0.28], [PI / 2, 0, 0]), pano(0.5, 0.66, 0.15, "#4e535e", [x, 1.22, -0.26], [0, 0, 0], "#747a88"), pano(0.44, 0.3, 0.14, "#4e535e", [x, 0.78, -0.26], [0.05, 0, 0], "#747a88"), ...[-1, 1].map((s) => pano(0.13, 0.56, 0.14, "#4e535e", [x + s * 0.28, 1.2, -0.26], [0, 0, s * 0.12], "#747a88")), pano(0.47, 0.07, 0.17, "#4a3426", [x, 0.95, -0.25], [0, 0, 0], "#6e5038"), bronze(box(0.09, 0.08, 0.03, 0.01), [x, 0.95, -0.155]), pano(0.1, 0.5, 0.03, "#b5652e", [x, 1.24, -0.175], [0, 0, 0], "#d8864a"), chato(box(0.13, 0.045, 0.012, 0.002), LIT, [x, 1.5, -0.18]));
      if (i % 3 !== 1) p.push(metal(lathe([[0.17, 0], [0.13, 0.03], [0.125, 0.12], [0.07, 0.2], [0.001, 0.22]], 16), "#5a5e68", [x, 1.97, -0.28], "#8a8f9a"));
      p.push(...[-1, 1].map((s) => pc(box(0.13, 0.2, 0.3, 0.04), "#3a2a20", [x + s * 0.1, 0.1, -0.2], { tex: 0, top: "#5e4634" })));
    }
    return p;
  },
  // espelho rachado, de corpo inteiro
  espelho: () => [mad(0.9, 0.08, 0.5, [0, 0.05, -0.2]), ...[-0.42, 0.42].map((x) => mad(0.08, 1.8, 0.1, [x, 0.94, -0.26])), mad(0.94, 0.12, 0.1, [0, 1.86, -0.26]), metal(box(0.76, 1.6, 0.03, 0.004), "#7a8c9a", [0, 0.98, -0.26], "#d8e8f0"), ...[[0.1, 1.3, 0.6], [0.2, 1.1, -0.4], [-0.05, 1.45, 1.2]].map(([x, y, a]) => chato(box(0.5, 0.008, 0.008, 0.001), "#2c3238", [x, y, -0.24], [0, 0, a]))],
  // banco no tamanho deles: pedra inteira, com uma caixa do lado pra gente subir
  "banco-ogro": () => [pedra(3.0, 0.3, 1.0, [0, 0.72, 0], [0, 0, 0], "#8a7c68", "#b8aa92"), ...[-1.1, 1.1].map((x) => pedra(0.5, 0.6, 0.86, [x, 0.3, 0], [0, 0, 0], "#7d705e", "#a89a84")), ...caixa(0.5, 0.34, 0.42, [0.5, 0, 0.78], 0.3), smooth(lathe([[0.001, 0], [0.07, 0], [0.075, 0.13], [0.065, 0.13]], 10), "#8a94a2", [-0.6, 0.87, 0.1], 1, "#d0d8e2")],
  // quarenta ganchos, trinta e nove chaves
  "quadro-chaves"() {
    const p: Geo[] = [mad(2.5, 1.5, 0.08, [0, 1.3, -0.44]), nobre(2.6, 0.1, 0.12, [0, 2.06, -0.42]), nobre(2.6, 0.1, 0.12, [0, 0.54, -0.42])];
    for (let k = 0; k < 40; k++) { const x = -1.1 + (k % 10) * 0.245, y = 1.88 - Math.floor(k / 10) * 0.35; p.push(ferro(cyl(0.012, 0.012, 0.08, 5), [x, y, -0.38], [PI / 2, 0, 0])); if (k < 39) p.push(...chaveG([x, y - 0.05, -0.36], 0.6, k % 4 ? "#7a5a44" : "#8a6a4c", "#a8805c", [0, 0, ((k * 7) % 5) * 0.05 - 0.1])); else p.push(chato(new THREE.RingGeometry(0.07, 0.085, 16), LIT, [x, y - 0.08, -0.39])); }
    return p;
  },
  "livro-ponto": () => [nobre(0.8, 0.07, 0.56, [0, 0.05, 0]), nobre(0.13, 0.95, 0.13, [0, 0.52, 0]), nobre(0.95, 0.06, 0.62, [0, 1.06, 0.02], [0.42, 0, 0]), ...[-1, 1].map((s) => pc(box(0.4, 0.06, 0.5, 0.01), LI, [s * 0.21, 1.13, 0.01], { tex: 0, top: LIT, r: [0.42, 0, -s * 0.08] })), ...Array.from({ length: 12 }, (_, k) => chato(box(0.2 + (k % 3) * 0.04, 0.005, 0.014, 0.001), k % 5 === 3 ? VE : "#4a3a34", [k % 2 ? 0.21 : -0.21, 1.25 - Math.floor(k / 2) * 0.034, -0.17 + Math.floor(k / 2) * 0.075], [0.42, 0, 0])), metal(cyl(0.05, 0.06, 0.08, 10), "#2a2830", [0.4, 1.2, -0.2], "#5a5868")],
  // a grade grande: duas folhas de três metros, abertas pra dentro da boca das celas
  "grade-mestra"(_o, _c, r) {
    const a = folha(1.9, 2.3, r), b = folha(1.9, 2.3, r);
    return [...mv(a, -2.0, 0, 1.45), ...mv(b, 2.0, 0, PI - 1.35), ...[-1, 1].map((s) => pedra(0.5, 2.5, 0.6, [s * 2.2, 1.25, 0], [0, 0, 0], "#7d705e", "#b0a28a")), pedra(4.9, 0.36, 0.6, [0, 2.6, 0], [0, 0, 0], "#7d705e", "#b0a28a"), ...corrente([-1.9, 1.2, 0.25], [-1.5, 0.5, 0.35], 7, 0.07)];
  },
  // gaiolões de cachorro, um em cima da palha do outro
  canil(o, _c, r) {
    const n = o.n ?? 2, p: Geo[] = [];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 1.5;
      p.push(mad(1.4, 0.1, 1.1, [x, 0.07, 0]), mad(1.46, 0.1, 1.16, [x, 1.12, 0]), mad(1.36, 1.0, 0.07, [x, 0.6, -0.5]), ...[-0.66, 0.66].flatMap((a) => [-0.5, 0.5].map((b) => mad(0.09, 1.05, 0.09, [x + a, 0.6, b]))), ...Array.from({ length: 6 }, (_, k) => ferro(cyl(0.02, 0.02, 0.96, 6), [x - 0.5 + k * 0.2, 0.6, 0.5])));
      for (let k = 0; k < 10; k++) p.push(pc(box(0.3, 0.02, 0.025, 0.004), "#c8a45a", [x + (r() - 0.5) * 1.1, 0.14, (r() - 0.5) * 0.9], { tex: 0, top: "#e8cc8a", r: [0, r() * 6, 0] }));
      p.push(...etiqueta([x + 0.3, 0.9, 0.55]), ...(i % 2 ? [smooth(lathe([[0.001, 0], [0.16, 0.01], [0.2, 0.09], [0.17, 0.08]], 14), "#8a94a2", [x - 0.2, 0.02, 0.86], 1, "#c8d0da", DETAIL.metal)] : [pc(box(0.44, 0.02, 0.3, 0.004), "#6a4a30", [x, 1.18, 0], { tex: 0, r: [0, 0.4, 0] })]));
    }
    return p;
  },
  // rede de dormir entre dois paus, com a manta caindo
  rede(_o, _c, r) {
    const k = r() < 0.5 ? 0 : 1, c = ["#8a5a3c", "#5a6a5a"][k], t = ["#b88460", "#849a80"][k], p: Geo[] = [...[-1, 1].flatMap((s) => [pau([s * 1.25, 0.82, 0], 1.64, 0.055), mad(0.5, 0.08, 0.5, [s * 1.25, 0.04, 0])])];
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.5, y = 0.52 + u * u * 0.72; p.push(pano(0.24, 0.05, 0.62 - Math.abs(u) * 0.36, c, [u * 1.0, y, 0], [0, 0, Math.atan(u * 1.44)], t)); }
    return [...p, ...[-1, 1].flatMap((s) => [-0.12, 0, 0.12].map((z) => corda([[s * 0.98, 1.14, z], [s * 1.12, 1.32, z * 0.5], [s * 1.25, 1.48, 0]], 0.012))), pano(0.42, 0.13, 0.36, LI, [-0.62, 0.86, 0], [0, 0, -0.75], LIT), pano(0.36, 0.44, 0.05, t, [0.2, 0.42, 0.32], [0.1, 0, 0.05], LI)];
  },

  // ================================================================= as celas
  // porta de cela, no tamanho deles. "rota": caiu pra fora com dobradiça e tudo; "aberta": a quadrilha pôs de volta
  "porta-cela"(o, _c, r) {
    const p: Geo[] = [...[-1, 1].map((s) => pedra(0.36, 2.35, 0.9, [s * 1.66, 1.17, 0], [0, 0, 0], "#7d705e", "#b0a28a", s + 2)), pedra(3.7, 0.3, 0.9, [0, 2.34, 0], [0, 0, 0], "#7d705e", "#b0a28a"), chato(box(0.3, 0.16, 0.02, 0.004), "#2c2620", [0, 2.34, 0.46])];
    if (o.v === "aberta") return [...p, ...mv(folha(2.6, 2.1, r), -1.42, -0.1, 1.5)];
    const f = folha(2.6, 2.05, r, 0.32).map((g) => g.rotateX(PI / 2 - 0.05));
    return [...p, ...mv(f, -1.2 + (r() - 0.5) * 0.3, 0.7, (r() - 0.5) * 0.24, 0.1), ...[0.5, 1.6].map((y) => pedra(0.2, 0.16, 0.2, [-1.4, y, 0.4], [0.3, 0.2, 0.4], "#8a7c68", "#c4b69c")), ...Array.from({ length: 5 }, (_, k) => pedra(0.16 + r() * 0.16, 0.09, 0.15, [-1.1 + k * 0.5, 0.05, 0.3 + r() * 0.5], [0, r() * 6, 0.2], "#8a7c68", "#c4b69c", k))];
  },
  // o roubo de cada cela, em prateleira e com etiqueta
  espolio(o, c, r) {
    const p: Geo[] = [mad(3.0, 0.08, 0.7, [0, 0.52, 0]), mad(3.0, 0.08, 0.6, [0, 1.2, -0.06]), ...[-1.46, 0, 1.46].flatMap((x) => [mad(0.09, 1.7, 0.09, [x, 0.85, -0.3]), mad(0.09, 0.56, 0.09, [x, 0.28, 0.3])]), ...[-1, 0, 1].flatMap((x) => etiqueta([x, 0.5, 0.36]))];
    const X = (k: number, n: number) => -1.25 + (k / (n - 1)) * 2.5;
    if (o.v === "pano") { for (let k = 0; k < 22; k++) { const u = k % 2; p.push(pano(0.4, 0.1, 0.46, ["#7a2a34", "#c8a04a", "#3a5a7a", "#8a7aa0", "#4a6a4a"][k % 5], [X(Math.floor(k / 4), 6), (u ? 1.3 : 0.62) + (Math.floor(k / 2) % 2) * 0.11, u ? -0.06 : 0], [0, 0, 0], ["#a84a52", "#ecd08a", "#6a8ab0", "#b8a8cc", "#7a9a78"][k % 5])); } p.push(pano(0.5, 0.95, 0.1, LIT, [1.0, 1.75 - 0.5, 0.34], [0.05, 0, 0], "#ffffff"), pano(0.66, 0.3, 0.14, LIT, [1.0, 0.72, 0.42], [0.1, 0, 0], "#ffffff")); }
    else if (o.v === "prata") { c.luz(o.x, 1.2, o.z - 0.4, 3); for (let k = 0; k < 12; k++) { const x = X(Math.floor(k / 2), 6), y = k % 2 ? 1.24 : 0.56; p.push(k % 3 === 0 ? metal(lathe([[0.001, 0], [0.09, 0], [0.03, 0.05], [0.025, 0.16], [0.09, 0.2], [0.1, 0.32], [0.085, 0.32]], 14), PR, [x, y, 0], PRT) : k % 3 === 1 ? metal(lathe([[0.001, 0], [0.2, 0.01], [0.24, 0.04], [0.2, 0.03]], 18), PR, [x, y + 0.24, -0.12], PRT, 1, [1.3, 0, 0]) : metal(lathe([[0.001, 0], [0.1, 0.01], [0.13, 0.14], [0.06, 0.22], [0.075, 0.28]], 14), OU, [x, y, 0], OUT)); } p.push(...mv(moedas(26, r, 0.5, 0.03), 0.9, 0.7)); }
    else if (o.v === "santo") { for (let k = 0; k < 3; k++) { const x = -0.95 + k * 0.95, m = [AZ, "#8a7a5a", VE][k], t = [AZT, "#b8a884", VET][k]; p.push(...mv([smooth(lathe([[0.17, 0], [0.13, 0.3], [0.11, 0.5], [0.05, 0.56]], 14), m, [0, 0, 0], 1, t), smooth(ball(0.085), "#c89a78", [0, 0.64, 0], 1, "#e8c4a4"), smooth(ball(0.1), t, [0, 0.66, -0.03], [1, 1.05, 0.9], m), metal(new THREE.TorusGeometry(0.13, 0.014, 6, 20), OU, [0, 0.7, -0.05], OUT)], x, 0, PI + (k - 1) * 0.12, 1.24)); } p.push(...[0, 1, 2, 3].map((k) => bronze(lathe([[0.001, 0], [0.09, 0.01], [0.03, 0.05], [0.025, 0.24], [0.06, 0.28]], 12), [-1.1 + k * 0.42, 0.56, 0.05])), bronze(lathe([[0.2, 0], [0.15, 0.08], [0.11, 0.24], [0.001, 0.28]], 18), [0.95, 0.56, 0])); }
    else { for (let k = 0; k < 9; k++) p.push(...mv([metal(box(0.05, 0.9, 0.02, 0.006), PR, [0, 0.45, 0], PRT), mad(0.2, 0.05, 0.05, [0, 0.9, 0]), mad(0.045, 0.2, 0.045, [0, 1.02, 0])], X(k, 9), 0.3, 0, 0.02)); p.push(...[-0.9, 0, 0.9].map((x) => ferro(cyl(0.26, 0.26, 0.05, 20), [x, 1.5, -0.1], [1.35, 0, 0])), ...[-0.9, 0, 0.9].map((x) => bronze(ball(0.07), [x, 1.5, -0.05]))); }
    return p;
  },
  // cela de quem foi pago e não voltou: palha, tigela, e o nome na parede
  refem: (o, c, r) => { c.luz(o.x, 1, o.z, 2.6); return [...[-1.4, 1.4].flatMap((x) => [pano(0.9, 0.14, 1.7, "#a88a4e", [x, 0.08, 0.6], [0, 0, 0], "#d8bc7a"), pano(0.8, 0.08, 0.9, "#6a6a62", [x, 0.18, 0.9], [0, 0.1, 0.02], "#92928a"), smooth(lathe([[0.001, 0], [0.1, 0.01], [0.13, 0.06], [0.11, 0.05]], 12), "#7a6248", [x + 0.55, 0.01, -0.2], 1, "#a88a64")]), ...Array.from({ length: 36 }, (_, k) => chato(box(0.016, 0.13, 0.012, 0.002), LI, [-1.6 + (k % 18) * 0.075 + Math.floor((k % 18) / 5) * 0.05, 1.5 - Math.floor(k / 18) * 0.22, -1.06], [0, 0, k % 5 === 4 ? 1.1 : (r() - 0.5) * 0.1])), chato(box(0.7, 0.4, 0.02, 0.004), LIT, [0.9, 1.45, -1.06]), ...[0, 1, 2, 3].map((k) => chato(box(0.5, 0.02, 0.012, 0.002), k === 1 ? VE : "#4a3a34", [0.9, 1.57 - k * 0.08, -1.04]))]; },
  // cama de laje, três metros e a corrente do pé. `n` menor que 1: a do pequeno
  "cama-ogro"(o) {
    const k = o.n ?? 1;
    return [pedra(1.7 * k, 0.5 * k, 3.0 * k, [0, 0.25 * k, 0.4], [0, 0, 0], "#8a7c68", "#b8aa92"), pano(1.5 * k, 0.12, 2.7 * k, "#6a5a48", [0, 0.54 * k, 0.4], [0, 0, 0], "#94836a"), pedra(1.2 * k, 0.24 * k, 0.5 * k, [0, 0.66 * k, 0.4 - 1.15 * k], [0, 0, 0], "#9a8c76", "#cabca2"), ...corrente([0.7 * k, 0.6 * k, 0.4 + 1.3 * k], [1.0 * k, 0.05, 0.4 + 1.55 * k], Math.round(7 * k), 0.085 * k), elo([1.05 * k, 0.07, 0.5 + 1.6 * k], 0.24 * k, 0.05 * k, [PI / 2, 0, 0])];
  },
  // o prego do chicote e a marca que ele deixou na parede de tanto pendurar
  chicote: () => [ferro(cyl(0.035, 0.035, 0.26, 7), [0, 1.86, -0.38], [PI / 2, 0, 0]), chato(box(0.5, 0.9, 0.012, 0.004), "#5e5242", [0, 1.36, -0.485]), smooth(new THREE.TorusGeometry(0.24, 0.035, 6, 22), "#4a3024", [0, 1.6, -0.36], 1, "#7a5238"), smooth(new THREE.TorusGeometry(0.18, 0.03, 6, 22), "#4a3024", [0.03, 1.62, -0.33], 1, "#7a5238"), corda([[0.2, 1.5, -0.36], [0.26, 1.1, -0.38], [0.12, 0.7, -0.4], [0.18, 0.4, -0.4]], 0.02), mad(0.09, 0.5, 0.09, [-0.24, 1.36, -0.36], [0, 0, 0.1])],
  // boi riscado com unha, um metro de comprido
  "boi-riscado": () => { const l = (a: [number, number], b: [number, number]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return chato(box(L, 0.026, 0.012, 0.002), "#d8ccb0", [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.485], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]); }; const q: [number, number][] = [[-0.5, 1.02], [-0.46, 1.42], [0.2, 1.46], [0.34, 1.6], [0.56, 1.52], [0.6, 1.36], [0.36, 1.28], [0.3, 1.02], [-0.5, 1.02]]; return [...q.slice(1).map((b, i) => l(q[i], b)), ...[-0.42, -0.26, 0.12, 0.26].map((x) => l([x, 1.02], [x - 0.03, 0.72])), l([0.38, 1.6], [0.3, 1.76]), l([0.5, 1.56], [0.6, 1.72]), l([-0.48, 1.36], [-0.62, 1.1])]; },
  // forno de derreter: boca acesa, cadinho em cima e a calha
  "forja-chumbo"(o, c, r) {
    c.chama(o.x, 0.5, o.z + 0.34, 6.4, 1.1);
    const p: Geo[] = [pc(box(2.2, 1.0, 1.2, 0.08), "#8a5a44", [0, 0.5, -0.2], { surf: SURF.tijolo, top: "#b0806a" }), pc(box(1.4, 1.5, 0.8, 0.1), "#7a4e3c", [0, 1.7, -0.34], { surf: SURF.tijolo, top: "#a07260" }), chato(box(0.8, 0.56, 0.1, 0.06), "#1c100c", [0, 0.46, 0.4]), ferro(box(2.3, 0.1, 1.3, 0.02), [0, 1.02, -0.18])];
    c.brilho.push(...[-0.2, 0.05, 0.24].map((x) => new THREE.OctahedronGeometry(0.1, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(o.x + x, 0.26 + r() * 0.08, o.z + 0.44))));
    p.push(ferro(lathe([[0.001, 0], [0.2, 0.02], [0.28, 0.2], [0.3, 0.34], [0.25, 0.32]], 16), [0.74, 1.06, 0.1]), metal(cyl(0.25, 0.25, 0.02, 16), "#b8bcc4", [0.74, 1.36, 0.1], "#f4f6fa"), ferro(box(0.1, 0.06, 0.9, 0.01), [1.24, 0.82, 0.3], [0.3, 0, 0]), ...[0, 1, 2].map((k) => ferro(cyl(0.02, 0.02, 0.9, 6), [-0.8 + k * 0.14, 1.5, 0.1], [0.15, 0, (k - 1) * 0.1])));
    return p;
  },
  // prensa de cunhar: rosca, travessa com dois pesos e o carimbo do Intendente
  prensa(_o, _c, r) {
    const p: Geo[] = [mad(2.6, 0.5, 1.6, [0, 0.25, 0.2]), ...[-0.7, 0.7].map((x) => ferro(box(0.26, 1.9, 0.4, 0.03), [x, 1.4, 0])), ferro(box(1.8, 0.34, 0.5, 0.04), [0, 2.3, 0]), metal(cyl(0.12, 0.12, 1.3, 14), PR, [0, 1.9, 0], PRT), ...Array.from({ length: 7 }, (_, k) => metal(new THREE.TorusGeometry(0.125, 0.018, 5, 18), PR, [0, 1.42 + k * 0.12, 0], PRT, 1, [PI / 2 + 0.1, 0, 0])), ferro(box(2.6, 0.13, 0.13, 0.02), [0, 2.62, 0], [0, 0.35, 0]), ...[-1, 1].map((s) => ferro(ball(0.2), [s * 1.22, 2.62, -s * 0.44])), ferro(cyl(0.2, 0.24, 0.26, 16), [0, 1.18, 0]), bronze(cyl(0.16, 0.16, 0.06, 16), [0, 1.03, 0]), ferro(cyl(0.3, 0.34, 0.36, 16), [0, 0.68, 0]), metal(cyl(0.13, 0.13, 0.03, 14), CH, [0, 0.88, 0], CHT)];
    return [...p, ...mv(moedas(22, r, 0.34, 0.53, true), 0.86, 0.6), ...mv(moedas(12, r, 0.26, 0.53, true), -0.86, 0.6)];
  },
  // mesa de contar: pilhas de dez, em fileira
  "mesa-moeda"(o, _c, r) {
    const boa = o.x < 35 && o.z > 25, p: Geo[] = [mad(2.0, 0.09, 1.0, [0, 0.76, 0]), ...[-0.86, 0.86].flatMap((x) => [-0.38, 0.38].map((z) => mad(0.1, 0.74, 0.1, [x, 0.37, z])))];
    for (let k = 0; k < 21; k++) { const h = 0.05 + ((k * 5) % 7) * 0.022, f = boa ? k % 7 < 3 : true; p.push(metal(cyl(0.05, 0.05, h, 12), f ? CH : OU, [-0.78 + (k % 7) * 0.2, 0.81 + h / 2, -0.26 + Math.floor(k / 7) * 0.17], f ? CHT : OUT)); }
    return [...p, pano(0.34, 0.26, 0.28, "#a8895c", [0.76, 0.92, 0.28], [0, 0.3, 0], "#d8bc88"), pc(box(0.4, 0.05, 0.3, 0.008), VE, [-0.6, 0.83, 0.34], { tex: 0, top: LIT, r: [0, 0.2, 0] }), ...mv(moedas(8, r, 0.3, 0.02, !boa), 0.9, 0.8)];
  },
  "monte-moeda"(o, c, r) {
    const f = o.v === "falsa" || o.z < 20; c.luz(o.x, 0.8, o.z, f ? 2.4 : 3.4);
    return [metal(new THREE.SphereGeometry(1, 20, 8), f ? "#5a5e66" : "#a87a2e", [0, 0, 0], f ? CHT : "#e0b24a", [0.72, 0.3, 0.56]), ...moedas(56, r, 0.86, 0.12, f), pano(0.44, 0.5, 0.4, "#a8895c", [-0.62, 0.24, -0.3], [0.1, 0, 0.2], "#d8bc88"), pano(0.4, 0.4, 0.36, "#9a7c52", [0.66, 0.2, -0.24], [0, 0.4, -0.15], "#ccb07c")];
  },
  // alvo: não é roda pintada, é uma moeda pregada no meio
  "alvo-moeda": (_o, _c, r) => [...[-0.4, 0.4].map((x) => pau([x, 0.75, -0.2], 1.6, 0.05, [0.12, 0, -x * 0.3])), smooth(cyl(0.56, 0.56, 0.16, 24), "#c8a45a", [0, 1.2, 0], 1, "#ecd49a", DETAIL.none, [PI / 2, 0, 0]), ...[0.42, 0.24].map((q, k) => chato(new THREE.TorusGeometry(q, 0.02, 5, 26), k ? "#a83a2e" : "#4a3a30", [0, 1.2, 0.09])), metal(cyl(0.05, 0.05, 0.02, 12), OU, [0, 1.2, 0.1], OUT, 1, [PI / 2, 0, 0]), ...Array.from({ length: 5 }, (_, k) => { const a = k * 2.3, d = k ? 0.1 + r() * 0.12 : 0; return pc(cyl(0.012, 0.012, 0.4, 5), "#c79a5e", [cos(a) * d, 1.2 + sin(a) * d, 0.28], { tex: 0, r: [PI / 2 + (r() - 0.5) * 0.1, 0, 0] }); }), ...moedas(6, r, 0.5, 0.01)],
  // mesa virada, de escudo
  cobertura: (_o, _c, r) => [mad(2.2, 0.95, 0.1, [0, 0.5, 0], [-0.12, 0, 0]), ...[-0.9, 0.9].map((x) => mad(0.1, 0.1, 0.7, [x, 0.75, -0.38], [-0.12, 0, 0])), mad(0.12, 0.8, 0.12, [0.4, 0.3, -0.5], [0.7, 0, 0]), ...Array.from({ length: 5 }, () => pc(cyl(0.012, 0.012, 0.34, 5), "#c79a5e", [(r() - 0.5) * 1.9, 0.3 + r() * 0.55, 0.2], { tex: 0, r: [PI / 2 + 0.1, 0, (r() - 0.5) * 0.3] }))],
  // tábua de apostas: moeda furada no meio, uma fila pra cada atirador. A de baixo é dela
  "painel-mira"(_o, _c, r) {
    const p: Geo[] = [mad(2.4, 1.3, 0.08, [0, 1.3, -0.44])];
    for (let l = 0; l < 4; l++) { p.push(...etiqueta([-1.0, 1.78 - l * 0.3, -0.38])); for (let k = 0; k < (l === 3 ? 13 : 1 + ((l * 2) % 3)); k++) p.push(metal(new THREE.TorusGeometry(0.04, 0.018, 5, 14), OU, [-0.78 + k * 0.14, 1.78 - l * 0.3 + (r() - 0.5) * 0.02, -0.38], OUT)); }
    return p;
  },

  // ================================================================= as contas
  // cofres de parede, três por dois, com roda e etiqueta; um aberto, vazio
  cofres(o, _c, _r) {
    const n = o.n ?? 3, p: Geo[] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 1.12, y = 0.5 + k * 0.96, ab = k === 1 && i === 0;
      p.push(ferro(box(1.08, 0.92, 0.6, 0.04), [x, y, -0.2]), bronze(box(0.94, 0.06, 0.04, 0.01), [x, y + 0.4, 0.11]), bronze(box(0.94, 0.06, 0.04, 0.01), [x, y - 0.4, 0.11]));
      if (ab) { p.push(chato(box(0.8, 0.66, 0.04, 0.02), "#0c0a0c", [x, y, 0.1]), ...mv([ferro(box(0.8, 0.7, 0.08, 0.03), [0.4, 0, 0])], x - 0.42, 0.14, -1.9, y)); continue; }
      p.push(ferro(box(0.84, 0.7, 0.06, 0.04), [x, y, 0.12], [0, 0, 0], "#5e606c", "#8a8d9c"), bronze(new THREE.TorusGeometry(0.15, 0.022, 6, 20), [x + 0.1, y, 0.18]), ...[0, 1, 2].map((a) => bronze(box(0.36, 0.03, 0.03, 0.006), [x + 0.1, y, 0.18], [0, 0, a * 1.05])), ...etiqueta([x - 0.24, y + 0.2, 0.16]));
    }
    return p;
  },
  // balança de precisão, alta: num prato ouro, no outro chumbo, e o de chumbo desce igual
  "balanca-ouro": (o, c, r) => { c.luz(o.x, 1.2, o.z, 3); return [nobre(1.5, 0.76, 0.8, [0, 0.38, 0]), nobre(1.6, 0.07, 0.9, [0, 0.79, 0]), bronze(cyl(0.12, 0.16, 0.06, 16), [0, 0.85, 0]), bronze(cyl(0.022, 0.028, 0.9, 10), [0, 1.3, 0]), bronze(box(1.1, 0.04, 0.04, 0.01), [0, 1.72, 0]), bronze(ball(0.05), [0, 1.78, 0]), ...[-1, 1].flatMap((s) => [...[-1, 1].map((q) => corda([[s * 0.52, 1.7, 0], [s * 0.52 + q * 0.16, 1.2, 0]], 0.006)), bronze(lathe([[0.001, 0], [0.16, 0.015], [0.19, 0.05], [0.17, 0.04]], 18), [s * 0.52, 1.14, 0]), ...Array.from({ length: 9 }, () => metal(cyl(0.04, 0.04, 0.014, 10), s < 0 ? OU : CH, [s * 0.52 + (r() - 0.5) * 0.18, 1.18 + r() * 0.05, (r() - 0.5) * 0.18], s < 0 ? OUT : CHT, 1, [(r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6]))])]; },
  // bancada do chaveiro: morsa, lima, limalha e chave em cada estado
  "mesa-chaveiro"(_o, _c, r) {
    const p: Geo[] = [mad(2.3, 0.1, 0.9, [0, 0.78, 0]), ...[-1, 1].flatMap((x) => [-0.34, 0.34].map((z) => mad(0.12, 0.76, 0.12, [x * 1.0, 0.38, z]))), ferro(box(0.24, 0.2, 0.3, 0.03), [-0.8, 0.94, 0.2]), ferro(box(0.24, 0.12, 0.07, 0.01), [-0.8, 1.08, 0.34]), ferro(cyl(0.02, 0.02, 0.3, 6), [-0.8, 0.94, 0.5]), ...chaveG([-0.8, 1.36, 0.26], 0.9, OU, OUT)];
    for (let k = 0; k < 8; k++) p.push(...chaveG([-0.36 + (k % 4) * 0.2, 0.85, -0.12 + Math.floor(k / 4) * 0.36], 0.62, k % 3 ? "#8a94a2" : OU, k % 3 ? PRT : OUT, [-PI / 2, 0, (r() - 0.5) * 0.5]));
    for (let k = 0; k < 5; k++) p.push(ferro(box(0.03, 0.02, 0.36, 0.004), [0.56 + k * 0.09, 0.85, 0.05], [0, (r() - 0.5) * 0.2, 0]), mad(0.045, 0.045, 0.13, [0.56 + k * 0.09, 0.86, 0.28]));
    // a fechadura da porta, desmontada no primeiro dia
    return [...p, bronze(box(0.4, 0.06, 0.3, 0.02), [0.86, 0.86, -0.28], [0, 0.2, 0]), ...[0, 1, 2].map((k) => bronze(cyl(0.05 + k * 0.014, 0.05 + k * 0.014, 0.03, 12), [0.76 + k * 0.1, 0.91, -0.28])), pc(new THREE.SphereGeometry(1, 14, 6), "#9aa0a8", [-0.8, 0.0, 0.7], { tex: 0, s: [0.34, 0.05, 0.22], top: "#d8dee6" }), smooth(cyl(0.2, 0.22, 0.42, 10), MA, [0.1, 0.21, 0.85], 1, MAT, DETAIL.wood)];
  },
  // mapa grande de couro, um alfinete e um fio por cidade
  "mapa-ramais"(_o, _c, r) {
    const p: Geo[] = [nobre(2.9, 1.7, 0.07, [0, 1.25, -0.46]), pc(box(2.66, 1.48, 0.03, 0.01), "#c8a878", [0, 1.25, -0.41], { tex: 0, top: "#e8d0a4" })], h: V3 = [0.15, 1.2, -0.37];
    for (let k = 0; k < 9; k++) p.push(pc(box(0.2 + r() * 0.5, 0.02 + r() * 0.05, 0.01, 0.002), k % 3 ? "#8a7a54" : "#5a7a8a", [(r() - 0.5) * 2.2, 0.7 + r() * 1.1, -0.39], { tex: 0, r: [0, 0, (r() - 0.5) * 1.6] }));
    for (const [x, y, c] of [[-1.0, 1.7, VE], [-0.7, 0.8, VE], [0.95, 1.6, VE], [1.05, 0.95, VE], [-0.2, 1.8, VE], [0.5, 0.72, "#3a6a4a"]] as [number, number, string][]) p.push(corda([h, [(h[0] + x) / 2, (h[1] + y) / 2 - 0.03, -0.355], [x, y, -0.37]], 0.007), smooth(ball(0.035), c, [x, y, -0.35], 1, "#e87a7a"));
    return [...p, smooth(ball(0.05), OU, h, 1, OUT)];
  },
  malotes: (_o, _c, r) => [...Array.from({ length: 7 }, (_, k) => pano(0.62, 0.32, 0.44, k % 2 ? "#6a4a34" : "#7e5c40", [-0.6 + (k % 3) * 0.6, 0.17 + Math.floor(k / 3) * 0.32, (r() - 0.5) * 0.12], [0, (r() - 0.5) * 0.4, 0], "#a88460")), ...[0, 1, 2].flatMap((k) => [bronze(box(0.1, 0.09, 0.03, 0.01), [-0.6 + k * 0.6, 0.2, 0.26]), ...etiqueta([-0.44 + k * 0.6, 0.24, 0.26], [0, 0, 0.2])])],
  // a mesa dela: nada fora do lugar
  "escrivaninha-brites": (o, c) => { c.chama(o.x - 1.0, 1.36, o.z, 5.4, 0.42); c.chama(o.x + 1.0, 1.36, o.z, 5.4, 0.42); return [nobre(3.0, 0.1, 1.2, [0, 0.86, 0]), ...[-1.05, 1.05].flatMap((x) => [nobre(0.8, 0.8, 1.0, [x, 0.42, 0]), ...[0.22, 0.46, 0.7].flatMap((y) => [nobre(0.66, 0.18, 0.04, [x, y, 0.51]), bronze(ball(0.03), [x, y, 0.55])])]), pc(box(1.2, 0.02, 0.8, 0.01), "#2f4a3c", [0, 0.92, 0.04], { tex: 0, top: "#4a6e5a" }), ...[-1, 1].map((s) => pc(box(0.34, 0.05, 0.46, 0.01), LI, [s * 0.18, 0.95, 0.06], { tex: 0, top: LIT, r: [0, 0, -s * 0.07] })), ...Array.from({ length: 14 }, (_, k) => chato(box(0.22, 0.004, 0.01, 0.001), k % 4 === 3 ? VE : "#3a3034", [k % 2 ? 0.18 : -0.18, 0.985, -0.1 + Math.floor(k / 2) * 0.055])), ...[0, 1, 2, 3].map((k) => livro(0.07, 0.3, [VE, AZ, "#3a5a44", "#5a4a30"][k], [0.62 + k * 0.08, 1.06, -0.3])), smooth(cyl(0.05, 0.06, 0.09, 10), "#2a2830", [-0.5, 0.96, -0.2], 1, "#5a5868"), pc(cyl(0.008, 0.003, 0.34, 5), "#f0ece4", [-0.46, 1.12, -0.2], { tex: 0, r: [0.2, 0, -0.4] }), ...[-1.0, 1.0].flatMap((x) => [bronze(lathe([[0.001, 0], [0.1, 0.01], [0.03, 0.05], [0.025, 0.2], [0.05, 0.23]], 12), [x, 0.91, 0]), ...vela(x, 1.14, 0, 0.16, 0.028, 1)]), nobre(0.8, 0.09, 0.7, [0, 0.5, -0.9]), nobre(0.8, 1.3, 0.1, [0, 1.0, -1.2], [-0.08, 0, 0]), pano(0.62, 0.9, 0.06, VE, [0, 1.06, -1.13], [-0.08, 0, 0], VET), ...[-0.34, 0.34].map((x) => bronze(ball(0.05), [x, 1.68, -1.24]))]; },
  // livros de conta até o teto, por ano, com escada
  "estante-livros"(o, _c, r) {
    const n = o.n ?? 3, w = n * 1.0, p: Geo[] = [nobre(w + 0.1, 0.1, 0.44, [0, 0.06, -0.26]), nobre(w + 0.16, 0.12, 0.48, [0, 2.1, -0.26]), chato(box(w, 2.0, 0.03, 0.005), "#1c1210", [0, 1.06, -0.46]), ...Array.from({ length: n + 1 }, (_, k) => nobre(0.08, 2.0, 0.42, [(k / n - 0.5) * w, 1.06, -0.26]))];
    for (let k = 0; k < 5; k++) {
      p.push(nobre(w, 0.05, 0.4, [0, 0.12 + k * 0.4, -0.26]));
      for (let i = 0; i < Math.round(w * 7.2); i++) { const x = ((i + 0.5) / Math.round(w * 7.2) - 0.5) * (w - 0.12), g = Math.floor((x / w + 0.5) * n); if (r() < 0.94) p.push(livro(0.12, 0.29, [VE, AZ, "#3a5a44", "#6a5030"][(k + g) % 4], [x, 0.29 + k * 0.4, -0.2], [0, 0, r() < 0.06 ? 0.2 : 0])); }
      for (let g = 0; g < n; g++) p.push(chato(box(0.2, 0.06, 0.012, 0.002), LIT, [((g + 0.5) / n - 0.5) * w, 0.12 + k * 0.4, -0.05]));
    }
    return p;
  },
  // castiçal de pé com cinco velas, de prata, de alguma igreja
  candelabro(o, c) {
    c.chama(o.x, 1.92, o.z, 5.8, 0.5);
    const p: Geo[] = [metal(lathe([[0.001, 0], [0.24, 0.02], [0.2, 0.06], [0.05, 0.14], [0.035, 0.9], [0.06, 0.95], [0.03, 1.0], [0.03, 1.5]], 16), PR, [0, 0, 0], PRT)];
    for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.4; p.push(pc(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.3, 0), new THREE.Vector3(cos(a) * 0.2, 1.24, sin(a) * 0.2), new THREE.Vector3(cos(a) * 0.3, 1.46, sin(a) * 0.3)]), 10, 0.018, 6), PR, [0, 0, 0], { surf: SURF.ferro, top: PRT }), metal(cyl(0.055, 0.035, 0.05, 10), PR, [cos(a) * 0.3, 1.48, sin(a) * 0.3], PRT), ...vela(cos(a) * 0.3, 1.5, sin(a) * 0.3, 0.16, 0.026, k)); if (k % 2) c.chama(o.x + cos(a) * 0.3, 1.74, o.z + sin(a) * 0.3, 0, 0.26); }
    return [...p, ...vela(0, 1.5, 0, 0.22, 0.03, 1)];
  },
  // cama com dossel: a única coisa macia do subsolo
  "cama-brites": () => [nobre(2.0, 0.36, 2.6, [0, 0.2, 0.5]), pano(1.86, 0.26, 2.44, LI, [0, 0.48, 0.5], [0, 0, 0], LIT), pano(1.92, 0.12, 1.7, VE, [0, 0.62, 0.92], [0, 0, 0], VET), pano(1.92, 0.05, 0.3, OU, [0, 0.67, 0.2], [0, 0, 0], OUT), ...[-0.46, 0.46].map((x) => pano(0.7, 0.2, 0.4, LIT, [x, 0.7, -0.5], [0.3, 0, 0], "#ffffff")), nobre(2.1, 1.3, 0.12, [0, 0.9, -0.8]), ...[-1, 1].flatMap((s) => [-0.8, 1.8].map((z) => nobre(0.12, 2.0, 0.12, [s * 1.0, 1.0, z]))), nobre(2.2, 0.1, 0.12, [0, 2.02, -0.8]), ...[-1, 1].flatMap((s) => [nobre(0.12, 0.1, 2.7, [s * 1.0, 2.02, 0.5]), pano(0.08, 1.3, 0.4, VE, [s * 1.0, 1.36, -0.5], [0, 0, 0], VET)])],
  // penteadeira: espelho oval inteiro, joia e um só par de brincos
  penteadeira: (o, c) => { c.luz(...girado(o, 0, 0.3, 1.2), 2.8); return [nobre(1.4, 0.08, 0.6, [0, 0.78, -0.16]), ...[-0.6, 0.6].flatMap((x) => [nobre(0.08, 0.76, 0.08, [x, 0.38, -0.38]), nobre(0.08, 0.76, 0.08, [x, 0.38, 0.06])]), nobre(1.24, 0.18, 0.5, [0, 0.66, -0.16]), metal(new THREE.TorusGeometry(0.36, 0.045, 7, 26), OU, [0, 1.3, -0.4], OUT, [0.8, 1.1, 1]), metal(cyl(0.34, 0.34, 0.02, 26), "#8aa0ae", [0, 1.3, -0.41], "#e4f0f6", [0.8, 1, 1.1], [PI / 2, 0, 0]), pc(box(0.3, 0.14, 0.2, 0.02), VE, [-0.42, 0.9, -0.12], { tex: 0, top: VET }), garrafa([0.36, 0.82, -0.2], "#8a5a7a", [0, 0, 0], 0.6), garrafa([0.5, 0.82, -0.1], "#5a7a8a", [0, 0, 0], 0.5), pano(0.5, 0.12, 0.4, VE, [0, 0.5, 0.62], [0, 0, 0], VET), ...[-0.18, 0.18].map((x) => nobre(0.06, 0.46, 0.06, [x, 0.23, 0.62]))]; },
  malas: () => [pc(box(0.9, 0.36, 0.56, 0.05), "#6a3a2a", [0, 0.19, 0], { tex: 0, top: "#9a624a" }), pc(box(0.7, 0.3, 0.46, 0.05), "#4a3a30", [0.05, 0.52, 0.02], { tex: 0, top: "#7a6452", r: [0, 0.15, 0] }), ...[-0.28, 0.28].map((x) => bronze(box(0.06, 0.38, 0.58, 0.01), [x, 0.19, 0])), bronze(box(0.12, 0.1, 0.03, 0.01), [0, 0.24, 0.29]), pano(0.5, 0.12, 0.3, VE, [0, 0.73, 0], [0, 0.4, 0], VET)],
  // as chaves que não serviram, penduradas em ordem
  "parede-chaves"(_o, _c, r) {
    const p: Geo[] = [mad(3.6, 0.08, 0.06, [0, 1.95, -0.46]), mad(3.6, 0.08, 0.06, [0, 1.5, -0.46]), mad(3.6, 0.08, 0.06, [0, 1.05, -0.46])];
    for (let k = 0; k < 57; k++) { const l = Math.floor(k / 19); p.push(...chaveG([-1.68 + (k % 19) * 0.186, 1.9 - l * 0.45, -0.41], 0.72 + r() * 0.12, [OU, "#8a94a2", "#7a5a44"][(k * 5) % 3], [OUT, PRT, "#b08a68"][(k * 5) % 3], [0, 0, (r() - 0.5) * 0.12])); }
    return p;
  },
  // a porta quarenta: chapa inteira com postigo, sem um arranhão, encostada
  "porta-quarenta"(o, c) {
    c.luz(o.x, 1.4, o.z + 1, 4);
    const f: Geo[] = [ferro(box(3.0, 2.25, 0.18, 0.03), [1.5, 1.14, 0], [0, 0, 0], "#5a5c68", "#8c90a0"), ...[0.3, 1.14, 1.98].map((y) => bronze(box(3.02, 0.12, 0.06, 0.01), [1.5, y, 0.1])), ...[0.3, 1.14, 1.98].flatMap((y) => Array.from({ length: 9 }, (_, k) => bronze(ball(0.04), [0.18 + k * 0.33, y, 0.14]))), chato(box(0.6, 0.2, 0.05, 0.01), "#0c0a0c", [1.5, 1.6, 0.09]), ...[0, 1, 2, 3].map((k) => ferro(cyl(0.02, 0.02, 0.22, 6), [1.28 + k * 0.15, 1.6, 0.12])), bronze(box(0.44, 0.56, 0.08, 0.03), [2.68, 1.0, 0.12]), chato(cyl(0.045, 0.045, 0.02, 12), "#0c0a0c", [2.68, 1.06, 0.17], [PI / 2, 0, 0]), chato(box(0.04, 0.14, 0.02, 0.004), "#0c0a0c", [2.68, 0.96, 0.17])];
    return [...mv(f, -1.92, 0.1, 1.42), ...[-1, 1].map((s) => pedra(0.44, 2.4, 0.8, [s * 2.18, 1.2, 0], [0, 0, 0], "#7d705e", "#b0a28a")), pedra(4.8, 0.34, 0.8, [0, 2.44, 0], [0, 0, 0], "#7d705e", "#b0a28a"), chato(box(0.5, 0.24, 0.02, 0.004), "#2c2620", [0, 2.44, 0.41]), ...["#d8ccb0", "#d8ccb0", "#d8ccb0"].map((q, k) => chato(box(0.03, 0.14, 0.01, 0.002), q, [-0.12 + k * 0.12, 2.44, 0.425]))];
  },
  // sentado na cadeira do escritório, o cofre aberto no colo e a chave na mão
  intendente(o, c) {
    c.luz(o.x, 1.3, o.z + 0.8, 4.4);
    const osso = (g: Geo, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => smooth(g, "#cfc3a4", p, s, "#ece2c8", DETAIL.none, r);
    return [nobre(0.9, 0.1, 0.8, [0, 0.5, 0]), nobre(0.9, 1.4, 0.1, [0, 1.1, -0.38], [-0.06, 0, 0]), ...[-0.4, 0.4].flatMap((x) => [nobre(0.09, 0.5, 0.09, [x, 0.25, 0.32]), nobre(0.09, 0.36, 0.7, [x, 0.8, 0])]),
      // a farda de gala murchou por cima dos ossos
      pano(0.52, 0.62, 0.28, "#5c3f63", [0, 0.94, -0.16], [-0.1, 0, 0], "#85648c"), pano(0.56, 0.16, 0.3, "#5c3f63", [0, 1.24, -0.16], [0, 0, 0], "#85648c"), ...[0, 1, 2, 3].map((k) => bronze(ball(0.024), [0, 1.18 - k * 0.13, 0.0])), ...[-1, 1].flatMap((s) => [bronze(box(0.2, 0.05, 0.22, 0.02), [s * 0.28, 1.33, -0.16]), pano(0.15, 0.46, 0.16, "#5c3f63", [s * 0.33, 1.04, -0.02], [-0.6, 0, s * 0.1], "#85648c"), osso(cyl(0.022, 0.026, 0.34, 7), [s * 0.28, 0.82, 0.24], 1, [1.3, 0, s * 0.3]), osso(ball(0.055), [s * 0.22, 0.82, 0.42], [1, 0.6, 1.2]), osso(cyl(0.035, 0.03, 0.5, 8), [s * 0.17, 0.3, 0.56], 1, [0.1, 0, 0]), osso(cyl(0.04, 0.036, 0.5, 8), [s * 0.17, 0.58, 0.32], 1, [PI / 2, 0, 0]), pc(box(0.13, 0.12, 0.3, 0.04), "#2c2420", [s * 0.17, 0.07, 0.64], { tex: 0, top: "#4e423a" })]),
      ...cranio([0, 1.36, -0.12], 0.15, 1.05), pano(0.4, 0.05, 0.4, "#5c3f63", [0, 1.66, -0.12], [0.1, 0, 0.1], "#85648c"), pano(0.26, 0.13, 0.28, "#5c3f63", [0, 1.71, -0.12], [0.1, 0, 0.1], "#85648c"),
      ferro(box(0.62, 0.36, 0.44, 0.03), [0, 0.8, 0.34]), chato(box(0.52, 0.03, 0.34, 0.004), "#0c0a0c", [0, 0.985, 0.34]), ferro(box(0.62, 0.06, 0.42, 0.02), [0, 1.14, 0.1], [-1.25, 0, 0]), ...[-0.24, 0.24].map((x) => bronze(box(0.05, 0.38, 0.46, 0.008), [x, 0.8, 0.34])), ...chaveG([0.3, 0.84, 0.5], 0.8, OU, OUT, [0.3, 0.4, 0.5]),
      // o livro do soldo, aberto no chão
      ...mv([pc(box(0.62, 0.03, 0.44, 0.006), VE, [0, 0.02, 0], { tex: 0 }), ...[-1, 1].map((s) => pc(box(0.28, 0.04, 0.4, 0.008), LI, [s * 0.15, 0.05, 0], { tex: 0, top: LIT, r: [0, 0, -s * 0.06] })), ...Array.from({ length: 12 }, (_, k) => chato(box(0.16, 0.004, 0.01, 0.001), "#4a3a34", [k % 2 ? 0.15 : -0.15, 0.076, -0.15 + Math.floor(k / 2) * 0.05]))], 1.0, 0.6, 0.3), ...vela(-0.9, 0, 0.3, 0.05, 0.05, 1)];
  },
};
export const doEsconderijo = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraEsconderijo]?.(o, c, r, i) ?? null;
