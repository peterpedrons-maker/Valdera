import { TRAJES } from "./trajes";
import { LEATHER, belt, handPrims, onTorso, shade, strap, type Ctx, type Equipment, type Item, type Metal } from "./gear";
import { fur, skirtOn, vest } from "./gear-outras";
import { P, type MainWeapon } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// O mesmo item veste diferente em cada classe: a roupa gasta do nível 1 (igual pra todos nas regras)
// vira cinco trajes de início, e as placas de bronze e de ferro têm o corte do Guerreiro (peito nu
// de metal, bicos, carmesim) e o do Paladino (cota de malha, sobrecota comprida, marfim e ouro).
const H = (x: number, y: number, z: number) => P("head", x, y, z);
const MAIL = "#7f8896", GOLD = "#e8b448", IRON = "#8b95a3", BONE = "#efe4c8";
markShiny(0.4, MAIL), markShiny(0.8, GOLD), markShiny(0.65, IRON);
const all = { hair: true, tail: true, locks: true };
const q2 = [1, -1];
const piece = (id: string, slot: Item["slot"], build: (c: Ctx) => void, o: Partial<Item> = {}): Item => ({ id, name: id, slot, rarity: "comum", build, ...o });
const lk = (c: Ctx) => (c.fem ? 0.92 : 1), ak = (c: Ctx) => (c.fem ? 0.84 : 1);
const band = (b: string, y: number, h: number, col: string) => paint(ell(P(b, 0, y), [0.24, h, 0.24], col));

// ------------------------------------------------------------------ moldes
export const sleeve = (c: Ctx, col: string, edge: string, wide = 1) => {
  const k = ak(c);
  c.arm.push(ell(P("upperArmL", -0.016, -0.03), [0.074 * k, 0.062, 0.076 * k], col, 0.03), cone(P("upperArmL", 0, -0.04), P("upperArmL2", 0, -0.05), 0.066 * k, 0.062 * k * wide, col, 0.03), band("upperArmL2", -0.05, 0.011, edge));
};
export const longSleeve = (c: Ctx, col: string, edge: string, mouth: number) => {
  const k = ak(c);
  sleeve(c, col, col);
  c.arm.push(cone(P("upperArmL2", 0, -0.04), P("foreArmL", 0, -0.02), 0.06 * k, 0.058 * k, col, 0.03), cone(P("foreArmL", 0, -0.02), P("foreArmL2", 0, -0.075), 0.058 * k, mouth * k, col, 0.02), carve(ell(P("foreArmL2", 0, -0.112), [mouth * 0.68 * k, 0.036, mouth * 0.68 * k], shade(col, 0.6)), 0.01), cone(P("foreArmL2", 0, -0.03), P("handL", 0, 0.0), 0.04 * k, 0.036 * k, c.a.skin, 0.004), band("foreArmL2", -0.07, 0.011, edge));
};
export const trousers = (c: Ctx, m: string, knee: string | null) => {
  const k = lk(c);
  c.leg.push(cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.105 * k, 0.089 * k, m, 0.04), cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.01), 0.089 * k, 0.069 * k, m, 0.04));
  if (knee) c.leg.push(ell(P("shinL", 0, 0.01, 0.034), [0.064 * k, 0.06, 0.05], knee, 0.006));
};
export const shoe = (c: Ctx, m: string, sole: string, r = 1) => {
  const k = lk(c) * r;
  c.foot.length = 0;
  c.foot.push(cone(P("shinL2", 0, 0.03), P("footL", 0, 0.03), 0.069 * k, 0.062 * k, m, 0.02), ell(P("footL", 0, -0.002, 0.042), [0.066 * k, 0.053, 0.11 * k], m, 0.03), ell(P("toeL", 0, 0.004, 0.008), [0.065 * k, 0.046, 0.066 * k], m, 0.03), ell(P("footL", 0, 0, -0.02), [0.058 * k, 0.054, 0.056 * k], m, 0.02), ell(P("footL", 0, -0.05, 0.042), [0.064 * k, 0.0155, 0.107 * k], sole, 0.004));
};
const wraps = (bone: string, from: number, to: number, n: number, r0: number, r1: number, col: string, out: Prim[]) => {
  for (let i = 0; i < n; i++) { const t = i / (n - 1); out.push(ring(P(bone, i % 2 ? 0.002 : -0.002, from + (to - from) * t), r0 + (r1 - r0) * t, 0.0125, i % 2 ? col : shade(col, 0.88), 0.004)); }
};
const bare = (c: Ctx, k = 1) => { c.hand.length = 0; c.hand.push(...handPrims(c.a.skin, (c.fem ? 0.9 : 1.06) * k)); };
// gola de capuz caído nas costas
const cowl = (c: Ctx, col: string, d: string) => c.collar.push(ell(P("neck", 0, -0.045, 0.0), [0.16 * (c.fem ? 0.92 : 1), 0.05, 0.135], col, 0.03), carve(ell(P("neck", 0, 0.0, 0.03), [0.082, 0.05, 0.086], d), 0.01), ell(P("chest2", 0, 0.1, -0.15), [0.105, 0.085, 0.07], col, 0.04), carve(ell(P("chest2", 0, 0.165, -0.135), [0.07, 0.05, 0.04], d), 0.012));

