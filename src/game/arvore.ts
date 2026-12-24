import * as THREE from "three";

// A cena tem uns 10 mil objetos (mapas guardados, ossos de quem está longe) e o three recalcula a posição de todos a cada
// quadro, até dos escondidos. Aqui só se anda pelo que está visível, e só se refaz a conta de quem mudou de lugar.
type Leve = THREE.Object3D & { __v?: Float64Array; __p?: THREE.Object3D | null; __pulou?: boolean; __sujo?: boolean };
const padrao = THREE.Object3D.prototype.updateMatrixWorld, compoe = THREE.Object3D.prototype.updateMatrix;
// conta feita por fora (mover, medir, desfazer): a próxima passada confere de novo
THREE.Object3D.prototype.updateMatrix = function (this: Leve) {
  compoe.call(this);
  this.__sujo = true;
};

function mudou(o: Leve): boolean {
  const { position: p, quaternion: q, scale: s } = o;
  let v = o.__v;
  if (!v) (v = o.__v = new Float64Array(10)), (v[0] = NaN);
  if (o.__p === o.parent && v[0] === p.x && v[1] === p.y && v[2] === p.z && v[3] === q.x && v[4] === q.y && v[5] === q.z && v[6] === q.w && v[7] === s.x && v[8] === s.y && v[9] === s.z) return false;
  o.__p = o.parent;
  (v[0] = p.x), (v[1] = p.y), (v[2] = p.z), (v[3] = q.x), (v[4] = q.y), (v[5] = q.z), (v[6] = q.w), (v[7] = s.x), (v[8] = s.y), (v[9] = s.z);
  return true;
}
function anda(o: Leve, force: boolean) {
  if (!o.visible) {
    if (force) o.__pulou = true; // o pai andou enquanto ele estava escondido: acerta quando voltar
    return;
  }
  if (o.__pulou) (force = true), (o.__pulou = false);
  // corpo com ossos, câmera: têm a conta própria deles
  if (o.updateMatrixWorld !== padrao) return o.updateMatrixWorld(force);
  if (o.matrixAutoUpdate && (mudou(o) || o.__sujo)) compoe.call(o), (o.__sujo = false);
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    else o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  const c = o.children;
  for (let i = 0; i < c.length; i++) anda(c[i], force);
}
export function arvoreLeve(scene: THREE.Scene) {
  scene.updateMatrixWorld = (force = false) => {
    const c = scene.children; // a cena mesma nunca sai do lugar
    for (let i = 0; i < c.length; i++) anda(c[i], force);
  };
}
