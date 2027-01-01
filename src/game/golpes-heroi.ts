import { encheu, fervendo, mecanica } from "./golpes-mecanica";
import type { Aviso } from "../sim/data/mecanicas";
import type { ClassId } from "../sim/types";
import * as THREE from "three";
import { SKILL } from "@/sim/data/skills";
import { som } from "./audio";
import { aro, clarao } from "./formas-fx";
import { simbolo, FxHeroi, sorte, v, type V3 } from "./fx-heroi";
import { disco, faixa, fatia } from "../sim/formas";
import { geoOf, type GolpesFx } from "./golpes-fx";
import { aura50, cenas50, pulso50 } from "./golpes-50";
import { auraLeva2, cenasLeva2, pulsoLeva2 } from "./golpes-leva2";
import { auraClassico, cenasClassico, pulsoClassico } from "./golpes-classico";
import { auraLeva3, cenasLeva3, pulsoLeva3 } from "./golpes-leva3";
import { DOM } from "../sim/data/talentos";
import { auraBardo, cenasBardo, ecoa, estouraBardo } from "./golpes-bardo";
import { auraLadino, cenasLadino, passouRaspando, pelasCostas } from "./golpes-ladino";
import { anjoAge, cenasSuporte, estouraSuporte, type Mesa } from "./golpes-suporte";
import type { Hero } from "./hero";
import type { VFX } from "./vfx";

// O que se vê e se ouve em cada habilidade do jogador. O gesto está nos coreo-*.ts; aqui, no mesmo tempo, a luz, a
// poeira, o símbolo e o som. Tempos em segundos a partir do uso; a pancada cai quando a regra diz (0,2 s de perto).
export interface Cena {
  id: string;
  c: string; // cor da habilidade
  me: V3; // onde o jogador está agora (anda com ele)
  p: V3; // onde estava ao usar
  yaw: number;
  f: V3; // pra frente
  q: V3[]; // quadrados atingidos
  a: V3; // alvo (ou um passo à frente)
  vivo: () => V3; // onde o alvo está agora: o que crava nele anda com ele
  dur: number; // quanto dura o efeito da regra
}
const { sin, cos, PI, random: rnd } = Math;
// a casca de cada proteção: faixas na altura, faixas em volta, giro, dureza (de 1,5 pra cima vira trama)
const TRAMA: Record<string, [number, number, number, number]> = {
  pele: [22, 9, 0, 6], escudo: [9, 6, 0, 3], bencao: [0, 8, 3, 1.2], manto: [3, 14, -2, 0.9], "escudo-magico": [16, 12, 2.4, 9], veu: [2, 22, 1.2, 0.7], expiacao: [18, 0, -7, 1.4], muralha: [7, 10, 0, 7], pausa: [30, 0, 0, 1.2], anjo: [6, 10, 1.6, 0.8],
};
// cor da faísca do golpe automático: uma por arma. Habilidade usa a cor dela
const COR_ARMA: Record<string, string> = {
  greatsword: "#9cc4ff", katana: "#7fe0ff", sword: "#ffd35a", mace: "#ffb638", bow: "#a8e05a", crossbow: "#d8c06a", axe: "#ff7a3a", axes: "#ff5436",
  staff: "#b78aff", wand: "#7ab8ff", crozier: "#fff0a0", bell: "#ffdf8a", lute: "#5ae0c0", flute: "#8affa8", daggers: "#c58aff", claws: "#ff6ab0", longsword: "#8ab8ff", warhammer: "#ffc84a", shortsword: "#b07aff", halberd: "#7ad0ff", twinswords: "#a8c0ff", flail: "#ffdc6a", handbows: "#c8c85a", club: "#ff8a4a", scythe: "#c08aff", banner: "#fff0b0", scepter: "#fff0a0", maracas: "#ffb85a",
};
const alto = (p: V3, y: number) => p.clone().setY(y);

// as que não têm selo com o próprio nome usam o desenho da cena delas
const SELO_APOIO: Record<string, string> = { veu: "escudo", vela: "vela", aguia: "olho", voto: "espada", cura: "cruz", anjo: "asas", "pele-urso": "pata", fulgor: "sol", sumico: "mascara" };
export class GolpesHeroi {
  readonly fx: FxHeroi;
  private V: VFX;
  constructor(cru: VFX, private G: GolpesFx, private hero: Hero, private treme: (k: number) => void) {
    // o mesmo motor de efeitos, mas anel, clarão e casca saem sempre com o feitio da habilidade em curso (feitio.ts)
    const eu = this, troca: Partial<VFX> = {
      ring: (p, r1, dur, cor, r0, y) => cru.ring(p, r1, dur, cor, r0, y, aro(eu.atual)),
      impact: (p, forte, cor) => cru.impact(p, forte, cor, clarao(eu.atual)),
      bubble: (q, cor, dur) => cru.bubble(q, cor, dur, TRAMA[eu.atual]),
    };
    this.V = new Proxy(cru, { get: (t, k) => troca[k as keyof VFX] ?? (typeof t[k as keyof VFX] === "function" ? (t[k as keyof VFX] as () => void).bind(t) : t[k as keyof VFX]) });
    this.fx = new FxHeroi(this.V);
  }
  private atual = ""; // habilidade em curso (ou o golpe automático da arma)
  automatico() {
    this.atual = "auto-" + this.hero.weapon;
  }
  // o clarão do acerto que está caindo agora
  get batida() {
    return clarao(this.atual);
  }
  get corBatida() {
    return SKILL[this.atual]?.color ?? COR_ARMA[this.hero.weapon] ?? "#ffb27a";
  }
  update(dt: number) {
    this.fx.update(dt);
  }
  limpa() {
    this.fx.limpa();
  }
  // ponta da arma, mão esquerda e boca, no mundo
  private ponta = () => { const w = this.hero.rig.weapon; return w ? w.localToWorld(new THREE.Vector3(0, 0, this.hero.tip)) : alto(this.hero.rig.group.position, 1); };
  private mao = (s: "L" | "R" = "L") => this.hero.rig.bones["hand" + s].localToWorld(new THREE.Vector3(0, -0.1, 0));

  usa(id: string, q: V3[], me: V3, yaw: number, alvo: V3 | null, vivo?: () => V3) {
    this.frase = 0;
    this.atual = id;
    const f = v(sin(yaw), 0, cos(yaw)), s = SKILL[id];
    const a = (alvo ?? q[0] ?? me.clone().add(f)).clone().setY(0), c: Cena = { id, c: s.color, me, p: me.clone().setY(0), yaw, f, q, a, vivo: vivo ?? (() => a), dur: s.dur ?? 0 };
    som(id);
    (this.CENAS[id] ?? this.outras[id])?.(c);
  }
  // deixa prontos, um por vez e sem travar, os objetos que os golpes desta classe fazem brotar
  private quente = "";
  aquece(cls: string) {
    if (this.quente === cls) return;
    this.quente = cls;
    this.fx.corte = { paladino: 1, barbaro: 2, ladino: 3 }[cls] ?? 0;
    const l = ({ cacador: ["seta", "estrepe"], barbaro: ["carvao", "estandarte"], mago: ["gelo", "florgelo", "tufogelo", "brasa", "corrente"], clerigo: ["peso"] } as Record<string, string[]>)[cls] ?? [];
    const go = () => { const id = l.shift(); if (id && this.quente === cls) geoOf(id), setTimeout(go, 160); };
    // os desenhos (notas, clave, asas…) e o gesto do golpe automático também
    const d = { bardo: ["nota", "nota2", "nota3", "clave", "torta", "bis", "fermata", "tambor", "avante", "mascara", "roda"], clerigo: ["cruz", "sol", "asas", "vela", "balanca", "gota"], ladino: ["brecha", "adaga", "ampulheta", "gota", "olho", "mira"] }[cls] ?? [];
    const risca = () => { const id = d.shift(); if (id && this.quente === cls) simbolo(id), setTimeout(risca, 120); };
    setTimeout(risca, 1100);
    setTimeout(go, 900);
  }
  // compila os desenhos de luz antes da primeira luta
  prepara(compila: (g: THREE.Object3D) => void) {
    const g = new THREE.Group(), fx = new FxHeroi({ addTimed: (o: THREE.Object3D) => (g.add(o), o) } as unknown as VFX), o = v(), c = "#ffffff";
    fx.lua(o, 0, c), fx.lanca(o, v(1, 0, 0), c), fx.onda(o, 0, c, 3, 60, 1, 1), fx.glifo(o, "runa", c), fx.brasao(o, "@bencao", c), fx.roda(o, "@bencao", c), fx.update(1);
    compila(g);
  }
  // de onde sai o que voa: a boca do arco ou da besta, a ponta do cajado, a palma
  saida(id: string): V3 {
    const w = this.hero.rig.weapon, h = this.hero.weapon;
    if (h === "bow" && w) return w.getWorldPosition(new THREE.Vector3());
    if (["estaca", "bola", "orbe", "prisao", "agua-benta"].includes(id) || (id === "centelha" && h === "scepter")) return this.mao("L");
    return this.ponta();
  }
  // enquanto canaliza: cada uma com a sua luz
  private tique = 0;
  canal(id: string, me: V3, dt: number) {
    const { fx, V } = this, c = SKILL[id].color;
    this.tique += dt;
    if (SKILL[id].conj) {
      // a força da magia corre pro cajado, na cor dela, e o chão acende em volta
      if (rnd() < dt * 34) { const a = rnd() * 6.28, r = 0.9 + rnd() * 0.6; V.spark({ pos: v(me.x + cos(a) * r, 0.3 + rnd() * 1.6, me.z + sin(a) * r), vel: v(-cos(a) * r * 2.4, 0.9, -sin(a) * r * 2.4), color: "#ffffff", color2: c, life: 0.42, size: 4.2, drag: 0.4 }); }
      if (this.tique > 0.4) (this.tique = 0), V.ring(alto(me, 0), 0.95, 0.42, c, 0.2, 0.6), V.light(alto(me, 1.5), c, 1.6, 0.4, 5);
      return;
    }
    if (rnd() < dt * 9) V.spark({ pos: v(me.x + sorte(1.1), 0.1, me.z + sorte(0.9)), vel: v(0, 1.1, 0), color: "#ffffff", color2: c, life: 0.9, size: 2.6, drag: 0.6 });
    if (this.tique < 1) return;
    this.tique = 0;
    if (id === "socorros") fx.brasao(alto(me, -1.35).add(v(sorte(0.9), 0, 0.1)), "@socorros", c, 0.9, 0.3), som(id);
    else if (id === "retorno") fx.glifo(me, "runa", c, 1.3, 1.15, { gira: 1.2, follow: me }), fx.sobe(me, c, 16, 0.9, 2);
  }
  // o chão sente: poeira, o selo do golpe marcado na terra e, se tiver, os objetos dele brotando em volta. Cada golpe traz os seus
  private abala(p: V3, selo: string, cor: string, k = 1, o: { obj?: string; n?: number; r?: number; s?: number; dur?: number; po?: string; yaw?: number; gira?: number; vira?: (a: number) => number } = {}) {
    const { V, fx, G } = this;
    V.dustBurst(p, Math.round(14 * k), 3 * k, o.po);
    fx.glifo(p, selo, cor, 1.25 * k, 0.9, { gira: o.gira ?? 0, yaw: o.yaw ?? rnd() * 6.28 });
    for (let i = 0; i < (o.n ?? 0); i++) { const a = (i / o.n!) * 2 * PI + 0.2; G.put(o.obj!, "sobe", p.clone().add(v(cos(a) * o.r!, 0, sin(a) * o.r!)), cor, rnd() * 0.05, { s: (o.s ?? 0.8) * (0.85 + rnd() * 0.3), dur: o.dur ?? 0.85, rot: o.vira?.(a) }); }
  }
  private acerta(p: V3, cor: string, y = 0.85, forte = true) {
    if (forte) this.V.impact(alto(p, y), false, cor);
    this.fx.jorro(alto(p, y), cor, forte ? 12 : 6, forte ? 5 : 3.6);
  }