// ------------------------------------------------------------------ Guerreiro: gambeson de recruta
const RED = "#96332c", REDD = "#5e1d1b";
const guerreiro: Item[] = [
  piece("g1-head", "head", (c) => {
    // casquete de ferro com nasal, sobre touca de couro
    c.hat.push(
      ell(H(0, 0.205, -0.014), [0.13, 0.118, 0.142], IRON, 0.02), carve(box(H(0, 0.07, 0.0), [0.4, 0.1, 0.5], IRON, 0.004), 0.004),
      ring(H(0, 0.178, -0.012), 0.127, 0.0155, "#5f6a78", 0.004, { sz: 1.1 }), box(H(0, 0.146, 0.14), [0.0125, 0.042, 0.009], IRON, 0.008, [-0.1, 0, 0], 0.004),
      paint(box(H(0, 0.28, 0), [0.012, 0.09, 0.3], "#5f6a78")), paint(box(H(0, 0.28, 0), [0.3, 0.09, 0.012], "#5f6a78")), ell(H(0, 0.322, -0.014), [0.018, 0.016, 0.018], "#5f6a78", 0.004),
    );
    for (const s of q2) c.hat.push(box(H(s * 0.112, 0.1, 0.0), [0.012, 0.075, 0.045], LEATHER.m, 0.012, [0, 0, s * 0.06], 0.004));
  }, { hides: { ...all, fringe: true } }),
  piece("g1-chest", "chest", (c) => {
    vest(c, RED);
    // matelassê: losangos riscados no pano grosso
    for (let i = -4; i <= 4; i++) for (const s of q2) c.torso.push(paint(box(P("chest", i * 0.058, -0.03, 0), [0.0034, 0.3, 0.4], REDD, 0.001, [0, 0, s * 0.5])));
    c.torso.push(cone(P("neck", 0, -0.062), P("neck", 0, -0.004, 0), 0.12, 0.092, RED, 0.016), ring(P("neck", 0, -0.002, 0.002), 0.081, 0.0145, REDD, 0.004), paint(box(P("spine2", 0, 0.03, 0.16), [0.014, 0.2, 0.1], REDD, 0.002)));
    for (const [b, y] of [["chest2", 0.03], ["chest", 0.02], ["spine2", 0.0]] as const) c.trim.push(box(onTorso(c, b, 0, y, 1, 0.003), [0.03, 0.009, 0.008], LEATHER.d, 0.006, [0, 0, 0], 0), ell(onTorso(c, b, 0.026, y, 1, 0.01), [0.009, 0.009, 0.006], GOLD, 0));
    const line: [string, number, number][] = [["chest2", 0.16, 0.08], ["chest", 0.05, 0.03], ["spine", -0.12, 0.03]];
    strap(c, line, 0.018, LEATHER.m, 1), strap(c, line, 0.018, LEATHER.m, -1);
    sleeve(c, RED, REDD);
    belt(c, LEATHER.d, IRON, 0.15, "#8a5228");
    skirtOn(c, RED, REDD, 0.2, 0.146, 6, 0.1);
  }, { slim: true, under: { shirt: "#cdbf9e" } }),
  piece("g1-shoulders", "shoulders", (c) => {
    c.pad.push(ell(P("padL", 0.008, -0.01, 0), [0.106, 0.07, 0.108], LEATHER.m, 0.012), ell(P("padL", 0.038, -0.056, 0), [0.094, 0.05, 0.102], LEATHER.d, 0.003), carve(ell(P("padL", 0.024, -0.11, 0), [0.088, 0.066, 0.096], LEATHER.m), 0.006), paint(ell(P("padL", 0.0, -0.036, 0), [0.17, 0.011, 0.17], IRON)), ell(P("padL", 0.034, 0.034, 0), [0.032, 0.022, 0.034], IRON, 0.004));
    for (const z of [0.066, -0.066]) c.pad.push(ell(P("padL", 0.034, 0.018, z), [0.012, 0.012, 0.012], IRON, 0));
  }),
  piece("g1-hands", "hands", (c) => {
    c.arm.push(cone(P("foreArmL", 0, -0.045), P("handL", 0, 0.03), 0.069, 0.047, LEATHER.m, 0.004), box(P("foreArmL2", 0.044, 0.03, 0), [0.011, 0.08, 0.036], IRON, 0.01, [0, 0, 0.07], 0.003), band("foreArmL", -0.046, 0.011, LEATHER.d), band("handL", 0.03, 0.011, LEATHER.d));
    for (const y of [-0.09, -0.145]) c.armTrim.push(ring(P("foreArmL", 0, y), 0.066 + (y + 0.052) * 0.13, 0.0095, LEATHER.d, 0.002));
    c.hand.length = 0, c.hand.push(...handPrims(LEATHER.d, 1.08));
  }),
  piece("g1-legs", "legs", (c) => { trousers(c, "#4d5160", LEATHER.m); c.leg.push(paint(ell(P("shinL", 0, 0.01, 0.09), [0.02, 0.022, 0.05], IRON))); }, { under: { pants: "#4d5160" } }),
];

