import { pecaDaClasse } from "../src/game/gear-classe";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CLASS_APPEARANCE, buildPartPrims } from "../src/game/gear";

import { ITEM_TPL } from "../src/sim/data/items";
import { HEAD_TOP_Y, P, shieldGeometry, weaponPhoto } from "../src/game/rig";
import { ferramentaGeo } from "../src/game/coleta";
import { RECURSO, type OficioId } from "../src/sim/data/oficios";
import { box, carve, cone, ell, markShiny, mirrorPrim, paint, ring, sculpt, type Prim } from "../src/game/sculpt";

// Modelos pros ícones: cada item é o PRÓPRIO modelo do jogo (a espada da mochila é a mesma que
// aparece na mão); aqui também estão os objetos que só existem em ícone (pergaminho, mapa, livro…).

const GOLD = "#e8b84a", OCO = "#1c1512";
markShiny(1, GOLD);
const N = (p: Prim[], vx = 0.013) => sculpt(p, vx, 0.3);
const potion = (c: string, big: boolean) => {
  const r = big ? 0.15 : 0.12;
  return N([
    ell([0, 0, 0], [r, r, r], c, 0.02), cone([0, 0.07, 0], [0, 0.2, 0], 0.05, 0.045, "#cfd8dc", 0.02), ring([0, 0.2, 0], 0.045, 0.015, "#cfd8dc", 0.005),
    cone([0, 0.2, 0], [0, 0.26, 0], 0.035, 0.04, "#8a5a34", 0.004), paint(ell([-0.055, 0.055, 0.1], [0.024, 0.036, 0.05], "#ffffff")),
    ...(big ? [ring([0, 0.115, 0], 0.085, 0.02, GOLD, 0.003), ring([0, 0, 0], 0.152, 0.013, GOLD, 0.003)] : []),
  ]);
};
// anel de pé, virado pra frente, com a pedra em cima
const anel = (metal: string, gem: string, extra: Prim[] = [], r = 0.13, g: V = [0.055, 0.05, 0.05]) => N([ring([0, 0, 0], r, 0.03, metal, 0.004), ell([0, 0, -r - 0.008], [0.075, 0.04, 0.05], metal, 0.012), ell([0, 0, -r - 0.05], g, gem, 0.002), ...extra], 0.0085).rotateX(Math.PI / 2).rotateY(0.45);
const colar = (metal: string, gem: Prim[]) => {
  const p: Prim[] = [];
  for (let i = 0; i < 22; i++) {
    const a = -2.55 + (i / 21) * 5.1;
    p.push(ell([Math.sin(a) * 0.19, 0.06 - Math.cos(a) * -0.17, 0], [0.024, 0.024, 0.018], metal, 0.004));
  }
  return N([...p, ...gem], 0.0085);
};
const brinco = (metal: string, f: (x: number) => Prim[]) => N([-0.11, 0.11].flatMap((x) => [ell([x, 0.17, 0], [0.026, 0.026, 0.02], metal, 0.004), cone([x, 0.17, 0], [x, 0.09, 0], 0.01, 0.012, metal, 0.004), ...f(x)]), 0.0085);
const bracelete = (metal: string, trim: string, gems: string) => N([0.05, 0, -0.05].flatMap((y): Prim[] => [ring([0, y, 0], 0.16, 0.036, y ? trim : metal, 0.01, { sz: 0.8 } as Partial<Prim>)]).concat([-0.6, 0, 0.6].map((a) => ell([Math.sin(a) * 0.185, 0, Math.cos(a) * 0.155], [0.032, 0.036, 0.024], gems, 0.002))), 0.0095).rotateX(0.5);
const capa = (main: string, trim: string, pin: string) => N([cone([0, 0.17, 0], [0, -0.2, 0], 0.1, 0.2, main, 0.01, { sz: 0.42 } as Partial<Prim>), paint(ell([0, -0.27, 0], [0.4, 0.05, 0.4], trim)), ...[-0.13, -0.045, 0.045, 0.13].map((x) => cone([x * 0.4, 0.12, 0.05], [x, -0.24, 0.085], 0.02, 0.035, main, 0.02)), ring([0, 0.18, 0], 0.09, 0.034, trim, 0.008, { sz: 0.7 } as Partial<Prim>), ell([0, 0.16, 0.085], [0.03, 0.03, 0.018], pin, 0.002)], 0.0095);
// rolo de pergaminho deitado, com lacre de cera
const rolo = (paper: string, wax: string) => N([box([0, 0.0, 0], [0.17, 0.15, 0.012], paper, 0.01, [-0.1, 0, 0], 0.004), cone([-0.2, 0.17, 0.02], [0.2, 0.17, 0.02], 0.045, 0.045, mixHex(paper), 0.004), cone([-0.2, -0.17, 0.03], [0.2, -0.17, 0.03], 0.045, 0.045, mixHex(paper), 0.004), ...[-0.215, 0.215].flatMap((x) => [0.17, -0.17].map((y) => ell([x, y, 0.025], [0.026, 0.034, 0.034], wax, 0.004)))], 0.0095);
const mixHex = (h: string) => "#" + new THREE.Color(h).multiplyScalar(0.82).getHexString();
type V = [number, number, number];
const OURO = "#e8b84a", PRATA = "#c8d2de", FERRO = "#7a8494";
// brilho do risco de cada runa: quanto mais rara, mais quente
export const RISCO: Record<string, string> = { facil: "#b8f08a", media: "#8ad4ff", dificil: "#d8a0ff", muito: "#ffb85a", rarissima: "#ff7a6a" };

