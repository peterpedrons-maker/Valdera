import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, both, chain, cos, eyes, glowEyes, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { biped, chifre, cinta, curva, loin, type Tronco } from "./gigantes";
import { quad } from "./quad";

// Corpos das Minas de Ferrovale: os goblins que assumiram a mina (mesma gente, três ofícios) e o filhote de dragão que nasce na escória.
const PELE = "#86a84e", SOMB = "#47602c", CLARA = "#c6d08a", CO = "#5a3a26", MD = "#7a5434", FE = "#8a8a94", FED = "#4a4a54", LT = "#c8963a", LTT = "#f0cc6a", FG = "#a85e3a";
const FINO = { sz: 0.45 } as Partial<Prim>, RETO = { fac: 20, reto: true } as Partial<Prim>;

// cara de goblin: testa curta, olho grande e amarelo, nariz que chega antes dele, orelha de vela de barco e um sorriso com dente demais
export const goblin = (o: { c?: string; d?: string; l?: string; olho?: string; orelha?: number; nariz?: number; topo?: (y: number) => Prim[]; rasgo?: boolean } = {}) => (y: number): Prim[] => {
  const c = o.c ?? PELE, d = o.d ?? SOMB, l = o.l ?? CLARA, er = o.orelha ?? 1, n = o.nariz ?? 1, rosa = mistura(l, "#d87a6a", 0.55), c1 = mistura(c, l, 0.35);
  return [
    ell([0, y + 0.12, -0.01], [0.148, 0.125, 0.14], c, 0.04), ...both((s) => [ell([0.088 * s, y + 0.055, 0.07], [0.062, 0.05, 0.06], c1, 0.035)]), cone([0, y + 0.04, 0.05], [0, y - 0.065, 0.105], 0.104, 0.05, c, 0.04), ell([0, y - 0.075, 0.115], [0.044, 0.03, 0.034], c1, 0.02),
    ...both((s) => [cone([0.012 * s, y + 0.138, 0.152], [0.128 * s, y + 0.196, 0.088], 0.03, 0.02, d, 0.02)]), ...eyes(0.068, y + 0.118, 0.122, 0.043, o.olho ?? "#ffd84a", d, DK, true),
    // nariz comprido, caído na ponta, com as asas
    ...chain([[0, y + 0.098, 0.14], [0.004, y + 0.074, 0.14 + 0.095 * n], [0, y + 0.018, 0.14 + 0.14 * n]], 0.037, 0.021, c1, 0.016), ...both((s) => [ell([0.027 * s, y + 0.05, 0.165], [0.022, 0.018, 0.022], c1, 0.012)]),
    // o sorriso vai de bochecha a bochecha
    carve(ell([0, y - 0.004, 0.17], [0.1, 0.02, 0.06], c), 0.01), paint(ell([0, y - 0.004, 0.15], [0.104, 0.022, 0.075], "#2a0e12")), ...[-0.078, -0.052, -0.026, 0, 0.026, 0.052, 0.078].map((x, i) => cone([x, y + (i % 2 ? 0.012 : -0.022), 0.158 - Math.abs(x) * 0.5], [x * 0.96, y + (i % 2 ? -0.016 : 0.012), 0.164 - Math.abs(x) * 0.5], 0.0105, 0.003, i === 5 ? LT : IV, 0.001)),
    // orelhas
    ...both((s) => [cone([0.125 * s, y + 0.11, -0.015], [(0.14 + 0.13 * er) * s, y + 0.165, -0.04], 0.056, 0.05, c, 0.02, FINO), cone([(0.14 + 0.13 * er) * s, y + 0.165, -0.04], [(0.14 + 0.33 * er) * s, y + 0.2, -0.12], 0.05, 0.006, c, 0.012, FINO), paint(cone([0.16 * s, y + 0.12, 0.02], [(0.14 + 0.24 * er) * s, y + 0.18, -0.045], 0.026, 0.012, rosa)),
      ...(o.rasgo && s > 0 ? [ring([(0.14 + 0.2 * er) * s, y + 0.125, -0.07], 0.024, 0.007, LTT, 0.001)] : [])]),
    ...(o.topo?.(y) ?? []),
  ];
};
const colete = (c: string, c2: string) => ({ sh, W, D, hip }: Tronco): Prim[] => [paint(ell([0, sh - 0.1, -0.03], [W * 1.5, 0.22, D * 1.9], c)), paint(ell([0, sh - 0.14, D * 1.2], [W * 0.34, 0.26, D * 0.8], c2)), ring([0, hip + 0.09, 0], W * 1.0, 0.022, CO, 0.006)];
const picareta = (h: V3): Prim[] => { const z = h[2] + 0.46, q = curva([[h[0], h[1] - 0.27, z - 0.1], [h[0], h[1], z], [h[0], h[1] + 0.27, z - 0.1]], 8); return [cone([h[0], h[1], h[2] - 0.16], [h[0], h[1], z + 0.03], 0.021, 0.024, MD, 0.003), ...q.slice(1).map((b, i) => cone(q[i], b, 0.012 + Math.min(i, 8 - i) * 0.0075, 0.012 + Math.min(i + 1, 7 - i) * 0.0075, i === 0 || i === 7 ? "#d4d8e0" : FE, 0.004)), ell([h[0], h[1], z], [0.034, 0.05, 0.036], FED, 0.006)]; };
const capacete = (y: number): Prim[] => [ell([0, y + 0.2, -0.012], [0.158, 0.094, 0.156], LT, 0.006), ring([0, y + 0.172, -0.008], 0.158, 0.02, mistura(LT, "#000000", 0.25), 0.004), cone([0, y + 0.29, -0.012], [0, y + 0.2, 0.146], 0.016, 0.016, LTT, 0.004),
  // toco de vela colado com a própria cera, aceso
  cone([0, y + 0.225, 0.148], [0, y + 0.3, 0.15], 0.026, 0.022, "#f4ecd4", 0.004), ell([0.012, y + 0.222, 0.158], [0.036, 0.016, 0.026], "#f4ecd4", 0.006), ell([0, y + 0.335, 0.15], [0.017, 0.036, 0.017], "#ffb83a", 0.002), ell([0, y + 0.325, 0.158], [0.009, 0.02, 0.009], "#fff4b0", 0.001)];
