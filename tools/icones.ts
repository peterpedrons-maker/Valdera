// Fotografa os modelos do jogo e monta os atlas de ícones. Rode com tools/icones.mjs.
//   itens     cada item da mochila          golpes  habilidades e treinos (modelo + efeito pintado)
//   retratos  moradores e monstros          menu    botões e atributos       cursores  ponteiros
import * as THREE from "three";
import { Animator } from "../src/game/anim";
import { Articulation } from "../src/game/articulation";
import { CLIPS } from "../src/game/clips";
import { CreatureView, isCreature } from "../src/game/creature";
import { CLASS_APPEARANCE, characterGeometry, faceLook, type Appearance, type Equipment } from "../src/game/gear";
import { LOOK, animeMaterial, setSmoothLook } from "../src/game/materials";
import { stocky } from "../src/game/hero";
import { MonsterView } from "../src/game/monster";
import { NPCS } from "../src/game/npcs";
import { Rig, shieldGeometry, weaponGeometry, type WeaponId } from "../src/game/rig";
import { loadSurfaces } from "../src/game/surface";
import { ITEM_TPL } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import { Rng } from "../src/sim/rng";
import { spawnMonster } from "../src/sim/monsterAI";
import { geometryOf } from "./fotos";

type Ctx = CanvasRenderingContext2D;
type V = [number, number, number];
setSmoothLook(true);
LOOK.uCamD.value = 0; // nada de recorte de copa aqui
const FLAT = 600; // o material soma o relevo do vale: o estúdio fica onde o chão é plano
const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
const PX = 384;
R.setSize(PX, PX);
const mat = animeMaterial({ char: true });
const cam = new THREE.PerspectiveCamera(12, 1, 0.1, 200);
cam.layers.enableAll();

function stage(o: { warm?: string; rim?: string } = {}) {
  const s = new THREE.Scene();
  s.position.x = FLAT;
  const key = new THREE.DirectionalLight(o.warm ?? "#fff0d6", 2.7), rim = new THREE.DirectionalLight(o.rim ?? "#a8c8ff", 1.5);
  key.position.set(-5, 8, 7);
  rim.position.set(6, 3, -4);
  s.add(new THREE.HemisphereLight("#dfe8ff", "#6a5440", 1.35), key, rim);
  return s;
}
const cv = (w: number, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};
function snap(s: THREE.Scene, at: THREE.Vector3, size: number, yaw = 0, pitch = 0.12) {
  const d = size / 2 / Math.tan(THREE.MathUtils.degToRad(6));
  cam.position.set(at.x + Math.sin(yaw) * Math.cos(pitch) * d, at.y + Math.sin(pitch) * d, at.z + Math.cos(yaw) * Math.cos(pitch) * d);
  cam.near = Math.max(0.1, d - 6);
  cam.far = d + 8;
  cam.lookAt(at);
  cam.updateProjectionMatrix();
  R.render(s, cam);
  const [c, x] = cv(PX);
  x.drawImage(R.domElement, 0, 0);
  return c;
}
// contorno escuro e sombra: o ícone lê sobre qualquer fundo
function inked(src: HTMLCanvasElement, w = 7, color = "#120a06") {
  const [c, x] = cv(PX), [m, y] = cv(PX);
  y.drawImage(src, 0, 0);
  y.globalCompositeOperation = "source-in";
  y.fillStyle = color;
  y.fillRect(0, 0, PX, PX);
  x.shadowColor = "#000a";
  x.shadowBlur = 16;
  x.shadowOffsetY = 9;
  x.drawImage(m, 0, 0);
  x.shadowColor = "transparent";
  for (let i = 0; i < 20; i++) x.drawImage(m, Math.cos((i / 20) * 6.283) * w, Math.sin((i / 20) * 6.283) * w);
  x.drawImage(src, 0, 0);
  return c;
}
function model(g: THREE.BufferGeometry, o: { pad?: number; tint?: string; yaw?: number; pitch?: number } = {}) {
  const s = stage(), m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  mat.color.set(o.tint ?? "#ffffff");
  g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new THREE.Vector3()).add(new THREE.Vector3(FLAT, 0, 0)), z = g.boundingBox!.getSize(new THREE.Vector3());
  s.add(m);
  const out = snap(s, c, Math.max(z.x, z.y) * (o.pad ?? 1.16), o.yaw, o.pitch);
  mat.color.set("#ffffff");
  return out;
}
// espada e poção pequena ocupam menos do quadro: dá pra comparar tamanho batendo o olho
const padOf = (id: string) => (/^espada/.test(id) ? 1.42 : /-p$/.test(id) ? 1.5 : /^hands/.test(id) ? 1.0 : 1.14);

// ------------------------------------------------------------------ atlas
function atlas(list: [string, HTMLCanvasElement][], cell: number, cols: number) {
  const [c, x] = cv(cols * cell, Math.ceil(list.length / cols) * cell), map: Record<string, number> = {};
  x.imageSmoothingQuality = "high";
  list.forEach(([id, im], i) => {
    map[id] = i;
    x.drawImage(im, (i % cols) * cell, Math.floor(i / cols) * cell, cell, cell);
  });
  document.body.append(c);
  return { url: c.toDataURL("image/webp", 0.9), index: { cols, rows: Math.ceil(list.length / cols), map } };
}

// ------------------------------------------------------------------ retratos
function backdrop(x: Ctx, a: string, b: string) {
  const g = x.createRadialGradient(PX * 0.42, PX * 0.34, 10, PX * 0.5, PX * 0.5, PX * 0.78);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, PX, PX);
  // pinceladas largas
  const r = new Rng(5);
  for (let i = 0; i < 46; i++) {
    x.globalAlpha = 0.05;
    x.strokeStyle = i % 2 ? "#ffffff" : "#000000";
    x.lineWidth = r.range(10, 34);
    x.lineCap = "round";
    const px = r.range(0, PX), py = r.range(0, PX), l = r.range(50, 150);
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + l * 0.5, py - l * 0.6, px + l, py - l * 0.7);
    x.stroke();
  }
  x.globalAlpha = 1;
}
function framed(im: HTMLCanvasElement, a: string, b: string) {
  const [c, x] = cv(PX);
  backdrop(x, a, b);
  x.drawImage(inked(im, 4), 0, 0);
  return c;
}
const wp = (o: THREE.Object3D) => (o.updateWorldMatrix(true, false), o.getWorldPosition(new THREE.Vector3()));

