// Estúdio (npm run dev → /tools/estudio.html): confere modelos sem montar o vale e gera a arte
// da tela de início. Use pelo console: estudio.add(...), estudio.pose(...), estudio.render().
import { ESCULTOR } from "../src/game/escultor";
import * as THREE from "three";
import { CLASS_APPEARANCE, type Equipment } from "../src/game/gear";
import { vestir } from "../src/game/gear-classe";
import { Hero } from "../src/game/hero";
import { LOOK, setSmoothLook } from "../src/game/materials";
import { MonsterView } from "../src/game/monster";
import { CreatureView, isCreature } from "../src/game/creature";
import { PersonView, isPessoa } from "../src/game/pessoas";
import { PixelRenderer } from "../src/game/render";
import { loadSurfaces } from "../src/game/surface";
import { MAIN_OF, type WeaponId } from "../src/game/rig";
import { Rng } from "../src/sim/rng";
import { spawnMonster } from "../src/sim/monsterAI";
import { MONSTERS } from "../src/sim/data/monsters";
ESCULTOR.agora = true;

const canvas = document.body.appendChild(document.createElement("canvas"));
setSmoothLook(true);
const pr = new PixelRenderer(canvas);
pr.smooth = true;
pr.grade = 1;
pr.artPx = 1400;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#5b7a44");
const hemi = new THREE.HemisphereLight("#dfe8ff", "#8a7a58", 1.75), sun = new THREE.DirectionalLight("#fff0d2", 2.25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
const O = new THREE.Vector3(0, 0, 150);
sun.position.copy(O).add(new THREE.Vector3(15, 17, 9));
sun.target.position.copy(O);
scene.add(hemi, sun, sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60, 60, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#6f9048" }));
floor.position.copy(O);
floor.receiveShadow = true;
scene.add(floor);
const cam = new THREE.PerspectiveCamera(9, 1, 20, 200);
const look = { rows: 6, pitch: 57, y: 0.7, x: 0 };
const things: { update(dt: number): void }[] = [];
let t = 0;
export const estudio = {
  scene, cam, sun, hemi, floor, look, pr, THREE,
  hero(x: number, z: number, facing: number, weapon: WeaponId, eq: Equipment, variant = 1, shield: number | null = null, o: { moving?: boolean; combat?: boolean; app?: object } = {}) {
    const h = new Hero(scene), p = new THREE.Vector3(x, 0, 150 + z);
    h.setOutfit(weapon, { ...CLASS_APPEARANCE[MAIN_OF[weapon]], ...o.app }, vestir(MAIN_OF[weapon], eq), variant, shield);
    const e = { h, facing, moving: !!o.moving, combat: !!o.combat, p, update(dt: number) { h.update(dt, p, e.facing, e.moving, e.combat); } };
    things.push(e);
    return e;
  },
  mob(id: string, level: number, x: number, z: number, facing: number, state = "idle") {
    const m = spawnMonster(id, level, x, 150 + z, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
    m.facing = facing;
    m.state = state as typeof m.state;
    const v = isCreature(id) ? new CreatureView(m, scene) : new MonsterView(m, scene);
    things.push({ update(dt) { m.t += dt; v.update(dt); } });
    return m;
  },
  // bicho da oficina, mesmo que ainda não esteja nas regras
  bicho(id: string, x: number, z: number, facing: number, state = "idle", kk = 0.7) {
    const m = spawnMonster("lobo", 2, x, 150 + z, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
    const R = MONSTERS[id]?.rare ? MONSTERS[id] : null, body = R?.body ?? id;
    m.tpl = { ...m.tpl, id, levels: [2, 2], ...(R && { body, tint: R.tint, scale: R.scale, rare: true }) };
    m.facing = facing;
    m.state = state as typeof m.state;
    const v = isPessoa(body) ? new PersonView(m, scene) : isCreature(body) ? new CreatureView(m, scene) : new MonsterView(m, scene);
    things.push({ update(dt) {
      if (state === "chase") (v as CreatureView)["last"].set(m.pos.x - 3 * dt, 0, m.pos.z);
      m.t = state === "windup" ? m.tpl.windup * kk : state === "strike" ? 0.22 * kk : 0.1;
      m.deadT = 0.6;
      v.update(dt);
    } });
    return v;
  },
  // chefe no meio de um golpe: fase < 1 armando; de 1 a 2, da pancada até soltar
  chefe(id: string, x: number, z: number, facing: number, act: string, fase: number) {
    const m = spawnMonster("lobo", 2, x, 150 + z, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
    m.tpl = { ...m.tpl, id, levels: [2, 2] };
    m.facing = facing;
    m.act = act;
    m.actN = 1;
    m.cast = 1;
    const v = new CreatureView(m, scene);
    let n = 0;
    things.push({ update() {
      m.state = "windup";
      m.t = Math.min(1, fase);
      if (n++ > 6 && fase > 1) (m.state = "recover"), (v["actT"] = Math.max(0.001, (fase - 1) * (v["def"].acts?.[act]?.dur ?? 0.5)));
      v.update(0.0001);
    } });
    return v;
  },
  step(n = 10, dt = 0.04) {
    for (let i = 0; i < n; i++) (t += dt), things.forEach((q) => q.update(dt));
  },
  render() {
    pr.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    const a = THREE.MathUtils.degToRad(look.pitch), d = look.rows / 2 / Math.tan(THREE.MathUtils.degToRad(4.5));
    cam.position.set(look.x, look.y + Math.sin(a) * d, 150 + Math.cos(a) * d);
    cam.near = Math.max(1, d - 26);
    cam.far = d + 34;
    cam.lookAt(look.x, look.y, 150);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    LOOK.uTime.value = t;
    pr.render(scene, cam);
  },
  ready: loadSurfaces(),
};
(window as unknown as { estudio: typeof estudio }).estudio = estudio;
