import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BRZ, BRZD, BRZG, GOLD, IRON, LEATH, RUST, RUSTD, alongZ, blade, carved, crescent, axeHead, ext, paintGeo, taperHalf, type Geo, type V3 } from "./rig";
import { box, cone, ell, ring, type Prim } from "./sculpt";

// A segunda arma de cada classe: daikatana, maça, machados gêmeos, besta, varinha com orbe.
// Mesmo combinado das primeiras (rig.ts): o comprimento corre em +Z a partir da mão, e cada
// faixa tem desenho próprio. Faixas: 0 enferrujado · 3 bronze · 1 ferro · 2 fim de jogo.

// lâmina de um fio só: curva pra trás (o fio, em +X, fica do lado de fora da curva)
function sabre(len: number, z0: number, w: number, curve: number, lit: string, dark: string, chip?: (t: number) => number) {
  const half = taperHalf(w, 0.18, 0.1);
  const g = blade(len, z0, (t) => half(t) - (chip?.(t) ?? 0), 0.017, lit, dark, 44), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getZ(i) - z0) / len;
    p.setX(i, p.getX(i) - curve * t * t);
  }
  return g;
}
// cabo longo trançado: losangos claros aparecendo entre as fitas
function braid(z0: number, z1: number, wrap: string, skin: string, pommel: string): Prim[] {
  const p: Prim[] = [cone([0, 0, z0], [0, 0, z1], 0.028, 0.026, wrap)];
  const n = 5;
  for (let i = 0; i < n; i++) for (const s of [1, -1]) p.push(ell([0, s * 0.024, z0 + ((i + 0.5) / n) * (z1 - z0)], [0.014, 0.009, 0.018], skin, 0));
  p.push(ell([0, 0, z1 - 0.012], [0.034, 0.032, 0.024], pommel, 0.008));
  return p;
}
export function buildKatana(v: number): Geo {
  if (v === 0) {
    const chip = (t: number) => (Math.abs(t - 0.4) < 0.02 ? 0.012 : 0) + (Math.abs(t - 0.72) < 0.018 ? 0.01 : 0);
    return mergeGeometries([
      sabre(0.96, 0.1, 0.041, 0.13, "#b3aaa0", "#7d6a5c", chip),
      carved([ell([0, 0, 0.09], [0.062, 0.052, 0.013], RUSTD, 0.004), ...braid(0.08, -0.27, "#8a5a38", "#c9a888", RUSTD)], 0.01),
    ])!;
  }
  if (v === 3)
    return mergeGeometries([
      sabre(1.0, 0.11, 0.046, 0.16, "#e3a95e", "#a0662e"),
      carved([box([0, 0, 0.095], [0.062, 0.05, 0.011], BRZG, 0.014), ell([0, 0, 0.115], [0.044, 0.026, 0.022], BRZD, 0.006), ...braid(0.08, -0.29, "#8e2a26", "#f0d8a0", BRZG)], 0.0095),
    ])!;
  if (v === 1)
    return mergeGeometries([
      sabre(1.06, 0.11, 0.047, 0.18, "#f2f7fc", "#7f92a8"),
      carved([ell([0, 0, 0.095], [0.072, 0.06, 0.012], GOLD, 0.004), ell([0, 0, 0.117], [0.045, 0.026, 0.024], GOLD, 0.006), ...braid(0.08, -0.31, "#27356a", "#e8e2d0", GOLD)], 0.0095),
      carved([cone([0.02, 0.03, -0.28], [0.06, 0.05, -0.4], 0.01, 0.014, "#b03038", 0.004)], 0.008),
    ])!;
  return mergeGeometries([
    sabre(1.18, 0.12, 0.05, 0.22, "#fffaf0", "#3b4150"),
    carved([ring([0, 0, 0.1], 0.062, 0.014, GOLD, 0.006), ell([0, 0, 0.1], [0.045, 0.036, 0.016], "#3b4150", 0.006), ell([0, 0, 0.126], [0.05, 0.03, 0.028], GOLD, 0.006), ...braid(0.08, -0.34, "#7a1f28", "#f4e6c0", GOLD)], 0.0095),
  ])!;
}

