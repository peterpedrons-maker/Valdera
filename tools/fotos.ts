import * as THREE from "three";
import { buildPartPrims } from "../src/game/gear";
import { ITEM_TPL } from "../src/sim/data/items";
import { shieldGeometry, weaponGeometry } from "../src/game/rig";
import { box, carve, cone, ell, markShiny, paint, ring, sculpt, type Prim } from "../src/game/sculpt";

// Modelos pros ícones: cada item é o PRÓPRIO modelo do jogo (a espada da mochila é a mesma que
// aparece na mão); aqui também estão os objetos que só existem em ícone (pergaminho, mapa, livro…).

const GOLD = "#e8b84a";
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
const MISC: Record<string, () => THREE.BufferGeometry> = {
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

export function geometryOf(id: string): THREE.BufferGeometry | null {
  if (MISC[id]) return MISC[id]();
  const t = ITEM_TPL[id];
  if (!t) return null;
  if (t.weaponVisual) return weaponGeometry(t.weaponVisual.type, t.weaponVisual.variant).clone().rotateZ(t.weaponVisual.type === "bow" ? Math.PI / 2 : 0).rotateX(-Math.PI / 2).rotateZ(-0.78);
  if (t.shieldVisual !== undefined) return shieldGeometry(t.shieldVisual).clone().rotateY(-Math.PI / 2 + 0.35);
  if (t.visual) {
    const turn = { head: 0.5, chest: 0.35, shoulders: 0.6, hands: 0.9, legs: 0.5, feet: 0.9 }[t.slot as "head"] ?? 0.4;
    const g = N(buildPartPrims(t.visual), 0.0105).rotateY(turn);
    return t.slot === "hands" ? g.rotateZ(2.45) : g; // luva na diagonal: enche o quadro
  }
  return null;
}

