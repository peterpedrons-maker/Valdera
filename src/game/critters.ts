import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import { CreatureView } from "./creature";
import { DETAIL } from "./detail";
import { animeMaterial } from "./materials";
import { merge, piece, rng } from "./props";
import { EHALF, EZ, mata, noCaminho } from "../sim/data/estrada";
import { BHALF, BZ, mata as mataBaixada, noCaminho as noCaminhoB } from "../sim/data/baixada";
import { AHALF, AZ, mata as mataAltamonte, noCaminho as noCaminhoA } from "../sim/data/altamonte";
import { KHALF, KZ, NOVOS_K, noCaminho as noCaminhoK } from "../sim/data/garganta";
import { NHALF, NOVOS_N, NZ, neve as neveNo, noCaminho as noCaminhoN } from "../sim/data/passo";
import { NOVOS_S, SHALF, SZ, noCaminho as noCaminhoS, sal as salNo } from "../sim/data/salinas";
import { HHALF, HZ, NOVOS_H, mata as mataFunda, noCaminho as noCaminhoH } from "../sim/data/floresta";
import { GHALF, GZ, mata as mataFerro, noCaminho as noCaminhoG, queimado } from "../sim/data/ferrovale";
import { FHALF, FZ, agua as aguaBrejo, noCaminho as noCaminhoF } from "../sim/data/brejo";
import { DHALF, DZ, mata as mataBreu, noCaminho as noCaminhoD } from "../sim/data/breu";
import { MHALF, MZ, mata as mataMorro, noCaminho as noCaminhoM } from "../sim/data/morro";
import { CAMP, FARM, LAKE, LANDMARKS, MAP_HALF, WALL_Z, forest, inWheat, lakeR, onRoad, waterAt, CIDADE_Z } from "../sim/data/vale";

// Bichos mansos (só enfeite): ovelhas no pasto, galinhas e vacas no sítio, coelhos e cervos que
// fogem de quem chega perto, patos no lago, pombos na feira, cavalo na carroça. Cada bicho é um
// punhado de peças lisas articuladas (corpo, cabeça, pernas) movidas por código. O cavalo é outra coisa: é o mesmo bicho que se
// monta (bichos/cavalos.ts), com esqueleto de verdade; só nasce quando alguém chega perto, e a malha é uma só pra todos.

type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;

function blob(color: string, c: V3, r: V3, top?: string, rot: V3 = [0, 0, 0], tex: number = DETAIL.fur, jitter = 0): Geo {
  const src = new THREE.IcosahedronGeometry(1, 3);
  if (jitter) {
    const p = src.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + jitter * Math.sin(x * 9 + y * 5) * Math.sin(y * 10 + z * 4) * Math.sin(z * 9 + 1);
      p.setXYZ(i, x * k, y * k, z * k);
    }
  }
  const nrm = src.attributes.normal.clone();
  const p = src.attributes.position;
  for (let i = 0; i < p.count; i++) nrm.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i));
  const g = piece(src, color, { p: c, s: r, r: rot, top, tex, vary: 0.02 });
  nrm.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().compose(new THREE.Vector3(...c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...r))));
  g.setAttribute("normal", nrm);
  return g;
}
function rod(color: string, a: V3, b: V3, r0: number, r1: number, top?: string, tex: number = DETAIL.fur): Geo {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const src = new THREE.CylinderGeometry(r1, r0, d.length(), 8).toNonIndexed();
  const nrm = src.attributes.normal.clone();
  const e = new THREE.Euler().setFromQuaternion(q);
  const g = piece(src, color, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [e.x, e.y, e.z], top, tex, vary: 0.02 });
  nrm.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().makeRotationFromQuaternion(q)));
  g.setAttribute("normal", nrm);
  return g;
}
const eyes = (x: number, y: number, z: number, r = 0.022): Geo[] => [-1, 1].map((s) => blob("#120c10", [s * x, y, z], [r, r, r], undefined, [0, 0, 0], DETAIL.none));

interface Model {
  body: Geo;
  head: Geo;
  neck: V3; // pivô da cabeça
  leg: Geo | null;
  legs: V3[];
}
// quadrúpede genérico (frente = +z)
function quad(o: { c: string; t: string; leg: string; len: number; h: number; w: number; bh: number; legR: number; head: (neck: V3) => Geo[]; extra?: Geo[]; neck: V3; wool?: number; hoof?: string }): Model {
  const y = o.h + o.bh * 0.62;
  const j = o.wool ?? 0;
  const body = [
    blob(o.c, [0, y, -o.len * 0.24], [o.w, o.bh, o.len * 0.36], o.t, [0, 0, 0], DETAIL.fur, j),
    blob(o.c, [0, y + o.bh * 0.04, o.len * 0.2], [o.w * 0.95, o.bh * 1.02, o.len * 0.36], o.t, [0, 0, 0], DETAIL.fur, j),
    ...(o.extra ?? []),
  ];
  const lx = o.w * 0.58, lz = o.len * 0.33;
  return {
    body: merge(body),
    head: merge(o.head(o.neck)),
    neck: o.neck,
    leg: merge([
      rod(o.leg, [0, 0.03, 0], [0, -o.h * 0.5, 0.02], o.legR * 1.5, o.legR, o.c),
      rod(o.leg, [0, -o.h * 0.5, 0.02], [0, -o.h * 0.94, 0], o.legR, o.legR * 0.8),
      blob(o.hoof ?? "#2a2022", [0, -o.h * 0.95, 0.015], [o.legR * 1.15, o.h * 0.07, o.legR * 1.4], undefined, [0, 0, 0], DETAIL.none),
    ]),
    legs: [[lx, o.h, lz], [-lx, o.h, -lz], [-lx, o.h, lz], [lx, o.h, -lz]],
  };
}

