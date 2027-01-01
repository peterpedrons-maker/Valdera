import { belt, capeBody, handPrims, naCapa, onTorso, pontoCapa, shade, strap, type Ctx, type Item } from "./gear";
import { longSleeve, shoe, trousers } from "./gear-classe";
import { fur, skirtOn, vest } from "./gear-outras";
import { P } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";
import type { ClassId } from "../sim/types";

// FANTASIA DE NATAL (fim de ano de 2026, pedido do dono): uma por classe. Só aparência. Quem veste mostra estas peças no lugar das que estão no corpo (trajeDe, em aparencia.ts)
const H = (x: number, y: number, z: number) => P("head", x, y, z), Q = [1, -1], PI = Math.PI;
const VERM = "#c42a30", VERMD = "#8a1a22", VERDE = "#2f8a4a", VERDED = "#1d5c34", NEVE = "#f7f5f0", OURO = "#f2c04a", PRETO = "#26222a", GENG = "#b9743c", GENGD = "#8f5428", GLACE = "#fff8f0";
markShiny(0.8, OURO);
const tudo = { hair: true, tail: true, locks: true };
const ak = (c: Ctx) => (c.fem ? 0.84 : 1), lk = (c: Ctx) => (c.fem ? 0.92 : 1);
// barra de pelo branco, com uns gomos pra não parecer um tubo
const pelo = (b: string, y: number, r: number, g = 0.024, sz = 1, n = 9): Prim[] => [ring(P(b, 0, y), r, g, NEVE, 0.006, { sz }), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return ell(P(b, Math.sin(a) * r, y + (i % 2 ? 0.004 : -0.004), Math.cos(a) * r * sz), [g * 1.12, g * 1.06, g * 1.12], NEVE, 0.01); })];
const guizo = (p: [number, number, number], r = 0.02): Prim[] => [ell(p, [r, r, r], OURO, 0), ring(p, r * 0.96, r * 0.16, shade(OURO, 0.7), 0.001)];
const bolinha = (p: [number, number, number], r: number, col: string): Prim => ell(p, [r, r, r], col, 0);
// gorro com a ponta caída pro lado e pompom
function gorro(c: Ctx, col: string, q = 1) {
  c.hat.push(ell(H(0, 0.215, -0.008), [0.136, 0.07, 0.146], col, 0.02), cone(H(0, 0.2, -0.012), H(q * 0.012, 0.325, -0.03), 0.136, 0.084, col, 0.02), cone(H(q * 0.012, 0.325, -0.03), H(q * 0.1, 0.385, -0.05), 0.082, 0.05, col, 0.03), cone(H(q * 0.1, 0.385, -0.05), H(q * 0.19, 0.3, -0.05), 0.05, 0.026, col, 0.02), ell(H(q * 0.2, 0.258, -0.05), [0.043, 0.043, 0.043], NEVE, 0.004));
  c.hat.push(ring(H(0, 0.19, -0.01), 0.128, 0.032, NEVE, 0.006, { sz: 1.08 }), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * PI * 2; return ell(H(Math.sin(a) * 0.132, 0.19 + (i % 2 ? 0.005 : -0.005), -0.01 + Math.cos(a) * 0.142), [0.034, 0.033, 0.034], NEVE, 0.012); }));
}
// o que aparece do cabelo por baixo do chapéu de aba: quem é careca continua careca; cabelo comprido desce pelas costas e pelos lados
function cabeloBaixo(c: Ctx) {
  const k = c.a.hair; if (k === "none" || k === "calvo") return;
  const a = c.a.hair1, e = shade(a, 0.8), ate = k === "short" || k === "swept" ? 0.09 : k === "longo" ? -0.17 : -0.02;
  c.hair.push(ell(H(0, 0.158, -0.03), [0.11, 0.1, 0.117], e, 0.02));
  for (let i = 0; i < 9; i++) { const t = (i / 8) * 2 - 1, g = PI + t * 1.75, x = Math.sin(g), z = Math.cos(g), y = ate + Math.abs(t) * 0.05; c.hair.push(cone(H(x * 0.1, 0.2, -0.02 + z * 0.1), H(x * 0.118, 0.1, -0.025 + z * 0.118), 0.03, 0.03, i % 2 ? a : e, 0.02), cone(H(x * 0.118, 0.1, -0.025 + z * 0.118), H(x * 0.115, Math.min(y, 0.07), -0.03 + z * 0.125), 0.03, 0.011, i % 2 ? a : e, 0.02)); }
}
// floco ou estrela de seis pontas, chapado na frente do corpo
const floco = (e: [number, number, number], r: number, col: string): Prim[] => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2, x = Math.sin(a), y = Math.cos(a); return [cone([e[0], e[1], e[2]], [e[0] + x * r, e[1] + y * r, e[2]], r * 0.11, r * 0.07, col, 0.001), cone([e[0] + x * r * 0.6, e[1] + y * r * 0.6, e[2]], [e[0] + Math.sin(a + 0.45) * r * 0.92, e[1] + Math.cos(a + 0.45) * r * 0.92, e[2]], r * 0.07, r * 0.045, col, 0.001), cone([e[0] + x * r * 0.6, e[1] + y * r * 0.6, e[2]], [e[0] + Math.sin(a - 0.45) * r * 0.92, e[1] + Math.cos(a - 0.45) * r * 0.92, e[2]], r * 0.07, r * 0.045, col, 0.001)]; }).flat();
const estrela = (e: [number, number, number], r: number, col: string, n = 5): Prim[] => [ell(e, [r * 0.42, r * 0.42, r * 0.24], col, 0.004), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return cone(e, [e[0] + Math.sin(a) * r, e[1] + Math.cos(a) * r, e[2]], r * 0.34, r * 0.04, col, 0.004, { sz: 0.6 }); })];
const luva = (c: Ctx, col: string, k = 1.1) => { c.hand.length = 0; c.hand.push(...handPrims(col, (c.fem ? 0.92 : 1) * k)); };
const meia = (c: Ctx, a: string, b: string) => { const k = lk(c); trousers(c, a, null); for (let i = 0; i < 9; i++) { const perna = i < 4, y = perna ? 0 - i * 0.048 : 0 - (i - 4) * 0.044, r = perna ? 0.105 - i * 0.006 : 0.074 - (i - 4) * 0.002; c.leg.push(paint(ell(P(perna ? "thighL" : "shinL", 0, perna ? -0.03 + y : -0.01 + y), [r * 1.5 * k, 0.012, r * 1.5 * k], b))); } };
const frente = (c: Ctx, col: string, w = 0.03) => c.torso.push(paint(box(P("chest", 0, -0.06, 0.16), [w, 0.5, 0.13], col, 0.01)));
const botoes = (c: Ctx, col: string, r = 0.013, x = 0) => { for (const [b, y] of [["chest2", 0.02], ["chest", 0.03], ["spine2", 0.05], ["spine2", -0.02]] as const) for (const q of x ? Q : [1]) c.trim.push(bolinha(onTorso(c, b, q * x, y, 1, 0.004), r, col)); };
const gola = (c: Ctx, r = 0.122) => c.collar.push(...pelo("neck", -0.045, r, 0.033, 0.88, 10));

