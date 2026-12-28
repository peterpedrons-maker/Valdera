import { belt, onTorso, shade, skirt, strap, type Ctx, type Item } from "./gear";
import { fur, skirtOn, vest } from "./gear-outras";
import { P } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// Oficina de peças, parte dos inimigos: roupa que o jogador não veste. Cada bando tem a sua (bandido,
// desertor, mineiro, saqueador, pirata, legião, alquimista, corte), pra se reconhecer de longe.
markShiny(0.8, "#c8a04a", "#aab4c0", "#8a94a2");
const H = (x: number, y: number, z: number) => P("head", x, y, z);
const no = { hair: true, tail: true, locks: true };
const piece = (id: string, slot: Item["slot"], build: (c: Ctx) => void, o: Partial<Item> = {}): Item => ({ id, name: id, slot, rarity: "comum", build, ...o });
const quilt = (c: Ctx, col: string, n = 3) => { for (let i = 0; i < n; i++) c.torso.push(paint(ell(P("chest2", 0, 0.06 - i * 0.09), [0.3, 0.008, 0.3], col))); };
const kilt = (c: Ctx, col: string, edge: string, len: number, n = 7) => skirtOn(c, col, edge, len, 0.148, n, 0.09);

export const ROUPAS_INIMIGOS: Item[] = [
  // ---- cabeça
  piece("x-capuz-bandido", "head", (c) => {
    const G = "#7a3a34", D = "#4a2422";
    c.hat.push(ell(H(0, 0.172, -0.03), [0.144, 0.146, 0.15], G, 0.03), ell(H(0, 0.03, -0.03), [0.13, 0.065, 0.125], G, 0.05), carve(ell(H(0, 0.112, 0.13), [0.098, 0.092, 0.13], G), 0.012), cone(H(0, 0.24, -0.1), H(0, 0.15, -0.26), 0.08, 0.02, G, 0.05),
      ell(H(0, 0.05, 0.05), [0.1, 0.05, 0.092], D, 0.01), paint(ell(H(0, 0.075, 0.13), [0.12, 0.008, 0.06], shade(D, 1.6))));
  }, { hides: { ...no, beard: true } }),
  piece("x-bandana", "head", (c) => {
    const G = "#3f6a5a";
    c.hat.push(ell(H(0, 0.2, -0.016), [0.13, 0.092, 0.14], G, 0.01), carve(box(H(0, 0.1, 0.03), [0.3, 0.085, 0.3], G, 0.004), 0.006), ring(H(0, 0.188, -0.006), 0.126, 0.018, shade(G, 0.75), 0.004), cone(H(0.03, 0.17, -0.14), H(0.1, 0.06, -0.22), 0.028, 0.02, G, 0.012), cone(H(-0.01, 0.17, -0.14), H(0.02, 0.04, -0.21), 0.026, 0.018, shade(G, 0.8), 0.012));
  }, { hides: { ...no, fringe: true } }),
  piece("x-chapeu-ferro", "head", (c) => {
    const M = "#8a94a2", D = "#566070";
    c.hat.push(ell(H(0, 0.23, -0.01), [0.138, 0.11, 0.15], M, 0.01), ell(H(0, 0.205, -0.005), [0.2, 0.024, 0.21], M, 0.008), paint(ell(H(0, 0.232, 0), [0.3, 0.012, 0.3], D)), cone(H(0, 0.33, 0.09), H(0, 0.33, -0.12), 0.012, 0.014, D, 0.01), paint(ell(H(0.08, 0.29, 0.08), [0.03, 0.03, 0.04], D)), cone(H(0.12, 0.16, 0.0), H(0.07, 0.0, 0.05), 0.01, 0.01, "#5a3a24", 0.004), cone(H(-0.12, 0.16, 0.0), H(-0.07, 0.0, 0.05), 0.01, 0.01, "#5a3a24", 0.004));
  }, { hides: { ...no, fringe: true } }),
  piece("x-capacete-mineiro", "head", (c) => {
    const M = "#b8863a", D = "#7a5420";
    c.hat.push(ell(H(0, 0.22, -0.01), [0.138, 0.115, 0.15], M, 0.01), ell(H(0, 0.2, 0.02), [0.155, 0.02, 0.175], D, 0.006), cone(H(0, 0.33, 0.08), H(0, 0.32, -0.12), 0.014, 0.016, D, 0.01), ell(H(0, 0.26, 0.15), [0.05, 0.05, 0.035], "#5a626e", 0.004), ell(H(0, 0.26, 0.18), [0.037, 0.037, 0.016], "#fff0a0", 0.002));
  }, { hides: { ...no, fringe: true } }),
  piece("x-turbante", "head", (c) => {
    const G = "#e0d0b0", R = "#b8382c";
    for (let i = 0; i < 3; i++) c.hat.push(ring(H(i % 2 ? 0.012 : -0.012, 0.2 + i * 0.05, -0.015), [0.092, 0.09, 0.055][i], [0.05, 0.052, 0.048][i], i % 2 ? shade(G, 0.86) : G, 0.008, { sz: 1.08 }));
    c.hat.push(ell(H(0, 0.27, -0.02), [0.1, 0.07, 0.11], G, 0.02), ell(H(0, 0.23, 0.14), [0.026, 0.03, 0.016], R, 0.003), cone(H(0, 0.25, 0.13), H(0.02, 0.37, 0.09), 0.014, 0.024, R, 0.006), box(H(0, 0.05, 0.075), [0.09, 0.05, 0.055], shade(G, 0.9), 0.036), cone(H(0.1, 0.15, -0.05), H(0.12, -0.05, -0.1), 0.04, 0.03, shade(G, 0.86), 0.01));
  }, { hides: { ...no, beard: true } }),
  piece("x-tricornio", "head", (c) => {
    const G = "#3a3440", T = "#c8a04a";
    c.hat.push(ell(H(0, 0.25, -0.015), [0.125, 0.095, 0.135], G, 0.01));
    for (const [x, z, a] of [[0.13, 0.05, 0.75], [-0.13, 0.05, -0.75], [0, -0.16, 0]] as const) c.hat.push(box(H(x, 0.255, z), [0.125, 0.052, 0.014], G, 0.012, [a ? -0.25 : 0.25, a + (a ? Math.PI / 2 * Math.sign(a) * 0.35 : 0), 0], 0.02), box(H(x * 1.02, 0.31, z * 1.02), [0.118, 0.008, 0.017], T, 0.006, [0, a + (a ? Math.PI / 2 * Math.sign(a) * 0.35 : 0), 0], 0.004));
    c.hat.push(ell(H(0.0, 0.265, 0.14), [0.034, 0.036, 0.012], "#f4ecd8", 0.002), ell(H(0, 0.215, -0.01), [0.15, 0.018, 0.155], shade(G, 0.7), 0.006));
    c.head.push(box(H(0.042, 0.128, 0.118), [0.03, 0.022, 0.01], "#1c1618", 0.008, [0, 0.3, 0]), cone(H(0.06, 0.145, 0.11), H(-0.1, 0.2, 0.06), 0.007, 0.007, "#1c1618", 0.002));
  }, { hides: { ...no, fringe: true } }),
  piece("x-gorro-pele", "head", (c) => {
    const M = "#6a4a38", F = "#e8dcc8";
    c.hat.push(ell(H(0, 0.245, -0.02), [0.13, 0.1, 0.14], M, 0.02), ring(H(0, 0.195, -0.005), 0.124, 0.042, F, 0.01));
    for (const q of [1, -1]) c.hat.push(ell(H(q * 0.125, 0.09, 0.0), [0.036, 0.09, 0.055], M, 0.012), ell(H(q * 0.128, 0.02, 0.0), [0.04, 0.03, 0.058], F, 0.01));
  }, { hides: { ...no, fringe: true } }),
  piece("x-galea", "head", (c) => {
    // elmo da legião: crista de lado a lado, guarda-face e nuca larga
    const M = "#aab4c0", G = "#c8a04a", R = "#a02f3a";
    c.hat.push(ell(H(0, 0.19, -0.012), [0.134, 0.128, 0.148], M, 0.02), carve(ell(H(0, 0.07, 0.06), [0.2, 0.115, 0.2], M), 0.008), box(H(0, 0.198, 0.13), [0.11, 0.014, 0.03], G, 0.01, [-0.15, 0, 0], 0.006), cone(H(0, 0.12, -0.1), H(0, 0.05, -0.19), 0.105, 0.11, M, 0.02, { sz: 0.45 }), paint(ell(H(0, 0.2, 0), [0.3, 0.012, 0.3], G)));
    for (const q of [1, -1]) c.hat.push(box(H(q * 0.105, 0.075, 0.045), [0.014, 0.072, 0.045], M, 0.014, [0.1, q * -0.3, q * 0.12], 0.02));
    for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 1.35; c.hat.push(cone(H(Math.sin(a) * 0.12, 0.2 + Math.cos(a) * 0.12, -0.02), H(Math.sin(a) * 0.235, 0.2 + Math.cos(a) * 0.225, -0.03), 0.034, 0.03, i % 2 ? R : shade(R, 0.8), 0.008)); }
  }, { hides: { ...no, fringe: true } }),
  piece("x-elmo-guarda", "head", (c) => {
    // guarda da Cidade Alta: elmo fechado dourado com plumas brancas
    const M = "#d8b45a", D = "#8a6a2c";
    c.hat.push(ell(H(0, 0.16, 0.0), [0.142, 0.165, 0.155], M, 0.02), ell(H(0, 0.05, 0.03), [0.11, 0.07, 0.12], M, 0.03), paint(box(H(0, 0.135, 0.15), [0.09, 0.014, 0.06], "#141018", 0.003)), paint(box(H(0, 0.09, 0.15), [0.011, 0.05, 0.06], "#141018", 0.003)), cone(H(0, 0.16, 0.14), H(0, 0.06, 0.17), 0.022, 0.014, D, 0.02), ring(H(0, 0.215, 0), 0.145, 0.013, D, 0.004));
    for (let i = 0; i < 5; i++) c.hat.push(cone(H(0, 0.32 - i * 0.012, 0.03 - i * 0.045), H((i % 2 ? 0.02 : -0.02), 0.44 - i * 0.035, -0.08 - i * 0.06), 0.034, 0.018, i % 2 ? "#ffffff" : "#dfe6f0", 0.016));
  }, { hides: { ...no, beard: true } }),
  piece("x-capuz-sombra", "head", (c) => {
    // capuz fundo: o rosto some no escuro
    const G = "#4a3e5e", D = "#120c1a";
    c.hat.push(ell(H(0, 0.17, -0.025), [0.152, 0.162, 0.168], G, 0.03), ell(H(0, 0.02, -0.02), [0.142, 0.075, 0.135], G, 0.05), carve(ell(H(0, 0.1, 0.15), [0.094, 0.118, 0.12], G), 0.012), cone(H(0, 0.29, 0.02), H(0, 0.225, 0.155), 0.07, 0.016, G, 0.04), cone(H(0, 0.26, -0.1), H(0, 0.17, -0.3), 0.08, 0.012, G, 0.05), ell(H(0, 0.1, 0.04), [0.108, 0.12, 0.1], D, 0.002));
    for (const q of [1, -1]) c.hat.push(ell(H(q * 0.04, 0.125, 0.135), [0.02, 0.013, 0.014], "#ff8a3a", 0));
  }, { hides: { ...no, beard: true } }),
  piece("x-mascara-ave", "head", (c) => {
    // máscara de bico do alquimista, com óculos redondos
    const L = "#6a5038", D = "#2e2a34";
    c.hat.push(ell(H(0, 0.28, -0.01), [0.21, 0.018, 0.21], D, 0.006), ell(H(0, 0.31, -0.015), [0.12, 0.075, 0.125], D, 0.01), ring(H(0, 0.285, -0.012), 0.122, 0.012, "#5ae08a", 0.003), ell(H(0, 0.1, 0.03), [0.112, 0.11, 0.108], L, 0.02), cone(H(0, 0.085, 0.12), H(0, 0.04, 0.32), 0.052, 0.01, L, 0.03), ell(H(0, 0.12, -0.05), [0.125, 0.14, 0.11], D, 0.02));
    for (const q of [1, -1]) c.hat.push(ring(H(q * 0.046, 0.135, 0.125), 0.001, 0.036, "#c8a04a", 0.003), ell(H(q * 0.046, 0.135, 0.142), [0.027, 0.027, 0.02], "#8affc0", 0.001));
  }, { hides: { ...no, beard: true } }),
  piece("x-peruca", "head", (c) => {
    // penteado alto da corte, com joia
    const W = "#f4eef0", D = "#d8ccd4";
    for (let i = 0; i < 4; i++) c.hat.push(ell(H(0, 0.23 + i * 0.075, -0.045), [0.125 - i * 0.012, 0.065, 0.125 - i * 0.012], i % 2 ? D : W, 0.012));
    for (const q of [1, -1]) for (let i = 0; i < 4; i++) c.hat.push(ell(H(q * 0.118, 0.17 - i * 0.05, -0.02 - i * 0.006), [0.032, 0.032, 0.046], i % 2 ? W : D, 0.008));
    c.hat.push(ell(H(0, 0.28, 0.095), [0.024, 0.028, 0.014], "#ff5a8a", 0.002), ring(H(0, 0.265, -0.045), 0.13, 0.01, "#e0b24a", 0.002));
  }, { hides: { ...no } }),
  piece("x-mascara-folha", "head", (c) => {
    // máscara de madeira do povo da ilha, com penas de folha
    const M = "#a8743c", D = "#4a2f1a";
    c.hat.push(box(H(0, 0.12, 0.09), [0.105, 0.135, 0.05], M, 0.045, [0, 0, 0], 0.01), paint(box(H(0, 0.04, 0.15), [0.05, 0.016, 0.05], D, 0.004)), cone(H(0, 0.15, 0.13), H(0, 0.08, 0.165), 0.014, 0.022, M, 0.012), ell(H(0, 0.16, -0.05), [0.12, 0.13, 0.115], "#3a2a22", 0.02));
    for (const q of [1, -1]) c.hat.push(paint(ell(H(q * 0.045, 0.145, 0.15), [0.028, 0.02, 0.05], D)), ell(H(q * 0.045, 0.145, 0.136), [0.013, 0.011, 0.01], "#8aff6a", 0), paint(box(H(q * 0.08, 0.085, 0.13), [0.018, 0.045, 0.06], "#e0483a", 0.004)));
    for (let i = 0; i < 7; i++) { const a = ((i / 6) * 2 - 1) * 1.25; c.hat.push(cone(H(Math.sin(a) * 0.1, 0.2 + Math.cos(a) * 0.05, 0.06), H(Math.sin(a) * 0.24, 0.24 + Math.cos(a) * 0.19, 0.02), 0.032, 0.008, i % 2 ? "#4f8a3a" : "#7fb84a", 0.008, { sz: 0.5 })); }
  }, { hides: { ...no, beard: true } }),
  piece("x-chapeu-roto", "head", (c) => {
    const G = "#6a5a44", D = "#463a2c";
    c.hat.push(ell(H(0, 0.24, -0.01), [0.22, 0.02, 0.215], G, 0.01), ell(H(0.01, 0.285, -0.02), [0.118, 0.078, 0.125], G, 0.02), carve(ell(H(0.2, 0.24, 0.1), [0.06, 0.08, 0.06], G), 0.004), carve(ell(H(-0.19, 0.24, -0.12), [0.05, 0.08, 0.06], G), 0.004), paint(ell(H(0, 0.262, -0.01), [0.3, 0.013, 0.3], D)), paint(ell(H(-0.07, 0.32, 0.06), [0.03, 0.03, 0.05], "#8a7a5a")));
  }, { hides: { ...no, fringe: true } }),
  piece("x-veu", "head", (c) => {
    const V = "#c8c4d8", D = "#8a86a4";
    c.hat.push(ell(H(0, 0.17, -0.02), [0.146, 0.15, 0.156], V, 0.03), ell(H(0, 0.02, -0.03), [0.155, 0.12, 0.15], V, 0.06), carve(ell(H(0, 0.1, 0.14), [0.082, 0.108, 0.12], V), 0.01), paint(ell(H(0, 0.1, 0.14), [0.095, 0.122, 0.13], D)));
    for (const q of [1, -1]) c.head.push(paint(cone(H(q * 0.042, 0.11, 0.13), H(q * 0.05, 0.02, 0.11), 0.012, 0.018, "#3a3450", 0)));
  }, { hides: { ...no } }),
  piece("x-algas", "head", (c) => {
    // cabelo de alga e craca, de quem passou anos no fundo
    const A = "#3f7a5a", B = "#6fa06a";
    c.hat.push(ell(H(0, 0.19, -0.02), [0.13, 0.115, 0.14], A, 0.02), carve(box(H(0, 0.08, 0.06), [0.3, 0.095, 0.3], A, 0.004), 0.01));
    for (let i = 0; i < 9; i++) { const a = 0.9 + (i / 8) * (Math.PI * 2 - 1.8); c.hat.push(cone(H(Math.sin(a) * 0.115, 0.19, Math.cos(a) * 0.115), H(Math.sin(a) * 0.155, -0.02 - (i % 3) * 0.05, Math.cos(a) * 0.15), 0.034, 0.012, i % 2 ? A : B, 0.012)); }
    c.hat.push(ell(H(0.07, 0.285, 0.04), [0.03, 0.022, 0.03], "#e8dcd0", 0.004), ell(H(0.02, 0.3, 0.0), [0.022, 0.02, 0.022], "#e8dcd0", 0.004), ell(H(-0.09, 0.25, 0.05), [0.036, 0.034, 0.014], "#f0843a", 0.006));
  }, { hides: { ...no, fringe: false } }),
  // ---- corpo
  piece("x-colete-bandido", "chest", (c) => {
    const L = "#6a4a34", D = "#3e2a1e";
    vest(c, L, 0.98);
    for (const q of [1, -1]) c.torso.push(paint(cone(P("chest2", q * 0.07, 0.13, 0.12), P("spine", q * 0.02, -0.02, 0.15), 0.05, 0.035, c.a.shirt, 0)));
    strap(c, [["chest2", 0.16, 0.08], ["chest", 0.04, 0.02], ["spine", -0.13, 0.02]], 0.02, D, 1);
    strap(c, [["chest2", 0.16, 0.08], ["chest", 0.04, 0.02], ["spine", -0.13, 0.02]], 0.02, D, -1);
    for (let i = 0; i < 3; i++) { const p = onTorso(c, "chest", 0.075 - i * 0.055, 0.035 - i * 0.045, 1, 0.012); c.trim.push(cone([p[0], p[1] + 0.03, p[2]], [p[0], p[1] - 0.045, p[2]], 0.013, 0.004, "#c8d0da", 0.002)); }
    belt(c, D, "#c8a04a", 0.15, "#8a5a34");
    kilt(c, L, D, 0.15, 6);
  }, { open: true, slim: true }),
  piece("x-gibao-roto", "chest", (c) => {
    // gambesão acolchoado com o tabardo de Altamonte rasgado por cima
    const G = "#9aa0a8", D = "#5e6670", B = "#3f5f98";
    vest(c, G, 1); quilt(c, D);
    c.torso.push(paint(box(P("chest", 0, -0.02, 0.15), [0.095, 0.26, 0.1], B, 0.01)), paint(box(P("chest", 0, -0.02, -0.15), [0.095, 0.26, 0.1], B, 0.01)), paint(cone(P("chest", 0.05, 0.12, 0.17), P("spine", -0.06, 0.0, 0.17), 0.012, 0.006, "#24303e", 0)));
    const e = onTorso(c, "chest", 0, 0.03, 1, 0.006); c.trim.push(ell(e, [0.032, 0.036, 0.008], "#dfe6f0", 0.002));
    belt(c, "#4a3424", "#aab4c0", 0.152);
    kilt(c, B, "#24303e", 0.24, 5);
  }, { slim: true }),
  piece("x-manto-mineiro", "chest", (c) => {
    const L = "#7a6248", D = "#4a3a2c";
    vest(c, "#a89478", 1);
    c.torso.push(paint(box(P("spine", 0, 0.02, 0.15), [0.13, 0.17, 0.1], L, 0.01)));
    for (const q of [1, -1]) strap(c, [["chest2", q * 0.12, 0.1], ["chest", q * 0.1, 0.0], ["spine", q * 0.09, 0.0]], 0.017, D, 1);
    for (const q of [1, -1]) c.trim.push(ell(onTorso(c, "spine2", q * 0.1, 0.05, 1, 0.006), [0.016, 0.016, 0.008], "#c8a04a", 0));
    belt(c, D, "#8a94a2", 0.152, "#5a4636");
    skirt(c, L, D, 0.24, 0.146, 4);
  }, { slim: true }),
  piece("x-faixas-saqueador", "chest", (c) => {
    // peito nu com faixas cruzadas e saiote comprido
    const R = "#a8382c", G = "#e0d0b0";
    for (const q of [1, -1]) for (const s of [1, -1]) strap(c, [["chest2", q * 0.15, 0.09], ["chest", 0.0, 0.0], ["spine", -q * 0.12, 0.0]], 0.026, q > 0 ? R : shade(R, 0.8), s);
    const b = onTorso(c, "chest", 0, 0.0, 1, 0.016); c.trim.push(ell(b, [0.036, 0.036, 0.013], "#c8a04a", 0.003), ell([b[0], b[1], b[2] + 0.01], [0.018, 0.018, 0.01], "#3aa8a0", 0));
    c.torso.push(ell(P("hips", 0, 0.075), [0.158, 0.06, 0.128], G, 0.01)); belt(c, R, "#c8a04a", 0.158);
    kilt(c, G, R, 0.4, 5);
  }, { open: true, slim: true, under: {} }),
  piece("x-casaca", "chest", (c) => {
    // casaca de pirata: aberta, gola larga, abas compridas, botão dourado
    const G = "#8a2f34", D = "#5a1c22", T = "#c8a04a";
    vest(c, G, 1.02);
    c.torso.push(paint(cone(P("chest2", 0, 0.12, 0.13), P("hips", 0, 0.05, 0.13), 0.075, 0.05, c.a.shirt, 0)));
    for (const q of [1, -1]) { c.torso.push(paint(cone(P("chest2", q * 0.085, 0.12, 0.13), P("hips", q * 0.065, 0.04, 0.13), 0.017, 0.015, T, 0))); for (let i = 0; i < 4; i++) c.trim.push(ell(onTorso(c, "chest", q * 0.115, 0.06 - i * 0.075, 1, 0.005), [0.012, 0.012, 0.007], T, 0)); }
    c.collar.push(ell(P("neck", 0, -0.02, -0.05), [0.12, 0.06, 0.08], D, 0.03));
    belt(c, "#2e2426", T, 0.156);
    skirtOn(c, G, T, 0.42, 0.15, 3, 0.12, [[0.5, 2.3], [2.35, 3.93], [3.98, 5.78]]);
  }, { slim: true }),
  piece("x-listrada", "chest", (c) => {
    const W = "#f0ece0", N = "#2f5a9a";
    vest(c, W, 0.97);
    for (let i = 0; i < 5; i++) c.torso.push(paint(ell(P("chest2", 0, 0.05 - i * 0.066), [0.3, 0.014, 0.3], N)));
    c.collar.push(ring(P("neck", 0, -0.02, 0.0), 0.088, 0.026, "#c8382e", 0.01));
    belt(c, "#c8382e", "#c8382e", 0.146);
  }),
  // roupa de moinho: camisa arregaçada, avental de lona com bolso, e farinha onde a farinha assenta
  piece("x-avental-moinho", "chest", (c) => {
    const G = "#8a8474", D = "#6a6254", A = "#d8d0bc", F = "#f4efe2";
    vest(c, G, 0.99);
    c.torso.push(paint(box(P("spine2", 0, 0.03, 0.16), [0.1, 0.2, 0.1], A, 0.004)), paint(ell(P("chest2", 0, 0.12, 0), [0.24, 0.045, 0.24], F)));
    strap(c, [["chest2", -0.09, 0.1], ["chest", -0.085, 0.03]], 0.016, A, 1), strap(c, [["chest2", 0.09, 0.1], ["chest", 0.085, 0.03]], 0.016, A, 1);
    belt(c, D, D, 0.15);
    skirtOn(c, A, F, 0.5, 0.156, 1, 0.1, [[-0.75, 0.75]]);
    const b = onTorso(c, "spine", 0.03, -0.01, 1, 0.012); c.trim.push(box(b, [0.045, 0.034, 0.012], "#b8ae96", 0.006), cone([b[0] + 0.02, b[1] + 0.02, b[2]], [b[0] + 0.03, b[1] + 0.08, b[2] + 0.004], 0.008, 0.007, "#7a5c3a", 0.002));
    for (const q of [1, -1]) c.trim.push(ell(P("chest2", q * 0.12, 0.115, 0.0), [0.055, 0.018, 0.06], F, 0.01));
  }, { slim: true }),
  // touca amarrada na nuca; e o pano no rosto de quem trabalha no pó
  piece("x-touca", "head", (c) => {
    const G = "#d8d0bc", D = "#b0a68e";
    c.hat.push(ell(H(0, 0.215, -0.03), [0.145, 0.115, 0.155], G, 0.02), carve(box(H(0, 0.09, 0.06), [0.3, 0.075, 0.3], G, 0.004), 0.01), ring(H(0, 0.17, -0.014), 0.13, 0.017, D, 0.006, { sz: 1.1 } as Partial<Prim>), cone(H(0.0, 0.16, -0.15), H(0.05, 0.05, -0.2), 0.022, 0.01, D, 0.008), cone(H(0.0, 0.16, -0.15), H(-0.04, 0.03, -0.2), 0.022, 0.01, G, 0.008));
    c.hat.push(ell(H(0, 0.035, 0.055), [0.09, 0.05, 0.085], "#a89c84", 0.014));
  }, { hides: { ...no } }),
  // gente da serraria: avental de couro com serragem na dobra, e a casca que foi tomando o ombro e o rosto
  piece("x-avental-serra", "chest", (c) => {
    const S = "#8a4a38", A = "#6a4a32", D = "#46301f", F = "#e0bc80", K = "#5a4232", KL = "#8a6a4e";
    vest(c, S, 1.0);
    c.torso.push(paint(box(P("chest", 0, -0.02, 0.17), [0.105, 0.26, 0.1], A, 0.004)));
    strap(c, [["chest2", -0.1, 0.11], ["chest", -0.09, 0.05]], 0.018, D, 1), strap(c, [["chest2", 0.1, 0.11], ["chest", 0.09, 0.05]], 0.018, D, 1);
    belt(c, D, "#c8a04a", 0.156), skirtOn(c, A, F, 0.62, 0.16, 1, 0.1, [[-0.85, 0.85]]);
    for (const [x, y] of [[-0.05, 0.02], [0.04, -0.03], [0.0, 0.05]]) c.trim.push(ell(onTorso(c, "spine2", x, y, 1, 0.002), [0.024, 0.009, 0.009], F, 0.004));
    for (let i = 0; i < 6; i++) { const a = -0.4 + i * 0.42, s = Math.sin(a), k = Math.cos(a); c.trim.push(box(P("chest2", 0.13 + s * 0.05, 0.1 - Math.abs(i - 2.5) * 0.014, k * 0.09), [0.036, 0.014, 0.03], i % 2 ? K : KL, 0.006, [k * 0.5, a, -0.5], 0.006)); }
  }, { slim: true }),
  piece("x-gorro-serra", "head", (c) => {
    const G = "#a88a5c", D = "#7a6040", F = "#ecd09a", K = "#5a4232", KL = "#8a6a4e";
    c.hat.push(ell(H(0, 0.212, -0.03), [0.143, 0.11, 0.153], G, 0.02), carve(box(H(0, 0.085, 0.06), [0.3, 0.075, 0.3], G, 0.004), 0.01), ring(H(0, 0.168, -0.014), 0.132, 0.022, D, 0.008, { sz: 1.1 } as Partial<Prim>), paint(ell(H(0.02, 0.32, -0.02), [0.12, 0.05, 0.12], F)));
    // casca subindo do pescoço até a maçã do rosto
    for (const [x, y, z, r] of [[0.098, 0.09, 0.05, 0.5], [0.108, 0.045, 0.035, 0.2], [0.09, 0.0, 0.05, -0.1], [0.112, 0.125, 0.0, 0.7], [-0.1, 0.0, 0.03, 0]]) c.hat.push(box(H(x, y, z), [0.012, 0.03, 0.028], x > 0.1 ? KL : K, 0.006, [0, r, -0.2], 0.006));
    c.hat.push(cone(H(0.12, 0.13, -0.02), H(0.19, 0.2, -0.06), 0.013, 0.005, K, 0.004), ...[0, 1, 2].map((i) => cone(H(0.17, 0.18, -0.05), H(0.19 + (i - 1) * 0.04, 0.23, -0.06 + (i % 2) * 0.04), 0.013, 0.002, "#8ab850", 0.003)));
  }, { hides: { ...no } }),
  // caçador que dorme: capuz da Caçada, pálpebra fechada e o fio passado três vezes por cima dos olhos
  piece("x-capuz-dorme", "head", (c) => {
    const V = "#5e6a44", D = "#3c4630", F = "#fffaf0", FI = "#e4d8bc";
    c.hat.push(ell(H(0, 0.19, -0.035), [0.15, 0.135, 0.165], V, 0.02), carve(ell(H(0, 0.095, 0.14), [0.098, 0.125, 0.12], D), 0.012), ell(H(0, 0.02, -0.05), [0.15, 0.1, 0.14], V, 0.04), carve(ell(H(0, 0.02, 0.1), [0.1, 0.12, 0.1], D), 0.012), cone(H(0, 0.27, -0.12), H(0.02, 0.2, -0.27), 0.07, 0.012, V, 0.03));
    for (const s of [1, -1]) c.hat.push(ell(H(0.0415 * s, 0.13, 0.118), [0.032, 0.026, 0.014], c.a.skin, 0.004), cone(H(0.018 * s, 0.12, 0.131), H(0.067 * s, 0.121, 0.122), 0.005, 0.004, "#3a2420", 0.001));
    for (const [a, b, y] of [[0.155, 0.1, 1], [0.1, 0.15, 0], [0.07, 0.045, 1]]) for (let i = 0; i < 5; i++) { const q = (k: number) => { const t = (k / 5 - 0.5) * 2.5; return H(Math.sin(t) * 0.137, a + ((b - a) * k) / 5, -0.012 + Math.cos(t) * 0.15); }; c.hat.push(cone(q(i), q(i + 1), 0.0085, 0.0085, y ? F : FI, 0.002)); }
    for (let i = 0; i < 6; i++) c.collar.push(cone(P("neck", -0.12 + i * 0.045, -0.06 + (i % 2) * 0.03, 0.12), P("chest2", 0.14 - i * 0.05, 0.02 - (i % 3) * 0.03, 0.17), 0.011, 0.007, i % 2 ? FI : F, 0.004));
  }, { hides: { hair: true, tail: true, locks: true } }),
  // armadeiro: gorro de couro com aba na orelha, colete com ferro e dente de mola, e a boca pendurada nas costas
  piece("x-gorro-armador", "head", (c) => {
    const G = "#6e4c34", D = "#46301f", P2 = "#cbb48a";
    c.hat.push(ell(H(0, 0.208, -0.02), [0.144, 0.112, 0.155], G, 0.02), carve(box(H(0, 0.09, 0.06), [0.3, 0.07, 0.3], G, 0.004), 0.01), ring(H(0, 0.168, -0.012), 0.132, 0.026, P2, 0.012, { sz: 1.1 } as Partial<Prim>), cone(H(0, 0.31, 0.06), H(0, 0.3, -0.14), 0.011, 0.011, D, 0.004));
    for (const s of [1, -1]) c.hat.push(box(H(0.122 * s, 0.075, -0.01), [0.016, 0.085, 0.052], G, 0.014, [0, 0, 0.08 * s], 0.006), ell(H(0.122 * s, 0.0, -0.01), [0.024, 0.022, 0.05], P2, 0.01));
    for (let i = 0; i < 6; i++) c.hat.push(cone(H(0.1 - i * 0.012, 0.21, 0.1 + i * 0.006), H(0.085 - i * 0.012, 0.26, 0.105 + i * 0.004), 0.006, 0.002, "#dfe5ee", 0.001));
  }, { hides: { ...no } }),
  piece("x-colete-armador", "chest", (c) => {
    const C = "#7a5a3c", D = "#46301f", FE = "#5a5e6a", AL = "#c8cfda", K = "#e0cfa2";
    vest(c, C, 1.02), skirtOn(c, D, "#8a6a48", 0.42, 0.158, 1, 0.1, [[-0.7, 0.7]]), belt(c, D, "#8a8f9a", 0.156);
    strap(c, [["chest2", 0.12, 0.1], ["chest", 0.02, 0.04], ["spine", -0.12, 0.02]], 0.02, D, 1);
    // rolo de corda atravessado e a boca de ferro nas costas, armada
    for (let i = 0; i < 12; i++) { const q = (k: number) => { const t = (k / 12) * Math.PI * 2; return P("hips", 0.17 + Math.sin(t) * 0.03, -0.05 + Math.cos(t) * 0.09, 0.05 + Math.sin(t) * 0.07); }; c.trim.push(cone(q(i), q(i + 1), 0.02, 0.02, i % 2 ? K : "#b8a474", 0.002)); }
    for (let i = 0; i < 14; i++) { const q = (k: number, r = 0.17) => { const t = (k / 14) * Math.PI * 2; return P("chest", Math.sin(t) * r, 0.03 + Math.cos(t) * r, -0.215); }; c.trim.push(cone(q(i), q(i + 1), 0.018, 0.018, FE, 0.002), cone(q(i + 0.5), q(i + 0.5, 0.115), 0.019, 0.002, AL, 0.001)); }
    c.trim.push(box(P("chest", 0, 0.03, -0.212), [0.18, 0.02, 0.014], FE, 0.004), ell(P("chest", 0, 0.03, -0.222), [0.045, 0.045, 0.014], "#3a3c44", 0.003));
    for (const [x, y] of [[-0.07, 0.03], [-0.02, 0.05], [0.09, -0.02]]) c.trim.push(cone(onTorso(c, "chest", x, y, 1, 0.004), onTorso(c, "chest", x + 0.012, y - 0.05, 1, 0.02), 0.014, 0.002, AL, 0.001));
  }, { slim: true }),
  piece("x-trapos", "chest", (c) => {
    const G = "#8a7a5e", D = "#5a4e3c";
    vest(c, G, 0.97);
    c.torso.push(paint(ell(P("chest", 0.09, 0.02, 0.14), [0.06, 0.07, 0.08], c.a.skin)), paint(ell(P("spine", -0.07, 0.03, 0.12), [0.05, 0.04, 0.07], c.a.skin)), paint(box(P("chest2", -0.09, 0.0, 0.14), [0.05, 0.05, 0.07], D, 0.004, [0, 0, 0.3])));
    belt(c, "#c8b48a", "#c8b48a", 0.142);
    kilt(c, G, D, 0.22, 8);
  }, { slim: true }),
  piece("x-lorica", "chest", (c) => {
    // couraça de lâminas da legião
    const M = "#aab4c0", D = "#6a7484", G = "#c8a04a", R = "#a02f3a";
    vest(c, D, 1.02);
    for (let i = 0; i < 5; i++) c.torso.push(ell(P("spine", 0, 0.24 - i * 0.062, 0.006), [0.205 - i * 0.016, 0.036, 0.152 - i * 0.007], i % 2 ? D : M, 0.004));
    c.torso.push(ell(P("chest2", 0, 0.03, 0.0), [0.225, 0.085, 0.15], M, 0.01));
    for (const q of [1, -1]) c.trim.push(ell(onTorso(c, "chest2", q * 0.09, 0.0, 1, 0.004), [0.03, 0.03, 0.01], G, 0.002));
    for (let i = 0; i < 4; i++) c.trim.push(box(onTorso(c, "spine", 0, 0.21 - i * 0.062, 1, 0.004), [0.02, 0.011, 0.008], G, 0.003));
    belt(c, "#4a2f24", G, 0.156);
    skirt(c, R, G, 0.2, 0.15, 10);
  }, { slim: true, under: { shirt: "#a02f3a", pants: "#6a4a3a" } }),
  piece("x-jaleco", "chest", (c) => {
    const G = "#c8c4b0", D = "#4a4a52", N = "#5ae08a";
    vest(c, G, 1.01);
    c.torso.push(paint(box(P("spine2", 0, 0.05, 0.16), [0.012, 0.24, 0.08], D, 0.003)), paint(ell(P("spine", 0.07, 0.02, 0.13), [0.06, 0.045, 0.07], "#7aa86a")), paint(ell(P("chest", -0.1, 0.03, 0.13), [0.034, 0.03, 0.06], "#8a5ac0")));
    strap(c, [["chest2", -0.15, 0.08], ["chest", -0.03, 0.0], ["spine", 0.13, 0.0]], 0.022, D, 1);
    strap(c, [["chest2", -0.15, 0.08], ["chest", -0.03, 0.0], ["spine", 0.13, 0.0]], 0.022, D, -1);
    for (let i = 0; i < 3; i++) { const p = onTorso(c, "chest", -0.06 + i * 0.06, 0.02 - i * 0.05, 1, 0.022); c.trim.push(ell(p, [0.018, 0.024, 0.016], [N, "#ff7a5a", "#5ab8ff"][i], 0.003), cone([p[0], p[1] + 0.02, p[2]], [p[0], p[1] + 0.04, p[2]], 0.008, 0.008, "#e8dcc0", 0.002)); }
    belt(c, D, "#c8a04a", 0.152);
    skirtOn(c, G, D, 0.52, 0.15, 1, 0.13);
  }, { slim: true }),
  piece("x-gala", "chest", (c) => {
    // vestido da corte: corpete e saia larga
    const G = "#c04a7a", D = "#7a2a50", T = "#e0b24a";
    vest(c, G, 0.96);
    c.torso.push(paint(cone(P("chest2", 0, 0.04, 0.13), P("hips", 0, 0.06, 0.12), 0.055, 0.02, "#fbeef4", 0)), paint(ell(P("chest2", 0, 0.075, 0.1), [0.12, 0.05, 0.08], c.a.skin)));
    for (let i = 0; i < 4; i++) c.trim.push(ell(onTorso(c, "chest", 0, 0.04 - i * 0.05, 1, 0.004), [0.017, 0.011, 0.007], T, 0));
    c.pad.push(ell(P("padL", 0.0, -0.03, 0), [0.092, 0.085, 0.092], G, 0.02), paint(ell(P("padL", 0.0, -0.1, 0), [0.14, 0.014, 0.14], T)));
    c.collar.push(ring(P("neck", 0, 0.0, 0.0), 0.062, 0.014, T, 0.003));
    skirtOn(c, G, T, 0.7, 0.155, 1, 0.24);
    void D;
  }, { open: true, slim: true, under: { shirt: "#fbeef4" } }),
  piece("x-manto-longo", "chest", (c) => {
    const G = "#4a3e5e", D = "#2a2238", T = "#a88ad0";
    vest(c, G, 1.02);
    c.torso.push(paint(box(P("spine2", 0, 0.03, 0.16), [0.035, 0.26, 0.08], D, 0.003)));
    for (const q of [1, -1]) c.torso.push(paint(box(P("spine2", q * 0.042, 0.03, 0.16), [0.006, 0.26, 0.08], T, 0.002)));
    c.arm.push(cone(P("foreArmL", 0, 0.0), P("handL", 0, 0.03), 0.062, 0.088, G, 0.02), paint(ell(P("handL", 0, 0.03), [0.12, 0.014, 0.12], T)), cone(P("upperArmL", 0, -0.03), P("foreArmL", 0, 0.0), 0.07, 0.064, G, 0.03));
    belt(c, T, "#c8a04a", 0.152);
    skirtOn(c, G, T, 0.72, 0.15, 1, 0.13);
  }, { slim: true }),
  // ---- ombro, costas e mão
  piece("x-ombreira-pele", "shoulders", (c) => { c.pad.push(ell(P("padL", 0.01, -0.01, 0), [0.1, 0.06, 0.1], "#e8dcc8", 0.01)); fur(c.pad, "padL", [0.012, -0.01, 0], 0.085, 0.085, 9, 0.06, 0.036, "#cbbca4", "#f4ecdc", 1.1); }),
  piece("x-ombreira-legiao", "shoulders", (c) => { const M = "#aab4c0", D = "#6a7484"; for (let i = 0; i < 4; i++) c.pad.push(ell(P("padL", 0.0 + i * 0.022, 0.02 - i * 0.036, 0), [0.108 - i * 0.005, 0.044, 0.112 - i * 0.004], i % 2 ? D : M, 0.003)); c.pad.push(carve(ell(P("padL", 0.05, -0.17, 0), [0.1, 0.07, 0.11], M), 0.004)); }),
  piece("x-ombreira-unica", "shoulders", (c) => { const L = "#5a4030"; c.pad.push(ell(P("padL", 0.01, -0.012, 0), [0.106, 0.07, 0.108], L, 0.01), ...[-1, 0, 1].map((i): Prim => cone(P("padL", 0.03, 0.03, i * 0.05), P("padL", 0.07, 0.12, i * 0.075), 0.022, 0.003, "#c8d0da", 0.006))); }),

  // ---- peças que só um raro usa
  piece("r-gelo", "head", (c) => {
    // coroa de gelo com pontas que crescem pra trás
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), h = 0.09 + (i % 2) * 0.05 + (z < 0 ? 0.05 : 0); c.hat.push(cone(H(x * 0.115, 0.195, z * 0.125 - 0.01), H(x * 0.165, 0.2 + h, z * 0.17 - 0.03), 0.032, 0.004, i % 2 ? "#e0f8ff" : "#8ad0f0", 0.006)); }
  }),
  piece("r-coral", "head", (c) => {
    for (const s of [1, -1]) for (const [x, y, z, l] of [[0.07, 0.27, 0.02, 0.16], [0.1, 0.22, -0.03, 0.12], [0.03, 0.29, -0.03, 0.2]]) for (const q of [-1, 0, 1]) c.hat.push(cone(H(x * s, y - 0.03, z), H((x + 0.02) * s + q * 0.02, y + l * 0.5, z), 0.017, 0.014, "#ff7a8a", 0.008), cone(H((x + 0.02) * s + q * 0.02, y + l * 0.5, z), H((x + 0.02) * s + q * 0.055, y + l * (q ? 0.85 : 1), z + q * 0.01), 0.014, 0.01, q ? "#ffb0b8" : "#ff7a8a", 0.006));
    c.hat.push(ring(H(0, 0.215, -0.01), 0.115, 0.016, "#f4e8d0", 0.004, { sz: 1.12 }), ell(H(0, 0.222, 0.128), [0.02, 0.024, 0.014], "#5ae0d0", 0.002));
  }),
  piece("r-chamas", "head", (c) => {
    // cabeleira de fogo
    for (let i = 0; i < 15; i++) { const u = (i % 5) / 2 - 1, v = Math.floor(i / 5); c.hat.push(cone(H(u * 0.08, 0.2 + (1 - u * u) * 0.06, 0.07 - v * 0.075), H(u * 0.12, 0.35 + (1 - u * u) * 0.12 + (i % 2) * 0.05, -0.02 - v * 0.1), 0.04, 0.004, ["#ff4a1a", "#ff8a1a", "#ffd23a"][i % 3], 0.01)); }
  }),
  piece("r-venda", "head", (c) => {
    c.hat.push(ring(H(0, 0.13, 0.004), 0.108, 0.024, "#8a2f2a", 0.006, { sz: 1.12 }), cone(H(0.02, 0.13, -0.125), H(0.06, -0.02, -0.19), 0.02, 0.012, "#8a2f2a", 0.006), cone(H(-0.02, 0.13, -0.125), H(-0.03, 0.0, -0.21), 0.02, 0.012, "#a83a32", 0.006), ring(H(0, 0.2, -0.004), 0.113, 0.012, "#3a3440", 0.004, { sz: 1.1 }));
  }),
  piece("r-totem", "head", (c) => {
    // máscara de madeira maior que a cabeça, com penas em leque
    const W = "#8a5a30", G = "#e8b84a", T = "#2f8a7a";
    c.hat.push(box(H(0, 0.13, 0.1), [0.17, 0.24, 0.05], W, 0.05), box(H(0, 0.12, 0.155), [0.03, 0.075, 0.03], G, 0.014, [0.15, 0, 0]), box(H(0, 0.0, 0.15), [0.09, 0.03, 0.02], "#2a1812", 0.012), box(H(0, 0.32, 0.14), [0.13, 0.022, 0.02], G, 0.01));
    for (const s of [1, -1]) c.hat.push(ell(H(0.075 * s, 0.185, 0.15), [0.045, 0.045, 0.016], G, 0.003), ell(H(0.075 * s, 0.185, 0.16), [0.024, 0.026, 0.014], "#2a1812", 0.001), box(H(0.075 * s, 0.245, 0.15), [0.055, 0.014, 0.02], T, 0.008, [0, 0, s * 0.3]), box(H(0.12 * s, 0.08, 0.145), [0.014, 0.075, 0.015], T, 0.006, [0, 0, s * 0.2]), cone(H(0.05 * s, 0.005, 0.165), H(0.05 * s, -0.045, 0.17), 0.014, 0.003, "#efe4c8", 0.002), ell(H(0.185 * s, 0.1, 0.09), [0.03, 0.05, 0.03], G, 0.004));
    for (let i = -4; i <= 4; i++) { const a = i * 0.27; c.hat.push(cone(H(Math.sin(a) * 0.14, 0.24 + Math.cos(a) * 0.1, 0.08), H(Math.sin(a) * 0.32, 0.24 + Math.cos(a) * 0.32, 0.04), 0.022, 0.036, i % 2 ? T : "#d8483a", 0.004), ell(H(Math.sin(a) * 0.32, 0.24 + Math.cos(a) * 0.32, 0.04), [0.03, 0.03, 0.016], G, 0.004)); }
  }, { hides: { ...no, beard: true } }),
  piece("r-sino", "head", (c) => {
    // sino de bronze no lugar do elmo
    const M = "#c8923e", D = "#7a5220";
    c.hat.push(cone(H(0, 0.3, 0), H(0, 0.14, 0), 0.125, 0.155, M, 0.02), cone(H(0, 0.14, 0), H(0, 0.02, 0), 0.155, 0.19, M, 0.02), carve(ell(H(0, -0.06, 0), [0.175, 0.13, 0.175], "#1a1218"), 0.006), ring(H(0, 0.02, 0), 0.196, 0.022, D, 0.004), ring(H(0, 0.24, 0), 0.142, 0.012, D, 0.003), ring(H(0, 0.12, 0), 0.164, 0.01, D, 0.003), cone(H(0, 0.4, 0), H(0, 0.47, 0), 0.034, 0.028, D, 0.01), ell(H(0, 0.5, 0), [0.05, 0.032, 0.02], D, 0.006));
    for (const s of [1, -1]) c.hat.push(paint(ell(H(0.055 * s, 0.155, 0.16), [0.032, 0.014, 0.06], "#ff9a3a")));
  }, { hides: { ...no, beard: true } }),
  piece("r-parafusos", "head", (c) => {
    for (const s of [1, -1]) c.hat.push(cone(H(0.1 * s, 0.16, 0), H(0.17 * s, 0.17, 0), 0.02, 0.02, "#8a94a2", 0.002), box(H(0.178 * s, 0.171, 0), [0.014, 0.036, 0.036], "#aab4c0", 0.008));
    c.hat.push(ell(H(0, 0.25, -0.02), [0.1, 0.075, 0.11], "#ffb0c8", 0.012), paint(box(H(0, 0.3, -0.02), [0.008, 0.06, 0.2], "#c8607a")), ring(H(0, 0.218, -0.01), 0.112, 0.012, "#8a94a2", 0.003, { sz: 1.1 }));
    for (let i = -2; i <= 2; i++) c.hat.push(ell(H(i * 0.032, 0.29 - Math.abs(i) * 0.012, 0.05), [0.022, 0.022, 0.03], "#ffb0c8", 0.004));
  }),
  piece("r-toque", "head", (c) => {
    const W = "#f0ead8";
    c.hat.push(cone(H(0, 0.2, -0.01), H(0, 0.32, -0.02), 0.122, 0.13, W, 0.01), ring(H(0, 0.215, -0.01), 0.122, 0.018, "#c8a04a", 0.004));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.hat.push(ell(H(Math.sin(a) * 0.1, 0.39, Math.cos(a) * 0.1 - 0.02), [0.088, 0.075, 0.088], W, 0.012)); }
    c.hat.push(ell(H(0, 0.43, -0.02), [0.1, 0.06, 0.1], W, 0.02));
  }, { hides: { ...no, fringe: true } }),
  piece("r-peruca", "head", (c) => {
    // penteado de torre com caravela em cima
    const W = "#f4eef4", D = "#d8c8dc";
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + k * 0.35, R = 0.115 - k * 0.012; if (k === 0 && Math.cos(a) > 0.75) continue; c.hat.push(ell(H(Math.sin(a) * R, 0.2 + k * 0.085, Math.cos(a) * R - 0.02), [0.05, 0.052, 0.05], i % 2 ? W : D, 0.008)); }
    c.hat.push(ell(H(0, 0.32, -0.02), [0.1, 0.17, 0.1], W, 0.01), ell(H(0, 0.53, -0.02), [0.05, 0.03, 0.095], "#8a5a34", 0.004), cone(H(0, 0.54, -0.02), H(0, 0.7, -0.02), 0.01, 0.008, "#6a4426", 0.002), box(H(0, 0.63, -0.01), [0.055, 0.045, 0.01], "#ffd0e8", 0.008));
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) c.hat.push(ell(H(s * (0.125 - i * 0.004), 0.13 - i * 0.05, -0.04), [0.034, 0.03, 0.034], i % 2 ? W : D, 0.004));
    for (const [x, y] of [[0.07, 0.33], [-0.08, 0.27], [0.02, 0.42]]) c.hat.push(ell(H(x, y, 0.08), [0.024, 0.024, 0.016], "#d84a8a", 0.002));
  }, { hides: no }),
  piece("r-barril", "chest", (c) => {
    // veste um barril preso por cordas
    const W = "#9a6a3e", D = "#6a4526", I = "#7a828c";
    c.torso.push(cone(P("chest", 0, 0.03), P("hips", 0, 0.03), 0.225, 0.225, W, 0.004), ell(P("spine", 0, 0.08), [0.262, 0.2, 0.25], W, 0.02), carve(ell(P("chest2", 0, 0.08), [0.2, 0.09, 0.19], D), 0.006));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.torso.push(paint(box(P("spine", Math.sin(a) * 0.26, 0.05, Math.cos(a) * 0.25), [0.005, 0.4, 0.05], D, 0.001, [0, a, 0]))); }
    c.torso.push(paint(ell(P("chest", 0, -0.0), [0.4, 0.018, 0.4], I)), paint(ell(P("hips", 0, 0.06), [0.4, 0.018, 0.4], I)));
    strap(c, [["chest2", 0.12, 0.02], ["chest2", 0.12, 0.09]], 0.014, "#c8b48a"), strap(c, [["chest2", -0.12, 0.02], ["chest2", -0.12, 0.09]], 0.014, "#c8b48a");
  }, { open: true }),
  piece("r-moedas", "chest", (c) => {
    // colete aberto coberto de moedas e um colar de corrente grossa
    const G = "#f0c040", R = "#8a2440";
    vest(c, R);
    c.torso.push(paint(cone(P("chest2", 0, 0.12, 0.14), P("spine", 0, 0.0, 0.14), 0.06, 0.045, c.a.skin, 0)));
    for (let i = 0; i < 26; i++) { const x = ((i % 7) - 3) * 0.042, y = 0.09 - Math.floor(i / 7) * 0.055; if (Math.abs(x) < 0.05) continue; c.trim.push(ell(onTorso(c, "chest", x, y, 1, 0.004), [0.02, 0.02, 0.007], G, 0.001)); }
    for (let i = -5; i <= 5; i++) c.trim.push(ell(onTorso(c, "chest2", i * 0.02, 0.03 + i * i * 0.0028, 1, 0.01), [0.015, 0.015, 0.012], G, 0.002));
    c.trim.push(ell(onTorso(c, "chest2", 0, -0.01, 1, 0.014), [0.034, 0.038, 0.013], G, 0.002), ell(onTorso(c, "chest2", 0, -0.01, 1, 0.026), [0.016, 0.018, 0.01], "#3ac08a", 0.001));
    belt(c, "#4a2a34", G, 0.152);
    kilt(c, R, G, 0.26, 5);
  }, { slim: true, open: true }),
  piece("r-perna", "legs", (c) => {
    // perna de placas de ferro com rebites e joelho de engrenagem
    const M = "#8a94a2", D = "#4e5664";
    c.leg.push(cone(P("thighL", 0, 0.0), P("thighL2", 0, -0.06), 0.112, 0.086, M, 0.004), cone(P("shinL", 0, -0.02), P("shinL2", 0, -0.09), 0.082, 0.056, M, 0.004), ell(P("shinL", 0, 0.015, 0), [0.094, 0.05, 0.094], D, 0.003), paint(ell(P("thighL2", 0, 0.0), [0.2, 0.012, 0.2], D)));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.legTrim.push(box(P("shinL", Math.sin(a) * 0.035, 0.015 + Math.cos(a) * 0.035, 0.1), [0.012, 0.012, 0.012], "#c88a3a", 0.003, [0, 0, -a])); }
    c.legTrim.push(ell(P("shinL", 0, 0.015, 0.1), [0.03, 0.03, 0.012], "#c88a3a", 0.002));
  }, { under: { pants: "#4e5664" } }),
  piece("r-arpoes", "back", (c) => {
    for (const [x, a, h] of [[-0.12, 0.35, 0.5], [0, 0.05, 0.58], [0.12, -0.3, 0.5]]) { const p = P("chest2", x, -0.25, -0.21), e: [number, number, number] = [p[0] - Math.sin(a) * h * 1.3, p[1] + Math.cos(a) * h * 1.3, p[2] - 0.02]; c.collar.push(cone(p, e, 0.014, 0.014, "#7a5a3a", 0.002), cone(e, [e[0] - Math.sin(a) * 0.14, e[1] + Math.cos(a) * 0.14, e[2]], 0.026, 0.003, "#c8d2de", 0.003)); for (const s of [1, -1]) c.collar.push(cone([e[0], e[1] + 0.05, e[2]], [e[0] + s * 0.045, e[1] - 0.015, e[2]], 0.012, 0.004, "#c8d2de", 0.003)); }
    c.collar.push(box(P("chest2", 0, -0.1, -0.2), [0.14, 0.1, 0.045], "#8a5a38", 0.03));
  }),
  piece("r-tonel", "back", (c) => {
    // alambique nas costas: caldeira de cobre, serpentina e chaminé
    const M = "#c87a4a", G = "#8affc0";
    c.collar.push(ell(P("chest2", 0, -0.12, -0.29), [0.17, 0.2, 0.15], M, 0.01), ring(P("chest2", 0, -0.12, -0.29), 0.165, 0.018, "#7a4426", 0.003, { sz: 0.92 }), cone(P("chest2", 0, 0.05, -0.29), P("chest2", 0, 0.24, -0.29), 0.055, 0.04, M, 0.01), cone(P("chest2", 0, 0.24, -0.29), P("chest2", 0.17, 0.27, -0.25), 0.036, 0.026, M, 0.01), cone(P("chest2", 0.17, 0.27, -0.25), P("chest2", 0.2, 0.12, -0.23), 0.026, 0.022, M, 0.01), ell(P("chest2", 0.2, 0.06, -0.23), [0.055, 0.065, 0.055], G, 0.002), ell(P("chest2", -0.1, 0.0, -0.4), [0.036, 0.036, 0.02], "#f0ead8", 0.002));
  }),
  piece("r-farol", "back", (c) => {
    // lampião de farol num mastro preso às costas
    const M = "#4a4650", Y = "#ffdc6a";
    c.collar.push(cone(P("chest2", 0, -0.3, -0.2), P("chest2", 0, 0.42, -0.22), 0.02, 0.018, "#6a4a30", 0.003), ell(P("chest2", 0, 0.56, -0.22), [0.085, 0.1, 0.085], Y, 0.002), ring(P("chest2", 0, 0.46, -0.22), 0.09, 0.018, M, 0.003), ring(P("chest2", 0, 0.65, -0.22), 0.085, 0.016, M, 0.003), cone(P("chest2", 0, 0.66, -0.22), P("chest2", 0, 0.77, -0.22), 0.09, 0.014, M, 0.004));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.collar.push(cone(P("chest2", Math.sin(a) * 0.092, 0.46, -0.22 + Math.cos(a) * 0.092), P("chest2", Math.sin(a) * 0.088, 0.65, -0.22 + Math.cos(a) * 0.088), 0.009, 0.009, M, 0.001)); }
  }),
];