function person(app: Appearance, eq: Equipment, o: { weapon?: [WeaponId, number, number | null]; clip?: string; t?: number; mood?: "neutral" | "happy" | "angry" | "shout"; size?: number; yaw?: number; dy?: number; dx?: number } = {}) {
  const s = stage(), geo = characterGeometry(app, eq), rig = new Rig({ parts: () => geo, face: true });
  rig.setGeometry(geo);
  rig.face!.setLook(faceLook(app, eq));
  if (o.weapon) rig.setWeapon(o.weapon[0], o.weapon[1]), rig.setShield(o.weapon[2]);
  stocky(rig.bones);
  const an = new Animator(rig.bones), art = new Articulation(rig.bones, { fingers: true });
  an.play(CLIPS[o.clip ?? "idle"], 0);
  an.update(o.t ?? 0.02);
  art.preUpdate(0.001);
  s.add(rig.group);
  rig.group.updateMatrixWorld(true);
  art.postUpdate(0.001);
  rig.face!.flash(o.mood ?? "neutral", 9);
  rig.face!.update(0.001, o.mood ?? "neutral");
  const at = wp(rig.bones.head).add(new THREE.Vector3(o.dx ?? 0, o.dy ?? 0.08, 0));
  return snap(s, at, o.size ?? 0.78, o.yaw ?? -0.42, 0.06);
}
// enquadramento de cada bicho: altura e recuo do ponto mirado, tamanho e giro
const FRAME: Record<string, { at: V; size: number; yaw?: number; pitch?: number; bg: [string, string] }> = {
  lobo: { at: [0, 0.02, 0.1], size: 0.8, yaw: -0.65, bg: ["#8fa06a", "#2c3a22"] },
  "lobo-alfa": { at: [0, 0.02, 0.1], size: 1.15, yaw: -0.65, bg: ["#a86a5a", "#3a1614"] },
  javali: { at: [0, 0, 0.1], size: 1.0, yaw: -0.7, bg: ["#a8a05a", "#3a3a1c"] },
  urso: { at: [0, 0, 0.1], size: 1.35, yaw: -0.6, bg: ["#7a9a78", "#223426"] },
  ratazana: { at: [0, 0, 0.05], size: 0.72, yaw: -0.65, bg: ["#8a7a60", "#2a2218"] },
  morcego: { at: [0, -0.12, 0], size: 1.0, yaw: -0.25, bg: ["#7a6a9a", "#201a30"] },
  aranha: { at: [0, -0.42, 0.1], size: 1.25, yaw: -0.5, pitch: 0.4, bg: ["#8a7a60", "#2a2218"] },
  "aranha-mae": { at: [0, -0.7, 0.2], size: 2.1, yaw: -0.5, pitch: 0.4, bg: ["#b05a5a", "#36101a"] },
  esqueleto: { at: [0, -0.3, 0], size: 0.72, yaw: -0.4, bg: ["#6a8a9a", "#18262e"] },
  "rei-sepulto": { at: [0, -0.2, 0], size: 1.2, yaw: -0.4, bg: ["#a08a4a", "#2c1a12"] },
};
function beast(id: string, cut = false) {
  const s = stage(), sim = spawnMonster(id, MONSTERS[id].levels[0], 0, 0, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
  sim.facing = 0;
  const v = isCreature(id) ? new CreatureView(sim, s as THREE.Scene) : new MonsterView(sim, s as THREE.Scene);
  for (let i = 0; i < 6; i++) (sim.t += 0.05), v.update(0.05);
  v.group.rotation.x = 0;
  v.group.updateMatrixWorld(true);
  const head: THREE.Object3D | null = (v as unknown as { head?: THREE.Object3D }).head ?? null;
  // quadrúpede: mira a cabeça; criatura: uma altura do corpo
  const at = head ? wp(head) : new THREE.Vector3(FLAT, v.topY, 0);
  const f = FRAME[id];
  at.add(new THREE.Vector3(...f.at));
  const im = snap(s, at, f.size, f.yaw, f.pitch ?? 0.14);
  return cut ? inked(im, 5) : framed(im, ...f.bg);
}
const beastCut = (id: string) => beast(id, true);

// ------------------------------------------------------------------ golpes: modelo + efeito pintado
// lua de luz de um corte: arco grosso no meio, fino nas pontas
function slash(x: Ctx, cx: number, cy: number, r: number, a0: number, a1: number, w: number, col: string, tilt = 1) {
  x.save();
  x.translate(cx, cy);
  x.scale(1, tilt);
  x.globalCompositeOperation = "lighter";
  const moon = (k: number, fill: string, blur: number, al: number) => {
    x.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = a0 + (a1 - a0) * t;
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    for (let i = 40; i >= 0; i--) {
      const t = i / 40, a = a0 + (a1 - a0) * t, q = r - w * k * Math.sin(Math.PI * Math.pow(t, 0.7));
      x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    x.closePath();
    x.globalAlpha = al;
    x.fillStyle = fill;
    x.shadowColor = col;
    x.shadowBlur = blur;
    x.fill();
  };
  moon(1.25, col, 40, 0.55);
  moon(0.8, col, 16, 0.8);
  moon(0.36, "#fffdf0", 8, 1);
  x.restore();
}
function burst(x: Ctx, cx: number, cy: number, r: number, n: number, col: string, seed = 3, core = true) {
  const g = new Rng(seed);
  x.save();
  x.globalCompositeOperation = "lighter";
  x.shadowColor = col;
  x.shadowBlur = 18;
  for (let i = 0; i < n; i++) {
    const a = ((i + g.range(-0.25, 0.25)) / n) * 6.283, l = r * g.range(0.55, 1), w = g.range(0.03, 0.075);
    x.fillStyle = i % 3 ? col : "#fff6dc";
    x.globalAlpha = 0.8;
    x.beginPath();
    x.moveTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
    x.lineTo(cx + Math.cos(a + w * 3) * r * 0.16, cy + Math.sin(a + w * 3) * r * 0.16);
    x.lineTo(cx + Math.cos(a - w * 3) * r * 0.16, cy + Math.sin(a - w * 3) * r * 0.16);
    x.fill();
  }
  if (core) {
    const q = x.createRadialGradient(cx, cy, 0, cx, cy, r * 0.5);
    q.addColorStop(0, "#ffffff");
    q.addColorStop(0.35, col);
    q.addColorStop(1, "#0000");
    x.globalAlpha = 0.95;
    x.fillStyle = q;
    x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  x.restore();
}
function glow(x: Ctx, cx: number, cy: number, r: number, col: string, al = 0.8) {
  const q = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  q.addColorStop(0, col);
  q.addColorStop(1, "#0000");
  x.save();
  x.globalCompositeOperation = "lighter";
  x.globalAlpha = al;
  x.fillStyle = q;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
  x.restore();
}
const turned = (im: HTMLCanvasElement, a: number, k = 1, dx = 0, dy = 0) => {
  const [c, x] = cv(PX);
  x.translate(PX / 2 + dx, PX / 2 + dy);
  x.rotate(a);
  x.scale(k, k);
  x.drawImage(im, -PX / 2, -PX / 2);
  return c;
};
// espada em pé, ponta pra cima
const blade = (id: WeaponId, v: number) => model(weaponGeometry(id, v).clone().rotateX(-Math.PI / 2).rotateY(0.22), { pad: 1.08 });
const vignette = (x: Ctx) => {
  const g = x.createRadialGradient(PX / 2, PX / 2, PX * 0.4, PX / 2, PX / 2, PX * 0.74);
  g.addColorStop(0, "#0000");
  g.addColorStop(1, "#000b");
  x.fillStyle = g;
  x.fillRect(0, 0, PX, PX);
};
const C = PX / 2;
const SPELL: Record<string, (x: Ctx) => void> = {
  brutal(x) {
    backdrop(x, "#a83a14", "#2a0805");
    burst(x, C + 74, C + 78, 230, 22, "#ff8a2a", 4);
    x.drawImage(inked(turned(blade("greatsword", 1), 2.36, 1.22, -26, -26), 7), 0, 0);
    slash(x, C - 60, C + 60, 236, -1.75, 0.3, 74, "#ff9a3a");
    burst(x, C + 84, C + 88, 104, 13, "#ffc060", 8);
  },
  giro(x) {
    backdrop(x, "#2a6a8a", "#071420");
    slash(x, C, C + 4, 172, Math.PI * 1.02, Math.PI * 1.98, 58, "#6ad0ff", 0.62);
    x.drawImage(inked(turned(blade("greatsword", 1), 1.05, 1.02, 0, -4), 7), 0, 0);
    slash(x, C, C + 10, 182, -0.12, Math.PI * 0.98, 84, "#8fe0ff", 0.66);
    burst(x, C + 150, C + 24, 50, 9, "#d8f6ff", 2);
  },
  investida(x) {
    backdrop(x, "#a8791e", "#2a1804");
    const g = new Rng(8);
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const y = g.range(10, PX - 10), l = g.range(90, 260), w = g.range(2, 9), a = g.range(-10, 90);
      const q = x.createLinearGradient(a, 0, a + l, 0);
      q.addColorStop(0, "#0000");
      q.addColorStop(1, i % 3 ? "#ffcf6a" : "#fff6d8");
      x.fillStyle = q;
      x.globalAlpha = 0.6;
      x.beginPath();
      x.moveTo(a, y);
      x.lineTo(a + l, y - w);
      x.lineTo(a + l, y + w);
      x.fill();
    }
    x.restore();
    x.drawImage(inked(turned(blade("greatsword", 1), Math.PI / 2, 1.16, -18, 0), 7), 0, 0);
    burst(x, PX - 58, C, 112, 14, "#ffd47f", 3);
  },
  grito(x) {
    backdrop(x, "#b03a1c", "#260605");
    for (let i = 0; i < 4; i++) slash(x, C - 70, C + 34, 130 + i * 52, -0.95 + i * 0.05, 0.75 - i * 0.05, 26 - i * 3, i % 2 ? "#ff7a4a" : "#ffb070");
    x.drawImage(inked(person(CLASS_APPEARANCE.greatsword, { chest: "couraca-cavaleiro", shoulders: "ombreiras-aco" }, { mood: "shout", size: 0.72, yaw: -0.72, dx: 0.1, dy: 0.05 }), 6), -26, 10);
  },
  sagrado(x) {
    backdrop(x, "#b8902a", "#2c1c06");
    glow(x, C, C - 70, 250, "#ffe89a", 0.7);
    x.save();
    x.globalCompositeOperation = "lighter";
    for (const [w, a, c] of [[150, 0.25, "#ffd76a"], [80, 0.4, "#ffe9a0"], [30, 0.6, "#ffffff"]] as [number, number, string][]) {
      const q = x.createLinearGradient(C - w, 0, C + w, 0);
      q.addColorStop(0, "#0000");
      q.addColorStop(0.5, c);
      q.addColorStop(1, "#0000");
      x.globalAlpha = a;
      x.fillStyle = q;
      x.fillRect(C - w, 0, w * 2, PX);
    }
    x.restore();
    x.drawImage(inked(turned(blade("sword", 1), 0, 1.08, 0, 6), 7), 0, 0);
    burst(x, C, 60, 150, 16, "#ffe28a", 5);
  },
  cura(x) {
    backdrop(x, "#3a8a3c", "#06200e");
    glow(x, C, C, 220, "#8affa0", 0.6);
    // ramo de trigo novo feito de luz
    x.save();
    x.shadowColor = "#4aff7a";
    x.shadowBlur = 30;
    const leaf = (cx: number, cy: number, a: number, l: number, w: number) => {
      const q = x.createLinearGradient(-l / 2, 0, l / 2, 0);
      q.addColorStop(0, "#5ad86a");
      q.addColorStop(1, "#f2ffe0");
      x.save();
      x.translate(cx, cy);
      x.rotate(a);
      x.beginPath();
      x.moveTo(-l / 2, 0);
      x.quadraticCurveTo(0, -w, l / 2, 0);
      x.quadraticCurveTo(0, w, -l / 2, 0);
      x.fillStyle = q;
      x.fill();
      x.lineWidth = 5;
      x.strokeStyle = "#0d3a1a";
      x.shadowBlur = 0;
      x.stroke();
      x.restore();
    };
    x.lineWidth = 15;
    x.lineCap = "round";
    x.strokeStyle = "#0d3a1a";
    x.beginPath();
    x.moveTo(C, PX - 40);
    x.quadraticCurveTo(C - 14, C, C, 70);
    x.stroke();
    x.lineWidth = 7;
    x.strokeStyle = "#c8ffb8";
    x.stroke();
    leaf(C, 74, -Math.PI / 2, 116, 34);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) leaf(C + s * (52 + i * 14), 132 + i * 68, s > 0 ? -0.75 : Math.PI + 0.75, 126 + i * 10, 36);
    x.restore();
    for (const [a, b, r] of [[72, 84, 34], [316, 110, 40], [300, 300, 28], [84, 292, 30]]) burst(x, a, b, r, 4, "#d8ffc8", a);
  },
  consagrar(x) {
    backdrop(x, "#a8741a", "#241404");
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i++) {
      const px = 46 + i * 36.5, h = 150 + 120 * Math.sin(((i + 0.5) / 9) * Math.PI);
      const q = x.createLinearGradient(0, 292 - h, 0, 292);
      q.addColorStop(0, "#0000");
      q.addColorStop(1, i % 2 ? "#ffd75a" : "#fff0b0");
      x.globalAlpha = 0.6;
      x.fillStyle = q;
      x.beginPath();
      x.moveTo(px - 13, 286);
      x.lineTo(px - 4, 292 - h);
      x.lineTo(px + 4, 292 - h);
      x.lineTo(px + 13, 286);
      x.fill();
    }
    x.translate(C, 274);
    x.scale(1, 0.44);
    x.shadowColor = "#ffb82a";
    x.shadowBlur = 24;
    x.globalAlpha = 1;
    x.strokeStyle = "#ffe28a";
    for (const [r, w] of [[164, 13], [122, 7], [52, 7]]) {
      x.lineWidth = w;
      x.beginPath();
      x.arc(0, 0, r, 0, 7);
      x.stroke();
    }
    x.fillStyle = "#fffbe0";
    for (let i = 0; i < 8; i++) {
      x.save();
      x.rotate((i * Math.PI) / 4);
      x.beginPath();
      x.moveTo(118, 0);
      x.lineTo(56, -15);
      x.lineTo(56, 15);
      x.fill();
      x.restore();
    }
    x.restore();
    glow(x, C, 268, 150, "#fff0a8", 0.55);
  },
  escudo(x) {
    backdrop(x, "#2a5aa8", "#070f26");
    glow(x, C, C, 230, "#8fc8ff", 0.55);
    x.drawImage(inked(turned(model(shieldGeometry(1).clone().rotateY(-Math.PI / 2 + 0.3), { pad: 1.42 }), 0), 7), 0, 0);
    x.save();
    x.globalCompositeOperation = "lighter";
    const q = x.createRadialGradient(C - 40, C - 50, 60, C, C, 176);
    q.addColorStop(0, "#0000");
    q.addColorStop(0.75, "#3a8aff33");
    q.addColorStop(0.96, "#a8dcffcc");
    q.addColorStop(1, "#0000");
    x.fillStyle = q;
    x.fillRect(0, 0, PX, PX);
    x.restore();
    slash(x, C, C, 166, Math.PI * 1.05, Math.PI * 1.62, 30, "#bfe6ff");
    burst(x, C + 96, C - 104, 52, 8, "#e8f8ff", 6);
  },
  triplo(x) {
    backdrop(x, "#a85a24", "#240c04");
    x.drawImage(inked(turned(blade("greatsword", 1), 0.78, 1.05, 10, -10), 7), 0, 0);
    for (let i = 0; i < 3; i++) slash(x, C - 96 + i * 66, C + 40 - i * 8, 196, -1.15, 0.75, 46, i === 1 ? "#ffd0a0" : "#ff9a4a");
  },
  rasteira(x) {
    backdrop(x, "#8a744a", "#1e1508");
    glow(x, C, PX - 40, 200, "#e8d2a0", 0.45);
    x.drawImage(inked(turned(model(geometryOf("feet-ferro")!, { pad: 1.3, yaw: 0.9 }), -0.34, 1, -14, -34), 7), 0, 0);
    slash(x, C, PX - 96, 176, 0.1, Math.PI * 0.96, 62, "#f2dcae", 0.34);
    for (const [a, b, r] of [[64, 316, 46], [322, 300, 54], [250, 348, 34]]) burst(x, a, b, r, 8, "#e8d2a0", a);
  },
  quebra(x) {
    backdrop(x, "#3a5a9a", "#0a1024");
    x.drawImage(inked(model(shieldGeometry(3).clone().rotateY(-Math.PI / 2 + 0.2), { pad: 1.3 }), 7), 0, 0);
    // racha de cima a baixo
    x.save();
    x.lineJoin = "round";
    for (const [w, c] of [[26, "#0a0c18"], [9, "#e8f4ff"]] as [number, string][]) {
      x.lineWidth = w;
      x.strokeStyle = c;
      x.shadowColor = "#8fc8ff";
      x.shadowBlur = c === "#e8f4ff" ? 22 : 0;
      x.beginPath();
      for (const [a, b] of [[C + 46, 34], [C - 6, 112], [C + 34, 168], [C - 34, 240], [C + 4, 288], [C - 30, 356]]) x.lineTo(a, b);
      x.moveTo(C + 34, 168);
      x.lineTo(C + 112, 214);
      x.moveTo(C - 6, 112);
      x.lineTo(C - 92, 134);
      x.stroke();
    }
    x.restore();
    burst(x, C + 18, 166, 120, 14, "#a8d4ff", 9);
  },
  fio(x) {
    backdrop(x, "#2a5a8a", "#06101e");
    glow(x, C, C, 220, "#8fd0ff", 0.55);
    x.drawImage(inked(turned(blade("greatsword", 1), 0.6, 1.2, 0, 0), 7), 0, 0);
    x.save();
    x.translate(C, C);
    x.rotate(0.6);
    x.globalCompositeOperation = "lighter";
    x.shadowColor = "#8fd8ff";
    x.shadowBlur = 26;
    const q = x.createLinearGradient(0, -190, 0, 80);
    q.addColorStop(0, "#ffffff");
    q.addColorStop(1, "#4aa8ff00");
    x.strokeStyle = q;
    x.lineWidth = 9;
    for (const k of [-27, 27]) {
      x.beginPath();
      x.moveTo(k, 70);
      x.lineTo(k * 0.9, -128);
      x.lineTo(0, -184);
      x.stroke();
    }
    x.restore();
    burst(x, C + 104, C - 152, 78, 8, "#dff4ff", 5);
  },
  linha(x) {
    backdrop(x, "#2a7a8a", "#041418");
    for (let i = 0; i < 4; i++) slash(x, C - 150 + i * 74, C, 116 + i * 24, -0.95, 0.95, 34 + i * 12, i === 3 ? "#d8fbff" : "#5ad0e8");
    x.save();
    x.globalCompositeOperation = "lighter";
    const q = x.createLinearGradient(0, 0, PX, 0);
    q.addColorStop(0, "#0000");
    q.addColorStop(0.8, "#c8f8ff");
    q.addColorStop(1, "#ffffff");
    x.fillStyle = q;
    x.beginPath();
    x.moveTo(20, C);
    x.lineTo(PX - 70, C - 13);
    x.lineTo(PX - 8, C);
    x.lineTo(PX - 70, C + 13);
    x.fill();
    x.restore();
  },
  ombro(x) {
    backdrop(x, "#9a7a3a", "#221604");
    burst(x, PX - 86, C + 10, 170, 20, "#ffd890", 7);
    x.drawImage(inked(person(CLASS_APPEARANCE.greatsword, { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco" }, { clip: "dash", mood: "angry", size: 0.86, yaw: 1.15, dx: 0.12, dy: -0.1 }), 6), -34, 8);
    slash(x, C + 44, C + 16, 150, -0.8, 0.8, 38, "#ffe8b8");
  },
  pele(x) {
    backdrop(x, "#5a6a7a", "#10151c");
    glow(x, C, C, 230, "#dfe8f4", 0.4);
    x.drawImage(inked(model(geometryOf("chest-ferro")!, { pad: 1.16 }), 7), 0, 0);
    x.save();
    x.globalCompositeOperation = "lighter";
    x.strokeStyle = "#e8f2ff";
    x.shadowColor = "#a8c8f0";
    x.shadowBlur = 20;
    for (const [r, w] of [[158, 9], [176, 4]]) {
      x.lineWidth = w;
      x.beginPath();
      for (let i = 0; i < 7; i++) x.lineTo(C + Math.cos((i * Math.PI) / 3 - Math.PI / 2) * r, C + Math.sin((i * Math.PI) / 3 - Math.PI / 2) * r);
      x.stroke();
    }
    x.restore();
  },
  abalo(x) {
    backdrop(x, "#a84a14", "#200a02");
    glow(x, C, PX - 90, 190, "#ffb060", 0.7);
    x.drawImage(inked(turned(blade("greatsword", 1), Math.PI, 1.05, 0, -52), 7), 0, 0);
    x.save();
    x.translate(C, PX - 92);
    x.strokeStyle = "#ffe0a8";
    x.shadowColor = "#ff7a2a";
    x.shadowBlur = 24;
    x.lineCap = "round";
    const g = new Rng(6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + 0.2, l = g.range(110, 180);
      x.lineWidth = g.range(6, 13);
      x.beginPath();
      x.moveTo(Math.cos(a) * 26, Math.sin(a) * 10);
      x.lineTo(Math.cos(a + 0.16) * l * 0.55, Math.sin(a + 0.16) * l * 0.24);
      x.lineTo(Math.cos(a) * l, Math.sin(a) * l * 0.4);
      x.stroke();
    }
    x.restore();
    burst(x, C, PX - 92, 84, 12, "#ffc070", 3);
  },
  socorros(x) {
    backdrop(x, "#5a8a4a", "#0e1e0a");
    glow(x, C, C, 220, "#c8ffb8", 0.45);
    // rolo de atadura com a ponta solta
    x.save();
    x.translate(C, C + 6);
    x.rotate(-0.28);
    x.lineJoin = "round";
    x.lineWidth = 12;
    x.strokeStyle = "#1a120a";
    const cloth = (a: string, b: string) => {
      const q = x.createLinearGradient(-120, 0, 120, 0);
      q.addColorStop(0, a);
      q.addColorStop(0.45, "#fffaf0");
      q.addColorStop(1, b);
      return q;
    };
    x.fillStyle = cloth("#c8b89a", "#a8926e");
    x.beginPath();
    x.moveTo(60, 60);
    x.quadraticCurveTo(150, 70, 176, 140);
    x.lineTo(120, 156);
    x.quadraticCurveTo(100, 112, 40, 112);
    x.closePath();
    x.stroke();
    x.fill();
    x.beginPath();
    x.roundRect(-104, -92, 190, 204, 26);
    x.stroke();
    x.fill();
    x.strokeStyle = "#b09a74";
    x.lineWidth = 5;
    for (const y of [-48, -4, 40, 80]) {
      x.beginPath();
      x.moveTo(-96, y - 10);
      x.lineTo(78, y + 8);
      x.stroke();
    }
    x.fillStyle = "#c03a2a";
    x.strokeStyle = "#5a0e08";
    x.lineWidth = 6;
    x.beginPath();
    for (const [a, b] of [[-24, -64], [16, -64], [16, -20], [60, -20], [60, 20], [16, 20], [16, 64], [-24, 64], [-24, 20], [-68, 20], [-68, -20], [-24, -20]]) x.lineTo(a, b + 8);
    x.closePath();
    x.stroke();
    x.fill();
    x.restore();
  },
  descansar(x) {
    backdrop(x, "#8a4a1c", "#120a10");
    glow(x, C, C + 70, 240, "#ffb050", 0.75);
    // fogueira
    x.save();
    x.translate(C, PX - 96);
    x.lineCap = "round";
    for (const a of [-0.42, 0.42]) {
      for (const [w, c] of [[50, "#140a06"], [36, "#7a4a24"], [10, "#b07a44"]] as [number, string][]) {
        x.save();
        x.rotate(a);
        x.lineWidth = w;
        x.strokeStyle = c;
        x.beginPath();
        x.moveTo(-104, w === 10 ? -8 : 0);
        x.lineTo(104, w === 10 ? -8 : 0);
        x.stroke();
        x.restore();
      }
    }
    x.globalCompositeOperation = "lighter";
    x.shadowColor = "#ff8a2a";
    x.shadowBlur = 34;
    for (const [w, h, c] of [[84, 238, "#ff6a1a"], [56, 176, "#ffb03a"], [28, 104, "#fff0b0"]] as [number, number, string][]) {
      x.fillStyle = c;
      x.globalAlpha = 0.85;
      x.beginPath();
      x.moveTo(-w, -6);
      x.bezierCurveTo(-w * 1.2, -h * 0.5, -w * 0.1, -h * 0.55, w * 0.12, -h);
      x.bezierCurveTo(w * 0.3, -h * 0.62, w * 1.25, -h * 0.42, w, -6);
      x.quadraticCurveTo(0, 22, -w, -6);
      x.fill();
    }
    x.restore();
    for (const [a, b, r] of [[92, 96, 18], [286, 70, 22], [320, 170, 16]]) burst(x, a, b, r, 4, "#ffd890", a);
  },
  retorno(x) {
    backdrop(x, "#5a3a9a", "#0e0820");
    x.save();
    x.translate(C, C);
    x.globalCompositeOperation = "lighter";
    x.shadowColor = "#b08aff";
    x.shadowBlur = 26;
    x.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      x.strokeStyle = ["#7a5ae0", "#b89aff", "#f4ecff"][k];
      x.lineWidth = [26, 14, 5][k];
      for (let a = 0; a < 3; a++) {
        x.beginPath();
        for (let i = 0; i <= 30; i++) {
          const t = i / 30, r = 168 * (1 - t * 0.72), q = a * 2.094 + t * 3.1;
          x.lineTo(Math.cos(q) * r, Math.sin(q) * r);
        }
        x.stroke();
      }
    }
    x.restore();
    // portão da cidade no meio
    x.save();
    x.fillStyle = "#fff4d8";
    x.strokeStyle = "#1c1030";
    x.lineWidth = 12;
    x.lineJoin = "round";
    x.beginPath();
    for (const [a, b] of [[-74, 74], [-74, -44], [-52, -44], [-52, -66], [-30, -66], [-30, -44], [30, -44], [30, -66], [52, -66], [52, -44], [74, -44], [74, 74]]) x.lineTo(C + a, C + b);
    x.closePath();
    x.stroke();
    x.fill();
    x.fillStyle = "#3a2260";
    x.beginPath();
    x.arc(C, C + 18, 32, Math.PI, 0);
    x.lineTo(C + 32, C + 74);
    x.lineTo(C - 32, C + 74);
    x.fill();
    x.restore();
  },
  aparar(x) {
    backdrop(x, "#6a7280", "#12141a");
    x.drawImage(inked(turned(blade("sword", 1), 0.95, 1.1, -10, 20), 7), 0, 0);
    x.drawImage(inked(turned(blade("greatsword", 1), -0.7, 1.12, 10, 10), 7), 0, 0);
    burst(x, C + 4, C - 24, 150, 18, "#fff0c0", 11);
  },
  armadura(x) {
    backdrop(x, "#4a5a78", "#0c1018");
    x.drawImage(inked(model(geometryOf("chest-bronze")!, { pad: 1.1 }), 7), 0, 0);
    glow(x, C - 50, C - 70, 110, "#fff4d0", 0.35);
  },
  montante(x) {
    backdrop(x, "#7a5a34", "#1a1008");
    x.drawImage(inked(turned(blade("greatsword", 1), 0.72, 1.22), 7), 0, 0);
  },
  espada(x) {
    backdrop(x, "#7a5a34", "#1a1008");
    x.drawImage(inked(turned(blade("sword", 1), 0.72, 1.12), 7), 0, 0);
  },
  pancada(x) {
    backdrop(x, "#4a6a9a", "#0a1222");
    burst(x, C + 96, C + 6, 190, 20, "#cfe0ff", 5);
    x.drawImage(inked(turned(model(shieldGeometry(1).clone().rotateY(-Math.PI / 2 + 0.85), { pad: 1.3 }), 0.22, 1, -44, 0), 7), 0, 0);
    slash(x, C + 6, C, 160, -0.85, 0.85, 40, "#e6efff");
    burst(x, C + 128, C - 6, 78, 11, "#fff6dc", 8);
  },
  arremesso(x) {
    backdrop(x, "#a87a24", "#221404");
    slash(x, C - 40, C + 60, 240, -1.75, -0.35, 60, "#ffd98a", 0.8);
    slash(x, C - 40, C + 90, 200, -1.9, -0.5, 26, "#fff0c0", 0.8);
    x.drawImage(inked(turned(model(shieldGeometry(1).clone().rotateY(-Math.PI / 2).rotateX(-0.95), { pad: 1.66 }), 0.7, 1, 22, 18), 7), 0, 0);
    burst(x, C + 104, C + 100, 74, 10, "#ffe9a8", 4);
  },
  julgamento(x) {
    backdrop(x, "#a8842a", "#1e1204");
    x.save();
    x.globalCompositeOperation = "lighter";
    x.shadowColor = "#ffd76a";
    x.shadowBlur = 30;
    for (const [w, a, c] of [[128, 0.35, "#ffc84a"], [82, 0.6, "#ffe28a"], [36, 1, "#ffffff"]] as [number, number, string][]) {
      const q = x.createLinearGradient(0, 0, 0, PX - 70);
      q.addColorStop(0, c);
      q.addColorStop(1, c + "aa");
      x.globalAlpha = a;
      x.fillStyle = q;
      x.beginPath();
      x.moveTo(C - w * 0.55, -10);
      x.lineTo(C + w * 0.55, -10);
      x.lineTo(C + w, PX - 84);
      x.lineTo(C - w, PX - 84);
      x.fill();
    }
    x.globalAlpha = 1;
    x.strokeStyle = "#fff0b0";
    for (const [r, w] of [[162, 12], [112, 6]]) {
      x.lineWidth = w;
      x.beginPath();
      x.ellipse(C, PX - 84, r, r * 0.34, 0, 0, 7);
      x.stroke();
    }
    x.restore();
    burst(x, C, PX - 88, 150, 16, "#ffe28a", 6);
  },
  fulgor(x) {
    backdrop(x, "#a8541a", "#220a04");
    glow(x, C, C, 220, "#ffb040", 0.6);
    // chamas de luz lambendo a lâmina
    x.save();
    x.translate(C, C);
    x.rotate(0.6);
    x.globalCompositeOperation = "lighter";
    x.shadowColor = "#ff9a2a";
    x.shadowBlur = 26;
    const g = new Rng(12);
    for (let i = 0; i < 15; i++) {
      const y = 70 - i * 17, side = i % 2 ? 1 : -1, l = g.range(44, 84), w = g.range(20, 32);
      x.globalAlpha = 0.85;
      x.fillStyle = i % 3 ? "#ff9a2a" : "#ffd75a";
      x.beginPath();
      x.moveTo(side * 10, y + w);
      x.quadraticCurveTo(side * (l + 6), y, side * l * 0.8, y - l);
      x.quadraticCurveTo(side * l * 0.3, y - 14, side * 8, y - w);
      x.fill();
    }
    x.restore();
    x.drawImage(inked(turned(blade("sword", 1), 0.6, 1.14), 7), 0, 0);
    burst(x, C + 98, C - 144, 84, 10, "#fff0b0", 5);
  },
  aurora(x) {
    backdrop(x, "#b0702a", "#200c08");
    glow(x, C, PX - 30, 260, "#ffd98a", 0.7);
    for (let i = 0; i < 4; i++) slash(x, C, PX - 24, 120 + i * 66, Math.PI * 1.17, Math.PI * 1.83, 36 + i * 8, i % 2 ? "#ffe9a8" : "#ffab4a");
    burst(x, C, PX - 30, 130, 14, "#fff0c0", 7);
  },
  graca(x) {
    backdrop(x, "#4a8a4a", "#081e10");
    glow(x, C + 50, C + 40, 210, "#a8ffb0", 0.6);
    x.drawImage(inked(turned(blade("sword", 1), 2.36, 1.1, -30, -30), 7), 0, 0);
    slash(x, C - 50, C + 60, 220, -1.7, 0.25, 58, "#b8ffa8");
    burst(x, C + 74, C + 74, 104, 13, "#e8ffd0", 9);
    // gotas de luz subindo
    for (const [a, b, r] of [[62, 250, 40], [112, 318, 30], [318, 74, 44], [262, 40, 28]]) burst(x, a, b, r, 4, "#d8ffc8", a);
  },
  bencao(x) {
    backdrop(x, "#3a5a9a", "#0a1024");
    glow(x, C, C, 230, "#ffe9a8", 0.5);
    x.save();
    x.translate(C, C - 6);
    x.globalCompositeOperation = "lighter";
    x.fillStyle = "#ffe28a";
    x.shadowColor = "#ffd04a";
    x.shadowBlur = 22;
    for (let i = 0; i < 16; i++) {
      x.save();
      x.rotate((i * Math.PI) / 8);
      x.globalAlpha = i % 2 ? 0.5 : 0.85;
      x.beginPath();
      x.moveTo(i % 2 ? 168 : 190, 0);
      x.lineTo(104, -11);
      x.lineTo(104, 11);
      x.fill();
      x.restore();
    }
    x.restore();
    x.drawImage(inked(model(shieldGeometry(2).clone().rotateY(-Math.PI / 2 + 0.16), { pad: 1.62 }), 7), 0, 0);
    burst(x, C - 46, C - 76, 54, 8, "#ffffff", 3);
  },
  clarao(x) {
    backdrop(x, "#c8a85a", "#241a0a");
    burst(x, C, C, 260, 30, "#fff0b0", 14);
    slash(x, C, C, 160, Math.PI * 1.05, Math.PI * 1.95, 24, "#fff6d8");
    slash(x, C, C, 160, 0.05 * Math.PI, 0.95 * Math.PI, 24, "#fff6d8");
    burst(x, C, C, 150, 16, "#ffffff", 4);
  },
  fe(x) {
    backdrop(x, "#4a5a78", "#0c1018");
    x.drawImage(inked(model(shieldGeometry(1).clone().rotateY(-Math.PI / 2 + 0.3), { pad: 1.2 }), 7), 0, 0);
    // coração de luz no meio do escudo
    x.save();
    x.translate(C, C - 8);
    x.scale(1.5, 1.5);
    x.shadowColor = "#7affa0";
    x.shadowBlur = 30;
    x.beginPath();
    x.moveTo(0, 46);
    x.bezierCurveTo(-74, -2, -46, -54, 0, -22);
    x.bezierCurveTo(46, -54, 74, -2, 0, 46);
    x.fillStyle = "#d8ffd8";
    x.fill();
    x.lineWidth = 5;
    x.strokeStyle = "#0d3a1a";
    x.shadowBlur = 0;
    x.stroke();
    x.restore();
  },
  purificar(x) {
    backdrop(x, "#5a6a7a", "#0c1218");
    x.drawImage(beastCut("esqueleto"), -6, 34);
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const q = x.createLinearGradient(C, -20, C, PX);
      q.addColorStop(0, "#fff0a8");
      q.addColorStop(1, "#0000");
      x.fillStyle = q;
      x.globalAlpha = i % 2 ? 0.55 : 0.8;
      const a = -190 + i * 76;
      x.beginPath();
      x.moveTo(C - 12, -30);
      x.lineTo(C + 12, -30);
      x.lineTo(C + a + 34, PX);
      x.lineTo(C + a - 20, PX);
      x.fill();
    }
    x.restore();
    burst(x, C, 18, 130, 14, "#fff6c8", 5);
  },
};

// ------------------------------------------------------------------ ponteiros do mouse (40 px)
function pointers() {
  const files: Record<string, string> = {}, S = 40;
  const put = (name: string, f: (x: Ctx) => void) => {
    const [c, x] = cv(PX), [o, y] = cv(S);
    f(x);
    y.imageSmoothingQuality = "high";
    y.drawImage(inked(c, 9), 0, 0, S, S);
    files[`cursor-${name}.png`] = o.toDataURL("image/png");
    document.body.append(o);
  };
  const arrow = (x: Ctx, a: string, b: string) => {
    const q = x.createLinearGradient(20, 20, 200, 260);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    x.fillStyle = q;
    x.beginPath();
    for (const [px, py] of [[22, 22], [262, 176], [160, 198], [228, 322], [172, 350], [108, 226], [34, 296]]) x.lineTo(px, py);
    x.closePath();
    x.fill();
    x.fillStyle = "#fff8";
    x.beginPath();
    for (const [px, py] of [[40, 46], [218, 166], [130, 178], [50, 236]]) x.lineTo(px, py);
    x.fill();
  };
  put("seta", (x) => arrow(x, "#ffeeb8", "#b07a28"));
  put("nao", (x) => {
    arrow(x, "#c8c0b8", "#6a625a");
    x.strokeStyle = "#e03a26";
    x.lineWidth = 32;
    x.beginPath();
    x.arc(262, 262, 76, 0, 7);
    x.moveTo(210, 316);
    x.lineTo(314, 208);
    x.stroke();
  });
  put("ataque", (x) => x.drawImage(turned(blade("sword", 1), -Math.PI / 4, 1.5, 40, 40), 0, 0));
  put("saque", (x) => x.drawImage(model(geometryOf("mochila")!, { pad: 1.2 }), 0, 0));
  put("conversa", (x) => {
    x.fillStyle = "#f4e4bc";
    x.beginPath();
    x.roundRect(26, 40, 330, 218, 64);
    x.moveTo(90, 230);
    x.lineTo(70, 346);
    x.lineTo(190, 250);
    x.fill();
    x.fillStyle = "#6a3a1c";
    for (const px of [110, 191, 272]) {
      x.beginPath();
      x.arc(px, 150, 24, 0, 7);
      x.fill();
    }
  });
  put("escada", (x) => {
    x.fillStyle = "#ffd76a";
    x.beginPath();
    for (const [px, py] of [[130, 30], [254, 30], [254, 190], [340, 190], [192, 354], [44, 190], [130, 190]]) x.lineTo(px, py);
    x.fill();
  });
  return files;
}

const icones = {
  async build(g: string): Promise<{ files: Record<string, string>; index?: unknown }> {
    await loadSurfaces();
    if (g === "itens") {
      const ids = [...Object.keys(ITEM_TPL), "ouro"];
      const a = atlas(ids.map((id) => [id, inked(model(geometryOf(id)!, { pad: padOf(id) }), 6)]), 104, 8);
      return { files: { "itens.webp": a.url }, index: a.index };
    }
    if (g === "golpes") {
      const a = atlas(Object.entries(SPELL).map(([id, f]) => {
        const [c, x] = cv(PX);
        f(x);
        vignette(x);
        return [id, c];
      }), 112, 6);
      return { files: { "golpes.webp": a.url }, index: a.index };
    }
    if (g === "retratos") {
      const mood: Record<string, "happy" | "neutral"> = { berta: "happy", lia: "happy", pip: "happy", tobias: "happy", kaelen: "happy" };
      const a = atlas([
        ...NPCS.map((d): [string, HTMLCanvasElement] => [d.id, framed(person(d.app, d.eq, { mood: mood[d.id], size: 0.86, dy: 0.04 }), "#93a87a", "#2c3a2a")]),
        ...Object.keys(MONSTERS).map((id): [string, HTMLCanvasElement] => [id, beast(id)]),
      ], 144, 6);
      return { files: { "retratos.webp": a.url }, index: a.index };
    }
    if (g === "menu") {
      const pic = (id: string, o = {}) => inked(model(geometryOf(id)!, o), 7);
      const cross = () => {
        const w = blade("sword", 1), [c, x] = cv(PX);
        x.drawImage(inked(turned(w, 0.72, 1), 7), 0, 0);
        x.drawImage(inked(turned(w, -0.72, 1), 7), 0, 0);
        return c;
      };
      const a = atlas([
        ["personagem", pic("head-ferro")], ["mochila", pic("mochila")], ["missoes", pic("missoes")], ["mapa", pic("mapa")], ["batalha", cross()], ["opcoes", pic("opcoes")], ["conversa", pic("conversa")],
        ["for", pic("hands-ferro", { pad: 1 })], ["vit", pic("vit")], ["des", pic("feet-enferrujado")], ["int", pic("int")],
      ], 104, 6);
      return { files: { "menu.webp": a.url }, index: a.index };
    }
    return { files: pointers() };
  },
};
(window as unknown as { icones: typeof icones }).icones = icones;