export function buildMace(v: number): Geo {
  if (v === 0) {
    // bola de ferro com cravos, torta de uso
    const spikes: Prim[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, d: V3 = [Math.cos(a), Math.sin(a), i % 2 ? 0.45 : -0.35];
      spikes.push(cone([d[0] * 0.07, d[1] * 0.07, 0.52 + d[2] * 0.07], [d[0] * 0.135, d[1] * 0.135, 0.52 + d[2] * 0.13], 0.02, 0.005, "#8d8078", 0.006));
    }
    return carved([
      cone([0, 0, -0.12], [0, 0, 0.46], 0.023, 0.026, "#7a5434"), ell([0, 0, -0.13], [0.032, 0.032, 0.026], RUSTD, 0.01),
      ell([0, 0, -0.03], [0.032, 0.032, 0.02], "#c9a888", 0.004), ell([0, 0, 0.05], [0.032, 0.032, 0.02], "#c9a888", 0.004),
      ell([0, 0, 0.52], [0.09, 0.09, 0.088], RUST, 0.014), ...spikes, cone([0, 0, 0.6], [0, 0, 0.68], 0.022, 0.005, "#8d8078", 0.006),
    ], 0.0105);
  }
  if (v === 3) {
    // cabeça de bronze em gomos, como uma romã
    const p: Prim[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.push(ell([Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0.55], [0.042, 0.042, 0.088], i % 2 ? BRZ : "#dba05a", 0.004));
    }
    return carved([
      cone([0, 0, -0.12], [0, 0, 0.5], 0.023, 0.026, "#5a3a24"), cone([0, 0, 0.09], [0, 0, -0.1], 0.028, 0.028, "#8e2a26", 0.004), ell([0, 0, -0.14], [0.038, 0.038, 0.032], BRZG, 0.008),
      ell([0, 0, 0.12], [0.036, 0.036, 0.016], BRZG, 0.006), ell([0, 0, 0.45], [0.046, 0.046, 0.022], BRZG, 0.008), ...p, ell([0, 0, 0.645], [0.034, 0.034, 0.036], BRZG, 0.008),
    ], 0.0105);
  }
  // cabeça de aletas: placas de aço em volta do eixo, em ponta
  const N = v === 1 ? 6 : 8, k = v === 1 ? 1 : 1.2, z = v === 1 ? 0.56 : 0.62, steel = v === 1 ? "#cfd9e4" : "#f2ead8";
  const wing = new THREE.Shape();
  wing.moveTo(0, -0.12 * k);
  wing.lineTo(0.07 * k, -0.07 * k);
  wing.lineTo(0.128 * k, 0.012 * k);
  wing.lineTo(0.07 * k, 0.085 * k);
  wing.lineTo(0, 0.12 * k);
  const fins = Array.from({ length: N }, (_, i) => paintGeo(alongZ(ext(wing, 0.018, 0.007), 0).rotateZ((i / N) * Math.PI * 2).translate(0, 0, z), i % 2 && v !== 1 ? GOLD : steel));
  return mergeGeometries([
    ...fins,
    carved([
      cone([0, 0, -0.14], [0, 0, z + 0.04], 0.024, 0.028, v === 1 ? "#7f8fa3" : "#e4d6ae"), cone([0, 0, 0.09], [0, 0, -0.11], 0.029, 0.029, v === 1 ? "#2f3f78" : "#ece4d0", 0.004),
      ell([0, 0, -0.15], [0.042, 0.042, 0.036], GOLD, 0.008), ell([0, 0, 0.115], [0.04, 0.04, 0.018], GOLD, 0.006), ell([0, 0, z - 0.13 * k], [0.044, 0.044, 0.022], GOLD, 0.006),
      cone([0, 0, z + 0.1 * k], [0, 0, z + 0.19 * k], 0.034, 0.005, GOLD, 0.01), ...(v === 1 ? [] : [ell([0, 0, z + 0.12], [0.036, 0.036, 0.03], "#3ab8ff", 0)]),
    ], 0.0105),
  ])!;
}