const MISC: Record<string, () => THREE.BufferGeometry> = {
  "anel-critico": () => anel(OURO, "#e0202c", [cone([-0.05, 0, -0.15], [-0.1, 0, -0.23], 0.018, 0.003, OURO, 0.004), cone([0.05, 0, -0.15], [0.1, 0, -0.23], 0.018, 0.003, OURO, 0.004)]),
  "anel-mira": () => anel(PRATA, "#ffd23a", [ring([0, 0, -0.185], 0.065, 0.012, PRATA, 0.002)], 0.13, [0.045, 0.04, 0.045]),
  "anel-combatente": () => anel(FERRO, "#ff8a2a", [box([0, 0, -0.17], [0.07, 0.035, 0.03], FERRO, 0.01, [0, 0, 0], 0.004)]),
  "anel-arcano": () => anel("#8a7ab8", "#b05aff", [ell([-0.075, 0, -0.13], [0.022, 0.022, 0.022], "#5ae0ff", 0.002), ell([0.075, 0, -0.13], [0.022, 0.022, 0.022], "#5ae0ff", 0.002)], 0.13, [0.048, 0.045, 0.07]),
  "anel-muralha": () => anel("#a87a4a", "#4a78b8", [box([0, 0, -0.18], [0.075, 0.03, 0.055], "#8a929e", 0.012, [0, 0, 0], 0.004)], 0.13, [0.035, 0.05, 0.035]),
  "colar-vida": () => colar(OURO, [ell([-0.035, -0.13, 0.01], [0.05, 0.05, 0.036], "#d8242c", 0.02), ell([0.035, -0.13, 0.01], [0.05, 0.05, 0.036], "#d8242c", 0.02), cone([0, -0.14, 0.01], [0, -0.23, 0.01], 0.062, 0.008, "#c01c26", 0.02)]),
  "colar-fonte": () => colar(PRATA, [ell([0, -0.17, 0.01], [0.055, 0.055, 0.04], "#2f78e8", 0.01), cone([0, -0.14, 0.01], [0, -0.06, 0.01], 0.044, 0.006, "#2f78e8", 0.02)]),
  "brinco-sabio": () => brinco(PRATA, (x) => [ell([x, 0.03, 0], [0.05, 0.075, 0.036], "#3a8af0", 0.004), ell([x, -0.075, 0], [0.026, 0.034, 0.022], "#9ad0ff", 0.004)]),
  "brinco-raposa": () => brinco(OURO, (x) => [cone([x, 0.07, 0], [x, -0.09, 0], 0.062, 0.008, "#e8702a", 0.006), paint(ell([x, -0.075, 0], [0.05, 0.04, 0.06], "#fff0dc")), cone([x - 0.03, 0.07, 0], [x - 0.052, 0.14, 0], 0.024, 0.004, "#e8702a", 0.006), cone([x + 0.03, 0.07, 0], [x + 0.052, 0.14, 0], 0.024, 0.004, "#e8702a", 0.006)]),
  "bracelete-furia": () => bracelete("#8a2a24", OURO, "#ff4a2a"),
  "bracelete-pedra": () => bracelete("#8a8a86", "#5e605e", "#c8d0d8"),
  "capa-guardiao": () => capa("#2f4f92", "#d8dfe8", "#d8dfe8"),
  "capa-andarilho": () => capa("#5a6a34", "#a87a3a", "#c8955c"),
  "capa-arcanista": () => capa("#4a2a78", "#e0b84a", "#5ae0ff"),
  "essencia-baixo": () => N([ell([0, 0, 0], [0.13, 0.17, 0.07], "#4a5a86", 0.02), box([0, 0, 0.066], [0.013, 0.1, 0.014], "#9ae8ff", 0.004, [0, 0, 0], 0.002), box([0.035, 0.045, 0.062], [0.012, 0.05, 0.014], "#9ae8ff", 0.004, [0, 0, -0.8], 0.002), box([-0.035, -0.02, 0.062], [0.012, 0.05, 0.014], "#9ae8ff", 0.004, [0, 0, -0.8], 0.002)], 0.0085).rotateY(0.3),
  "essencia-pura-baixo": () => N([cone([0, 0, 0], [0, 0.22, 0], 0.095, 0.004, "#ffe9a0", 0.004), cone([0, 0, 0], [0, -0.22, 0], 0.095, 0.004, "#ffd05a", 0.004), ...[0, 1, 2, 3, 4].map((i) => ell([Math.cos(i * 1.257) * 0.17, Math.sin(i * 1.257) * 0.17, 0.03], [0.022, 0.022, 0.022], "#fff6d0", 0.002)), ring([0, 0, 0], 0.12, 0.014, OURO, 0.003)], 0.0085).rotateX(0.25),
  "cinzel-baixo": () => N([cone([0, 0.24, 0], [0, 0.06, 0], 0.042, 0.034, "#8a5a34", 0.01), ell([0, 0.25, 0], [0.056, 0.026, 0.056], "#c8955c", 0.006), ring([0, 0.05, 0], 0.036, 0.014, OURO, 0.003), box([0, -0.06, 0], [0.026, 0.1, 0.022], "#aeb9c6", 0.006, [0, 0, 0], 0.003), cone([0, -0.15, 0], [0, -0.25, 0], 0.04, 0.03, "#e0e8f0", 0.01, { sz: 0.35 } as Partial<Prim>)], 0.0085).rotateZ(-0.7),
  "solvente-baixo": () => potion("#5ad86a", false),
  "bencao-baixo": () => rolo("#fff8e8", OURO),
  "precisao-baixo": () => rolo("#e0ecf8", "#3a78d8"),
  "pocao-vida-p": () => potion("#c8202c", false),
  "pocao-vida-m": () => potion("#e02434", true),
  "pocao-mana-p": () => potion("#2a50d0", false),
  "pocao-mana-m": () => potion("#3a68f0", true),
  "pedra-refino-baixo": () => N([box([0, 0, 0], [0.1, 0.13, 0.08], "#6f86b8", 0.02, [0.3, 0.5, 0.2], 0.01), box([0.07, -0.05, 0.05], [0.06, 0.09, 0.05], "#93abda", 0.015, [0.1, 0.9, -0.4], 0.01), box([-0.08, -0.06, 0.03], [0.05, 0.07, 0.05], "#5a6f9c", 0.015, [0.4, 0.2, 0.5], 0.01)]),
  ouro: () => {
    const p: Prim[] = [];
    for (const [x, y, z] of [[0, 0, 0], [0.13, 0.01, 0.05], [-0.12, 0, 0.06], [0.03, 0.05, 0.1], [0, 0.09, 0], [-0.05, -0.03, 0.17], [0.12, -0.03, 0.18]]) p.push(ell([x, y, z], [0.075, 0.022, 0.075], GOLD, 0.004), carve(ell([x, y + 0.03, z], [0.05, 0.018, 0.05], GOLD), 0.004));
    return N(p, 0.009).rotateX(0.7);
  },
  // ---------- botões do menu e atributos
  missoes: () =>
    N([
      box([0, 0, 0], [0.15, 0.19, 0.012], "#ecd6a2", 0.01, [-0.12, 0, 0], 0.004), cone([-0.19, 0.2, 0.02], [0.19, 0.2, 0.02], 0.045, 0.045, "#dcc188", 0.004), cone([-0.19, -0.2, 0.03], [0.19, -0.2, 0.03], 0.045, 0.045, "#dcc188", 0.004),
      ...[-0.215, 0.215].flatMap((x) => [0.2, -0.2].map((y) => ell([x, y, 0.025], [0.032, 0.036, 0.036], "#7a4a24", 0.004))),
      ...[0.11, 0.05, -0.01].map((y, i) => paint(box([i === 2 ? -0.03 : 0, y, 0.02], [i === 2 ? 0.07 : 0.1, 0.0085, 0.05], "#6a4a2a", 0.002))),
      ell([0.075, -0.11, 0.03], [0.05, 0.05, 0.022], "#b0281e", 0.004), carve(ring([0.075, -0.11, 0.052], 0.027, 0.006, "#8a1a14"), 0.003),
    ]),
  // estandarte com a argola de dois: gente junta
  social: () =>
    N([
      cone([-0.19, -0.27, 0], [-0.19, 0.27, 0], 0.014, 0.014, "#7a4a24", 0.004), ell([-0.19, 0.285, 0], [0.026, 0.03, 0.026], GOLD, 0.004), cone([-0.2, 0.215, 0.012], [0.2, 0.215, 0.012], 0.012, 0.012, "#7a4a24", 0.004), ell([0.205, 0.215, 0.012], [0.02, 0.02, 0.02], GOLD, 0.003),
      box([0.01, 0.06, 0.014], [0.155, 0.15, 0.012], "#a8302a", 0.012, [0, 0, 0], 0.006), ...[-0.09, 0.01, 0.11].map((x) => cone([x, -0.08, 0.014], [x, -0.2, 0.014], 0.052, 0.004, "#a8302a", 0.02)),
      ...[-0.045, 0.065].map((x) => ring([x, 0.07, 0.034], 0.058, 0.014, GOLD, 0.003, { rot: [Math.PI / 2, 0, 0] } as Partial<Prim>)),
    ]),
  mapa: () => {
    const p: Prim[] = [], C = ["#e8cf98", "#d8bb80", "#ecd6a2"];
    for (let i = 0; i < 3; i++) p.push(box([(i - 1) * 0.145, 0, i === 1 ? 0.03 : 0], [0.078, 0.19, 0.01], C[i], 0.004, [0, i % 2 ? -0.32 : 0.32, 0], 0.003));
    for (const [x, y, r, c] of [[-0.15, 0.09, 0.05, "#7a9a4a"], [-0.12, -0.08, 0.06, "#7a9a4a"], [0.12, 0.1, 0.055, "#7a9a4a"], [0.02, 0.0, 0.03, "#5a86a8"], [0.05, -0.06, 0.035, "#5a86a8"], [-0.03, 0.06, 0.03, "#5a86a8"]] as [number, number, number, string][]) p.push(paint(ell([x, y, 0.02], [r, r * 0.8, 0.12], c)));
    for (const a of [0.78, -0.78]) p.push(box([0.14, -0.08, 0.045], [0.052, 0.013, 0.012], "#c0281c", 0.004, [0, 0.3, a], 0.002));
    return N(p, 0.0085);
  },
  opcoes: () => {
    const p: Prim[] = [ring([0, 0, 0], 0.125, 0.045, "#9aa0a6", 0.01), ring([0, 0, 0.02], 0.062, 0.018, GOLD, 0.006)];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      p.push(box([Math.cos(a) * 0.185, 0, Math.sin(a) * 0.185], [0.038, 0.034, 0.036], "#9aa0a6", 0.012, [0, -a, 0], 0.012));
    }
    return N(p, 0.0095).rotateX(Math.PI / 2);
  },
  conversa: () => {
    const p: Prim[] = [cone([-0.17, -0.2, 0], [0.13, 0.17, 0], 0.009, 0.013, "#f4ecd8", 0.004), cone([-0.2, -0.236, 0], [-0.165, -0.194, 0], 0.003, 0.014, "#2a2420", 0.002)];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = -0.07 + t * 0.2, y = -0.077 + t * 0.247, w = 0.052 * Math.sin(Math.PI * (0.22 + t * 0.7)) + 0.016;
      p.push(ell([x - w * 0.55, y + w * 0.62, 0], [w * 1.15, 0.026, 0.012], i % 2 ? "#e9e2d2" : "#c94a38", 0.012, { rot: [0, 0, -0.35] } as Partial<Prim>), ell([x + w * 0.75, y - w * 0.35, 0], [w * 1.0, 0.026, 0.012], i % 2 ? "#d9cfba" : "#a8362a", 0.012, { rot: [0, 0, 1.75] } as Partial<Prim>));
    }
    return N(p, 0.0085);
  },
  vit: () => N([ell([-0.075, 0.06, 0], [0.105, 0.105, 0.075], "#d02a28", 0.03), ell([0.075, 0.06, 0], [0.105, 0.105, 0.075], "#d02a28", 0.03), cone([0, 0.02, 0], [0, -0.17, 0], 0.13, 0.012, "#c02222", 0.05), paint(ell([-0.1, 0.1, 0.07], [0.03, 0.042, 0.05], "#ffc8b8"))], 0.0095),
  int: () => {
    const p: Prim[] = [box([0, -0.03, -0.02], [0.24, 0.16, 0.022], "#7a2a22", 0.02, [0, 0, 0], 0.004)];
    for (const s of [-1, 1]) p.push(box([s * 0.11, -0.02, 0.012], [0.108, 0.145, 0.022], "#efe2be", 0.02, [0, -s * 0.24, 0], 0.004), ...[0.07, 0.03, -0.01, -0.05].map((y) => paint(box([s * 0.115, y, 0.03], [0.07, 0.006, 0.06], "#8a7048", 0.002))));
    p.push(box([0.03, -0.14, 0.03], [0.016, 0.08, 0.012], "#3a6ab8", 0.004, [0, 0, 0], 0.003));
    return N(p, 0.009).rotateX(-0.25);
  },
  mochila: () =>
    N([
      box([0, 0, 0], [0.17, 0.18, 0.1], "#7a4c2c", 0.07, [0, 0, 0], 0.02), box([0, 0.09, 0.04], [0.178, 0.1, 0.09], "#5e3820", 0.05, [0, 0, 0], 0.004), box([0, -0.07, 0.1], [0.1, 0.06, 0.05], "#6a4226", 0.03, [0, 0, 0], 0.004),
      box([0.08, 0.02, 0.135], [0.018, 0.05, 0.012], "#c9a25a", 0.006), box([-0.08, 0.02, 0.135], [0.018, 0.05, 0.012], "#c9a25a", 0.006), ring([0, 0.2, 0], 0.05, 0.014, "#5e3820", 0.004),
    ]),
};

