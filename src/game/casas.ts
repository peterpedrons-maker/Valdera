import * as THREE from "three";
import { box, C, type House, type HouseOpts, house, PAREDE, pc, roof, sign, spire, wall, windowAt } from "./kit";
import { ivyPatch, placed } from "./flora";
import { DETAIL } from "./detail";
import { interior } from "./interiores";
import { animeMaterial } from "./materials";
import type { Obstacle, ObstacleGrid } from "../sim/collision";
import { merge } from "./props";
import { SURF } from "./surface";
import { lathe, smooth, type Site } from "./village";
import type { Torch } from "./world";
import { alturaEm, type Andar, andarDe, type Casa, chaoDeCima, degrau, dentroDe, frente, PE_DIREITO, type TipoCasa } from "../sim/data/casas";

// CASAS ONDE SE ENTRA, sem tela de carregar: o lado de dentro já está montado no lugar. As partes de cada casa:
//   casca  fundo, lados e a mureta da frente: sempre na tela
//   meio   (só no sobrado) frente do térreo e paredes de cima: some com o jogador no térreo, volta quando ele sobe
//   alto   telhado e o resto da frente: some pontilhado com o jogador dentro
//   folhas da porta: giram sozinhas quando ele chega perto
//   dentro assoalho, móveis e fogo de cada andar: só se desenha com a porta aberta ou com ele lá
// Casa nova: planta em sim/data/casas.ts, fachada aqui em FACHADA e os móveis em interiores.ts.
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
export interface CasaViva {
  c: Casa;
  raiz: THREE.Group;
  alto: THREE.Group;
  meio: THREE.Group;
  dentro: [THREE.Group, THREE.Group | null];
  folhas: { o: THREE.Object3D; lado: number; a: number; v: number }[]; // ângulo e velocidade de cada folha
  someAlto: { value: number };
  someMeio: { value: number };
  luzes: { p: V3; andar: Andar }[];
  fogos: { t: Torch; power: number; andar: Andar }[];
  cheio: Set<string>; // quadrados do andar de cima tomados por móvel
  topo: number;
  abre: number; // 0 fechada, 1 aberta
  quer: boolean; // alguém está passando
  espera: number; // segundos até começar a fechar
}

