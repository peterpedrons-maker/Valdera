import * as THREE from "three";
import { BAR, Character, saveCharacter, type CharacterData } from "../sim/character";
import { CLASSES } from "../sim/data/classes";
import { ITEM_TPL, tpl } from "../sim/data/items";
import { MONSTERS, type MonsterTpl } from "../sim/data/monsters";
import { type Service, PEOPLE, QUESTS } from "../sim/data/people";
import { SKILL, TRAIN_NAME, skillMp, type PathId } from "../sim/data/skills";
import { MAP_HALF, SPAWN_ZONES, WALL_Z, areaAt, deepWater } from "../sim/data/vale";
import { FLOORS, PORTALS, PROVA, PROVA_AT, caveBlocked, floorAt, inCave, solidify } from "../sim/data/caves";
import { Rng } from "../sim/rng";
import { terrainH } from "../sim/terrain";
import { flood } from "../sim/collision";
import { GCD, TileWorld, cheb, type Corpse, type Ev, type Mob } from "../sim/tiles";
import type { ClassId, EquipSlot, ItemInstance } from "../sim/types";
import { Ambient } from "./ambient";
import { sfx, unlockAudio } from "./audio";
import { caveScene, forgetCaves, type CaveScene } from "./cave";
import { CreatureView, isCreature, prebuild } from "./creature";
import { GolpesFx } from "./golpes-fx";
import { PersonView, isPessoa } from "./pessoas";
import { Ground, ILLS, ills } from "./perigo";
import { fighter } from "../sim/prova";
import { colorOf } from "../sim/bicho";
import { Critters } from "./critters";
import { CLASS_APPEARANCE, type Equipment } from "./gear";
import { vestir } from "./gear-classe";
import { HERO_SCALE, Hero } from "./hero";
import { MAIN_OF, WEAPON_INFO } from "./rig";
import { Shots } from "./shots";
import { GRADE_COLOR } from "@/sim/stats";
import { chisel, dissolve, engrave, refine, type CraftResult } from "@/sim/craft";
import { deposit, loadVault, moveGold, saveVault, withdraw } from "@/sim/vault";
import { LOOK, setSmoothLook } from "./materials";
import { MonsterView } from "./monster";
import { Npcs } from "./npcs";
import { Overlay, type NumKind } from "./overlay";
import { PixelRenderer } from "./render";
import { solidTiles } from "./solid";
import { headAt } from "./stance";
import { Doll } from "./doll";
import seta from "@/assets/ui/cursor-seta.png";
import nao from "@/assets/ui/cursor-nao.png";
import ataque from "@/assets/ui/cursor-ataque.png";
import saque from "@/assets/ui/cursor-saque.png";
import conversa from "@/assets/ui/cursor-conversa.png";
import escada from "@/assets/ui/cursor-escada.png";
import { VFX } from "./vfx";
import { buildWorld, type WorldBuild } from "./world";

const PITCH = THREE.MathUtils.degToRad(57);
const FOV = 9; // teleobjetiva de longe: quase sem perspectiva, como um mapa de quadrados
const SUN_OFFSET = new THREE.Vector3(15, 17, 9);
const CAVE_SUN = new THREE.Vector3(7, 20, 9); // na caverna é só um claro fraco de cima, pra dar volume
const TEMPLE: [number, number] = [1, 146];
// ponteiro do mouse: diz o que o clique vai fazer
const CURSOR = { walk: `url(${seta}) 3 3, default`, no: `url(${nao}) 3 3, not-allowed`, mob: `url(${ataque}) 4 4, crosshair`, corpse: `url(${saque}) 20 20, pointer`, npc: `url(${conversa}) 6 34, pointer`, stairs: `url(${escada}) 20 34, pointer` };
const DAY = 14 * 60; // segundos de um dia inteiro

export interface LogLine {
  id: number;
  time: string;
  text: string;
  color: string;
  ch: "local" | "combate";
}
export interface Hud {
  name: string;
  cls: string;
  level: number;
  xp: number;
  xpNeed: number;
  hp: number;
  hpMax: number;
  mp: number;
  mpMax: number;
  gold: number;
  points: number;
  x: number;
  z: number;
  facing: number;
  area: string;
  clock: string;
  night: number;
  combat: boolean;
  follow: boolean;
  dead: { by: string; loss: number } | null;
  sp: number; // pontos de habilidade livres
  choose: boolean; // já pode escolher o caminho?
  bar: ({ ref: string; kind: "s" | "i"; id: string; name: string; mp: number; cd: number; max: number; n: number } | null)[];
  cast: { id: string; name: string; k: number } | null; // parado usando algo
  buffs: { id: string; name: string; left: number; max: number }[];
  ills: { id: string; left: number; n: number }[]; // o que os monstros deixaram em você
  battle: { id: number; kind: string; name: string; level: number; frac: number; target: boolean; d: number }[];
  dots: { x: number; z: number; k: "mob" | "angry" | "npc" | "offer" | "ready" }[];
  target: { id: number; kind: string; name: string; level: number; hp: number; hpMax: number; boss: boolean; rare: boolean; how: string } | null;
  toasts: { id: number; icon: string; sheet: "itens" | "golpes"; text: string; color: string; t: number }[];
  corpse: { id: number; name: string; gold: number; items: ItemInstance[] } | null;
  talk: Talk | null;
  quests: { id: string; title: string; name: string; n: number; need: number; ready: boolean; done: boolean; giver: string; giverId: string }[];
  log: LogLine[];
  banner: { text: string; sub: string; k: number } | null;
  warn: string;
  version: number;
  fade: number;
}
export interface Talk {
  id: string;
  name: string;
  role: string;
  text: string;
  sells: string[];
  buys: boolean;
  service: Service | null;
  quest: "offer" | "wait" | "ready" | null;
}

const viewOf = (m: Mob, scene: THREE.Scene) => {
  const id = m.sim.tpl.body ?? m.sim.tpl.id;
  return isPessoa(id) ? new PersonView(m.sim, scene) : isCreature(id) ? new CreatureView(m.sim, scene) : new MonsterView(m.sim, scene);
};
const faceOf = (t: MonsterTpl) => (t.body?.startsWith("eco-") ? "eco-imperio" : t.rare ? t.id : t.body ?? t.id);
// embaixo da barra de vida cabe pouco: "Golem de Ferro", mas "Lobo"
const shortName = (n: string) => (n.length <= 14 ? n : n.split(" ").slice(0, 2).join(" ").replace(/ (de|do|da|dos|em|sem|que|a)$/, ""));

export class Game {
  ch: Character;
  world: TileWorld;
  doll = new Doll(); // o personagem fora do mundo: retrato e janela de equipamento
  portrait = "";
  minimap: HTMLCanvasElement;
  private pr: PixelRenderer;
  private canvas: HTMLCanvasElement;
  private overlay: Overlay;
  private scene = new THREE.Scene();
  private outdoor = new THREE.Group(); // tudo do vale: some de uma vez quando se entra numa caverna
  private cave: CaveScene | null = null;
  private sealed = new Set<number>(); // andares cuja colisão já foi conferida com o desenho
  private fade = 0; // tela preta que abre depois de trocar de andar
  private marks: { m: THREE.Mesh; t: number; dur: number; id: number }[] = [];
  private camera = new THREE.PerspectiveCamera(FOV, 1, 20, 200);
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private land: WorldBuild;
  private vfx: VFX;
  private ambient: Ambient;
  private critters: Critters;
  private npcs: Npcs;
  private hero: Hero;
  private shots!: Shots;
  private ground!: Ground;
  private golpes!: GolpesFx;
  private shake = 0; // tremor da câmera nas pancadas de chefe
  private pos = new THREE.Vector3();
  private views = new Map<number, MonsterView | CreatureView | PersonView>();
  private camAt = new THREE.Vector3();
  private rows = 11.4; // altura da vista em metros (roda do mouse muda)
  private rowsT = 11.4;
  private hover: THREE.Mesh;
  private aimSq: THREE.Mesh;
  private goalSq: THREE.Mesh;
  private keys = new Set<string>();
  private ptr: { x: number; y: number; down: boolean; t: number; moved: boolean } | null = null;
  private log: LogLine[] = [];
  private logId = 1;
  private cursor = "";
  private warnText = "";
  private warnT = 0;
  private banner = { text: "", sub: "", t: 99 };
  private area = "";
  private areaKey = "";
  private dead: { by: string; loss: number } | null = null;
  private corpse: Corpse | null = null;
  private talk: Talk | null = null;
  private bubble: { text: string; t: number } | null = null;
  private clock = 9.2 / 24; // começa de manhã
  private time = 0;
  private last = 0;
  private raf = 0;
  private toasts: Hud["toasts"] = [];
  private toastId = 1;
  private saveT = 0;
  private version = 0;
  private cssW = 1;
  private cssH = 1;
  private ro: ResizeObserver;
  private off: (() => void)[] = [];
  private quality = 0;
  private slowAcc = 0;

  constructor(private container: HTMLElement, data: CharacterData) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "game-canvas";
    container.appendChild(this.canvas);
    this.pr = new PixelRenderer(this.canvas);
    this.overlay = new Overlay(container);
    this.ch = new Character(data);
    data.quests ??= {};
    setSmoothLook(true);
    this.pr.smooth = true;
    this.pr.grade = 1;
    this.pr.artPx = 1100;
    this.scene.background = new THREE.Color("#31402a");
    this.scene.fog = new THREE.Fog("#31402a", 1e5, 2e5);
    this.hemi = new THREE.HemisphereLight("#dfe8ff", "#8a7a58", 1.75);
    this.sun = new THREE.DirectionalLight("#fff0d2", 2.25);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -17;
    sc.right = sc.top = 17;
    sc.near = 1;
    sc.far = 60;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.scene.add(this.outdoor);
    this.land = buildWorld(this.outdoor);
    this.minimap = this.land.minimap;
    this.vfx = new VFX(this.scene);
    this.ambient = new Ambient(this.outdoor, this.land.mist, this.land.smokes);
    this.critters = new Critters(this.outdoor, (x, z, r) => this.land.grid.free(x, z, r));
    this.npcs = new Npcs(this.outdoor, this.overlay, (id) => this.questMark(id));
    this.hero = new Hero(this.scene);

    // mapa de quadrados: livre se um corpo cabe no centro do quadrado e dá pra chegar lá a pé
    const S = MAP_HALF * 2 + 1;
    const open = flood((i, j) => {
      const x = i - MAP_HALF, z = j - MAP_HALF;
      return i >= 3 && j >= 3 && i < S - 3 && j < S - 3 && z <= WALL_Z - 2 && this.land.grid.free(x, z, 0.27) && !deepWater(x, z);
    }, S, TEMPLE[0] + MAP_HALF, TEMPLE[1] + MAP_HALF);
    const blocked = (x: number, z: number) => {
      if (inCave(x)) return caveBlocked(x, z);
      const i = x + MAP_HALF, j = z + MAP_HALF;
      return i < 0 || j < 0 || i >= S || j >= S || !open[j * S + i];
    };
    const stairs = new Map(PORTALS.map((p) => [`${p.x},${p.z}`, p]));
    const portal = (x: number, z: number) => stairs.get(`${x},${z}`) ?? null;
    this.world = new TileWorld(this.ch, { blocked, portal }, new Rng(Date.now() >>> 0), data.prova ? [] : [...SPAWN_ZONES, ...FLOORS.flatMap((f) => f.zones)], TEMPLE, this.pos, () => new THREE.Vector3(), (x, z) => this.npcs.occupies(x, z));
    this.shots = new Shots(this.scene, this.vfx, this.world, this.pos);
    this.golpes = new GolpesFx(this.scene, this.vfx);
    this.ground = new Ground(this.scene, this.vfx, this.world);
    if (data.prova) this.world.moveTo(...PROVA_AT), this.setFloor(PROVA);
    this.camAt.copy(this.pos);
    this.applyLook();

