import * as THREE from "three";
import { box, C, type House, type HouseOpts, house, PAREDE, pc, roof, sign, spire, wall } from "./kit";
import { ivyPatch, placed } from "./flora";
import { DETAIL } from "./detail";
import { interior } from "./interiores";
import { animeMaterial } from "./materials";
import { merge } from "./props";
import { SURF } from "./surface";
import { lathe, smooth, type Site } from "./village";
import type { Torch } from "./world";
import { CASAS, type Casa, dentroDe, type TipoCasa } from "../sim/data/casas";

// CASAS ONDE SE ENTRA, sem tela de carregar: o lado de dentro já está montado no lugar. Cada casa são quatro partes:
//   casca  fundo, lados e a mureta da frente: sempre na tela
//   alto   telhado, andar de cima e o resto da frente: some pontilhado com o jogador dentro
//   porta  gira sozinha quando ele chega perto
//   dentro assoalho, móveis e fogo: só se desenha com a porta aberta ou com ele lá dentro
// Casa nova: planta em sim/data/casas.ts, fachada aqui em FACHADA e os móveis em interiores.ts.
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
export interface CasaViva {
  c: Casa;
  alto: THREE.Group;
  dentro: THREE.Group;
  porta: THREE.Object3D;
  some: { value: number };
  luzes: V3[];
  fogos: { t: Torch; power: number }[];
  topo: number;
  abre: number; // 0 fechada, 1 aberta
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
type Fachada = Omit<HouseOpts, "w" | "d" | "door" | "oca">;
const FACHADA: Record<TipoCasa, Fachada> = {
  taverna: { floors: 2, h: 2.45, roof: "telha", walls: "enxaimel", color: C.cream, dormers: [2.9], chimney: [1.5, -1.9], shutter: "#3f6670", seed: 3, rise: 2.6, moss: 0.35 },
  ferraria: { h: 2.9, roof: "ardosia", walls: "pedra", chimney: [-2.5, -1.9], shutter: "#5c4634", seed: 5, flowers: false, rise: 2.5, moss: 0.6, porch: { x: 2, w: 2.5, d: 1.3 } },
  botica: { h: 2.5, roof: "palha", walls: "reboco", color: C.white, chimney: [2.5, -1.4], shutter: "#6d7f4a", seed: 8, rise: 2.6, moss: 0.5 },
  armazem: { h: 2.7, roof: "ardosia", walls: "pedra", shutter: "#4a5a7a", seed: 13, flowers: false, rise: 2.4, moss: 0.3 },
  gravador: { h: 2.6, roof: "verde", walls: "enxaimel", color: C.rose, turn: true, shutter: "#4a5a7a", seed: 14, rise: 2.8, chimney: [2.1, -1.4] },
  capela: { h: 3.8, roof: "ardosia", walls: "cantaria", turn: true, rise: 3.0, seed: 6, flowers: false, shutter: null },
  lar: { h: 2.6, roof: "telhaVelha", walls: "pedra", chimney: [1, -2.4], shutter: "#4a6a5a", seed: 24, rise: 2.6, moss: 0.8 },
  joalheria: { floors: 2, h: 2.45, roof: "verde", walls: "enxaimel", color: C.sage, chimney: [2.7, -1.0], shutter: "#7a3a2e", seed: 27, rise: 2.5, moss: 0.3, dormers: [1.6] },
  padaria: { h: 2.6, roof: "telhaVelha", walls: "enxaimel", color: C.ochre, turn: true, chimney: [2, -1.9], shutter: "#7a3a2e", seed: 29, rise: 2.8, moss: 0.4 },
  guarda: { h: 2.6, roof: "lasca", walls: "pedra", chimney: [-1, -1.6], shutter: "#2f4f8a", seed: 33, rise: 2.4, flowers: false, moss: 0.4 },
  cabana: { h: 2.4, roof: "lasca", walls: "reboco", color: C.sage, shutter: "#7a3a2e", seed: 25, rise: 2.0, chimney: [0, -1.6], flowers: false, moss: 0.8 },
  sitio: { h: 2.9, roof: "telha", walls: "enxaimel", color: C.cream, dormers: [0.2], chimney: [1, -2.2], shutter: "#3e6478", seed: 21, rise: 3.0, moss: 0.35 },
};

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
    for (const s of [-1, 1]) {
      alto.push(wall(0.7, 3.3, 0.9, SURF.cantaria, "#8c857c", C.cutT, [s * 3.02, 1.65, zf + 0.1], 0.05), pc(box(0.86, 0.3, 1.1, 0.06), C.cut, [s * 3.02, 3.35, zf + 0.1], { r: [0.35, 0, 0], surf: SURF.pedra, top: C.cutT }));
      alto.push(pc(box(0.7, 1.7, 0.08), "#2f55a8", [s * 1.8, 2.35, zf + 0.08], { surf: SURF.pano, top: "#4a74c8" }), pc(box(0.8, 0.09, 0.1), C.gold, [s * 1.8, 3.2, zf + 0.1], { tex: 0, top: C.goldT }), pc(new THREE.SphereGeometry(0.15, 10, 8), C.gold, [s * 1.8, 2.5, zf + 0.13], { tex: 0, s: [1, 1, 0.3], top: C.goldT }));
    }
    // sol dourado no frontão
    alto.push(pc(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 18).rotateX(Math.PI / 2), C.gold, [0, 6.05, zf + 0.12], { surf: SURF.ferro, top: C.goldT }));
    for (let i = 0; i < 12; i++) alto.push(pc(new THREE.ConeGeometry(0.08, 0.3, 4), C.gold, [Math.sin(i * 0.5236) * 0.5, 6.05 + Math.cos(i * 0.5236) * 0.5, zf + 0.12], { r: [0, 0, -i * 0.5236], tex: 0, top: C.goldT }));
    // torre sineira, encostada no fundo da nave
    const tz = -c.D / 2 - 1.45;
    casca.push(wall(2.7, 9.6, 2.7, SURF.cantaria, "#8c857c", C.cutT, [0, 4.8, tz], 0.06), wall(3.0, 0.24, 3.0, SURF.pedra, C.cut, C.cutT, [0, 9.7, tz], 0.05));
    for (const a of [-1, 1]) for (const b of [-1, 1]) casca.push(wall(0.5, 1.7, 0.5, SURF.pedra, C.cut, C.cutT, [a * 1.1, 10.6, tz + b * 1.1], 0.05));
    casca.push(smooth(lathe([[0.001, 0.75], [0.16, 0.72], [0.3, 0.5], [0.36, 0.18], [0.5, 0.0], [0.44, 0.0]], 16), "#a87a34", [0, 10.2, tz], 1, "#ecc56a", DETAIL.metal), wall(3.0, 0.22, 3.0, SURF.pedra, C.cut, C.cutT, [0, 11.5, tz], 0.05));
    casca.push(spire(2.2, 3.4, 4, "ardosia", [0, 11.6, tz], 4, Math.PI / 4), pc(new THREE.SphereGeometry(0.17, 10, 8), C.gold, [0, 15.1, tz], { surf: SURF.ferro, top: C.goldT }));
  }
}

