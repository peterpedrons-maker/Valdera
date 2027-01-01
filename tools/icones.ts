// Fotografa os modelos do jogo e monta os atlas de ícones. Rode com tools/icones.mjs.
//   itens     cada item da mochila          golpes  habilidades e treinos (modelo + efeito pintado)
//   retratos  moradores e monstros          menu    botões e atributos       cursores  ponteiros
import { DONS } from "../src/sim/data/talentos";
import { LEVA_3 } from "../src/sim/data/skills-leva3";
import { DESENHO_DOM } from "./icones-dons";
import { MONTARIAS } from "../src/sim/data/montarias";
import { ESCULTOR } from "../src/game/escultor";
import * as THREE from "three";
import { Animator } from "../src/game/anim";
import { Articulation } from "../src/game/articulation";
import { CLIPS } from "../src/game/clips";
import { CreatureView } from "../src/game/creature";
import { CLASS_APPEARANCE, characterGeometry, faceLook, type Appearance, type Equipment } from "../src/game/gear";
import { LOOK, animeMaterial, setSmoothLook } from "../src/game/materials";
import { stocky } from "../src/game/hero";
import { CHEFES_GENTE } from "../src/game/bichos/chefes-gente";
import { PESSOAS, PersonView, isPessoa } from "../src/game/pessoas";
import { NPCS } from "../src/game/npcs";
import { MAIN_OF, Rig, shieldGeometry, weaponPhoto, type WeaponId } from "../src/game/rig";
import { loadSurfaces } from "../src/game/surface";
import { ITEM_TPL, iconOf } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import { FERRAMENTA, RECURSO, type OficioId } from "../src/sim/data/oficios";
import { ENGRAVE } from "../src/sim/data/extras";
import { Rng } from "../src/sim/rng";
import { spawnMonster } from "../src/sim/monsterAI";
import { pecaDaClasse, vestir } from "../src/game/gear-classe";
import { simbolo } from "../src/game/fx-heroi";
import { CORTE_DE, RISCO, geometryOf, paletaDe } from "./fotos";
import { desenhaObjeto, ilustra, lapida, mix, relevo } from "./armaduras";
import { totemGeo, totemGuerraGeo, totemPedraGeo, trapGeo } from "../src/game/shots";
import { CLASSES } from "../src/sim/data/classes";
import { fighter } from "../src/sim/prova";
import type { ClassId } from "../src/sim/types";
import { FX, bisel, carregaFx, fundo, ladrilho, pincel, tinge } from "./pintura";
ESCULTOR.agora = true;

type Ctx = CanvasRenderingContext2D;
type V = [number, number, number];
setSmoothLook(true);
LOOK.uCamD.value = 0; // nada de recorte de copa aqui
const FLAT = 1640; // o material soma o relevo dos mapas: o estúdio fica nas cavernas (x ≥ 1400), onde o chão é plano
const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
const PX = 384;
R.setSize(PX, PX);
const mat = animeMaterial({ char: true });
const cam = new THREE.PerspectiveCamera(12, 1, 0.1, 200);
cam.layers.enableAll();