// ------------------------------------------------------------------ Paladino: escudeiro do templo
const IVO = "#d9cba8", IVOD = "#a8966c", BLU = "#35589c", BLUD = "#203a6e";
// o sol da ordem, no peito
const sol = (c: Ctx, y: number, r: number, col: string, gem: string) => {
  const e = onTorso(c, "chest", 0, y, 1, 0.002);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, L = i % 2 ? 1.6 : 2.1; c.trim.push(cone([e[0] + Math.sin(a) * r * 0.8, e[1] + Math.cos(a) * r * 0.8, e[2]], [e[0] + Math.sin(a) * r * L, e[1] + Math.cos(a) * r * L, e[2] - r * 0.3], r * 0.2, r * 0.05, col, 0.003)); }
  c.trim.push(ell(e, [r, r, r * 0.4], col, 0.003), ell([e[0], e[1], e[2] + r * 0.25], [r * 0.5, r * 0.5, r * 0.3], gem, 0));
};
// sobrecota: pano claro por cima da cota, aberta dos lados, comprida na frente e atrás
const surcoat = (c: Ctx, m: string, edge: string, len: number) => {
  vest(c, m, 1.02);
  for (const s of q2) c.torso.push(paint(ell(P("chest2", s * 0.235, 0.0, 0), [0.075, 0.14, 0.2], MAIL)), paint(ell(P("chest2", s * 0.222, -0.0, 0), [0.075, 0.15, 0.2], edge)), paint(ell(P("chest2", s * 0.24, 0.0, 0), [0.078, 0.14, 0.2], MAIL)));
  skirtOn(c, m, edge, len, 0.15, 2, 0.13);
  skirtOn(c, edge, GOLD, len - 0.05, 0.17, 2, 0.135, [[-0.24, 0.24], [Math.PI - 0.3, Math.PI + 0.3]]);
};
const coif = (c: Ctx, m: string) => c.hat.push(ell(H(0, 0.172, -0.012), [0.129, 0.137, 0.144], m, 0.03), ell(H(0, 0.045, -0.012), [0.115, 0.075, 0.112], m, 0.05), carve(ell(H(0, 0.118, 0.13), [0.084, 0.088, 0.13], m), 0.01));
const paladino: Item[] = [
  piece("p1-head", "head", (c) => { coif(c, IVO); c.hat.push(paint(ell(H(0, 0.118, 0.13), [0.096, 0.1, 0.14], IVOD)), ring(H(0, 0.212, -0.01), 0.12, 0.0125, BLU, 0.004, { sz: 1.12 })); c.collar.push(ell(P("neck", 0, -0.045, 0), [0.15, 0.042, 0.13], IVO, 0.03)); }, { hides: { ...all, fringe: false } }),
  piece("p1-chest", "chest", (c) => {
    vest(c, IVO);
    for (const s of q2) c.torso.push(paint(box(P("chest", s * 0.1, 0, 0.14), [0.0125, 0.4, 0.14], BLU, 0.002, [0, 0, s * -0.1])));
    c.torso.push(paint(ell(P("chest2", 0, 0.115, 0.1), [0.054, 0.07, 0.1], c.a.skin)), paint(ell(P("chest2", 0, 0.115, 0.1), [0.0, 0.0, 0.0], IVOD)), ring(P("neck", 0, -0.034, 0), 0.078, 0.014, BLU, 0.006, { sz: 1.02 }));
    sol(c, 0.03, 0.033, BLU, GOLD);
    longSleeve(c, IVO, BLU, 0.056);
    belt(c, LEATHER.m, GOLD, 0.15, LEATHER.d);
    skirtOn(c, IVO, BLU, 0.31, 0.146, 4, 0.115);
  }, { slim: true, under: { shirt: IVO } }),
  piece("p1-shoulders", "shoulders", (c) => {
    // manto curto azul, preso no peito
    c.pad.push(ell(P("padL", 0.004, -0.014, 0), [0.1, 0.068, 0.112], BLU, 0.02), carve(ell(P("padL", 0.02, -0.075, 0), [0.085, 0.05, 0.1], BLU), 0.006), paint(ell(P("padL", 0.02, -0.044, 0), [0.15, 0.011, 0.15], IVO)));
    c.collar.push(ell(P("chest2", 0, 0.105, -0.075), [0.185, 0.055, 0.085], BLU, 0.04), ell(P("chest2", 0.1, 0.1, 0.05), [0.06, 0.04, 0.075], BLU, 0.04), ell(P("chest2", -0.1, 0.1, 0.05), [0.06, 0.04, 0.075], BLU, 0.04), cone(P("chest2", 0.06, 0.075, 0.128), P("chest2", -0.06, 0.075, 0.128), 0.009, 0.009, GOLD, 0.002));
    for (const s of q2) c.collar.push(ell(P("chest2", s * 0.072, 0.077, 0.128), [0.02, 0.02, 0.012], GOLD, 0.002));
  }),
  piece("p1-hands", "hands", (c) => { c.arm.push(cone(P("foreArmL2", 0, 0.03), P("handL", 0, 0.03), 0.056, 0.049, LEATHER.m, 0.006), band("foreArmL2", 0.026, 0.01, LEATHER.d), band("handL", 0.034, 0.01, GOLD)); bare(c); c.hand.push(paint(box(P("handL", 0, -0.02, 0.01), [0.1, 0.05, 0.1], LEATHER.m, 0.01))); }),
  piece("p1-legs", "legs", (c) => { trousers(c, "#8b7f66", null); wraps("shinL", -0.05, -0.16, 5, 0.07, 0.062, "#d8ccb0", c.legTrim); }, { under: { pants: "#8b7f66" } }),
  piece("p1-feet", "feet", (c) => { shoe(c, "#9a6a3e", "#4a3020"); c.legTrim.push(ring(P("shinL2", 0, -0.06), 0.063, 0.0125, "#6a4526", 0.002)); }),
];
// bronze e ferro do Paladino
const PAL: Metal[] = [
  { m: "#c08a4c", d: "#80502a", l: "#e0b070", gold: "#f0c868", goldD: "#a8762f", cloth: "#d8caa8", clothD: "#a23a30", gem: "#b03a30" },
  { m: "#bcc7d4", d: "#75849a", l: "#dde5ee", gold: "#f0be4e", goldD: "#a87828", cloth: "#dcd4c0", clothD: "#2f56a6", gem: "#3fa0e8" },
];
markShiny(0.85, ...PAL.flatMap((m) => [m.m, m.l, m.gold]));
markShiny(0.5, ...PAL.map((m) => m.d));
const templo: Item[] = PAL.flatMap((M, t): Item[] => {
  const id = (s: string) => `p${t + 2}-${s}`;
  return [
    piece(id("head"), "head", (c) => {
      if (!t) {
        // coifa de malha com aro de bronze e nasal
        c.hat.push(ell(H(0, 0.222, -0.012), [0.137, 0.108, 0.151], M.m, 0.006), carve(box(H(0, 0.1, 0.0), [0.2, 0.098, 0.4], M.m, 0.004), 0.004));
        coif(c, MAIL);
        c.hat.push(ring(H(0, 0.202, -0.012), 0.13, 0.0135, M.gold, 0.004, { sz: 1.11 }), box(H(0, 0.16, 0.142), [0.014, 0.05, 0.01], M.gold, 0.008, [-0.1, 0, 0], 0.004), cone(H(0, 0.315, -0.012), H(0, 0.37, -0.012), 0.024, 0.006, M.gold, 0.01));
        c.collar.push(ell(P("neck", 0, -0.045, 0), [0.158, 0.045, 0.138], MAIL, 0.03));
        return;
      }
      // elmo de asas: rosto em cruz e duas asas de aço que sobem dos lados
      c.hat.push(ell(H(0, 0.18, -0.012), [0.133, 0.145, 0.15], M.m, 0.02), cone(H(0, 0.12, -0.006), H(0, 0.02, 0.004), 0.13, 0.112, M.m, 0.02, { sz: 1.08 }), carve(ell(H(0, -0.02, 0), [0.1, 0.05, 0.11], M.m), 0.006), carve(ell(H(0, 0.126, 0.15), [0.09, 0.034, 0.1], M.m), 0.006), carve(box(H(0, 0.05, 0.15), [0.03, 0.1, 0.11], M.m, 0.02), 0.008),
        box(H(0, 0.24, 0.115), [0.015, 0.085, 0.03], M.gold, 0.012, [-0.5, 0, 0], 0.004), box(H(0, 0.178, 0.128), [0.1, 0.014, 0.022], M.gold, 0.01, [-0.1, 0, 0], 0.004), band("head", 0.022, 0.012, M.gold), cone(H(0, 0.31, 0.03), H(0, 0.27, -0.14), 0.016, 0.014, M.gold, 0.01));
      for (const s of q2) {
        c.hat.push(ell(H(s * 0.137, 0.185, 0.0), [0.018, 0.034, 0.034], M.gold, 0.003));
        for (let i = 0; i < 4; i++) c.hat.push(cone(H(s * 0.142, 0.19 + i * 0.006, -0.004 - i * 0.018), H(s * (0.185 + i * 0.004), 0.4 - i * 0.052, -0.07 - i * 0.045), 0.021, 0.006, i % 2 ? M.d : M.l, 0.003));
      }
    }, { hides: { ...all, fringe: false } }),
    piece(id("chest"), "chest", (c) => {
      surcoat(c, M.cloth, t ? M.clothD : M.clothD, t ? 0.52 : 0.42);
      if (t) {
        // placas de peito por cima da sobrecota, gola alta e faixa azul de honra
        c.torso.push(ell(P("chest2", 0, -0.005, 0.016), [0.206, 0.09, 0.148], M.m, 0.004), ell(P("chest", 0, 0.075, 0.03), [0.188, 0.085, 0.146], M.m, 0.02), cone(P("neck", 0, -0.06), P("neck", 0, -0.008, 0.002), 0.126, 0.096, M.m, 0.012), ring(P("neck", 0, -0.002, 0.002), 0.083, 0.015, M.gold, 0.004));
        sol(c, 0.075, 0.027, M.gold, M.gem);
      } else {
        c.torso.push(cone(P("neck", 0, -0.06), P("neck", 0, -0.01, 0.002), 0.124, 0.096, MAIL, 0.014), ring(P("neck", 0, -0.008, 0.002), 0.083, 0.013, M.gold, 0.004));
        sol(c, 0.045, 0.03, M.gold, M.gem);
      }
      sleeve(c, MAIL, M.gold);
      belt(c, t ? BLUD : LEATHER.d, M.gold, 0.155, t ? null : LEATHER.m);
      if (t) c.trim.push(cone(P("hips", 0.05, 0.04, 0.15), P("hips", 0.075, -0.12, 0.185), 0.014, 0.018, M.clothD, 0.004, { sz: 0.6 }));
    }, { slim: true, under: { shirt: MAIL, pants: MAIL } }),
    piece(id("shoulders"), "shoulders", (c) => {
      if (!t) {
        // disco redondo de bronze com sol, por cima da malha
        c.pad.push(ell(P("padL", 0.004, -0.016, 0), [0.1, 0.068, 0.104], MAIL, 0.012), carve(ell(P("padL", 0.02, -0.08, 0), [0.086, 0.05, 0.092], MAIL), 0.006), ell(P("padL", 0.034, 0.016, 0.02), [0.076, 0.05, 0.08], M.m, 0.003), paint(ell(P("padL", 0.034, -0.012, 0.02), [0.15, 0.011, 0.15], M.gold)), ell(P("padL", 0.05, 0.062, 0.024), [0.024, 0.014, 0.024], M.gold, 0.004));
        return;
      }
      // concha larga que abre em asa pra cima, com três penas de aço
      c.pad.push(ell(P("padL", 0.012, -0.004, 0), [0.122, 0.084, 0.126], M.m, 0.01), ell(P("padL", 0.056, -0.056, 0), [0.106, 0.05, 0.114], M.cloth, 0.002), carve(ell(P("padL", 0.044, -0.116, 0), [0.096, 0.06, 0.102], M.m), 0.004), paint(ell(P("padL", 0.02, -0.03, 0), [0.17, 0.012, 0.175], M.gold)), ell(P("padL", 0.03, 0.02, 0.108), [0.026, 0.026, 0.016], M.gold, 0.003), ell(P("padL", 0.03, 0.02, 0.12), [0.014, 0.014, 0.011], M.gem, 0));
      for (let i = 0; i < 3; i++) c.pad.push(cone(P("padL", 0.02 + i * 0.03, 0.05 - i * 0.014, -0.02 - i * 0.012), P("padL", 0.09 + i * 0.042, 0.15 - i * 0.055, -0.075 - i * 0.014), 0.028, 0.006, i % 2 ? M.gold : M.l, 0.004));
    }),
    piece(id("hands"), "hands", (c) => {
      c.arm.push(cone(P("foreArmL", 0, -0.03), P("handL", 0, 0.02), 0.064, 0.046, MAIL, 0.006), cone(P("foreArmL2", 0, 0.045), P("handL", 0, 0.014), t ? 0.078 : 0.066, 0.05, M.m, 0.004), band("foreArmL2", t ? 0.052 : 0.046, 0.011, M.gold), band("handL", 0.02, 0.01, M.gold));
      if (t) c.arm.push(box(P("foreArmL2", 0.064, 0.0, 0), [0.008, 0.05, 0.012], M.gold, 0.005, [0, 0, 0.3], 0.003));
      c.hand.length = 0, c.hand.push(...handPrims(t ? M.d : LEATHER.m, 1.09, M.m));
    }),
    piece(id("legs"), "legs", (c) => {
      trousers(c, MAIL, null);
      c.leg.push(cone(P("shinL", 0, -0.045, 0.002), P("shinL2", 0, -0.075, 0), 0.08, 0.061, t ? M.m : LEATHER.m, 0.004), ell(P("shinL", 0, 0.014, 0.032), [0.078, 0.068, 0.064], M.m, 0.003), band("shinL", -0.052, 0.011, M.gold));
      for (let i = 0; i < (t ? 5 : 0); i++) { const a = (i - 2) * 0.55; c.legTrim.push(cone(P("shinL", Math.sin(a) * 0.012, 0.014 + Math.cos(a) * 0.012, 0.094), P("shinL", Math.sin(a) * 0.05, 0.014 + Math.cos(a) * 0.05, 0.078), 0.008, 0.003, M.gold, 0.002)); }
      c.legTrim.push(ell(P("shinL", 0, 0.014, 0.096), [0.02, 0.02, 0.012], M.gold, 0.002));
    }, { under: { pants: MAIL } }),
    piece(id("feet"), "feet", (c) => { shoe(c, t ? M.m : LEATHER.m, "#33291f", 1.04); c.foot.push(ell(P("footL", 0, 0.014, 0.03), [0.07, 0.05, 0.07], M.m, 0.003), band("shinL2", 0.01, 0.011, M.gold)); if (t) c.foot.push(cone(P("toeL", 0, 0.01, 0.03), P("toeL", 0, 0.004, 0.09), 0.04, 0.014, M.l, 0.01)); }),
  ];
});