const MODELS: Record<string, () => Model> = {
  // rola-mato: novelo de galho seco com dois olhos lá dentro e pezinho de graveto
  "rola-mato": () => ({
    mode: "walk", speed: 0.9, stride: 10, neck: [0, 0.24, 0],
    body: merge([blob("#8a6432", [0, 0.2, 0], [0.16, 0.15, 0.16], "#c89c58"), ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, y = 0.08 + (i % 5) * 0.06, c = Math.cos(a), s = Math.sin(a); return rod(i % 2 ? "#a87c40" : "#7a5628", [c * 0.13, y, s * 0.13], [c * 0.2 - s * 0.12, y + 0.09, s * 0.2 + c * 0.12], 0.014, 0.006, "#e0b870"); })]),
    head: merge([blob("#8a6432", [0, 0.05, 0], [0.12, 0.09, 0.12], "#c89c58"), ...[-1, 1].flatMap((s) => [blob("#fff0c0", [s * 0.05, 0.05, 0.11], [0.032, 0.034, 0.02], undefined, [0, 0, 0], DETAIL.none), blob("#2a1a10", [s * 0.05, 0.048, 0.128], [0.015, 0.02, 0.01], undefined, [0, 0, 0], DETAIL.none), rod("#a87c40", [s * 0.05, 0.12, 0], [s * 0.13, 0.24, -0.04], 0.013, 0.005, "#e0b870")])]),
    leg: rod("#6a4a26", [0, 0, 0], [0, -0.09, 0.02], 0.016, 0.012, "#a87c40"), legs: [[0.06, 0.09, 0], [-0.06, 0.09, 0]],
  }),
  // floco: bola de neve com duas pedrinhas de olho, cachecol de fio de lã e dois pezinhos
  floco: () => ({
    neck: [0, 0.26, 0],
    body: merge([blob("#bcd2e4", [0, 0.19, 0], [0.17, 0.15, 0.16], "#ffffff"), blob("#c85a2a", [0, 0.29, 0], [0.12, 0.035, 0.12], "#f0984a"), rod("#c85a2a", [0.08, 0.28, 0.08], [0.12, 0.16, 0.13], 0.03, 0.026, "#f0984a")]),
    head: merge([blob("#cadcec", [0, 0.09, 0], [0.12, 0.11, 0.115], "#ffffff"), ...[-1, 1].flatMap((s) => [blob("#20242e", [s * 0.045, 0.105, 0.1], [0.018, 0.022, 0.014], undefined, [0, 0, 0], DETAIL.none), blob("#ffffff", [s * 0.045 + 0.006, 0.113, 0.112], [0.006, 0.006, 0.005], undefined, [0, 0, 0], DETAIL.none)]), rod("#e8842a", [0, 0.08, 0.1], [0, 0.075, 0.19], 0.02, 0.004, "#ffb45a"), blob("#ffffff", [0.02, 0.2, -0.01], [0.05, 0.035, 0.05])]),
    leg: rod("#5a4a3c", [0, 0, 0], [0, -0.08, 0.02], 0.024, 0.02, "#7a6650"), legs: [[0.06, 0.09, 0], [-0.06, 0.09, 0]],
  }),
  // torrão: monte de sal do tamanho de um punho, dois olhos na frente, dois pezinhos e uma ponta de cristal na cabeça
  torrao: () => ({
    neck: [0, 0.24, 0],
    body: merge([blob("#cfc0be", [0, 0.2, 0], [0.17, 0.13, 0.15], "#fbf4f0"), blob("#cfc0be", [0.09, 0.13, -0.03], [0.1, 0.08, 0.1], "#f4e8e4"), blob("#d8b0bc", [-0.09, 0.14, -0.02], [0.09, 0.07, 0.09], "#f8dce4")]),
    head: merge([blob("#e0d4d0", [0, 0.05, 0], [0.12, 0.1, 0.11], "#ffffff"), ...[-1, 1].flatMap((s) => [blob("#2a2030", [s * 0.046, 0.06, 0.096], [0.02, 0.027, 0.014], undefined, [0, 0, 0], DETAIL.none), blob("#ffffff", [s * 0.046 + 0.007, 0.07, 0.108], [0.007, 0.007, 0.005], undefined, [0, 0, 0], DETAIL.none)]), rod("#d8a8b8", [0.01, 0.12, -0.01], [0.03, 0.26, -0.04], 0.03, 0.004, "#fff0f4"), rod("#d8ccca", [-0.03, 0.12, -0.01], [-0.08, 0.2, -0.04], 0.022, 0.003, "#ffffff")]),
    leg: rod("#b8a8a8", [0, 0, 0], [0, -0.08, 0.02], 0.03, 0.026, "#e8dcd8"), legs: [[0.06, 0.09, 0], [-0.06, 0.09, 0]],
  }),
  // muda que aprendeu a andar: duas raizinhas, dois olhos na frente e três folhas que balançam
  mudinha: () => ({
    neck: [0, 0.42, 0],
    body: merge([rod("#7a5c3e", [0, 0.16, 0], [0, 0.44, 0], 0.1, 0.075, "#a88a5e"), ...[-1, 1].map((s) => rod("#7a5c3e", [s * 0.06, 0.34, 0], [s * 0.2, 0.26, 0.05], 0.03, 0.012, "#a88a5e"))]),
    head: merge([blob("#8a6a48", [0, 0.06, 0], [0.12, 0.12, 0.11], "#b89668"), ...[-1, 1].flatMap((s) => [blob("#fff6d8", [s * 0.048, 0.07, 0.092], [0.034, 0.04, 0.02], undefined, [0, 0, 0], DETAIL.none), blob("#2a1a10", [s * 0.046, 0.068, 0.108], [0.017, 0.022, 0.012], undefined, [0, 0, 0], DETAIL.none)]), rod("#5a8a34", [0, 0.16, 0], [0, 0.27, 0], 0.018, 0.012, "#8ac04a"), ...[0, 1, 2].map((i) => blob("#5fa03a", [Math.sin(i * 2.1) * 0.12, 0.3 + i * 0.012, Math.cos(i * 2.1) * 0.1], [0.12, 0.022, 0.06], "#b4e070", [0, -i * 2.1 + 1.57, 0.25], DETAIL.none))]),
    leg: rod("#6a4e34", [0, 0, 0], [0, -0.17, 0.03], 0.034, 0.024, "#94704c"), legs: [[0.055, 0.17, 0], [-0.055, 0.17, 0]],
  }),
  ovelha: () =>
    quad({
      c: "#d8d0c0", t: "#fffaf0", leg: "#3a3234", len: 1.05, h: 0.42, w: 0.33, bh: 0.33, legR: 0.045, neck: [0, 0.82, 0.48], wool: 0.16,
      head: () => [blob("#3a3234", [0, 0.02, 0.17], [0.1, 0.115, 0.19], "#564a4a"), blob("#efe8da", [0, 0.11, 0.05], [0.13, 0.11, 0.13], "#fffaf0", [0, 0, 0], DETAIL.fur, 0.2), ...[-1, 1].map((s) => blob("#3a3234", [s * 0.15, 0.05, 0.06], [0.08, 0.03, 0.045], undefined, [0, 0, s * -0.4])), ...eyes(0.085, 0.05, 0.22)],
      extra: [blob("#e8e0d0", [0, 0.66, -0.55], [0.07, 0.1, 0.07], "#fffaf0", [0, 0, 0], DETAIL.fur, 0.2)],
    }),
  vaca: () =>
    quad({
      c: "#e8dfd0", t: "#fbf6ec", leg: "#e0d6c6", len: 1.75, h: 0.72, w: 0.42, bh: 0.45, legR: 0.075, neck: [0, 1.3, 0.82],
      head: () => [rod("#e8dfd0", [0, -0.12, -0.3], [0, 0.02, 0.08], 0.24, 0.16, "#fbf6ec"), blob("#5a3626", [0, 0.02, 0.2], [0.16, 0.18, 0.26], "#7a4c34"), blob("#f0b8a4", [0, -0.05, 0.42], [0.13, 0.11, 0.1], "#ffd0bc", [0, 0, 0], DETAIL.none), ...[-1, 1].flatMap((s) => [blob("#5a3626", [s * 0.24, 0.1, 0.08], [0.12, 0.045, 0.07], undefined, [0, 0, s * -0.3]), rod("#f0e8d4", [s * 0.1, 0.15, 0.1], [s * 0.24, 0.34, 0.12], 0.035, 0.008, undefined, DETAIL.none)]), ...eyes(0.145, 0.08, 0.26, 0.03)],
      extra: [blob("#5a3626", [0.2, 1.1, 0.15], [0.28, 0.3, 0.34], "#7a4c34"), blob("#5a3626", [-0.22, 1.05, -0.45], [0.26, 0.28, 0.3], "#7a4c34"), blob("#f0b8a4", [0, 0.66, -0.4], [0.17, 0.13, 0.2], undefined, [0, 0, 0], DETAIL.none), rod("#e0d6c6", [0, 1.28, -0.98], [0, 0.62, -1.06], 0.035, 0.02), blob("#4a2c20", [0, 0.56, -1.06], [0.055, 0.12, 0.055])],
    }),
  cervo: () =>
    quad({
      c: "#a0683c", t: "#c88a54", leg: "#8a5832", len: 1.25, h: 0.78, w: 0.22, bh: 0.26, legR: 0.04, neck: [0, 1.12, 0.5],
      head: () => [
        rod("#a0683c", [0, -0.1, -0.12], [0, 0.42, 0.16], 0.15, 0.08, "#c88a54"), blob("#a0683c", [0, 0.5, 0.26], [0.085, 0.1, 0.17], "#c88a54"), blob("#2a1c18", [0, 0.46, 0.42], [0.035, 0.03, 0.03], undefined, [0, 0, 0], DETAIL.none),
        ...[-1, 1].flatMap((s) => [blob("#a0683c", [s * 0.13, 0.62, 0.14], [0.075, 0.035, 0.055], "#d8a070", [0, 0, s * 0.5]), rod("#d8c4a0", [s * 0.05, 0.58, 0.18], [s * 0.2, 0.86, 0.08], 0.022, 0.016, undefined, DETAIL.none), rod("#d8c4a0", [s * 0.2, 0.86, 0.08], [s * 0.16, 1.12, 0.16], 0.016, 0.006, undefined, DETAIL.none), rod("#d8c4a0", [s * 0.14, 0.76, 0.12], [s * 0.18, 0.92, 0.28], 0.014, 0.005, undefined, DETAIL.none), rod("#d8c4a0", [s * 0.2, 0.86, 0.08], [s * 0.34, 1.02, 0.04], 0.014, 0.005, undefined, DETAIL.none)]),
        ...eyes(0.075, 0.53, 0.3),
      ],
      extra: [blob("#f4ecdc", [0, 0.98, -0.62], [0.07, 0.1, 0.05]), blob("#e8d8bc", [0, 0.82, 0], [0.16, 0.1, 0.42])],
    }),
  cao: () =>
    quad({
      c: "#c8965a", t: "#eab878", leg: "#d8a870", len: 0.78, h: 0.34, w: 0.15, bh: 0.17, legR: 0.035, neck: [0, 0.62, 0.32], hoof: "#f4ecdc",
      head: () => [blob("#c8965a", [0, 0.1, 0.08], [0.125, 0.12, 0.13], "#eab878"), blob("#f4ecdc", [0, 0.05, 0.21], [0.06, 0.055, 0.09]), blob("#1a1014", [0, 0.08, 0.3], [0.025, 0.02, 0.02], undefined, [0, 0, 0], DETAIL.none), ...[-1, 1].map((s) => blob("#7a5230", [s * 0.12, 0.12, 0.04], [0.035, 0.1, 0.06], undefined, [0, 0, s * 0.25])), ...eyes(0.055, 0.13, 0.185, 0.018)],
      extra: [rod("#c8965a", [0, 0.52, -0.36], [0, 0.78, -0.52], 0.04, 0.02, "#f4ecdc")],
    }),
  coelho: () => ({
    body: merge([blob("#a88a68", [0, 0.15, -0.03], [0.1, 0.12, 0.17], "#c8ac88"), blob("#fbf4e8", [0, 0.16, -0.2], [0.05, 0.05, 0.045]), blob("#a88a68", [0.08, 0.07, -0.06], [0.05, 0.06, 0.1]), blob("#a88a68", [-0.08, 0.07, -0.06], [0.05, 0.06, 0.1])]),
    head: merge([blob("#a88a68", [0, 0.05, 0.05], [0.07, 0.075, 0.085], "#c8ac88"), ...[-1, 1].map((s) => blob("#a88a68", [s * 0.035, 0.18, 0.0], [0.022, 0.1, 0.03], "#e0b8a0", [-0.25, 0, s * -0.15])), ...eyes(0.058, 0.07, 0.08, 0.014)]),
    neck: [0, 0.2, 0.11],
    leg: null,
    legs: [],
  }),
  galinha: () => ({
    body: merge([blob("#d8b088", [0, 0.27, 0], [0.13, 0.135, 0.19], "#fff2dc"), blob("#a8764a", [0, 0.36, -0.19], [0.045, 0.13, 0.08], "#6a4028", [-0.5, 0, 0]), ...[-1, 1].map((s) => blob("#c89a6c", [s * 0.115, 0.28, -0.02], [0.035, 0.09, 0.14], "#eac898"))]),
    head: merge([rod("#ecd0a8", [0, -0.06, -0.03], [0, 0.08, 0.02], 0.07, 0.045, "#fff2dc"), blob("#fff2dc", [0, 0.11, 0.03], [0.05, 0.055, 0.055]), blob("#d8281e", [0, 0.17, 0.03], [0.014, 0.04, 0.05], undefined, [0, 0, 0], DETAIL.none), blob("#d8281e", [0, 0.06, 0.08], [0.014, 0.03, 0.014], undefined, [0, 0, 0], DETAIL.none), rod("#f0a828", [0, 0.105, 0.075], [0, 0.095, 0.13], 0.018, 0.003, undefined, DETAIL.none), ...eyes(0.043, 0.125, 0.05, 0.01)]),
    neck: [0, 0.36, 0.13],
    leg: rod("#e09a2a", [0, 0, 0], [0, -0.17, 0.02], 0.014, 0.012, undefined, DETAIL.none),
    legs: [[0.05, 0.17, 0], [-0.05, 0.17, 0]],
  }),
  pombo: () => ({
    body: merge([blob("#7e8494", [0, 0.13, 0], [0.06, 0.065, 0.11], "#b4bac8"), blob("#5a6072", [0, 0.13, -0.13], [0.035, 0.015, 0.07]), ...[-1, 1].map((s) => blob("#9aa0b0", [s * 0.055, 0.14, -0.02], [0.018, 0.045, 0.09], "#c4cad6"))]),
    head: merge([blob("#4a7a72", [0, 0.0, 0.0], [0.032, 0.05, 0.034]), blob("#6a7084", [0, 0.05, 0.015], [0.032, 0.032, 0.036]), rod("#3a3034", [0, 0.045, 0.045], [0, 0.04, 0.075], 0.008, 0.002, undefined, DETAIL.none), ...eyes(0.027, 0.055, 0.028, 0.007)]),
    neck: [0, 0.18, 0.07],
    leg: rod("#c85a5a", [0, 0, 0], [0, -0.08, 0.01], 0.007, 0.006, undefined, DETAIL.none),
    legs: [[0.025, 0.08, 0], [-0.025, 0.08, 0]],
  }),
  pato: () => ({
    body: merge([blob("#a8a49c", [0, 0.07, 0], [0.13, 0.11, 0.22], "#d8d4ca"), blob("#6a4a34", [0, 0.09, 0.13], [0.11, 0.1, 0.1], "#8a644a"), blob("#2a2a30", [0, 0.13, -0.22], [0.05, 0.04, 0.08], "#f4f0e8", [0.4, 0, 0])]),
    head: merge([rod("#1e5a44", [0, -0.04, 0], [0, 0.13, 0.03], 0.045, 0.036), blob("#1e6a4c", [0, 0.17, 0.05], [0.05, 0.05, 0.062], "#3a9a70"), blob("#f4f0e8", [0, 0.01, 0.01], [0.048, 0.014, 0.046]), blob("#e8b02a", [0, 0.155, 0.13], [0.028, 0.012, 0.05], undefined, [0, 0, 0], DETAIL.none), ...eyes(0.043, 0.185, 0.07, 0.009)]),
    neck: [0, 0.14, 0.16],
    leg: null,
    legs: [],
  }),
};

