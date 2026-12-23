// Fotografa os modelos do jogo e monta os atlas de ícones. Rode com tools/icones.mjs.
//   itens     cada item da mochila          golpes  as 8 habilidades (modelo + efeito pintado)
//   retratos  moradores e monstros          menu    botões e atributos       cursores  ponteiros
import * as THREE from "three";
import { Animator } from "../src/game/anim";
import { Articulation } from "../src/game/articulation";
import { CLIPS } from "../src/game/clips";
import { CreatureView, isCreature } from "../src/game/creature";
import { CLASS_APPEARANCE, characterGeometry, faceLook, type Appearance, type Equipment } from "../src/game/gear";
import { LOOK, animeMaterial, setSmoothLook } from "../src/game/materials";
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
const tintOf = (id: string) => {
  const t = ITEM_TPL[id], f = t?.faixa;
  return f === "Bronze" ? "#eab070" : f === "Enferrujado" && t.kind !== "armor" ? "#d8b096" : "#ffffff";
};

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
  rig.bones.head.scale.setScalar(1.12);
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
function beast(id: string) {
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
  return framed(snap(s, at, f.size, f.yaw, f.pitch ?? 0.14), ...f.bg);
}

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
      const a = atlas(ids.map((id) => [id, inked(model(geometryOf(id)!, { tint: tintOf(id), pad: padOf(id) }), 6)]), 104, 8);
      return { files: { "itens.webp": a.url }, index: a.index };
    }
    if (g === "golpes") {
      const a = atlas(Object.entries(SPELL).map(([id, f]) => {
        const [c, x] = cv(PX);
        f(x);
        vignette(x);
        return [id, c];
      }), 112, 4);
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