const aro = (r: number, t: number, p: V3) => pc(new THREE.TorusGeometry(r, t, 6, 14), C.gold, p, { tex: 0, top: C.goldT });
const PLACA: Partial<Record<TipoCasa, { cor: string; lado: number; y?: number; g: () => Geo[] }>> = {
  taverna: { cor: "#6e2f2a", lado: 1.75, y: 2.45, g: () => [pc(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 10), C.gold, [-0.04, -0.02, 0.05], { surf: SURF.ferro, top: C.goldT }), aro(0.085, 0.025, [0.14, -0.02, 0.05]), pc(new THREE.SphereGeometry(0.14, 10, 6), "#f6eedc", [-0.04, 0.14, 0.05], { tex: 0, s: [1, 0.5, 1] })] },
  ferraria: { cor: "#2f3f5a", lado: -1.75, g: () => [pc(box(0.5, 0.13, 0.1), "#c8ccd6", [0.03, 0.1, 0.04], { tex: 0 }), pc(box(0.16, 0.16, 0.09), "#a8adba", [0, -0.02, 0.04], { tex: 0 }), pc(box(0.34, 0.09, 0.1), "#c8ccd6", [0, -0.14, 0.04], { tex: 0 })] },
  botica: { cor: "#3f5a34", lado: -1.6, g: () => [pc(new THREE.SphereGeometry(0.15, 12, 8), "#d8323f", [0, -0.07, 0.05], { tex: 0, s: [1, 1, 0.5], top: "#ff8a80" }), pc(new THREE.CylinderGeometry(0.05, 0.06, 0.17, 8), "#d8ecf0", [0, 0.12, 0.05], { tex: 0 }), pc(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), "#a07a4a", [0, 0.22, 0.05], { tex: 0 })] },
  armazem: { cor: "#4a4a34", lado: 1.6, g: () => [pc(box(0.42, 0.2, 0.08), "#a8703c", [0, -0.08, 0.04], { tex: 0, top: "#c88a50" }), pc(box(0.42, 0.1, 0.08), "#c88a50", [0, 0.1, 0.04], { tex: 0 }), pc(box(0.1, 0.14, 0.1), C.gold, [0, 0.01, 0.06], { tex: 0, top: C.goldT })] },
  gravador: { cor: "#2f2f52", lado: 1.6, g: () => [pc(box(0.24, 0.4, 0.08), "#8a96b4", [0, 0, 0.04], { tex: 0, top: "#c0cce4" }), pc(box(0.045, 0.26, 0.04), "#8fe0ff", [-0.01, 0.01, 0.1], { tex: 0, r: [0, 0, 0.45] }), pc(box(0.045, 0.18, 0.04), "#8fe0ff", [0.03, -0.03, 0.1], { tex: 0, r: [0, 0, -0.6] })] },
  joalheria: { cor: "#4a1f3a", lado: 1.7, y: 2.45, g: () => [aro(0.14, 0.03, [0, -0.06, 0.05]), pc(new THREE.OctahedronGeometry(0.1), "#5ac8ff", [0, 0.14, 0.06], { tex: 0, top: "#e8faff" })] },
  padaria: { cor: "#7a5a2e", lado: 1.6, g: () => [pc(new THREE.SphereGeometry(0.2, 12, 8), "#c98a44", [0, 0, 0.04], { tex: 0, s: [1.5, 0.75, 0.5], top: "#edbb72" })] },
  guarda: { cor: "#2f55a8", lado: 1.7, g: () => [pc(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 6).rotateX(Math.PI / 2), "#c8ccd6", [0, 0.02, 0.04], { tex: 0, top: "#eef2f8" }), pc(box(0.05, 0.34, 0.05), C.gold, [0, 0.02, 0.09], { tex: 0, top: C.goldT }), pc(box(0.24, 0.05, 0.05), C.gold, [0, 0.07, 0.09], { tex: 0 })] },
};
const IGUAL: Partial<Record<TipoCasa, TipoCasa>> = { estalagem: "taverna", forja: "ferraria", mezinha: "botica", deposito: "armazem" }; // mesmo ofício, mesma placa
Object.assign(PLACA, {
  canteiro: { cor: "#5a5244", lado: -1.7, g: () => [pc(box(0.36, 0.24, 0.1), "#c8b998", [0.04, -0.1, 0.04], { tex: 0, top: "#e4d8b8" }), pc(box(0.07, 0.4, 0.07), "#8a6240", [-0.12, 0.08, 0.08], { tex: 0, r: [0, 0, 0.7] }), pc(box(0.22, 0.13, 0.1), "#c8ccd6", [-0.02, 0.2, 0.08], { tex: 0, r: [0, 0, 0.7] })] },
  marcenaria: { cor: "#3a5a3e", lado: 1.7, g: () => [pc(box(0.52, 0.13, 0.05), "#c8ccd6", [-0.04, -0.02, 0.05], { tex: 0, r: [0, 0, 0.35] }), pc(box(0.14, 0.2, 0.08), "#b08450", [0.24, 0.1, 0.06], { tex: 0, r: [0, 0, 0.35] })] },
  ervanario: { cor: "#4a3a5e", lado: 1.7, g: () => [0, 1, 2].map((k) => pc(new THREE.SphereGeometry(0.12, 10, 6), k === 1 ? "#8ac85a" : "#5a9a3e", [(k - 1) * 0.12, k === 1 ? 0.1 : -0.03, 0.05], { tex: 0, s: [0.6, 1.3, 0.4], r: [0, 0, (1 - k) * 0.7], top: "#c8f090" })) },
  peixaria: { cor: "#2a5a68", lado: -1.7, g: () => [pc(new THREE.SphereGeometry(0.17, 12, 8), "#c8d8dc", [0.05, 0, 0.05], { tex: 0, s: [1.35, 0.62, 0.45], top: "#ffffff" }), pc(new THREE.ConeGeometry(0.13, 0.17, 4), "#9ab0b8", [-0.24, 0, 0.05], { tex: 0, r: [0, 0, -Math.PI / 2], s: [1, 1, 0.4] }), pc(box(0.04, 0.04, 0.04), "#1a2024", [0.17, 0.03, 0.12], { tex: 0 })] },
} satisfies typeof PLACA);
type Fachada = Omit<HouseOpts, "w" | "d" | "door" | "oca">;
const FACHADA: Record<TipoCasa, Fachada> = {
  taverna: { floors: 2, h: PE_DIREITO, roof: "telha", walls: "enxaimel", color: C.cream, dormers: [-6, 0, 6], chimney: [4, -4.6], shutter: "#3f6670", seed: 3, rise: 3.6, moss: 0.35 },
  armazem: { floors: 2, h: PE_DIREITO, roof: "ardosia", walls: "pedra", color: C.white, shutter: "#4a5a7a", seed: 13, flowers: false, rise: 3.0, moss: 0.3, dormers: [-3.6, 3.6] },
  joalheria: { floors: 2, h: PE_DIREITO, roof: "verde", walls: "enxaimel", color: C.sage, chimney: [-4.2, -3.4], shutter: "#7a3a2e", seed: 27, rise: 3.0, moss: 0.3, dormers: [-3, 0, 3] },
  ferraria: { h: 3.0, roof: "ardosia", walls: "pedra", chimney: [-5.5, -2.9], shutter: "#5c4634", seed: 5, flowers: false, rise: 2.8, moss: 0.6 },
  botica: { h: 2.6, roof: "palha", walls: "reboco", color: C.white, chimney: [5, -2.6], shutter: "#6d7f4a", seed: 8, rise: 2.9, moss: 0.5 },
  gravador: { h: 2.7, roof: "verde", walls: "enxaimel", color: C.rose, turn: true, shutter: "#4a5a7a", seed: 14, rise: 3.6, chimney: [4.4, -2] },
  capela: { h: 4.2, roof: "ardosia", walls: "cantaria", turn: true, rise: 3.8, seed: 6, flowers: false, shutter: null },
  lar: { h: 2.6, roof: "telhaVelha", walls: "pedra", chimney: [1, -3], shutter: "#4a6a5a", seed: 24, rise: 2.8, moss: 0.8 },
  padaria: { h: 2.6, roof: "telhaVelha", walls: "enxaimel", color: C.ochre, chimney: [3.4, -2.6], shutter: "#7a3a2e", seed: 29, rise: 2.8, moss: 0.4 },
  guarda: { h: 2.7, roof: "lasca", walls: "pedra", chimney: [-3, -2.4], shutter: "#2f4f8a", seed: 33, rise: 2.7, flowers: false, moss: 0.4 },
  cabana: { h: 2.4, roof: "lasca", walls: "reboco", color: C.sage, shutter: "#7a3a2e", seed: 25, rise: 2.0, chimney: [0, -1.6], flowers: false, moss: 0.8 },
  sitio: { h: 2.9, roof: "telha", walls: "enxaimel", color: C.cream, dormers: [0.2], chimney: [1, -2.2], shutter: "#3e6478", seed: 21, rise: 3.0, moss: 0.35 },
  // cidade menor e vilarejo (o jeito de cada lugar entra por cima, em JEITO)
  estalagem: { h: 2.7, roof: "telhaVelha", walls: "enxaimel", color: C.ochre, chimney: [2, -2.6], shutter: "#4a5a7a", seed: 41, rise: 3.0, moss: 0.4, dormers: [-3] },
  forja: { h: 2.8, roof: "lasca", walls: "pedra", chimney: [-3.4, -2.8], shutter: "#5c4634", seed: 45, rise: 2.7, flowers: false, moss: 0.4 },
  mezinha: { h: 2.6, roof: "palha", walls: "reboco", color: C.white, chimney: [3.6, -2.6], shutter: "#6d7f4a", seed: 48, rise: 2.8, moss: 0.4 },
  deposito: { h: 2.7, roof: "lasca", walls: "pedra", shutter: "#4a5a7a", seed: 53, rise: 2.6, flowers: false, moss: 0.4 },
  peixaria: { h: 2.7, roof: "palha", walls: "enxaimel", color: "#b8c4b8", chimney: [4.2, -2.6], shutter: "#2a5a68", seed: 71, rise: 2.8, flowers: false, moss: 0.6 },
  canteiro: { h: 2.8, roof: "ardosia", walls: "cantaria", shutter: null, seed: 58, rise: 2.7, flowers: false, chimney: [4.4, -2.6] },
  marcenaria: { h: 2.8, roof: "lasca", walls: "enxaimel", color: "#b08c5c", shutter: "#3a6a4e", seed: 63, rise: 2.8, flowers: false, moss: 0.8 },
  ervanario: { h: 2.6, roof: "palha", walls: "reboco", color: C.sage, chimney: [-3.6, -2.6], shutter: "#7a5a8a", seed: 66, rise: 2.9, moss: 0.9 },
};
// o material e a cor de cada cidade: a mesma loja não sai igual em duas
const JEITO: Record<string, Partial<Record<TipoCasa, Partial<Fachada>>> & { todas: Partial<Fachada> }> = {
  barqueiros: { todas: { roof: "lasca", walls: "enxaimel", color: "#c4b088", shutter: "#2f6a78", moss: 0.7 }, estalagem: { color: "#d0b480", dormers: [] }, mezinha: { color: "#c8c4a4", roof: "telhaVelha" }, lar: { roof: "palha" } },
  posto: { todas: { shutter: "#2f4f8a", moss: 0.2 }, estalagem: { color: C.cream }, mezinha: { roof: "telhaVelha", walls: "enxaimel", color: C.white }, guarda: { roof: "ardosia" }, deposito: { roof: "telhaVelha" } },
  canteiros: { todas: { walls: "pedra", roof: "lasca", shutter: "#4a6a5a", moss: 0.6, flowers: false }, estalagem: { roof: "ardosia", dormers: [-3, 3] }, canteiro: { walls: "cantaria", roof: "ardosia" } },
  porto: { todas: { roof: "palha", walls: "enxaimel", color: "#b4c0b4", shutter: "#2a5a68", moss: 0.8, trim: "#5a5244" }, forja: { walls: "pedra", roof: "lasca" }, mezinha: { color: "#d4ccb0" }, estalagem: { color: "#c8b48c", dormers: [] }, deposito: { walls: "enxaimel", roof: "lasca", color: "#98a094" }, peixaria: { color: "#9cb8b8" } },
  lanterna: { todas: { roof: "verde", walls: "enxaimel", color: "#a8845a", shutter: "#3a6a4e", moss: 1, trim: "#3a2a1e" }, forja: { walls: "pedra", roof: "lasca" }, mezinha: { color: "#b89a70", roof: "palha" }, deposito: { roof: "lasca", color: "#947048" } },
};
Object.assign(JEITO, {
  bocaferro: { todas: { roof: "ardosia", walls: "cantaria", shutter: "#7a2a24", moss: 0, flowers: false, trim: "#3a2a28" }, estalagem: { walls: "pedra", dormers: [-4, 0, 4] }, lar: { walls: "pedra", flowers: true }, deposito: { dormers: [-4, 4] } },
  sombra: { todas: { roof: "barro", walls: "reboco", color: "#d4b494", shutter: "#1c6470", moss: 0, trim: "#6a4a34", rise: 1.5 }, estalagem: { color: "#cc9c80", shutter: "#96281f", dormers: [] }, forja: { walls: "pedra", shutter: "#5c4634" }, deposito: { color: "#c8b088" }, lar: { color: "#dcc4a0", shutter: "#96281f" }, canteiro: { color: "#c08a6a" } },
  vau: { todas: { roof: "barro", walls: "reboco", color: "#d8bc98", shutter: "#1c6470", moss: 0, trim: "#6a4a34", rise: 1.4 }, estalagem: { dormers: [], color: "#d0a884" } },
  trinta: { todas: { roof: "neve", walls: "enxaimel", color: "#a8785a", shutter: "#c8602a", moss: 0, trim: "#e0d4bc" }, estalagem: { color: "#c08a5c", dormers: [-4, 0, 4] }, forja: { walls: "pedra" }, deposito: { color: "#7a94a0" }, lar: { color: "#c8a884", shutter: "#2f5a6a" }, canteiro: { color: "#94785e" } },
  brasa: { todas: { roof: "neve", walls: "pedra", color: "#a8a49c", shutter: "#c8602a", moss: 0, trim: "#6a5040", rise: 3.2 }, estalagem: { dormers: [] } },
  mare: { todas: { roof: "ardosia", walls: "enxaimel", color: "#c8d0c8", shutter: "#a84a38", moss: 0, trim: "#e8e0cc" }, estalagem: { color: "#d8c8a0", dormers: [-4, 0, 4] }, forja: { walls: "pedra", roof: "lasca" }, deposito: { color: "#8aa4b4" }, lar: { color: "#e0d8c8", shutter: "#3a6a88" }, canteiro: { roof: "lasca", color: "#c8a89a" } },
  poco: { todas: { roof: "palha", walls: "reboco", color: "#e0d0b4", shutter: "#3a7a8a", moss: 0.2, trim: "#7a6048", rise: 3.2 }, estalagem: { dormers: [] } },
  marcozero: { todas: { roof: "verde", walls: "enxaimel", color: "#d0be92", shutter: "#9a3428", moss: 0.7, trim: "#4e3826" }, estalagem: { color: "#d8c49a", dormers: [-4, 0, 4] }, canteiro: { walls: "cantaria", roof: "ardosia" }, forja: { walls: "pedra", roof: "lasca" }, deposito: { roof: "lasca", color: "#b8a478" } },
  fala: { todas: { roof: "palha", walls: "reboco", color: "#c4c89a", shutter: "#5a7a3a", moss: 1, trim: "#5a4632", rise: 3.2 }, estalagem: { roof: "verde", dormers: [] } },
  toco: { todas: { roof: "lasca", walls: "enxaimel", color: "#a8a45c", shutter: "#8a3a24", moss: 1, trim: "#4e3a2a", h: 2.4, rise: 3.4, flowers: false }, mezinha: { color: "#b89a6a", roof: "palha" } },
} satisfies typeof JEITO);
const fachadaDe = (c: Casa): Fachada => { const j = JEITO[c.id.split("-")[0]]; return { ...FACHADA[c.tipo], ...j?.todas, ...j?.[c.tipo], ...(j ? { seed: Math.abs(Math.round(c.x * 3 + c.z)) % 90 + 7 } : {}) }; };

