import type { Barba, Cabelo, Marca } from "../sim/data/aparencia";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROUPAS_INIMIGOS } from "./gear-inimigos";
import { ROUPAS_CHEFES } from "./figurinos";
import { ROUPAS_CLASSE } from "./gear-classe";
import { ROUPAS } from "./gear-outras";
import { TRAJES } from "./trajes";
import { TRAJES_NATAL } from "./trajes-natal";
import "./trajes-feitos";
import "./trajes-clerigo";
import "./trajes-bardo";
import "./trajes-ladino";
import "./trajes-forte";
import "./trajes-50";
import { LR, P, capeCloth, panelCloth, restHead, skirtCloth, sculptBoth, skin, skinGroups, type CapeStyle, type Geo, type MainWeapon, type WeaponId } from "./rig";
import { box, carve, charTex, cone, ell, field, markShiny, mirrorPrim, paint, ring, sculpt, SCULPT_LOD, type Prim, type Saia, type Spread } from "./sculpt";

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
  hair: Cabelo;
  hair1: string;
  hair2: string;
  beard: Barba;
  shirt: string; // roupa de baixo (aparece onde nenhuma peça cobre)
  pants: string;
  olho?: string; // cor da íris; sem ela, sai das outras cores
  rosto?: number; // ROSTOS de sim/data/aparencia.ts
  marca?: Marca;
  dye?: Record<string, string>; // troca de cor das peças (inimigos): cor original → cor nova
}

// regiões onde as peças acrescentam formas
export interface Ctx {
  a: Appearance;
  fem: boolean;
  torso: Prim[];
  head: Prim[];
  justo?: boolean; // com elmo ou capuz: o rosto largo encolhe pra caber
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
  saia: Saia[]; // saias maciças, parte do corpo
  arcos: { arc: [number, number][]; col: string; edge: string; len: number; geo: () => Geo }[]; // aba ou painel: pintado na saia, ou pano solto se não houver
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
  fringe: boolean | "frente"; // chapéu que deixa franja e nuca de fora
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
  hides?: { fringe?: boolean | "frente"; // "frente" = capuz: só a franja, sem costeleta nem nuca
    hair?: boolean; tail?: boolean; locks?: boolean; beard?: boolean };
  // roupa de baixo que vem com a peça (cota de malha, gibão acolchoado, calça grossa)
  under?: { shirt?: string; pants?: string };
  open?: boolean; // deixa o decote de fora
  slim?: boolean; // tem saiote curto: quadril mais justo por baixo
  build?: (c: Ctx) => void;
}


// ------------------------------------------------------------------ paletas de material
// Cada faixa tem o SEU metal, o seu pano e o seu recorte; nunca a mesma peça repintada.
export interface Metal { m: string; d: string; l: string; gold: string; goldD: string; cloth: string; clothD: string; gem: string }
const BRONZE: Metal = { m: "#b87a3e", d: "#7d4a24", l: "#dba764", gold: "#e6bd66", goldD: "#a8762f", cloth: "#a5302a", clothD: "#74201d", gem: "#a5302a" };
const STEEL: Metal = { m: "#b3bfcd", d: "#75849a", l: "#e6edf5", gold: "#e8b448", goldD: "#a87828", cloth: "#2f55a8", clothD: "#203a78", gem: "#d23a3a" };
const HOLY: Metal = { m: "#efe6d2", d: "#bfae8a", l: "#fffaf0", gold: "#f0bd4a", goldD: "#b3852c", cloth: "#f2ead6", clothD: "#d4c8ab", gem: "#3fa8e8" };
const MAIL = "#6d7684"; // cota de malha
export const LEATHER = { m: "#a8683a", d: "#6a3f24", l: "#cc9058", stitch: "#edcb90" };
const SCARF = "#b8382c";
markShiny(0.35, MAIL);
markShiny(0.85, BRONZE.m, BRONZE.l, STEEL.m, STEEL.l, HOLY.m, HOLY.l);
markShiny(0.8, BRONZE.gold, STEEL.gold, HOLY.gold);
markShiny(0.5, BRONZE.d, STEEL.d, HOLY.d, BRONZE.goldD, STEEL.goldD, HOLY.goldD, "#e0b23e", "#f0c84a", "#d8a84a", "#f2c84a");

// ------------------------------------------------------------------ corpo base
// O corpo NU de equipamento: pele, camisa, calça e sapato. Existe sempre, inteiro; toda peça é
// esculpida por cima dele e usa os mesmos ossos. Traço de desenho animado elegante: tronco em V,
// membros que afinam e abrem de novo (coxa → joelho → bota), poucas formas, grandes e limpas.
function baseBody(c: Ctx) {
  const { a, fem } = c;
  const nu = a.shirt === a.skin, sh = a.shirt, shD = nu ? sh : shade(sh, 0.78), pt = a.pants;
  const tr = nu && fem ? "#6b4a30" : sh; // tronco: mulher sempre de colete, também nas peças de braço nu e peito aberto
  c.pelvis.push(ell(P("hips", 0, -0.02), [fem ? 0.158 : 0.146, 0.1, 0.115], pt, 0.05), ell(P("hips", 0, 0.03), [fem ? 0.132 : 0.136, 0.05, 0.108], pt, 0.04));
  c.torso.push(
    ell(P("hips", 0, 0.055), [fem ? 0.124 : 0.132, 0.05, 0.106], tr, 0.03),
    ell(P("spine", 0, 0.03, 0.005), [fem ? 0.106 : 0.124, 0.1, 0.1], tr, 0.07),
    ell(P("spine2", 0, 0.04, 0.008), [fem ? 0.118 : 0.144, 0.09, 0.112], tr, 0.07),
    ell(P("chest", 0, 0.055, 0.012), [fem ? 0.148 : 0.194, 0.115, 0.134], tr, 0.07),
    ell(P("chest2", 0, 0.015, -0.002), [fem ? 0.158 : 0.212, 0.1, 0.132], tr, 0.07),
    // trapézio: do pescoço ao ombro (mais baixo quando há peça fechada por cima, senão a camisa vaza na gola)
    ...[1, -1].map((q) => (c.closed ? cone(P("neck", q * 0.025, -0.024, -0.02), P("chest2", q * 0.195, 0.062, -0.006), 0.044, 0.052, tr, 0.06) : cone(P("neck", q * 0.03, -0.008, -0.022), P("chest2", q * 0.2, 0.066, -0.006), fem ? 0.044 : 0.056, 0.056, tr, 0.07))),
  );
  if (fem) c.torso.push(ell(P("chest2", 0.056, -0.045, 0.075), [0.062, 0.058, 0.056], tr, 0.05), ell(P("chest2", -0.056, -0.045, 0.075), [0.062, 0.058, 0.056], tr, 0.05));
  else c.torso.push(ell(P("chest2", 0.075, -0.025, 0.084), [0.086, 0.06, 0.046], tr, 0.06), ell(P("chest2", -0.075, -0.025, 0.084), [0.086, 0.06, 0.046], tr, 0.06));
  c.torso.push(
    cone(P("neck", 0, -0.05), P("neck2", 0, 0.05, 0.006), fem ? 0.049 : 0.069, fem ? 0.045 : 0.064, a.skin, 0.035),
    ...(c.closed ? [] : [paint(ell(P("chest2", 0, 0.115, 0.095), [0.05, 0.06, 0.09], a.skin))]),
    ...(nu && fem ? [ring(P("spine", 0, -0.02), 0.112, 0.012, shade(tr, 0.7), 0.006, { sz: 0.92 })] : nu ? [] : [ring(P("neck", 0, -0.034, -0.004), 0.073, 0.014, shD, 0.008, { sz: 1.02 })]),
  );
  // braço: ombro redondo, manga arregaçada com dobra grossa, antebraço em gota
  const ak = fem ? 0.82 : 1;
  c.arm.push(
    ell(P("upperArmL", -0.016, -0.036), [0.066 * ak, 0.066, 0.068 * ak], sh, 0.05),
    cone(P("upperArmL", 0, -0.03), P("upperArmL2", 0, -0.05), 0.06 * ak, 0.056 * ak, sh, 0.05),
    cone(P("upperArmL2", 0, -0.06), P("foreArmL", 0, 0.0), 0.05 * ak, 0.047 * ak, a.skin, 0.02),
    ell(P("foreArmL", 0.004, -0.05, 0.004), [0.055 * ak, 0.072, 0.052 * ak], a.skin, 0.04),
    cone(P("foreArmL", 0, -0.03), P("handL", 0, 0.012), 0.05 * ak, 0.034 * ak, a.skin, 0.05),
    ...(nu ? [ell(P("upperArmL", 0.006, -0.1, 0.012), [0.056 * ak, 0.07, 0.056 * ak], sh, 0.04)] : [ring(P("upperArmL2", 0, -0.066), 0.049 * ak, 0.0165, shD, 0.008)]),
  );
  c.hand.push(...handPrims(a.skin, fem ? 0.9 : 1.06));
  const tk = fem ? 0.92 : 1;
  c.leg.push(
    cone(P("thighL", c.slim ? -0.006 : 0.002, 0.0), P("thighL2", 0, -0.02), (c.slim ? 0.086 : 0.1) * tk, 0.082 * tk, pt, 0.05),
    cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.02), 0.084 * tk, 0.062 * tk, pt, 0.05),
    ell(P("shinL", 0, -0.09, -0.018), [0.062 * tk, 0.09, 0.062 * tk], pt, 0.05),
    cone(P("shinL", 0, -0.02), P("shinL2", 0, -0.07), 0.062 * tk, 0.05 * tk, pt, 0.05),
  );
  const shoe = "#7a4f34";
  c.foot.push(
    cone(P("shinL2", 0, -0.08), P("footL", 0, 0.03), 0.054 * tk, 0.058 * tk, shoe, 0.03),
    ell(P("footL", 0, -0.006, 0.045), [0.064 * tk, 0.05, 0.108 * tk], shoe, 0.03),
    ell(P("toeL", 0, 0.002, 0.008), [0.062 * tk, 0.042, 0.062 * tk], shoe, 0.03),
    ell(P("footL", 0, -0.048, 0.042), [0.06 * tk, 0.014, 0.104 * tk], shade(shoe, 0.6), 0.004),
  );
}

// ponto da superfície do tronco visto de frente (s = 1) ou de trás (s = -1): peças finas
// (fivela, cadarço, bolsa) assentam exatamente em cima da roupa
export function onTorso(c: Ctx, bone: string, x: number, y: number, s = 1, lift = 0): [number, number, number] {
  const p = P(bone, x, y);
  let z = 0.3 * s;
  for (let i = 0; i < 40; i++) {
    const d = field(c.torso, p[0], p[1], z);
    if (d < 0.001) break;
    z -= s * Math.max(0.001, d * 0.8);
    if (z * s < -0.05) return [p[0], p[1], s * (0.13 + lift)]; // passou direto (peça vazada): não some no infinito
  }
  return [p[0], p[1], z + s * lift];
}
// tira fina que segue a superfície do tronco entre pontos (x, altura no mundo)
export function strap(c: Ctx, pts: [string, number, number][], r: number, col: string, s = 1, sz = 1) {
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
        if (z * s < -0.05) {
          z = s * 0.13;
          break;
        }
      }
      const q: [number, number, number] = [x, y, z + s * r * 0.55];
      if (prev) c.trim.push(cone(prev, q, r, r, col, 0.004, sz !== 1 ? { sz } : {}));
      prev = q;
    }
  }
}
// saia que nasce no cinto. Volta inteira = volume do próprio corpo; pedaço (avental, aba, faixa) = painel
// pintado na saia de baixo ou, sem saia, um pano solto
export function saia(c: Ctx, col: string, edge: string, len: number, r = 0.146, n = 6, flare = 0.095, arc?: [number, number][], y = 0.05) {
  col = c.a.dye?.[col] ?? col, edge = c.a.dye?.[edge] ?? edge;
  const long = len > 0.4, sz = long ? 0.88 : 0.84, y0 = restHead("hips").y + y;
  if (arc && arc.reduce((q, [a, b]) => q + b - a, 0) < 5) {
    const bones = long ? ["hips", "thighL", "thighR", "shinL", "shinR"] : ["hips", "thighL", "thighR"];
    c.arcos.push({ arc, col, edge, len, geo: () => skin(skirtCloth(y0, len, r, flare, sz, arc, col, edge, 5), bones, null, long ? 2.4 : 3) });
    return;
  }
  const liso = n <= 2;
  c.saia.push({ kind: "saia", c: [0, y0, 0], len, r: r - 0.004, flare, sz, n: liso ? 7 : arc ? arc.length : n, amp: liso ? 0.009 : n > 8 ? 0.011 : 0.014, liso, hem: liso ? 0.006 : 0.014, color: col, edge, fundo: shade(col, 0.34), k: 0.004 });
}
export const skirt = (c: Ctx, col: string, edge: string, len: number, r = 0.146, n = 6, flare = 0.095) => saia(c, col, edge, len, r, n, flare);

// mão de desenho animado: palma cheia e dedos grossos, sem falange nem unha
export function handPrims(col: string, hk: number, plate?: string): Prim[] {
  const h: Prim[] = [
    box(P("handL", 0, -0.045, 0.01), [0.033 * hk, 0.048 * hk, 0.053 * hk], col, 0.028, [0, 0, 0], 0.024),
    ell(P("fingL1", 0, -0.02, -0.012), [0.032 * hk, 0.031 * hk, 0.039 * hk], col, 0.018),
    ell(P("fingL2", 0, -0.015, -0.012), [0.029 * hk, 0.027 * hk, 0.035 * hk], col, 0.018),
    cone(P("idxL1"), P("idxL2"), 0.022 * hk, 0.02 * hk, col, 0.014),
    cone(P("idxL2"), P("idxL2", 0, -0.026), 0.02 * hk, 0.017 * hk, col, 0.014),
    cone(P("thumbL", 0, 0.01), P("thumbL", 0, -0.033, 0.028), 0.024 * hk, 0.018 * hk, col, 0.018),
  ];
  if (plate) h.push(box(P("handL", 0.018, -0.03, 0.01), [0.024 * hk, 0.04, 0.056 * hk], plate, 0.016, [0, 0, 0.06], 0.004));
  return h;
}

export function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return "#" + c.getHexString();
}

// mistura duas cores (tons de mecha, bordas gastas)
export function mixc(a: string, b: string, t: number) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

