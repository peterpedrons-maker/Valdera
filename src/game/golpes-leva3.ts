import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades da leva 3 (sim/data/skills-leva3.ts): a cena de quando se usa, o pulso de cada volta e a aura de quem está no meio dela.
// Martelo que gira, falcão e sino são peças de verdade, e moram em shots.ts.
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y), CIMA = v(0, 1, 0), BAIXO = v(0, -1, 0.03);
const roda = (n: number, r: number, f: (x: number, z: number, a: number, i: number) => void, g = 0) => { for (let i = 0; i < n; i++) { const a = g + (i / n) * 2 * PI; f(cos(a) * r, sin(a) * r, a, i); } };
const longe = (a: V3, b: V3) => Math.max(1, Math.round(a.distanceTo(b)));
const PEDRA = ["#8a7a64", "#b8a688", "#5e5040"];

export function cenasLeva3({ fx, V, ponta, mao, objeto, acerta, treme }: Mesa): Record<string, (c: Cena) => void> {
  return {
    // ================================================================ Guerreiro
    // as lâminas caem do alto, uma depois da outra, e o chão fica cortando
    "chao-espadas": ({ a, c, dur }) => {
      fx.junta(ponta, c, 0.14, 16, 0.8);
      const l: [number, number][] = [[0, 0]]; roda(5, 1.25, (x, z) => l.push([x, z]), 0.3); roda(7, 2.2, (x, z) => l.push([x, z]), 0.9);
      l.forEach(([x, z], i) => { const p = v(a.x + x + sorte(0.2), 0, a.z + z + sorte(0.2)), t = 0.18 + i * 0.028; objeto("laminachao", "cai", p, c, t, { s: 0.85 + rnd() * 0.3, dur: dur + 0.2, rot: rnd() * 6.28 }); fx.em(t + 0.2, () => (fx.lascas(alto(p, 0.08), PEDRA, 3, 2.6, { size: 3, grav: 9 }), i % 3 || V.ring(p, 0.6, 0.24, "#ffffff", 0.24))); });
      fx.em(0.34, () => (fx.glifo(a, "@chao-espadas", c, 2.5, dur - 0.1, { gira: 0.12, op: 0.5 }), V.ring(a, 2.9, 0.4, c, 0.24), treme(0.4)));
      for (let t = 0.7; t < dur; t += 0.13) fx.em(t, () => { const u = rnd() * 6.28, r = rnd() * 2.3; fx.lanca(v(a.x + cos(u) * r, 0.1, a.z + sin(u) * r), v(sorte(0.5), 1, sorte(0.5)), rnd() < 0.5 ? "#ffffff" : c, 0.9, 0.1, 0.2); });
    },
    // um arco de aço no ar, e o corte abre o chão em cruz
    "salto-cortante": ({ a, yaw, c }) => {
      fx.em(0.04, () => V.dustBurst(alto(a, 0), 1, 1));
      for (let i = 0; i < 8; i++) fx.em(0.08 + i * 0.035, () => { const o = ponta(); V.spark({ pos: o, vel: v(0, -0.4, 0), color: "#ffffff", color2: c, life: 0.3, size: 7, drag: 1 }); });
      fx.em(0.36, () => (fx.lua(a, yaw, c, { r: 2.1, de: -95, ate: 95, tilt: 76, y: 1.1, larg: 0.7, dur: 0.3 }), fx.lua(a, yaw, "#ffffff", { r: 1.8, de: -90, ate: 90, tilt: 76, y: 1.1, larg: 0.26, dur: 0.24 })));
      fx.em(0.4, () => { acerta(a, c, 0.7), V.dustBurst(a, 22, 4.4), V.light(alto(a, 0.8), c, 6, 0.3, 9), treme(0.6), fx.glifo(a, "@salto-cortante", c, 1.7, 0.9, { yaw }); roda(8, 0.4, (x, z) => fx.lascas(alto(a, 0.08).add(v(x, 0, z)), PEDRA, 2, 4, { size: 3.6, grav: 9 })); });
    },
    // a arma entra no chão e um aro de força chama todo mundo pra dentro
    "lamina-cravada": ({ me, p, c }) => {
      fx.em(0.34, () => {
        V.dustBurst(p, 20, 4), V.ring(p, 2.9, 0.34, c, 0.5), V.light(alto(p, 0.6), c, 7, 0.4, 10), treme(0.7), fx.glifo(p, "@lamina-cravada", c, 2.3, 1.1);
        roda(8, 0.5, (x, z, _a, i) => fx.lanca(alto(p, 0.08).add(v(x, 0, z)), v(x, 0.04, z), i % 2 ? c : "#fff0d0", 2.4, 0.2, 0.3));
      });
      for (let i = 0; i < 3; i++) fx.em(0.62 + i * 0.12, () => roda(16, 2.8 - i * 0.5, (x, z) => V.spark({ pos: v(me.x + x, 0.2, me.z + z), vel: v(-x * 1.9, 0.2, -z * 1.9), color: "#ffe0b0", color2: c, life: 0.4, size: 4.6, drag: 0.6 }), i * 0.2));
      fx.em(0.66, () => fx.brasao(me, "@lamina-cravada", c, 0.9, 0.66));
    },
    // ================================================================ Bárbaro
    "tres-abalos": ({ p, c }) => void fx.em(0.3, () => abalo(1, p, c, fx, V, treme)),
    // o machado vira roda: o vento entra junto
    furacao: ({ p, c }) => {
      fx.em(0.1, () => (V.dustBurst(p, 18, 3.4), fx.glifo(p, "@furacao", c, 2.2, 0.8, { gira: -6 }), V.ring(p, 2.8, 0.34, c, 0.3), treme(0.3)));
    },
    // primeiro o chão incha, depois agarra
    raizes: ({ a, c }) => {
      fx.em(0.1, () => (fx.glifo(a, "@raizes", c, 2.5, 1.4, { gira: 0.2, op: 0.8 }), fx.nevoa(alto(a, 0.1), "#c8b088", "#6a5a3a", 14, 1.2, 7, { r: 2 })));
      const l: [number, number][] = [[0, 0]]; roda(6, 1.2, (x, z) => l.push([x, z])); roda(9, 2.2, (x, z) => l.push([x, z]), 0.4);
      l.forEach(([x, z], i) => objeto("rama", "sobe", v(a.x + x + sorte(0.2), 0, a.z + z + sorte(0.2)), c, 0.4 + rnd() * 0.12, { s: 0.75 + rnd() * 0.4, dur: 2.1, rot: i * 1.3 }));
      fx.em(0.5, () => (V.ring(a, 2.9, 0.36, c, 0.4), treme(0.4), V.light(alto(a, 0.5), c, 4, 0.5, 8), roda(10, 1.6, (x, z) => fx.lascas(alto(a, 0.1).add(v(x, 0, z)), ["#7a5a3a", "#5a7a3a", "#a8884a"], 3, 3, { size: 3.4, grav: 8 }))));
    },
    // ================================================================ Paladino
    // o martelo cresce lá em cima e cai reto
    "martelo-luz": ({ a, c }) => {
      fx.em(0.06, () => (fx.glifo(a, "@martelo-luz", c, 1.7, 0.7, { gira: 0.6 }), fx.junta(() => alto(a, 3.6), c, 0.34, 26, 1.3)));
      objeto("malho", "cai", a.clone(), c, 0.33, { s: 1.5, dur: 1, rot: 0.6 });
      fx.em(0.5, () => fx.lanca(alto(a, 3.6), BAIXO, "#ffffff", 3.4, 0.9, 0.24));
      fx.em(0.55, () => { acerta(a, c, 0.5), V.ring(a, 2.1, 0.36, c, 0.5), V.ring(a, 1.4, 0.3, "#ffffff", 0.3), V.light(alto(a, 1), c, 9, 0.45, 12), V.dustBurst(a, 22, 4.2), treme(0.8), roda(9, 0.5, (x, z, _a, i) => fx.lanca(alto(a, 0.12).add(v(x, 0, z)), v(x, 0.3, z), i % 2 ? c : "#ffffff", 1.9, 0.24, 0.34)), fx.sobe(a, c, 18, 1.4, 2.4); });
    },
    "martelo-orbital": ({ me, p, c }) => {
      fx.junta(() => mao("R"), c, 0.2, 22, 0.9);
      fx.em(0.28, () => (fx.brasao(me, "@martelo-orbital", c, 1, 0.76), V.ring(p, 2.7, 0.5, c, 0.2, 0.9), V.light(alto(p, 1.2), c, 4, 0.5, 9), fx.sobe(me, c, 16, 0.8, 2)));
    },
    // pousa a luz no chão, e ela fica
    "lume-chao": ({ a, c, dur }) => {
      for (let i = 0; i < 8; i++) fx.em(0.08 + i * 0.02, () => V.spark({ pos: mao("L"), vel: v(sorte(0.5), 0.5, sorte(0.5)), color: "#ffffff", color2: c, life: 0.5, size: 5, drag: 1 }));
      fx.em(0.3, () => {
        fx.glifo(a, "@lume-chao", c, 2.3, dur, { gira: 0.16, op: 0.7 }), V.ring(a, 2.9, 0.6, c, 0.24), V.light(alto(a, 0.9), c, 5, 0.9, 9);
        for (let t = 0; t < dur - 0.5; t += 0.55) fx.em(t, () => (V.light(alto(a, 0.9), c, 2.6, 0.7, 7), V.spark({ pos: alto(a, 0.7 + sin(t * 3) * 0.08), vel: v(0, 0.1, 0), color: "#ffffff", color2: c, life: 0.8, size: 20, drag: 1 })));
        for (let t = 0; t < dur - 0.4; t += 0.1) fx.em(t, () => fx.sobe(a, rnd() < 0.3 ? "#ffffff" : c, 1, 2.1, 0.9, { life: 1.1 }));
      });
    },
    // ================================================================ Caçador
    ricochete: ({ a, q, c }) => {
      const pula = [a, ...q.slice(1)];
      pula.forEach((p, i) => fx.em(0.24 + i * 0.1, () => { const de = i ? pula[i - 1] : null; if (de) { const o = alto(de, 1), d = alto(p, 0.95).sub(o); fx.lanca(o, d, "#ffffff", Math.max(0.6, d.length()), 0.12, 0.2), fx.lanca(o, d, c, Math.max(0.6, d.length()), 0.26, 0.28); } acerta(p, c, 1), fx.lascas(alto(p, 1), ["#c8a060", "#ffe8b0"], 6, 3, { size: 2.8, grav: 8 }), V.ring(p, 0.8, 0.24, c, 0.3); }));
      fx.em(0.26, () => fx.brasao(alto(a, 0.2), "@ricochete", c, 0.8, 0.6));
    },
    barragem: ({ me, p, c }) => void fx.em(0.1, () => (fx.glifo(p, "@barragem", c, 1.4, 3, { follow: me, op: 0.5 }), V.ring(p, 1.4, 0.3, c, 0.2))),
    falcao: ({ me, p, c }) => {
      for (let i = 0; i < 3; i++) fx.em(0.16 + i * 0.1, () => V.ring(alto(me, 1.5), 0.5 + i * 0.35, 0.3, c, 0.12, 0.3));
      fx.em(0.5, () => (fx.brasao(me, "@falcao", c, 1, 0.76), V.ring(p, 1.5, 0.4, c, 0.14), fx.lascas(alto(me, 2.4), ["#c8a070", "#f0e0c0", "#8a6a48"], 9, 1.6, { size: 3.6, grav: 1.6, life: 1 })));
    },
    // ================================================================ Mago
    // a onda anda: cada fileira congela um instante depois da outra
    "onda-gelo": ({ me, p, yaw, q, c }) => {
      fx.em(0.14, () => (V.light(ponta(), c, 4, 0.3, 8), fx.onda(me, yaw, c, 3.4, 78, 0.7, 3), fx.glifo(p, "@onda-gelo", c, 1.4, 0.7, { yaw })));
      q.forEach((t) => { const d = longe(t, me); fx.em(0.14 + d * 0.07, () => { V.puff({ pos: alto(t, 0.3), vel: v(sin(yaw) * 2, 0.8, cos(yaw) * 2), color: "#f4fcff", color2: "#a0d4f0", life: 0.6, size: 15, drag: 1.6, fumo: true }); for (let k = 0; k < 2; k++) fx.lanca(v(t.x + sorte(0.4), 0, t.z + sorte(0.4)), v(sin(yaw) * 0.5, 1, cos(yaw) * 0.5), k ? "#ffffff" : c, 0.7 + d * 0.22, 0.22, 0.4); }); });
      fx.em(0.2, () => treme(0.24));
    },
    // um funil de fogo que caminha; as chamas correm em espiral em volta do eixo
    "redemoinho-fogo": ({ q, me, c }) => {
      if (!q.length) return;
      const passo = 0.2, fim = 0.18 + q.length * passo, onde = (t: number) => { const k = Math.min(q.length - 1.001, Math.max(0, (t - 0.18) / passo)), i = Math.floor(k); return q[i].clone().lerp(q[Math.min(q.length - 1, i + 1)], k - i); };
      fx.em(0.1, () => (V.light(ponta(), c, 4, 0.3, 8), fx.glifo(alto(me, 0), "@redemoinho-fogo", c, 1.3, 0.7, { gira: 5 })));
      for (let t = 0.14; t < fim; t += 0.016) fx.em(t, () => { const o = onde(t); for (let k = 0; k < 3; k++) { const y = rnd() * 2.1, r = 0.22 + y * 0.36, g = t * 15 + y * 2.4 + k * 2.09; V.spark({ pos: v(o.x + cos(g) * r, y, o.z + sin(g) * r), vel: v(-sin(g) * 2.8, 1.5, cos(g) * 2.8), color: "#ffe08a", color2: k ? "#f0500e" : c, life: 0.36, size: 17 - y * 2.5, drag: 0.8, tipo: "chama" }); } });
      for (let t = 0.2; t < fim; t += 0.1) fx.em(t, () => { const o = onde(t); V.puff({ pos: alto(o, 1.9), vel: v(sorte(0.5), 1, sorte(0.5)), color: "#8a7a70", color2: "#584c48", life: 0.7, size: 14, drag: 1, fumo: true }), V.light(alto(o, 0.9), c, 4.4, 0.2, 7), V.dustBurst(o, 3, 2.4); });
      fx.em(fim, () => { const o = onde(fim); V.ring(o, 1.5, 0.34, c, 0.34), fx.jorro(alto(o, 0.9), c, 22, 4.4, CIMA); });
    },
    // fios de luz saem dele e voltam pra mão
    "dreno-arcano": ({ me, a, c }) => {
      fx.em(0.2, () => (fx.glifo(a, "@dreno-arcano", c, 1.2, 0.8, { gira: -2.6 }), acerta(a, c, 1), V.light(alto(a, 1), c, 3.4, 0.4, 7)));
      const d = a.clone().sub(me).setY(0), l = v(-d.z, 0, d.x).normalize();
      for (let i = 0; i < 36; i++) fx.em(0.24 + i * 0.011, () => { const k = (i % 12) / 12, m = mao("L"), o = alto(a, 1).lerp(m, k), s = ((i % 3) - 1) * sin(k * PI) * 0.6; V.spark({ pos: o.addScaledVector(l, s), vel: m.clone().sub(alto(a, 1)).multiplyScalar(1.4), color: "#ffffff", color2: i % 2 ? c : "#8ae0ff", life: 0.3, size: 5.6, drag: 0.2 }); });
    },
    // ================================================================ Clérigo
    // o sol abre um anel: queima quem é de fora e aquece quem é de dentro
    "anel-sol": ({ me, p, c }) => {
      fx.junta(() => alto(me, 2), c, 0.26, 26, 1.1);
      fx.em(0.34, () => {
        V.ring(p, 3.9, 0.55, c, 0.5, 0.9), V.ring(p, 3.3, 0.5, "#ffffff", 0.24), V.light(alto(p, 1.4), c, 8, 0.5, 13), fx.glifo(p, "@anel-sol", c, 2.9, 1, { gira: 0.5 }), treme(0.3);
        roda(18, 0.5, (x, z, _a, i) => fx.lanca(alto(p, 0.14).add(v(x, 0, z)), v(x, i % 2 ? 0.04 : 0.22, z), i % 3 ? c : "#ffffff", 3.3, 0.26, 0.42)), fx.sobe(p, "#c8ffb8", 24, 2.8, 1.8, { life: 1 });
      });
    },
    "sino-vigilia": ({ q, p, c }) => { const a = q[0] ?? p; fx.em(0.2, () => (fx.glifo(a, "@sino-vigilia", c, 1.5, 1.2), V.ring(a, 1.4, 0.4, c, 0.3), V.light(alto(a, 1), c, 4, 0.6, 8), fx.sobe(a, c, 18, 0.7, 2.2))); },
    // dois riscos de fogo claro se cruzam e ficam acesos
    "cruz-fogo": ({ a, c, dur }) => {
      const braco: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      braco.forEach(([x, z]) => { for (let i = 0; i < 12; i++) fx.em(0.2 + i * 0.018, () => { const k = (i / 11) * 2.45; V.spark({ pos: v(a.x + x * k, 0.1, a.z + z * k), vel: v(0, 2.4, 0), color: "#ffffff", color2: c, life: 0.5, size: 13, drag: 1, tipo: "chama" }); }); });
      fx.em(0.24, () => (fx.glifo(a, "@cruz-fogo", c, 2.55, dur, { yaw: 0, op: 0.85 }), V.light(alto(a, 0.8), c, 7, 0.6, 11), V.ring(a, 2.6, 0.5, c, 0.3), treme(0.3)));
      for (let t = 0.4; t < dur; t += 0.035) fx.em(t, () => { const [x, z] = braco[Math.floor(rnd() * 4)], k = rnd() * 2.5; V.spark({ pos: v(a.x + x * k + (x ? 0 : sorte(0.3)), 0.06, a.z + z * k + (z ? 0 : sorte(0.3))), vel: v(0, 1.3, 0), color: "#fff0c0", color2: rnd() < 0.5 ? c : "#ff8a2a", life: 0.5, size: 10 + rnd() * 5, drag: 1, tipo: "chama" }); });
    },
    // ================================================================ Bardo
    // arcos de som correm pela linha, um atrás do outro
    "onda-som": ({ me, yaw, f, c }) => {
      fx.em(0.16, () => (fx.glifo(alto(me, 0), "@onda-som", c, 1.2, 0.6, { yaw }), V.light(alto(me, 1.1), c, 3, 0.3, 7)));
      for (let i = 0; i < 9; i++) fx.em(0.17 + i * 0.034, () => { const o = alto(me, 0).addScaledVector(f, 0.6 + i * 0.68); fx.lua(o, yaw, i % 2 ? "#ffffff" : c, { r: 1.45, de: -62, ate: 62, y: 0.85, larg: 0.4, dur: 0.34 }), V.ring(alto(o, 0), 0.9, 0.3, c, 0.12), i % 3 || fx.voa(alto(o, 1), i % 2 ? "nota" : "nota2", i % 2 ? "#ffffff" : c, f.clone().multiplyScalar(4).addScaledVector(CIMA, 0.6), 0.6, 0.24); });
    },
    // seis batidas, lado e lado, e o chão marca o compasso
    chacoalhada: ({ a, yaw, c }) => {
      for (let i = 0; i < 6; i++) fx.em(0.2 + i * 0.12, () => { const s = i % 2 ? 1 : -1, o = alto(a, 1).add(v(cos(yaw) * 0.32 * s, sorte(0.16), -sin(yaw) * 0.32 * s)); acerta(o, i % 2 ? "#ffffff" : c, o.y, i > 3), V.ring(alto(a, 0), 0.7 + i * 0.14, 0.24, c, 0.24), fx.lascas(o, ["#ffd070", "#e04a2a", "#3aa86a"], 4, 3, { size: 2.6, grav: 7 }), fx.voa(o, i % 2 ? "nota" : "nota3", i % 2 ? "#ffffff" : c, v(sorte(2.4), 1.8, sorte(2.4)), 0.5, 0.2), i === 5 && treme(0.3); });
      fx.em(0.84, () => fx.glifo(a, "@chacoalhada", c, 1.2, 0.7));
    },
    // tudo devagar: a lua sobe, as notas caem como pena
    ninar: ({ a, c }) => {
      fx.em(0.3, () => (fx.glifo(a, "@ninar", c, 2.5, 1.8, { gira: 0.14, op: 0.7 }), fx.nevoa(alto(a, 0.4), "#e0d8ff", "#6a5ab0", 22, 0.5, 11, { r: 2.2, life: 1.6 })));
      fx.em(0.5, () => (V.ring(a, 2.9, 1, c, 0.14), V.light(alto(a, 1.6), c, 4, 1.1, 10), fx.brasao(alto(a, 0.8), "@ninar", "#fff6d0", 1.5, 0.9)));
      for (let i = 0; i < 12; i++) fx.em(0.36 + i * 0.07, () => { const g = i * 2.4, r = 0.5 + (i % 4) * 0.5; fx.voa(v(a.x + cos(g) * r, 2.3, a.z + sin(g) * r), i % 2 ? "nota" : "nota2", i % 3 ? c : "#ffffff", v(sorte(0.3), -0.8, sorte(0.3)), 1.5, 0.22); });
    },
    // ================================================================ Ladino
    // um punhado de ferro jogado rente ao chão
    estrepes: ({ me, a, c, dur }) => {
      const d = alto(a, 0.3).sub(alto(me, 0.8));
      for (let i = 0; i < 10; i++) fx.em(0.12 + i * 0.008, () => V.spark({ pos: alto(me, 0.8), vel: d.clone().multiplyScalar(3).add(v(sorte(2), 1.4, sorte(2))), color: "#ffffff", color2: c, life: 0.3, size: 3.4, drag: 0.4, grav: 6 } as never));
      for (let i = 0; i < 16; i++) { const g = i * 2.4, r = Math.sqrt((i + 0.5) / 16) * 2.45; objeto("abrolho", "cai", v(a.x + cos(g) * r, 0, a.z + sin(g) * r), c, 0.14 + rnd() * 0.12, { s: 0.8 + rnd() * 0.5, dur: dur + 0.2, rot: g }); }
      fx.em(0.34, () => (V.ring(a, 2.8, 0.34, c, 0.2), fx.glifo(a, "@estrepes", c, 2.3, 0.9, { op: 0.6 })));
      for (let t = 0.8; t < dur; t += 0.3) fx.em(t, () => { const u = rnd() * 6.28, r = rnd() * 2.3; V.spark({ pos: v(a.x + cos(u) * r, 0.18, a.z + sin(u) * r), vel: v(0, 0.2, 0), color: "#ffffff", color2: c, life: 0.3, size: 5, drag: 1 }); });
    },
    "bomba-veneno": ({ me, a, c }) => {
      const t = 0.26 + longe(a, me) * 0.045;
      fx.em(t, () => {
        V.ring(a, 2.9, 0.4, c, 0.46), V.light(alto(a, 0.8), c, 6, 0.5, 10), treme(0.34), fx.glifo(a, "@bomba-veneno", c, 2.4, 1.3, { gira: 0.3, op: 0.8 }), fx.lascas(alto(a, 0.5), ["#c8f0d8", "#8ae04a", "#4a7a2a"], 18, 4.4, { size: 3.4, grav: 8 });
        fx.nevoa(alto(a, 0.3), "#c8f08a", "#3a7a1a", 30, 1.8, 13, { r: 1.9, life: 1.5 }), roda(9, 1.1, (x, z) => fx.jorro(alto(a, 0.2).add(v(x, 0, z)), c, 4, 3.2, v(x * 0.5, 1, z * 0.5), { grav: 8, size: 4.4 }));
      });
      for (let i = 0; i < 16; i++) fx.em(t + 0.2 + i * 0.07, () => { const g = rnd() * 6.28, r = rnd() * 2.3; V.spark({ pos: v(a.x + cos(g) * r, 0.08, a.z + sin(g) * r), vel: v(0, 0.9, 0), color: "#e8ffb0", color2: c, life: 0.6, size: 5, drag: 1 }); });
    },
    // some daqui, corta ali, corta lá: cada parada deixa a silhueta de um corte
    "passo-sombras": ({ q, me, c }) => {
      const p = q.length > 2 ? q.slice(1, -1) : q;
      fx.em(0.02, () => fx.fumaca(alto(me, 0.8), "#3a3050", 14, 1.4, 9, { cor2: "#14101c", life: 0.6 }));
      p.forEach((o, i) => fx.em(0.1 + i * 0.1, () => { const g = i * 2.1 + 0.5; fx.fumaca(alto(o, 0.8), "#4a3c68", 9, 1.3, 8, { cor2: "#181220", life: 0.5 }), fx.lua(o, g, c, { r: 1.5, de: -85, ate: 85, tilt: i % 2 ? 36 : -36, y: 1, larg: 0.5, dur: 0.24 }), fx.lua(o, g, "#ffffff", { r: 1.3, de: -80, ate: 80, tilt: i % 2 ? 36 : -36, y: 1, larg: 0.18, dur: 0.2 }), acerta(o, c, 1); }));
      fx.em(0.16 + p.length * 0.1, () => fx.glifo(p[p.length - 1], "@passo-sombras", c, 1.3, 0.7, { gira: 1.4 }));
    },
  };
}

