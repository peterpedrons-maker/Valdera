import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades da leva 2 (sim/data/skills-leva2.ts): a cena de quando se usa, o pulso (quando o que ficou preso faz efeito) e a aura.
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y), CIMA = v(0, 1, 0), BAIXO = v(0, -1, 0.03);
const roda = (n: number, r: number, f: (x: number, z: number, a: number, i: number) => void, g = 0) => { for (let i = 0; i < n; i++) { const a = g + (i / n) * 2 * PI; f(cos(a) * r, sin(a) * r, a, i); } };
const CORES = ["#ff7a2a", "#9fe0ff", "#ffe86a", "#c070ff"];

export function cenasLeva2({ fx, V, ponta, mao, acerta, treme }: Mesa): Record<string, (c: Cena) => void> {
  return {
    // ================================================================ Ladino
    // um ponto de luz na armadura, e as lascas dela saltam pra trás
    "fura-couraca": ({ a, f, c }) => {
      fx.junta(ponta, "#ffffff", 0.14, 12, 0.5);
      fx.em(0.2, () => { acerta(a, c, 1), fx.lanca(alto(a, 1).addScaledVector(f, -0.8), f, "#ffffff", 1.9, 0.16, 0.24), fx.lascas(alto(a, 1), ["#c8d0dc", "#8a94a4", "#ffffff"], 18, 3.6, { size: 3.4, grav: 8, dir: f }), treme(0.2); });
      fx.em(0.36, () => (fx.brasao(alto(a, 0.2), "@fura-couraca", c, 1, 0.66), V.ring(a, 1, 0.3, c, 0.2)));
    },
    // as brechas saem do alvo e vêm rodar em volta dele
    "laminas-inquietas": ({ me, p, c }) => {
      for (let i = 0; i < 5; i++) fx.em(0.1 + i * 0.05, () => { const a = i * 1.257; fx.lua(me, a, i % 2 ? "#ffffff" : c, { r: 1.1, de: -40, ate: 60, y: 0.8 + i * 0.12, larg: 0.18, dur: 0.34, follow: me }); });
      fx.em(0.3, () => (fx.glifo(p, "@laminas-inquietas", c, 1.5, 0.8, { gira: 3, follow: me }), V.ring(p, 1.5, 0.35, c, 0.24, 0.6)));
    },
    // ================================================================ Guerreiro
    // o ferro cai e o chão afunda em volta do golpe
    "peso-ferro": ({ a, p, c }) => {
      fx.junta(ponta, c, 0.18, 24, 1);
      fx.em(0.21, () => { acerta(a, c, 0.7), V.dustBurst(a, 24, 4.2), V.light(alto(a, 0.8), c, 6, 0.34, 9), treme(0.6), V.ring(a, 1.9, 0.34, c, 0.5), fx.glifo(a, "@peso-ferro", c, 1.5, 1.1); roda(9, 0.6, (x, z) => fx.lascas(alto(a, 0.1).add(v(x, 0, z)), ["#8a7a64", "#b8a688", "#5e5040"], 2, 3.6, { size: 4, grav: 9 })); });
      fx.em(0.3, () => (V.ring(a, 1.2, 0.3, "#ffffff", 0.3), void p));
    },
    // tudo que foi guardado desce numa linha só, e a rachadura corre pra frente
    "golpe-armado": ({ a, f, c }) => {
      fx.junta(ponta, "#ffffff", 0.16, 30, 1.4);
      fx.em(0.18, () => (fx.lanca(alto(a, 3.4), BAIXO, "#ffffff", 3.4, 0.5, 0.26), fx.lanca(alto(a, 3.4), BAIXO, c, 3.5, 1.3, 0.38)));
      fx.em(0.2, () => { acerta(a, c, 0.9), V.dustBurst(a, 30, 5), V.light(alto(a, 1), c, 8, 0.4, 11), treme(0.9), fx.glifo(a, "@golpe-armado", c, 1.8, 1.2, { op: 0.9 }); });
      for (let i = 0; i < 7; i++) fx.em(0.22 + i * 0.03, () => { const o = a.clone().addScaledVector(f, 0.3 + i * 0.34); V.dustBurst(o, 5, 2.2), fx.lascas(alto(o, 0.06), ["#8a7a64", "#b8a688"], 3, 3.4, { size: 3.6, grav: 9 }), fx.sobe(o, c, 3, 0.2, 2.2); });
    },
    // ================================================================ Bárbaro
    // o vermelho entra nele e sai de uma vez em todas as direções
    "estouro-furia": ({ me, p, q, c }) => {
      for (let i = 0; i < 34; i++) fx.em(i * 0.007, () => { const a = rnd() * 6.28, r = 1.7; V.spark({ pos: v(me.x + cos(a) * r, 0.3 + rnd() * 1.4, me.z + sin(a) * r), vel: v(-cos(a) * 5.4, 0.4, -sin(a) * 5.4), color: "#ffd0b0", color2: c, life: 0.3, size: 5, drag: 0.4 }); });
      fx.em(0.32, () => {
        V.ring(p, 2.9, 0.42, c, 0.5), V.ring(p, 2, 0.3, "#fff0d8", 0.36), V.light(alto(p, 1.1), c, 9, 0.45, 12), V.dustBurst(p, 24, 5), treme(0.7), fx.glifo(p, "@estouro-furia", c, 2.4, 0.9, { gira: 0.8 });
        roda(13, 0.5, (x, z, _a, i) => fx.lanca(alto(p, 0.7).add(v(x, 0, z)), v(x, 0.12, z), i % 2 ? c : "#ffc890", 2.3, 0.36, 0.34)), fx.jorro(alto(p, 1), c, 26, 5.4, CIMA), q.forEach((t, i) => i % 3 || fx.jorro(alto(t, 0.5), c, 4, 3));
      });
    },
    "nao-acabou": ({ me, p, c }) => {
      for (const t of [0.2, 0.4]) fx.em(t, () => (V.impact(alto(me, 1.2), false, c), V.ring(p, 1.2 + t * 2, 0.34, c, 0.24), treme(0.12)));
      fx.em(0.6, () => (fx.brasao(me, "@nao-acabou", c, 1.1, 0.76), V.light(alto(p, 1.2), c, 3.4, 0.5, 8), fx.sobe(me, c, 24, 0.7, 2.6)));
    },
    // ================================================================ Paladino
    // o selo é desenhado no ar, voa e gruda
    "selo-luz": ({ me, a, c }) => {
      const t = 0.2;
      fx.em(0.02, () => (fx.junta(ponta, c, 0.08, 14, 0.5), V.light(alto(me, 1.4), c, 2.4, 0.3, 6)));
      for (let i = 0; i < 10; i++) fx.em(0.1 + i * 0.01, () => { const o = me.clone().lerp(a, i / 10); V.spark({ pos: alto(o, 1.3), vel: v(sorte(0.4), 0.2, sorte(0.4)), color: "#ffffff", color2: c, life: 0.4, size: 6, drag: 1 }); });
      fx.em(t, () => (acerta(a, c, 1.1), fx.glifo(a, "@selo-luz", c, 1.3, 1.4, { gira: 0.7 }), V.ring(a, 1.4, 0.4, "#ffffff", 0.2), fx.sobe(a, c, 14, 0.6, 1.8)));
    },
    "luz-purificada": ({ me, a, p, yaw, c }) => {
      fx.em(0.14, () => (fx.lua(p, yaw, c, { r: 1.9, de: -70, ate: 80, tilt: -48, y: 1, larg: 0.6, dur: 0.34 }), fx.lua(p, yaw, "#ffffff", { r: 1.6, de: -66, ate: 74, tilt: -48, y: 1.04, larg: 0.24, dur: 0.28 })));
      fx.em(0.2, () => (acerta(a, c, 1), V.light(alto(a, 1), c, 4, 0.3, 8)));
      fx.em(0.38, () => (fx.brasao(me, "@luz-purificada", c, 1.1, 0.72), V.ring(p, 1.5, 0.5, c, 0.16), fx.sobe(me, "#ffffff", 16, 0.5, 2.2)));
    },
    // ================================================================ Caçador
    // a flecha entra fundo: fica um risco no ar apontando pra onde ela está
    "flecha-cravada": ({ me, a, f, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(0.18, () => V.light(alto(me, 1.3), c, 2, 0.18, 5));
      fx.em(t, () => (acerta(a, c, 1), fx.lanca(alto(a, 1.05).addScaledVector(f, -0.9), f, c, 1.1, 0.12, 0.7), fx.lascas(alto(a, 1), ["#c8a060", "#8a6a3a"], 7, 2.2, { size: 2.8, grav: 8 }), V.ring(a, 0.9, 0.3, c, 0.24)));
      fx.em(t + 0.16, () => fx.brasao(alto(a, 0.2), "@flecha-cravada", c, 0.9, 0.6));
    },
    // folhas em espiral pelos calcanhares
    "passo-caca": ({ me, p, c }) => {
      for (let i = 0; i < 26; i++) fx.em(0.12 + i * 0.012, () => { const a = i * 0.7, r = 0.9 - i * 0.014; V.puff({ pos: v(me.x + cos(a) * r, 0.1 + i * 0.03, me.z + sin(a) * r), vel: v(-sin(a) * 2.6, 0.7, cos(a) * 2.6), color: "#d8f0b0", color2: "#6a9a3a", life: 0.5, size: 3.8, drag: 1.4 }); });
      fx.em(0.32, () => (fx.brasao(me, "@passo-caca", c, 0.9, 0.66), V.ring(p, 1.8, 0.4, c, 0.14), V.light(alto(p, 0.6), c, 2, 0.4, 6)));
    },
    // ================================================================ Mago
    contagio: ({ me, a, p, c }) => {
      fx.junta(() => mao("L"), c, 0.14, 16, 0.7), void p;
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045;
      fx.em(0.2, () => V.light(mao("L"), c, 3, 0.22, 6));
      fx.em(t, () => (acerta(a, c, 1), fx.glifo(a, "@contagio", c, 2.1, 1.1, { gira: -0.9 }), V.ring(a, 2.6, 0.5, c, 0.16, 0.8)));
    },
    // um fio branco entra, quatro cores saem
    prisma: ({ me, p, yaw, c }) => {
      const l = v(cos(yaw), 0, -sin(yaw)), o = alto(me, 1.9);
      fx.em(0.12, () => fx.lanca(o.clone().addScaledVector(l, -1.7), l, "#ffffff", 1.6, 0.12, 0.3));
      fx.em(0.26, () => { fx.brasao(me, "@prisma", c, 1, 0.74), V.light(o, "#ffffff", 3, 0.4, 7), V.ring(p, 1.3, 0.5, c, 0.12); CORES.forEach((k, i) => fx.lanca(o.clone(), l.clone().addScaledVector(CIMA, 0.5 - i * 0.3), k, 1.8, 0.16, 0.42)); });
    },
    // ================================================================ Clérigo
    // um risco na diagonal que não fecha: sangra luz
    "ferida-luz": ({ me, a, yaw, c }) => {
      const t = 0.24 + Math.max(1, Math.round(a.distanceTo(me))) * 0.045, l = v(cos(yaw), 0, -sin(yaw));
      fx.em(0.16, () => fx.jorro(ponta(), c, 8, 2.4));
      fx.em(t, () => { const d = l.clone().multiplyScalar(0.7).addScaledVector(CIMA, -1), o = alto(a, 1.75).addScaledVector(l, -0.55); fx.lanca(o, d, "#ffffff", 1.7, 0.2, 0.5), fx.lanca(o, d, c, 1.8, 0.5, 0.7), acerta(a, c, 1.1), V.light(alto(a, 1.1), c, 3.6, 0.5, 7); });
      fx.em(t + 0.12, () => (fx.glifo(a, "@ferida-luz", c, 1.2, 1.1), fx.jorro(alto(a, 1.2), "#fff4d8", 12, 1.8, v(0, -0.4, 0), { grav: 3, life: 0.8 })));
    },
    "luz-severa": ({ me, p, c }) => {
      fx.em(0.16, () => fx.junta(() => alto(me, 2.1), c, 0.24, 22, 1.2));
      fx.em(0.4, () => { fx.brasao(me, "@luz-severa", c, 1.2, 0.8), V.light(alto(p, 2.1), c, 6, 0.6, 11), V.ring(p, 3.4, 0.6, c, 0.16, 0.8); roda(12, 0.4, (x, z, _a, i) => fx.lanca(alto(p, 1.5).add(v(x, 0, z)), v(x, 0.24, z), i % 2 ? c : "#ffffff", 2.4, 0.14, 0.44)); });
    },
    // ================================================================ Bardo
    // as cordas todas de uma vez, e depois nada: as ondas voltam e se apagam
    "acorde-final": ({ me, p, q, c }) => {
      fx.em(0.32, () => {
        for (let i = 0; i < 4; i++) V.ring(p, 2.9 - i * 0.5, 0.34 + i * 0.07, i % 2 ? "#ffffff" : c, 0.14, 0.4 + i * 0.4);
        fx.glifo(p, "@acorde-final", c, 2.3, 0.7), V.light(alto(p, 1.2), c, 7, 0.36, 10), treme(0.5), roda(10, 0.6, (x, z, _a, i) => fx.voa(alto(me, 1.1), i % 2 ? "nota" : "nota3", i % 3 ? c : "#ffffff", v(x * 7, 0.6, z * 7), 0.5, 0.3)), q.forEach((t, i) => i % 3 || fx.jorro(alto(t, 0.6), c, 4, 2.6));
      });
      fx.em(0.7, () => (V.ring(p, 0.7, 0.6, "#8a7a94", 0.12), fx.nevoa(alto(p, 0.2), "#e8d8e8", "#8a6a84", 8, 0.7, 5, { r: 0.5 })));
    },
    // as vozes chegam de fora, de todos os lados, e sobem juntas
    "coro-povo": ({ me, p, c }) => {
      for (let k = 0; k < 3; k++) fx.em(0.24 + k * 0.26, () => (V.ring(p, 3 - k * 0.7, 0.5, k % 2 ? "#ffffff" : c, 0.12, 0.3), roda(6, 2.3 - k * 0.5, (x, z, _a, i) => fx.voa(v(p.x + x, 0.5, p.z + z), i % 2 ? "nota2" : "nota", i % 3 ? c : "#ffffff", v(-x * 0.7, 1.5, -z * 0.7), 0.8, 0.24), k * 0.5)));
      fx.em(0.82, () => (fx.brasao(me, "@coro-povo", c, 1.3, 0.84), V.light(alto(p, 1.8), c, 4, 0.7, 10), fx.sobe(p, c, 24, 1.8, 2.2, { life: 1 })));
    },
  };
}

// o que ficou preso fez efeito: as brechas cravadas, o selo que abre, a flecha arrancada, o elemento que pulou, a magia dobrada
export function pulsoLeva2(id: string, p: V3, b: V3 | null, me: V3, c: string, n: number, { fx, V, treme }: Mesa) {
  if (id === "laminas-inquietas") for (let i = 0; i < Math.max(1, n); i++) fx.em(i * 0.05, () => { const a = i * 1.257, o = alto(me, 1.1).add(v(cos(a) * 0.9, 0, sin(a) * 0.9)), d = alto(p, 0.95).sub(o); fx.lanca(o, d, i % 2 ? "#ffffff" : c, d.length(), 0.14, 0.22), fx.em(0.1, () => (V.impact(alto(p, 0.7 + i * 0.12), false, c), fx.jorro(alto(p, 0.9), c, 5, 3))); });
  else if (id === "selo-luz") V.ring(p, 2.9, 0.5, c, 0.34, 0.9), V.ring(p, 2.2, 0.4, "#ffffff", 0.2), V.light(alto(p, 1), c, 7, 0.45, 11), treme(0.3), roda(10, 0.5, (x, z, _a, i) => fx.lanca(alto(p, 0.4).add(v(x, 0, z)), v(x, 0.5, z), i % 2 ? c : "#ffffff", 2.5, 0.26, 0.4)), fx.sobe(p, c, 26, 2, 2.4);
  else if (id === "flecha-cravada") V.impact(alto(p, 1), true, c), V.ring(p, 1.8, 0.34, c, 0.44), V.dustBurst(p, 16, 3.6), treme(0.36), V.light(alto(p, 1), c, 5, 0.3, 8), fx.lascas(alto(p, 1), ["#e8d0a0", "#a88048", "#ffffff"], 20, 4.6, { size: 3.6, grav: 8 });
  else if (id === "contagio" && b) { const o = alto(p, 1), d = alto(b, 0.9).sub(o); for (let i = 0; i < 9; i++) fx.em(i * 0.015, () => { const k = i / 8, q = o.clone().addScaledVector(d, k); q.y += sin(k * PI) * 0.7; V.spark({ pos: q, vel: v(sorte(0.5), 0.3, sorte(0.5)), color: "#ffffff", color2: c, life: 0.45, size: 5.5, drag: 0.8 }); }); fx.em(0.15, () => V.ring(alto(b, 0), 0.9, 0.34, c, 0.2)); }
  else if (id === "prisma") CORES.forEach((k, i) => fx.em(i * 0.03, () => V.ring(alto(p, 0), 0.8 + i * 0.25, 0.3, k, 0.1, 0.5 + i * 0.3)));
  else return false;
  return true;
}

// o que fica no corpo enquanto dura. `n`: quantas lâminas ainda giram
export function auraLeva2(id: string, me: V3, dt: number, n: number, { fx, V, ponta, mao }: Mesa) {
  const ch = (k: number) => rnd() < dt * k, a = rnd() * 6.28;
  if (id === "laminas-inquietas") {
    const giro = (performance.now() / 1000) * 5.2;
    if (ch(40)) for (let i = 0; i < n; i++) { const g = giro + (i / Math.max(1, n)) * 2 * PI, y = 0.95 + sin(giro * 0.7 + i) * 0.2; V.spark({ pos: v(me.x + cos(g) * 0.95, y, me.z + sin(g) * 0.95), vel: v(-sin(g) * 1.2, 0, cos(g) * 1.2), color: "#ffffff", color2: "#ff6a5a", life: 0.26, size: 6.5, drag: 0.5 }); }
  }
  if (id === "peso-ferro" && ch(7)) V.spark({ pos: v(me.x + cos(a) * 0.6, 0.3 + rnd() * 1.2, me.z + sin(a) * 0.6), vel: v(0, 0.3, 0), color: "#fff0e0", color2: "#ffb46a", life: 0.6, size: 4, drag: 0.8 });
  if (id === "nao-acabou" && ch(16)) V.puff({ pos: v(me.x + cos(a) * 0.4, 0.3 + rnd() * 1.1, me.z + sin(a) * 0.4), vel: v(0, 1.6, 0), color: "#ffc080", color2: "#d83a10", life: 0.4, size: 4.4, drag: 0.8 });
  if (id === "luz-purificada" && ch(16)) V.spark({ pos: ponta(), vel: v(sorte(0.4), 0.7, sorte(0.4)), color: "#ffffff", color2: "#fff0a0", life: 0.5, size: 4, drag: 1 });
  if (id === "passo-caca" && ch(12)) V.puff({ pos: v(me.x + cos(a) * 0.3, 0.12, me.z + sin(a) * 0.3), vel: v(sorte(0.6), 0.6, sorte(0.6)), color: "#d8f0b0", color2: "#6a9a3a", life: 0.5, size: 3.4, drag: 1.2 });
  if (id === "prisma" && ch(14)) V.spark({ pos: mao("L"), vel: v(sorte(0.5), 0.8, sorte(0.5)), color: "#ffffff", color2: CORES[Math.floor(rnd() * 4)], life: 0.5, size: 4.4, drag: 1 });
  if (id === "luz-severa" && ch(18)) fx.sobe(v(me.x + cos(a) * 1.4, 0, me.z + sin(a) * 1.4), "#ffe070", 1, 0.2, 2.6);
  if (id === "coro-povo" && ch(5)) fx.voa(v(me.x + cos(a) * 1.1, 0.4, me.z + sin(a) * 1.1), rnd() < 0.5 ? "nota" : "nota2", rnd() < 0.5 ? "#ffffff" : "#ffd0ec", v(0, 1.3, 0), 0.8, 0.2);
}