type Mode = "graze" | "peck" | "hop" | "swim" | "still";
interface Kind {
  mode: Mode;
  speed: number;
  flee: number; // distância em que foge (0 = manso)
  stride: number;
}
const KIND: Record<string, Kind> = {
  ovelha: { mode: "graze", speed: 0.5, flee: 0, stride: 6 },
  vaca: { mode: "graze", speed: 0.45, flee: 0, stride: 4 },
  cervo: { mode: "graze", speed: 0.7, flee: 13, stride: 5 },
  cavalo: { mode: "still", speed: 0, flee: 0, stride: 4 },
  cao: { mode: "graze", speed: 1.3, flee: 0, stride: 9 },
  coelho: { mode: "hop", speed: 0.6, flee: 7, stride: 7 },
  torrao: { mode: "hop", speed: 0.6, flee: 3.2, stride: 9 },
  "rola-mato": { mode: "hop", speed: 1.1, flee: 3.6, stride: 10 },
  floco: { mode: "hop", speed: 0.7, flee: 3.4, stride: 9 },
  mudinha: { mode: "hop", speed: 0.8, flee: 3.6, stride: 9 },
  galinha: { mode: "peck", speed: 0.5, flee: 1.8, stride: 13 },
  pombo: { mode: "peck", speed: 0.4, flee: 2.4, stride: 16 },
  pato: { mode: "swim", speed: 0.45, flee: 0, stride: 0 },
};