// ------------------------------------------------------------------ Guerreiro de ferro: placas de quina, bicos e carmesim
const G3: Metal = { m: "#a9b5c4", d: "#65758b", l: "#dfe7f0", gold: "#d9a544", goldD: "#96702a", cloth: "#a32a2c", clothD: "#6a181c", gem: "#d23a3a" };
markShiny(0.85, G3.m, G3.l, G3.gold), markShiny(0.5, G3.d);
const placas: Item[] = [
  piece("g3-chest", "chest", (c) => {
    vest(c, G3.d, 1.03);
    // peito em quina, com duas lâminas de barriga por baixo
    c.torso.push(ell(P("chest", 0, 0.06, 0.018), [0.216, 0.118, 0.15], G3.m, 0.01), ell(P("chest2", 0, 0.012, 0.006), [0.228, 0.106, 0.15], G3.m, 0.04), cone(P("chest2", 0, 0.05, 0.118), P("chest", 0, -0.02, 0.152), 0.02, 0.03, G3.m, 0.07), ell(P("spine2", 0, 0.03, 0.012), [0.172, 0.05, 0.138], G3.l, 0.002), ell(P("spine", 0, 0.04, 0.008), [0.156, 0.05, 0.126], G3.m, 0.002));
    for (const s of q2) c.torso.push(paint(box(P("chest", s * 0.075, 0.055, 0.16), [0.0095, 0.11, 0.1], G3.gold, 0.002, [0, 0, s * 0.62])));
    c.torso.push(paint(ell(P("chest", 0, -0.045, 0), [0.3, 0.0115, 0.3], G3.gold)), cone(P("neck", 0, -0.06), P("neck", 0, 0.0, 0.002), 0.126, 0.104, G3.m, 0.012), carve(ell(P("neck", 0, 0.012, 0.02), [0.078, 0.04, 0.084], G3.d), 0.004), ring(P("neck", 0, 0.0, 0.002), 0.094, 0.013, G3.gold, 0.004));
    c.leg.push(box(P("thighL", 0.034, 0.026, 0.066), [0.084, 0.042, 0.034], G3.m, 0.016, [0.1, 0.34, 0], 0.003), box(P("thighL", 0.042, -0.034, 0.07), [0.076, 0.036, 0.034], G3.d, 0.016, [0.06, 0.34, 0], 0.003), box(P("thighL", 0.048, -0.088, 0.07), [0.064, 0.032, 0.032], G3.m, 0.016, [0.02, 0.34, 0], 0.003));
    belt(c, LEATHER.d, G3.gold, 0.156);
    skirtOn(c, G3.cloth, G3.gold, 0.36, 0.142, 2, 0.1, [[-0.36, 0.36], [Math.PI - 0.6, Math.PI + 0.6]]);
  }, { slim: true, under: { shirt: MAIL } }),
  piece("g3-shoulders", "shoulders", (c) => {
    // três lâminas em degrau e um bico pra fora
    for (const [x, y, r, m] of [[0.07, -0.092, 0.092, G3.m], [0.044, -0.05, 0.106, G3.d], [0.01, -0.002, 0.118, G3.m]] as [number, number, number, string][]) c.pad.push(ell(P("padL", x, y, 0), [r, r * 0.62, r * 1.04], m, 0.003));
    c.pad.push(carve(ell(P("padL", 0.05, -0.155, 0), [0.092, 0.07, 0.1], G3.m), 0.004), cone(P("padL", 0.05, 0.03, 0), P("padL", 0.15, 0.105, -0.01), 0.04, 0.005, G3.l, 0.012), cone(P("padL", 0.08, -0.03, 0), P("padL", 0.165, 0.012, -0.006), 0.03, 0.005, G3.l, 0.01), paint(ell(P("padL", 0.01, -0.026, 0), [0.17, 0.0105, 0.17], G3.gold)), paint(ell(P("padL", 0.08, -0.118, 0), [0.13, 0.0115, 0.14], G3.gold)));
  }),
];