// o que só uma casa tem: vai junto com o alto (some) ou com a casca (fica)
function proprio(c: Casa, alto: Geo[], casca: Geo[], folhas: Geo[]) {
  if (c.tipo === "sitio") {
    // alpendre de telha na porta e o banco do lado
    const x = c.porta - c.x, z = c.D / 2 + PAREDE / 2;
    alto.push(...roof({ w: 3.0, d: 2.4, rise: 0.8, y: 2.5, kind: "telha", seed: 33, over: 0.15, gable: 0.2, sag: 0.03 }).map((q) => q.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, z + 1.1))));
    for (const s of [-1, 1]) casca.push(pc(box(0.18, 2.5, 0.18), C.dark, [x + s * 1.35, 1.25, z + 2.1], { top: C.darkT }), pc(box(0.36, 0.3, 0.36, 0.05), C.cut, [x + s * 1.35, 0.12, z + 2.1], { surf: SURF.pedra, top: C.cutT }));
    casca.push(pc(box(1.5, 0.1, 0.45), C.plank, [1.0, 0.52, z + 0.6], { top: C.plankT }), pc(box(0.1, 0.5, 0.4), C.oak, [0.4, 0.26, z + 0.6]), pc(box(0.1, 0.5, 0.4), C.oak, [1.6, 0.26, z + 0.6]));
    folhas.push(placed(ivyPatch(5, 1.6, 2.2), [4.1, 2.4, z + 0.1], 1, Math.PI));
  }
  if (c.tipo === "capela") {
    const zf = c.D / 2 + PAREDE / 2;
    const X = c.W / 2, sy = 4.2 + 1.9;
    for (const s of [-1, 1]) {
      alto.push(wall(0.8, 3.7, 0.9, SURF.cantaria, "#8c857c", C.cutT, [s * (X + 0.02), 1.85, zf + 0.1], 0.05), pc(box(0.96, 0.3, 1.1, 0.06), C.cut, [s * (X + 0.02), 3.75, zf + 0.1], { r: [0.35, 0, 0], surf: SURF.pedra, top: C.cutT }));
      alto.push(pc(box(0.95, 2.2, 0.08), "#2f55a8", [s * 3.3, 2.45, zf + 0.08], { surf: SURF.pano, top: "#4a74c8" }), pc(box(1.08, 0.1, 0.1), C.gold, [s * 3.3, 3.58, zf + 0.1], { tex: 0, top: C.goldT }), pc(new THREE.SphereGeometry(0.2, 10, 8), C.gold, [s * 3.3, 2.7, zf + 0.13], { tex: 0, s: [1, 1, 0.3], top: C.goldT }));
    }
    // sol dourado no frontão
    alto.push(pc(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 20).rotateX(Math.PI / 2), C.gold, [0, sy, zf + 0.14], { surf: SURF.ferro, top: C.goldT }));
    for (let i = 0; i < 12; i++) alto.push(pc(new THREE.ConeGeometry(0.1, 0.4, 4), C.gold, [Math.sin(i * 0.5236) * 0.68, sy + Math.cos(i * 0.5236) * 0.68, zf + 0.14], { r: [0, 0, -i * 0.5236], tex: 0, top: C.goldT }));
    // torre sineira, encostada no lado leste da nave
    const tx = X + 1.6, tz = -1.5;
    casca.push(wall(2.9, 9.8, 2.9, SURF.cantaria, "#8c857c", C.cutT, [tx, 4.9, tz], 0.06), wall(3.2, 0.24, 3.2, SURF.pedra, C.cut, C.cutT, [tx, 9.9, tz], 0.05), wall(3.2, 0.7, 3.2, SURF.alvenaria, "#7c7166", "#a09384", [tx, 0.3, tz], 0.06));
    for (const a of [-1, 1]) for (const b of [-1, 1]) casca.push(wall(0.52, 1.8, 0.52, SURF.pedra, C.cut, C.cutT, [tx + a * 1.18, 10.85, tz + b * 1.18], 0.05));
    casca.push(...windowAt(tx, 4.6, tz + 1.46, { w: 0.6, h: 1.3, arched: true, shutter: null }), smooth(lathe([[0.001, 0.75], [0.16, 0.72], [0.3, 0.5], [0.36, 0.18], [0.5, 0.0], [0.44, 0.0]], 16), "#a87a34", [tx, 10.4, tz], 1, "#ecc56a", DETAIL.metal), wall(3.2, 0.22, 3.2, SURF.pedra, C.cut, C.cutT, [tx, 11.8, tz], 0.05));
    casca.push(spire(2.4, 3.8, 4, "ardosia", [tx, 11.9, tz], 4, Math.PI / 4), pc(new THREE.SphereGeometry(0.18, 10, 8), C.gold, [tx, 15.8, tz], { surf: SURF.ferro, top: C.goldT }));
  }
}

