import * as THREE from "three";
import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { animeMaterial } from "./materials";
import { paintGeo } from "./rig";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades do nível 50, das oito classes. Três partes: a cena de quando se usa, o pulso (a que continua fazendo efeito
// de tempos em tempos: giro, brasa, totem, veneno que salta) e a aura (o que fica no corpo enquanto dura).
const { sin, cos, PI, random: rnd, sqrt } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y), CIMA = v(0, 1, 0), BAIXO = v(0, -1, 0.03);
const roda = (n: number, r: number, f: (x: number, z: number, a: number, i: number) => void, g = 0) => { for (let i = 0; i < n; i++) { const a = g + (i / n) * 2 * PI; f(cos(a) * r, sin(a) * r, a, i); } };

// duas máscaras de madeira que flutuam e investem (Espíritos do Mato)
let mascaras: THREE.BufferGeometry | null = null, madeira: THREE.Material | null = null;
const mascara = () => {
  if (!mascaras) {
    const m = (g: THREE.BufferGeometry, c: string) => paintGeo(g, c), l = [m(new THREE.SphereGeometry(0.3, 18, 14).scale(0.82, 1.2, 0.4), "#7a5236")];
    for (const s of [1, -1]) l.push(m(new THREE.SphereGeometry(0.075, 10, 8).scale(1.25, 0.6, 0.5).rotateZ(s * -0.35).translate(s * 0.11, 0.07, 0.105), "#c8ffe8"), m(new THREE.ConeGeometry(0.055, 0.34, 7).rotateZ(s * -0.6).translate(s * 0.2, 0.38, 0), "#d8c8a0"), m(new THREE.BoxGeometry(0.035, 0.2, 0.03).rotateZ(s * 0.3).translate(s * 0.17, -0.12, 0.1), "#e8dcc0"));
    l.push(m(new THREE.ConeGeometry(0.05, 0.2, 5).rotateX(-0.25).translate(0, -0.05, 0.13), "#5c3a26"), m(new THREE.SphereGeometry(0.1, 10, 6).scale(1.2, 0.45, 0.4).translate(0, -0.21, 0.09), "#3a2218"));
    const g = new THREE.BufferGeometry(), at = ["position", "normal", "color"] as const, ix: number[] = [];
    let n = 0;
    const dados = at.map(() => [] as number[]);
    for (const q of l) {
      at.forEach((k, i) => { for (const x of q.getAttribute(k).array) dados[i].push(x); });
      const c = q.getAttribute("position").count;
      if (q.index) for (const i of q.index.array) ix.push(i + n);
      else for (let i = 0; i < c; i++) ix.push(i + n);
      n += c;
    }
    at.forEach((k, i) => g.setAttribute(k, new THREE.Float32BufferAttribute(dados[i], 3)));
    mascaras = g.setIndex(ix);
  }
  return new THREE.Mesh(mascaras, (madeira ??= animeMaterial({ vertexColors: true })));
};
const bando: { ate: number; vez: number; alvo: V3 | null; t: number } = { ate: 0, vez: 0, alvo: null, t: 0 };

