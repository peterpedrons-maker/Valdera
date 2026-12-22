import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LR, P, capeCloth, panelCloth, restHead, skirtCloth, sculptBoth, skin, skinGroups, type CapeStyle, type Geo, type WeaponId } from "./rig";
import { box, carve, charTex, cone, ell, field, markShiny, mirrorPrim, paint, ring, sculpt, SCULPT_LOD, type Prim, type Spread } from "./sculpt";

// =============================================================================
// Equipamentos: o personagem é um corpo base (aparência: pele, rosto, cabelo, barba,
// roupa de baixo) + uma peça por slot. Cada peça acrescenta formas às regiões do corpo
// (tronco, cabeça, ombro, braço, mão, perna) — como são campos de distância somados, a peça
// "veste" o que está por baixo e a cor de fora aparece. Trocar uma peça = remontar o corpo
// (com cache), então o visual muda de verdade: elmo, peitoral, ombreiras, manoplas, calças,
// botas, capa e arma.
// =============================================================================

export type Slot = "head" | "chest" | "shoulders" | "hands" | "legs" | "feet" | "back" | "weapon" | "offhand";
export const SLOTS: { id: Slot; name: string }[] = [
  { id: "weapon", name: "Arma" },
  { id: "offhand", name: "Escudo" },
  { id: "head", name: "Cabeça" },
  { id: "chest", name: "Peito" },
  { id: "shoulders", name: "Ombros" },
  { id: "hands", name: "Mãos" },
  { id: "legs", name: "Pernas" },
  { id: "feet", name: "Pés" },
  { id: "back", name: "Costas" },
];

export type Rarity = "comum" | "raro" | "épico" | "lendário";
export const RARITY_COLOR: Record<Rarity, string> = { comum: "#d8d8d8", raro: "#4aa8ff", épico: "#c070ff", lendário: "#ffb43a" };
// nível mínimo sugerido de cada raridade (o item de fim de jogo é o lendário)
export const RARITY_LEVEL: Record<Rarity, number> = { comum: 1, raro: 20, épico: 35, lendário: 50 };

export interface Appearance {
  female: boolean;
  skin: string;
  hair: "swept" | "wild" | "braid" | "short" | "none";
  hair1: string;
  hair2: string;
  beard: "short" | "big" | "long" | "none";
  shirt: string; // roupa de baixo (aparece onde nenhuma peça cobre)
  pants: string;
}

// regiões onde as peças acrescentam formas
interface Ctx {
  a: Appearance;
  fem: boolean;
  torso: Prim[];
  head: Prim[];
  hair: Prim[];
  hat: Prim[];
  collar: Prim[];
  pad: Prim[];
  arm: Prim[];
  hand: Prim[];
  pelvis: Prim[];
  leg: Prim[];
  foot: Prim[];
  cloth: Geo[];
  hideHair: boolean;
  hideTail: boolean;
  hideLocks: boolean;
  hideBeard: boolean;
  longSkirt: boolean;
  slim: boolean; // quadril mais justo (vai por baixo de um saiote)
  closed: boolean; // peito fechado até o pescoço (sem decote de camisa)
  // peças finas (fivela, cadarço, rebite): esculpidas à parte, com grade menor
  trim: Prim[];
  armTrim: Prim[];
  legTrim: Prim[];
  under?: string; // cor da roupa de baixo que a peça de peito impõe
  texFn: (hex: string, shine: number) => number;
}

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  def?: number;
  atk?: number;
  weapon?: { type: WeaponId; variant: number };
  shield?: number;
  hides?: { hair?: boolean; tail?: boolean; locks?: boolean; beard?: boolean };
  // roupa de baixo que vem com a peça (cota de malha, gibão acolchoado, calça grossa)
  under?: { shirt?: string; pants?: string };
  build?: (c: Ctx) => void;
}


// ------------------------------------------------------------------ paletas de material
const STEEL = { m: "#aab4c2", d: "#6f7b8e", l: "#d8e0ea", gold: "#d9a441", goldD: "#94692a" };
const HOLY = { m: "#e6dcc6", d: "#b3a483", l: "#fbf5e8", gold: "#e6b242", goldD: "#a87a28" };
const MAIL = "#7d8592"; // cota de malha
const LEATHER = { m: "#8f5f38", d: "#5e3c26", l: "#b07c4c", stitch: "#d8b27c" };
// metais reluzem (brilho especular no material do personagem)
markShiny(0.45, MAIL, "#646a75");
markShiny(1, STEEL.m, STEEL.l, HOLY.m, HOLY.l, STEEL.gold, HOLY.gold);
markShiny(0.6, STEEL.d, HOLY.d, STEEL.goldD, HOLY.goldD, "#a4a6b4", "#8a8694", "#6a7282", "#c8ccd8", "#d8a84a", "#e0b23e", "#f0c84a");

// ------------------------------------------------------------------ corpo base
function baseBody(c: Ctx) {
  const { a, fem } = c;
  const sh = a.shirt, shD = shade(sh, 0.8), pt = a.pants;
  // tronco: pelve, cintura, caixa torácica, peitoral/busto, trapézio — formas anatômicas
  // fundidas suavemente (k alto) em vez de um ovo só
  c.pelvis.push(ell(P("hips", 0, -0.02), [fem ? 0.16 : 0.15, 0.1, 0.118], pt, 0.05), ell(P("hips", 0, 0.03), [fem ? 0.136 : 0.143, 0.05, 0.112], pt, 0.04));
  c.torso.push(
    ell(P("hips", 0, 0.055), [fem ? 0.132 : 0.142, 0.05, 0.112], sh, 0.03),
    ell(P("spine", 0, 0.03, 0.005), [fem ? 0.116 : 0.138, 0.1, 0.108], sh, 0.07),
    ell(P("spine2", 0, 0.04, 0.008), [fem ? 0.124 : 0.15, 0.09, 0.115], sh, 0.07),
    ell(P("chest", 0, 0.06, 0.012), [fem ? 0.152 : 0.19, 0.12, 0.132], sh, 0.07),
    ell(P("chest2", 0, 0.015, -0.004), [fem ? 0.162 : 0.204, 0.105, 0.13], sh, 0.07),
    cone(P("neck", 0.025, -0.012, -0.02), P("chest2", 0.2, 0.07, -0.008), 0.044, 0.05, sh, 0.06),
    cone(P("neck", -0.025, -0.012, -0.02), P("chest2", -0.2, 0.07, -0.008), 0.044, 0.05, sh, 0.06),
  );
  if (fem) c.torso.push(ell(P("chest2", 0.056, -0.05, 0.075), [0.06, 0.056, 0.056], sh, 0.045), ell(P("chest2", -0.056, -0.05, 0.075), [0.06, 0.056, 0.056], sh, 0.045));
  else c.torso.push(ell(P("chest2", 0.07, -0.03, 0.082), [0.08, 0.058, 0.048], sh, 0.05), ell(P("chest2", -0.07, -0.03, 0.082), [0.08, 0.058, 0.048], sh, 0.05));
  // pescoço com o músculo lateral e a abertura da camisa
  c.torso.push(
    cone(P("neck", 0, -0.045), P("neck2", 0, 0.05, 0.008), fem ? 0.044 : 0.055, fem ? 0.04 : 0.05, a.skin, 0.03),
    cone(P("neck", 0.035, -0.03, 0.02), P("neck2", 0.0, 0.03, 0.045), 0.018, 0.014, a.skin, 0.03),
    cone(P("neck", -0.035, -0.03, 0.02), P("neck2", 0.0, 0.03, 0.045), 0.018, 0.014, a.skin, 0.03),
    ...(c.closed ? [] : [paint(ell(P("chest2", 0, 0.12, 0.09), [0.05, 0.055, 0.09], a.skin))]),
    ring(P("neck", 0, -0.028, -0.004), 0.068, 0.013, shD, 0.008, { sz: 1.02 }),
    carve(ell(P("neck", 0, -0.035, 0.085), [0.026, 0.03, 0.03], a.skin), 0.008),
  );
  // braço: deltoide, manga de pano dobrada no cotovelo, antebraço com músculo afunilando no punho
  const ak = fem ? 0.82 : 1;
  c.arm.push(
    ell(P("upperArmL", -0.022, -0.044), [0.06 * ak, 0.066, 0.064 * ak], sh, 0.05),
    cone(P("upperArmL", 0, -0.03), P("upperArmL2", 0, -0.07), 0.055 * ak, 0.053 * ak, sh, 0.04),
    ell(P("upperArmL", 0, -0.13, 0.012), [0.053 * ak, 0.07, 0.054 * ak], sh, 0.05),
    cone(P("upperArmL2", 0, -0.08), P("foreArmL", 0, 0.0), 0.05 * ak, 0.046 * ak, a.skin, 0.02),
    ell(P("foreArmL", 0.004, -0.055, 0.006), [0.049 * ak, 0.075, 0.046 * ak], a.skin, 0.04),
    cone(P("foreArmL", 0, -0.03), P("handL", 0, 0.012), 0.045 * ak, 0.029 * ak, a.skin, 0.04),
    ring(P("upperArmL2", 0, -0.082), 0.05 * ak, 0.016, shD, 0.008),
    ring(P("upperArmL2", 0, -0.102), 0.049 * ak, 0.014, sh, 0.006),
  );
  // mão: palma, dedos com falanges, polegar
  const hk = fem ? 0.84 : 1;
  c.hand.push(...handPrims(a.skin, hk));
  // pernas: calça com folga na coxa, joelho marcado e panturrilha
  const tk = fem ? 0.9 : 1;
  c.leg.push(
    cone(P("thighL", c.slim ? -0.008 : 0.004, 0.0), P("thighL2", 0, -0.02), (c.slim ? 0.084 : 0.098) * tk, 0.082 * tk, pt, 0.04),
    cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.03), 0.084 * tk, 0.066 * tk, pt, 0.04),
    ell(P("shinL", 0, 0.004, 0.016), [0.062 * tk, 0.055, 0.056 * tk], pt, 0.04),
    ell(P("shinL", 0, -0.11, -0.024), [0.06 * tk, 0.1, 0.058 * tk], pt, 0.05),
    cone(P("shinL", 0, -0.04), P("shinL2", 0, -0.08), 0.062 * tk, 0.048 * tk, pt, 0.04),
  );
  // pés: sapato simples de pano
  const shoe = "#6a5040";
  c.foot.push(
    cone(P("shinL2", 0, -0.09), P("footL", 0, 0.03), 0.052 * tk, 0.054 * tk, shoe, 0.03),
    ell(P("footL", 0, -0.008, 0.04), [0.056 * tk, 0.045, 0.1 * tk], shoe, 0.03),
    ell(P("toeL", 0, -0.004, 0.01), [0.054 * tk, 0.034, 0.056 * tk], shoe, 0.03),
    ell(P("footL", 0, -0.046, 0.035), [0.052 * tk, 0.012, 0.092 * tk], shade(shoe, 0.6), 0.004),
  );
}

// ponto da superfície do tronco visto de frente (s = 1) ou de trás (s = -1): peças finas
// (fivela, cadarço, bolsa) assentam exatamente em cima da roupa
function onTorso(c: Ctx, bone: string, x: number, y: number, s = 1, lift = 0): [number, number, number] {
  const p = P(bone, x, y);
  let z = 0.3 * s;
  for (let i = 0; i < 40; i++) {
    const d = field(c.torso, p[0], p[1], z);
    if (d < 0.001) break;
    z -= s * Math.max(0.001, d * 0.8);
  }
  return [p[0], p[1], z + s * lift];
}
// tira fina que segue a superfície do tronco entre pontos (x, altura no mundo)
function strap(c: Ctx, pts: [string, number, number][], r: number, col: string, s = 1, sz = 1) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [b0, x0, y0] = pts[i], [b1, x1, y1] = pts[i + 1];
    const p0 = P(b0, x0, y0), p1 = P(b1, x1, y1);
    const N = Math.max(2, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.03));
    let prev: [number, number, number] | null = null;
    for (let k = 0; k <= N; k++) {
      const t = k / N, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t;
      let z = 0.3 * s;
      for (let j = 0; j < 40; j++) {
        const d = field(c.torso, x, y, z);
        if (d < 0.001) break;
        z -= s * Math.max(0.001, d * 0.8);
      }
      const q: [number, number, number] = [x, y, z + s * r * 0.55];
      if (prev) c.trim.push(cone(prev, q, r, r, col, 0.004, sz !== 1 ? { sz } : {}));
      prev = q;
    }
  }
}
// saiote em abas que nasce no cinto e acompanha as coxas
function skirt(c: Ctx, col: string, edge: string, len: number, r = 0.152) {
  const y0 = restHead("hips").y + 0.05;
  const G = 0.035;
  const cuts = [0, 0.95, 1.95, Math.PI, Math.PI * 2 - 1.95, Math.PI * 2 - 0.95, Math.PI * 2];
  const panels = cuts.slice(1).map((b, i): [number, number] => [cuts[i] + G, b - G]);
  c.cloth.push(skin(skirtCloth(y0, len, r, 0.085, 0.84, panels, col, edge, charTex(col, 0)), ["hips", "thighL", "thighR"], null, 3));
}