export function montaCasas(S: Site, lista: Casa[]): CasaViva[] {
  return lista.map((c) => {
    const px = c.porta - c.x, w = c.W + PAREDE, d = c.D + PAREDE, F = fachadaDe(c), pl = PLACA[IGUAL[c.tipo] ?? c.tipo];
    const h: House = house({ ...F, w, d, door: px, oca: true, vao: c.vao + 0.1 });
    const placa = pl ? sign(px + Math.sign(pl.lado) * (c.vao / 2 + 1.55), pl.y ?? 2.35, d / 2, pl.cor, pl.g()) : [], alto = [...h.geo], folhas: Geo[] = [];
    (c.cima ? h.meio : alto).push(...placa);
    proprio(c, alto, h.casca, folhas);
    const someAlto = { value: 0 }, someMeio = c.cima ? { value: 0 } : someAlto, mAlto = animeMaterial({ some: someAlto }), mMeio = c.cima ? animeMaterial({ some: someMeio }) : mAlto;
    const raiz = new THREE.Group(), gAlto = new THREE.Group(), gMeio = new THREE.Group(), g0 = new THREE.Group(), g1 = c.cima ? new THREE.Group() : null;
    raiz.position.set(c.x, -0.05, c.z);
    raiz.add(gAlto, gMeio, g0);
    if (g1) (g1.position.y = PE_DIREITO), raiz.add(g1);
    S.g.add(raiz);
    const malha = (g: Geo[], m: THREE.Material, pai: THREE.Object3D, sombra = true) => {
      const o = new THREE.Mesh(merge(g), m);
      o.castShadow = sombra;
      o.receiveShadow = true;
      pai.add(o);
      return o;
    };
    malha(h.casca, S.mat, raiz);
    malha(alto, mAlto, gAlto);
    if (h.meio.length) malha(h.meio, mMeio, gMeio);
    if (folhas.length) malha(folhas, S.leaf, gAlto, false);
    // cada folha gira na dobradiça dela
    const v: CasaViva = {
      c, raiz, alto: gAlto, meio: gMeio, dentro: [g0, g1], someAlto, someMeio, luzes: [], fogos: [], cheio: new Set(), topo: h.top, abre: 0, quer: false, espera: 0,
      folhas: h.folhas.map((q) => {
        const o = malha(q.g.map((g) => g.translate(-q.x, 0, -d / 2 + 0.12)), mMeio, raiz);
        o.position.set(q.x, 0, d / 2 - 0.12);
        return { o, lado: h.folhas.length > 1 && q.x > px ? -1 : 1, a: 0, v: 0 };
      }),
    };
    for (const andar of (c.cima ? [0, 1] : [0]) as Andar[]) {
      const pai = v.dentro[andar]!, H = andar * PE_DIREITO;
      malha(interior(c, andar, F.h!, (x, y, z) => v.luzes.push({ p: [c.x + x, y + H, c.z + z], andar }), (x, y, z, s, power) => {
        const t = S.flame([c.x + x, y + H, c.z + z], s, power);
        t.flame.position.set(x, y + 0.05, z); // a chama passa a ser filha do lado de dentro
        pai.add(t.flame);
        t.light.position.set(c.x + x, y + H + 0.75, c.z + z + 0.95); // a luz fica na frente do fogo: dentro da coifa ou do tacho ela só estouraria a cor
        v.fogos.push({ t, power, andar });
        t.power = 0;
      }), S.mat, pai);
      pai.visible = false;
    }
    // chão batido em volta, sombra de contato, luz das janelas e fumaça
    for (let i = -w / 2; i <= w / 2; i += 1.2) for (const s of [-1, 1]) S.shade(c.x + i, c.z + (s * d) / 2, 1.7, 0.6);
    for (let j = -d / 2; j <= d / 2; j += 1.2) for (const s of [-1, 1]) S.shade(c.x + (s * w) / 2, c.z + j, 1.7, 0.6);
    for (let i = -w / 2 + 0.6; i <= w / 2; i += 1.3) for (let j = -d / 2 + 0.6; j <= d / 2 + 0.6; j += 1.3) S.bare(c.x + i, c.z + j, 1.3);
    // o caminho batido que sai da porta
    for (let k = 0; k < 4; k++) S.bare(c.porta + ((k * 7) % 3 - 1) * 0.3, c.z + d / 2 + 1.6 + k * 0.9, (c.vao > 1 ? 1.5 : 1.0) - k * 0.1);
    for (let i = -c.vao / 2 + 0.5; i <= c.vao / 2; i++) S.shade(c.porta + i, c.z + d / 2 + 0.7, 1.9, 0.6), S.bare(c.porta + i, c.z + d / 2 + 0.7, 1.6);
    for (const l of h.lamps) S.lamps.push([c.x + l[0], l[1], c.z + l[2]]);
    if (h.smoke) S.smokes.push([c.x + h.smoke[0], h.smoke[1], c.z + h.smoke[2]]);
    return v;
  });
}

