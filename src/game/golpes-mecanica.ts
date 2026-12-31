import { MECANICAS, REACAO, type Aviso } from "../sim/data/mecanicas";
import type { ClassId } from "../sim/types";
import type { Mesa } from "./golpes-suporte";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê quando a mecânica da classe age. Cada uma com a sua forma: nenhuma repete desenho de habilidade.
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y);
// na frente do corpo: os bichos ficam deitados pra câmera, e o que nasce dentro deles some
const frente = (p: V3, y: number) => v(p.x, y, p.z + 0.62);
const LARANJA = MECANICAS.guerreiro.cor, OURO = MECANICAS.paladino.cor, LIMA = MECANICAS.cacador.cor, LUZ = MECANICAS.clerigo.cor;

// encheu: um sinal curto em quem luta, pra saber sem olhar pra barra
export function encheu(cls: ClassId, me: V3, { fx, V, ponta }: Mesa) {
  if (cls === "guerreiro") {
    // a lâmina pega fogo do cabo à ponta
    for (let i = 0; i < 16; i++) fx.em(i * 0.018, () => { const p = ponta().lerp(alto(me, 1), 1 - i / 16); V.spark({ pos: p, vel: v(sorte(0.4), 1.1 + rnd(), sorte(0.4)), color: "#ffe9c0", color2: LARANJA, life: 0.5, size: 5, drag: 1.2 }); });
    fx.em(0.28, () => (V.ring(me, 1, 0.3, LARANJA, 0.9), V.light(alto(me, 1.2), LARANJA, 2.4, 0.35, 5)));
  } else if (cls === "cacador") {
    // a mira se fecha em volta dela
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + PI / 4; fx.lanca(v(me.x + cos(a) * 1.3, 1.1, me.z + sin(a) * 1.3), v(-cos(a), 0, -sin(a)), LIMA, 0.8, 0.12, 0.28); }
    V.ring(me, 0.5, 0.3, LIMA, 1.4, 1.1);
  }
}
export function mecanica(id: Aviso, me: V3, alvo: V3, vizinhos: V3[], { fx, V, treme }: Mesa, cor = LARANJA) {
  if (id === "postura") {
    // ele muda o peso do corpo: um anel firma no chão, e a cor da postura sobe dos pés à arma
    V.ring(me, 1.25, 0.4, cor, 0.5), V.ring(me, 0.7, 0.28, "#ffffff", 0.3), V.light(alto(me, 1), cor, 3, 0.4, 5);
    for (let i = 0; i < 26; i++) fx.em(i * 0.012, () => { const a = (i / 26) * 4 * PI, r = 0.62 - (i / 26) * 0.24; V.spark({ pos: v(me.x + cos(a) * r, 0.1 + (i / 26) * 1.7, me.z + sin(a) * r), vel: v(0, 0.5, 0), color: "#ffffff", color2: cor, life: 0.5, size: 4.4, drag: 1 }); });
  } else if (id === "impeto") {
    // onda rasteira: doze línguas de brasa correm pelo chão
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.13, d = v(cos(a), 0, sin(a)); fx.em(0.24 + (i % 3) * 0.02, () => { fx.lanca(alto(me, 0.22).addScaledVector(d, 0.6), d, i % 2 ? "#ffe0a0" : LARANJA, 1.7, 0.3, 0.3); V.puff({ pos: alto(me, 0.15).addScaledVector(d, 1.2), vel: d.clone().multiplyScalar(3).setY(0.6), color: "#ffcf8a", color2: "#d86a2a", life: 0.45, size: 6, drag: 2 }); }); }
    fx.em(0.24, () => (V.ring(me, 2.8, 0.36, LARANJA, 0.4), V.light(alto(me, 0.8), LARANJA, 4, 0.35, 7), treme(0.34)));
  } else if (id === "juramento") {
    // uma cruz de luz se abre no alvo, e três fagulhas voltam pro Paladino
    fx.lanca(frente(alvo, 2.5), v(0, -1, 0.04), OURO, 2.3, 0.42, 0.42), fx.lanca(frente(alvo, 1.75).setX(alvo.x - 0.8), v(1, 0, 0.02), "#fff6d8", 1.6, 0.36, 0.42), fx.jorro(frente(alvo, 1.7), OURO, 8, 2.6), V.light(alto(alvo, 1.2), OURO, 2.6, 0.28, 5);
    // e a luz estoura pra quem está colado
    V.ring(alvo, 1.9, 0.34, OURO, 0.35), fx.jorro(alto(alvo, 0.5), "#fff6d8", 16, 4.2);
    for (let i = 0; i < 9; i++) fx.em(0.12 + i * 0.025, () => { const k = i / 9; V.spark({ pos: frente(alvo, 1.5).lerp(frente(me, 1.3), k).add(v(sorte(0.14), sin(k * PI) * 0.35, sorte(0.14))), vel: v(0, 0.2, 0), color: "#ffffff", color2: OURO, life: 0.35, size: 3.6, drag: 1 }); });
  } else if (id === "mira") {
    // quatro riscos se fecham no alvo e abrem um furo de luz
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI; fx.em(0.02 * i, () => fx.lanca(v(alvo.x + cos(a) * 1.4, 1.35 + sin(a) * 1.25, alvo.z + 0.62), v(-cos(a), -sin(a), 0), i % 2 ? "#ffffff" : LIMA, 1.1, 0.2, 0.3)); }
    fx.em(0.26, () => (V.ring(alvo, 1.1, 0.26, LIMA, 0.2), fx.jorro(frente(alvo, 1.3), LIMA, 12, 4, undefined, { size: 3 }), V.light(alto(alvo, 1), LIMA, 2.6, 0.25, 5)));
  } else if (id === "graca") {
    // pétalas de luz se abrem em volta de quem foi curado: é o fogo que pega nos inimigos
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, d = v(cos(a) * 0.72, 0.7, sin(a) * 0.72); fx.em(i * 0.012, () => fx.lanca(alto(alvo, 0.5).addScaledVector(v(cos(a), 0, sin(a)), 0.35), d, i % 2 ? "#ffffff" : LUZ, 1.35, 0.34, 0.42)); }
    V.ring(alvo, 1.7, 0.45, LUZ, 0.3), V.light(alto(alvo, 1.3), LUZ, 3.4, 0.5, 7), fx.sobe(alvo, LUZ, 16, 0.9, 1.6);
  } else if (id === "bencao") {
    // cinco chamas saem do Clérigo, dão a volta e entram no alvo
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) fx.em(i * 0.03 + j * 0.018, () => { const k = j / 8, a = (i / 5) * 2 * PI, r = (1 - k) * 0.7, p = frente(me, 1.5).lerp(frente(alvo, 1.4), k); V.spark({ pos: p.add(v(cos(a) * r, sin(k * PI) * 0.5 + sin(a) * r * 0.5, 0)), vel: v(0, 0.35, 0), color: "#fffbe8", color2: "#ffc85a", life: 0.34, size: 5.6 - k * 1.6, drag: 1 }); });
    fx.em(0.24, () => { V.ring(alvo, 1.2, 0.32, LUZ, 0.3), V.light(alto(alvo, 1.2), LUZ, 3, 0.32, 6); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + PI / 2; fx.lanca(frente(alvo, 1.4), v(cos(a), sin(a), 0.02), i % 2 ? "#ffffff" : LUZ, 1.15, 0.26, 0.3); } });
  } else reage(id, alvo, vizinhos, { fx, V, treme } as Mesa);
}
function reage(id: "vapor" | "estouro" | "conducao" | "ruptura", p: V3, vizinhos: V3[], { fx, V, treme }: Mesa) {
  const c = REACAO[id].cor;
  if (id === "vapor") {
    // a água vira nuvem de uma vez: branca, alta, e sobe
    fx.nevoa(frente(p, 0.7), "#ffffff", "#c8dcec", 30, 2.4, 15, { sobe: 1.5, r: 0.7, life: 0.95 }), V.ring(p, 1.7, 0.32, c, 0.3);
    for (let i = 0; i < 10; i++) V.spark({ pos: alto(p, 0.6), vel: v(sorte(3), 2 + rnd() * 2, sorte(3)), color: "#ffffff", color2: i % 2 ? "#ff9a4a" : "#9fe0ff", life: 0.45, size: 3.4, drag: 1.4 });
  } else if (id === "estouro") {
    // a brasa pega a faísca: um clarão só, seco, que joga lasca pra todo lado
    V.impact(alto(p, 0.95), true, c), fx.lascas(frente(p, 1.2), ["#fff0b0", "#ffc04a", "#ff7a2a"], 20, 5.4, { grav: 9, size: 4 }), V.light(alto(p, 1), c, 6, 0.3, 8), treme(0.4);
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28; fx.lanca(frente(p, 1.2), v(cos(a), 0.3 + rnd() * 0.5, sin(a)), i % 2 ? "#fff6d0" : c, 1.7, 0.24, 0.26); }
  } else if (id === "conducao") {
    // o raio corre pelo gelo de um corpo pro outro
    let de = p;
    vizinhos.forEach((q, i) => { const a = de.clone(); fx.em(0.06 + i * 0.1, () => (V.zap([frente(a, 1.2), frente(a.clone().lerp(q, 0.5), 1.7), frente(q, 1.2)], c, 0.34), fx.jorro(frente(q, 1.2), c, 8, 3.4))); de = q; });
    V.zap([frente(p, 2.6), frente(p, 1.3), frente(p, 0.1)], c, 0.3), fx.lascas(frente(p, 1.1), ["#ffffff", "#c8f0ff"], 12, 3.6, { size: 3.4 }), V.ring(p, 1.1, 0.3, c, 0.5), V.light(alto(p, 1), c, 3.6, 0.3, 6);
  } else {
    // a marca rasga: dois arcos cruzados se abrem, e o que sobra vira poeira de luz
    const q = frente(p, 0);
    for (const l of [-1, 1]) fx.lanca(v(q.x + l * 0.62, 2.35, q.z), v(-l * 0.62, -1, 0.03), l > 0 ? c : "#f4dcff", 2.1, 0.4, 0.36);
    fx.em(0.12, () => (V.ring(p, 1.3, 0.34, c, 0.7), fx.jorro(frente(p, 1.4), c, 20, 3.8, undefined, { size: 4 }), V.light(alto(p, 1), c, 3.4, 0.32, 6)));
  }
}
// Bárbaro: o sangue quente solta vapor dos ombros, mais quanto mais quente
export function fervendo(me: V3, k: number, dt: number, { V }: Mesa) {
  if (k > 0.35 && rnd() < dt * 26 * k) { const l = rnd() < 0.5 ? -1 : 1; V.spark({ pos: v(me.x + l * (0.16 + rnd() * 0.24), me.y + sorte(0.1), me.z), vel: v(l * 0.25 + sorte(0.2), 1 + k * 0.8, -0.2), color: k > 0.8 ? "#ffc890" : "#ff9a7a", color2: "#ff3a2a", life: 0.7, size: 1.8 + k * 1.6, drag: 0.8 }); }
}