const bomba = (h: V3): Prim[] => { const o: V3 = [h[0], h[1] - 0.01, h[2] + 0.12]; return [ell(o, [0.118, 0.118, 0.118], "#2e2b34", 0.004), ell([o[0] - 0.045, o[1] + 0.05, o[2] + 0.075], [0.03, 0.024, 0.014], "#8a8694", 0.004), cone([o[0], o[1] + 0.1, o[2]], [o[0], o[1] + 0.145, o[2]], 0.038, 0.034, FED, 0.003), ...chain([[o[0], o[1] + 0.14, o[2]], [o[0] + 0.03, o[1] + 0.2, o[2] + 0.01], [o[0] + 0.01, o[1] + 0.25, o[2] - 0.02]], 0.012, 0.01, "#d8c49a", 0.003), ell([o[0] + 0.01, o[1] + 0.27, o[2] - 0.02], [0.03, 0.034, 0.03], "#ff9a2a", 0.002), ell([o[0] + 0.01, o[1] + 0.274, o[2] - 0.008], [0.016, 0.02, 0.02], "#fff4b0", 0.001)]; };

// filhote de dragão: casca de escória rachada, barriga em brasa, asa que ainda não aguenta o corpo
const VAO = 0.98;
function asinha(s: number, y: number, z: number): Bone[] {
  const a: V3 = [0.1 * s, y, z], b: V3 = [(0.1 + VAO * 0.44) * s, y + 0.2, z - 0.04], e: V3 = [(0.1 + VAO) * s, y + 0.1, z - 0.26], m = "#a8482a", bk = "#5a2a22", OSS = "#3a3236";
  return [
    { at: a, parent: 0, prims: [cone(a, b, 0.04, 0.026, OSS, 0.01), cone(b, [b[0], b[1] + 0.09, b[2] + 0.03], 0.018, 0.003, IV, 0.004), cone(b, [0.4 * s, y - 0.02, z - 0.46], 0.016, 0.007, OSS, 0.004)], sheet: { pts: [[0.08 * s, y, z + 0.03], b, [0.4 * s, y - 0.02, z - 0.46], [0.2 * s, y - 0.04, z - 0.34], [0.08 * s, y - 0.06, z - 0.24]], color: m, back: bk } },
    { at: b, parent: 0, prims: [cone(b, e, 0.024, 0.008, OSS, 0.005), cone(b, [0.74 * s, y + 0.03, z - 0.52], 0.016, 0.006, OSS, 0.004)], sheet: { pts: [b, e, [0.9 * s, y + 0.07, z - 0.38], [0.74 * s, y + 0.03, z - 0.52], [0.56 * s, y + 0.03, z - 0.4], [0.4 * s, y - 0.02, z - 0.46]], color: m, back: bk } },
  ];
}
function escoriano(): Def {
  const c = { m: "#54464a", l: "#84503e", d: "#2a2428", eye: "#ffe04a" };
  const d = quad({ c, L: 0.4, W: 0.185, H: 0.17, leg: 0.33, lr: 0.075, chest: 1.16, rump: 0.96, foot: "garra", fc: "#3a3236", neck: [0.32, 0.2, 0.115], tail: "fina", pelo: 0, a: "bruto", scale: 1.42, hs: 1.16,
    head: { r: [0.145, 0.12, 0.15], sn: [0.25, 0.098, 0.062, 0.03], eye: [0.088, 0.085, 0.12, 0.036], glow: true, jaw: true, fang: -0.05, mark: [
      ...both((s) => [...chifre([[0.075 * s, 0.13, -0.04], [0.12 * s, 0.21, -0.14], [0.13 * s, 0.23, -0.27], [0.1 * s, 0.31, -0.35]], 0.036, "#c8b48a"), cone([0.05 * s, 0.13, 0.12], [0.115 * s, 0.155, 0.05], 0.03, 0.022, "#2a2428", 0.02), cone([0.13 * s, 0.0, -0.02], [0.23 * s, 0.03, -0.12], 0.04, 0.005, "#6a5a5c", 0.01), paint(ell([0.035 * s, 0.03, 0.36], [0.016, 0.014, 0.03], "#ff9a30"))]),
      ...[0.14, 0.24, 0.32].map((z, i) => cone([0, 0.1 - i * 0.03, z], [0, 0.155 - i * 0.034, z - 0.02], 0.02, 0.004, "#2a2428", 0.006))] },
    extra: ({ y, L, W, H }) => [
      // cascas de escória em fileira, com a brasa aparecendo entre uma e outra
      ...Array.from({ length: 8 }, (_, i) => { const z = L * 0.95 - i * L * 0.29, h = 0.12 - Math.abs(i - 3) * 0.012; return cone([0, y + H * 1.02, z], [0, y + H * 1.05 + h, z - 0.07], 0.05, 0.008, i % 2 ? "#2a2428" : "#6a5a5c", 0.012); }),
      ...both((s) => [0, 1, 2, 3].flatMap((i) => [paint(cone([W * 0.95 * s, y + H * (0.55 - (i % 2) * 0.3), L * (0.6 - i * 0.42)], [W * 1.05 * s, y - H * 0.2, L * (0.45 - i * 0.42)], 0.012, 0.007, "#ff9a30")), paint(cone([W * 1.02 * s, y + H * 0.1, L * (0.52 - i * 0.42)], [W * 0.98 * s, y + H * 0.24, L * (0.28 - i * 0.42)], 0.009, 0.005, "#ffc850"))])),
      ...[0, 1, 2, 3].map((i) => paint(ell([0, y + 0.02 + i * 0.075, L * 0.95 + 0.05 + i * 0.03], [0.1 - i * 0.012, 0.024, 0.12], i % 2 ? "#ffb04a" : "#ff8a34"))),
    ],
    ride: (y) => [...asinha(1, y - 0.04, 0.1), ...asinha(-1, y - 0.04, 0.1)], glow: "#5a1400" });
  const f = d.bones.length - 4;
  d.bones[f + 1].parent = f, d.bones[f + 3].parent = f + 2, d.bones[f].parent = d.bones[f + 2].parent = 0;
  const anda = d.anim;
  d.anim = (p) => {
    anda(p);
    const morto = p.st === "dead", cheio = p.st === "windup" ? p.k : p.st === "strike" || p.st === "charge" ? 1 : 0, bate = morto ? 0 : sin(p.t * (3 + cheio * 13)) * (0.07 + cheio * 0.32), abre = morto ? -0.3 : 0.1 + p.run * 0.16 + cheio * 0.65;
    for (const [i, s] of [[f, 1], [f + 2, -1]]) E(p.B[i], 0, (0.85 - cheio * 0.75) * s, (abre + bate) * s), E(p.B[i + 1], 0, (0.6 - cheio * 0.55) * s, (0.12 + bate * 0.6) * s);
    // enche o peito, puxa a cabeça pra trás, e joga pra frente na hora do sopro
    if (p.st === "windup") p.B[1].rotation.x -= 0.55 * p.k; else if (p.st === "strike") p.B[1].rotation.x += 0.35;
  };
  return d;
}