// o que fecha quadrado em cada casa: parede sempre; por fora, o que é sólido na casca e na frente; por dentro, os móveis de cada andar
export function fechaCasas(l: CasaViva[], solidos: (o: THREE.Object3D) => [number, number][], fecha: (x: number, z: number) => void) {
  for (const v of l) {
    const { c } = v, livre = (x: number, z: number) => Math.abs(x - c.porta) <= c.vao / 2 && z === frente(c) + 1;
    for (let x = c.x - c.W / 2; x <= c.x + c.W / 2; x++) for (let z = c.z - c.D / 2; z <= frente(c); z++) if (!dentroDe(c, x, z)) fecha(x, z);
    v.raiz.updateWorldMatrix(true, true);
    for (const [x, z] of solidos(v.dentro[0])) if (dentroDe(c, x, z) && !degrau(c, x, z)) fecha(x, z);
    const g1 = v.dentro[1];
    if (g1) {
      g1.position.y = 0;
      g1.updateWorldMatrix(true, true);
      for (const [x, z] of solidos(g1)) if (!degrau(c, x, z)) v.cheio.add(`${x},${z}`);
      g1.position.y = PE_DIREITO;
      g1.updateWorldMatrix(true, true);
    }
    for (const o of v.raiz.children) if (o !== v.dentro[0] && o !== g1 && !v.folhas.some((q) => q.o === o)) for (const [x, z] of solidos(o)) if (!dentroDe(c, x, z) && !livre(x, z)) fecha(x, z);
    // depois que a placa de vídeo recebe a malha, a cópia da memória não serve pra mais nada
    v.raiz.traverse((o) => {
      o.userData.soft = true;
      const g = (o as THREE.Mesh).geometry;
      if (!g?.attributes.color) return;
      g.computeBoundingBox(), g.computeBoundingSphere();
      for (const a of Object.values(g.attributes)) (a as THREE.BufferAttribute).onUpload(function (this: { array: unknown }) { this.array = null; });
    });
  }
}