// ------------------------------------------------------------------ cabeça, rosto, cabelo
const lipColor = (a: Appearance) => mixc(shade(a.skin, 0.72), "#c0504a", a.female ? 0.5 : 0.22);
function buildHead(c: Ctx) {
  const { a, fem } = c;
  const s = a.skin;
  const H = (x: number, y: number, z: number) => P("head", x, y, z);
  const f = fem ? 0.95 : 1, R = a.rosto ?? 0;
  // formas de rosto: queixo (largura, altura), bochecha, nariz (largura, comprimento) e a massa do rosto (largura, altura, o quanto desce)
  let [qx, qy, bo, nx, ny, mx, my, md] = [[1, 1, 1, 1, 1, 1, 1, 0], [0.62, 1.1, 0.8, 0.72, 1, 0.86, 1.1, 0.008], [1.5, 1.05, 1.3, 1.34, 1, 1.14, 0.97, 0], [1.22, 1.3, 0.8, 1.08, 1.36, 0.93, 1.06, 0.012]][R] ?? [1, 1, 1, 1, 1, 1, 1, 0];
  if (c.justo) (qx = Math.min(qx, 1.04)), (bo = Math.min(bo, 1)), (mx = Math.min(mx, 1)); // dentro de elmo e capuz o maxilar largo se ajusta: não fura a peça
  // cabeça de desenho animado: crânio redondo, bochecha cheia, queixo marcado, nariz de uma
  // forma só; o resto (olho, sobrancelha, boca) é pintura
  c.head.push(
    ell(H(0, 0.165, -0.01), [0.11 * f, 0.114, 0.122], s, 0.03),
    ell(H(0, 0.1 - md * 0.5, 0.02), [(fem ? 0.09 : 0.094) * f * mx, 0.096 * my, 0.094], s, 0.05),
    fem ? ell(H(0, 0.04 - md, 0.048), [0.046 * qx, 0.034 * qy, 0.05], s, 0.06) : box(H(0, 0.042 - md, 0.034), [(a.beard === "none" ? 0.062 : 0.069) * qx, 0.036 * qy, 0.058], s, 0.034, [0.12, 0, 0], 0.05),
    // queixo: ponta que avança, com a covinha embaixo do lábio separando ele da boca
    ell(H(0, 0.0135 - md, fem ? 0.0935 : 0.0945), fem ? [0.0185 * Math.sqrt(qx), 0.0175, 0.0165] : [0.0275 * Math.sqrt(qx), 0.021, 0.0205], s, 0.022),
    // nariz: dorso que nasce entre os olhos, ponta e asa; e os lábios com volume (a cor é da pintura)
    cone(H(0, fem ? 0.134 : 0.14, 0.103), H(0, 0.0945, (fem ? 0.1255 : 0.1295) + 0.012 * (ny - 1)), (fem ? 0.0075 : 0.0095) * nx, (fem ? 0.0092 : 0.0125) * nx, s, 0.02),
    ell(H(0, 0.0885, (fem ? 0.1265 : 0.1305) + 0.01 * (ny - 1)), [(fem ? 0.0112 : 0.0158) * nx, fem ? 0.0098 : 0.0125, (fem ? 0.0112 : 0.0128) * ny], s, 0.011),
    ell(H(0, 0.0852, 0.1185), [(fem ? 0.0142 : 0.0195) * nx, fem ? 0.0062 : 0.0082, 0.0105], s, 0.008),
    ell(H(0, 0.0652, fem ? 0.108 : 0.107), [fem ? 0.0185 : 0.022, 0.0052, 0.0098], s, 0.009),
    ell(H(0, 0.0555, fem ? 0.1062 : 0.1052), [fem ? 0.0158 : 0.0185, 0.0062, 0.0098], s, 0.008),
    carve(ell(H(0, 0.0405 - md * 0.4, 0.1235), [0.021, 0.0058, 0.0115], s), 0.012),
  );
  for (const q of [1, -1])
    c.head.push(
      ell(H(q * 0.056 * f * (0.9 + 0.1 * bo), R === 3 ? 0.096 : 0.086, 0.07), [0.032 * bo, R === 3 ? 0.016 : 0.026, R === 3 ? 0.036 : 0.03], s, R === 3 ? 0.016 : 0.045),
      ell(H(q * 0.108 * f, 0.112, -0.004), [0.017, 0.036, 0.024], s, 0.012),
      carve(ell(H(q * 0.0415, 0.127, 0.13), [0.028, 0.018, 0.022], s), 0.024),
      carve(ell(H(q * 0.123 * f, 0.114, 0.002), [0.008, 0.02, 0.012], s), 0.006),
    );
  if (c.hideBeard) return;
  const h = a.hair1, hl = mixc(h, a.hair2, 0.5);
  const stache = (w: number, drop: number, r: number) => {
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.006, 0.0725, 0.124), H(q * w, 0.0725 - drop, 0.114 - w * 0.35), r, r * 0.4, hl, 0.01));
  };
  if (a.beard === "cavanhaque") {
    // bigode fino de ponta virada e um tufo no queixo
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.004, 0.0735, 0.125), H(q * 0.038, 0.067, 0.114), 0.0075, 0.006, h, 0.003), cone(H(q * 0.038, 0.067, 0.114), H(q * 0.062, 0.082, 0.098), 0.006, 0.0025, h, 0.002));
    c.head.push(paint(ell(H(0, 0.04, 0.12), [0.0095, 0.013, 0.03], h)), cone(H(0, 0.022, 0.092), H(0, -0.034, 0.108), 0.024, 0.006, h, 0.012));
  } else if (a.beard === "bigode") {
    // bigodão cheio, que cobre o lábio e desce no canto
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.004, 0.0725, 0.1235), H(q * 0.032, 0.066, 0.117), 0.0115, 0.0125, h, 0.006), cone(H(q * 0.032, 0.066, 0.117), H(q * 0.052, 0.042, 0.1), 0.0115, 0.0035, hl, 0.004));
  } else if (a.beard === "rala") {
    // por fazer: só a sombra do pelo na pele
    const t = mixc(s, h, 0.42);
    c.head.push(paint(ell(H(0, 0.03 - md, 0.06), [0.086 * Math.max(1, qx), 0.036, 0.09], t)), paint(ell(H(0, 0.0705, 0.125), [0.034, 0.0065, 0.03], t)));
    for (const q of [1, -1]) c.head.push(paint(cone(H(q * 0.106 * f, 0.13, 0.026), H(q * 0.076 * f * Math.max(1, qx), 0.05, 0.05), 0.014, 0.034, t, 0)));
  } else if (a.beard === "costeletas") {
    // costeleta larga até o canto da boca, queixo limpo
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.106 * f, 0.135, 0.026), H(q * 0.088 * f * Math.max(1, mx), 0.07, 0.056), 0.015, 0.026, h, 0.014), cone(H(q * 0.088 * f * Math.max(1, mx), 0.07, 0.056), H(q * 0.054, 0.052, 0.096), 0.025, 0.012, hl, 0.012));
  } else if (a.beard === "ancora") {
    // bigode ligado ao cavanhaque, rente ao queixo
    for (const q of [1, -1]) c.head.push(cone(H(q * 0.004, 0.073, 0.124), H(q * 0.033, 0.066, 0.115), 0.0085, 0.0085, h, 0.004), cone(H(q * 0.033, 0.066, 0.115), H(q * 0.034, 0.03 - md, 0.1), 0.0085, 0.011, h, 0.005));
    c.head.push(paint(ell(H(0, -0.002 - md, 0.095), [0.036, 0.034, 0.04], h)), ell(H(0, 0.024 - md, 0.09), [0.04 * Math.max(1, qx * 0.85), 0.022, 0.026], h, 0.014), cone(H(0, 0.02 - md, 0.094), H(0, -0.014 - md, 0.102), 0.024, 0.009, hl, 0.012));
  } else if (a.beard !== "none") {
    // barba de uma massa só, com contorno limpo e costeleta; acompanha a largura e a altura do queixo
    const bw = Math.max(1, qx * 1.02), by = Math.max(1, qy);
    c.head.push(
      paint(ell(H(0, -0.004 - md, 0.085), [0.07 * bw, 0.042, 0.06], h)), // a ponta do queixo não fura a barba
      box(H(0, 0.03 - md, 0.04), [0.077 * bw, 0.04 * by, 0.07], h, 0.036, [0.12, 0, 0], 0.03),
      ell(H(0, 0.02 - md, 0.09), [0.042 * bw, 0.028, 0.026], h, 0.02),
      paint(cone(H(0.108 * f, 0.14, 0.024), H(0.066 * f * bw, 0.045, 0.062 - 0.03 * (bw - 1)), 0.019, 0.04 * bw, h, 0)),
      paint(cone(H(-0.108 * f, 0.14, 0.024), H(-0.066 * f * bw, 0.045, 0.062 - 0.03 * (bw - 1)), 0.019, 0.04 * bw, h, 0)),
      carve(ell(H(0, 0.0605, 0.13), [0.025, 0.0105, 0.02], h), 0.01),
    );
  }
  if (a.beard === "larga") {
    // lenhador: cheia e quadrada, bigode por cima
    const w = Math.max(1, qx);
    c.head.push(box(H(0, -0.012 - md, 0.062), [0.078 * w, 0.056, 0.05], h, 0.03, [0.1, 0, 0], 0.03));
    for (const [u, t] of [[-0.8, shade(h, 0.85)], [0.8, shade(h, 0.85)], [-0.3, hl], [0.3, h]] as [number, string][]) lock(c.head, [u * 0.07 * w, 0.03, 0.07], [u * 0.082 * w, -0.03, 0.098], [u * 0.066 * w, -0.082 - md, 0.09], 0.028, t, 0.4, 0.012);
    stache(0.062, 0.02, 0.0155);
  } else if (a.beard === "trancada") {
    // cheia, com duas tranças e argola
    stache(0.07, 0.03, 0.0155);
    for (const q of [1, -1]) {
      for (let i = 0; i < 5; i++) c.head.push(ell(H(q * (0.03 - i * 0.002), -0.004 - md - i * 0.03, 0.096 + (i % 2) * 0.004), [0.021 - i * 0.0018, 0.021, 0.019 - i * 0.0016], i % 2 ? hl : h, 0.004));
      c.head.push(ring(H(q * 0.021, -0.146 - md, 0.097), 0.0125, 0.0065, "#e0b23e", 0.002), cone(H(q * 0.021, -0.15 - md, 0.097), H(q * 0.02, -0.182 - md, 0.099), 0.013, 0.004, h, 0.003));
    }
  }
  if (a.beard === "short") {
    c.head.push(cone(H(0, 0.02, 0.078), H(0, -0.028, 0.1), 0.034, 0.012, h, 0.03));
    stache(0.05, 0.016, 0.0125);
  } else if (a.beard === "big" || a.beard === "long") {
    const long = a.beard === "long", len = long ? 0.25 : 0.125;
    // cinco mechas em ponta, a do meio mais comprida
    for (const [u, k, t] of [[-1, 0.5, shade(h, 0.85)], [1, 0.5, shade(h, 0.85)], [-0.5, 0.8, h], [0.5, 0.8, h], [0, 1, hl]] as [number, number, string][])
      lock(c.head, [u * 0.06, 0.04, 0.062], [u * 0.05, 0.01 - len * k * 0.45, 0.094 - Math.abs(u) * 0.016], [u * 0.016, 0.01 - len * k, 0.1], 0.029, t, 0.08, 0.012);
    stache(long ? 0.08 : 0.068, long ? 0.05 : 0.026, 0.0165);
    if (!long) c.head.push(ring(H(0, -0.07, 0.1), 0.021, 0.009, "#e0b23e", 0.003));
  }
}

// mecha: fita que nasce fina, engorda no meio e acaba em ponta (curva em 5 trechos)
type V = [number, number, number];
function lock(out: Prim[], a: V, m: V, b: V, r: number, col: string, tip = 0.12, k = 0.007) {
  const N = 5, at = (t: number): V => {
    const u = 1 - t, q = [0, 1, 2].map((i) => u * u * a[i] + 2 * u * t * (2 * m[i] - (a[i] + b[i]) / 2) + t * t * b[i]);
    return P("head", q[0], q[1], q[2]);
  };
  const w = (t: number) => r * (t < 0.4 ? 0.7 + 0.75 * t : 1 - (1 - tip) * ((t - 0.4) / 0.6) ** 2.6);
  for (let i = 0; i < N; i++) out.push(cone(at(i / N), at((i + 1) / N), w(i / N), w((i + 1) / N), col, i ? 0.004 : k));
}