function handPrims(col: string, hk: number, knuckle?: string): Prim[] {
  const h: Prim[] = [
    box(P("handL", 0, -0.045, 0.012), [0.03 * hk, 0.045 * hk, 0.05 * hk], col, 0.022, [0, 0, 0], 0.02),
    ell(P("fingL1", 0, -0.02, -0.012), [0.03 * hk, 0.028 * hk, 0.036 * hk], col, 0.014),
    ell(P("fingL2", 0, -0.017, -0.012), [0.027 * hk, 0.025 * hk, 0.032 * hk], col, 0.014),
    cone(P("idxL1"), P("idxL2"), 0.019 * hk, 0.017 * hk, col, 0.012),
    cone(P("idxL2"), P("idxL2", 0, -0.03), 0.017 * hk, 0.014 * hk, col, 0.012),
    cone(P("thumbL", 0, 0.01), P("thumbL", 0, -0.035, 0.03), 0.021 * hk, 0.015 * hk, col, 0.014),
  ];
  if (knuckle) h.push(box(P("handL", 0, -0.07, 0.01), [0.036 * hk, 0.02, 0.056 * hk], knuckle, 0.01, [0, 0, 0], 0.008));
  return h;
}

function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return "#" + c.getHexString();
}

// mistura duas cores (tons de mecha, bordas gastas)
function mixc(a: string, b: string, t: number) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

// ------------------------------------------------------------------ cabeça, rosto, cabelo
const lipColor = (a: Appearance) => mixc(shade(a.skin, 0.72), "#c0504a", a.female ? 0.5 : 0.22);
function buildHead(c: Ctx) {
  const { a, fem } = c;
  const s = a.skin;
  const H = (x: number, y: number, z: number) => P("head", x, y, z);
  const f = fem ? 0.93 : 1;
  // crânio, maçãs, mandíbula e queixo; órbitas fundas onde o olho pintado assenta; nariz com
  // ponte, ponta e asas; lábios em volume; orelha com concha
  c.head.push(
    ell(H(0, 0.163, -0.012), [0.106 * f, 0.114, 0.122], s, 0.03),
    ell(H(0, 0.098, 0.022), [0.088 * f, 0.1, 0.092], s, 0.05),
    fem ? ell(H(0, 0.036, 0.052), [0.05, 0.036, 0.05], s, 0.05) : box(H(0, 0.04, 0.036), [0.062, 0.034, 0.054], s, 0.03, [0.12, 0, 0], 0.04),
    ell(H(0, 0.014, 0.083), fem ? [0.02, 0.016, 0.018] : [0.03, 0.02, 0.022], s, 0.035),
    ell(H(0, 0.151, 0.094), [0.076 * f, fem ? 0.008 : 0.012, 0.022], s, 0.03),
    cone(H(0, 0.14, 0.106), H(0, 0.095, 0.132), 0.009, fem ? 0.0105 : 0.013, s, 0.014),
    ell(H(0, 0.089, 0.129), [fem ? 0.0125 : 0.016, 0.0115, 0.012], s, 0.01),
  );
  for (const q of [1, -1]) {
    c.head.push(
      ell(H(q * 0.054 * f, 0.1, 0.076), [0.028, 0.02, 0.026], s, 0.035),
      ell(H(q * 0.015, 0.0865, 0.117), [0.0095, 0.008, 0.012], s, 0.008),
      ell(H(q * 0.104 * f, 0.112, -0.006), [0.013, 0.031, 0.021], s, 0.012, { }),
      carve(ell(H(q * 0.038, 0.126, 0.124), [0.024, 0.013, 0.02], s), 0.022),
      carve(ell(H(q * 0.116 * f, 0.113, 0.0), [0.007, 0.018, 0.011], s), 0.006),
    );
  }
  // boca: lábio de cima fino, de baixo cheio, com a linha entre eles
  c.head.push(
    ell(H(0, 0.0605, 0.1125), [fem ? 0.021 : 0.026, 0.0052, 0.011], s, 0.006),
    ell(H(0, 0.05, 0.111), [fem ? 0.018 : 0.022, fem ? 0.0075 : 0.0065, 0.012], s, 0.006),
    carve(ell(H(0, 0.0555, 0.124), [fem ? 0.022 : 0.028, 0.0018, 0.013], s), 0.002),
  );
  if (c.hideBeard) return;
  const h = a.hair1, hl = mixc(h, a.hair2, 0.45), hd = shade(h, 0.78);
  const stache = (w: number, drop: number, r: number) => {
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.004, 0.0725, 0.123), H(q * w, 0.0725 - drop, 0.112 - w * 0.35), r, r * 0.35, hl, 0.008));
  };
  if (a.beard === "short") {
    // barba cheia aparada: casca fina que acompanha a mandíbula, costeletas e bigode
    c.head.push(
      box(H(0, 0.032, 0.036), [0.066, 0.034, 0.06], h, 0.032, [0.12, 0, 0], 0.03),
      ell(H(0, 0.012, 0.086), [0.034, 0.024, 0.026], h, 0.03),
      cone(H(0.012, 0.0, 0.092), H(0, -0.018, 0.092), 0.02, 0.006, hd, 0.02),
      paint(cone(H(0.1 * f, 0.135, 0.03), H(0.06 * f, 0.04, 0.062), 0.0155, 0.04, h, 0)),
      paint(cone(H(-0.1 * f, 0.135, 0.03), H(-0.06 * f, 0.04, 0.062), 0.0155, 0.04, h, 0)),
    );
    stache(0.044, 0.016, 0.0095);
  } else if (a.beard === "big" || a.beard === "long") {
    const long = a.beard === "long";
    c.head.push(box(H(0, 0.03, 0.036), [0.07, 0.036, 0.062], h, 0.032, [0.12, 0, 0], 0.03), paint(cone(H(0.1, 0.135, 0.03), H(0.06, 0.04, 0.062), 0.0155, 0.04, h, 0)), paint(cone(H(-0.1, 0.135, 0.03), H(-0.06, 0.04, 0.062), 0.0155, 0.04, h, 0)));
    // mechas que caem do queixo e da mandíbula, cada uma com o seu tom
    const n = 9, len = long ? 0.27 : 0.13;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const l = len * (1 - 0.45 * u * u) * (i % 2 ? 0.9 : 1);
      c.head.push(cone(H(u * 0.06, 0.03 + Math.abs(u) * 0.02, 0.082 - u * u * 0.045), H(u * 0.03, 0.02 - l, 0.105 - u * u * 0.03), 0.026, 0.005, i % 2 ? h : hl, 0.012));
    }
    stache(long ? 0.075 : 0.066, long ? 0.05 : 0.03, 0.0125);
    if (!long) c.head.push(ring(H(0, -0.055, 0.1), 0.014, 0.007, "#c9973a", 0.004));
  }
}

// mecha: fuso curvo em 2 trechos (raiz → meio → ponta), achatado contra a cabeça
function lock(out: Prim[], a: [number, number, number], m: [number, number, number], b: [number, number, number], r: number, col: string, tip = 0.3) {
  const p = (v: [number, number, number]) => P("head", v[0], v[1], v[2]);
  out.push(cone(p(a), p(m), r * 0.75, r * 1.08, col, 0.013), cone(p(m), p(b), r * 1.08, r * tip, col, 0.013));
}

function buildHair(c: Ctx) {
  const { a, fem } = c;
  if (c.hideHair || a.hair === "none") return;
  const h = a.hair1, l = mixc(h, a.hair2, 0.26), d = shade(h, 0.74);
  const f = fem ? 0.93 : 1;
  const O = c.hair;
  // calota rente (cor da sombra entre as mechas)
  O.push(ell(P("head", 0, 0.172, -0.024), [0.109 * f, 0.112, 0.122], d, 0.02), ell(P("head", 0, 0.115, -0.058), [0.099 * f, 0.085, 0.082], d, 0.03));
  const tone = (i: number) => (i % 3 === 0 ? l : i % 3 === 1 ? h : mixc(h, d, 0.35));
  if (a.hair === "swept" || a.hair === "short") {
    const sh = a.hair === "short";
    // penteado pra trás: nasce na linha da testa, sobe, assenta na nuca
    for (let i = -5; i <= 5; i++) {
      const u = i / 5;
      const lift = 0.012 + 0.012 * Math.cos(u * 1.4) + (i % 2 ? 0.004 : 0);
      lock(
        O,
        [u * 0.088 * f, 0.226 - u * u * 0.03, 0.078 - u * u * 0.032],
        [u * 0.1 * f, 0.272 - u * u * 0.062 + lift, 0.018],
        [u * 0.082 * f, 0.205 - u * u * 0.05, sh ? -0.13 : -0.142],
        0.0205, tone(i + 5), 0.45,
      );
    }
    // topete: três mechas que caem de lado
    lock(O, [-0.03, 0.232, 0.085], [0.012, 0.268, 0.1], [0.062, 0.222, 0.098], 0.019, l, 0.2);
    lock(O, [-0.055, 0.226, 0.072], [-0.025, 0.268, 0.09], [0.03, 0.24, 0.108], 0.018, h, 0.2);
    // lados e nuca
    for (const q of [1, -1]) {
      for (let i = 0; i < 4; i++) lock(O, [q * 0.094 * f, 0.215 - i * 0.022, 0.05 - i * 0.03], [q * 0.107 * f, 0.178 - i * 0.02, 0.005 - i * 0.034], [q * (0.09 - i * 0.012) * f, 0.1 - i * 0.012, -0.05 - i * 0.026], 0.019, tone(i + 1), 0.3);
      lock(O, [q * 0.096 * f, 0.19, 0.05], [q * 0.101 * f, 0.145, 0.045], [q * 0.096 * f, 0.105, 0.032], 0.012, h, 0.3); // costeleta
    }
    for (let i = -3; i <= 3; i++) lock(O, [i * 0.026, 0.18, -0.12], [i * 0.028, 0.11, -0.128], [i * 0.022, sh ? 0.055 : 0.03, -0.1], 0.021, tone(i + 4), 0.25);
  } else if (a.hair === "wild") {
    // juba solta: camadas de mechas pontudas que abrem pra trás e pros lados
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 13; i++) {
        const t = (i / 12) * Math.PI, o = k * 0.05;
        const cx = Math.cos(t), sz = Math.sin(t);
        lock(O, [cx * 0.09, 0.2 + o * 0.6, 0.02 - sz * 0.08], [cx * (0.145 + o * 0.3), 0.14 + o * 0.9, 0.0 - sz * 0.14], [cx * (0.19 - o * 0.3), 0.01 + o * 1.2 + (i % 2) * 0.03, -0.02 - sz * (0.19 - o)], 0.027, tone(i + k), 0.12);
      }
    for (let i = -3; i <= 3; i++) lock(O, [i * 0.024, 0.235, 0.07], [i * 0.032, 0.305, 0.035], [i * 0.04, 0.29, -0.11], 0.024, tone(i + 3), 0.2);
    lock(O, [0.02, 0.24, 0.078], [0.05, 0.25, 0.105], [0.075, 0.185, 0.098], 0.017, l, 0.15);
    lock(O, [-0.02, 0.24, 0.078], [-0.055, 0.245, 0.103], [-0.082, 0.18, 0.09], 0.017, h, 0.15);
  } else if (a.hair === "braid") {
    // repartido no meio, franja que emoldura o rosto, tudo puxado pra trança
    for (const q of [1, -1]) {
      for (let i = 0; i < 5; i++) lock(O, [q * 0.006, 0.262 - i * 0.002, 0.065 - i * 0.036], [q * (0.075 + i * 0.004) * f, 0.252 - i * 0.006, 0.05 - i * 0.036], [q * 0.06 * f, 0.17, -0.12], 0.021, tone(i), 0.5);
      lock(O, [q * 0.006, 0.258, 0.076], [q * 0.062, 0.228, 0.092], [q * 0.098, 0.12, 0.062], 0.018, l, 0.3);
      lock(O, [q * 0.03, 0.25, 0.072], [q * 0.085, 0.2, 0.07], [q * 0.102, 0.07, 0.03], 0.018, h, 0.25);
    }
    for (let i = -3; i <= 3; i++) lock(O, [i * 0.03, 0.2, -0.11], [i * 0.026, 0.13, -0.13], [i * 0.012, 0.07, -0.12], 0.022, tone(i + 3), 0.4);
  }
}

