import { THREE, G, H, I, S, V, P, v, sin, cos, PI, rnd, max, min, toca, em, daqui, tw, sai, entra, poe, em3, eu, olha, vira, derruba, levanta, some, bate, treme, gesto, hab, vai, rola, pisca, ataca, cam, apaga, nome, aviso, titulo, suprema, fimSuprema, clarao, risco, estouro, solta, arma, vulto } from "./cena";
export const dur = 12.2;
export function cena() {
  const C = "#a97bff", F = "#5a3a9a", fx = G.cena.fx;
  poe("saqueador", [[4, 0], [5, -2], [5, 2], [7, 0], [7, -2]]); const [a, b, c, d, e] = I; for (const q of I) q.yaw = -PI / 2 + (rnd() - 0.5); S.cx = 3; S.rows = 7.6;
  em(0.1, () => titulo("Ladino", "Assassino", "#c9a6ff"));
  em(0.9, () => { nome("Invisibilidade"), gesto("fumaca"), fx.fumaca(eu(0.7), "#6a5a8a", 20, 2, 12, { cor2: "#2a1e3a" }), fx.jorro(eu(0.8), C, 18, 3), toca("vulto*1.1 sopro*.7^.8"); daqui(0.25, () => (H.sumido = true)); });
  em(1.4, () => vai(3.4, -1.9, 0.75, { corre: true })); em(2.15, () => vai(5.2, 0.1, 0.55, { corre: true })); em(2.6, () => cam(6, 0.5, 4, 0));
  em(2.75, () => { olha(a.x, a.z), (H.sumido = false), nome("Garganta Cortada"), hab("punhalada", [a], 1.1); G.vfx.afterimage(G.hero.rig, C, 0.5, 0.8); });
  em(2.98, () => { bate(a, 4820, { crit: true, cor: C }), risco(em3(a, 1), 0.5, 3.4, C), derruba(a, 0.9, 0.7); });
  // em quem está caído
  em(3.75, () => { nome("Chuva de Lâminas"), olha(a.x, a.z), gesto("leque-facas"), toca("ar*1.1^1.3"); for (let i = 0; i < 14; i++) { const x = a.x + (rnd() - 0.5) * 1.7, z = a.z + (rnd() - 0.5) * 1.3, m = arma(C, 1, 0.9); m.scale.setScalar(1.7), m.rotation.set(PI / 2, 0, rnd() * 6), (m.visible = false); G.scene.add(m); daqui(0.14 + i * 0.05, () => { m.visible = true; const p0 = P(x + 0.9, z - 0.4, 6); tw(0.13, (k) => m.position.copy(p0.clone().lerp(P(x, z, 0.75), k)), () => { i % 2 === 0 && bate(a, 690, { cor: C, treme: 0.12 }), fx.jorro(P(x, z, 0.2), C, 4, 2); }); daqui(0.95, () => tw(0.25, (k) => m.scale.setScalar(1.7 * (1 - k)), () => m.removeFromParent())); }); } });
  em(5.0, () => { some(a, C), aviso("Recarga zerada!", "#ffe27a"), toca("cristal*.9^1.2"); });
  em(5.05, () => ataca(c, 0.55)); em(5.32, () => { olha(c.x, c.z), rola(6.4, 0.9, C); }); em(5.5, () => { risco(P(5.2, 0.6, 0.9), -0.3, 2, "#ff6a4a"), toca("ar-pesado"); });
  // contra-ataque, e de um pro outro
  em(6.0, () => { nome("Passo nas Costas"), pisca(5.4, 3.0, F, c), hab("talho", [c], 1.3); }); em(6.14, () => bate(c, 2240, { cor: C, forte: true })), em(6.28, () => { bate(c, 5310, { crit: true, cor: C }), risco(em3(c, 1), -0.6, 3, C), derruba(c, 1.2, 1); }); em(6.55, () => some(c, C));
  em(6.62, () => { pisca(5.6, -3.0, F, b), gesto("arremate", 1.4), aviso("Recarga zerada!", "#ffe27a"); }); em(6.84, () => { bate(b, 5120, { crit: true, cor: C }), risco(em3(b, 1), 0.7, 3, C), derruba(b, 1.3, 1); }); em(7.05, () => levanta(b, 0.5));
  em(7.3, () => { cam(5.2, 0.4, 5.6, -0.6), pisca(5.6, 0.2, F), olha(9, 0), gesto("guarda-alta"); }); em(7.45, () => suprema("MIL CORTES", "#c9a6ff"));
  poe2();
  function poe2() { em(7.5, () => { poe("saqueador", [[4, 1], [8, 1], [6, 2]]); for (const q of I.slice(5)) { vira(q); const g = q; fx.fumaca(em3(g, 0.5), "#3a2a5a", 8, 1); } }); }
  em(8.5, () => { cam(8.2, 0.35, 6, 0), (S.ritmo = 0.8), fx.fumaca(eu(0.8), F, 16, 2, 12), (H.vis = false), toca("vulto*1.2"); });
  const vivos = () => I.filter((q) => q.vis);
  for (let i = 0; i < 24; i++) em(8.62 + i * 0.062, () => { const l = vivos(), q = l[i % l.length], an = rnd() * PI; risco(em3(q, 0.9).add(v((rnd() - 0.5) * 0.8, rnd() * 0.5, 0)), an, 4 + rnd() * 3.4, i % 3 ? C : "#ffffff", 0.34, 0.42); bate(q, 1180, { cor: C, treme: 0.2 }); H.x = q.x - cos(an) * 1.4, (H.z = q.z + sin(an) * 1.2), (H.yaw = an); G.vfx.afterimage(G.hero.rig, C, 0.24, 0.9); });
  em(10.2, () => { (H.x = 9), (H.z = 0), (H.yaw = PI / 2), (H.vis = true), (H.gy = 0), gesto("repouso"), (S.ritmo = 0.45), cam(7.2, 0.3, 7, 0), pisca(9, 0, F); });
  em(10.42, () => { clarao(0.35), (S.ritmo = 1); for (const q of vivos()) bate(q, 9650, { crit: true, cor: C, treme: 0.9 }), risco(em3(q, 0.9), 0.78, 5, "#ffffff", 0.45, 0.6), risco(em3(q, 0.9), -0.78, 5, C, 0.45, 0.6), derruba(q, 1.1, 1.3); estouro(P(6, 0), 4.2, C); });
  em(10.95, () => { fimSuprema(); for (const q of vivos()) some(q, C); cam(7.6, 0.6, 7.4, 0); });
}
export * as M from "./cena";
