import * as THREE from "three";
import type { CharacterData } from "../sim/character";
import type { Hero } from "./hero";
import { PARES, WEAPON_INFO } from "./rig";
import { COR_REFORCO } from "./reforco-cor";
import { poeRelevo } from "./relevo";
import type { VFX } from "./vfx";

// BRILHO DO REFORÇO, no jeito dos jogos antigos: do +1 em diante a arma acende, cada nível mais que o anterior; do +7 em diante ganha uma AURA em volta
// dela, que cresce e muda de cor; e o conjunto inteiro reforçado dá aura ao corpo todo. Vale pra todo mundo que está na tela, na janela do personagem e na de inspecionar: é o que se mostra pros outros.
// Só cor no material que já existe e fagulha: nenhuma luz nova na cena, que é o que pesaria.
export interface Brilho { cor: string; forca: number; fagulha: number; aura: number }
const COR = COR_REFORCO;
const FORCA = [0, 0.1, 0.14, 0.19, 0.24, 0.3, 0.36, 0.44, 0.56, 0.7, 0.8, 0.84, 0.88, 0.92, 0.96, 1];
const FAGULHA = [0, 0, 0, 3, 6, 9, 14, 30, 42, 54, 64, 72, 80, 86, 92, 104], AURA = [0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 26, 30, 36, 40, 44, 52];
export const brilhoDe = (r: number): Brilho | null => (r > 0 ? { cor: COR[Math.min(15, r)], forca: FORCA[Math.min(15, r)], fagulha: FAGULHA[Math.min(15, r)], aura: AURA[Math.min(15, r)] } : null);
type Roupa = CharacterData["equip"];
const PECAS = ["head", "chest", "shoulders", "hands", "legs", "feet"] as const;
export const reforcoArma = (e: Roupa) => Math.max(e.weapon?.refine ?? 0, 0);
// a roupa vale pela peça mais fraca, e só com as seis no corpo
export const reforcoRoupa = (e: Roupa) => PECAS.reduce((m, k) => Math.min(m, e[k]?.refine ?? 0), 15);

// ------------------------------------------------------------------ a aura: a própria malha, um pouco inchada, só de luz, com um clarão correndo por ela
interface U { uC: { value: THREE.Color }; uK: { value: number }; uI: { value: number }; uT: { value: number }; uR: { value: number } }
function tinta(corpo: boolean): { m: THREE.MeshBasicMaterial; u: U } {
  const u: U = { uC: { value: new THREE.Color() }, uK: { value: 0 }, uI: { value: 0 }, uT: { value: 0 }, uR: { value: corpo ? 1 : 0 } };
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.onBeforeCompile = (s) => {
    poeRelevo(s), Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uI;\nuniform float uT;\nvarying vec3 vAN;\nvarying vec3 vAV;\nvarying vec3 vAP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAP = position;\ntransformed += normal * uI * (1.0 + 0.25 * sin(position.z * 9.0 + position.y * 7.0 - uT * 4.0));\n#ifdef USE_SKINNING\nvAN = normalMatrix * objectNormal;\n#else\nvAN = normalMatrix * normal;\n#endif")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvAV = -mvPosition.xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uC;\nuniform float uK;\nuniform float uT;\nuniform float uR;\nvarying vec3 vAN;\nvarying vec3 vAV;\nvarying vec3 vAP;")
      .replace("#include <color_fragment>", `
        float olha = abs(dot(normalize(vAN), normalize(vAV)));
        float corre = 0.5 + 0.5 * sin(vAP.z * 6.5 + vAP.y * 4.0 - uT * 3.4 + 1.3 * sin(vAP.x * 9.0 + uT * 1.7));
        float cheia = smoothstep(0.02, 0.8, olha), beira = smoothstep(0.05, 0.4, olha) * (1.0 - smoothstep(0.4, 0.92, olha));
        float quanto = mix(cheia, beira, uR) * (0.38 + 0.62 * corre);
        diffuseColor = vec4(mix(uC, vec3(1.0), corre * olha * 0.16), clamp(quanto * uK, 0.0, 1.0));`);
  };
  m.customProgramCacheKey = () => "aura";
  return { m, u };
}
// pra tela de carregar montar os dois programas (com e sem osso) antes do jogo começar
export const moldesDaAura = () => [tinta(false).m, tinta(true).m];
interface Casca { o: THREE.Mesh; u: U }
interface Auras { arma: Casca[]; par: Casca[]; escudo: Casca[]; corpo: Casca | null }
const TEM = new WeakMap<Hero, Auras>();
const casca = (corpo = false, de?: THREE.SkinnedMesh): Casca => {
  const { m, u } = tinta(corpo), osso = de && new THREE.SkinnedMesh(de.geometry, m), o: THREE.Mesh = osso ?? new THREE.Mesh(undefined, m);
  if (de) osso!.bind(de.skeleton, de.bindMatrix);
  (o.frustumCulled = false), (o.renderOrder = 4), (o.userData.soft = true);
  return { o, u };
};
// quanto a aura incha e brilha: nada até o +6
const AURA_I = [0.03, 0.036, 0.046, 0.052, 0.06, 0.066, 0.072, 0.08, 0.092], AURA_K = [0.5, 0.6, 0.74, 0.8, 0.86, 0.9, 0.95, 1, 1.1];
function segue(l: Casca[], pai: THREE.Mesh | null, r: number, tempo: number) {
  const n = !pai || r < 7 ? 0 : r < 9 ? 1 : 2, k = Math.min(8, r - 7);
  while (l.length < n) l.push(casca());
  l.forEach(({ o, u }, i) => {
    if (i >= n) return void o.removeFromParent();
    if (o.parent !== pai) pai!.add(o);
    if (o.geometry !== pai!.geometry) o.geometry = pai!.geometry;
    o.layers.mask = pai!.layers.mask;
    u.uC.value.set(COR[Math.min(15, r)]), (u.uT.value = tempo + i * 2.1), (u.uI.value = AURA_I[k] * (i ? 2.3 : 1)), (u.uK.value = AURA_K[k] * (i ? 0.42 : 1) * (0.9 + 0.1 * Math.sin(tempo * 2.6)));
  });
}
export function aura(h: Hero, e: Roupa, tempo: number) {
  const g = h.rig, some = !!(g.material as THREE.MeshToonMaterial).transparent, r = some ? 0 : reforcoArma(e), c = some ? 0 : reforcoRoupa(e), esc = r; // o conjunto é um item só: o que vai na esquerda brilha junto
  let t = TEM.get(h);
  if (!t) { if (r < 7 && c < 7 && esc < 7) return; TEM.set(h, (t = { arma: [], par: [], escudo: [], corpo: null })); }
  segue(t.arma, g.weapon, r, tempo), segue(t.par, g.off, r, tempo), segue(t.escudo, g.shield, esc, tempo);
  if (c < 7) return void t.corpo?.o.removeFromParent();
  const m = g.mesh, q = (t.corpo ??= casca(true, m)), k = Math.min(8, c - 7);
  if (q.o.parent !== m.parent) m.parent!.add(q.o);
  if (q.o.geometry !== m.geometry) q.o.geometry = m.geometry;
  q.o.position.copy(m.position), q.o.quaternion.copy(m.quaternion), q.o.scale.copy(m.scale), (q.o.layers.mask = m.layers.mask), (q.o.visible = m.visible);
  q.u.uC.value.set(COR[Math.min(15, c)]), (q.u.uT.value = tempo * 0.7), (q.u.uI.value = 0.02 + 0.003 * k), (q.u.uK.value = 0.4 + 0.06 * k);
}
export function apagaAura(h: Hero) {
  const t = TEM.get(h);
  if (!t) return;
  for (const q of [...t.arma, ...t.par, ...t.escudo, ...(t.corpo ? [t.corpo] : [])]) q.o.removeFromParent(), (q.o.material as THREE.Material).dispose();
  TEM.delete(h);
}

