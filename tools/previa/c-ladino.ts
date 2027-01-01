import { THREE, G, H, I, S, P, v, sin, cos, PI, rnd, min, max, atan2, hypot, toca, em, daqui, tw, sai, entra, mole, poe, em3, eu, olha, vira, derruba, puxa, gesto, hab, vai, pisca, cam, titulo, risco, estouro, clarao, luz, solta, E, alvo, pontos, recurso, marca, reforco, tira, barra, aperta, pronta, fere, dot, cura, perde, conjura, golpeia, some2, anda, amigo, pa, reforcoDe, vaiA, dorAmigo, curaAmigo, some, treme, type Amigo } from "./classico";
export * as M from "./classico";
export const dur = 15;
export function cena() {
  const C = "#a97bff", V2 = "#8ae04a", fx = G.cena.fx; poe("lanceiro-saqueador", [[3.8, 0]]); const o = I[0]; o.yaw = PI / 2; S.cx = 2.6; S.rows = 7; E.rec = 1; recurso("#ffe27a", "#b0841a"); barra(["cortina", "punhalada", "lamina-verde", "talho", "rasgo", "arremate"]);
  let p = 0; const ponto = (n = 1) => pontos((p = min(5, p + n))), gasta = (k: number) => (E.rec = max(0, E.rec - k)); em(0, function enche() { E.rec = min(1, E.rec + 0.006); daqui(0.06, enche); });
  let ven = 0; const veneno = () => { if (ven++ === 0) dot(o, 290, 9, V2, 0.012); marca("lamina-verde", 9); fx.jorro(em3(o, 0.9), V2, 8, 2); };
  em(0.1, () => { titulo("Ladino", "Molde clássico", "#c9a6ff"), alvo(o, "Lanceiro Saqueador", "lanceiro-saqueador"), pontos(0); });
  em(0.9, () => { aperta("cortina", 14), gesto("fumaca"), fx.fumaca(eu(0.7), "#6a5a8a", 16, 1.6, 11, { cor2: "#2a1e3a" }), toca("vulto*.9"), reforco("cortina", 9); daqui(0.3, () => (H.sumido = true)); });
  em(1.4, () => vai(2.2, 0.2, 1.3, { corre: true }));
  em(3.0, () => { (H.sumido = false), tira("cortina"), olha(o.x, o.z), aperta("punhalada", 9), hab("punhalada", [o], 0.9), gasta(0.3); }); em(3.3, () => { fere(o, 5180, 0.18, { crit: true, cor: C }), risco(em3(o, 1), 0.5, 2.4, C), ponto(2); vira(o); });
  em(4.0, () => golpeia(o, 0.5, () => { perde(920, 0.14), G.hero.hurt(null); })); em(4.3, () => { aperta("lamina-verde", 20), hab("lamina-verde"), reforco("lamina-verde", 20), (E.lamina = V2), (E.laminaF = 0.45); });
  em(5.3, () => { aperta("talho", 2.5), hab("talho", [o]), gasta(0.3); }); em(5.55, () => { fere(o, 980, 0.035, { cor: V2 }), veneno(); }); em(5.75, () => { fere(o, 1010, 0.035, { cor: V2 }), veneno(), ponto(); });
  em(6.5, () => { aperta("rasgo", 8), hab("rasgo", [o]), gasta(0.28); }); em(6.8, () => { fere(o, 1240, 0.045), marca("rasgo", 8), dot(o, 260, 7, "#d8342a", 0.01), ponto(); });
  em(7.4, () => golpeia(o, 0.5, () => { gesto("corpo-mole"), G.vfx.afterimage(G.hero.rig, C, 0.4, 0.6), toca("pano*1.1 ar"), G.overlay.damage(G.head(eu(), 1.7), "esquivou", "miss"); }));
  em(8.6, () => { aperta("talho", 2.5), hab("talho", [o]), gasta(0.3); }); em(8.85, () => { fere(o, 990, 0.035, { cor: V2 }), veneno(); }); em(9.05, () => { fere(o, 1060, 0.035, { cor: V2 }), veneno(), ponto(), pronta("arremate"), toca("cristal*.6"); });
  em(10.0, () => { aperta("arremate", 5), hab("arremate", [o], 0.85), gasta(0.3); }); em(10.35, () => { fere(o, 8640, 0.3, { crit: true, cor: C }), risco(em3(o, 1), -0.6, 3, C, 0.4), (p = 0), pontos(0), G.vfx.ring(em3(o), 1.6, 0.35, C); });
  em(11.3, () => gesto("auto1")); em(11.5, () => fere(o, 540, 0.03, { cor: V2 })); em(12.1, () => gesto("auto2")); em(12.3, () => { fere(o, 2210, 0.2, { crit: true, cor: V2 }), (o.m.sim.hp = 0.001), derruba(o, 0.6, 0.25); });
  em(13.1, () => { aperta("cortina", 14), gesto("fumaca"), fx.fumaca(eu(0.7), "#6a5a8a", 16, 1.6, 11, { cor2: "#2a1e3a" }), toca("vulto*.9"); daqui(0.3, () => (H.sumido = true)); });
}
