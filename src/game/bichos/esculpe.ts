import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BICHOS } from "./index";
import { E, mistura, mvAll, type Bone, type Def, type V3 } from "./base";
import { ENFEITES, enfeitar } from "./enfeites";
import { batty } from "./aves";
import { GOLPES_NOVOS } from "./chefes-golpes";
import { spider } from "./insetos";
import { espalhaPelo } from "./pelo";
import { articula } from "./juntas";
import { skinBones, type Tufo } from "./pele";
import { FERAS, corpoFera } from "./vale";
import { box, campo, cone, ell, paint, ring, sculpt, type Prim } from "../sculpt";
import { LEAN } from "../stance";

// Lista de todos os corpos que não são gente nem quadrúpede do Vale, e a escultura deles. Fica separado do
// desenho na cena (creature.ts) porque roda também no Worker (escultor.worker.ts).
const { sin, max, PI } = Math;

// --------------------------------------------------------------- esqueletos
type Bones = "guarda" | "rei" | "soldado" | "arqueiro" | "remador";
function bones(kind: Bones = "guarda"): Def {
  const king = kind === "rei", sol = kind === "soldado", arq = kind === "arqueiro", rem = kind === "remador";
  const b = king ? "#dcc99a" : "#e9dcbc", bd = "#8a7658", dk = "#1c1416", eye = king ? "#5ad8ff" : "#ff8a2a", st0 = "#9aa2b0", go = "#d0a23c", rag = king ? "#6a1f2c" : sol ? "#7a2a34" : arq ? "#4a3a5e" : rem ? "#3a5a64" : "#5a4a3a", iron = king ? "#5d6270" : sol ? "#8a7440" : "#6b6460";
  const leg = (s: number, p: number): Bone[] => [
    { at: [0.1 * s, 0.9, 0], parent: 0, prims: [cone([0.1 * s, 0.9, 0], [0.115 * s, 0.5, 0.02], 0.056, 0.046, b, 0.015), ell([0.115 * s, 0.49, 0.025], [0.068, 0.06, 0.066], b, 0.02)] },
    { at: [0.11 * s, 0.49, 0.01], parent: p, prims: [cone([0.115 * s, 0.47, 0.01], [0.12 * s, 0.1, -0.01], 0.05, 0.042, b, 0.015), box([0.12 * s, 0.05, 0.055], [0.072, 0.045, 0.135], king ? iron : bd, 0.03), ...(king ? [box([0.11 * s, 0.28, 0.02], [0.055, 0.13, 0.05], iron, 0.03)] : [])] },
  ];
  const arm = (s: number, p: number): Bone[] => [
    { at: [0.21 * s, 1.41, 0], parent: 1, prims: [ell([0.22 * s, 1.42, 0], [0.075, 0.066, 0.066], b, 0.02), cone([0.22 * s, 1.41, 0], [0.245 * s, 1.14, 0], 0.046, 0.038, b, 0.012), ...(!rem && !arq && (king || sol || s > 0) ? [ell([0.24 * s, 1.47, 0], [0.135, 0.1, 0.13], iron, 0.02), ring([0.24 * s, 1.43, 0], 0.125, 0.02, king ? go : bd, 0.006)] : [])] },
    { at: [0.24 * s, 1.14, 0], parent: p, prims: [ell([0.245 * s, 1.14, 0], [0.052, 0.052, 0.052], b, 0.01), cone([0.245 * s, 1.13, 0], [0.25 * s, 0.9, 0.05], 0.04, 0.034, b, 0.01), ell([0.25 * s, 0.86, 0.06], [0.062, 0.068, 0.066], b, 0.015),
      ...(rem ? (s < 0 ? [cone([-0.25, 0.86, -0.75], [-0.25, 0.86, 0.75], 0.026, 0.026, "#6a4a30", 0.004), box([-0.25, 0.86, 0.98], [0.1, 0.018, 0.25], "#7a5a3a", 0.02), box([-0.25, 0.86, 1.16], [0.09, 0.02, 0.03], bd, 0.01)] : [])
        : arq ? (s > 0 ? [...[-1, 1].flatMap((q) => [cone([0.26, 0.86, 0.12], [0.26, 0.86 + q * 0.32, 0.06], 0.024, 0.02, "#4a3020", 0.004), cone([0.26, 0.86 + q * 0.32, 0.06], [0.26, 0.86 + q * 0.5, -0.1], 0.02, 0.012, b, 0.004)]), cone([0.26, 0.38, -0.09], [0.26, 1.34, -0.09], 0.0065, 0.0065, "#f0e8d8", 0.001)] : [cone([-0.25, 0.86, -0.1], [-0.25, 0.86, 0.34], 0.01, 0.01, "#6a4a30", 0.002), cone([-0.25, 0.86, 0.34], [-0.25, 0.86, 0.44], 0.03, 0.003, st0, 0.004)])
        : s < 0
        ? [cone([-0.25, 0.86, -0.1], [-0.25, 0.86, 0.13], 0.02, 0.02, "#4a3020", 0.004), box([-0.25, 0.86, 0.15], [king ? 0.13 : 0.09, 0.022, 0.022], king ? go : iron, 0.008), box([-0.25, 0.86, king ? 0.62 : 0.5], [king ? 0.075 : 0.058, 0.02, king ? 0.46 : 0.34], st0, 0.006), cone([-0.25, 0.86, king ? 1.06 : 0.83], [-0.25, 0.86, king ? 1.2 : 0.94], king ? 0.045 : 0.036, 0.004, st0, 0.01)]
        : king ? [] : sol ? [box([0.33, 0.95, 0.07], [0.022, 0.36, 0.22], "#7a2a34", 0.04), box([0.352, 0.95, 0.07], [0.01, 0.3, 0.025], "#d0a23c", 0.01), box([0.352, 0.95, 0.07], [0.01, 0.025, 0.17], "#d0a23c", 0.01), ell([0.36, 0.95, 0.07], [0.03, 0.06, 0.06], iron, 0.01)] : [ring([0.31, 0.92, 0.07], 0.001, 0.02, iron), box([0.32, 0.92, 0.06], [0.022, 0.19, 0.17], "#6a4a30", 0.03), box([0.345, 0.92, 0.06], [0.012, 0.06, 0.055], iron, 0.02)])] },
  ];
  const ribs: Prim[] = [0, 1, 2, 3].map((i) => ring([0, 1.13 + i * 0.075, 0.015], 0.128 + (i === 2 ? 0.018 : i === 3 ? 0.004 : i * 0.014), 0.023, b, 0.006, { sz: 0.8 } as Partial<Prim>));
  const skull: Prim[] = [
    ell([0, 1.62, 0], [0.105, 0.115, 0.125], b, 0.03), box([0, 1.525, 0.05], [0.06, 0.045, 0.06], b, 0.02, undefined, 0.02), paint(ell([0.042, 1.61, 0.115], [0.034, 0.036, 0.05], dk)), paint(ell([-0.042, 1.61, 0.115], [0.034, 0.036, 0.05], dk)),
    paint(ell([0.042, 1.605, 0.125], [0.013, 0.013, 0.03], eye)), paint(ell([-0.042, 1.605, 0.125], [0.013, 0.013, 0.03], eye)), paint(ell([0, 1.56, 0.125], [0.013, 0.02, 0.03], dk)), ...[-2, -1, 0, 1, 2].map((i) => paint(ell([i * 0.02, 1.512, 0.11], [0.0045, 0.022, 0.03], dk))),
  ];
  if (king) {
    skull.push(ring([0, 1.7, 0], 0.112, 0.02, go, 0.004));
    for (let i = 0; i < 8; i++) skull.push(cone([sin((i * PI) / 4) * 0.115, 1.71, Math.cos((i * PI) / 4) * 0.115], [sin((i * PI) / 4) * 0.13, 1.82 + (i % 2 ? 0 : 0.03), Math.cos((i * PI) / 4) * 0.13], 0.022, 0.004, go, 0.004));
  } else if (rem) skull.push(ell([0, 1.685, -0.012], [0.116, 0.075, 0.136], rag, 0.01), ring([0, 1.655, -0.01], 0.114, 0.02, rag, 0.005), cone([0.03, 1.65, -0.13], [0.08, 1.5, -0.22], 0.03, 0.012, rag, 0.01));
  else if (arq) skull.push(ell([0, 1.665, -0.035], [0.135, 0.125, 0.14], rag, 0.02), ring([0, 1.62, 0.055], 0.105, 0.024, rag, 0.01, { sz: 0.7 } as Partial<Prim>), cone([0, 1.72, -0.1], [0, 1.6, -0.24], 0.07, 0.02, rag, 0.03));
  else skull.push(...(sol ? [-3, -2, -1, 0, 1, 2, 3].map((i) => cone([0, 1.74, i * 0.032], [0, 1.88 - Math.abs(i) * 0.012, i * 0.055 - 0.02], 0.03, 0.016, "#a82a34", 0.01)) : []), ell([0, 1.67, -0.01], [0.122, 0.09, 0.142], iron, 0.004), ring([0, 1.65, -0.01], 0.124, 0.014, bd, 0.004));
  return {
    voxel: 0.0135, blend: 0.04, top: 1.95, scale: king ? 1.5 : 1.13, lean: LEAN, stride: 1.35, big: [[2, king ? 1.42 : 1.5], [4, 1.12], [6, 1.12]], tex: (h) => (h === st0 || h === iron || h === go ? 7 : h === rag ? 5 : h === "#4a3020" || h === "#6a4a30" ? 6 : 0),
    bones: [
      { at: [0, 0.94, 0], parent: -1, prims: [ell([0.05, 0.93, 0], [0.085, 0.06, 0.06], b, 0.02), ell([-0.05, 0.93, 0], [0.085, 0.06, 0.06], b, 0.02), box([0, 0.94, 0], [0.13, 0.025, 0.085], "#4a3020", 0.02)], sheet: { pts: [[0.12, 0.95, 0.09], [-0.12, 0.95, 0.09], [-0.15, 0.62, 0.13], [-0.05, 0.54, 0.13], [0.02, 0.62, 0.13], [0.09, 0.5, 0.13], [0.15, 0.62, 0.13]], color: rag, back: "#3a2a26" } },
      { at: [0, 1.02, 0], parent: 0, prims: [cone([0, 0.96, -0.03], [0, 1.47, -0.02], 0.05, 0.042, b, 0.01), ...ribs, cone([0.03, 1.42, 0.02], [0.2, 1.43, 0], 0.022, 0.02, b, 0.01), cone([-0.03, 1.42, 0.02], [-0.2, 1.43, 0], 0.022, 0.02, b, 0.01), box([0, 1.27, 0.105], [0.018, 0.1, 0.012], b, 0.01)], sheet: king ? { pts: [[0.24, 1.46, -0.07], [-0.24, 1.46, -0.07], [-0.36, 0.25, -0.24], [-0.18, 0.14, -0.26], [0, 0.24, -0.26], [0.18, 0.12, -0.26], [0.36, 0.25, -0.24]], color: rag, back: "#8a2a38" } : undefined },
      { at: [0, 1.5, 0], parent: 1, prims: skull },
      ...arm(1, 3), ...arm(-1, 5), ...leg(1, 7), ...leg(-1, 9),
    ],
    anim({ t, phase, run, st, k, B, root }) {
      const s = sin(phase), dead = st === "dead";
      E(B[7], -s * 0.55 * run), E(B[8], max(0, Math.cos(phase)) * 0.9 * run), E(B[9], s * 0.55 * run), E(B[10], max(0, -Math.cos(phase)) * 0.9 * run);
      E(B[1], 0.06 + run * 0.12 + sin(t * 1.8) * 0.02, sin(phase) * 0.12 * run);
      E(B[2], sin(t * 1.3) * 0.05, sin(t * 0.8) * 0.18);
      E(B[3], s * 0.35 * run - 0.5, 0, 0.12), E(B[4], -0.75); // escudo (ou mão livre) à frente
      E(B[5], -s * 0.25 * run - 0.25, 0, -0.1), E(B[6], -0.55);
      if (st === "windup") E(B[5], -0.25 - 2.35 * k, 0, -0.3), E(B[6], -0.55 - 0.5 * k), E(B[1], 0.05 - 0.2 * k, -0.45 * k);
      else if (st === "strike") E(B[5], -2.6 + 2.7 * k, 0, -0.2), E(B[6], -1.05 + 0.95 * k), E(B[1], -0.15 + 0.5 * k, -0.45 + 0.95 * k);
      else if (st === "hit") E(B[1], -0.35 * (1 - k)), E(B[2], -0.4 * (1 - k));
      root.position.set(0, dead ? -0.78 * k : Math.abs(sin(phase)) * 0.03 * run, st === "strike" ? 0.22 * sin(k * PI) : 0);
      root.rotation.set(dead ? -1.35 * k : 0, 0, dead ? 0.2 * k : 0);
      if (dead) E(B[2], 0.7 * k, 0.8 * k), E(B[7], -0.7 * k), E(B[9], -0.3 * k);
    },
  };
}

