import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import { animeMaterial } from "./materials";
import { skinBones } from "./monster";
import { BICHOS } from "./bichos";
import { ENFEITES, enfeitar } from "./bichos/enfeites";
import { E, type Act, type Bone, type Def, type V3 } from "./bichos/base";
import { box, cone, ell, paint, ring, sculpt, type Prim } from "./sculpt";
import { CorpoHeroi, preparaCorpo, temFigurino } from "./corpo-heroi";
import { LEAN, LEAN_BEAST, turnTo } from "./stance";

// Bichos que não são quadrúpedes (morcego, aranha, esqueletos): uma lista de ossos, cada um com as
// suas formas, esculpida numa pele só — e a animação de cada espécie numa função curta.
// Quadrúpedes (lobo, javali, urso, ratazana) ficam em monster.ts.

const { sin, max, PI } = Math;

// --------------------------------------------------------------- morcego
function bat(): Def {
  const f = "#7c6480", fd = "#483a52", fl = "#cdb6bd", mem = "#a0586a", pk = "#e39aa4", dk = "#1c1420";
  const wing = (s: number): Bone[] => [
    { at: [0.1 * s, 1.03, 0.0], parent: 0, prims: [cone([0.1 * s, 1.03, 0], [0.48 * s, 1.16, 0.06], 0.045, 0.028, fd, 0.02), cone([0.47 * s, 1.16, 0.06], [0.5 * s, 1.26, 0.09], 0.02, 0.004, "#efe6d2", 0.006)], sheet: { pts: [[0.08 * s, 1.03, 0.04], [0.48 * s, 1.16, 0.06], [0.44 * s, 1.0, -0.34], [0.27 * s, 0.98, -0.24], [0.1 * s, 0.9, -0.24]], color: mem, back: "#7a3f52" } },
    { at: [0.48 * s, 1.16, 0.06], parent: s > 0 ? 2 : 4, prims: [cone([0.48 * s, 1.16, 0.06], [0.98 * s, 1.05, -0.16], 0.026, 0.01, fd, 0.012), cone([0.48 * s, 1.16, 0.06], [0.72 * s, 1.02, -0.38], 0.019, 0.009, fd, 0.012)], sheet: { pts: [[0.48 * s, 1.16, 0.06], [0.98 * s, 1.05, -0.16], [0.82 * s, 1.03, -0.22], [0.72 * s, 1.02, -0.38], [0.58 * s, 1.02, -0.28], [0.44 * s, 1.0, -0.34]], color: mem, back: "#7a3f52" } },
  ];
  return {
    voxel: 0.017, blend: 0.05, top: 1.6, scale: 1.15, lean: 0.34, stride: 1.4, tex: (h) => (h === fd ? 12 : 0),
    bones: [
      { at: [0, 1.0, 0], parent: -1, prims: [ell([0, 1.0, -0.04], [0.16, 0.16, 0.19], f, 0.05), paint(ell([0, 0.93, 0.08], [0.12, 0.11, 0.12], fl)), ...[1, -1].map((s) => cone([0.07 * s, 0.88, -0.1], [0.08 * s, 0.76, -0.12], 0.03, 0.014, fd, 0.01)), ...[-1, 0, 1].map((i) => cone([i * 0.06, 1.1, 0.08], [i * 0.13, 1.17, -0.04], 0.05, 0.008, fd, 0.03))] },
      { at: [0, 1.1, 0.12], parent: 0, prims: [
        ell([0, 1.13, 0.2], [0.155, 0.135, 0.135], f, 0.04), ell([0, 1.075, 0.31], [0.07, 0.05, 0.05], fl, 0.02), ell([0, 1.1, 0.355], [0.03, 0.026, 0.018], pk, 0.006),
        ...[1, -1].flatMap((s) => [
          cone([0.09 * s, 1.21, 0.17], [0.2 * s, 1.47, 0.12], 0.085, 0.012, fd, 0.02), paint(ell([0.142 * s, 1.32, 0.21], [0.045, 0.1, 0.05], pk)),
          ell([0.068 * s, 1.155, 0.31], [0.042, 0.044, 0.03], "#ffcf3f", 0.004), ell([0.062 * s, 1.15, 0.334], [0.017, 0.026, 0.014], dk, 0.003), cone([0.02 * s, 1.185, 0.335], [0.12 * s, 1.23, 0.28], 0.02, 0.014, fd, 0.01),
          cone([0.026 * s, 1.045, 0.335], [0.027 * s, 0.985, 0.338], 0.014, 0.002, "#fbf7ec", 0.003),
        ]),
      ] },
      ...wing(1),
      ...wing(-1),
    ],
    anim({ t, run, st, k, B, root }) {
      const beat = t * (st === "chase" ? 17 : 12), dead = st === "dead";
      const w = dead ? -0.9 : sin(beat) * 0.75 + 0.1;
      E(B[2], 0, 0, w);
      E(B[4], 0, 0, -w);
      E(B[3], 0, 0, dead ? -0.8 : sin(beat - 0.9) * 0.55);
      E(B[5], 0, 0, dead ? 0.8 : -sin(beat - 0.9) * 0.55);
      E(B[1], st === "windup" ? -0.4 * k : st === "strike" ? 0.5 : sin(t * 2) * 0.1);
      root.position.y = dead ? -0.86 * k : -sin(beat) * 0.05 + sin(t * 2.3) * 0.08 + (st === "windup" ? 0.22 * k : st === "strike" ? -0.3 * sin(k * PI) : 0);
      root.position.z = st === "strike" ? 0.4 * sin(k * PI) : 0;
      root.rotation.set(run * 0.25 + (st === "strike" ? 0.4 : 0), 0, dead ? 0.5 * k : 0);
    },
  };
}