// ------------------------------------------------------------------ recursos dos ofícios: [baixo, médio] mudam de cor, e no médio o ícone leva a marca II
const pedras = (cor: string, claro: string, l: [number, number, number, number][]) => l.flatMap(([x, y, z, s], i): Prim[] => [box([x, y, z], [s, s * 0.82, s * 0.9], i % 2 ? claro : cor, s * 0.35, [0.3 + i, 0.6 * i, 0.2 - i * 0.4], 0.01)]);
const folhaP = (x: number, y: number, a: number, L: number, cor: string, nervo: string): Prim[] => [ell([x + Math.sin(a) * L, y + Math.cos(a) * L, 0.01], [L * 0.42, L, 0.02], cor, 0.008, { rot: [0, 0, -a] } as Partial<Prim>), paint(cone([x, y, 0.02], [x + Math.sin(a) * L * 1.8, y + Math.cos(a) * L * 1.8, 0.02], 0.009, 0.004, nervo, 0.002))];
const RECURSO_M: Record<string, (m: boolean) => THREE.BufferGeometry> = {
  minerio: (m) => N([...pedras("#6f675f", "#8a8076", [[-0.05, 0, 0, 0.12], [0.1, -0.05, 0.03, 0.09], [0.02, 0.1, -0.02, 0.08]]), ...([[-0.08, 0.03, 0.1], [0.0, -0.05, 0.11], [0.11, -0.02, 0.11], [0.04, 0.12, 0.05], [-0.13, -0.05, 0.07]] as V[]).map((c, i) => box(c, [0.036, 0.028, 0.03], i % 2 ? (m ? "#f4faff" : "#e8955a") : m ? "#b6c4d6" : "#c0602e", 0.008, [i, i * 2, 0.4], 0.004))]),
  lisa: (m) => N([ell([0, 0, 0], [0.2, 0.15, 0.09], m ? "#7f98bc" : "#a8a49a", 0.01), paint(ell([-0.05, 0.05, 0.1], [0.1, 0.035, 0.06], m ? "#c2d4ec" : "#dcd8cc", 0.02))]),
  cristal: (m) => N(([[0, 0.2, 0, 0.055], [0.1, 0.12, 0.35, 0.04], [-0.1, 0.13, -0.4, 0.042], [0.05, 0.08, 0.9, 0.03]] as [number, number, number, number][]).flatMap(([x, h, a, r], i): Prim[] => { const c = m ? ["#8ad4f4", "#c8f0ff"] : ["#a89ab8", "#d4c8e0"]; return [cone([x * 0.5, -0.13, 0.01 * i], [x * 0.5 + Math.sin(a) * h, -0.13 + Math.cos(a) * h * 1.25, 0.01 * i], r, r * 0.9, c[i % 2], 0.004), cone([x * 0.5 + Math.sin(a) * h, -0.13 + Math.cos(a) * h * 1.25, 0.01 * i], [x * 0.5 + Math.sin(a) * (h + 0.07), -0.13 + Math.cos(a) * (h * 1.25 + 0.08), 0.01 * i], r * 0.9, 0.004, c[1], 0.004)]; }).concat(pedras("#6f675f", "#857b70", [[-0.06, -0.16, 0, 0.06], [0.07, -0.17, 0.02, 0.055]]))),
  "cristal-raro": (m) => N([cone([0, 0, 0], [0, 0.21, 0], 0.13, 0.004, m ? "#f4faff" : "#ff8ac8", 0.004), cone([0, 0, 0], [0, -0.21, 0], 0.13, 0.004, m ? "#9ab4d8" : "#e04a98", 0.004), ring([0, 0, 0], 0.132, 0.012, m ? "#ffffff" : "#ffd0ea", 0.003), ...(m ? [ell([0, 0.02, 0.11], [0.06, 0.04, 0.03], "#3a6ae0", 0.004), ell([0, 0.02, 0.138], [0.022, 0.022, 0.014], "#0c1430", 0.002)] : [])]),
  lenha: (m) => N(([[-0.085, -0.07], [0.085, -0.07], [0, 0.07]] as [number, number][]).flatMap(([x, y]): Prim[] => { const c = m ? ["#54402e", "#d8a868"] : ["#7a5638", "#ecc890"]; return [cone([x, y, -0.16], [x, y, 0.1], 0.084, 0.084, c[0], 0.004), cone([x, y, 0.1], [x, y, 0.112], 0.068, 0.068, c[1], 0.002), paint(ring([x, y, 0.112], 0.035, 0.007, c[0]))]; })).rotateY(0.55).rotateX(0.15),
  madeira: (m) => N([0, 1, 2].flatMap((i): Prim[] => [box([0.02 * i - 0.02, -0.1 + i * 0.075, 0.02 * i], [0.2, 0.03, 0.075], (m ? ["#8a5a34", "#9c6a40", "#ae7a4c"] : ["#c8945a", "#d8a86c", "#e8bc80"])[i], 0.006, [0, 0.12 * i, 0], 0.003), paint(box([0.02 * i, -0.1 + i * 0.075, 0.1 + 0.02 * i], [0.13, 0.004, 0.03], m ? "#5a3820" : "#a8743e", 0.002))])).rotateY(0.35).rotateX(0.35),
  seiva: (m) => N([ell([0, -0.05, 0], [0.12, 0.13, 0.1], m ? "#c85a1a" : "#f0a42a", 0.03), cone([0, 0.0, 0], [0, 0.21, 0], 0.1, 0.004, m ? "#d86a24" : "#f8b83e", 0.05), paint(ell([-0.045, 0, 0.1], [0.026, 0.05, 0.05], "#fff4c8"))]),
  cerne: (m) => N([ell([0, 0, 0], [0.18, 0.075, 0.18], m ? "#3a2c24" : "#7a4a30", 0.006), ell([0, 0.05, 0], [0.15, 0.036, 0.15], m ? "#4a3a6a" : "#d8402f", 0.002), paint(ring([0, 0.085, 0], 0.1, 0.011, m ? "#b08af0" : "#ff9a72", 0.002)), paint(ring([0, 0.088, 0], 0.062, 0.009, m ? "#b08af0" : "#ff9a72", 0.002)), paint(ell([0, 0.09, 0], [0.028, 0.03, 0.028], m ? "#e0ccff" : "#ffd8a8"))]).rotateX(1.35).rotateY(0.3),
  // feitos no balcão: barras em pilha, hastes amarradas, couro enrolado e peça de pano
  lingote: (m) => { const a = m ? "#c4d0de" : "#8d8a88", b = m ? "#f2f7fc" : "#bcb8b4"; return N([[-0.075, -0.06, 0], [0.085, -0.06, 0.02], [0.005, 0.045, 0.01]].flatMap((c, i) => [box(c as V, [0.066, 0.042, 0.17], a, 0.016, [0, 0.12 * (i - 1), 0], 0.002), paint(box([c[0], c[1] + 0.045, c[2]], [0.05, 0.016, 0.15], b, 0.004, [0, 0.12 * (i - 1), 0]))])).rotateY(0.75).rotateX(0.5); },
  haste: (m) => { const a = m ? "#6b4a30" : "#c99a62", b = m ? "#8d6844" : "#e2bd88"; return N([...[[-0.055, 0.0], [0.055, 0.005], [0.0, 0.05], [0.0, -0.045]].flatMap(([x, y], i) => [cone([x, -0.24 + i * 0.012, y], [x, 0.24 - i * 0.014, y], 0.032, 0.03, i % 2 ? a : b, 0.002), ell([x, 0.245 - i * 0.014, y], [0.028, 0.008, 0.028], m ? "#d8b48a" : "#f4dfb8", 0.001)]), ...[-0.12, 0.12].flatMap((y) => [-0.012, 0.012].map((d) => ring([0, y + d, 0], 0.078, 0.014, m ? "#b8412e" : "#efe3c4", 0.002, { sz: 0.95 })))]).rotateZ(-0.7).rotateX(0.2); },
  curtido: (m) => { const a = m ? "#6a3e26" : "#a8683a", b = m ? "#8a5636" : "#c98a54"; return N([cone([-0.2, 0, 0], [0.2, 0, 0], 0.092, 0.092, a, 0.006), ell([0.2, 0, 0], [0.012, 0.082, 0.082], b, 0.002), paint(ring([0.212, 0, 0], 0.05, 0.008, a, 0.001, {})), box([0, -0.085, 0.09], [0.2, 0.012, 0.085], b, 0.006, [0.12, 0, 0], 0.01), ...[-0.1, 0.1].map((x) => cone([x - 0.014, 0, 0], [x + 0.014, 0, 0], 0.1, 0.1, m ? "#d8b060" : "#5a3a24", 0.002))]).rotateY(-0.5).rotateX(0.3); },
  tecido: (m) => { const a = m ? "#3f6f8c" : "#e6d8b8", b = m ? "#6ea2c0" : "#c9b68e"; return N([box([0, 0, 0], [0.2, 0.05, 0.12], a, 0.04, [0, 0, 0], 0.004), ...[-0.02, 0.012].map((y) => paint(ell([0, y, 0], [0.3, 0.005, 0.3], b))), box([0, 0.052, 0.02], [0.196, 0.012, 0.1], a, 0.01, [0.05, 0, 0], 0.004), cone([-0.19, -0.04, 0.13], [0.19, -0.05, 0.13], 0.018, 0.018, a, 0.02), box([0.02, 0.0, 0], [0.026, 0.07, 0.13], m ? "#e2c070" : "#c25a34", 0.012, [0, 0, 0], 0.002)]).rotateY(-0.55).rotateX(0.5); },
  carvao: (m) => N(pedras(m ? "#2c303c" : "#2a2624", m ? "#4a5266" : "#453e3a", [[-0.08, -0.05, 0, 0.09], [0.09, -0.06, 0.02, 0.085], [0.0, 0.07, 0, 0.09], [0.02, -0.08, 0.1, 0.06]])),
  folha: (m) => N([...[-0.75, -0.25, 0.25, 0.75].flatMap((a, i) => folhaP(0, -0.13, a, 0.125 + (i % 3 ? 0.02 : 0), m ? ["#1f6a60", "#3a8a78"][i % 2] : ["#5a9a3c", "#7ab84e"][i % 2], m ? "#9ae0c8" : "#d0ee90")), ring([0, -0.13, 0.015], 0.03, 0.014, "#c8955c", 0.004)]),
  raiz: (m) => N([ell([0, 0.05, 0], [0.085, 0.1, 0.075], m ? "#7a4a5a" : "#d8a860", 0.03), cone([0, 0.02, 0], [0.03, -0.22, 0], 0.07, 0.008, m ? "#6a3e4e" : "#c89650", 0.04), cone([-0.03, 0, 0], [-0.12, -0.16, 0.02], 0.035, 0.005, m ? "#6a3e4e" : "#c89650", 0.03), cone([0.04, 0.02, 0], [0.13, -0.11, 0.02], 0.03, 0.005, m ? "#6a3e4e" : "#c89650", 0.03), ...folhaP(0, 0.12, -0.45, 0.06, m ? "#2a7a6a" : "#6aa844", "#cfe88a"), ...folhaP(0, 0.12, 0.4, 0.065, m ? "#2a7a6a" : "#6aa844", "#cfe88a")]),
  flor: (m) => N(m ? [cone([0.02, -0.22, 0], [0, 0.12, 0], 0.012, 0.012, "#1f5a58", 0.004), ell([0, 0.02, 0.01], [0.09, 0.12, 0.08], "#f0982a", 0.01), ell([0, -0.03, 0.05], [0.05, 0.06, 0.055], "#ffe49a", 0.02), cone([0, 0.1, 0.01], [0, 0.17, 0.01], 0.075, 0.02, "#3a8a78", 0.01), ...folhaP(0.02, -0.18, 0.9, 0.06, "#3a8a78", "#9ae0c8"), ...folhaP(0.02, -0.18, -0.9, 0.06, "#1f6a60", "#9ae0c8")] : [cone([0.02, -0.22, -0.02], [0, 0.04, -0.02], 0.012, 0.012, "#4f8a3c", 0.004), ...[0, 1, 2, 3, 4].flatMap((i): Prim[] => [ell([Math.sin(i * 1.257) * 0.09, 0.05 + Math.cos(i * 1.257) * 0.09, 0], [0.066, 0.066, 0.022], i % 2 ? "#c890e0" : "#d8a4ec", 0.006)]), ell([0, 0.05, 0.02], [0.036, 0.036, 0.026], "#ffe07a", 0.004), ...folhaP(0.015, -0.18, 0.9, 0.055, "#6aa844", "#cfe88a")]),
  "flor-rara": (m) => N([...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Prim => ell([Math.sin(i * 0.785) * 0.11, Math.cos(i * 0.785) * 0.11, i % 2 ? 0.015 : -0.01], [0.048, 0.1, 0.02], m ? (i % 2 ? "#4a9aff" : "#8ac4ff") : i % 2 ? "#ffffff" : "#ece4ff", 0.006, { rot: [0, 0, -i * 0.785] } as Partial<Prim>)), ell([0, 0, 0.03], [0.05, 0.05, 0.035], m ? "#fff0a8" : "#ffd23a", 0.004), ...folhaP(0, -0.12, 2.4, 0.06, "#4f9a50", "#cfe88a"), ...folhaP(0, -0.12, -2.4, 0.06, "#4f9a50", "#cfe88a")]),
  couro: (m) => N([box([0, 0, 0], [0.15, 0.17, 0.012], m ? "#7a5636" : "#b88452", 0.05, [0, 0, 0.06], 0.02), ...([[-0.16, 0.15, -0.8], [0.16, 0.15, 0.8], [-0.17, -0.16, 0.8], [0.16, -0.17, -0.8]] as V[]).map(([x, y, a]) => ell([x, y, 0], [0.05, 0.075, 0.014], m ? "#7a5636" : "#b88452", 0.05, { rot: [0, 0, a] } as Partial<Prim>)), ell([0, 0.2, 0], [0.05, 0.05, 0.014], m ? "#7a5636" : "#b88452", 0.04), paint(ell([0.01, -0.01, 0.02], [0.1, 0.13, 0.03], m ? "#a07a54" : "#dcb080", 0.03))]),
  garra: (m) => N([0, 1, 2].flatMap((i): Prim[] => { const x = (i - 1) * 0.12, c = m ? "#3a3440" : "#e8dcc0"; return [ell([x, 0.12, 0], [0.05, 0.05, 0.045], m ? "#6a4a34" : "#8a6242", 0.01), cone([x, 0.1, 0], [x + 0.02, -0.03, 0.03], 0.042, 0.03, c, 0.012), cone([x + 0.02, -0.03, 0.03], [x - 0.02, -0.17, 0], 0.03, 0.004, c, 0.012)]; })),
  tendao: (m) => N([ring([0, 0, 0], 0.13, 0.022, m ? "#c89a7a" : "#ecd8b8", 0.004), ring([0, 0.035, 0], 0.12, 0.02, m ? "#b0806a" : "#dcc4a0", 0.004), ring([0, -0.035, 0], 0.125, 0.02, m ? "#b0806a" : "#dcc4a0", 0.004), box([0.13, 0, 0], [0.03, 0.065, 0.03], "#8a5a38", 0.012, [0, 0, 0], 0.004), cone([-0.05, 0.02, 0.12], [-0.16, 0.0, 0.2], 0.018, 0.008, m ? "#c89a7a" : "#ecd8b8", 0.006)]).rotateX(1.05),
  "tendao-raro": (m) => N([ring([0, 0, 0], 0.13, 0.024, m ? "#3a2c48" : "#e8f0f8", 0.004), ring([0, 0.038, 0], 0.12, 0.022, m ? "#5a4474" : "#b8cce0", 0.004), ring([0, -0.038, 0], 0.125, 0.022, m ? "#5a4474" : "#b8cce0", 0.004), box([0.13, 0, 0], [0.034, 0.07, 0.034], OURO, 0.012, [0, 0, 0], 0.004), ell([0, 0, 0], [0.05, 0.03, 0.05], m ? "#c08aff" : "#8ae0ff", 0.004), cone([-0.05, 0.02, 0.12], [-0.16, 0.0, 0.2], 0.02, 0.008, m ? "#3a2c48" : "#e8f0f8", 0.006)]).rotateX(1.05),
  peixe: (m) => peixe(m ? "#c87a1a" : "#7f9fae", m ? "#ffd870" : "#e4f0f2"),
  oleo: (m) => N([ell([0, -0.06, 0], [0.13, 0.13, 0.11], m ? "#a8681a" : "#e8c050", 0.02), cone([0, 0.05, 0], [0, 0.17, 0], 0.05, 0.05, m ? "#a8681a" : "#e8c050", 0.02), cone([0, 0.16, 0], [0, 0.22, 0], 0.042, 0.05, "#8a5a34", 0.004), ring([0, 0.13, 0], 0.052, 0.012, "#c8b088", 0.003), paint(ell([-0.05, 0, 0.1], [0.026, 0.06, 0.05], "#fff8d0"))]),
  concha: (m) => N([-2, -1, 0, 1, 2].flatMap((i): Prim[] => [cone([0, -0.15, 0], [Math.sin(i * 0.36) * 0.27, -0.15 + Math.cos(i * 0.36) * 0.28, 0], 0.018, 0.062, (m ? ["#4a7ac8", "#7ab0f0"] : ["#d8a890", "#f4dcc8"])[Math.abs(i) % 2], 0.008)]).concat([box([0, -0.16, 0], [0.06, 0.03, 0.025], m ? "#3a5a9a" : "#b8846a", 0.012, [0, 0, 0], 0.01)])),
  perola: (m) => N([ell([0, -0.06, -0.02], [0.2, 0.1, 0.14], m ? "#3a4a5a" : "#b8a08a", 0.01), carve(ell([0, 0.0, 0.02], [0.165, 0.085, 0.12], m ? "#5a7a98" : "#f0dcd0", 0.006), 0.006), ell([0, 0.03, 0.03], [0.08, 0.08, 0.08], m ? "#3a3448" : "#fdf4f0", 0.003), paint(ell([-0.03, 0.065, 0.1], [0.02, 0.02, 0.03], m ? "#c0a8ff" : "#ffffff"))]),
  tinta: (m) => N([ell([0, -0.07, 0], [0.14, 0.1, 0.12], "#cfd8dc", 0.02), paint(ell([0, -0.1, 0], [0.2, 0.08, 0.2], m ? "#2a1a4a" : "#1f5aa8")), cone([0, 0.0, 0], [0, 0.07, 0], 0.055, 0.05, "#cfd8dc", 0.02), ring([0, 0.07, 0], 0.052, 0.016, OURO, 0.003), cone([0.01, 0.02, 0.01], [0.12, 0.26, 0.01], 0.008, 0.01, "#f4ecd8", 0.004), ...[0, 1, 2, 3].map((i) => ell([0.075 + i * 0.022, 0.15 + i * 0.045, 0.01], [0.05 - i * 0.006, 0.035, 0.01], i % 2 ? "#f4ecd8" : m ? "#8a5ac8" : "#7ab0e8", 0.008, { rot: [0, 0, 1.1] } as Partial<Prim>))]),
};
const peixe = (a: string, b: string, x = 0, y = 0, z = 0, k = 1): THREE.BufferGeometry => N(peixeP(a, b, x, y, z, k));
function peixeP(a: string, b: string, x = 0, y = 0, z = 0, k = 1): Prim[] {
  return [ell([x + 0.03 * k, y, z], [0.18 * k, 0.09 * k, 0.05 * k], a, 0.02), paint(ell([x + 0.04 * k, y - 0.06 * k, z + 0.03], [0.17 * k, 0.05 * k, 0.08], b)), cone([x - 0.12 * k, y, z], [x - 0.23 * k, y + 0.085 * k, z], 0.03 * k, 0.03 * k, a, 0.02, { sz: 0.4 } as Partial<Prim>), cone([x - 0.12 * k, y, z], [x - 0.23 * k, y - 0.085 * k, z], 0.03 * k, 0.03 * k, a, 0.02, { sz: 0.4 } as Partial<Prim>), cone([x - 0.02 * k, y + 0.07 * k, z], [x + 0.05 * k, y + 0.13 * k, z], 0.035 * k, 0.01 * k, a, 0.02, { sz: 0.4 } as Partial<Prim>), paint(ell([x + 0.15 * k, y + 0.018 * k, z + 0.05 * k], [0.018 * k, 0.018 * k, 0.03], "#181410"))];
}
// pratos da Zilda: tigela de caldo, peixe na tábua, ensopado na panela
const PRATO: Record<string, (m: boolean) => THREE.BufferGeometry> = {
  caldo: (m) => N([ell([0, -0.06, 0], [0.2, 0.12, 0.2], m ? "#5a7aa8" : "#9a6a44", 0.01), carve(box([0, 0.1, 0], [0.3, 0.1, 0.3], "#ffffff"), 0.004), paint(ell([0, 0, 0], [0.165, 0.07, 0.165], m ? "#f0b040" : "#f0d890")), ...[[-0.06, 0.05], [0.07, 0.03], [0, -0.07]].map(([x, z]) => paint(ell([x, 0.012, z], [0.04, 0.05, 0.034], m ? "#fff0c0" : "#fffaf0"))), ...[[0.03, 0.1], [-0.1, -0.03]].map(([x, z]) => paint(ell([x, 0.016, z], [0.026, 0.05, 0.015], "#4f9a3c")))]).rotateX(0.75),
  brasa: (m) => N([box([0, -0.05, 0], [0.24, 0.02, 0.13], "#8a5c38", 0.02, [0, 0, 0], 0.004), ...peixeP(m ? "#c8781c" : "#a86a34", m ? "#ffc860" : "#e8b878", 0, 0, 0.0, 1).map((p) => p), ...[-0.06, 0, 0.06].map((x) => paint(box([x + 0.03, 0.01, 0.05], [0.008, 0.06, 0.05], "#4a2814", 0.002, [0, 0, 0.4]))), ell([0.17, -0.055, 0.08], [0.045, 0.02, 0.045], "#f4e04a", 0.004)]).rotateX(0.35),
  ensopado: (m) => N([ell([0, -0.05, 0], [0.19, 0.14, 0.19], m ? "#8a4a2a" : "#4a4650", 0.01), carve(box([0, 0.13, 0], [0.3, 0.1, 0.3], "#ffffff"), 0.004), ring([0, 0.03, 0], 0.17, 0.022, m ? "#b06a3a" : "#6a6672", 0.004), paint(ell([0, 0.03, 0], [0.145, 0.05, 0.145], m ? "#e0622a" : "#c8843c")), ...[[-0.06, 0.05, "#fff0d8"], [0.07, 0.02, "#e8a040"], [0, -0.06, "#fff0d8"], [0.01, 0.09, "#6aa844"], [-0.08, -0.05, "#e8a040"]].map(([x, z, c]) => paint(ell([x as number, 0.04, z as number], [0.036, 0.05, 0.032], c as string))), box([-0.22, 0, 0], [0.03, 0.018, 0.04], "#3a3640", 0.01, [0, 0, 0], 0.004), box([0.22, 0, 0], [0.03, 0.018, 0.04], "#3a3640", 0.01, [0, 0, 0], 0.004)]).rotateX(0.6),
};
// óleo de têmpera: garrafa baixa com lacre de metal
const tempera = (m: boolean) => N([box([0, -0.05, 0], [0.13, 0.12, 0.1], m ? "#2f6a5a" : "#7a8a2a", 0.05, [0, 0, 0], 0.01), cone([0, 0.06, 0], [0, 0.17, 0], 0.05, 0.042, m ? "#2f6a5a" : "#7a8a2a", 0.02), ring([0, 0.16, 0], 0.046, 0.016, FERRO, 0.004), ell([0, 0.2, 0], [0.036, 0.04, 0.036], FERRO, 0.006), box([0, -0.05, 0.094], [0.075, 0.06, 0.012], "#ecd6a2", 0.006, [0, 0, 0], 0.003), paint(box([0, -0.05, 0.106], [0.012, 0.045, 0.03], "#5a2a14")), paint(ell([-0.09, 0.02, 0.09], [0.018, 0.05, 0.04], "#ffffff"))]);