// ------------------------------------------------------------------ Caçadora: batedora do bosque
const MOSS = "#5d8a45", MOSSD = "#35552b", BARK = "#7a4e2e", BARKD = "#47301e";
const cacadora: Item[] = [
  piece("c1-chest", "chest", (c) => {
    vest(c, MOSS);
    // corpete de couro amarrado na frente, por cima da túnica verde
    c.torso.push(ell(P("spine2", 0, 0.035, 0.012), [0.137, 0.09, 0.13], BARK, 0.004), ell(P("spine", 0, 0.03, 0.01), [0.122, 0.085, 0.118], BARK, 0.02), paint(box(P("spine2", 0, 0.0, 0.16), [0.016, 0.2, 0.09], "#e6d8b6", 0.002)), paint(ell(P("chest2", 0, 0.115, 0.1), [0.05, 0.075, 0.1], c.a.skin)));
    for (let i = 0; i < 4; i++) { const y = 0.075 - i * 0.045, s = i % 2 ? 1 : -1; c.trim.push(cone(onTorso(c, "spine2", -0.024, y, 1, 0.003), onTorso(c, "spine2", 0.024, y + 0.018 * s, 1, 0.003), 0.0052, 0.0052, BARKD, 0.001)); }
    cowl(c, MOSS, MOSSD);
    sleeve(c, "#e6d8b6", "#c0ae84", 1.05);
    const line: [string, number, number][] = [["chest2", -0.15, 0.085], ["chest", -0.03, 0.03], ["spine", 0.12, 0.02]];
    strap(c, line, 0.0135, BARKD, 1), strap(c, line, 0.0135, BARKD, -1);
    belt(c, BARKD, GOLD, 0.136, BARK);
    skirtOn(c, MOSS, MOSSD, 0.24, 0.138, 5, 0.11);
  }, { slim: true, under: { shirt: "#e6d8b6" } }),
  piece("c1-shoulders", "shoulders", (c) => c.pad.push(ell(P("padL", 0, -0.012, 0), [0.086, 0.054, 0.09], BARK, 0.012), carve(ell(P("padL", 0.014, -0.066, 0), [0.074, 0.045, 0.08], BARK), 0.006), paint(ell(P("padL", 0.01, -0.032, 0), [0.14, 0.009, 0.14], BARKD)), cone(P("padL", 0.02, 0.03, 0.01), P("padL", 0.075, 0.005, 0.02), 0.012, 0.022, "#7fae5a", 0.004, { sz: 0.7 }), cone(P("padL", 0.02, 0.03, -0.02), P("padL", 0.07, 0.012, -0.04), 0.012, 0.02, "#7fae5a", 0.004, { sz: 0.7 }))),
  piece("c1-hands", "hands", (c) => { const k = ak(c); c.arm.push(cone(P("foreArmL", 0, -0.05), P("handL", 0, 0.03), 0.063 * k, 0.045 * k, BARK, 0.004), band("foreArmL", -0.05, 0.011, MOSS), band("handL", 0.03, 0.01, BARKD)); wraps("foreArmL", -0.085, -0.15, 3, 0.053, 0.045, BARKD, c.armTrim); bare(c); c.hand.push(paint(box(P("handL", 0, -0.02, 0.01), [0.1, 0.046, 0.1], BARK, 0.01))); }),
  piece("c1-legs", "legs", (c) => trousers(c, "#4f4a34", null), { under: { pants: "#4f4a34" } }),
  piece("c1-feet", "feet", (c) => {
    // bota de cano longo até o joelho, com boca virada
    shoe(c, BARK, "#33241a");
    const k = lk(c);
    c.leg.push(cone(P("shinL", 0, 0.0, 0), P("shinL2", 0, 0.0, 0), 0.079 * k, 0.068 * k, BARK, 0.006), cone(P("shinL", 0, 0.03, 0.004), P("shinL", 0, -0.012, 0.002), 0.093 * k, 0.086 * k, "#a87848", 0.004));
    for (const y of [-0.06, -0.12]) c.legTrim.push(ring(P("shinL", 0, y), 0.075 * k, 0.01, BARKD, 0.002));
  }),
];