// --------------------------------------------------------------- aranha
function spider(boss = false): Def {
  const c = boss ? "#7a3348" : "#6f5a50", cd = boss ? "#3d1a2a" : "#3b302e", mark = boss ? "#ffb83a" : "#f0703a", l = boss ? "#a5525c" : "#a08468", dk = "#170f12";
  const bones: Bone[] = [
    { at: [0, 0.4, 0.06], parent: -1, prims: [
      ell([0, 0.43, 0.11], [0.23, 0.17, 0.22], c, 0.05), paint(ell([0, 0.6, 0.1], [0.12, 0.06, 0.2], cd)),
      ...[1, -1].flatMap((s) => [
        ell([0.082 * s, 0.545, 0.27], [0.062, 0.066, 0.05], "#ffe08a", 0.004), ell([0.074 * s, 0.56, 0.308], [0.026, 0.036, 0.022], dk, 0.003),
        ell([0.175 * s, 0.55, 0.2], [0.026, 0.026, 0.022], mark, 0.004), ell([0.04 * s, 0.625, 0.2], [0.022, 0.022, 0.02], mark, 0.004),
        cone([0.028 * s, 0.6, 0.3], [0.15 * s, 0.655, 0.22], 0.022, 0.016, cd, 0.01),
        cone([0.07 * s, 0.38, 0.3], [0.075 * s, 0.28, 0.4], 0.055, 0.035, l, 0.02), cone([0.075 * s, 0.28, 0.4], [0.045 * s, 0.17, 0.4], 0.03, 0.004, "#fbf3df", 0.006),
      ]),
    ] },
    { at: [0, 0.45, -0.1], parent: 0, prims: [
      ell([0, 0.55, -0.38], [0.33, 0.3, 0.36], c, 0.07), paint(ell([0, 0.86, -0.3], [0.075, 0.09, 0.15], mark)), paint(ell([0, 0.84, -0.52], [0.05, 0.09, 0.09], mark)),
      ...[1, -1].flatMap((s) => [paint(ell([0.13 * s, 0.82, -0.36], [0.07, 0.09, 0.055], mark)), paint(ell([0.11 * s, 0.78, -0.55], [0.055, 0.09, 0.05], mark)), cone([0.2 * s, 0.7, -0.5], [0.3 * s, 0.82, -0.62], 0.05, 0.008, cd, 0.03)]),
      cone([0, 0.46, -0.68], [0, 0.44, -0.8], 0.06, 0.02, cd, 0.03),
    ] },
  ];
  const ang = [0.95, 0.3, -0.3, -0.95];
  for (const s of [1, -1])
    for (const a of ang) {
      const d: V3 = [Math.cos(a) * s, 0, sin(a)], hip: V3 = [d[0] * 0.15, 0.4, 0.1 + d[2] * 0.14], knee: V3 = [d[0] * 0.5, 0.76, 0.1 + d[2] * 0.52], foot: V3 = [d[0] * 0.86, 0.02, 0.1 + d[2] * 0.95];
      const p = bones.length;
      bones.push({ at: hip, parent: 0, prims: [cone(hip, knee, 0.075, 0.052, l, 0.03)] });
      bones.push({ at: knee, parent: p, prims: [ell(knee, [0.062, 0.062, 0.062], l, 0.02), cone(knee, foot, 0.056, 0.02, cd, 0.02), paint(ell([(knee[0] * 2 + foot[0]) / 3, 0.5, (knee[2] * 2 + foot[2]) / 3], [0.075, 0.06, 0.075], l))] });
    }
  return {
    voxel: 0.019, blend: 0.05, top: boss ? 1.0 : 0.95, scale: boss ? 1.6 : 1.05, lean: LEAN_BEAST, stride: 0.8, tex: (h) => (h === cd ? 12 : 0), bones,
    anim({ t, phase, run, st, k, B, root }) {
      const dead = st === "dead";
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? 1 : -1, up = B[2 + i * 2], lo = B[3 + i * 2];
        const ph = phase * 1.6 + (((i % 4) + (s > 0 ? 0 : 1)) % 2) * PI, sw = sin(ph) * 0.34 * run, li = max(0, Math.cos(ph)) * 0.4 * run;
        if (dead) E(up, 0, 0, s * 0.75 * k), E(lo, 0, 0, -s * 1.5 * k); // pernas encolhem
        else {
          const front = i % 4 === 0 ? (st === "windup" ? k : st === "strike" ? 1 - k : 0) : 0;
          E(up, 0, -s * sw + s * front * -0.3, s * (li + front * 0.95 + sin(t * 2 + i) * 0.02));
          E(lo, 0, 0, s * front * 0.5);
        }
      }
      E(B[1], sin(t * 2.4) * 0.05 + (st === "windup" ? 0.3 * k : 0));
      root.position.set(0, dead ? -0.16 * k : sin(t * 2.4) * 0.012 + (st === "windup" ? -0.05 * k : 0), st === "strike" ? 0.38 * sin(k * PI) : st === "windup" ? -0.12 * k : 0);
      root.rotation.set(st === "windup" ? -0.22 * k : st === "strike" ? 0.12 : 0, 0, dead ? 0.35 * k : 0);
    },
  };
}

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

