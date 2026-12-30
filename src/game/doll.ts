import * as THREE from "three";
import { Hero } from "./hero";
import { CAVERNA_X } from "../sim/data/faixas";
import { LOOK } from "./materials";
import type { trajeDe } from "./aparencia";
import type { CharacterData } from "../sim/character";
import { tinge } from "./reforco-fx";

// O personagem fora do mundo, em pé e de frente: vira o retrato do canto da tela e o boneco da
// janela de equipamento (dá pra girar). Usa o mesmo Hero do jogo, então o que veste aqui é o que
// aparece no mapa.
const FLAT = CAVERNA_X + 200; // o material soma o relevo do mapa: na faixa das cavernas o chão é sempre plano, por maior que o mapa fique
const W = 300, H = 440;

export type FocoLuz = [cor: string, forca: number, x: number, y: number, z: number];
export interface LuzBoneco { chave: FocoLuz; contra: FocoLuz; ceu: string; chao: string; ambiente: number }
// Copiar o boneco pra janela faz a página esperar a placa acabar. Em máquina lenta, desenhar um quadro atrás do outro não deixa tempo pro clique: aqui cada
// quadro descansa o dobro do que custou, e, se ainda pesar, o desenho fica menor (`fino`). Em PC comum nada muda.
export class Ritmo {
  fino = 1;
  lento = false; // copiar um quadro custa caro nesta máquina
  private livre = 0; private pesou = 0;
  constructor(private passo: number) {}
  vez(t: number, ultimo: number) { return t - ultimo >= this.passo && performance.now() >= this.livre; }
  mede(f: () => boolean) {
    const a = performance.now(); if (!f()) return false;
    const b = performance.now(), custo = b - a; this.livre = b + (custo > 12 ? custo * 2 : 0);
    this.lento = custo > 30;
    this.pesou = custo > 70 ? this.pesou + 1 : Math.max(0, this.pesou - 0.5);
    if (this.pesou >= 3 && this.fino > 0.5) (this.fino = Math.max(0.5, this.fino * 0.75)), (this.pesou = 0);
    return true;
  }
}
export class Doll {
  private r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(12, W / H, 1, 60);
  private at = new THREE.Vector3(FLAT, 0, 0);
  hero = new Hero(this.scene);
  private ceu = new THREE.HemisphereLight("#dfe8ff", "#6a5440", 1.4);
  private chave = new THREE.DirectionalLight("#fff0d6", 2.6);
  private contra = new THREE.DirectionalLight("#9fc0ff", 1.5);