export function buildTwinAxe(v: number): Geo {
  const wood = ["#8a6440", "#6b4426", "#2e2a30", "#6a4a2c"][v] ?? "#6b4426", wrap = ["#c9a888", LEATH, "#a8783a", "#8e2a26"][v] ?? LEATH, knob = [RUSTD, IRON, GOLD, BRZG][v] ?? IRON;
  const haft: Prim[] = [cone([0, 0, -0.16], [0, 0, 0.5], 0.022, 0.02, wood), ell([0, 0, -0.17], [0.031, 0.031, 0.028], knob, 0.01), ...[-0.08, 0, 0.08].map((z) => ell([0, 0, z], [0.028, 0.028, 0.018], wrap, 0.005))];
  if (v === 0) return mergeGeometries([carved([...haft, box([0, 0, 0.42], [0.032, 0.027, 0.055], RUSTD, 0.01)], 0.0105), axeHead(0.62, 1, 0.42, "#a59a90", 0.022)])!;
  if (v === 3)
    return mergeGeometries([
      ...crescent(0.62, 0.42, "#b87a3e", "#e6b874", 0.14),
      carved([...haft, ell([0, 0, 0.42], [0.038, 0.036, 0.07], BRZD, 0.012), cone([-0.02, 0, 0.42], [-0.11, 0, 0.45], 0.024, 0.004, "#dba05a", 0.01)], 0.0105),
    ])!;
  if (v === 1)
    return mergeGeometries([
      ...crescent(0.7, 0.43, "#8493a6", "#d3dde8"),
      carved([...haft, ell([0, 0, 0.43], [0.042, 0.038, 0.075], "#6f7e92", 0.014), ell([-0.045, 0, 0.43], [0.04, 0.022, 0.03], "#6f7e92", 0.012), cone([0, 0, 0.49], [0, 0, 0.58], 0.026, 0.004, "#c3ced9", 0.01)], 0.0105),
    ])!;
  return mergeGeometries([
    ...crescent(0.86, 0.45, "#3e4452", "#5ae0ff", 0.1),
    carved([...haft, ell([0, 0, 0.45], [0.05, 0.044, 0.09], "#2a2a32", 0.016), ell([0, 0, 0.45], [0.022, 0.05, 0.026], "#5ae0ff", 0), cone([-0.03, 0, 0.45], [-0.17, 0, 0.5], 0.032, 0.004, "#3a3f4a", 0.012)], 0.0105),
  ])!;
}

// besta: coronha em +Z (o virote sai pela frente), arco deitado em X, em cima é +Y
export function buildCrossbow(v: number): Geo {
  const w = [0.31, 0.38, 0.44, 0.35][v] ?? 0.36, zf = 0.38, sweep = [0.1, 0.13, 0.17, 0.12][v] ?? 0.12, nut = 0.08;
  const wood = ["#94663c", "#6b4022", "#e2c48a", "#8a4a26"][v]!, dark = ["#6a4a2a", "#4a2d18", "#8a6a3a", "#5a2f18"][v]!, metal = [RUSTD, "#8493a6", GOLD, BRZG][v]!, limb = ["#8a6440", "#c3ced9", "#f2ead8", "#d59a52"][v]!;
  const limbAt = (u: number): V3 => [u * w, 0.022, zf - sweep * Math.pow(Math.abs(u), 1.6) + (v ? 0.05 * Math.pow(Math.abs(u), 6) : 0)];
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => new THREE.Vector3(...limbAt(i / 8 - 1))));
  const tube = new THREE.TubeGeometry(curve, 32, v === 0 ? 0.017 : 0.02, 6, false);
  const line = (a: V3, b: V3) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), c = new THREE.CylinderGeometry(0.0055, 0.0055, d.length(), 5);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return paintGeo(c, "#f4ecd8");
  };
  const tipR = limbAt(1), tipL = limbAt(-1), hold: V3 = [0, 0.032, nut];
  const p: Prim[] = [
    box([0, 0, 0.13], [0.028, 0.026, 0.27], wood, 0.012), // trilho
    cone([0, -0.012, -0.12], [0, -0.05, -0.32], 0.03, 0.046, wood, 0.02), // coronha
    ell([0, -0.052, -0.34], [0.03, 0.052, 0.024], dark, 0.012),
    box([0, -0.05, 0.02], [0.009, 0.012, 0.05], metal, 0.006), // gatilho
    ell([0, 0.028, nut], [0.022, 0.018, 0.024], metal, 0.006),
    box([0, 0.012, zf - 0.02], [0.04, 0.036, 0.034], metal, 0.012),
    ring([0, 0, zf + 0.06], 0.036, 0.009, metal, 0.006), // estribo
    cone([0, 0.036, nut + 0.01], [0, 0.036, zf + 0.02], 0.009, 0.009, "#c79a5e", 0), // virote no trilho
    cone([0, 0.036, zf + 0.02], [0, 0.036, zf + 0.1], 0.02, 0.003, "#e6eef6", 0),
    ell([tipR[0], tipR[1], tipR[2]], [0.024, 0.024, 0.026], metal, 0.006), ell([tipL[0], tipL[1], tipL[2]], [0.024, 0.024, 0.026], metal, 0.006),
  ];
  if (v === 3 || v === 1) p.push(box([0, 0.002, 0.18], [0.031, 0.029, 0.012], metal, 0.004), box([0, 0.002, -0.06], [0.031, 0.029, 0.012], metal, 0.004));
  if (v === 1) p.push(ell([0, 0.05, zf - 0.02], [0.016, 0.014, 0.018], "#3fa8ff", 0));
  if (v === 2) for (const s of [1, -1]) p.push(cone([s * 0.04, 0.02, zf], [s * 0.13, 0.05, zf + 0.13], 0.02, 0.004, GOLD, 0.012));
  return mergeGeometries([paintGeo(tube, limb), line(tipR, hold), line(tipL, hold), carved(p, 0.0092)])!;
}