// Cabelo em mechas pontudas que se sobrepõem, em três tons: a silhueta tem ponta e os sulcos
// entre as mechas dão o desenho do penteado.
function buildHair(c: Ctx) {
  const { a, fem } = c;
  if (a.hair === "none") return;
  const h = a.hair1, l = mixc(h, a.hair2, 0.42), d = shade(h, 0.74), T = [h, l, h, d];
  const f = fem ? 0.95 : 1;
  const O = c.hair;
  // costeleta e nuca: aparecem também por baixo de chapéu e elmo aberto
  const sides = (low = 0.05) => {
    for (const q of [1, -1]) {
      lock(O, [q * 0.101 * f, 0.2, 0.046], [q * 0.114 * f, 0.155, 0.04], [q * 0.104 * f, 0.09, 0.036], 0.015, h);
      lock(O, [q * 0.103 * f, 0.21, 0.01], [q * 0.12 * f, 0.155, -0.012], [q * 0.108 * f, 0.1, -0.03], 0.02, l);
      lock(O, [q * 0.095 * f, 0.2, -0.045], [q * 0.117 * f, 0.13, -0.06], [q * 0.09 * f, low + 0.004, -0.08], 0.031, h);
      lock(O, [q * 0.09 * f, 0.2, -0.075], [q * 0.104 * f, 0.12, -0.1], [q * 0.078 * f, low - 0.004, -0.1], 0.03, d);
    }
    for (const [x, t] of [[-0.066, d], [0.066, d], [-0.033, h], [0.033, l], [0, h]] as [number, string][]) lock(O, [x, 0.2, -0.105], [x * 1.12, 0.115, -0.138], [x * 0.92, low - 0.02 + Math.abs(x) * 0.2, -0.112], 0.031, t);
  };
  if (c.hideHair) {
    if (c.fringe && c.fringe !== "frente") {
      O.push(ell(P("head", 0, 0.158, -0.026), [0.1115 * f, 0.098, 0.119], d, 0.02), ell(P("head", 0, 0.222, -0.002), [0.108 * f, 0.056, 0.121], h, 0.02));
      sides();
    }
    if (c.fringe) {
      for (const [x, t] of [[-0.06, h], [-0.02, l], [0.024, h]] as [number, string][]) lock(O, [x, 0.21, 0.09], [x + 0.022, 0.196, 0.114], [x + 0.052, 0.165, 0.108], 0.014, t);
    }
    return;
  }
  O.push(ell(P("head", 0, 0.176, -0.024), [0.113 * f, 0.112, 0.122], d, 0.02), ell(P("head", 0, 0.115, -0.058), [0.101 * f, 0.085, 0.08], d, 0.03));
  // mechas penteadas pra trás, nascendo na linha da testa
  const back = (n: number, w: number, lift: number, end: V, r: number, skew = 0) => {
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1, e = 1 - u * u;
      lock(O, [u * w, 0.214 + e * 0.022, 0.05 + e * 0.045], [u * w * 1.12 + skew, 0.235 + e * lift, -0.005 + e * 0.012], [u * end[0] + skew, end[1] + (i % 2) * 0.012, end[2] - e * 0.02], r, T[i % 4]);
    }
  };
  if (a.hair === "swept" || a.hair === "short") {
    const s = a.hair === "short";
    back(7, 0.088, s ? 0.042 : 0.062, [0.09, 0.19, -0.105], s ? 0.026 : 0.029, s ? 0 : 0.012);
    if (!s) {
      // topete solto pro lado
      lock(O, [-0.04, 0.236, 0.088], [0.014, 0.276, 0.115], [0.082, 0.232, 0.1], 0.022, l);
      lock(O, [-0.012, 0.236, 0.09], [0.042, 0.258, 0.108], [0.096, 0.205, 0.084], 0.018, h);
    }
    sides();
  } else if (a.hair === "medio") {
    // repartido de lado, cai até o ombro e vira pra dentro na ponta
    back(5, 0.07, 0.045, [0.07, 0.14, -0.13], 0.03);
    for (const q of [1, -1]) {
      const o = q > 0 ? 0.03 : -0.004;
      lock(O, [o, 0.258, 0.07], [q * 0.092, 0.238, 0.078], [q * 0.112, 0.12, 0.056], 0.024, l);
      lock(O, [o, 0.262, 0.04], [q * 0.112, 0.222, 0.036], [q * 0.108, 0.035, 0.03], 0.03, h);
      lock(O, [o, 0.264, 0.0], [q * 0.124, 0.19, -0.014], [q * 0.103, 0.0, -0.016], 0.037, l);
      lock(O, [o, 0.26, -0.04], [q * 0.115, 0.17, -0.07], [q * 0.086, -0.012, -0.066], 0.041, h);
      lock(O, [q * 0.03, 0.25, -0.08], [q * 0.062, 0.14, -0.138], [q * 0.045, -0.018, -0.102], 0.042, d);
    }
    lock(O, [0, 0.24, -0.09], [0, 0.13, -0.15], [0, -0.022, -0.112], 0.042, h);
  } else if (a.hair === "wild") {
    // juba: crista alta que corre pra trás, laterais em ponta e nuca comprida
    for (let i = 0; i < 9; i++) {
      const t = (i / 8) * Math.PI, cx = Math.cos(t), sz = Math.sin(t);
      lock(O, [cx * 0.088, 0.205, -sz * 0.08], [cx * 0.142, 0.14, -0.01 - sz * 0.13], [cx * 0.146, 0.0 + (i % 2) * 0.03 - sz * 0.06, -0.03 - sz * 0.125], 0.042, T[i % 4], 0.06);
    }
    for (let i = -2; i <= 2; i++) lock(O, [i * 0.034, 0.236 - Math.abs(i) * 0.008, 0.082 - Math.abs(i) * 0.01], [i * 0.05, 0.312 - Math.abs(i) * 0.018, 0.02], [i * 0.06, 0.262, -0.15], 0.03, i % 2 ? l : h, 0.06);
    lock(O, [-0.03, 0.24, 0.086], [0.02, 0.272, 0.115], [0.074, 0.21, 0.108], 0.02, l, 0.06);
    lock(O, [0.02, 0.238, 0.086], [-0.022, 0.262, 0.112], [-0.066, 0.212, 0.102], 0.016, h, 0.06);
    // trancinha de cada lado do rosto, com argola
    for (const q of [1, -1]) {
      for (let i = 0; i < 5; i++) O.push(ell(P("head", q * (0.116 - i * 0.002), 0.13 - i * 0.032, 0.05 + i * 0.004), [0.0165 - i * 0.001, 0.02, 0.0165 - i * 0.001], i % 2 ? l : h, 0.003));
      O.push(ring(P("head", q * 0.107, -0.02, 0.069), 0.0115, 0.006, "#e0b23e", 0.002), cone(P("head", q * 0.107, -0.022, 0.069), P("head", q * 0.105, -0.058, 0.07), 0.012, 0.003, h, 0.002));
    }
  } else if (a.hair === "braid") {
    // franja jogada de lado, mechas soltas emoldurando o rosto e o resto puxado pra trança
    lock(O, [0.036, 0.25, 0.07], [-0.04, 0.24, 0.104], [-0.098, 0.15, 0.072], 0.024, l);
    lock(O, [0.036, 0.25, 0.076], [-0.012, 0.228, 0.118], [-0.072, 0.17, 0.104], 0.017, h);
    lock(O, [0.034, 0.25, 0.07], [0.082, 0.232, 0.084], [0.102, 0.15, 0.064], 0.021, l);
    for (const q of [1, -1]) {
      lock(O, [q * 0.092, 0.2, 0.05], [q * 0.108, 0.13, 0.056], [q * 0.088, 0.03, 0.066], 0.0125, l, 0.08);
      lock(O, [q * 0.03, 0.262, 0.05], [q * 0.108, 0.226, 0.004], [q * 0.05, 0.13, -0.125], 0.038, h, 0.5);
      lock(O, [q * 0.016, 0.27, 0.02], [q * 0.082, 0.258, -0.05], [q * 0.024, 0.15, -0.14], 0.038, l, 0.5);
      lock(O, [q * 0.1, 0.17, 0.0], [q * 0.108, 0.12, -0.055], [q * 0.028, 0.09, -0.125], 0.036, d, 0.5);
    }
    lock(O, [0, 0.272, 0.0], [0, 0.262, -0.09], [0, 0.13, -0.146], 0.03, h, 0.5);
  } else if (a.hair === "longo") {
    // repartido no meio, liso, até o meio das costas
    for (const q of [1, -1]) {
      lock(O, [q * 0.006, 0.264, 0.07], [q * 0.1, 0.238, 0.074], [q * 0.113, 0.07, 0.052], 0.026, l, 0.3);
      lock(O, [q * 0.006, 0.27, 0.04], [q * 0.12, 0.21, 0.03], [q * 0.119, -0.02, 0.012], 0.034, h, 0.2);
      lock(O, [q * 0.008, 0.27, 0.0], [q * 0.13, 0.18, -0.02], [q * 0.112, -0.1, -0.05], 0.042, l, 0.14);
      lock(O, [q * 0.012, 0.264, -0.04], [q * 0.116, 0.16, -0.08], [q * 0.088, -0.15, -0.098], 0.046, h, 0.12);
      lock(O, [q * 0.03, 0.25, -0.08], [q * 0.066, 0.12, -0.142], [q * 0.044, -0.18, -0.122], 0.046, d, 0.1);
    }
    lock(O, [0, 0.262, -0.07], [0, 0.12, -0.156], [0, -0.2, -0.128], 0.046, h, 0.1);
  } else if (a.hair === "rabo" || a.hair === "coque" || a.hair === "trancas") {
    // tudo puxado pra trás; a franja é que muda a cara de cada um
    const alto = a.hair === "rabo" ? 0.215 : a.hair === "coque" ? 0.235 : 0.14, fim: V = [0.03, alto, a.hair === "trancas" ? -0.12 : -0.118];
    for (const q of [1, -1]) {
      lock(O, [q * 0.02, 0.25, 0.082], [q * 0.062, 0.284, 0.03], [q * fim[0] * 0.5, fim[1] + 0.02, fim[2]], 0.034, l, 0.5);
      lock(O, [q * 0.062, 0.232, 0.076], [q * 0.108, 0.244, 0.0], [q * fim[0], fim[1], fim[2]], 0.034, h, 0.5);
      lock(O, [q * 0.094, 0.196, 0.05], [q * 0.124, 0.18, -0.03], [q * fim[0], fim[1] - 0.02, fim[2]], 0.034, l, 0.5);
      lock(O, [q * 0.1, 0.15, 0.004], [q * 0.114, 0.12, -0.06], [q * fim[0] * 0.8, fim[1] - 0.04, fim[2]], 0.034, d, 0.5);
      lock(O, [q * 0.094, 0.2, 0.056], [q * 0.112, 0.14, 0.058], [q * 0.094, a.hair === "trancas" ? 0.09 : 0.045, 0.064], 0.0115, l, 0.08);
    }
    lock(O, [0, 0.264, 0.07], [0, 0.29, 0.0], [0, fim[1] + 0.01, fim[2]], 0.034, h, 0.5);
    if (a.hair === "coque") {
      O.push(ell(P("head", 0, 0.268, -0.092), [0.058, 0.052, 0.056], h, 0.006), ring(P("head", 0, 0.236, -0.078), 0.046, 0.01, SCARF, 0.003));
      for (let i = 0; i < 6; i++) { const w = (i / 6) * Math.PI * 2; lock(O, [Math.cos(w) * 0.05, 0.25 + Math.sin(w) * 0.03, -0.092 + Math.sin(w) * 0.034], [Math.cos(w + 0.8) * 0.062, 0.29, -0.092 + Math.sin(w + 0.8) * 0.05], [Math.cos(w + 1.9) * 0.02, 0.314, -0.096], 0.02, T[i % 4], 0.3); }
      lock(O, [0.03, 0.252, 0.08], [-0.03, 0.246, 0.11], [-0.086, 0.176, 0.09], 0.02, l);
    } else if (a.hair === "rabo") {
      O.push(ring(P("head", 0, 0.206, -0.126), 0.026, 0.012, SCARF, 0.003));
      lock(O, [0.028, 0.25, 0.08], [-0.034, 0.25, 0.112], [-0.09, 0.168, 0.088], 0.021, l);
      lock(O, [0.034, 0.25, 0.08], [0.074, 0.24, 0.096], [0.098, 0.17, 0.076], 0.016, h);
    } else {
      // risca no meio e duas tranças caindo na frente do ombro
      for (const q of [1, -1]) {
        lock(O, [q * 0.008, 0.256, 0.08], [q * 0.062, 0.25, 0.1], [q * 0.1, 0.17, 0.07], 0.021, l);
        for (let i = 0; i < 8; i++) O.push(ell(P("head", q * (0.1 + i * 0.003), 0.07 - i * 0.036, -0.03 + i * 0.013), [0.027 - i * 0.0012, 0.026, 0.025 - i * 0.001], i % 2 ? l : h, 0.005));
        O.push(ring(P("head", q * 0.125, -0.216, 0.072), 0.017, 0.0085, "#e0b23e", 0.003), cone(P("head", q * 0.125, -0.222, 0.074), P("head", q * 0.126, -0.268, 0.084), 0.02, 0.005, h, 0.004));
      }
    }
  } else if (a.hair === "cacheado") {
    // nuvem de cachos: bolinhas em espiral por toda a volta, mais cheias dos lados
    O.push(ell(P("head", 0, 0.19, -0.03), [0.128, 0.112, 0.126], d, 0.02));
    for (let i = 0; i < 58; i++) {
      const y = 1 - (i / 57) * 1.42, w = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), cx = Math.cos(w) * r, cz = Math.sin(w) * r;
      if (cz > 0.42 && y < 0.62) continue; // deixa o rosto livre
      const k = 1 + 0.07 * Math.sin(i * 3.7);
      O.push(ell(P("head", cx * 0.142 * k, 0.186 + y * 0.118 * k, -0.028 + cz * 0.138 * k), [0.031, 0.029, 0.031], T[i % 4], 0.007));
    }
    for (const [x, y, t] of [[-0.07, 0.238, l], [-0.028, 0.252, h], [0.018, 0.25, l], [0.062, 0.24, h]] as [number, number, string][]) O.push(ell(P("head", x, y, 0.082 - Math.abs(x) * 0.25), [0.027, 0.025, 0.024], t, 0.007));
  } else if (a.hair === "moicano") {
    // raspado dos lados, crista alta da testa à nuca
    O.length = 0;
    O.push(ell(P("head", 0, 0.172, -0.02), [0.1125 * f, 0.1135, 0.124], mixc(a.skin, d, 0.5), 0.02));
    for (let i = 0; i < 10; i++) {
      const w = -0.52 + (i / 9) * 2.5, y = Math.cos(w), z = -Math.sin(w), L = 0.062 + 0.05 * Math.sin((i / 9) * Math.PI);
      for (const q of [1, -1]) lock(O, [q * 0.011, 0.17 + y * 0.106, -0.016 + z * 0.112], [q * 0.013, 0.17 + y * (0.12 + L * 0.7), -0.02 + z * (0.13 + L * 0.5)], [q * 0.004, 0.17 + y * (0.108 + L), -0.036 + z * (0.12 + L * 0.9)], 0.023, T[(i + (q > 0 ? 1 : 0)) % 4], 0.12);
    }
  } else if (a.hair === "chanel") {
    // reto na altura do queixo, franja cheia na testa
    O.push(ell(P("head", 0, 0.19, -0.02), [0.124, 0.1, 0.128], h, 0.02));
    for (const q of [1, -1]) {
      lock(O, [q * 0.04, 0.266, 0.05], [q * 0.128, 0.18, 0.056], [q * 0.116, 0.05, 0.06], 0.031, l, 0.75);
      lock(O, [q * 0.04, 0.27, 0.0], [q * 0.142, 0.17, 0.004], [q * 0.128, 0.034, 0.008], 0.037, h, 0.75);
      lock(O, [q * 0.03, 0.264, -0.05], [q * 0.13, 0.16, -0.064], [q * 0.108, 0.026, -0.056], 0.041, l, 0.75);
      lock(O, [q * 0.02, 0.25, -0.09], [q * 0.07, 0.13, -0.142], [q * 0.054, 0.024, -0.11], 0.042, d, 0.75);
    }
    for (let i = 0; i < 6; i++) { const u = (i / 5) * 2 - 1; lock(O, [u * 0.05, 0.268, 0.05], [u * 0.078, 0.238, 0.1 - Math.abs(u) * 0.012], [u * 0.082, 0.17, 0.112 - Math.abs(u) * 0.03], 0.0185, T[i % 4], 0.7); }
  } else if (a.hair === "militar") {
    // raspado baixinho: só a cor e um volume fino
    O.length = 0;
    O.push(ell(P("head", 0, 0.178, -0.018), [0.1145 * f, 0.112, 0.1245], mixc(a.skin, h, 0.78), 0.012), ell(P("head", 0, 0.12, -0.055), [0.1035 * f, 0.075, 0.078], mixc(a.skin, h, 0.78), 0.03), carve(ell(P("head", 0, 0.12, 0.14), [0.085, 0.092, 0.07], h), 0.012));
  } else if (a.hair === "lateral") {
    // lado raspado, topo comprido jogado por cima
    O.length = 0;
    O.push(ell(P("head", 0, 0.172, -0.02), [0.1125 * f, 0.1135, 0.124], mixc(a.skin, d, 0.55), 0.02));
    for (let i = 0; i < 6; i++) { const z = 0.078 - i * 0.036; lock(O, [-0.052, 0.246 - i * 0.002, z], [0.02, 0.302 - Math.abs(i - 1.5) * 0.007, z + 0.018], [0.112, 0.2 - (i % 2) * 0.016, z + 0.012 - i * 0.004], 0.033, T[i % 4], 0.16); }
    lock(O, [-0.045, 0.244, 0.088], [0.012, 0.272, 0.124], [0.09, 0.19, 0.106], 0.023, l, 0.1);
  } else if (a.hair === "meiopreso") {
    // solto até o ombro, com a parte de cima presa num coque
    for (const q of [1, -1]) {
      lock(O, [q * 0.02, 0.25, 0.082], [q * 0.05, 0.288, 0.03], [q * 0.014, 0.268, -0.09], 0.034, l, 0.5);
      lock(O, [q * 0.062, 0.232, 0.076], [q * 0.098, 0.258, 0.0], [q * 0.022, 0.25, -0.1], 0.034, h, 0.5);
      lock(O, [q * 0.094, 0.196, 0.052], [q * 0.126, 0.14, 0.03], [q * 0.112, 0.01, 0.03], 0.027, l, 0.12);
      lock(O, [q * 0.1, 0.2, 0.0], [q * 0.128, 0.12, -0.022], [q * 0.108, -0.03, -0.022], 0.038, h, 0.12);
      lock(O, [q * 0.08, 0.2, -0.06], [q * 0.106, 0.11, -0.092], [q * 0.076, -0.045, -0.08], 0.042, d, 0.12);
    }
    lock(O, [0, 0.21, -0.1], [0, 0.1, -0.15], [0, -0.05, -0.112], 0.046, h, 0.12);
    O.push(ell(P("head", 0, 0.29, -0.086), [0.04, 0.036, 0.04], h, 0.006), ell(P("head", 0.016, 0.302, -0.082), [0.026, 0.024, 0.03], l, 0.004), ring(P("head", 0, 0.264, -0.082), 0.031, 0.0085, SCARF, 0.003));
  } else if (a.hair === "nago") {
    // tranças rentes da testa à nuca, que descem soltas atrás
    O.length = 0;
    O.push(ell(P("head", 0, 0.172, -0.02), [0.1125 * f, 0.1135, 0.124], mixc(a.skin, d, 0.62), 0.02));
    for (let k = -3; k <= 3; k++) {
      const u = k / 3.4, X = u * 0.106, k2 = Math.sqrt(1 - u * u * 0.86);
      for (let i = 0; i < 11; i++) { const w = -0.78 + (i / 10) * 2.75, y = Math.cos(w), z = -Math.sin(w); O.push(ell(P("head", X * (1 + 0.04 * Math.sin(w)), 0.172 + y * 0.119 * k2, -0.018 + z * 0.127 * k2), [0.0142, 0.0135, 0.0155], (i + k) % 2 ? l : h, 0.004)); }
      for (let i = 0; i < 6; i++) O.push(ell(P("head", X * 0.78, 0.112 - i * 0.034, -0.113 - 0.012 * k2 - Math.sin(i * 0.5) * 0.006), [0.0135 - i * 0.0006, 0.0185, 0.0135 - i * 0.0006], i % 2 ? h : l, 0.003));
      if (k % 2) O.push(ring(P("head", X * 0.78, -0.074, -0.122), 0.0105, 0.0055, "#e0b23e", 0.002));
    }
  } else if (a.hair === "dreads") {
    // dreads grossos até o ombro, alguns com argola
    O.push(ell(P("head", 0, 0.188, -0.024), [0.12, 0.106, 0.124], d, 0.02));
    for (let i = 0; i < 17; i++) {
      const w = (i / 16) * 4.5 - 0.68, cx = Math.cos(w), sz = -Math.sin(w), low = -0.03 - ((i * 7) % 5) * 0.014, nasce = 0.225 + ((i * 3) % 4) * 0.012, m: V = [cx * 0.146, 0.13, -0.022 + sz * 0.142], b: V = [cx * 0.128, low, -0.018 + sz * 0.118];
      if (sz > 0.6) continue;
      O.push(cone(P("head", cx * 0.07, nasce, -0.02 + sz * 0.075), P("head", ...m), 0.0165, 0.018, T[i % 4], 0.006), cone(P("head", ...m), P("head", ...b), 0.018, 0.0125, T[i % 4], 0.004));
      if (i % 4 === 1) O.push(ring(P("head", b[0], low + 0.03, b[2]), 0.0145, 0.006, "#e0b23e", 0.002));
    }
    for (let i = 0; i < 6; i++) { const u = (i / 5) * 2 - 1; O.push(cone(P("head", u * 0.05, 0.25, 0.066), P("head", u * 0.062, 0.296 - Math.abs(u) * 0.02, 0.01), 0.0165, 0.018, T[i % 4], 0.006), cone(P("head", u * 0.062, 0.296 - Math.abs(u) * 0.02, 0.01), P("head", u * 0.07, 0.235, -0.12), 0.018, 0.017, T[i % 4], 0.006)); }
  } else if (a.hair === "ondulado") {
    // comprido em ondas largas, repartido de lado
    const onda = (q: number, x: number, z: number, y1: number, r: number, t: string) => {
      const n = 7; let p: V = [q * 0.02 + 0.012, 0.268, z * 0.45 + 0.02];
      for (let i = 1; i <= n; i++) { const k = i / n, y = 0.262 - (0.262 - y1) * k, b: V = [q * (x * Math.min(1, k * 2.1) + Math.sin(k * 12 + z * 30) * 0.011), y + (k < 0.4 ? 0.02 : 0), z + (0.02 - z * 0.55) * Math.max(0, 1 - k * 2.4) + Math.cos(k * 12 + z * 30) * 0.009]; O.push(cone(P("head", ...p), P("head", ...b), r * (i === 1 ? 0.8 : 1), r * (i === n ? 0.35 : 1), t, 0.006)); p = b; }
    };
    for (const q of [1, -1]) onda(q, 0.112, 0.062, 0.02, 0.0225, l), onda(q, 0.124, 0.024, -0.06, 0.028, h), onda(q, 0.122, -0.022, -0.11, 0.033, l), onda(q, 0.1, -0.072, -0.14, 0.037, d), onda(q, 0.05, -0.108, -0.17, 0.039, h);
    lock(O, [0.03, 0.262, 0.074], [-0.044, 0.254, 0.108], [-0.1, 0.16, 0.08], 0.023, l);
  } else if (a.hair === "espetado") {
    // curto e arrepiado, ponta pra todo lado
    for (let i = 0; i < 26; i++) {
      const y = 1 - (i / 25) * 0.95, w = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), cx = Math.cos(w) * q, cz = Math.sin(w) * q;
      if (cz > 0.55 && y < 0.55) continue;
      const L = 0.05 + ((i * 5) % 4) * 0.007;
      lock(O, [cx * 0.092, 0.18 + y * 0.088, -0.024 + cz * 0.098], [cx * 0.128, 0.19 + y * 0.122, -0.026 + cz * 0.134], [cx * (0.13 + L), 0.196 + y * (0.128 + L), -0.034 + cz * (0.13 + L * 0.8)], 0.026, T[i % 4], 0.05);
    }
    sides();
  } else if (a.hair === "franjao") {
    // curto atrás, franja comprida caindo por cima de um olho
    back(6, 0.08, 0.05, [0.085, 0.17, -0.115], 0.029);
    lock(O, [0.05, 0.26, 0.05], [-0.02, 0.266, 0.108], [-0.094, 0.13, 0.102], 0.03, l, 0.1);
    lock(O, [0.056, 0.26, 0.04], [0.0, 0.258, 0.118], [-0.056, 0.122, 0.126], 0.0235, h, 0.08);
    lock(O, [0.05, 0.262, 0.02], [-0.06, 0.27, 0.068], [-0.118, 0.1, 0.064], 0.031, d, 0.1);
    lock(O, [0.046, 0.256, 0.06], [0.09, 0.226, 0.084], [0.108, 0.14, 0.062], 0.02, l);
    sides(0.035);
  } else if (a.hair === "coroa") {
    // trança grossa que dá a volta na cabeça
    back(6, 0.074, 0.03, [0.07, 0.17, -0.12], 0.03);
    sides();
    for (let i = 0; i < 22; i++) { const w = (i / 22) * Math.PI * 2, cx = Math.cos(w), sz = Math.sin(w); O.push(ell(P("head", cx * 0.112, 0.226 + sz * 0.012 + (i % 2) * 0.006, -0.014 + sz * 0.112), [0.024, 0.0205, 0.024], i % 2 ? l : h, 0.005)); }
    for (const q of [1, -1]) lock(O, [q * 0.092, 0.2, 0.056], [q * 0.108, 0.13, 0.06], [q * 0.09, 0.05, 0.066], 0.0115, l, 0.08);
  } else if (a.hair === "calvo") {
    // careca no alto, cabelo comprido dos lados e atrás
    O.length = 0;
    for (const q of [1, -1])
      for (let i = 0; i < 4; i++) lock(O, [q * (0.1 - i * 0.012), 0.165 + i * 0.008, 0.02 - i * 0.036], [q * (0.124 - i * 0.014), 0.09, 0.006 - i * 0.045], [q * (0.11 - i * 0.02), -0.02 - i * 0.012, 0.0 - i * 0.04], 0.033, T[i % 4], 0.08);
    for (const x of [-0.03, 0.03, 0]) lock(O, [x, 0.17, -0.118], [x * 1.1, 0.08, -0.14], [x, -0.05, -0.118], 0.037, x ? l : h, 0.1);
  }
}

