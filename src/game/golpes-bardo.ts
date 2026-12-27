import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades do Bardo: som desenhado. Notas que saem do instrumento, ondas que abrem no ar, a pauta que
// se enrola em volta dele. Cada canção tem a sua cor e o seu desenho no chão, e continua soltando notas enquanto toca.
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y);
const SOLTAS = ["nota", "nota2", "nota3"], solta = () => SOLTAS[(rnd() * 3) | 0];

export function cenasBardo({ fx, V, ponta, racha, acerta, treme }: Mesa): Record<string, (c: Cena) => void> {
  // n notas saindo do instrumento e subindo
  const notas = (n: number, cor: string, t = 0, passo = 0.06, abre = 1) => { for (let i = 0; i < n; i++) fx.em(t + i * passo, () => fx.voa(ponta(), solta(), cor, v(sorte(1.1) * abre, 1.1 + rnd() * 0.7, sorte(0.8) * abre), 0.9, 0.3 + rnd() * 0.1)); };
  // pauta: cinco fios de luz em espiral, com notas presas neles
  const pauta = (me: V3, cor: string, t = 0, dur = 0.8, voltas = 1.4, r = 0.85) => {
    for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) fx.em(t + (i / 26) * dur, () => { const u = i / 26, a = u * voltas * 2 * PI; V.spark({ pos: v(me.x + cos(a) * r, 0.5 + u * 0.75 + k * 0.07, me.z + sin(a) * r), vel: v(0, 0.12, 0), color: "#ffffff", color2: cor, life: 0.55, size: 2.2, drag: 1 }); });
    for (let i = 0; i < 5; i++) fx.em(t + ((i + 0.5) / 5) * dur, () => { const a = ((i + 0.5) / 5) * voltas * 2 * PI; fx.voa(v(me.x + cos(a) * r, 0.75 + (i / 5) * 0.75, me.z + sin(a) * r), solta(), cor, v(cos(a) * 0.3, 0.35, sin(a) * 0.3), 0.8, 0.32); });
  };
  const batida = (p: V3, cor: string, r = 1.6) => (V.ring(p, r, 0.38, cor, 0.12), V.light(alto(p, 1), cor, 2.2, 0.22, 6));
  return {
    nota: ({ me, a, f, c }) => {
      fx.em(0.16, () => { const p = ponta(), d = alto(a, 0.95).sub(p), t = 0.08 + 0.045 * a.distanceTo(me); fx.lanca(p, d, c, d.length(), 0.2, 0.26), fx.voa(p, "nota", c, d.clone().divideScalar(t), t, 0.6, { reto: true }), fx.jorro(p, c, 8, 2.6, f), V.light(p, c, 2.4, 0.25, 5); });
      fx.em(0.24 + 0.045 * a.distanceTo(me), () => (acerta(a, c, 0.95), V.ring(a, 0.9, 0.3, c, 0.7), fx.voa(alto(a, 1.2), "nota2", c, v(0.5, 1.2, 0), 0.7, 0.4)));
    },
    acorde: ({ p, yaw, q, c }) => {
      fx.em(0.18, () => { fx.onda(p, yaw, c, 3.6, 62, 0.95, 4), V.light(alto(p, 1), c, 4, 0.35, 8), treme(0.3), notas(6, c, 0, 0.02, 1.6); });
      q.forEach((t, i) => fx.em(0.24 + i * 0.03, () => (fx.jorro(alto(t, 0.6), c, 5, 3), V.ring(t, 0.55, 0.3, i % 2 ? "#ffffff" : c, 0.1))));
    },
    desafino: ({ a, c }) => {
      // a onda sai torta, em zigue-zague, e estoura em cima da cabeça
      const t0 = 0.17, n = 16;
      for (let i = 0; i < n; i++) fx.em(t0 + (i / n) * 0.2, () => { const p = ponta().lerp(alto(a, 1.2), i / n); p.y += i % 2 ? 0.22 : -0.22; fx.jorro(p, c, 3, 1.4); });
      fx.em(0.2, () => fx.voa(ponta(), "torta", c, alto(a, 1.3).sub(ponta()).multiplyScalar(4.5), 0.22, 0.6, { reto: true }));
      fx.em(0.4, () => { acerta(a, c, 1.2), treme(0.25), V.ring(alto(a, 0), 0.9, 0.3, c, 1.3), fx.roda(a, "torta", c, 3, 1.4, 0.55, 1.75, 0.34); });
    },
    refrao: ({ me, p, c }) => {
      pauta(me, c, 0.12, 0.9, 1.6, 0.75);
      fx.em(0.5, () => fx.glifo(p, "clave", c, 1.15, 1.3, { gira: 0.25, follow: me }));
      for (const t of [0.15, 0.53, 0.91]) fx.em(t, () => (batida(p, c, 1.3), fx.sobe(me, c, 8, 0.6, 1.6)));
      fx.em(0.95, () => fx.brasao(me, "coracao", c, 0.9, 0.34));
    },
    "passo-danca": ({ me, c }) => {
      const de = me.clone();
      V.dustBurst(alto(de, 0), 10, 2.2);
      for (let i = 0; i < 30; i++) fx.em(i * 0.011, () => { const a = i * 0.72; V.spark({ pos: v(me.x + cos(a) * 0.6, 0.3 + (i / 30) * 1.2, me.z + sin(a) * 0.6), vel: v(-sin(a) * 1.6, 0.3, cos(a) * 1.6), color: "#ffffff", color2: c, life: 0.5, size: 4, drag: 1.6 }); });
      fx.em(0.05, () => (V.ring(alto(de, 0), 1.5, 0.4, c, 0.1), notas(4, c, 0, 0.07)));
    },
    bis: ({ me, p, c }) => {
      fx.em(0.2, () => (fx.brasao(me, "bis", c, 1.0, 0.56), V.light(alto(p, 1.6), c, 4, 0.5, 8)));
      for (const t of [0.2, 0.32, 0.44]) fx.em(t, () => (V.ring(p, 1.9, 0.35, c, 0.15), fx.sobe(me, c, 10, 0.8, 2.6)));
    },
    pausa: ({ me, p, c }) => {
      fx.em(0.09, () => (V.ring(p, 2.4, 0.5, "#ffffff", 0.9, 0.5), V.bubble(me, c, 1)));
      fx.em(0.3, () => (fx.brasao(me, "silencio", c, 1.1, 0.5), fx.glifo(p, "silencio", c, 1.1, 1.2, { follow: me })));
    },
    rufo: ({ p, me, q, c }) => {
      [0.2, 0.36, 0.52].forEach((t, i) => fx.em(t, () => {
        V.ring(p, 2.2 - i * 0.25, 0.32, i ? c : "#ffffff", 0.14), V.ring(p, 1.5, 0.4, c, 0.1, 0.92), V.dustBurst(p, 10 - i * 2, 2.6), treme(0.26 - i * 0.06);
        if (!i) fx.glifo(p, "tambor", c, 1.5, 0.8), V.light(alto(me, 0.8), c, 3.6, 0.3, 7), q.forEach((s) => fx.jorro(alto(s, 0.35), "#c8a070", 3, 2.4));
      }));
    },
    avancar: ({ me, p, f, c }) => {
      notas(5, c, 0.2, 0.06);
      fx.em(0.54, () => {
        V.pillar(p, c, 0.8, 0.5, 0.5), V.light(alto(p, 1.8), c, 3, 0.5, 9), treme(0.34), fx.glifo(p, "clave", c, 1.6, 1.1, { gira: 0.8, follow: me }), fx.brasao(me, "avante", c, 1.1, 0.6);
        for (const s of [-0.5, 0, 0.5]) fx.lanca(alto(me, 1.1), f.clone().applyAxisAngle(v(0, 1, 0), s), s ? c : "#ffffff", 3, 0.4, 0.4);
        V.ring(p, 3, 0.5, c, 0.2), fx.sobe(me, c, 30, 0.8, 3);
      });
    },
    satira: ({ me, a, f, c }) => {
      const t = 0.24 + 0.045 * a.distanceTo(me);
      fx.em(0.16, () => fx.jorro(ponta(), c, 8, 2.4, f));
      fx.em(t, () => { acerta(a, c, 1), fx.brasao(alto(a, -0.1), "mascara", c, 1.2, 0.52), fx.roda(a, "nota", c, 3, 1.6, 0.6, 1.1, 0.36); });
      for (let i = 1; i < 6; i++) fx.em(t + i, () => fx.voa(alto(a, 1.3), solta(), c, v(sorte(0.8), 0.9, 0), 0.8, 0.32));
    },
    solo: ({ me, a, c, f }) => {
      [0.16, 0.36, 0.56, 0.76].forEach((t, i) => {
        fx.em(t, () => { const p = ponta(), d = alto(a, 0.8 + i * 0.18).sub(p), s = 0.09 + 0.045 * a.distanceTo(me); fx.voa(p, SOLTAS[i % 3], i % 2 ? "#ffffff" : c, d.divideScalar(s), s, 0.54, { reto: true }), fx.jorro(p, c, 6, 2.6, f), V.light(p, c, 2.6, 0.2, 5); });
        fx.em(t + 0.09 + 0.045 * a.distanceTo(me), () => (acerta(a, c, 0.7 + i * 0.18, i === 3), V.ring(a, 0.7 + i * 0.2, 0.3, i % 2 ? "#ffffff" : c, 0.4 + i * 0.25)));
      });
      fx.em(0.94, () => (notas(5, c, 0, 0.04, 1.4), V.light(alto(me, 1.4), c, 3, 0.4, 7)));
    },
    // o chão gira primeiro; o estouro está em `estouraBardo`
    ciranda: ({ a, me, c }) => {
      fx.glifo(a, "roda", c, 1.7, 0.9, { gira: 3.4 });
      for (let i = 0; i < 30; i++) fx.em(0.05 + i * 0.015, () => { const k = i * 0.62; V.spark({ pos: v(a.x + cos(k) * 1.45, 0.15 + i * 0.012, a.z + sin(k) * 1.45), vel: v(-sin(k) * 3, 0.4, cos(k) * 3), color: "#ffffff", color2: c, life: 0.5, size: 4.2, drag: 1.2 }); });
      fx.em(0.1, () => notas(4, c, 0, 0.09)), void me;
    },
    // ---- canções: a abertura de cada uma
    marcha: ({ me, p, c }) => {
      for (let i = 0; i < 4; i++) fx.em(0.2 + i * 0.28, () => (batida(p, c, 1.2 + i * 0.3), V.dustBurst(p, 5, 1.6), notas(2, c, 0, 0.05)));
      fx.em(1.04, () => (fx.glifo(p, "clave", c, 1.4, 1.2, { gira: 0.4, follow: me }), fx.sobe(me, c, 24, 0.7, 2.2)));
    },
    "hino-lamina": ({ me, p, yaw, c }) => {
      [0.24, 0.56, 0.88].forEach((t, i) => fx.em(t, () => (fx.lua(me, yaw, i === 2 ? "#ffffff" : c, { r: 1.5 + i * 0.2, de: i % 2 ? 80 : -80, ate: i % 2 ? -80 : 80, tilt: i % 2 ? -28 : 28, y: 1, larg: 0.34, dur: 0.34 }), batida(p, c, 1.4 + i * 0.3), notas(2, c, 0, 0.05))));
      fx.em(0.9, () => (fx.roda(me, "espada", c, 4, 1.5, 0.95, 1, 0.55), V.light(alto(p, 1.4), c, 5, 0.6, 9)));
    },
    "hino-tempestade": ({ me, p, c }) => {
      pauta(me, c, 0.2, 0.75, 2.6, 0.9);
      fx.em(1.05, () => {
        racha(p, 0.8, c), treme(0.4), V.light(alto(p, 2), c, 3, 0.4, 10), V.ring(p, 3, 0.5, "#ffffff", 0.2), fx.glifo(p, "clave", c, 1.6, 1.1, { gira: 2, follow: me });
        for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.4, q = v(p.x + cos(a) * 1.2, 0, p.z + sin(a) * 1.2); V.zap([v(q.x + sorte(0.5), 3.8, q.z), v(q.x + sorte(0.5), 1.8, q.z), alto(q, 0.05)], c); }
      });
    },
    "cantiga-eco": ({ me, p, c }) => {
      const onda = (t: number, k: number) => fx.em(t, () => { for (let i = 0; i < 3; i++) fx.em(i * 0.1, () => V.ring(p, 1.4 + i * 0.7, 0.5, i ? c : "#ffffff", 0.9 * k + 0.1, 0.6)); });
      onda(0.2, 1), onda(0.62, 0.6), onda(1.04, 1);
      notas(3, c, 0.2), notas(2, "#ffffff", 0.66), fx.em(1.04, () => (fx.glifo(p, "clave", c, 1.35, 1.2, { gira: -0.6, follow: me }), notas(4, c)));
    },
  };
}
// a roda pega quem está dentro
export function estouraBardo(id: string, p: V3, c: string, { fx, V, acerta, treme }: Mesa): boolean {
  if (id !== "ciranda") return false;
  acerta(p, c, 0.8), V.ring(p, 2.4, 0.45, "#ffffff", 0.15), V.light(alto(p, 1), c, 4.5, 0.4, 8), fx.sobe(p, c, 26, 1.4, 2.4), treme(0.24);
  fx.glifo(p, "roda", c, 1.75, 2.4, { gira: 1.6 }), fx.roda(p, "nota2", c, 4, 2.4, 1.25, 0.8, 0.42);
  return true;
}
// a canção no ar: notas saem de quem toca, e o chão pulsa no compasso
let compasso = 0;
export function auraBardo(id: string, me: V3, dt: number, eco: boolean, luta: boolean, c: string, { fx, V, ponta }: Mesa) {
  if (rnd() < dt * (luta ? (eco ? 2.2 : 1.7) : 0.6)) fx.voa(luta ? ponta() : v(me.x + sorte(0.5), 1.5, me.z), solta(), c, v(sorte(0.9), 0.75 + rnd() * 0.4, sorte(0.6)), 1.1, 0.28 + rnd() * 0.08, { op: eco ? 0.5 : 1 });
  if (eco || !luta) return;
  if ((compasso += dt) > 1.12) (compasso = 0), V.ring(alto(me, 0), 1.25, 0.7, c, 0.06, 0.9);
  if (id === "hino-tempestade" && rnd() < dt * 2.4) { const a = rnd() * 6.28; fx.lanca(v(me.x + cos(a) * 0.6, 1.5, me.z + sin(a) * 0.6), v(-sin(a), -1.2, cos(a)), c, 0.8, 0.12, 0.16); }
  if (id === "hino-lamina" && rnd() < dt * 1.6) { const a = rnd() * 6.28; fx.lanca(v(me.x + cos(a) * 0.6, 0.3 + rnd() * 0.5, me.z + sin(a) * 0.6), v(0, 1, 0), c, 0.7, 0.16, 0.3); }
}
// o golpe que voltou
export function ecoa(p: V3, { fx, V }: Mesa) {
  const c = "#7ad0ff";
  V.ring(alto(p, 0), 1.1, 0.3, c, 0.9, 0.6), fx.voa(alto(p, 1.3), solta(), c, v(sorte(0.8), 1, 0), 0.7, 0.42);
}