  constructor() {
    const key = this.chave, rim = this.contra, aim = new THREE.Object3D();
    aim.position.copy(this.at);
    key.target = rim.target = aim;
    key.position.set(FLAT - 5, 8, 7);
    rim.position.set(FLAT + 6, 4, -4);
    this.scene.add(this.ceu, key, rim, aim);
    this.cam.layers.enableAll();
  }
  // a luz do lugar onde ele está (a tela de criação põe a do cenário pintado)
  luz(l: LuzBoneco) {
    for (const [q, [cor, k, x, y, z]] of [[this.chave, l.chave], [this.contra, l.contra]] as const) q.color.set(cor), (q.intensity = k), q.position.set(FLAT + x, y, z);
    this.ceu.color.set(l.ceu), this.ceu.groundColor.set(l.chao), (this.ceu.intensity = l.ambiente);
  }
  // o boneco de outra pessoa, na janela de inspecionar: outro corpo na mesma cena, e só um dos dois aparece por vez
  private visita: Hero | null = null;
  private acesa = new Map<Hero, () => void>(); // o brilho do reforço, refeito depois de cada quadro
  brilha(h: Hero, f: () => void) { this.acesa.set(h, f); }
  veste(t: ReturnType<typeof trajeDe>, equip: CharacterData["equip"] = {}) { const h = (this.visita ??= new Hero(this.scene)); this.brilha(h, () => tinge(h, equip)); h.setOutfit(t.w.type, t.app, t.look, t.w.variant, t.shield, 1, !h.ready); }
  drawVisita(to: HTMLCanvasElement, yaw: number, dt: number): boolean {
    const v = this.visita, eu = this.hero;
    if (!v?.ready || this.montando) return false;
    this.hero = v, (eu.rig.group.visible = false), (v.rig.group.visible = true);
    try { return this.draw(to, yaw, dt); } finally { (this.hero = eu), (eu.rig.group.visible = true), (v.rig.group.visible = false); }
  }
  private shoot(w: number, h: number, y: number, size: number, x = 0) {
    const d = size / 2 / Math.tan(THREE.MathUtils.degToRad(6)), cut = LOOK.uCamD.value;
    this.hero.rig.group.rotation.x = 0; // a inclinação é só pra câmera de cima
    if (this.r.domElement.width !== w || this.r.domElement.height !== h) this.r.setSize(w, h, false); // mudar o tamanho refaz a tela inteira: só quando muda
    this.cam.aspect = w / h;
    this.cam.position.set(FLAT + x, y + d * 0.07, d);
    this.cam.lookAt(FLAT + x, y, 0);
    this.cam.updateProjectionMatrix();
    LOOK.uCamD.value = 0;
    this.r.render(this.scene, this.cam);
    LOOK.uCamD.value = cut;
  }
  portrait(): string {
    this.hero.facing = 0.42;
    for (let i = 0; i < 3; i++) this.hero.update(0.05, this.at, 0.42, false, false);
    this.acesa.get(this.hero)?.();
    this.shoot(176, 176, 1.66, 0.74, 0.02);
    return this.r.domElement.toDataURL();
  }
  // O Windows leva segundos pra montar o programa de vídeo de um material novo (outro cabelo, outra roupa), e quem desenha antes de ele ficar pronto
  // trava a página inteira. Aqui cada material novo é montado à parte, um por vez, e enquanto isso a janela segue com o quadro anterior.
  private feitos = new Set<string>(); private montando = false; private fim = false;
  private falta(): THREE.Mesh[] {
    const l: THREE.Mesh[] = [];
    this.scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.material && [m.material].flat().some((q) => !this.feitos.has(this.nome(m, q)))) l.push(m); });
    return l;
  }
  private nome(o: THREE.Mesh, m: THREE.Material) { return `${m.uuid}:${m.version}:${Object.keys(o.geometry?.attributes ?? {}).join()}:${(o as THREE.SkinnedMesh).isSkinnedMesh ? 1 : 0}`; }
  private async monta(l: THREE.Mesh[]) {
    this.montando = true;
    const pausa = (ms = 0) => new Promise((ok) => setTimeout(ok, ms)), r = this.r, um = r.extensions.has("KHR_parallel_shader_compile");
    try {
      for (const o of l) {
        if (this.fim) return;
        const n = r.info.programs!.length;
        r.compile({ traverse: (f: (q: THREE.Object3D) => void) => f(o), traverseVisible: () => {} } as unknown as THREE.Object3D, this.cam, this.scene);
        const p = r.info.programs!.slice(n) as unknown as { isReady(): boolean }[];
        if (p.length) for (await pausa(um ? 0 : 30); !this.fim && !p.every((q) => q.isReady()); ) await pausa(12);
        for (const m of [o.material].flat()) this.feitos.add(this.nome(o, m));
      }
    } finally { this.montando = false; }
  }
  // desenha no canvas da janela, virado pra `yaw`. Devolve false enquanto o que é novo ainda está sendo montado
  draw(to: HTMLCanvasElement, yaw: number, dt: number, foto: { w: number; h: number; y: number; alto: number } = { w: W, h: H, y: 0.99, alto: 2.2 }): boolean {
    if (this.montando) return false;
    this.hero.facing = yaw;
    this.hero.update(dt, this.at, yaw, false, false);
    this.acesa.get(this.hero)?.();
    const l = this.falta(); if (l.length) return void this.monta(l), false;
    const { w, h } = foto;
    this.shoot(w, h, foto.y, foto.alto);
    const c = to.getContext("2d")!;
    if (to.width !== w || to.height !== h) (to.width = w), (to.height = h);
    c.clearRect(0, 0, w, h);
    c.drawImage(this.r.domElement, 0, 0);
    return true;
  }
  dispose() {
    this.fim = true;
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