function buildHairChains(c: Ctx, out: Geo[]) {
  const { a } = c;
  const h = a.hair1, l = mixc(h, a.hair2, 0.26), d = shade(h, 0.82);
  const tailOk = !c.hideTail && a.hair === "braid";
  if (tailOk) {
    const long = a.hair === "braid";
    const tail: Prim[] = [];
    if (long) {
      // trança: gomos alternados
      for (let i = 0; i < 9; i++) {
        const b = i < 3 ? "hairB1" : i < 6 ? "hairB2" : "hairB3", k = (i % 3) / 3;
        tail.push(ell(P(b, (i % 2 ? 1 : -1) * 0.008, -0.066 * k, -0.088 * k), [0.03 - i * 0.0015, 0.024, 0.026 - i * 0.001], i % 2 ? l : h, 0.006));
      }
      tail.push(cone(P("hairB3", 0, -0.066, -0.088), P("hairB3", 0, -0.14, -0.1), 0.018, 0.004, h, 0.01), ring(P("hairB3", 0, -0.062, -0.08), 0.016, 0.008, "#b8433a", 0.004));
    } else {
      for (const [x, y, col] of [[0, 0, h], [0.013, 0.006, l], [-0.013, 0.003, d]] as const)
        tail.push(
          cone(P("hairB1", x * 0.5, 0.01 + y, 0.015), P("hairB2", x, y), 0.02, 0.026, col, 0.016),
          cone(P("hairB2", x, y), P("hairB3", x, y), 0.026, 0.022, col, 0.016),
          cone(P("hairB3", x, y), P("hairB3", x * 1.6, -0.04, -0.06), 0.022, 0.004, col, 0.016),
        );
      tail.push(ring(P("hairB1", 0, 0.0, 0.005), 0.022, 0.008, "#6a3a24", 0.004));
    }
    out.push(skin(sculpt(tail, 0.0085, 0.3, { texFn: c.texFn }), ["head", "hairB1", "hairB2", "hairB3"], null, 6));
  }
  if (!c.hideLocks && (a.hair === "wild" || a.hair === "braid")) {
    const lk: Prim[] = [cone(P("hairSL1", -0.016, 0.02, 0), P("hairSL2", -0.012), 0.014, 0.015, h, 0.01), cone(P("hairSL2", -0.012), P("hairSL2", -0.008, -0.06, 0.01), 0.015, 0.003, h, 0.01)];
    sculptBoth(out, lk, ["head", "hairSL1", "hairSL2"], 0.0085, 4, { texFn: c.texFn });
  }
}

// o que o rosto pintado precisa saber desta cabeça (a pintura assenta na superfície esculpida)
export interface FaceLook {
  key: string;
  prims: Prim[];
  origin: THREE.Vector3;
  female: boolean;
  brow: string;
  skin: string;
  lip: string;
  eye: string;
}
const EYES = ["#5b86a8", "#6d5a34", "#5d7d52", "#4a382a", "#7a8a96"];
export function faceLook(a: Appearance, eq: Equipment): FaceLook {
  const c = newCtx(a);
  c.hideBeard = !!(eq.head && ITEMS[eq.head]?.hides?.beard);
  buildHead(c);
  let n = 0;
  for (const ch of a.hair1 + a.skin + a.shirt) n = (n * 31 + ch.charCodeAt(0)) % 9973;
  return { key: JSON.stringify([a.skin, a.hair1, a.beard, a.female, c.hideBeard]), prims: c.head, origin: restHead("head"), female: a.female, brow: mixc(shade(a.hair1, 0.6), "#2a1a12", 0.3), skin: a.skin, lip: lipColor(a), eye: EYES[n % EYES.length] };
}
function newCtx(a: Appearance): Ctx {
  const hairs = new Set<string>();
  const add = (x: string) => hairs.add(x.toLowerCase());
  const h = a.hair1;
  const l5 = mixc(h, a.hair2, 0.26), d72 = shade(h, 0.74);
  [h, a.hair2, l5, mixc(h, a.hair2, 0.45), d72, shade(h, 0.82), shade(h, 0.78), mixc(h, d72, 0.35)].forEach(add);
  const skins = new Set([a.skin.toLowerCase(), lipColor(a).toLowerCase()]);
  return {
    a, fem: a.female, torso: [], head: [], hair: [], hat: [], collar: [], pad: [], arm: [], hand: [], pelvis: [], leg: [], foot: [], cloth: [], trim: [], armTrim: [], legTrim: [],
    hideHair: false, hideTail: false, hideLocks: false, hideBeard: false, longSkirt: false, slim: false, closed: false,
    // fio no cabelo e na barba, nada na pele; o resto pela cor
    texFn: (hex, sh) => {
      const x = hex.toLowerCase();
      return skins.has(x) ? 0 : hairs.has(x) ? 12 : charTex(hex, sh) || 5;
    },
  };
}

// ------------------------------------------------------------------ itens
const tabard = (c: Ctx, main: string, dark: string, trim: string, emblem: string | null, len = 0.36) => {
  const hipY = restHead("hips").y;
  c.cloth.push(skin(panelCloth([0, hipY - 0.01, 0.168], 0.22, len, 1, main, trim, emblem, 0.9, 2.5), ["hips", "tabardF1", "tabardF2"], null, 6));
  c.cloth.push(skin(panelCloth([0, hipY - 0.01, -0.168], 0.24, len, -1, dark, trim, null, 0.9, 2.5), ["hips", "tabardB1", "tabardB2"], null, 6));
};
const belt = (c: Ctx, col: string, buckle: string, r = 0.158, pouch: string | null = null) => {
  // cinto largo com fivela de moldura, passador e ponta caída
  c.trim.push(
    ring(P("hips", 0, 0.062), r, 0.0125, col, 0.003, { sz: 0.84 }),
    ring(P("hips", 0, 0.044), r + 0.002, 0.0125, col, 0.003, { sz: 0.84 }),
    ring(P("hips", 0, 0.053), r + 0.001, 0.0135, col, 0.003, { sz: 0.84 }),
  );
  const z = r * 0.84 + 0.014;
  c.trim.push(
    box(P("hips", 0, 0.053, z), [0.03, 0.026, 0.006], buckle, 0.005, [0, 0, 0], 0),
    carve(box(P("hips", 0, 0.053, z + 0.004), [0.02, 0.016, 0.01], col, 0.003), 0.001),
    box(P("hips", 0.004, 0.053, z + 0.003), [0.022, 0.0035, 0.004], buckle, 0.002, [0, 0, 0], 0),
    box(P("hips", -0.044, 0.018, z + 0.016), [0.013, 0.05, 0.0045], col, 0.004, [-0.42, -0.2, 0.12], 0),
  );
  if (pouch) {
    // bolsa de couro com aba e botão, do lado
    const q = 0.92, px = Math.sin(q) * (r + 0.05), pz = Math.cos(q) * (r + 0.05) * 0.84;
    c.trim.push(
      box(P("hips", px, 0.0, pz), [0.034, 0.036, 0.021], pouch, 0.014, [0, q, 0], 0.004),
      box(P("hips", px * 1.03, 0.018, pz * 1.03), [0.037, 0.021, 0.022], shade(pouch, 0.78), 0.01, [0, q, 0], 0.002),
      ell(P("hips", px * 1.13, 0.002, pz * 1.13), [0.006, 0.006, 0.006], buckle, 0),
    );
  }
};;

// peitoral de placas: dois volumes abaulados com quilha central, lâminas na cintura
// (faulds) e gorjal — tudo com borda dourada
function plateChest(c: Ctx, M: typeof STEEL, emblem: string, holy: boolean) {
  // peito e costas de aço com quilha central e abdômen em lâminas que se sobrepõem
  c.torso.push(
    ell(P("chest", 0, 0.062, 0.022), [0.214, 0.138, 0.158], M.m, 0.03),
    ell(P("chest2", 0, 0.012, 0.008), [0.22, 0.112, 0.152], M.m, 0.04),
    cone(P("chest2", 0, 0.03, 0.128), P("spine2", 0, 0.06, 0.145), 0.024, 0.03, M.m, 0.07),
    cone(P("neck", 0.03, -0.03, -0.02), P("chest2", 0.17, 0.085, -0.008), 0.05, 0.05, M.d, 0.03),
    cone(P("neck", -0.03, -0.03, -0.02), P("chest2", -0.17, 0.085, -0.008), 0.05, 0.05, M.d, 0.03),
    // gola de aço
    cone(P("neck", 0, -0.045, 0), P("neck", 0, 0.012, 0.002), 0.088, 0.078, M.m, 0.012),
    carve(cone(P("neck", 0, -0.01, 0), P("neck", 0, 0.1, 0.006), 0.066, 0.078, M.d), 0.006),
    // friso dourado: decote, base do peito
    paint(ell(P("chest", 0, -0.052, 0.02), [0.3, 0.0085, 0.3], M.gold)),
    paint(ell(P("chest2", 0, 0.083, 0.13), [0.115, 0.008, 0.1], M.gold)),
  );
  for (let i = 0; i < 3; i++) {
    const y = 0.052 - i * 0.05;
    c.torso.push(ell(P("spine2", 0, y, 0.008), [0.17 - i * 0.003, 0.034, 0.138 - i * 0.002], i % 2 ? M.d : M.m, 0.002));
  }
  // rebites e brasão em peça fina
  for (const s of [1, -1]) for (const [x, y] of [[0.115, 0.055], [0.15, 0.0]] as const) c.trim.push(ell(onTorso(c, "chest2", s * x, y, 1, 0.001), [0.0085, 0.0085, 0.006], M.gold, 0));
  const e = onTorso(c, "chest2", 0, -0.005, 1, 0.0);
  const at = (x: number, y: number, z: number): [number, number, number] => [e[0] + x, e[1] + y, e[2] + z];
  if (holy) {
    // sol de oito pontas
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2, l = i % 2 ? 0.05 : 0.068;
      c.trim.push(cone(at(Math.sin(t) * 0.018, Math.cos(t) * 0.018, 0.0), at(Math.sin(t) * l, Math.cos(t) * l, -0.012), 0.009, 0.0028, M.gold, 0.004));
    }
    c.trim.push(ell(at(0, 0, 0.002), [0.026, 0.026, 0.011], M.gold, 0.004), ell(at(0, 0, 0.008), [0.015, 0.015, 0.009], emblem, 0));
  } else {
    // escudete com leão estilizado (losango e barra)
    c.trim.push(
      box(at(0, 0.006, -0.002), [0.034, 0.032, 0.007], M.gold, 0.006, [0, 0, 0], 0.006),
      cone(at(0, -0.022, -0.002), at(0, -0.047, -0.004), 0.024, 0.004, M.gold, 0.012, { }),
      box(at(0, 0.004, 0.004), [0.025, 0.026, 0.006], emblem, 0.005, [0, 0, 0], 0.004),
      cone(at(0, -0.018, 0.003), at(0, -0.036, 0.0), 0.017, 0.003, emblem, 0.008),
      box(at(0, -0.002, 0.009), [0.0035, 0.024, 0.003], M.l, 0.002, [0, 0, 0], 0),
      box(at(0, 0.007, 0.009), [0.017, 0.0035, 0.003], M.l, 0.002, [0, 0, 0], 0),
    );
  }
  belt(c, LEATHER.d, M.gold, 0.166);
  // escarcelas: 3 lâminas por coxa penduradas do cinto
  for (let i = 0; i < 3; i++) c.leg.push(box(P("thighL", 0.022, 0.03 - i * 0.043, 0.078 - i * 0.004), [0.074 - i * 0.004, 0.028, 0.022], i % 2 ? M.d : M.m, 0.014, [0.08, 0.28, 0], 0.003));
  c.leg.push(paint(box(P("thighL", 0.022, -0.081, 0.09), [0.1, 0.007, 0.05], M.gold, 0.002, [0, 0.28, 0])));
}