function stage(o: { warm?: string; rim?: string } = {}) {
  const s = new THREE.Scene();
  s.position.x = FLAT;
  const key = new THREE.DirectionalLight(o.warm ?? "#ffeccb", 3.3), rim = new THREE.DirectionalLight(o.rim ?? "#a8d0ff", 2.6);
  key.position.set(-5, 8, 7);
  rim.position.set(6, 3, -4);
  s.add(new THREE.HemisphereLight("#d4e0ff", "#5a4636", 1.05), key, rim);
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
function model(g: THREE.BufferGeometry, o: { pad?: number; tint?: string; yaw?: number; pitch?: number; dx?: number; dy?: number } = {}) {
  const s = stage(), m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  mat.color.set(o.tint ?? "#ffffff");
  g.computeBoundingBox();
  const up = (m.position.y = 0.02 - g.boundingBox!.min.y); // apoiado no chão: abaixo dele a profundidade dos personagens (materials.ts) embaralha as faces
  const c = g.boundingBox!.getCenter(new THREE.Vector3()).add(new THREE.Vector3(FLAT, up, 0)), z = g.boundingBox!.getSize(new THREE.Vector3());
  s.add(m);
  c.x += z.x * (o.dx ?? 0), c.y += z.y * (o.dy ?? 0);
  const out = snap(s, c, Math.max(z.x, z.y) * (o.pad ?? 1.16), o.yaw, o.pitch);
  mat.color.set("#ffffff");
  return out;
}
// espada e poção pequena ocupam menos do quadro: dá pra comparar tamanho batendo o olho
const padOf = (id: string) => (/^espada/.test(id) ? 1.42 : /^(caldo|brasa|ensopado)/.test(id) ? 1.16 : /-p$/.test(id) ? 1.5 : /^hands/.test(id) ? 1.1 : /^shoulders/.test(id) ? 1.06 : /^legs/.test(id) ? 1.04 : 1.1);

// armadura dentro de um ícone de habilidade: a mesma ilustração da mochila
const PRONTA = new WeakSet<HTMLCanvasElement>(), veste = (id: string) => { const [c, x] = cv(PX), b = id.replace(/~.$/, ""); ilustra(x, b, ITEM_TPL[b].slot!, paletaDe(id)); PRONTA.add(c); return c; };
// arma comprida: chega perto da cabeça dela (é ali que uma se distingue da outra); o resto sai do quadro
const CABECA: Record<string, [zoom: number, anda: number]> = { greatsword: [0.86, 0.05], katana: [0.86, 0.05], sword: [0.92, 0.02], mace: [0.8, 0.1], axe: [0.74, 0.14], staff: [0.68, 0.18], crozier: [0.68, 0.18], wand: [0.86, 0.06], bow: [0.92, 0], crossbow: [0.94, 0], flute: [0.92, 0] };
const TOM: Record<string, string> = {
  minerio: "brightness(.55) saturate(1.6) contrast(1.15)", lingote: "brightness(.5) saturate(1.8) contrast(1.2)", lisa: "brightness(.5) contrast(1.1)", cristal: "saturate(.5) brightness(1.25)", "cristal-raro": "hue-rotate(40deg) saturate(2.4) brightness(.8)",
  lenha: "saturate(.45) brightness(1.4)", madeira: "saturate(.45) brightness(1.45)", haste: "saturate(.45) brightness(1.5)", carvao: "hue-rotate(-20deg) saturate(3) brightness(1.3)", seiva: "hue-rotate(150deg) brightness(1.25)", cerne: "hue-rotate(-60deg) saturate(1.8) brightness(1.3)",
  folha: "hue-rotate(45deg) saturate(.75) brightness(1.35)", raiz: "hue-rotate(-100deg) brightness(1.15)", flor: "hue-rotate(170deg) saturate(.8) brightness(1.2)", "flor-rara": "hue-rotate(50deg) saturate(.7) brightness(1.25)", tecido: "saturate(.4) brightness(1.5)", tinta: "hue-rotate(-60deg) saturate(1.6) brightness(1.2)",
  couro: "saturate(.4) brightness(.85)", curtido: "saturate(.35) brightness(.8)", garra: "sepia(.5) brightness(1.7)", tendao: "hue-rotate(150deg) saturate(.6)", "tendao-raro": "hue-rotate(-50deg) saturate(1.8) brightness(1.4)",
  peixe: "hue-rotate(-28deg) saturate(1.1) brightness(.78)", oleo: "brightness(.55)", concha: "saturate(.5) brightness(.5)", perola: "hue-rotate(20deg) saturate(1.8) brightness(1.25)",
  caldo: "hue-rotate(-25deg) saturate(1.2)", brasa: "hue-rotate(-20deg) brightness(.85)", ensopado: "hue-rotate(60deg) saturate(.9)", elixir: "hue-rotate(-70deg) brightness(1.1)",
};
function objeto(id: string, suf = "") {
  // armadura é ilustração, com a paleta do item (armaduras.ts); arma e o resto são foto do modelo
  const arm = ITEM_TPL[id];
  if (arm?.kind === "armor" && arm.visual) { const [c, x] = cv(PX); ilustra(x, id, arm.slot!, paletaDe(id + suf)); return c; }
  // grau Alto: o desenho do Médio com a cor do material novo (aço negro, freixo, geada, fera); a marca III vem por cima
  const irmao = id.endsWith("-alto") ? id.replace(/alto$/, "medio") : /^(caldo|brasa|ensopado|elixir)-g$/.test(id) ? id.replace(/g$/, "m") : null;
  if (irmao) { const [c, x] = cv(PX); x.filter = TOM[id.replace(/-(alto|g)$/, "")] ?? "hue-rotate(150deg) saturate(1.15)"; x.drawImage(objeto(irmao), 0, 0); return c; }
  const feito = desenhaObjeto(id, id.endsWith("-medio")); if (feito) return feito;
  const g = geometryOf(id + suf)!, t = ITEM_TPL[id], [k, d] = (t?.weaponVisual && CABECA[t.weaponVisual.type]) ?? [1, 0];
  return lapida(model(g, { pad: padOf(id) * k * (t?.weaponVisual && k === 1 ? 0.98 : 1) * (/^espada/.test(id) ? 0.84 : 1), dx: d, dy: d }));
}
// marca do tier Médio no canto de baixo: dois riscos dourados
function dois(x: Ctx, n = 2) {
  x.save();
  x.lineCap = "round";
  for (const [w, c] of [[34, "#120a06"], [19, "#ffd36a"]] as [number, string][]) for (let i = 2 - n; i < 2; i++) {
    x.lineWidth = w;
    x.strokeStyle = c;
    x.beginPath();
    x.moveTo(PX - 84 + i * 40, PX - 100);
    x.lineTo(PX - 84 + i * 40, PX - 40);
    x.stroke();
  }
  x.restore();
}
// desenho no meio do pergaminho: diz de longe o que ele grava
function rune(x: Ctx, k: string, cor = "#5a2a14") {
  const T = Math.PI * 2, L = (...p: [number, number][]) => { x.beginPath(); for (const q of p) x.lineTo(...q); };
  x.save();
  x.translate(PX / 2, PX / 2 + 2);
  x.scale(1.5, 1.5);
  x.lineJoin = x.lineCap = "round";
  x.strokeStyle = x.fillStyle = cor;
  if (cor !== "#5a2a14") x.scale(0.94, 0.94), (x.shadowColor = cor), (x.shadowBlur = 16);
  x.lineWidth = 9;
  const heart = () => { x.beginPath(); x.moveTo(0, 34); x.bezierCurveTo(-52, 0, -32, -38, 0, -14); x.bezierCurveTo(32, -38, 52, 0, 0, 34); };
  const shield = () => { x.beginPath(); x.moveTo(-28, -32); x.lineTo(28, -32); x.lineTo(28, 2); x.quadraticCurveTo(24, 26, 0, 38); x.quadraticCurveTo(-24, 26, -28, 2); x.closePath(); };
  const sword = () => { L([0, -38], [0, 20]); x.stroke(); L([-18, 14], [18, 14]); x.stroke(); L([0, 16], [0, 34]); x.stroke(); };
  const target = (r = 30) => { x.beginPath(); x.arc(0, 0, r, 0, T); x.stroke(); x.beginPath(); x.arc(0, 0, 7, 0, T); x.fill(); };
  const wind = () => { for (const y of [-20, 0, 20]) { L([-34, y], [14, y]); x.stroke(); x.beginPath(); x.arc(16, y - 9, 9, Math.PI * 0.5, Math.PI * 1.9, true); x.stroke(); } };
  const D: Record<string, () => void> = {
    atk: sword,
    atkPct: () => { x.save(); x.translate(-12, 0); sword(); x.restore(); L([14, -4], [28, -22], [42, -4]); x.stroke(); L([28, -20], [28, 24]); x.stroke(); },
    hpMax: () => (heart(), x.fill()),
    hpRegen: () => { heart(); x.stroke(); L([-13, 2], [13, 2]); x.stroke(); L([0, -11], [0, 15]); x.stroke(); },
    def: () => (shield(), x.fill()),
    block: () => { shield(); x.stroke(); L([-15, -8], [15, -8]); x.stroke(); L([0, -20], [0, 20]); x.stroke(); },
    mres: () => { shield(); x.stroke(); x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * T, r = i % 2 ? 7 : 17; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r - 2); } x.fill(); },
    acc: () => { target(); for (let i = 0; i < 4; i++) { x.rotate(T / 4); L([24, 0], [40, 0]); x.stroke(); } },
    eva: () => { x.beginPath(); x.moveTo(-30, 34); x.quadraticCurveTo(-14, -36, 34, -36); x.quadraticCurveTo(28, 14, -30, 34); x.stroke(); L([-30, 34], [16, -18]); x.stroke(); },
    moveSpd: wind,
    atkSpd: () => { L([10, -40], [-20, 4], [6, 4], [-10, 40], [24, -8], [-2, -8], [10, -40]); x.fill(); },
    pen: () => { shield(); x.stroke(); L([-40, 30], [36, -34]); x.stroke(); L([16, -38], [38, -36], [38, -14]); x.stroke(); },
    critRate: () => { x.beginPath(); x.moveTo(-42, 0); x.quadraticCurveTo(0, -42, 42, 0); x.quadraticCurveTo(0, 42, -42, 0); x.stroke(); x.beginPath(); x.arc(0, 0, 13, 0, T); x.fill(); },
    critDmg: () => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * T, r = i % 2 ? 16 : 40; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.closePath(); x.fill(); },
    critCap: () => { x.save(); x.translate(0, 12); x.scale(0.8, 0.8); D.critRate(); x.restore(); L([-18, -18], [0, -38], [18, -18]); x.stroke(); },
    skillDmg: () => { x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(-42, 24, -24, -8, -6, -40); x.bezierCurveTo(2, -16, 14, -20, 14, -28); x.bezierCurveTo(40, 4, 34, 30, 0, 38); x.fill(); },
    bencao: () => { x.beginPath(); x.arc(0, 0, 13, 0, T); x.fill(); for (let i = 0; i < 8; i++) { x.rotate(T / 8); L([22, 0], [36, 0]); x.stroke(); } },
  };
  D[k]?.();
  x.restore();
}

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
const backdrop = (x: Ctx, a: string, b: string) => fundo(x, PX, a, b);
// foto vazia já foi publicada por engano: aqui ela para a ferramenta
function cheia(im: HTMLCanvasElement) {
  const d = im.getContext("2d")!.getImageData(0, 0, PX, PX).data; let n = 0;
  for (let i = 3; i < d.length; i += 64) if (d[i] > 60) n++;
  if (n < 60) throw new Error("retrato vazio: o estúdio (FLAT) caiu em cima do relevo de algum mapa?");
}
function framed(im: HTMLCanvasElement, a: string, b: string) {
  cheia(im);
  const [c, x] = cv(PX);
  backdrop(x, a, b);
  x.drawImage(inked(im, 4), 0, 0);
  return bisel(pincel(c, 1));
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
  javali: { at: [0, 0, 0.1], size: 1.0, yaw: -0.7, bg: ["#a8a05a", "#3a3a1c"] },
  urso: { at: [0, 0, 0.1], size: 1.35, yaw: -0.6, bg: ["#7a9a78", "#223426"] },
  ratazana: { at: [0, 0, 0.05], size: 0.72, yaw: -0.65, bg: ["#8a7a60", "#2a2218"] },
  morcego: { at: [0, -0.12, 0], size: 1.0, yaw: -0.25, bg: ["#7a6a9a", "#201a30"] },
  aranha: { at: [0, -0.42, 0.1], size: 1.25, yaw: -0.5, pitch: 0.4, bg: ["#8a7a60", "#2a2218"] },
  esqueleto: { at: [0, -0.3, 0], size: 0.72, yaw: -0.4, bg: ["#6a8a9a", "#18262e"] },
};
function beast(id: string, cut = false) {
  const s = stage(), sim = spawnMonster(id, MONSTERS[id].levels[0], 0, 0, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
  sim.facing = 0;
  const v = new CreatureView(sim, s as THREE.Scene);
  for (let i = 0; i < 6; i++) (sim.t += 0.05), v.update(0.05);
  v.group.rotation.x = 0;
  v.group.updateMatrixWorld(true);
  const head: THREE.Object3D | null = (v as unknown as { head?: THREE.Object3D }).head ?? null;
  // quadrúpede: mira a cabeça; criatura: uma altura do corpo
  const at = head ? wp(head) : new THREE.Vector3(FLAT, v.topY, 0);
  const f = FRAME[id] ?? { ...FRAME.lobo, size: 0.86 }; // o lobo branco do Arqueiro usa o enquadramento do cinzento
  at.add(new THREE.Vector3(...f.at));
  const im = snap(s, at, f.size, f.yaw, f.pitch ?? 0.14);
  return cut ? inked(im, 5) : framed(im, ...f.bg);
}
// monstro do bestiário: gente de busto, bicho de corpo inteiro, enquadrado pelo que apareceu na foto
const LAND: [RegExp, string, string][] = [[/Casulos/, "#a8b48e", "#1e2620"], [/Serraria/, "#b8905c", "#2a1c12"], [/Moinho/, "#7a9a98", "#16262a"], [/Esconderijo/, "#b08a58", "#241a12"], [/Cripta/, "#6f84a8", "#161c2a"], [/Campos de Cinza|Forjas|Cratera/, "#a8705a", "#2e1a18"], [/Gelada|Trolls|Grifos|Passo/, "#9ab4c8", "#26323e"], [/Aurem|Mortos|Arrabalde|Alquimistas|Cidade|Ferida/, "#9086a8", "#262032"], [/Praia|Porto|Navios/, "#8ab0b0", "#1e3034"], [/Salinas|Garganta/, "#c8ac80", "#3a2c1c"]];
function wild(id: string) {
  const t = MONSTERS[id], bg = [...(LAND.find(([r]) => r.test(t.map ?? "")) ?? [0, "#93a87a", "#2c3a2a"])] as [unknown, string, string];
  const s = stage(), sim = spawnMonster(id, t.levels[0], 0, 0, 0, new THREE.Vector3(), new THREE.Vector3(), new Rng(3));
  sim.facing = 0;
  sim.state = "recover";
  const who = isPessoa(id), fig = id in CHEFES_GENTE, v = who ? new PersonView(sim, s as THREE.Scene) : new CreatureView(sim, s as THREE.Scene);
  for (let i = 0; i < 6; i++) (sim.t += 0.05), v.update(0.05);
  v.group.rotation.x = 0;
  v.group.visible = true;
  if (who) v.group.rotation.y = ["greatsword", "axe"].includes(PESSOAS[id].w[0]) ? 0.75 : -0.35;
  v.group.updateMatrixWorld(true);
  if (t.boss) (bg[1] = "#b0503c"), (bg[2] = "#2a0e10");
  else if (t.rare) (bg[1] = "#c89a48"), (bg[2] = "#32200c");
  if (fig) return framed(snap(s, new THREE.Vector3(FLAT, v.topY * 0.8, 0), v.topY * 0.62, 0.3, 0.1), bg[1], bg[2]);
  if (who) return framed(snap(s, new THREE.Vector3(FLAT, v.topY * 0.765, 0), v.topY * 0.54, 0, 0.1), bg[1], bg[2]);
  // corpo inteiro: foto larga, mede o que saiu e refaz justo
  const size = Math.max(2.4, v.topY * 1.9), at = new THREE.Vector3(FLAT, v.topY * 0.5, 0), wide = snap(s, at, size, 0.5, 0.2), px = wide.getContext("2d")!.getImageData(0, 0, PX, PX).data;
  let x0 = PX, x1 = 0, y0 = PX, y1 = 0;
  for (let y = 0; y < PX; y += 2) for (let x = 0; x < PX; x += 2) if (px[(y * PX + x) * 4 + 3] > 60) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
  const w = Math.max(x1 - x0, y1 - y0, 40), k = size / PX, cx = (x0 + x1) / 2 - PX / 2, cy = PX / 2 - (y0 + y1) / 2;
  at.add(new THREE.Vector3(Math.cos(0.5) * cx * k, cy * k, -Math.sin(0.5) * cx * k));
  return framed(snap(s, at, w * k * 1.06, 0.5, 0.2), bg[1], bg[2]);
}
const beastCut = (id: string) => beast(id, true);
// montaria: corpo inteiro num trote parado, ou só a cabeça (o botão da janela)
function monta(id: string, rosto = false) {
  const s = stage(), sim = { tpl: { id, body: id, levels: [1, 1], scale: 1, speed: 5 }, level: 1, facing: 0, pos: new THREE.Vector3(), state: "wander", t: 0, deadT: 0 } as unknown as ConstructorParameters<typeof CreatureView>[0];
  const v = new CreatureView(sim, s as THREE.Scene), q = v as unknown as { run: number; phase: number; B: THREE.Bone[] };
  for (let i = 0; i < 40; i++) (q.run = rosto ? 0.2 : 0.55), (q.phase = rosto ? 2.2 : 3.67), (sim.pos.x += 0.0001), v.update(0.016);
  v.group.position.x = 0, v.group.rotation.x = 0, v.group.visible = true;
  v.group.updateMatrixWorld(true);
  if (rosto) return inked(snap(s, wp(q.B[1]).add(new THREE.Vector3(0.08, -0.1, 0.12)), 0.92, -0.85, 0.05), 7);
  return framed(snap(s, new THREE.Vector3(FLAT, 0.98, 0.17), 2.7, -0.85, 0.12), "#a8a070", "#2c3320");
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
  moon(0.3, "#fffdf0", 6, 0.95);
  const am = (a0 + a1) / 2;
  x.globalAlpha = 0.5, x.translate(Math.cos(am) * r * 0.86, Math.sin(am) * r * 0.86), x.rotate(am), x.drawImage(tinge(FX.veu, col), -w * 1.6, -r * 0.7, w * 3.2, r * 1.4);
  x.restore();
}
function burst(x: Ctx, cx: number, cy: number, r: number, n: number, col: string, seed = 3, core = true) {
  const g = new Rng(seed);
  x.save();
  x.globalCompositeOperation = "lighter";
  x.globalAlpha = 0.95;
  const tam = r * 2.7;
  x.translate(cx, cy), x.rotate(seed), x.drawImage(tinge(core ? FX.estouro : FX.halo, col), -tam / 2, -tam / 2, tam, tam), x.rotate(-seed), x.translate(-cx, -cy);
  x.shadowColor = col;
  x.shadowBlur = 12;
  for (let i = 0; i < n; i += 2) {
    const a = ((i + g.range(-0.25, 0.25)) / n) * 6.283, l = r * g.range(0.55, 1), w = g.range(0.03, 0.075);
    x.fillStyle = i % 3 ? col : "#fff6dc";
    x.globalAlpha = 0.45;
    x.beginPath();
    x.moveTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
    x.lineTo(cx + Math.cos(a + w * 3) * r * 0.16, cy + Math.sin(a + w * 3) * r * 0.16);
    x.lineTo(cx + Math.cos(a - w * 3) * r * 0.16, cy + Math.sin(a - w * 3) * r * 0.16);
    x.fill();
  }
  if (core) {
    const q = x.createRadialGradient(cx, cy, 0, cx, cy, r * 0.5);
    q.addColorStop(0, "#fffdf2");
    q.addColorStop(0.3, col);
    q.addColorStop(1, "#0000");
    x.globalAlpha = 0.7;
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
  x.globalAlpha = al * 0.8;
  x.fillStyle = q;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
  x.globalAlpha = al * 0.7;
  x.drawImage(tinge(FX.veu, col), cx - r * 1.15, cy - r * 1.15, r * 2.3, r * 2.3);
  x.restore();
}
const turned = (im: HTMLCanvasElement, a: number, k = 1, dx = 0, dy = 0) => {
  const [c, x] = cv(PX);
  if (PRONTA.has(im)) PRONTA.add(c);
  x.translate(PX / 2 + dx, PX / 2 + dy);
  x.rotate(a);
  x.scale(k, k);
  x.drawImage(im, -PX / 2, -PX / 2);
  return c;
};
// espada em pé, ponta pra cima
const blade = (id: WeaponId, v: number) => model(weaponPhoto(id, v).rotateZ(id === "bow" ? Math.PI / 2 : 0).rotateX(-Math.PI / 2).rotateY(0.22), { pad: 1.08 });
const vignette = (x: Ctx) => {
  const g = x.createRadialGradient(PX / 2, PX / 2, PX * 0.4, PX / 2, PX / 2, PX * 0.74);
  g.addColorStop(0, "#0000");
  g.addColorStop(1, "#000b");
  x.fillStyle = g;
  x.fillRect(0, 0, PX, PX);
};
// um dos desenhos dos efeitos (fx-heroi.ts), com contorno e brilho, em cima do ícone
function simb(x: Ctx, id: string, a: number, b: number, tam: number, claro: string, cor: string, feito?: HTMLCanvasElement) {
  const im = feito ?? ((simbolo(id) as THREE.CanvasTexture).image as HTMLCanvasElement), pinta = (c: string) => { const v = document.createElement("canvas"); v.width = v.height = 256; const q = v.getContext("2d")!; q.drawImage(im, 0, 0, 256, 256); q.globalCompositeOperation = "source-in"; q.fillStyle = c; q.fillRect(0, 0, 256, 256); return v; };
  void pinta;
  relevo(x, (y) => y.drawImage(im, a - tam / 2, b - tam / 2, tam, tam), mix(claro, cor, 0.45), "ouro", [], { chanfro: 4, barriga: 5 }), x.save(), (x.globalCompositeOperation = "lighter"), (x.globalAlpha = 0.35), (x.shadowColor = cor), (x.shadowBlur = 26), x.drawImage(pinta(cor), a - tam / 2, b - tam / 2, tam, tam), x.restore();
}
const C = PX / 2;
// ---- desenhos que se repetem nas três classes de fora do reino
const put = (x: Ctx, im: HTMLCanvasElement, w = 7) => x.drawImage(inked(PRONTA.has(im) ? im : lapida(im), Math.min(w, 2.4)), 0, 0);
const arm = (id: WeaponId, v: number, a: number, k = 1.15, dx = 0, dy = 0) => turned(blade(id, v), a, k, dx, dy);
// flecha pintada: (cx, cy) é a ponta, `a` a direção
function dart(x: Ctx, cx: number, cy: number, a: number, l = 260, k = 1, fletch = "#e9dfc6", head = "#c4d0de") {
  // flecha de guerra: haste roliça, duas penas de verdade e ponta de ferro com nervura
  x.save(), x.translate(cx, cy), x.rotate(a);
  relevo(x, (y) => y.fillRect(-l, -5.5 * k, l - 30 * k, 11 * k), "#a8764a", "couro", [], { grao: 0.4 });
  for (const q of [-1, 1]) { const p = new Path2D(`M${-l - 4} ${q * 3} L${-l + 18 * k} ${q * 31 * k} L${-l + 92 * k} ${q * 29 * k} L${-l + 74 * k} ${q * 4} Z`); relevo(x, (y) => y.fill(p), fletch, "pano", [0, 1, 2, 3].map((i) => `M${-l + 14 + i * 18 * k} ${q * 4} L${-l + 28 + i * 18 * k} ${q * 30 * k}`), { barriga: 5, chanfro: 3 }); }
  relevo(x, (y) => y.fill(new Path2D(`M12 0 L${-60 * k} ${-26 * k} L${-44 * k} ${-5 * k} L${-74 * k} ${-5 * k} L${-74 * k} ${5 * k} L${-44 * k} ${5 * k} L${-60 * k} ${26 * k} Z`)), head, "metal", [`M8 0 L${-56 * k} 0`], { barriga: 14 });
  x.restore();
}
function drop(x: Ctx, cx: number, cy: number, r: number, a: string, b: string, _line = "") {
  const p = new Path2D(); p.moveTo(cx, cy - r * 2), p.bezierCurveTo(cx + r * 0.5, cy - r, cx + r, cy - r * 0.4, cx + r, cy + r * 0.15), p.arc(cx, cy + r * 0.15, r, 0, Math.PI), p.bezierCurveTo(cx - r, cy - r * 0.4, cx - r * 0.5, cy - r, cx, cy - r * 2);
  relevo(x, (y) => y.fill(p), mix(a, b, 0.62), "joia", [], { barriga: r * 0.9 }), (x.fillStyle = "#ffffffb8"), x.beginPath(), x.ellipse(cx - r * 0.42, cy - r * 0.05, r * 0.1, r * 0.3, 0.35, 0, 7), x.fill();
}
function ball(x: Ctx, cx: number, cy: number, r: number, col: string, deep: string) {
  // esfera viva: miolo aceso, redemoinho pintado dentro e chama saindo da beira
  glow(x, cx, cy, r * 2.1, col, 0.75), x.save(), (x.globalCompositeOperation = "lighter");
  for (let i = 0; i < 3; i++) x.save(), x.translate(cx, cy), x.rotate(i * 2.1), (x.globalAlpha = 0.85), x.drawImage(tinge(i ? FX.veu : FX.fogo, col), -r * 1.55, -r * 1.55, r * 3.1, r * 3.1), x.restore(); x.restore();
  const q = x.createRadialGradient(cx - r * 0.2, cy - r * 0.24, r * 0.05, cx, cy, r); q.addColorStop(0, "#fffbe8"), q.addColorStop(0.3, col), q.addColorStop(0.82, deep), q.addColorStop(1, mix(deep, col, 0.5)); x.save(), x.beginPath(), x.arc(cx, cy, r, 0, 7), x.clip(), (x.fillStyle = q), x.fillRect(cx - r, cy - r, r * 2, r * 2), (x.globalCompositeOperation = "lighter");
  for (let i = 0; i < 2; i++) x.save(), x.translate(cx, cy), x.rotate(1 + i * 2.6), (x.globalAlpha = 0.8), x.drawImage(tinge(FX.giro, col), -r * 1.15, -r * 1.15, r * 2.3, r * 2.3), x.restore(); x.restore();
}
// rastro que afina atrás de uma coisa que voa
function trail(x: Ctx, cx: number, cy: number, a: number, l: number, w: number, col: string) {
  x.save();
  x.translate(cx, cy);
  x.rotate(a);
  x.globalCompositeOperation = "lighter";
  const g = new Rng(7);
  for (let i = 0; i < 5; i++) { const o = g.range(-0.9, 0.9) * w, L = l * g.range(0.7, 1.15); x.save(), x.translate(-L * 0.5, o), x.rotate(Math.PI / 2), (x.globalAlpha = 0.9), x.drawImage(tinge(FX.risco, i % 2 ? col : "#fff4d8"), -w * 1.1, -L / 2, w * 2.2, L), x.restore(); }
  for (let i = 0; i < 5; i++) {
    const o = g.range(-0.8, 0.8) * w, L = l * g.range(0.55, 1), q = x.createLinearGradient(0, 0, -L, 0);
    q.addColorStop(0, i % 3 ? col : "#fff4d8");
    q.addColorStop(1, "#0000");
    x.fillStyle = q;
    x.globalAlpha = 0.75;
    x.beginPath();
    x.moveTo(0, o - w * 0.3);
    x.quadraticCurveTo(-L * 0.4, o * 1.3, -L, o * 0.3);
    x.quadraticCurveTo(-L * 0.4, o * 1.3 + w * 0.2, 0, o + w * 0.3);
    x.fill();
  }
  x.restore();
}
function eye(x: Ctx, iris: string, deep: string, ink = "#1a1006") {
  x.save();
  x.lineJoin = "round";
  const lid = () => { x.beginPath(); x.moveTo(26, C + 10); x.quadraticCurveTo(C, C - 170, PX - 26, C + 4); x.quadraticCurveTo(C, C + 128, 26, C + 10); };
  lid();
  x.lineWidth = 26;
  x.strokeStyle = ink;
  x.stroke();
  x.fillStyle = "#fff6e0";
  x.fill();
  lid();
  x.clip();
  ball(x, C, C - 6, 84, iris, deep);
  x.beginPath();
  x.ellipse(C, C - 6, 26, 60, 0, 0, 7);
  x.fillStyle = ink;
  x.fill();
  x.beginPath();
  x.arc(C - 28, C - 42, 15, 0, 7);
  x.fillStyle = "#fff";
  x.fill();
  x.restore();
}
function reticle(x: Ctx, r: number, col: string, w = 12) {
  x.save();
  x.translate(C, C);
  x.strokeStyle = col;
  x.shadowColor = col;
  x.shadowBlur = 24;
  x.lineCap = "round";
  x.lineWidth = w;
  x.beginPath();
  x.arc(0, 0, r, 0, 7);
  x.stroke();
  for (let i = 0; i < 4; i++) {
    x.rotate(Math.PI / 2);
    x.beginPath();
    x.moveTo(r * 0.68, 0);
    x.lineTo(r * 1.22, 0);
    x.stroke();
  }
  x.restore();
}
function bolt(x: Ctx, pts: [number, number][], col: string, w = 16) {
  // raio: galho pintado por trás, e um fio quebrado que afina
  x.save(), (x.globalCompositeOperation = "lighter"); const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.25;
  x.save(), x.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + 0.5), (x.globalAlpha = 0.9), x.drawImage(tinge(FX.eletrico, col), -L / 2, -L / 2, L, L), x.restore();
  const g = new Rng(Math.round(a[0] + b[1])), q: [number, number][] = []; pts.forEach((p, i) => { q.push(p); const n = pts[i + 1]; if (n) for (const u of [0.35, 0.68]) q.push([p[0] + (n[0] - p[0]) * u + g.range(-w, w), p[1] + (n[1] - p[1]) * u + g.range(-w, w)]); });
  (x.lineJoin = "round"), (x.lineCap = "round"), (x.shadowColor = col); for (const [k, c, s] of [[1.15, col, 26], [0.42, "#f4f8ff", 8]] as [number, string, number][]) { (x.shadowBlur = s), (x.strokeStyle = c); for (let i = 0; i + 1 < q.length; i++) (x.lineWidth = w * k * (1 - 0.6 * (i / q.length))), x.beginPath(), x.moveTo(...q[i]), x.lineTo(...q[i + 1]), x.stroke(); }
  x.restore();
}
// caco de gelo ou cristal
function shard(x: Ctx, cx: number, cy: number, a: number, l: number, w: number) {
  // prisma: três faces, cada uma com a sua luz
  x.save(), x.translate(cx, cy), x.rotate(a), (x.shadowColor = "#02081ad0"), (x.shadowBlur = 12), (x.shadowOffsetY = 5);
  const f = (c1: string, c2: string, ...p: [number, number][]) => { const g = x.createLinearGradient(0, -l, 0, l); g.addColorStop(0, c1), g.addColorStop(1, c2), (x.fillStyle = g), x.beginPath(); for (const q of p) x.lineTo(...q); x.closePath(), x.fill(), (x.shadowColor = "#0000"); };
  f("#5aa4dc", "#1d4f86", [0, -l], [w, -l * 0.25], [w * 0.62, l * 0.75], [0, l], [-w * 0.62, l * 0.75], [-w, -l * 0.25]), f("#e8f8ff", "#6cb8e6", [0, -l], [-w, -l * 0.25], [-w * 0.62, l * 0.75], [-w * 0.2, l * 0.92], [-w * 0.28, -l * 0.18]), f("#b4e2fa", "#3f8cc8", [0, -l], [-w * 0.28, -l * 0.18], [-w * 0.2, l * 0.92], [w * 0.3, l * 0.88], [w * 0.42, -l * 0.2]);
  (x.strokeStyle = "#ffffffd0"), (x.lineWidth = 2.6), x.beginPath(), x.moveTo(0, -l), x.lineTo(-w * 0.28, -l * 0.18), x.lineTo(-w * 0.2, l * 0.92), x.moveTo(-w * 0.28, -l * 0.18), x.lineTo(-w, -l * 0.25), x.stroke(), x.restore();
}
const claws = (x: Ctx, col: string, n = 3) => { for (let i = 0; i < n; i++) slash(x, C - 130 + i * 76, C + 60 - i * 12, 220, -0.95, 0.6, 40, col); };

// ---- peças dos desenhos do nível 30 e 40
function ringOf(x: Ctx, cx: number, cy: number, r: number, w: number, col: string, flat = 1, rot = 0) {
  x.save();
  x.translate(cx, cy);
  x.rotate(rot);
  x.scale(1, flat);
  x.globalCompositeOperation = "lighter";
  x.shadowColor = col;
  x.shadowBlur = 22;
  x.strokeStyle = col;
  x.lineWidth = w;
  x.beginPath();
  x.arc(0, 0, r, 0, 7);
  x.stroke();
  x.restore();
}
function inkFill(x: Ctx, a: string, b: string, _line: string, r: number, _w = 13) {
  // o caminho corrente vira peça com relevo (o contexto guarda o caminho; a máscara sai de um recorte dele)
  const t = x.getTransform(), [m, y] = cv(PX); y.setTransform(t), (y.fillStyle = "#fff"); const g = x as unknown as { __p?: Path2D }; void g;
  const [k, z] = cv(PX); z.drawImage(x.canvas, 0, 0); // guarda o que já está pintado
  x.save(), x.setTransform(1, 0, 0, 1, 0, 0), (x.globalCompositeOperation = "copy"), (x.fillStyle = "#0000"), x.fillRect(0, 0, PX, PX), x.restore(), x.save(), (x.shadowColor = "#0000"), (x.fillStyle = "#fff"), x.fill(), x.restore(), y.setTransform(1, 0, 0, 1, 0, 0), y.drawImage(x.canvas, 0, 0);
  x.save(), x.setTransform(1, 0, 0, 1, 0, 0), (x.globalCompositeOperation = "copy"), x.drawImage(k, 0, 0), (x.globalCompositeOperation = "source-over"), relevo(x, (q) => q.drawImage(m, 0, 0), mix(a, b, 0.6), "joia", [], { barriga: Math.min(34, r * 0.5) }), x.restore();
}
function heart(x: Ctx, cx: number, cy: number, k: number, a: string, b: string, line: string) {
  x.save();
  x.translate(cx, cy);
  x.beginPath();
  x.moveTo(0, 46 * k);
  x.bezierCurveTo(-66 * k, 4 * k, -48 * k, -50 * k, -17 * k, -42 * k);
  x.quadraticCurveTo(-4 * k, -38 * k, 0, -24 * k);
  x.quadraticCurveTo(4 * k, -38 * k, 17 * k, -42 * k);
  x.bezierCurveTo(48 * k, -50 * k, 66 * k, 4 * k, 0, 46 * k);
  inkFill(x, a, b, line, 48 * k);
  x.beginPath();
  x.ellipse(-22 * k, -22 * k, 6 * k, 11 * k, 0.6, 0, 7);
  x.fillStyle = "#ffffffc0";
  x.fill();
  x.restore();
}
function arrowHead(x: Ctx, cx: number, cy: number, a: number, r: number, col: string) {
  x.save(), x.translate(cx, cy), x.rotate(a), relevo(x, (y) => y.fill(new Path2D(`M${r} 0 L${-r * 0.7} ${-r * 0.8} L${-r * 0.34} 0 L${-r * 0.7} ${r * 0.8} Z`)), col, "ouro", [], { chanfro: 6, barriga: 10 }), x.restore();
}
function spear(x: Ctx, cx: number, cy: number, a: number, l: number, col: string, glowC: string) {
  x.save();
  x.translate(cx, cy);
  x.rotate(a);
  const q = x.createLinearGradient(-l, 0, 0, 0);
  q.addColorStop(0, glowC + "00");
  q.addColorStop(0.3, glowC);
  q.addColorStop(1, col);
  x.beginPath();
  x.moveTo(0, 0);
  for (const [u, w] of [[-104, 40], [-88, 12], [-l, 10], [-l, -10], [-88, -12], [-104, -40]]) x.lineTo(u, w);
  x.closePath();
  x.lineJoin = "round";
  x.lineWidth = 14;
  x.strokeStyle = "#2a1804";
  x.stroke();
  x.shadowColor = glowC;
  x.shadowBlur = 30;
  x.fillStyle = q;
  x.fill();
  x.restore();
}
function note(x: Ctx, cx: number, cy: number, k: number, col: string) {
  x.save();
  x.translate(cx, cy);
  x.scale(k, k);
  for (const [w, c] of [[20, "#0e2a16"], [9, col]] as [number, string][]) {
    x.strokeStyle = x.fillStyle = c;
    x.lineWidth = w;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(12, 30);
    x.lineTo(12, -40);
    x.quadraticCurveTo(18, -14, 42, -12);
    x.stroke();
    x.beginPath();
    x.ellipse(-4, 34, 17 + w * 0.32, 12 + w * 0.32, -0.4, 0, 7);
    x.fill();
  }
  x.restore();
}
function leafOf(x: Ctx, cx: number, cy: number, a: number, l: number, c1: string, c2: string) {
  x.save(), x.translate(cx, cy), x.rotate(a);
  const p = new Path2D(`M0 0 C${l * 0.34} ${-l * 0.25} ${l * 0.26} ${-l * 0.7} 0 ${-l} C${-l * 0.26} ${-l * 0.7} ${-l * 0.34} ${-l * 0.25} 0 0 Z`), n = [`M0 0 L0 ${-l * 0.9}`]; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) n.push(`M0 ${-l * i * 0.145} Q${s * l * 0.09} ${-l * (i * 0.145 + 0.03)} ${s * l * 0.17} ${-l * (i * 0.145 + 0.13)}`);
  relevo(x, (y) => y.fill(p), mix(c1, c2, 0.45), "couro", n, { barriga: l * 0.09, chanfro: 5, grao: 0.3 }); x.restore();
}
function netOf(x: Ctx) {
  x.save();
  x.translate(C, C - 6);
  x.lineCap = "round";
  const N = 10, at = (i: number, r: number): [number, number] => [Math.sin((i / N) * 6.283) * r, Math.cos((i / N) * 6.283) * r];
  for (const [w, c] of [[17, "#1c1408"], [8, "#f0dcb0"]] as [number, string][]) {
    x.lineWidth = w;
    x.strokeStyle = c;
    x.beginPath();
    for (let i = 0; i < N; i++) x.moveTo(0, 0), x.lineTo(...at(i, 152));
    for (const r of [44, 82, 118, 152]) for (let i = 0; i < N; i++) { x.moveTo(...at(i, r)); const [a, b] = at(i + 0.5, r * 0.88); x.quadraticCurveTo(a, b, ...at(i + 1, r)); }
    x.stroke();
  }
  for (let i = 0; i < N; i++) { const [a, b] = at(i, 156); x.beginPath(); x.arc(a, b, 16, 0, 7); x.lineWidth = 9; x.strokeStyle = "#120e0a"; x.stroke(); x.fillStyle = "#8a8480"; x.fill(); x.beginPath(); x.arc(a - 4, b - 5, 4, 0, 7); x.fillStyle = "#ffffffb0"; x.fill(); }
  x.restore();
}
function crackOf(x: Ctx, cx: number, y0: number, y1: number) {
  x.save();
  x.lineJoin = "round";
  for (const [w, c] of [[24, "#120608"], [8, "#fff0d8"]] as [number, string][]) {
    x.lineWidth = w;
    x.strokeStyle = c;
    x.beginPath();
    for (let i = 0; i <= 6; i++) x.lineTo(cx + (i % 2 ? 24 : -20) * (i === 0 || i === 6 ? 0.4 : 1), y0 + ((y1 - y0) * i) / 6);
    x.stroke();
  }
  x.restore();
}
// curativo pregado no coração
function stitch(x: Ctx, cx: number, cy: number) {
  x.save();
  x.translate(cx, cy);
  x.rotate(cx < C ? 0.6 : -0.5);
  for (const [w, c] of [[20, "#2a0804"], [10, "#ffe8c8"]] as [number, string][]) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(-26, -9), x.lineTo(26, -9), x.moveTo(-26, 13), x.lineTo(26, 13);
    x.stroke();
  }
  x.restore();
}
function lips(x: Ctx) {
  x.save();
  x.translate(C, C + 4);
  x.beginPath();
  x.moveTo(-128, 0);
  x.bezierCurveTo(-80, -58, -34, -66, 0, -40);
  x.bezierCurveTo(34, -66, 80, -58, 128, 0);
  x.bezierCurveTo(78, 74, -78, 74, -128, 0);
  inkFill(x, "#f0b8d8", "#a03a78", "#1c0620", 120, 15);
  x.lineCap = "round";
  x.strokeStyle = "#3a0a30";
  x.lineWidth = 11;
  x.beginPath();
  x.moveTo(-122, 0);
  x.quadraticCurveTo(-40, 16, 0, 4);
  x.quadraticCurveTo(40, 16, 122, 0);
  x.stroke();
  x.shadowColor = "#c08aff";
  x.shadowBlur = 20;
  for (const [w, c] of [[19, "#1c0620"], [9, "#f0e0ff"]] as [number, string][]) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    for (let i = -2; i <= 2; i++) x.moveTo(i * 44 - 12, -44 + Math.abs(i) * 8), x.lineTo(i * 44 + 12, 50 - Math.abs(i) * 9);
    x.stroke();
  }
  x.restore();
}

