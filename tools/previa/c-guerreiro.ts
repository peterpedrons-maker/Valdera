import { THREE, G, H, I, S, P, v, sin, PI, rnd, toca, em, daqui, tw, sai, poe, em3, eu, olha, vira, derruba, gesto, hab, vai, cam, titulo, risco, estouro, E, alvo, recurso, marca, reforco, barra, aperta, pronta, fere, dot, perde, golpeia, some2, anda, clarao } from "./classico";
export * as M from "./classico"; export const dur = 14.5;
export function cena() {
  const C = "#ffb060", fx = G.cena.fx; poe("ogro", [[3.9, 0]]); const o = I[0]; S.cx = 2; S.rows = 7.6; recurso("#ff7a4a", "#9a2a10"); barra(["fio", "investida", "sangria", "brutal", "giro", "golpe-misericordia"]);
  em(0.1, () => { titulo("Guerreiro", "Molde clássico", "#ffc88a"), alvo(o, "Ogro", "ogro"); });
  em(0.9, () => { aperta("fio", 30), hab("fio"), reforco("fio", 30), (E.lamina = "#ff7a2a"), toca("lamina-canta"); G.vfx.ring(eu(), 1.6, 0.5, C); });
  em(2.1, () => { aperta("investida", 9), gesto("investida"), toca("passo-corre*1.2 sopro*.5"), vai(2.4, 0, 0.34, { corre: true, rastro: C }); }); em(2.44, () => { fere(o, 1420, 0.05, { forte: true }), (E.rec = 0.25), G.vfx.ring(em3(o), 1.4, 0.3, C); const x = o.x; tw(0.2, (k) => (o.x = x + 0.3 * sai(k))); });
  const auto = (t: number, i: number) => { em(t, () => gesto("auto" + (1 + (i % 3)))); em(t + 0.24, () => { fere(o, 610, 0.022), (E.rec = Math.min(1, E.rec + 0.13)); }); };
  auto(3.1, 0); em(4.0, () => { aperta("sangria", 8), hab("sangria", [o]); }); em(4.28, () => { fere(o, 980, 0.035), marca("sangria", 8), dot(o, 340, 8, "#d8342a"); });
  em(4.6, () => golpeia(o, 0.55, () => { perde(1240, 0.14), G.hero.hurt(null), (E.rec = Math.min(1, E.rec + 0.12)); })); auto(5.0, 1);
  em(5.95, () => { aperta("brutal", 6), hab("brutal", [o]); }); em(6.3, () => { fere(o, 3960, 0.15, { crit: true, cor: C }), (E.rec -= 0.35), G.vfx.dustBurst(em3(o), 12, 2.6); });
  em(6.4, () => { poe("goblin", [[8.6, -1.6], [8.9, 0.2], [8.6, 1.8]]); I.slice(1).forEach((g, i) => anda(g, [3.2, 3.5, 2.9][i], [-1.35, 1.1, 1.5][i], 1.3)); }); auto(7.0, 2);
  em(7.9, () => { aperta("giro", 8), hab("giro", I.filter((q) => q.vis)); E.rec -= 0.3; }); for (let i = 0; i < 4; i++) em(8.05 + i * 0.24, () => I.forEach((q) => fere(q, 890, q === o ? 0.028 : 0.27, { mudo: q !== I[1] })));
  em(9.05, () => I.slice(1).forEach((q) => some2(q))); auto(9.3, 0); em(9.5, () => golpeia(o, 0.5, () => { perde(1310, 0.15), G.hero.hurt(null); })); em(10.3, () => { aperta("brutal", 6), hab("brutal", [o]); }); em(10.65, () => { fere(o, 3820, 0.17, { crit: true, cor: C }); });
  em(11.1, () => { o.m.sim.hp = o.m.sim.stats.hpMax * 0.19, pronta("golpe-misericordia"), toca("cristal*.6"); });
  em(12.0, () => { aperta("golpe-misericordia", 10), hab("golpe-misericordia", [o], 0.9); }); em(12.42, () => { fere(o, 9240, 0.3, { crit: true, cor: C }), risco(em3(o, 1.2), 0.9, 3.6, C, 0.4), (o.m.sim.hp = 0.001), derruba(o, 0.9, 0.3), toca("pancada-forte*1.1"); });
}