  // as cenas das outras classes ficam em arquivos próprios e usam a mesma mesa
  private get mesa(): Mesa {
    return (this.mesa0 ??= { fx: this.fx, V: this.V, ponta: this.ponta, mao: this.mao, abala: (p, selo, cor, k, o) => this.abala(p, selo, cor, k, o), objeto: (id, modo, p, cor, t, o) => this.G.put(id, modo, p, cor, t, o), acerta: (p, cor, y, forte) => this.acerta(p, cor, y, forte), treme: this.treme, arma: () => this.hero.rig.weapon, ponta0: () => this.hero.tip });
  }
  private mesa0?: Mesa;
  private outras0?: Record<string, (c: Cena) => void>;
  private get outras() {
    return (this.outras0 ??= { ...cenasSuporte(this.mesa), ...cenasBardo(this.mesa), ...cenasLadino(this.mesa), ...cenas50(this.mesa), ...cenasLeva2(this.mesa), ...cenasLeva3(this.mesa), ...cenasClassico(this.mesa) });
  }
  // Bardo: a canção que está no ar (repete a frase, baixinho, durante a luta) e o golpe que ecoou
  private frase = 0;
  cancao(id: string, me: V3, dt: number, eco: boolean, luta: boolean) {
    auraBardo(id, me, dt, eco, luta, SKILL[id].color, this.mesa);
    if (eco || !luta) return void (eco || (this.frase = 0));
    if ((this.frase += dt) > 7) (this.frase = 0), som(id, 0.3);
  }
  // a habilidade que continua (giro, brasa, totem, veneno) fez efeito de novo
  pulso(id: string, me: V3, p: V3, b: V3 | null, yaw: number, n = 0) {
    this.atual = id;
    som(id + "~");
    const cor = (SKILL[id] ?? DOM[id]).color;
    if (!pulsoClassico(id, b, cor, this.mesa) && !pulsoLeva3(id, p, b, me, yaw, cor, n, this.mesa) && !pulsoLeva2(id, p, b, me, cor, n, this.mesa)) pulso50(id, me, p, b, yaw, cor, this.mesa);
  }
  costas(p: V3) {
    pelasCostas(p, this.mesa);
  }
  triz(me: V3, b: V3) {
    som("triz");
    passouRaspando(me, b, this.mesa);
  }
  eco(p: V3) {
    som("cantiga~");
    ecoa(p, this.mesa);
  }
  // a mecânica da classe agiu, ou acabou de encher
  mec(id: Aviso | "cheia", cls: ClassId, me: V3, alvo: V3, vizinhos: V3[], cor?: string) {
    som(id === "cheia" ? `mec-cheia-${cls}` : `mec-${id}`);
    id === "cheia" ? encheu(cls, me, this.mesa) : mecanica(id, me, alvo, vizinhos, this.mesa, cor);
  }
  fervendo(me: V3, k: number, dt: number) {
    fervendo(me, k, dt, this.mesa);
  }
  // a habilidade de um chegou no outro: o selo dela em cima da cabeça e um pouco de luz subindo. Curto e baixinho, que em grupo acontece toda hora
  apoio(id: string, p: V3, meu: boolean) {
    const { fx, V } = this, c = SKILL[id].color;
    fx.brasao(p, SELO_APOIO[id] ?? "@" + id, c, 0.8, meu ? 0.56 : 0.44), fx.sobe(p, c, meu ? 12 : 8, 0.7, 1.8), V.light(alto(p, 1.1), c, meu ? 3 : 2, 0.4, 5);
    if (meu) som(id, 0.35);
  }
  anjo(me: V3) {
    som("anjo!");
    anjoAge(me, this.mesa);
  }
  private CENAS: Record<string, (c: Cena) => void> = {
    // ================================================================ Guerreiro
    brutal: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.75, de: -40, ate: 75, tilt: 62, y: 0.95, larg: 0.8, dur: 0.36 }));
      fx.em(0.2, () => (this.G.rompe(fatia(p.x, p.z, 2.7, yaw, 0.5, 0.75), { jeito: "placa", alto: 0.95, luz: c, vel: 20, dur: 1.1 }), this.G.poeira(a, 1), this.acerta(a, c), fx.jorro(alto(a, 0.2), "#dfe8f4", 14, 5, v(sin(yaw), 0.7, cos(yaw)), { grav: 9 }), this.treme(0.5)));
    },
    giro: ({ me, p, q, c }) => {
      const { fx, V } = this;
      for (let i = 0; i < 2; i++) fx.em(0.08 + i * 0.2, () => fx.lua(me, 0, i ? "#ffffff" : c, { r: 1.72 + i * 0.12, de: -60, ate: 290, y: 0.92 + i * 0.12, larg: 0.6, dur: 0.44, follow: me }));
      // o vento do giro levanta poeira em redemoinho
      for (let i = 0; i < 40; i++) fx.em(0.08 + (i / 40) * 0.45, () => { const a = i * 0.72, r = 0.7 + rnd() * 1.1; V.puff({ pos: v(me.x + cos(a) * r, 0.1 + rnd() * 0.3, me.z + sin(a) * r), vel: v(sin(a) * 3.4, 0.9, -cos(a) * 3.4), color: "#d8c8a4", color2: "#a89a78", life: 0.5, size: 4, drag: 1.4 }); });
      fx.em(0.2, () => (q.forEach((t) => this.acerta(t, c, 0.8, false)), V.ring(p, 2.1, 0.36, c, 0.5)));
      fx.em(0.44, () => V.ring(p, 2.4, 0.4, "#ffffff", 0.6));
    },
    rasteira: ({ p, yaw, a, c }) => {
      const { fx, V } = this;
      fx.em(0.13, () => fx.lua(p, yaw, c, { r: 1.7, de: -115, ate: 100, y: 0.24, larg: 0.6, dur: 0.36 }));
      for (let i = 0; i < 22; i++) fx.em(0.13 + (i / 22) * 0.12, () => { const u = yaw + (-1.9 + (i / 22) * 3.5), r = 1.2 + rnd() * 0.5; V.puff({ pos: v(p.x + sin(u) * r, 0.08, p.z + cos(u) * r), vel: v(cos(u) * 2.6, 0.9 + rnd(), -sin(u) * 2.6), color: "#cdb98e", color2: "#8a7a5a", life: 0.6, size: 5, drag: 2 }); });
      fx.em(0.2, () => (this.acerta(a, c, 0.3), fx.lascas(alto(a, 0.1), ["#7aa84a", "#5a8a3a", "#a8b86a"], 12, 2.4)));
    },
    quebra: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.em(0.14, () => fx.lua(p, yaw + 0.2, c, { r: 1.75, de: 78, ate: -120, tilt: 84, y: 0.95, larg: 0.75, dur: 0.38 }));
      // a guarda do alvo aparece e se parte
      fx.em(0.18, () => fx.brasao(a.clone().setY(-0.8), "quebrado", "#ffb37a", 0.8, 0.7));
      fx.em(0.2, () => (this.acerta(a, c, 1.05), this.V.ring(a, 1.2, 0.3, c, 0.2), fx.lascas(alto(a, 1.1), ["#c8d0dc", "#8a94a6", "#ffcf8a"], 18, 3.4, { size: 4 }), this.treme(0.3)));
    },
    investida: ({ p, f, a, c, me }) => {
      const { fx, V } = this, far = p.distanceTo(a), hit = Math.max(0.14, 0.1 + (far - 1) * 0.045);
      V.dustBurst(p, 18, 3);
      for (let i = 1; i < 4; i++) fx.em((hit * i) / 4, () => (V.afterimage(this.hero.rig, c, 0.26, 0.4), V.dustBurst(me, 5, 1.6)));
      fx.em(hit - 0.03, () => fx.lanca(alto(a, 1.0).addScaledVector(f, -1.4), f, c, 3.4, 0.7, 0.34));
      fx.em(hit, () => (this.acerta(a, c, 1), V.ring(a, 1.2, 0.3, c, 0.2), fx.jorro(alto(a, 1).addScaledVector(f, 0.4), c, 16, 7, f), this.treme(0.35)));
    },
    grito: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.brasao(me, "@grito", c, 1.15, 0.72);
      for (const t of [0.26, 0.38, 0.5]) fx.em(t, () => V.ring(me, 2.8, 0.5, t === 0.38 ? "#ffffff" : c, 0.4, 0.4));
      fx.em(0.26, () => (V.dustBurst(p, 22, 4), fx.sobe(me, c, 30, 0.9, 2.6), V.light(alto(p, 1.8), c, 4, 0.5, 8), this.treme(0.25)));
    },
    triplo: ({ p, yaw, f, a, c }) => {
      const { fx } = this;
      fx.em(0.15, () => fx.lua(p, yaw, c, { r: 1.7, tilt: 16, y: 0.95, dur: 0.28 }));
      fx.em(0.2, () => this.acerta(a, c, 0.7, false));
      fx.em(0.35, () => fx.lua(p, yaw, c, { r: 1.75, de: 95, ate: -95, tilt: -14, y: 1.0, dur: 0.28 }));
      fx.em(0.4, () => this.acerta(a, c, 0.95, false));
      fx.em(0.57, () => fx.lanca(alto(p, 1.05).addScaledVector(f, 0.35), f, "#ffffff", 3, 0.75, 0.36));
      fx.em(0.6, () => (this.acerta(a, c, 1.05), this.V.ring(a, 1.2, 0.3, c, 0.2), this.treme(0.3)));
    },
    fio: ({ me, c }) => {
      const { fx, V } = this, w = this.hero.rig.weapon;
      // o brilho corre do cabo até a ponta, junto com a palma
      for (let i = 0; i < 26; i++) fx.em(0.24 + (i / 26) * 0.32, () => { if (!w) return; const p = w.localToWorld(new THREE.Vector3(0, 0, 0.15 + (i / 26) * (this.hero.tip - 0.15))); V.spark({ pos: p, vel: v(sorte(0.6), 0.6, sorte(0.6)), color: "#ffffff", color2: c, life: 0.5, size: 4.6, drag: 1 }), V.spark({ pos: p, vel: v(sorte(3), 1.6, sorte(3)), color: "#fff6d0", color2: "#ffb04a", life: 0.25, size: 2.4, drag: 1, gravity: 8 }); });
      fx.em(0.57, () => (V.impact(this.ponta(), true, c), fx.jorro(this.ponta(), c, 12, 2.4), fx.brasao(me, "@fio", c, 0.9, 0.66)));
    },
    linha: ({ p, q, f, c }) => {
      const { fx, V } = this;
      fx.em(0.15, () => fx.lua(p.clone().addScaledVector(f, 0.35), Math.atan2(f.x, f.z), c, { r: 2.3, de: -100, ate: 62, tilt: 88, y: 1.0, larg: 1, dur: 0.34 }));
      fx.em(0.18, () => (this.treme(0.45), V.wave(alto(p, 0.6), f, c, 1.25).dur = 0.36));
      // o piso racha da ponta da lâmina até o fim do alcance, e as placas vão levantando atrás do corte
      fx.em(0.18, () => this.G.rompe(faixa(p.x, p.z, Math.atan2(f.x, f.z), q.length + 0.5, 1.4), { jeito: "placa", alto: 1.3, luz: c, vel: 19, dur: 1.35, pedras: 18 }));
      q.forEach((t, i) => fx.em(0.18 + i * 0.05, () => (fx.jorro(alto(t, 0.3), c, 8, 5, v(0, 1, 0)), this.G.poeira(t, 1.4))));
    },
    ombro: ({ p, yaw, f, a, c, me }) => {
      const { fx, V } = this;
      V.dustBurst(p, 12, 2.4);
      for (const t of [0.08, 0.15]) fx.em(t, () => V.afterimage(this.hero.rig, c, 0.2, 0.35));
      fx.em(0.2, () => (this.acerta(a, c, 1), fx.onda(alto(me, 1), yaw, c, 2.2, 50, 1, 2), fx.fumaca(alto(a, 0.7), "#e0d2b0", 14, 1.4, 6, { dir: f.clone().multiplyScalar(4) }), this.treme(0.4)));
    },
    pele: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.26, () => (fx.glifo(p, "@pele", c, 1.3, 1.1, { gira: 0, follow: me }), V.dustBurst(p, 18, 2.8), V.ring(p, 1.8, 0.4, c, 0.2), this.treme(0.3)));
      // lascas de ferro sobem e fecham no corpo
      for (let i = 0; i < 30; i++) fx.em(0.28 + rnd() * 0.25, () => { const a = rnd() * 2 * PI; V.puff({ pos: v(me.x + cos(a) * 1.0, 0.1, me.z + sin(a) * 1.0), vel: v(-cos(a) * 1.8, 2.4 + rnd() * 1.6, -sin(a) * 1.8), color: i % 3 ? "#aab4c4" : "#6a7488", color2: "#dfe8f4", life: 0.55, size: 4, drag: 0.4 }); });
      fx.em(0.58, () => (V.bubble(me, "#b8c8dc", 0.9), fx.brasao(me, "@pele", "#c8d4e4", 0.95, 0.7), V.light(alto(p, 1), "#dfe8f4", 4, 0.4, 6)));
    },
    abalo: ({ p, c, f }) => {
      const { fx, V } = this;
      fx.em(0.08, () => V.dustBurst(p, 8, 1.6));
      fx.em(0.32, () => (this.G.rompe(disco(p.x, p.z, 2.45), { jeito: "placa", alto: 1.15, luz: c, vel: 13, dur: 1.5, pedras: 16 }), this.G.poeira(p, 2.2), V.ring(p, 2.9, 0.45, "#ffffff", 0.3), fx.jorro(alto(p, 0.3).addScaledVector(f, 0.4), c, 22, 5, v(0, 1, 0)), this.treme(0.75)));
    },

    // ================================================================ Paladino
    sagrado: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.junta(this.ponta, c, 0.14, 16, 0.9);
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.7, de: -85, ate: 70, tilt: 86, y: 0.98, larg: 0.8, dur: 0.36 }));
      fx.em(0.2, () => (this.acerta(a, c), fx.glifo(a, "@sagrado", c, 1.1, 0.75, { gira: 0, yaw }), fx.lanca(alto(a, 3), v(0, -1, 0), "#ffe07a", 3, 0.5, 0.4), fx.sobe(a, c, 14, 0.5, 2.4), this.treme(0.3)));
    },
    consagrar: ({ p, c, dur, me }) => {
      const { fx, V } = this;
      fx.em(0.24, () => {
        fx.glifo(p, "sol", c, 1.7, dur, { gira: 0.35 });
        V.ring(p, 2.3, 0.5, "#ffffff", 0.3), V.light(alto(p, 1), c, 4, 0.6, 7), fx.sobe(p, c, 34, 1.5, 2.2), this.treme(0.2);
        for (let t = 0.3; t < dur - 0.4; t += 0.11) fx.em(t, () => fx.sobe(p, c, 2, 1.6, 1.1, { life: 1 }));
      });
      fx.em(0.05, () => fx.brasao(me, "sol", c, 0.7, 0.5));
    },
    pancada: ({ me, yaw, f, a, c }) => {
      const { fx, V } = this;
      fx.em(0.2, () => {
        const s = alto(me, 1.1).addScaledVector(f, 0.75);
        this.acerta(a, "#fff4c8", 1.05), fx.onda(me, yaw, c, 2.1, 46, 1.15, 2), fx.jorro(s, "#ffd070", 20, 5.5, f), this.treme(0.4);
        // estrelas em volta da cabeça de quem levou
        for (let i = 0; i < 3; i++) fx.em(0.05 + i * 0.07, () => V.spark({ pos: alto(a, 1.6).add(v(cos(i * 2.1) * 0.4, 0, sin(i * 2.1) * 0.4)), vel: v(-sin(i * 2.1) * 1.6, 0.2, cos(i * 2.1) * 1.6), color: "#ffffff", color2: "#ffe27a", life: 0.7, size: 7, drag: 0.6 }));
      });
    },
    arremesso: ({ p, yaw, c }) => {
      const { fx, V } = this;
      fx.em(0.09, () => (fx.lua(p, yaw, c, { r: 1.2, de: -70, ate: 80, tilt: -12, y: 1.15, larg: 0.45, dur: 0.26 }), V.dustBurst(p, 6, 1.4)));
    },
    cura: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.glifo(p, "cruz", c, 1.25, 1.1, { gira: 0.25, follow: me });
      for (let i = 0; i < 46; i++) fx.em(0.1 + (i / 46) * 0.7, () => { const a = i * 0.62, r = 0.95 - i * 0.012; V.spark({ pos: v(me.x + cos(a) * r, 0.1 + (i / 46) * 1.4, me.z + sin(a) * r), vel: v(-sin(a) * 1.1, 1.0, cos(a) * 1.1), color: "#ffffff", color2: i % 3 ? "#9cffb0" : "#ffe9a0", life: 0.6, size: 4, drag: 0.8 }); });
      for (let i = 0; i < 3; i++) fx.em(0.35 + i * 0.16, () => fx.brasao(alto(me, -1.3).add(v(sorte(1), i * 0.35, 0.1)), "mais", "#8affa0", 0.7, 0.24));
      fx.em(0.6, () => (V.light(alto(me, 1.4), "#c8ffb0", 4, 0.6, 7), fx.sobe(me, "#fff0b0", 18, 0.6, 2.6)));
    },
    escudo: ({ me, p, yaw, f, c, dur }) => {
      const { fx, V } = this;
      fx.em(0.26, () => {
        V.bubble(me, c, Math.max(0.6, dur - 0.26)), V.ring(p, 2, 0.45, c, 0.3), fx.brasao(me, "escudo", c, 0.95, 0.72), V.light(alto(p, 1.4), c, 4, 0.4, 7);
        fx.jorro(alto(p, 1.4).addScaledVector(f, 0.5), c, 20, 3.4), fx.onda(me, yaw, c, 1.7, 60, 1.1, 1);
      });
    },
    julgamento: ({ a, c, p }) => {
      const { fx, V } = this;
      fx.glifo(a, "@julgamento", c, 1.35, 0.95, { gira: 0, yaw: PI });
      fx.junta(this.ponta, c, 0.12, 12, 0.7);
      fx.espadaDoCeu(a, "#ffcf5a", 0.2, 0.55);
      fx.em(0.2, () => (V.light(alto(a, 1.5), "#ffcf5a", 7, 0.5, 9), V.dustBurst(a, 14, 3.2), this.acerta(a, c, 0.6), fx.sobe(a, c, 20, 0.6, 3), this.treme(0.55), V.ring(p, 1, 0.3, c, 0.2)));
    },
    fulgor: ({ me, c }) => {
      const { fx, V } = this, w = this.hero.rig.weapon;
      // risca no aço: chuva de faíscas; depois o fogo toma a lâmina
      for (let i = 0; i < 9; i++) fx.em(0.17 + i * 0.018, () => fx.jorro(this.mao("L").add(v(0, 0.12, 0)), "#ffb03a", 5, 4.5, undefined, { size: 2.6, grav: 11 }));
      for (let i = 0; i < 40; i++) fx.em(0.32 + (i / 40) * 0.4, () => { if (w) V.spark({ pos: w.localToWorld(new THREE.Vector3(sorte(0.08), sorte(0.08), 0.15 + rnd() * (this.hero.tip - 0.15))), vel: v(sorte(0.6), 1.6 + rnd(), sorte(0.6)), color: "#fff6c0", color2: "#ff7a1a", life: 0.5, size: 5, drag: 1 }); });
      fx.em(0.5, () => (V.light(this.ponta(), c, 4, 0.6, 7), fx.brasao(me, "chama", c, 0.9, 0.62), V.ring(me, 1.6, 0.45, c, 0.2)));
    },
    aurora: ({ p, yaw, f, q, c, me }) => {
      const { fx, V } = this;
      fx.em(0.13, () => (fx.lua(p, yaw, c, { r: 1.75, de: 95, ate: -110, tilt: -8, y: 1.05, larg: 0.8, dur: 0.4 }), fx.onda(me, yaw, c, 3.4, 58, 0.9, 3)));
      for (let i = -2; i <= 2; i++) fx.em(0.15 + (2 - i) * 0.018, () => fx.lanca(alto(p, 1).addScaledVector(f, 0.4), f.clone().applyAxisAngle(v(0, 1, 0), i * 0.3), i % 2 ? "#ffc85a" : "#fff0b0", 3.2, 0.5, 0.4));
      q.forEach((t) => fx.em(0.1 + t.distanceTo(p) * 0.06, () => (fx.jorro(alto(t, 0.4), c, 6, 3, v(0, 1, 0)), V.ring(t, 0.66, 0.28, c, 0.15))));
    },
    graca: ({ f, a, c, me }) => {
      const { fx, V } = this;
      fx.em(0.17, () => fx.lanca(alto(a, 2.3).addScaledVector(f, -0.9), v(f.x * 0.42, -1, f.z * 0.42), c, 2.5, 0.7, 0.34));
      fx.em(0.2, () => (this.acerta(a, c, 0.8), fx.glifo(a, "@graca", "#c8ffb0", 0.95, 0.7, { gira: 0.4 }), this.treme(0.25)));
      // a luz sai da ferida e volta pra quem bateu
      for (let i = 0; i < 26; i++) fx.em(0.24 + rnd() * 0.26, () => { const s = alto(a, 0.4 + rnd() * 0.9).add(v(sorte(0.8), 0, sorte(0.8))); V.spark({ pos: s, vel: alto(me, 1).sub(s).multiplyScalar(2.3).add(v(sorte(0.8), 0.9, sorte(0.8))), color: "#ffffff", color2: "#8affa0", life: 0.5, size: 4, drag: 0.4 }); });
      fx.em(0.58, () => (V.ring(me, 1.4, 0.45, "#8affa0", 0.3), fx.sobe(me, "#8affa0", 16, 0.5, 2.2)));
    },
    bencao: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.3, () => (fx.roda(me, "@bencao", c, 4, 1.5, 0.95, 0.95, 0.46), V.ring(p, 2, 0.5, c, 0.3), V.dustBurst(p, 10, 2), V.bubble(me, c, 1.1), V.light(alto(p, 1), c, 4, 0.5, 6), this.treme(0.18)));
      fx.em(0.36, () => fx.sobe(me, c, 22, 0.9, 1.8));
    },
    clarao: ({ me, p, q, c }) => {
      const { fx, V } = this;
      fx.junta(() => alto(me, 1), c, 0.15, 24, 1.2, 4);
      fx.em(0.2, () => {
        V.impact(alto(me, 1.1), true, "#ffffff"), V.ring(p, 2.7, 0.45, "#ffffff", 0.3), V.ring(p, 2, 0.6, c, 0.2, 0.9), V.light(alto(p, 1.3), "#fff6d8", 9, 0.5, 10), this.treme(0.4);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; fx.lanca(alto(me, 1).add(v(cos(a) * 0.35, 0, sin(a) * 0.35)), v(cos(a), 0.12, sin(a)), i % 2 ? c : "#fff0c0", 2.2, 0.3, 0.4); }
        q.forEach((t) => fx.jorro(alto(t, 0.6), c, 5, 3));
      });
    },

    // ================================================================ Caçadora
    certeiro: ({ f, a, c, me }) => {
      const { fx, V } = this, d = me.distanceTo(a), fly = 0.24 + d * 0.045, boca = () => alto(me, 1.22).addScaledVector(f, 0.75);
      fx.junta(boca, c, 0.14, 16, 0.7);
      fx.em(0.17, () => (fx.lanca(boca(), alto(a, 0.8).sub(boca()), c, d + 0.4, 0.55, 0.3), V.ring(boca(), 0.5, 0.2, c, 0.1, 1.2), fx.fumaca(boca(), "#f0ead0", 8, 0.6, 4, { dir: f.clone().multiplyScalar(-1.6) })));
      fx.em(fly, () => (this.acerta(a, c), fx.glifo(a, "@certeiro", c, 0.95, 0.6, { gira: 2 }), this.treme(0.25)));
    },
    chuva: ({ a, f, c, me, dur }) => {
      const { fx, V } = this;
      fx.glifo(a, "@chuva", c, 2.6, dur + 0.2, { gira: 0.4, op: 0.75 });
      fx.em(0.22, () => { for (let i = -1; i <= 1; i++) fx.lanca(alto(me, 1.9).addScaledVector(f, 0.35), v(f.x * 0.4 + i * 0.18, 1, f.z * 0.4), c, 4, 0.34, 0.36); V.impact(alto(me, 1.9).addScaledVector(f, 0.35), false, c); });
      // flecha de guerra: vem de onde a Caçadora está, de ponta, e fica fincada no mesmo ângulo, até o chão virar paliteiro
      for (let t = 0.3, i = 0; t < dur - 0.35; t += 0.055, i++) fx.em(t, () => { const u = i * 2.4 + sorte(0.4), k = 2.65 * Math.sqrt((i % 11) / 11 + 0.04), at = v(a.x + cos(u) * k, 0, a.z + sin(u) * k); this.G.put("seta", "cai", at, c, 0, { s: 1.55 + rnd() * 0.35, dur: 1.4, tomba: 0.4 + sorte(0.07), rot: Math.atan2(-f.x, -f.z) + sorte(0.16), raiz: false }), i % 2 || fx.em(0.36, () => this.G.poeira(at, 0.5)); });
    },
    perna: ({ a, c, me, f }) => {
      const { fx, V } = this, fly = 0.24 + me.distanceTo(a) * 0.045;
      fx.em(0.17, () => fx.fumaca(alto(me, 0.6).addScaledVector(f, 0.7), "#d8c8a4", 6, 0.6, 4));
      fx.em(fly, () => (this.acerta(a, c, 0.3, false), V.ring(a, 0.8, 0.5, c, 0.9), V.ring(a, 0.6, 0.6, "#c0392b", 0.8), fx.lascas(alto(a, 0.3), ["#a8322a", "#c8503a"], 9, 2, { size: 3 })));
    },
    perfurante: ({ p, q, f, c }) => {
      const { fx, V } = this;
      fx.em(0.17, () => (fx.lanca(alto(p, 1.1).addScaledVector(f, 0.6), f, c, q.length + 1.2, 0.8, 0.42), V.impact(alto(p, 1.1).addScaledVector(f, 0.8), true, c), fx.fumaca(alto(p, 0.3), "#e0d4b4", 10, 1.4, 5), this.treme(0.25)));
      for (const s of [1, -1]) fx.em(0.2, () => fx.lanca(alto(p, 0.75).add(v(f.z * s, 0, -f.x * s)), f, c, q.length + 0.6, 0.5, 0.36));
      q.forEach((t, i) => fx.em(0.18 + i * 0.05, () => (V.ring(t, 1.45, 0.3, c, 0.1, 0.85), fx.jorro(alto(t, 0.85), c, 6, 4, f), V.dustBurst(t, 6, 2.2))));
    },
    recuo: ({ p, f, me }) => {
      const { fx, V } = this;
      V.dustBurst(p, 18, 2.8), V.ring(p, 1.3, 0.3, "#e8dcc0", 0.2);
      fx.lascas(alto(p, 0.6), ["#e8e0c8", "#8ab86a", "#c8b890"], 14, 1.6, { grav: 2, life: 1, dir: f.clone().multiplyScalar(-0.8) });
      for (let i = 0; i < 4; i++) fx.em(0.05 + i * 0.07, () => V.afterimage(this.hero.rig, "#a8e08a", 0.24, 0.3));
      fx.em(0.36, () => V.dustBurst(me, 12, 2));
    },
    // as flechas saem no alto do pulo, abertas, e riscam o chão até onde você estava
    "recuo-leque": ({ p, f, me, c }) => {
      const { fx, V } = this, yaw = Math.atan2(f.x, f.z);
      V.dustBurst(p, 14, 2.4), V.ring(p, 1.2, 0.3, "#e8dcc0", 0.16);
      for (let i = 0; i < 3; i++) fx.em(0.05 + i * 0.07, () => V.afterimage(this.hero.rig, c, 0.22, 0.28));
      fx.em(0.2, () => { V.light(alto(me, 1.7), c, 2.8, 0.2, 6); for (let i = -3; i <= 3; i++) { const w = yaw + i * 0.3, d = v(Math.sin(w), -0.34, Math.cos(w)); fx.lanca(alto(me, 1.75).addScaledVector(d, 0.4), d, i % 2 ? "#ffffff" : c, 4.4, 0.1, 0.26); } });
      for (let i = -3; i <= 3; i++) fx.em(0.34 + Math.abs(i) * 0.015, () => { const w = yaw + i * 0.3, o = p.clone().add(v(Math.sin(w) * 2.7, 0, Math.cos(w) * 2.7)); fx.jorro(alto(o, 0.15), i % 2 ? "#ffffff" : c, 6, 2.6, v(Math.sin(w), 0.5, Math.cos(w))), V.ring(o, 0.5, 0.26, c, 0.1, 0.8), V.dustBurst(o, 4, 1.4); });
      fx.em(0.38, () => V.dustBurst(me, 10, 1.8));
    },
    // a mira se acende nos olhos de quem caça: o círculo fecha em volta, risca o chão e sobe com ele
    marca: ({ me, c, f }) => {
      const { fx, V } = this, olho = () => alto(me, 1.62).addScaledVector(f, 0.22);
      for (let i = 0; i < 26; i++) fx.em(0.08 + (i / 26) * 0.44, () => { const a = i * 0.62, r = 1.3 - i * 0.045, o = olho(); V.spark({ pos: v(o.x + cos(a) * r, o.y + sin(a * 2) * 0.12, o.z + sin(a) * r), color: "#ffffff", color2: c, life: 0.4, size: 5, drag: 0 }); });
      fx.em(0.12, () => fx.glifo(me, "mira", c, 1.9, 1.3, { gira: 0.9 }));
      fx.em(0.55, () => (fx.brasao(me, "mira", c, 1.3, 0.7), V.ring(me, 1.7, 0.4, c, 0.2), V.light(olho(), c, 5, 0.4, 7), fx.lanca(olho(), f, c, 3.4, 0.3, 0.34), fx.sobe(me, c, 16, 0.7, 1.7)));
    },
    trio: ({ f, a, c, me }) => {
      const { fx, V } = this, fly = 0.24 + me.distanceTo(a) * 0.045;
      for (let i = 0; i < 3; i++) {
        fx.em(0.17 + i * 0.2, () => (V.impact(alto(me, 1.22).addScaledVector(f, 0.8), false, c), fx.lanca(alto(me, 1.22).addScaledVector(f, 0.6), f, c, 2.2, 0.26, 0.2)));
        fx.em(fly + i * 0.2, () => this.acerta(a, c, 0.6 + i * 0.22, i === 2));
      }
    },
    aguia: ({ me, c, p }) => {
      const { fx, V } = this;
      fx.em(0.16, () => fx.brasao(me, "olho", c, 1.15, 0.75));
      fx.em(0.3, () => (V.ring(p, 5.5, 0.9, c, 0.6), V.light(alto(p, 1.8), c, 3, 0.6, 7)));
      // penas em volta, descendo em espiral
      for (let i = 0; i < 26; i++) fx.em(0.1 + i * 0.026, () => { const a = i * 0.9, r = 0.8; V.puff({ pos: v(me.x + cos(a) * r, 2.1 - i * 0.04, me.z + sin(a) * r), vel: v(-sin(a) * 2, -0.5, cos(a) * 2), color: i % 2 ? "#f0dca8" : "#b8894a", life: 0.8, size: 4, drag: 0.8 }); });
    },
    explosiva: ({ me, f, c }) => {
      const { fx, V } = this, boca = () => alto(me, 1.35).addScaledVector(f, 0.7);
      for (let i = 0; i < 10; i++) fx.em(i * 0.016, () => fx.jorro(boca(), "#ff8a2a", 3, 1.6, v(0, 1, 0), { grav: 0 }));
      fx.em(0.17, () => (V.impact(boca(), true, c), fx.fumaca(boca(), "#6a5a50", 10, 0.8, 6, { dir: f.clone().multiplyScalar(-2) })));
    },
    veneno: ({ me, f, a, c }) => {
      const { fx, V } = this, fly = 0.24 + me.distanceTo(a) * 0.045;
      for (let i = 0; i < 10; i++) fx.em(i * 0.015, () => V.puff({ pos: alto(me, 0.95).addScaledVector(f, 0.6), vel: v(sorte(0.6), -0.8, sorte(0.6)), color: "#9ae05a", color2: "#4a8a2a", life: 0.4, size: 3.4, drag: 0.6, gravity: 5 }));
      fx.em(fly, () => {
        this.acerta(a, c, 0.8, false), fx.fumaca(alto(a, 0.5), "#8ad04a", 22, 1.3, 8, { cor2: "#3a6a28", life: 1.1, r: 0.6 }), V.ring(a, 1.1, 0.5, c, 0.3);
        for (let i = 0; i < 9; i++) fx.em(0.2 + i * 0.14, () => fx.fumaca(alto(a, 0.4), "#a8e86a", 2, 0.4, 5, { sobe: 1.4, r: 0.4, cor2: "#4a8a2a" }));
      });
    },
    espinhos: ({ q, p }) => {
      const { fx, V } = this, t = q[0] ?? p;
      for (const s of [0.28, 0.5]) fx.em(s, () => (fx.jorro(alto(t, 0.25), "#ffe0a0", 8, 2.6, undefined, { size: 2.4, grav: 9 }), V.dustBurst(t, 7, 1.4), fx.lascas(alto(t, 0.1), ["#6a8a3a", "#8a7a52"], 6, 1.5)));
      fx.em(0.5, () => V.ring(t, 0.8, 0.35, "#e8c890", 0.2));
    },
    sumico: ({ me, p }) => {
      const { fx, V } = this;
      for (let i = 0; i < 44; i++) fx.em(0.06 + (i / 44) * 0.3, () => { const a = i * 0.7, r = 0.9 - (i / 44) * 0.5; V.puff({ pos: v(me.x + cos(a) * r, 0.15 + (i / 44) * 1.5, me.z + sin(a) * r), vel: v(-sin(a) * 2.4, 0.3, cos(a) * 2.4), color: i % 3 ? "#8468d8" : "#d4c4ff", color2: "#5a40a8", life: 0.7, size: i % 3 ? 7 : 4.5, drag: 1.8 }); });
      fx.em(0.36, () => (fx.nevoa(alto(p, 0.7), "#d4c4ff", "#7258c8", 24, 2.2, 9, { r: 0.5, life: 0.8 }), V.light(alto(p, 1), "#a08aff", 2.6, 0.35, 6), V.ring(p, 1.8, 0.4, "#7a6ab0", 0.3), fx.lascas(alto(p, 1), ["#7a62d0", "#b8a4f8"], 12, 2, { grav: 2.5, life: 1.1 })));
    },

    // ================================================================ Bárbaro
    machadada: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.7, de: -110, ate: 68, tilt: 90, y: 1.0, larg: 0.95, dur: 0.38 }));
      fx.em(0.2, () => (this.G.rompe(faixa(p.x, p.z, yaw, 2.5, 0.8, 0.7), { jeito: "torrao", alto: 1.25, luz: c, vel: 26, dur: 1.2, pedras: 9 }), this.G.poeira(a, 1.2, "#b8a084"), this.acerta(a, c, 0.6), fx.lascas(alto(a, 0.2), ["#6a5c4c", "#9a8a72", "#4a4038"], 18, 4.4, { size: 5 }), this.treme(0.65)));
    },
    ceifada: ({ p, yaw, q, c }) => {
      const { fx } = this;
      fx.em(0.15, () => (fx.lua(p, yaw, c, { r: 1.85, de: -125, ate: 140, y: 0.92, larg: 0.95, dur: 0.44 }), fx.lua(p, yaw, "#ffffff", { r: 1.55, de: -110, ate: 120, y: 0.8, larg: 0.4, dur: 0.34 })));
      q.forEach((t, i) => fx.em(0.18 + i * 0.04, () => (this.acerta(t, c, 0.85, i === 1), fx.lascas(alto(t, 0.8), ["#b8281e", "#e0503a"], 8, 2.6))));
      fx.em(0.22, () => (this.V.dustBurst(p, 14, 3.4), this.treme(0.35)));
    },
    berro: ({ me, yaw, f, c, p }) => {
      const { fx, V } = this;
      fx.em(0.18, () => (fx.onda(alto(me, 1.3).addScaledVector(f, 0.3), yaw, c, 4.6, 52, 1.3, 5), fx.fumaca(alto(p, 0.15).addScaledVector(f, 0.8), "#d8c49a", 26, 1.4, 6, { dir: f.clone().multiplyScalar(5), r: 0.8 }), this.treme(0.45)));
      for (const t of [0.3, 0.42]) fx.em(t, () => V.ring(me, 3.6, 0.5, c, 0.5));
    },
    "machado-voa": ({ p, q, yaw, c, me, f }) => {
      const { fx, V } = this;
      fx.em(0.12, () => fx.lua(p, yaw, c, { r: 1.5, de: -90, ate: 45, tilt: 82, y: 1.1, larg: 0.6, dur: 0.28 }));
      // o vento do machado varre três quadrados, na ida e na volta
      const vento = (t: V3, em: number) => fx.em(em, () => (V.ring(t, 1.45, 0.28, c, 0.25, 0.8), V.dustBurst(t, 6, 2.4)));
      q.forEach((t, i) => (vento(t, 0.18 + i * 0.05), vento(t, 0.28 + (q.length * 2 - i) * 0.07)));
      fx.em(0.16, () => (V.dustBurst(p, 8, 1.8), fx.fumaca(alto(me, 1).addScaledVector(f, 0.7), "#f0e2c8", 8, 0.8, 5)));
    },
    salto: ({ p }) => {
      const { fx, V } = this;
      fx.em(0.07, () => (V.dustBurst(p, 22, 3.2), V.ring(p, 1.4, 0.3, "#e8dcc0", 0.2)));
      for (let i = 0; i < 4; i++) fx.em(0.14 + i * 0.06, () => V.afterimage(this.hero.rig, "#ff8a4a", 0.22, 0.32));
    },
    furia: ({ me, c, p }) => {
      const { fx, V } = this;
      for (const t of [0.22, 0.42]) fx.em(t, () => (V.ring(me, 1.4, 0.3, c, 0.3, 1.1), V.impact(alto(me, 1.25), false, c), this.treme(0.2)));
      fx.em(0.58, () => {
        fx.brasao(me, "@furia", c, 1.05, 0.78), V.ring(p, 2.6, 0.45, c, 0.3), V.light(alto(p, 1.2), c, 5, 0.6, 8), this.treme(0.35);
        for (let i = 0; i < 6; i++) fx.em(i * 0.05, () => fx.sobe(me, "#ff3a1a", 9, 0.75, 3, { branco: "#ffd070", size: 5, life: 0.55 }));
      });
    },
    dilacerar: ({ a, yaw, f, c, me }) => {
      const { fx, V } = this, s = v(cos(yaw), 0, -sin(yaw));
      fx.em(0.2, () => (this.acerta(a, c, 0.95), this.treme(0.25)));
      // três rasgos que se abrem
      for (let i = -1; i <= 1; i++) fx.em(0.24 + (i + 1) * 0.03, () => fx.lanca(alto(a, 1.45).addScaledVector(s, 0.7).addScaledVector(f, i * 0.32), v(-s.x * 1.4, -0.75, -s.z * 1.4), "#ff2a1a", 1.7, 0.3, 0.4));
      fx.em(0.32, () => { for (let i = 0; i < 26; i++) { const d = alto(me, 0.6).sub(alto(a, 0.8)).normalize().multiplyScalar(2 + rnd() * 3).add(v(sorte(2.4), 1 + rnd() * 2, sorte(2.4))); V.puff({ pos: alto(a, 0.85), vel: d, color: i % 3 ? "#a8181c" : "#d83a2a", color2: "#5a0c10", life: 0.6, size: 4.4, drag: 0.8, gravity: 9 }); } });
    },
    "sede-guerra": ({ me, c, p }) => {
      const { fx, V } = this;
      // o vermelho sobe do chão até a lâmina e desce pra boca
      for (let i = 0; i < 40; i++) fx.em(0.1 + (i / 40) * 0.42, () => { const a = rnd() * 2 * PI, s = v(me.x + cos(a) * 1.4, 0.1, me.z + sin(a) * 1.4), d = alto(me, 2).sub(s).multiplyScalar(2.1); V.spark({ pos: s, vel: d, color: "#ff8a7a", color2: "#d8101a", life: 0.46, size: 4.6, drag: 0 }); });
      fx.em(0.5, () => (fx.brasao(me, "gota", "#ff4a3a", 1, 0.62), V.ring(p, 1.8, 0.5, c, 0.3), V.light(alto(p, 1.8), "#ff3a2a", 4, 0.5, 6)));
    },
    frenesi: ({ p, yaw, a, c }) => {
      const { fx, V } = this;
      const L: [number, number, number, number][] = [[-95, 95, 26, 1.6], [95, -95, -20, 1.65], [-100, 62, 88, 1.75], [-120, 300, 0, 1.85]];
      L.forEach(([de, ate, tilt, r], i) => (fx.em(0.15 + i * 0.2, () => fx.lua(p, yaw, i % 2 ? "#ffb04a" : c, { r, de, ate, tilt, y: 0.95, larg: 0.6 + i * 0.1, dur: 0.3 + (i === 3 ? 0.1 : 0) })), fx.em(0.2 + i * 0.2, () => (this.acerta(a, c, 0.7 + (i % 2) * 0.3, i === 3), this.treme(0.15 + i * 0.1)))));
      fx.em(0.8, () => (V.ring(a, 1.5, 0.35, c, 0.2), fx.glifo(a, "@frenesi", c, 1.2, 0.8, { gira: 0, yaw: yaw + 0.5 }), V.dustBurst(a, 14, 3)));
    },
    "totem-brasa": ({ p, q, c }) => {
      const { fx, V } = this, t = q[0] ?? p;
      fx.em(0.21, () => (this.abala(t, "@totem-brasa", "#ff7a2a", 0.95, { obj: "carvao", n: 5, r: 1.2, s: 1.6, dur: 1.6, yaw: 0 }), this.treme(0.4), V.ring(t, 2.8, 0.6, c, 0.4)));
      for (let i = 0; i < 14; i++) fx.em(0.2 + i * 0.02, () => { const a = (i / 14) * 2 * PI; fx.jorro(v(t.x + cos(a) * 0.7, 0.15, t.z + sin(a) * 0.7), "#ff6a1a", 5, 3, v(0, 1, 0), { branco: "#fff0a0", grav: 0, size: 5 }); });
    },
    "pele-urso": ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.24, () => (fx.brasao(me, "pata", c, 1.25, 0.85), fx.glifo(p, "pata", c, 1.2, 1.1, { gira: 0, follow: me })));
      for (const t of [0.5, 0.78]) fx.em(t, () => (V.dustBurst(p, 20, 3.4), V.ring(p, 1.9, 0.35, c, 0.3), this.treme(0.35)));
      for (let i = 0; i < 30; i++) fx.em(0.14 + rnd() * 0.5, () => fx.fumaca(alto(me, 0.6), i % 2 ? "#7a5230" : "#a8764a", 1, 0.9, 7, { sobe: 1.4, r: 0.6 }));
    },
    rugido: ({ me, p, q, c }) => {
      const { fx, V } = this;
      fx.em(0.2, () => (fx.glifo(p, "@rugido", c, 1.85, 0.95, { gira: 0 }), fx.brasao(me, "@rugido", c, 0.9, 0.66), V.dustBurst(p, 34, 5), this.treme(0.7), q.forEach((t) => fx.fumaca(alto(t, 0.15), "#d8c49a", 2, 1.2, 6, { dir: t.clone().sub(p).setY(0).multiplyScalar(1.6) }))));
      for (let i = 0; i < 4; i++) fx.em(0.2 + i * 0.09, () => (fx.onda(alto(me, 1), 0, i % 2 ? "#fff0d8" : c, 3.4, 180, 0.9, 1), V.ring(me, 3, 0.45, c, 0.4)));
    },

    // ================================================================ Mago
    dardo: ({ a, c, me }) => {
      const { fx, V } = this;
      fx.junta(this.ponta, "#ff8a2a", 0.13, 8, 0.4);
      fx.em(0.16, () => (V.impact(this.ponta(), false, c), fx.jorro(this.ponta(), c, 8, 2.6)));
      fx.em(0.24 + me.distanceTo(a) * 0.045, () => (this.acerta(a, c, 0.85, false), fx.sobe(a, "#ff6a1a", 12, 0.4, 2.6, { branco: "#fff0a0", size: 4.6, life: 0.5 }), fx.fumaca(alto(a, 0.8), "#c8a890", 5, 0.5, 5)));
    },
    nova: ({ p, c, dur }) => {
      const { fx, V, G } = this;
      fx.junta(this.ponta, c, 0.26, 22, 1);
      fx.em(0.32, () => {
        fx.glifo(p, "floco", c, 2.4, dur - 0.4, { gira: 0.05, op: 0.45 }), V.ring(p, 2.5, 0.45, "#ffffff", 0.3), V.light(alto(p, 1), c, 2.4, 0.5, 8), this.treme(0.4);
        // o gelo corre do pé dela pra fora: geada no piso e duas voltas de cristal, a de fora maior, todas saindo da geada
        G.rompe(disco(p.x, p.z, 2.5), { jeito: "gelo", alto: 0.42, vel: 14, dur: dur - 0.3, pedras: 12 });
        for (const [n, r, s, t] of [[6, 1.05, 0.72, 0.03], [11, 1.95, 1.25, 0.12]] as const) for (let i = 0; i < n; i++) { const a = ((i + (n > 6 ? 0.5 : 0)) / n) * 2 * PI + sorte(0.12), d = r + sorte(0.14); G.put("florgelo", "sobe", p.clone().add(v(sin(a) * d, 0, cos(a) * d)), c, t + rnd() * 0.03, { s: s * (0.8 + rnd() * 0.45) * (cos(a) > 0.4 ? 0.72 : 1), dur: dur - 0.5 + rnd() * 0.3, rot: a, tomba: 0.42, raiz: false }); }
        fx.fumaca(alto(p, 0.2), "#cfe8f6", 16, 3.4, 9, { cor2: "#a8d8f0", sobe: 0.4, life: 0.9 }), fx.lascas(alto(p, 0.3), ["#ffffff", "#bfe8ff"], 18, 3.4);
      });
    },
    raios: ({ q, c, me }) => {
      const { fx, V } = this;
      // o céu desce no cajado, passa pelo braço e pula de alvo em alvo
      fx.em(0.09, () => { const t = this.ponta(); V.zap([t.clone().add(v(0.7, 4.6, -0.6)), t.clone().add(v(-0.3, 2.4, 0)), t], c, 0.2); });
      const de = () => (this.hero.weapon === "wand" ? this.ponta() : this.mao("L"));
      fx.em(0.2, () => (V.zap([de(), alto(q[0], 0.85)], c, 0.3), V.impact(de(), false, c), this.acerta(q[0], c), this.treme(0.3)));
      fx.em(0.3, () => V.zap([de(), alto(q[0], 0.7)], "#ffffff", 0.16));
      q.slice(1).forEach((t, i) => fx.em(0.2 + (i + 1) * (q.length > 3 ? 0.1 : 0.16), () => (V.zap([alto(q[i], 0.85), alto(t, 0.85)], c), this.acerta(t, c, 0.85, false))));
      for (let i = 0; i < 6; i++) fx.em(0.24 + i * 0.07, () => { const t = q[i % q.length], a = rnd() * 6.28; V.zap([alto(t, 0.1).add(v(cos(a) * 0.6, 0, sin(a) * 0.6)), alto(t, 0.9)], c, 0.12); });
      void me;
    },
    estaca: ({ a, c, me }) => {
      const { fx, V, G } = this;
      fx.junta(() => this.mao("L"), c, 0.14, 18, 0.6, 4);
      fx.em(0.16, () => fx.fumaca(this.mao("L"), "#e8f8ff", 6, 0.6, 4));
      fx.em(0.24 + me.distanceTo(a) * 0.045, () => (this.acerta(a, c), G.put("gelo", "sobe", a, c, 0, { s: 1.75, dur: 1.4 }), fx.glifo(a, "@estaca", c, 1.5, 0.95, { gira: 0.4 }), fx.lascas(alto(a, 0.8), ["#ffffff", "#bfe8ff", "#8ad0f0"], 16, 3.2), fx.fumaca(alto(a, 0.3), "#e8f8ff", 10, 1.2, 6), V.ring(a, 1.2, 0.35, c, 0.2), this.treme(0.25)));
    },
    "passo-arcano": ({ q, c, me }) => {
      const { fx, V } = this;
      V.afterimage(this.hero.rig, c, 0.45, 0.6);
      for (const [i, t] of q.entries()) fx.em(i * 0.07, () => (fx.glifo(t, "@passo-arcano", c, 1.05, 0.65, { gira: i ? 7 : -7 }), fx.sobe(t, c, 20, 0.5, 3), V.impact(alto(t, 0.9), !!i, c)));
      const [s, e] = [q[0], q[q.length - 1]];
      for (let i = 0; i < 18; i++) fx.em((i / 18) * 0.1, () => V.spark({ pos: alto(s.clone().lerp(e, i / 18), 0.9 + sorte(0.8)), vel: v(sorte(1), sorte(1), sorte(1)), color: "#ffffff", color2: c, life: 0.5, size: 4, drag: 1 }));
      fx.em(0.24, () => V.ring(me, 1.5, 0.35, c, 0.2));
    },
    "escudo-magico": ({ me, p, c, dur }) => {
      const { fx, V } = this;
      // a mão risca o círculo no ar
      for (let i = 0; i < 30; i++) fx.em(0.12 + (i / 30) * 0.44, () => V.spark({ pos: this.mao("L"), color: "#ffffff", color2: c, life: 0.6 - (i / 30) * 0.2, size: 5.4, drag: 0 }));
      fx.em(0.6, () => (V.bubble(me, c, Math.max(1, dur - 0.6)), fx.roda(me, "@escudo-magico", c, 3, 1.3, 0.95, 0.95, 0.46), V.ring(p, 1.9, 0.45, c, 0.3), V.light(alto(p, 1.1), c, 4, 0.5, 7), fx.jorro(this.mao("L"), c, 14, 2.6)));
    },
    bola: ({ c, me, f }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L"), "#ff8a2a", 0.14, 22, 0.8, 4.6);
      fx.em(0.165, () => (V.impact(this.mao("L"), true, c), V.ring(me, 1.2, 0.3, c, 0.2), fx.jorro(this.mao("L"), "#ff7a1a", 14, 4, f, { branco: "#fff0a0" }), fx.fumaca(alto(me, 0.2), "#d8c49a", 8, 1.6, 5), this.treme(0.2)));
    },
    foco: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.glifo(p, "@foco", c, 1.35, 1.4, { gira: 1.4, follow: me });
      for (let i = 0; i < 54; i++) fx.em(0.15 + (i / 54) * 0.75, () => { const a = i * 0.8, r = 0.85; V.spark({ pos: v(me.x + cos(a) * r, 0.1 + ((i * 7) % 20) * 0.05, me.z + sin(a) * r), vel: v(-sin(a) * 1.6, 1.5, cos(a) * 1.6), color: "#ffffff", color2: c, life: 0.7, size: 3.6, drag: 0.4 }); });
      for (let i = 0; i < 8; i++) fx.em(0.3, () => { const a = (i / 8) * 6.28; V.puff({ pos: v(p.x + cos(a) * 1.1, 0.1, p.z + sin(a) * 1.1), vel: v(0, 1.2 + rnd() * 0.5, 0), color: "#9a8e7c", color2: "#6a6052", life: 0.9, size: 5, drag: 1.2 }); });
      fx.em(0.82, () => (V.impact(alto(me, 1.5), false, c), fx.brasao(me, "@foco", c, 0.8, 0.6), V.ring(p, 1.8, 0.4, c, 0.3)));
    },
    meteoro: ({ a, me }) => {
      const { fx, V } = this;
      fx.glifo(a, "@meteoro", "#ff7a2a", 1.75, 1.1, { gira: 1.6 });
      for (let i = 0; i < 30; i++) fx.em(0.25 + (i / 30) * 0.7, () => { const s = rnd() < 0.5 ? "L" : "R"; V.spark({ pos: this.mao(s as "L"), vel: v(sorte(0.6), 1.8, sorte(0.6)), color: "#fff0a0", color2: "#ff6a1a", life: 0.5, size: 4.4, drag: 0.6 }); });
      for (let i = 0; i < 20; i++) fx.em(0.2 + i * 0.038, () => fx.sobe(a, "#ff8a2a", 2, 1.4, 1.6, { branco: "#fff0a0" }));
      fx.em(0.4, () => V.light(alto(me, 2), "#ff8a2a", 4, 0.7, 7));
    },
    orbe: ({ c, me }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L"), c, 0.15, 26, 0.9, 4.4);
      for (let i = 0; i < 24; i++) fx.em(i * 0.006, () => { const a = i * 0.7, m = this.mao("L"), r = 0.95 - i * 0.032; V.spark({ pos: v(m.x + cos(a) * r, m.y + sin(a * 1.6) * 0.3, m.z + sin(a) * r), vel: v(-cos(a) * 3, 0, -sin(a) * 3), color: "#ffffff", color2: i % 2 ? c : "#7ae0ff", life: 0.24, size: 5, drag: 1 }); });
      fx.em(0.16, () => (V.ring(me, 1.5, 0.4, c, 0.2), V.ring(me, 2.1, 0.55, "#7ae0ff", 0.4, 0.5), V.light(this.mao("L"), c, 5, 0.35, 7), fx.sobe(me, c, 10, 0.7, 1.4)));
    },
    familiar: ({ me, c, p }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L").add(v(0, 0.12, 0)), c, 0.4, 26, 0.7);
      for (let i = 0; i < 30; i++) fx.em(0.5 + (i / 30) * 0.4, () => { const a = i * 0.55, m = this.mao("L"); V.spark({ pos: v(m.x + cos(a) * i * 0.022, m.y + i * 0.03, m.z + sin(a) * i * 0.022), color: "#ffffff", color2: i % 2 ? c : "#8ae0ff", life: 0.6, size: 4.4, drag: 0 }); });
      fx.em(0.66, () => (V.impact(this.mao("L").add(v(0, 0.3, 0)), false, c), fx.brasao(me, "@familiar", c, 0.85, 0.6), V.ring(p, 1.5, 0.45, c, 0.3)));
    },
    prisao: ({ a, c }) => {
      const { fx, V } = this;
      fx.glifo(a, "@prisao", c, 1.6, 0.6, { gira: -2.4 });
      fx.em(0.24, () => V.impact(this.mao("L"), false, c));
      fx.em(0.05, () => fx.junta(() => this.mao("L"), c, 0.16, 12, 0.6));
    },
    // ================================================================ nível 30 e 40
    // a palavra sai do peito aberto em três aros de luz, e cai na testa dele como um selo
    "palavra-dura": ({ me, a, c }) => {
      const { fx, V } = this;
      fx.em(0.1, () => fx.brasao(me, "@palavra-dura", c, 0.8, 0.6));
      for (let i = 0; i < 3; i++) fx.em(0.34 + i * 0.07, () => { const s = alto(me, 1.3), d = alto(a, 1.3).sub(s), l = Math.max(1, d.length()); fx.lanca(s, d, i % 2 ? "#fff4d0" : c, l, 0.12 + i * 0.05, 0.3); });
      fx.em(0.56, () => { fx.brasao(a, "@palavra-dura", c, 1, 0.9), V.impact(alto(a, 1.7), false, c), V.ring(a, 1.3, 0.4, c, 0.24), V.light(alto(a, 1.6), c, 4, 0.4, 7); });
    },
    provocar: ({ me, a, c, f }) => {
      const { fx, V } = this;
      fx.em(0.26, () => V.ring(me, 1.2, 0.35, c, 0.3)), fx.em(0.48, () => V.ring(me, 1.4, 0.35, c, 0.3));
      // a afronta sai da ponta e estoura na cabeça dele
      fx.em(0.62, () => {
        const s = this.ponta(), d = alto(a, 1.2).sub(s);
        V.impact(s, false, c), fx.lanca(s, d, c, Math.max(1, d.length()), 0.34, 0.34), fx.jorro(s, c, 8, 4, f);
        fx.brasao(a.clone().setY(-0.5), "desafio", c, 1.3, 0.78), V.ring(a, 1.5, 0.45, c, 0.3), fx.sobe(a, c, 16, 0.6, 2.4), this.treme(0.2);
      });
    },
    folego: ({ me, c, dur, f }) => {
      const { fx, V } = this;
      // sopro pesado: sai branco da boca nas duas vezes que o peito baixa
      for (const t of [0.2, 0.52]) fx.em(t, () => fx.fumaca(alto(me, 1.35).addScaledVector(f, 0.35), "#f4f8ff", 7, 0.4, 4, { dir: f.clone().multiplyScalar(1.6).add(v(0, -0.5, 0)), life: 0.5, r: 0.12 }));
      fx.em(0.66, () => fx.junta(() => alto(me, 1.1), c, 0.2, 24, 1.3, 4));
      fx.em(0.86, () => (V.ring(me, 2, 0.5, c, 0.3), V.light(alto(me, 1.2), c, 4, 0.5, 7), fx.brasao(me, "coracao", "#7aff9a", 1, 0.62), this.treme(0.15)));
      for (let i = 0; i < 4; i++) fx.em(1 + i * (dur / 4), () => (fx.sobe(me, c, 12, 0.55, 2), V.ring(me, 1.1, 0.4, c, 0.2)));
    },
    sangria: ({ p, yaw, a, c, me }) => {
      const { fx, V } = this;
      fx.em(0.15, () => fx.lua(p, yaw, c, { r: 1.75, de: 100, ate: -110, tilt: -10, y: 0.95, larg: 0.75, dur: 0.4 }));
      fx.em(0.2, () => (this.acerta(a, c, 0.95), this.treme(0.3)));
      // o corte se abre atrás do fio e respinga pro lado do puxão
      fx.em(0.24, () => { const s = v(cos(yaw), 0, -sin(yaw)); fx.lanca(alto(a, 1.15).addScaledVector(s, 0.75), v(-s.x, -0.3, -s.z), "#ff2418", 1.7, 0.34, 0.5); });
      fx.em(0.26, () => { const d = alto(me, 0.5).sub(alto(a, 0.9)).normalize(); for (let i = 0; i < 30; i++) V.puff({ pos: alto(a, 0.95), vel: d.clone().multiplyScalar(1.4 + rnd() * 3.6).add(v(sorte(2.2), 1.2 + rnd() * 2, sorte(2.2))), color: i % 3 ? "#a8121a" : "#e03a30", color2: "#5a0a10", life: 0.5 + rnd() * 0.3, size: 3.4 + rnd() * 2, drag: 0.8, gravity: 8 }); });
      for (let i = 0; i < 9; i++) fx.em(0.5 + i * 0.2, () => V.puff({ pos: alto(a, 0.8).add(v(sorte(0.3), 0, sorte(0.3))), vel: v(0, -0.4, 0), color: "#b8141c", color2: "#5a0a10", life: 0.5, size: 3, drag: 0.4, gravity: 7 }));
    },
    contra: ({ me, yaw, c, dur }) => {
      const { fx, V } = this;
      fx.em(0.27, () => (V.impact(this.ponta(), true, c), V.ring(me, 1.5, 0.35, c, 0.4, 0.95), fx.roda(me, "@contra", c, 4, dur - 0.27, 0.95, 0.95, 0.42), fx.onda(me, yaw, c, 1.5, 64, 1.1, 1), V.light(alto(me, 1.2), c, 3, 0.4, 6)));
      fx.em(0.12, () => fx.jorro(this.mao("L"), "#ffffff", 6, 2, undefined, { size: 2.4 }));
    },
    avanco: ({ p, f, a, c, me, yaw }) => {
      const { fx, V } = this, far = p.distanceTo(a), hit = Math.max(0.14, 0.1 + (far - 1) * 0.045);
      V.dustBurst(p, 18, 3);
      for (let i = 1; i < 4; i++) fx.em((hit * i) / 4, () => (V.afterimage(this.hero.rig, c, 0.26, 0.38), V.dustBurst(me, 5, 1.6), fx.onda(alto(me, 1).addScaledVector(f, 0.2), yaw, c, 1.2, 55, 1.05, 1)));
      fx.em(hit, () => (this.acerta(a, "#fff4c8", 1.05), fx.onda(me, yaw, c, 2.3, 50, 1.1, 2), fx.jorro(alto(a, 1), "#ffd070", 20, 5.5, f.clone().add(v(0, 0.8, 0))), V.ring(a, 1.3, 0.3, c, 0.2), fx.brasao(a.clone().setY(-0.8), "@avanco", c, 0.75, 0.66), this.treme(0.45)));
      fx.em(hit + 0.1, () => { for (let i = 0; i < 3; i++) V.spark({ pos: alto(a, 1.6).add(v(cos(i * 2.1) * 0.4, 0, sin(i * 2.1) * 0.4)), vel: v(-sin(i * 2.1) * 1.6, 0.2, cos(i * 2.1) * 1.6), color: "#ffffff", color2: "#ffe27a", life: 0.7, size: 6, drag: 1 }); });
    },
    voto: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.1, () => fx.glifo(p, "espada", c, 1.35, 1.5, { gira: 0, follow: me }));
      fx.junta(() => alto(me, 1.15), c, 0.45, 26, 0.9);
      fx.em(0.6, () => {
        V.pillar(p, "#ffb93a", 0.26, 0.6, 0.4), V.impact(this.ponta(), true, c), fx.brasao(me, "espada", c, 1, 0.72), V.light(alto(p, 2), c, 3, 0.6, 8), this.treme(0.3);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; fx.lanca(this.ponta(), v(cos(a), 0.35, sin(a)), i % 2 ? "#fff4c8" : c, 1.7, 0.2, 0.45); }
        for (const t of [0, 0.14]) fx.em(t, () => V.ring(me, 3, 0.55, t ? "#ffffff" : c, 0.3));
        fx.sobe(me, c, 34, 1, 2.8);
      });
    },
    "lanca-luz": ({ p, q, f, c }) => {
      const { fx, V } = this, boca = alto(p, 1.05).addScaledVector(f, 0.5), n = q.length;
      fx.junta(this.ponta, c, 0.16, 26, 0.9, 4);
      fx.em(0.18, () => {
        fx.lanca(boca, f, "#ffb93a", n + 1, 1.05, 0.5), fx.lanca(boca, f, "#ffffff", n + 0.6, 0.16, 0.36);
        for (const s of [1, -1]) fx.lanca(boca.clone().add(v(f.z * s, -0.25, -f.x * s)), f, "#ff9f2a", n * 0.95, 0.42, 0.42);
        V.impact(boca, false, "#ffb93a"), V.light(alto(p, 1.2), c, 2.4, 0.4, 7), V.dustBurst(p, 10, 2.2), this.treme(0.4);
      });
      q.forEach((t, i) => fx.em(0.18 + i * 0.035, () => (V.ring(t, 1.45, 0.32, c, 0.15, 0.95), fx.jorro(alto(t, 0.9), c, 7, 3.4, f), fx.sobe(t, c, 5, 0.4, 1.8))));
    },
    manto: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.junta(() => alto(me, 2.1), c, 0.4, 24, 0.9);
      fx.em(0.42, () => (V.impact(alto(me, 2.25), true, c), V.light(alto(p, 2), c, 5, 0.6, 8)));
      // o pano de luz desce rodando em volta do corpo
      for (let i = 0; i < 90; i++) fx.em(0.42 + (i / 90) * 0.4, () => { const a = i * 0.7, k = i / 90, r = 0.28 + k * 0.72; V.spark({ pos: v(me.x + cos(a) * r, 2.15 - k * 2, me.z + sin(a) * r), vel: v(-sin(a) * 0.9, -0.5, cos(a) * 0.9), color: "#ffffff", color2: i % 3 ? c : "#ffd070", life: 0.7, size: 4.6, drag: 1 }); });
      fx.em(0.72, () => (V.bubble(me, c, 1.3), V.ring(p, 1.9, 0.5, c, 0.3), fx.glifo(p, "@manto", c, 1.25, 1.1, { gira: 0.4, follow: me })));
    },
    assobio: ({ me, a, c, f }) => {
      const { fx, V } = this, boca = () => alto(me, 1.4).addScaledVector(f, 0.3), la = a.clone().addScaledVector(f, 3);
      // o som faz a curva por cima dele e chama de trás
      for (let i = 0; i < 3; i++) fx.em(0.22 + i * 0.1, () => V.ring(boca(), 0.55 + i * 0.15, 0.32, c, 0.1, 1.4));
      for (let i = 0; i < 44; i++) fx.em(0.24 + (i / 44) * 0.42, () => { const u = i / 44, q = boca().lerp(alto(la, 0.6), u); q.y += sin(u * PI) * 1.6, (q.x += f.z * sin(u * PI * 3) * 0.3), (q.z -= f.x * sin(u * PI * 3) * 0.3); V.spark({ pos: q, vel: v(0, 0.2, 0), color: "#ffffff", color2: c, life: 0.55, size: 5, drag: 0.5 }); });
      fx.em(0.66, () => (V.ring(la, 1.5, 0.5, c, 0.2), V.ring(la, 1, 0.6, "#ffffff", 0.2), fx.lascas(alto(la, 0.2), ["#8ab86a", "#c8d89a", "#6a8a4a"], 12, 2, { life: 0.8 })));
    },
    ervas: ({ me, c, dur, f }) => {
      const { fx, V } = this, w = this.hero.weapon === "crossbow" || this.hero.weapon === "handbows" ? "L" : "R", f2 = ["#8ac84a", "#5a9a3a", "#b8e07a"];
      fx.em(0.16, () => fx.lascas(this.mao(w), f2, 5, 1, { grav: 3, life: 0.6 }));
      for (const t of [0.4, 0.5, 0.6]) fx.em(t, () => fx.lascas(alto(me, 1.38).addScaledVector(f, 0.3), f2, 4, 1, { grav: 5, life: 0.5, size: 2.6 }));
      fx.em(0.78, () => (fx.brasao(me, "folha", c, 1, 0.6), V.ring(me, 1.5, 0.45, c, 0.3)));
      for (let i = 0; i < 4; i++) fx.em(0.95 + i * (dur / 4), () => { fx.sobe(me, c, 9, 0.5, 1.8); for (let k = 0; k < 6; k++) { const a = rnd() * 6.28; V.puff({ pos: v(me.x + cos(a) * 0.7, 0.2 + rnd() * 0.5, me.z + sin(a) * 0.7), vel: v(-sin(a) * 1.4, 1.1, cos(a) * 1.4), color: f2[k % 3], color2: "#3a6a28", life: 0.9, size: 3.4, drag: 1, gravity: 0 }); } });
    },
    "folego-arq": ({ me, c, p }) => {
      const { fx, V } = this;
      fx.em(0.05, () => fx.junta(() => alto(me, 1.35), c, 0.4, 22, 1.2, 3));
      // tudo em volta vai pra dentro e para
      for (const [t, r] of [[0.15, 2.6], [0.32, 1.9], [0.5, 1.2]]) fx.em(t, () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; V.spark({ pos: v(p.x + cos(a) * r, 0.1, p.z + sin(a) * r), vel: v(-cos(a) * 1.6, 0, -sin(a) * 1.6), color: "#ffffff", color2: c, life: 0.4, size: 3, drag: 1 }); } });
      fx.em(0.68, () => (fx.brasao(me, "@folego-arq", c, 1, 0.7), V.impact(this.ponta(), false, c), V.ring(me, 0.9, 0.3, "#ffffff", 0.2)));
    },
    rede: ({ me, a, c, f }) => {
      const { fx, V } = this, w = this.hero.weapon === "crossbow" || this.hero.weapon === "handbows" ? "L" : "R";
      fx.em(0.12, () => (fx.rede(this.mao(w), a, 0.2, 3), fx.fumaca(alto(me, 1.1).addScaledVector(f, 0.5), "#e8dcc0", 5, 0.6, 4)));
      void c, V;
    },
    "chamar-briga": ({ me, p, yaw, a, c }) => {
      const { fx, V } = this;
      fx.em(0.3, () => (fx.onda(alto(me, 1.3), yaw, c, 2.8, 60, 1.3, 3), V.dustBurst(p, 16, 3), fx.fumaca(alto(p, 0.2), "#d8c49a", 10, 1.6, 6), this.treme(0.3)));
      fx.em(0.7, () => (fx.brasao(a.clone().setY(-0.5), "@chamar-briga", c, 1.4, 0.84), V.ring(a, 1.5, 0.45, c, 0.3), fx.sobe(a, "#ff3a1a", 16, 0.6, 2.6, { branco: "#ffd070", size: 4.6 })));
    },
    teimosia: ({ me, p, c }) => {
      const { fx, V } = this;
      for (const [t, k] of [[0.24, 1], [0.46, 1.5]]) fx.em(t, () => (fx.glifo(p, "@teimosia", c, 0.75 + k * 0.2, 1.2, { gira: 0, yaw: 0 }), V.dustBurst(p, Math.round(14 * k), 3 * k), this.treme(0.25 + k * 0.15)));
      for (let i = 0; i < 9; i++) fx.em(0.5 + i * 0.04, () => fx.fumaca(alto(me, 1.5), "#f0ead8", 2, 0.6, 4, { sobe: 1.6, r: 0.4, life: 0.6 }));
      fx.em(0.9, () => (fx.brasao(me, "@teimosia", "#ff7a3a", 1.2, 0.74), V.ring(p, 2.2, 0.5, c, 0.3), V.light(alto(p, 1.2), c, 5, 0.6, 7), fx.sobe(me, c, 26, 0.7, 2.6, { branco: "#fff0c0", size: 4.6 })));
    },
    arranque: ({ p, q, f, c, me, yaw }) => {
      const { fx, V } = this, n = q.length, hit = 0.05 * (n - 1) + 0.12;
      V.dustBurst(p, 26, 4), fx.glifo(p, "@arranque", c, 1, 0.7, { gira: 0, yaw });
      q.forEach((t, i) => fx.em((hit * i) / n, () => (V.afterimage(this.hero.rig, c, 0.26, 0.4), V.dustBurst(t, 9, 2.6), fx.onda(alto(me, 1).addScaledVector(f, 0.3), yaw, c, 1.5, 62, 0.95, 1), fx.lascas(alto(t, 0.1), ["#7a6a52", "#5a4c3a", "#8a9a5a"], 5, 2.6))));
      fx.em(hit, () => { const t = q[n - 1].clone().addScaledVector(f, 1); const s = t.clone().addScaledVector(f, -1.4); this.G.rompe(fatia(s.x, s.z, 3, yaw, 0.85, 1.1), { jeito: "torrao", alto: 1.2, luz: c, vel: 22, dur: 1.2, pedras: 14 }), this.G.poeira(t, 1.6, "#c4b08c"); this.acerta(t, c, 0.9), fx.onda(me, yaw, c, 3, 60, 1, 3), fx.fumaca(alto(t, 0.3), "#e0d2b0", 22, 2, 8, { dir: f.clone().multiplyScalar(4) }), this.treme(0.65); });
    },
    "totem-guerra": ({ p, q, c }) => {
      const { fx, V } = this, t = q[0] ?? p, r = SKILL["totem-guerra"].range! + 0.5;
      fx.em(0.05, () => fx.lua(p, 0, c, { r: 1.7, de: -200, ate: 160, y: 1.75, larg: 0.5, dur: 0.3 }));
      fx.em(0.21, () => (this.abala(t, "@totem-guerra", c, 1.15, { obj: "estandarte", n: 4, r: 1.7, s: 1.6, dur: 2, yaw: 0 }), this.treme(0.45), V.ring(t, r, 0.8, c, 0.5)));
      // o chamado de guerra abre até onde o totem alcança
      fx.em(0.54, () => { V.ring(t, r, 0.7, "#ffffff", 0.4), fx.brasao(t.clone().setY(-0.6), "@totem-guerra", c, 1, 0.8); for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * PI; fx.jorro(v(t.x + cos(a) * r, 0.1, t.z + sin(a) * r), c, 3, 2.4, v(0, 1, 0), { grav: 0, branco: "#ffd0a0", size: 4 }); } });
    },
    "contra-magia": ({ a, c }) => {
      const { fx, V } = this;
      fx.em(0.06, () => fx.glifo(a, "@contra-magia", c, 1.35, 0.55, { gira: -5 }));
      fx.em(0.11, () => {
        const s = this.mao("L"), d = alto(a, 1.1).sub(s);
        fx.lanca(s, d, c, Math.max(1, d.length()), 0.4, 0.3), V.zap([s, alto(a, 1.1)], c, 0.2);
        // a magia dele quebra feito vidro
        this.acerta(a, c, 1.1), fx.brasao(a.clone().setY(-0.6), "@contra-magia", c, 1, 0.84), fx.lascas(alto(a, 1.2), ["#ffffff", "#d8b0ff", "#a860ff"], 26, 4.2, { size: 4.4 }), V.ring(a, 1.8, 0.4, c, 0.4, 0.9), this.treme(0.35);
      });
    },
    "fonte-mana": ({ me, p, c, dur }) => {
      const { fx, V } = this;
      fx.em(0.2, () => (fx.glifo(p, "@fonte-mana", c, 1.4, dur + 0.6, { gira: 0.9, follow: me }), V.ring(p, 1.8, 0.5, c, 0.2)));
      fx.em(0.5, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; fx.em(i * 0.012, () => fx.jorro(v(me.x + cos(a) * 0.8, 0.1, me.z + sin(a) * 0.8), c, 6, 4.4, v(0, 1, 0), { grav: 7, size: 4.4 })); } V.light(alto(p, 1.2), c, 4, 0.6, 7); });
      fx.em(0.76, () => fx.brasao(me, "@fonte-mana", c, 1, 0.66));
      // a fonte segue correndo enquanto a mana volta
      for (let t = 0.7; t < dur + 0.5; t += 0.1) fx.em(t, () => { const a = t * 9; fx.jorro(v(me.x + cos(a) * 0.75, 0.1, me.z + sin(a) * 0.75), c, 3, 3.6, v(0, 1, 0), { grav: 7, size: 3.6 }); });
    },
    geada: ({ a, f, p, c, dur }) => {
      const { fx, V, G } = this, r = 2.55;
      for (let i = 0; i < 12; i++) fx.em(0.24 + i * 0.016, () => fx.fumaca(p.clone().lerp(a, i / 12).setY(0.12), "#e8f8ff", 3, 0.8, 5, { life: 0.6, sobe: 0.3 }));
      fx.em(0.42, () => {
        fx.glifo(a, "@geada", c, r, dur - 0.3, { gira: 0.06, op: 0.5 }), V.ring(a, r + 0.4, 0.5, "#ffffff", 0.4), V.light(alto(a, 1), c, 5, 0.6, 9), this.treme(0.3);
        for (let i = 0; i < 9; i++) { const u = (i / 9) * 6.28 + rnd() * 0.3, k = 1.1 + rnd() * 1.1; G.put("tufogelo", "sobe", a.clone().add(v(cos(u) * k, 0, sin(u) * k)), c, rnd() * 0.12, { s: 1.5 + rnd() * 0.8, dur: dur - 0.6, tomba: 0.18 }); }
        fx.fumaca(alto(a, 0.15), "#f0faff", 40, 3.6, 7, { cor2: "#a8d8f0", sobe: 0.2, life: 1, r: 1 });
      });
      for (let t = 0.8; t < dur; t += 0.09) fx.em(t, () => { const u = rnd() * 6.28, k = rnd() * r; V.spark({ pos: v(a.x + cos(u) * k, 0.12, a.z + sin(u) * k), vel: v(sorte(0.3), 0.5 + rnd() * 0.4, sorte(0.3)), color: "#ffffff", color2: c, life: 0.9, size: 3.2, drag: 0.5 }); });
      void f;
    },
    // ele fica e ele sai: a cópia nasce de um clarão de água de rio
    "historia-pescador": ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.18, () => (V.ring(p, 1.6, 0.5, c, 0.3), fx.brasao(me, "@historia-pescador", c, 1, 0.74), fx.nevoa(alto(p, 0.6), "#ffffff", c, 16, 1.1, 8, { r: 0.4, life: 0.6 }), V.light(alto(p, 1), c, 3, 0.4, 7)));
      for (let i = 0; i < 12; i++) fx.em(0.2 + i * 0.02, () => { const a = i * 0.52; fx.jorro(v(p.x + cos(a) * 0.6, 0.1, p.z + sin(a) * 0.6), c, 2, 3, v(0, 1, 0), { grav: 7, size: 3.6 }); });
    },
    silencio: ({ a, c }) => {
      const { fx, V } = this;
      fx.em(0.18, () => V.impact(this.mao("L"), false, c));
      fx.em(0.5, () => { const s = this.mao("L"), d = alto(a, 1.2).sub(s); fx.lanca(s, d, c, Math.max(1, d.length()), 0.26, 0.36); });
      // três aros se fecham no pescoço dele, e o selo costura a boca
      for (let i = 0; i < 3; i++) fx.em(0.5 + i * 0.05, () => { for (let k = 0; k < 16; k++) { const u = (k / 16) * 6.28, r = 1.3 - i * 0.2; V.spark({ pos: v(a.x + cos(u) * r, 0.8 + i * 0.35, a.z + sin(u) * r), vel: v(-cos(u) * r * 4, 0, -sin(u) * r * 4), color: "#ffffff", color2: c, life: 0.24, size: 4.4, drag: 0 }); } });
      fx.em(0.62, () => (fx.brasao(a.clone().setY(-0.5), "boca", c, 1.6, 0.84), V.ring(a, 1.2, 0.4, c, 0.2, 1.2), fx.glifo(a, "@silencio", c, 1.05, 1.1, { gira: -0.6 }), fx.nevoa(alto(a, 1.1), "#d0a8ff", "#7038c8", 12, 0.6, 6, { r: 0.4 })));
    },
    // ================================================================ gerais
    corrida: ({ me, p, c, f }) => {
      const { fx, V } = this;
      fx.em(0.18, () => (V.dustBurst(p, 16, 3), fx.fumaca(alto(p, 0.2), "#f0e8d0", 12, 0.8, 6, { dir: f.clone().multiplyScalar(-3) }), fx.brasao(me, "@corrida", c, 0.8, 0.6)));
    },
  };

  // revidou: um corte seco que volta por onde veio
  revida(de: V3, a: V3) {
    const { fx, V } = this, d = a.clone().sub(de).setY(0), yaw = Math.atan2(d.x, d.z);
    som("revide");
    fx.em(0.1, () => fx.lua(de, yaw, "#ffd890", { r: 1.7, de: -70, ate: 70, tilt: 40, y: 0.98, larg: 0.55, dur: 0.24 }));
    fx.em(0.16, () => (fx.jorro(alto(a, 0.95), "#ffe8b0", 12, 4.4, d.normalize()), V.ring(a, 0.8, 0.24, "#ffd890", 0.4, 0.9)));
  }
  // Teimosia: era pra ter caído
  resiste(me: V3) {
    const { fx, V } = this, c = "#ff8a3a";
    som("teimosia!");
    this.atual = "teimosia", this.abala(me.clone().setY(0), "@teimosia", c, 1.5, { yaw: 0 }), V.light(alto(me, 1.4), c, 9, 0.7, 10), fx.brasao(me, "@teimosia", c, 1.4, 1), fx.sobe(me, c, 34, 0.8, 3.2, { branco: "#fff0c0", size: 5 }), this.treme(0.8);
  }
  // o que fica no corpo enquanto o efeito dura
  aura(id: string, me: V3, dt: number, n = 5) {
    const { V, fx } = this, chance = (n: number) => rnd() < dt * n;
    auraLadino(id, me, dt, this.mesa), aura50(id, me, dt, this.mesa), auraLeva2(id, me, dt, n, this.mesa), auraLeva3(id, me, dt, n, this.mesa), auraClassico(id, me, dt, this.mesa);
    if (id === "manto" && chance(16)) { const a = rnd() * 6.28; V.spark({ pos: v(me.x + cos(a) * 0.55, 0.15 + rnd() * 1.5, me.z + sin(a) * 0.55), vel: v(-sin(a) * 0.5, -0.3, cos(a) * 0.5), color: "#ffffff", color2: "#ffe28a", life: 0.7, size: 3.2, drag: 1 }); }
    if (id === "veu" && chance(14)) { const a = rnd() * 6.28; V.spark({ pos: v(me.x + cos(a) * 0.5, 0.3 + rnd() * 1.5, me.z + sin(a) * 0.5), vel: v(0, -0.5, 0), color: "#ffffff", color2: "#fff2c0", life: 0.8, size: 3.2, drag: 1 }); }
    if (id === "lavar" && chance(16)) { const a = rnd() * 6.28; V.spark({ pos: v(me.x + cos(a) * 0.45, 1.7 * rnd() + 0.1, me.z + sin(a) * 0.45), vel: v(0, -1.1, 0), color: "#ffffff", color2: "#c8f4ff", life: 0.5, size: 3.4, drag: 0.5 }); }
    if (id === "vela" && chance(3)) V.spark({ pos: v(me.x - 0.42, 1.62 + rnd() * 0.05, me.z), vel: v(sorte(0.1), 0.5, 0), color: "#fff6c0", color2: "#ffa040", life: 0.5, size: 4.4, drag: 1 });
    if (id === "clamor" && chance(12)) fx.sobe(me, "#a8ffc0", 1, 0.6, 1.6);
    if (id === "anjo" && chance(5)) { const s = rnd() < 0.5 ? 1 : -1; V.spark({ pos: v(me.x + s * (0.4 + rnd() * 0.35), 1.7 + rnd() * 0.4, me.z - 0.2), vel: v(0, -0.5, 0), color: "#ffffff", color2: "#ffe9a0", life: 1, size: 4, drag: 1 }); }
    // Mira da Caça: a mira roda na altura dos olhos
    if (id === "marca" && chance(26)) { const a = (performance.now() / 260) % 6.28 + (rnd() < 0.5 ? PI : 0); V.spark({ pos: v(me.x + cos(a) * 0.62, 1.62, me.z + sin(a) * 0.62), vel: v(0, 0.12, 0), color: "#fff0d8", color2: "#ff9a5a", life: 0.4, size: 3.8, drag: 1 }); }
    // Peso do Ar: tudo cai, dentro do alcance de verdade (3 quadrados), e a beira fica riscada no chão
    if (id === "peso-ar") {
      for (let i = 0; i < 2; i++) if (chance(34)) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 3.4; V.spark({ pos: v(me.x + cos(a) * r, 1.6 + rnd() * 0.9, me.z + sin(a) * r), vel: v(0, -4.2, 0), color: "#ffffff", color2: "#8aa8ff", life: 0.42, size: 5, drag: 0.1 }); }
      for (let i = 0; i < 2; i++) if (chance(40)) { const a = rnd() * 6.28; V.spark({ pos: v(me.x + cos(a) * 3.5, 0.1, me.z + sin(a) * 3.5), vel: v(-sin(a) * 0.8, 0, cos(a) * 0.8), color: "#e8eeff", color2: "#6a88ff", life: 0.7, size: 5.5, drag: 0.4 }); }
      if (chance(1.6)) V.ring(v(me.x, 0, me.z), 3.5, 0.7, "#8aa8ff", 0.12, 0.55);
    }
    if (id === "expiacao" && chance(10)) fx.sobe(me, "#ff9a6a", 1, 0.5, 1.7);
    if (id === "teimosia" && chance(18)) fx.sobe(me, "#ff7a2a", 1, 0.5, 1.8, { size: 3.6 });
    if (id === "voto" && chance(9)) fx.sobe(me, "#ffd86a", 1, 0.6, 1.6);
    if (id === "corrida" && chance(20)) V.puff({ pos: v(me.x + sorte(0.4), 0.08, me.z + sorte(0.4)), vel: v(sorte(0.5), 0.6, sorte(0.5)), color: "#d8c8a0", color2: "#a89a78", life: 0.45, size: 4, drag: 1.5, gravity: 0 });
    if (id === "folego-arq" && chance(7)) V.spark({ pos: this.ponta(), vel: v(0, 0.3, 0), color: "#ffffff", color2: "#a8e8ff", life: 0.4, size: 3, drag: 1 });
  }

  // explosão que cai num quadrado
  estoura(id: string, p: V3, raio = 1) {
    const { fx, V, G } = this, c = SKILL[id].color;
    this.atual = id;
    som(id + "!");
    if (estouraSuporte(id, p, c, this.mesa) || estouraBardo(id, p, c, this.mesa)) return;
    if (id === "explosiva") {
      // a flecha estoura seca: estilhaço de ferro pra todo lado, clarão branco e um anel de fumaça preta de pólvora
      this.acerta(p, c, 0.6), V.ring(p, 2, 0.34, "#fff0b0", 0.3), V.light(alto(p, 1), "#ffd08a", 6, 0.3, 9), V.dustBurst(p, 18, 4.4), this.treme(0.45);
      for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI + sorte(0.2); fx.lanca(alto(p, 0.45), v(cos(a), 0.16 + rnd() * 0.3, sin(a)), i % 2 ? "#ffe0a0" : "#ff9a3a", 1.5 + rnd() * 0.9, 0.16, 0.26); }
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; V.puff({ pos: v(p.x + cos(a) * 0.5, 0.35, p.z + sin(a) * 0.5), vel: v(cos(a) * 3.2, 0.5, sin(a) * 3.2), color: "#6a625c", color2: "#a89c90", life: 0.7, size: 6, drag: 2.6 }); }
      fx.lascas(alto(p, 0.5), ["#c8d0dc", "#8a94a6", "#d8b080"], 20, 4.6, { size: 3 });
    } else if (id === "bola") {
      // o fogo não quebra nada: abre, enrola e lambe em volta. Em alvo marcado por outro elemento, abre o dobro
      const g = raio > 1 ? 1.7 : 1;
      this.acerta(p, c, 0.7), V.light(alto(p, 1), "#ff8a2a", 6, 0.6, 9), V.ring(p, 2.2 * g, 0.45, "#ffb04a", 0.3), this.treme(0.4);
      V.fogo(p, 1.75 * g, 0.6, 1.1);
      for (let i = 0; i < 3; i++) fx.em(i * 0.07, () => fx.lua(p, i * 2.1, i % 2 ? "#ffd070" : "#ff7a1a", { r: (1.1 + i * 0.3) * g, de: -150, ate: 130, y: 0.35 + i * 0.3, larg: 0.5, dur: 0.42 }));
      for (let i = 0; i < 46 * g; i++) fx.em((i / 46) * 0.3, () => { const a = i * 0.55, r = 0.3 + (i / 46) * 1.1; V.spark({ pos: v(p.x + cos(a) * r, 0.15, p.z + sin(a) * r), vel: v(-sin(a) * 3, 2.2 + rnd() * 2, cos(a) * 3), color: "#fff2b0", color2: i % 3 ? "#ff6a1a" : "#ffb03a", life: 0.6, size: 7, drag: 1.4 }); });
    } else if (id === "meteoro") {
      // cratera: a pedra enterrada no meio, rocha derretida em volta, labareda e chuva de brasa
      G.rompe(disco(p.x, p.z, 2.7), { jeito: "brasa", alto: 1.25, luz: "#ff6a1a", vel: 14, dur: 1.9, pedras: 22 }), G.poeira(p, 2.4, "#8a7868", "#4a3e38"), this.acerta(p, c, 0.6), G.put("brasa", "sobe", p, c, 0, { s: 2.9, dur: 1.7 });
      V.ring(p, 3.4, 0.4, "#fff0b0", 0.3), V.light(alto(p, 1), "#ff8a2a", 9, 0.6, 11), this.treme(0.8);
      V.fogo(p, 2.3, 1.4, 1.45);
      for (let i = 0; i < 38; i++) { const a = rnd() * 6.28, r = rnd() * 1.8; V.spark({ pos: v(p.x + cos(a) * r, 0.2, p.z + sin(a) * r), vel: v(cos(a) * 2, 2.4 + rnd() * 5.6, sin(a) * 2), color: "#fff6c0", color2: i % 3 ? "#ff6a1a" : "#ffb03a", life: 0.6 + rnd() * 0.4, size: 11, drag: 1.6 }); }
      fx.fumaca(alto(p, 0.6), "#b8a488", 24, 2.7, 10, { cor2: "#8a7660", sobe: 2, life: 1.1, r: 0.8 });
      fx.em(0.12, () => V.ring(p, 3.6, 0.6, "#ff8a3a", 0.8)), fx.lascas(alto(p, 0.4), ["#3a2a24", "#ff8a3a", "#5a4036"], 30, 5.5, { size: 5, life: 1 });
    } else if (id === "salto") {
      // cai com os dois pés: a terra espirra do buraco, torrão voando pra todo lado
      G.rompe(disco(p.x, p.z, 2.6), { jeito: "torrao", alto: 1.35, luz: c, vel: 15, dur: 1.5, pedras: 24 }), G.poeira(p, 2.6, "#c4aa80"), V.ring(p, 3.2, 0.45, "#ffffff", 0.4), this.acerta(p, c, 0.4), this.treme(0.85);
      fx.lascas(alto(p, 0.2), ["#5a4430", "#96836a", "#7a5c40"], 34, 4.8, { size: 4.4, life: 0.9 });
      fx.fumaca(alto(p, 0.15), "#d8c49a", 26, 4, 7, { life: 0.8 });
    } else if (id === "espinhos") {
      // a armadilha fecha: estacas do tamanho da perna saltam em roda, todas apontando pra dentro
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; G.put("estrepe", "sobe", p.clone().add(v(sin(a) * 1.25, 0, cos(a) * 1.25)), c, (i % 2) * 0.03, { s: 1.5 + rnd() * 0.3, dur: 1.5, rot: a, tomba: -0.42 }); }
      G.poeira(p, 1.8), V.ring(p, 2, 0.35, "#e8c890", 0.3), this.treme(0.4);
    } else if (id === "rede") {
      V.dustBurst(p, 24, 3), V.ring(p, 1.8, 0.35, c, 0.3), fx.lascas(alto(p, 0.2), ["#d8c094", "#a88a5a", "#8a9a5a"], 14, 2.4), this.treme(0.25);
    } else if (id === "prisao") {
      const dur = SKILL[id].root!;
      fx.glifo(p, "@prisao", c, 1.6, dur, { gira: 0.5 }), V.ring(p, 1.9, 0.4, c, 0.3), V.light(alto(p, 0.8), c, 4, 0.5, 7), fx.sobe(p, c, 22, 1.2, 2), this.treme(0.25);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; G.put("corrente", "sobe", p.clone().add(v(cos(a) * 1.3, 0, sin(a) * 1.3)), c, i * 0.02, { s: 2.3, dur, rot: PI - a, tomba: -0.16 }); }
    }
  }
}