const SPELL: Record<string, (x: Ctx) => void> = {
  // ================ nível 30 e 40
  provocar(x) { backdrop(x, "#a83a1c", "#240604"); burst(x, C, C, 230, 20, "#ff6a3a", 6, false); put(x, arm("greatsword", 3, 0.72, 1.05, 16, -8)); put(x, arm("greatsword", 3, -0.72, 1.05, -16, -8)); burst(x, C, C - 18, 90, 12, "#ffd0a0", 4); },
  folego(x) { backdrop(x, "#3a8a4a", "#06200e"); glow(x, C, C, 220, "#8affa0", 0.6); heart(x, C, C + 14, 2.5, "#b8ffb0", "#2a9a4a", "#0a3018"); for (const [a, r] of [[200, 9], [160, 6]]) ringOf(x, C, C, a, r, "#c8ffc8"); burst(x, C + 92, C - 96, 60, 8, "#ffffff", 5); },
  sangria(x) { backdrop(x, "#8a1a1c", "#1c0406"); put(x, arm("greatsword", 3, 0.86, 1.08, 26, -20)); slash(x, C - 60, C + 40, 230, -1.35, 0.5, 60, "#ff4a3a"); drop(x, 122, 296, 38, "#ff9a8a", "#b0101a", "#2a0406"); drop(x, 206, 336, 24, "#ff9a8a", "#b0101a", "#2a0406"); drop(x, 60, 330, 18, "#ff9a8a", "#b0101a", "#2a0406"); },
  contra(x) { backdrop(x, "#6a6a7a", "#12121a"); slash(x, C, C, 168, Math.PI * 0.85, Math.PI * 1.95, 40, "#ffd890"); put(x, arm("greatsword", 3, 1.57, 1.08, 0, 6)); burst(x, C - 4, C + 4, 130, 16, "#fff0c0", 5); arrowHead(x, C + 164, C - 2, 1.75, 46, "#fff0c0"); },
  contragolpe(x) { backdrop(x, "#8a6a3a", "#1c1206"); put(x, arm("greatsword", 1, -0.8, 1.0, -30, 10)); put(x, arm("sword", 3, 0.7, 1.0, 40, 4)); burst(x, C + 4, C - 30, 120, 15, "#ffe0a0", 8); },
  avanco(x) { backdrop(x, "#3a5a9a", "#081024"); for (let i = 0; i < 3; i++) trail(x, C - 20, C - 70 + i * 74, 0, 250, 26, "#a8c8ff"); put(x, turned(model(shieldGeometry(3).clone().rotateY(-Math.PI / 2 + 0.75), { pad: 1.3 }), 0.06, 1, 34, 0)); slash(x, C + 10, C, 176, -0.9, 0.9, 40, "#ffe9b0"); burst(x, PX - 34, C, 74, 12, "#fff4d0", 3); },
  voto(x) { backdrop(x, "#b88a2a", "#281804"); burst(x, C, 92, 260, 26, "#ffd86a", 6, false); glow(x, C, C - 40, 220, "#fff0b0", 0.6); put(x, arm("sword", 3, 0, 1.12, 0, 4)); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) slash(x, C + q * 6, C + 64, 150 - i * 30, q > 0 ? 0.1 : Math.PI * 0.62, q > 0 ? Math.PI * 0.38 : Math.PI * 0.9, 16, "#ffe9a0"); burst(x, C, 56, 80, 10, "#ffffff", 9); },
  "lanca-luz"(x) { backdrop(x, "#a8842a", "#201404"); glow(x, 250, 134, 210, "#ffcf5a", 0.6); spear(x, 346, 38, -Math.PI / 4, 440, "#fffbe8", "#ffcf4a"); burst(x, 340, 44, 60, 8, "#ffffff", 4); for (const [a, b] of [[120, 176], [210, 266]]) ringOf(x, a, b, 40, 7, "#ffe9a0", 0.45, -0.78); },
  manto(x) { backdrop(x, "#a8924a", "#1e1808"); glow(x, C, C, 230, "#fff4c8", 0.6); x.drawImage(inked(person(CLASS_APPEARANCE.sword, { chest: "couraca-cavaleiro", shoulders: "ombreiras-aco" }, { mood: "neutral", size: 0.98, dy: 0.02 }), 6), 0, 26); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) slash(x, C + q * -30, C + 70, 200 - i * 22, q > 0 ? -1.2 : Math.PI + 0.05, q > 0 ? -0.05 : Math.PI + 1.2, 22, i % 2 ? "#fff8dc" : "#ffd86a"); burst(x, C, 44, 80, 10, "#ffffff", 4); },
  "placas-sagradas"(x) { backdrop(x, "#7a7468", "#16130c"); glow(x, C, C, 220, "#ffe9a8", 0.5); put(x, veste("shoulders-ferro")); burst(x, C, C + 10, 70, 8, "#ffe9a0", 3); },
  assobio(x) { backdrop(x, "#4a8a5a", "#08180e"); put(x, turned(person(CLASS_APPEARANCE.bow, { chest: "chest-couro20" }, { mood: "shout", size: 0.74, yaw: 0.8, dx: -0.12, dy: 0.05 }), 0, 1, -24, 10), 6); for (let i = 0; i < 3; i++) slash(x, C + 6, C + 26, 76 + i * 44, -0.75, 0.55, 15, "#d8ffc8"); note(x, 300, 116, 1.1, "#f0ffe0"); note(x, 344, 60, 0.7, "#f0ffe0"); },
  ervas(x) { backdrop(x, "#4a7a2a", "#0c1a06"); glow(x, C, C, 210, "#c8ff8a", 0.45); leafOf(x, C - 8, C + 130, -0.5, 250, "#b8f06a", "#3a7a1a"); leafOf(x, C + 8, C + 130, 0.52, 250, "#9ae04a", "#2a6a1a"); leafOf(x, C, C + 140, 0, 290, "#d8ff9a", "#4a9a2a"); drop(x, 306, 300, 20, "#f0fff0", "#6ac84a", "#14280a"); burst(x, 86, 92, 46, 7, "#ffffff", 3); },
  "folego-arq"(x) { backdrop(x, "#3a7a92", "#051620"); eye(x, "#8ae8ff", "#1a6a9a", "#0a1c26"); reticle(x, 146, "#e8fcff", 10); burst(x, C, C - 6, 70, 8, "#ffffff", 5); },
  rede(x) { backdrop(x, "#7a6a42", "#181208"); glow(x, C, C, 200, "#e8d8a0", 0.35); netOf(x); },
  "couro-leve"(x) { backdrop(x, "#7a5a34", "#180e06"); put(x, veste("chest-couro20")); burst(x, 300, 92, 60, 8, "#fff0c0", 4); },
  "chamar-briga"(x) { backdrop(x, "#b0381a", "#260604"); burst(x, C, C, 250, 22, "#ff5a2a", 9, false); put(x, person(CLASS_APPEARANCE.axe, { shoulders: "shoulders-pele20", chest: "chest-pele20" }, { mood: "shout", size: 0.8, dy: 0.04 }), 6); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) slash(x, C + q * 60, C + 10, 116 + i * 40, q > 0 ? -0.6 : Math.PI - 0.6, q > 0 ? 0.6 : Math.PI + 0.6, 22, "#ffb070"); },
  teimosia(x) { backdrop(x, "#a8541a", "#1e0a04"); burst(x, C, C, 240, 22, "#ff8a2a", 5, false); heart(x, C, C + 14, 2.6, "#ffc07a", "#c8301a", "#2a0804"); crackOf(x, C, C - 70, C + 96); for (const [a, b] of [[C - 78, C - 24], [C + 64, C + 34]]) stitch(x, a, b); },
  arranque(x) { backdrop(x, "#a8602a", "#200c04"); for (let i = 0; i < 4; i++) trail(x, C + 10, C - 96 + i * 66, 0, 300, 26, i % 2 ? "#ffb060" : "#ff8a3a"); put(x, turned(veste("shoulders-pele20"), 0.1, 1.05, 20, 0)); slash(x, C - 20, C, 200, -0.85, 0.85, 56, "#ffd0a0"); burst(x, PX - 36, C, 88, 13, "#fff0d0", 4); },
  "totem-guerra"(x) { backdrop(x, "#982a20", "#1c0406"); burst(x, C, 110, 230, 20, "#ff5a3a", 7, false); put(x, model(totemGuerraGeo().rotateY(0.3), { pad: 1.08 })); },
  peles(x) { backdrop(x, "#6a4a2a", "#160c06"); put(x, veste("feet-pele20")); burst(x, 92, 92, 54, 8, "#ffe0b0", 4); },
  "contra-magia"(x) { backdrop(x, "#5a3a9a", "#0e0620"); for (let i = 0; i < 3; i++) { x.save(); x.globalAlpha = 0.9; ringOf(x, C + (i - 1) * 7, C + (i - 1) * 5, 150 - i * 38, 12 - i * 2, "#c89aff"); x.restore(); } crackOf(x, C + 8, 40, PX - 40); bolt(x, [[34, C + 92], [150, C + 20], [206, C + 46], [PX - 30, C - 104]], "#d8b0ff", 18); burst(x, C, C + 10, 130, 16, "#ffffff", 6); },
  "fonte-mana"(x) { backdrop(x, "#2a5aa8", "#050e24"); glow(x, C, C + 60, 220, "#7ab8ff", 0.6); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) slash(x, C + q * (30 + i * 26), C + 46 + i * 6, 118 - i * 12, q > 0 ? Math.PI * 1.02 : Math.PI * 1.45, q > 0 ? Math.PI * 1.55 : Math.PI * 1.98, 26 - i * 4, "#8ac8ff"); drop(x, C, 138, 48, "#e8f8ff", "#2a6ae8", "#06122e"); ringOf(x, C, 306, 146, 11, "#a8d8ff", 0.34); ringOf(x, C, 306, 84, 8, "#ffffff", 0.34); burst(x, 86, 84, 40, 6, "#ffffff", 3); },
  geada(x) { backdrop(x, "#3a7aa8", "#061422"); glow(x, C, C + 70, 210, "#c8f4ff", 0.6); x.save(); x.translate(C, 262); x.scale(1, 0.46); x.strokeStyle = "#e8fbff"; x.shadowColor = "#6ad0ff"; x.shadowBlur = 24; x.lineCap = "round"; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.lineWidth = 13; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -178); x.moveTo(-40, -150); x.lineTo(0, -108); x.lineTo(40, -150); x.moveTo(-32, -92); x.lineTo(0, -58); x.lineTo(32, -92); x.stroke(); } x.restore(); shard(x, 118, 178, -0.16, 74, 24); shard(x, 262, 166, 0.2, 88, 28); shard(x, 190, 120, 0.02, 104, 32); },
  silencio(x) { backdrop(x, "#5a2a8a", "#0e041c"); glow(x, C, C, 210, "#b06aff", 0.5); ringOf(x, C, C, 158, 13, "#c89aff"); lips(x); },
  "tecido-runico"(x) { backdrop(x, "#4a3a7a", "#0e0a1e"); glow(x, C, C, 210, "#b8a0ff", 0.45); put(x, veste("chest-tecido20")); burst(x, 298, 96, 58, 8, "#e8d8ff", 4); },
  corrida(x) { backdrop(x, "#a88a3a", "#1e1606"); for (let i = 0; i < 4; i++) trail(x, C - 10, C - 80 + i * 62, 0, 260, 22, "#ffe9a0"); put(x, turned(veste("feet-couro20"), -0.3, 1.05, 34, 0)); for (const [a, b, r] of [[54, 316, 44], [118, 336, 34]]) burst(x, a, b, r, 8, "#f0e0b0", a); },

  // ================ Caçadora
  certeiro(x) { backdrop(x, "#b07a2a", "#241404"); trail(x, 250, 134, -Math.PI / 4, 300, 46, "#ffd07a"); dart(x, 312, 72, -Math.PI / 4, 300, 1.25); burst(x, 312, 72, 96, 12, "#ffe8b0", 4); },
  chuva(x) { backdrop(x, "#6a8a3a", "#10180a"); glow(x, C, PX - 60, 190, "#d8f0a0", 0.5); x.save(); x.strokeStyle = "#e0f5a8"; x.shadowColor = "#b8e060"; x.shadowBlur = 20; x.lineWidth = 9; x.beginPath(); x.ellipse(C, PX - 66, 158, 44, 0, 0, 7); x.stroke(); x.restore(); for (const [a, b, l] of [[92, 236, 190], [312, 226, 180], [152, 330, 230], [262, 334, 240], [206, 214, 170]]) dart(x, a, b, 1.32, l, 0.82); },
  perna(x) { backdrop(x, "#8a744a", "#1e1508"); put(x, turned(veste("feet-couro20"), -0.1, 1, 12, 16)); dart(x, 232, 224, 0.62, 270, 1.05); burst(x, 236, 226, 60, 9, "#fff0c8", 5); },
  perfurante(x) { backdrop(x, "#2f7a92", "#051620"); for (let i = 0; i < 3; i++) { x.save(); x.strokeStyle = i % 2 ? "#ffffff" : "#8fe8ff"; x.shadowColor = "#5ad0ff"; x.shadowBlur = 24; x.lineWidth = 13 - i * 2; x.beginPath(); x.ellipse(96 + i * 84, C, 24 + i * 2, 92 - i * 16, 0, 0, 7); x.stroke(); x.restore(); } trail(x, 260, C, 0, 270, 30, "#9fe8ff"); dart(x, 366, C, 0, 320, 1.3); },
  recuo(x) { backdrop(x, "#4f8a4a", "#0a1c0e"); slash(x, C + 20, C + 90, 210, Math.PI * 1.08, Math.PI * 1.75, 46, "#c8f0a8"); put(x, turned(veste("feet-couro10"), 0.35, 1, -34, 40)); for (const y of [250, 296, 340]) trail(x, 330, y, Math.PI, 170, 12, "#d8ffc0"); },
  marca(x) { backdrop(x, "#a8502a", "#220a04"); x.drawImage(beastCut("lobo"), 0, 8); reticle(x, 128, "#ff8a4a", 14); },
  trio(x) { backdrop(x, "#a8642a", "#220e04"); for (const [a, b] of [[250, 60], [322, 128], [338, 236]]) trail(x, a - 40, b + 40, -Math.PI / 4, 210, 20, "#ffc880"); dart(x, 232, 66, -Math.PI / 4, 232, 0.95); dart(x, 332, 88, -Math.PI / 4, 300, 1.1); dart(x, 336, 206, -Math.PI / 4, 232, 0.95); },
  aguia(x) { backdrop(x, "#a8842a", "#1e1404"); burst(x, C, C, 210, 18, "#ffe07a", 5, false); eye(x, "#ffc83a", "#b8600a"); },
  explosiva(x) { backdrop(x, "#b04a14", "#240804"); burst(x, C + 60, C - 40, 230, 26, "#ff8a2a", 9); dart(x, 276, 120, -Math.PI / 4, 260, 1.15); burst(x, 280, 112, 120, 14, "#ffd07a", 3); },
  veneno(x) { backdrop(x, "#4a7a2a", "#0c1a06"); glow(x, 280, 110, 170, "#a8f04a", 0.6); dart(x, 306, 78, -Math.PI / 4, 290, 1.2, "#d8f0b0", "#a8f04a"); drop(x, 300, 214, 34, "#e8ffb0", "#5aa81a", "#14280a"); drop(x, 236, 306, 24, "#e8ffb0", "#5aa81a", "#14280a"); drop(x, 344, 318, 18, "#e8ffb0", "#5aa81a", "#14280a"); },
  espinhos(x) { backdrop(x, "#7a6a4a", "#181208"); glow(x, C, C + 60, 190, "#e8c890", 0.4); put(x, model(trapGeo().rotateX(0.62), { pad: 1.12 })); },
  sumico(x) { backdrop(x, "#5a4a7a", "#0c0814"); x.save(); x.globalAlpha = 0.62; put(x, person(CLASS_APPEARANCE.bow, { head: "head-couro20", chest: "chest-couro20", shoulders: "shoulders-couro20" }, { mood: "angry", size: 0.74, yaw: -0.4 }), 6); x.restore(); for (let i = 0; i < 5; i++) slash(x, C + (i % 2 ? 30 : -30), 130 + i * 58, 190, i % 2 ? 0.1 : Math.PI + 0.1, i % 2 ? Math.PI - 0.1 : Math.PI * 2 - 0.1, 26, "#8a78b8", 0.3); },
  passo(x) { backdrop(x, "#4a8a5a", "#08180e"); glow(x, C, C, 200, "#c8ffc8", 0.4); x.save(); x.translate(C, C); x.rotate(0.7); x.beginPath(); x.moveTo(0, 176); x.bezierCurveTo(-92, 60, -78, -110, 0, -176); x.bezierCurveTo(82, -110, 78, 60, 0, 176); const q = x.createLinearGradient(-80, 0, 80, 0); q.addColorStop(0, "#ffffff"); q.addColorStop(1, "#a8d8a8"); x.lineWidth = 14; x.strokeStyle = "#0e2a16"; x.stroke(); x.fillStyle = q; x.fill(); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 190); x.lineTo(0, -140); for (let i = 0; i < 6; i++) { const y = 110 - i * 42; x.moveTo(0, y); x.lineTo(54, y - 46); x.moveTo(0, y); x.lineTo(-54, y - 46); } x.strokeStyle = "#2a6a3a"; x.stroke(); x.restore(); },
  olho(x) { backdrop(x, "#4a6a8a", "#080f18"); eye(x, "#7ac8f0", "#1a4a7a", "#0c1420"); x.save(); x.globalAlpha = 0.9; reticle(x, 118, "#ffd84a", 9); x.restore(); },
  arco(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("bow", 1, 0.72, 1.15)); },
  // ================ Bárbaro
  machadada(x) { backdrop(x, "#a83a14", "#2a0805"); burst(x, C + 74, C + 88, 220, 22, "#ff8a2a", 4); put(x, arm("axe", 1, 2.2, 1.3, -20, -30)); slash(x, C - 60, C + 60, 236, -1.7, 0.2, 66, "#ff9a4a"); },
  ceifada(x) { backdrop(x, "#a8642a", "#220e04"); slash(x, C, C + 100, 260, Math.PI * 1.04, Math.PI * 1.96, 96, "#ffb060", 0.8); put(x, arm("axe", 3, 1.2, 1.2, 10, 40)); burst(x, C + 146, C - 20, 60, 9, "#ffe8c0", 2); },
  berro(x) { backdrop(x, "#b03a1c", "#260605"); for (let i = 0; i < 4; i++) slash(x, C - 70, C + 34, 130 + i * 52, -0.95 + i * 0.05, 0.75 - i * 0.05, 26 - i * 3, i % 2 ? "#ff7a4a" : "#ffb070"); put(x, turned(person(CLASS_APPEARANCE.axe, { shoulders: "shoulders-pele10", chest: "chest-pele10" }, { mood: "shout", size: 0.72, yaw: 0.72, dx: -0.1, dy: 0.05 }), 0, 1, -26, 10), 6); },
  "machado-voa"(x) { backdrop(x, "#8a5a2a", "#1c0e04"); for (const a of [0, 2.1, 4.2]) slash(x, C, C, 172, a, a + 1.7, 40, "#ffcf90"); put(x, arm("axe", 1, 0.8, 1.05, 0, 0)); },
  salto(x) { backdrop(x, "#a85a1c", "#200a02"); glow(x, C, PX - 80, 200, "#ffb060", 0.7); burst(x, C, PX - 84, 210, 20, "#ffb050", 6); put(x, arm("axe", 1, Math.PI - 0.12, 1.12, 0, -46)); for (const u of [-120, 0, 110]) trail(x, C + u, 120, Math.PI / 2, 130, 10, "#ffe0a8"); },
  furia(x) { backdrop(x, "#c02a14", "#2a0404"); burst(x, C, C, 260, 26, "#ff4a1a", 12, false); put(x, person(CLASS_APPEARANCE.axe, { shoulders: "shoulders-pele10", chest: "chest-pele10" }, { mood: "angry", size: 0.66, yaw: -0.3, dy: 0.05 }), 6); glow(x, C, C + 40, 200, "#ff3a10", 0.35); },
  dilacerar(x) { backdrop(x, "#8a1a14", "#1c0404"); claws(x, "#ff4a3a"); drop(x, 300, 306, 24, "#ff9a8a", "#b0101a", "#2a0406"); drop(x, 128, 330, 17, "#ff9a8a", "#b0101a", "#2a0406"); },
  "sede-guerra"(x) { backdrop(x, "#8a2420", "#1a0406"); glow(x, C, C, 220, "#ff4a3a", 0.5); put(x, arm("axe", 3, 0.75, 1.0, 20, 0)); drop(x, 128, 268, 56, "#ffb0a0", "#c01420", "#2a0406"); },
  frenesi(x) { backdrop(x, "#b8421a", "#260804"); put(x, arm("axe", 1, -0.72, 1.05, -20, 10)); put(x, arm("axe", 1, 0.72, 1.05, 20, 10)); for (const [a, b, c] of [[C - 120, C + 30, -0.9], [C + 60, C + 90, -2.2], [C - 20, C - 20, 0.6]]) slash(x, a, b, 190, c, c + 1.2, 34, "#ffb08a"); burst(x, C, C + 20, 110, 14, "#ffe0b0", 8); },
  "totem-brasa"(x) { backdrop(x, "#a8501a", "#1e0a04"); glow(x, C, 80, 200, "#ffa040", 0.8); put(x, turned(model(totemGeo().rotateY(0.35), { pad: 1.2 }), 0, 1, 0, 34)); for (const [a, b, r] of [[C, 52, 70], [C - 40, 84, 40], [C + 40, 80, 44]]) burst(x, a, b, r, 9, "#ffb84a", a); },
  "pele-urso"(x) { backdrop(x, "#7a5a3a", "#180e06"); glow(x, C, C, 210, "#e8c090", 0.35); put(x, veste("head-pele20")); },
  rugido(x) { backdrop(x, "#9a6a2a", "#1e1004"); for (let i = 0; i < 4; i++) slash(x, C - 60, C + 30, 150 + i * 46, -0.9, 0.8, 26 - i * 3, "#ffd890"); x.drawImage(turned(beastCut("urso"), 0, 1, -30, 6), 0, 0); },
  casca(x) { backdrop(x, "#6a5a44", "#14100a"); put(x, veste("shoulders-pele20")); },
  "sangue-quente"(x) { backdrop(x, "#a82a1a", "#200404"); burst(x, C, C, 230, 20, "#ff6a2a", 4, false); glow(x, C, C, 190, "#ff5a2a", 0.6); x.save(); x.translate(C, C + 10); x.scale(2.7, 2.7); x.beginPath(); x.moveTo(0, 46); x.bezierCurveTo(-74, -2, -46, -54, 0, -22); x.bezierCurveTo(46, -54, 74, -2, 0, 46); const q = x.createRadialGradient(-14, -18, 4, 0, 0, 60); q.addColorStop(0, "#ffc0a0"); q.addColorStop(0.4, "#e8302a"); q.addColorStop(1, "#8a0a14"); x.lineWidth = 6; x.strokeStyle = "#2a0406"; x.stroke(); x.fillStyle = q; x.fill(); x.restore(); },
  machado(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("axe", 1, 0.72, 1.22)); },
  // ================ Clérigo
  centelha(x) { backdrop(x, "#a87c24", "#1e1204"); glow(x, C, C, 220, "#ffe28a", 0.6); trail(x, 250, 134, -Math.PI / 4, 250, 34, "#ffe9a0"); burst(x, 262, 122, 130, 8, "#fff0b0", 4); burst(x, 118, 268, 44, 6, "#ffe9a0", 3); burst(x, 90, 150, 26, 5, "#ffffff", 5); },
  alento(x) { backdrop(x, "#2f8a5a", "#052012"); glow(x, C, C, 220, "#a8ffc8", 0.6); for (let i = 0; i < 3; i++) slash(x, C - 20, C + 10 + i * 8, 156 - i * 46, Math.PI * (0.8 + i * 0.2), Math.PI * (2.15 + i * 0.2), 34 - i * 6, i % 2 ? "#ffe9a0" : "#b8ffd0"); heart(x, C + 66, C + 60, 1.25, "#d8ffe0", "#2aa85a", "#04200e"); },
  "agua-benta"(x) { backdrop(x, "#2a6a9a", "#061220"); glow(x, C, C + 40, 210, "#9fdcff", 0.6); for (const [a, b, r] of [[96, 118, 34], [286, 96, 26], [308, 250, 32], [78, 262, 24]]) drop(x, a, b, r, "#f0fbff", "#4a9ad8", "#08203a"); drop(x, C, C + 30, 104, "#f4fcff", "#2f86d0", "#061a30"); x.save(); x.fillStyle = "#fff3b8"; x.shadowColor = "#ffe28a"; x.shadowBlur = 20; x.fillRect(C - 9, C - 14, 18, 98); x.fillRect(C - 34, C + 12, 68, 18); x.restore(); },
  "peso-culpa"(x) { backdrop(x, "#8a5a1a", "#1a0e04"); glow(x, C, C, 210, "#ffc860", 0.45); x.save(); x.lineCap = "round"; for (const [w, c] of [[30, "#1c1004"], [15, "#f0c060"]] as [number, string][]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(C, 70), x.lineTo(C, 306), x.moveTo(C - 56, 318), x.lineTo(C + 56, 318), x.moveTo(C - 124, 144), x.lineTo(C + 124, 92); x.stroke(); } for (const [a, b] of [[C - 124, 144], [C + 124, 92]]) { x.lineWidth = 6; x.strokeStyle = "#f8dc98"; x.beginPath(); x.moveTo(a - 48, b + 106), x.lineTo(a, b), x.lineTo(a + 48, b + 106); x.stroke(); x.beginPath(); x.arc(a, b + 104, 54, 0, Math.PI); x.closePath(); x.lineWidth = 11; x.strokeStyle = "#1c1004"; x.stroke(); x.fillStyle = "#d8982a"; x.fill(); } x.restore(); ball(x, C - 124, 226, 34, "#8a8a98", "#2a2a38"); },
  veu(x) { backdrop(x, "#9a7a3a", "#181004"); glow(x, C, C, 220, "#fff0c0", 0.6); put(x, person(CLASS_APPEARANCE.crozier, { head: "head-tecido10-l", chest: "chest-tecido10-l", shoulders: "shoulders-tecido10-l" }, { size: 0.74 }), 6); x.save(); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const g = x.createLinearGradient(0, 40, 0, 370); g.addColorStop(0, "#fff6d888"); g.addColorStop(1, "#ffe08a10"); x.fillStyle = g; x.beginPath(); x.moveTo(C - 20 + i * 6, 30); x.quadraticCurveTo(60 + i * 44, 200, 40 + i * 50, 372); x.lineTo(74 + i * 50, 372); x.quadraticCurveTo(96 + i * 40, 200, C - 8 + i * 6, 30); x.fill(); } x.restore(); },
  afastar(x) { backdrop(x, "#9a7624", "#1a1004"); glow(x, C, C, 230, "#ffe9a0", 0.6); for (const r of [150, 108]) ringOf(x, C, C, r, 16, "#ffe9b0"); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; arrowHead(x, C + Math.sin(a) * 148, C - Math.cos(a) * 148, a, 44, "#fff3cc"); } burst(x, C, C, 84, 12, "#ffffff", 4); },
  reviver(x) { backdrop(x, "#c89a3a", "#241604"); glow(x, C, C - 30, 250, "#fff0c0", 0.9); burst(x, C, C, 250, 20, "#ffe08a", 7, false); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { x.save(); x.translate(C + q * 34, C + 28 - i * 10); x.scale(q, 1); x.rotate(-1.12 + i * 0.27); x.beginPath(); x.ellipse(82 - i * 3, 0, 80 - i * 5, 20, 0, 0, 7); x.lineWidth = 10; x.strokeStyle = "#5a3a10"; x.stroke(); x.fillStyle = i % 2 ? "#fff6dc" : "#ffffff"; x.fill(); x.restore(); } heart(x, C, C + 30, 1.7, "#fff0d0", "#f0a83a", "#4a2604"); },
  lavar(x) { backdrop(x, "#2a7a9a", "#04161e"); for (let i = 0; i < 5; i++) slash(x, C + (i % 2 ? 36 : -36), 96 + i * 54, 150, i % 2 ? 0.15 : Math.PI + 0.15, i % 2 ? Math.PI - 0.15 : Math.PI * 2 - 0.15, 30, "#c8f4ff", 0.32); drop(x, C, C - 24, 84, "#ffffff", "#6ac8f0", "#06283a"); burst(x, 296, 88, 50, 7, "#ffffff", 3); burst(x, 84, 300, 40, 6, "#d8f8ff", 4); },
  poco(x) { backdrop(x, "#3a7a3a", "#06180a"); glow(x, C, 280, 230, "#c8ffb0", 0.8); for (const [r, w] of [[150, 16], [104, 12], [58, 9]]) ringOf(x, C, 276, r, w, "#d8ffc0", 0.36); for (const [a, h, w] of [[C, 230, 26], [C - 66, 150, 15], [C + 66, 160, 15]]) trail(x, a, 276 - h, -Math.PI / 2, h, w, "#e8ffc8"); burst(x, C, 60, 60, 8, "#ffffff", 4); },
  vela(x) { backdrop(x, "#8a5a1e", "#140a02"); glow(x, C, 116, 220, "#ffc050", 0.9); x.save(); x.beginPath(); x.roundRect(C - 48, 188, 96, 150, 12); inkFill(x, "#fff6e0", "#d8bc88", "#2a1604", 130, 13); x.beginPath(); x.moveTo(C - 48, 206); x.quadraticCurveTo(C - 30, 250, C - 22, 214); x.quadraticCurveTo(C, 262, C + 12, 212); x.quadraticCurveTo(C + 34, 244, C + 48, 206); x.lineTo(C + 48, 190); x.lineTo(C - 48, 190); x.closePath(); x.fillStyle = "#fffdf2"; x.fill(); x.lineWidth = 8; x.strokeStyle = "#2a1604"; x.beginPath(); x.moveTo(C, 190), x.lineTo(C + 3, 164); x.stroke(); x.restore(); drop(x, C, 128, 48, "#fff8c8", "#ff8a1a", "#5a1c04"); burst(x, C, 120, 130, 12, "#ffd070", 6, false); },
  clamor(x) { backdrop(x, "#3a8a6a", "#04180e"); x.save(); x.globalCompositeOperation = "lighter"; for (const [a, w, k] of [[C, 120, 0.55], [C - 96, 60, 0.3], [C + 96, 60, 0.3]]) { const g = x.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, `rgba(255,248,216,${k})`); g.addColorStop(1, "rgba(168,255,200,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(a - w * 0.35, 0), x.lineTo(a + w * 0.35, 0), x.lineTo(a + w, 384), x.lineTo(a - w, 384); x.fill(); } x.restore(); put(x, person(CLASS_APPEARANCE.crozier, { head: "head-tecido20-l", chest: "chest-tecido20-l", shoulders: "shoulders-tecido20-l" }, { mood: "shout", size: 0.76, dy: -0.02 }), 6); burst(x, 74, 92, 36, 6, "#ffffff", 3); burst(x, 306, 120, 30, 6, "#ffffff", 5); },
  anjo(x) { backdrop(x, "#5a7aa8", "#0a1020"); glow(x, C, C, 230, "#fff6d8", 0.6); for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { x.save(); x.translate(C + q * 22, C + 50 - i * 16); x.scale(q, 1); x.rotate(-1.2 + i * 0.29); x.beginPath(); x.ellipse(98 - i * 4, 0, 94 - i * 7, 21, 0, 0, 7); x.lineWidth = 11; x.strokeStyle = "#1c2438"; x.stroke(); const g = x.createLinearGradient(0, 0, 190, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c8dcf8"); x.fillStyle = g; x.fill(); x.restore(); } ringOf(x, C, 78, 62, 15, "#ffe08a", 0.36); ball(x, C, C + 44, 34, "#fff6d8", "#e8b84a"); },
  "raio-sol"(x) { backdrop(x, "#b8841a", "#201204"); ball(x, 92, 92, 62, "#fff3b0", "#f0a020"); burst(x, 92, 92, 150, 16, "#ffe07a", 5, false); trail(x, 330, 330, Math.PI / 4, 360, 74, "#ffe28a"); trail(x, 338, 338, Math.PI / 4, 320, 26, "#ffffff"); },
  zelo(x) { backdrop(x, "#a8601a", "#200c04"); glow(x, C + 70, C - 96, 220, "#ffb04a", 0.8); burst(x, C + 74, C - 104, 180, 18, "#ff9a3a", 6, false); put(x, arm("crozier", 49, 0.6, 1.3)); burst(x, C + 78, C - 108, 60, 9, "#fff0c0", 4); },
  colunas(x) { backdrop(x, "#a87418", "#1c1004"); glow(x, C, 320, 230, "#ffd070", 0.8); for (const [a, w, y] of [[86, 44, 300], [298, 44, 306], [C, 74, 336]]) { x.save(); x.globalCompositeOperation = "lighter"; const g = x.createLinearGradient(a - w, 0, a + w, 0); g.addColorStop(0, "#ffb03a00"); g.addColorStop(0.28, "#ffc850c0"); g.addColorStop(0.5, "#fffbe8"); g.addColorStop(0.72, "#ffc850c0"); g.addColorStop(1, "#ffb03a00"); x.fillStyle = g; x.fillRect(a - w, 0, w * 2, y); x.restore(); burst(x, a, y, w * 1.5, 12, "#fff0b0", a); } ringOf(x, C, 336, 150, 12, "#ffe9b0", 0.3); },
  expiacao(x) { backdrop(x, "#a8401e", "#200604"); glow(x, C, C, 210, "#ff9a5a", 0.6); heart(x, C, C + 8, 2.9, "#ffd8a8", "#d8401e", "#2a0604"); x.save(); x.fillStyle = "#fff3cc"; x.strokeStyle = "#5a1a04"; x.lineWidth = 9; x.lineJoin = "round"; x.beginPath(); for (const [a, b] of [[-13, -66], [13, -66], [13, -24], [48, -24], [48, 2], [13, 2], [13, 66], [-13, 66], [-13, 2], [-48, 2], [-48, -24], [-13, -24]]) x.lineTo(C + a, C + 6 + b); x.closePath(); x.stroke(); x.fill(); x.restore(); },
  devocao(x) { backdrop(x, "#3a7a5a", "#06160e"); glow(x, C, C, 220, "#a8ffc8", 0.55); put(x, model(geometryOf("sineta-bronze")!, { pad: 1.2 })); burst(x, 300, 84, 60, 8, "#ffffff", 4); },
  transbordo(x) { backdrop(x, "#9a7a2a", "#181004"); glow(x, C, 210, 200, "#ffe9a0", 0.6); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) slash(x, C + q * (76 + i * 24), 214 + i * 40, 90 + i * 30, q > 0 ? -1.5 : Math.PI + 0.2, q > 0 ? -0.2 : Math.PI + 1.5, 26, "#fff0b0"); x.save(); x.beginPath(); x.moveTo(92, 168); x.lineTo(292, 168); x.quadraticCurveTo(288, 276, 212, 288); x.lineTo(212, 324); x.lineTo(258, 346); x.lineTo(126, 346); x.lineTo(172, 324); x.lineTo(172, 288); x.quadraticCurveTo(96, 276, 92, 168); x.closePath(); inkFill(x, "#ffe08a", "#a86a1a", "#2a1604", 170, 14); x.beginPath(); x.ellipse(C, 168, 100, 24, 0, 0, 7); x.lineWidth = 10; x.strokeStyle = "#2a1604"; x.stroke(); x.fillStyle = "#fffbe0"; x.fill(); x.restore(); burst(x, C, 130, 90, 10, "#ffffff", 4); },
  "vestes-bentas"(x) { backdrop(x, "#8a7a5a", "#14100a"); glow(x, C, C, 210, "#fff0c8", 0.45); put(x, veste("chest-tecido40~l")); burst(x, 298, 96, 50, 8, "#ffffff", 4); },
  baculo(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("crozier", 50, 0.72, 1.25)); },
  sineta(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, model(geometryOf("sineta-ferro")!, { pad: 1.12 })); },
  // ================ Bardo
  nota(x) { backdrop(x, "#1f7a68", "#04160f"); glow(x, C, C, 210, "#7fe0c8", 0.6); slash(x, C + 30, C + 60, 180, Math.PI * 1.02, Math.PI * 1.72, 30, "#a8ffe8"); simb(x, "nota", C, C, 250, "#e8fff8", "#3fb89a"); burst(x, 300, 92, 46, 7, "#ffffff", 4); },
  marcha(x) { backdrop(x, "#a8782a", "#1c1004"); glow(x, C, C, 220, "#ffd070", 0.55); put(x, model(geometryOf("alaude-ferro")!, { pad: 1.1 })); for (const [i, q] of [[0, 90], [1, 192], [2, 294]]) slash(x, q, 372, 52, Math.PI * 1.1, Math.PI * 1.9, 18, i % 2 ? "#fff0b0" : "#ffc860"); },
  acorde(x) { backdrop(x, "#b0602a", "#200c04"); glow(x, 60, C, 230, "#ffb06a", 0.7); for (let i = 0; i < 4; i++) slash(x, 20, C, 110 + i * 78, -0.62, 0.62, 34 - i * 5, i % 2 ? "#fff0c8" : "#ff9a4a"); for (let i = 0; i < 6; i++) { x.save(); x.strokeStyle = "#fff6dc"; x.lineWidth = 4 + i * 0.8; x.beginPath(); x.moveTo(20, 110 + i * 32); x.lineTo(364, 40 + i * 60); x.globalAlpha = 0.75; x.stroke(); x.restore(); } simb(x, "nota2", 262, 190, 130, "#ffffff", "#ff9a4a"); },
  desafino(x) { backdrop(x, "#7a8a1a", "#121604"); glow(x, C, C, 210, "#d8f04a", 0.55); for (let i = 0; i < 3; i++) { x.save(); x.strokeStyle = i ? "#e8ff8a" : "#1a2004"; x.lineWidth = i ? 9 - i * 2 : 20; x.lineJoin = "round"; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(24 + k * 42, C + 96 + (k % 2 ? -34 : 34)); x.stroke(); x.restore(); } simb(x, "torta", C, C - 34, 230, "#f8ffd8", "#a8c82a"); },
  refrao(x) { backdrop(x, "#a83a5a", "#1e040c"); glow(x, C, C, 220, "#ffb0c0", 0.6); heart(x, C, C + 14, 2.7, "#ffd8e0", "#e0506e", "#3a0614"); simb(x, "nota2", C, C + 4, 150, "#fff4f6", "#ffd0da"); burst(x, 306, 84, 44, 7, "#ffffff", 3); },
  "passo-danca"(x) { backdrop(x, "#a84a7a", "#1c0614"); glow(x, C, C, 220, "#ffc0e0", 0.55); for (let i = 0; i < 3; i++) slash(x, C, C + 90 - i * 78, 160 - i * 36, Math.PI * (0.1 + i * 0.7), Math.PI * (1.25 + i * 0.7), 34 - i * 7, i % 2 ? "#ffffff" : "#ffb0d8", 0.34); put(x, veste("feet-couro40~d"), 7); },
  bis(x) { backdrop(x, "#a88a2a", "#1c1404"); glow(x, C, C, 220, "#fff0a0", 0.65); simb(x, "bis", C, C, 270, "#fffbe0", "#e8b830"); burst(x, 84, 84, 50, 8, "#ffffff", 4); },
  pausa(x) { backdrop(x, "#4a5a7a", "#080c16"); glow(x, C, C, 200, "#d8e4f8", 0.5); for (const r of [168, 140]) ringOf(x, C, C, r, 7, "#c8d8f0"); simb(x, "fermata", C, C, 250, "#ffffff", "#9ab0d8"); },
  rufo(x) { backdrop(x, "#a8501e", "#200a02"); glow(x, C, C, 220, "#ff9a4a", 0.55); for (const r of [170, 134]) ringOf(x, C, C + 60, r, 14, "#ffc08a", 0.4); x.save(); x.beginPath(); x.moveTo(84, 146); x.lineTo(100, 306); x.quadraticCurveTo(C, 350, 284, 306); x.lineTo(300, 146); x.closePath(); inkFill(x, "#c8502a", "#7a2410", "#240a04", 150, 14); x.strokeStyle = "#f0d8a0"; x.lineWidth = 8; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(92 + i * 40, i % 2 ? 320 : 168); x.stroke(); x.beginPath(); x.ellipse(C, 146, 110, 40, 0, 0, 7); x.lineWidth = 13; x.strokeStyle = "#240a04"; x.stroke(); x.fillStyle = "#f6e6c4"; x.fill(); x.restore(); burst(x, C, 138, 92, 11, "#fff0c0", 5); },
  "hino-lamina"(x) { backdrop(x, "#a82e1e", "#1e0402"); glow(x, C, C, 220, "#ff8a5a", 0.55); slash(x, C, C + 40, 172, Math.PI * 1.05, Math.PI * 1.95, 36, "#ffb08a"); simb(x, "espada", C, C, 290, "#ffffff", "#ff8a6a"); simb(x, "nota", 84, 290, 96, "#ffe8d8", "#ff7a5a"); simb(x, "nota3", 304, 280, 96, "#ffe8d8", "#ff7a5a"); },
  avancar(x) { backdrop(x, "#b07a1a", "#201002"); glow(x, C, 120, 230, "#ffd060", 0.8); simb(x, "avante", C, C + 6, 290, "#fffbe0", "#ffa820"); burst(x, C, 66, 120, 14, "#ffe9a0", 5, false); },
  "hino-tempestade"(x) { backdrop(x, "#2e4aa0", "#040818"); glow(x, C, C, 220, "#9ac0ff", 0.55); for (const [a, w] of [[70, 10], [310, 10]]) { x.save(); x.shadowColor = "#8ab8ff"; x.shadowBlur = 24; x.strokeStyle = "#e8f2ff"; x.lineWidth = w; x.lineJoin = "round"; x.beginPath(); for (const [q, y] of [[0, 0], [22, 110], [-18, 130], [10, 260], [-14, 276], [4, 384]]) x.lineTo(a + q, y); x.stroke(); x.restore(); } simb(x, "clave", C, C, 270, "#ffffff", "#6a9cff"); },
  satira(x) { backdrop(x, "#5a2e9a", "#0c0418"); glow(x, C, C, 210, "#c8a0ff", 0.55); simb(x, "mascara", C, C, 280, "#f4eaff", "#9a5cf0"); simb(x, "nota3", 316, 92, 84, "#ffffff", "#b88aff"); },
  "cantiga-eco"(x) { backdrop(x, "#1e6a9a", "#041018"); glow(x, C, C, 220, "#8ad8ff", 0.5); simb(x, "nota2", C + 84, C - 56, 130, "#8ac8e8", "#3a7a9a"); simb(x, "nota2", C + 28, C - 18, 180, "#b8e8ff", "#4a9ac8"); simb(x, "nota2", C - 44, C + 32, 240, "#ffffff", "#5ab8f0"); },
  solo(x) { backdrop(x, "#a82e78", "#1c0412"); glow(x, C, C, 220, "#ff9ad8", 0.6); put(x, model(geometryOf("alaude-obraprima")!, { pad: 1.06 })); for (const [i, a, b] of [[0, 78, 86], [1, 306, 300], [2, 90, 300], [3, 52, 196]]) simb(x, i % 2 ? "nota" : "nota2", a, b, 88, "#ffffff", "#ff6ac0"); },
  ciranda(x) { backdrop(x, "#a88a1a", "#1a1402"); glow(x, C, C, 220, "#ffe070", 0.55); simb(x, "roda", C, C, 330, "#fffbe0", "#f0b820"); },
  ouvido(x) { backdrop(x, "#8a6a2a", "#161004"); glow(x, C, C, 200, "#ffe08a", 0.5); x.save(); x.beginPath(); x.moveTo(136, 330); x.bezierCurveTo(96, 250, 60, 90, 190, 62); x.bezierCurveTo(320, 44, 330, 200, 240, 236); x.bezierCurveTo(214, 252, 236, 330, 180, 344); x.bezierCurveTo(156, 350, 142, 344, 136, 330); x.closePath(); inkFill(x, "#f6cda4", "#c88a5a", "#3a1a0a", 180, 14); x.lineWidth = 13; x.lineCap = "round"; x.strokeStyle = "#8a4a2a"; x.beginPath(); x.moveTo(142, 196); x.bezierCurveTo(118, 100, 262, 74, 262, 156); x.bezierCurveTo(262, 206, 196, 196, 196, 250); x.stroke(); x.restore(); simb(x, "nota", 316, 116, 110, "#ffffff", "#ffc84a"); },
  contratempo(x) { backdrop(x, "#8a3a6a", "#180610"); glow(x, C, C, 210, "#ffb0d8", 0.5); for (const [i, q] of [[0, 70], [1, 152], [2, 234], [3, 316]]) simb(x, "nota3", q, i === 3 ? C - 34 : C + 26, i === 3 ? 190 : 110, i === 3 ? "#ffffff" : "#d8a0c0", i === 3 ? "#ff6ab8" : "#8a4a6a"); burst(x, 318, 158, 90, 9, "#ffd0ec", 4); },
  "casaco-estrada"(x) { backdrop(x, "#7a5a3a", "#140c04"); glow(x, C, C, 200, "#e8c898", 0.4); put(x, veste("chest-couro40~d")); },
  alaude(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, model(geometryOf("alaude-ferro")!, { pad: 1.08 })); },
  flauta(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, model(geometryOf("flauta-bronze")!, { pad: 1.08 })); },
  // ================ nível 50, das oito classes
  "golpe-misericordia"(x) { backdrop(x, "#8a4a2a", "#1a0803"); glow(x, C, 300, 230, "#ffd9b0", 0.6); slash(x, C - 150, C + 20, 250, -0.9, 0.75, 46, "#ffe8d0"); put(x, turned(model(geometryOf("montante-temperado")!, { pad: 1.1 }), 0.12)); burst(x, 108, 292, 110, 13, "#ffd9b0", 6); },
  "redemoinho"(x) { backdrop(x, "#3a7a9a", "#05121c"); glow(x, C, C, 220, "#b8e0f0", 0.5); for (let i = 0; i < 4; i++) slash(x, C, C + 20, 172 - i * 30, i * 1.75, i * 1.75 + 2.5, 40 - i * 6, i % 2 ? "#ffffff" : "#9fdcf0", 0.5); put(x, turned(model(geometryOf("montante-temperado")!, { pad: 1.0 }), 0.75, 0.92)); },
  "sede"(x) { backdrop(x, "#8a1226", "#180206"); glow(x, C, C, 230, "#ff6a80", 0.6); simb(x, "@sede", C, C + 6, 310, "#ffd0d8", "#e02a48"); burst(x, C, C + 40, 60, 8, "#ffffff", 4); },
  "chamado"(x) { backdrop(x, "#a86a14", "#1c0e02"); glow(x, C, C, 230, "#ffc860", 0.65); simb(x, "@chamado", C, C, 330, "#fff4d0", "#f0a020"); },
  "muralha"(x) { backdrop(x, "#4a5a6a", "#080c12"); glow(x, C, C, 220, "#d0dcec", 0.5); simb(x, "@muralha", C, C + 14, 330, "#f0f4f8", "#8a9ab0"); put(x, turned(model(geometryOf("montante-temperado")!, { pad: 1.06 }), Math.PI + 0.78)); },
  "veredito"(x) { backdrop(x, "#a8862a", "#1c1204"); glow(x, C, 60, 260, "#fff4c0", 0.9); for (const [a, w] of [[-0.42, 34], [0, 60], [0.42, 34]] as const) trail(x, C + a * 60, C + 120, Math.PI / 2 + a, 330, w, "#fff0b0"); put(x, turned(model(geometryOf("longa-temperado")!, { pad: 1.02 }), Math.PI - 0.78)); burst(x, C, 330, 96, 12, "#fff8d8", 5); },
  "fervor"(x) { backdrop(x, "#a85a1a", "#1e0a02"); glow(x, C, C, 230, "#ffc070", 0.65); simb(x, "@fervor", C, C, 310, "#fff4d8", "#ff9a30"); burst(x, C, 96, 66, 9, "#ffffff", 4); },
  "brasa"(x) { backdrop(x, "#a8481a", "#200802"); glow(x, C, C + 40, 250, "#ff9d4a", 0.75); simb(x, "@brasa", C, C, 340, "#fff0c8", "#ff8020"); },
  "muralha-fe"(x) { backdrop(x, "#3a5a9a", "#060c1c"); glow(x, C, C, 230, "#d8ecff", 0.6); simb(x, "@muralha-fe", C, C, 320, "#ffffff", "#8ab8f0"); },
  "bencao-coragem"(x) { backdrop(x, "#a87a1a", "#1e1202"); glow(x, C, C, 230, "#ffdc80", 0.75); burst(x, C, C, 170, 16, "#ffe8a8", 5, false); simb(x, "@bencao-coragem", C, C + 10, 290, "#fffae0", "#f0b020"); },
  "abate"(x) { backdrop(x, "#4a6a2a", "#0a1204"); glow(x, C, C, 230, "#f0ffd0", 0.5); trail(x, C + 40, C - 40, -Math.PI / 4, 400, 40, "#f0ffd0"); put(x, model(geometryOf("arco-temperado")!, { pad: 1.1 })); burst(x, 308, 78, 112, 13, "#ffffff", 6); },
  "rajada"(x) { backdrop(x, "#8a6a2a", "#181002"); glow(x, C, C, 220, "#ffe6a8", 0.5); for (let i = 0; i < 5; i++) { trail(x, 250 + (i % 2) * 40, 70 + i * 62, -0.12, 300, 22, "#ffe6a8"); shard(x, 296 + (i % 2) * 34, 66 + i * 62, Math.PI / 2 - 0.12, 58, 20); } },
  "vento"(x) { backdrop(x, "#2a7a6a", "#04140f"); glow(x, C, C, 220, "#d0fff0", 0.5); for (let i = 0; i < 3; i++) slash(x, C, C, 176 - i * 34, i * 2.1, i * 2.1 + 1.8, 22, "#a8f0dc", 0.6); simb(x, "@vento", C, C, 290, "#ffffff", "#70d8b8"); },
  "nevoa"(x) { backdrop(x, "#5a7078", "#0a1014"); glow(x, C, C, 220, "#e0f0f4", 0.6); for (const [a, b, r] of [[90, 290, 100], [200, 320, 120], [310, 280, 100], [130, 200, 80], [270, 190, 84]] as const) { const g = x.createRadialGradient(a, b, 6, a, b, r); g.addColorStop(0, "#e8f4f6d0"), g.addColorStop(1, "#a8c0c800"); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } simb(x, "@nevoa", C, C, 270, "#ffffff", "#a8c8d0"); },
  "peconha"(x) { backdrop(x, "#5a7a10", "#0c1202"); glow(x, C, C, 230, "#c8f040", 0.6); simb(x, "@peconha", C, C + 8, 320, "#f4ffc0", "#98cc10"); },
  "decapitar"(x) { backdrop(x, "#8a2a14", "#1a0502"); glow(x, C, C, 220, "#ff8a5a", 0.5); slash(x, C, C + 60, 220, Math.PI * 1.05, Math.PI * 1.95, 64, "#ff9a6a"); put(x, model(geometryOf("machado-temperado")!, { pad: 1.12 })); burst(x, 300, 110, 90, 11, "#ffe0c8", 5); },
  "sangue-ferve"(x) { backdrop(x, "#a82a1a", "#200402"); glow(x, C, C + 40, 240, "#ff7a5a", 0.7); simb(x, "@sangue-ferve", C, C, 320, "#ffe0d0", "#f04020"); },
  "dois-gumes"(x) { backdrop(x, "#7a1a2a", "#160206"); glow(x, C, C, 220, "#ff7a8a", 0.5); simb(x, "@dois-gumes", C, C, 320, "#ffe0e4", "#c83044"); },
  "totem-pedra"(x) { backdrop(x, "#5a6a4a", "#0a1006"); glow(x, C, C, 220, "#d8e8c8", 0.5); for (const r of [176, 140]) ringOf(x, C, 318, r, 12, "#d8e0c8", 0.32); put(x, model(totemPedraGeo().rotateY(0.35), { pad: 1.04 })); },
  "espiritos"(x) { backdrop(x, "#2a6a52", "#03120c"); glow(x, C, C, 230, "#8ad0b0", 0.7); for (const [a, b, r] of [[110, 300, 90], [280, 300, 90], [C, 230, 110]] as const) { const g = x.createRadialGradient(a, b, 6, a, b, r); g.addColorStop(0, "#a8f0d0b0"), g.addColorStop(1, "#4a9a7a00"); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } simb(x, "@espiritos", C, C - 6, 330, "#f0dcc0", "#a87040"); },
  "cinzas"(x) { backdrop(x, "#a84a1a", "#200802"); glow(x, C, 280, 240, "#ffb060", 0.8); trail(x, C, 190, -Math.PI / 2, 340, 120, "#ff9a3a"); ball(x, C, 260, 62, "#ffe0a0", "#e0500a"); for (let i = 0; i < 34; i++) { const a = i * 0.8, r = 30 + i * 3.2; x.fillStyle = i % 3 ? "#e8dcd0" : "#ffc88a"; x.beginPath(); x.arc(C + Math.cos(a) * r * 0.8, 250 - i * 6.4 + Math.sin(a) * 14, 3 + (i % 4) * 1.6, 0, 7); x.fill(); } },
  "tempestade-raios"(x) { backdrop(x, "#5a5a9a", "#0a0a20"); glow(x, C, 60, 240, "#e8e8ff", 0.6); for (const [a, l] of [[70, 0], [C, 1], [306, 2]] as const) bolt(x, [[a + 30, -6], [a - 14, 110 + l * 14], [a + 24, 124 + l * 14], [a - 20, 250], [a + 12, 262], [a - 4, 366]], "#fff08a", l === 1 ? 22 : 13); burst(x, C - 4, 346, 80, 10, "#fffbe0", 4); },
  "brasa-viva"(x) { backdrop(x, "#a83a10", "#200501"); glow(x, C, C, 240, "#ff8a4a", 0.7); simb(x, "@brasa-viva", C, C, 310, "#fff0c0", "#ff5a14"); },
  "queda-luz"(x) { backdrop(x, "#b8862a", "#1e1204"); glow(x, C, C, 235, "#ffe28a", 0.65); simb(x, "@queda-luz", C, C + 4, 322, "#fffbe8", "#e8a830"); },
  "badalada"(x) { backdrop(x, "#a8904a", "#1a1406"); glow(x, C, C, 235, "#fff0b0", 0.65); simb(x, "@badalada", C, C + 4, 322, "#fffdf0", "#e0b850"); },
  "todos-juntos"(x) { backdrop(x, "#a83a6a", "#1e0612"); glow(x, C, C, 235, "#ffa8c8", 0.65); simb(x, "@todos-juntos", C, C + 4, 322, "#fff0f6", "#f0608c"); },
  "abrir-guarda"(x) { backdrop(x, "#3a628a", "#060f1c"); glow(x, C, C, 235, "#9ac0f0", 0.65); simb(x, "@abrir-guarda", C, C + 4, 322, "#f0f8ff", "#5a90d0"); },
  "palavra-dura"(x) { backdrop(x, "#9a5a14", "#1c0c02"); glow(x, C, C, 235, "#ffd24a", 0.65); simb(x, "@palavra-dura", C, C + 4, 322, "#fffbe0", "#f0a020"); },
  "peso-lei"(x) { backdrop(x, "#8a6420", "#180e02"); glow(x, C, C, 235, "#ffd070", 0.65); simb(x, "@peso-lei", C, C + 4, 322, "#fff6dc", "#d8942c"); },
  "rede-cipo"(x) { backdrop(x, "#3a6a22", "#071204"); glow(x, C, C, 235, "#8ac85a", 0.65); simb(x, "@rede-cipo", C, C + 4, 322, "#f0ffdc", "#5a9a30"); },
  "peso-ar"(x) { backdrop(x, "#30489a", "#060a20"); glow(x, C, C, 235, "#8aa8ff", 0.65); simb(x, "@peso-ar", C, C + 4, 322, "#eef4ff", "#4a70e8"); },
  "po-vidro"(x) { backdrop(x, "#2a7a78", "#041614"); glow(x, C, C, 235, "#c8f0e8", 0.65); simb(x, "@po-vidro", C, C + 4, 322, "#f4fffc", "#50b8b0"); },
  "quietude"(x) { backdrop(x, "#6a5a9a", "#100c1e"); glow(x, C, C, 235, "#e8e0ff", 0.65); simb(x, "@quietude", C, C + 4, 322, "#ffffff", "#a898e0"); },
  "olho-pesado"(x) { backdrop(x, "#4a3a9a", "#0a0820"); glow(x, C, C, 235, "#b8a8ff", 0.65); simb(x, "@olho-pesado", C, C + 4, 322, "#f6f2ff", "#7a62e8"); },
  // ================ leva 2
  "fura-couraca"(x) { backdrop(x, "#8a5a2a", "#1a0e04"); glow(x, C, C, 235, "#ffb070", 0.65); simb(x, "@fura-couraca", C, C + 4, 316, "#fff0dc", "#e88a3a"); burst(x, 60, 70, 40, 7, "#ffffff", 4); },
  "laminas-inquietas"(x) { backdrop(x, "#7a2a2a", "#1a0506"); glow(x, C, C, 235, "#ff8a7a", 0.65); simb(x, "@laminas-inquietas", C, C + 4, 316, "#fff0ec", "#f05a4a"); burst(x, 107, 101, 40, 7, "#ffffff", 4); },
  "peso-ferro"(x) { backdrop(x, "#6a5038", "#140c06"); glow(x, C, C, 235, "#ffb46a", 0.65); simb(x, "@peso-ferro", C, C + 4, 316, "#fff2e0", "#d88a40"); burst(x, 154, 132, 40, 7, "#ffffff", 4); },
  "golpe-armado"(x) { backdrop(x, "#8a6a2a", "#1a1004"); glow(x, C, C, 235, "#ffd8a0", 0.65); simb(x, "@golpe-armado", C, C + 4, 316, "#fff8e8", "#e8a840"); burst(x, 201, 83, 40, 7, "#ffffff", 4); },
  "estouro-furia"(x) { backdrop(x, "#a02a14", "#200402"); glow(x, C, C, 235, "#ff5a3a", 0.65); simb(x, "@estouro-furia", C, C + 4, 316, "#fff0dc", "#f03a1a"); burst(x, 248, 114, 40, 7, "#ffffff", 4); },
  "nao-acabou"(x) { backdrop(x, "#a8501a", "#1e0a02"); glow(x, C, C, 235, "#ff8a4a", 0.65); simb(x, "@nao-acabou", C, C + 4, 316, "#fff0d8", "#f0701a"); burst(x, 295, 145, 40, 7, "#ffffff", 4); },
  "selo-luz"(x) { backdrop(x, "#a8862a", "#1c1404"); glow(x, C, C, 235, "#ffe89a", 0.65); simb(x, "@selo-luz", C, C + 4, 316, "#fffbe8", "#e8b43a"); burst(x, 72, 96, 40, 7, "#ffffff", 4); },
  "luz-purificada"(x) { backdrop(x, "#b0a060", "#1c1808"); glow(x, C, C, 235, "#fff6c8", 0.65); simb(x, "@luz-purificada", C, C + 4, 316, "#ffffff", "#f0d060"); burst(x, 119, 127, 40, 7, "#ffffff", 4); },
  "flecha-cravada"(x) { backdrop(x, "#6a6a24", "#121204"); glow(x, C, C, 235, "#e8c86a", 0.65); simb(x, "@flecha-cravada", C, C + 4, 316, "#fffbe0", "#c8982a"); burst(x, 166, 78, 40, 7, "#ffffff", 4); },
  "passo-caca"(x) { backdrop(x, "#3a7a2a", "#061404"); glow(x, C, C, 235, "#b8f0a0", 0.65); simb(x, "@passo-caca", C, C + 4, 316, "#f8ffe8", "#68b83a"); burst(x, 213, 109, 40, 7, "#ffffff", 4); },
  lobo(x) { backdrop(x, "#4a6a90", "#08101c"); glow(x, C, C + 10, 220, "#bcd4f0", 0.55); x.drawImage(beastCut("lobo-branco"), 0, 10); },
  uivo(x) { backdrop(x, "#2a4a80", "#060c1c"); glow(x, C + 70, C - 70, 200, "#e8f2ff", 0.8); ball(x, C + 74, C - 74, 92, "#f4f8ff", "#a8c0e0"); simb(x, "@uivo", C - 20, C + 24, 300, "#dce8f8", "#3a5078"); for (let i = 0; i < 3; i++) slash(x, C + 20, C - 40, 120 + i * 38, -1.3, -0.1, 11, "#d8ecff"); },
  bote(x) { backdrop(x, "#6a7a90", "#0c121a"); x.drawImage(turned(beastCut("lobo-branco"), 0.16, 0.8, 46, -34), 0, 0); claws(x, "#ffffff"); },
  matilha(x) { backdrop(x, "#3a5a90", "#060c18"); glow(x, C, C, 230, "#a8c8f8", 0.55); const b = beastCut("lobo"); x.drawImage(turned(b, -0.1, 0.62, -84, -44), 0, 0); x.drawImage(turned(b, 0.1, 0.62, 84, -44), 0, 0); x.drawImage(turned(beastCut("lobo-branco"), 0, 0.82, 0, 48), 0, 0); },
  mirado(x) { backdrop(x, "#8a7a2a", "#1c1604"); glow(x, C, C, 230, "#fff0a8", 0.6); reticle(x, 138, "#fff4c0", 11); trail(x, 262, 122, -Math.PI / 4, 300, 34, "#ffe890"); dart(x, 236, 148, -Math.PI / 4, 330, 1.4); burst(x, 322, 62, 66, 9, "#ffffff", 4); },
  praga(x) { backdrop(x, "#4a7a1a", "#0a1404"); glow(x, C, C, 232, "#c8f070", 0.65); simb(x, "@praga", C, C, 330, "#f4ffd0", "#7ab82a"); for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.257; drop(x, C + Math.cos(a) * 62, C + Math.sin(a) * 62, 15, "#e8ffa8", "#6aa020"); } },
  "contagio"(x) { backdrop(x, "#6a2a8a", "#10041c"); glow(x, C, C, 235, "#e0a0ff", 0.65); simb(x, "@contagio", C, C + 4, 316, "#fcf0ff", "#b050e8"); burst(x, 260, 140, 40, 7, "#ffffff", 4); },
  "prisma"(x) { backdrop(x, "#4a5a8a", "#080c1c"); glow(x, C, C, 235, "#d8e8ff", 0.65); simb(x, "@prisma", C, C + 4, 316, "#ffffff", "#88a8f0"); burst(x, 307, 91, 40, 7, "#ffffff", 4); },
  "ferida-luz"(x) { backdrop(x, "#a86a4a", "#1c0c06"); glow(x, C, C, 235, "#ffd8c0", 0.65); simb(x, "@ferida-luz", C, C + 4, 316, "#fffaf4", "#f0906a"); burst(x, 84, 122, 40, 7, "#ffffff", 4); },
  "luz-severa"(x) { backdrop(x, "#b08a1a", "#1e1602"); glow(x, C, C, 235, "#fff0a0", 0.65); simb(x, "@luz-severa", C, C + 4, 316, "#fffff0", "#f0c020"); burst(x, 131, 73, 40, 7, "#ffffff", 4); },
  "acorde-final"(x) { backdrop(x, "#8a2a6a", "#180412"); glow(x, C, C, 235, "#ffa0d8", 0.65); simb(x, "@acorde-final", C, C + 4, 316, "#fff0fa", "#e850a8"); burst(x, 178, 104, 40, 7, "#ffffff", 4); },
  "coro-povo"(x) { backdrop(x, "#9a4a7a", "#1a0814"); glow(x, C, C, 235, "#ffd0ec", 0.65); simb(x, "@coro-povo", C, C + 4, 316, "#ffffff", "#f080c0"); burst(x, 225, 135, 40, 7, "#ffffff", 4); },
  "meia-lua"(x) { backdrop(x, "#4a6a90", "#070e18"); glow(x, C, C + 20, 230, "#dfe8f4", 0.6); for (let i = 0; i < 3; i++) slash(x, C, C + 120, 250 - i * 46, -2.7 + i * 0.08, -0.45 - i * 0.08, 46 - i * 14, ["#dfe8f4", "#ffffff", "#8ab0e0"][i]); burst(x, C + 128, C + 14, 60, 9, "#ffffff", 5); },
  "pisao"(x) { backdrop(x, "#a05a20", "#1c0a03"); glow(x, C, C, 235, "#e8a05a", 0.65); simb(x, "@pisao", C, C + 4, 322, "#fff2dc", "#d87a30"); },
  "danca-laminas"(x) { backdrop(x, "#4a4a9a", "#080818"); glow(x, C, C, 235, "#b8c8ff", 0.65); simb(x, "@danca-laminas", C, C + 4, 322, "#f6f8ff", "#7088e8"); },
  "tiro-leque"(x) { backdrop(x, "#6a8a2a", "#0e1604"); glow(x, C, C + 90, 240, "#d8e88a", 0.6); for (let i = -2; i <= 2; i++) { x.save(); x.translate(C, 356); x.rotate(i * 0.32); x.lineCap = "round"; for (const [w, c] of [[20, "#3a4a10"], [11, "#e8f0b0"]] as [number, string][]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, -60); x.lineTo(0, -270); x.stroke(); } x.fillStyle = "#3a4a10"; x.beginPath(); x.moveTo(0, -336); x.lineTo(30, -262); x.lineTo(-30, -262); x.closePath(); x.fill(); x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(0, -320); x.lineTo(18, -270); x.lineTo(-18, -270); x.closePath(); x.fill(); x.restore(); } },
  "recuo-leque"(x) { backdrop(x, "#5a7a3a", "#0a1206"); glow(x, C + 60, 130, 230, "#e8f0a0", 0.6); for (let i = -2; i <= 2; i++) { x.save(); x.translate(96, 320); x.rotate(0.85 + i * 0.24); x.lineCap = "round"; for (const [w, c] of [[20, "#2c3a10"], [11, i % 2 ? "#ffffff" : "#eaf2b0"]] as [number, string][]) { x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, -60); x.lineTo(0, -250); x.stroke(); x.beginPath(); x.moveTo(0, -292 - w / 3); x.lineTo(-20 - w / 3, -240); x.lineTo(20 + w / 3, -240); x.closePath(); x.fill(); } x.restore(); } for (const [w, c] of [[44, "#1e2a0c"], [26, "#a8e07a"]] as [number, string][]) { x.save(); x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.lineCap = "round"; x.beginPath(); x.arc(200, 330, 110, -0.25, -2.6, true); x.stroke(); x.beginPath(); x.moveTo(64 - w / 3, 356 + w / 3); x.lineTo(58 - w / 2, 250 - w / 4); x.lineTo(160 + w / 3, 300); x.closePath(); x.fill(); x.restore(); } },
  "linha-frente"(x) { backdrop(x, "#3a5a8a", "#06101e"); glow(x, C, C, 235, "#8fb4e8", 0.65); simb(x, "@linha-frente", C, C + 4, 322, "#f0f6ff", "#5a88c8"); burst(x, 90, 84, 40, 7, "#ffffff", 4); },
  "pao-repartido"(x) { backdrop(x, "#a8722a", "#1c0f04"); glow(x, C, C, 235, "#ffd9a0", 0.65); simb(x, "@pao-repartido", C, C + 4, 322, "#fff6e0", "#e0983c"); burst(x, 114, 121, 40, 7, "#ffffff", 4); },
  "faro"(x) { backdrop(x, "#5a7a20", "#0c1404"); glow(x, C, C, 235, "#b8d870", 0.65); simb(x, "@faro", C, C + 4, 322, "#f8ffe0", "#88b030"); burst(x, 138, 98, 40, 7, "#ffffff", 4); },
  "batuque"(x) { backdrop(x, "#a84a14", "#1e0803"); glow(x, C, C, 235, "#ff9a4a", 0.65); simb(x, "@batuque", C, C + 4, 322, "#fff0d8", "#e8701c"); burst(x, 162, 135, 40, 7, "#ffffff", 4); },
  "runa-partilhada"(x) { backdrop(x, "#4a34a0", "#0a0620"); glow(x, C, C, 235, "#a890ff", 0.65); simb(x, "@runa-partilhada", C, C + 4, 322, "#f4f0ff", "#7a5cf0"); burst(x, 186, 112, 40, 7, "#ffffff", 4); },
  "prece-manha"(x) { backdrop(x, "#b08a3a", "#1e1406"); glow(x, C, C, 235, "#fff0c0", 0.65); simb(x, "@prece-manha", C, C + 4, 322, "#ffffff", "#f0c860"); burst(x, 210, 89, 40, 7, "#ffffff", 4); },
  "cantiga-estrada"(x) { backdrop(x, "#9a3a6a", "#1c0612"); glow(x, C, C, 235, "#ffb8d8", 0.65); simb(x, "@cantiga-estrada", C, C + 4, 322, "#fff2f8", "#e86aa8"); burst(x, 234, 126, 40, 7, "#ffffff", 4); },
  "sinal"(x) { backdrop(x, "#5a3a8a", "#0e0618"); glow(x, C, C, 235, "#c8a8ff", 0.65); simb(x, "@sinal", C, C + 4, 322, "#f8f0ff", "#9068d8"); burst(x, 258, 103, 40, 7, "#ffffff", 4); },
  "clareza"(x) { backdrop(x, "#2a5aa8", "#040c20"); glow(x, C, C, 230, "#a8c8ff", 0.65); simb(x, "@clareza", C, C + 10, 320, "#ffffff", "#5a9af0"); burst(x, 256, 112, 44, 7, "#ffffff", 4); },
  "eco"(x) { backdrop(x, "#6a2a9a", "#0e041c"); glow(x, C, C, 230, "#d8a0ff", 0.6); simb(x, "@eco", C, C, 330, "#f8ecff", "#a850f0"); burst(x, C, C, 54, 8, "#ffffff", 4); },
  "ultima-palavra"(x) { backdrop(x, "#a8823a", "#1c1206"); glow(x, C, C, 240, "#fff0c8", 0.8); simb(x, "@ultima-palavra", C, C, 340, "#ffffff", "#f0c050"); },
  "chuva-mansa"(x) { backdrop(x, "#2a7a7a", "#041414"); glow(x, C, 90, 230, "#c8fff0", 0.6); for (let i = 0; i < 16; i++) trail(x, 40 + ((i * 83) % 310), 120 + ((i * 57) % 230), Math.PI / 2 - 0.12, 90, 9, "#d8fff4"); simb(x, "@chuva-mansa", C, C + 20, 270, "#f4fffa", "#58c8a8"); },
  "mao-estendida"(x) { backdrop(x, "#a8703a", "#1c0e04"); glow(x, C, C, 240, "#ffe8d0", 0.75); simb(x, "@mao-estendida", C, C + 4, 320, "#fffaf0", "#f0b070"); },
  "sol-a-pino"(x) { backdrop(x, "#b0801a", "#201402"); glow(x, C, C, 250, "#ffe070", 0.85); simb(x, "@sol-a-pino", C, C, 350, "#fffbe0", "#ffb010"); burst(x, C, C, 90, 14, "#ffffff", 4); },
  "confissao"(x) { backdrop(x, "#7a5a34", "#140c04"); glow(x, C, C, 220, "#f0c890", 0.55); simb(x, "@confissao", C, C, 330, "#fff4e0", "#d89a48"); },
  "ultima-nota"(x) { backdrop(x, "#a83a6a", "#1e0410"); glow(x, C, C, 240, "#ffc8e0", 0.7); for (const r of [180, 146, 112]) ringOf(x, C, C + 40, r, 9, "#ffd0e4", 0.4); simb(x, "nota", C, C - 10, 300, "#ffffff", "#ff6aa8"); burst(x, 140, 268, 70, 10, "#ffffff", 5); },
  "hino-muralha"(x) { backdrop(x, "#4a5a8a", "#080c1a"); glow(x, C, C, 220, "#c0d0f0", 0.55); simb(x, "@hino-muralha", C, C, 320, "#ffffff", "#8aa0d0"); },
  "compasso"(x) { backdrop(x, "#a8503a", "#1e0a04"); glow(x, C, C, 220, "#ffc0b0", 0.55); simb(x, "@compasso", C, C + 6, 330, "#fff4f0", "#f07a5a"); burst(x, 290, 78, 50, 8, "#ffffff", 4); },
  "corda-solta"(x) { backdrop(x, "#8a7a2a", "#161202"); glow(x, C, C, 220, "#f0e0a0", 0.5); put(x, model(geometryOf("alaude-temperado")!, { pad: 1.1 })); for (let i = 0; i < 4; i++) { x.save(); x.strokeStyle = i % 2 ? "#ffffff" : "#ffe890"; x.lineWidth = 5; x.shadowColor = "#fff0a0"; x.shadowBlur = 14; x.beginPath(); x.moveTo(170, 230); x.quadraticCurveTo(230 + i * 26, 60 + i * 30, 300 + i * 16, 40 + i * 74); x.stroke(); x.restore(); } burst(x, 170, 230, 60, 9, "#ffffff", 4); },
  "historia-pescador"(x) { backdrop(x, "#2a6a9a", "#04101c"); glow(x, C, C, 220, "#a8dcf8", 0.55); for (const r of [170, 130]) ringOf(x, C, 300, r, 9, "#d0f0ff", 0.3); simb(x, "@historia-pescador", C, C - 20, 320, "#f0fbff", "#5ab0e0"); },
  "misericordia"(x) { backdrop(x, "#5a6a82", "#080c14"); glow(x, C, C, 210, "#e0e8f0", 0.5); x.save(); x.translate(C, C); x.rotate(0.78); simb(x, "adaga", 0, 0, 330, "#ffffff", "#a8b8cc"); x.restore(); trail(x, C, C, -Math.PI / 4, 420, 12, "#ffffff"); simb(x, "gota", 286, 290, 80, "#ffc0b8", "#d8281e"); },
  "mare-verde"(x) { backdrop(x, "#2a7a2a", "#041204"); glow(x, C, C, 230, "#90e870", 0.6); simb(x, "@mare-verde", C, C, 340, "#f0ffe0", "#58c038"); },
  "dose-certa"(x) { backdrop(x, "#6a8a2a", "#0e1404"); glow(x, C, C, 220, "#d0f080", 0.55); simb(x, "@dose-certa", C, C, 330, "#fbffe8", "#a0d040"); },
  "sombra-dupla"(x) { backdrop(x, "#4a3a8a", "#080418"); glow(x, C, C, 220, "#b0a0f0", 0.55); x.save(); x.globalAlpha = 0.45; put(x, turned(model(geometryOf("adagas-temperado")!, { pad: 1.1 }), 0.2, 1, 40, 16)); x.restore(); put(x, turned(model(geometryOf("adagas-temperado")!, { pad: 1.1 }), 0, 0.96, -16, -8)); burst(x, 300, 86, 50, 8, "#e0d8ff", 4); },
  "ponto-vital"(x) { backdrop(x, "#9a2a4a", "#1a040a"); glow(x, C, C, 220, "#ff9ab0", 0.6); simb(x, "@ponto-vital", C, C, 340, "#fff0f4", "#f04a70"); },
  // ================ Ladino: fundo escuro, risco fino e o losango da brecha
  talho(x) { backdrop(x, "#4a566e", "#080b12"); glow(x, C, C, 200, "#d8e4f8", 0.4); slash(x, C - 30, C + 110, 230, Math.PI * 1.12, Math.PI * 1.78, 30, "#ffffff"); slash(x, C + 30, C + 110, 230, Math.PI * 1.22, Math.PI * 1.88, 30, "#a8c4ec"); put(x, model(geometryOf("adagas-ferro")!, { pad: 1.12 })); },
  "sangue-por-sangue"(x) { backdrop(x, "#8a1428", "#1c0208"); glow(x, C, C + 20, 235, "#ff5a6e", 0.7); simb(x, "@sangue-por-sangue", C, C, 330, "#fff0f0", "#ff4a5e"); },
  arremate(x) { backdrop(x, "#8a1e1a", "#1a0302"); glow(x, C, C, 210, "#ff7a5a", 0.6); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; simb(x, "brecha", C + Math.cos(a) * 138, C + Math.sin(a) * 138, 92, "#ffe0d0", "#ff5a4a"); } simb(x, "adaga", C, C, 250, "#ffffff", "#ff8a6a"); },
  "leque-facas"(x) { backdrop(x, "#3e5a78", "#060c14"); glow(x, C, 330, 230, "#b8d4f4", 0.5); for (let i = 0; i < 5; i++) { x.save(); x.translate(C, 370); x.rotate((i - 2) * 0.42); simb(x, "adaga", 0, -205 - (i === 2 ? 16 : 0), 176, "#ffffff", "#8ab0dc"); x.restore(); } },
  areia(x) { backdrop(x, "#a87a3a", "#1c1004"); glow(x, C, C, 220, "#ffe0a0", 0.55); for (let i = 0; i < 70; i++) { const a = -0.55 + (i % 11) * 0.11, r = 60 + ((i * 53) % 270), k = 4 + ((i * 7) % 9); x.fillStyle = i % 3 ? "#e8c07a" : "#fff0c8"; x.beginPath(); x.arc(26 + Math.cos(a) * r, 300 + Math.sin(a - 0.35) * r, k, 0, 7); x.fill(); } simb(x, "olho", C + 40, C - 60, 210, "#fff8e8", "#d89a4a"); x.save(); x.strokeStyle = "#1c0c04"; x.lineWidth = 30; x.lineCap = "round"; x.beginPath(); x.moveTo(C - 50, 220); x.lineTo(C + 130, 44); x.stroke(); x.strokeStyle = "#ff6a3a"; x.lineWidth = 14; x.stroke(); x.restore(); },
  "passo-costas"(x) { backdrop(x, "#3a4a7a", "#060814"); glow(x, C, C, 210, "#9ab0e8", 0.5); for (const [a, b, r, o] of [[96, 260, 60, 0.5], [150, 292, 74, 0.6], [86, 190, 44, 0.4], [214, 300, 52, 0.5]] as const) { x.save(); x.globalAlpha = o; const g = x.createRadialGradient(a, b, 4, a, b, r); g.addColorStop(0, "#8a92b8"), g.addColorStop(1, "#8a92b800"); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); } slash(x, C - 10, C + 40, 150, Math.PI * 1.0, Math.PI * 1.92, 32, "#c8d8ff"); put(x, veste("feet-couro20~a"), 6); },
  cortina(x) { backdrop(x, "#5a4e78", "#0e0a18"); put(x, turned(person(CLASS_APPEARANCE.daggers, { head: "head-couro20", chest: "chest-couro20" }, { mood: "neutral", size: 0.78, dy: 0.05 }), 0, 1.05, 0, -10), 5); x.save(); for (const [i, a, b, t, g] of [[0, 96, 300, 300, 0.4], [2, 290, 292, 320, 2], [3, 190, 340, 380, 4], [1, 330, 190, 190, 1], [2, 50, 180, 180, 3]]) { x.save(), (x.globalAlpha = 0.92), x.translate(a, b), x.rotate(g), x.drawImage(tinge(i, i % 2 ? "#cfc6e2" : "#a498c0"), -t / 2, -t / 2, t, t), x.restore(); } x.restore(); },
  "corpo-mole"(x) { backdrop(x, "#2a7a6a", "#04140f"); glow(x, C, C, 220, "#b8f4e4", 0.5); for (let i = 0; i < 4; i++) slash(x, C + (i % 2 ? 18 : -18), 92 + i * 68, 130 - i * 6, i % 2 ? 0.2 : Math.PI + 0.2, i % 2 ? Math.PI - 0.2 : Math.PI * 2 - 0.2, 26, i % 2 ? "#ffffff" : "#8af0d8"); },
  gancho(x) { backdrop(x, "#7a5a34", "#140c04"); glow(x, C, C, 200, "#e8c898", 0.45); x.save(); x.lineCap = "round"; x.lineJoin = "round"; for (const [w, c0] of [[34, "#140a04"], [20, "#c8a06a"]] as const) { x.strokeStyle = c0; x.lineWidth = w; x.beginPath(); x.moveTo(24, 352); x.bezierCurveTo(120, 330, 90, 210, 190, 196); x.stroke(); } for (const [w, c0] of [[50, "#120c10"], [30, "#c8d0dc"]] as const) { x.strokeStyle = c0; x.lineWidth = w; x.beginPath(); x.moveTo(180, 206); x.lineTo(262, 118); x.moveTo(262, 118); x.bezierCurveTo(330, 60, 380, 170, 300, 214); x.moveTo(262, 118); x.bezierCurveTo(200, 40, 110, 70, 132, 138); x.stroke(); } x.restore(); },
  "por-um-triz"(x) { backdrop(x, "#a8862a", "#1a1204"); glow(x, C, C, 220, "#ffe89a", 0.6); simb(x, "brecha", C, C, 300, "#fffbe8", "#e8b030"); slash(x, 60, C + 150, 320, Math.PI * 1.42, Math.PI * 1.86, 26, "#ffffff"); burst(x, 296, 96, 60, 8, "#ffffff", 4); },
  rasgo(x) { backdrop(x, "#7a120e", "#160202"); glow(x, C, C, 200, "#ff5a4a", 0.5); for (const [d, w, c0] of [[0, 62, "#200202"], [0, 44, "#d8281e"], [0, 16, "#ffc0b0"]] as const) { x.save(); x.strokeStyle = c0; x.lineWidth = w; x.lineCap = "round"; x.beginPath(); x.moveTo(70 + d, 318); x.quadraticCurveTo(150, 190, 314, 62); x.stroke(); x.restore(); } for (const [a, b, s] of [[212, 266, 92], [292, 214, 70], [128, 318, 66]] as const) simb(x, "gota", a, b, s, "#ffb0a0", "#d8201a"); },
  "lamina-verde"(x) { backdrop(x, "#3e6a1e", "#081002"); glow(x, C, C, 220, "#b0f060", 0.55); simb(x, "adaga", C - 26, C - 10, 300, "#f0ffd8", "#7ac83a"); for (const [a, b, s] of [[270, 190, 86], [296, 292, 66], [216, 318, 54]] as const) simb(x, "gota", a, b, s, "#f0ffc8", "#7ad03a"); },
  "frasco-verde"(x) { backdrop(x, "#4a7a2a", "#081204"); glow(x, C, C + 30, 230, "#b8f070", 0.6); for (const [a, b, r] of [[90, 300, 70], [200, 330, 90], [310, 296, 74], [70, 210, 44], [318, 206, 48]] as const) { const g = x.createRadialGradient(a, b, 6, a, b, r); g.addColorStop(0, "#b0e868c0"), g.addColorStop(1, "#5a9a2a00"); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } x.save(); x.translate(C, C); x.rotate(0.32); x.beginPath(); x.moveTo(-26, -130); x.lineTo(26, -130); x.lineTo(24, -62); x.bezierCurveTo(98, -34, 96, 100, 0, 102); x.bezierCurveTo(-96, 100, -98, -34, -24, -62); x.closePath(); inkFill(x, "#d0ff80", "#4a9a1a", "#0c1c04", 180, 14); x.fillStyle = "#c89a60"; x.fillRect(-30, -158, 60, 34); x.strokeStyle = "#1a0c04"; x.lineWidth = 8; x.strokeRect(-30, -158, 60, 34); x.fillStyle = "#ffffffb0"; x.beginPath(); x.ellipse(-40, 6, 11, 34, 0.3, 0, 7); x.fill(); x.restore(); },
  colheita(x) { backdrop(x, "#6a7a1a", "#101404"); glow(x, C, C, 220, "#d8f060", 0.6); slash(x, C - 20, C + 50, 176, Math.PI * 0.92, Math.PI * 1.9, 52, "#e8ff9a"); for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.46; simb(x, "gota", C + Math.cos(a) * 120, C + 60 + Math.sin(a) * 120, 62, i % 2 ? "#ffc0b0" : "#f4ffc0", i % 2 ? "#d8281e" : "#8ac83a"); } simb(x, "adaga", C, C + 70, 190, "#ffffff", "#b8e03a"); },
  punhalada(x) { backdrop(x, "#4a3a86", "#08041a"); glow(x, 250, 130, 210, "#c8b0ff", 0.65); x.save(); x.translate(C, C); x.rotate(0.78); simb(x, "adaga", 0, 6, 340, "#ffffff", "#a88af0"); x.restore(); burst(x, 296, 88, 104, 11, "#efe6ff", 5); },
  "sangue-frio"(x) { backdrop(x, "#1e4a86", "#030a18"); glow(x, C, C, 210, "#8ac4ff", 0.55); simb(x, "mira", C, C, 340, "#d8ecff", "#4a8ad8"); simb(x, "olho", C, C, 210, "#ffffff", "#6ab0ff"); },
  adaga(x) { backdrop(x, "#2e5a86", "#040a14"); glow(x, 264, 122, 200, "#b8e0ff", 0.65); for (let i = 0; i < 3; i++) slash(x, C - 14, C + 14, 150 - i * 34, i * 2.1 + 0.4, i * 2.1 + 1.9, 20 - i * 4, i % 2 ? "#ffffff" : "#8ac4f4"); for (const [a, k, o] of [[-70, 176, 0.3], [-20, 206, 0.5]] as const) { x.save(); x.globalAlpha = o; x.translate(C - 62 + (a + 70) * 0.9, C + 62 - (a + 70) * 0.9); x.rotate((a * Math.PI) / 180 - 0.5); simb(x, "adaga", 0, 0, k, "#a8d4ff", "#5a90c4"); x.restore(); } x.save(); x.translate(C + 34, C - 34); x.rotate(Math.PI / 4); simb(x, "adaga", 0, 0, 262, "#ffffff", "#8ac4f4"); x.restore(); },
  "hora-certa"(x) { backdrop(x, "#a87a22", "#1a1002"); glow(x, C, C, 220, "#ffd878", 0.65); simb(x, "ampulheta", C, C, 320, "#fffae0", "#f0b030"); },
  "pelas-costas"(x) { backdrop(x, "#4a3a7a", "#080414"); glow(x, C, C, 200, "#b8a0ff", 0.45); simb(x, "escudo", C - 34, C + 10, 250, "#c8c0e0", "#6a5a9a"); x.save(); x.translate(C + 62, C - 52); x.rotate(-2.2); simb(x, "adaga", 0, 0, 230, "#ffffff", "#b8a0ff"); x.restore(); burst(x, 176, 226, 56, 8, "#ffffff", 4); },
  "mao-ligeira"(x) { backdrop(x, "#4a5a72", "#080c14"); glow(x, C, C, 200, "#d8e8ff", 0.45); for (let i = 0; i < 3; i++) { x.save(); x.globalAlpha = 0.35 + i * 0.32; put(x, veste("hands-couro20~a"), 4); x.restore(); } for (const [a, b] of [[300, 96], [326, 170]] as const) simb(x, "brecha", a, b, 82, "#ffffff", "#8ab4ec"); },
  "couro-silencioso"(x) { backdrop(x, "#4a4658", "#0a0810"); glow(x, C, C, 200, "#a8a0c0", 0.4); put(x, veste("chest-couro40~a")); },
  adagas(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, model(geometryOf("adagas-ferro")!, { pad: 1.08 })); },
  garras(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, model(geometryOf("garras-ferro")!, { pad: 1.08 })); },
  // ================ Mago
  dardo(x) { backdrop(x, "#a84a14", "#220804"); trail(x, 262, 122, -Math.PI / 4, 330, 62, "#ff8a2a"); ball(x, 274, 110, 52, "#ffb84a", "#e0500a"); burst(x, 280, 104, 96, 12, "#ffe0a0", 5, false); },
  nova(x) { backdrop(x, "#3a7aa8", "#061422"); glow(x, C, C, 220, "#a8ecff", 0.6); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; shard(x, C + Math.sin(a) * 100, C - Math.cos(a) * 100, a, 74, 24); } burst(x, C, C, 100, 12, "#e8fbff", 3); },
  raios(x) { backdrop(x, "#3a4a9a", "#080a20"); glow(x, C, C, 210, "#8aa8ff", 0.5); bolt(x, [[250, 10], [150, 150], [226, 160], [116, 372]], "#9ab8ff", 22); bolt(x, [[226, 160], [300, 230], [262, 246], [346, 340]], "#9ab8ff", 12); bolt(x, [[150, 150], [70, 190], [96, 210], [24, 280]], "#9ab8ff", 10); },
  estaca(x) { backdrop(x, "#3a6a9a", "#06101e"); trail(x, 230, 154, -Math.PI / 4, 260, 44, "#c8f4ff"); shard(x, C + 34, C - 34, Math.PI / 4, 186, 50); burst(x, 322, 62, 80, 10, "#ffffff", 4); },
  "passo-arcano"(x) { backdrop(x, "#6a3a9a", "#10061c"); for (const [a, b, k] of [[110, 266, 0.55], [270, 150, 1]] as [number, number, number][]) { x.save(); x.globalAlpha = k; x.translate(a, b); x.globalCompositeOperation = "lighter"; x.shadowColor = "#b06aff"; x.shadowBlur = 26; for (const [w, c] of [[22, "#a050ff"], [8, "#ffffff"]] as [number, string][]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.ellipse(0, 0, 58, 100, 0, 0, 7); x.stroke(); } x.restore(); } for (let i = 0; i < 4; i++) ball(x, 134 + i * 34, 246 - i * 24, 9 + i * 3, "#e0b0ff", "#8a3ad8"); },
  "escudo-magico"(x) { backdrop(x, "#2a4aa8", "#060c24"); glow(x, C, C, 220, "#7aa8ff", 0.6); put(x, arm("staff", 1, 0.5, 0.92)); x.save(); x.globalCompositeOperation = "lighter"; const q = x.createRadialGradient(C - 40, C - 50, 60, C, C, 176); q.addColorStop(0, "#0000"); q.addColorStop(0.75, "#3a6aff44"); q.addColorStop(0.96, "#a8c8ffdd"); q.addColorStop(1, "#0000"); x.fillStyle = q; x.fillRect(0, 0, PX, PX); x.restore(); slash(x, C, C, 166, Math.PI * 1.05, Math.PI * 1.62, 30, "#c8dcff"); },
  bola(x) { backdrop(x, "#b03a10", "#260604"); burst(x, C, C, 270, 30, "#ff6a1a", 11, false); ball(x, C, C, 112, "#ffb03a", "#d0380a"); slash(x, C, C, 150, 0.4, 2.4, 36, "#ff9a3a"); slash(x, C, C, 150, 3.5, 5.5, 36, "#ff9a3a"); },
  foco(x) { backdrop(x, "#a8742a", "#1e1004"); glow(x, C + 80, C - 100, 230, "#ffc04a", 0.8); burst(x, C + 78, C - 104, 170, 18, "#ffb84a", 6); put(x, arm("staff", 3, 0.6, 1.2)); burst(x, C + 78, C - 104, 70, 9, "#fff0c0", 4); },
  meteoro(x) { backdrop(x, "#8a2a10", "#180404"); trail(x, 214, 232, Math.PI * 0.72, 330, 96, "#ff7a1a"); x.save(); x.translate(178, 262); const g = new Rng(5); x.beginPath(); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, r = 88 * g.range(0.84, 1.12); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); const q = x.createRadialGradient(24, -30, 8, 0, 0, 100); q.addColorStop(0, "#ffd080"); q.addColorStop(0.4, "#c04a18"); q.addColorStop(1, "#3a1410"); x.lineWidth = 13; x.strokeStyle = "#1a0604"; x.stroke(); x.fillStyle = q; x.fill(); x.restore(); burst(x, 150, 318, 90, 12, "#ffc060", 7); },
  orbe(x) { backdrop(x, "#6a2a9a", "#12041e"); ball(x, C, C, 104, "#c88aff", "#5a1aa8"); x.save(); x.globalCompositeOperation = "lighter"; x.strokeStyle = "#e8c8ff"; x.shadowColor = "#b05aff"; x.shadowBlur = 24; x.lineWidth = 11; for (const a of [0.5, -0.6]) { x.beginPath(); x.ellipse(C, C, 162, 46, a, 0, 7); x.stroke(); } x.restore(); burst(x, C - 34, C - 40, 60, 8, "#ffffff", 5); },
  familiar(x) { backdrop(x, "#7a4aa8", "#14081e"); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) slash(x, C + q * 26, C + 40 + i * 14, 150 - i * 30, q > 0 ? -1.15 + i * 0.25 : Math.PI + 0.35 - i * 0.02, q > 0 ? -0.35 + i * 0.2 : Math.PI + 1.15 - i * 0.25, 40, "#e0b0ff"); ball(x, C, C + 16, 62, "#e8c0ff", "#9a4ae0"); for (const q of [-20, 20]) { x.beginPath(); x.ellipse(C + q, C + 8, 7, 13, 0, 0, 7); x.fillStyle = "#2a0a4a"; x.fill(); } burst(x, 300, 84, 40, 6, "#ffffff", 3); burst(x, 84, 306, 30, 6, "#ffffff", 4); },
  prisao(x) { backdrop(x, "#4a2a8a", "#0a0418"); glow(x, C, C + 60, 200, "#b06aff", 0.6); x.save(); x.shadowColor = "#b06aff"; x.shadowBlur = 22; x.strokeStyle = "#d8b0ff"; for (const y of [92, 300]) { x.lineWidth = 14; x.beginPath(); x.ellipse(C, y, 126, 38, 0, 0, 7); x.stroke(); } for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI, u = C - Math.cos(a) * 126, d = Math.sin(a) * 36; x.lineWidth = 12; x.beginPath(); x.moveTo(u, 92 + d); x.lineTo(u, 300 + d); x.stroke(); } x.restore(); ball(x, C, C + 6, 40, "#ffb0c8", "#a03a8a"); },
  concentracao(x) { backdrop(x, "#2a5aa8", "#060e24"); glow(x, C, C, 220, "#7ab8ff", 0.5); drop(x, C, C + 44, 92, "#d8f0ff", "#1a5ad8", "#06122e"); burst(x, C + 100, 96, 50, 7, "#ffffff", 3); },
  "ponto-fraco"(x) { backdrop(x, "#4a7a9a", "#08141e"); shard(x, C - 8, C + 10, 0.16, 168, 72); bolt(x, [[C - 60, 90], [C + 10, 168], [C - 30, 226], [C + 46, 318]], "#ffb04a", 9); x.save(); x.globalAlpha = 0.95; reticle(x, 112, "#ff9a3a", 9); x.restore(); },
  daikatana(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("katana", 1, 0.72, 1.2)); },
  maca(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("mace", 1, 0.72, 1.1)); },
  besta(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("crossbow", 1, 0.72, 0.9)); },
  machados(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("axes", 1, 0, 0.95)); },
  varinha(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("wand", 1, 0.5, 0.86)); },
  cajado(x) { backdrop(x, "#7a5a34", "#1a1008"); put(x, arm("staff", 1, 0.72, 1.2)); },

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
    x.drawImage(inked(turned(veste("feet-ferro"), -0.34, 1, -14, -34), 2), 0, 0);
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
    x.drawImage(inked(veste("chest-ferro"), 2), 0, 0);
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
    x.drawImage(inked(veste("chest-bronze"), 2), 0, 0);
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
// leva 3 e passivas de caminho: o selo da habilidade, ou o desenho da passiva (icones-dons.ts), em relevo sobre a cor dela. A Maestria mostra a arma do caminho
const escuro = (h: string, k: number) => mix(h, "#08040a", k);
LEVA_3.forEach((q, i) => (SPELL[q.id] = (x) => { backdrop(x, escuro(q.color, 0.5), escuro(q.color, 0.9)); glow(x, C, C, 235, q.color, 0.6); simb(x, "@" + q.id, C, C + 2, 322, mix(q.color, "#ffffff", 0.8), mix(q.color, "#a04a10", 0.16)); burst(x, 62 + ((i * 47) % 260), 66 + ((i * 31) % 60), 38, 7, "#ffffff", 4); }));
DONS.forEach((d) => (SPELL[d.id] = (x) => {
  backdrop(x, escuro(d.color, 0.56), escuro(d.color, 0.92)), glow(x, C, C, 230, d.color, 0.5);
  if (d.armas) { ringOf(x, C, C, 158, 9, d.color); put(x, model(geometryOf(`${d.armas[0]}-aco`)!, { pad: 1.16 })); burst(x, 306, 76, 54, 8, "#ffffff", 4); return; }
  const [c, y] = cv(256); y.translate(128, 128), y.scale(112, 112), (y.fillStyle = y.strokeStyle = "#fff"), (y.lineJoin = y.lineCap = "round"), (y.lineWidth = 0.05), DESENHO_DOM[d.id](y as never);
  simb(x, "", C, C + 2, 290, mix(d.color, "#ffffff", 0.78), mix(d.color, "#804010", 0.14), c);
}));