function buildHairChains(c: Ctx, out: Geo[]) {
  const { a } = c;
  const h = a.hair1, l = mixc(h, a.hair2, 0.42);
  if (!c.hideTail && a.hair === "rabo") {
    // rabo de cavalo: nasce no alto da nuca e balança com os ossos da trança
    const t: Prim[] = [];
    for (const [x, col, r] of [[-0.018, h, 0.03], [0.018, l, 0.03], [0, h, 0.034]] as [number, string, number][]) t.push(cone(P("head", x * 0.4, 0.21, -0.128), P("hairB1", x, -0.01, -0.03), r * 0.66, r, col, 0.01), cone(P("hairB1", x, -0.01, -0.03), P("hairB2", x * 1.3, -0.02, -0.03), r, r * 1.05, col, 0.01), cone(P("hairB2", x * 1.3, -0.02, -0.03), P("hairB3", x * 1.1, -0.02, -0.03), r * 1.05, r * 0.86, col, 0.01), cone(P("hairB3", x * 1.1, -0.02, -0.03), P("hairB3", x * 0.3, -0.13, -0.05), r * 0.86, 0.005, col, 0.01));
    out.push(skin(sculpt(t, 0.0095, 0.3, { texFn: c.texFn }), ["head", "hairB1", "hairB2", "hairB3"], null, 6));
  }
  if (!c.hideTail && a.hair === "braid") {
    const tail: Prim[] = [];
    for (let i = 0; i < 6; i++) {
      const b = i < 2 ? "hairB1" : i < 4 ? "hairB2" : "hairB3", k = (i % 2) / 2;
      tail.push(ell(P(b, (i % 2 ? 1 : -1) * 0.007, -0.066 * k, -0.088 * k), [0.04 - i * 0.003, 0.036, 0.034 - i * 0.002], i % 2 ? l : h, 0.006));
    }
    tail.push(cone(P("hairB3", 0, -0.066, -0.088), P("hairB3", 0, -0.13, -0.1), 0.025, 0.005, h, 0.01), ring(P("hairB3", 0, -0.055, -0.076), 0.02, 0.011, SCARF, 0.004));
    out.push(skin(sculpt(tail, 0.0095, 0.3, { texFn: c.texFn }), ["head", "hairB1", "hairB2", "hairB3"], null, 6));
  }
}

// o que o rosto pintado precisa saber desta cabeça (a pintura assenta na superfície esculpida)
export interface FaceLook {
  key: string;
  prims: Prim[];
  origin: THREE.Vector3;
  female: boolean;
  claro: number; // pele clara cora mais (0,2 a 1)
  brow: string;
  skin: string;
  lip: string;
  eye: string;
  marca?: Marca;
}
const EYES = ["#3f7fb8", "#8a5f2a", "#4a8a48", "#6a4426", "#4f8f9a"];
export function faceLook(a: Appearance, eq: Equipment): FaceLook {
  const c = newCtx(a);
  c.hideBeard = !!(eq.head && ITEMS[eq.head]?.hides?.beard), (c.justo = !!(eq.head && ITEMS[eq.head]?.hides?.hair));
  buildHead(c);
  let n = 0;
  for (const ch of a.hair1 + a.skin + a.shirt) n = (n * 31 + ch.charCodeAt(0)) % 9973;
  return { key: JSON.stringify([a.skin, a.hair1, a.beard, a.female, c.hideBeard, c.justo, a.rosto ?? 0, a.marca ?? "", a.olho ?? ""]), marca: a.marca, prims: c.head, origin: restHead("head"), female: a.female, claro: Math.max(0.2, Math.min(1, (parseInt(a.skin.slice(3, 5), 16) - 70) / 90)), brow: mixc(shade(a.hair1, 0.6), "#2a1a12", 0.3), skin: a.skin, lip: lipColor(a), eye: a.olho ?? EYES[n % EYES.length] };
}
function newCtx(a: Appearance): Ctx {
  const hairs = new Set<string>();
  const add = (x: string) => hairs.add(x.toLowerCase());
  const h = a.hair1;
  const l5 = mixc(h, a.hair2, 0.26), d72 = shade(h, 0.74);
  [h, a.hair2, l5, mixc(h, a.hair2, 0.42), mixc(h, a.hair2, 0.5), d72, shade(h, 0.82), mixc(h, d72, 0.35)].forEach(add);
  const skins = new Set([a.skin.toLowerCase(), lipColor(a).toLowerCase()]);
  return {
    a, fem: a.female, torso: [], head: [], hair: [], hat: [], collar: [], pad: [], arm: [], hand: [], pelvis: [], leg: [], foot: [], cloth: [], saia: [], arcos: [], trim: [], armTrim: [], legTrim: [],
    hideHair: false, hideTail: false, hideLocks: false, hideBeard: false, fringe: false, longSkirt: false, slim: false, closed: false,
    // pele e cabelo lisos (o volume já está na escultura); o resto pela cor
    texFn: (hex, sh) => {
      const x = hex.toLowerCase();
      return skins.has(x) || hairs.has(x) ? 0 : charTex(hex, sh) || 5;
    },
  };
}