// runa: pedra lisa de rio, com o risco aceso por cima (o desenho vem de icones.ts)
const runa = (m: boolean) => N([box([0, 0, 0], [0.165, 0.2, 0.045], m ? "#5c7296" : "#77746c", 0.085, [0, 0, 0.05], 0.004), carve(box([0, 0, 0.056], [0.125, 0.16, 0.018], m ? "#46597a" : "#5e5b54", 0.06, [0, 0, 0.05], 0.003), 0.004)]);
const elixir = (c: string, big: boolean) => N([box([0, -0.04, 0], [big ? 0.13 : 0.11, big ? 0.14 : 0.12, 0.08], c, 0.035, [0, 0, 0], 0.01), cone([0, 0.08, 0], [0, 0.18, 0], 0.05, 0.042, "#cfd8dc", 0.02), ring([0, 0.18, 0], 0.045, 0.016, OURO, 0.004), ell([0, 0.22, 0], [0.04, 0.045, 0.04], OURO, 0.006), box([0, -0.04, 0.074], [0.05, 0.05, 0.012], "#fff0c0", 0.01, [0, 0, 0.785], 0.003), paint(ell([-0.07, 0.02, 0.09], [0.02, 0.05, 0.04], "#ffffff"))]);
const reliquia = () => N([box([0, -0.07, 0], [0.17, 0.075, 0.11], "#7a5a30", 0.012, [0, 0, 0], 0.004), cone([-0.17, 0.02, 0], [0.17, 0.02, 0], 0.1, 0.1, "#8a683a", 0.004), ...[-0.13, 0.13].flatMap((x): Prim[] => [box([x, -0.07, 0], [0.018, 0.08, 0.116], OURO, 0.004, [0, 0, 0], 0.003), ring([x, 0.02, 0], 0.102, 0.013, OURO, 0.003, { rot: [0, 0, Math.PI / 2] } as Partial<Prim>)]), box([0, 0.0, 0], [0.175, 0.012, 0.118], OURO, 0.004, [0, 0, 0], 0.003), ell([0, -0.02, 0.12], [0.045, 0.055, 0.03], "#5ae0ff", 0.004), ring([0, -0.02, 0.12], 0.05, 0.012, OURO, 0.003, { rot: [Math.PI / 2, 0, 0] } as Partial<Prim>)]).rotateY(0.35).rotateX(0.25);