type Pecas = Partial<Record<"head" | "chest" | "shoulders" | "hands" | "legs" | "feet" | "back", ((c: Ctx) => void) | [(c: Ctx) => void, Partial<Item>?]>>;
const CONJ: Record<ClassId, Pecas> = {
  // GUARDA DO TRENÓ: farda vermelha de gala, alamares dourados, calça verde
  guerreiro: {
    head: [(c) => { gorro(c, VERM); c.hat.push(...estrela(H(0, 0.19, 0.166), 0.036, OURO)); }, { hides: { ...tudo, fringe: true } }],
    chest: [(c) => { vest(c, VERM); longSleeve(c, VERM, NEVE, 0.068); gola(c, 0.112); for (let i = 0; i < 4; i++) { const b = i < 2 ? "chest" : "spine2", y = i < 2 ? 0.075 - i * 0.06 : 0.055 - (i - 2) * 0.06; c.trim.push(...Q.flatMap((q) => [cone(onTorso(c, b, 0.012 * q, y, 1, 0.003), onTorso(c, b, (0.088 - i * 0.008) * q, y + 0.012, 1, 0.003), 0.0075, 0.0055, OURO, 0.001), bolinha(onTorso(c, b, (0.092 - i * 0.008) * q, y + 0.012, 1, 0.004), 0.011, OURO)])); } belt(c, PRETO, OURO); skirtOn(c, VERM, NEVE, 0.21, 0.15, 6, 0.1); }, { slim: true, under: { shirt: VERM } }],
    shoulders: (c) => { c.pad.push(ell(P("padL", 0.012, -0.002, 0), [0.1, 0.04, 0.1], OURO, 0.006)); fur(c.pad, "padL", [0.022, -0.012, 0], 0.088, 0.088, 13, 0.07, 0.016, NEVE, "#e6e0d4", 1); },
    hands: (c) => { c.armTrim.push(...pelo("foreArmL2", -0.09, 0.05 * ak(c), 0.02, 1, 7)); luva(c, NEVE); },
    legs: [(c) => trousers(c, VERDED, null), { under: { pants: VERDED } }],
    feet: (c) => { shoe(c, PRETO, "#141116"); c.legTrim.push(...pelo("shinL2", 0.075, 0.073 * lk(c), 0.026)); },
  },
  // BOM VELHINHO: casacão comprido, cinto largo, capa e a barba branca (no homem)
  paladino: {
    head: [(c) => { gorro(c, VERM, -1); if (!c.fem) c.hat.push(box(H(0, 0.016, 0.052), [0.084, 0.05, 0.068], NEVE, 0.036, [0.12, 0, 0], 0.02), ell(H(0, -0.055, 0.075), [0.07, 0.07, 0.045], NEVE, 0.03), ell(H(0, -0.115, 0.08), [0.036, 0.045, 0.03], NEVE, 0.02), ...Q.flatMap((q) => [cone(H(q * 0.006, 0.073, 0.128), H(q * 0.055, 0.056, 0.112), 0.018, 0.012, "#ffffff", 0.006), cone(H(q * 0.104, 0.14, 0.02), H(q * 0.078, 0.05, 0.055), 0.02, 0.034, NEVE, 0.014)]), carve(ell(H(0, 0.05, 0.135), [0.024, 0.009, 0.024], NEVE), 0.006)); }, { hides: { ...tudo, fringe: true, beard: true } }],
    chest: [(c) => { vest(c, VERM, 1.05); longSleeve(c, VERM, NEVE, 0.078); frente(c, NEVE, 0.034); gola(c, 0.128); belt(c, PRETO, OURO, 0.158); skirtOn(c, VERM, NEVE, 0.44, 0.152, 5, 0.13); for (const y of [0.06, -0.02]) c.trim.push(bolinha(onTorso(c, "chest", 0, y, 1, 0.003), 0.016, PRETO)); }, { slim: true, under: { shirt: VERM } }],
    shoulders: (c) => c.pad.push(ell(P("padL", 0.0, -0.012, 0), [0.1, 0.064, 0.104], VERM, 0.02), ring(P("padL", 0.012, -0.054, 0), 0.088, 0.026, NEVE, 0.008)),
    hands: (c) => { c.armTrim.push(...pelo("foreArmL2", -0.085, 0.056 * ak(c), 0.026, 1, 8)); luva(c, PRETO, 1.14); },
    legs: [(c) => trousers(c, VERMD, null), { under: { pants: VERMD } }],
    feet: (c) => { shoe(c, PRETO, "#141116", 1.06); c.legTrim.push(...pelo("shinL2", 0.07, 0.078 * lk(c), 0.03)); },
    back: (c) => capeBody(c, 0.46, 0.86, VERM, NEVE, {}),
  },
  // DUENDE DA OFICINA: túnica verde de barra em ponta, meia listrada e sapato de bico com guizo
  cacador: {
    head: [(c) => { c.hat.push(cone(H(0, 0.198, -0.012), H(0, 0.34, -0.06), 0.13, 0.076, VERDE, 0.02), cone(H(0, 0.34, -0.06), H(0.02, 0.43, -0.17), 0.076, 0.03, VERDE, 0.03), cone(H(0.02, 0.43, -0.17), H(0.03, 0.4, -0.27), 0.03, 0.012, VERDE, 0.01), ...guizo(H(0.03, 0.378, -0.285), 0.026), ring(H(0, 0.188, -0.01), 0.13, 0.021, VERM, 0.004, { sz: 1.08 }), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2; return cone(H(Math.sin(a) * 0.128, 0.198, -0.01 + Math.cos(a) * 0.138), H(Math.sin(a) * 0.15, 0.158, -0.01 + Math.cos(a) * 0.162), 0.03, 0.004, VERM, 0.004); })); }, { hides: { hair: true, locks: true, fringe: true } }],
    chest: [(c) => { vest(c, VERDE); longSleeve(c, VERDE, VERM, 0.062); botoes(c, OURO, 0.013); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, s = Math.sin(a), k = Math.cos(a), w = c.fem ? 0.92 : 1; c.collar.push(cone(P("chest2", s * 0.1, 0.105, k * 0.08), P("chest2", s * 0.205 * w, 0.045 - Math.abs(k) * 0.03, k * 0.168), 0.042, 0.006, VERM, 0.006, { sz: 0.8 }), ...guizo(P("chest2", s * 0.212 * w, 0.04 - Math.abs(k) * 0.03, k * 0.176), 0.012)); } belt(c, "#6a3f24", OURO); skirtOn(c, VERDE, VERM, 0.22, 0.148, 9, 0.12); }, { slim: true, under: { shirt: VERDE } }],
    hands: (c) => { c.armTrim.push(ring(P("foreArmL2", 0, -0.085), 0.05 * ak(c), 0.014, VERM, 0.003)); luva(c, NEVE, 1.04); },
    legs: [(c) => meia(c, NEVE, VERM), { under: { pants: NEVE } }],
    feet: (c) => { shoe(c, VERDE, "#3a2618"); c.foot.push(cone(P("toeL", 0, 0.004, 0.03), P("toeL", 0, 0.05, 0.11), 0.05, 0.016, VERDE, 0.02)); c.legTrim.push(...guizo(P("toeL", 0, 0.07, 0.116), 0.019), ring(P("shinL2", 0, 0.03), 0.072 * lk(c), 0.016, VERM, 0.003)); },
  },
  // RENA BRAVA: capuz de pelo com galhada, nariz vermelho e o arreio de guizos do trenó
  barbaro: {
    head: [(c) => { const M = "#8a5a36", G = "#d8b88a"; c.hat.push(ell(H(0, 0.175, -0.025), [0.142, 0.146, 0.148], M, 0.02), carve(ell(H(0, 0.1, 0.115), [0.098, 0.116, 0.105], M), 0.012), ell(H(0, 0.094, 0.147), [0.024, 0.022, 0.021], "#e0262c", 0), ell(H(0.008, 0.102, 0.163), [0.006, 0.006, 0.005], "#ffd8d4", 0)); for (const q of Q) c.hat.push(cone(H(q * 0.1, 0.24, -0.02), H(q * 0.19, 0.235, -0.02), 0.03, 0.01, M, 0.006, { sz: 0.6 }), cone(H(q * 0.064, 0.29, -0.02), H(q * 0.13, 0.4, -0.03), 0.022, 0.018, G, 0.004), cone(H(q * 0.13, 0.4, -0.03), H(q * 0.2, 0.5, -0.02), 0.018, 0.007, G, 0.006), cone(H(q * 0.13, 0.4, -0.03), H(q * 0.22, 0.4, 0.0), 0.016, 0.006, G, 0.006), cone(H(q * 0.095, 0.345, -0.025), H(q * 0.06, 0.43, 0.01), 0.015, 0.006, G, 0.006)); }, { hides: { ...tudo, fringe: "frente" } }],
    chest: [(c) => { const M = "#8a5a36", L = "#c9a06c"; vest(c, M); c.torso.push(paint(ell(P("chest", 0, -0.08, 0.16), [0.1, 0.2, 0.12], L))); for (const s of Q) strap(c, [["chest2", 0.14 * s, 0.08], ["chest", 0.02 * s, 0.0], ["spine", -0.11 * s, 0.04]], 0.019, VERM, 1); strap(c, [["chest", -0.17, -0.02], ["chest", 0, -0.02], ["chest", 0.17, -0.02]], 0.019, VERM, 1); c.trim.push(...[-0.12, -0.06, 0.06, 0.12].flatMap((x) => guizo(onTorso(c, "chest", x, -0.022, 1, 0.022), 0.017)), ...guizo(onTorso(c, "chest", 0, -0.02, 1, 0.026), 0.028)); belt(c, VERMD, OURO); skirtOn(c, M, L, 0.24, 0.15, 6, 0.1); fur(c.collar, "chest2", [0, 0.1, 0], 0.14, 0.11, 15, 0.08, 0.034, L, "#e6cda0", 0.9); }, { slim: true, under: { shirt: "#8a5a36" } }],
    shoulders: (c) => { c.pad.push(ell(P("padL", 0, -0.01, 0), [0.098, 0.06, 0.1], "#8a5a36", 0.012)); fur(c.pad, "padL", [0.018, 0.0, 0], 0.08, 0.08, 12, 0.075, 0.03, "#c9a06c", "#8a5a36", 1); },
    hands: (c) => { c.armTrim.push(ring(P("foreArmL", 0, -0.06), 0.07, 0.014, VERM, 0.003), ...guizo(P("foreArmL", 0.03, -0.06, 0.074), 0.018)); luva(c, "#4a3222", 1.16); },
    legs: [(c) => { trousers(c, "#8a5a36", null); fur(c.legTrim, "shinL", [0, 0.0, 0], 0.07, 0.07, 9, 0.05, 0.022, "#c9a06c", "#8a5a36", 0.9); }, { under: { pants: "#8a5a36" } }],
    feet: (c) => { shoe(c, "#3a281c", "#1c1410", 1.06); c.legTrim.push(ring(P("shinL2", 0, 0.045), 0.076, 0.015, VERM, 0.003), ...guizo(P("shinL2", 0.03, 0.045, 0.078), 0.017)); },
  },
  // MAGO DE NATAL: manto vermelho (o dono pediu no lugar do azul), floco no peito e chapéu de ponta com estrela
  mago: {
    head: [(c) => { c.hat.push(ell(H(0, 0.212, -0.005), [0.212, 0.02, 0.216], VERM, 0.006), cone(H(0, 0.222, -0.012), H(-0.012, 0.37, -0.04), 0.128, 0.066, VERM, 0.012), cone(H(-0.012, 0.37, -0.04), H(-0.06, 0.47, -0.1), 0.066, 0.03, VERM, 0.02), cone(H(-0.06, 0.47, -0.1), H(-0.13, 0.49, -0.15), 0.03, 0.008, VERM, 0.01), ring(H(0, 0.214, -0.005), 0.208, 0.021, NEVE, 0.006, { sz: 1.02 }), ring(H(0, 0.245, -0.012), 0.124, 0.014, OURO, 0.003), ...floco(H(0, 0.3, 0.1), 0.055, "#ffffff"), ...estrela(H(-0.145, 0.49, -0.155), 0.045, OURO)); cabeloBaixo(c); }, { hides: { hair: true, locks: true } }],
    chest: [(c) => { vest(c, VERM); longSleeve(c, VERM, NEVE, 0.095); gola(c, 0.116); c.trim.push(...floco(onTorso(c, "chest", 0, 0.01, 1, 0.01), 0.075, "#ffffff")); for (const y of [0.04, 0.062]) c.trim.push(ring(P("hips", 0, y), 0.149, 0.011, OURO, 0.002, { sz: 0.84 })); skirtOn(c, VERM, NEVE, 0.6, 0.146, 1, 0.16); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; c.trim.push(bolinha(P("chest2", Math.sin(a) * 0.19, 0.035, Math.cos(a) * 0.15), 0.011, "#ffffff")); } }, { slim: true, under: { shirt: VERM } }],
    shoulders: (c) => c.pad.push(ell(P("padL", 0, -0.016, 0), [0.096, 0.056, 0.1], VERMD, 0.02), ring(P("padL", 0.012, -0.052, 0), 0.084, 0.02, NEVE, 0.006), ...[0, 1, 2].map((i) => cone(P("padL", 0.03, 0.02, (i - 1) * 0.05), P("padL", 0.07 + (i === 1 ? 0.02 : 0), 0.1, (i - 1) * 0.07), 0.017, 0.002, "#dff2ff", 0.002))),
    hands: (c) => luva(c, NEVE, 1.0),
    legs: [(c) => trousers(c, VERMD, null), { under: { pants: VERMD } }],
    feet: (c) => { shoe(c, VERMD, "#4a0e14"); c.foot.push(cone(P("toeL", 0, 0, 0.02), P("toeL", 0, 0.032, 0.09), 0.046, 0.013, VERMD, 0.02)); c.legTrim.push(...pelo("shinL2", 0.05, 0.07 * lk(c), 0.022)); },
    back: (c) => capeBody(c, 0.46, 0.56, VERMD, NEVE, {}),
  },
  // ESTRELA DA ÁRVORE: veste vermelha e dourada (o dono pediu no lugar da branca), capa de pinheiro, guirlanda com bolinhas e a estrela acima da cabeça
  clerigo: {
    head: [(c) => { c.hat.push(ring(H(0, 0.215, -0.012), 0.123, 0.013, OURO, 0.002, { sz: 1.08 }), ring(H(0, 0.222, -0.012), 0.126, 0.02, VERDE, 0.006, { sz: 1.08 }), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * PI * 2; return bolinha(H(Math.sin(a) * 0.14, 0.222, -0.012 + Math.cos(a) * 0.15), 0.015, i % 2 ? VERM : OURO); }), cone(H(0, 0.24, -0.12), H(0, 0.37, -0.11), 0.01, 0.01, OURO, 0.002), ...estrela(H(0, 0.43, -0.1), 0.095, OURO), ...Q.map((q) => ell(H(0, 0.43, -0.1 + q * 0.02), [0.022, 0.022, 0.012], "#fff6d0", 0))); }],
    chest: [(c) => { vest(c, VERM); longSleeve(c, VERM, OURO, 0.092); frente(c, NEVE, 0.026); const g: [string, number, number][] = [["chest2", 0.17, 0.06], ["chest", 0.04, 0.03], ["spine2", -0.1, 0.02], ["spine", -0.15, 0.0]]; strap(c, g, 0.026, VERDE, 1); for (const [i, [b, x, y]] of ([["chest2", 0.12, 0.03], ["chest", 0.075, 0.055], ["chest", 0.0, 0.0], ["spine2", -0.05, 0.045], ["spine2", -0.11, 0.0]] as [string, number, number][]).entries()) c.trim.push(bolinha(onTorso(c, b, x, y, 1, 0.03), 0.019, i % 2 ? OURO : VERM)); for (const y of [0.04, 0.062]) c.trim.push(ring(P("hips", 0, y), 0.149, 0.011, OURO, 0.002, { sz: 0.84 })); skirtOn(c, VERM, OURO, 0.6, 0.146, 1, 0.16); }, { slim: true, under: { shirt: VERM } }],
    shoulders: (c) => c.pad.push(ell(P("padL", 0, -0.014, 0), [0.096, 0.056, 0.1], VERDE, 0.02), ring(P("padL", 0.012, -0.05, 0), 0.084, 0.015, OURO, 0.004), ...estrela(P("padL", 0.03, 0.03, 0.055), 0.036, OURO)),
    hands: (c) => { c.armTrim.push(ring(P("foreArmL2", 0, -0.06), 0.052 * ak(c), 0.012, OURO, 0.002)); luva(c, NEVE, 0.98); },
    legs: [(c) => trousers(c, VERMD, null), { under: { pants: VERMD } }],
    feet: (c) => { shoe(c, OURO, "#9a6f24"); c.legTrim.push(ring(P("shinL2", 0, 0.02), 0.069 * lk(c), 0.014, NEVE, 0.003)); },
    back: (c) => { capeBody(c, 0.46, 0.56, VERDED, OURO, {}); naCapa(c, estrela(pontoCapa(0, 0.26, 0.46, 0.56, 0.35, 0.022), 0.085, OURO)); }, // estrela bordada
  },
  // QUEBRA-NOZES: barretina alta, casaca vermelha de correias brancas, calça branca e bota alta
  bardo: {
    head: [(c) => { c.hat.push(cone(H(0, 0.18, -0.012), H(0, 0.4, -0.025), 0.131, 0.139, PRETO, 0.006), ell(H(0, 0.4, -0.025), [0.14, 0.014, 0.14], "#3a343e", 0.003), ring(H(0, 0.196, -0.012), 0.132, 0.017, OURO, 0.003), ring(H(0, 0.385, -0.024), 0.139, 0.014, OURO, 0.003), box(H(0, 0.176, 0.135), [0.085, 0.009, 0.05], "#141116", 0.006, [0.3, 0, 0], 0.004), ...estrela(H(0, 0.29, 0.128), 0.048, OURO), cone(H(0, 0.4, 0.08), H(0, 0.49, 0.07), 0.026, 0.05, VERM, 0.008), cone(H(0, 0.49, 0.07), H(0, 0.56, 0.05), 0.05, 0.012, VERM, 0.01), ...Q.map((q) => cone(H(q * 0.128, 0.19, 0.01), H(q * 0.07, 0.03, 0.06), 0.0075, 0.0075, OURO, 0.001))); }, { hides: { hair: true, locks: true, fringe: true } }],
    chest: [(c) => { vest(c, VERM); longSleeve(c, VERM, OURO, 0.064); c.collar.push(cone(P("neck", 0, -0.06), P("neck", 0, 0.004, 0), 0.116, 0.09, VERM, 0.014), ring(P("neck", 0, 0.002, 0.002), 0.084, 0.012, OURO, 0.003)); for (const s of Q) strap(c, [["chest2", 0.15 * s, 0.08], ["chest", 0.03 * s, 0.02], ["spine", -0.12 * s, 0.04]], 0.02, NEVE, 1); c.trim.push(box(onTorso(c, "chest", 0, 0.0, 1, 0.022), [0.027, 0.03, 0.008], OURO, 0.008, [0, 0, 0], 0)); botoes(c, OURO, 0.0125, 0.082); belt(c, NEVE, OURO); skirtOn(c, VERM, OURO, 0.19, 0.148, 6, 0.1); }, { slim: true, under: { shirt: VERM } }],
    shoulders: (c) => { c.pad.push(ell(P("padL", 0.01, 0.0, 0), [0.1, 0.034, 0.1], OURO, 0.006)); fur(c.pad, "padL", [0.02, -0.01, 0], 0.088, 0.088, 16, 0.062, 0.013, OURO, shade(OURO, 0.78), 1.1); },
    hands: (c) => { c.armTrim.push(ring(P("foreArmL2", 0, -0.07), 0.05 * ak(c), 0.012, OURO, 0.002)); luva(c, NEVE, 1.02); },
    legs: [(c) => { trousers(c, NEVE, null); c.leg.push(paint(box(P("thighL", 0.1, -0.1, 0), [0.03, 0.4, 0.014], VERM))); }, { under: { pants: NEVE } }],
    feet: (c) => { shoe(c, PRETO, "#141116"); const k = lk(c); c.leg.push(cone(P("shinL", 0, -0.02), P("shinL2", 0, 0.02), 0.083 * k, 0.073 * k, PRETO, 0.01)); c.legTrim.push(ring(P("shinL", 0, -0.02), 0.083 * k, 0.012, OURO, 0.002)); },
  },
  // BISCOITO DE GENGIBRE: capuz e roupa cor de biscoito, com glacê nas bordas e botões de bala
  ladino: {
    head: [(c) => { c.hat.push(ell(H(0, 0.17, -0.025), [0.15, 0.156, 0.152], GENG, 0.02), carve(ell(H(0, 0.108, 0.118), [0.098, 0.116, 0.105], GENG), 0.01), ...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * PI * 2; return ell(H(Math.sin(a) * 0.11, 0.115 + Math.cos(a) * 0.128, 0.083 + Math.cos(a) * 0.012), [0.021, 0.021, 0.014], GLACE, 0.008); }), ...Q.map((q) => bolinha(H(q * 0.07, 0.285, 0.055), 0.021, q > 0 ? VERM : VERDE)), bolinha(H(0, 0.31, 0.035), 0.021, OURO)); c.collar.push(ell(P("neck", 0, -0.045, 0), [0.155, 0.048, 0.13], GENG, 0.03)); }, { hides: { ...tudo, fringe: "frente" } }],
    chest: [(c) => { vest(c, GENG); longSleeve(c, GENG, GLACE, 0.062); for (const [i, [b, y]] of ([["chest2", 0.0], ["chest", -0.005], ["spine2", 0.02]] as const).entries()) c.trim.push(bolinha(onTorso(c, b, 0, y, 1, 0.006), 0.023, [VERM, VERDE, VERM][i])); const zig = (b: string, y: number, w: number) => { for (let i = -3; i < 3; i++) c.trim.push(cone(onTorso(c, b, i * w, y + (i % 2 ? 0.014 : -0.014), 1, 0.003), onTorso(c, b, (i + 1) * w, y + (i % 2 ? -0.014 : 0.014), 1, 0.003), 0.0085, 0.0085, GLACE, 0.002)); }; zig("chest2", 0.06, 0.048); zig("spine", 0.02, 0.04); belt(c, GENGD, OURO); skirtOn(c, GENG, GLACE, 0.17, 0.146, 6, 0.1); }, { slim: true, under: { shirt: GENG } }],
    shoulders: (c) => c.pad.push(ell(P("padL", 0, -0.014, 0), [0.092, 0.054, 0.096], GENG, 0.02), ring(P("padL", 0.012, -0.048, 0), 0.082, 0.014, GLACE, 0.006), bolinha(P("padL", 0.05, 0.022, 0.045), 0.017, VERDE)),
    hands: (c) => { c.armTrim.push(ring(P("foreArmL2", 0, -0.05), 0.05 * ak(c), 0.012, GLACE, 0.003), ring(P("foreArmL2", 0, -0.08), 0.049 * ak(c), 0.01, GLACE, 0.003)); luva(c, GENGD, 1.02); },
    legs: [(c) => { trousers(c, GENG, null); for (const y of [0.02, -0.03]) c.legTrim.push(ring(P("shinL", 0, y), 0.075 * lk(c), 0.0105, GLACE, 0.003)); }, { under: { pants: GENG } }],
    feet: (c) => { shoe(c, GENGD, "#4a2c16"); c.legTrim.push(ring(P("shinL2", 0, 0.02), 0.069 * lk(c), 0.0135, GLACE, 0.004)); c.foot.push(ell(P("toeL", 0, 0.05, 0.02), [0.019, 0.012, 0.019], VERM, 0)); },
  },
};
export const TRAJES_NATAL: Item[] = (Object.entries(CONJ) as [ClassId, Pecas][]).flatMap(([cls, p]) => Object.entries(p).map(([slot, v]) => ({ id: `natal-${cls}-${slot}`, name: "natal", slot: slot as Item["slot"], rarity: "épico" as const, build: Array.isArray(v) ? v[0] : v, ...(Array.isArray(v) ? v[1] : {}) })));
// o que a fantasia põe em cada lugar. Lugar sem peça fica com a roupa de baixo, não com o equipamento
export const vesteNatal = (cls: ClassId) => Object.fromEntries(Object.keys(CONJ[cls]).map((s) => [s, `natal-${cls}-${s}`]));