// fecha o chão das casas e a soleira enquanto o mapa é plantado; devolve quem abre de novo
export function reservaChao(l: CasaViva[], grid: ObstacleGrid) {
  const r: Obstacle[] = [];
  for (const { c } of l) for (let x = c.x - c.W / 2; x <= c.x + c.W / 2; x++) for (let z = c.z - c.D / 2; z <= frente(c) + 1; z++) if (dentroDe(c, x, z) || (Math.abs(x - c.porta) <= c.vao / 2 && z > frente(c))) r.push({ x, z, r: 0.45 });
  r.forEach((o) => grid.add(o));
  return () => r.forEach((o) => grid.tira(o));
}
// no minimapa: telhado e a porta clara, pra achar a loja (ox, oz: canto do mapa)
export function pintaCasas(ctx: CanvasRenderingContext2D, l: CasaViva[], ox: number, oz: number) {
  for (const { c } of l) {
    const x = c.x - c.W / 2 - ox, z = c.z - c.D / 2 - oz;
    ctx.fillStyle = "#8a3f2e", ctx.fillRect(x, z, c.W + 1, c.D + 1);
    ctx.fillStyle = "#c0604a", ctx.fillRect(x + 1, z + 1, c.W - 1, c.D - 1);
    ctx.fillStyle = "#ffe2a0", ctx.fillRect(c.porta - (c.vao - 1) / 2 - ox, frente(c) - oz, c.vao, 1);
  }
}