export const CORTE_DE: Record<string, "sword" | "crozier" | "lute" | "daggers"> = { "~p": "sword", "~l": "crozier", "~d": "lute", "~a": "daggers" };
// as três cores que mais aparecem na peça: a do corpo, a segunda e a do metal/enfeite. É o que liga a arte do ícone ao que se veste no jogo
export function paletaDe(id: string): { a: string; b: string; c: string } {
  const pal = CORTE_DE[id.slice(-2)], t = ITEM_TPL[id.replace(/~.$/, "")]!, soma = new Map<string, number>(), pele = new THREE.Color(CLASS_APPEARANCE.sword.skin), C = (h: string) => new THREE.Color(h);
  const longe = (p: THREE.Color, q: THREE.Color) => Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b);
  for (const q of buildPartPrims(pal ? pecaDaClasse(pal, t.visual!) : t.visual!)) {
    if (("sub" in q && q.sub) || longe(C(q.color), pele) < 0.16) continue;
    const v = q.kind === "ell" ? q.r[0] * q.r[1] : q.kind === "box" ? q.h[0] * q.h[1] : q.kind === "cone" ? (q.ra + q.rb) * Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1], q.a[2] - q.b[2]) * 0.5 : q.kind === "ring" ? q.R * q.r * 2 : 0.004;
    const k = [...soma.keys()].find((h) => longe(C(h), C(q.color)) < 0.1) ?? q.color; soma.set(k, (soma.get(k) ?? 0) + v * ("paint" in q && q.paint ? 0.5 : 1));
  }
  const l = [...soma].sort((p, q) => q[1] - p[1]).map(([h]) => h), hsl = { h: 0, s: 0, l: 0 }, a = l[0] ?? "#8a8f98", b = l.find((h) => longe(C(h), C(a)) > 0.24) ?? "#5a3a4a";
  // metal do enfeite: dourado ou claro que apareça na peça; senão, latão
  const c = l.find((h) => { C(h).getHSL(hsl); return h !== a && h !== b && hsl.l > 0.3 && ((hsl.h > 0.06 && hsl.h < 0.17 && hsl.s > 0.35) || hsl.l > 0.6); }) ?? (C(a).getHSL(hsl).h > 0.05 && hsl.h < 0.16 && hsl.s > 0.4 ? "#c8d0da" : "#d9a441");
  return { a: "#" + C(a).getHexString(), b: "#" + C(b).getHexString(), c: "#" + C(c).getHexString() };
}
export function geometryOf(id: string): THREE.BufferGeometry | null {
  const f = /^ferr-(.+)-(\d)$/.exec(id);
  if (f) return ferramentaGeo(f[1] as OficioId, +f[2]).clone().rotateX(-Math.PI / 2).rotateZ(-0.78).rotateY(f[1] === "pesca" ? 0.5 : 0);
  if (RECURSO[id]) return RECURSO_M[id.replace(/-(baixo|medio)$/, "")](id.endsWith("-medio"));
  if (id === "elixir-p" || id === "elixir-m") return elixir(id === "elixir-p" ? "#8a3ab8" : "#b04ae0", id === "elixir-m");
  if (id.startsWith("reliquia")) return reliquia();
  const prato = /^(caldo|brasa|ensopado)-([pm])$/.exec(id);
  if (prato) return PRATO[prato[1]](prato[2] === "m");
  if (id.startsWith("oleo-tempera")) return tempera(id.endsWith("medio"));
  const misc = MISC[id] ?? MISC[id.replace(/-medio$/, "-baixo")]; // material Médio: o mesmo modelo, com a marca II no canto
  if (misc) return misc();
  const pal = CORTE_DE[id.slice(-2)], t = ITEM_TPL[id.replace(/~.$/, "")]; // ~p, ~l…: a peça no corte de uma classe
  if (!t) return null;
  if (t.engrave) return runa(id.endsWith("-medio"));
  if (t.weaponVisual?.type === "bell") return weaponPhoto("bell", t.weaponVisual.variant).rotateX(Math.PI / 2); // de frente pras páginas
  if (t.weaponVisual?.type === "lute") return weaponPhoto("lute", t.weaponVisual.variant).rotateX(Math.PI / 2).rotateZ(Math.PI - 0.7); // de frente pro tampo, braço pro alto
  if (t.weaponVisual?.type === "claws") return weaponPhoto("claws", t.weaponVisual.variant).rotateX(-Math.PI / 2 + 0.5);
  if (t.weaponVisual) return weaponPhoto(t.weaponVisual.type, t.weaponVisual.variant).rotateZ(t.weaponVisual.type === "bow" ? Math.PI / 2 : 0).rotateX(-Math.PI / 2).rotateZ(t.weaponVisual.type === "axes" || t.weaponVisual.type === "daggers" ? 0 : -0.78);
  if (t.shieldVisual !== undefined) return shieldGeometry(t.shieldVisual).clone().rotateY(-Math.PI / 2 + 0.35);
  if (t.visual) {
    const turn = { head: 0.5, chest: 0.35, shoulders: 0.6, hands: 0.9, legs: 0.5, feet: 0.9 }[t.slot as "head"] ?? 0.4;
    // o peito sai sem a saia: o enfeite pregado na barra dela ficaria solto no ar
    const l: Prim[] = buildPartPrims(pal ? pecaDaClasse(pal, t.visual) : t.visual).filter((q) => t.slot !== "chest" || ("c" in q ? q.c[1] : "a" in q ? q.a[1] : 9) > 0.62);
    // SÓ O ITEM na imagem: nem boneco, nem pele. O que era pele sai, e onde entraria a cabeça ou o pescoço a peça é oca, escura por dentro
    const pele = new THREE.Color(CLASS_APPEARANCE.sword.skin), ehPele = (q: Prim) => { const c = new THREE.Color(q.color); return Math.hypot(c.r - pele.r, c.g - pele.g, c.b - pele.b) < 0.16; };
    let veste = l.filter((q) => !ehPele(q));
    if (!veste.length) veste = l;
    if (t.slot === "head") { const y = HEAD_TOP_Y - 0.34; veste.push(carve(ell([0, y + 0.1, 0.03], [0.088, 0.1, 0.1], OCO), 0.012), carve(cone([0, y - 0.12, 0], [0, y + 0.1, 0.01], 0.08, 0.084, OCO, 0.01), 0.012)); }
    if (t.slot === "chest") { const n = P("neck", 0, 0.02, 0); veste.push(carve(ell(n, [0.068, 0.075, 0.062], OCO), 0.012)); }
    // ombreiras em par, viradas uma pra outra, como as botas
    if (t.slot === "shoulders") {
      const um = N(veste, 0.0105), dois = N(veste.map(mirrorPrim), 0.0105);
      um.computeBoundingBox(); const c = um.boundingBox!, w = c.max.x - c.min.x, m = (c.max.x + c.min.x) / 2;
      um.translate(-m, 0, 0).rotateY(m > 0 ? 0.55 : -0.55), dois.translate(m, 0, 0).rotateY(m > 0 ? -0.55 : 0.55);
      const e = Math.sign(m) || 1; return mergeGeometries([um.translate(e * w * 0.47, 0, 0), dois.translate(-e * w * 0.47, w * 0.1, -w * 0.35)])!;
    }
    if (t.slot === "legs") { const q = P("thighL", 0, 0, 0), cor = veste.find((p) => !("sub" in p && p.sub))?.color ?? "#5a4636"; veste.unshift(ell([0, q[1] + 0.035, q[2]], [Math.abs(q[0]) + 0.082, 0.085, 0.098], cor, 0.05)), veste.push(ring([0, q[1] + 0.1, q[2]], Math.abs(q[0]) + 0.052, 0.02, "#4a2e1c", 0.004), box([0, q[1] + 0.1, q[2] + Math.abs(q[0]) + 0.058], [0.026, 0.022, 0.01], GOLD, 0.006)); }
    const g = N(veste, 0.0105).rotateY(turn);
    return t.slot === "hands" ? g.rotateZ(2.45) : g; // luva na diagonal: enche o quadro
  }
  return null;
}

