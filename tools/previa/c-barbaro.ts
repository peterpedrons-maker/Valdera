import { THREE, G, H, I, S, P, v, sin, cos, PI, rnd, min, max, atan2, hypot, toca, em, daqui, tw, sai, entra, mole, poe, em3, eu, olha, vira, derruba, puxa, gesto, hab, vai, pisca, cam, titulo, risco, estouro, clarao, luz, solta, E, alvo, pontos, recurso, marca, reforco, tira, barra, aperta, pronta, fere, dot, cura, perde, conjura, golpeia, some2, anda, amigo, pa, reforcoDe, vaiA, dorAmigo, curaAmigo, some, treme, type Amigo } from "./classico";
export * as M from "./classico";
export const dur = 15;
export function cena() {
  const R = "#ff3a1a", fx = G.cena.fx; poe("urso-negro", [[4.6, 0]]); const o = I[0]; S.cx = 2.3; S.rows = 7.4; E.rec = 0.1; recurso("#ff6a3a", "#8a1a08"); barra(["berro", "arranque", "dilacerar", "sede-guerra", "furia", "decapitar"]);
  const enche = (k: number) => (E.rec = max(0, min(1, E.rec + k))), auto = (t: number, i: number, n = 690, c = false) => { em(t, () => gesto("auto" + (1 + (i % 3)), c ? 1.5 : 1)); em(t + (c ? 0.17 : 0.25), () => { fere(o, n, 0.026, { cor: "#ffb07a" }), enche(0.1); if (sede) cura(eu(), 420), (E.vida = min(1, E.vida + 0.06)); }); }; let sede = false;
  em(0.1, () => { titulo("Bárbaro", "Molde clássico", "#ff9a7a"), alvo(o, "Urso Negro", "urso-negro"); });
  em(0.9, () => { aperta("berro", 30), hab("berro"), reforco("berro", 30), enche(0.2), G.vfx.ring(eu(), 3, 0.6, R), toca("rugido*.8"); }); em(1.9, () => anda(o, 3.5, 0, 0.9));
  em(2.1, () => { aperta("arranque", 9), gesto("arranque"), vai(1.7, 0, 0.35, { corre: true, rastro: "#ff8a5a" }); }); em(2.5, () => fere(o, 1680, 0.05, { forte: true })); auto(3.2, 0);
  em(3.5, () => golpeia(o, 0.5, () => { perde(1720, 0.2), G.hero.hurt(null, true), enche(0.2); })); em(4.7, () => { aperta("dilacerar", 8), hab("dilacerar", [o]); }); em(5.05, () => { fere(o, 1540, 0.05), marca("dilacerar", 9), dot(o, 410, 8, "#d8342a", 0.012), enche(-0.2); });
  em(5.5, () => golpeia(o, 0.5, () => { perde(1810, 0.22), G.hero.hurt(null, true), enche(0.2); })); auto(5.7, 1);
  em(6.9, () => { aperta("sede-guerra", 14), hab("sede-guerra"), reforco("sede-guerra", 7), (sede = true), G.vfx.ring(eu(), 1.7, 0.4, "#ff6a5a"); }); auto(7.8, 2, 760); auto(8.55, 0, 740);
  em(9.0, () => golpeia(o, 0.5, () => { perde(1690, 0.18), G.hero.hurt(null); }));
  em(9.3, () => { aperta("furia", 30), hab("furia"), reforco("furia", 10), (E.rec = 1), toca("rugido*1.1^.85"), (H.brilho = "#ff4a0c"), (H.tinta = "#ffc8a0"), treme(0.3); tw(0.5, (k) => ((H.forca = 0.13 * k), (H.k = 1 + 0.16 * k))); G.vfx.ring(eu(), 2.6, 0.5, R); });
  em(9.4, function aura() { if (S.T < 14.6) G.vfx.sparks.spawn({ pos: eu(0.1 + rnd() * 1.1).add(v((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8)), vel: v(0, 1.3 + rnd(), 0), color: "#ff8a3a", color2: R, life: 0.45, size: 9 + rnd() * 6, drag: 0.5, tipo: "chama" }), daqui(0.06, aura); });
  for (let i = 0; i < 5; i++) auto(10.2 + i * 0.46, i, 1180, true);
  em(12.5, () => { o.m.sim.hp = o.m.sim.stats.hpMax * 0.17, pronta("decapitar"), toca("cristal*.6"); }); em(13.0, () => { aperta("decapitar", 10), hab("decapitar", [o], 0.9), (E.rec = 0.1); }); em(13.42, () => { fere(o, 10850, 0.3, { crit: true, cor: R }), risco(em3(o, 1.1), 1.2, 3.4, "#ff8a5a", 0.4), (o.m.sim.hp = 0.001), derruba(o, 0.7, 0.3), G.vfx.dustBurst(em3(o), 14, 3); });
}