type F = Mesa["fx"]; type Vf = Mesa["V"];
// cada pancada é maior que a outra, e levanta mais chão
function abalo(k: number, p: V3, c: string, fx: F, V: Vf, treme: Mesa["treme"]) {
  const R = k + 0.45;
  V.ring(p, R + 0.4, 0.3 + k * 0.06, c, 0.5), V.ring(p, R * 0.7, 0.3, "#ffe8c8", 0.34), V.light(alto(p, 0.6), c, 4 + k * 2, 0.3, 7 + k * 2), V.dustBurst(p, 10 + k * 9, 3 + k), treme(0.3 + k * 0.2), fx.glifo(p, "@tres-abalos", c, R, 0.6, { yaw: k * 0.7, op: 0.7 });
  roda(6 + k * 4, R * 0.8, (x, z) => (fx.lascas(alto(p, 0.08).add(v(x, 0, z)), PEDRA, 2, 3 + k, { size: 3 + k * 0.6, grav: 9 }), fx.jorro(alto(p, 0.1).add(v(x, 0, z)), c, 1, 2 + k, CIMA)), k);
}
// cada volta do que continua. `p` é o lugar do efeito, `b` o alvo quando há um só
export function pulsoLeva3(id: string, p: V3, b: V3 | null, me: V3, yaw: number, c: string, n: number, { fx, V, treme }: Mesa) {
  if (id === "tres-abalos") abalo(Math.max(2, Math.min(3, n || 2)), p, c, fx, V, treme);
  else if (id === "furacao") {
    const g = rnd() * 360; for (const k of [0, 180]) fx.lua(me, ((g + k) * PI) / 180, k ? "#ffe0c8" : c, { r: 2.5, de: -100, ate: 100, y: 0.8 + rnd() * 0.3, larg: 0.5, dur: 0.34, follow: me });
    V.ring(p, 2.7, 0.3, c, 0.16), roda(7, 2.4, (x, z) => V.puff({ pos: v(p.x + x, 0.2, p.z + z), vel: v(-z * 1.6 - x * 0.7, 0.7, x * 1.6 - z * 0.7), color: "#d8c4a8", color2: "#8a7458", life: 0.5, size: 9, drag: 1.2, fumo: true }), g);
  } else if (id === "martelo-orbital") V.ring(p, 2.7, 0.4, c, 0.18), V.light(alto(p, 1), c, 2.6, 0.3, 7);
  else if (id === "barragem") {
    const f = v(sin(yaw), 0, cos(yaw)), s = alto(me, 1.25).addScaledVector(f, 0.5);
    for (let i = 0; i < 6; i++) fx.em(i * 0.05, () => { const g = yaw + sorte(0.6), d = v(sin(g), -0.03, cos(g)); fx.lanca(s, d, i % 2 ? "#ffffff" : c, 4.6, 0.09, 0.2), fx.em(0.12, () => V.spark({ pos: s.clone().addScaledVector(d, 3.6 + rnd()), vel: d.clone().multiplyScalar(5), color: "#ffffff", color2: c, life: 0.2, size: 4, drag: 1 })); });
    V.light(s, c, 2, 0.12, 5);
  } else if (id === "falcao" && b) { const o = alto(b, 1); fx.em(0.26, () => (V.impact(o, false, c), fx.lua(b, rnd() * 6, c, { r: 0.9, de: -60, ate: 60, tilt: 62, y: 1, larg: 0.3, dur: 0.2 }), fx.lascas(o, ["#f0e0c0", "#a07848"], 4, 2, { size: 3, grav: 3, life: 0.7 }))); }
  else if (id === "dreno-arcano") fx.sobe(me, c, 14, 0.6, 2.2), V.ring(alto(me, 0), 1.1, 0.4, c, 0.24);
  else if (id === "sino-vigilia") { for (let i = 0; i < 3; i++) fx.em(i * 0.09, () => V.ring(p, 1.3 + i * 1.1, 0.5, i % 2 ? "#ffffff" : c, 0.16, 0.5)); V.light(alto(p, 1.2), c, 3.4, 0.5, 9), fx.sobe(p, "#c8ffb8", 14, 3, 1.5, { life: 1 }); }
  else if (id === "verso-praga" && b) { const o = alto(p, 1), d = alto(b, 1).sub(o); for (let i = 0; i < 8; i++) fx.em(i * 0.02, () => fx.voa(o.clone().addScaledVector(d, i / 8), i % 2 ? "nota" : "nota3", "#b88aff", v(sorte(0.5), 0.5, sorte(0.5)), 0.5, 0.18)); }
  else return false;
  return true;
}
// o que fica no corpo enquanto dura
export function auraLeva3(id: string, me: V3, dt: number, _n: number, { V }: Mesa) {
  const ch = (k: number) => rnd() < dt * k, a = rnd() * 6.28;
  if (id === "furacao" && ch(30)) { const r = 1.2 + rnd() * 1.2; V.puff({ pos: v(me.x + cos(a) * r, rnd() * 1.4, me.z + sin(a) * r), vel: v(-sin(a) * 5, 0.7, cos(a) * 5), color: "#ffe0c8", color2: "#c05a3a", life: 0.34, size: 6, drag: 0.6 }); }
  if (id === "tres-elementos" && ch(18)) V.spark({ pos: v(me.x + cos(a) * 0.5, 0.5 + rnd() * 1.1, me.z + sin(a) * 0.5), vel: v(-sin(a), 0.6, cos(a)), color: "#ffffff", color2: ["#ff7a2a", "#9fe0ff", "#ffe86a"][Math.floor(rnd() * 3)], life: 0.5, size: 4.4, drag: 1 });
  if (id === "cicatrizes" && ch(6)) V.spark({ pos: v(me.x + cos(a) * 0.35, 0.5 + rnd(), me.z + sin(a) * 0.35), vel: v(0, 0.5, 0), color: "#ffc0a0", color2: "#e0402a", life: 0.5, size: 3.6, drag: 1 });
  if ((id === "pes-leves" || id === "vulto") && ch(14)) V.puff({ pos: v(me.x + cos(a) * 0.25, 0.1, me.z + sin(a) * 0.25), vel: v(sorte(0.5), 0.5, sorte(0.5)), color: id === "vulto" ? "#8a80b0" : "#d8f0c0", color2: id === "vulto" ? "#2a2440" : "#6a9a4a", life: 0.45, size: 3.6, drag: 1.2 });
}