const ITEM_LIST: Item[] = [
  // ---------------- cabeça
  {
    id: "elmo-cavaleiro", name: "Elmo do Cavaleiro", slot: "head", rarity: "raro", def: 6, hides: { hair: true, tail: true, locks: true },
    build: (c) => {
      // barbuta: cúpula com crista, abertura em T (olhos e nariz livres), bochecheiras e guarda-nuca
      const M = STEEL;
      c.hat.push(
        ell(P("head", 0, 0.17, -0.012), [0.124, 0.142, 0.144], M.m, 0.02),
        cone(P("head", 0, 0.12, -0.01), P("head", 0, 0.035, -0.012), 0.122, 0.116, M.m, 0.02, { sz: 1.08 }),
        carve(ell(P("head", 0, 0.0, 0.0), [0.104, 0.05, 0.118], M.m), 0.006),
        carve(box(P("head", 0, 0.03, 0.14), [0.034, 0.085, 0.09], M.m, 0.02), 0.006),
        carve(ell(P("head", 0, 0.128, 0.14), [0.068, 0.024, 0.075], M.m), 0.006),
        cone(P("head", 0, 0.06, -0.04), P("head", 0, 0.03, -0.075), 0.112, 0.12, M.m, 0.02, {}),
        cone(P("head", 0, 0.26, 0.115), P("head", 0, 0.31, 0.0), 0.009, 0.012, M.l, 0.02),
        cone(P("head", 0, 0.31, 0.0), P("head", 0, 0.24, -0.14), 0.012, 0.009, M.l, 0.02),
        // nasal
        box(P("head", 0, 0.128, 0.14), [0.0095, 0.038, 0.006], M.m, 0.004, [0.06, 0, 0], 0.01),
        // faixa dourada na testa
        paint(ell(P("head", 0, 0.176, 0), [0.3, 0.0085, 0.3], M.gold)),
      );
      for (const q of [1, -1]) for (let i = 0; i < 4; i++) {
        const t = 0.75 + i * 0.55;
        c.hat.push(ell(P("head", q * Math.sin(t) * 0.123, 0.176, -0.012 + Math.cos(t) * 0.142), [0.007, 0.007, 0.007], M.l, 0));
      }
      // penacho em mechas
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) / 2.5;
        c.hat.push(cone(P("head", u * 0.012, 0.31, 0.01 - i * 0.012), P("head", u * 0.03, 0.33 - i * 0.006, -0.1 - i * 0.012), 0.02, 0.021, i % 2 ? "#a82a34" : "#8a1f2a", 0.01));
        c.hat.push(cone(P("head", u * 0.03, 0.33 - i * 0.006, -0.1 - i * 0.012), P("head", u * 0.05, 0.17 - (i % 3) * 0.03, -0.215 - (i % 2) * 0.012), 0.021, 0.004, i % 2 ? "#a82a34" : "#8a1f2a", 0.01));
      }
    },
  },
  {
    id: "elmo-sagrado", name: "Elmo Alado Sagrado", slot: "head", rarity: "épico", def: 8, hides: { hair: true, tail: true, locks: true },
    build: (c) => {
      c.hat.push(
        ell(P("head", 0, 0.19, -0.01), [0.152, 0.122, 0.158], HOLY.m, 0.02),
        cone(P("head", 0.12, 0.17, 0.04), P("head", 0.112, 0.04, 0.07), 0.035, 0.028, HOLY.m, 0.02),
        cone(P("head", -0.12, 0.17, 0.04), P("head", -0.112, 0.04, 0.07), 0.035, 0.028, HOLY.m, 0.02),
        paint(ring(P("head", 0, 0.2, -0.01), 0.15, 0.016, HOLY.gold, 0, { sz: 1.04 })),
        paint(ell(P("head", 0, 0.24, 0.15), [0.03, 0.04, 0.03], "#3ab8ff")),
      );
      // asas: penas em leque, cada uma um fuso achatado
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
        const t = i / 3;
        c.hat.push(cone(P("head", s * 0.14, 0.22, -0.02), P("head", s * (0.2 + t * 0.03), 0.3 + t * 0.06, -0.08 - t * 0.09), 0.024, 0.006, i % 2 ? HOLY.gold : HOLY.l, 0.01, { sz: 0.5 }));
      }
    },
  },
  {
    id: "elmo-chifres", name: "Elmo de Chifres", slot: "head", rarity: "raro", def: 5, hides: { hair: true },
    build: (c) => {
      // cabelo escapando por baixo do elmo, atrás e dos lados
      if (c.a.hair !== "none")
        for (let i = 0; i < 9; i++) {
          const t = (i / 8) * Math.PI;
          c.hat.push(cone(P("head", Math.cos(t) * 0.11, 0.16, -0.04 - Math.sin(t) * 0.05), P("head", Math.cos(t) * 0.2, 0.0 - Math.sin(t) * 0.04, -0.1 - Math.sin(t) * 0.1), 0.045, 0.01, c.a.hair1, 0.03));
        }
      c.hat.push(ell(P("head", 0, 0.215, -0.01), [0.148, 0.1, 0.152], "#a4a6b4", 0.02), paint(ring(P("head", 0, 0.19, -0.01), 0.15, 0.016, "#5a5a66", 0, { sz: 1.03 })));
      for (let i = 0; i < 6; i++) c.hat.push(paint(ell(P("head", Math.sin((i / 5) * Math.PI - Math.PI / 2) * 0.13, 0.2, Math.cos((i / 5) * Math.PI - Math.PI / 2) * 0.13), [0.012, 0.012, 0.012], "#d8d0c0")));
      for (const s of [1, -1]) {
        c.hat.push(cone(P("head", s * 0.13, 0.22, 0), P("head", s * 0.24, 0.27, 0.02), 0.04, 0.03, "#e8dcc0", 0.02));
        c.hat.push(cone(P("head", s * 0.24, 0.27, 0.02), P("head", s * 0.27, 0.4, 0.07), 0.03, 0.005, "#e8dcc0", 0.02));
        c.hat.push(paint(ring(P("head", s * 0.2, 0.25, 0.01), 0.035, 0.008, "#8a6a4a")));
      }
    },
  },
  {
    id: "gorro-couro", name: "Gorro de Couro", slot: "head", rarity: "comum", def: 1, hides: { hair: true, locks: false },
    build: (c) => {
      // gorro de couro costurado, com aba curta e protetores de orelha amarrados
      const L = "#7a5434", D = "#5a3a22", S = "#c8a070";
      c.hat.push(
        ell(P("head", 0, 0.2, -0.015), [0.152, 0.118, 0.158], L, 0.02),
        paint(ring(P("head", 0, 0.165, -0.01), 0.153, 0.018, D, 0, { sz: 1.04 })),
        paint(box(P("head", 0, 0.3, -0.01), [0.008, 0.012, 0.15], S, 0.004, [0, 0, 0], 0.01)),
        box(P("head", 0, 0.165, 0.15), [0.11, 0.012, 0.035], D, 0.006, [-0.25, 0, 0], 0.008),
      );
      for (const s of [1, -1]) c.hat.push(box(P("head", s * 0.145, 0.09, -0.01), [0.018, 0.075, 0.06], L, 0.012, [0, 0, s * 0.12], 0.015), paint(ell(P("head", s * 0.155, 0.04, 0.0), [0.012, 0.012, 0.012], S)));
    },
  },
  {
    id: "capuz-cacador", name: "Capuz do Caçador", slot: "head", rarity: "comum", def: 2, hides: { hair: true, locks: false },
    build: (c) => {
      c.hat.push(
        ell(P("head", 0, 0.17, -0.02), [0.165, 0.165, 0.168], "#3a8a52", 0.03),
        carve(ell(P("head", 0, 0.11, 0.1), [0.12, 0.13, 0.1], "#3a8a52"), 0.0),
        cone(P("head", 0, 0.24, -0.12), P("head", 0, 0.05, -0.24), 0.07, 0.02, "#3a8a52", 0.04),
        paint(ring(P("head", 0, 0.12, 0.1), 0.12, 0.012, "#d8b070", 0, { sz: 0.6 })),
      );
    },
  },
  {
    id: "chapeu-arcano", name: "Chapéu Arcano", slot: "head", rarity: "raro", def: 2, atk: 3, hides: { hair: true, tail: true },
    build: (c) => {
      c.hat.push(
        ring(P("head", 0, 0.22, -0.01), 0.2, 0.028, "#4a3aa8", 0.02, { sz: 1 }),
        cone(P("head", 0, 0.22, -0.01), P("head", 0.04, 0.5, -0.06), 0.15, 0.05, "#4a3aa8", 0.04),
        cone(P("head", 0.04, 0.5, -0.06), P("head", 0.14, 0.6, -0.16), 0.05, 0.008, "#4a3aa8", 0.03),
        paint(ring(P("head", 0, 0.27, -0.015), 0.135, 0.022, "#f2c84a", 0)),
        paint(ell(P("head", 0.06, 0.34, 0.1), [0.03, 0.03, 0.04], "#5ae0ff")),
      );
      if (c.a.hair !== "none") {
        c.hat.push(cone(P("head", 0.12, 0.18, -0.02), P("head", 0.13, 0.02, -0.04), 0.05, 0.02, c.a.hair1, 0.03), cone(P("head", -0.12, 0.18, -0.02), P("head", -0.13, 0.02, -0.04), 0.05, 0.02, c.a.hair1, 0.03));
      }
    },
  },
  {
    id: "tiara", name: "Tiara de Ouro", slot: "head", rarity: "raro", def: 1, atk: 2,
    build: (c) => {
      c.hat.push(ring(P("head", 0, 0.2, 0.0), 0.142, 0.012, "#f2bd3e", 0.006, { sz: 1.05 }), ell(P("head", 0, 0.23, 0.145), [0.022, 0.03, 0.014], "#f2bd3e", 0.006), ell(P("head", 0, 0.23, 0.155), [0.012, 0.016, 0.01], "#5ae0ff", 0));
    },
  },

  // ---------------- peito
  { id: "couraca-cavaleiro", name: "Couraça do Cavaleiro", slot: "chest", rarity: "raro", def: 14, under: { shirt: MAIL }, build: (c) => { plateChest(c, STEEL, "#c8303c", false); tabard(c, "#2f4a86", "#253a68", "#c99a3e", "#c99a3e"); } },
  { id: "couraca-sagrada", name: "Couraça Sagrada", slot: "chest", rarity: "épico", def: 18, under: { shirt: MAIL }, build: (c) => { plateChest(c, HOLY, "#3ab8ff", true); tabard(c, "#e8e0cc", "#c9bfa6", "#d6a53c", "#3f78b0", 0.4); } },
  {
    id: "gibao-couro", name: "Gibão de Couro", slot: "chest", rarity: "comum", def: 8,
    build: (c) => {
      // colete de couro cru sobre camisa de linho: decote com cadarço, correia no peito com
      // fivela, cinto com bolsa, saiote em abas e lenço no pescoço
      const f = c.fem ? 0.86 : 1;
      const L = LEATHER;
      c.torso.push(
        ell(P("hips", 0, 0.055), [0.152 * f, 0.05, 0.122], L.m, 0.03),
        ell(P("spine", 0, 0.035, 0.008), [0.15 * f, 0.1, 0.12], L.m, 0.05),
        ell(P("spine2", 0, 0.04, 0.01), [0.16 * f, 0.092, 0.127], L.m, 0.05),
        ell(P("chest", 0, 0.06, 0.016), [0.2 * f, 0.124, 0.146], L.m, 0.05),
        ell(P("chest2", 0, 0.01, 0.0), [0.21 * f, 0.108, 0.143], L.m, 0.05),
        cone(P("neck", 0.045, -0.022, -0.02), P("chest2", 0.21, 0.07, -0.008), 0.046, 0.057, L.m, 0.05),
        cone(P("neck", -0.045, -0.022, -0.02), P("chest2", -0.21, 0.07, -0.008), 0.046, 0.057, L.m, 0.05),
      );
      if (c.fem) c.torso.push(ell(P("chest2", 0.056, -0.05, 0.08), [0.066, 0.062, 0.062], L.m, 0.04), ell(P("chest2", -0.056, -0.05, 0.08), [0.066, 0.062, 0.062], L.m, 0.04));
      // borda escura do decote e a camisa aparecendo no V
      c.torso.push(
        paint(cone(P("chest2", 0.05, 0.13, 0.11), P("chest", 0, 0.03, 0.16), 0.042, 0.013, L.d, 0)),
        paint(cone(P("chest2", -0.05, 0.13, 0.11), P("chest", 0, 0.03, 0.16), 0.042, 0.013, L.d, 0)),
        paint(cone(P("chest2", 0.04, 0.13, 0.11), P("chest", 0, 0.045, 0.16), 0.036, 0.006, c.a.shirt, 0)),
        paint(cone(P("chest2", -0.04, 0.13, 0.11), P("chest", 0, 0.045, 0.16), 0.036, 0.006, c.a.shirt, 0)),
        paint(ell(P("chest2", 0, 0.12, 0.1), [0.03, 0.05, 0.08], c.a.skin)),
      );
      // cadarço em X
      for (let i = 0; i < 3; i++) {
        const y = 0.03 - i * 0.032, w = 0.034 - i * 0.008;
        strap(c, [["chest2", -w, y], ["chest2", w, y - 0.026]], 0.0032, L.stitch);
        strap(c, [["chest2", w, y], ["chest2", -w, y - 0.026]], 0.0032, L.stitch);
      }
      // correia atravessada (frente e costas) com fivela
      strap(c, [["chest2", 0.15, 0.085], ["chest", 0.04, 0.03], ["spine", -0.13, 0.04]], 0.0125, L.d, 1);
      strap(c, [["chest2", 0.15, 0.085], ["chest", 0.04, 0.03], ["spine", -0.13, 0.04]], 0.0125, L.d, -1);
      const b = onTorso(c, "chest", 0.062, 0.055, 1, 0.011);
      c.trim.push(box(b, [0.02, 0.017, 0.0045], "#c9a25a", 0.004, [0, 0.15, 0.75], 0), box(b, [0.012, 0.0095, 0.007], L.d, 0.002, [0, 0.15, 0.75], 0));
      // costura das laterais e da frente
      for (const q of [1, -1]) strap(c, [["chest", q * 0.115 * f, 0.0], ["spine", q * 0.095 * f, 0.02]], 0.0028, L.stitch);
      // cava do braço com aba de couro
      c.arm.push(
        ell(P("upperArmL", -0.022, -0.026), [0.07 * f, 0.048, 0.073 * f], L.m, 0.03),
        paint(ell(P("upperArmL", 0, -0.052), [0.12, 0.0105, 0.12], L.d)),
      );
      // lenço no pescoço
      const N = "#9c3b2c";
      c.trim.push(
        ring(P("neck", 0, -0.02, 0.004), 0.066 * (c.fem ? 0.86 : 1), 0.0175, N, 0.012, { sz: 1.04 }),
        ell(P("neck", 0, -0.036, 0.076), [0.02, 0.016, 0.014], shade(N, 0.85), 0.006),
        cone(P("neck", 0.006, -0.045, 0.082), P("chest2", 0.026, 0.045, 0.125), 0.008, 0.017, N, 0.006, { sz: 0.6 }),
        cone(P("neck", -0.006, -0.045, 0.082), P("chest2", -0.02, 0.055, 0.12), 0.008, 0.015, shade(N, 0.9), 0.006, { sz: 0.6 }),
      );
      belt(c, L.d, "#c9a25a", 0.156 * (c.fem ? 0.93 : 1), "#7a4c2c");
      skirt(c, L.m, L.d, 0.2, 0.15 * (c.fem ? 0.97 : 1));
    },
  },
  // roupas de morador (não caem de monstro)
  {
    id: "tunica", name: "Túnica de Linho", slot: "chest", rarity: "comum", def: 1,
    build: (c) => {
      const f = c.fem ? 0.86 : 1, m = c.a.shirt, d = shade(m, 0.62), t = mixc(m, "#f0e4c8", 0.55);
      c.torso.push(
        ell(P("spine", 0, 0.03, 0.006), [0.146 * f, 0.1, 0.116], m, 0.05),
        ell(P("chest2", 0, 0.01, 0.0), [0.207 * f, 0.107, 0.138], m, 0.05),
        paint(cone(P("chest2", 0.034, 0.13, 0.11), P("chest", 0, 0.05, 0.16), 0.03, 0.008, t, 0)),
        paint(cone(P("chest2", -0.034, 0.13, 0.11), P("chest", 0, 0.05, 0.16), 0.03, 0.008, t, 0)),
        paint(cone(P("chest2", 0.026, 0.135, 0.11), P("chest2", 0, 0.0, 0.16), 0.024, 0.004, c.a.skin, 0)),
        paint(cone(P("chest2", -0.026, 0.135, 0.11), P("chest2", 0, 0.0, 0.16), 0.024, 0.004, c.a.skin, 0)),
      );
      for (const q of [0.01, -0.02]) strap(c, [["chest2", -0.02, q], ["chest2", 0.02, q - 0.012]], 0.003, d);
      belt(c, LEATHER.d, "#b08a50", 0.153 * (c.fem ? 0.93 : 1), c.fem ? null : "#6d4a30");
      skirt(c, m, t, 0.27, 0.149 * (c.fem ? 0.97 : 1));
    },
  },
  {
    id: "vestido", name: "Vestido de Aldeã", slot: "chest", rarity: "comum", def: 1,
    build: (c) => {
      const f = 0.88, m = c.a.shirt, L = shade(m, 0.6), linen = "#ece2cc";
      c.longSkirt = true;
      c.torso.push(
        // corpete justo por cima da blusa de linho
        ell(P("chest2", 0, 0.03, -0.002), [0.17 * f, 0.09, 0.132], linen, 0.05),
        ell(P("spine", 0, 0.035, 0.006), [0.13 * f, 0.1, 0.11], m, 0.04),
        ell(P("spine2", 0, 0.045, 0.008), [0.142 * f, 0.085, 0.118], m, 0.04),
        ell(P("chest", 0, 0.03, 0.012), [0.17 * f, 0.075, 0.132], m, 0.04),
        paint(ell(P("chest", 0, 0.115, 0.0), [0.3, 0.045, 0.3], linen)),
        paint(ell(P("chest2", 0, 0.12, 0.09), [0.062, 0.05, 0.1], c.a.skin)),
      );
      for (let i = 0; i < 4; i++) {
        const y = 0.06 - i * 0.04;
        strap(c, [["chest", -0.026, y], ["chest", 0.026, y - 0.024]], 0.003, linen);
        strap(c, [["chest", 0.026, y], ["chest", -0.026, y - 0.024]], 0.003, linen);
      }
      c.arm.push(ell(P("upperArmL", -0.018, -0.055), [0.056, 0.066, 0.058], linen, 0.05), cone(P("upperArmL", 0, -0.05), P("upperArmL2", 0, -0.07), 0.05, 0.047, linen, 0.03));
      const hy = restHead("hips").y;
      const bones = ["hips", "thighL", "thighR", "shinL", "shinR"];
      c.cloth.push(skin(skirtCloth(hy + 0.055, 0.72, 0.136, 0.2, 0.88, [[0, Math.PI * 2]], m, L, 5), bones, null, 2.4));
      // avental
      c.cloth.push(skin(skirtCloth(hy + 0.058, 0.5, 0.142, 0.19, 0.88, [[-0.62, 0.62]], linen, "#cfc2a4", 5), bones, null, 2.4));
      c.trim.push(ring(P("hips", 0, 0.055), 0.139, 0.011, "#cfc2a4", 0.003, { sz: 0.86 }));
    },
  },
  {
    id: "arnes-guerreiro", name: "Arnês do Bárbaro", slot: "chest", rarity: "comum", def: 5, atk: 4,
    build: (c) => {
      // peito nu com músculos marcados + tiras de couro em X e tatuagens
      const s = c.a.skin;
      c.torso.push(
        ell(P("spine", 0, 0.035, 0.01), [0.15, 0.1, 0.12], s, 0.06),
        ell(P("spine2", 0, 0.04, 0.014), [0.163, 0.09, 0.128], s, 0.06),
        ell(P("chest", 0, 0.06, 0.028), [0.218, 0.128, 0.152], s, 0.06),
        ell(P("chest2", 0, 0.0, 0.018), [0.232, 0.12, 0.148], s, 0.06),
        ell(P("chest2", -0.078, -0.01, 0.11), [0.078, 0.062, 0.05], s, 0.04),
        ell(P("chest2", 0.078, -0.01, 0.11), [0.078, 0.062, 0.05], s, 0.04),
        box(P("spine2", 0.035, 0.03, 0.125), [0.03, 0.028, 0.012], s, 0.012, [0, 0, 0], 0.03),
        box(P("spine2", -0.035, 0.03, 0.125), [0.03, 0.028, 0.012], s, 0.012, [0, 0, 0], 0.03),
        box(P("spine", 0.035, 0.06, 0.12), [0.028, 0.026, 0.012], s, 0.012, [0, 0, 0], 0.03),
        box(P("spine", -0.035, 0.06, 0.12), [0.028, 0.026, 0.012], s, 0.012, [0, 0, 0], 0.03),
        cone(P("chest2", 0.19, 0.08, 0.02), P("spine", -0.15, 0.0, 0.02), 0.028, 0.028, LEATHER.d, 0.01, { sz: 1 }),
        cone(P("chest2", -0.19, 0.08, 0.02), P("spine", 0.15, 0.0, 0.02), 0.028, 0.028, LEATHER.d, 0.01, { sz: 1 }),
        ell(P("spine2", 0, -0.02, 0.15), [0.035, 0.035, 0.02], "#d8d0c0", 0.006),
        paint(cone(P("chest2", 0.09, 0.02, 0.15), P("chest", 0.05, 0.0, 0.17), 0.012, 0.01, "#3a6ad8", 0)),
        paint(cone(P("chest2", -0.09, 0.02, 0.15), P("chest", -0.05, 0.0, 0.17), 0.012, 0.01, "#3a6ad8", 0)),
      );
      belt(c, LEATHER.d, "#d8d0c0", 0.17);
      c.arm.push(cone(P("upperArmL", 0, -0.01), P("upperArmL2", 0, -0.05), 0.08, 0.068, s, 0.04), paint(ring(P("upperArmL2", 0, -0.02), 0.075, 0.012, "#3a6ad8")));
      const hipY = restHead("hips").y;
      c.cloth.push(skin(panelCloth([0, hipY - 0.02, 0.16], 0.26, 0.34, 1, LEATHER.m, "#6a4a2a", null, 0.9, 2.5), ["hips", "tabardF1", "tabardF2"], null, 6));
      c.cloth.push(skin(panelCloth([0, hipY - 0.02, -0.16], 0.28, 0.34, -1, LEATHER.d, "#6a4a2a", null, 0.9, 2.5), ["hips", "tabardB1", "tabardB2"], null, 6));
    },
  },
  {
    id: "robe-arcano", name: "Robe Arcano", slot: "chest", rarity: "raro", def: 4, atk: 8,
    build: (c) => {
      const cl = "#4c4390", cd = "#342c62", tr = "#d8ae48";
      c.longSkirt = true;
      c.torso.push(
        ell(P("spine", 0, 0.04, 0.01), [0.16, 0.1, 0.13], cl, 0.06),
        ell(P("spine2", 0, 0.04, 0.01), [0.165, 0.09, 0.13], cl, 0.06),
        ell(P("chest", 0, 0.05, 0.02), [0.205, 0.122, 0.145], cl, 0.06),
        ell(P("chest2", 0, 0.01, 0.01), [0.218, 0.112, 0.142], cl, 0.06),
        ring(P("neck", 0, -0.01), 0.09, 0.04, cd, 0.02, { sz: 0.92 }),
        paint(cone(P("chest2", 0, 0.1, 0.145), P("spine", 0, -0.06, 0.135), 0.03, 0.04, tr, 0, { sz: 0.5 })),
        ring(P("spine", 0, -0.02), 0.165, 0.03, tr, 0.012, { sz: 0.8 }),
        box(P("spine", 0.06, -0.04, 0.142), [0.026, 0.06, 0.01], tr, 0.008, [0, 0, 0.1], 0.006),
        paint(ell(P("chest2", 0, 0.0, 0.15), [0.03, 0.03, 0.04], "#5ae0ff")),
      );
      // manga larga que abre no antebraço
      c.arm.push(
        cone(P("upperArmL", 0, -0.01), P("upperArmL2", 0, -0.06), 0.074, 0.066, cl, 0.03),
        cone(P("upperArmL2", 0, -0.06), P("foreArmL", 0, 0.0), 0.066, 0.06, cl, 0.03),
        cone(P("foreArmL", 0, 0.0), P("foreArmL2", 0, -0.08), 0.062, 0.11, cl, 0.03),
        carve(cone(P("foreArmL2", 0, -0.02), P("foreArmL2", 0, -0.12), 0.07, 0.1, cl), 0.01),
        paint(ring(P("foreArmL2", 0, -0.065), 0.105, 0.016, tr)),
      );
      const hipY = restHead("hips").y;
      c.cloth.push(skin(sculpt([cone(P("hips", 0, 0.02), P("hips", 0, -0.42), 0.18, 0.25, cd, 0.03, { sz: 0.85 })], 0.022), ["hips", "thighL", "thighR"], null, 3));
      c.cloth.push(skin(panelCloth([0, hipY + 0.03, 0.15], 0.42, 0.86, 1, cl, tr, null, 1.3, 3, false), ["hips", "tabardF1", "tabardF2"], null, 6));
      c.cloth.push(skin(panelCloth([0, hipY + 0.03, -0.15], 0.44, 0.86, -1, cd, tr, null, 1.3, 3, false), ["hips", "tabardB1", "tabardB2"], null, 6));
    },
  },

  // ---------------- ombros
  {
    id: "ombreiras-aco", name: "Ombreiras de Aço", slot: "shoulders", rarity: "raro", def: 6,
    build: (c) => pauldron(c, STEEL, 1, "#c8303c"),
  },
  {
    id: "ombreiras-sagradas", name: "Ombreiras Sagradas", slot: "shoulders", rarity: "épico", def: 8,
    build: (c) => {
      pauldron(c, HOLY, 1.12, "#3ab8ff");
      c.pad.push(ell(P("padL", -0.01, 0.065, -0.02), [0.07, 0.045, 0.1], HOLY.gold, 0.02), paint(ell(P("padL", -0.01, 0.1, -0.02), [0.04, 0.02, 0.08], HOLY.m)));
    },
  },
  {
    id: "ombreiras-couro", name: "Ombreiras de Couro", slot: "shoulders", rarity: "comum", def: 3,
    build: (c) => {
      c.pad.push(
        ell(P("padL", 0.0, -0.005, 0), [0.08, 0.045, 0.09], LEATHER.m, 0.015),
        carve(ell(P("padL", 0.0, -0.045, 0), [0.075, 0.05, 0.085], LEATHER.m), 0.01),
        ell(P("padL", 0.03, -0.045, 0), [0.07, 0.03, 0.085], LEATHER.d, 0.012),
        paint(ell(P("padL", 0.0, 0.0, 0), [0.095, 0.01, 0.105], LEATHER.stitch)),
      );
    },
  },
  {
    id: "manto-pele", name: "Manto de Pele", slot: "shoulders", rarity: "comum", def: 4,
    build: (c) => {
      const fur = "#8a6440", furL = "#b08a5e";
      c.torso.push(ell(P("chest2", 0, 0.12, -0.02), [0.25, 0.08, 0.17], fur, 0.04), paint(ell(P("chest2", 0, 0.08, 0.0), [0.27, 0.03, 0.19], shade(fur, 0.75))));
      for (let i = 0; i < 11; i++) {
        const ang = (i / 10) * Math.PI - Math.PI / 2;
        c.torso.push(cone(P("chest2", Math.sin(ang) * 0.22, 0.13, Math.cos(ang) * 0.1 - 0.04), P("chest2", Math.sin(ang) * 0.29, 0.0, Math.cos(ang) * 0.13 - 0.04), 0.04, 0.008, i % 2 ? fur : furL, 0.03));
      }
      c.pad.push(ell(P("padL", 0.0, 0.01, 0), [0.1, 0.06, 0.11], fur, 0.03));
    },
  },
  {
    id: "gola-arcana", name: "Gola Arcana", slot: "shoulders", rarity: "raro", def: 2, atk: 3,
    build: (c) => {
      c.pad.push(ell(P("padL", 0.0, 0.0, 0), [0.11, 0.06, 0.12], "#3a2a90", 0.03), paint(ell(P("padL", 0.02, -0.03, 0), [0.12, 0.012, 0.13], "#f2c84a")));
      c.torso.push(cone(P("chest2", 0, 0.1, -0.08), P("head", 0, 0.1, -0.14), 0.12, 0.14, "#3a2a90", 0.02, { sz: 0.55 }), carve(cone(P("chest2", 0, 0.12, -0.03), P("head", 0, 0.12, -0.08), 0.105, 0.13, "#3a2a90"), 0.01));
    },
  },

  // ---------------- mãos
  {
    id: "manoplas-aco", name: "Manoplas de Aço", slot: "hands", rarity: "raro", def: 5,
    build: (c) => {
      // cotoveleira com aleta, braçal em meia-cana e manopla de punho largo com dedos em placas
      const M = STEEL;
      c.arm.push(
        ell(P("foreArmL", 0, 0.004, -0.014), [0.06, 0.05, 0.06], M.m, 0.01),
        cone(P("foreArmL", 0.03, 0.0, -0.03), P("foreArmL", 0.082, 0.008, -0.03), 0.034, 0.008, M.m, 0.012),
        cone(P("foreArmL", 0, -0.07), P("handL", 0, 0.05), 0.055, 0.046, M.m, 0.004),
        cone(P("handL", 0, 0.062), P("handL", 0, 0.0), 0.062, 0.042, M.m, 0.004),
        paint(ell(P("handL", 0, 0.088), [0.2, 0.0065, 0.2], M.gold)),
        paint(ell(P("foreArmL", 0, -0.056), [0.2, 0.0055, 0.2], M.goldD)),
      );
      c.armTrim.push(ell(P("foreArmL", 0.02, 0.004, -0.07), [0.008, 0.008, 0.008], M.gold, 0), ell(P("foreArmL", 0.05, -0.1, 0.012), [0.007, 0.007, 0.007], M.gold, 0));
      c.hand.length = 0;
      c.hand.push(...handPrims(M.d, 1.02, M.m));
      for (let i = 0; i < 3; i++) c.hand.push(box(P("handL", 0.026, -0.018 - i * 0.026, 0.012), [0.012, 0.016, 0.046 - i * 0.003], M.m, 0.008, [0, 0, 0.08], 0.001));
    },
  },
  {
    id: "bracadeiras-couro", name: "Braçadeiras de Couro", slot: "hands", rarity: "comum", def: 2,
    build: (c) => {
      // braçal de couro amarrado por correias, luva sem dedos
      const k = c.fem ? 0.84 : 1, L = LEATHER;
      c.arm.push(
        cone(P("foreArmL", 0, -0.055), P("handL", 0, 0.03), 0.055 * k, 0.041 * k, L.m, 0.006),
        paint(ell(P("foreArmL", 0, -0.042), [0.2, 0.009, 0.2], L.d)),
        paint(ell(P("handL", 0, 0.03), [0.2, 0.009, 0.2], L.d)),
      );
      for (const y of [-0.075, -0.115, -0.155]) {
        const r = (0.056 + (y + 0.055) * 0.09) * k;
        c.armTrim.push(ring(P("foreArmL", 0, y), r, 0.0058, L.d, 0.002), box(P("foreArmL", r + 0.002, y, 0.0), [0.0045, 0.0095, 0.011], "#c9a25a", 0.003, [0, 0, 0], 0));
      }
      c.hand.length = 0;
      c.hand.push(...handPrims(c.a.skin, k), paint(box(P("handL", 0, -0.02, 0.01), [0.09, 0.052, 0.09], L.d, 0.01)));
    },
  },
  {
    id: "luvas-seda", name: "Luvas de Seda", slot: "hands", rarity: "raro", def: 1, atk: 3,
    build: (c) => {
      const k = c.fem ? 0.84 : 1;
      c.arm.push(cone(P("foreArmL2", 0, 0.04), P("handL", 0, 0.02), 0.048 * k, 0.058 * k, "#e8e4f4", 0.015), paint(ring(P("handL", 0, 0.025), 0.06 * k, 0.01, "#f2c84a")));
      c.hand.length = 0;
      c.hand.push(...handPrims("#e8e4f4", k));
    },
  },

  // ---------------- pernas
  {
    id: "grevas-aco", name: "Grevas de Aço", slot: "legs", rarity: "raro", def: 7, under: { pants: "#3a3f4c" },
    build: (c) => {
      greaves(c, STEEL, STEEL.m);
    },
  },
  {
    id: "calca-couro", name: "Calça de Couro", slot: "legs", rarity: "comum", def: 3,
    build: (c) => {
      const tk = c.fem ? 0.9 : 1;
      c.leg.push(
        cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.104 * tk, 0.092 * tk, "#7a5a40", 0.03),
        cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.02), 0.092 * tk, 0.072 * tk, "#7a5a40", 0.03),
        ell(P("shinL", 0, 0.0, 0.05), [0.058, 0.06, 0.04], LEATHER.d, 0.012),
        paint(cone(P("thighL", 0.09, 0.0, 0.0), P("shinL", 0.065, 0.02, 0.0), 0.008, 0.008, LEATHER.stitch, 0)),
      );
    },
  },
  {
    id: "perneiras-sagradas", name: "Perneiras Sagradas", slot: "legs", rarity: "épico", def: 9,
    under: { pants: "#4a463e" },
    build: (c) => {
      greaves(c, HOLY, HOLY.gold);
      c.legTrim.push(ell(P("shinL", 0, 0.014, 0.093), [0.0125, 0.016, 0.009], "#3f8fd0", 0));
    },
  },

  // ---------------- pés
  {
    id: "botas-couro", name: "Botas de Couro", slot: "feet", rarity: "comum", def: 2,
    build: (c) => boot(c, "#7a4e30", LEATHER.m, LEATHER.stitch, false),
  },
  {
    id: "botas-aco", name: "Sabatons de Aço", slot: "feet", rarity: "raro", def: 5,
    build: (c) => {
      const M = STEEL;
      c.foot.length = 0;
      c.foot.push(
        cone(P("shinL2", 0, 0.0), P("footL", 0, 0.04), 0.064, 0.056, M.d, 0.01),
        ell(P("footL", 0, 0.0, -0.016), [0.056, 0.054, 0.056], M.m, 0.004),
        ell(P("footL", 0, -0.008, 0.04), [0.058, 0.046, 0.1], M.d, 0.006),
        ell(P("footL", 0, -0.05, 0.035), [0.056, 0.0125, 0.095], "#33302e", 0.003),
      );
      // lâminas sobrepostas do peito do pé até a ponta
      for (let i = 0; i < 4; i++) c.foot.push(ell(P("footL", 0, 0.012 - i * 0.012, 0.03 + i * 0.035), [0.062 - i * 0.002, 0.044 - i * 0.003, 0.032], i % 2 ? M.d : M.m, 0.001));
      c.foot.push(cone(P("toeL", 0, -0.014, 0.02), P("toeL", 0, -0.02, 0.075), 0.036, 0.012, M.m, 0.012), paint(ell(P("shinL2", 0, 0.006), [0.2, 0.0065, 0.2], M.gold)));
    },
  },
  {
    id: "botas-pele", name: "Botas de Pele", slot: "feet", rarity: "comum", def: 3,
    build: (c) => boot(c, "#7a5434", "#a8845a", "#d8d0c0", true),
  },
  {
    id: "sapatos-arcanos", name: "Sapatos Arcanos", slot: "feet", rarity: "raro", def: 1, atk: 2,
    build: (c) => {
      c.foot.length = 0;
      c.foot.push(
        cone(P("shinL2", 0, -0.08), P("footL", 0, 0.03), 0.055, 0.058, "#3a2a4a", 0.03),
        ell(P("footL", 0, -0.005, 0.05), [0.064, 0.048, 0.12], "#3a2a4a", 0.03),
        cone(P("toeL", 0, -0.005, 0.0), P("toeL", 0, 0.05, 0.1), 0.05, 0.008, "#3a2a4a", 0.03),
        paint(ring(P("footL", 0, 0.03, 0.0), 0.06, 0.01, "#f2c84a")),
      );
    },
  },

  // ---------------- costas
  {
    id: "capa-viagem", name: "Capa de Viagem", slot: "back", rarity: "comum", def: 1,
    build: (c) => {
      // pano curto e gasto, sem barra, amarrado com cordão simples
      c.collar.push(ell(P("chest2", 0, 0.12, -0.105), [0.17, 0.045, 0.065], "#7a5a3a", 0.04), cone(P("chest2", 0.1, 0.11, 0.08), P("chest2", -0.1, 0.11, 0.08), 0.01, 0.01, "#4a3020", 0.01));
      capeBody(c, 0.38, 0.58, "#7a5a3a", "#5e4228", { ragged: true, hem: 0, flare: 0.2 });
    },
  },
  {
    id: "capa-cacador", name: "Capa do Caçador", slot: "back", rarity: "comum", def: 2,
    build: (c) => {
      // capuz dobrado atrás do pescoço e barra recortada em folhas
      c.collar.push(ell(P("chest2", 0, 0.13, -0.12), [0.16, 0.07, 0.09], "#2f6a3c", 0.04), carve(ell(P("chest2", 0, 0.17, -0.1), [0.12, 0.05, 0.06], "#2f6a3c"), 0.01));
      clasps(c, "#d8b070", false);
      capeBody(c, 0.42, 0.66, "#2f6a3c", "#1e4a2a", { ragged: true, hem: 0.08 });
    },
  },
  { id: "capa-carmesim", name: "Capa Carmesim", slot: "back", rarity: "raro", def: 3, build: (c) => cape(c, "#93232f", "#c99a3e", 0.86, {}) },
  {
    id: "capa-sagrada", name: "Capa Sagrada", slot: "back", rarity: "épico", def: 5,
    build: (c) => {
      // duas camadas: capa longa com sol nas costas + mantelete curto por cima dos ombros
      cape(c, "#e6decb", "#d6a53c", 0.86, { emblem: "#d6a53c" });
      const c1 = restHead("cape1");
      c.cloth.push(skin(capeCloth([0, c1.y + 0.05, c1.z + 0.0], 0.52, 0.3, "#d8ceb6", "#d6a53c", { hem: 0.2, flare: 0.5, lift: 0.025 }), CAPE_BONES, null, 6));
    },
  },
  {
    id: "manto-estrelado", name: "Manto Estrelado", slot: "back", rarity: "épico", def: 2, atk: 5,
    build: (c) => cape(c, "#2a2460", "#5ae0ff", 0.9, { stars: "#e8f4ff", hem: 0.06, flare: 0.45 }),
  },
  {
    id: "manto-real", name: "Manto Real", slot: "back", rarity: "lendário", def: 7, atk: 3,
    build: (c) => {
      // manto longo e largo com gola de arminho (branco com pintas), brasão de coroa e
      // fivelas grandes com gemas ligadas por corrente
      const fur = "#f4f0e6";
      c.collar.push(ring(P("chest2", 0, 0.11, -0.02), 0.17, 0.055, fur, 0.03, { sz: 0.9 }), ell(P("chest2", 0, 0.12, -0.12), [0.22, 0.07, 0.09], fur, 0.04));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        c.collar.push(paint(ell(P("chest2", Math.cos(a) * 0.2, 0.15, -0.02 + Math.sin(a) * 0.18), [0.012, 0.018, 0.012], "#1a1a1a")));
      }
      for (const s of [1, -1]) c.collar.push(ell(P("chest2", s * 0.12, 0.09, 0.14), [0.036, 0.036, 0.024], "#f2bd3e", 0.008), ell(P("chest2", s * 0.12, 0.09, 0.16), [0.018, 0.018, 0.012], "#c8303c", 0));
      c.collar.push(cone(P("chest2", 0.11, 0.08, 0.16), P("chest2", 0, 0.03, 0.18), 0.008, 0.008, "#f2bd3e", 0.004), cone(P("chest2", -0.11, 0.08, 0.16), P("chest2", 0, 0.03, 0.18), 0.008, 0.008, "#f2bd3e", 0.004));
      capeBody(c, 0.56, 0.98, "#7a1f3a", "#c99a3e", { emblem: "#c99a3e", hem: 0.08, flare: 0.5 });
    },
  },

  // ---------------- armas (o tipo define a classe/moveset; a variante é só o visual)
  { id: "montante-ferro", name: "Montante de Ferro", slot: "weapon", rarity: "comum", atk: 14, weapon: { type: "greatsword", variant: 0 } },
  { id: "montante-cavaleiro", name: "Montante do Cavaleiro", slot: "weapon", rarity: "raro", atk: 22, weapon: { type: "greatsword", variant: 1 } },
  { id: "montante-dragao", name: "Montante do Dragão Ancião", slot: "weapon", rarity: "lendário", atk: 34, weapon: { type: "greatsword", variant: 2 } },
  { id: "espada-curta", name: "Espada Curta", slot: "weapon", rarity: "comum", atk: 8, weapon: { type: "sword", variant: 0 } },
  { id: "espada-templario", name: "Espada do Templário", slot: "weapon", rarity: "raro", atk: 14, weapon: { type: "sword", variant: 1 } },
  { id: "lamina-aurora", name: "Lâmina da Aurora", slot: "weapon", rarity: "lendário", atk: 24, weapon: { type: "sword", variant: 2 } },
  { id: "machado-lenhador", name: "Machado de Lenhador", slot: "weapon", rarity: "comum", atk: 10, weapon: { type: "axe", variant: 0 } },
  { id: "machado-guerra", name: "Machado de Guerra", slot: "weapon", rarity: "raro", atk: 20, weapon: { type: "axe", variant: 1 } },
  { id: "ceifador-runico", name: "Ceifador Rúnico", slot: "weapon", rarity: "lendário", atk: 30, weapon: { type: "axe", variant: 2 } },
  { id: "arco-curto", name: "Arco Curto", slot: "weapon", rarity: "comum", atk: 9, weapon: { type: "bow", variant: 0 } },
  { id: "arco-longo", name: "Arco Longo", slot: "weapon", rarity: "raro", atk: 15, weapon: { type: "bow", variant: 1 } },
  { id: "arco-elfico", name: "Arco Élfico", slot: "weapon", rarity: "lendário", atk: 24, weapon: { type: "bow", variant: 2 } },
  { id: "cajado-carvalho", name: "Cajado de Carvalho", slot: "weapon", rarity: "comum", atk: 8, weapon: { type: "staff", variant: 0 } },
  { id: "cajado-cristal", name: "Cajado de Cristal", slot: "weapon", rarity: "raro", atk: 17, weapon: { type: "staff", variant: 1 } },
  { id: "cajado-arquimago", name: "Cajado do Arquimago", slot: "weapon", rarity: "lendário", atk: 26, weapon: { type: "staff", variant: 2 } },

  // ---------------- escudos (só o Paladino, que usa espada de uma mão)
  { id: "broquel-madeira", name: "Broquel de Madeira", slot: "offhand", rarity: "comum", def: 4, shield: 0 },
  { id: "escudo-templario", name: "Escudo do Templário", slot: "offhand", rarity: "raro", def: 10, shield: 1 },
  { id: "egide-solar", name: "Égide Solar", slot: "offhand", rarity: "lendário", def: 18, shield: 2 },
];
export const ITEMS: Record<string, Item> = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i]));
export const itemsForSlot = (slot: Slot, weapon?: WeaponId) =>
  ITEM_LIST.filter((i) => i.slot === slot && (slot !== "weapon" || i.weapon!.type === weapon) && (slot !== "offhand" || weapon === "sword"));