// ------------------------------------------------------------------ Bárbaro: peito nu, peles e osso
const PELT = "#7b5636", PELTL = "#b48a5a", HIDE = "#5a3a24";
const barbaro: Item[] = [
  piece("b1-head", "head", (c) => {
    // tira de couro com osso na testa: a juba fica solta
    c.hat.push(ring(H(0, 0.2, -0.006), 0.119, 0.0155, HIDE, 0.004, { sz: 1.12 }), cone(H(-0.036, 0.204, 0.134), H(0.036, 0.204, 0.134), 0.0085, 0.0085, BONE, 0.003));
    for (const s of q2) c.hat.push(ell(H(s * 0.041, 0.211, 0.132), [0.011, 0.011, 0.011], BONE, 0.002), ell(H(s * 0.041, 0.197, 0.132), [0.011, 0.011, 0.011], BONE, 0.002));
  }),
  piece("b1-chest", "chest", (c) => {
    // correias cruzadas com argola de ferro, dente no pescoço, cinturão largo e tanga de pele
    const a: [string, number, number][] = [["chest2", 0.155, 0.085], ["chest", 0.0, 0.03], ["spine", -0.13, 0.03]], b = a.map(([o, x, y]) => [o, -x, y]) as typeof a;
    for (const s of q2) strap(c, a, 0.0175, HIDE, s), strap(c, b, 0.0175, HIDE, s);
    const o = onTorso(c, "chest", 0, 0.03, 1, 0.016);
    c.trim.push(ell(o, [0.034, 0.034, 0.01], IRON, 0.002), ell([o[0], o[1], o[2] + 0.008], [0.018, 0.018, 0.008], HIDE, 0));
    for (const [x, y] of [[-0.05, 0.062], [-0.018, 0.046], [0.018, 0.046], [0.05, 0.062]]) { const p = onTorso(c, "chest2", x, y, 1, 0.006); c.trim.push(cone(p, [p[0] * 1.02, p[1] - 0.036, p[2] + 0.004], 0.0095, 0.002, BONE, 0.001)); }
    c.torso.push(ell(P("hips", 0, 0.05), [0.158, 0.056, 0.13], HIDE, 0.006), band("hips", 0.088, 0.008, PELTL));
    belt(c, "#3e2818", IRON, 0.16);
    fur(c.trim, "hips", [0, 0.03, 0], 0.152, 0.13, 16, 0.07, 0.028, PELT, PELTL, 0.85);
    skirtOn(c, PELT, HIDE, 0.26, 0.15, 5, 0.1);
  }, { slim: true, open: true, under: { shirt: "pele" } }),
  piece("b1-shoulders", "shoulders", (c) => { c.pad.push(ell(P("padL", 0, -0.008, 0), [0.1, 0.062, 0.104], PELT, 0.012), carve(ell(P("padL", 0.016, -0.075, 0), [0.084, 0.05, 0.09], PELT), 0.006)); fur(c.pad, "padL", [0.018, 0.012, 0], 0.075, 0.08, 11, 0.075, 0.03, PELT, PELTL, 0.8); }),
  piece("b1-hands", "hands", (c) => { wraps("foreArmL", -0.05, -0.17, 6, 0.057, 0.044, "#c8b48c", c.armTrim); c.arm.push(band("foreArmL", -0.035, 0.012, HIDE)); bare(c, 1.04); }),
  piece("b1-legs", "legs", (c) => { trousers(c, "#6b4d34", null); fur(c.legTrim, "shinL", [0, 0.02, 0], 0.07, 0.07, 9, 0.05, 0.022, PELT, PELTL, 0.9); }, { under: { pants: "#6b4d34" } }),
  piece("b1-feet", "feet", (c) => { shoe(c, HIDE, "#2c1c12", 1.04); fur(c.legTrim, "shinL2", [0, 0.07, 0], 0.07, 0.07, 10, 0.06, 0.026, PELT, PELTL, 0.8); for (const y of [0.0, -0.055]) c.legTrim.push(ring(P("shinL2", 0, y), 0.068, 0.011, PELTL, 0.002)); }),
];