interface Critter {
  kind: string;
  k: Kind;
  root: THREE.Group;
  tilt: THREE.Group;
  head: THREE.Mesh;
  legs: THREE.Mesh[];
  x: number;
  z: number;
  face: number;
  home: [number, number, number]; // centro e raio
  goal: [number, number] | null;
  wait: number;
  t: number;
  walk: number; // 0 parado → 1 andando
  fleeT: number;
  s: number;
  v?: CreatureView; // cavalo: corpo de criatura
  sim?: MonsterSim;
}
const CAVALO = ["cavalo-baio", "cavalo-alazao", "cavalo-solto"];

export class Critters {
  private list: Critter[] = [];
  private cache = new Map<string, Model>();
  private mat = animeMaterial({ vertexColors: true, char: true });

  constructor(private scene: THREE.Object3D, private free: (x: number, z: number, r: number) => boolean) {
    const r = rng(2024);
    const [px, pz, pw, pd] = LANDMARKS.pen;
    const herd = (kind: string, n: number, x: number, z: number, rad: number, s = 1) => {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * rad;
        this.add(kind, x + Math.cos(a) * d, z + Math.sin(a) * d, [x, z, rad], s * (0.9 + r() * 0.2), r() * 6.28);
      }
    };
    herd("ovelha", 4, px - pw * 0.4, pz, pd - 1.3);
    herd("ovelha", 4, px + pw * 0.4, pz, pd - 1.3);
    herd("ovelha", 2, px, pz, pd - 1.5, 0.62);
    herd("galinha", 8, FARM.x - 4, FARM.z + 7.2, 2.6);
    herd("galinha", 3, FARM.x + 3, FARM.z + 7.4, 1.6, 0.55);
    herd("vaca", 2, FARM.x + 3, FARM.z - 12, 4.5);
    herd("cao", 1, FARM.x + 1, FARM.z + 7, 4);
    herd("cao", 1, CAMP.x + 1, CAMP.z + 3, 3.2, 1.05);
    herd("pombo", 7, 2, 153 + CIDADE_Z, 3.4);
    herd("pombo", 5, -4, 143 + CIDADE_Z, 3);
    herd("galinha", 2, -12, 150 + CIDADE_Z, 2);
    herd("galinha", 4, 8, 21, 2.4);
    herd("cao", 1, 30, 48, 4);
    herd("pombo", 5, 34, 56, 3);
    this.add("cavalo", -11.4, 137.4 + CIDADE_Z, [-11.4, 137.4 + CIDADE_Z, 0], 1, 0.5);
    this.add("cavalo", -9.7, 136.9 + CIDADE_Z, [-9.7, 136.9 + CIDADE_Z, 0], 0.96, 0.5); // o par da carroça
    for (let i = 0; i < 14; i++) {
      const a = r() * 6.28;
      this.add("pato", LAKE.x + Math.cos(a) * 26, LAKE.z + Math.sin(a) * 26, [LAKE.x, LAKE.z, 34], i > 3 ? 0.62 : 1, r() * 6);
    }
    // soltos pelo vale: coelhos no campo, cervos na orla
    for (let i = 0, n = 0; i < 6000 && n < 130; i++) {
      const x = (r() - 0.5) * MAP_HALF * 1.85, z = (r() - 0.5) * MAP_HALF * 1.85;
      const f = forest(x, z), deer = n % 4 === 0;
      if (z > WALL_Z - 30 || onRoad(x, z, 3) || inWheat(x, z) || waterAt(x, z).inside > -3 || !free(x, z, 0.8)) continue;
      if (deer ? f < 0.15 || f > 0.8 : f > 0.4) continue;
      for (let k = 0; k < (deer ? 2 : 2); k++) this.add(deer ? "cervo" : "coelho", x + k * 1.4, z + k, [x, z, deer ? 9 : 5], deer ? 1 - k * 0.12 : 1, r() * 6);
      n++;
    }
  }

  // bichos da Estrada Velha (entram quando o mapa é montado)
  povoaEstrada() {
    const r = rng(4077);
    this.add("cavalo", 16.4, EZ + 359.6, [16.4, EZ + 359.6, 0], 1, 0.35);
    this.add("cavalo", 18.4, EZ + 359.8, [18.4, EZ + 359.8, 0], 0.96, 0.1);
    for (const [x, z] of [[-10, 355], [-7, 352.6], [16, -196]]) this.add("cao", x, EZ + z, [x, EZ + z, 2.4], 1, r() * 6);
    for (let i = 0; i < 6; i++) this.add("galinha", (i % 2 ? 36 : -14) + r() * 3, EZ + (i % 2 ? -214 : 351) + r() * 3, [i % 2 ? 37 : -13, EZ + (i % 2 ? -213 : 352), 2.4], 1, r() * 6);
    for (const [cx, cz, n] of [[24, 131, 5], [-8, 344, 4], [303, -192, 4], [20, -200, 4]]) for (let i = 0; i < n; i++) this.add("pombo", cx + r() * 4, EZ + cz + r() * 3, [cx + 2, EZ + cz + 1, 3], 1, r() * 6);
    for (let i = 0, n = 0; i < 4000 && n < 90; i++) {
      const x = (r() - 0.5) * EHALF * 1.7, z = EZ + (r() - 0.5) * EHALF * 1.7, f = mata(x, z), deer = n % 3 === 0;
      if (noCaminho(x, z, 3) || !this.free(x, z, 0.8) || (deer ? f < 0.15 || f > 0.8 : f > 0.4)) continue;
      for (let k = 0; k < 2; k++) this.add(deer ? "cervo" : "coelho", x + k * 1.4, z + k, [x, z, deer ? 9 : 5], deer ? 1 - k * 0.12 : 1, r() * 6);
      n++;
    }
  }

  // bichos da Baixada: os da porteira, e coelho onde ainda tem capim. Pássaro miúdo, nenhum
  povoaBaixada() {
    const r = rng(6113);
    this.add("cavalo", -340.6, BZ + 198, [-340.6, BZ + 198, 0], 1, 0.4), this.add("cavalo", 314, BZ + 73, [314, BZ + 73, 0], 1, 1.8);
    this.add("cao", -355, BZ + 193, [-355, BZ + 193, 2.4], 1, 2), this.add("cao", 336, BZ + 67, [336, BZ + 67, 2.4], 1, 2);
    for (let i = 0; i < 7; i++) this.add("galinha", (i % 2 ? 344 : -361) + r() * 3, BZ + (i % 2 ? 72 : 187) + r() * 3, [i % 2 ? 345 : -360, BZ + (i % 2 ? 73 : 188), 2.4], 1, r() * 6);
    for (let i = 0, n = 0; i < 3000 && n < 34; i++) {
      const x = (r() - 0.5) * BHALF * 1.8, z = BZ + (r() - 0.5) * BHALF * 1.8;
      if (noCaminhoB(x, z, 3) || !this.free(x, z, 0.8) || mataBaixada(x, z) > 0.4) continue;
      for (let k = 0; k < 2; k++) this.add("coelho", x + k * 1.4, z + k, [x, z, 5], 1, r() * 6);
      n++;
    }
  }
  // bichos da Mata do Breu: os do pouso, e cervo na beira das clareiras
  povoaBreu() {
    const r = rng(7027);
    this.add("cavalo", -338.4, DZ + 132.4, [-338.4, DZ + 132.4, 0], 1, 0.5), this.add("cavalo", 211, DZ - 100, [211, DZ - 100, 0], 1, 2.2);
    this.add("cao", -353, DZ + 130, [-353, DZ + 130, 2.4], 1, 2), this.add("cao", 199, DZ - 112, [199, DZ - 112, 2.4], 1, 2);
    for (let i = 0; i < 8; i++) this.add("galinha", (i % 2 ? 173 : -359) + r() * 3, DZ + (i % 2 ? -99 : 117) + r() * 3, [i % 2 ? 174 : -358, DZ + (i % 2 ? -98 : 118), 2.4], 1, r() * 6);
    for (let i = 0, n = 0; i < 5000 && n < 36; i++) {
      const x = (r() - 0.5) * DHALF * 1.8, z = DZ + (r() - 0.5) * DHALF * 1.8, f = mataBreu(x, z);
      if (noCaminhoD(x, z, 3) || !this.free(x, z, 0.8) || f > 0.55) continue;
      for (let k = 0; k < 2; k++) this.add(n % 3 ? "coelho" : "cervo", x + k * 1.4, z + k, [x, z, 6], 1 - k * 0.1, r() * 6);
      n++;
    }
  }
  // bichos do Brejo Fundo: os do porto, e pato no raso, sempre aos pares
  povoaBrejo() {
    const r = rng(7727);
    this.add("cao", 168, FZ - 240, [168, FZ - 240, 2.4], 1, 2), this.add("cao", 303, FZ + 144, [303, FZ + 144, 2.4], 1, 2);
    for (let i = 0; i < 8; i++) this.add("galinha", (i % 2 ? 326 : 150) + r() * 3, FZ + (i % 2 ? 140 : -246) + r() * 2, [i % 2 ? 327 : 151, FZ + (i % 2 ? 140 : -246), 2.2], 1, r() * 6);
    for (let i = 0, n = 0; i < 7000 && n < 60; i++) {
      const x = (r() - 0.5) * FHALF * 1.7, z = FZ + (r() - 0.5) * FHALF * 1.7, a = aguaBrejo(x, z);
      if (a < 1.2 || a > 4 || noCaminhoF(x, z, 2.5) || !this.free(x, z, 0.8)) continue;
      for (let k = 0; k < 2; k++) this.add("pato", x + k * 0.9, z + k * 0.6, [x, z, 2.2], 1, r() * 6);
      n++;
    }
  }
  // Garganta: na cidade, cavalo de tropa, cão na sombra e galinha no guichê do cobrador. No planalto corre o rola-mato, que o vento leva e ele deixa
  povoaGarganta() {
    const r = rng(12141), [cx, cz] = NOVOS_K.sombra, [vx, vz] = NOVOS_K.vau;
    this.add("cavalo", cx + 52, KZ + cz + 28, [cx + 52, KZ + cz + 28, 0], 0.95, 0.5), this.add("cao", cx + 7, KZ + cz + 11, [cx + 7, KZ + cz + 11, 2.4], 1, 2), this.add("cao", vx + 3, KZ + vz + 7, [vx + 3, KZ + vz + 7, 2.4], 1, 1);
    for (let i = 0; i < 5; i++) this.add("galinha", cx - 47 + r() * 3, KZ + cz - 2 + r() * 2, [cx - 46, KZ + cz - 1, 2.4], 1, r() * 6);
    for (let i = 0; i < 4; i++) this.add("galinha", vx - 16 + r() * 3, KZ + vz + 16 + r() * 2, [vx - 15, KZ + vz + 17, 2.4], 1, r() * 6);
    for (let i = 0, n = 0; i < 6000 && n < 46; i++) {
      const x = (r() - 0.5) * KHALF * 1.75, z = KZ + (r() - 0.5) * KHALF * 1.75;
      if (noCaminhoK(x, z, 2.5) || !this.free(x, z, 0.8)) continue;
      for (let k = 0; k < 1 + (n % 3); k++) this.add("rola-mato", x + k * 1.1, z + k * 0.8, [x, z, 6], 0.85 + r() * 0.5, r() * 6);
      n++;
    }
  }
  // Passo: na cidade, cavalo de carroça, cão e galinha perto do fogo. Na neve mora o floco: um punhado que rola sozinho morro acima
  povoaPasso() {
    const r = rng(10941), [cx, cz] = NOVOS_N.trinta, [vx, vz] = NOVOS_N.brasa;
    this.add("cavalo", cx + 44, NZ + cz + 34, [cx + 44, NZ + cz + 34, 0], 0.95, 0.5), this.add("cao", cx + 5, NZ + cz + 10, [cx + 5, NZ + cz + 10, 2.4], 1, 2), this.add("cao", vx + 2, NZ + vz + 8, [vx + 2, NZ + vz + 8, 2.4], 1, 1);
    for (let i = 0; i < 5; i++) this.add("galinha", cx + 22 + r() * 3, NZ + cz + 30 + r() * 2, [cx + 23, NZ + cz + 31, 2.4], 1, r() * 6);
    for (let i = 0, n = 0; i < 6000 && n < 50; i++) {
      const x = (r() - 0.5) * NHALF * 1.75, z = NZ + (r() - 0.5) * NHALF * 1.75;
      if (noCaminhoN(x, z, 2.5) || !this.free(x, z, 0.8) || neveNo(x, z) < 0.7) continue;
      for (let k = 0; k < 2 + (n % 3); k++) this.add("floco", x + k * 0.9, z + k * 0.7, [x, z, 5], 0.8 + r() * 0.5, r() * 6);
      n++;
    }
  }
  // Salinas: na cidade, o que o povo trouxe. No sal mora o torrão: um punhado de sal que pegou jeito de andar, e se esconde parado
  povoaSalinas() {
    const r = rng(9431), [cx, cz] = NOVOS_S.marebaixa, [vx, vz] = NOVOS_S.pocodoce;
    this.add("cavalo", cx + 62, SZ + cz + 17, [cx + 62, SZ + cz + 17, 0], 0.95, 0.5), this.add("cao", cx + 8, SZ + cz + 7, [cx + 8, SZ + cz + 7, 2.4], 1, 2);
    for (let i = 0; i < 5; i++) this.add("galinha", cx + 20 + r() * 3, SZ + cz + 32 + r() * 2, [cx + 21, SZ + cz + 33, 2.4], 1, r() * 6);
    for (let i = 0; i < 5; i++) this.add("galinha", vx + 9 + r() * 3, SZ + vz + 12 + r() * 2, [vx + 10, SZ + vz + 13, 2.4], 1, r() * 6);
    for (let i = 0, n = 0; i < 6000 && n < 52; i++) {
      const x = (r() - 0.5) * SHALF * 1.75, z = SZ + (r() - 0.5) * SHALF * 1.75;
      if (noCaminhoS(x, z, 2.5) || !this.free(x, z, 0.8) || salNo(x, z) < 0.5) continue;
      for (let k = 0; k < 2 + (n % 3); k++) this.add("torrao", x + k * 0.9, z + k * 0.7, [x, z, 5], 0.8 + r() * 0.5, r() * 6);
      n++;
    }
  }
  // Floresta Funda: bicho de verdade, só o que veio com a gente. No mato mora a mudinha (a muda que já aprendeu a andar, e corre quando te vê)
  povoaFloresta() {
    const r = rng(8231), [cx, cz] = NOVOS_H.marcozero, [vx, vz] = NOVOS_H.falabaixa;
    this.add("cavalo", cx + 31, HZ + cz + 26, [cx + 31, HZ + cz + 26, 0], 0.95, 0.5), this.add("cao", cx + 4, HZ + cz + 13, [cx + 4, HZ + cz + 13, 2.4], 1, 2);
    for (let i = 0; i < 6; i++) this.add("galinha", cx - 20 + r() * 3, HZ + cz + 33 + r() * 2, [cx - 19, HZ + cz + 34, 2.4], 1, r() * 6);
    for (let i = 0; i < 5; i++) this.add("mudinha", vx + 18 + r() * 8, HZ + vz + 3 + r() * 2, [vx + 21, HZ + vz + 3, 4], 0.8, r() * 6);
    for (let i = 0, n = 0; i < 6000 && n < 60; i++) {
      const x = (r() - 0.5) * HHALF * 1.75, z = HZ + (r() - 0.5) * HHALF * 1.75, f = mataFunda(x, z);
      if (noCaminhoH(x, z, 2.5) || !this.free(x, z, 0.8) || f > 0.5) continue;
      for (let k = 0; k < 2 + (n % 2); k++) this.add("mudinha", x + k * 0.9, z + k * 0.7, [x, z, 5], 0.85 + r() * 0.4, r() * 6);
      n++;
    }
  }
  // bichos de Ferrovale: mula aposentada da mina na cidade, galinha dos goblins (com nome), e cabrito de serra só no lado que não queimou
  povoaFerrovale() {
    const r = rng(8221);
    this.add("cavalo", 178, GZ + 342, [178, GZ + 342, 0], 0.92, 0.5), this.add("cavalo", 176, GZ + 268, [176, GZ + 268, 2], 0.92, 2);
    this.add("cao", 213, GZ + 336, [213, GZ + 336, 2.4], 1, 2), this.add("cao", 199, GZ + 272, [199, GZ + 272, 2], 1, 1);
    for (let i = 0; i < 12; i++) this.add("galinha", (i % 2 ? -196 : 252) + r() * 3, GZ + (i % 2 ? -84 : 330) + r() * 2, [i % 2 ? -195 : 253, GZ + (i % 2 ? -83 : 331), 2.4], 1, r() * 6);
    for (const [cx, cz, n] of [[196, 340, 5], [214, 356, 4], [168, 309, 5]]) for (let i = 0; i < n; i++) this.add("pombo", cx + r() * 4, GZ + cz + r() * 3, [cx + 2, GZ + cz + 1, 3], 1, r() * 6);
    for (let i = 0, n = 0; i < 5000 && n < 52; i++) {
      const x = (r() - 0.5) * GHALF * 1.75, z = GZ + (r() - 0.5) * GHALF * 1.75, f = mataFerro(x, z), deer = n % 4 === 0;
      if (queimado(x, z - GZ) > 0.2 || noCaminhoG(x, z, 3) || !this.free(x, z, 0.8) || (deer ? f < 0.15 || f > 0.8 : f > 0.4)) continue;
      for (let k = 0; k < 2; k++) this.add(deer ? "cervo" : "coelho", x + k * 1.4, z + k, [x, z, deer ? 9 : 5], deer ? 1 - k * 0.12 : 1, r() * 6);
      n++;
    }
  }
  // bichos de Altamonte: os da vila e da Seara, pombo na capela, e coelho no trigo (é dele que o falcão vive)
  povoaAltamonte() {
    const r = rng(8219);
    this.add("cavalo", 190, AZ + 344, [190, AZ + 344, 0], 1, 0.5), this.add("cavalo", -184, AZ - 146, [-184, AZ - 146, 0], 1, 2.2);
    this.add("cao", 200, AZ + 334, [200, AZ + 334, 2.4], 1, 2), this.add("cao", 178, AZ + 311, [178, AZ + 311, 2], 0.8, 1), this.add("cao", -198, AZ - 152, [-198, AZ - 152, 2.4], 1, 2);
    for (let i = 0; i < 12; i++) this.add("galinha", (i % 2 ? -178 : 214) + r() * 3, AZ + (i % 2 ? -152 : 342) + r() * 2, [i % 2 ? -177 : 215, AZ + (i % 2 ? -151 : 343), 2.4], 1, r() * 6);
    for (const [cx, cz, n] of [[262, -54, 6], [206, 326, 5], [-188, 296, 5], [-122, 222, 4]]) for (let i = 0; i < n; i++) this.add("pombo", cx + r() * 4, AZ + cz + r() * 3, [cx + 2, AZ + cz + 1, 3], 1, r() * 6);
    for (let i = 0, n = 0; i < 5000 && n < 76; i++) {
      const x = (r() - 0.5) * AHALF * 1.75, z = AZ + (r() - 0.5) * AHALF * 1.75, f = mataAltamonte(x, z), deer = n % 4 === 0;
      if (noCaminhoA(x, z, 3) || !this.free(x, z, 0.8) || (deer ? f < 0.15 || f > 0.8 : f > 0.4)) continue;
      for (let k = 0; k < 2; k++) this.add(deer ? "cervo" : "coelho", x + k * 1.4, z + k, [x, z, deer ? 9 : 5], deer ? 1 - k * 0.12 : 1, r() * 6);
      n++;
    }
  }
  // bichos do Morro dos Ogros: os do pouso, e cervo e coelho nas dobras com mato
  povoaMorro() {
    const r = rng(5077);
    this.add("cavalo", 18.9, MZ + 360.2, [18.9, MZ + 360.2, 0], 1, 0.4);
    this.add("cao", -3, MZ + 360, [-3, MZ + 360, 2.4], 1, 2), this.add("cao", -60, MZ - 22, [-60, MZ - 22, 2.4], 1, 2);
    for (let i = 0; i < 8; i++) this.add("galinha", (i % 2 ? -40 : -10) + r() * 3, MZ + (i % 2 ? -30 : 364) + r() * 3, [i % 2 ? -39 : -9, MZ + (i % 2 ? -29 : 365), 2.4], 1, r() * 6);
    for (const [cx, cz, n] of [[186, 126, 5], [92, 62, 4], [320, 186, 4], [-50, -20, 4]]) for (let i = 0; i < n; i++) this.add("pombo", cx + r() * 4, MZ + cz + r() * 3, [cx + 2, MZ + cz + 1, 3], 1, r() * 6);
    for (let i = 0, n = 0; i < 4000 && n < 80; i++) {
      const x = (r() - 0.5) * MHALF * 1.7, z = MZ + (r() - 0.35) * MHALF * 1.5, f = mataMorro(x, z), deer = n % 3 === 0;
      if (noCaminhoM(x, z, 3) || !this.free(x, z, 0.8) || (deer ? f < 0.15 || f > 0.8 : f > 0.4)) continue;
      for (let k = 0; k < 2; k++) this.add(deer ? "cervo" : "coelho", x + k * 1.4, z + k, [x, z, deer ? 9 : 5], deer ? 1 - k * 0.12 : 1, r() * 6);
      n++;
    }
  }

  private add(kind: string, x: number, z: number, home: [number, number, number], s: number, face: number) {
    if (kind === "cavalo") {
      const root = new THREE.Group(), n = this.list.filter((c) => c.kind === kind).length;
      const tpl = { id: CAVALO[n % 3], body: CAVALO[n % 3], levels: [1, 1], scale: 1, speed: 3 };
      root.visible = false;
      this.list.push({ kind, k: KIND[kind], root, tilt: root, head: root as unknown as THREE.Mesh, legs: [], x, z, face, home, goal: null, wait: 0, t: 0, walk: 0, fleeT: 0, s, sim: { tpl, level: 1, facing: face, pos: new THREE.Vector3(x, 0, z), state: "idle", t: 0, deadT: 0 } as unknown as MonsterSim });
      return;
    }
    let m = this.cache.get(kind);
    if (!m) this.cache.set(kind, (m = MODELS[kind]()));
    const root = new THREE.Group(), tilt = new THREE.Group();
    root.add(tilt);
    root.scale.setScalar(s);
    const mk = (g: Geo, p?: V3) => {
      const q = new THREE.Mesh(g, this.mat);
      if (p) q.position.set(...p);
      q.castShadow = q.receiveShadow = true;
      tilt.add(q);
      return q;
    };
    mk(m.body);
    const head = mk(m.head, m.neck);
    const legs = m.leg ? m.legs.map((p) => mk(m!.leg!, p)) : [];
    root.visible = false;
    this.scene.add(root);
    this.list.push({ kind, k: KIND[kind], root, tilt, head, legs, x, z, face, home, goal: null, wait: Math.random() * 4, t: Math.random() * 20, walk: 0, fleeT: 0, s });
  }

  // os que estão à vista, pra se ouvirem
  vistos() {
    return this.list.filter((c) => c.root.visible);
  }

  update(dt: number, player: THREE.Vector3, alem = 0) {
    for (const c of this.list) {
      const dx = c.x - player.x, dz = c.z - player.z, dist = Math.hypot(dx, dz);
      c.root.visible = dist < (c.s < 0.7 || c.kind === "pombo" ? 18 : 21) + alem;
      if (c.sim) {
        if (c.root.visible) (c.v ??= new CreatureView(c.sim, this.scene)).update(dt);
        if (c.v) c.v.group.visible = c.root.visible;
        continue;
      }
      if (!c.root.visible) continue;
      c.t += dt;
      // assustou: foge pra longe do jogador
      if (c.k.flee && dist < c.k.flee && c.fleeT <= 0) {
        c.fleeT = 1.6 + Math.random();
        const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.1, d = c.k.flee * 1.5;
        c.goal = [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d];
        if (c.kind !== "galinha" && c.kind !== "pombo") c.home = [c.goal[0], c.goal[1], c.home[2]];
      }
      c.fleeT -= dt;
      const running = c.fleeT > 0;
      if (!c.goal && c.k.speed > 0 && (c.wait -= dt) < 0) {
        const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * c.home[2];
        c.goal = [c.home[0] + Math.cos(a) * d, c.home[1] + Math.sin(a) * d];
      }
      let moving = 0;
      if (c.goal) {
        const gx = c.goal[0] - c.x, gz = c.goal[1] - c.z, gd = Math.hypot(gx, gz);
        const want = Math.atan2(gx, gz);
        const da = Math.atan2(Math.sin(want - c.face), Math.cos(want - c.face));
        c.face += da * Math.min(1, dt * (running ? 9 : 2.5));
        const sp = c.k.speed * (running ? (c.kind === "cervo" ? 9 : c.kind === "coelho" ? 9 : 5) : 1);
        const step = sp * dt * Math.max(0, Math.cos(da));
        const nx = c.x + Math.sin(c.face) * step, nz = c.z + Math.cos(c.face) * step;
        const w = waterAt(nx, nz);
        const ok = c.k.mode === "swim" ? w.inside > 1.6 && Math.hypot(nx - LAKE.x, nz - LAKE.z) < lakeR(0) - 2 : w.inside < -0.4 && (dist < 3 || this.free(nx, nz, 0.25 * c.s)) && Math.abs(nx) < MAP_HALF && (nz < -200 || nz > -MAP_HALF) && nz < WALL_Z - 1.6;
        if (ok) {
          c.x = nx;
          c.z = nz;
          moving = 1;
        }
        if (gd < 0.35 || !ok) {
          c.goal = null;
          c.wait = running ? 0 : c.k.mode === "swim" ? Math.random() * 2 : 2 + Math.random() * 6;
        }
      }
      c.walk += (moving - c.walk) * Math.min(1, dt * 8);
      this.pose(c, running);
    }
  }

  private pose(c: Critter, running: boolean) {
    const { t, walk: w } = c;
    c.root.position.set(c.x, c.k.mode === "swim" ? -0.06 + Math.sin(t * 1.7) * 0.015 : -0.05, c.z);
    c.root.rotation.y = c.face;
    const f = c.k.stride * (running ? 2.4 : 1);
    if (c.k.mode === "hop") {
      const h = Math.abs(Math.sin(t * f * 0.6)) * w;
      c.tilt.position.y = h * (running ? 0.24 : 0.12);
      c.tilt.rotation.x = Math.cos(t * f * 0.6) * 0.25 * w;
      c.head.rotation.x = Math.sin(t * 9) * 0.05 * (1 - w) + (Math.sin(t * 0.7) > 0.3 ? 0.35 * (1 - w) : 0);
      return;
    }
    c.legs.forEach((l, i) => {
      const ph = c.legs.length === 4 ? (i < 2 ? 0 : Math.PI) : i * Math.PI;
      l.rotation.x = Math.sin(t * f + ph) * (running ? 0.75 : 0.42) * w;
    });
    c.tilt.position.y = Math.abs(Math.sin(t * f)) * 0.02 * w;
    if (c.k.mode === "swim") {
      c.head.rotation.set(Math.sin(t * 0.9) > 0.93 ? 1.3 : Math.sin(t * 2) * 0.06, Math.sin(t * 0.5) * 0.5, 0);
      c.tilt.rotation.z = Math.sin(t * 1.3) * 0.04;
    } else if (c.k.mode === "peck") {
      const pk = Math.sin(t * 0.8) > 0 ? Math.max(0, Math.sin(t * 7)) * (1 - w) : 0;
      c.tilt.rotation.x = pk * 0.5;
      c.head.rotation.x = pk * 1.1;
      c.head.position.z = MODELS_NECK_Z(c, this.cache) + Math.sin(t * f) * 0.02 * w;
      c.head.rotation.y = Math.sin(t * 1.9) * 0.5 * (1 - pk) * (1 - w);
    } else {
      // pastando: cabeça desce até a grama e mastiga; de vez em quando olha em volta
      const down = c.kind === "cao" ? 0 : (1 - w) * (Math.sin(t * 0.33 + c.home[2]) > -0.35 ? 1 : 0);
      const cur = c.head.userData.d ?? 0;
      const d = (c.head.userData.d = cur + (down - cur) * 0.04);
      c.head.rotation.x = d * (c.kind === "ovelha" ? 0.75 : 1.25) + Math.sin(t * 5) * 0.05 * d;
      c.head.rotation.y = Math.sin(t * 0.6) * 0.4 * (1 - d);
      if (c.kind === "cao") c.tilt.rotation.y = Math.sin(t * 11) * 0.03;
    }
  }
}
const MODELS_NECK_Z = (c: Critter, cache: Map<string, Model>) => cache.get(c.kind)!.neck[2];