// espaços que a classe usa (escudo só com espada de uma mão)
export const slotsFor = (weapon: WeaponId) => SLOTS.filter((s) => s.id !== "offhand" || weapon === "sword");

function greaves(c: Ctx, M: typeof STEEL, knee: string) {
  // coxote, joelheira com aleta e greva de meia-cana com aresta
  c.leg.push(
    cone(P("thighL", 0.004, -0.06, 0.012), P("thighL2", 0, -0.11, 0.006), 0.1, 0.078, M.m, 0.004),
    ell(P("shinL", 0, 0.012, 0.024), [0.074, 0.06, 0.066], knee, 0.003),
    cone(P("shinL", 0.03, 0.01, 0.03), P("shinL", 0.088, 0.018, 0.0), 0.034, 0.008, knee, 0.012),
    cone(P("shinL", 0, -0.045, -0.006), P("shinL2", 0, -0.085, 0.0), 0.076, 0.056, M.m, 0.004),
    cone(P("shinL", 0, -0.05, 0.066), P("shinL2", 0, -0.07, 0.052), 0.012, 0.008, M.m, 0.03),
    paint(ell(P("thighL2", 0, -0.112), [0.2, 0.006, 0.2], M.gold)),
    paint(ell(P("shinL", 0, -0.058), [0.2, 0.0055, 0.2], M.gold)),
  );
  c.legTrim.push(ell(P("shinL", 0, 0.014, 0.09), [0.012, 0.012, 0.008], M.gold, 0.002), ell(P("shinL", 0.07, 0.014, 0.03), [0.0075, 0.0075, 0.0075], M.gold, 0));
}

