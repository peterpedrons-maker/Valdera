import * as THREE from "three";
import type { Cena } from "./golpes-heroi";
import { sorte, v, type FxHeroi, type V3 } from "./fx-heroi";
import type { VFX } from "./vfx";

// O que se vê nas habilidades do Clérigo. A luz dele é de vela e de manhã: dourada, morna, e quase sempre vem de cima.
export interface Mesa { fx: FxHeroi; V: VFX; ponta: () => V3; mao: (s?: "L" | "R") => V3; abala: (p: V3, selo: string, cor: string, k?: number, o?: { obj?: string; n?: number; r?: number; s?: number; dur?: number; po?: string; yaw?: number; gira?: number }) => void; objeto: (id: string, modo: "cai" | "sobe", p: V3, cor: string, t?: number, o?: { s?: number; dur?: number; rot?: number; raiz?: boolean }) => void; acerta: (p: V3, cor: string, y?: number, forte?: boolean) => void; treme: (k: number) => void; arma: () => THREE.Object3D | null; ponta0: () => number }
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y);
const OURO = "#ffd070", VIDA = "#a8ffc0", LEITE = "#fff6d8";

export function cenasSuporte({ fx, V, ponta, mao, abala, objeto, acerta, treme, arma, ponta0 }: Mesa): Record<string, (c: Cena) => void> {
  // penas de luz que caem balançando
  const penas = (p: V3, n: number, r = 0.9, y = 2.4, cor = LEITE) => { for (let i = 0; i < n; i++) fx.em(rnd() * 0.5, () => { const a = rnd() * 6.28, q = rnd() * r; V.spark({ pos: v(p.x + cos(a) * q, y - rnd() * 0.5, p.z + sin(a) * q), vel: v(sorte(0.7), -0.9 - rnd() * 0.4, sorte(0.7)), color: "#ffffff", color2: cor, life: 1.1, size: 4.4, drag: 1.4 }); }); };
  // feixe que desce do céu num ponto
  const facho = (p: V3, cor: string, larg = 0.5, dur = 0.5) => { fx.lanca(alto(p, 4.6), v(0, -1, 0.04), cor, 4.7, larg, dur); fx.lanca(alto(p, 4.6), v(0, -1, 0.04), "#ffffff", 4.7, larg * 0.32, dur * 0.8); };
  const sobeEspiral = (me: V3, cor: string, n = 40, dur = 0.7, r0 = 0.95, y1 = 1.6) => { for (let i = 0; i < n; i++) fx.em((i / n) * dur, () => { const a = i * 0.6, r = r0 * (1 - (i / n) * 0.55); V.spark({ pos: v(me.x + cos(a) * r, 0.1 + (i / n) * y1, me.z + sin(a) * r), vel: v(-sin(a), 0.9, cos(a)), color: "#ffffff", color2: i % 3 ? cor : OURO, life: 0.6, size: 4, drag: 0.8 }); }); };
  return {
    centelha: ({ a, c, me }) => {
      fx.junta(() => mao("L"), c, 0.12, 12, 0.5);
      fx.em(0.16, () => (fx.jorro(mao("L"), c, 10, 2.6), V.light(alto(me, 1.4), c, 2, 0.25, 5)));
      fx.em(0.2 + 0.045 * a.distanceTo(me), () => (acerta(a, c, 0.95), fx.brasao(alto(a, -0.4), "estrela", c, 0.4, 0.42), V.ring(a, 0.8, 0.28, c, 0.2)));
    },
    alento: ({ me, p, c }) => {
      // o sopro sai da boca, faz uma volta e entra no peito
      for (let i = 0; i < 26; i++) fx.em(0.28 + i * 0.013, () => { const u = i / 26, k = u * 6.28; V.spark({ pos: v(me.x + sin(k) * 0.62, 1.42 - u * 0.34, me.z + 0.28 + (1 - cos(k)) * 0.22), vel: v(cos(k) * 0.6, 0.1, sin(k) * 0.4), color: "#ffffff", color2: i % 4 ? c : OURO, life: 0.5, size: 4.2, drag: 1.4 }); });
      fx.em(0.54, () => (V.light(alto(me, 1.3), c, 3.4, 0.5, 6), fx.glifo(p, "@alento", c, 1.05, 0.9, { gira: 0.3, follow: me }), fx.sobe(me, c, 18, 0.55, 2.1), fx.brasao(alto(me, -0.95).add(v(0, 0, 0.12)), "@alento", c, 0.75, 0.32)));
    },
    "agua-benta": ({ me, f }) => {
      fx.em(0.24, () => fx.jorro(mao("L"), "#bfe8ff", 6, 1.6));
      fx.em(0.33, () => fx.jorro(mao("L"), "#dff4ff", 8, 3, f), );
      void me;
    },
    "peso-culpa": ({ a, c }) => {
      fx.em(0.12, () => fx.brasao(alto(a, 0.5), "balanca", c, 1.0, 0.72));
      // a palma empurra de cima: anéis que descem e fecham no chão
      for (let i = 0; i < 5; i++) fx.em(0.2 + i * 0.075, () => V.ring(a, 1.3 - i * 0.12, 0.3, i % 2 ? "#ffffff" : c, 2.0 - i * 0.42, 0.85));
      // o peso da balança despenca nas costas dele
      objeto("peso", "cai", a.clone().add(v(0, 0, 0.1)), c, 0.18, { s: 2.1, dur: 1.4, rot: 0 });
      fx.em(0.3, () => acerta(a, c, 0.9));
      fx.em(0.54, () => (abala(a, "balanca", c, 0.95, { po: "#a8a290" }), treme(0.22)));
    },
    veu: ({ me, p, c }) => {
      fx.em(0.16, () => V.light(alto(me, 2.1), c, 3, 0.4, 6));
      // o pano cai em ondas, da cabeça aos pés, na frente e atrás
      for (let i = 0; i < 84; i++) fx.em(0.16 + (i / 84) * 0.36, () => { const u = i / 84, k = i * 1.93, r = 0.34 + u * 0.4 + sin(i * 0.9) * 0.05; V.spark({ pos: v(me.x + cos(k) * r, 2.05 - u * 1.9, me.z + sin(k) * r), vel: v(cos(k) * 0.2, -0.75, sin(k) * 0.2), color: "#ffffff", color2: i % 4 ? c : OURO, life: 0.8, size: 4.4, drag: 1.2 }); });
      fx.em(0.52, () => (V.bubble(me, c, 1.1), V.ring(p, 1.6, 0.5, c, 0.2), penas(me, 6, 0.8, 2)));
    },
    afastar: ({ me, p, q, c }) => {
      fx.junta(() => alto(me, 0.4), c, 0.16, 18, 1, 3.6);
      fx.em(0.2, () => {
        V.ring(p, 2.6, 0.42, "#ffffff", 0.25), V.ring(p, 2.1, 0.55, c, 0.5, 0.95), V.light(alto(p, 1), c, 5, 0.4, 8), V.dustBurst(p, 16, 3.4), treme(0.3), fx.glifo(p, "@afastar", c, 1.5, 0.6, { gira: 1.4 });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; fx.lanca(alto(me, 0.5).add(v(cos(a) * 0.4, 0, sin(a) * 0.4)), v(cos(a), 0.06, sin(a)), i % 2 ? c : LEITE, 1.7, 0.34, 0.34); }
        q.forEach((t) => fx.jorro(alto(t, 0.6), c, 4, 3));
      });
    },
    reviver: ({ me, p, c }) => {
      facho(p, c, 1.1, 1.3), fx.glifo(p, "@reviver", c, 1.9, 1.9, { gira: 0.4 });
      sobeEspiral(me, LEITE, 80, 1.2, 1.3, 2.3);
      fx.em(0.5, () => (V.light(alto(p, 1.2), c, 8, 0.9, 11), penas(p, 26, 1.6, 3.2)));
      fx.em(1.15, () => (fx.brasao(alto(me, 0.1), "@reviver", LEITE, 1.5, 1.1), V.ring(p, 3.4, 0.7, "#ffffff", 0.3), V.ring(p, 2.4, 0.8, c, 0.2), fx.sobe(me, c, 40, 0.9, 3), treme(0.45)));
    },
    lavar: ({ me, p, c }) => {
      // água de luz escorre da cabeça aos pés e leva a sujeira
      for (let i = 0; i < 60; i++) fx.em(0.08 + (i / 60) * 0.24, () => { const u = i / 60, k = rnd() * 6.28; V.spark({ pos: v(me.x + cos(k) * 0.34, 1.95 - u * 1.75, me.z + sin(k) * 0.3), vel: v(cos(k) * 0.3, -2, sin(k) * 0.3), color: "#ffffff", color2: c, life: 0.4, size: 4.2, drag: 0.6 }); });
      fx.em(0.36, () => { for (let i = 0; i < 16; i++) { const k = (i / 16) * 6.28; V.puff({ pos: v(me.x + cos(k) * 0.4, 0.12, me.z + sin(k) * 0.4), vel: v(cos(k) * 2.2, 0.5, sin(k) * 2.2), color: "#6a5a6a", color2: "#3a3040", life: 0.6, size: 5, drag: 2 }); } V.ring(p, 1.7, 0.4, c, 0.12), fx.brasao(me, "@lavar", c, 0.9, 0.62), V.light(alto(me, 1), c, 3, 0.4, 6); });
    },
    poco: ({ p, me, c, dur }) => {
      fx.em(0.2, () => {
        fx.glifo(p, "@poco", c, 1.75, dur, { gira: 0.2 }), V.ring(p, 2.3, 0.6, "#ffffff", 0.2), V.light(alto(p, 0.6), c, 4, 0.7, 7), fx.sobe(p, c, 26, 1.4, 1.6), treme(0.12);
        // a água sobe em fios enquanto o poço está aberto
        for (let t = 0.15; t < dur - 0.3; t += 0.1) fx.em(t, () => { const k = rnd() * 6.28, r = rnd() * 1.45; V.spark({ pos: v(p.x + cos(k) * r, 0.06, p.z + sin(k) * r), vel: v(0, 1.5 + rnd(), 0), color: "#ffffff", color2: rnd() < 0.3 ? OURO : c, life: 0.9, size: 3.8, drag: 0.7 }); });
        for (let t = 0.5; t < dur - 0.4; t += 1) fx.em(t, () => V.ring(p, 1.6, 0.8, c, 0.08, 0.92));
      });
      void me;
    },
    vela: ({ me, p, c }) => {
      fx.em(0.2, () => (V.light(mao("L"), c, 2.4, 0.9, 5), fx.brasao(alto(me, 0.15), "vela", c, 1.15, 0.62)));
      for (let i = 0; i < 26; i++) fx.em(0.2 + i * 0.022, () => V.spark({ pos: mao("L").add(v(sorte(0.06), 0.1, sorte(0.06))), vel: v(sorte(0.3), 1 + rnd() * 0.6, sorte(0.3)), color: "#fff6c0", color2: "#ff9a3a", life: 0.4, size: 4.6, drag: 1 }));
      fx.em(0.74, () => (V.ring(p, 1.5, 0.5, c, 0.2), fx.sobe(me, c, 16, 0.6, 1.7), fx.glifo(p, "@vela-luz", c, 1.05, 0.8, { gira: 0.3, follow: me })));
    },
    clamor: ({ me, p, c }) => {
      fx.em(0.36, () => (facho(p, LEITE, 0.95, 1.0), V.light(alto(p, 1.6), LEITE, 5, 0.9, 9), penas(me, 18, 1.1, 3), V.ring(p, 1.9, 0.6, c, 0.1)));
      fx.em(0.5, () => (sobeEspiral(me, c, 34, 0.7, 1, 1.5), fx.glifo(p, "@clamor", c, 1.35, 1.3, { gira: 0.25, follow: me })));
    },
    anjo: ({ me, p, c }) => {
      // o arco que a mão desenha, e as asas que se abrem atrás
      for (let i = 0; i < 24; i++) fx.em(0.18 + i * 0.018, () => { const k = PI * (i / 23); V.spark({ pos: v(me.x + cos(k) * 0.62, 1.25 + sin(k) * 0.95, me.z), vel: v(0, 0.1, 0), color: "#ffffff", color2: OURO, life: 0.75, size: 5, drag: 1 }); });
      fx.em(0.62, () => (fx.brasao(alto(me, -0.35), "asas", c, 1.5, 1.25), V.light(alto(p, 1.7), c, 4, 0.6, 8), penas(me, 14, 1), V.ring(p, 1.7, 0.5, OURO, 0.2)));
    },
    "raio-sol": ({ p, q, f, c }) => {
      const n = q.length, boca = alto(p, 1.0).addScaledVector(f, 0.6);
      fx.junta(ponta, c, 0.15, 20, 0.8, 4);
      fx.em(0.18, () => {
        fx.lanca(boca, f, c, n + 0.9, 2.3, 0.46), fx.lanca(boca, f, "#ffffff", n + 0.6, 0.6, 0.4), V.light(boca, c, 5, 0.4, 9), V.impact(boca, false, c), treme(0.32);
        // o rastro quente fica no chão
        q.forEach((t, i) => fx.em(i * 0.02, () => (V.ring(t, 1.4, 0.35, i % 2 ? "#ffffff" : c, 0.08, 0.9), fx.jorro(alto(t, 0.7), c, 6, 3, f), fx.sobe(t, OURO, 5, 0.7, 1.5, { life: 0.8 }))));
      });
      fx.em(0.32, () => fx.lanca(boca, f, "#ffc040", n + 0.7, 1, 0.34));
    },
    zelo: ({ me, p, c }) => {
      fx.em(0.6, () => (V.impact(ponta(), true, c), V.light(ponta(), c, 5, 0.7, 8), fx.brasao(me, "@zelo", c, 1, 0.72), V.ring(p, 1.8, 0.5, c, 0.2)));
      for (let i = 0; i < 46; i++) fx.em(0.6 + i * 0.012, () => { const w = arma(); if (w) V.spark({ pos: w.localToWorld(new THREE.Vector3(sorte(0.2), 0, ponta0() * (0.75 + rnd() * 0.4))), vel: v(sorte(0.6), 1.4 + rnd(), sorte(0.6)), color: "#fff6c0", color2: i % 3 ? c : "#ff7a1a", life: 0.5, size: 5, drag: 1 }); });
    },
    // as colunas: o chão marca primeiro; a queda está em `estouraSuporte`
    colunas: ({ a, c, p }) => {
      fx.glifo(a, "@colunas", c, 1.75, 1.0, { gira: 1.1 });
      for (let i = 0; i < 26; i++) fx.em(i * 0.032, () => { const k = rnd() * 6.28, r = rnd() * 1.5; V.spark({ pos: v(a.x + cos(k) * r, 3.4, a.z + sin(k) * r), vel: v(0, -3.4, 0), color: "#ffffff", color2: c, life: 0.8, size: 3.6, drag: 0 }); });
      fx.em(0.4, () => (V.light(alto(p, 2), c, 3, 0.5, 7), fx.junta(ponta, c, 0.4, 22, 0.9)));
      for (const t of [0.3, 0.6]) fx.em(t, () => V.ring(a, 1.9, 0.32, "#ffffff", 0.06, 0.8));
    },
    expiacao: ({ me, p, c }) => {
      for (const t of [0.22, 0.44]) fx.em(t, () => (V.ring(alto(me, 0), 0.9, 0.24, c, 1.15), fx.jorro(alto(me, 1.18).add(v(0, 0, 0.22)), c, 10, 2.4), treme(0.1)));
      fx.em(0.64, () => (fx.brasao(me, "@expiacao", c, 1, 0.62), V.ring(p, 1.8, 0.5, c, 0.25), fx.sobe(me, "#ff8a5a", 24, 0.6, 2.4), V.light(alto(me, 1.2), c, 3.6, 0.5, 7)));
    },
  };
}
// o que cai numa área: o frasco que quebra e as colunas de luz
export function estouraSuporte(id: string, p: V3, c: string, { fx, V, acerta, treme }: Mesa): boolean {
  if (id === "agua-benta") {
    V.ring(p, 2, 0.4, "#ffffff", 0.12), V.ring(p, 1.5, 0.55, c, 0.1, 0.95), V.light(alto(p, 0.8), c, 3, 0.4, 6), fx.glifo(p, "@agua-benta", c, 1.2, 0.9);
    fx.lascas(alto(p, 0.4), ["#dff4ff", "#a8d8f0", "#ffffff"], 12, 3.4, { size: 3.6 });
    for (let i = 0; i < 40; i++) { const k = rnd() * 6.28, s = 1.4 + rnd() * 2.4; V.spark({ pos: alto(p, 0.35), vel: v(cos(k) * s, 2.2 + rnd() * 2.4, sin(k) * s), color: "#ffffff", color2: i % 3 ? c : "#ffe9a0", life: 0.7, size: 4.4, drag: 0.9 }); }
    fx.em(0.15, () => fx.sobe(p, VIDA, 14, 1.2, 1.4));
    return true;
  }
  if (id === "colunas") {
    // três colunas, uma atrás da outra, a do meio por último e a maior
    const l: [number, number, number, number][] = [[-0.85, 0.5, 0, 0.75], [0.85, 0.35, 0.05, 0.75], [0, -0.25, 0.09, 1.25]];
    for (const [x, z, t, k] of l) fx.em(t, () => { const q = p.clone().add(v(x, 0, z)); fx.lanca(alto(q, 5.2), v(0, -1, 0.03), c, 5.3, 0.9 * k, 0.62), fx.lanca(alto(q, 5.2), v(0, -1, 0.03), "#ffffff", 5.3, 0.36 * k, 0.5), V.light(alto(q, 1.5), c, 6 * k, 0.5, 8), V.dustBurst(q, 10, 2.4); });
    fx.em(0.09, () => (acerta(p, c, 0.5), V.ring(p, 2.9, 0.5, "#ffffff", 0.2), V.ring(p, 2.1, 0.65, c, 0.12), V.light(alto(p, 1.4), c, 8, 0.6, 11), fx.sobe(p, c, 34, 1.4, 3), treme(0.7)));
    return true;
  }
  return false;
}
// o Anjo da Guarda agiu: as asas se fecham na frente de quem ia cair
export function anjoAge(me: V3, { fx, V, treme }: Mesa) {
  const c = "#fff6d8";
  fx.brasao(alto(me, -0.5), "asas", c, 1.3, 1.5), V.bubble(me, OURO, 0.9), V.light(alto(me, 1.4), c, 7, 0.7, 10), V.ring(alto(me, 0), 2.6, 0.6, OURO, 0.3), fx.sobe(me, VIDA, 34, 0.8, 2.8), treme(0.3);
}