// o que faz o osso parecer osso: junta com dois côndilos, vértebras, mão e pé com dedos, trinca e sujeira
function detalhaOssos(d: Def, king: boolean): Def {
  const b = king ? "#dcc99a" : "#e9dcbc", b1 = mistura(b, "#6a5638", 0.28), sj = mistura(b, "#4a3a24", 0.5), B = d.bones, two = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
  B[1].prims.push(
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [ell([0, 1.0 + i * 0.066, -0.045], [0.05, 0.026, 0.045], i % 2 ? b1 : b, 0.008), cone([0, 1.0 + i * 0.066, -0.08], [0, 0.98 + i * 0.066, -0.125], 0.017, 0.006, b1, 0.01)]),
    box([0, 1.25, 0.115], [0.021, 0.105, 0.014], b, 0.012, [-0.06, 0, 0], 0.01), ...[0, 1, 2, 3].flatMap((i) => two((s) => [ell([0.03 * s, 1.17 + i * 0.056, 0.118 + (i === 2 ? 0.008 : 0)], [0.016, 0.011, 0.014], b1, 0.006)])),
    ...two((s) => [box([0.1 * s, 1.31, -0.1], [0.052, 0.078, 0.012], b, 0.012, [0.12, 0.25 * s, 0.22 * s], 0.012), cone([0.06 * s, 1.35, -0.125], [0.16 * s, 1.4, -0.095], 0.014, 0.012, b1, 0.01)]));
  B[0].prims.push(...two((s) => [ell([0.085 * s, 0.965, -0.02], [0.075, 0.062, 0.05], b, 0.02), paint(ell([0.075 * s, 0.955, 0.045], [0.026, 0.024, 0.03], sj))]));
  B[2].prims.push(
    ...two((s) => [cone([0.012 * s, 1.655, 0.115], [0.078 * s, 1.662, 0.085], 0.019, 0.016, b, 0.014), ell([0.07 * s, 1.568, 0.075], [0.026, 0.017, 0.03], b, 0.014), cone([0.088 * s, 1.545, 0.02], [0.078 * s, 1.5, 0.03], 0.017, 0.016, b1, 0.012)]),
    ...[-2, -1, 0, 1, 2].flatMap((i) => [box([i * 0.0185, 1.522, 0.112 - Math.abs(i) * 0.006], [0.0078, 0.0115, 0.007], i === 1 ? "#b8a070" : "#f6ecd4", 0.003, [0, 0, i * 0.05], 0.001), box([i * 0.0185, 1.497, 0.108 - Math.abs(i) * 0.006], [0.0074, 0.0095, 0.007], "#e4d4ac", 0.003, undefined, 0.001)]),
    ...[[[0.03, 1.735, 0.05], [0.06, 1.69, 0.085]], [[0.06, 1.69, 0.085], [0.052, 1.665, 0.1]], [[0.06, 1.69, 0.085], [0.085, 1.672, 0.055]]].map(([p, q]) => paint(cone(p as V3, q as V3, 0.0036, 0.0028, "#5a4630", 0))));
  // braço: dois ossos no antebraço, dedos fechados em volta do cabo
  for (const [k, s] of [[3, 1], [5, -1]] as const) {
    B[k].prims.push(...two((q) => [ell([(0.245 + 0.022 * q) * s, 1.152, 0.004], [0.024, 0.026, 0.03], b1, 0.01)]));
    B[k + 1].prims.push(cone([0.268 * s, 1.12, -0.022], [0.272 * s, 0.9, 0.028], 0.019, 0.017, b1, 0.006), ell([0.252 * s, 0.905, 0.045], [0.044, 0.02, 0.036], b1, 0.01),
      ...[0, 1, 2, 3].flatMap((i) => { const z = 0.112 - i * 0.031; return [cone([0.292 * s, 0.878, z], [0.3 * s, 0.838, z], 0.0145, 0.0135, b, 0.006), cone([0.3 * s, 0.838, z], [0.262 * s, 0.812, z], 0.0135, 0.0125, b1, 0.005), cone([0.262 * s, 0.812, z], [0.225 * s, 0.836, z], 0.0125, 0.009, b, 0.005)]; }), cone([0.222 * s, 0.884, 0.094], [0.208 * s, 0.836, 0.116], 0.015, 0.0115, b, 0.006));
  }
  for (const [k, s] of [[7, 1], [9, -1]] as const) {
    B[k].prims.push(...two((q) => [ell([(0.115 + 0.027 * q) * s, 0.515, 0.02], [0.03, 0.034, 0.042], b1, 0.012)]), ell([0.1 * s, 0.885, 0.01], [0.052, 0.052, 0.052], b1, 0.015));
    const L = B[k + 1].prims;
    if (!king) { const j = L.findIndex((p) => p.kind === "box"); if (j >= 0) L.splice(j, 1); }
    L.push(ell([0.115 * s, 0.495, 0.075], [0.034, 0.038, 0.02], b, 0.008), cone([0.152 * s, 0.45, -0.018], [0.146 * s, 0.12, -0.022], 0.0175, 0.016, b1, 0.006));
    if (!king) L.push(ell([0.12 * s, 0.075, -0.01], [0.044, 0.046, 0.05], b1, 0.012), ell([0.12 * s, 0.045, -0.055], [0.036, 0.04, 0.04], b, 0.015), ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => { const x = 0.12 * s + i * 0.027, z = 0.125 - Math.abs(i) * 0.009; return [cone([0.12 * s + i * 0.014, 0.062, 0.015], [x, 0.032, z], 0.017, 0.0145, b, 0.006), ell([x + i * 0.003, 0.026, z + 0.032], [0.0145, 0.016, 0.025], b1, 0.004)]; }));
  }
  const base = d.tex;
  return { ...d, voxel: king ? d.voxel : 0.0136, pele: [b, b1, sj], dorso: 0.14, tex: (h) => (h === b || h === b1 || h === sj ? 0 : base(h)) };
}