// morador: o mesmo corpo, sem arma e com a roupa de quem está em casa
const morador = (o: Partial<Parameters<typeof biped>[0]> & { c: string; d: string; l: string }, cara: Parameters<typeof goblin>[0], body: (g: Tronco) => Prim[], R?: (h: V3) => Prim[]): Def => biped({ T: [0.215, 0.38, 0.165], leg: 0.29, lr: 0.078, arm: [0.5, 0.074, 0.06], hand: 0.08, neck: 0.1, hs: 1.42, voxel: 0.0145, verruga: 0, scale: 1.1, tex: { [LT]: 3, [LTT]: 3, [FE]: 3 }, ...o, head: goblin({ c: o.c, d: o.d, l: o.l, ...cara }), body, R });
export const FERROVALE_BICHOS: Record<string, () => Def> = {
  goblin: () => biped({ c: PELE, d: SOMB, l: CLARA, belly: 0.35, T: [0.215, 0.38, 0.165], leg: 0.29, lr: 0.078, arm: [0.5, 0.074, 0.06], hand: 0.08, neck: 0.1, head: goblin({ topo: capacete }), body: (g) => [...colete("#8a5a34", "#d8c8a0")(g), ...loin("#6a4a30", "#4a3220")(g)], R: picareta, legs: (_s, k, f) => [cone(k, [f[0], f[1] + 0.06, f[2]], 0.066, 0.072, CO, 0.008)], hs: 1.42, voxel: 0.0145, verruga: 0, scale: 1.16, tex: { [LT]: 3, [LTT]: 3, [FE]: 3 } }),
  "goblin-estopim": () => biped({ c: "#9ab05a", d: "#586a30", l: "#d4d894", belly: 0.7, T: [0.225, 0.36, 0.175], leg: 0.26, lr: 0.078, arm: [0.5, 0.07, 0.056], hand: 0.08, neck: 0.1, head: goblin({ c: "#9ab05a", d: "#586a30", l: "#d4d894", nariz: 1.25, orelha: 0.85, olho: "#ff9a3a", topo: (y) => [
      // óculos de solda na testa, lenço e a cara suja de fuligem
      ell([0, y + 0.18, -0.02], [0.152, 0.085, 0.146], "#b8382c", 0.006), cone([0.02, y + 0.16, -0.14], [0.09, y + 0.06, -0.24], 0.03, 0.008, "#b8382c", 0.006), cone([-0.02, y + 0.16, -0.14], [-0.02, y + 0.03, -0.24], 0.028, 0.008, "#8a2a22", 0.006), ring([0, y + 0.196, -0.004], 0.146, 0.012, CO, 0.002), ...both((s) => [ring([0.052 * s, y + 0.212, 0.124], 0.036, 0.013, LT, 0.002), ell([0.052 * s, y + 0.212, 0.124], [0.03, 0.03, 0.014], "#8ad0c0", 0.001), paint(ell([0.09 * s, y + 0.05, 0.11], [0.04, 0.03, 0.04], "#4a5030"))])] }),
    body: (g) => [...colete("#4a4650", "#8a7c60")(g), ...cinta(g, [[g.W * 0.72, g.sh + 0.06], [0, g.sh - 0.16], [-g.W * 0.6, g.hip + 0.12]], 0.028, CO), ...[0.22, 0.45, 0.68].map((t) => { const e = g.em(g.W * (0.72 - t * 1.32), g.sh + 0.06 - t * 0.34); return ell([e[0], e[1], e[2] + 0.034], [0.034, 0.034, 0.034], "#2e2b34", 0.003); }),
      // o barrilete nas costas, com o rabo do pavio de fora
      cone([-0.13, g.sh - 0.08, -g.D - 0.13], [0.13, g.sh - 0.08, -g.D - 0.13], 0.115, 0.115, "#8a5c38", 0.006), ...[-0.09, 0.09].map((x) => cone([x - 0.012, g.sh - 0.08, -g.D - 0.13], [x + 0.012, g.sh - 0.08, -g.D - 0.13], 0.122, 0.122, FED, 0.002)), ...chain([[0.05, g.sh + 0.03, -g.D - 0.13], [0.08, g.sh + 0.12, -g.D - 0.15], [0.13, g.sh + 0.14, -g.D - 0.2]], 0.012, 0.009, "#d8c49a", 0.003)],
    R: bomba, legs: (_s, k, f) => [cone(k, [f[0], f[1] + 0.05, f[2]], 0.068, 0.076, "#3a3438", 0.008)], hs: 1.42, voxel: 0.0145, verruga: 0, mode: "joga", scale: 1.14, tex: { [LT]: 3, [FED]: 3 } }),
  "goblin-feitor": () => biped({ c: "#6e9450", d: "#3a5230", l: "#b4c688", belly: 0.9, T: [0.25, 0.46, 0.2], leg: 0.32, lr: 0.085, arm: [0.56, 0.082, 0.064], hand: 0.088, neck: 0.09, head: goblin({ c: "#6e9450", d: "#3a5230", l: "#b4c688", orelha: 1.25, nariz: 1.4, rasgo: true, topo: (y) => [
      // cartola amassada com fita, um vidro no olho e o apito pendurado
      cone([0, y + 0.2, -0.02], [0, y + 0.222, -0.02], 0.215, 0.215, "#2e2a34", 0.002, RETO), cone([0, y + 0.21, -0.02], [0.02, y + 0.34, -0.035], 0.126, 0.13, "#3a3542", 0.002, RETO), cone([0.02, y + 0.33, -0.035], [0.055, y + 0.47, -0.075], 0.132, 0.156, "#3a3542", 0.004, RETO), cone([0, y + 0.225, -0.02], [0.006, y + 0.268, -0.026], 0.134, 0.136, "#a83a2a", 0.002, RETO), ell([0.09, y + 0.27, 0.085], [0.02, 0.024, 0.012], LTT, 0.002), ring([0.068, y + 0.118, 0.152], 0.046, 0.009, LTT, 0.001), ...chain([[0.108, y + 0.1, 0.14], [0.14, y + 0.0, 0.11], [0.11, y - 0.1, 0.12]], 0.005, 0.005, LTT, 0.001)] }),
    body: (g) => [paint(ell([0, g.sh - 0.12, -0.02], [g.W * 1.6, 0.34, g.D * 2], "#5a2a2e")), paint(ell([0, g.sh - 0.1, g.D * 1.25], [g.W * 0.4, 0.3, g.D * 0.9], "#d8c8a0")), ...both((s) => [cone([0.05 * s, g.sh - 0.02, g.D * 0.95], [0.13 * s, g.sh + 0.09, g.D * 0.55], 0.022, 0.03, "#7a3a3c", 0.006), cone([g.W * 0.5 * s, g.hip + 0.04, -g.D * 0.7], [g.W * 0.62 * s, g.hip - 0.2, -g.D * 1.15], 0.09, 0.05, "#5a2a2e", 0.012, FINO)]), ...loin("#3a3438", "#2a2428")(g),
      ...cinta(g, [[g.W * 0.45, g.sh + 0.08], [0.0, g.sh - 0.13], [-g.W * 0.45, g.sh + 0.08]], 0.007, "#d8c8a0"), ...((e) => [cone([e[0] - 0.035, e[1] - 0.02, e[2] + 0.03], [e[0] + 0.045, e[1] - 0.02, e[2] + 0.03], 0.021, 0.013, LTT, 0.002), ell([e[0] - 0.036, e[1] - 0.02, e[2] + 0.03], [0.03, 0.03, 0.02], LTT, 0.003)])(g.em(0, g.sh - 0.13)), ...[0, 1, 2].map((i) => { const e = g.em(0, g.sh - 0.22 - i * 0.07); return ell([e[0], e[1], e[2] + 0.01], [0.015, 0.015, 0.01], LTT, 0.001); })],
    // relógio de ponto na ponta do cabo: serve pra ver a hora e pra lembrar os outros dela
    R: (h) => [cone([h[0], h[1], h[2] - 0.2], [h[0], h[1], h[2] + 0.5], 0.02, 0.022, "#4a2e22", 0.003), ell([h[0], h[1], h[2] - 0.21], [0.034, 0.034, 0.034], LT, 0.003), ell([h[0], h[1], h[2] + 0.6], [0.052, 0.128, 0.128], LT, 0.006), ...both((s) => [ell([h[0] + 0.036 * s, h[1], h[2] + 0.6], [0.022, 0.1, 0.1], "#f4ecd4", 0.002), paint(cone([h[0] + 0.06 * s, h[1], h[2] + 0.6], [h[0] + 0.06 * s, h[1] + 0.07, h[2] + 0.6], 0.009, 0.007, DK)), paint(cone([h[0] + 0.06 * s, h[1], h[2] + 0.6], [h[0] + 0.06 * s, h[1] + 0.02, h[2] + 0.645], 0.009, 0.007, DK))]), ell([h[0], h[1] + 0.135, h[2] + 0.6], [0.022, 0.022, 0.022], LTT, 0.002)],
    L: (h) => [ell([h[0], h[1] - 0.02, h[2] + 0.06], [0.012, 0.13, 0.1], "#8a5c38", 0.003), ell([h[0] + 0.01, h[1] - 0.02, h[2] + 0.06], [0.008, 0.112, 0.084], "#f4ecd4", 0.002), ...[0, 1, 2].map((i) => paint(cone([h[0] + 0.02, h[1] - 0.06 + i * 0.04, h[2] + 0.01], [h[0] + 0.02, h[1] - 0.06 + i * 0.04, h[2] + 0.1], 0.005, 0.005, i === 1 ? "#c23a24" : "#5a4a44")))],
    legs: (_s, k, f) => [cone(k, [f[0], f[1] + 0.05, f[2]], 0.074, 0.08, "#2e2a34", 0.008)], hs: 1.38, voxel: 0.0148, verruga: 0, scale: 1.3, tex: { [LT]: 3, [LTT]: 3 } }),
  escoriano,
  // ---- moradores de Toco Aceso
  "goblin-caldo": () => morador({ c: "#a2b45e", d: "#5c6c34", l: "#dcdc9c", belly: 1, T: [0.25, 0.4, 0.2] }, { nariz: 1.35, topo: (y) => [cone([0, y + 0.2, -0.01], [0, y + 0.3, -0.015], 0.13, 0.12, "#f0e8d8", 0.006), ell([0, y + 0.35, -0.015], [0.172, 0.085, 0.165], "#f6f0e4", 0.02), ell([0.08, y + 0.38, 0.03], [0.09, 0.06, 0.08], "#ffffff", 0.02)] },
    (g) => [...colete("#a8623a", "#f0e8d8")(g), paint(ell([0, g.hip + 0.02, g.D * 1.1], [g.W * 0.8, 0.22, g.D * 0.9], "#f0e8d8")), ...loin("#8a5c38", "#5f3c24")(g)], (h) => [cone([h[0], h[1], h[2] - 0.12], [h[0], h[1], h[2] + 0.42], 0.016, 0.019, MD, 0.003), ell([h[0], h[1] - 0.02, h[2] + 0.48], [0.075, 0.04, 0.09], FE, 0.004), paint(ell([h[0], h[1] + 0.02, h[2] + 0.48], [0.055, 0.025, 0.07], "#c8843a"))]),
  "goblin-mofa": () => morador({ c: "#8aa86a", d: "#4a6240", l: "#ccd8a4", belly: 0.3 }, { orelha: 1.15, olho: "#c8a0ff", rasgo: true, topo: (y) => [ell([0, y + 0.21, -0.015], [0.21, 0.1, 0.205], "#b83a3a", 0.01), ell([0, y + 0.19, -0.015], [0.2, 0.05, 0.195], "#f0dcc0", 0.008), ...[[0.1, 0.27, 0.08], [-0.08, 0.28, 0.07], [0.0, 0.31, -0.05], [-0.14, 0.24, -0.06], [0.13, 0.25, -0.08]].map(([a, b, c]) => paint(ell([a, y + b, c], [0.035, 0.035, 0.035], "#fff4e0")))] },
    (g) => [...colete("#6a4a7a", "#d8c8a0")(g), ...loin("#6a4a7a", "#4a3258")(g), ...cinta(g, [[g.W * 0.7, g.sh + 0.05], [-g.W * 0.6, g.hip + 0.1]], 0.018, CO), ell([-g.W * 0.95, g.hip + 0.05, g.D * 0.5], [0.07, 0.08, 0.055], "#8a5c38", 0.01)], (h) => [cone([h[0], h[1] - 0.05, h[2] + 0.06], [h[0], h[1] + 0.05, h[2] + 0.06], 0.045, 0.04, "#8ad0c0", 0.004), cone([h[0], h[1] + 0.05, h[2] + 0.06], [h[0], h[1] + 0.1, h[2] + 0.06], 0.018, 0.02, "#d8f0e8", 0.003), ell([h[0], h[1] + 0.11, h[2] + 0.06], [0.022, 0.018, 0.022], MD, 0.002)]),
  "goblin-parafuso": () => morador({ c: "#7a8e62", d: "#46543a", l: "#bcc69a", belly: 0.8, T: [0.245, 0.45, 0.195], scale: 1.24 }, { orelha: 1.2, nariz: 1.4, topo: (y) => [ring([0.068, y + 0.118, 0.152], 0.046, 0.009, LTT, 0.001), ...both((s) => [cone([0.05 * s, y + 0.03, 0.19], [0.17 * s, y - 0.01, 0.15], 0.026, 0.006, "#e8e4dc", 0.008)]), ...both((s) => [ell([0.12 * s, y + 0.16, -0.05], [0.045, 0.06, 0.07], "#e8e4dc", 0.015)])] },
    (g) => [...colete("#5a2a2e", "#d8c8a0")(g), ...loin("#3a3438", "#2a2428")(g)], (h) => [cone([h[0], h[1] + 0.02, h[2] - 0.05], [h[0], h[1] - 0.42, h[2] + 0.14], 0.018, 0.016, "#4a2e22", 0.003), ell([h[0], h[1] + 0.04, h[2] - 0.06], [0.032, 0.03, 0.045], LTT, 0.004)]),
  "goblin-fagulha": () => morador({ c: "#94a280", d: "#5a684e", l: "#ccd2b4", belly: 0.5, scale: 1.02 }, { orelha: 1.35, nariz: 1.5, olho: "#ff9a3a", topo: (y) => [ell([0, y + 0.18, -0.03], [0.155, 0.09, 0.15], "#c23a24", 0.008), ell([0, y + 0.15, -0.17], [0.07, 0.06, 0.05], "#c23a24", 0.01), ...both((s) => [cone([0.09 * s, y + 0.19, 0.08], [0.15 * s, y + 0.06, 0.09], 0.026, 0.01, "#f0ece4", 0.01), ring([0.066 * s, y + 0.118, 0.15], 0.05, 0.01, LT, 0.001)])] },
    (g) => [...colete("#8a5a34", "#4a4650")(g), ...loin("#4a4650", "#34303a")(g), ...[0.3, 0.55].map((t) => { const e = g.em(g.W * (0.6 - t * 1.2), g.sh - t * 0.3); return cone([e[0], e[1] - 0.05, e[2] + 0.02], [e[0], e[1] + 0.05, e[2] + 0.02], 0.02, 0.02, "#c23a24", 0.002); })], (h) => [cone([h[0], h[1] + 0.03, h[2] - 0.02], [h[0], h[1] - 0.42, h[2] + 0.1], 0.02, 0.016, MD, 0.003), cone([h[0], h[1] + 0.03, h[2] - 0.02], [h[0], h[1] + 0.05, h[2] + 0.1], 0.02, 0.012, MD, 0.003)]),
  "goblin-cartoes": () => morador({ c: PELE, d: SOMB, l: CLARA, belly: 0.2 }, { nariz: 0.85, topo: (y) => [ell([0, y + 0.2, -0.015], [0.156, 0.075, 0.15], "#4a5a7a", 0.006), ell([0, y + 0.175, 0.13], [0.1, 0.018, 0.08], "#2e3a54", 0.005), ell([0, y + 0.215, 0.13], [0.026, 0.026, 0.014], LTT, 0.002)] },
    (g) => [...colete("#4a5a7a", "#d8c8a0")(g), ...loin("#6a4a30", "#4a3220")(g), ...both((s) => { const e = g.em(g.W * 0.45 * s, g.sh - 0.08); return [ell([e[0], e[1], e[2] + 0.012], [0.035, 0.045, 0.01], "#f4ecd4", 0.002)]; }), ell([g.W * 0.9, g.hip + 0.1, -g.D * 0.6], [0.12, 0.13, 0.09], "#8a5c38", 0.012)]),
  "goblin-migalha": () => morador({ c: "#a4c06a", d: "#5e7a38", l: "#dce6a4", belly: 0.5, T: [0.19, 0.3, 0.15], leg: 0.2, arm: [0.4, 0.062, 0.05], hs: 1.6, scale: 0.86 }, { nariz: 0.7, orelha: 1.1, topo: (y) => [cone([0, y + 0.22, 0], [0.02, y + 0.34, -0.03], 0.03, 0.006, "#5a3a26", 0.008), cone([0.03, y + 0.21, -0.02], [0.08, y + 0.3, -0.05], 0.026, 0.006, "#5a3a26", 0.008)] },
    (g) => [...loin("#d8a83a", "#a87a24")(g), ...cinta(g, [[g.W * 0.6, g.sh + 0.05], [g.W * 0.35, g.hip + 0.08]], 0.02, "#d8a83a"), ...((e) => [ell([e[0], e[1], e[2] + 0.02], [0.05, 0.065, 0.01], "#6f9a4a", 0.003)])(g.em(-0.03, g.sh - 0.12))]),
};
void [PI, cos, glowEyes, FG];
