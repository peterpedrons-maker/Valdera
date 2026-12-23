import { LEATHER, belt, handPrims, mixc, onTorso, shade, strap, type Ctx, type Item } from "./gear";
import { P, restHead, skin, skirtCloth } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// Roupas da Caçadora (couro), do Bárbaro (peles) e do Mago (tecido), em duas faixas cada. Cada
// faixa tem recorte próprio: capuz simples → capuz de bico com máscara; gorro de javali com presas →
// cabeça de urso; chapéu mole → chapéu alto de veludo.

const IVORY = "#efe4c8";
markShiny(0.8, "#d8a84a", "#cdd6e0", "#d09a4a", "#b8c2ce", "#f0bd4a");
const shin = (c: Ctx) => (c.fem ? 0.92 : 1);

// colete que veste o tronco todo
export function vest(c: Ctx, m: string, k = 1) {
  const f = (c.fem ? 0.84 : 1) * k;
  c.torso.push(
    ell(P("hips", 0, 0.055), [0.142 * f, 0.05, 0.115], m, 0.03),
    ell(P("spine", 0, 0.035, 0.008), [0.136 * f, 0.1, 0.112], m, 0.06),
    ell(P("spine2", 0, 0.04, 0.01), [0.156 * f, 0.09, 0.124], m, 0.06),
    ell(P("chest", 0, 0.058, 0.016), [0.204 * f, 0.118, 0.146], m, 0.06),
    ell(P("chest2", 0, 0.01, 0.002), [0.216 * f, 0.102, 0.144], m, 0.06),
    cone(P("neck", 0.035, -0.032, -0.022), P("chest2", 0.19, 0.072, -0.006), 0.057, 0.064, m, 0.05),
    cone(P("neck", -0.035, -0.032, -0.022), P("chest2", -0.19, 0.072, -0.006), 0.057, 0.064, m, 0.05),
    ell(P("chest2", 0, 0.06, -0.05), [0.15, 0.075, 0.1], m, 0.05),
  );
  if (c.fem) for (const q of [1, -1]) c.torso.push(ell(P("chest2", q * 0.056, -0.045, 0.08), [0.068, 0.064, 0.062], m, 0.045));
}
export const skirtOn = (c: Ctx, col: string, edge: string, len: number, r: number, n: number, flare: number, arc?: [number, number][]) => {
  col = c.a.dye?.[col] ?? col, edge = c.a.dye?.[edge] ?? edge;
  const st = (Math.PI * 2) / n, G = n > 8 ? 0.012 : 0.03, long = len > 0.4;
  const panels = arc ?? Array.from({ length: n }, (_, i): [number, number] => (n === 1 ? [0, Math.PI * 2] : [(i - 0.5) * st + G, (i + 0.5) * st - G]));
  c.cloth.push(skin(skirtCloth(restHead("hips").y + 0.05, len, r, flare, long ? 0.88 : 0.84, panels, col, edge, 5), long ? ["hips", "thighL", "thighR", "shinL", "shinR"] : ["hips", "thighL", "thighR"], null, long ? 2.4 : 3));
};
// tufos de pelo em volta de um osso, apontando pra fora e pra baixo
export function fur(out: Prim[], bone: string, at: [number, number, number], rx: number, rz: number, n: number, len: number, r: number, a: string, b: string, drop = 0.8, from = 0, to = Math.PI * 2) {
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * (i + 0.5)) / n, s = Math.sin(t), k = Math.cos(t), l = len * (i % 2 ? 0.8 : 1);
    out.push(cone(P(bone, at[0] + s * rx * 0.8, at[1], at[2] + k * rz * 0.8), P(bone, at[0] + s * (rx + l * 0.5), at[1] - l * drop, at[2] + k * (rz + l * 0.5)), r, r * 0.18, i % 2 ? a : b, 0.008));
  }
}
const tusk = (out: Prim[], bone: string, a: [number, number, number], b: [number, number, number], d: [number, number, number], r: number) =>
  out.push(cone(P(bone, ...a), P(bone, ...b), r, r * 0.75, IVORY, 0.006), cone(P(bone, ...b), P(bone, ...d), r * 0.75, r * 0.12, IVORY, 0.006));