// ------------------------------------------------------------------ peças que se repetem
const tabard = (c: Ctx, main: string, dark: string, trim: string, emblem: string | null, len = 0.34) => {
  const t = (x: string) => c.a.dye?.[x] ?? x;
  main = t(main), dark = t(dark), trim = t(trim), emblem = emblem && t(emblem);
  const hipY = restHead("hips").y;
  c.cloth.push(skin(panelCloth([0, hipY - 0.01, 0.166], 0.24, len, 1, main, trim, emblem, 0.92, 2.5), ["hips", "tabardF1", "tabardF2"], null, 6));
  c.cloth.push(skin(panelCloth([0, hipY - 0.01, -0.166], 0.25, len, -1, dark, trim, null, 0.92, 2.5), ["hips", "tabardB1", "tabardB2"], null, 6));
};
// cinto largo com fivela grande, que se lê de longe
export function belt(c: Ctx, col: string, buckle: string, r = 0.15, pouch: string | null = null) {
  for (const y of [0.034, 0.05, 0.066]) c.trim.push(ring(P("hips", 0, y), r + (y === 0.05 ? 0.003 : 0), 0.0145, col, 0.004, { sz: 0.84 }));
  const z = r * 0.84 + 0.015;
  c.trim.push(box(P("hips", 0, 0.05, z), [0.04, 0.033, 0.009], buckle, 0.01, [0, 0, 0], 0), box(P("hips", 0, 0.05, z + 0.006), [0.024, 0.018, 0.008], col, 0.006, [0, 0, 0], 0), box(P("hips", 0.006, 0.05, z + 0.012), [0.022, 0.0055, 0.005], buckle, 0.003, [0, 0, 0], 0));
  if (pouch) {
    const q = 0.95, px = Math.sin(q) * (r + 0.045), pz = Math.cos(q) * (r + 0.045) * 0.84;
    c.trim.push(box(P("hips", px, -0.002, pz), [0.044, 0.045, 0.028], pouch, 0.02, [0, q, 0], 0.004), box(P("hips", px * 1.03, 0.022, pz * 1.03), [0.047, 0.025, 0.03], shade(pouch, 0.76), 0.014, [0, q, 0], 0.002), ell(P("hips", px * 1.17, 0.002, pz * 1.17), [0.009, 0.009, 0.009], buckle, 0));
  }
}
const band = (b: string, y: number, h: number, col: string) => paint(ell(P(b, 0, y), [0.24, h, 0.24], col));

// peitoral: uma concha só, polida, com peito cheio, cintura fina e debrum grosso
function cuirass(c: Ctx, M: Metal, keel: boolean) {
  c.torso.push(
    ell(P("chest", 0, 0.058, 0.02), [0.212, 0.128, 0.154], M.m, 0.04),
    ell(P("chest2", 0, 0.012, 0.006), [0.226, 0.108, 0.15], M.m, 0.05),
    ell(P("spine2", 0, 0.035, 0.012), [0.166, 0.085, 0.132], M.m, 0.06),
    ell(P("spine", 0, 0.05, 0.008), [0.146, 0.06, 0.12], M.d, 0.004),
    cone(P("neck", 0.04, -0.014, -0.022), P("chest2", 0.19, 0.074, -0.005), 0.062, 0.062, M.m, 0.04),
    cone(P("neck", -0.04, -0.014, -0.022), P("chest2", -0.19, 0.074, -0.005), 0.062, 0.062, M.m, 0.04),
  );
  if (keel) c.torso.push(cone(P("chest2", 0, 0.03, 0.128), P("spine2", 0, 0.04, 0.136), 0.022, 0.03, M.m, 0.07));
  else c.torso.push(ell(P("chest2", 0.082, -0.02, 0.1), [0.088, 0.062, 0.05], M.m, 0.035), ell(P("chest2", -0.082, -0.02, 0.1), [0.088, 0.062, 0.05], M.m, 0.035));
  c.torso.push(band("spine2", -0.02, 0.0125, M.gold));
}
function gorget(c: Ctx, M: Metal) {
  c.torso.push(cone(P("neck", 0, -0.06), P("neck", 0, -0.014, 0.002), 0.124, 0.096, M.m, 0.014), ring(P("neck", 0, -0.008, 0.003), 0.084, 0.0165, M.gold, 0.004));
}
// brasão redondo (sol do Trigal): disco, raios grossos e gema
function boss(c: Ctx, M: Metal, y: number, r: number, rays: number) {
  const e = onTorso(c, "chest2", 0, y, 1, 0.002);
  for (let i = 0; i < rays; i++) {
    const t = (i / rays) * Math.PI * 2;
    c.trim.push(cone([e[0] + Math.sin(t) * r * 0.5, e[1] + Math.cos(t) * r * 0.5, e[2]], [e[0] + Math.sin(t) * r * 1.55, e[1] + Math.cos(t) * r * 1.55, e[2] - r * 0.22], r * 0.3, r * 0.07, M.gold, 0.004));
  }
  c.trim.push(ell(e, [r, r, r * 0.42], M.gold, 0.004), ell([e[0], e[1], e[2] + r * 0.28], [r * 0.52, r * 0.52, r * 0.3], M.gem, 0));
}

