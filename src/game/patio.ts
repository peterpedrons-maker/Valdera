import * as THREE from "three";
import type { Obra, ObraPatio } from "../sim/data/mina";
import { bronze, chato, ferro, lisa, pano, pedra } from "./cripta";
import { mv, pau, viga } from "./estrada-marcos";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { ball, cyl } from "./village";

// O PÁTIO DAS ARMAS (sim/data/patio.ts): pedra quente, pano das duas cores dos times e muita areia pisada. Nada no meio além das quatro colunas.
type V3 = [number, number, number];
const { sin, cos, PI } = Math, PA = "#9a7f64", PAT = "#d2b894", MD = "#6a4a34", MDT = "#a07a54", COR = ["#b8402c", "#2f5f9a"], CORT = ["#f08a5a", "#7ab4ec"];
const cant = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => pedra(w, h, d, p, r, PA, PAT, s);
const aro = (R: number, w: number, cor: string, y: number) => chato(new THREE.RingGeometry(R - w, R, 72).rotateX(-PI / 2), cor, [0, y, 0]);
const DES: Record<ObraPatio, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // o risco de cal do círculo, as duas linhas de onde cada time sai e as marcas de quem já passou
  "areia-patio": (_o, _c, r) => [aro(6.2, 0.16, "#e8dcc0", 0.012), aro(1.3, 0.12, "#e8dcc0", 0.012), ...[-1, 1].map((s) => chato(box(9, 0.01, 0.16, 0.002), s < 0 ? CORT[1] : CORT[0], [0, 0.012, s * 6.4])),
    ...Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * PI * 2; return chato(box(0.1, 0.01, 0.5, 0.002), "#e8dcc0", [cos(a) * 1.9, 0.012, sin(a) * 1.9], [0, -a + PI / 2, 0]); }),
    ...Array.from({ length: 26 }, () => { const a = r() * PI * 2, d = 2.4 + r() * 8; return chato(box(0.04 + r() * 0.05, 0.008, 0.5 + r() * 0.9, 0.002), r() < 0.5 ? "#8a6a48" : "#c8a67c", [cos(a) * d, 0.01, sin(a) * d * 0.75], [0, r() * PI, 0]); })],
  // coluna grossa de degrau quadrado, com o pano do time mais perto amarrado no alto
  "coluna-patio"(o) {
    const c = (o.n ?? 0) < 2 ? 1 : 0;
    return [cant(1.1, 0.26, 1.1, [0, 0.13, 0]), cant(0.92, 0.14, 0.92, [0, 0.33, 0]), pc(cyl(0.34, 0.39, 1.9, 18), PA, [0, 1.35, 0], { surf: SURF.cantaria, top: PAT }), ...Array.from({ length: 12 }, (_, k) => lisa(cyl(0.032, 0.036, 1.8, 6), [cos(k * 0.5236) * 0.365, 1.35, sin(k * 0.5236) * 0.365], [0, 0, 0], [1, 1, 1], "#8a7058", "#c4aa88")),
      cant(0.86, 0.16, 0.86, [0, 2.36, 0]), cant(1.02, 0.14, 1.02, [0, 2.5, 0]), bronze(new THREE.TorusGeometry(0.37, 0.035, 7, 22), [0, 2.1, 0], [PI / 2, 0, 0]), bronze(new THREE.TorusGeometry(0.4, 0.035, 7, 22), [0, 0.52, 0], [PI / 2, 0, 0]),
      pano(0.5, 0.9, 0.04, COR[c], [0, 1.62, 0.38], [0.05, 0, 0], CORT[c]), bronze(ball(0.06), [0, 2.1, 0.4]), ...[[-0.42, 0.3], [0.36, 0.44]].map(([x, z]) => cant(0.2, 0.12, 0.16, [x, 0.06, z + 0.3], [0, x * 3, 0], 4))];
  },
  // o portão por onde ninguém sai antes da hora: grade de ferro entre dois pilares com escudo
  "portao-patio": () => [...[-1, 1].flatMap((s) => [cant(0.66, 2.7, 0.66, [s * 1.9, 1.35, -0.5], [0, 0, 0], s + 3), cant(0.86, 0.2, 0.86, [s * 1.9, 2.78, -0.5]), bronze(ball(0.2), [s * 1.9, 3.04, -0.5]), bronze(new THREE.CircleGeometry(0.28, 24), [s * 1.9, 1.7, -0.155]), lisa(new THREE.CircleGeometry(0.21, 24), [s * 1.9, 1.7, -0.15], [0, 0, 0], [1, 1, 1], COR[s < 0 ? 0 : 1], CORT[s < 0 ? 0 : 1])]),
    cant(4.5, 0.4, 0.7, [0, 2.5, -0.5]), ...Array.from({ length: 9 }, (_, k) => ferro(cyl(0.035, 0.035, 2.2, 8), [-1.4 + k * 0.35, 1.15, -0.36])), ...[0.5, 1.2, 1.9].map((y) => ferro(box(3.1, 0.07, 0.05, 0.01), [0, y, -0.34])),
    ...[-1, 1].map((s) => mv([bronze(box(0.09, 1.1, 0.03, 0.01), [0, 0, 0]), bronze(box(0.4, 0.08, 0.05, 0.01), [0, -0.3, 0])], 0, s * 0.7, 0, 2.52, -0.12).map((g) => g)).flat()],
  // estandarte alto preso no muro
  "bandeira-patio"(o) { const c = (o.n ?? 0) % 2; return [pau([0, 2.3, -0.44], 1.2, 0.035, [0, 0, PI / 2], MD, MDT), pano(0.94, 1.7, 0.04, COR[c], [0, 1.42, -0.42], [0, 0, 0], CORT[c]), pano(0.94, 0.12, 0.045, "#e8c878", [0, 2.16, -0.4]), pano(0.94, 0.08, 0.045, "#e8c878", [0, 0.66, -0.4]), ...[-1, 1].map((s) => bronze(ball(0.06), [s * 0.6, 2.3, -0.44])), ...mv([bronze(box(0.07, 0.86, 0.03, 0.01), [0, 0, 0]), bronze(box(0.34, 0.07, 0.04, 0.01), [0, -0.24, 0])], 0.7, 0, 0, 1.4, -0.37), ...mv([bronze(box(0.07, 0.86, 0.03, 0.01), [0, 0, 0]), bronze(box(0.34, 0.07, 0.04, 0.01), [0, -0.24, 0])], -0.7, 0, 0, 1.4, -0.36)]; },
  "tocha-patio"(o, c) { c.chama(o.x, 1.96, o.z - 0.2, 6.5, 0.5); return [ferro(cyl(0.13, 0.07, 0.3, 10), [0, 1.72, -0.24]), ferro(box(0.06, 0.06, 0.34, 0.01), [0, 1.6, -0.36]), ferro(new THREE.TorusGeometry(0.13, 0.025, 6, 14), [0, 1.86, -0.24], [PI / 2, 0, 0])]; },
  // três degraus compridos atrás do muro, com toldo listrado
  arquibancada: (_o, _c, r) => [...[0, 1, 2].flatMap((k) => [cant(22, 0.6, 1.1, [0, 1.9 + k * 0.6, 0.6 - k * 1.1], [0, 0, 0], k + 2), viga(21.6, 0.08, 0.6, [0, 2.24 + k * 0.6, 0.6 - k * 1.1], [0, 0, 0], MD, MDT, k + 1)]),
    ...Array.from({ length: 9 }, (_, k) => pano(2.3, 0.06, 2.9, k % 2 ? "#d8c49a" : COR[k < 4 ? 0 : 1], [-9.2 + k * 2.3, 5.5 + sin(k * 1.7) * 0.05, -0.6], [0.16, 0, 0], k % 2 ? "#f4e8c8" : CORT[k < 4 ? 0 : 1])), ...[-10.2, -5.1, 0, 5.1, 10.2].map((x) => pau([x, 3.9, -2], 3.4, 0.07, [0, 0, 0], MD, MDT)),
    ...Array.from({ length: 12 }, () => { const k = Math.floor(r() * 3), x = -10 + r() * 20; return pano(0.6, 0.14, 0.5, ["#a8583a", "#4a6a8a", "#8a7a3a"][Math.floor(r() * 3)], [x, 2.34 + k * 0.6, 0.6 - k * 1.1]); })],
  // cavalete com as armas de treino
  "armas-patio": (o) => mv([...[-0.5, 0.5].map((x) => viga(0.1, 1.3, 0.1, [x, 0.65, 0], [0, 0, 0], MD, MDT)), viga(1.2, 0.09, 0.09, [0, 1.16, 0], [0, 0, 0], MD, MDT), viga(1.2, 0.09, 0.09, [0, 0.44, 0.08], [0, 0, 0], MD, MDT), ...[-0.36, -0.12, 0.12, 0.36].flatMap((x, k) => [ferro(box(0.07, 0.94, 0.025, 0.01), [x, 0.78, 0.13], [0.1, 0, 0]), bronze(box(0.24, 0.05, 0.05, 0.01), [x, 1.2, 0.17], [0.1, 0, 0]), pau([x, 1.34, 0.18], 0.24, 0.025, [0.1, 0, 0], k % 2 ? COR[0] : COR[1], MDT)])], o.n ? -PI / 2 : PI / 2, 0, 0, 0, 0),
};
export const doPatio = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraPatio]?.(o, c, r, i) ?? null;