// ------------------------------------------------------------------ couro (Caçadora)
interface Hide { m: string; d: string; l: string; cloth: string; clothD: string; metal: string }
const COURO: Hide[] = [
  { m: "#8f5f38", d: "#57371f", l: "#b9824e", cloth: "#4a8a4e", clothD: "#2f5f38", metal: "#d8a84a" },
  { m: "#5a463a", d: "#33271f", l: "#8a705a", cloth: "#2f7484", clothD: "#1e4f5c", metal: "#cdd6e0" },
];
function quiver(c: Ctx, H: Hide, t: number) {
  // aljava nas costas, da cintura ao ombro direito, com as penas aparecendo
  const a = P("chest2", -0.14, 0.13, -0.2), b = P("spine", 0.06, 0.02, -0.175);
  c.trim.push(cone(b, a, 0.038, 0.052, H.m, 0.006), ring(a, 0.05, 0.013, t ? H.metal : H.l, 0.004), cone([b[0], b[1], b[2]], [b[0] + (b[0] - a[0]) * 0.06, b[1] + (b[1] - a[1]) * 0.06, b[2]], 0.04, 0.03, H.d, 0.004));
  const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], L = Math.hypot(...d);
  for (const [i, col] of ["#f0ead8", t ? "#5ab0c0" : "#d8483a", "#f0ead8", t ? "#2f7484" : "#5f9a4a"].entries()) {
    const o = (i - 1.5) * 0.02, k = 0.13 + (i % 2) * 0.03, p = (u: number): [number, number, number] => [a[0] + (d[0] / L) * u + o, a[1] + (d[1] / L) * u, a[2] + (i % 2 ? 0.014 : -0.012)];
    c.trim.push(cone(p(-0.02), p(k), 0.006, 0.006, "#c9a878", 0.002), ell(p(k * 0.8), [0.015, 0.034, 0.012], col, 0.002));
  }
}
const couro: Item[] = COURO.flatMap((H, t): Item[] => {
  const L = t ? 20 : 10, id = (s: string) => `${s}-couro${L}`, of = t ? "Couro Reforçado" : "Couro Batido";
  return [
    {
      id: id("head"), name: `Capuz de ${of}`, slot: "head", rarity: "comum", def: 3, hides: { hair: true, tail: true, locks: true, fringe: !t },
      build: (c) => {
        const G = H.cloth, D = H.clothD;
        c.hat.push(
          ell(P("head", 0, 0.172, -0.03), [0.146, 0.152, 0.155], G, 0.03),
          ell(P("head", 0, 0.03, -0.03), [0.135, 0.07, 0.13], G, 0.05),
          carve(ell(P("head", 0, 0.098, 0.13), [0.1, 0.112, 0.13], G), 0.012),
          paint(ell(P("head", 0, 0.098, 0.13), [0.115, 0.128, 0.145], D)),
        );
        if (t) {
          // capuz de bico na testa, máscara de couro no queixo e pena comprida
          c.hat.push(
            cone(P("head", 0, 0.29, 0.02), P("head", 0, 0.238, 0.165), 0.07, 0.014, G, 0.04),
            cone(P("head", 0, 0.26, -0.1), P("head", 0, 0.2, -0.3), 0.08, 0.012, G, 0.05),
            ell(P("head", 0, 0.035, 0.055), [0.088, 0.05, 0.086], D, 0.012),
            ell(P("head", 0, -0.02, 0.05), [0.1, 0.03, 0.086], D, 0.02),
            paint(ell(P("head", 0, 0.012, 0.1), [0.1, 0.064, 0.09], D)),
            cone(P("head", 0.13, 0.2, 0.0), P("head", 0.175, 0.31, -0.09), 0.012, 0.024, "#e8f0f2", 0.01),
            cone(P("head", 0.175, 0.31, -0.09), P("head", 0.165, 0.37, -0.23), 0.024, 0.004, "#7ac0cc", 0.01),
            ell(P("head", 0.136, 0.2, 0.008), [0.014, 0.02, 0.02], H.metal, 0.002),
          );
        } else c.hat.push(cone(P("head", 0, 0.25, -0.1), P("head", 0, 0.2, -0.26), 0.075, 0.016, G, 0.05));
        c.collar.push(ell(P("neck", 0, -0.045, -0.005), [0.17, 0.045, 0.14], G, 0.03), ell(P("neck", 0, -0.045, 0.125), [0.022, 0.022, 0.014], H.metal, 0));
      },
    },
    {
      id: id("chest"), name: `Colete de ${of}`, slot: "chest", rarity: "comum", def: 10, slim: true, under: { shirt: t ? "#3f5f66" : "#d8ccb0" },
      build: (c) => {
        const f = c.fem ? 0.84 : 1;
        vest(c, H.m);
        if (t) {
          // três lâminas de couro sobrepostas, gola alta e tachas de aço
          for (const [b, y, r, z] of [["chest", 0.03, 0.212, 0.156], ["spine2", 0.02, 0.17, 0.136], ["spine", 0.0, 0.152, 0.124]] as [string, number, number, number][]) c.torso.push(ell(P(b, 0, y, 0.014), [r * f, 0.058, z], b === "spine2" ? H.l : H.d, 0.003));
          c.torso.push(cone(P("neck", 0, -0.06), P("neck", 0, -0.005, 0.0), 0.1, 0.088, H.d, 0.014), ring(P("neck", 0, 0.004, 0.0), 0.084, 0.012, H.l, 0.004));
          for (const x of [-0.1, -0.05, 0.05, 0.1]) c.trim.push(ell(onTorso(c, "chest", x * f, 0.066, 1, 0.002), [0.0105, 0.0105, 0.008], H.metal, 0));
        } else {
          // decote em V amarrado com cordão
          for (const q of [1, -1]) c.torso.push(paint(cone(P("chest2", q * 0.05, 0.13, 0.11), P("chest", 0, 0.0, 0.16), 0.042, 0.01, H.d, 0)), paint(cone(P("chest2", q * 0.036, 0.13, 0.11), P("chest", 0, 0.018, 0.16), 0.032, 0.004, c.a.shirt, 0)));
          for (const y of [0.05, 0.085]) c.trim.push(cone(onTorso(c, "chest", -0.03, y, 1, 0.004), onTorso(c, "chest", 0.03, y + 0.014, 1, 0.004), 0.006, 0.006, H.l, 0.002));
        }
        // correia da aljava, na frente e atrás
        const line: [string, number, number][] = [["chest2", -0.15, 0.085], ["chest", -0.03, 0.03], ["spine", 0.12, 0.02]];
        strap(c, line, 0.016, H.d, 1);
        strap(c, line, 0.016, H.d, -1);
        c.trim.push(box(onTorso(c, "chest", -0.045, 0.045, 1, 0.014), [0.024, 0.022, 0.007], H.metal, 0.007, [0, -0.2, -0.7], 0));
        quiver(c, H, t);
        c.arm.push(ell(P("upperArmL", -0.016, -0.022), [0.077 * f, 0.05, 0.08 * f], H.m, 0.02));
        belt(c, H.d, H.metal, 0.148 * (c.fem ? 0.93 : 1), H.l);
        const r = 0.142 * (c.fem ? 0.97 : 1);
        if (t) {
          // abas compridas atrás, curtas na frente
          skirtOn(c, H.cloth, H.metal, 0.34, r, 4, 0.13, [[1.9, 3.05], [3.23, 4.38]]);
          skirtOn(c, H.m, H.l, 0.18, r + 0.004, 6, 0.095);
        } else {
          skirtOn(c, H.cloth, H.clothD, 0.23, r, 4, 0.1);
          skirtOn(c, H.m, H.l, 0.13, r + 0.006, 6, 0.08);
        }
      },
    },
    {
      id: id("shoulders"), name: `Ombreiras de ${of}`, slot: "shoulders", rarity: "comum", def: 4,
      build: (c) => {
        const B = t ? 1.06 : 0.94;
        c.pad.push(ell(P("padL", 0.004, -0.01, 0), [0.098 * B, 0.062, 0.1 * B], t ? H.d : H.l, 0.012), ell(P("padL", 0.036, -0.052, 0), [0.088 * B, 0.046, 0.096 * B], t ? H.l : H.m, 0.003));
        if (t) c.pad.push(ell(P("padL", 0.052, -0.09, 0), [0.078, 0.04, 0.088], H.d, 0.002));
        c.pad.push(carve(ell(P("padL", 0.02, t ? -0.145 : -0.105, 0), [0.082, 0.064, 0.09], H.m), 0.006), paint(ell(P("padL", 0.0, -0.034, 0), [0.15, 0.009, 0.15], t ? H.metal : H.d)));
        for (const z of [0.05, -0.05]) c.pad.push(ell(P("padL", 0.03, 0.032, z), [0.012, 0.012, 0.012], H.metal, 0));
      },
    },
    {
      id: id("hands"), name: `Braçadeiras de ${of}`, slot: "hands", rarity: "comum", def: 3,
      build: (c) => {
        const k = c.fem ? 0.84 : 1;
        c.arm.push(cone(P("foreArmL", 0, -0.045), P("handL", 0, 0.03), 0.068 * k, 0.046 * k, H.m, 0.004), paint(ell(P("foreArmL", 0, -0.046), [0.24, 0.012, 0.24], H.d)), paint(ell(P("handL", 0, 0.03), [0.24, 0.012, 0.24], H.d)));
        if (t) c.arm.push(box(P("foreArmL2", 0.042 * k, 0.03, 0), [0.012, 0.075, 0.034], H.l, 0.01, [0, 0, 0.06], 0.003), paint(ell(P("foreArmL2", 0.05, 0.03, 0), [0.03, 0.012, 0.06], H.metal)));
        for (const y of [-0.09, -0.14]) c.armTrim.push(ring(P("foreArmL", 0, y), (0.066 + (y + 0.052) * 0.13) * k, 0.0095, t ? H.metal : H.d, 0.002));
        c.hand.length = 0;
        c.hand.push(...handPrims(t ? H.d : c.a.skin, c.fem ? 0.9 : 1.06), paint(box(P("handL", 0, -0.02, 0.01), [0.1, 0.05, 0.1], H.d, 0.01)));
      },
    },
    {
      id: id("legs"), name: `Calça de ${of}`, slot: "legs", rarity: "comum", def: 5, under: { pants: t ? "#3a3f44" : "#5a5038" },
      build: (c) => {
        const k = shin(c), m = t ? "#454038" : "#6f6440";
        c.leg.push(cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.104 * k, 0.088 * k, m, 0.04), cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.01), 0.088 * k, 0.068 * k, m, 0.04), ell(P("shinL", 0, 0.01, 0.034), [0.064, t ? 0.074 : 0.058, 0.05], H.m, 0.006));
        // correias na coxa
        for (const y of t ? [-0.07, -0.12] : [-0.09]) c.legTrim.push(ring(P("thighL", 0, y), 0.1 * k, 0.012, H.d, 0.002));
        if (t) c.leg.push(paint(ell(P("shinL", 0, 0.012, 0.09), [0.03, 0.03, 0.05], H.metal)));
      },
    },
    {
      id: id("feet"), name: `Botas de ${of}`, slot: "feet", rarity: "comum", def: 3,
      build: (c) => {
        // cano alto e justo, com dobra larga
        const k = shin(c), S = shade(H.m, 0.5);
        c.foot.length = 0;
        c.foot.push(
          cone(P("shinL", 0, -0.09), P("footL", 0, 0.03), 0.075 * k, 0.06 * k, H.m, 0.02),
          ell(P("footL", 0, -0.002, 0.042), [0.065 * k, 0.052, 0.108 * k], H.m, 0.03),
          ell(P("toeL", 0, 0.002, 0.01), [0.062 * k, 0.043, 0.068 * k], t ? H.d : H.m, 0.02),
          ell(P("footL", 0, -0.05, 0.042), [0.062 * k, 0.014, 0.106 * k], S, 0.004),
          cone(P("shinL", 0, -0.06), P("shinL", 0, -0.115), 0.088 * k, 0.082 * k, t ? H.cloth : H.l, 0.004),
        );
        for (const y of t ? [0.02, -0.03, -0.08] : [-0.04]) c.legTrim.push(ring(P("shinL2", 0, y), (0.066 + y * 0.1) * k, 0.011, H.d, 0.002), box(P("shinL2", 0.05 * k, y, 0.045 * k), [0.014, 0.013, 0.007], H.metal, 0.005, [0, 0.76, 0], 0));
      },
    },
  ];
});