export function buildWand(v: number): Geo {
  if (v === 0)
    return carved([
      cone([0, 0, -0.1], [0.012, 0, 0.12], 0.02, 0.018, "#7a5434", 0.02), cone([0.012, 0, 0.12], [-0.008, 0, 0.3], 0.018, 0.015, "#7a5434", 0.02), cone([-0.008, 0, 0.3], [0.02, 0, 0.42], 0.015, 0.006, "#7a5434", 0.01),
      cone([0, 0, 0.24], [-0.05, 0.01, 0.32], 0.01, 0.004, "#7a5434", 0.01), ell([-0.052, 0.012, 0.335], [0.018, 0.01, 0.024], "#5aa84a", 0.004), ell([0, 0, -0.11], [0.026, 0.026, 0.022], "#5e3f26", 0.01),
      ell([0, 0, 0.02], [0.027, 0.027, 0.03], "#c9a888", 0.004),
    ], 0.0085);
  const wood = ["", "#5d3b20", "#2e2440", "#5a3a24"][v]!, metal = v === 3 ? BRZG : GOLD, gem = v === 3 ? "#ffab3a" : v === 1 ? "#5fd0ff" : "#c070ff", z = v === 2 ? 0.44 : 0.4;
  const claws: Prim[] = Array.from({ length: v === 3 ? 2 : 3 }, (_, i) => {
    const a = (i / (v === 3 ? 2 : 3)) * Math.PI * 2;
    return cone([Math.cos(a) * 0.016, Math.sin(a) * 0.016, z - 0.05], [Math.cos(a) * 0.044, Math.sin(a) * 0.044, z + 0.035], 0.013, 0.006, metal, 0.01);
  });
  return mergeGeometries([
    carved([
      cone([0, 0, -0.11], [0, 0, z - 0.05], 0.022, 0.015, wood), ell([0, 0, -0.12], [0.03, 0.03, 0.028], metal, 0.008), ell([0, 0, 0.07], [0.028, 0.028, 0.013], metal, 0.005), ell([0, 0, z - 0.06], [0.026, 0.026, 0.018], metal, 0.006), ...claws,
    ], 0.0082),
    carved([ell([0, 0, z + 0.005], [0.034, 0.034, 0.05], gem, 0)], 0.008),
  ])!;
}
// o orbe da varinha: esfera com brilho e, nas faixas melhores, aros em volta
export function buildOrb(v: number): Geo {
  const [core, lit, metal] = ([["#7fae8c", "#d8f0dc", "#7a5434"], ["#3f9ae8", "#e2f6ff", GOLD], ["#9a4ae8", "#f0d8ff", GOLD], ["#e88a2a", "#ffe8b0", BRZG]] as const)[v]!;
  const r = v === 0 ? 0.082 : v === 2 ? 0.108 : 0.094, out = [paintGeo(new THREE.SphereGeometry(r, 22, 16), core), paintGeo(new THREE.SphereGeometry(r * 0.32, 10, 8).scale(1, 1.25, 0.6).translate(-r * 0.42, r * 0.5, r * 0.66), lit)];
  const hoop = (tilt: number, k: number) => paintGeo(new THREE.TorusGeometry(r * k, v === 0 ? 0.008 : 0.0105, 7, 30).rotateX(Math.PI / 2 + tilt), metal);
  out.push(hoop(0.35, 1.22));
  if (v !== 0) out.push(hoop(-0.75, 1.36));
  if (v === 2) out.push(hoop(1.5, 1.5));
  return mergeGeometries(out)!;
}