    const square = (color: string, w: number, op: number) => {
      const s = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, 0.5), new THREE.Vector2(-0.5, 0.5)]);
      const i = 0.5 - w;
      s.holes.push(new THREE.Path([new THREE.Vector2(-i, -i), new THREE.Vector2(-i, i), new THREE.Vector2(i, i), new THREE.Vector2(i, -i)]));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.13;
      m.visible = false;
      m.renderOrder = 3;
      this.scene.add(m);
      return m;
    };
    this.hover = square("#ffffff", 0.04, 0.55);
    this.aimSq = square("#ff2a1a", 0.075, 1);
    this.goalSq = square("#ffe28a", 0.05, 0.8);
    this.listen();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    if (data.prova) this.say("Campo de Prova: escolha um monstro na janela e solte. Nada daqui vai pro seu personagem.", "#ffd47f");
    else this.say(`Bem-vindo a Tresvias, ${data.name}. Fale com o Guarda Henrique, no portão, pra pegar trabalho.`, "#ffd47f");
    if (import.meta.env.DEV) (window as unknown as { __game: Game }).__game = this;
  }

  // ------------------------------------------------------------------ entrada
  private listen() {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k as string, f as EventListener, o);
      this.off.push(() => t.removeEventListener(k as string, f as EventListener));
    };
    on(window, "keydown", (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      unlockAudio();
      if (e.code.startsWith("Arrow") || e.code === "Space" || e.code === "Tab") e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      const n = /^Digit(\d)$/.exec(e.code);
      if (n && !e.ctrlKey && !e.metaKey && !e.altKey) this.hotkey(((+n[1] + 9) % 10) + (e.shiftKey ? BAR : 0));
      if (e.code === "Space" || e.code === "Tab") this.world.nextTarget();
      if (e.code === "KeyF") this.world.follow = !this.world.follow;
      if (e.code === "KeyG" || e.code === "KeyZ") this.world.takeNear();
    });
    on(window, "keyup", (e: KeyboardEvent) => this.keys.delete(e.code));
    on(window, "blur", () => this.keys.clear());
    const at = (e: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    on(this.canvas, "pointerdown", (e: PointerEvent) => {
      unlockAudio();
      const [x, y] = at(e);
      this.ptr = { x, y, down: true, t: 0, moved: false };
      (document.activeElement as HTMLElement)?.blur?.();
      this.click(x, y);
    });
    on(this.canvas, "pointermove", (e: PointerEvent) => {
      const [x, y] = at(e);
      if (this.ptr) (this.ptr.x = x), (this.ptr.y = y);
      else this.ptr = { x, y, down: false, t: 0, moved: false };
      if (e.pointerType === "touch" && !this.ptr.down) this.ptr = null;
    });
    on(window, "pointerup", (e: PointerEvent) => {
      if (this.ptr) this.ptr.down = false;
      if (e.pointerType === "touch") this.ptr = null;
    });
    on(this.canvas, "pointerleave", () => (this.ptr = this.ptr?.down ? this.ptr : null));
    on(this.canvas, "contextmenu", (e: Event) => e.preventDefault());
    on(this.canvas, "wheel", (e: WheelEvent) => {
      e.preventDefault();
      this.zoom(Math.sign(e.deltaY));
    }, { passive: false });
  }
  zoom(d: number) {
    this.rowsT = THREE.MathUtils.clamp(this.rowsT * (1 + d * 0.1), 7.5, 17);
  }
  escape() {
    this.world.stop();
    this.world.target = null;
    this.corpse = null;
    this.talk = null;
  }
  dropTarget() {
    this.world.target = null;
  }
  hotkey(i: number) {
    const ref = this.ch.d.bar[i];
    if (ref) ref[0] === "s" ? this.world.cast(ref.slice(2)) : this.world.potion(ref.slice(2));
  }
  setBar(i: number, ref: string | null) {
    this.ch.setBar(i, ref);
    this.version++;
  }
  swapBar(a: number, b: number) {
    this.ch.swapBar(a, b);
    this.version++;
  }
  raise(id: string) {
    const why = this.ch.canRaise(id);
    if (why) return this.warn(why);
    this.ch.raise(id);
    sfx.charge();
    this.version++;
  }
  choosePath(p: PathId) {
    if (!this.ch.choosePath(p)) return;
    this.show(p === "lamina" ? "Caminho da Lâmina" : "Caminho da Fortaleza", "Sua escolha está feita");
    this.vfx.pillar(this.pos.clone(), p === "lamina" ? "#8fd0ff" : "#ffc070", 1.2, 0.9);
    sfx.respawn();
    this.save();
  }

  // o que está embaixo do cursor: bicho, morador ou corpo (pelo corpo na tela) — senão, o quadrado
  private v = new THREE.Vector3();
  private toScreen(x: number, y: number, z: number): [number, number] {
    this.v.set(x, y + terrainH(x, z), z).project(this.camera);
    return [(this.v.x * 0.5 + 0.5) * this.cssW, (0.5 - this.v.y * 0.5) * this.cssH];
  }
  private pick(px: number, py: number) {
    const unit = this.cssH / this.rows;
    let best: { kind: "mob" | "npc" | "corpse"; id: number | string } | null = null, bd = 1;
    const test = (x: number, z: number, h: number, w: number, kind: "mob" | "npc" | "corpse", id: number | string, bias = 0) => {
      const [sx, sy] = this.toScreen(x, h * 0.45, z);
      const d = Math.hypot((px - sx) / (w * unit), (py - sy) / (h * 0.5 * unit)) + bias;
      if (d < bd) (bd = d), (best = { kind, id });
    };
    const me = this.world.me;
    for (const m of this.world.mobs) if (cheb(m.x, m.z, me.x, me.z) < 16 && !m.sim.hide && m.sim.state !== "dead") test(m.pos.x, m.pos.z, 1.3, 0.62, "mob", m.id);
    for (const n of this.npcs.spots()) if (Math.abs(n.x - me.x) < 16 && Math.abs(n.z - me.z) < 14) test(n.x, n.z, 1.9, 0.45, "npc", n.id);
    for (const c of this.world.corpses) if (c.gold || c.items.length) test(c.x, c.z, 0.7, 0.6, "corpse", c.id, 0.25);
    const dir = this.v.set((px / this.cssW) * 2 - 1, 1 - (py / this.cssH) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const k = (terrainH(this.pos.x, this.pos.z) - this.camera.position.y) / dir.y;
    const tile: [number, number] = [Math.round(this.camera.position.x + dir.x * k), Math.round(this.camera.position.z + dir.z * k)];
    return { hit: best as { kind: "mob" | "npc" | "corpse"; id: number | string } | null, tile };
  }
  private click(px: number, py: number) {
    if (this.world.me.dead) return;
    const { hit, tile } = this.pick(px, py), w = this.world;
    if (hit?.kind === "mob") return w.attack(w.mobs.find((m) => m.id === hit.id) ?? null);
    if (hit?.kind === "corpse") return w.openCorpse(w.corpses.find((c) => c.id === hit.id)!);
    if (hit?.kind === "npc") return this.approach(hit.id as string);
    this.talk = null;
    w.walkTo(...tile);
  }
  approach(id: string) {
    const n = this.npcs.spots().find((q) => q.id === id);
    if (n) this.world.walkTo(Math.round(n.x), Math.round(n.z), 2, () => this.world.events.push({ k: "npc", id }));
    if (n && !this.world.me.path.length) this.world.events.push({ k: "npc", id });
  }

  // ------------------------------------------------------------------ mochila, loja, conversa
  applyLook() {
    const d = this.ch.d, cls = CLASSES[d.cls], eq: Equipment = {};
    for (const [slot, it] of Object.entries(d.equip) as [EquipSlot, ItemInstance][]) {
      const t = tpl(it.tpl);
      if (t.visual && slot !== "weapon" && slot !== "offhand") eq[slot as "head"] = t.visual;
    }
    const w = (d.equip.weapon && tpl(d.equip.weapon.tpl).weaponVisual) ?? { type: cls.weapon, variant: 0 };
    const look = vestir(MAIN_OF[w.type], eq);
    const shield = d.equip.offhand ? tpl(d.equip.offhand.tpl).shieldVisual ?? null : null;
    this.hero.setOutfit(w.type, CLASS_APPEARANCE[MAIN_OF[w.type]], look, w.variant, shield, 1, !this.hero.ready);
    // retrato e janela de equipamento só trocam quando a malha nova chega
    this.doll.hero.setOutfit(w.type, CLASS_APPEARANCE[MAIN_OF[w.type]], look, w.variant, shield, 1, !this.doll.hero.ready, () => {
      this.portrait = this.doll.portrait();
      this.version++;
    });
    this.version++;
  }
  use(uid: string, to?: EquipSlot) {
    const e = this.ch.d.inv.find((q) => q.item.uid === uid);
    if (!e) return;
    const t = tpl(e.item.tpl);
    if (this.talk?.service === "armazem") return this.deposit(uid);
    if (this.talk?.buys && !to) return this.sell(uid);
    if (t.kind === "potion") this.world.potion(t.id);
    else if (t.slot) {
      const r = this.ch.equip(uid, to);
      if (r.ok) this.applyLook(), sfx.swing(0.6);
      else if (r.reason) this.warn(r.reason);
    }
    this.version++;
  }
  unequip(slot: EquipSlot) {
    const r = this.ch.unequip(slot);
    if (r.ok) this.applyLook();
    else if (r.reason) this.warn(r.reason);
  }
  moveItem(uid: string, x: number, y: number) {
    this.ch.moveItem(uid, x, y);
    this.version++;
  }
  allocate(p: "vit" | "int" | "for" | "des") {
    this.ch.allocate(p);
    this.version++;
  }
  buyPrice = (id: string) => Math.ceil(ITEM_TPL[id].price * (ITEM_TPL[id].kind === "potion" ? 2 : 4));
  sellPrice = (it: ItemInstance) => Math.max(1, Math.round(tpl(it.tpl).price * ({ comum: 1, encantado: 1.6, raro: 2.6, heroico: 4.5, lendario: 9 }[it.grade ?? "comum"])));
  buy(id: string, n = 1) {
    const cost = this.buyPrice(id) * n;
    if (this.ch.d.gold < cost) return this.warn("Ouro insuficiente.");
    const eq = ITEM_TPL[id].slot && ITEM_TPL[id].kind !== "acc" ? { grade: "comum" as const, mods: [], sockets: 0, refine: 0 } : {};
    const left = this.ch.pickUp({ uid: this.ch.uid(), tpl: id, qty: n, ...eq });
    this.ch.d.gold -= this.buyPrice(id) * (n - left);
    this.version++;
  }
  sell(uid: string) {
    const it = this.ch.dropItem(uid);
    if (!it) return;
    this.ch.d.gold += this.sellPrice(it) * it.qty;
    this.say(`Vendeu ${tpl(it.tpl).name}${it.qty > 1 ? ` ×${it.qty}` : ""} por ${this.sellPrice(it) * it.qty} de ouro.`, "#ffd84a");
    this.version++;
  }
  discard(uid: string) {
    const it = this.ch.dropItem(uid);
    if (it) this.say(`Jogou fora: ${tpl(it.tpl).name}.`, "#b8a88a");
    this.version++;
  }
  take(uid: string | "gold" | "all") {
    if (this.corpse) this.world.take(this.corpse, uid);
    this.version++;
  }
  closeCorpse() {
    this.corpse = null;
  }
  private questState(id: string): Talk["quest"] {
    const q = PEOPLE[id]?.quest, s = q && this.ch.d.quests![q.id];
    if (!q || s?.done) return null;
    return !s ? "offer" : s.n >= q.n ? "ready" : "wait";
  }
  private questMark(id: string) {
    const s = this.questState(id);
    return s === "offer" ? "!" : s === "ready" ? "?" : "";
  }
  private open(id: string) {
    const p = PEOPLE[id], n = this.npcs.spots().find((q) => q.id === id);
    if (!p || !n) return;
    const q = this.questState(id);
    this.talk = { id, name: n.name, role: n.role, text: q === "wait" ? p.quest!.wait : q === "ready" ? p.quest!.thanks : p.hello, sells: p.sells ?? [], buys: !!p.buys, service: p.service ?? null, quest: q };
    this.say(`${n.name}: ${this.talk.text}`, "#8fd8ff", "local");
    this.npcs.lookAt(id, this.pos);
  }
  questAnswer() {
    const t = this.talk, q = t && PEOPLE[t.id].quest;
    if (!t || !q) return;
    if (t.quest === "offer") {
      if (t.text !== q.ask) return void (t.text = q.ask);
      this.ch.d.quests![q.id] = { n: 0, done: false };
      this.say(`Missão aceita: ${q.title} (0/${q.n}).`, "#ffd84a");
      sfx.charge();
      this.talk = null;
    } else if (t.quest === "ready") {
      this.ch.d.quests![q.id].done = true;
      this.ch.gainXp(q.xp);
      this.ch.addGold(q.gold);
      if (q.item) this.ch.pickUp({ uid: this.ch.uid(), tpl: q.item[0], qty: q.item[1], ...(ITEM_TPL[q.item[0]].slot && ITEM_TPL[q.item[0]].kind !== "acc" ? { grade: "encantado" as const, mods: [], sockets: 1, refine: 0 } : {}) });
      this.show("Missão concluída", q.title);
      sfx.respawn();
      this.talk = null;
    }
  }
  // ------------------------------------------------------------------ ferreiro, gravador e armazém
  vault = loadVault();
  private rng = new Rng((Date.now() ^ 0x5bd1e995) >>> 0);
  private made(r: CraftResult, color: string): CraftResult {
    if (r.ok) {
      this.applyLook();
      this.say(r.text, r.done ? "#8fe08f" : "#ff9a7a");
      r.done ? sfx.forge() : sfx.crack();
      if (r.done) this.vfx.ring(this.pos, 1.6, 0.5, color, 0.3), this.hero.glow(color);
      this.save();
    }
    this.version++;
    return r;
  }
  refine(uid: string, bless: boolean, precise: boolean) {
    const r = this.made(refine(this.ch, uid, { bless, precise }, this.rng), "#ffb84a"), it = this.ch.find(uid);
    if (r.ok && r.done && (it?.refine ?? 0) >= 7) this.show(`+${it!.refine}`, tpl(it!.tpl).name);
    return r;
  }
  engrave = (uid: string, i: number, scroll: string, ess: number, pure: boolean) => this.made(engrave(this.ch, uid, i, scroll, ess, pure, this.rng), "#9ab8ff");
  chisel = (uid: string) => this.made(chisel(this.ch, uid), "#ffe07a");
  dissolve = (uid: string, i: number) => this.made(dissolve(this.ch, uid, i), "#c8ffb0");
  private vaulted(err: string | null) {
    if (err) this.warn(err);
    else sfx.close();
    saveVault(this.vault);
    this.save();
    this.version++;
  }
  deposit = (uid: string) => this.vaulted(deposit(this.vault, this.ch, uid));
  withdraw = (uid: string) => this.vaulted(withdraw(this.vault, this.ch, uid));
  moveGold(n: number) {
    moveGold(this.vault, this.ch, n);
    this.vaulted(null);
  }
  sortBag() {
    this.ch.sortBag();
    this.version++;
  }
  closeTalk() {
    this.talk = null;
  }
  speak(text: string) {
    text = text.trim();
    if (!text) return;
    this.bubble = { text, t: 4.5 };
    this.say(`${this.ch.d.name}: ${text}`, "#ffe04a", "local");
    // "oi" perto de alguém abre a conversa, como nos antigos
    if (/^(oi|ol[aá]|hi|bom dia|boa tarde|boa noite)\b/i.test(text)) {
      const n = this.npcs.spots().map((q) => ({ q, d: Math.hypot(q.x - this.pos.x, q.z - this.pos.z) })).filter((q) => q.d < 4.5).sort((a, b) => a.d - b.d)[0];
      if (n) this.open(n.q.id);
    }
  }
  respawn() {
    this.dead = null;
    this.world.respawn(...(this.prova ? PROVA_AT : TEMPLE));
    if (this.cave && !this.prova) this.setFloor(-1), (this.fade = 1);
    this.camAt.copy(this.pos);
    this.hero.revive();
    sfx.respawn();
    this.save();
  }

  // ------------------------------------------------------------------ mensagens
  say(text: string, color = "#ffffff", ch: LogLine["ch"] = "combate") {
    const h = this.clock * 24, time = `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
    this.log.push({ id: this.logId++, time, text, color, ch });
    if (this.log.length > 120) this.log.shift();
  }
  private warn(t: string) {
    this.warnText = t;
    this.warnT = 2.2;
  }
  private toast(icon: string, text: string, color = "#f2e6c8", sheet: "itens" | "golpes" = "itens") {
    this.toasts.push({ id: this.toastId++, icon, sheet, text, color, t: 0 });
    if (this.toasts.length > 6) this.toasts.shift();
  }
  private show(text: string, sub = "") {
    this.banner = { text, sub, t: 0 };
  }

  // ------------------------------------------------------------------ eventos da regra → efeitos
  private head = (p: THREE.Vector3, y: number) => new THREE.Vector3(p.x, y, p.z);
  private onEvent(e: Ev) {
    const W = this.world, me = this.pos;
    if (e.k === "dmg") {
      const mine = e.who === "me", m = mine ? null : W.mobs.find((q) => q.id === e.who) ?? W.corpses.find((c) => c.mob.id === e.who)?.mob;
      const p = mine ? me : (m?.pos as THREE.Vector3 | undefined);
      if (!p) return;
      const kind: NumKind = e.miss ? "miss" : mine ? (e.blocked || e.parry ? "block" : "player") : e.crit ? "crit" : "normal";
      this.overlay.damage(this.head(p, mine ? 1.7 : 1.1), e.miss ? "errou" : e.parry ? `aparou ${e.n}` : e.n, kind);
      if (e.miss) return sfx.swing(0.8);
      this.vfx.hitBurst(this.head(p, 0.8), new THREE.Vector3(0, 0.4, 0), e.crit, mine ? "#ff5a4a" : "#ff8a6a");
      sfx.hit(e.crit);
      if (mine) this.hero.hurt();
      else this.views.get(e.who as number)?.flash();
      const nm = m?.sim.tpl.name ?? "";
      if (!mine) this.say(`Você causou ${e.n} de dano em ${nm}${e.crit ? " (crítico!)" : ""}.`, "#d8d2c4");
    } else if (e.k === "swing") {
      this.hero.swing();
      sfx.heavySwing();
    } else if (e.k === "spell") this.castFx(e.id, e.tiles);
    else if (e.k === "heal") {
      if (e.n > 0) this.overlay.damage(this.head(me, 1.9), "+" + e.n, "heal");
      if (e.small) return; // a cada bloqueio: só o número
      this.hero.glow("#2aff6a");
      for (let i = 0; i < 14; i++) this.vfx.spark({ pos: me.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.1 + Math.random(), (Math.random() - 0.5) * 0.9)), vel: new THREE.Vector3(0, 1.4 + Math.random(), 0), color: "#e0ffe8", color2: "#3adf6a", life: 0.7, size: 3, drag: 1 });
      sfx.respawn();
    } else if (e.k === "bite") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) this.vfx.ring(m.pos as THREE.Vector3, 0.7, 0.18, "#ffffff", 0.3);
    } else if (e.k === "kill") {
      this.overlay.damage(this.head(me, 2.3), `+${e.xp} XP`, "xp");
      const c = e.corpse, l = [...(c.gold ? [`${c.gold} de ouro`] : []), ...c.items.map((i) => tpl(i.tpl).name + (i.qty > 1 ? ` ×${i.qty}` : ""))];
      this.say(`Saque de ${c.name}: ${l.length ? l.join(", ") : "nada"}.`, "#5ae85a");
      this.vfx.dustBurst(e.mob.pos as THREE.Vector3, 14, 2.6);
      const rare = c.items.find((i) => i.grade === "lendario") ?? c.items.find((i) => /^(cinzel|essencia-pura|gravacao-crit)/.test(i.tpl) || (tpl(i.tpl).ver ?? 0) >= 2) ?? c.items.find((i) => i.grade === "heroico");
      if (rare) {
        const col = rare.grade ? GRADE_COLOR[rare.grade] : "#ffd84a";
        this.vfx.pillar(new THREE.Vector3(c.x, 0, c.z), col, 2.6, 0.32, 0.8);
        this.say(`Um achado: ${tpl(rare.tpl).name}!`, col);
        this.toast(tpl(rare.tpl).icon ?? rare.tpl, tpl(rare.tpl).name, col);
        sfx.rare();
      }
      sfx.ko();
      for (const q of QUESTS) {
        const s = this.ch.d.quests![q.id];
        if (!s || s.done || q.monster !== e.mob.sim.tpl.id || s.n >= q.n) continue;
        s.n++;
        this.say(`${q.title}: ${s.n}/${q.n}`, "#ffd84a");
        if (s.n === q.n) this.show("Objetivo cumprido", `Volte e conte a novidade: ${q.title}`);
      }
    } else if (e.k === "train") {
      this.version++;
      this.say(`${TRAIN_NAME[e.id]}: treino ${e.lv}.`, "#9fe0ff");
      if (e.lv % 5 === 0) this.toast(e.id, `${TRAIN_NAME[e.id]} ${e.lv}`, "#9fe0ff", "golpes");
    } else if (e.k === "log") this.say(e.text, e.color);
    else if (e.k === "home") {
      if (this.prova) return void W.moveTo(...PROVA_AT);
      W.moveTo(...TEMPLE);
      if (this.cave) this.setFloor(-1);
      this.fade = 1;
      this.camAt.copy(this.pos);
      this.vfx.pillar(this.pos.clone(), "#c8b0ff", 1, 0.9);
      sfx.respawn();
    } else if (e.k === "floor") this.changeFloor(e.floor, e.dir);
    else if (e.k === "mark") {
      // golpe forte a caminho: quadrados vermelhos que enchem até a pancada
      for (const [x, z] of e.tiles) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff3a1a", transparent: true, opacity: 0.2, depthWrite: false }));
        m.position.set(x, 0.1, z);
        m.renderOrder = 3;
        this.scene.add(m);
        this.marks.push({ m, t: 0, dur: e.t, id: e.id });
      }
      if (e.move?.v) this.golpes.warn(e.move, e.tiles, e.t);
      const by = e.name && (W.mobs.find((q) => q.id === e.id) ?? W.corpses.find((c) => c.mob.id === e.id)?.mob);
      if (by) this.overlay.damage(this.above(by), e.name!, "cry");
      sfx.charge();
    } else if (e.k === "unmark") {
      for (const q of this.marks) if (q.id === e.id) q.t = q.dur;
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) this.overlay.damage(this.head(m.pos as THREE.Vector3, 1.5), "interrompido", "block");
    } else if (e.k === "special") this.specialFx(e);
    else if (e.k === "golpe") this.moveFx(e);
    else if (e.k === "mshot") this.shots.foe(e);
    else if (e.k === "burn") {
      this.overlay.damage(this.head(me, 1.5), e.n, "player");
      this.hero.glow("#ff5a3a");
    } else if (e.k === "status") {
      const q = ILLS[e.id];
      if (q) this.overlay.damage(this.head(me, 2.1), q.name, e.id === "resistiu" ? "block" : "ill");
      if (q?.text) this.warn(`${q.name}: ${q.text}`);
      if (e.id === "roubo") sfx.coin(), this.version++;
    } else if (e.k === "mend" || e.k === "cry") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (!m) return;
      const p = m.pos as THREE.Vector3;
      if (e.k === "cry") return void this.overlay.damage(this.above(m), e.text, "cry");
      if (e.n > 0) this.overlay.damage(this.head(p, 1.5), "+" + e.n, "heal");
      for (let i = 0; i < 6; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.7, 0.3, p.z + (Math.random() - 0.5) * 0.6), vel: new THREE.Vector3(0, 1.3, 0), color: "#e0ffe8", color2: "#3adf6a", life: 0.6, size: 3, drag: 1 });
    } else if (e.k === "boss" || e.k === "phase") {
      const m = W.mobs.find((q) => q.id === e.id), t = m?.sim.tpl;
      if (!m || !t) return;
      const p = m.pos as THREE.Vector3;
      if (e.k === "boss") {
        this.golpes.warm(t.moves ?? []);
        if (t.title) this.show(t.name, t.title);
        return sfx.charge();
      }
      this.warn(`${t.name}: “${t.phases![e.n - 1].say}”`);
      this.say(`${t.name}: ${t.phases![e.n - 1].say}`, "#ffb060");
      this.vfx.pillar(p.clone(), "#ff8a5a", 0.9, 1.1);
      for (let i = 0; i < 3; i++) setTimeout(() => this.vfx.ring(p, 3 + i * 1.4, 0.55, "#ffb08a", 0.5), i * 120);
      this.vfx.dustBurst(p, 34, 5);
      this.shake = 0.7;
      sfx.slam();
    } else if (e.k === "morph") {
      const m = W.mobs.find((q) => q.id === e.id);
      this.dropView(e.id);
      if (m) this.vfx.pillar((m.pos as THREE.Vector3).clone(), "#a8ff8a", 0.8, 0.8), this.vfx.dustBurst(m.pos as THREE.Vector3, 26, 3);
      sfx.slam();
    }
    else if (e.k === "shot") this.shots.shot(e);
    else if (e.k === "burst") this.burstFx(e.id, new THREE.Vector3(e.x, 0, e.z));
    else if (e.k === "trap") {
      const p = new THREE.Vector3(e.x, 0, e.z);
      for (let i = 0; i < 10; i++) this.vfx.spike(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.4)), i * 0.012, 0.6);
      this.vfx.ring(p, 1.8, 0.35, "#e8c890", 0.3);
      this.vfx.dustBurst(p, 22, 3);
      sfx.slam();
    }
    else if (e.k === "summon") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) {
        this.vfx.ring(m.pos as THREE.Vector3, 3, 0.7, "#ff8a5a", 0.4);
        this.vfx.dustBurst(m.pos as THREE.Vector3, 30, 4);
        this.say(`${m.sim.tpl.name} chamou ajuda!`, "#ffb060");
        this.warn(`${m.sim.tpl.name} chamou ajuda!`);
      }
      sfx.slam();
    } else if (e.k === "slam") {
      const p = new THREE.Vector3(e.x, 0, e.z);
      this.vfx.crack(p, 1.6);
      this.vfx.ring(p, 1.9, 0.4, "#ff7a3a", 0.2);
      this.vfx.dustBurst(p, 26, 3.4);
      sfx.slam();
    } else if (e.k === "open") this.corpse = W.corpses.find((c) => c.id === e.id) ?? null;
    else if (e.k === "npc") this.open(e.id);
    else if (e.k === "despawn") this.dropView(e.id);
    else if (e.k === "warn") this.warn(e.text);
    else if (e.k === "die") {
      this.dead = { by: e.by, loss: e.loss };
      this.hero.die();
      this.corpse = this.talk = null;
      this.say(`Você foi morto por ${e.by}. Perdeu ${e.loss} de experiência.`, "#ff6a5a");
      sfx.slam();
    }
  }

  // golpe do bestiário caindo: o efeito segue o desenho dos quadrados e a cor do que ele deixa
  private moveFx(e: Extract<Ev, { k: "golpe" }>) {
    const m = this.world.mobs.find((q) => q.id === e.id), q = e.move, c = colorOf(q), many = e.tiles.length > 9;
    if (!m) return;
    const from = m.pos as THREE.Vector3;
    if (q.v) {
      this.golpes.hit(q, e.tiles, from.clone(), m.facing);
      if (this.near(from, 12)) this.shake = Math.max(this.shake, q.p >= 1.4 ? 0.5 : q.p >= 1 ? 0.3 : 0.12);
      if (q.go === "corre" && m.stun > 0) this.overlay.damage(this.head(from, 1.6), "tonto", "miss");
      return;
    }
    e.tiles.forEach(([x, z], i) => {
      const p = new THREE.Vector3(x, 0, z), wait = q.s === "linha" || q.s === "cruz" || q.s === "x" ? Math.hypot(x - from.x, z - from.z) * 32 : 0;
      setTimeout(() => {
        if (q.p >= 1.3 && !q.c && !q.pool && (!many || i % 2 === 0)) this.vfx.crack(p, 0.8);
        if (!many || q.s === "tabuleiro" || q.s === "cruz" || q.s === "x") this.vfx.ring(p, 0.66, 0.28, c, 0.16);
        for (let k = 0; k < (many ? 3 : 6); k++) this.vfx.spark({ pos: new THREE.Vector3(x + (Math.random() - 0.5) * 0.8, 0.12, z + (Math.random() - 0.5) * 0.8), vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.2), color: "#ffffff", color2: c, life: 0.5, size: 3.4, drag: 1.5 });
        if (q.s === "tabuleiro" && this.near(p, 9)) this.vfx.zap([new THREE.Vector3(x + 0.4, 3.4, z), new THREE.Vector3(x - 0.15, 2, z), new THREE.Vector3(x + 0.12, 1, z), p], c, 0.24);
      }, wait);
    });
    if (q.go) this.vfx.dustBurst(from, 14, 2.6);
    if (q.s === "volta") this.vfx.ring(from, (q.r ?? 1) + 0.9, 0.4, c, 0.3);
    if (q.go === "corre" && m.stun > 0) this.overlay.damage(this.head(from, 1.6), "tonto", "miss");
    if (q.s === "leque" || q.s === "curva") sfx.release();
    else if (q.go) sfx.dash();
    else if (q.p >= 1.2) sfx.slam();
    else sfx.release();
  }
  // acima do nome dele, pra não ficar atrás da barra de vida
  private above(m: Mob) {
    return this.head(m.pos as THREE.Vector3, (this.views.get(m.id)?.topY ?? 1.5) + 0.55);
  }
  private near(p: THREE.Vector3, r: number) {
    return Math.abs(p.x - this.pos.x) < r && Math.abs(p.z - this.pos.z) < r;
  }

  // ------------------------------------------------------------------ Campo de Prova
  get prova() {
    return !!this.ch.d.prova;
  }
  // solta n monstros; `match` deixa o seu personagem no nível deles
  release(id: string, level: number, n: number, match: boolean) {
    if (match && this.ch.d.level !== level) this.become(this.ch.d.cls, level);
    this.refresh();
    prebuild(MONSTERS[id].body ?? id, id);
    this.golpes.warm(MONSTERS[id].moves ?? []);
    this.golpes.clear();
    this.world.clear();
    const [x, z] = PROVA_AT;
    this.world.place(id, level, x, z - (MONSTERS[id].t?.still ? 4 : 9), n);
    this.world.moveTo(x, z);
    this.show(MONSTERS[id].name, `Nível ${level}${n > 1 ? ` · ${n} de uma vez` : ""}`);
  }
  clearMobs() {
    this.world.clear();
  }
  become(cls: ClassId, level: number) {
    Object.assign(this.ch.d, fighter(cls, level));
    this.world.buffs = [];
    this.world.cds = {};
    this.ch.hpPct = 0;
    this.ch.recompute();
    this.refresh();
    this.applyLook();
  }
  private refresh() {
    if (this.world.me.dead) this.respawn();
    this.ch.d.hp = this.ch.stats.hpMax;
    this.ch.d.mp = this.ch.stats.mpMax;
  }

  private specialFx(e: Extract<Ev, { k: "special" }>) {
    const m = this.world.mobs.find((q) => q.id === e.id), at = (t: [number, number]) => new THREE.Vector3(t[0], 0, t[1]);
    if (!m) return;
    if (e.kind === "patada") {
      for (const t of e.tiles) this.vfx.crack(at(t), 0.85), this.vfx.dustBurst(at(t), 7, 1.8);
      this.vfx.ring(at(e.tiles[1]), 1.5, 0.3, "#ffd0a0", 0.3);
      sfx.slam();
    } else if (e.kind === "teia") {
      // fios brancos abertos no chão, que somem quando o passo solta
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: "#f4f0ff", transparent: true, opacity: 0.85, depthWrite: false });
      for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.035).rotateX(-Math.PI / 2).rotateY((i / 6) * Math.PI), mat));
      for (const r of [0.22, 0.44, 0.68]) g.add(new THREE.Mesh(new THREE.RingGeometry(r, r + 0.035, 12).rotateX(-Math.PI / 2), mat));
      g.position.copy(at(e.tiles[0])).setY(0.12);
      this.scene.add(g);
      setTimeout(() => (this.scene.remove(g), mat.dispose()), 3000);
      if (e.hit) this.warn("Preso na teia! Você anda mais devagar.");
      sfx.release();
    } else {
      this.vfx.dustBurst(m.pos as THREE.Vector3, e.kind === "arrancada" ? 18 : 9, 2.6);
      if (e.kind === "arrancada") for (const t of e.tiles) this.vfx.dustBurst(at(t), 3, 1.2);
      if (!e.hit && e.kind === "arrancada") this.overlay.damage(this.head(m.pos as THREE.Vector3, 1.6), "tonto", "miss");
      sfx.dash();
    }
  }

  private castFx(id: string, tiles: [number, number][]) {
    const s = SKILL[id], me = this.pos.clone();
    this.hero.swing(id);
    this.say(`Você usou ${s.name}.`, s.color);
    this.bubble = { text: s.name + "!", t: 1.4 };
    const at = (t: [number, number]) => new THREE.Vector3(t[0], 0, t[1]);
    const burst = (p: THREE.Vector3, n = 9, up = 3) => {
      for (let i = 0; i < n; i++) this.vfx.spark({ pos: p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.1, (Math.random() - 0.5) * 0.8)), vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, up * (0.5 + Math.random()), (Math.random() - 0.5) * 1.4), color: "#ffffff", color2: s.color, life: 0.5, size: 3, drag: 1.5 });
    };
    if (id === "giro") {
      setTimeout(() => {
        for (const t of tiles) {
          this.vfx.ring(at(t), 0.62, 0.3, s.color, 0.15);
          burst(at(t), 6, 2);
        }
        this.vfx.ring(me, 1.9, 0.35, "#ffffff", 0.4);
      }, 130);
      sfx.whirl();
      sfx.heavySwing();
    } else if (id === "triplo") {
      [150, 350, 550].forEach((ms, i) => setTimeout(() => {
        const p = at(tiles[0]).setY(0.55 + i * 0.25);
        this.vfx.impact(p, i === 2, s.color);
        this.vfx.ring(at(tiles[0]), 0.7 + i * 0.2, 0.22, s.color, 0.2);
        burst(at(tiles[0]), 6);
        i < 2 ? sfx.swing(1.1 - i * 0.15) : sfx.heavySwing();
      }, ms));
    } else if (id === "linha") {
      const dir = tiles[0] ? at(tiles[0]).sub(at([this.world.me.x, this.world.me.z])).normalize() : new THREE.Vector3(Math.sin(this.world.me.facing), 0, Math.cos(this.world.me.facing));
      tiles.forEach((t, i) => setTimeout(() => {
        this.vfx.crack(at(t), 0.8);
        this.vfx.ring(at(t), 0.75, 0.28, s.color, 0.15);
        burst(at(t), 8, 3.4);
      }, 150 + i * 50));
      setTimeout(() => (this.vfx.wave(me.clone().setY(0.6), dir, s.color, 0.75).dur = 0.34), 130);
      sfx.heavySwing();
      sfx.release();
    } else if (id === "abalo") {
      setTimeout(() => {
        this.vfx.crack(me, 2.1);
        this.vfx.ring(me, 2.2, 0.45, s.color, 0.3);
        this.vfx.dustBurst(me, 30, 3.6);
        for (const t of tiles) this.vfx.spike(at(t), 0, 0.55), burst(at(t), 4, 2);
        sfx.slam();
      }, 310);
      sfx.heavySwing();
    } else if (id === "ombro" || id === "rasteira" || id === "quebra") {
      setTimeout(() => {
        const p = at(tiles[0]);
        this.vfx.impact(p.clone().setY(id === "rasteira" ? 0.3 : 0.8), id !== "rasteira", s.color);
        this.vfx.ring(p, id === "quebra" ? 1.2 : 0.9, 0.3, s.color, 0.2);
        id === "rasteira" ? this.vfx.dustBurst(p, 16, 2.6) : burst(p, 14);
        if (id === "quebra") this.vfx.crack(p, 1);
      }, 190);
      if (id === "ombro") this.vfx.dustBurst(me, 10, 2), sfx.dash();
      else sfx.heavySwing();
    } else if (id === "brutal" || id === "investida" || id === "sagrado") {
      setTimeout(() => {
        const p = at(tiles[0]);
        this.vfx.impact(p.clone().setY(0.8), true, s.color);
        this.vfx.ring(p, 1.1, 0.32, s.color, 0.2);
        if (id === "sagrado") this.vfx.pillar(p, "#fff0a0", 0.5, 0.5);
        else this.vfx.crack(p, 1.1);
        burst(p, 16);
      }, id === "investida" ? 160 : 190);
      if (id === "investida") this.vfx.dustBurst(me, 12, 2.4), sfx.dash();
      else sfx.heavySwing();
    } else if (this.castOther(id, tiles.map(at), me, burst)) {
      /* Caçadora, Bárbaro e Mago */
    } else if (id === "pancada" || id === "graca") {
      setTimeout(() => {
        const p = at(tiles[0]);
        this.vfx.impact(p.clone().setY(0.9), true, s.color);
        this.vfx.ring(p, 1.05, 0.3, s.color, 0.2);
        burst(p, 14);
        if (id === "graca") {
          // a luz sai do golpe e volta pra quem bateu
          for (let i = 0; i < 16; i++) {
            const q = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.9, (Math.random() - 0.5) * 0.8));
            this.vfx.spark({ pos: q, vel: this.pos.clone().setY(1).sub(q).multiplyScalar(2.2), color: "#ffffff", color2: "#8affa0", life: 0.5, size: 3.4, drag: 0.4 });
          }
          this.vfx.ring(this.pos, 1.2, 0.5, "#8affa0", 0.3);
        }
      }, 190);
      if (id === "pancada") this.vfx.dustBurst(me, 8, 1.8), sfx.slam();
      else sfx.heavySwing();
    } else if (id === "arremesso") {
      this.throwShield(tiles.map(at), s.color);
      sfx.dash();
    } else if (id === "julgamento") {
      const p = at(tiles[0]);
      this.vfx.ring(p, 0.9, 0.24, s.color, 0.7); // marca onde vai cair
      setTimeout(() => {
        this.vfx.pillar(p, "#ffcf5a", 0.7, 0.5, 0.55);
        this.vfx.crack(p, 1.1);
        burst(p, 22, 4);
        sfx.slam();
      }, 190);
      sfx.release();
    } else if (id === "aurora") {
      const m = this.world.me, dir = new THREE.Vector3(Math.sin(m.facing), 0, Math.cos(m.facing));
      for (const t of tiles) setTimeout(() => {
        this.vfx.ring(at(t), 0.66, 0.3, s.color, 0.12);
        burst(at(t), 6, 3);
      }, 100 + Math.max(Math.abs(t[0] - m.x), Math.abs(t[1] - m.z)) * 70);
      setTimeout(() => {
        for (const a of [-0.42, 0, 0.42]) this.vfx.wave(me.clone().setY(0.6), dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), a ? "#ffc85a" : "#fff0b0", 0.7).dur = 0.22;
        this.vfx.light(me.clone().setY(1.4).addScaledVector(dir, 1.5), s.color, 9, 0.4, 7);
      }, 110);
      sfx.heavySwing();
      sfx.release();
    } else if (id === "clarao") {
      setTimeout(() => {
                this.vfx.ring(me, 2.4, 0.4, "#ffffff", 0.3);
        this.vfx.ring(me, 1.7, 0.55, s.color, 0.2);
        for (const t of tiles) burst(at(t), 6, 2.4);
        sfx.slam();
      }, 210);
      sfx.release();
    } else if (id === "consagrar") {
      this.vfx.zone(me, 1.75, s.color, 5);
      for (const t of tiles) burst(at(t), 5, 2);
      sfx.release();
    } else if (id === "escudo") {
      this.vfx.bubble(this.pos, s.color, 6);
      sfx.release();
    } else {
      this.vfx.pillar(me, s.color, 0.7, 0.8);
      this.vfx.ring(me, 1.9, 0.5, s.color, 0.2);
      burst(me, 22);
      if (id === "pele" || id === "bencao") this.vfx.bubble(this.pos, s.color, 1.2);
      id === "grito" ? sfx.slam() : sfx.release();
    }
  }

  // explosões que caem num quadrado
  private burstFx(id: string, p: THREE.Vector3) {
    const c = SKILL[id].color, big = id === "meteoro";
    this.vfx.impact(p.clone().setY(0.5), true, c);
    this.vfx.ring(p, big ? 2.9 : 2, 0.4, c, 0.3);
    this.vfx.light(p.clone().setY(1), c, big ? 14 : 9, 0.4, 8);
    for (let i = 0; i < (big ? 60 : 30); i++) {
      const a = Math.random() * 6.283, v = 1.5 + Math.random() * (big ? 4.5 : 3);
      this.vfx.spark({ pos: p.clone().setY(0.3), vel: new THREE.Vector3(Math.cos(a) * v, 1 + Math.random() * 3, Math.sin(a) * v), color: "#fff6d0", color2: c, life: 0.6, size: big ? 5 : 4, drag: 2, gravity: 5 });
    }
    if (id === "prisao") {
      // correntes de luz: anel no chão que fica enquanto prende
      this.vfx.zone(p, 1.6, c, SKILL[id].root!);
      return sfx.release();
    }
    if (id !== "prisao") this.vfx.crack(p, big ? 2.2 : id === "salto" ? 1.8 : 1.3), this.vfx.dustBurst(p, big ? 30 : 16, 3);
    sfx.slam();
  }
  // Caçadora, Bárbaro e Mago: o que aparece na hora de usar (o que voa fica em shots.ts)
  private castOther(id: string, t: THREE.Vector3[], me: THREE.Vector3, burst: (p: THREE.Vector3, n?: number, up?: number) => void): boolean {
    const s = SKILL[id], V = this.vfx, W = this.world, up = (y: number, p = me) => p.clone().setY(y);
    const later = (ms: number, f: () => void) => setTimeout(f, ms);
    if (!s.cls || s.cls === "guerreiro" || s.cls === "paladino") return false;
    if (s.kind === "blast" || s.kind === "leap") {
      const q = W.target, p = q ? new THREE.Vector3(q.x, 0, q.z) : t[0], d = Math.max(Math.abs(p.x - W.me.x), Math.abs(p.z - W.me.z));
      this.shots.lob(id, p, s.delay ?? 0.26 + d * 0.045);
      if (id === "salto") V.dustBurst(me, 14, 2.6), sfx.jump(), sfx.heavySwing();
      else if (s.cls === "mago") sfx.charge();
    } else if (id === "chuva") {
      const q = W.target, p = q ? new THREE.Vector3(q.x, 0, q.z) : t[0];
      V.zone(p, 1.6, s.color, s.dur!);
      later(220, () => (this.shots.rain(p, s.dur! - 0.2), sfx.bow()));
    } else if (id === "perfurante" || id === "orbe") {
      this.shots.line(id, t, s.pace ?? 0.05);
      later(160, () => (id === "orbe" ? sfx.release() : sfx.bow()));
      if (id === "perfurante") t.forEach((p, i) => later(180 + i * 50, () => V.ring(p, 0.55, 0.22, s.color, 0.1)));
    } else if (id === "machado-voa") this.throwAxe(t, s.color), sfx.heavySwing();
    else if (id === "raios") {
      later(200, () => V.zap([up(1.1).add(new THREE.Vector3(Math.sin(W.me.facing) * 0.4, 0, Math.cos(W.me.facing) * 0.4)), up(0.8, t[0])], s.color));
      t.slice(1).forEach((p, i) => later(200 + (i + 1) * 160, () => (V.zap([up(0.8, t[i]), up(0.8, p)], s.color), sfx.zap())));
      sfx.zap();
    } else if (id === "nova") {
      later(210, () => {
        for (const p of t) V.spike(p, Math.random() * 0.05, 0.5), burst(p, 5, 1.6);
        V.ring(me, 2.3, 0.4, s.color, 0.3);
        V.ring(me, 1.4, 0.5, "#ffffff", 0.2);
        sfx.release();
      });
    } else if (id === "rugido" || id === "berro") {
      later(160, () => {
        for (let i = 0; i < 3; i++) later(i * 110, () => V.ring(this.pos, 2.7, 0.45, s.color, 0.4));
        V.dustBurst(me, 24, 4);
        sfx.slam();
      });
    } else if (s.kind === "melee" || s.kind === "arc") {
      const n = s.hits ?? 1;
      for (let i = 0; i < n; i++) later(200 + i * 200, () => {
        for (const p of t) V.impact(up(0.7 + i * 0.12, p), i === n - 1, s.color), burst(p, n > 1 ? 7 : 12);
        V.ring(t[t.length >> 1], 1 + i * 0.1, 0.28, s.color, 0.2);
        if (id === "machadada") V.crack(t[0], 1.2);
        if (id === "dilacerar") V.dustBurst(up(0.7, t[0]), 10, 2.4, "#a8181c");
        sfx.heavySwing();
      });
    } else if (id === "recuo") V.dustBurst(me, 14, 2.4), sfx.jump();
    else if (id === "passo-arcano") {
      for (const p of t) V.ring(p, 1, 0.35, s.color, 0.2), V.pillar(p, s.color, 0.35, 0.35, 0.5), burst(p, 16, 2.4);
      sfx.magic(1.4);
    } else if (id === "marca") {
      later(180, () => (V.ring(t[0], 1.3, 0.5, s.color, 1.1), V.ring(t[0], 0.7, 0.4, "#ffffff", 0.6), burst(t[0], 12)));
      sfx.bow();
    } else if (id === "sumico") {
      for (let i = 0; i < 26; i++) V.puff({ pos: me.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.2 + Math.random() * 1.3, (Math.random() - 0.5) * 1.1)), vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.5, (Math.random() - 0.5) * 1.2), color: "#7a7290", color2: "#3a3448", life: 0.9, size: 11, drag: 2 });
      sfx.dash();
    } else if (s.kind === "trap") V.dustBurst(me, 8, 1.4), sfx.land();
    else if (s.kind === "totem") V.crack(t[0], 1), V.dustBurst(t[0], 16, 2.2), V.ring(t[0], 2.6, 0.6, s.color, 0.4), sfx.slam();
    else if (id === "escudo-magico") V.bubble(this.pos, s.color, s.dur!), sfx.magic(0.7);
    else if (s.kind === "buff") {
      V.ring(me, 1.9, 0.5, s.color, 0.2);
      V.pillar(me, s.color, 0.6, 0.6, 0.45);
      burst(me, 22);
      s.cls === "barbaro" ? sfx.slam() : sfx.magic(0.8);
    }
    return true;
  }
  // machado arremessado: vai girando até o fim da linha e volta pra mão
  private axe: { m: THREE.Mesh; to: THREE.Vector3; from: THREE.Vector3; t: number; dur: number; color: string } | null = null;
  private throwAxe(t: THREE.Vector3[], color: string) {
    const src = this.hero.rig.weapon;
    if (!src || !t.length) return;
    if (this.axe) this.scene.remove(this.axe.m);
    const m = new THREE.Mesh(src.geometry, src.material);
    m.castShadow = true;
    m.layers.mask = src.layers.mask;
    m.scale.setScalar(HERO_SCALE);
    m.visible = false;
    this.scene.add(m);
    const dur = t.length * 0.14 + 0.1;
    this.axe = { m, to: t[t.length - 1].clone().setY(0.8), from: this.pos.clone().setY(1), t: -0.16, dur, color };
    this.hero.bare(dur + 0.16);
  }
  private updateAxe(dt: number) {
    const a = this.axe;
    if (!a) return;
    if ((a.t += dt) < 0) return;
    const k = a.t / a.dur;
    if (k >= 1) return void (this.scene.remove(a.m), (this.axe = null));
    a.m.visible = true;
    k < 0.5 ? a.m.position.lerpVectors(a.from, a.to, k * 2) : a.m.position.lerpVectors(a.to, this.pos.clone().setY(1), k * 2 - 1);
    a.m.rotation.set(Math.PI / 2 - 0.35, 0, a.t * 26);
    this.vfx.spark({ pos: a.m.position.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.3, (Math.random() - 0.5) * 0.8), color: "#ffffff", color2: a.color, life: 0.35, size: 3.4, drag: 1 });
  }

  // o escudo voa girando por cada alvo e volta pro braço
  private disc: { m: THREE.Mesh; at: THREE.Vector3[]; t: number; color: string } | null = null;
  private throwShield(at: THREE.Vector3[], color: string) {
    const src = this.hero.rig.shield;
    if (!src) return;
    if (this.disc) this.scene.remove(this.disc.m);
    const m = new THREE.Mesh(src.geometry, src.material);
    m.castShadow = true;
    m.layers.mask = src.layers.mask;
    m.scale.setScalar(HERO_SCALE * 1.15);
    m.visible = false;
    this.scene.add(m);
    this.disc = { m, at: [this.pos.clone(), ...at], t: -0.12, color };
    this.hero.bare(0.12 + this.discTime(at.length) + 0.2);
  }
  // sai em 0,08 s até o primeiro, 0,16 s entre um e outro (o mesmo tempo da regra)
  private discTime(n: number) {
    return 0.08 + (n - 1) * 0.16;
  }
  private updateDisc(dt: number) {
    const d = this.disc;
    if (!d) return;
    const from = d.t;
    d.t += dt;
    if (d.t < 0) return;
    const n = d.at.length - 1, end = this.discTime(n), k = d.t < 0.08 ? 0 : Math.floor((d.t - 0.08) / 0.16) + 1;
    for (let i = 1; i <= n; i++) if (from < this.discTime(i) && d.t >= this.discTime(i)) {
      this.vfx.impact(d.at[i].clone().setY(0.85), i === 1, d.color);
      this.vfx.ring(d.at[i], 0.9, 0.28, d.color, 0.2);
      sfx.swing(1.2 + i * 0.15);
    }
    if (d.t >= end + 0.2) {
      this.scene.remove(d.m);
      this.disc = null;
      return;
    }
    const a = d.t >= end ? d.at[n] : d.at[k], b = d.t >= end ? this.pos : d.at[k + 1];
    const f = d.t >= end ? (d.t - end) / 0.2 : k ? (d.t - this.discTime(k)) / 0.16 : d.t / 0.08;
    d.m.visible = true;
    d.m.position.lerpVectors(a, b, f).setY(0.95 + Math.sin(f * Math.PI) * 0.15);
    d.m.rotation.set(0, 0, Math.PI / 2 - 0.35); // deitado, um pouco virado pra câmera
    d.m.rotateX(d.t * 34);
    for (let i = 0; i < 2; i++) this.vfx.spark({ pos: d.m.position.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.3, (Math.random() - 0.5) * 0.8), color: "#ffffff", color2: d.color, life: 0.35, size: 3.2, drag: 1 });
  }
  // arma acesa: a lâmina brilha e solta fagulhas enquanto o efeito dura
  private litBlade(dt: number) {
    const w = this.hero.rig.weapon, B = (id: string) => !!this.world.buff(id), ref = this.ch.d.equip.weapon?.refine ?? 0, lit = B("fulgor") || B("foco") ? "#ffb83a" : B("fio") ? "#6ac0ff" : B("furia") || B("sede-guerra") ? "#ff4a2a" : B("aguia") ? "#ffe07a" : ref >= 9 ? "#ff7ae0" : ref >= 8 ? "#7ab8ff" : ref >= 7 ? "#8affd0" : null;
    if (ref >= 9 && Math.random() < dt * 26) {
      // aura do +9: sobe em volta de quem usa
      const a = Math.random() * 6.283;
      this.vfx.spark({ pos: this.pos.clone().add(new THREE.Vector3(Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.45)), vel: new THREE.Vector3(0, 1.1, 0), color: "#ffffff", color2: "#ff7ae0", life: 0.9, size: 3.6, drag: 0.5 });
    }
    const mat = this.hero.rig.weaponMaterial as THREE.MeshToonMaterial;
    mat.emissive?.set(lit ?? "#000000").multiplyScalar(lit ? 0.3 + (ref >= 7 ? (ref - 6) * 0.13 : 0) + Math.sin(this.time * 5) * 0.08 : 0);
    if (!lit || !w || Math.random() > dt * (22 + (ref >= 7 ? (ref - 6) * 14 : 0))) return;
    const p = w.localToWorld(new THREE.Vector3(0, 0, 0.2 + Math.random() * (WEAPON_INFO[this.hero.weapon].tip[2] - 0.2)));
    this.vfx.spark({ pos: p, vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.7, (Math.random() - 0.5) * 0.3), color: "#ffffff", color2: lit, life: 0.45, size: 2.8, drag: 1 });
  }

  // ------------------------------------------------------------------ cavernas
  private changeFloor(i: number, dir: "up" | "down") {
    this.setFloor(i);
    this.fade = 1;
    sfx.dash();
    const f = FLOORS[i];
    this.say(f ? `Você ${dir === "down" ? "desceu" : "subiu"} para ${f.name}, ${-f.depth}º andar (níveis ${f.levels[0]} a ${f.levels[1]}).` : "Você voltou para a luz do dia.", "#cfc4a8");
  }
  private setFloor(i: number) {
    for (const z of FLOORS[i]?.zones ?? []) if (MONSTERS[z.monster].boss) prebuild(z.monster), this.golpes.warm(MONSTERS[z.monster].moves ?? []);
    if (this.cave) this.scene.remove(this.cave.group);
    this.cave = i >= 0 ? caveScene(i) : null;
    if (this.cave && !this.sealed.has(i)) this.sealed.add(i), solidify(i, solidTiles(this.cave.group));
    if (this.cave) this.scene.add(this.cave.group);
    this.outdoor.visible = !this.cave;
    (this.scene.background as THREE.Color).set(this.cave ? "#050406" : "#31402a");
    for (const q of this.marks) this.scene.remove(q.m);
    this.marks = [];
    this.shots.reset();
    this.golpes.clear();
    this.camAt.copy(this.pos);
  }
  // minimapa do lugar: desenho e canto dele no mundo (1 pixel = 1 metro)
  get mini(): { canvas: HTMLCanvasElement; ox: number; oz: number } {
    return this.cave ? { canvas: this.cave.map, ox: this.cave.floor.ox, oz: this.cave.floor.oz } : { canvas: this.minimap, ox: -MAP_HALF, oz: -MAP_HALF };
  }

  // ------------------------------------------------------------------ laço
  start() {
    this.last = performance.now();
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(t);
    };
    this.raf = requestAnimationFrame(loop);
  }
  dispose() {
    this.save();
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.ro.disconnect();
    this.overlay.dispose();
    this.doll.dispose();
    forgetCaves();
    this.pr.dispose();
    this.canvas.remove();
  }
  save() {
    saveCharacter(this.ch.d);
  }
  private resize() {
    const r = this.container.getBoundingClientRect();
    this.cssW = Math.max(1, r.width);
    this.cssH = Math.max(1, r.height);
    this.pr.setSize(this.cssW, this.cssH);
    this.camera.aspect = this.cssW / this.cssH;
    this.camera.updateProjectionMatrix();
  }
  private watchFps(dt: number) {
    if (this.time < 5 || dt > 0.4 || document.hidden) return;
    this.slowAcc = Math.max(0, this.slowAcc + (dt > 1 / 35 ? dt : -dt * 1.5));
    if (this.slowAcc < 4 || this.quality >= 3) return;
    this.slowAcc = 0;
    this.quality++;
    const [grass, px, sh] = [[1, 1100, 2048], [0.6, 860, 1024], [0.35, 680, 1024], [0.15, 520, 512]][this.quality];
    this.land.setQuality(grass, 1);
    this.pr.artPx = px;
    this.pr.contact = this.quality < 2;
    this.sun.shadow.mapSize.set(sh, sh);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.resize();
  }

  private readDir() {
    const k = this.keys, on = (...c: string[]) => c.some((q) => k.has(q));
    let x = +on("KeyD", "ArrowRight", "Numpad6", "Numpad9", "Numpad3") - +on("KeyA", "ArrowLeft", "Numpad4", "Numpad7", "Numpad1");
    let z = +on("KeyS", "ArrowDown", "Numpad2", "Numpad1", "Numpad3") - +on("KeyW", "ArrowUp", "Numpad8", "Numpad7", "Numpad9");
    if (on("KeyQ")) (x = -1), (z = -1);
    if (on("KeyE")) (x = 1), (z = -1);
    const w = this.world;
    if (x || z || w.me.dir[0] || w.me.dir[1]) w.setDir(x, z);
  }

  frame(t: number) {
    this.watchFps((t - this.last) / 1000);
    const dt = Math.max(0, Math.min(0.05, (t - this.last) / 1000));
    this.last = t;
    this.time += dt;
    this.clock = (this.clock + dt / DAY) % 1;
    const W = this.world;
    this.readDir();
    // segurar o botão: vai andando atrás do cursor
    if (this.ptr?.down && !W.me.dead && (this.ptr.t += dt) > 0.32) {
      this.ptr.t = 0.12;
      const { hit, tile } = this.pick(this.ptr.x, this.ptr.y);
      if (!hit && !W.target) W.walkTo(...tile);
    }
    W.update(dt);
    const evs = W.events;
    W.events = [];
    for (const e of evs) this.onEvent(e);
    for (const ev of this.ch.takeEvents()) {
      this.version++;
      if (ev.type === "levelUp") {
        this.show(`Nível ${ev.level}!`, ev.level === 5 && this.ch.canChoose ? "Escolha o seu caminho na janela de habilidades (K)" : "+3 pontos de atributo e +1 de habilidade");
        this.say(`Você avançou para o nível ${ev.level}.`, "#ffd84a");
        this.vfx.pillar(this.pos.clone(), "#ffe28a", 1.2, 0.9);
        this.vfx.ring(this.pos, 2.4, 0.6, "#ffd84a");
        sfx.respawn();
        this.save();
      } else if (ev.type === "skill") {
        const s = SKILL[ev.id];
        this.say(`Habilidade nova: ${s.name}.`, "#ffd84a");
        this.toast(s.id, s.name, "#ffd98a", "golpes");
      } else if (ev.type === "gold") {
        this.say(`+${ev.amount} de ouro`, "#ffd84a");
        this.toast("ouro", `${ev.amount} de ouro`, "#ffdf7a");
      } else if (ev.type === "loot") {
        this.say(`Pegou ${ev.name}${ev.qty > 1 ? ` ×${ev.qty}` : ""}.`, "#cfe8ff");
        this.toast(Object.values(ITEM_TPL).find((q) => q.name === ev.name)?.id ?? "", ev.name + (ev.qty > 1 ? ` ×${ev.qty}` : ""));
      }
      else if (ev.type === "invFull") this.warn(`Mochila cheia: não coube ${ev.name}.`);
    }
    if (this.corpse && (!W.corpses.includes(this.corpse) || cheb(this.corpse.x, this.corpse.z, W.me.x, W.me.z) > 2 || (!this.corpse.gold && !this.corpse.items.length))) this.corpse = null;
    if (this.talk) {
      const n = this.npcs.spots().find((q) => q.id === this.talk!.id);
      if (!n || Math.hypot(n.x - this.pos.x, n.z - this.pos.z) > 5) this.talk = null;
    }
    const fl = FLOORS[floorAt(this.pos.x, this.pos.z)];
    const a = fl ? fl.name : areaAt(this.pos.x, this.pos.z), key = a + (fl?.sub ?? "");
    if (key !== this.areaKey) {
      this.areaKey = key;
      this.area = a;
      if (this.time > 1) this.show(a, fl?.sub);
    }
    this.banner.t += dt;
    this.warnT -= dt;
    for (const q of this.toasts) q.t += dt;
    while (this.toasts.length && this.toasts[0].t > 4) this.toasts.shift();
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    if ((this.saveT += dt) > 15) {
      this.saveT = 0;
      this.save();
    }
    this.draw(dt);
  }

  private dropView(id: number) {
    this.views.get(id)?.dispose();
    this.views.delete(id);
    this.overlay.removeBar(id);
  }

  private draw(dt: number) {
    const W = this.world, me = W.me, p = this.pos;
    this.hero.update(dt, p, me.facing, me.t < 1 || !!me.dir[0] || !!me.dir[1], W.combatT > 0 || !!W.target, !!W.chan);
    this.hero.ghost(!!W.buff("sumico"));
    if (W.chan && Math.random() < dt * 9) this.vfx.spark({ pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 1.1, 0.1, p.z + (Math.random() - 0.5) * 0.9), vel: new THREE.Vector3(0, 1.1, 0), color: "#ffffff", color2: SKILL[W.chan.id].color, life: 0.9, size: 2.6, drag: 0.6 });
    // monstros: o modelo só existe perto da vista
    const seen = [...W.mobs, ...W.corpses.map((c) => c.mob)];
    for (const m of seen) {
      const d = cheb(m.x, m.z, me.x, me.z);
      let v = this.views.get(m.id);
      if (!v && d < 17) this.views.set(m.id, (v = viewOf(m, this.scene)));
      if (v && d > 24) this.dropView(m.id), (v = undefined);
      if (!v) continue;
      v.update(dt);
      if (d >= 18) v.group.visible = false;
      const alive = m.sim.state !== "dead";
      // tonto: estrelinhas girando na cabeça
      if (alive && v.group.visible && m.stun > 0.2 && Math.random() < dt * 14) {
        const a = this.time * 7 + m.id;
        this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + Math.cos(a) * 0.35, v.topY + 0.1, m.pos.z + Math.sin(a) * 0.35), vel: new THREE.Vector3(0, 0.2, 0), color: "#ffffff", color2: "#ffd84a", life: 0.45, size: 3.2, drag: 1 });
      }
      // lento: poeira azul nos pés · guarda quebrada: lascas claras no corpo
      if (alive && v.group.visible && (m.slowT > 0 || m.weakT > 0) && Math.random() < dt * 12) {
        const slow = m.slowT > 0 && (m.weakT <= 0 || Math.random() < 0.5);
        this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.8, slow ? 0.12 : 0.8, m.pos.z + (Math.random() - 0.5) * 0.7), vel: new THREE.Vector3(0, slow ? 0.4 : -0.7, 0), color: "#ffffff", color2: slow ? "#6aa8ff" : "#ffb45a", life: 0.6, size: 2.6, drag: 1 });
      }
      // veneno e sangue pingando, marca da caça em cima da cabeça, preso nas correntes
      if (alive && v.group.visible) {
        for (const q of m.dots) if (Math.random() < dt * 12) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.6, 0.7, m.pos.z + (Math.random() - 0.5) * 0.5), vel: new THREE.Vector3(0, q.tint === "#e03a2a" ? -0.6 : 0.5, 0), color: q.tint, color2: q.tint, life: 0.6, size: 3.4, drag: 1 });
        if (m.markT > 0 && Math.random() < dt * 16) {
          const a = this.time * 4;
          this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + Math.cos(a) * 0.6, 0.12, m.pos.z + Math.sin(a) * 0.6), vel: new THREE.Vector3(0, 0.3, 0), color: "#fff0d0", color2: "#ff7a2a", life: 0.5, size: 3.4, drag: 1 });
        }
        if (m.rootT > 0 && Math.random() < dt * 16) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.9, 0.1, m.pos.z + (Math.random() - 0.5) * 0.9), vel: new THREE.Vector3(0, 0.9, 0), color: "#ffffff", color2: "#c08aff", life: 0.4, size: 3, drag: 1 });
      }
      // ofuscado pelo Clarão: pontos de luz na frente dos olhos
      if (alive && v.group.visible && m.dullT > 0 && Math.random() < dt * 9) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.5, v.topY - 0.15, m.pos.z + 0.3), vel: new THREE.Vector3(0, 0.25, 0), color: "#ffffff", color2: "#fff0a0", life: 0.5, size: 3.4, drag: 1 });
      const f = m.sim.hp / m.sim.stats.hpMax;
      this.overlay.bar(m.id, new THREE.Vector3(m.pos.x, headAt(m.pos.z, v.topY, v.lean)[0] + 0.16, headAt(m.pos.z, v.topY, v.lean)[1]), f, alive && !m.sim.hide && d < 13, m.sim.tpl.boss || m.sim.tpl.rare ? m.sim.tpl.name : shortName(m.sim.tpl.name), f > 0.6 ? "#3fdc4a" : f > 0.3 ? "#f0c832" : "#ff4a2e");
    }
    for (const id of [...this.views.keys()]) if (!seen.some((m) => m.id === id)) this.dropView(id);
    // brilho no corpo com saque
    for (const c of W.corpses) if ((c.gold || c.items.length) && Math.random() < dt * 3) this.vfx.spark({ pos: new THREE.Vector3(c.x + (Math.random() - 0.5) * 0.7, 0.4, c.z + (Math.random() - 0.5) * 0.5), vel: new THREE.Vector3(0, 0.9, 0), color: "#fff6c8", color2: c.items.length ? "#5ac8ff" : "#ffc83a", life: 0.7, size: 2.5, drag: 1 });

    this.updateDisc(dt);
    this.shots.update(dt);
    this.ground.update(dt, p);
    this.golpes.update(dt);
    this.updateAxe(dt);
    this.litBlade(dt);

    // marcadores
    const tg = W.target;
    this.aimSq.visible = !!tg;
    if (tg) this.aimSq.position.set(tg.pos.x, 0.13, tg.pos.z);
    const end = me.path[me.path.length - 1];
    this.goalSq.visible = !!end;
    if (end) this.goalSq.position.set(end[0], 0.13, end[1]);
    this.hover.visible = false;
    if (this.ptr) {
      const { hit, tile } = this.pick(this.ptr.x, this.ptr.y);
      const cur = hit ? CURSOR[hit.kind] : W.map.portal?.(...tile) ? CURSOR.stairs : W.map.blocked(...tile) ? CURSOR.no : CURSOR.walk;
      if (cur !== this.cursor) this.canvas.style.cursor = this.cursor = cur;
      if (!hit) {
        this.hover.visible = true;
        this.hover.position.set(tile[0], 0.13, tile[1]);
        (this.hover.material as THREE.MeshBasicMaterial).color.set(W.map.blocked(...tile) ? "#ff6a5a" : "#ffffff");
      }
    }

    for (const q of [...this.marks]) {
      q.t += dt;
      const k = q.t / q.dur;
      (q.m.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.4 * k + 0.12 * Math.sin(q.t * 18);
      if (k < 1) continue;
      this.scene.remove(q.m);
      this.marks.splice(this.marks.indexOf(q), 1);
    }
    this.fade = Math.max(0, this.fade - dt * 2.2);
    this.vfx.advanceWaves(dt);
    this.vfx.update(dt);
    this.vfx.trail.update(this.time);
    for (const tc of this.land.torches) {
      const f = 0.75 + 0.25 * Math.sin(this.time * 13 + tc.seed) * Math.sin(this.time * 7.3 + tc.seed * 2);
      tc.light.intensity = tc.power * f;
      const s = (tc.flame.userData.s as number | undefined) ?? 1;
      tc.flame.scale.set(s, s * (0.95 + f * 0.15), s);
    }
    for (const sp of this.land.spinners) sp.obj.rotation.z -= dt * sp.speed;

    // câmera: sempre no personagem
    this.camAt.lerp(p, 1 - Math.exp(-14 * dt));
    this.rows += (this.rowsT - this.rows) * (1 - Math.exp(-9 * dt));
    const tall = this.cssH > this.cssW ? Math.min(1.7, this.cssH / this.cssW) : 1;
    const h = this.rows * tall, d = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const ty = 0.7 + terrainH(this.camAt.x, this.camAt.z);
    this.shake = Math.max(0, this.shake - dt * 1.7);
    const sh = this.shake * this.shake * 0.42, kx = Math.sin(this.time * 71) * sh, kz = Math.cos(this.time * 57) * sh;
    this.camera.position.set(this.camAt.x + kx, ty + Math.sin(PITCH) * d, this.camAt.z + Math.cos(PITCH) * d + kz);
    this.camera.near = d - 26;
    this.camera.far = d + 34;
    this.camera.lookAt(this.camAt.x + kx, ty, this.camAt.z + kz);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    LOOK.uTime.value = this.time;
    LOOK.uCamD.value = d;
    if (this.cave) {
      for (const fl of this.cave.flames) {
        const f = 0.75 + 0.25 * Math.sin(this.time * 13 + fl.seed) * Math.sin(this.time * 7.3 + fl.seed * 2), s = fl.mesh.userData.s as number;
        fl.mesh.scale.set(s, s * (0.95 + f * 0.15), s);
      }
    } else {
      this.land.update(dt, this.camAt, this.camAt, p);
      this.ambient.update(dt, this.time, p);
    }
    this.critters.update(dt, p);
    this.npcs.update(dt, p);
    const sx = Math.round(this.camAt.x), sz = Math.round(this.camAt.z);
    this.sun.target.position.set(sx, terrainH(sx, sz), sz);
    this.sun.position.copy(this.sun.target.position).add(this.cave ? CAVE_SUN : SUN_OFFSET);
    this.sun.target.updateMatrixWorld();

    // dia e noite: a luz do sol esquenta no fim da tarde; à noite só tochas, janelas e a lanterna
    const night = this.night;
    const hr = this.clock * 24, gold = Math.max(0, 1 - Math.abs(hr - 18) / 1.8, 1 - Math.abs(hr - 6.4) / 1.4);
    this.sun.color.set("#fff0d2").lerp(new THREE.Color("#ff9a52"), gold * 0.75);
    this.sun.intensity = this.cave ? 1.7 : 2.25;
    this.hemi.intensity = this.cave ? 1.25 : 1.75;
    if (this.cave) this.sun.color.set("#e6dcd0");
    const lights: [number, number, number][] = [];
    if (night > 0 || this.cave) {
      const add = (x: number, y: number, z: number, r: number) => {
        const [a, b] = this.toScreen(x, y, z);
        if (a > -200 && b > -200 && a < this.cssW + 200 && b < this.cssH + 200 && lights.length < 24) lights.push([a / this.cssW, 1 - b / this.cssH, r / h]);
      };
      add(p.x, 0.8, p.z, this.cave ? 5.6 : 4.6);
      if (this.cave) for (const l of [...this.cave.lights].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 23)) if (Math.abs(l.x - p.x) < 20 && Math.abs(l.z - p.z) < 16) add(l.x, l.y, l.z, l.r * (1 + (l.seed ? Math.sin(this.time * 9 + l.seed) * 0.025 : 0)));
      if (!this.cave)
      for (const tc of this.land.torches) if (Math.abs(tc.pos.x - p.x) < 18 && Math.abs(tc.pos.z - p.z) < 18) add(tc.pos.x, tc.pos.y, tc.pos.z, 5.4 + Math.sin(this.time * 9 + tc.seed) * 0.15);
      if (!this.cave) for (const [x, y, z] of this.land.lamps) if (Math.abs(x - p.x) < 14 && Math.abs(z - p.z) < 12) add(x, y, z, 3.1);
    }
    const open = this.prova; // o pátio de prova é claro: é pra ver os monstros
    this.pr.setNight(open ? 0 : this.cave ? 1 : night, lights, this.cssW / this.cssH, this.cave && !open ? 1 : 0);
    if (open) (this.sun.intensity = 2.5), (this.hemi.intensity = 1.9);
    this.pr.flash = 0;
    this.pr.impact = 0;
    this.pr.render(this.scene, this.camera);

    this.overlay.hero(p, this.ch.d.name, this.ch.d.hp / this.ch.stats.hpMax, this.ch.d.mp / this.ch.stats.mpMax, HERO_SCALE * 1.86, this.bubble?.text ?? "");
    this.overlay.update(dt, this.camera, this.cssW, this.cssH);
  }
  private get night() {
    const h = this.clock * 24;
    return h < 12 ? 1 - THREE.MathUtils.smoothstep(h, 5, 7.2) : THREE.MathUtils.smoothstep(h, 18.2, 20.6);
  }

  // ------------------------------------------------------------------ interface
  selectMob(id: number) {
    this.world.attack(this.world.mobs.find((m) => m.id === id) ?? null);
  }
  toggleFollow() {
    this.world.follow = !this.world.follow;
  }
  walk(x: number, z: number) {
    this.world.walkTo(x, z);
  }
  getHud(): Hud {
    const c = this.ch, d = c.d, W = this.world, me = W.me;
    const near = W.mobs.filter((m) => !m.sim.hide && m.sim.state !== "dead" && cheb(m.x, m.z, me.x, me.z) <= 9);
    const hr = this.clock * 24;
    return {
      name: d.name, cls: CLASSES[d.cls].name, level: d.level, xp: d.xp, xpNeed: c.xpNeed, hp: Math.ceil(d.hp), hpMax: c.stats.hpMax, mp: Math.floor(d.mp), mpMax: c.stats.mpMax, gold: d.gold, points: d.points,
      x: this.pos.x, z: this.pos.z, facing: this.hero.facing, area: this.area, clock: `${String(Math.floor(hr)).padStart(2, "0")}:${String(Math.floor((hr % 1) * 6) * 10).padStart(2, "0")}`, night: this.night, combat: W.combatT > 0, follow: W.follow, dead: this.dead,
      sp: d.sp, choose: c.canChoose,
      bar: d.bar.map((ref) => {
        if (!ref) return null;
        const id = ref.slice(2);
        if (ref[0] === "i") return { ref, kind: "i", id, name: tpl(id).name, mp: 0, cd: W.potCd, max: 1, n: c.count(id) };
        const s = SKILL[id], own = W.cds[id] ?? 0;
        return { ref, kind: "s", id, name: s.name, mp: skillMp(s, Math.max(1, c.skillLv(id))), cd: W.wait(id), max: own > W.gcd ? s.cd : GCD, n: c.skillLv(id) };
      }),
      cast: W.chan && { id: W.chan.id, name: SKILL[W.chan.id].name, k: W.chan.max ? W.chan.t / W.chan.max : -1 },
      buffs: W.buffs.map((b) => ({ id: b.id, name: b.name, left: b.t, max: b.max })),
      ills: ills(W),
      battle: near.sort((a, b) => cheb(a.x, a.z, me.x, me.z) - cheb(b.x, b.z, me.x, me.z) || a.id - b.id).slice(0, 8).map((m) => ({ id: m.id, kind: faceOf(m.sim.tpl), name: m.sim.tpl.name, level: m.sim.level, frac: m.sim.hp / m.sim.stats.hpMax, target: W.target === m, d: cheb(m.x, m.z, me.x, me.z) })),
      dots: [...W.mobs.filter((m: Mob) => !m.sim.hide && cheb(m.x, m.z, me.x, me.z) < 42).map((m) => ({ x: m.pos.x, z: m.pos.z, k: (m.angry ? "angry" : "mob") as "mob" })), ...this.npcs.spots().map((n) => {
        const q = this.questState(n.id);
        return { x: n.x, z: n.z, k: (q === "offer" || q === "ready" ? q : "npc") as "npc" };
      })],
      target: W.target && { id: W.target.id, kind: faceOf(W.target.sim.tpl), name: W.target.sim.tpl.name, level: W.target.sim.level, hp: Math.max(0, Math.ceil(W.target.sim.hp)), hpMax: W.target.sim.stats.hpMax, boss: !!W.target.sim.tpl.boss, rare: !!W.target.sim.tpl.rare, how: W.target.sim.tpl.how ?? "" },
      toasts: [...this.toasts],
      corpse: this.corpse && { id: this.corpse.id, name: this.corpse.name, gold: this.corpse.gold, items: this.corpse.items },
      talk: this.talk && { ...this.talk },
      quests: QUESTS.filter((q) => d.quests![q.id]).map((q) => {
        const s = d.quests![q.id], giverId = Object.keys(PEOPLE).find((k) => PEOPLE[k].quest === q)!;
        return { id: q.id, title: q.title, name: MONSTERS[q.monster].name, n: s.n, need: q.n, ready: !s.done && s.n >= q.n, done: s.done, giverId, giver: this.npcs.spots().find((n) => n.id === giverId)?.name ?? "" };
      }),
      log: this.log.slice(-60),
      banner: this.banner.t < 3.4 ? { text: this.banner.text, sub: this.banner.sub, k: this.banner.t } : null,
      warn: this.warnT > 0 ? this.warnText : "",
      version: this.version,
      fade: this.fade,
    };
  }
}
