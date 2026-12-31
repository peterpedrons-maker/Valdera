import * as THREE from "three";
import { Articulation, HERO_SPRINGS } from "./articulation";
import { ARMAS_CHEFES } from "./armas-chefes";
import type { Def, V3 } from "./bichos/base";
import { ARMA, OUTRA } from "./bichos/figura";
import { enxuga } from "./enxuga";
import { adiantarCorpo, esculpir } from "./escultor";
import { FIGURINOS, chefeEq } from "./figurinos";
import { faceLook } from "./gear";
import { CapeWind } from "./jiggle";
import { EMPTY_PARTS, HEAD_TOP_Y, Rig, type Geo } from "./rig";
import { mv } from "./bichos/base";
import { sculpt } from "./sculpt";

// Chefe de forma humana no corpo do personagem: mesmo esqueleto, rosto pintado, mão com dedos, roupa em camadas,
// capa com vento. A pose continua sendo a de `figura.ts` (15 ossos simples, um gesto por golpe): aqui ela é
// passada pro esqueleto fino, com a torção do tronco repartida na coluna e o pé sempre plantado no chão.
export const temFigurino = (id: string) => id in FIGURINOS;
const LOD = 1.12;
const ID = new THREE.Quaternion(), Q = new THREE.Quaternion(), V = new THREE.Vector3();
const EU = new THREE.Euler();
// ossos da figura → ossos do herói, com a parte do giro que cada um leva
const MAPA: [number, [string, number][]][] = [
  [0, [["hips", 1]]],
  [1, [["spine", 0.34], ["spine2", 0.33], ["chest", 0.33]]],
  [2, [["neck", 0.35], ["head", 0.65]]],
  [3, [["clavicleL", 0.14], ["upperArmL", 0.86]]],
  [4, [["foreArmL", 1]]],
  [5, [["clavicleR", 0.14], ["upperArmR", 0.86]]],
  [6, [["foreArmR", 1]]],
  [7, [["thighL", 1]]],
  [8, [["shinL", 1]]],
  [9, [["thighR", 1]]],
  [10, [["shinR", 1]]],
];
const LEVE = { ver: 0.25, erro: 0.004, sombra: 0.05 };
const pecas = new Map<string, { geo: Geo | null }[]>();
// arma, escudo e membros a mais: cada um esculpido em volta do próprio osso
function soltas(id: string, def: Def) {
  let l = pecas.get(id);
  if (!l) {
    const A = ARMAS_CHEFES[id];
    l = def.bones.map((b, i) => {
      if (i === ARMA && A?.R) return { geo: enxuga(A.R(), LEVE) };
      if (i === OUTRA && A?.L) return { geo: enxuga(A.L(), LEVE) };
      if (i !== ARMA && i !== OUTRA && i <= OUTRA) return { geo: null };
      const o: V3 = [-b.at[0], -b.at[1], -b.at[2]], p = b.prims.map((q) => mv(q, o));
      return { geo: p.length < 2 && i <= OUTRA ? null : enxuga(sculpt(p, 0.0105, 0.34, { texFn: def.tex, tie: 0.003 }), LEVE) };
    });
    pecas.set(id, l);
  }
  return l;
}
export function preparaCorpo(id: string, def: Def) {
  soltas(id, def);
  const f = FIGURINOS[id];
  adiantarCorpo(f.app, chefeEq(id), LOD);
}