const ITEM_LIST: Item[] = [
  // ================ faixa 1: roupa de aventureiro (couro, linho e pano)
  {
    id: "gorro-couro", name: "Chapéu de Aventureiro", slot: "head", rarity: "comum", def: 1, hides: { hair: true, locks: true, fringe: true },
    build: (c) => {
      // chapéu de bico com aba dobrada atrás e pena: a cara de quem está começando a aventura
      const L = "#5f7f3c", D = "#3f5a2a";
      c.hat.push(
        ell(P("head", 0, 0.245, -0.03), [0.127, 0.1, 0.14], L, 0.03),
        ell(P("head", 0, 0.325, -0.06), [0.05, 0.036, 0.085], L, 0.05),
        // aba reta que vira bico na frente
        ell(P("head", 0, 0.245, -0.01), [0.155, 0.022, 0.158], L, 0.014),
        cone(P("head", 0, 0.245, 0.11), P("head", 0, 0.262, 0.21), 0.05, 0.012, L, 0.05),
        carve(box(P("head", 0, 0.14, 0.0), [0.4, 0.097, 0.5], L, 0.004), 0.006),
        // aba dobrada pra cima atrás e fita
        ell(P("head", 0, 0.262, -0.158), [0.128, 0.05, 0.028], D, 0.012),
        paint(ell(P("head", 0, 0.268, -0.03), [0.3, 0.0165, 0.3], D)),
      );
      c.hat.push(cone(P("head", 0.118, 0.255, -0.02), P("head", 0.16, 0.355, -0.085), 0.012, 0.022, SCARF, 0.01), cone(P("head", 0.16, 0.355, -0.085), P("head", 0.165, 0.42, -0.23), 0.022, 0.004, SCARF, 0.01), ell(P("head", 0.124, 0.256, -0.012), [0.016, 0.018, 0.018], "#e0b23e", 0.002));
    },
  },
  {
    id: "gibao-couro", name: "Gibão de Couro", slot: "chest", rarity: "comum", def: 8,
    build: (c) => {
      // colete liso com decote em V, lenço vermelho, uma correia só e cinto de fivela grande
      const f = c.fem ? 0.84 : 1, L = LEATHER;
      c.torso.push(
        ell(P("hips", 0, 0.055), [0.142 * f, 0.05, 0.115], L.m, 0.03),
        ell(P("spine", 0, 0.035, 0.008), [0.136 * f, 0.1, 0.112], L.m, 0.06),
        ell(P("spine2", 0, 0.04, 0.01), [0.156 * f, 0.09, 0.124], L.m, 0.06),
        ell(P("chest", 0, 0.058, 0.016), [0.204 * f, 0.118, 0.146], L.m, 0.06),
        ell(P("chest2", 0, 0.01, 0.002), [0.216 * f, 0.102, 0.144], L.m, 0.06),
        cone(P("neck", 0.035, -0.012, -0.024), P("chest2", 0.196, 0.07, -0.006), 0.063, 0.066, L.m, 0.05),
        cone(P("neck", -0.035, -0.012, -0.024), P("chest2", -0.196, 0.07, -0.006), 0.063, 0.066, L.m, 0.05),
        ell(P("chest2", 0, 0.06, -0.05), [0.15, 0.075, 0.1], L.m, 0.05),
      );
      if (c.fem) c.torso.push(ell(P("chest2", 0.056, -0.045, 0.08), [0.068, 0.064, 0.062], L.m, 0.045), ell(P("chest2", -0.056, -0.045, 0.08), [0.068, 0.064, 0.062], L.m, 0.045));
      for (const q of [1, -1]) {
        c.torso.push(paint(cone(P("chest2", q * 0.062, 0.13, 0.11), P("chest", 0, 0.0, 0.16), 0.046, 0.016, L.d, 0)));
        c.torso.push(paint(cone(P("chest2", q * 0.046, 0.13, 0.11), P("chest", 0, 0.018, 0.16), 0.038, 0.006, c.a.shirt, 0)));
      }
      c.torso.push(paint(box(P("spine", 0, 0.03, 0.14), [0.0075, 0.15, 0.09], L.d, 0.002)));
      strap(c, [["chest2", 0.16, 0.08], ["chest", 0.05, 0.03], ["spine", -0.12, 0.03]], 0.017, L.d, 1);
      strap(c, [["chest2", 0.16, 0.08], ["chest", 0.05, 0.03], ["spine", -0.12, 0.03]], 0.017, L.d, -1);
      const b = onTorso(c, "chest", 0.075, 0.05, 1, 0.014);
      c.trim.push(box(b, [0.028, 0.024, 0.007], "#e0b23e", 0.007, [0, 0.2, 0.7], 0), box(b, [0.015, 0.012, 0.011], L.d, 0.004, [0, 0.2, 0.7], 0));
      c.arm.push(ell(P("upperArmL", -0.016, -0.022), [0.077 * f, 0.05, 0.08 * f], L.m, 0.02), paint(ell(P("upperArmL", 0, -0.055), [0.13, 0.013, 0.13], L.d)));
      // lenço: rolo grosso e duas pontas
      const nk = c.fem ? 0.88 : 1;
      c.trim.push(
        ring(P("neck", 0, -0.008, 0.008), 0.084 * nk, 0.029, SCARF, 0.014, { sz: 1.05 }),
        ell(P("neck", 0, -0.03, 0.112 * nk), [0.029, 0.025, 0.022], shade(SCARF, 0.8), 0.006),
        cone(P("neck", 0.008, -0.045, 0.112), P("chest2", 0.044, 0.0, 0.148), 0.013, 0.028, SCARF, 0.006, { sz: 0.6 }),
        cone(P("neck", -0.008, -0.045, 0.112), P("chest2", -0.03, 0.025, 0.145), 0.013, 0.024, shade(SCARF, 0.88), 0.006, { sz: 0.6 }),
      );
      belt(c, L.d, "#e0b23e", 0.148 * (c.fem ? 0.93 : 1), "#8a5228");
      skirt(c, L.m, L.d, 0.17, 0.142 * (c.fem ? 0.97 : 1), 6);
    },
  },
  {
    id: "ombreiras-couro", name: "Ombreiras de Couro", slot: "shoulders", rarity: "comum", def: 3,
    build: (c) => {
      const L = LEATHER;
      c.pad.push(
        ell(P("padL", 0.004, -0.01, 0), [0.1, 0.066, 0.102], L.l, 0.012),
        ell(P("padL", 0.036, -0.055, 0), [0.088, 0.05, 0.096], L.m, 0.003),
        carve(ell(P("padL", 0.02, -0.105, 0), [0.082, 0.064, 0.09], L.m), 0.006),
        paint(ell(P("padL", 0.0, -0.034, 0), [0.15, 0.009, 0.15], L.d)),
        paint(ell(P("padL", 0.03, -0.082, 0), [0.14, 0.01, 0.14], L.d)),
        ell(P("padL", 0.03, 0.032, 0.05), [0.012, 0.012, 0.012], "#e0b23e", 0),
        ell(P("padL", 0.03, 0.032, -0.05), [0.012, 0.012, 0.012], "#e0b23e", 0),
      );
    },
  },
  {
    id: "bracadeiras-couro", name: "Braçadeiras de Couro", slot: "hands", rarity: "comum", def: 2,
    build: (c) => {
      // braçal que abre no cotovelo, duas correias, luva sem dedos
      const k = c.fem ? 0.84 : 1, L = LEATHER;
      c.arm.push(cone(P("foreArmL", 0, -0.052), P("handL", 0, 0.03), 0.066 * k, 0.045 * k, L.m, 0.004), band("foreArmL", -0.046, 0.011, L.d), band("handL", 0.03, 0.011, L.d));
      for (const y of [-0.095, -0.145]) {
        const r = (0.066 + (y + 0.052) * 0.13) * k;
        c.armTrim.push(ring(P("foreArmL", 0, y), r, 0.0095, L.d, 0.002), box(P("foreArmL", r + 0.006, y, 0), [0.007, 0.0145, 0.016], "#e0b23e", 0.005, [0, 0, 0], 0));
      }
      c.hand.length = 0;
      c.hand.push(...handPrims(c.a.skin, c.fem ? 0.9 : 1.06), paint(box(P("handL", 0, -0.02, 0.01), [0.1, 0.056, 0.1], L.d, 0.01)));
    },
  },
  {
    id: "calca-couro", name: "Calça de Couro", slot: "legs", rarity: "comum", def: 3, under: { pants: "#5a4a3c" },
    build: (c) => {
      const tk = c.fem ? 0.92 : 1, m = "#7d5d43", L = LEATHER;
      c.leg.push(
        cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.106 * tk, 0.09 * tk, m, 0.04),
        cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.01), 0.09 * tk, 0.07 * tk, m, 0.04),
        ell(P("shinL", 0, 0.01, 0.036), [0.062, 0.066, 0.05], L.m, 0.006),
        paint(ell(P("shinL", 0, 0.01, 0.09), [0.02, 0.022, 0.05], L.d)),
      );
    },
  },
  {
    id: "botas-couro", name: "Botas de Couro", slot: "feet", rarity: "comum", def: 2,
    build: (c) => boot(c, "#7c4a2a", LEATHER.l, "#e0b23e"),
  },

  // ================ faixa 2: Bronze (legionário: bronze quente, pano carmesim, formas redondas)
  {
    id: "elmo-bronze", name: "Elmo de Bronze", slot: "head", rarity: "comum", def: 4, hides: { hair: true, tail: true, locks: true, fringe: true },
    build: (c) => {
      const M = BRONZE;
      c.hat.push(
        ell(P("head", 0, 0.19, -0.012), [0.136, 0.13, 0.15], M.m, 0.02),
        carve(ell(P("head", 0, 0.068, 0.05), [0.2, 0.122, 0.2], M.m), 0.008),
        // aba na testa e guarda-nuca
        box(P("head", 0, 0.196, 0.125), [0.108, 0.013, 0.036], M.gold, 0.012, [-0.18, 0, 0], 0.008),
        cone(P("head", 0, 0.12, -0.1), P("head", 0, 0.06, -0.16), 0.105, 0.09, M.m, 0.02, { sz: 0.5 }),
        // crista baixa, da testa à nuca
        cone(P("head", 0, 0.3, 0.09), P("head", 0, 0.335, -0.03), 0.014, 0.022, M.gold, 0.012),
        cone(P("head", 0, 0.335, -0.03), P("head", 0, 0.24, -0.17), 0.022, 0.014, M.gold, 0.012),
        paint(ell(P("head", 0, 0.2, 0), [0.3, 0.0125, 0.3], M.gold)),
      );
      for (const q of [1, -1]) c.hat.push(box(P("head", q * 0.112, 0.085, 0.04), [0.013, 0.07, 0.038], M.m, 0.013, [0.12, q * -0.2, q * 0.1], 0.02), ell(P("head", q * 0.14, 0.178, 0.02), [0.014, 0.026, 0.026], M.gold, 0.003));
    },
  },
  {
    id: "couraca-bronze", name: "Peitoral de Bronze", slot: "chest", rarity: "comum", def: 11, under: { shirt: "#a5302a" },
    build: (c) => {
      cuirass(c, BRONZE, false);
      c.torso.push(ring(P("neck", 0, -0.018, 0.004), 0.092, 0.0165, BRONZE.gold, 0.004, { sz: 1.02 }));
      boss(c, BRONZE, -0.01, 0.033, 8);
      belt(c, LEATHER.d, BRONZE.gold, 0.152);
      // saiote de tiras carmesins com ponta dourada
      skirt(c, BRONZE.cloth, BRONZE.gold, 0.21, 0.146, 12, 0.105);
      c.arm.push(ell(P("upperArmL", -0.016, -0.03), [0.076, 0.052, 0.078], BRONZE.cloth, 0.02));
    },
  },
  { id: "ombreiras-bronze", name: "Ombreiras de Bronze", slot: "shoulders", rarity: "comum", def: 5, build: (c) => dome(c, BRONZE) },
  { id: "manoplas-bronze", name: "Manoplas de Bronze", slot: "hands", rarity: "comum", def: 4, build: (c) => gauntlet(c, BRONZE, LEATHER.d, false) },
  { id: "grevas-bronze", name: "Grevas de Bronze", slot: "legs", rarity: "comum", def: 5, under: { pants: "#5b3a30" }, build: (c) => greaves(c, BRONZE, false) },
  { id: "botas-bronze", name: "Botas de Bronze", slot: "feet", rarity: "comum", def: 4, build: (c) => sabaton(c, BRONZE, "#6a3f24", false) },

  // ================ faixa 3: Ferro (cavaleiro: aço polido, azul do reino, placas sobrepostas)
  {
    id: "elmo-cavaleiro", name: "Elmo do Cavaleiro", slot: "head", rarity: "raro", def: 6, hides: { hair: true, tail: true, locks: true },
    build: (c) => {
      const M = STEEL;
      c.hat.push(
        ell(P("head", 0, 0.175, -0.012), [0.134, 0.146, 0.15], M.m, 0.02),
        cone(P("head", 0, 0.12, -0.008), P("head", 0, 0.03, -0.004), 0.131, 0.12, M.m, 0.02, { sz: 1.06 }),
        carve(ell(P("head", 0, -0.005, 0.0), [0.108, 0.05, 0.12], M.m), 0.006),
        // abertura do rosto: um T largo e limpo
        carve(ell(P("head", 0, 0.126, 0.15), [0.093, 0.05, 0.1], M.m), 0.008),
        carve(box(P("head", 0, 0.045, 0.15), [0.058, 0.09, 0.11], M.m, 0.035), 0.012),
        // moldura dourada da testa que desce no nariz
        box(P("head", 0, 0.19, 0.118), [0.1, 0.014, 0.028], M.gold, 0.012, [-0.1, 0, 0], 0.006),
                cone(P("head", 0, 0.29, 0.1), P("head", 0, 0.325, -0.01), 0.012, 0.018, M.gold, 0.012),
        cone(P("head", 0, 0.325, -0.01), P("head", 0, 0.27, -0.13), 0.018, 0.014, M.gold, 0.012),
        band("head", 0.028, 0.012, M.gold),
      );
      // penacho: três plumas largas que caem pra trás
      const R = "#c22f33", Rd = "#8e1f27";
      for (const [x, t] of [[-0.022, Rd], [0.022, Rd], [0, R]] as [number, string][])
        c.hat.push(cone(P("head", x * 0.4, 0.325, 0.0), P("head", x, 0.395, -0.09), 0.02, 0.036, t, 0.012), cone(P("head", x, 0.395, -0.09), P("head", x * 1.5, 0.27, -0.23), 0.036, 0.03, t, 0.012), cone(P("head", x * 1.5, 0.27, -0.23), P("head", x * 1.4, 0.14, -0.235), 0.03, 0.006, t, 0.012));
    },
  },
  {
    id: "couraca-cavaleiro", name: "Couraça do Cavaleiro", slot: "chest", rarity: "raro", def: 14, under: { shirt: MAIL },
    build: (c) => {
      const M = STEEL;
      cuirass(c, M, true);
      gorget(c, M);
      boss(c, M, 0.005, 0.034, 0);
      belt(c, LEATHER.d, M.gold, 0.154);
      // escarcelas: duas placas grandes por coxa
      c.leg.push(box(P("thighL", 0.03, 0.026, 0.066), [0.082, 0.04, 0.034], M.m, 0.024, [0.1, 0.34, 0], 0.003), box(P("thighL", 0.036, -0.03, 0.068), [0.076, 0.036, 0.034], M.d, 0.024, [0.06, 0.34, 0], 0.003));
      tabard(c, M.cloth, M.clothD, M.gold, M.gold);
    },
  },
  { id: "ombreiras-aco", name: "Ombreiras de Aço", slot: "shoulders", rarity: "raro", def: 6, build: (c) => pauldron(c, STEEL, 1) },
  { id: "manoplas-aco", name: "Manoplas de Aço", slot: "hands", rarity: "raro", def: 5, build: (c) => gauntlet(c, STEEL, STEEL.d, true) },
  { id: "grevas-aco", name: "Grevas de Aço", slot: "legs", rarity: "raro", def: 7, under: { pants: "#3c4354" }, build: (c) => greaves(c, STEEL, true) },
  { id: "botas-aco", name: "Sabatons de Aço", slot: "feet", rarity: "raro", def: 5, build: (c) => sabaton(c, STEEL, STEEL.d, true) },

  // ================ ordem sagrada (Kaelen): mesmo recorte de cavaleiro, marfim, ouro e capa
  {
    id: "couraca-sagrada", name: "Couraça Sagrada", slot: "chest", rarity: "épico", def: 18, under: { shirt: MAIL },
    build: (c) => {
      const M = HOLY;
      cuirass(c, M, true);
      gorget(c, M);
      boss(c, M, 0.0, 0.032, 8);
      belt(c, LEATHER.d, M.gold, 0.154);
      c.leg.push(box(P("thighL", 0.03, 0.026, 0.066), [0.082, 0.04, 0.034], M.m, 0.024, [0.1, 0.34, 0], 0.003), box(P("thighL", 0.036, -0.03, 0.068), [0.076, 0.036, 0.034], M.d, 0.024, [0.06, 0.34, 0], 0.003));
      tabard(c, M.cloth, M.clothD, M.gold, "#3f78b0", 0.36);
    },
  },
  { id: "ombreiras-sagradas", name: "Ombreiras Sagradas", slot: "shoulders", rarity: "épico", def: 8, build: (c) => pauldron(c, HOLY, 1.1) },
  { id: "perneiras-sagradas", name: "Perneiras Sagradas", slot: "legs", rarity: "épico", def: 9, under: { pants: "#4a463e" }, build: (c) => greaves(c, HOLY, true) },

  // ================ gente do vale (não caem de monstro)
  {
    id: "tunica", name: "Túnica de Linho", slot: "chest", rarity: "comum", def: 1,
    build: (c) => {
      const f = c.fem ? 0.84 : 1, m = c.a.shirt, d = shade(m, 0.62), t = mixc(m, "#fff0cc", 0.62);
      c.torso.push(
        ell(P("spine", 0, 0.03, 0.006), [0.134 * f, 0.1, 0.11], m, 0.06),
        ell(P("chest2", 0, 0.01, 0.0), [0.214 * f, 0.103, 0.14], m, 0.06),
        paint(cone(P("chest2", 0.05, 0.14, 0.11), P("chest2", 0, -0.02, 0.17), 0.042, 0.016, t, 0)),
        paint(cone(P("chest2", -0.05, 0.14, 0.11), P("chest2", 0, -0.02, 0.17), 0.042, 0.016, t, 0)),
        paint(cone(P("chest2", 0.034, 0.145, 0.11), P("chest2", 0, 0.01, 0.17), 0.032, 0.005, c.a.skin, 0)),
        paint(cone(P("chest2", -0.034, 0.145, 0.11), P("chest2", 0, 0.01, 0.17), 0.032, 0.005, c.a.skin, 0)),
      );
      c.arm.push(ell(P("upperArmL", -0.012, -0.05), [0.072 * f, 0.07, 0.074 * f], m, 0.04), paint(ell(P("upperArmL2", 0, -0.045), [0.12, 0.014, 0.12], t)));
      belt(c, LEATHER.d, "#d8a84a", 0.146 * (c.fem ? 0.93 : 1), c.fem ? null : "#7d4f2e");
      skirt(c, m, t, 0.25, 0.142 * (c.fem ? 0.97 : 1), 4, 0.1);
      void d;
    },
  },
  {
    id: "vestido", name: "Vestido de Aldeã", slot: "chest", rarity: "comum", def: 1,
    build: (c) => {
      const f = 0.88, m = c.a.shirt, L = shade(m, 0.6), linen = "#e8dabb";
      c.longSkirt = true;
      c.torso.push(
        ell(P("chest2", 0, 0.03, -0.002), [0.172 * f, 0.088, 0.132], linen, 0.05),
        ell(P("spine", 0, 0.035, 0.006), [0.122 * f, 0.1, 0.104], m, 0.05),
        ell(P("spine2", 0, 0.045, 0.008), [0.138 * f, 0.085, 0.116], m, 0.05),
        ell(P("chest", 0, 0.03, 0.012), [0.17 * f, 0.072, 0.132], m, 0.05),
        paint(ell(P("chest", 0, 0.115, 0.0), [0.3, 0.046, 0.3], linen)),
        paint(ell(P("chest2", 0, 0.12, 0.09), [0.066, 0.052, 0.1], c.a.skin)),
        paint(box(P("spine2", 0, 0.03, 0.14), [0.022, 0.1, 0.09], linen, 0.004)),
      );
      // manga bufante
      c.arm.push(ell(P("upperArmL", -0.008, -0.05), [0.074, 0.074, 0.076], linen, 0.04), ring(P("upperArmL2", 0, 0.0), 0.046, 0.013, "#d8c8a4", 0.004));
      saia(c, m, L, 0.64, 0.13, 1, 0.215, undefined, 0.055);
      saia(c, linen, "#d8c8a4", 0.44, 0.137, 1, 0.2, [[-0.6, 0.6]], 0.058);
      c.trim.push(ring(P("hips", 0, 0.055), 0.133, 0.0155, "#d8c8a4", 0.003, { sz: 0.86 }));
    },
  },
  {
    id: "robe-arcano", name: "Robe Arcano", slot: "chest", rarity: "raro", def: 4, atk: 8,
    build: (c) => {
      const cl = "#5548a8", cd = "#3a3076", tr = "#f2c84a", f = c.fem ? 0.86 : 1;
      c.longSkirt = true;
      c.torso.push(
        ell(P("spine", 0, 0.04, 0.01), [0.14 * f, 0.1, 0.118], cl, 0.06),
        ell(P("spine2", 0, 0.04, 0.01), [0.154 * f, 0.09, 0.126], cl, 0.06),
        ell(P("chest", 0, 0.05, 0.02), [0.2 * f, 0.116, 0.144], cl, 0.06),
        ell(P("chest2", 0, 0.01, 0.01), [0.214 * f, 0.104, 0.142], cl, 0.06),
        ring(P("neck", 0, -0.02), 0.09, 0.036, cd, 0.02, { sz: 0.94 }),
        paint(box(P("spine2", 0, 0.05, 0.16), [0.026, 0.2, 0.1], tr, 0.004)),
        paint(box(P("spine2", 0, 0.05, 0.16), [0.017, 0.2, 0.1], cd, 0.004)),
      );
      c.trim.push(ring(P("spine", 0, -0.03), 0.142 * f, 0.021, tr, 0.004, { sz: 0.84 }), ell(P("spine", 0, -0.03, 0.142 * f * 0.86), [0.03, 0.03, 0.016], tr, 0.003), ell(P("spine", 0, -0.03, 0.142 * f * 0.86 + 0.012), [0.017, 0.017, 0.012], "#5ae0ff", 0));
      c.arm.push(
        cone(P("upperArmL", 0, -0.01), P("upperArmL2", 0, -0.06), 0.076 * f, 0.066 * f, cl, 0.04),
        cone(P("upperArmL2", 0, -0.06), P("foreArmL", 0, 0.0), 0.066 * f, 0.062 * f, cl, 0.03),
        cone(P("foreArmL", 0, 0.0), P("foreArmL2", 0, -0.075), 0.064 * f, 0.112, cl, 0.03),
        carve(cone(P("foreArmL2", 0, -0.02), P("foreArmL2", 0, -0.13), 0.07, 0.112, cl), 0.01),
        band("foreArmL2", -0.066, 0.016, tr),
      );
      const hipY = restHead("hips").y;
      saia(c, cd, tr, 0.68, 0.135 * f, 1, 0.22);
      c.cloth.push(skin(panelCloth([0, hipY + 0.03, 0.17], 0.2, 0.6, 1, cl, tr, null, 1.25, 3), ["hips", "tabardF1", "tabardF2"], null, 6));
    },
  },
  {
    id: "gola-arcana", name: "Gola Arcana", slot: "shoulders", rarity: "raro", def: 2, atk: 3,
    build: (c) => {
      c.pad.push(ell(P("padL", 0.0, -0.01, 0), [0.108, 0.066, 0.114], "#3a3076", 0.02), carve(ell(P("padL", 0.02, -0.07, 0), [0.09, 0.05, 0.1], "#3a3076"), 0.006), paint(ell(P("padL", 0.02, -0.036, 0), [0.15, 0.012, 0.15], "#f2c84a")));
      c.torso.push(cone(P("chest2", 0, 0.1, -0.075), P("neck2", 0, 0.05, -0.12), 0.1, 0.12, "#3a3076", 0.02, { sz: 0.5 }), carve(cone(P("chest2", 0, 0.12, -0.02), P("neck2", 0, 0.08, -0.06), 0.085, 0.112, "#3a3076"), 0.01));
    },
  },
  {
    id: "luvas-seda", name: "Luvas de Seda", slot: "hands", rarity: "raro", def: 1, atk: 3,
    build: (c) => {
      const k = c.fem ? 0.84 : 1;
      c.arm.push(cone(P("foreArmL2", 0, 0.03), P("handL", 0, 0.02), 0.05 * k, 0.056 * k, "#f0ecfa", 0.015), band("handL", 0.03, 0.009, "#f2c84a"));
      c.hand.length = 0;
      c.hand.push(...handPrims("#f0ecfa", c.fem ? 0.9 : 1.06));
    },
  },
  {
    id: "sapatos-arcanos", name: "Sapatos Arcanos", slot: "feet", rarity: "raro", def: 1, atk: 2,
    build: (c) => {
      const m = "#4a3a78";
      c.foot.length = 0;
      c.foot.push(cone(P("shinL2", 0, -0.07), P("footL", 0, 0.03), 0.056, 0.06, m, 0.03), ell(P("footL", 0, -0.004, 0.05), [0.064, 0.05, 0.114], m, 0.03), cone(P("toeL", 0, -0.002, 0.0), P("toeL", 0, 0.03, 0.085), 0.05, 0.012, m, 0.03), band("footL", 0.04, 0.012, "#f2c84a"));
    },
  },
  {
    id: "capuz-cacador", name: "Capuz do Caçador", slot: "head", rarity: "comum", def: 2, hides: { hair: true, tail: true, locks: true },
    build: (c) => {
      const G = "#3f7a48", D = "#2b5834";
      c.hat.push(
        ell(P("head", 0, 0.172, -0.03), [0.146, 0.152, 0.155], G, 0.03),
        ell(P("head", 0, 0.03, -0.03), [0.135, 0.07, 0.13], G, 0.05),
        carve(ell(P("head", 0, 0.098, 0.13), [0.1, 0.112, 0.13], G), 0.012),
        cone(P("head", 0, 0.25, -0.1), P("head", 0, 0.2, -0.26), 0.075, 0.016, G, 0.05),
        paint(ell(P("head", 0, 0.098, 0.13), [0.115, 0.128, 0.145], D)),
      );
      c.collar.push(ell(P("neck", 0, -0.045, -0.005), [0.17, 0.045, 0.14], G, 0.03), ell(P("neck", 0, -0.045, 0.125), [0.02, 0.02, 0.014], "#d8a84a", 0));
    },
  },
  {
    id: "chapeu-palha", name: "Chapéu de Palha", slot: "head", rarity: "comum", def: 1, hides: { hair: true, locks: true, fringe: true },
    build: (c) => {
      const S = "#e6c069", D = "#c2954a";
      c.hat.push(ell(P("head", 0, 0.262, -0.025), [0.126, 0.092, 0.134], S, 0.012), ell(P("head", 0, 0.24, -0.03), [0.212, 0.02, 0.215], S, 0.01), carve(ell(P("head", 0, 0.148, -0.03), [0.2, 0.078, 0.2], D), 0.006), paint(ell(P("head", 0, 0.268, -0.025), [0.15, 0.0165, 0.16], SCARF)));
      for (const r of [0.15, 0.183]) c.hat.push(paint(ring(P("head", 0, 0.253, -0.03), r, 0.0055, D)));
    },
  },
  {
    id: "touca-padeiro", name: "Touca de Padeiro", slot: "head", rarity: "comum", def: 1, hides: { hair: true, locks: true, fringe: true },
    build: (c) => {
      const W = "#ece2cc";
      c.hat.push(ring(P("head", 0, 0.222, -0.015), 0.118, 0.02, "#dccfb2", 0.01, { sz: 1.08 }), ell(P("head", 0, 0.3, -0.025), [0.145, 0.072, 0.15], W, 0.03), ell(P("head", 0.06, 0.335, 0.0), [0.08, 0.05, 0.08], W, 0.02), ell(P("head", -0.055, 0.33, -0.05), [0.08, 0.05, 0.08], W, 0.02));
    },
  },
  {
    id: "lenco-cabeca", name: "Lenço de Cabeça", slot: "head", rarity: "comum", def: 1, hides: { hair: true, fringe: true },
    build: (c) => {
      const K = "#e8b84a";
      c.hat.push(ell(P("head", 0, 0.192, -0.03), [0.124, 0.112, 0.13], K, 0.02), carve(ell(P("head", 0, 0.1, 0.09), [0.14, 0.115, 0.12], K), 0.01), paint(ell(P("head", 0, 0.1, 0.09), [0.14, 0.13, 0.135], "#c2872c")), ell(P("head", 0, 0.12, -0.155), [0.03, 0.026, 0.024], K, 0.006), cone(P("head", 0.01, 0.11, -0.16), P("head", 0.045, 0.03, -0.17), 0.012, 0.024, K, 0.006), cone(P("head", -0.01, 0.11, -0.16), P("head", -0.04, 0.04, -0.17), 0.012, 0.022, K, 0.006));
    },
  },

  {
    id: "avental", name: "Avental de Trabalho", slot: "shoulders", rarity: "comum", def: 1,
    build: (c) => {
      const W = "#e8dabb", D = "#bda97f";
      c.torso.push(paint(box(P("spine2", 0, 0.03, 0.16), [0.088, 0.13, 0.12], W, 0.03)));
      strap(c, [["chest2", 0.075, 0.0], ["chest2", 0.075, 0.085]], 0.011, D);
      strap(c, [["chest2", -0.075, 0.0], ["chest2", -0.075, 0.085]], 0.011, D);
      saia(c, W, D, 0.36, 0.158, 1, 0.13, [[-0.78, 0.78]], 0.045);
    },
  },
  {
    id: "avental-couro", name: "Avental de Ferreiro", slot: "shoulders", rarity: "comum", def: 1,
    build: (c) => {
      const W = "#8a5632", D = "#573420";
      c.torso.push(paint(box(P("spine2", 0, 0.03, 0.16), [0.1, 0.14, 0.12], W, 0.03)));
      strap(c, [["chest2", 0.085, 0.01], ["chest2", 0.085, 0.085]], 0.013, D);
      strap(c, [["chest2", -0.085, 0.01], ["chest2", -0.085, 0.085]], 0.013, D);
      saia(c, W, D, 0.4, 0.158, 1, 0.13, [[-0.85, 0.85]], 0.045);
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
  // capas que se compram e que caem (cada uma com o recorte de quem usa)
  { id: "capa-guardiao", name: "Capa do Guardião", slot: "back", rarity: "raro", build: (c) => cape(c, "#2f4f92", "#d8dfe8", 0.82, { emblem: "#d8dfe8" }) },
  {
    id: "capa-andarilho", name: "Capa do Andarilho", slot: "back", rarity: "raro",
    build: (c) => {
      c.collar.push(ell(P("chest2", 0, 0.13, -0.12), [0.17, 0.07, 0.09], "#5a6a34", 0.04), carve(ell(P("chest2", 0, 0.17, -0.1), [0.12, 0.05, 0.06], "#5a6a34"), 0.01));
      clasps(c, "#c8955c", true);
      capeBody(c, 0.44, 0.7, "#5a6a34", "#a87a3a", { ragged: true, hem: 0.05 });
    },
  },
  { id: "capa-arcanista", name: "Capa do Arcanista", slot: "back", rarity: "raro", build: (c) => cape(c, "#4a2a78", "#e0b84a", 0.86, { stars: "#f4e6b0", hem: 0.05, flare: 0.4 }) },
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

  ...ROUPAS,
  ...ROUPAS_INIMIGOS,
  ...ROUPAS_CHEFES,
  ...ROUPAS_CLASSE,
  ...TRAJES,
  ...TRAJES_NATAL,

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

// joelheira e caneleira; `full` cobre também a coxa
function greaves(c: Ctx, M: Metal, full: boolean) {
  if (full) c.leg.push(cone(P("thighL", 0.004, -0.05, 0.008), P("thighL2", 0, -0.09, 0.004), 0.107, 0.086, M.m, 0.004), band("thighL2", -0.085, 0.01, M.gold));
  c.leg.push(
    cone(P("shinL", 0, -0.045, 0.002), P("shinL2", 0, -0.075, 0.0), 0.083, 0.062, M.m, 0.004),
    cone(P("shinL", 0, -0.05, 0.07), P("shinL2", 0, -0.06, 0.052), 0.014, 0.01, full ? M.m : M.gold, 0.02),
    ell(P("shinL", 0, 0.012, 0.03), [0.079, 0.066, 0.066], full ? M.m : M.gold, 0.003),
    band("shinL", -0.052, 0.01, M.gold),
  );
  if (full) c.leg.push(cone(P("shinL", 0.045, 0.012, 0.02), P("shinL", 0.104, 0.03, -0.012), 0.036, 0.012, M.m, 0.012));
  c.legTrim.push(ell(P("shinL", 0, 0.014, 0.096), [0.019, 0.019, 0.012], full ? M.gold : M.m, 0.002));
}
// manopla de punho aberto (cálice), a forma que mais aparece no braço
function gauntlet(c: Ctx, M: Metal, glove: string, elbow: boolean) {
  c.arm.push(
    cone(P("foreArmL", 0, -0.045), P("foreArmL2", 0, -0.045), 0.076, 0.05, M.m, 0.004),
    cone(P("foreArmL2", 0, -0.045), P("handL", 0, 0.012), 0.05, 0.052, M.m, 0.006),
    band("foreArmL", -0.044, 0.012, M.gold),
    band("handL", 0.018, 0.0095, M.gold),
  );
  if (elbow) c.arm.push(ell(P("foreArmL", 0, 0.01, -0.012), [0.066, 0.052, 0.066], M.m, 0.004), cone(P("foreArmL", 0.03, 0.01, -0.03), P("foreArmL", 0.09, 0.026, -0.036), 0.032, 0.01, M.gold, 0.01));
  c.hand.length = 0;
  c.hand.push(...handPrims(glove, 1.1, M.m));
}
// bronze: uma cúpula só, com debrum grosso e botão
function dome(c: Ctx, M: Metal) {
  c.pad.push(
    ell(P("padL", 0.014, -0.014, 0), [0.114, 0.086, 0.118], M.m, 0.01),
    ell(P("padL", 0.044, -0.068, 0), [0.1, 0.054, 0.108], M.d, 0.002),
    carve(ell(P("padL", 0.036, -0.128, 0), [0.094, 0.068, 0.102], M.m), 0.006),
    paint(ell(P("padL", 0.02, -0.042, 0), [0.17, 0.013, 0.17], M.gold)),
    paint(ell(P("padL", 0.044, -0.096, 0), [0.17, 0.012, 0.17], M.gold)),
    // nervura que sobe pelo meio e disco na frente
    cone(P("padL", 0.02, 0.066, 0.05), P("padL", 0.02, 0.066, -0.05), 0.013, 0.013, M.gold, 0.012),
    ell(P("padL", 0.03, 0.016, 0.104), [0.026, 0.026, 0.014], M.gold, 0.003),
  );
}
// aço: três lâminas largas em leque e gola erguida protegendo o pescoço
function pauldron(c: Ctx, M: Metal, B: number) {
  c.pad.push(
    ell(P("padL", 0.01, -0.008, 0), [0.118 * B, 0.088 * B, 0.124 * B], M.m, 0.01),
    ell(P("padL", 0.05, -0.056, 0), [0.106 * B, 0.054, 0.114 * B], M.d, 0.002),
    ell(P("padL", 0.066, -0.096, 0), [0.094 * B, 0.05, 0.104 * B], M.m, 0.002),
    carve(ell(P("padL", 0.046, -0.158, 0), [0.09 * B, 0.07, 0.1 * B], M.m), 0.004),
    box(P("padL", -0.056, 0.064, -0.005), [0.012, 0.046, 0.078 * B], M.m, 0.011, [0, 0, 0.36], 0.02),
    paint(box(P("padL", -0.074, 0.106, -0.005), [0.04, 0.011, 0.12], M.gold, 0.002, [0, 0, 0.36])),
    paint(ell(P("padL", 0.02, -0.034, 0), [0.165 * B, 0.0105, 0.17 * B], M.gold)),
    paint(ell(P("padL", 0.07, -0.124, 0), [0.13 * B, 0.0115, 0.14 * B], M.gold)),
    ell(P("padL", 0.03, 0.024, 0.104 * B), [0.024, 0.024, 0.016], M.gold, 0.003),
    ell(P("padL", 0.03, 0.024, 0.116 * B), [0.013, 0.013, 0.011], M.gem, 0),
  );
}
function sabaton(c: Ctx, M: Metal, under: string, full: boolean) {
  c.foot.length = 0;
  c.foot.push(
    cone(P("shinL2", 0, 0.0), P("footL", 0, 0.03), 0.066, 0.062, under, 0.01),
    ell(P("footL", 0, -0.002, -0.014), [0.063, 0.058, 0.062], full ? M.m : under, 0.008),
    ell(P("footL", 0, -0.004, 0.045), [0.067, 0.052, 0.11], under, 0.02),
    ell(P("footL", 0, 0.012, 0.036), [0.071, 0.05, 0.07], M.m, 0.003),
    ell(P("toeL", 0, 0.002, 0.012), [0.069, 0.046, 0.07], M.m, 0.003),
    ell(P("footL", 0, -0.05, 0.042), [0.064, 0.014, 0.108], "#33291f", 0.003),
    band("shinL2", -0.004, 0.0105, M.gold),
  );
}
// bota de cano dobrado: canela fina, boca larga, bico redondo
function boot(c: Ctx, main: string, cuff: string, trim: string) {
  const tk = c.fem ? 0.92 : 1, sole = shade(main, 0.5), dk = shade(main, 0.78);
  c.foot.length = 0;
  c.foot.push(
    cone(P("shinL2", 0, 0.03), P("footL", 0, 0.03), 0.071 * tk, 0.062 * tk, main, 0.02),
    ell(P("footL", 0, -0.002, 0.042), [0.067 * tk, 0.054, 0.11 * tk], main, 0.03),
    ell(P("toeL", 0, 0.004, 0.008), [0.066 * tk, 0.046, 0.066 * tk], main, 0.03),
    ell(P("footL", 0, 0.0, -0.02), [0.058 * tk, 0.054, 0.056 * tk], main, 0.02),
    ell(P("footL", 0, -0.05, 0.042), [0.064 * tk, 0.0155, 0.106 * tk], sole, 0.004),
    box(P("footL", 0, -0.052, -0.026), [0.05 * tk, 0.019, 0.04 * tk], sole, 0.014, [0, 0, 0], 0.004),
    paint(ell(P("toeL", 0, 0.0, 0.05), [0.1, 0.06, 0.056], dk)),
    // cano dobrado
    cone(P("shinL2", 0, 0.092), P("shinL2", 0, 0.03), 0.094 * tk, 0.086 * tk, cuff, 0.004),
    paint(ell(P("shinL2", 0, 0.026), [0.12, 0.01, 0.12], dk)),
  );
  const r = 0.063 * tk;
  c.legTrim.push(ring(P("shinL2", 0, -0.075), r, 0.0125, dk, 0.002), box(P("shinL2", r * 0.8, -0.075, r * 0.82), [0.019, 0.017, 0.007], trim, 0.006, [0, 0.76, 0], 0));
}

const CAPE_BONES = ["chest2", "cape1", "cape2", "cape3", "cape4", "cape5", "scarf1", "scarf2", "scarf3", "scarf4", "scarf5"];
export function capeBody(c: Ctx, width: number, len: number, main: string, trim: string, st: CapeStyle) {
  main = c.a.dye?.[main] ?? main, trim = c.a.dye?.[trim] ?? trim;
  const c1 = restHead("cape1");
  c.cloth.push(skin(capeCloth([0, c1.y + 0.04, c1.z - 0.01], width, len, main, trim, st), CAPE_BONES, null, 6));
}
// ponto da capa (u: -1 a 1 na largura, t: 0 no ombro a 1 na barra), um dedo pra fora do pano; e peças que balançam com ela
export const pontoCapa = (u: number, t: number, width: number, len: number, flare = 0.35, fora = 0.014): [number, number, number] => {
  const c1 = restHead("cape1"), f = (Math.cos(u * Math.PI * 3) * 0.016 + Math.cos(u * Math.PI * 5 + 1) * 0.006) * Math.min(1, t * 1.6);
  return [(u * width * (1 + t * flare)) / 2, c1.y + 0.04 - t * len, c1.z - 0.01 + u * u * 0.1 * (1 - t * 0.5) - 0.02 * t + f - fora];
};
export const naCapa = (c: Ctx, prims: Prim[], voxel = 0.0105) => void c.cloth.push(skin(sculpt(prims, voxel), CAPE_BONES, null, 6));
function clasps(c: Ctx, color: string, big: boolean) {
  const r = big ? 0.026 : 0.02;
  for (const q of [1, -1]) c.collar.push(ell(P("chest2", q * 0.115, 0.085, 0.135), [r, r, 0.011], color, 0.004), ell(P("chest2", q * 0.115, 0.085, 0.145), [r * 0.45, r * 0.45, 0.007], "#8a2430", 0));
}
// capa padrão: gola enrolada atrás do pescoço + fivelas na frente dos ombros
export function cape(c: Ctx, main: string, trim: string, len: number, st: CapeStyle) {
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

const BODY = 0.0122; // tamanho do voxel do corpo inteiro
// encolhe e assenta uma peça de ombro em volta do pivô
function wear(p: Prim, o: [number, number, number]): Prim {
  const K = [0.97, 0.92, 0.98], D = [-0.014, -0.018, 0], v = (q: [number, number, number]) => q.map((x, i) => o[i] + (x - o[i]) * K[i] + D[i]) as [number, number, number], m = 0.93;
  if (p.kind === "cone") return { ...p, a: v(p.a), b: v(p.b), ra: p.ra * m, rb: p.rb * m };
  if (p.kind === "ell") return { ...p, c: v(p.c), r: p.r.map((x, i) => x * K[i]) as [number, number, number] };
  if (p.kind === "box") return { ...p, c: v(p.c), h: p.h.map((x, i) => x * K[i]) as [number, number, number], m: undefined };
  return { ...p, c: v((p as { c: [number, number, number] }).c) } as Prim;
}

export function buildCharacter(a: Appearance, eq: Equipment): Geo {
  for (const id of Object.values(eq)) if (id && ITEMS[id]?.under) a = { ...a, ...ITEMS[id].under };
  if (a.shirt === "pele") a = { ...a, shirt: a.skin }; // peça que deixa o corpo à mostra
  const c = newCtx(a);
  const items = SLOTS.map((s) => (eq[s.id] ? ITEMS[eq[s.id]!] : null)).filter((i): i is Item => !!i);
  for (const it of items) {
    if (it.hides?.hair) c.hideHair = true;
    if (it.hides?.fringe) c.fringe = it.hides.fringe;
    if (it.hides?.tail) c.hideTail = true;
    if (it.hides?.locks) c.hideLocks = true;
    if (it.hides?.beard) c.hideBeard = true;
    if (it.slot === "head" && it.hides?.hair) c.justo = true;
  }
  const top = eq.chest ? ITEMS[eq.chest] : null;
  c.closed = !!eq.chest && !top?.open && !["gibao-couro", "tunica", "vestido"].includes(eq.chest);
  c.slim = ["gibao-couro", "couraca-bronze", "tunica", "vestido"].includes(eq.chest ?? "") || !!top?.slim;
  baseBody(c);
  buildHead(c);
  buildHair(c);
  // ordem de vestir: de dentro pra fora (calça → bota → peito → mãos → ombros → capa → cabeça)
  const order: Slot[] = ["legs", "feet", "chest", "hands", "shoulders", "back", "head"];
  for (const s of order) {
    const it = eq[s] ? ITEMS[eq[s]!] : null;
    it?.build?.(c);
  }
  if (a.dye) for (const l of [c.torso, c.hair, c.hat, c.collar, c.pad, c.arm, c.hand, c.pelvis, c.leg, c.foot, c.trim, c.armTrim, c.legTrim]) for (let i = 0; i < l.length; i++) if (a.dye[l[i].color]) l[i] = { ...l[i], color: a.dye[l[i].color] };
  // painel vai na saia mais comprida; sem saia, fica como pano solto
  const base = c.saia.reduce<Saia | null>((b, q) => (!b || q.len > b.len ? q : b), null);
  for (const q of c.arcos) {
    if (base) for (const [a0, a1] of q.arc) (base.faixas ??= []).push([a0, a1, q.col, q.edge, Math.min(1, q.len / base.len)]);
    else c.cloth.push(q.geo());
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
  const ARM = ["chest2", "clavicleL", "upperArmL", "upperArmL2", "foreArmL", "foreArmL2", "handL", "idxL1", "idxL2", "fingL1", "fingL2", "thumbL"];
  const LEG = ["hips", "thighL", "thighL2", "shinL", "shinL2", "footL", "toeL"];
  // Uma escultura só, do pescoço ao pé: tronco, gola, braço com mão, ombreira, quadril, saia e perna se
  // fundem no mesmo volume; cada grupo guarda os próprios ossos, e a junção entre dois é macia. Os braços
  // são esculpidos abertos (`OPEN`), longe do tronco e da coxa, e voltam ao lugar no skinning.
  const rings = (l: Prim[]) => l.filter((p) => p.kind === "ring").map((p) => ({ ...p, r: (p as { r: number }).r * 0.78, k: 0.006 }) as Prim);
  const legs = emboss([...c.leg, ...c.foot, ...rings(c.legTrim)]);
  const torso = emboss(c.torso);
  const arm = [...emboss(c.arm), ...rings(c.armTrim), ...c.hand];
  c.legTrim = c.legTrim.filter((p) => p.kind !== "ring"), (c.armTrim = c.armTrim.filter((p) => p.kind !== "ring"));
  // a ombreira veste o ombro: mais baixa e colada que a bola solta do lado
  const o = P("padL"), pad = c.pad.filter((p) => !p.sub).map((p) => wear(p, o)); // maciça: o oco deixava a borda rasgada
  const OPEN = 0.46, sh = restHead("upperArmL"), L = { x: sh.x, y: sh.y, ang: OPEN }, R = { x: -sh.x, y: sh.y, ang: -OPEN };
  const right = (l: string[]) => l.map((b) => LR(b, "R")), mir = (l: Prim[]) => l.map(mirrorPrim);
  const all: [Prim[], string[] | "saia", Spread | null, number][] = [
    [torso, TORSO, null, 0],
    [c.collar, ["chest2", "neck"], null, 0.016],
    [arm, ARM, L, 0.034],
    [mir(arm), right(ARM), R, 0.034],
    [pad, ["padL"], L, 0.006],
    [mir(pad), ["padR"], R, 0.006],
    [c.pelvis, ["hips", "thighL", "thighR"], null, 0.03],
    [legs, LEG, null, 0.03],
    [mir(legs), right(LEG), null, 0.03],
    [c.saia, "saia", null, 0.008],
  ];
  const on = all.filter(([p]) => p.some((q) => !q.paint && !q.sub)), spread = on.map((q) => q[2]);
  // quadril e coxa por baixo da saia mais comprida
  const cover = base ? { groups: on.flatMap(([, b], i) => (b !== "saia" && b.includes("thighL") || b !== "saia" && b.includes("thighR") ? [i] : [])), saia: base } : undefined;
  g.push(cached("corpo" + on.map(([p, b]) => b + ":" + p.length).join(), on.flatMap(([p]) => p), [], BODY, () => skinGroups(sculpt(on.flatMap(([p]) => p), BODY, 0.4, { groups: on.map(([p]) => p), ks: on.map((q) => q[3]), texFn: c.texFn, spread, tie: 0.004, cover }), on.map((q) => q[1]), 4, spread, cover && { groups: cover.groups, y: base!.c[1] - base!.len + 0.004 })));
  // o rosto inteiro no osso da cabeça: ela é maior que o osso do pescoço, e um pedaço preso nele ficava pra trás da pintura (boca e nariz no ar)
  g.push(part(c.head, ["head"], 0.0065, 0.22, 0.001));
  if (c.hair.length) g.push(part(c.hair, ["head"], 0.0075, 0.34, 0));
  if (c.hat.length) g.push(part(c.hat, ["head"], 0.011));
  const chains: Geo[] = [];
  buildHairChains(c, chains);
  g.push(...chains);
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
    if (partCache.size > 40) partCache.delete(partCache.keys().next().value!); // peça cheia pesa megas: guarda só as últimas
    partCache.set(key, g);
  }
  return g;
}

const charCache = new Map<string, Geo>();
// a arma não muda o corpo
export const charKey = (a: Appearance, eq: Equipment, lod = 1) => JSON.stringify(a) + "|" + SLOTS.filter((s) => s.id !== "weapon" && s.id !== "offhand").map((s) => eq[s.id] ?? "-").join(",") + "@" + lod;
export const madeGeometry = (key: string) => charCache.get(key);
// no Worker a malha pronta já foi embora pra página: guardar outra cópia, sem emagrecer, só enche a memória
export const esqueceCorpos = () => charCache.clear();
export const keepGeometry = (key: string, g: Geo) => void charCache.set(key, g);
export function characterGeometry(a: Appearance, eq: Equipment, lod = 1): Geo {
  const key = charKey(a, eq, lod);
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
export const CLASS_APPEARANCE: Record<MainWeapon, Appearance> = {
  // Guerreiro (montante de 2 mãos) e Paladino (espada + escudo)
  greatsword: { female: false, skin: "#e9b48e", hair: "swept", hair1: "#6b4229", hair2: "#a87446", beard: "short", shirt: "#ddd2b8", pants: "#434b5e" },
  sword: { female: false, skin: "#eab48e", hair: "medio", hair1: "#c08a42", hair2: "#f0d08a", beard: "none", shirt: "#e8e0cc", pants: "#5a5648" },
  axe: { female: false, skin: "#e2a47c", hair: "wild", hair1: "#a8431f", hair2: "#e8803a", beard: "big", shirt: "#e2a47c", pants: "#5a3a22" },
  bow: { female: true, skin: "#f4c4a0", hair: "braid", hair1: "#c8642c", hair2: "#f4a85c", beard: "none", shirt: "#d8ccb0", pants: "#4a4030" },
  staff: { female: false, skin: "#f0bf9a", hair: "calvo", hair1: "#d4d6e2", hair2: "#ffffff", beard: "long", shirt: "#d8ccb0", pants: "#2a2450" },
  // Clérigo: cabelo curto grisalho, barba aparada, cara de quem escuta
  crozier: { female: false, skin: "#8a5638", hair: "short", hair1: "#4a4246", hair2: "#8a8288", beard: "short", shirt: "#e6decb", pants: "#4a4038" },
  // Bardo: cabelo preto comprido, pele morena, cavanhaque e riso fácil
  lute: { female: false, skin: "#cf9468", hair: "medio", hair1: "#2a1c22", hair2: "#6a3f4e", beard: "cavanhaque", shirt: "#f0e2c4", pants: "#4a3048" },
  // Ladino: cabelo claro raspado do lado, pele de quem dorme de dia, olhar de quem já contou as saídas
  daggers: { female: false, skin: "#e2b08a", hair: "short", hair1: "#a89478", hair2: "#d8c8a4", beard: "none", shirt: "#4a4650", pants: "#35323a" },
};

export const CLASS_LOADOUT: Record<MainWeapon, Equipment> = {
  greatsword: { weapon: "montante-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-couro", back: "capa-carmesim" },
  sword: { weapon: "espada-templario", offhand: "escudo-templario", chest: "couraca-sagrada", shoulders: "ombreiras-sagradas", hands: "manoplas-aco", legs: "perneiras-sagradas", feet: "botas-aco", back: "capa-sagrada" },
  axe: { weapon: "machado-guerra", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" },
  bow: { weapon: "arco-longo", head: "capuz-cacador", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro", back: "capa-cacador" },
  staff: { weapon: "cajado-cristal", chest: "robe-arcano", shoulders: "gola-arcana", hands: "luvas-seda", feet: "sapatos-arcanos" },
  crozier: { weapon: "cajado-cristal", chest: "robe-arcano", hands: "luvas-seda", feet: "sapatos-arcanos" },
  lute: { chest: "gibao-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" },
  daggers: { chest: "gibao-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" },
};

// formas de UMA peça de equipamento, soltas (pros ícones da mochila)
export function buildPartPrims(id: string): Prim[] {
  const it = ITEMS[id];
  if (!it?.build) return [];
  const c = newCtx(CLASS_APPEARANCE.sword);
  if (it.open) baseBody(c); // peça aberta no peito: as correias assentam no corpo
  it.build(c);
  const right = [...c.pad, ...c.hand, ...c.arm, ...c.armTrim, ...c.leg, ...c.foot, ...c.legTrim];
  const both = it.slot === "legs" || it.slot === "feet";
  return it.slot === "chest" ? [...c.torso, ...c.trim, ...(it.open ? c.collar : [])] : it.slot === "head" ? c.hat : both ? [...right, ...right.map(mirrorPrim)] : right;
}
