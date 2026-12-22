import * as THREE from "three";
import { buildPartPrims } from "./gear";
import { terrainH } from "../sim/terrain";
import { ITEM_TPL } from "../sim/data/items";
import { animeMaterial } from "./materials";
import { shieldGeometry, weaponGeometry } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, sculpt, type Prim } from "./sculpt";

// Ícones dos itens: em vez de desenho à parte, cada item é o PRÓPRIO modelo do jogo
// fotografado de perto (a espada da mochila é a mesma que aparece na mão).

const GOLD = "#e8b84a";
markShiny(1, GOLD);
const N = (p: Prim[], vx = 0.013) => sculpt(p, vx, 0.3);
const potion = (c: string, big: boolean) => {
  const r = big ? 0.15 : 0.12;
  return N([
    ell([0, 0, 0], [r, r, r], c, 0.02), cone([0, 0.07, 0], [0, 0.2, 0], 0.05, 0.045, "#cfd8dc", 0.02), ring([0, 0.2, 0], 0.045, 0.015, "#cfd8dc", 0.005),
    cone([0, 0.2, 0], [0, 0.26, 0], 0.035, 0.04, "#8a5a34", 0.004), paint(ell([-0.055, 0.055, 0.1], [0.024, 0.036, 0.05], "#ffffff")),
    ...(big ? [ring([0, 0.09, 0], 0.07, 0.013, GOLD, 0.003)] : []),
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
  mochila: () =>
    N([
      box([0, 0, 0], [0.17, 0.18, 0.1], "#7a4c2c", 0.07, [0, 0, 0], 0.02), box([0, 0.09, 0.04], [0.178, 0.1, 0.09], "#5e3820", 0.05, [0, 0, 0], 0.004), box([0, -0.07, 0.1], [0.1, 0.06, 0.05], "#6a4226", 0.03, [0, 0, 0], 0.004),
      box([0.08, 0.02, 0.135], [0.018, 0.05, 0.012], "#c9a25a", 0.006), box([-0.08, 0.02, 0.135], [0.018, 0.05, 0.012], "#c9a25a", 0.006), ring([0, 0.2, 0], 0.05, 0.014, "#5e3820", 0.004),
    ]),
};

function geometryOf(id: string): THREE.BufferGeometry | null {
  if (MISC[id]) return MISC[id]();
  const t = ITEM_TPL[id];
  if (!t) return null;
  if (t.weaponVisual) return weaponGeometry(t.weaponVisual.type, t.weaponVisual.variant).clone().rotateX(-Math.PI / 2).rotateZ(-0.78);
  if (t.shieldVisual !== undefined) return shieldGeometry(t.shieldVisual).clone().rotateY(-Math.PI / 2 + 0.35);
  if (t.visual) {
    const turn = { head: 0.5, chest: 0.35, shoulders: 0.6, hands: 0.9, legs: 0.5, feet: 0.9 }[t.slot as "head"] ?? 0.4;
    return N(buildPartPrims(t.visual), 0.0105).rotateY(turn);
  }
  return null;
}

export class Icons {
  private r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(12, 1, 0.05, 100);
  private mat = animeMaterial({ char: true });
  private cache = new Map<string, string>();

  constructor() {
    this.r.setSize(96, 96);
    const sun = new THREE.DirectionalLight("#fff0d8", 2.3);
    sun.position.set(-4, 9, 8);
    this.scene.add(new THREE.HemisphereLight("#e4ecff", "#7a6a58", 1.6), sun, sun.target);
  }
  // tinge de bronze/ferrugem os itens das faixas que usam o mesmo modelo
  get(id: string): string {
    const hit = this.cache.get(id);
    if (hit !== undefined) return hit;
    const g = geometryOf(id);
    let url = "";
    if (g) {
      const m = new THREE.Mesh(g, this.mat);
      g.computeBoundingBox();
      const c = g.boundingBox!.getCenter(new THREE.Vector3()), s = g.boundingBox!.getSize(new THREE.Vector3());
      m.position.copy(c).negate();
      m.frustumCulled = false;
      const faixa = ITEM_TPL[id]?.faixa;
      this.mat.color.set(faixa === "Bronze" ? "#e8b070" : faixa === "Enferrujado" && ITEM_TPL[id].kind !== "armor" ? "#d8b8a0" : "#ffffff");
      this.scene.add(m);
      const y = terrainH(0, 0), d = (Math.max(s.x, s.y) * 0.55) / Math.tan(THREE.MathUtils.degToRad(6)) + s.z;
      this.cam.position.set(0, y, d);
      this.cam.lookAt(0, y, 0);
      this.r.render(this.scene, this.cam);
      url = this.r.domElement.toDataURL();
      this.scene.remove(m);
    }
    this.cache.set(id, url);
    return url;
  }
  dispose() {
    this.r.dispose();
  }
}