export class CorpoHeroi {
  rig: Rig;
  ready = false;
  private art: Articulation;
  private cape: CapeWind;
  private k: number;
  private solto: (THREE.Object3D | null)[] = [];
  private foot = { L: new THREE.Vector3(), R: new THREE.Vector3() };
  private y = 0;
  private quadril = new THREE.Vector3();
  private base = 1;
  private turn = 0;
  private f;
  constructor(root: THREE.Object3D, private def: Def, id: string, mat: THREE.Material, body?: string) {
    if (!(id in FIGURINOS) && body) id = body; // corpo emprestado, sem figurino seu: veste o do dono do corpo
    const f = (this.f = FIGURINOS[id]), eq = chefeEq(id), rig = (this.rig = new Rig({ parts: EMPTY_PARTS, face: f.rosto !== false, material: mat, weaponMaterial: mat }));
    this.k = (def.top / HEAD_TOP_Y) * 0.97;
    rig.group.scale.setScalar(this.k);
    root.add(rig.group);
    this.quadril.copy(rig.bones.hips.position);
    // porte de chefe: peito e ombro mais largos, cabeça menor em relação ao corpo que a do herói
    const p = f.porte ?? 1.1, B = rig.bones;
    B.chest.scale.set(p, 1 + (p - 1) * 0.3, 1 + (p - 1) * 0.7);
    B.neck.scale.set(1 / p, 1 / (1 + (p - 1) * 0.3), 1 / (1 + (p - 1) * 0.7));
    B.head.scale.setScalar(f.cabeca ?? 1.2);
    for (const b of ["handL", "handR"]) B[b].scale.setScalar(1.14);
    this.art = new Articulation(B, { springs: HERO_SPRINGS, fingers: true, pads: true });
    this.cape = new CapeWind([["cape1", "cape2", "cape3", "cape4", "cape5"].map((b) => B[b]), ["scarf1", "scarf2", "scarf3", "scarf4", "scarf5"].map((b) => B[b])]);
    esculpir(f.app, eq, LOD, false, (g) => {
      rig.setGeometry(g);
      rig.face?.setLook(faceLook(f.app, eq));
      this.ready = true;
    });
    // o que se segura e os braços a mais, no tamanho que tinham na figura
    const l = soltas(id, def), s = 1 / this.k;
    def.bones.forEach((b, i) => {
      const g = l[i].geo;
      if (!g) return void (this.solto[i] = null);
      const m = new THREE.Mesh(g, mat), o = new THREE.Group();
      m.castShadow = true;
      o.add(m);
      this.solto[i] = o;
      if (i === ARMA || i === OUTRA) {
        // a ponta é o vértice mais longe do punho; o rastro começa na metade
        const P = g.attributes.position, b = new THREE.Vector3();
        for (let j = 0; j < P.count; j++) if (V.fromBufferAttribute(P, j).lengthSq() > b.lengthSq()) b.copy(V);
        if (b.length() > 0.45) this.fio.push([m, b.clone().multiplyScalar(0.45), b]);
      }
      if (i === ARMA || i === OUTRA) {
        o.scale.setScalar(s / (1.14 * p));
        o.position.set(0, -0.062, 0.012);
        B[i === ARMA ? "handR" : "handL"].add(o);
      } else if (this.solto[b.parent]) {
        const pa = def.bones[b.parent].at;
        o.position.set(b.at[0] - pa[0], b.at[1] - pa[1], b.at[2] - pa[2]);
        this.solto[b.parent]!.add(o);
      } else {
        o.scale.setScalar(s / p);
        B.chest2.add(o);
      }
    });
  }
  // `B`: os ossos simples já posados neste quadro; `root`: o corpo todo (pulo, giro, tombo)
  pose(dt: number, B: THREE.Bone[], root: THREE.Object3D, facing: number, speed: number, turn: number, dead: boolean, bravo: boolean) {
    const R = this.rig.bones, s = 1 / this.k, p = this.f.porte ?? 1.1;
    R.hips.position.copy(this.quadril); // a respiração desce o quadril a partir daqui, a cada quadro
    for (const [i, l] of MAPA) for (const [b, w] of l) R[b].quaternion.copy(w === 1 ? B[i].quaternion : Q.copy(ID).slerp(B[i].quaternion, w));
    // tornozelo: a sola procura o chão
    for (const [q, a, b] of [["L", 7, 8], ["R", 9, 10]] as const) R["foot" + q].quaternion.copy(Q.copy(B[a].quaternion).multiply(B[b].quaternion).invert()).slerp(ID, dead ? 1 : 0.25);
    R.handR.quaternion.copy(ID), R.handL.quaternion.copy(ID);
    // parado ou andando devagar: pé separado, joelho dobrado e peito aberto, pronto pra luta
    this.base += ((dead || this.f.flutua ? 0 : 1) - this.base) * Math.min(1, dt * 5);
    const b = this.base * (1 - Math.min(1, speed / 3)), giraX = (n: string, x: number, y: number, z: number) => R[n].quaternion.multiply(Q.setFromEuler(EU.set(x * b, y * b, z * b)));
    giraX("thighL", -0.2, 0.16, 0.13), giraX("shinL", 0.3, 0, 0), giraX("footL", -0.1, 0.1, -0.13), giraX("thighR", 0.02, -0.2, -0.16), giraX("shinR", 0.16, 0, 0), giraX("footR", -0.16, -0.1, 0.16);
    giraX("upperArmL", 0.05, 0, 0.13), giraX("upperArmR", 0.05, 0, -0.13), giraX("chest", 0, -0.1, 0), giraX("head", 0, 0.1, 0);
    this.art.handR = this.solto[ARMA] ? "grip" : "relax";
    this.art.handL = this.solto[OUTRA] ? "grip" : this.f.maos ?? "relax";
    this.art.tight += ((bravo ? 0.6 : 0) - this.art.tight) * Math.min(1, dt * 8);
    this.art.preUpdate(dt, dead ? 0 : 1);
    this.solto.forEach((o, i) => {
      if (!o) return;
      o.quaternion.copy(B[i].quaternion);
      if (i > OUTRA && this.def.bones[i].parent === 1) {
        // membro solto (mãos de Morvan, segundo par de braços): na mesma altura em volta do peito
        V.copy(B[i].position);
        o.position.set((V.x * s) / p, ((V.y + 1.02 - 1.42) * s + 0.09) / 1, V.z * s);
      }
    });
    const g = this.rig.group;
    g.position.y = 0;
    root.updateMatrixWorld(true);
    // o pé mais baixo encosta no chão: agachar dobra o joelho em vez de afundar o corpo
    if (!dead && !this.f.flutua) {
      const inv = root.matrixWorld.clone().invert(), y = (["L", "R"] as const).map((q) => Math.min(R["foot" + q].getWorldPosition(this.foot[q]).applyMatrix4(inv).y - 0.075 * this.k, R["toe" + q].getWorldPosition(V).applyMatrix4(inv).y - 0.05 * this.k));
      const want = -Math.min(y[0], y[1]) - Math.min(0, root.position.y);
      this.y += (THREE.MathUtils.clamp(want, -0.7, 0.7) - this.y) * Math.min(1, dt * 22 + (dt < 0.001 ? 1 : 0));
    } else this.y += (0 - this.y) * Math.min(1, dt * 8);
    g.position.y = this.y;
    root.updateMatrixWorld(true);
    this.art.postUpdate(dt);
    this.turn = THREE.MathUtils.clamp(turn / Math.max(dt, 1e-3), -6, 6);
    this.cape.update(dt, facing, Math.min(6, speed), 0, this.turn, dead ? 1 : 0);
    this.rig.face?.update(dt, dead ? "hurt" : bravo ? "angry" : "neutral");
  }
  // começo e fim da lâmina (ou do pau, ou do que ele segura) de cada mão, no mundo
  pontas(): [THREE.Vector3, THREE.Vector3][] {
    return this.fio.map(([m, a, b], i) => { const [p, q] = (this.fioM[i] ??= [new THREE.Vector3(), new THREE.Vector3()]); return [m.localToWorld(p.copy(a)), m.localToWorld(q.copy(b))]; });
  }
  private fio: [THREE.Object3D, THREE.Vector3, THREE.Vector3][] = [];
  private fioM: [THREE.Vector3, THREE.Vector3][] = [];
  grita(t: number) {
    this.rig.face?.flash("shout", t);
  }
  dor() {
    this.rig.face?.flash("hurt", 0.3);
  }
  get rosto() {
    return this.rig.face?.mesh ?? null;
  }
}