function pauldron(c: Ctx, M: typeof STEEL, big: number, gem: string) {
  // ombreira: cúpula baixa + 3 lâminas que descem pelo braço, aba erguida protegendo o pescoço
  const B = big;
  c.pad.push(
    ell(P("padL", 0.012, -0.012, 0), [0.1 * B, 0.074 * B, 0.108 * B], M.m, 0.01),
    ell(P("padL", 0.046, -0.052, 0), [0.092 * B, 0.05, 0.1 * B], M.d, 0.002),
    ell(P("padL", 0.058, -0.086, 0), [0.084 * B, 0.046, 0.094 * B], M.m, 0.002),
    ell(P("padL", 0.062, -0.118, 0), [0.078 * B, 0.042, 0.088 * B], M.d, 0.002),
    carve(ell(P("padL", 0.035, -0.17, 0), [0.075 * B, 0.075, 0.082 * B], M.m), 0.004),
    box(P("padL", -0.052, 0.058, 0.0), [0.0085, 0.034, 0.06 * B], M.m, 0.0075, [0, 0, 0.42], 0.016),
    paint(box(P("padL", -0.066, 0.089, 0.0), [0.03, 0.007, 0.1], M.gold, 0.002, [0, 0, 0.42])),
    paint(ell(P("padL", 0.02, -0.036, 0), [0.14 * B, 0.0055, 0.15 * B], M.gold)),
    paint(ell(P("padL", 0.062, -0.146, 0), [0.1 * B, 0.0065, 0.11 * B], M.gold)),
    ell(P("padL", 0.018, 0.012, 0.094 * B), [0.017, 0.017, 0.012], M.gold, 0.003),
    ell(P("padL", 0.018, 0.012, 0.101 * B), [0.01, 0.01, 0.01], gem, 0),
  );
  for (const z of [-0.06, 0.06]) c.pad.push(ell(P("padL", 0.09 * B, -0.03, z), [0.007, 0.007, 0.007], M.l, 0));
}