export function montaCasas(S: Site): CasaViva[] {
  return CASAS.map((c) => {
    const px = c.porta - c.x, w = c.W + PAREDE, d = c.D + PAREDE, F = FACHADA[c.tipo], pl = PLACA[c.tipo];
    const h: House = house({ ...F, w, d, door: px, oca: true });
    const alto = [...h.geo, ...(pl ? sign(px + pl.lado, pl.y ?? 2.35, d / 2, pl.cor, pl.g()) : [])], folhas: Geo[] = [];
    proprio(c, alto, h.casca, folhas);
    const some = { value: 0 }, mat = animeMaterial({ some });
    const raiz = new THREE.Group(), gAlto = new THREE.Group(), gDentro = new THREE.Group();
    raiz.position.set(c.x, -0.05, c.z);
    raiz.add(gAlto, gDentro);
    S.g.add(raiz);
    const malha = (g: Geo[], m: THREE.Material, pai: THREE.Object3D, sombra = true) => {
      const o = new THREE.Mesh(merge(g), m);
      o.castShadow = sombra;
      o.receiveShadow = true;
      o.userData.casa = c;
      pai.add(o);
      return o;
    };
    malha(h.casca, S.mat, raiz);
    malha(alto, mat, gAlto);
    if (folhas.length) malha(folhas, S.leaf, gAlto, false);
    // a porta gira na dobradiça da esquerda
    const porta = malha(h.folha.map((g) => g.translate(-(px - 0.525), 0, -d / 2 + 0.12)), mat, raiz);
    porta.position.set(px - 0.525, 0, d / 2 - 0.12);
    const v: CasaViva = { c, alto: gAlto, dentro: gDentro, porta, some, luzes: [], fogos: [], topo: h.top, abre: 0 };
    const mov = interior(c, (F.floors === 2 ? F.h! : F.h!), (x, y, z) => v.luzes.push([c.x + x, y, c.z + z]), (x, y, z, s, power) => {
      const t = S.flame([c.x + x, y, c.z + z], s, power);
      // a chama passa a ser filha do lado de dentro
      t.flame.position.set(x, y + 0.05, z);
      gDentro.add(t.flame);
      t.light.position.set(c.x + x, y + 0.75, c.z + z + 0.95); // a luz fica na frente do fogo: dentro da coifa ou do tacho ela só estouraria a cor
      v.fogos.push({ t, power });
      t.power = 0;
    });
    malha(mov, S.mat, gDentro).userData.dentro = true;
    gDentro.visible = false;
    // chão batido em volta, sombra de contato, luz das janelas e fumaça
    for (let i = -w / 2; i <= w / 2; i += 1.2) for (const s of [-1, 1]) S.shade(c.x + i, c.z + (s * d) / 2, 1.7, 0.6);
    for (let j = -d / 2; j <= d / 2; j += 1.2) for (const s of [-1, 1]) S.shade(c.x + (s * w) / 2, c.z + j, 1.7, 0.6);
    for (let i = -w / 2 + 0.8; i <= w / 2; i += 1.4) for (let j = -d / 2 + 0.8; j <= d / 2 + 0.6; j += 1.4) S.bare(c.x + i, c.z + j, 1.3);
    S.shade(c.porta, c.z + d / 2 + 0.7, 1.9, 0.6), S.bare(c.porta, c.z + d / 2 + 0.7, 1.6);
    for (const l of h.lamps) S.lamps.push([c.x + l[0], l[1], c.z + l[2]]);
    if (h.smoke) S.smokes.push([c.x + h.smoke[0], h.smoke[1], c.z + h.smoke[2]]);
    return v;
  });
}