// ------------------------------------------------------------------ peles (Bárbaro)
interface Pelt { f: string; g: string; m: string; d: string; metal: string; kilt: string }
const PELE: Pelt[] = [
  { f: "#8a5a38", g: "#6a4228", m: "#a06a3e", d: "#5a3820", metal: "#d09a4a", kilt: "#7a3a28" },
  { f: "#5e4a40", g: "#423229", m: "#7a5a44", d: "#35271f", metal: "#b8c2ce", kilt: "#8a2a24" },
];
const SKIN = "#e2a47c";
const pele: Item[] = PELE.flatMap((H, t): Item[] => {
  const L = t ? 20 : 10, id = (s: string) => `${s}-pele${L}`, of = t ? "Urso" : "Javali";
  return [
    {
      id: id("head"), name: `Gorro de ${of}`, slot: "head", rarity: "comum", def: 4, hides: { hair: true, locks: true, fringe: true },
      build: (c) => {
        c.hat.push(ell(P("head", 0, 0.215, -0.025), [0.138, 0.112, 0.148], H.f, 0.03), carve(ell(P("head", 0, 0.1, 0.09), [0.15, 0.1, 0.14], H.f), 0.012));
        fur(c.hat, "head", [0, 0.19, -0.02], 0.125, 0.135, 11, 0.09, 0.034, H.g, H.f, 0.8, 0.95, Math.PI * 2 - 0.95);
        if (t) {
          // a cabeça do urso por cima da dele: focinho, orelhas, olhos e os dentes de cima na testa
          c.hat.push(
            ell(P("head", 0, 0.3, 0.0), [0.125, 0.085, 0.13], H.f, 0.03),
            ell(P("head", 0, 0.285, 0.135), [0.066, 0.048, 0.085], mixc(H.f, "#c8a078", 0.45), 0.025),
            ell(P("head", 0, 0.312, 0.212), [0.026, 0.018, 0.018], "#1c1412", 0.004),
          );
          for (const q of [1, -1]) {
            c.hat.push(ell(P("head", q * 0.098, 0.372, -0.02), [0.042, 0.044, 0.024], H.f, 0.014), paint(ell(P("head", q * 0.1, 0.372, 0.004), [0.026, 0.028, 0.02], "#b08060")), ell(P("head", q * 0.05, 0.338, 0.098), [0.014, 0.012, 0.012], "#1c1412", 0));
            c.hat.push(cone(P("head", q * 0.044, 0.25, 0.19), P("head", q * 0.046, 0.2, 0.185), 0.0115, 0.002, IVORY, 0.002), cone(P("head", q * 0.018, 0.246, 0.205), P("head", q * 0.018, 0.215, 0.203), 0.008, 0.002, IVORY, 0.002));
          }
        } else {
          // crina arrepiada e presas de javali viradas pra cima
          for (let i = 0; i < 6; i++) c.hat.push(cone(P("head", 0, 0.29 + (i < 2 ? i * 0.015 : 0.02 - i * 0.012), 0.08 - i * 0.05), P("head", 0, 0.385 - i * 0.012, 0.05 - i * 0.062), 0.024, 0.004, i % 2 ? H.g : "#3a2418", 0.01));
          for (const q of [1, -1]) tusk(c.hat, "head", [q * 0.112, 0.19, 0.075], [q * 0.158, 0.2, 0.13], [q * 0.15, 0.275, 0.16], 0.0165);
          c.hat.push(paint(ell(P("head", 0, 0.192, 0.0), [0.3, 0.014, 0.3], H.d)));
        }
      },
    },
    {
      id: id("chest"), name: `Colete de ${of}`, slot: "chest", rarity: "comum", def: 11, open: true, slim: true, under: { shirt: SKIN },
      build: (c) => {
        const f = c.fem ? 0.84 : 1;
        if (t) {
          // colete de pelo aberto no peito
          vest(c, H.f, 1.03);
          for (const q of [1, -1]) c.torso.push(paint(cone(P("chest2", q * 0.045, 0.13, 0.12), P("spine", 0, 0.0, 0.16), 0.055, 0.045, SKIN, 0)));
          fur(c.collar, "chest2", [0, 0.1, -0.02], 0.15, 0.12, 13, 0.13, 0.046, H.g, H.f, 0.55, 0.55, Math.PI * 2 - 0.55);
          // colar de garras
          for (let i = -2; i <= 2; i++) {
            const e = onTorso(c, "chest2", i * 0.03, 0.045 + Math.abs(i) * 0.017, 1, 0.006);
            c.trim.push(cone(e, [e[0], e[1] - 0.045, e[2] + 0.01], 0.011, 0.002, IVORY, 0.003));
          }
          strap(c, [["chest2", 0.085, 0.09], ["chest2", 0, 0.05], ["chest2", -0.085, 0.09]], 0.007, H.d);
        } else {
          // peito nu, correias cruzadas e argola de bronze
          c.torso.push(ell(P("spine", 0, 0.0, 0.008), [0.136 * f, 0.055, 0.114], H.m, 0.02));
          for (const q of [1, -1]) for (const s of [1, -1]) strap(c, [["chest2", q * 0.15, 0.085], ["chest", 0.0, 0.05], ["spine", q * -0.13, 0.02]], 0.017, H.d, s);
          c.trim.push(ring(onTorso(c, "chest", 0, 0.05, 1, 0.012), 0.032, 0.0095, H.metal, 0.002), ell(onTorso(c, "chest", 0, 0.05, 1, 0.008), [0.024, 0.024, 0.01], H.d, 0));
          fur(c.collar, "chest2", [0, 0.105, -0.03], 0.13, 0.1, 10, 0.1, 0.038, H.g, H.f, 0.5, 0.75, Math.PI * 2 - 0.75);
        }
        // cinto de lutador com disco e saiote de pelo
        belt(c, H.d, H.metal, 0.156);
        const z = 0.156 * 0.84 + 0.03;
        c.trim.push(ell(P("hips", 0, 0.05, z), [0.05, 0.05, 0.014], H.metal, 0.004), ell(P("hips", 0, 0.05, z + 0.01), [0.026, 0.026, 0.012], t ? "#8a2a24" : H.d, 0));
        skirtOn(c, H.kilt, H.metal, t ? 0.32 : 0.27, 0.144, 2, 0.1, [[-0.42, 0.42], [Math.PI - 0.5, Math.PI + 0.5]]);
        skirtOn(c, H.f, H.g, t ? 0.24 : 0.19, 0.15, 6, 0.12);
      },
    },
    {
      id: id("shoulders"), name: `Ombreiras de ${of}`, slot: "shoulders", rarity: "comum", def: 5,
      build: (c) => {
        const B = t ? 1.12 : 0.95;
        c.pad.push(ell(P("padL", 0.012, -0.008, 0), [0.11 * B, 0.076 * B, 0.114 * B], H.f, 0.012));
        fur(c.pad, "padL", [0.03, -0.012, 0], 0.085 * B, 0.09 * B, 9, 0.105 * B, 0.036, H.g, H.f, 0.85, -0.5, Math.PI + 0.5);
        if (t) {
          // garras de urso por cima e placa de ferro
          for (const z of [-0.045, 0, 0.045]) c.pad.push(cone(P("padL", 0.06, 0.05, z), P("padL", 0.13, 0.04, z * 1.3), 0.02, 0.013, IVORY, 0.006), cone(P("padL", 0.13, 0.04, z * 1.3), P("padL", 0.165, -0.015, z * 1.4), 0.013, 0.002, IVORY, 0.006));
          c.pad.push(ell(P("padL", 0.01, 0.058, 0), [0.06, 0.026, 0.07], H.metal, 0.004));
        } else {
          tusk(c.pad, "padL", [0.05, 0.03, 0.05], [0.12, 0.065, 0.06], [0.14, 0.14, 0.05], 0.017);
          c.pad.push(paint(ell(P("padL", 0.0, 0.034, 0), [0.15, 0.011, 0.15], H.d)));
        }
      },
    },
    {
      id: id("hands"), name: `Braçadeiras de ${of}`, slot: "hands", rarity: "comum", def: 4,
      build: (c) => {
        const k = c.fem ? 0.84 : 1;
        c.arm.push(cone(P("foreArmL", 0, -0.05), P("handL", 0, 0.026), 0.072 * k, 0.05 * k, H.m, 0.004));
        fur(c.armTrim, "foreArmL", [0, -0.036, 0], 0.066 * k, 0.066 * k, 8, 0.062, 0.022, H.g, H.f, 0.7);
        for (const y of t ? [-0.1, -0.135] : [-0.115]) c.armTrim.push(ring(P("foreArmL", 0, y), 0.062 * k, t ? 0.013 : 0.0105, t ? H.metal : H.d, 0.002));
        if (t) for (const y of [-0.1, -0.135]) c.armTrim.push(cone(P("foreArmL", 0.066, y, 0), P("foreArmL", 0.1, y + 0.006, 0), 0.012, 0.002, H.metal, 0.003));
        c.hand.length = 0;
        c.hand.push(...handPrims(c.a.skin, 1.12), paint(box(P("handL", 0, -0.016, 0.01), [0.1, 0.05, 0.1], H.d, 0.01)));
      },
    },
    {
      id: id("legs"), name: `Calça de ${of}`, slot: "legs", rarity: "comum", def: 6, under: { pants: t ? "#4a3a30" : "#6a4a30" },
      build: (c) => {
        const k = shin(c), m = t ? "#54402f" : "#7a5636";
        c.leg.push(cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.108 * k, 0.094 * k, m, 0.04), cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.01), 0.094 * k, 0.074 * k, m, 0.04), ell(P("shinL", 0, 0.014, 0.034), [0.072, 0.066, 0.056], t ? H.metal : H.m, 0.004));
        // tiras de couro trançadas na coxa
        for (const y of [-0.05, -0.1]) c.legTrim.push(ring(P("thighL", 0, y), 0.104 * k, 0.0125, H.d, 0.002));
        if (t) c.legTrim.push(cone(P("shinL", 0, 0.014, 0.085), P("shinL", 0, 0.03, 0.13), 0.018, 0.003, H.metal, 0.004));
      },
    },
    {
      id: id("feet"), name: `Botas de ${of}`, slot: "feet", rarity: "comum", def: 4,
      build: (c) => {
        const k = shin(c);
        c.foot.length = 0;
        c.foot.push(
          cone(P("shinL", 0, -0.11), P("footL", 0, 0.03), 0.082 * k, 0.07 * k, H.f, 0.02),
          ell(P("footL", 0, 0.0, 0.04), [0.074 * k, 0.058, 0.116 * k], H.m, 0.03),
          ell(P("toeL", 0, 0.004, 0.01), [0.07 * k, 0.048, 0.07 * k], t ? H.metal : H.m, t ? 0.004 : 0.03),
          ell(P("footL", 0, -0.05, 0.042), [0.068 * k, 0.016, 0.112 * k], "#33291f", 0.004),
        );
        fur(c.legTrim, "shinL", [0, -0.09, 0], 0.076 * k, 0.076 * k, 9, 0.075, 0.026, H.g, H.f, 0.8);
        for (const y of [0.005, -0.055]) c.legTrim.push(ring(P("shinL2", 0, y), 0.072 * k, 0.011, H.d, 0.002));
      },
    },
  ];
});