function boot(c: Ctx, main: string, cuff: string, trim: string, fur: boolean) {
  const tk = c.fem ? 0.9 : 1;
  const sole = shade(main, 0.5), dk = shade(main, 0.76);
  c.foot.length = 0;
  // cano ajustado, gáspea, biqueira, salto e sola separados
  c.foot.push(
    cone(P("shinL2", 0, 0.05), P("footL", 0, 0.03), 0.07 * tk, 0.056 * tk, main, 0.02),
    ell(P("footL", 0, -0.004, 0.036), [0.06 * tk, 0.05, 0.1 * tk], main, 0.03),
    ell(P("toeL", 0, 0.0, 0.012), [0.057 * tk, 0.037, 0.058 * tk], main, 0.02),
    ell(P("footL", 0, 0.0, -0.022), [0.05 * tk, 0.05, 0.05 * tk], main, 0.02),
    ell(P("footL", 0, -0.05, 0.035), [0.056 * tk, 0.0135, 0.095 * tk], sole, 0.004),
    ell(P("toeL", 0, -0.02, 0.012), [0.056 * tk, 0.0135, 0.058 * tk], sole, 0.004),
    box(P("footL", 0, -0.052, -0.03), [0.044 * tk, 0.016, 0.034 * tk], sole, 0.012, [0, 0, 0], 0.004),
    paint(ell(P("toeL", 0, 0.0, 0.05), [0.09, 0.05, 0.052], dk)),
    paint(ell(P("footL", 0, 0.0, -0.062), [0.09, 0.055, 0.036], dk)),
  );
  if (fur) {
    c.foot.push(ell(P("shinL2", 0, 0.055, 0), [0.1, 0.05, 0.1], cuff, 0.016));
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      c.legTrim.push(cone(P("shinL2", Math.sin(t) * 0.08, 0.075, Math.cos(t) * 0.08), P("shinL2", Math.sin(t) * 0.1, 0.0 - (i % 2) * 0.015, Math.cos(t) * 0.1), 0.026, 0.004, i % 2 ? cuff : shade(cuff, 0.8), 0.01));
    }
  } else {
    // boca dobrada do cano + duas correias com fivela
    c.foot.push(cone(P("shinL2", 0, 0.075), P("shinL2", 0, 0.03), 0.079 * tk, 0.084 * tk, cuff, 0.006), carve(ell(P("shinL2", 0, 0.11, 0), [0.07 * tk, 0.03, 0.07 * tk], cuff), 0.004));
  }
  for (const y of fur ? [-0.05, -0.1] : [-0.03, -0.095]) {
    const r = (0.063 + y * 0.055) * tk;
    c.legTrim.push(ring(P("shinL2", 0, y), r, 0.0072, dk, 0.002), box(P("shinL2", r * 0.75, y, r * 0.78), [0.0125, 0.0115, 0.004], trim, 0.003, [0, 0.76, 0], 0));
  }
}

