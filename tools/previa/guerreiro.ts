import { THREE, G, H, I, S, V, P, v, sin, cos, PI, rnd, max, min, atan2, hypot, toca, em, daqui, tw, sai, entra, mole, poe, em3, eu, olha, vira, derruba, levanta, puxa, some, bate, treme, gesto, hab, vai, rola, pisca, ataca, cam, apaga, nome, aviso, titulo, suprema, fimSuprema, clarao, risco, estouro, racha, solta, arma, clara, luz, asas, vulto, bichoDeLuz } from "./cena";
export * as M from "./cena";
export const dur = 11.6;
export function cena() {
  const C = "#ffae4a", fx = G.cena.fx;
  poe("goblin", [[3, 0], [4, -2], [4, 2], [6, -1]]); poe("ogro", [[7, 1]]); const [a, b, c, d, o] = I; S.cx = 3.2; S.rows = 7.8;
  em(0.1, () => titulo("Guerreiro", "Mestre de Armas", "#ffc27a"));
  em(0.7, () => vai(1.7, 0, 0.35, { corre: true })); em(1.0, () => { nome("Sequência de Golpes"), olha(a.x, a.z), hab("triplo", [a], 1.1); });
  em(1.18, () => bate(a, 1240, { cor: C })); em(1.42, () => bate(a, 1310, { cor: C })); em(1.72, () => { bate(a, 2980, { crit: true, cor: C }), risco(em3(a, 1), 0.3, 3.2, C), derruba(a, 1.2, 0.9); });
  em(2.15, () => { nome("Giro"), cam(7, 0.4, 3.8, 0), vai(3.4, 0, 1.0, { olha: false }), hab("giro", [b, c], 1.15); });
  for (let i = 0; i < 5; i++) em(2.3 + i * 0.19, () => { for (const q of [b, c]) bate(q, 980, { cor: C, treme: 0.18 }); i % 2 === 0 && bate(a, 860, { cor: C, treme: 0.1 }); fx.lua(eu(), i * 1.3, C, { r: 2.3, de: -170, ate: 170, tilt: 6, y: 0.9, larg: 0.9, dur: 0.3 }); });
  em(3.45, () => { nome("Salto Esmagador"), olha(5.4, 0), gesto("salto-cortante"), vai(5, 0, 0.55, { alt: 1.7, rastro: C }); });
  em(4.0, () => { estouro(eu(), 2.6, C), racha(eu(), 1.9, "#ff8a2a", 1.8), toca("chao*1.3 desaba*.5"), treme(0.75); for (const q of [a, b, c, d]) bate(q, 3650, { crit: true, cor: C }), derruba(q, 1.7, 1.5); });
  em(4.5, () => [a, b].forEach((q) => some(q, C))); em(4.75, () => ataca(o, 0.5)); em(5.0, () => { olha(o.x, o.z), rola(4.4, 1.6, C); }); em(5.15, () => { toca("ar-pesado*1.1"), G.vfx.dustBurst(P(5.3, 0.4), 12, 3), treme(0.3); });
  em(5.75, () => { nome("Avanço Cortante"), olha(9, 0.4), gesto("investida"), toca("sopro*.9^1.3 passo-corre*1.4"), vai(9.4, 0.5, 0.2, { rastro: C, ease: sai }), cam(7.2, 0.3, 6.2, 0.2); });
  em(6.05, () => (S.ritmo = 0.4)); em(6.2, () => { S.ritmo = 1; for (let i = 0; i < 4; i++) daqui(i * 0.06, () => { risco(P(5.6 + i * 0.9, 0.9 - i * 0.12, 0.9), 0.5 - i * 0.35, 3.6, i % 2 ? "#ffffff" : C, 0.35), bate(o, 2450, { cor: C, crit: i === 3 }); }); daqui(0.25, () => derruba(o, 0.8, 0.7, PI)); });
  em(6.9, () => { levanta(o), levanta(c), levanta(d), poe("goblin", [[6, 2], [8, -1]]); for (const q of I) vira(q), q.vis && fx.fumaca(em3(q, 0.4), "#6a5a48", 5, 1); });
  em(7.05, () => { pos(2.6, 0), cam(8.4, 0.4, 5.2, -0.4), olha(6, 0), gesto("golpe-armado", 0.55), suprema("ESPADA COLOSSAL", "#ffc27a"); }); function pos(x: number, z: number) { vai(x, z, 0.28, { rastro: C, ease: sai }); }
  em(7.5, () => { const m = arma("#ff9a3a", 1, 0.55), K = 7.2, L = 1.15 * K; m.scale.setScalar(K); m.rotation.set(PI / 2, 0, 0.5); G.scene.add(m); const al = P(6, 0.2), y1 = L + 4.2, y2 = L - 1.5; m.position.copy(al).setY(y1); G.vfx.zone(al, 3.4, C, 1.5), toca("magia-grave*.8 lamina-canta*.9^.55");
    tw(0.95, (k) => { m.position.y = y1 + 3 * (1 - sai(k)); fx.junta(() => al.clone().setY(3.5), C, 0.2, 2, 2.6, 7); }); daqui(1.0, () => tw(0.13, (k) => (m.position.y = y1 + (y2 - y1) * entra(k))));
    daqui(1.13, () => { clarao(0.3, "#fff2d8"), toca("explosao*1.1 desaba*1.1 pancada-forte*1.3^.7 tremor*.8"), estouro(al, 5.6, C), racha(al, 4.6, "#ff7a1e", 3), treme(1.25), (S.ritmo = 0.35), daqui(0.22, () => (S.ritmo = 1)); for (const q of I) bate(q, 18400, { crit: true, cor: C, mudo: true }), derruba(q, 2.3, 2.1, atan2(q.x - 6, q.z - 0.2)); });
    daqui(2.3, () => { tw(0.5, (k) => m.scale.setScalar(K * (1 - k * 0.15)), () => m.removeFromParent()); (m.material as any).transparent = true; tw(0.5, (k) => ((m.material as any).opacity = 1 - k)); fx.sobe(al, C, 50, 1.4, 5); }); });
  em(9.7, () => { fimSuprema(); for (const q of I) some(q, C); cam(7.4, 0.6, 4, 0), gesto("repouso"); });
}
