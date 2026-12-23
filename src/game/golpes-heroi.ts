import * as THREE from "three";
import { SKILL } from "@/sim/data/skills";
import { som } from "./audio";
import { FxHeroi, sorte, v, type V3 } from "./fx-heroi";
import { geoOf, type GolpesFx } from "./golpes-fx";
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
  dur: number; // quanto dura o efeito da regra
}
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y);

export class GolpesHeroi {
  readonly fx: FxHeroi;
  constructor(private V: VFX, private G: GolpesFx, private hero: Hero, private treme: (k: number) => void) {
    this.fx = new FxHeroi(V);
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

  usa(id: string, q: V3[], me: V3, yaw: number, alvo: V3 | null) {
    const f = v(sin(yaw), 0, cos(yaw)), s = SKILL[id];
    const c: Cena = { id, c: s.color, me, p: me.clone().setY(0), yaw, f, q, a: (alvo ?? q[0] ?? me.clone().add(f)).clone().setY(0), dur: s.dur ?? 0 };
    som(id);
    this.CENAS[id]?.(c);
  }
  // deixa prontos, um por vez e sem travar, os objetos que os golpes desta classe fazem brotar
  private quente = "";
  aquece(cls: string) {
    if (this.quente === cls) return;
    this.quente = cls;
    const l = { guerreiro: ["basalto"], paladino: [], cacador: [], barbaro: ["basalto"], mago: ["gelo", "brasa", "basalto", "labareda", "corrente"] }[cls] ?? [];
    const go = () => { const id = l.shift(); if (id && this.quente === cls) geoOf(id), setTimeout(go, 160); };
    setTimeout(go, 900);
  }
  // compila os desenhos de luz antes da primeira luta
  prepara(compila: (g: THREE.Object3D) => void) {
    const g = new THREE.Group(), fx = new FxHeroi({ addTimed: (o: THREE.Object3D) => (g.add(o), o) } as unknown as VFX), o = v(), c = "#ffffff";
    fx.lua(o, 0, c), fx.lanca(o, v(1, 0, 0), c), fx.onda(o, 0, c, 3, 60, 1, 1), fx.glifo(o, "runa", c), fx.brasao(o, "escudo", c), fx.roda(o, "escudo", c), fx.update(1);
    compila(g);
  }
  // de onde sai o que voa: a boca do arco ou da besta, a ponta do cajado, a palma
  saida(id: string): V3 {
    const w = this.hero.rig.weapon, h = this.hero.weapon;
    if (h === "bow" && w) return w.getWorldPosition(new THREE.Vector3());
    if (["estaca", "bola", "orbe", "prisao"].includes(id)) return this.mao("L");
    return this.ponta();
  }
  // enquanto canaliza: cada uma com a sua luz
  private tique = 0;
  canal(id: string, me: V3, dt: number) {
    const { fx, V } = this, c = SKILL[id].color;
    this.tique += dt;
    if (rnd() < dt * 9) V.spark({ pos: v(me.x + sorte(1.1), 0.1, me.z + sorte(0.9)), vel: v(0, 1.1, 0), color: "#ffffff", color2: c, life: 0.9, size: 2.6, drag: 0.6 });
    if (this.tique < 1) return;
    this.tique = 0;
    if (id === "socorros") fx.brasao(alto(me, -1.35).add(v(sorte(0.9), 0, 0.1)), "mais", c, 0.9, 0.26), som(id);
    else if (id === "retorno") fx.glifo(me, "runa", c, 1.3, 1.15, { gira: 1.2, follow: me }), fx.sobe(me, c, 16, 0.9, 2);
  }
  // pedra que quebra o chão em volta de um ponto
  private racha(p: V3, k = 1, cor = "#ffd9a0") {
    const { V, fx } = this;
    V.crack(p, 1.3 * k);
    V.dustBurst(p, Math.round(14 * k), 3 * k);
    V.ring(p, 1.3 * k, 0.32, cor, 0.2);
    fx.lascas(alto(p, 0.15), ["#8a7a66", "#6a5c4c", "#a08e74"], Math.round(10 * k), 3 * k);
  }
  private acerta(p: V3, cor: string, y = 0.85, forte = true) {
    if (forte) this.V.impact(alto(p, y), false, cor);
    this.fx.jorro(alto(p, y), cor, forte ? 12 : 6, forte ? 5 : 3.6);
  }

  private CENAS: Record<string, (c: Cena) => void> = {
    // ================================================================ Guerreiro
    brutal: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.75, de: -40, ate: 75, tilt: 62, y: 0.95, larg: 0.8, dur: 0.36 }));
      fx.em(0.2, () => (this.racha(a, 1.25, c), this.acerta(a, c), this.treme(0.5)));
      for (let i = 0; i < 5; i++) fx.em(0.2 + i * 0.012, () => this.V.spike(a.clone().add(v(sorte(1.1), 0, sorte(1.1))), 0, 0.6));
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
      fx.brasao(me, "espada", c, 1.15, 0.72);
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
      fx.em(0.57, () => (V.impact(this.ponta(), true, c), fx.jorro(this.ponta(), c, 12, 2.4), fx.brasao(me, "espada", c, 0.8, 0.6)));
    },
    linha: ({ p, q, f, c }) => {
      const { fx, V } = this;
      fx.em(0.15, () => fx.lua(p.clone().addScaledVector(f, 0.35), Math.atan2(f.x, f.z), c, { r: 1.8, de: -100, ate: 62, tilt: 88, y: 1.0, larg: 0.85, dur: 0.34 }));
      fx.em(0.18, () => (this.treme(0.45), V.wave(alto(p, 0.6), f, c, 0.7).dur = 0.36));
      q.forEach((t, i) => fx.em(0.18 + i * 0.05, () => (V.crack(t, 0.95), V.spike(t.clone().add(v(f.z * 0.3, 0, -f.x * 0.3)), 0, 0.75), V.spike(t.clone().add(v(-f.z * 0.3, 0, f.x * 0.3)), 0.02, 0.6), fx.jorro(alto(t, 0.2), c, 7, 4, v(0, 1, 0)), V.dustBurst(t, 5, 1.8))));
    },
    ombro: ({ p, yaw, f, a, c, me }) => {
      const { fx, V } = this;
      V.dustBurst(p, 12, 2.4);
      for (const t of [0.08, 0.15]) fx.em(t, () => V.afterimage(this.hero.rig, c, 0.2, 0.35));
      fx.em(0.2, () => (this.acerta(a, c, 1), fx.onda(alto(me, 1), yaw, c, 2.2, 50, 1, 2), fx.fumaca(alto(a, 0.7), "#e0d2b0", 14, 1.4, 6, { dir: f.clone().multiplyScalar(4) }), this.treme(0.4)));
    },
    pele: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.26, () => (V.crack(p, 1.4), V.dustBurst(p, 18, 2.8), V.ring(p, 1.8, 0.4, c, 0.2), this.treme(0.3)));
      // lascas de ferro sobem e fecham no corpo
      for (let i = 0; i < 30; i++) fx.em(0.28 + rnd() * 0.25, () => { const a = rnd() * 2 * PI; V.puff({ pos: v(me.x + cos(a) * 1.0, 0.1, me.z + sin(a) * 1.0), vel: v(-cos(a) * 1.8, 2.4 + rnd() * 1.6, -sin(a) * 1.8), color: i % 3 ? "#aab4c4" : "#6a7488", color2: "#dfe8f4", life: 0.55, size: 4, drag: 0.4 }); });
      fx.em(0.58, () => (V.bubble(me, "#b8c8dc", 0.9), fx.brasao(me, "escudo", "#c8d4e4", 0.95, 0.7), V.light(alto(p, 1), "#dfe8f4", 4, 0.4, 6)));
    },
    abalo: ({ p, q, c, f }) => {
      const { fx, V, G } = this;
      fx.em(0.08, () => V.dustBurst(p, 8, 1.6));
      fx.em(0.32, () => (this.racha(p, 1.8, c), V.ring(p, 2.4, 0.45, "#ffffff", 0.3), fx.jorro(alto(p, 0.3).addScaledVector(f, 0.4), c, 22, 5, v(0, 1, 0)), this.treme(0.75)));
      q.forEach((t, i) => fx.em(0.33 + (i % 3) * 0.02, () => (G.put("basalto", "sobe", t, c, 0, { s: 0.62 + rnd() * 0.25, dur: 0.8 }), V.dustBurst(t, 4, 1.6))));
    },

    // ================================================================ Paladino
    sagrado: ({ p, yaw, a, c }) => {
      const { fx, V } = this;
      fx.junta(this.ponta, c, 0.14, 16, 0.9);
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.7, de: -85, ate: 70, tilt: 86, y: 0.98, larg: 0.8, dur: 0.36 }));
      fx.em(0.2, () => (this.acerta(a, c), fx.glifo(a, "cruz", c, 1.0, 0.7, { gira: 0, yaw }), V.pillar(a, "#ffe07a", 0.45, 0.36, 0.45), fx.sobe(a, c, 14, 0.5, 2.4), this.treme(0.3)));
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
      fx.glifo(a, "sol", c, 1.15, 0.8, { gira: 1.2 });
      fx.junta(this.ponta, c, 0.12, 12, 0.7);
      fx.espadaDoCeu(a, "#ffcf5a", 0.2, 0.55);
      fx.em(0.2, () => (V.pillar(a, "#ffcf5a", 0.5, 0.5, 0.5), this.racha(a, 1.2, c), this.acerta(a, c, 0.6), fx.sobe(a, c, 20, 0.6, 3), this.treme(0.55), V.ring(p, 1, 0.3, c, 0.2)));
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
      fx.em(0.2, () => (this.acerta(a, c, 0.8), fx.glifo(a, "cruz", "#c8ffb0", 0.8, 0.6, { gira: 0.4 }), this.treme(0.25)));
      // a luz sai da ferida e volta pra quem bateu
      for (let i = 0; i < 26; i++) fx.em(0.24 + rnd() * 0.26, () => { const s = alto(a, 0.4 + rnd() * 0.9).add(v(sorte(0.8), 0, sorte(0.8))); V.spark({ pos: s, vel: alto(me, 1).sub(s).multiplyScalar(2.3).add(v(sorte(0.8), 0.9, sorte(0.8))), color: "#ffffff", color2: "#8affa0", life: 0.5, size: 4, drag: 0.4 }); });
      fx.em(0.58, () => (V.ring(me, 1.4, 0.45, "#8affa0", 0.3), fx.sobe(me, "#8affa0", 16, 0.5, 2.2)));
    },
    bencao: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.3, () => (fx.roda(me, "escudo", c, 4, 1.5, 0.95, 0.95, 0.42), V.ring(p, 2, 0.5, c, 0.3), V.dustBurst(p, 10, 2), V.bubble(me, c, 1.1), V.light(alto(p, 1), c, 4, 0.5, 6), this.treme(0.18)));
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
      fx.em(fly, () => (this.acerta(a, c), fx.glifo(a, "mira", c, 0.9, 0.5, { gira: 2 }), this.treme(0.25)));
    },
    chuva: ({ a, f, c, me, dur }) => {
      const { fx, V } = this;
      fx.glifo(a, "mira", c, 1.55, dur + 0.2, { gira: 0.4, op: 0.75 });
      fx.em(0.22, () => { for (let i = -1; i <= 1; i++) fx.lanca(alto(me, 1.9).addScaledVector(f, 0.35), v(f.x * 0.4 + i * 0.18, 1, f.z * 0.4), c, 4, 0.34, 0.36); V.impact(alto(me, 1.9).addScaledVector(f, 0.35), false, c); });
    },
    perna: ({ a, c, me, f }) => {
      const { fx, V } = this, fly = 0.24 + me.distanceTo(a) * 0.045;
      fx.em(0.17, () => fx.fumaca(alto(me, 0.6).addScaledVector(f, 0.7), "#d8c8a4", 6, 0.6, 4));
      fx.em(fly, () => (this.acerta(a, c, 0.3, false), V.ring(a, 0.8, 0.5, c, 0.9), V.ring(a, 0.6, 0.6, "#c0392b", 0.8), fx.lascas(alto(a, 0.3), ["#a8322a", "#c8503a"], 9, 2, { size: 3 })));
    },
    perfurante: ({ p, q, f, c }) => {
      const { fx, V } = this;
      fx.em(0.17, () => (fx.lanca(alto(p, 1.1).addScaledVector(f, 0.6), f, c, q.length + 1.2, 0.8, 0.42), V.impact(alto(p, 1.1).addScaledVector(f, 0.8), true, c), fx.fumaca(alto(p, 0.3), "#e0d4b4", 10, 1.4, 5), this.treme(0.25)));
      q.forEach((t, i) => fx.em(0.18 + i * 0.05, () => (V.ring(t, 0.75, 0.26, c, 0.1, 0.85), fx.jorro(alto(t, 0.85), c, 6, 4, f), V.dustBurst(t, 3, 1.2))));
    },
    recuo: ({ p, f, me }) => {
      const { fx, V } = this;
      V.dustBurst(p, 18, 2.8), V.ring(p, 1.3, 0.3, "#e8dcc0", 0.2);
      fx.lascas(alto(p, 0.6), ["#e8e0c8", "#8ab86a", "#c8b890"], 14, 1.6, { grav: 2, life: 1, dir: f.clone().multiplyScalar(-0.8) });
      for (let i = 0; i < 4; i++) fx.em(0.05 + i * 0.07, () => V.afterimage(this.hero.rig, "#a8e08a", 0.24, 0.3));
      fx.em(0.36, () => V.dustBurst(me, 12, 2));
    },
    marca: ({ a, c }) => {
      const { fx, V } = this, w = this.hero.weapon === "crossbow" ? "L" : "R";
      for (let i = 0; i < 24; i++) fx.em(0.16 + (i / 24) * 0.42, () => V.spark({ pos: this.mao(w), color: "#ffffff", color2: c, life: 0.5, size: 5, drag: 0 }));
      fx.em(0.2, () => fx.glifo(a, "mira", c, 1.15, 1.5, { gira: 0.9 }));
      fx.em(0.58, () => (fx.brasao(a.clone().setY(-0.7), "mira", c, 1.1, 0.55), V.ring(a, 1.3, 0.4, c, 0.2), fx.lanca(this.mao(w), alto(a, 1).sub(this.mao(w)), c, this.mao(w).distanceTo(alto(a, 1)), 0.18, 0.3), fx.sobe(a, c, 12, 0.6, 1.5)));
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
      for (let i = 0; i < 44; i++) fx.em(0.06 + (i / 44) * 0.3, () => { const a = i * 0.7, r = 0.9 - (i / 44) * 0.5; V.puff({ pos: v(me.x + cos(a) * r, 0.15 + (i / 44) * 1.5, me.z + sin(a) * r), vel: v(-sin(a) * 2.4, 0.3, cos(a) * 2.4), color: i % 3 ? "#3a3450" : "#6a5a90", color2: "#1a1626", life: 0.8, size: 8, drag: 1.8 }); });
      fx.em(0.36, () => (fx.fumaca(alto(p, 0.7), "#2e2840", 26, 2.2, 9, { cor2: "#14111e", r: 0.5, life: 0.9 }), V.ring(p, 1.8, 0.4, "#7a6ab0", 0.3), fx.lascas(alto(p, 1), ["#1e1a2a", "#3a3450"], 12, 2, { grav: 2.5, life: 1.1 })));
    },

    // ================================================================ Bárbaro
    machadada: ({ p, yaw, a, c }) => {
      const { fx } = this;
      fx.em(0.16, () => fx.lua(p, yaw, c, { r: 1.7, de: -110, ate: 68, tilt: 90, y: 1.0, larg: 0.95, dur: 0.38 }));
      fx.em(0.2, () => (this.racha(a, 1.6, c), this.acerta(a, c, 0.6), fx.lascas(alto(a, 0.2), ["#6a5c4c", "#9a8a72", "#4a4038"], 18, 4.4, { size: 5 }), this.treme(0.65)));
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
    "machado-voa": ({ p, yaw, c, me, f }) => {
      const { fx, V } = this;
      fx.em(0.12, () => fx.lua(p, yaw, c, { r: 1.5, de: -90, ate: 45, tilt: 82, y: 1.1, larg: 0.6, dur: 0.28 }));
      fx.em(0.16, () => (V.dustBurst(p, 8, 1.8), fx.fumaca(alto(me, 1).addScaledVector(f, 0.7), "#f0e2c8", 8, 0.8, 5)));
    },
    salto: ({ p }) => {
      const { fx, V } = this;
      fx.em(0.07, () => (V.dustBurst(p, 22, 3.2), V.ring(p, 1.4, 0.3, "#e8dcc0", 0.2), V.crack(p, 0.9)));
      for (let i = 0; i < 4; i++) fx.em(0.14 + i * 0.06, () => V.afterimage(this.hero.rig, "#ff8a4a", 0.22, 0.32));
    },
    furia: ({ me, c, p }) => {
      const { fx, V } = this;
      for (const t of [0.22, 0.42]) fx.em(t, () => (V.ring(me, 1.4, 0.3, c, 0.3, 1.1), V.impact(alto(me, 1.25), false, c), this.treme(0.2)));
      fx.em(0.58, () => {
        fx.brasao(me, "chama", c, 1.05, 0.72), V.ring(p, 2.6, 0.45, c, 0.3), V.light(alto(p, 1.2), c, 5, 0.6, 8), V.crack(p, 1.2), this.treme(0.35);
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
      fx.em(0.8, () => (V.ring(a, 1.5, 0.35, c, 0.2), V.crack(a, 1.2), V.dustBurst(a, 14, 3)));
    },
    "totem-brasa": ({ p, f, q, c }) => {
      const { fx, V } = this, t = q[0] ?? p;
      fx.em(0.21, () => (this.racha(p.clone().addScaledVector(f, 0.5), 1, c), this.treme(0.4), fx.glifo(t, "chama", "#ff7a2a", 1.0, 0.9, { gira: 0 }), V.ring(t, 2.8, 0.6, c, 0.4)));
      for (let i = 0; i < 14; i++) fx.em(0.2 + i * 0.02, () => { const a = (i / 14) * 2 * PI; fx.jorro(v(t.x + cos(a) * 0.7, 0.15, t.z + sin(a) * 0.7), "#ff6a1a", 5, 3, v(0, 1, 0), { branco: "#fff0a0", grav: 0, size: 5 }); });
    },
    "pele-urso": ({ me, p, c }) => {
      const { fx, V } = this;
      fx.em(0.24, () => (fx.brasao(me, "pata", c, 1.25, 0.85), fx.glifo(p, "pata", c, 1.2, 1.1, { gira: 0, follow: me })));
      for (const t of [0.5, 0.78]) fx.em(t, () => (V.crack(p, 1.1), V.dustBurst(p, 16, 3), V.ring(p, 1.9, 0.35, c, 0.3), this.treme(0.35)));
      for (let i = 0; i < 30; i++) fx.em(0.14 + rnd() * 0.5, () => fx.fumaca(alto(me, 0.6), i % 2 ? "#7a5230" : "#a8764a", 1, 0.9, 7, { sobe: 1.4, r: 0.6 }));
    },
    rugido: ({ me, p, q, c }) => {
      const { fx, V } = this;
      fx.em(0.2, () => (fx.glifo(p, "pata", c, 1.7, 0.9, { gira: 0 }), fx.brasao(me, "pata", c, 0.9, 0.6), V.dustBurst(p, 34, 5), V.crack(p, 1.7), this.treme(0.7), q.forEach((t) => fx.fumaca(alto(t, 0.15), "#d8c49a", 2, 1.2, 6, { dir: t.clone().sub(p).setY(0).multiplyScalar(1.6) }))));
      for (let i = 0; i < 4; i++) fx.em(0.2 + i * 0.09, () => (fx.onda(alto(me, 1), 0, i % 2 ? "#fff0d8" : c, 3.4, 180, 0.9, 1), V.ring(me, 3, 0.45, c, 0.4)));
    },

    // ================================================================ Mago
    dardo: ({ a, c, me }) => {
      const { fx, V } = this;
      fx.junta(this.ponta, "#ff8a2a", 0.13, 8, 0.4);
      fx.em(0.16, () => (V.impact(this.ponta(), false, c), fx.jorro(this.ponta(), c, 8, 2.6)));
      fx.em(0.24 + me.distanceTo(a) * 0.045, () => (this.acerta(a, c, 0.85, false), fx.sobe(a, "#ff6a1a", 12, 0.4, 2.6, { branco: "#fff0a0", size: 4.6, life: 0.5 }), fx.fumaca(alto(a, 0.8), "#5a4a42", 5, 0.5, 5)));
    },
    nova: ({ p, q, c }) => {
      const { fx, V, G } = this;
      fx.junta(this.ponta, c, 0.26, 22, 1);
      fx.em(0.32, () => {
        fx.glifo(p, "floco", c, 2.0, 1.2, { gira: 0.3 }), V.ring(p, 2.5, 0.45, "#ffffff", 0.3), V.ring(p, 2, 0.6, c, 0.2), V.light(alto(p, 1), c, 5, 0.5, 8), this.treme(0.4);
        q.forEach((t) => G.put("gelo", "sobe", t, c, rnd() * 0.05, { s: 0.55 + rnd() * 0.25, dur: 1 }));
        fx.fumaca(alto(p, 0.2), "#e8f8ff", 30, 3.4, 7, { cor2: "#a8d8f0", sobe: 0.4, life: 0.9 }), fx.lascas(alto(p, 0.3), ["#ffffff", "#bfe8ff"], 18, 3.4);
      });
    },
    raios: ({ q, c, me }) => {
      const { fx, V } = this;
      // o céu desce no cajado, passa pelo braço e pula de alvo em alvo
      fx.em(0.09, () => { const t = this.ponta(); V.zap([t.clone().add(v(0.7, 4.6, -0.6)), t.clone().add(v(-0.3, 2.4, 0)), t], c, 0.2); });
      const de = () => (this.hero.weapon === "wand" ? this.ponta() : this.mao("L"));
      fx.em(0.2, () => (V.zap([de(), alto(q[0], 0.85)], c, 0.3), V.impact(de(), false, c), this.acerta(q[0], c), this.treme(0.3)));
      fx.em(0.3, () => V.zap([de(), alto(q[0], 0.7)], "#ffffff", 0.16));
      q.slice(1).forEach((t, i) => fx.em(0.2 + (i + 1) * 0.16, () => (V.zap([alto(q[i], 0.85), alto(t, 0.85)], c), this.acerta(t, c, 0.85, false))));
      for (let i = 0; i < 6; i++) fx.em(0.24 + i * 0.07, () => { const t = q[i % q.length], a = rnd() * 6.28; V.zap([alto(t, 0.1).add(v(cos(a) * 0.6, 0, sin(a) * 0.6)), alto(t, 0.9)], c, 0.12); });
      void me;
    },
    estaca: ({ a, c, me }) => {
      const { fx, V, G } = this;
      fx.junta(() => this.mao("L"), c, 0.14, 18, 0.6, 4);
      fx.em(0.16, () => fx.fumaca(this.mao("L"), "#e8f8ff", 6, 0.6, 4));
      fx.em(0.24 + me.distanceTo(a) * 0.045, () => (this.acerta(a, c), G.put("gelo", "sobe", a, c, 0, { s: 1.05, dur: 1.3 }), fx.glifo(a, "floco", c, 0.95, 0.9, { gira: 0.4 }), fx.lascas(alto(a, 0.8), ["#ffffff", "#bfe8ff", "#8ad0f0"], 16, 3.2), fx.fumaca(alto(a, 0.3), "#e8f8ff", 10, 1.2, 6), V.ring(a, 1.2, 0.35, c, 0.2), this.treme(0.25)));
    },
    "passo-arcano": ({ q, c, me }) => {
      const { fx, V } = this;
      V.afterimage(this.hero.rig, c, 0.45, 0.6);
      for (const [i, t] of q.entries()) fx.em(i * 0.07, () => (fx.glifo(t, "runa", c, 0.95, 0.6, { gira: i ? 4 : -4 }), V.pillar(t, c, 0.3, 0.2, 0.3), fx.sobe(t, c, 20, 0.5, 3), V.impact(alto(t, 0.9), !!i, c)));
      const [s, e] = [q[0], q[q.length - 1]];
      for (let i = 0; i < 18; i++) fx.em((i / 18) * 0.1, () => V.spark({ pos: alto(s.clone().lerp(e, i / 18), 0.9 + sorte(0.8)), vel: v(sorte(1), sorte(1), sorte(1)), color: "#ffffff", color2: c, life: 0.5, size: 4, drag: 1 }));
      fx.em(0.24, () => V.ring(me, 1.5, 0.35, c, 0.2));
    },
    "escudo-magico": ({ me, p, c, dur }) => {
      const { fx, V } = this;
      // a mão risca o círculo no ar
      for (let i = 0; i < 30; i++) fx.em(0.12 + (i / 30) * 0.44, () => V.spark({ pos: this.mao("L"), color: "#ffffff", color2: c, life: 0.6 - (i / 30) * 0.2, size: 5.4, drag: 0 }));
      fx.em(0.6, () => (V.bubble(me, c, Math.max(1, dur - 0.6)), fx.roda(me, "runa", c, 3, 1.3, 0.95, 0.95, 0.42), V.ring(p, 1.9, 0.45, c, 0.3), V.light(alto(p, 1.1), c, 4, 0.5, 7), fx.jorro(this.mao("L"), c, 14, 2.6)));
    },
    bola: ({ c, me, f }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L"), "#ff8a2a", 0.14, 22, 0.8, 4.6);
      fx.em(0.165, () => (V.impact(this.mao("L"), true, c), V.ring(me, 1.2, 0.3, c, 0.2), fx.jorro(this.mao("L"), "#ff7a1a", 14, 4, f, { branco: "#fff0a0" }), fx.fumaca(alto(me, 0.2), "#d8c49a", 8, 1.6, 5), this.treme(0.2)));
    },
    foco: ({ me, p, c }) => {
      const { fx, V } = this;
      fx.glifo(p, "runa", c, 1.3, 1.4, { gira: 1.4, follow: me });
      for (let i = 0; i < 54; i++) fx.em(0.15 + (i / 54) * 0.75, () => { const a = i * 0.8, r = 0.85; V.spark({ pos: v(me.x + cos(a) * r, 0.1 + ((i * 7) % 20) * 0.05, me.z + sin(a) * r), vel: v(-sin(a) * 1.6, 1.5, cos(a) * 1.6), color: "#ffffff", color2: c, life: 0.7, size: 3.6, drag: 0.4 }); });
      for (let i = 0; i < 8; i++) fx.em(0.3, () => { const a = (i / 8) * 6.28; V.puff({ pos: v(p.x + cos(a) * 1.1, 0.1, p.z + sin(a) * 1.1), vel: v(0, 1.2 + rnd() * 0.5, 0), color: "#9a8e7c", color2: "#6a6052", life: 0.9, size: 5, drag: 1.2 }); });
      fx.em(0.82, () => (V.impact(alto(me, 1.5), false, c), fx.brasao(me, "estrela", c, 0.8, 0.6), V.ring(p, 1.8, 0.4, c, 0.3)));
    },
    meteoro: ({ a, me }) => {
      const { fx, V } = this;
      fx.glifo(a, "runa", "#ff7a2a", 1.65, 1.1, { gira: 1.6 });
      for (let i = 0; i < 30; i++) fx.em(0.25 + (i / 30) * 0.7, () => { const s = rnd() < 0.5 ? "L" : "R"; V.spark({ pos: this.mao(s as "L"), vel: v(sorte(0.6), 1.8, sorte(0.6)), color: "#fff0a0", color2: "#ff6a1a", life: 0.5, size: 4.4, drag: 0.6 }); });
      for (let i = 0; i < 20; i++) fx.em(0.2 + i * 0.038, () => fx.sobe(a, "#ff8a2a", 2, 1.4, 1.6, { branco: "#fff0a0" }));
      fx.em(0.4, () => V.light(alto(me, 2), "#ff8a2a", 4, 0.7, 7));
    },
    orbe: ({ c, me }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L"), c, 0.15, 26, 0.9, 4.4);
      fx.em(0.16, () => (V.ring(me, 1.5, 0.4, c, 0.2), V.impact(this.mao("L"), true, c), fx.sobe(me, c, 10, 0.7, 1.4)));
    },
    familiar: ({ me, c, p }) => {
      const { fx, V } = this;
      fx.junta(() => this.mao("L").add(v(0, 0.12, 0)), c, 0.4, 26, 0.7);
      for (let i = 0; i < 30; i++) fx.em(0.5 + (i / 30) * 0.4, () => { const a = i * 0.55, m = this.mao("L"); V.spark({ pos: v(m.x + cos(a) * i * 0.022, m.y + i * 0.03, m.z + sin(a) * i * 0.022), color: "#ffffff", color2: i % 2 ? c : "#8ae0ff", life: 0.6, size: 4.4, drag: 0 }); });
      fx.em(0.66, () => (V.impact(this.mao("L").add(v(0, 0.3, 0)), false, c), fx.brasao(me, "estrela", c, 0.8, 0.5), V.ring(p, 1.5, 0.45, c, 0.3)));
    },
    prisao: ({ a, c }) => {
      const { fx, V } = this;
      fx.glifo(a, "runa", c, 1.6, 0.6, { gira: -2.4 });
      fx.em(0.24, () => V.impact(this.mao("L"), false, c));
      fx.em(0.05, () => fx.junta(() => this.mao("L"), c, 0.16, 12, 0.6));
    },
    // ================================================================ gerais
    corrida: ({ me, p, c, f }) => {
      const { fx, V } = this;
      fx.em(0.18, () => (V.dustBurst(p, 16, 3), fx.fumaca(alto(p, 0.2), "#f0e8d0", 12, 0.8, 6, { dir: f.clone().multiplyScalar(-3) }), fx.brasao(me, "estrela", c, 0.7, 0.5)));
    },
  };

  // explosão que cai num quadrado
  estoura(id: string, p: V3) {
    const { fx, V, G } = this, c = SKILL[id].color;
    som(id + "!");
    if (id === "explosiva" || id === "bola" || id === "meteoro") {
      const k = id === "meteoro" ? 1.7 : id === "bola" ? 1.15 : 1;
      this.racha(p, 1.1 * k, c), this.acerta(p, c, 0.6), V.ring(p, 2 * k, 0.4, "#fff0b0", 0.3), V.light(alto(p, 1), "#ff8a2a", 5 * k, 0.5, 9), this.treme(0.45 * k);
      for (let i = 0; i < 22 * k; i++) { const a = rnd() * 6.28, r = rnd() * 1.1 * k; V.spark({ pos: v(p.x + cos(a) * r, 0.2, p.z + sin(a) * r), vel: v(cos(a) * 2, 2.4 + rnd() * 3.4 * k, sin(a) * 2), color: "#fff6c0", color2: i % 3 ? "#ff6a1a" : "#ffb03a", life: 0.6 + rnd() * 0.3, size: 7 * k, drag: 1.6 }); }
      fx.fumaca(alto(p, 0.6), "#5a4e48", 14 * k, 1.6 * k, 10, { cor2: "#2e2826", sobe: 2, life: 1.1, r: 0.8 });
      if (id === "bola") for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; G.put("labareda", "sobe", p.clone().add(v(cos(a) * 0.7, 0, sin(a) * 0.7)), c, 0.02 * i, { s: 0.6, dur: 0.6 }); }
      if (id === "meteoro") {
        V.crack(p, 2.8), G.put("brasa", "sobe", p, c, 0, { s: 1.7, dur: 1.4 });
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; G.put(i % 2 ? "basalto" : "labareda", "sobe", p.clone().add(v(cos(a) * 1.25, 0, sin(a) * 1.25)), c, 0.02 + rnd() * 0.05, { s: 0.7 + rnd() * 0.25, dur: 1.1 }); }
        fx.em(0.12, () => V.ring(p, 3.6, 0.6, "#ff8a3a", 0.8)), fx.lascas(alto(p, 0.4), ["#3a2a24", "#ff8a3a", "#5a4036"], 30, 5.5, { size: 5, life: 1 });
      }
    } else if (id === "salto") {
      this.racha(p, 2, c), V.ring(p, 2.8, 0.45, "#ffffff", 0.4), this.acerta(p, c, 0.4), this.treme(0.85);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + 0.2; G.put("basalto", "sobe", p.clone().add(v(cos(a) * 1.15, 0, sin(a) * 1.15)), c, rnd() * 0.04, { s: 0.6 + rnd() * 0.3, dur: 0.8 }); }
      fx.fumaca(alto(p, 0.15), "#d8c49a", 26, 4, 7, { life: 0.8 });
    } else if (id === "prisao") {
      const dur = SKILL[id].root!;
      fx.glifo(p, "runa", c, 1.6, dur, { gira: 0.5 }), V.ring(p, 1.9, 0.4, c, 0.3), V.light(alto(p, 0.8), c, 4, 0.5, 7), fx.sobe(p, c, 22, 1.2, 2), this.treme(0.25);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; G.put("corrente", "sobe", p.clone().add(v(cos(a) * 0.95, 0, sin(a) * 0.95)), c, i * 0.02, { s: 0.95, dur, rot: PI - a }); }
    }
  }
}