const DEFS: Record<string, () => Def> = {
  ...Object.fromEntries(Object.keys(FERAS).map((k) => [k, () => corpoFera(k)])),
  morcego: () => batty({ c: "#6a5470", d: "#3a2e44", l: "#b89ea8", mem: "#8a4a5c", eye: "#ffc83a", ear: 1, scale: 1.18 }),
  aranha: () => spider({ c: "#6a5448", d: "#2f2624", l: "#8f745c", mark: "#e0683a", eye: "#ffe08a", mk: "flor", scale: 1.05 }), esqueleto: () => detalhaOssos(bones(), false), "soldado-ossos": () => detalhaOssos(bones("soldado"), false), "arqueiro-ossos": () => detalhaOssos(bones("arqueiro"), false), remador: () => detalhaOssos(bones("remador"), false), ...BICHOS };

export const temBicho = (id: string) => id in DEFS;
// os golpes de arma e de corpo dos chefes ficam num arquivo só deles (chefes-golpes.ts) e entram por cima
export const defDe = (body: string): Def => { const d = articula(DEFS[body]()), n = GOLPES_NOVOS[body]; return n ? { ...d, acts: { ...d.acts, ...n } } : d; };
export function esculpeBicho(body: string, id: string): THREE.BufferGeometry {
  const def = articula(DEFS[body]());
  let groups = def.bones.map((b) => [...b.prims]);
  // raro: o corpo do parente com a marca dele
  if (id in ENFEITES) {
    const s = def.cabSolta;
    if (s) { const h = mvAll(groups[1], [-s[0], -s[1], -s[2]]), n = h.length, g = [groups[0], h]; enfeitar(id, g), (groups[1] = [...groups[1], ...mvAll(g[1].slice(n), s)]); }
    else enfeitar(id, groups);
  }
  const lisos = groups.map((g) => g.length);
  groups = espalhaPelo(def.pelo, groups);
  // braço, antebraço e o que estiver preso neles giram juntos, em volta do ombro
  const ombro = (i: number): number => { const p = def.bones[i].parent, o = p >= 0 ? ombro(p) : -1; return o >= 0 ? o : def.abre?.[i] ? i : -1; };
  const spread = def.abre && def.bones.map((_, i) => { const o = ombro(i); return o < 0 ? null : { x: def.bones[o].at[0], y: def.bones[o].at[1], ang: def.abre![o] }; });
  const familia = def.pele ? new Set(def.pele) : undefined;
  const faz = (g: Prim[][], voxel: number, vizinhos?: Prim[][]) => sculpt(g.flat(), voxel, 0.34, { groups: g, k: def.k ?? 0.012, texFn: def.tex, tie: 0.003, counter: def.dorso, familia, spread, vizinhos });
  // rosto e mãos em grão fino, cada um na sua malha; o resto no grão do corpo
  const finos = Object.entries(def.fino ?? {}).map(([i, k]) => [+i, k] as const), so = (f: (i: number) => boolean) => groups.map((g, i) => (f(i) ? g : []));
  const skin = finos.length ? mergeGeometries([faz(so((i) => !def.fino![i]), def.voxel), ...finos.map(([i, k]) => { const boca = def.juntas?.J.mand; return faz(so((j) => j === i), def.voxel * k, spread || i === boca ? undefined : so((j) => j !== i && j !== boca)); })])! : faz(groups, def.voxel);
  skinBones(skin, def.bones, def.blend, spread, def.juntas, def.juntas && def.bones.map((b) => (b.prims.length ? campo(b.prims) : () => 9)), groups.map((g, i) => g.slice(lisos[i]) as Tufo[]));
  return skin;
}