// o que fecha quadrado em cada casa: parede sempre; por fora, o que é sólido no alto e na casca; por dentro, os móveis
export function fechaCasas(l: CasaViva[], solidos: (o: THREE.Object3D) => [number, number][], fecha: (x: number, z: number) => void) {
  for (const v of l) {
    const { c } = v;
    for (let x = c.x - c.W / 2; x <= c.x + c.W / 2; x++) for (let z = c.z - c.D / 2; z <= c.z + c.D / 2; z++) if (!dentroDe(c, x, z)) fecha(x, z);
    v.alto.parent!.updateWorldMatrix(true, true);
    for (const [x, z] of solidos(v.dentro)) if (dentroDe(c, x, z)) fecha(x, z);
    v.alto.parent!.traverse((o) => (o.userData.soft = true));
    v.dentro.traverse((o) => (o.userData.soft = true));
    for (const o of [v.alto, ...v.alto.parent!.children.filter((q) => (q as THREE.Mesh).isMesh && q !== v.porta)]) {
      o.traverse((q) => (q.userData.soft = false));
      for (const [x, z] of solidos(o)) if (!dentroDe(c, x, z) && !(x === c.porta && z === c.z + c.D / 2 + 1)) fecha(x, z);
      o.traverse((q) => (q.userData.soft = true));
    }
  }
}

export class Casas {
  dentro: CasaViva | null = null;
  ultima = { x: 0, z: 0 }; // a porta que acabou de mexer
  constructor(private l: CasaViva[]) {}
  // o quadrado do jogador manda; devolve o que se ouve
  update(dt: number, mx: number, mz: number, p: { x: number; z: number }): "abre" | "fecha" | null {
    let som: "abre" | "fecha" | null = null;
    this.dentro = null;
    for (const v of this.l) {
      const { c } = v, dz = p.z - (c.z + c.D / 2), dx = p.x - c.porta, perto = Math.hypot(dx, dz);
      if (Math.abs(p.x - c.x) > 40 || Math.abs(p.z - c.z) > 40) { if (v.dentro.visible) this.apaga(v); continue; }
      const eu = dentroDe(c, mx, mz);
      if (eu) this.dentro = v;
      // porta
      const quer = perto < 1.75 ? 1 : 0;
      if (quer ? v.abre === 0 : v.abre === 1) (som = quer ? "abre" : "fecha"), (this.ultima = { x: c.porta, z: c.z + c.D / 2 });
      v.abre = quer ? Math.min(1, v.abre + dt * 4.5) : Math.max(0, v.abre - dt * 3);
      v.porta.rotation.y = 1.75 * v.abre * (2 - v.abre);
      // telhado
      const k = v.some.value;
      v.some.value = eu ? Math.min(1, k + dt * 5) : Math.max(0, k - dt * 5);
      v.alto.visible = v.some.value < 0.99;
      v.porta.visible = v.alto.visible;
      const ver = v.abre > 0 || v.some.value > 0 || eu;
      if (ver && !v.dentro.visible) {
        v.dentro.visible = true;
        for (const f of v.fogos) f.t.power = f.power;
      } else if (!ver && v.dentro.visible) this.apaga(v);
    }
    return som;
  }
  private apaga(v: CasaViva) {
    v.dentro.visible = false;
    for (const f of v.fogos) f.t.power = 0;
  }
  // clicou numa casa por fora: a casa que está embaixo do cursor
  raio(o: THREE.Vector3, d: THREE.Vector3): Casa | null {
    let best: Casa | null = null, bt = 1e9;
    for (const v of this.l) {
      if (v === this.dentro) continue;
      const { c } = v, lo = [c.x - c.W / 2, 0, c.z - c.D / 2], hi = [c.x + c.W / 2, v.topo - 0.6, c.z + c.D / 2], q = [o.x, o.y, o.z], e = [d.x, d.y, d.z];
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