const DEFS: Record<string, () => Def> = { morcego: bat, aranha: () => spider(), esqueleto: () => bones(), "soldado-ossos": () => bones("soldado"), "arqueiro-ossos": () => bones("arqueiro"), remador: () => bones("remador"), ...BICHOS };
export const isCreature = (id: string) => id in DEFS;
interface Built {
  def: Def;
  skin: THREE.BufferGeometry | null; // null: veste o corpo do personagem (corpo-heroi.ts)
  sheets: { bone: number; geo: THREE.BufferGeometry }[];
}
const cache = new Map<string, Built>();
function build(body: string, id = body): Built {
  if (!(id in ENFEITES)) id = body;
  let g = cache.get(id);
  if (g) return g;
  const def = DEFS[body]();
  if (temFigurino(id)) {
    preparaCorpo(id, def);
    cache.set(id, (g = { def, skin: null, sheets: [] }));
    return g;
  }
  const groups = def.bones.map((b) => [...b.prims]);
  enfeitar(id, groups); // raro: o corpo do parente com a marca dele
  const skin = sculpt(groups.flat(), def.voxel, 0.22, { groups, k: def.k ?? 0.012, texFn: def.tex, tie: 0.003 });
  skinBones(skin, def.bones, def.blend);
  const sheets = def.bones.flatMap((b, i) => {
    return [...(b.sheet ? [b.sheet] : []), ...(b.sheets ?? [])].map(({ pts, color, back }) => {
    const pos: number[] = [], col: number[] = [], c1 = new THREE.Color(color), c2 = new THREE.Color(back);
    // leque a partir do primeiro ponto; a ponta é mais escura
    for (let k = 1; k + 1 < pts.length; k++)
      for (const j of [0, k, k + 1]) {
        pos.push(pts[j][0] - b.at[0], pts[j][1] - b.at[1], pts[j][2] - b.at[2]);
        const c = j < 2 ? c1 : c2;
        col.push(c.r, c.g, c.b);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(5), 1));
    geo.computeVertexNormals();
    return { bone: i, geo };
    });
  });
  g = { def, skin, sheets };
  cache.set(id, g);
  return g;
}

// esculpe antes, pra não travar quando o chefe aparecer
export const prebuild = (id: string, rare?: string) => void (isCreature(id) && build(id, rare));

export class CreatureView {
  group = new THREE.Group();
  private root = new THREE.Group();
  private B: THREE.Bone[] = [];
  private corpo: CorpoHeroi | null = null;
  private mat = animeMaterial({ vertexColors: true, char: true });
  private def: Def;
  private size: number;
  private t = Math.random() * 50;
  private phase = 0;
  private run = 0;
  private face: number;
  private flashT = 0;
  private op = 1;
  private g = 1;
  private sq = 1;
  private last = new THREE.Vector3();
  // pose do golpe de chefe
  private act: Act | null = null;
  private actN = 0;
  private actT = -1; // −1 armando; depois, tempo desde a pancada
  private rest: THREE.Quaternion[] = [];