const p = new THREE.Vector3();
// `luz`: outra coisa acendendo a lâmina (habilidade, arma lendária), que manda na cor. `quanto`: menos fagulha em quem não é você
export function acende(h: Hero, vfx: VFX, pos: THREE.Vector3, tempo: number, dt: number, e: Roupa, luz: string | null = null, quanto = 1) {
  const r = reforcoArma(e), b = brilhoDe(r), cor = luz ?? b?.cor ?? null, w = h.rig.weapon, roupa = reforcoRoupa(e);
  const mat = h.rig.weaponMaterial as THREE.MeshToonMaterial;
  mat.emissive?.set(cor ?? "#000000").multiplyScalar(cor ? Math.max(luz ? 0.3 : 0, b?.forca ?? 0) * (1 + Math.sin(tempo * (r >= 9 ? 5 : 3)) * (r >= 9 ? 0.16 : 0.1)) : 0);
  if (!h.rig.group.visible) return;
  aura(h, e, tempo);
  if (b?.aura && Math.random() < dt * b.aura * quanto) {
    const a = Math.random() * 6.283;
    vfx.spark({ pos: new THREE.Vector3(pos.x + Math.cos(a) * 0.55, pos.y + 0.1, pos.z + Math.sin(a) * 0.45), vel: new THREE.Vector3(0, 1.1, 0), color: "#ffffff", color2: b.cor, life: 0.9, size: 3.6, drag: 0.5 });
  }
  // conjunto todo a partir do +5: luz que sobe do corpo, devagar
  const c = roupa >= 5 ? brilhoDe(roupa) : null;
  if (c && Math.random() < dt * (4 + (roupa - 5) * 2.4) * quanto) {
    const a = Math.random() * 6.283;
    vfx.spark({ pos: new THREE.Vector3(pos.x + Math.cos(a) * 0.3, pos.y + 0.4 + Math.random() * 1, pos.z + Math.sin(a) * 0.26), vel: new THREE.Vector3(Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15), color: "#ffffff", color2: c.cor, life: 0.8, size: 2.6, drag: 0.8 });
  }
  if (!cor || !w || !w.visible || Math.random() > dt * Math.max(luz ? 22 : 0, b?.fagulha ?? 0) * quanto) return;
  const ponta = WEAPON_INFO[h.weapon].tip[2], solta = (o: THREE.Object3D) => {
    o.localToWorld(p.set(0, 0, 0.2 + Math.random() * (ponta - 0.2)));
    vfx.spark({ pos: p.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.7, (Math.random() - 0.5) * 0.3), color: "#ffffff", color2: cor, life: 0.45, size: r >= 9 ? 3.2 : 2.6, drag: 1 });
  };
  solta(w);
  if (PARES.has(h.weapon) && h.rig.off && Math.random() < 0.6) solta(h.rig.off); // duas armas, dois brilhos
}
// parado numa janela, sem fagulha: a cor e a aura
export function tinge(h: Hero, e: Roupa) {
  aura(h, e, performance.now() / 1000);
  const b = brilhoDe(reforcoArma(e));
  (h.rig.weaponMaterial as THREE.MeshToonMaterial).emissive?.set(b?.cor ?? "#000000").multiplyScalar(b?.forca ?? 0);
}