const CAPE_BONES = ["chest2", "cape1", "cape2", "cape3", "cape4", "cape5", "scarf1", "scarf2", "scarf3", "scarf4", "scarf5"];
function capeBody(c: Ctx, width: number, len: number, main: string, trim: string, st: CapeStyle) {
  const c1 = restHead("cape1");
  c.cloth.push(skin(capeCloth([0, c1.y + 0.04, c1.z - 0.01], width, len, main, trim, st), CAPE_BONES, null, 6));
}
function clasps(c: Ctx, color: string, big: boolean) {
  const r = big ? 0.026 : 0.02;
  for (const q of [1, -1]) c.collar.push(ell(P("chest2", q * 0.115, 0.085, 0.135), [r, r, 0.011], color, 0.004), ell(P("chest2", q * 0.115, 0.085, 0.145), [r * 0.45, r * 0.45, 0.007], "#8a2430", 0));
}
// capa padrão: gola enrolada atrás do pescoço + fivelas na frente dos ombros
function cape(c: Ctx, main: string, trim: string, len: number, st: CapeStyle) {
  c.collar.push(
    ell(P("chest2", 0, 0.12, -0.105), [0.2, 0.055, 0.075], main, 0.04),
    ell(P("chest2", 0.13, 0.11, 0.02), [0.05, 0.05, 0.11], main, 0.03),
    ell(P("chest2", -0.13, 0.11, 0.02), [0.05, 0.05, 0.11], main, 0.03),
  );
  clasps(c, "#d9a441", false);
  capeBody(c, 0.46, len, main, trim, st);
}

// barras pintadas em anel (punhos, cintos, canos de bota, bordas de placa) ganham relevo: além
// da cor, um friso sólido fino que salta da superfície — a divisão entre peças fica visível
function emboss(prims: Prim[]): Prim[] {
  return prims.flatMap((p) => (p.paint && p.kind === "ring" && !p.sub ? [p, { ...p, paint: false, r: p.r * 0.7, k: 0.004 } as Prim] : [p]));
}

// ------------------------------------------------------------------ montagem
export type Equipment = Partial<Record<Slot, string>>;

export function buildCharacter(a: Appearance, eq: Equipment): Geo {
  for (const id of Object.values(eq)) if (id && ITEMS[id]?.under) a = { ...a, ...ITEMS[id].under };
  const c = newCtx(a);
  const items = SLOTS.map((s) => (eq[s.id] ? ITEMS[eq[s.id]!] : null)).filter((i): i is Item => !!i);
  for (const it of items) {
    if (it.hides?.hair) c.hideHair = true;
    if (it.hides?.tail) c.hideTail = true;
    if (it.hides?.locks) c.hideLocks = true;
    if (it.hides?.beard) c.hideBeard = true;
  }
  c.closed = !!eq.chest && !["gibao-couro", "tunica", "vestido"].includes(eq.chest);
  c.slim = ["gibao-couro", "tunica", "vestido"].includes(eq.chest ?? "");
  baseBody(c);
  buildHead(c);
  buildHair(c);
  // ordem de vestir: de dentro pra fora (calça → bota → peito → mãos → ombros → capa → cabeça)
  const order: Slot[] = ["legs", "feet", "chest", "hands", "shoulders", "back", "head"];
  for (const s of order) {
    const it = eq[s] ? ITEMS[eq[s]!] : null;
    it?.build?.(c);
  }
  const g: Geo[] = [];
  // cada região é esculpida uma vez por combinação de formas (cache pela descrição das
  // primitivas): trocar as botas só reesculpe as pernas, o resto vem pronto
  const part = (prims: Prim[], bones: string[], voxel: number, ao?: number, tie?: number) => cached("s", prims, bones, voxel, () => skin(sculpt(prims, voxel, ao, { texFn: c.texFn, tie }), bones, null));
  const both = (prims: Prim[], bones: string[], voxel: number) => cached("b", prims, bones, voxel, () => {
    const out: Geo[] = [];
    sculptBoth(out, prims, bones, voxel, 4, { texFn: c.texFn });
    return mergeGeometries(out)!;
  });
  // corpo contínuo: tronco + braços + pernas numa superfície só (cada parte com os próprios ossos)
  const TORSO = ["hips", "spine", "spine2", "chest", "chest2", "neck", "neck2"];
  const ARM = ["chest2", "clavicleL", "upperArmL", "upperArmL2", "foreArmL", "foreArmL2", "handL"];
  const LEG = ["hips", "thighL", "thighL2", "shinL", "shinL2", "footL", "toeL"];
  const legs = emboss([...c.leg, ...c.foot]);
  const torso = emboss(c.torso);
  const arm = emboss(c.arm);
  // duas malhas contínuas: tronco + braços e pelve + pernas. Separadas porque, na pose de
  // montagem, a mão encosta na coxa — juntas, a pele grudaria uma na outra
  const body = (key: string, groups: [Prim[], string[]][], spread: (Spread | null)[] = []) =>
    cached(key, groups.flatMap(([p]) => p), [], 0.0135, () =>
      skinGroups(
        sculpt(groups.flatMap(([p]) => p), 0.0135, 0.4, { groups: groups.map(([p]) => p), k: 0.03, texFn: c.texFn, spread }),
        groups.map(([, b]) => b),
        4,
        spread,
      ),
    );
  const OPEN = 0.75, sh = restHead("upperArmL");
  g.push(
    body("up", [
      [torso, TORSO],
      [arm, ARM],
      [arm.map(mirrorPrim), ARM.map((b) => LR(b, "R"))],
    ], [null, { x: sh.x, y: sh.y, ang: OPEN }, { x: -sh.x, y: sh.y, ang: -OPEN }]),
    body("low", [
      [c.pelvis, ["hips", "thighL", "thighR"]],
      [legs, LEG],
      [legs.map(mirrorPrim), LEG.map((b) => LR(b, "R"))],
    ]),
  );
  g.push(part(c.head, ["neck2", "head"], 0.0065, 0.22, 0.001));
  if (c.hair.length) g.push(part(c.hair, ["head"], 0.0075, 0.34, 0));
  if (c.hat.length) g.push(part(c.hat, ["head"], 0.011));
  if (c.collar.length) g.push(part(c.collar, ["chest2", "neck"], 0.013));
  const chains: Geo[] = [];
  buildHairChains(c, chains);
  g.push(...chains);
  if (c.pad.length) g.push(both(c.pad, ["padL"], 0.012));
  g.push(both(c.hand, ["handL", "idxL1", "idxL2", "fingL1", "fingL2", "thumbL"], 0.009));
  if (c.trim.length) g.push(part(c.trim, TORSO, 0.0068, 0.3, 0.001));
  if (c.armTrim.length) g.push(both(c.armTrim, ARM, 0.0068));
  if (c.legTrim.length) g.push(both(c.legTrim, LEG, 0.0068));
  g.push(...c.cloth);
  return mergeGeometries(g)!;
}

const partCache = new Map<string, Geo>();
function cached(kind: string, prims: Prim[], bones: string[], voxel: number, make: () => Geo): Geo {
  const key = kind + voxel * SCULPT_LOD.k + bones.join() + JSON.stringify(prims, (k, v) => (k === "m" ? undefined : typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v));
  let g = partCache.get(key);
  if (!g) {
    g = make();
    partCache.set(key, g);
  }
  return g;
}

const charCache = new Map<string, Geo>();
export function characterGeometry(a: Appearance, eq: Equipment, lod = 1): Geo {
  // a arma não muda o corpo
  const key = JSON.stringify(a) + "|" + SLOTS.filter((s) => s.id !== "weapon" && s.id !== "offhand").map((s) => eq[s.id] ?? "-").join(",") + "@" + lod;
  let g = charCache.get(key);
  if (!g) {
    SCULPT_LOD.k = lod;
    try {
      g = buildCharacter(a, eq);
    } finally {
      SCULPT_LOD.k = 1;
    }
    charCache.set(key, g);
  }
  return g;
}

export function equipStats(eq: Equipment) {
  let def = 0, atk = 0;
  for (const s of SLOTS) {
    const it = eq[s.id] ? ITEMS[eq[s.id]!] : null;
    if (it) {
      def += it.def ?? 0;
      atk += it.atk ?? 0;
    }
  }
  return { def, atk };
}

// ------------------------------------------------------------------ classes: aparência + equipamento inicial
export const CLASS_APPEARANCE: Record<WeaponId, Appearance> = {
  // Guerreiro (montante de 2 mãos) e Paladino (espada + escudo)
  greatsword: { female: false, skin: "#e9b48e", hair: "swept", hair1: "#6b4229", hair2: "#a87446", beard: "short", shirt: "#ddd2b8", pants: "#434b5e" },
  sword: { female: false, skin: "#eab48e", hair: "swept", hair1: "#c9a05a", hair2: "#ecd49a", beard: "short", shirt: "#e8e0cc", pants: "#5a5648" },
  axe: { female: false, skin: "#e2a47c", hair: "wild", hair1: "#c4502a", hair2: "#f08a4a", beard: "big", shirt: "#8a6a4a", pants: "#5a3a22" },
  bow: { female: true, skin: "#f4c4a0", hair: "braid", hair1: "#e8c060", hair2: "#fff0a0", beard: "none", shirt: "#d8ccb0", pants: "#4a4030" },
  staff: { female: false, skin: "#f0bf9a", hair: "none", hair1: "#e8e8f0", hair2: "#ffffff", beard: "long", shirt: "#d8ccb0", pants: "#2a2450" },
};

export const CLASS_LOADOUT: Record<WeaponId, Equipment> = {
  greatsword: { weapon: "montante-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-couro", back: "capa-carmesim" },
  sword: { weapon: "espada-templario", offhand: "escudo-templario", head: "elmo-sagrado", chest: "couraca-sagrada", shoulders: "ombreiras-sagradas", hands: "manoplas-aco", legs: "perneiras-sagradas", feet: "botas-aco", back: "capa-sagrada" },
  axe: { weapon: "machado-guerra", head: "elmo-chifres", chest: "arnes-guerreiro", shoulders: "manto-pele", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-pele" },
  bow: { weapon: "arco-longo", head: "capuz-cacador", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro", back: "capa-cacador" },
  staff: { weapon: "cajado-cristal", head: "chapeu-arcano", chest: "robe-arcano", shoulders: "gola-arcana", hands: "luvas-seda", feet: "sapatos-arcanos" },
};

// formas de UMA peça de equipamento, soltas (pros ícones da mochila)
export function buildPartPrims(id: string): Prim[] {
  const it = ITEMS[id];
  if (!it?.build) return [];
  const c = newCtx(CLASS_APPEARANCE.sword);
  it.build(c);
  const right = [...c.pad, ...c.hand, ...c.arm, ...c.armTrim, ...c.leg, ...c.foot, ...c.legTrim];
  const both = it.slot === "legs" || it.slot === "feet";
  return it.slot === "chest" ? [...c.torso, ...c.trim] : it.slot === "head" ? c.hat : both ? [...right, ...right.map(mirrorPrim)] : right;
}