  constructor(private sim: MonsterSim, scene: THREE.Scene) {
    const g = build(sim.tpl.body ?? sim.tpl.id, sim.tpl.id);
    this.def = g.def;
    const [lo, hi] = sim.tpl.levels;
    this.size = g.def.scale * (sim.tpl.body && sim.tpl.body !== sim.tpl.id ? sim.tpl.scale : 1) * (1 + ((sim.level - lo) / max(1, hi - lo)) * 0.14);
    g.def.bones.forEach((b, i) => {
      const o = new THREE.Bone(), pa = b.parent < 0 ? [0, 0, 0] : g.def.bones[b.parent].at;
      o.position.set(b.at[0] - pa[0], b.at[1] - pa[1], b.at[2] - pa[2]);
      if (b.parent >= 0) this.B[b.parent].add(o);
      this.B[i] = o;
    });
    for (const [i, k] of g.def.big ?? []) this.B[i].scale.setScalar(k);
    if (sim.tpl.tint) this.mat.color.set(sim.tpl.tint);
    this.group.add(this.root);
    if (g.skin) {
      const m = new THREE.SkinnedMesh(g.skin, this.mat);
      m.castShadow = true;
      m.frustumCulled = false;
      m.add(this.B[0]);
      this.root.add(m);
      m.updateMatrixWorld(true);
      m.bind(new THREE.Skeleton(this.B));
    } else this.corpo = new CorpoHeroi(this.root, g.def, sim.tpl.id, this.mat);
    for (const s of g.sheets) {
      const q = new THREE.Mesh(s.geo, this.mat);
      q.castShadow = true;
      this.B[s.bone].add(q);
    }
    this.group.scale.setScalar(this.size);
    this.face = sim.facing;
    this.last.set(sim.pos.x, 0, sim.pos.z);
    scene.add(this.group);
  }
  get lean() {
    return this.def.lean;
  }
  get topY() {
    return this.def.top * this.size * this.g * 0.92;
  }
  flash() {
    this.flashT = 0.1;
    this.corpo?.dor();
  }
  update(dt: number) {
    const s = this.sim, st = s.state;
    this.t += dt;
    const v = Math.hypot(s.pos.x - this.last.x, s.pos.z - this.last.z) / max(dt, 1e-4);
    this.last.set(s.pos.x, 0, s.pos.z);
    this.run += (Math.min(1, v / max(1, s.tpl.speed * 0.8)) - this.run) * Math.min(1, dt * 10);
    this.phase += dt * (Math.min(v, 6) / (this.def.stride * this.size)) * PI * 2;
    const giro = turnTo(this.face, s.facing, dt * 12);
    this.face += giro;
    const dead = st === "dead";
    const k = st === "windup" ? s.t / (s.cast ?? s.tpl.windup) : st === "strike" ? s.t / 0.22 : st === "hit" ? s.t / 0.3 : dead ? s.deadT / 0.4 : 0;
    if ((s.actN ?? 0) !== this.actN) (this.actN = s.actN ?? 0), (this.act = this.def.acts?.[s.act ?? ""] ?? null), (this.actT = s.act === "brado" ? 0 : -1), s.act && this.corpo?.grita(s.act === "brado" ? 1.4 : 0.9);
    if (dead || (st === "hit" && this.actT < 0)) this.act = null;
    const pose = { t: this.t, phase: this.phase, run: this.run, st: this.act && !dead ? "recover" : st, k: Math.min(1, max(0, k)), B: this.B, root: this.root };
    this.def.anim(pose);
    if (this.act) this.play(this.act, dt, st === "windup" ? Math.min(1, k) : -1, pose);
    else if (this.root.scale.y !== 1) this.root.scale.setScalar(1);
    this.group.position.set(s.pos.x, dead ? -max(0, s.deadT - 2) * 0.5 : 0, s.pos.z);
    this.group.rotation.set(dead ? 0 : -this.def.lean, this.face, 0);
    this.flashT = max(0, this.flashT - dt);
    if (this.flashT > 0 || !this.def.glow) this.mat.emissive.setScalar(this.flashT * 3.2);
    else this.mat.emissive.set(this.def.glow).multiplyScalar(dead ? 0.05 : 0.22 + Math.sin(this.t * 4) * 0.06);
    if (s.rage && !dead && this.flashT <= 0) this.mat.emissive.set("#ff2a10").multiplyScalar(0.16 + Math.sin(this.t * 9) * 0.08);
    // escondido, crescido e fechado na defesa
    const op = s.hide && !dead ? (st === "windup" ? 0 : 0.16) : 1;
    this.op += (op - this.op) * Math.min(1, dt * 9);
    this.g += ((s.grow ?? 1) - this.g) * Math.min(1, dt * 4);
    this.sq += ((s.shut ? 0.74 : 1) - this.sq) * Math.min(1, dt * 10);
    this.group.scale.set(this.size * this.g * (2 - this.sq), this.size * this.g * this.sq, this.size * this.g * (2 - this.sq));
    const a = (this.def.alpha ?? 1) * this.op, tr = a < 0.985;
    if (this.mat.transparent !== tr) (this.mat.transparent = tr), (this.mat.needsUpdate = true);
    this.mat.opacity = a;
    this.group.visible = !(dead && s.deadT > 3.2) && this.op > 0.03 && (this.corpo?.ready ?? true);
    if (this.corpo) {
      this.corpo.pose(dt, this.B, this.root, this.face, v, giro, dead, st !== "idle" && st !== "wander");
      if (this.corpo.rosto) this.corpo.rosto.visible = a > 0.9;
    }
  }
  private depth(i: number) {
    let d = 0;
    for (let k = this.def.bones[i]?.parent ?? -1; k > 0; k = this.def.bones[k].parent) d++;
    return d;
  }
  // mistura a pose do golpe por cima da animação de base: arma, solta com força e volta macio
  private play(a: Act, dt: number, w: number, pose: Parameters<Def["anim"]>[0]) {
    const dur = a.dur ?? 0.55, hold = (this.sim.hold ?? 0) > 0 && this.sim.act !== "brado";
    if (w < 0 || this.actT >= 0) this.actT = Math.max(0, this.actT) + (hold && this.actT > dur * 0.4 ? 0 : dt);
    const s = this.actT < 0 ? 0 : this.actT / dur, brado = this.sim.act === "brado";
    if (s >= 1) return void ((this.act = null), this.root.scale.setScalar(1));
    const ease = (x: number) => x * x * (3 - 2 * x), W = (this.actT < 0 ? ease(Math.min(1, w * 1.9)) : brado ? ease(Math.min(1, s * 6)) : 1) * (s > 0.62 ? 1 - ease((s - 0.62) / 0.38) : 1);
    const hit = s <= 0 ? 0 : 1 - (1 - Math.min(1, s / 0.26)) ** 3, end = ease(Math.min(1, Math.max(0, (s - 0.3) / 0.32)));
    const at = (v: number[] | undefined, d = 0) => (v ? v[0] + ((v[1] ?? v[0]) - v[0]) * hit + ((v[2] ?? v[1] ?? v[0]) - (v[1] ?? v[0])) * end : d);
    for (const [i, k] of Object.entries(a.b ?? {})) {
      // encadeado: tronco solta primeiro, a ponta do braço por último
      const dl = this.depth(+i) * 0.022, hit = s <= 0 ? 0 : 1 - (1 - Math.min(1, Math.max(0, s - dl) / 0.26)) ** 3, end = ease(Math.min(1, Math.max(0, (s - dl - 0.3) / 0.32)));
      const at = (v: number[]) => v[0] + ((v[1] ?? v[0]) - v[0]) * hit + ((v[2] ?? v[1] ?? v[0]) - (v[1] ?? v[0])) * end;
      const o = this.B[+i], q = (this.rest[+i] ??= new THREE.Quaternion()).copy(o.quaternion);
      E(o, at(k.map((v) => v[0])), at(k.map((v) => v[1])), at(k.map((v) => v[2])));
      o.quaternion.copy(q.slerp(o.quaternion, W));
    }
    const r = this.root, sh = this.actT < 0 && a.wob ? Math.sin(this.t * 46) * a.wob * w : 0;
    r.position.y += at(a.up) * W;
    r.position.z += at(a.fwd) * W;
    r.position.x += sh;
    r.rotation.x += at(a.tip) * W;
    r.rotation.z += at(a.roll) * W;
    r.rotation.y = a.spin ? at(a.spin) * PI * 2 * (s > 0.62 ? 1 : W) : 0;
    const sq = 1 + (at(a.sq, 1) - 1) * W;
    r.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    a.f?.(pose, this.actT < 0 ? w : 1, s);
  }
  dispose() {
    this.group.removeFromParent();
    this.mat.dispose();
  }
}