// armas que só inimigo usa (variante 10 em diante): 10 picareta · 11 lança · 12 pá · 13 martelo · 14 porrete ·
// 15 bengala com lampião · 16 arpão · 17 adaga · 18 garrucha · 19 bomba · 20 cimitarra · 21 rede · 22 mão vazia · 23 frasco · 24 alabarda
export function buildFoe(v: number): Geo {
  const W = "#7a5434", S = "#a8b2be", D = "#5a626e", pole = (a: number, b: number, c = W, r = 0.021) => cone([0, 0, a], [0, 0, b], r, r, c, 0.004);
  const p: Prim[] =
    v === 10 ? [pole(-0.35, 0.82), ell([0, 0, 0.8], [0.045, 0.036, 0.05], D, 0.01), ...[1, -1].map((s) => cone([0, 0, 0.82], [0.32 * s, 0, 0.7], 0.036, 0.006, S, 0.014))]
    : v === 11 ? [pole(-0.75, 0.85), cone([0, 0, 0.85], [0, 0, 0.98], 0.022, 0.05, S, 0.006, { sz: 1 }), cone([0, 0, 0.98], [0, 0, 1.24], 0.05, 0.004, S, 0.006), ring([0, 0, 0.84], 0.001, 0.034, "#c8a04a"), cone([0.02, 0, 0.82], [0.09, 0.02, 0.66], 0.022, 0.012, "#c03a3a", 0.01), cone([-0.02, 0, 0.82], [-0.08, 0.02, 0.68], 0.022, 0.012, "#c03a3a", 0.01)]
    : v === 12 ? [pole(-0.5, 0.68), box([0, 0, 0.86], [0.1, 0.012, 0.15], S, 0.02), cone([0, 0, 0.98], [0, 0, 1.06], 0.07, 0.02, S, 0.01, { sz: 1 }), box([0, 0, -0.52], [0.08, 0.018, 0.02], W, 0.012)]
    : v === 13 ? [pole(-0.18, 0.5), box([0, 0, 0.55], [0.17, 0.075, 0.085], D, 0.018), box([0.17, 0, 0.55], [0.024, 0.09, 0.1], S, 0.012), box([-0.17, 0, 0.55], [0.024, 0.09, 0.1], S, 0.012)]
    : v === 14 ? [cone([0, 0, -0.14], [0.02, 0, 0.6], 0.024, 0.062, "#8a6440", 0.004), ell([0.03, 0.02, 0.42], [0.05, 0.05, 0.05], "#6a4a2c", 0.02), ell([-0.02, -0.02, 0.56], [0.05, 0.05, 0.05], "#6a4a2c", 0.02)]
    : v === 15 ? [pole(-0.6, 0.66), cone([0, 0, 0.66], [0.13, 0, 0.74], 0.018, 0.014, D, 0.006), ell([0.15, 0, 0.62], [0.055, 0.055, 0.075], "#ffd86a", 0.004), ell([0.15, 0, 0.7], [0.066, 0.066, 0.018], D, 0.003), ell([0.15, 0, 0.545], [0.062, 0.062, 0.016], D, 0.003)]
    : v === 16 ? [pole(-0.7, 0.86, "#5a4a3c"), cone([0, 0, 0.86], [0, 0, 1.16], 0.03, 0.004, "#e8f4fa", 0.006), ...[1, -1].map((s) => cone([0, 0, 1.06], [0.08 * s, 0, 0.92], 0.018, 0.003, "#e8f4fa", 0.006)), ...[0, 1, 2].map((i) => ring([0, 0, 0.6 + i * 0.05], 0.001, 0.03, "#d8c8a0"))]
    : v === 17 ? [cone([0, 0, -0.08], [0, 0, 0.07], 0.022, 0.022, "#3a2a24", 0.003), box([0, 0, 0.085], [0.06, 0.016, 0.014], "#c8a04a", 0.008), box([0, 0, 0.22], [0.026, 0.009, 0.13], S, 0.006), cone([0, 0, 0.34], [0, 0, 0.44], 0.025, 0.003, S, 0.006)]
    : v === 18 ? [cone([0, 0, 0.0], [0, -0.07, -0.13], 0.034, 0.044, W, 0.012), cone([0, 0.02, -0.02], [0, 0.03, 0.44], 0.03, 0.032, D, 0.006), ell([0, 0.03, 0.46], [0.05, 0.05, 0.026], "#c8a04a", 0.004), box([0, 0.0, 0.12], [0.028, 0.024, 0.14], W, 0.01), ell([0, 0.07, 0.0], [0.016, 0.03, 0.022], "#c8a04a", 0.004)]
    : v === 19 ? [ell([0, 0, 0.12], [0.13, 0.13, 0.13], "#2a2c34", 0.004), cone([0, 0, 0.23], [0, 0, 0.29], 0.036, 0.034, D, 0.004), cone([0, 0, 0.29], [0.04, 0.02, 0.38], 0.012, 0.01, "#d8c8a0", 0.004), ell([0.045, 0.024, 0.4], [0.034, 0.034, 0.034], "#ff9a2a", 0.004)]
    : v === 21 ? [pole(-0.55, 0.5), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI, b = ((i + 1) / 10) * 2 * Math.PI; return cone([Math.sin(a) * 0.19, 0, 0.7 + Math.cos(a) * 0.19], [Math.sin(b) * 0.19, 0, 0.7 + Math.cos(b) * 0.19], 0.016, 0.016, W, 0.004); }), ...[-1, 0, 1].flatMap((i) => [cone([i * 0.08, -0.03, 0.54], [i * 0.08, -0.03, 0.86], 0.007, 0.007, "#e8dcc0", 0.002), cone([-0.16, -0.03, 0.7 + i * 0.08], [0.16, -0.03, 0.7 + i * 0.08], 0.007, 0.007, "#e8dcc0", 0.002)])]
    : v === 23 ? [ell([0, 0, 0.14], [0.085, 0.085, 0.09], "#5ae08a", 0.006), cone([0, 0, 0.2], [0, 0, 0.3], 0.032, 0.03, "#d8f4f0", 0.012), ell([0, 0, 0.31], [0.034, 0.034, 0.026], "#a8784a", 0.003)]
    : v === 25 ? [pole(-0.75, 0.72, "#8a6a44", 0.02), ring([0, 0, 0.72], 0.022, 0.01, D, 0.002), cone([-0.1, 0, 0.8], [0.1, 0, 0.8], 0.016, 0.016, D, 0.006), ...[-0.1, 0, 0.1].map((x) => cone([x, 0, 0.8], [x * 1.12, 0.03, 1.14], 0.013, 0.003, S, 0.004)), cone([0, 0, 0.7], [0, 0, 0.82], 0.018, 0.016, D, 0.006)]
    : v === 24 ? [pole(-0.7, 0.92, "#4a2f24", 0.023), cone([0, 0, 0.92], [0, 0, 1.24], 0.036, 0.003, "#e0e6ee", 0.006), ell([0.13, 0, 0.8], [0.12, 0.014, 0.16], "#e0e6ee", 0.01), cone([-0.02, 0, 0.8], [-0.2, 0, 0.74], 0.034, 0.004, "#e0e6ee", 0.008), ell([0, 0, 0.7], [0.045, 0.045, 0.04], "#e0b24a", 0.004), cone([0, 0, 0.68], [0.05, 0.02, 0.5], 0.03, 0.012, "#a02f3a", 0.01)]
    : [ell([0, 0, 0], [0.004, 0.004, 0.004], W, 0)];
  // concha de fundição: cabo comprido, cuia de ferro e o chumbo claro dentro
  if (v === 26) return carved([pole(-0.6, 0.78, "#5a4030", 0.021), cone([0, 0, 0.74], [0, 0, 0.86], 0.02, 0.016, "#5a626e", 0.006), ell([0, 0, 0.98], [0.13, 0.085, 0.13], "#4a4e58", 0.01), ell([0, 0.05, 0.98], [0.108, 0.05, 0.108], "#ff9a3a", 0.004), ell([0, 0.075, 0.98], [0.07, 0.03, 0.07], "#ffe6b0", 0.002), ...[0.3, 0.5].map((z) => ring([0, 0, z], 0.022, 0.01, "#8a6a34", 0.002))], 0.0095);
  // maça de guarda: cabeça de ferro com pontas, corrente e o grilhão pendurado
  if (v === 28) return carved([cone([0, 0, -0.16], [0, 0, 0.46], 0.022, 0.025, "#4a3024", 0.004), ...[-0.08, 0, 0.08].map((z) => ell([0, 0, z], [0.03, 0.03, 0.012], "#2a1e18", 0.003)), ell([0, 0, 0.56], [0.095, 0.095, 0.11], "#5a5e68", 0.012), ...Array.from({ length: 12 }, (_, i) => { const a = i * 1.05, z = 0.5 + Math.floor(i / 6) * 0.11, b = a + Math.floor(i / 6) * 0.5; return cone([Math.sin(b) * 0.08, Math.cos(b) * 0.08, z], [Math.sin(b) * 0.155, Math.cos(b) * 0.155, z + 0.01], 0.024, 0.003, "#aab0ba", 0.004); }), cone([0, 0, 0.64], [0, 0, 0.75], 0.028, 0.003, "#aab0ba", 0.006), ell([0, 0, -0.18], [0.034, 0.034, 0.03], "#b5652e", 0.004), ...[0, 1, 2, 3].map((i) => ring([0, -0.03 - i * 0.045, -0.2], 0.018, 0.007, "#aab0ba", 0.001))], 0.0095);
  // serrote de tora: a folha larga de aço, dente grande e um cabo só
  if (v === 900) return carved([cone([0, 0, -0.16], [0, 0, 0.1], 0.026, 0.028, "#8a6440", 0.004), ell([0, 0, -0.18], [0.036, 0.036, 0.03], "#6a4a2c", 0.006), box([0.05, 0, 0.62], [0.085, 0.009, 0.54], "#aeb9c6", 0.004, undefined, 0.002), box([-0.03, 0, 0.62], [0.012, 0.013, 0.54], "#e6edf5", 0.003, undefined, 0.001), ...Array.from({ length: 11 }, (_, i) => cone([0.125, 0, 0.13 + i * 0.098], [0.185, 0, 0.16 + i * 0.098], 0.05, 0.004, i % 2 ? "#aeb9c6" : "#8b97a8", 0.001, { fac: 4, reto: true, sz: 0.3 } as Partial<Prim>)), ...[0.16, 0.24].map((z) => ell([0.03, 0, z], [0.018, 0.02, 0.018], "#c8a04a", 0.002))], 0.0088);
  // pé de cabra: barra sextavada, unha virada numa ponta e espátula na outra
  if (v === 29) return carved([cone([0, 0, -0.2], [0, 0, 0.62], 0.024, 0.024, "#3e424c", 0.002), cone([0, 0, 0.6], [0.03, 0, 0.72], 0.025, 0.027, "#3e424c", 0.012), cone([0.03, 0, 0.72], [0.13, 0, 0.75], 0.027, 0.024, "#3e424c", 0.012), ...[-1, 1].map((s) => cone([0.12, 0.012 * s, 0.75], [0.22, 0.03 * s, 0.68], 0.02, 0.005, "#aab0ba", 0.008)), cone([0, 0, -0.18], [0.02, 0, -0.32], 0.024, 0.012, "#aab0ba", 0.01), ...[-0.08, 0, 0.08].map((z) => ell([0, 0, z], [0.031, 0.031, 0.028], "#a83226", 0.004))], 0.009);
  // espada de túmulo: talhada na mesma pedra da estátua
  if (v === 27) return carved([box([0, 0, 0.66], [0.062, 0.03, 0.54], "#a8a49a", 0.02, undefined, 0.006), cone([0, 0, 1.18], [0, 0, 1.32], 0.06, 0.012, "#a8a49a", 0.012), box([0, 0, 0.12], [0.2, 0.036, 0.034], "#8e8a80", 0.012), cone([0, 0, -0.24], [0, 0, 0.12], 0.028, 0.03, "#7e7a72", 0.004), ell([0, 0, -0.27], [0.05, 0.05, 0.05], "#d4d0c4", 0.006)], 0.012);
  if (v === 20) return mergeGeometries([sabre(0.72, 0.1, 0.05, 0.16, "#e8eef4", "#8f9cae"), carved([ell([0, 0, 0.08], [0.066, 0.05, 0.016], "#c8a04a", 0.004), cone([0, 0, 0.07], [0.0, 0, -0.1], 0.024, 0.026, "#6a2f2a", 0.004), ell([0.02, 0, -0.12], [0.034, 0.03, 0.03], "#c8a04a", 0.008)], 0.009)])!;
  return carved(p, 0.0095);
}