// ------------------------------------------------------------------ Mago: aprendiz de torre
const ROB = "#4d5f8c", ROBD = "#303d61", CORD = "#d8b46a";
const mago: Item[] = [
  piece("m1-head", "head", (c) => {
    // chapéu mole de ponta caída, com remendo
    c.hat.push(ell(H(0, 0.216, -0.005), [0.2, 0.0185, 0.205], ROB, 0.006), cone(H(0, 0.228, -0.012), H(-0.01, 0.35, -0.04), 0.127, 0.066, ROB, 0.012), cone(H(-0.01, 0.35, -0.04), H(-0.055, 0.42, -0.1), 0.066, 0.036, ROB, 0.02), cone(H(-0.055, 0.42, -0.1), H(-0.115, 0.4, -0.16), 0.036, 0.01, ROB, 0.02), carve(ell(H(0, 0.15, -0.01), [0.12, 0.068, 0.13], ROBD), 0.006), ring(H(0, 0.24, -0.012), 0.124, 0.0125, CORD, 0.004), box(H(0.05, 0.31, 0.055), [0.026, 0.024, 0.012], "#8a6a4a", 0.006, [-0.4, 0.5, 0.2], 0.002));
  }, { hides: { hair: true, locks: true } }),
  piece("m1-chest", "chest", (c) => {
    vest(c, ROB);
    c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.036, 0.4, 0.1], "#d9cdb2", 0.004)), paint(box(P("chest", 0, 0, 0.16), [0.0045, 0.4, 0.1], ROBD, 0.001)));
    cowl(c, ROBD, "#1f2944");
    longSleeve(c, ROB, CORD, 0.092);
    // corda na cintura com nó, livro preso do lado
    for (const y of [0.04, 0.062]) c.trim.push(ring(P("hips", 0, y), 0.149, 0.0105, CORD, 0.002, { sz: 0.84 }));
    c.trim.push(ell(P("hips", 0.045, 0.048, 0.134), [0.02, 0.022, 0.016], CORD, 0.004), cone(P("hips", 0.045, 0.04, 0.14), P("hips", 0.056, -0.09, 0.172), 0.008, 0.008, CORD, 0.002), cone(P("hips", 0.05, 0.04, 0.138), P("hips", 0.082, -0.06, 0.165), 0.008, 0.008, CORD, 0.002), ell(P("hips", 0.057, -0.1, 0.174), [0.013, 0.02, 0.013], shade(CORD, 0.75), 0.002));
    c.trim.push(box(P("hips", -0.168, -0.03, 0.05), [0.02, 0.058, 0.046], "#8e3a34", 0.006, [0, 0.2, 0.1], 0), box(P("hips", -0.17, -0.03, 0.054), [0.014, 0.052, 0.046], "#efe4c8", 0.003, [0, 0.2, 0.1], 0), box(P("hips", -0.176, -0.03, 0.05), [0.017, 0.012, 0.05], CORD, 0.004, [0, 0.2, 0.1], 0));
    skirtOn(c, ROB, CORD, 0.6, 0.146, 1, 0.15);
  }, { slim: true, under: { shirt: "#d9cdb2" } }),
  piece("m1-shoulders", "shoulders", (c) => c.pad.push(ell(P("padL", 0, -0.016, 0), [0.092, 0.058, 0.098], ROBD, 0.02), carve(ell(P("padL", 0.014, -0.072, 0), [0.08, 0.045, 0.088], ROBD), 0.006), paint(ell(P("padL", 0.01, -0.042, 0), [0.14, 0.01, 0.14], CORD)))),
  piece("m1-hands", "hands", (c) => { wraps("foreArmL2", -0.01, -0.07, 4, 0.043, 0.038, "#cbbd9c", c.armTrim); bare(c, 0.95); }),
  piece("m1-legs", "legs", (c) => trousers(c, "#3c4258", null), { under: { pants: "#3c4258" } }),
  piece("m1-feet", "feet", (c) => { shoe(c, "#6a5a4a", "#3a2c20"); c.foot.push(cone(P("toeL", 0, 0.0, 0.02), P("toeL", 0, 0.028, 0.088), 0.044, 0.012, "#6a5a4a", 0.02)); c.legTrim.push(ring(P("shinL2", 0, -0.05), 0.064, 0.011, CORD, 0.002)); }),
];