// ------------------------------------------------------------------ tecido (Mago)
interface Weave { m: string; d: string; trim: string; sash: string; gem: string }
const TECIDO: Weave[] = [
  { m: "#4f86a8", d: "#345c78", trim: "#eadfc2", sash: "#c8743a", gem: "#ffb84a" },
  { m: "#6a3a9c", d: "#41206a", trim: "#f0bd4a", sash: "#a8303a", gem: "#5ae0ff" },
];
const tecido: Item[] = TECIDO.flatMap((H, t): Item[] => {
  const L = t ? 20 : 10, id = (s: string) => `${s}-tecido${L}`, of = t ? "Veludo" : "Linho";
  return [
    {
      id: id("head"), name: `Chapéu de ${of}`, slot: "head", rarity: "comum", def: 2, hides: { hair: true, locks: true, fringe: true },
      build: (c) => {
        const k = t ? 1.08 : 1, y = 0.232;
        c.hat.push(
          // aba larga, um pouco caída dos lados
          ell(P("head", 0, y, -0.012), [0.232 * k, 0.02, 0.226 * k], H.m, 0.012),
          ell(P("head", 0, 0.27, -0.025), [0.13, 0.075, 0.138], H.m, 0.03),
          carve(ell(P("head", 0, 0.14, -0.02), [0.21, 0.082, 0.21], H.d), 0.006),
          paint(ring(P("head", 0, y, -0.012), 0.222 * k, 0.017, H.trim)),
          paint(ell(P("head", 0, 0.282, -0.02), [0.17, t ? 0.021 : 0.017, 0.18], t ? H.trim : H.sash)),
        );
        if (t) c.hat.push(cone(P("head", 0, 0.29, -0.03), P("head", 0.01, 0.44, -0.07), 0.115, 0.062, H.m, 0.03), cone(P("head", 0.01, 0.44, -0.07), P("head", 0.03, 0.55, -0.15), 0.062, 0.034, H.m, 0.03), cone(P("head", 0.03, 0.55, -0.15), P("head", 0.04, 0.53, -0.27), 0.034, 0.008, H.m, 0.03), ell(P("head", 0.04, 0.525, -0.285), [0.02, 0.02, 0.02], H.trim, 0.002), ell(P("head", 0, 0.284, 0.115), [0.026, 0.032, 0.016], H.trim, 0.003), ell(P("head", 0, 0.284, 0.126), [0.016, 0.021, 0.013], H.gem, 0));
        else c.hat.push(cone(P("head", 0, 0.29, -0.03), P("head", 0.02, 0.38, -0.09), 0.112, 0.07, H.m, 0.04), cone(P("head", 0.02, 0.38, -0.09), P("head", 0.07, 0.36, -0.2), 0.07, 0.022, H.m, 0.04), box(P("head", 0.05, 0.282, 0.108), [0.02, 0.022, 0.008], H.trim, 0.006, [0, 0.4, 0.2], 0));
      },
    },
    {
      id: id("chest"), name: `Túnica de ${of}`, slot: "chest", rarity: "comum", def: 6,
      build: (c) => {
        const f = c.fem ? 0.86 : 1, len = t ? 0.68 : 0.54;
        c.longSkirt = true;
        c.torso.push(
          ell(P("spine", 0, 0.04, 0.01), [0.14 * f, 0.1, 0.118], H.m, 0.06),
          ell(P("spine2", 0, 0.04, 0.01), [0.154 * f, 0.09, 0.126], H.m, 0.06),
          ell(P("chest", 0, 0.05, 0.02), [0.2 * f, 0.116, 0.144], H.m, 0.06),
          ell(P("chest2", 0, 0.01, 0.01), [0.214 * f, 0.104, 0.142], H.m, 0.06),
          ring(P("neck", 0, -0.02), 0.09, t ? 0.036 : 0.026, H.d, 0.02, { sz: 0.94 }),
          paint(box(P("spine2", 0, 0.05, 0.16), [t ? 0.034 : 0.05, 0.2, 0.1], H.trim, 0.004)),
          paint(box(P("spine2", 0, 0.05, 0.16), [t ? 0.022 : 0.038, 0.2, 0.1], t ? H.d : mixc(H.trim, "#ffffff", 0.3), 0.004)),
        );
        // faixa na cintura com a ponta solta; no veludo, cinto de ouro com pedra
        c.trim.push(ring(P("spine", 0, -0.03), 0.142 * f, 0.024, H.sash, 0.006, { sz: 0.84 }));
        const z = 0.142 * f * 0.86;
        if (t) c.trim.push(ell(P("spine", 0, -0.03, z), [0.034, 0.034, 0.016], H.trim, 0.003), ell(P("spine", 0, -0.03, z + 0.012), [0.02, 0.02, 0.012], H.gem, 0));
        else c.trim.push(ell(P("spine", 0.07, -0.035, z * 0.92), [0.022, 0.026, 0.02], shade(H.sash, 0.8), 0.006), cone(P("spine", 0.07, -0.05, z * 0.95), P("hips", 0.085, -0.06, z + 0.03), 0.014, 0.024, H.sash, 0.006, { sz: 0.5 }), box(P("hips", -0.13, 0.0, 0.09), [0.034, 0.04, 0.018], LEATHER.m, 0.01, [0, -0.9, 0], 0));
        // mangas que abrem no punho
        const w = t ? 0.112 : 0.09;
        c.arm.push(
          cone(P("upperArmL", 0, -0.01), P("upperArmL2", 0, -0.06), 0.076 * f, 0.066 * f, H.m, 0.04),
          cone(P("upperArmL2", 0, -0.06), P("foreArmL", 0, 0.0), 0.066 * f, 0.062 * f, H.m, 0.03),
          cone(P("foreArmL", 0, 0.0), P("foreArmL2", 0, -0.075), 0.064 * f, w, H.m, 0.03),
          carve(cone(P("foreArmL2", 0, -0.02), P("foreArmL2", 0, -0.13), 0.06, w, H.d), 0.01),
          paint(ell(P("foreArmL2", 0, -0.066), [0.24, 0.016, 0.24], H.trim)),
        );
        skirtOn(c, H.d, H.trim, len, 0.135 * f, 1, t ? 0.22 : 0.17);
        skirtOn(c, H.m, H.trim, len - 0.05, 0.143 * f, 1, t ? 0.225 : 0.175, [[-0.4, 0.4]]);
      },
    },
    {
      id: id("shoulders"), name: `Mantelete de ${of}`, slot: "shoulders", rarity: "comum", def: 3,
      build: (c) => {
        c.pad.push(ell(P("padL", 0.0, -0.01, 0), [0.108, 0.066, 0.114], H.d, 0.02), carve(ell(P("padL", 0.02, -0.075, 0), [0.09, 0.05, 0.1], H.d), 0.006), paint(ell(P("padL", 0.02, -0.036, 0), [0.15, 0.012, 0.15], H.trim)));
        c.collar.push(ell(P("chest2", 0, 0.095, -0.02), [0.19, 0.05, 0.14], H.d, 0.03));
        if (t) {
          // gola alta aberta atrás da cabeça
          c.torso.push(cone(P("chest2", 0, 0.1, -0.075), P("neck2", 0, 0.06, -0.125), 0.1, 0.135, H.d, 0.02, { sz: 0.5 }), carve(cone(P("chest2", 0, 0.12, -0.02), P("neck2", 0, 0.09, -0.06), 0.085, 0.125, H.d), 0.01));
          c.collar.push(ell(P("chest2", 0, 0.085, 0.13), [0.026, 0.026, 0.014], H.trim, 0.003), ell(P("chest2", 0, 0.085, 0.142), [0.015, 0.015, 0.01], H.gem, 0));
          c.pad.push(ell(P("padL", 0.03, 0.034, 0.05), [0.017, 0.017, 0.014], H.trim, 0));
        } else c.collar.push(ell(P("chest2", 0, 0.085, 0.125), [0.018, 0.018, 0.012], H.sash, 0));
      },
    },
    {
      id: id("hands"), name: `Luvas de ${of}`, slot: "hands", rarity: "comum", def: 2,
      build: (c) => {
        const k = c.fem ? 0.84 : 1, g = t ? "#efe6f6" : "#d8c8a4";
        c.arm.push(cone(P("foreArmL2", 0, 0.03), P("handL", 0, 0.02), 0.05 * k, 0.054 * k, g, 0.015), paint(ell(P("handL", 0, 0.03), [0.24, 0.011, 0.24], t ? H.trim : H.sash)));
        c.hand.length = 0;
        c.hand.push(...handPrims(g, c.fem ? 0.9 : 1.06));
        if (t) c.armTrim.push(ell(P("handL", 0.044, -0.03, 0.01), [0.01, 0.016, 0.016], H.gem, 0));
      },
    },
    {
      id: id("legs"), name: `Calça de ${of}`, slot: "legs", rarity: "comum", def: 3, under: { pants: H.d },
      build: (c) => {
        const k = shin(c);
        c.leg.push(cone(P("thighL", 0, 0.0), P("shinL", 0, 0.0), 0.1 * k, 0.082 * k, H.d, 0.04), cone(P("shinL", 0, 0.0), P("shinL2", 0, -0.02), 0.082 * k, 0.074 * k, H.d, 0.03), paint(ell(P("shinL2", 0, -0.02), [0.15, 0.012, 0.15], H.trim)));
      },
    },
    {
      id: id("feet"), name: `Sapatos de ${of}`, slot: "feet", rarity: "comum", def: 2,
      build: (c) => {
        const m = t ? H.d : "#8a5a3a";
        c.foot.length = 0;
        c.foot.push(cone(P("shinL2", 0, -0.07), P("footL", 0, 0.03), 0.056, 0.06, m, 0.03), ell(P("footL", 0, -0.004, 0.05), [0.064, 0.05, 0.112], m, 0.03), cone(P("toeL", 0, -0.002, 0.0), P("toeL", 0, t ? 0.036 : 0.012, t ? 0.088 : 0.07), 0.05, t ? 0.01 : 0.02, m, 0.03), ell(P("footL", 0, -0.048, 0.044), [0.06, 0.013, 0.104], "#33291f", 0.003), paint(ell(P("footL", 0, 0.04), [0.24, 0.012, 0.24], H.trim)));
      },
    },
  ];
});

export const ROUPAS: Item[] = [...couro, ...pele, ...tecido];
