import * as THREE from "three";
import type { Rig } from "./rig";

// Esqueleto à mostra: a ferramenta de conferir animação. Lado esquerdo azul, lado direito vermelho, coluna clara; o que está
// atrás do corpo escurece e o que está na frente cobre, então se lê num olhar qual braço e qual perna passam por cima.
// Cada osso comprido aparece como é no boneco: dois pedaços, com a junta do meio menor (é nela que o membro torce e arqueia).
const L = "#2f80ff", R = "#ff3a30", C = "#c9bd9e";
type Seg = [de: string, ate: string, cor: string, raio: number];
const membro = (s: "L" | "R", c: string): Seg[] => [
  ["chest2", `clavicle${s}`, c, 0.016], [`clavicle${s}`, `upperArm${s}`, c, 0.02],
  [`upperArm${s}`, `upperArm${s}2`, c, 0.027], [`upperArm${s}2`, `foreArm${s}`, c, 0.024], [`foreArm${s}`, `foreArm${s}2`, c, 0.022], [`foreArm${s}2`, `hand${s}`, c, 0.019],
  [`hand${s}`, `fing${s}1`, c, 0.022], [`fing${s}1`, `fing${s}2`, c, 0.013], [`hand${s}`, `thumb${s}`, c, 0.012],
  ["hips", `thigh${s}`, c, 0.022], [`thigh${s}`, `thigh${s}2`, c, 0.034], [`thigh${s}2`, `shin${s}`, c, 0.03], [`shin${s}`, `shin${s}2`, c, 0.027], [`shin${s}2`, `foot${s}`, c, 0.022], [`foot${s}`, `toe${s}`, c, 0.022],
];
const SEGS: Seg[] = [["hips", "spine", C, 0.034], ["spine", "spine2", C, 0.03], ["spine2", "chest", C, 0.03], ["chest", "chest2", C, 0.034], ["chest2", "neck", C, 0.028], ["neck", "neck2", C, 0.02], ["neck2", "head", C, 0.02], ...membro("L", L), ...membro("R", R)];
const JUNTA: [string, string, number][] = [["hips", C, 0.055], ["chest2", C, 0.045], ...(["L", "R"] as const).flatMap((s): [string, string, number][] => { const c = s === "L" ? L : R; return [[`upperArm${s}`, c, 0.042], [`upperArm${s}2`, c, 0.031], [`foreArm${s}`, c, 0.04], [`foreArm${s}2`, c, 0.027], [`hand${s}`, c, 0.036], [`thigh${s}`, c, 0.048], [`thigh${s}2`, c, 0.037], [`shin${s}`, c, 0.046], [`shin${s}2`, c, 0.033], [`foot${s}`, c, 0.038], [`toe${s}`, c, 0.028]]; })];

export class Esqueleto {
  group = new THREE.Group();
  private osso: THREE.InstancedMesh;
  private bola: THREE.InstancedMesh;
  private cab: THREE.Mesh;
  private nariz: THREE.Mesh;
  constructor(private rig: Rig, scene: THREE.Object3D) {
    const mat = () => new THREE.MeshLambertMaterial({ color: "#ffffff" });
    this.osso = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 1, 1, 10).translate(0, 0.5, 0), mat(), SEGS.length);
    this.bola = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat(), JUNTA.length);
    this.cab = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat());
    this.nariz = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 10).rotateX(Math.PI / 2), mat());
    for (const m of [this.osso, this.bola, this.cab, this.nariz]) (m.frustumCulled = false), (m.castShadow = true), this.group.add(m);
    scene.add(this.group);
  }
  ver(on: boolean) {
    this.group.visible = on;
    this.corpo(!on);
  }
  // chamar depois de o corpo já estar na pose do quadro
  update(cam: THREE.Camera) {
    if (!this.group.visible) return;
    const B = this.rig.bones, a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), cor = new THREE.Color();
    this.rig.group.updateMatrixWorld(true);
    const k = this.rig.group.scale.x, meio = B.spine2.getWorldPosition(new THREE.Vector3()), olho = cam.getWorldDirection(new THREE.Vector3());
    const tom = (c: string, p: THREE.Vector3) => cor.set(c).multiplyScalar(THREE.MathUtils.clamp(0.82 - d.copy(p).sub(meio).dot(olho) * 1.5, 0.3, 1.12)); // atrás escurece
    SEGS.forEach(([x, z, c, r], i) => {
      B[x].getWorldPosition(a), B[z].getWorldPosition(b), d.copy(b).sub(a);
      const n = d.length();
      this.osso.setMatrixAt(i, m.compose(a, q.setFromUnitVectors(y, d.divideScalar(Math.max(n, 1e-5))), s.set(r * k, n, r * k)));
      this.osso.setColorAt(i, tom(c, a.lerp(b, 0.5)));
    });
    JUNTA.forEach(([x, c, r], i) => {
      B[x].getWorldPosition(a);
      this.bola.setMatrixAt(i, m.compose(a, q.identity(), s.setScalar(r * k)));
      this.bola.setColorAt(i, tom(c, a));
    });
    this.osso.instanceMatrix.needsUpdate = this.bola.instanceMatrix.needsUpdate = true;
    this.osso.instanceColor!.needsUpdate = this.bola.instanceColor!.needsUpdate = true;
    // cabeça: bola com o nariz, pra ver pra onde olha
    B.head.getWorldQuaternion(q);
    this.cab.position.copy(B.head.localToWorld(a.set(0, 0.12, 0))), this.cab.quaternion.copy(q), this.cab.scale.set(0.135 * k, 0.165 * k, 0.145 * k);
    this.nariz.position.copy(B.head.localToWorld(b.set(0, 0.1, 0.135))), this.nariz.quaternion.copy(q);
    (this.cab.material as THREE.MeshLambertMaterial).color.copy(tom(C, a)), (this.nariz.material as THREE.MeshLambertMaterial).color.set("#ffb02a");
  }
  dispose() {
    this.group.removeFromParent();
    this.corpo(true);
  }
  // só a pele some: a arma e o escudo continuam na mão do esqueleto
  private corpo(on: boolean) {
    this.rig.material.visible = on;
    if (this.rig.face) this.rig.face.mesh.visible = on;
  }
}
