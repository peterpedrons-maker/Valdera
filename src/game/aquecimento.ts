import * as THREE from "three";
import { floraAtlas } from "./flora";
import { animeMaterial, toon } from "./materials";
import { SURF, TRI } from "./surface";
import type { VFX } from "./vfx";
import { moldesDaAura } from "./reforco-fx";

// A placa de vídeo monta cada tipo de material na primeira vez que ele aparece, e no PC isso segura a tela. Aqui tudo que
// golpe, chefe ou monstro pode usar aparece uma vez, minúsculo, enquanto a tela de carregar ainda está na frente.
// Material de tipo novo num efeito (transparente, com mapa, de linha…) entra nesta lista.
// Os materiais ficam guardados: quando o último de um tipo é descartado, o programa dele vai junto e seria refeito no golpe seguinte.
const guarda: THREE.Object3D[] = [];
export function aquecimento(at: THREE.Vector3, vfx: VFX): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(1, 1, 1), n = geo.attributes.position.count;
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  for (const [k, q] of [["tex", 1], ["suv", 2], ["shine", 1], ["mid", 1]] as const) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * q), q));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  const map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  map.needsUpdate = true;
  const poe = (o: THREE.Object3D, sombra = false) => {
    o.position.copy(at);
    o.scale.setScalar(1e-4);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = sombra;
    g.add(o);
  };
  const malha = (m: THREE.Material, sombra = false) => poe(new THREE.Mesh(geo, m), sombra);
  const varias = (m: THREE.Material, sombra = false) => {
    const o = new THREE.InstancedMesh(geo, m, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    poe(o, sombra);
  };
  const ossos = (m: THREE.Material) => {
    const o = new THREE.SkinnedMesh(geo, m), b = new THREE.Bone();
    o.add(b);
    o.bind(new THREE.Skeleton([b]));
    poe(o, true);
  };
  const { FrontSide, DoubleSide } = THREE;
  for (const transparent of [true, false])
    for (const vertexColors of [false, true]) for (const side of [FrontSide, DoubleSide]) malha(new THREE.MeshBasicMaterial({ transparent, vertexColors, side, forceSinglePass: true, opacity: transparent ? 0.01 : 1 }));
  for (const side of [FrontSide, DoubleSide]) malha(new THREE.MeshBasicMaterial({ map, transparent: true, side, forceSinglePass: true, opacity: 0.01 }));
  ossos(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01 }));
  { const [a, b] = moldesDaAura(); malha(a), ossos(b); } // aura do reforço: na arma e no corpo
  malha(animeMaterial({ char: true }), true);
  malha(animeMaterial({ vertexColors: false, char: true }), true);
  ossos(animeMaterial({ char: true }));
  ossos(animeMaterial({ char: true, fur: true }));
  // sumindo (morte, furtividade)
  for (const o of [{ char: true }, { char: true, fur: true }]) {
    const m = animeMaterial(o), k = animeMaterial(o);
    m.transparent = k.transparent = true;
    ossos(m), malha(k, true);
  }
  malha(animeMaterial({ char: true, fur: true }), true); // cão solto
  malha(animeMaterial({ vertexColors: false, detail: TRI + SURF.pedra }), true); // estátua
  // folhagem solta (a que não entra em lote): a sombra dela tem programa próprio
  const folha = animeMaterial({ vertexColors: true, leaf: true });
  folha.map = floraAtlas(), folha.alphaTest = 0.45, folha.alphaToCoverage = true;
  malha(folha, true);
  malha(toon("#ffffff"), true);
  malha(animeMaterial(), true);
  malha(animeMaterial({ vertexColors: false }), true);
  varias(animeMaterial(), true);
  varias(new THREE.MeshStandardMaterial({ transparent: true }), true);
  const sp = new THREE.SpriteMaterial({ map, transparent: true, opacity: 0.01 });
  poe(new THREE.Sprite(sp));
  const ln = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.01 });
  poe(new THREE.LineSegments(geo, ln));
  // o de programa próprio (os do herói são montados em GolpesHeroi.prepara)
  const real = vfx.addTimed;
  vfx.addTimed = (o) => (poe(o), o);
  vfx.bubble(at, "#000000", 1);
  vfx.addTimed = real;
  guarda.push(g);
  return g;
}