// ------------------------------------------------------------------ ponteiros do mouse (40 px)
function pointers() {
  const files: Record<string, string> = {}, S = 40;
  const file = (name: string, f: (x: Ctx) => void) => {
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
  file("seta", (x) => arrow(x, "#ffeeb8", "#b07a28"));
  file("nao", (x) => {
    arrow(x, "#c8c0b8", "#6a625a");
    x.strokeStyle = "#e03a26";
    x.lineWidth = 32;
    x.beginPath();
    x.arc(262, 262, 76, 0, 7);
    x.moveTo(210, 316);
    x.lineTo(314, 208);
    x.stroke();
  });
  file("ataque", (x) => x.drawImage(turned(blade("sword", 1), -Math.PI / 4, 1.5, 40, 40), 0, 0));
  file("saque", (x) => x.drawImage(model(geometryOf("mochila")!, { pad: 1.2 }), 0, 0));
  file("coleta", (x) => x.drawImage(model(geometryOf("ferr-mineracao-2")!, { pad: 1.1 }), 0, 0));
  file("conversa", (x) => {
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
  file("escada", (x) => {
    x.fillStyle = "#ffd76a";
    x.beginPath();
    for (const [px, py] of [[130, 30], [254, 30], [254, 190], [340, 190], [192, 354], [44, 190], [130, 190]]) x.lineTo(px, py);
    x.fill();
  });
  return files;
}

const icones = {
  // prova rápida: alguns ícones no tamanho do jogo e no dobro
  so: [] as string[],
  async build(g: string): Promise<{ files: Record<string, string>; index?: unknown }> {
    await loadSurfaces(), await carregaFx();
    const so = (l: string[]) => (icones.so.length ? l.filter((q) => icones.so.includes(q)) : l);
    if (g === "itens") {
      const ids = [...new Set(Object.keys(ITEM_TPL).map(iconOf)), "ouro", ...Object.keys(RECURSO), ...(Object.keys(FERRAMENTA) as OficioId[]).flatMap((of) => FERRAMENTA[of].map((_, i) => `ferr-${of}-${i + 1}`))];
      const a = atlas(so(ids).map((id) => {
        const im = id === "ouro" ? inked(objeto(id), 6) : ladrilho(ITEM_TPL[id]?.kind === "armor" ? objeto(id) : inked(objeto(id), 1.6), id), k = ITEM_TPL[id]?.engrave ?? (id.startsWith("bencao") ? "bencao" : id.startsWith("precisao") ? "acc" : null);
        if (k) rune(im.getContext("2d")!, k, ITEM_TPL[id]?.engrave ? RISCO[ENGRAVE[ITEM_TPL[id].engrave!]!.r] : undefined);
        if (id.endsWith("-medio")) dois(im.getContext("2d")!);
        if (id.endsWith("-alto")) dois(im.getContext("2d")!, 3);
        return [id, im];
      }), 104, 22);
      return { files: { "itens.webp": a.url }, index: a.index };
    }
    // a mesma peça no corte de outra classe: um arquivo por classe, que só quem joga com ela baixa
    if (g.startsWith("corte-")) {
      const cls = g.slice(6), suf = { paladino: "~p", clerigo: "~l", bardo: "~d", ladino: "~a" }[cls]!;
      const ids = Object.values(ITEM_TPL).filter((t) => t.kind === "armor" && (!t.classes || t.classes.includes(cls as "paladino")) && pecaDaClasse(CORTE_DE[suf], t.visual!) !== t.visual).map((t) => t.id);
      const a = atlas(so(ids).map((id) => [id, ladrilho(objeto(id, suf), id)]), 104, 16);
      return { files: { [`${g}.webp`]: a.url }, index: a.index };
    }
    if (g === "golpes") {
      const a = atlas(so(Object.keys(SPELL)).map((id) => {
        const [c, x] = cv(PX);
        SPELL[id](x);
        vignette(x);
        return [id, bisel(pincel(c, 3))];
      }), 112, 6);
      return { files: { "golpes.webp": a.url }, index: a.index };
    }
    if (g === "retratos") {
      const mood: Record<string, "happy" | "neutral"> = { berta: "happy", lia: "happy", pip: "happy", tobias: "happy", kaelen: "happy" };
      const a = atlas([
        ...NPCS.map((d): [string, HTMLCanvasElement] => [d.id, framed(person(d.app, d.eq, { mood: mood[d.id], size: 0.86, dy: 0.04 }), "#93a87a", "#2c3a2a")]),
        ...["lobo", "javali", "urso", "ratazana", "morcego", "aranha", "esqueleto"].map((id): [string, HTMLCanvasElement] => [id, beast(id)]),
      ], 144, 6);
      return { files: { "retratos.webp": a.url }, index: a.index };
    }
    if (g === "bichos") {
      // bestiário: comuns, raros e chefes, cada um com a sua cara. Vem em fatias, pra caber no tempo de cada chamada
      const ids = [...new Set(Object.values(MONSTERS).filter((t) => !FRAME[t.id] && (!t.body || t.rare)).map((t) => t.id))];
      const a = atlas(ids.map((id): [string, HTMLCanvasElement] => [id, wild(id)]), 104, 17);
      return { files: { "bichos.webp": a.url }, index: a.index };
    }
    if (g === "classes") {
      const a = atlas((Object.keys(CLASSES) as ClassId[]).map((c): [string, HTMLCanvasElement] => {
        const d = fighter(c, 45), eq: Equipment = {};
        for (const [s, it] of Object.entries(d.equip)) { const t = ITEM_TPL[it!.tpl]; if (t.visual && s !== "weapon" && s !== "offhand" && s !== "head") eq[s as "chest"] = t.visual; }
        const w = ITEM_TPL[d.equip.weapon!.tpl].weaponVisual!, m = MAIN_OF[w.type];
        return [c, framed(person(CLASS_APPEARANCE[m], vestir(m, eq), { mood: "happy", size: 0.8, dy: 0.05 }), "#a8a070", "#2c3320")];
      }), 104, 8);
      return { files: { "classes.webp": a.url }, index: a.index };
    }
    if (g === "montarias") {
      const a = atlas(MONTARIAS.map((m): [string, HTMLCanvasElement] => [m.id, monta(m.id)]), 368, 3);
      return { files: { "montarias.webp": a.url }, index: a.index };
    }
    if (g === "menu") {
      const pic = (id: string, o = {}) => inked(model(geometryOf(id)!, o), 7);
      const cross = () => {
        const w = blade("sword", 1), [c, x] = cv(PX);
        x.drawImage(inked(turned(w, 0.72, 1), 7), 0, 0);
        x.drawImage(inked(turned(w, -0.72, 1), 7), 0, 0);
        return c;
      };
      // duas ferramentas cruzadas
      const cruza = (a: string, b: string) => {
        const [c, x] = cv(PX);
        const g = (id: string) => geometryOf(id)!.rotateZ(0.78);
        x.drawImage(inked(turned(model(g(a), { pad: 1.12 }), 0.72, 1), 7), 0, 0);
        x.drawImage(inked(turned(model(g(b).rotateY(Math.PI), { pad: 1.12 }), -0.72, 1), 7), 0, 0);
        return c;
      };
      const a = atlas([
        ["personagem", pic("head-ferro")], ["mochila", pic("mochila")], ["missoes", pic("missoes")], ["mapa", pic("mapa")], ["batalha", cross()], ["opcoes", pic("opcoes")], ["conversa", pic("conversa")], ["montarias", monta("monta-baio", true)], ["social", pic("social")], ["oficios", cruza("ferr-mineracao-1", "ferr-lenhador-1")],
        ["for", pic("hands-ferro", { pad: 1 })], ["vit", pic("vit")], ["des", pic("feet-enferrujado")], ["int", pic("int")],
      ], 104, 6);
      return { files: { "menu.webp": a.url }, index: a.index };
    }
    return { files: pointers() };
  },
};
(window as unknown as { icones: typeof icones }).icones = icones;
