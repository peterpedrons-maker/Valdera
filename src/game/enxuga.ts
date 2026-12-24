import * as THREE from "three";
import { MeshoptSimplifier as S } from "meshoptimizer/meshopt_simplifier.module.js";

// A escultura sai com triângulo do tamanho de um pixel ou menor: um herói tem 110 mil e aparece com uns 120 pixels de
// altura. Aqui ela perde os que não fazem diferença na tela (o erro máximo é uma fração do corpo) e ganha uma versão bem
// leve só pra sombra. As duas moram no mesmo índice, uma depois da outra: `drawRange` é a de ver, `userData.sombra` a da sombra.
type Geo = THREE.BufferGeometry;
let pronto = false;
S.useExperimentalFeatures = true;
export const enxugador = S.ready.then(() => void (pronto = true)).catch(() => {});

export interface Enxuga { indice: Uint32Array; ver: number; sombra: [number, number] }
// erro = parte do tamanho do corpo que a superfície pode sair do lugar
export function enxuga(g: Geo, o: { ver?: number; erro?: number; sombra?: number } = {}): Geo {
  const pos = g.attributes.position as THREE.BufferAttribute | undefined;
  if (!pronto || !S.supported || !pos || g.userData.sombra || g.groups.length) return g;
  const n = pos.count, idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  if (idx.length < 3000) return g;
  const P = pos.array as Float32Array, nor = g.attributes.normal, col = g.attributes.color;
  // cor e normal pesam: a divisa entre dois panos e o vinco não podem escorregar
  const A = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    if (nor) (A[i * 6] = nor.getX(i)), (A[i * 6 + 1] = nor.getY(i)), (A[i * 6 + 2] = nor.getZ(i));
    if (col) (A[i * 6 + 3] = col.getX(i)), (A[i * 6 + 4] = col.getY(i)), (A[i * 6 + 5] = col.getZ(i));
  }
  const tres = (k: number) => Math.max(1, Math.floor((idx.length * k) / 3)) * 3;
  const [ver] = S.simplifyWithAttributes(idx, P, 3, A, 6, [0.25, 0.25, 0.25, 1, 1, 1], null, tres(o.ver ?? 0.2), o.erro ?? 0.004);
  const [som] = S.simplify(ver, P, 3, tres(o.sombra ?? 0.035), 0.03, ["Prune"]);
  // joga fora os vértices que sobraram
  const tudo = new Uint32Array(ver.length + som.length);
  tudo.set(ver), tudo.set(som, ver.length);
  const [novo, usados] = S.compactMesh(tudo), out = new THREE.BufferGeometry();
  for (const [nome, at] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const k = at.itemSize, src = at.array, dst = new (src.constructor as Float32ArrayConstructor)(usados * k);
    for (let i = 0; i < n; i++) { const j = novo[i]; if (j !== 0xffffffff) for (let q = 0; q < k; q++) dst[j * k + q] = src[i * k + q]; }
    out.setAttribute(nome, new THREE.BufferAttribute(dst, k, at.normalized));
  }
  out.setIndex(new THREE.BufferAttribute(usados < 65536 ? new Uint16Array(tudo) : tudo, 1));
  marca(out, ver.length, som.length);
  return out;
}
export function marca(g: Geo, ver: number, som: number) {
  g.setDrawRange(0, ver);
  g.userData.ver = ver;
  g.userData.sombra = som;
}
// na passada da sombra, troca o pedaço do índice (só quem tem a versão leve)
export function ligaSombraLeve() {
  THREE.Object3D.prototype.onBeforeShadow = function (_r, _o, _c, _s, g: Geo) {
    const s = g.userData.sombra as number | undefined;
    if (s) g.setDrawRange(g.userData.ver as number, s);
  } as THREE.Object3D["onBeforeShadow"];
  THREE.Object3D.prototype.onAfterShadow = function (_r, _o, _c, _s, g: Geo) {
    if (g.userData.sombra) g.setDrawRange(0, g.userData.ver as number);
  } as THREE.Object3D["onAfterShadow"];
}