const ABERTA = 1.72; // radianos
// folha de madeira pesada: mola com freio. Abrindo, embala e passa um tiquinho do ponto antes de assentar; fechando, vem devagar e
// encosta no batente com um repique curto. Devolve true no instante em que bate
function gira(f: CasaViva["folhas"][number], dt: number, abrindo: boolean, atras: boolean): boolean {
  const alvo = abrindo ? ABERTA : 0, mola = abrindo ? (atras ? 27 : 34) : atras ? 9 : 11, freio = abrindo ? 7.4 : 4.6;
  let bateu = false;
  for (let resta = Math.min(dt, 0.1); resta > 0; resta -= 0.012) {
    const h = Math.min(resta, 0.012);
    f.v += (mola * (alvo - f.a) - freio * f.v) * h;
    f.a += f.v * h;
    if (f.a < 0) (bateu ||= f.v < -0.25), (f.a = 0), (f.v = f.v < -0.5 ? -f.v * 0.16 : 0);
  }
  return bateu;
}

export class Casas {
  dentro: CasaViva | null = null;
  andar: Andar = 0;
  altura = 0; // do pé do jogador acima do chão
  ultima = { x: 0, z: 0 }; // a porta que acabou de mexer
  private ant = { x: 0, z: 0 };
  private vel = { x: 0, z: 0 };
  private l: CasaViva[];
  constructor(l: CasaViva[]) {
    this.l = [...l]; // lista própria: a do mapa vai embora junto com ele
  }
  // chegou a um mapa novo: as casas dele entram na conta
  junta(l: CasaViva[] = []) {
    this.l.push(...l);
  }
  tira(l: CasaViva[] = []) {
    this.l = this.l.filter((v) => !l.includes(v));
  }
  // no andar de cima vale a planta de cima (null: vale o mapa de sempre)
  fechado(x: number, z: number): boolean | null {
    const v = this.dentro;
    if (!v || !this.andar || Math.abs(x - v.c.x) > v.c.W / 2 || Math.abs(z - v.c.z) > v.c.D / 2) return null;
    return !degrau(v.c, x, z) && (!chaoDeCima(v.c, x, z) || v.cheio.has(`${x},${z}`));
  }
  // chegou no degrau: acerta o andar na hora (a caminhada continua no mesmo instante)
  confere(x: number, z: number) {
    if (this.dentro) this.andar = andarDe(this.dentro.c, x, z, this.andar);
  }
  // este quadrado, neste andar desta casa, está tomado por parede ou móvel?
  tomado(c: Casa, x: number, z: number, andar: Andar, terreo: (x: number, z: number) => boolean) {
    return andar ? !chaoDeCima(c, x, z) || !!this.l.find((v) => v.c === c)?.cheio.has(`${x},${z}`) : terreo(x, z);
  }
  // de cima se vê o térreo só pelo vão
  ve(x: number, z: number, andar: Andar) {
    return andar === this.andar || (andar < this.andar && !!this.dentro && !chaoDeCima(this.dentro.c, x, z));
  }
  // o quadrado do jogador manda; devolve o que se ouve
  update(dt: number, mx: number, mz: number, p: { x: number; z: number }, destino?: [number, number]): "abre" | "fecha" | null {
    // pra onde ele está indo: a porta abre pra quem vem entrar, não pra quem só passa na rua
    const k = Math.min(1, dt * 12), pulou = Math.hypot(p.x - this.ant.x, p.z - this.ant.z) > 2;
    this.vel.x += ((pulou ? 0 : (p.x - this.ant.x) / Math.max(dt, 1e-3)) - this.vel.x) * k;
    this.vel.z += ((pulou ? 0 : (p.z - this.ant.z) / Math.max(dt, 1e-3)) - this.vel.z) * k;
    (this.ant.x = p.x), (this.ant.z = p.z);
    let som: "abre" | "fecha" | null = null;
    const antes = this.dentro;
    this.dentro = null;
    for (const v of this.l) {
      const { c } = v, dz = p.z - frente(c), dx = Math.max(0, Math.abs(p.x - c.porta) - (c.vao - 1) / 2), perto = Math.hypot(dx, dz);
      if (Math.abs(p.x - c.x) > 40 || Math.abs(p.z - c.z) > 40) { if (v.dentro[0].visible) this.mostra(v, false, false); continue; }
      const eu = dentroDe(c, mx, mz);
      if (eu && v !== antes) this.andar = 0; // entrou agora: sempre pelo térreo
      if (eu) (this.dentro = v), (this.andar = andarDe(c, mx, mz, this.andar)), (this.altura = alturaEm(c, p.x, p.z, this.andar));
      const emCima = eu && this.andar === 1;
      // porta
      const t = Math.abs(this.vel.z) > 1 ? -dz / this.vel.z : -1, cruza = t > 0 && t < 0.75 && Math.abs(p.x + this.vel.x * t - c.porta) < c.vao / 2 + 0.7;
      const entra = !!destino && dentroDe(c, ...destino) !== eu;
      const quer = !emCima && (perto < 1.15 || (perto < 4 && (cruza || entra)));
      if (quer) (v.espera = 0.3), v.quer || v.abre > 0.2 || ((som = "abre"), (this.ultima = { x: c.porta, z: frente(c) })), (v.quer = true);
      else if ((v.espera -= dt) < 0) v.quer = false;
      if (v.quer || v.abre > 0) {
        let maior = 0;
        v.folhas.forEach((f, i) => {
          // a segunda folha sai um instante depois da primeira
          if (i && v.quer && v.folhas[0].a < 0.12 && f.a === 0) return;
          if (gira(f, dt, v.quer, i > 0) && !i && !v.quer) (som = "fecha"), (this.ultima = { x: c.porta, z: frente(c) });
          f.o.rotation.y = f.lado * f.a;
          maior = Math.max(maior, f.a, Math.abs(f.v) * 0.02);
        });
        v.abre = !v.quer && maior < 0.004 ? 0 : Math.min(1, maior / ABERTA);
      }
      // telhado e frente: só somem depois que ele passou pela porta, e voltam quando ele chega nela pra sair
      const passou = eu && p.z < frente(c) - 0.3;
      const vai = (s: { value: number }, some: boolean) => (s.value = some ? Math.min(1, s.value + dt * 3.4) : Math.max(0, s.value - dt * 3.4));
      vai(v.someAlto, passou);
      if (v.someMeio !== v.someAlto) vai(v.someMeio, passou && !emCima);
      v.alto.visible = v.someAlto.value < 0.99;
      v.meio.visible = v.someMeio.value < 0.99;
      for (const f of v.folhas) f.o.visible = v.meio.visible;
      this.mostra(v, v.abre > 0 || v.someAlto.value > 0 || eu, eu && (emCima || this.altura > 0.6));
    }
    if (!this.dentro) (this.andar = 0), (this.altura = 0);
    return som;
  }
  private mostra(v: CasaViva, terreo: boolean, cima: boolean) {
    v.dentro[0].visible = terreo;
    if (v.dentro[1]) v.dentro[1].visible = cima;
    for (const f of v.fogos) f.t.power = (f.andar ? cima : terreo) ? f.power : 0;
  }
  // clicou numa casa por fora: a casa que está embaixo do cursor
  raio(o: THREE.Vector3, d: THREE.Vector3): Casa | null {
    let best: Casa | null = null, bt = 1e9;
    for (const v of this.l) {
      if (v === this.dentro) continue;
      const { c } = v, lo = [c.x - c.W / 2, 0, c.z - c.D / 2], hi = [c.x + c.W / 2, v.topo - 1, frente(c)], q = [o.x, o.y, o.z], e = [d.x, d.y, d.z];
      let t0 = 0, t1 = 1e9;
      for (let i = 0; i < 3; i++) {
        const a = (lo[i] - q[i]) / (e[i] || 1e-9), b = (hi[i] - q[i]) / (e[i] || 1e-9);
        (t0 = Math.max(t0, Math.min(a, b))), (t1 = Math.min(t1, Math.max(a, b)));
      }
      if (t0 < t1 && t0 < bt) (bt = t0), (best = c);
    }
    return best;
  }
}