export function cenas50({ fx, V, ponta, mao, acerta, treme }: Mesa): Record<string, (c: Cena) => void> {
  const lado = (f: V3) => v(f.z, 0, -f.x);
  const espiral = (me: V3, c: string, n: number, dur: number, r: number, y: number, volta = 0.55) => { for (let i = 0; i < n; i++) fx.em((i / n) * dur, () => { const a = i * volta, k = i / n; V.spark({ pos: v(me.x + cos(a) * r * (1 - k * 0.4), 0.1 + k * y, me.z + sin(a) * r * (1 - k * 0.4)), vel: v(-sin(a) * 1.4, 0.8, cos(a) * 1.4), color: "#ffffff", color2: c, life: 0.55, size: 4.4, drag: 1 }); }); };
  const pingos = (p: V3, c: string, n: number, r = 0.2) => { for (let i = 0; i < n; i++) V.puff({ pos: p.clone().add(v(sorte(r), sorte(r), sorte(r))), vel: v(sorte(1), 0.6 + rnd(), sorte(1)), color: c, life: 0.55, size: 3.4, drag: 0.6, gravity: 6 }); };
  return {
    // ================================================================ Guerreiro
    // o ferro inteiro desce reto: uma linha branca do céu ao chão, e o corte abre pros dois lados
    "golpe-misericordia": ({ a, f, c }) => {
      fx.junta(ponta, "#ffffff", 0.17, 22, 1.1);
      fx.em(0.19, () => (fx.lanca(alto(a, 3.6), BAIXO, "#ffffff", 3.6, 0.34, 0.28), fx.lanca(alto(a, 3.6), BAIXO, c, 3.7, 0.9, 0.4)));
      fx.em(0.21, () => { acerta(a, c, 0.95), V.dustBurst(a, 22, 4), V.light(alto(a, 1), c, 6, 0.32, 9), treme(0.7); for (const s of [1, -1]) for (const y of [0.35, 0.9]) fx.lanca(alto(a, y), lado(f).multiplyScalar(s).addScaledVector(CIMA, 0.12), y > 0.5 ? "#ffffff" : c, 2.3, 0.3, 0.3); fx.lascas(alto(a, 0.8), ["#ffe0c0", "#c8d0dc", "#ffffff"], 20, 4.6, { size: 3.4 }); });
      fx.em(0.34, () => V.ring(a, 2.4, 0.4, c, 0.5));
    },
    redemoinho: ({ p, c }) => { fx.em(0.1, () => (V.ring(p, 2.1, 0.4, c, 0.4), V.dustBurst(p, 18, 3.4), V.light(alto(p, 1), c, 1.4, 0.3, 6))); },
    // o sangue do chão sobe pela lâmina
    sede: ({ me, p, c }) => {
      for (let i = 0; i < 34; i++) fx.em(0.1 + i * 0.014, () => { const a = rnd() * 6.28, d = ponta(); const o = v(me.x + cos(a) * 1.1, 0.12, me.z + sin(a) * 1.1); V.spark({ pos: o, vel: d.sub(o).multiplyScalar(2.6), color: "#ffb0b8", color2: c, life: 0.38, size: 5, drag: 0.2 }); });
      fx.em(0.56, () => (fx.brasao(me, "@sede", c, 1, 0.7), V.light(ponta(), c, 4, 0.5, 7), V.ring(p, 1.7, 0.4, c, 0.3), fx.jorro(ponta(), c, 14, 3, CIMA)));
    },
    // o grito vai até a borda, e de lá todo mundo é puxado pra ele
    chamado: ({ me, p, c, yaw }) => {
      fx.em(0.28, () => { for (let k = 0; k < 4; k++) fx.onda(alto(me, 0), yaw + (k * PI) / 2, c, 6.4, 44, 1, 2); treme(0.4), V.light(alto(p, 1.4), c, 2.2, 0.5, 10), fx.brasao(me, "@chamado", c, 1.1, 0.8); });
      fx.em(0.56, () => roda(16, 6.2, (x, z) => fx.lanca(v(p.x + x, 0.5, p.z + z), v(-x, 0, -z), c, 2.2, 0.16, 0.32)));
      fx.em(0.76, () => (V.ring(p, 1.4, 0.3, c, 0.5), fx.glifo(p, "@chamado", c, 1.5, 0.9, { follow: me, gira: 0.4 })));
    },
    // finca o pé e vira parede
    muralha: ({ me, p, c, dur }) => {
      fx.em(0.24, () => (V.bubble(me, c, dur - 0.2), V.dustBurst(p, 26, 3.6), V.ring(p, 1.8, 0.4, "#ffffff", 0.3), fx.fumaca(alto(p, 0.2), "#d8d4c8", 16, 2, 7), treme(0.5), fx.brasao(me, "@muralha", c, 1.1, 0.8)));
    },
    // ================================================================ Paladino
    // três feixes se fecham no alvo e viram um
    veredito: ({ a, c, f }) => {
      roda(3, 2.3, (x, z, _a, i) => fx.em(0.03 + i * 0.03, () => { const o = v(a.x + x, 3.4, a.z + z); fx.lanca(o, alto(a, 0.9).sub(o), c, 3.4, 0.26, 0.24); }), PI / 2);
      fx.em(0.2, () => (fx.lanca(alto(a, 4.4), BAIXO, "#fff8d8", 4.5, 1.1, 0.42), acerta(a, c, 0.95), fx.glifo(a, "@veredito", c, 1.6, 0.9, { gira: 0, yaw: Math.atan2(f.x, f.z) }), V.ring(a, 2.2, 0.45, c, 0.4), V.light(alto(a, 1.2), c, 7, 0.4, 9), treme(0.6), fx.sobe(a, c, 22, 0.9, 3)));
    },
    fervor: ({ me, p, c }) => {
      espiral(me, c, 40, 0.5, 1.0, 1.9);
      fx.em(0.5, () => (fx.brasao(me, "@fervor", c, 1, 0.7), V.ring(p, 1.9, 0.4, "#fff0c0", 0.3), V.light(alto(p, 1.3), c, 1.8, 0.5, 8), fx.sobe(me, c, 20, 0.7, 2.6)));
    },
    brasa: ({ me, p, c, dur }) => {
      fx.em(0.22, () => (fx.glifo(p, "@brasa", c, 2.4, dur - 0.2, { follow: me, gira: 0.5, op: 0.55 }), V.ring(p, 2.7, 0.5, "#fff0b0", 0.4), V.light(alto(p, 0.8), c, 1.8, 0.5, 8), treme(0.3)));
    },
    // um cercado de estacas de luz, da altura do joelho ao peito, que fica de pé enquanto vale
    "muralha-fe": ({ me, p, c, dur }) => {
      const borda: [number, number][] = [];
      for (let i = -3; i <= 3; i++) for (const s of [-1.6, 1.6]) borda.push([i * 0.533, s]), Math.abs(i) < 3 && borda.push([s, i * 0.533]);
      fx.em(0.2, () => (fx.glifo(p, "@muralha-fe", c, 1.65, dur - 0.2, { gira: 0, op: 0.5 }), fx.brasao(me, "@muralha-fe", c, 0.9, 0.6), V.light(alto(p, 1), c, 1.8, 0.5, 8)));
      for (let t = 0.2; t < dur - 0.3; t += 0.7) fx.em(t, () => borda.forEach(([x, z], i) => fx.lanca(v(p.x + x, 0.02, p.z + z), CIMA, i % 3 ? c : "#ffffff", 0.95 + (i % 2) * 0.16, 0.22, 1.05)));
    },
    "bencao-coragem": ({ me, p, c }) => {
      fx.em(0.2, () => fx.junta(ponta, c, 0.3, 26, 1.2));
      fx.em(0.52, () => (fx.brasao(me, "@bencao-coragem", c, 1.2, 0.8), V.light(ponta(), c, 5, 0.5, 8), V.ring(p, 1.6, 0.5, c, 0.3)));
      fx.em(0.56, () => roda(12, 0.62, (x, z, _a, i) => fx.em(i * 0.02, () => fx.lanca(v(me.x + x, 1.95, me.z + z), v(x, 1.1, z), i % 2 ? c : "#fff8d0", 0.55, 0.12, 0.5))));
    },
    // ================================================================ Caçadora
    // uma flecha só, e o risco dela atravessa o alvo
    abate: ({ me, a, f, c }) => {
      const D = Math.max(1, a.distanceTo(me)), voo = 0.24 + D * 0.045;
      fx.junta(ponta, "#ffffff", 0.14, 18, 0.9);
      fx.em(0.16, () => (fx.lanca(alto(me, 1.1).addScaledVector(f, 0.4), f, c, D, 0.12, 0.34), V.ring(alto(me, 0).addScaledVector(f, 0.7), 0.7, 0.22, c, 0.1, 1.1)));
      fx.em(voo, () => { fx.lanca(alto(a, 1).addScaledVector(f, -0.6), f, "#ffffff", 3.4, 0.34, 0.3), fx.lanca(alto(a, 1).addScaledVector(f, -0.4), f, c, 3.6, 0.7, 0.36), acerta(a, c, 1), V.light(alto(a, 1), c, 5, 0.3, 8), treme(0.5), fx.jorro(alto(a, 1).addScaledVector(f, 0.4), c, 20, 6, f, { size: 4 }); });
    },
    rajada: ({ me, p, c }) => { fx.em(0.08, () => (V.ring(p, 1.4, 0.35, c, 0.3), V.dustBurst(p, 10, 2.4), fx.sobe(me, c, 12, 0.7, 2))); },
    // o vento dá três voltas nela, do pé à cabeça
    vento: ({ me, p, c }) => {
      for (let i = 0; i < 6; i++) fx.em(0.08 + i * 0.07, () => fx.lua(me, i * 1.9, i % 2 ? "#ffffff" : c, { r: 1.15 - i * 0.06, de: -150, ate: 120, tilt: i % 2 ? 8 : -8, y: 0.2 + i * 0.3, larg: 0.2, dur: 0.42, follow: me }));
      fx.em(0.44, () => (fx.brasao(me, "@vento", c, 0.9, 0.62), V.ring(p, 2, 0.45, c, 0.4), V.dustBurst(p, 14, 3)));
    },
    // névoa rala e clara: vê-se quem está dentro
    nevoa: ({ me, a, c, dur }) => {
      fx.em(0.2, () => fx.nevoa(mao("R"), "#f0f8f8", c, 8, 1.2, 7, { r: 0.2, life: 0.5 }));
      fx.em(0.34, () => (fx.glifo(a, "@nevoa", c, 2.5, dur - 0.4, { gira: 0.12, op: 0.4 }), V.ring(a, 2.9, 0.6, "#ffffff", 0.4)));
      const sopra = (n: number, r0: number) => { for (let i = 0; i < n; i++) { const w = rnd() * 6.28, r = r0 * sqrt(rnd()); V.puff({ pos: v(a.x + cos(w) * r, 0.12 + rnd() * 0.25, a.z + sin(w) * r), vel: v(-sin(w) * 0.35, 0.05, cos(w) * 0.35), color: i % 3 ? "#dce8ea" : "#c4d4d8", color2: "#a8bcc2", life: 1.7 + rnd() * 0.6, size: 20 + rnd() * 10, drag: 0.8, fumo: true }); } };
      fx.em(0.36, () => sopra(16, 2));
      for (let t = 0.8; t < dur - 1.2; t += 0.3) fx.em(t, () => sopra(3, 2.5));
      void me;
    },
    peconha: ({ me, p, c }) => {
      for (let i = 0; i < 14; i++) fx.em(0.14 + i * 0.03, () => pingos(ponta().lerp(mao("R"), rnd() * 0.7), c, 2, 0.08));
      fx.em(0.56, () => (fx.brasao(me, "@peconha", c, 1, 0.62), V.ring(p, 1.5, 0.4, c, 0.2), V.light(alto(p, 1.2), c, 1.4, 0.4, 6)));
    },
    // ================================================================ Bárbaro
    // o machado passa deitado, na altura do pescoço, e não para
    decapitar: ({ me, a, f, yaw, c }) => {
      fx.em(0.16, () => (fx.lua(me, yaw, c, { r: 2.3, de: -150, ate: 150, tilt: 4, y: 1.35, larg: 1.0, dur: 0.34 }), fx.lua(me, yaw, "#ffe8d0", { r: 2.15, de: -130, ate: 140, tilt: 4, y: 1.35, larg: 0.3, dur: 0.26 })));
      fx.em(0.21, () => (acerta(a, c, 1.35), fx.jorro(alto(a, 1.35), "#d8281e", 26, 5, lado(f).addScaledVector(CIMA, 0.5), { size: 4.6, grav: 8, life: 0.7, branco: "#ff9080" }), V.light(alto(a, 1.3), c, 5, 0.3, 8), treme(0.75), V.dustBurst(a, 14, 3)));
    },
    "sangue-ferve": ({ me, p, c }) => {
      for (let i = 0; i < 24; i++) fx.em(0.1 + i * 0.02, () => { const a = rnd() * 6.28; V.puff({ pos: v(me.x + cos(a) * 0.4, 0.4 + rnd() * 1.1, me.z + sin(a) * 0.4), vel: v(cos(a) * 0.5, 1.4 + rnd(), sin(a) * 0.5), color: i % 2 ? "#ffd8cc" : "#ff9a84", color2: "#e8b0a0", life: 0.7, size: 13, drag: 1.4, fumo: true }); });
      fx.em(0.58, () => (fx.brasao(me, "@sangue-ferve", c, 1.1, 0.76), V.ring(p, 2.2, 0.45, c, 0.4), fx.jorro(alto(p, 1.2), c, 24, 4, CIMA, { grav: 7, size: 4.6 }), V.light(alto(p, 1.2), c, 2.2, 0.5, 8), treme(0.4)));
    },
    // passa o fio na própria mão, dos dois lados
    "dois-gumes": ({ me, p, c }) => {
      fx.em(0.2, () => pingos(mao("L"), c, 9)), fx.em(0.36, () => pingos(mao("L"), c, 9));
      fx.em(0.52, () => { for (const s of [1, -1]) fx.lanca(v(me.x - s * 1.1, 2.1, me.z), v(s, -0.75, 0.05), s > 0 ? c : "#ffd0d4", 2.7, 0.3, 0.32); fx.brasao(me, "@dois-gumes", c, 1, 0.74), V.ring(p, 1.6, 0.35, c, 0.3), V.light(alto(p, 1.2), c, 1.8, 0.4, 7), treme(0.3); });
    },
    "totem-pedra": ({ q, c }) => { const t = q[0]; fx.em(0.22, () => (V.dustBurst(t, 26, 3.4), fx.fumaca(alto(t, 0.2), "#d8d4c4", 16, 2.2, 7), fx.lascas(alto(t, 0.2), ["#a8b0a0", "#7c8478", "#c8ccbc"], 18, 3.6, { size: 3.6 }), fx.glifo(t, "@totem-pedra", c, 1.4, 1.2, { gira: 0 }), V.ring(t, 2.7, 0.5, c, 0.3), treme(0.45))); },
    // a fumaça sobe do chão e ganha cara
    espiritos: ({ me, p, c, dur }) => {
      for (const s of [1, -1]) for (let i = 0; i < 12; i++) fx.em(0.1 + i * 0.03, () => fx.nevoa(v(p.x + s * 0.9, 0.15 + i * 0.13, p.z), "#e0fff0", c, 2, 0.5, 8, { r: 0.24, life: 0.7, sobe: 0.6 }));
      fx.em(0.5, () => {
        fx.brasao(me, "@espiritos", c, 0.9, 0.62), V.light(alto(p, 1.4), c, 1.8, 0.5, 8);
        bando.alvo = null, bando.t = 9, bando.ate = performance.now() + 400;
        const g = new THREE.Group(), l = [mascara(), mascara()], volta = [0, 0];
        g.add(...l);
        V.addTimed(g, dur - 0.5, (o, k, t) => {
          o.position.set(0, 0, 0), (o.visible = performance.now() < bando.ate);
          const some = Math.min(1, t * 5, (1 - k) * 14);
          l.forEach((m, i) => {
            // cada uma ronda um ombro; quando é a vez dela, dispara no alvo e volta
            const a = t * 1.3 + i * PI, casa = v(me.x + cos(a) * 0.95, 1.55 + sin(t * 2.2 + i) * 0.14, me.z + sin(a) * 0.7), vai = bando.vez % 2 === i && bando.alvo ? Math.max(0, sin(Math.min(1, bando.t / 0.46) * PI)) : 0;
            volta[i] = vai;
            m.position.copy(casa);
            if (vai > 0) m.position.lerp(alto(bando.alvo!, 1.05), vai);
            const olha = vai > 0 ? Math.atan2(bando.alvo!.x - casa.x, bando.alvo!.z - casa.z) : sin(t * 1.1 + i * 2) * 0.5;
            m.rotation.set(vai * 0.5, olha, sin(t * 3 + i) * 0.1), m.scale.setScalar(Math.max(0.01, some) * (1 + vai * 0.25));
            if (rnd() < 0.3 + vai) V.puff({ pos: m.position.clone().add(v(sorte(0.2), -0.1, sorte(0.2))), vel: v(0, 0.3, 0), color: "#d0f8e8", color2: c, life: 0.55, size: 9 + vai * 6, drag: 1.4 });
          });
        });
      });
    },
    // ================================================================ Mago
    // acende por dentro, sobe em chama fina e se desfaz em cinza clara
    cinzas: ({ me, a, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(t, () => (acerta(a, c, 1), V.light(alto(a, 1), "#ffb060", 7, 0.6, 9), V.fogo(a, 0.8, 0.9, 1.9), treme(0.5), V.ring(a, 1.8, 0.4, "#fff0c0", 0.4)));
      for (let i = 0; i < 40; i++) fx.em(t + 0.06 + i * 0.016, () => { const w = i * 0.7, r = 0.5 * (1 - i / 60); V.puff({ pos: v(a.x + cos(w) * r, 0.3 + (i / 40) * 1.6, a.z + sin(w) * r), vel: v(-sin(w) * 1.1, 1.3, cos(w) * 1.1), color: i % 3 ? "#e8dcd0" : "#ffc88a", color2: "#c8bcb4", life: 0.8, size: i % 3 ? 4.4 : 6, drag: 1 }); });
    },
    // raio atrás de raio, cada um num canto
    "tempestade-raios": ({ a, c, dur }) => {
      fx.em(0.3, () => (fx.glifo(a, "@tempestade-raios", c, 2.6, dur - 0.2, { gira: 0.35, op: 0.5 }), V.ring(a, 2.9, 0.5, "#ffffff", 0.4)));
      for (let t = 0.45; t < dur; t += 0.15) fx.em(t, () => {
        const w = rnd() * 6.28, r = 2.4 * sqrt(rnd()), p = v(a.x + cos(w) * r, 0.05, a.z + sin(w) * r), pts = [p.clone().add(v(sorte(0.8), 5.6, -0.6))];
        for (let y = 4.6; y > 0.6; y -= 0.9) pts.push(p.clone().add(v(sorte(0.55), y, sorte(0.3))));
        pts.push(p);
        V.zap(pts, c, 0.2), V.ring(p, 0.9, 0.24, c, 0.1), fx.jorro(alto(p, 0.1), c, 7, 3.6, CIMA, { size: 3.6 });
      });
      for (let t = 0.5; t < dur; t += 1) fx.em(t, () => (V.light(alto(a, 2), "#fff6c0", 5, 0.2, 9), treme(0.14)));
    },
    "brasa-viva": ({ me, p, c }) => {
      fx.junta(() => mao("L"), "#ffd070", 0.36, 26, 1.1);
      fx.em(0.5, () => (V.fogo(alto(p, 0), 0.9, 0.7, 1.5), fx.brasao(me, "@brasa-viva", c, 1, 0.7), V.ring(p, 1.8, 0.4, "#ffd890", 0.3), V.light(alto(p, 1.3), "#ff9a4a", 2.2, 0.6, 8)));
    },
    // ================================================================ limpar bando: o ataque em área do nível 4
    // um risco de aço da direita pra esquerda, e a poeira que ele puxa rente ao chão
    "meia-lua": ({ p, yaw, q, c }) => {
      fx.em(0.16, () => (fx.lua(p, yaw, c, { r: 2.9, de: -78, ate: 78, y: 0.86, larg: 0.9, dur: 0.34 }), fx.lua(p, yaw, "#ffffff", { r: 2.2, de: -70, ate: 74, y: 0.98, larg: 0.34, dur: 0.28 })));
      for (let i = 0; i < 16; i++) fx.em(0.18 + i * 0.009, () => { const w = yaw + (0.5 - i / 15) * 2.3, d = v(sin(w), 0, cos(w)); V.puff({ pos: p.clone().addScaledVector(d, 1.5 + rnd()).setY(0.1), vel: v(d.x * 2.6, 0.7, d.z * 2.6), color: "#d8ccb0", color2: "#9a8c70", life: 0.45, size: 4.4, drag: 2.6 }); });
      fx.em(0.26, () => q.forEach((t) => acerta(t, c, 0.7, false)));
    },
    // a pancada abre um sol deitado: raios que correm rente ao chão
    "queda-luz": ({ me, p, q, c }) => {
      fx.junta(() => ponta(), c, 0.3, 18, 0.7);
      fx.em(0.36, () => { fx.glifo(p, "@queda-luz", c, 2.3, 3.3, { gira: 0.4 }), V.ring(p, 2.7, 0.42, "#ffffff", 0.3), V.light(alto(p, 0.8), c, 6, 0.4, 9), treme(0.3); roda(16, 0.5, (x, z, _a, i) => fx.lanca(v(p.x + x, 0.12, p.z + z), v(x, 0.02, z), i % 2 ? c : "#fff8e0", i % 2 ? 2.1 : 1.6, 0.24, 0.42)); q.forEach((t, i) => i % 3 || fx.sobe(t, c, 4, 0.3, 1.8)); void me; });
    },
    // terra que pula e uma onda baixa de poeira
    pisao: ({ p, q, c }) => {
      fx.em(0.36, () => {
        V.ring(p, 2.7, 0.4, c, 0.42), V.ring(p, 1.6, 0.3, "#fff0d8", 0.3), V.dustBurst(p, 26, 4.4), treme(0.5), fx.glifo(p, "@pisao", c, 2.2, 3.3);
        roda(14, 0.9, (x, z) => V.puff({ pos: v(p.x + x, 0.12, p.z + z), vel: v(x * 4.2, 1.1, z * 4.2), color: "#d8b088", color2: "#7a5a3c", life: 0.6, size: 7, drag: 2.6 }));
        q.forEach((t, i) => i % 2 || fx.lascas(alto(t, 0.08), ["#8a6a4a", "#b89068", "#5c4430"], 3, 3, { size: 3.4, grav: 9 }));
      });
    },
    // quatro cortes em volta, cada um numa altura
    "danca-laminas": ({ me, p, yaw, q, c }) => {
      for (let i = 0; i < 4; i++) fx.em(0.12 + i * 0.07, () => fx.lua(me, yaw + i * 1.5, i % 2 ? "#ffffff" : c, { r: 1.5 + i * 0.32, de: -30, ate: 200, tilt: (i % 2 ? 1 : -1) * 12, y: 0.62 + i * 0.2, larg: 0.42, dur: 0.3, follow: me }));
      fx.em(0.3, () => (V.ring(p, 2.6, 0.32, c, 0.16), fx.glifo(p, "@danca-laminas", c, 2.1, 0.6, { gira: 2.4 }), q.forEach((t, i) => i % 2 || acerta(t, c, 0.5, false))));
    },
    // cinco riscos saem da mesma corda e se abrem
    "tiro-leque": ({ me, p, yaw, q, c }) => {
      fx.em(0.18, () => { V.light(alto(me, 1.2), c, 2.4, 0.18, 5); for (let i = -2; i <= 2; i++) { const w = yaw + i * 0.27, d = v(sin(w), -0.16, cos(w)); fx.lanca(alto(me, 1.24).addScaledVector(d, 0.4), d, i ? c : "#ffffff", 3.2, 0.1, 0.24); } });
      fx.em(0.32, () => { for (let i = -2; i <= 2; i++) { const w = yaw + i * 0.27, o = p.clone().add(v(sin(w) * 3.2, 0, cos(w) * 3.2)); V.dustBurst(o, 5, 1.6); } q.forEach((t) => acerta(t, c, 0.45, false)); });
    },
    // o sino soa: cada toque é uma onda dupla (os outros dois vêm em pulso50)
    badalada: ({ me, p, c }) => {
      fx.em(0.1, () => fx.brasao(me, "@badalada", c, 1.1, 0.9));
      for (let i = 0; i < 2; i++) fx.em(0.36 + i * 0.13, () => (V.ring(p, 2.8 - i * 0.2, 0.5, i === 1 ? "#ffffff" : c, 0.16 + i * 0.05, 0.9 - i * 0.2), V.light(alto(p, 1.6), c, 4 - i, 0.3, 8)));
      fx.em(0.36, () => (treme(0.24), roda(10, 0.6, (x, z) => fx.sobe(v(p.x + x * 3, 0, p.z + z * 3), "#fff6d8", 3, 0.2, 1.3))));
    },
    // todo mundo canta: notas pra todo lado
    "todos-juntos": ({ me, p, c }) => {
      fx.em(0.36, () => { fx.glifo(p, "@todos-juntos", c, 2.2, 0.9, { gira: -0.5 }), V.ring(p, 2.7, 0.44, c, 0.22), V.light(alto(p, 1.2), c, 4, 0.4, 8), treme(0.2); roda(8, 1, (x, z, _a, i) => fx.voa(alto(me, 1.1), i % 2 ? "nota" : "nota2", i % 3 ? c : "#ffffff", v(x * 3.4, 0.9, z * 3.4), 0.75, 0.26)); });
    },
    // ================================================================ enfraquecer em área: o do nível 12
    // faísca do ferro no peito, e lascas de escudo saltam em volta
    "abrir-guarda": ({ me, p, q, c }) => {
      for (const t of [0.14, 0.34]) fx.em(t, () => (V.impact(alto(me, 1.25), false, c), fx.lascas(alto(me, 1.25), ["#ffffff", c], 6, 2.4, { size: 2.6 })));
      fx.em(0.54, () => (fx.brasao(me, "@abrir-guarda", c, 1.1, 0.8), V.ring(p, 3.6, 0.5, c, 0.12), q.forEach((t, i) => i % 5 || fx.lascas(alto(t, 0.9), ["#c8d8ec", "#7a90b0", "#ffffff"], 3, 1.8, { size: 3 }))));
    },
    // o ar desce em placas douradas e assenta no chão
    "peso-lei": ({ me, p, q, c }) => {
      fx.em(0.2, () => fx.brasao(me, "@peso-lei", c, 1.1, 0.8));
      fx.em(0.42, () => q.forEach((t, i) => i % 4 || fx.lanca(alto(t, 1.9), BAIXO, i % 8 ? c : "#fff4d0", 1.8, 0.2, 0.34)));
      fx.em(0.52, () => (V.ring(p, 3.6, 0.7, c, 0.14, 0.8), V.light(alto(p, 0.6), c, 3, 0.5, 8), treme(0.14)));
    },
    // o cipó corre debaixo da terra e sobe em cada canto
    "rede-cipo": ({ p, q, c }) => {
      fx.em(0.24, () => V.dustBurst(p, 10, 2));
      for (let i = 0; i < 30; i++) fx.em(0.28 + i * 0.008, () => { const a = (i % 6) * 1.047, r = 0.6 + Math.floor(i / 6) * 0.6; V.puff({ pos: v(p.x + cos(a) * r, 0.08, p.z + sin(a) * r), vel: v(cos(a), 0.5, sin(a)), color: "#8a7450", color2: "#4e6a30", life: 0.5, size: 4, drag: 2 }); });
      fx.em(0.5, () => (fx.glifo(p, "@rede-cipo", c, 3.3, 1.3, { op: 0.8 }), q.forEach((t, i) => i % 3 || fx.sobe(t, i % 2 ? c : "#c8e890", 6, 0.32, 1.1, { life: 0.8 }))));
    },
    // tudo que flutuava em volta cai de uma vez
    "peso-ar": ({ me, p, q, c }) => {
      fx.junta(() => mao("L"), c, 0.24, 16, 0.9);
      fx.em(0.3, () => q.forEach((t, i) => { if (i % 2) return; for (let k = 0; k < 3; k++) V.spark({ pos: v(t.x + sorte(0.4), 1.5 + k * 0.35, t.z + sorte(0.4)), vel: v(0, -3.4, 0), color: "#ffffff", color2: c, life: 0.5, size: 4, drag: 0.2 }); }));
      fx.em(0.52, () => (fx.glifo(p, "@peso-ar", c, 3.2, 1.1, { gira: -0.3, op: 0.75 }), V.ring(p, 3.6, 0.6, c, 0.1, 0.7), V.light(alto(p, 0.5), c, 3, 0.5, 8), void me));
    },
    // uma nuvem de brilhos que se espalha e fica caindo
    "po-vidro": ({ me, p, yaw, c }) => {
      for (let i = 0; i < 56; i++) fx.em(0.26 + i * 0.003, () => { const w = yaw + rnd() * 6.28, s = 1.6 + rnd() * 3.2; V.spark({ pos: alto(me, 1.35), vel: v(sin(w) * s, 0.8 + rnd() * 0.9, cos(w) * s), color: "#ffffff", color2: c, life: 1.1, size: 2.4 + rnd() * 2, gravity: 2.2, drag: 1.1 }); });
      fx.em(0.4, () => (fx.brasao(me, "@po-vidro", c, 0.9, 0.7), V.ring(p, 3.5, 0.5, c, 0.06, 0.6)));
    },
    // as ondas voltam pra dentro, e o som vai junto
    quietude: ({ me, p, q, c }) => {
      fx.em(0.2, () => fx.brasao(me, "@quietude", c, 1.2, 0.74));
      for (let i = 0; i < 3; i++) fx.em(0.24 + i * 0.1, () => V.ring(p, 3.6 - i * 1.1, 0.5, i ? c : "#ffffff", 0.08, 0.7));
      fx.em(0.46, () => q.forEach((t, i) => i % 5 || V.spark({ pos: alto(t, 1.1), vel: v((p.x - t.x) * 1.1, 0.1, (p.z - t.z) * 1.1), color: "#ffffff", color2: c, life: 0.7, size: 4.6, drag: 0.6 })));
    },
    // três notas moles que sobem devagar, e uma névoa lilás
    "olho-pesado": ({ me, p, q, c }) => {
      for (let i = 0; i < 3; i++) fx.em(0.2 + i * 0.3, () => { const a = i * 2.1; fx.voa(alto(me, 1.4), "nota3", i % 2 ? "#ffffff" : c, v(cos(a) * 0.9, 0.7, sin(a) * 0.9), 1.3, 0.3); V.ring(p, 1.6 + i, 0.8, c, 0.08, 0.6); });
      fx.em(0.7, () => (fx.glifo(p, "@olho-pesado", c, 3, 1.4, { gira: 0.15, op: 0.7 }), q.forEach((t, i) => i % 6 || fx.nevoa(alto(t, 0.3), "#d8ccff", "#8a7ac8", 3, 0.3, 7, { r: 0.4, life: 1.1 }))));
    },
    // ================================================================ os de grupo, um por classe (nível 8)
    // o ferro no chão levanta uma fileira de escudos de luz
    "linha-frente": ({ me, p, yaw, c }) => {
      const f = v(sin(yaw), 0, cos(yaw)), l = v(cos(yaw), 0, -sin(yaw));
      fx.em(0.6, () => (V.impact(alto(p, 0.12), true, c), V.light(alto(p, 0.8), c, 4, 0.5, 8), treme(0.2), fx.brasao(me, "@linha-frente", c, 1.1, 0.76)));
      for (let i = -3; i <= 3; i++) fx.em(0.62 + Math.abs(i) * 0.05, () => { const o = p.clone().addScaledVector(f, 1.1 - Math.abs(i) * 0.12).addScaledVector(l, i * 0.55); fx.lanca(alto(o, 0.05), CIMA, i % 2 ? c : "#ffffff", 1.25, 0.34, 0.55), fx.sobe(o, c, 3, 0.2, 1.1); });
    },
    // migalhas de luz saem da lâmina e caem em volta de todos
    "pao-repartido": ({ me, p, c }) => {
      fx.em(0.64, () => (fx.brasao(me, "@pao-repartido", c, 1, 0.72), V.ring(p, 2.4, 0.7, c, 0.14), V.light(alto(p, 1.5), c, 2.6, 0.6, 8)));
      for (let i = 0; i < 40; i++) fx.em(0.62 + i * 0.008, () => { const a = i * 2.4, r = 0.9 + (i % 5) * 0.32; V.spark({ pos: alto(me, 1.5), vel: v(cos(a) * r * 1.5, 1.7, sin(a) * r * 1.5), color: "#fff4d8", color2: c, life: 0.95, size: 4.4, gravity: 4.2, drag: 0.6 }); });
    },
    // pegadas acesas se afastam pela frente, uma a uma
    faro: ({ me, p, yaw, c }) => {
      const f = v(sin(yaw), 0, cos(yaw)), l = v(cos(yaw), 0, -sin(yaw));
      fx.em(0.24, () => (V.ring(p, 1.3, 0.5, c, 0.2), fx.nevoa(alto(p, 0.15), "#c8b890", "#8a7a58", 10, 0.7, 5, { r: 0.4 })));
      for (let i = 0; i < 6; i++) fx.em(0.32 + i * 0.09, () => { const o = p.clone().addScaledVector(f, 0.7 + i * 0.55).addScaledVector(l, i % 2 ? 0.2 : -0.2); V.ring(o, 0.3, 0.6, i % 2 ? "#ffffff" : c, 0.05), fx.sobe(o, c, 5, 0.14, 0.7, { life: 0.8 }); });
      fx.em(0.8, () => fx.brasao(me, "@faro", c, 1, 0.7));
    },
    // cada pancada manda uma onda maior que a outra
    batuque: ({ me, p, c }) => {
      for (let i = 0; i < 3; i++) fx.em(0.2 + i * 0.28, () => { V.ring(p, 1.3 + i * 0.7, 0.42, i === 2 ? "#ffffff" : c, 0.24), treme(0.12 + i * 0.05), V.light(alto(p, 0.6), c, 2 + i, 0.25, 7); roda(9 + i * 3, 0.7 + i * 0.3, (x, z) => V.puff({ pos: v(p.x + x, 0.1, p.z + z), vel: v(x * 2.4, 0.9, z * 2.4), color: "#d8b890", color2: "#8a6a4a", life: 0.5, size: 5, drag: 2.4 }), i); });
      fx.em(0.78, () => (fx.brasao(me, "@batuque", c, 1.1, 0.74), fx.jorro(alto(p, 0.3), c, 16, 3.4, CIMA)));
    },
    // a runa se fecha na mão e parte em seis
    "runa-partilhada": ({ me, p, c }) => {
      fx.junta(() => mao("L"), c, 0.42, 20, 0.9);
      fx.em(0.56, () => { const o = mao("L"); V.light(o, c, 4, 0.4, 7), fx.brasao(me, "@runa-partilhada", c, 1, 0.72); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; for (let k = 0; k < 7; k++) fx.em(k * 0.022, () => V.spark({ pos: o.clone(), vel: v(cos(a) * 4.2, 1.2 - k * 0.1, sin(a) * 4.2), color: "#ffffff", color2: c, life: 0.55, size: 5 - k * 0.4, drag: 1.4 })); } });
      fx.em(0.74, () => V.ring(p, 2.2, 0.4, c, 0.1, 0.4));
    },
    // o sol nasce atrás de quem reza
    "prece-manha": ({ me, p, yaw, c }) => {
      const b = p.clone().add(v(-sin(yaw) * 0.6, 0, -cos(yaw) * 0.6));
      for (let i = 0; i < 9; i++) fx.em(0.5 + i * 0.03, () => { const a = (i / 8) * PI, d = v(cos(a) * cos(yaw), sin(a) * 0.9 + 0.15, -cos(a) * sin(yaw)); fx.lanca(alto(b, 0.9), d, i % 2 ? "#ffffff" : c, 2.1, 0.16, 0.6); });
      fx.em(0.74, () => (fx.brasao(me, "@prece-manha", c, 1.1, 0.74), V.light(alto(p, 2), c, 3, 0.8, 9), V.ring(p, 2, 0.8, "#ffffff", 0.12))), fx.em(0.7, () => fx.sobe(p, c, 22, 1.4, 2, { life: 1.1 }));
    },
    // as notas saem andando em fila, em volta
    "cantiga-estrada": ({ me, p, c }) => {
      for (let i = 0; i < 12; i++) fx.em(0.14 + i * 0.08, () => { const a = i * 0.62, r = 0.8 + i * 0.09; fx.sobe(v(me.x + cos(a) * r, 0, me.z + sin(a) * r), i % 3 ? c : "#ffffff", 4, 0.12, 1.2, { life: 0.9 }); });
      for (let i = 0; i < 4; i++) fx.em(0.24 + i * 0.25, () => V.ring(p, 0.8 + i * 0.4, 0.4, i % 2 ? "#ffffff" : c, 0.08));
      fx.em(0.9, () => (fx.brasao(me, "@cantiga-estrada", c, 1, 0.7), V.light(alto(p, 1.3), c, 2, 0.5, 7)));
    },
    // quase nada: um brilho na ponta dos dedos, e um risco que passa rente ao chão
    sinal: ({ me, p, c }) => {
      for (const t of [0.32, 0.48]) fx.em(t, () => (V.impact(mao("L"), false, c), V.light(mao("L"), c, 2.4, 0.2, 5)));
      fx.em(0.5, () => (fx.brasao(me, "@sinal", c, 0.9, 0.64), roda(5, 0.5, (x, z) => fx.lanca(v(p.x + x, 0.12, p.z + z), v(x, 0, z), c, 1.6, 0.1, 0.3), 0.3)));
    },
    clareza: ({ me, p, c }) => {
      roda(10, 1.1, (x, z, _a, i) => fx.em(0.1 + i * 0.03, () => { for (let k = 0; k < 4; k++) V.spark({ pos: v(me.x + x, 0.2 + k * 0.12, me.z + z), vel: v(-x * 1.4, 2.6, -z * 1.4), color: "#ffffff", color2: c, life: 0.6, size: 4.6, drag: 0.8 }); }));
      fx.em(0.58, () => (fx.brasao(me, "@clareza", c, 1.1, 0.72), V.ring(alto(p, 0), 0.9, 0.6, c, 0.1, 1.9), V.ring(p, 1.7, 0.6, "#ffffff", 0.2), V.light(alto(p, 1.8), c, 1.8, 0.6, 7), fx.nevoa(alto(p, 1.8), "#ffffff", c, 10, 0.8, 6, { r: 0.3 })));
    },
    eco: ({ me, p, c }) => { fx.em(0.12, () => (fx.glifo(p, "@eco", c, 1.5, 1, { follow: me, gira: 1.6 }), V.ring(p, 1.5, 0.35, c, 0.2, 0.9))), fx.em(0.3, () => V.ring(p, 1.5, 0.35, c, 0.2, 1.3)), fx.em(0.3, () => fx.brasao(me, "@eco", c, 0.8, 0.6)); },
    // ================================================================ Clérigo
    // a luz cai como um ponto final
    "ultima-palavra": ({ me, a, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(0.1, () => fx.junta(() => alto(me, 1.5), c, 0.12, 14, 0.7));
      fx.em(t - 0.05, () => roda(8, 1.9, (x, z) => fx.lanca(v(a.x + x, 1, a.z + z), v(-x, 0, -z), c, 1.7, 0.2, 0.18)));
      fx.em(t, () => (acerta(a, c, 1), fx.glifo(a, "@ultima-palavra", c, 1.7, 1, { gira: 0 }), fx.lanca(alto(a, 4.2), BAIXO, "#fffbe8", 4.3, 0.7, 0.4), V.ring(a, 2.2, 0.5, c, 0.2), V.light(alto(a, 1), c, 6, 0.4, 9), treme(0.45)));
    },
    // chove fino e manso, e cada pingo faz um anel no chão
    "chuva-mansa": ({ me, p, c, dur }) => {
      fx.em(0.3, () => (fx.glifo(p, "@chuva-mansa", c, 2.5, dur - 0.3, { gira: 0.15, op: 0.45 }), fx.brasao(me, "@chuva-mansa", c, 0.9, 0.62), V.light(alto(p, 1.6), c, 1.4, 0.6, 8)));
      for (let t = 0.35; t < dur; t += 0.03) fx.em(t, () => {
        const w = rnd() * 6.28, r = 2.5 * sqrt(rnd()), q = v(p.x + cos(w) * r, 0, p.z + sin(w) * r);
        fx.lanca(alto(q, 2.6), BAIXO, rnd() < 0.4 ? "#ffffff" : c, 1.1, 0.1, 0.24);
        fx.em(0.2, () => (V.ring(q, 0.34, 0.34, c, 0.05), V.spark({ pos: alto(q, 0.08), vel: v(0, 1.2, 0), color: "#ffffff", color2: "#a8ffc0", life: 0.6, size: 3.4, drag: 1 })));
      });
    },
    // uma mão de luz fecha onde ele estava e abre onde ele chega
    "mao-estendida": ({ p, q, c }) => {
      const a = q[1] ? alto(q[1], 0) : p, d = a.clone().sub(p);
      fx.nevoa(alto(p, 0.8), "#ffffff", c, 14, 1.2, 8, { r: 0.4, life: 0.5 }), V.ring(p, 1.1, 0.3, c, 0.8);
      if (d.lengthSq() > 0.1) for (const y of [0.5, 0.95, 1.4]) fx.lanca(alto(p, y), d, y === 0.95 ? "#ffffff" : c, d.length(), 0.16, 0.34);
      fx.em(0.07, () => (fx.glifo(a, "@mao-estendida", c, 1.4, 1, { gira: 0, yaw: 0 }), V.ring(a, 1.7, 0.45, c, 0.2), fx.sobe(a, "#a8ffc0", 22, 0.8, 2.2), V.light(alto(a, 1.2), c, 4, 0.5, 7), fx.nevoa(alto(a, 1), "#ffffff", c, 12, 1, 7, { r: 0.3, life: 0.6 })));
    },
    "sol-a-pino": ({ me, p, c }) => {
      fx.em(0.1, () => fx.junta(() => alto(me, 2.4), c, 0.3, 26, 1.4));
      fx.em(0.42, () => (fx.brasao(me, "@sol-a-pino", c, 1.3, 0.9), V.light(alto(p, 2.6), c, 2.7, 0.6, 9), roda(8, 0.2, (x, z) => fx.lanca(v(me.x, 2.7, me.z), v(x, -0.05, z), c, 0.9, 0.14, 0.4))));
    },
    // as palavras dele voltam contra ele
    confissao: ({ me, a, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(t, () => (fx.glifo(a, "@confissao", c, 1.45, 0.9, { gira: 0, yaw: 0 }), acerta(a, c, 1), V.light(alto(a, 1), c, 4, 0.35, 7), treme(0.3)));
      for (let i = 0; i < 3; i++) fx.em(t + i * 0.07, () => fx.lua(a, i * 2.1, i % 2 ? "#ffffff" : c, { r: 1.25 - i * 0.2, de: -160, ate: 100, tilt: 14 - i * 14, y: 0.5 + i * 0.42, larg: 0.18, dur: 0.34 }));
    },
    // ================================================================ Bardo
    // a nota mais grave: cai no alvo e o chão ressoa
    "ultima-nota": ({ me, a, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(t - 0.12, () => fx.voa(alto(a, 2.6), "nota", c, v(0, -9, 0), 0.18, 1.3, { reto: true }));
      fx.em(t, () => (acerta(a, c, 0.9), V.light(alto(a, 1), c, 5, 0.4, 8), treme(0.5), fx.voa(alto(a, 1.2), "nota2", c, v(-1.6, 2, 0), 0.9, 0.4), fx.voa(alto(a, 1.2), "nota3", "#ffffff", v(1.6, 2.2, 0), 0.9, 0.36)));
      for (let i = 0; i < 4; i++) fx.em(t + i * 0.09, () => V.ring(a, 1 + i * 0.55, 0.42, i % 2 ? "#ffffff" : c, 0.3));
    },
    "hino-muralha": ({ me, p, c }) => { fx.em(0.3, () => (V.ring(p, 1.8, 0.5, c, 0.3), roda(6, 1.0, (x, z, _a, i) => fx.lanca(v(me.x + x, 0.05, me.z + z), CIMA, i % 2 ? c : "#ffffff", 1.5, 0.34, 0.6)))), fx.em(0.6, () => (fx.brasao(me, "@hino-muralha", c, 1.2, 0.78), V.light(alto(p, 1.3), c, 1.4, 0.5, 7))); },
    compasso: ({ me, p, c }) => { for (let i = 0; i < 4; i++) fx.em(0.12 + i * 0.14, () => V.ring(p, i === 3 ? 2.1 : 1.1, 0.26, i === 3 ? "#ffffff" : c, 0.3)); fx.em(0.54, () => (fx.brasao(me, "@compasso", c, 1.1, 0.74), V.light(alto(p, 1.2), c, 1.8, 0.4, 7))); },
    // a corda arrebenta e chicoteia
    "corda-solta": ({ me, p, c }) => { fx.em(0.16, () => { for (let i = 0; i < 6; i++) { const w = rnd() * 6.28; fx.lanca(mao("L"), v(cos(w), 0.5 + rnd(), sin(w)), i % 2 ? "#ffffff" : c, 1.1 + rnd() * 0.5, 0.06, 0.3); } }), fx.em(0.24, () => (fx.brasao(me, "@corda-solta", c, 0.8, 0.62), V.ring(p, 1.2, 0.3, c, 0.3))); },
    // ================================================================ Ladino
    // uma linha fina, e mais nada
    misericordia: ({ me, a, f, c }) => {
      fx.junta(ponta, "#ffffff", 0.15, 9, 0.4);
      fx.em(0.19, () => (fx.lanca(alto(me, 1.05).addScaledVector(f, 0.3), f, "#ffffff", 2.9, 0.12, 0.34), acerta(a, c, 1.05), V.light(alto(a, 1), c, 3, 0.2, 6), treme(0.3)));
      fx.em(0.34, () => (fx.lanca(alto(a, 2.1), BAIXO, "#ffffff", 2.1, 0.1, 0.3), fx.jorro(alto(a, 1), "#c8201a", 14, 3.4, f, { size: 3.6, grav: 8, life: 0.6, branco: "#ff8a7a" }), V.ring(a, 1.4, 0.3, c, 0.7)));
    },
    "mare-verde": ({ me, p, c }) => {
      fx.em(0.22, () => { for (let k = 0; k < 3; k++) fx.em(k * 0.1, () => V.ring(p, 1.3 + k * 0.7, 0.55, k % 2 ? "#e8ffd0" : c, 0.4)); });
      fx.em(0.26, () => roda(18, 0.7, (x, z) => pingos(v(me.x + x, 0.2, me.z + z), c, 2, 0.1)));
      fx.em(0.5, () => (fx.brasao(me, "@mare-verde", c, 1, 0.66), V.light(alto(p, 1), c, 1.4, 0.4, 7)));
    },
    "dose-certa": ({ me, p, c }) => { for (let i = 0; i < 5; i++) fx.em(0.08 + i * 0.05, () => pingos(ponta(), c, 2, 0.04)); fx.em(0.34, () => (fx.brasao(me, "@dose-certa", c, 0.9, 0.62), V.ring(p, 1.1, 0.3, c, 0.3))); },
    "sombra-dupla": ({ me, p, c }) => {
      for (const s of [1, -1]) for (let i = 0; i < 8; i++) fx.em(0.1 + i * 0.03, () => fx.nevoa(v(p.x + s * (0.15 + i * 0.07), 0.2 + i * 0.19, p.z - 0.1), "#d8d0ff", c, 2, 0.4, 8, { r: 0.18, life: 0.5 }));
      fx.em(0.4, () => (fx.brasao(me, "@sombra-dupla", c, 1, 0.68), V.ring(p, 1.5, 0.35, c, 0.4), V.light(alto(p, 1.1), c, 1.4, 0.4, 6)));
    },
    "ponto-vital": ({ me, p, c }) => { fx.em(0.2, () => V.ring(p, 0.5, 0.36, c, 1.9, 1)), fx.em(0.46, () => (fx.brasao(me, "@ponto-vital", c, 1.1, 0.72), V.light(alto(p, 1.2), c, 1.4, 0.4, 6))); },
  };
}

// fez efeito agora. `me` = o jogador, `p` = o lugar, `b` = em quem
export function pulso50(id: string, me: V3, p: V3, b: V3 | null, yaw: number, c: string, { fx, V, ponta, treme }: Mesa) {
  const salta = (a: V3, d: V3, cor: string) => { for (let i = 0; i < 9; i++) fx.em(i * 0.02, () => { const k = i / 8, q = a.clone().lerp(d, k).setY(0.7 + sin(k * PI) * 0.8); V.puff({ pos: q, vel: v(sorte(0.4), 0.4, sorte(0.4)), color: cor, life: 0.5, size: 5.5, drag: 0.8, gravity: 4 }); }); };
  if (id === "giro") {
    // o ciclone: a lâmina passa duas vezes por pulso, com o vento e a poeira rodando junto
    for (let i = 0; i < 2; i++) fx.em(i * 0.24, () => fx.lua(me, yaw + rnd() * 6.28, i ? "#ffffff" : c, { r: 1.7 + i * 0.1, de: -170, ate: 160, tilt: sorte(4), y: 0.88 + i * 0.14, larg: i ? 0.24 : 0.5, dur: 0.36, follow: me }));
    V.ring(alto(me, 0), 1.9, 0.34, c, 0.3, 0.5), V.dustBurst(alto(me, 0), 5, 2.4), treme(0.08);
  } else if (id === "queda-luz") {
    V.ring(p, 2.6, 0.42, c, 0.16, 0.7), roda(7, 1.4 + rnd() * 0.9, (x, z) => fx.sobe(v(p.x + x, 0, p.z + z), "#fff4c8", 2, 0.25, 1.5), rnd() * 6), V.light(alto(p, 0.7), c, 2.2, 0.26, 7);
  } else if (id === "pisao") {
    V.ring(p, 2.5, 0.34, c, 0.3, 0.6), V.dustBurst(p, 7, 3.2), roda(4, 1.1 + rnd() * 1.1, (x, z) => fx.lascas(v(p.x + x, 0.06, p.z + z), ["#8a6a4a", "#b89068", "#5c4430"], 2, 2.8, { size: 3.2, grav: 9 }), rnd() * 6), treme(0.14);
  } else if (id === "danca-laminas") {
    const a = rnd() * 6.28; fx.lua(me, a, c, { r: 2.2, de: -20, ate: 170, tilt: sorte(14), y: 0.7 + rnd() * 0.5, larg: 0.32, dur: 0.24, follow: me }), fx.lua(me, a + 3.14, "#ffffff", { r: 2, de: -20, ate: 150, tilt: sorte(14), y: 0.7 + rnd() * 0.5, larg: 0.2, dur: 0.22, follow: me });
  } else if (id === "badalada") {
    for (let i = 0; i < 2; i++) fx.em(i * 0.13, () => V.ring(alto(me, 0), 2.8 - i * 0.2, 0.5, i ? "#ffffff" : c, 0.18, 0.85 - i * 0.2));
    V.light(alto(me, 1.6), c, 3.4, 0.3, 8), roda(6, 2.2, (x, z) => fx.sobe(v(me.x + x, 0, me.z + z), "#fff6d8", 2, 0.2, 1.3)), treme(0.14);
  } else if (id === "todos-juntos") {
    V.ring(alto(me, 0), 2.6, 0.34, c, 0.24, 0.8), roda(4, 1, (x, z, _a, i) => fx.voa(alto(me, 1.1), i % 2 ? "nota" : "nota2", i % 3 ? c : "#ffffff", v(x * 3, 0.8, z * 3), 0.6, 0.24), rnd() * 6), V.light(alto(me, 1.2), c, 2.2, 0.2, 7);
  } else if (id === "redemoinho") {
    fx.lua(me, yaw + rnd() * 6.28, "#ffffff", { r: 2.65, de: -170, ate: 170, tilt: sorte(5), y: 0.6 + sorte(0.15), larg: 0.4, dur: 0.44, follow: me }), V.ring(alto(me, 0), 2.7, 0.4, c, 0.3, 0.6);
    fx.lua(me, yaw + rnd() * 6.28, c, { r: 1.85, de: -175, ate: 175, tilt: sorte(5), y: 0.85 + sorte(0.15), larg: 0.55, dur: 0.44, follow: me }), fx.lua(me, yaw + rnd() * 6.28, "#ffffff", { r: 1.7, de: -120, ate: 150, tilt: 0, y: 1, larg: 0.18, dur: 0.34, follow: me }), V.dustBurst(alto(me, 0), 7, 3), treme(0.12);
  } else if (id === "brasa") {
    V.ring(alto(me, 0), 2.6, 0.6, c, 0.6), roda(9, 1.7, (x, z) => { const q = v(me.x + x * (0.6 + rnd() * 0.7), 0, me.z + z * (0.6 + rnd() * 0.7)); V.fogo(q, 0.3, 0.55, 0.7, ["#fff8d0", "#ffd070", "#ff9a3a"]); }, rnd() * 6);
  } else if (id === "nova") {
    // pisou no gelo: ele estala no pé e trinca pra cima
    const q = (b ?? p).clone().setY(0); fx.lascas(alto(q, 0.15), ["#ffffff", "#bfe8ff", c], 9, 2.8, { size: 3 }), fx.fumaca(alto(q, 0.15), "#e8f8ff", 5, 1.2, 4, { life: 0.5, sobe: 0.4 }), V.ring(q, 0.8, 0.25, c, 0.4);
  } else if (id === "totem-pedra") {
    V.ring(p, 2.8, 0.45, c, 0.3), V.ring(p, 2.2, 0.35, "#ffffff", 0.3), V.dustBurst(p, 24, 4.2), roda(12, 1.5, (x, z) => fx.lascas(v(p.x + x, 0.1, p.z + z), ["#a8b0a0", "#7c8478", "#c8ccbc"], 3, 2.6, { size: 3.4 })), treme(0.3);
  } else if (id === "sol-a-pino") {
    roda(16, 1, (x, z, _a, i) => fx.lanca(alto(p, 0.75), v(x, 0, z), i % 2 ? c : "#fffbe0", i % 2 ? 4.3 : 3.6, i % 2 ? 0.5 : 0.24, 0.42)), V.ring(p, 4.4, 0.5, c, 0.4), V.light(alto(p, 1.4), c, 3.6, 0.4, 11), treme(0.45);
  } else if (id === "espiritos") {
    (bando.vez++, bando.alvo = b ?? p, bando.t = 0), fx.em(0.22, () => (fx.jorro(alto(b ?? p, 1.05), c, 9, 4), V.ring(alto(b ?? p, 0), 0.9, 0.24, c, 0.4, 0.9)));
  } else if (id === "peconha" || id === "mare-verde") {
    if (b) salta(p, b.clone(), c), fx.em(0.2, () => V.ring(alto(b, 0), 0.9, 0.35, c, 0.2, 0.5));
    if (id === "mare-verde") V.ring(p, 2.4, 0.5, c, 0.3);
  } else if (id === "sombra-dupla") {
    if (b) fx.em(0.16, () => { const a = rnd() * 3.14; fx.lanca(alto(b, 1).add(v(cos(a) * 0.9, 0.5, sin(a) * 0.4)), v(-cos(a), -0.55, -sin(a) * 0.4), c, 2.1, 0.2, 0.24); });
  } else if (id === "ponto-vital") {
    if (b) V.ring(alto(b, 0), 0.3, 0.2, c, 1.6, 1), fx.em(0.05, () => { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) fx.lanca(v(b.x + x * 1.2, 1 + y * 1.2, b.z), v(-x, -y, 0.01), "#ffffff", 1.1, 0.14, 0.24); });
  } else if (id === "compasso") {
    if (b) for (const [r, t] of [[0.7, 0], [1.3, 0.07], [1.9, 0.14]]) fx.em(t, () => V.ring(alto(b, 0), r, 0.26, r > 1 ? c : "#ffffff", 0.2, 0.8));
  } else if (id === "dose-certa") {
    if (b) V.ring(alto(b, 0), 0.9, 0.5, c, 0.5, 1.3), fx.sobe(b, c, 10, 0.5, 1.4);
  } else if (id === "corda-solta") {
    fx.em(0.1, () => V.ring(alto(me, 0), 1.3, 0.3, c, 0.3, 1.2)), fx.sobe(me, c, 12, 0.6, 2);
  } else if (id === "eco") {
    fx.em(0.42, () => (V.ring(alto(me, 0), 1.6, 0.35, c, 0.3, 1.1), fx.jorro(ponta(), c, 12, 3)));
  } else if (id === "dois-gumes") {
    fx.jorro(alto(me, 1.1), c, 8, 2.6, undefined, { grav: 7, size: 3.6, branco: "#ff9aa4" });
  }
}

// o que fica no corpo enquanto dura
export function aura50(id: string, me: V3, dt: number, { fx, V, ponta, mao }: Mesa) {
  const ch = (n: number) => rnd() < dt * n, a = rnd() * 6.28;
  if (id === "espiritos") (bando.ate = performance.now() + 250), (bando.t += dt);
  if (id === "giro" && ch(22)) V.puff({ pos: v(me.x + cos(a) * 1.2, 0.1 + rnd() * 0.3, me.z + sin(a) * 1.2), vel: v(-sin(a) * 3.2, 0.9, cos(a) * 3.2), color: "#d8c8a4", color2: "#a89a78", life: 0.45, size: 4.5, drag: 1.5 });
  if (id === "redemoinho" && ch(26)) V.puff({ pos: v(me.x + cos(a) * 1.3, 0.12, me.z + sin(a) * 1.3), vel: v(-sin(a) * 3, 0.7, cos(a) * 3), color: "#d8ccb0", color2: "#b0a080", life: 0.45, size: 6, drag: 1.6 });
  if (id === "sede" && ch(8)) V.spark({ pos: ponta(), vel: v(sorte(0.4), -0.3, sorte(0.4)), color: "#ffb0b8", color2: "#e0405a", life: 0.6, size: 3.6, drag: 0.6, gravity: 4 });
  if (id === "fervor" && ch(16)) fx.sobe(me, "#ffb870", 1, 0.5, 2.2);
  if (id === "vento" && ch(9)) fx.lua(me, a, rnd() < 0.5 ? "#ffffff" : "#d0fff0", { r: 0.85, de: -60, ate: 60, y: 0.25 + rnd() * 1.4, larg: 0.1, dur: 0.32, follow: me });
  if (id === "rajada" && ch(14)) V.spark({ pos: ponta(), vel: v(sorte(1), 0.4, sorte(1)), color: "#ffffff", color2: "#ffe6a8", life: 0.3, size: 3.4, drag: 1 });
  if (id === "peconha" && ch(4)) V.puff({ pos: ponta(), vel: v(0, -0.2, 0), color: "#b0e020", color2: "#6a8a10", life: 0.5, size: 3, drag: 0.4, gravity: 5 });
  if (id === "sangue-ferve" && ch(9)) V.puff({ pos: v(me.x + cos(a) * 0.35, 0.8 + rnd() * 0.8, me.z + sin(a) * 0.35), vel: v(cos(a) * 0.3, 1.1, sin(a) * 0.3), color: "#ffd0c4", color2: "#e8a898", life: 0.6, size: 9, drag: 1.2, fumo: true });
  if (id === "dois-gumes" && ch(5)) V.spark({ pos: ponta(), vel: v(0, -0.2, 0), color: "#ff9aa4", color2: "#c83a4a", life: 0.5, size: 3.6, drag: 0.5, gravity: 5 });
  if (id === "brasa-viva" && ch(12)) V.spark({ pos: mao("L"), vel: v(sorte(0.3), 0.9, sorte(0.3)), color: "#fff0b0", color2: "#ff6a2a", life: 0.5, size: 4, drag: 1 });
  if (id === "eco" && ch(7)) V.spark({ pos: v(me.x + cos(a) * 0.7, 1.2, me.z + sin(a) * 0.7), vel: v(-sin(a) * 1.8, 0, cos(a) * 1.8), color: "#ffffff", color2: "#d8a0ff", life: 0.5, size: 3.6, drag: 1 });
  if (id === "sol-a-pino" && ch(12)) V.spark({ pos: v(me.x + cos(a) * 0.3, 2.5, me.z + sin(a) * 0.3), vel: v(cos(a) * 0.9, 0, sin(a) * 0.9), color: "#fffbe0", color2: "#ffd23a", life: 0.45, size: 4, drag: 1 });
  if (id === "clareza" && ch(2)) V.spark({ pos: v(me.x + cos(a) * 0.4, 1.7, me.z + sin(a) * 0.4), vel: v(0, 0.4, 0), color: "#ffffff", color2: "#a8c8ff", life: 0.8, size: 3, drag: 1 });
  if (id === "bencao-coragem" && ch(2)) fx.sobe(me, "#ffcf5a", 1, 0.5, 1.4);
  if (id === "sombra-dupla" && ch(14)) V.puff({ pos: v(me.x + sorte(0.5), 0.3 + rnd() * 1.2, me.z - 0.2 + sorte(0.3)), vel: v(0, 0.3, 0), color: "#d0c8ff", color2: "#9a8ad0", life: 0.5, size: 9, drag: 1.2 });
  if (id === "mare-verde" && ch(4)) V.puff({ pos: v(me.x + cos(a) * 0.6, 0.12, me.z + sin(a) * 0.6), vel: v(0, 0.8, 0), color: "#a0e880", color2: "#70d050", life: 0.6, size: 4, drag: 1 });
  if (id === "ponto-vital" && ch(2)) V.spark({ pos: ponta(), vel: v(0, 0.3, 0), color: "#ffffff", color2: "#ff9ab0", life: 0.4, size: 3.4, drag: 1 });
  if ((id === "dose-certa" || id === "corda-solta") && ch(6)) V.spark({ pos: id === "dose-certa" ? ponta() : mao("L"), vel: v(sorte(0.3), 0.4, sorte(0.3)), color: "#ffffff", color2: id === "dose-certa" ? "#c0e870" : "#e8d080", life: 0.4, size: 3.2, drag: 1 });
}
