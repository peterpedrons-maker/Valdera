import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades que nasceram com o molde clássico (sim/data/classico.ts). O corpo dos lobos mora em lobos.ts.
const { sin, cos, PI, random: rnd, max } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y), CIMA = v(0, 1, 0), PELO = ["#dfe8f2", "#9fb0c4", "#5e6c80"];
const garra = (b: V3, c: string, { fx }: Mesa, k = 1) => { const a = rnd() * 6.28; for (const i of [-1, 0, 1]) fx.em(0.02 * (i + 1), () => fx.lua(v(b.x + cos(a + 1.57) * 0.16 * i, 0, b.z + sin(a + 1.57) * 0.16 * i), a, i ? c : "#ffffff", { r: 0.85 * k, de: -52, ate: 52, tilt: 70, y: 0.85, larg: 0.16, dur: 0.24 })); };

export function cenasClassico(M: Mesa): Record<string, (c: Cena) => void> {
  const { fx, V, ponta, mao, acerta, treme } = M;
  return {
    // o corte abre, e o veneno sai de dentro em fios que procuram quem está em volta
    praga: ({ me, a, yaw, c }) => {
      fx.em(0.17, () => (fx.lua(me, yaw, c, { r: 1.5, de: 95, ate: -75, tilt: -14, y: 0.8, larg: 0.38, dur: 0.24 }), acerta(a, c, 0.9)));
      fx.em(0.26, () => { V.ring(a, 3.2, 0.6, c, 0.3), fx.nevoa(alto(a, 0.4), "#c8f08a", "#3f6a1e", 16, 2.6, 11, { life: 0.9, r: 0.6 }), fx.glifo(a, "@praga", c, 1.5, 0.9, { gira: -1.4 }), V.light(alto(a, 0.8), c, 4, 0.5, 8);
        for (let i = 0; i < 9; i++) { const g = (i / 9) * 2 * PI + rnd() * 0.3; for (let k = 0; k < 7; k++) fx.em(k * 0.035, () => V.spark({ pos: v(a.x + cos(g + k * 0.09) * k * 0.45, 0.35 + sin(k * 0.9) * 0.3, a.z + sin(g + k * 0.09) * k * 0.45), vel: v(0, 0.3, 0), color: "#f0ffc0", color2: c, life: 0.5, size: 7 - k * 0.5, drag: 1 })); } });
    },
    // a corda já estava no fim: o tiro sai seco, e o ar fica riscado por onde ele passou
    mirado: ({ me, a, f, c }) => {
      const boca = () => alto(me, 1.22).addScaledVector(f, 0.75), d = me.distanceTo(a), fly = 0.24 + d * 0.045;
      fx.em(0.05, () => (V.ring(boca(), 0.9, 0.26, "#ffffff", 0.14, 1.2), fx.jorro(boca(), c, 12, 4, f)));
      fx.em(0.14, () => { const o = boca(), q = alto(a, 0.85).sub(o); fx.lanca(o, q, "#ffffff", d + 0.3, 0.2, 0.46), fx.lanca(o, q, c, d + 0.4, 0.7, 0.4); for (let i = 1; i < 5; i++) { const p = o.clone().addScaledVector(q, i / 5); fx.em(i * 0.02, () => fx.lascas(p, ["#ffffff", c], 2, 1, { size: 2.6, life: 0.6 })); } treme(0.22); });
      fx.em(fly, () => (acerta(a, c, 0.95), fx.jorro(alto(a, 0.95), "#ffffff", 16, 6.5, f), V.ring(a, 1.7, 0.36, c, 0.24), fx.glifo(a, "@mirado", c, 1.15, 0.7, { gira: 1 }), V.light(alto(a, 1), c, 6, 0.3, 9), treme(0.42)));
    },
    lobo: ({ me, p, c }) => {
      fx.em(0.2, () => { for (let i = 0; i < 3; i++) fx.em(i * 0.12, () => V.ring(alto(me, 1.3), 0.5 + i * 0.5, 0.36, c, 0.14, 0.3)); });
      fx.em(0.5, () => (V.dustBurst(v(p.x + 0.9, 0, p.z + 0.9), 16, 2.4), fx.brasao(me, "@lobo", c, 1.1, 0.8), V.ring(p, 1.7, 0.45, c, 0.16)));
    },
    // o uivo sai em ondas largas e baixas, que passam por baixo de todo mundo
    uivo: ({ me, p, c }) => {
      for (let i = 0; i < 4; i++) fx.em(0.16 + i * 0.13, () => V.ring(p, 2 + i * 1.3, 0.7, i % 2 ? "#ffffff" : c, 0.3, 0.3));
      fx.em(0.2, () => (fx.glifo(p, "@uivo", c, 1.9, 1.3, { gira: 0.4, op: 0.8 }), fx.sobe(me, c, 26, 0.8, 2.2), V.light(alto(me, 1.2), c, 4, 0.7, 9)));
    },
    bote: ({ me, a, c, vivo }) => {
      const t = 0.24 + me.distanceTo(a) * 0.045;
      fx.em(max(0, t - 0.16), () => V.dustBurst(vivo(), 6, 2));
      fx.em(t, () => { const b = vivo(); garra(b, c, M, 1.35), acerta(b, c, 0.9), V.dustBurst(b, 22, 4), V.ring(b, 1.9, 0.4, c, 0.3), fx.glifo(b, "@bote", c, 1.25, 0.9), fx.lascas(alto(b, 0.8), PELO, 10, 3.4, { size: 3, grav: 5, life: 0.9 }), treme(0.45); });
    },
    matilha: ({ me, p, c }) => {
      fx.em(0.18, () => (fx.glifo(p, "@matilha", c, 2.3, 1.5, { gira: -0.5, op: 0.9 }), fx.sobe(me, c, 20, 0.8, 2.2)));
      for (let i = 0; i < 3; i++) fx.em(0.24 + i * 0.12, () => { const g = 2.4 + i * 2.09; V.dustBurst(v(p.x + sin(g) * 1.5, 0, p.z + cos(g) * 1.5), 14, 3), V.ring(p, 1.8 + i * 0.8, 0.5, i % 2 ? "#ffffff" : c, 0.26); });
      fx.em(0.3, () => treme(0.3)); void mao, ponta;
    },
  };
}
export function pulsoClassico(id: string, b: V3 | null, c: string, M: Mesa) {
  if ((id !== "lobo" && id !== "matilha" && id !== "praga") || !b) return false;
  const { fx, V } = M;
  if (id === "praga") { fx.nevoa(alto(b, 0.5), "#c8f08a", "#3f6a1e", 8, 1, 9, { life: 0.8, r: 0.4 }), V.ring(b, 0.9, 0.4, c, 0.3), fx.jorro(alto(b, 0.8), c, 8, 2, CIMA); return true; }
  fx.em(0.26, () => { garra(b, c, M, id === "matilha" ? 1.15 : 0.9), fx.lascas(alto(b, 0.85), PELO, 3, 2, { size: 2.4, grav: 4, life: 0.6 }); if (id === "matilha") V.ring(b, 2.5, 0.35, c, 0.5), V.dustBurst(v(b.x + sorte(1), 0, b.z + sorte(1)), 7, 2.4); });
  return true;
}
export function auraClassico(id: string, me: V3, dt: number, { V }: Mesa) {
  const a = rnd() * 6.28;
  if (id === "uivo" && rnd() < dt * 16) V.spark({ pos: v(me.x + cos(a) * 0.5, 0.1 + rnd() * 0.4, me.z + sin(a) * 0.5), vel: v(-sin(a) * 0.8, 1.3, cos(a) * 0.8), color: "#ffffff", color2: "#a8c8f0", life: 0.6, size: 4.4, drag: 0.8 });
}