export const ROUPAS_CLASSE: Item[] = [...guerreiro, ...paladino, ...templo, ...placas, ...cacadora, ...barbaro, ...mago];

// ------------------------------------------------------------------ quem veste o quê
const T1 = { head: "gorro-couro", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" };
const T2 = { head: "elmo-bronze", chest: "couraca-bronze", shoulders: "ombreiras-bronze", hands: "manoplas-bronze", legs: "grevas-bronze", feet: "botas-bronze" };
const T3 = { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" };
const table = (...rows: [Record<string, string>, string][]) => Object.fromEntries(rows.flatMap(([t, p]) => Object.entries(t).map(([s, id]) => [id, `${p}-${s}`]))) as Record<string, string>;
const have = new Set(ROUPAS_CLASSE.map((i) => i.id));
const VESTE: Record<MainWeapon, Record<string, string>> = {
  greatsword: table([T1, "g1"], [T3, "g3"]),
  sword: table([T1, "p1"], [T2, "p2"], [T3, "p3"]),
  bow: table([T1, "c1"]),
  axe: table([T1, "b1"]),
  staff: table([T1, "m1"]),
  crozier: Object.fromEntries(Object.entries(T1).map(([s, id]) => [id, `${s}-couro1-l`])),
  lute: Object.fromEntries(Object.entries(T1).map(([s, id]) => [id, `${s}-couro1-d`])),
  daggers: Object.fromEntries(Object.entries(T1).map(([s, id]) => [id, `${s}-couro1-a`])),
};
let cortes: Set<string> | null = null;
const temCorte = (id: string) => (cortes ??= new Set(TRAJES.map((t) => t.id))).has(id);
// troca a peça genérica pela versão da classe (se ela tiver uma)
export function pecaDaClasse(w: MainWeapon, id: string): string {
  if (w === "sword" && id.endsWith("-g")) return id.slice(0, -1) + "p"; // placas dos trajes: corte do Paladino
  if (w === "crozier" && temCorte(id.replace(/(-m)?$/, "-l"))) return id.replace(/(-m)?$/, "-l"); // roupa de pano: corte do Clérigo
  if (w === "lute" && temCorte(id.replace(/(-c)?$/, "-d"))) return id.replace(/(-c)?$/, "-d"); // couro: corte do Bardo
  if (w === "daggers" && temCorte(id.replace(/(-c)?$/, "-a"))) return id.replace(/(-c)?$/, "-a"); // couro: corte do Ladino
  const v = VESTE[w][id];
  return v && (have.has(v) || temCorte(v)) ? v : id;
}
export function vestir(w: MainWeapon, eq: Equipment): Equipment {
  return Object.fromEntries(Object.entries(eq).map(([s, id]) => [s, id && pecaDaClasse(w, id)])) as Equipment;
}
