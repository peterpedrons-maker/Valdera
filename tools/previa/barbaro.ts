import { THREE, G, H, I, S, V, P, v, sin, cos, PI, rnd, max, min, atan2, hypot, toca, em, daqui, tw, sai, entra, mole, poe, em3, eu, olha, vira, derruba, levanta, puxa, some, bate, treme, gesto, hab, vai, rola, pisca, ataca, cam, apaga, nome, aviso, titulo, suprema, fimSuprema, clarao, risco, estouro, racha, solta, arma, clara, luz, asas, vulto, bichoDeLuz } from "./cena";
export * as M from "./cena";
export const dur = 11.8;
export function cena() {
  const C = "#ff5a2a", R = "#ff2a10", fx = G.cena.fx, FUR = bichoDeLuz("urso", "#ff3a1a", 2.3);
  poe("desertor", [[3, 0], [5, -2], [5, 2], [7, 0]]); poe("ogro", [[8, -2]]); const [a, b, c, d, o] = I; S.cx = 3.2; S.rows = 7.8;
  em(0.1, () => titulo("Bárbaro", "Berserker", "#ff9a7a"));
  em(0.7, () => vai(1.8, 0, 0.35, { corre: true })); em(1.0, () => { nome("Machadada"), olha(a.x, a.z), hab("machadada", [a]); }); em(1.28, () => { bate(a, 2350, { forte: true, cor: C }), derruba(a, 1, 0.6); });
  em(1.9, () => { nome("Forma de Fera"), gesto("ira"), toca("rugido*1.4^.85 urso*1.1^.8"), cam(5.6, 0.35, 2.4, 0), apaga(0.45), (H.brilho = "#ff4a0c"), (H.tinta = "#ffb890"), fx.junta(() => eu(1), C, 0.5, 40, 2, 7); tw(0.5, (k) => ((H.forca = 0.2 * k), (H.k = 1 + 0.42 * mole(k)))); });
  em(2.1, () => { (FUR.x = H.x - 0.7), (FUR.z = H.z - 0.5), (FUR.yaw = PI / 2), (FUR.m.state = "windup"), (FUR.m.t = 0.4); tw(0.9, (k) => { (FUR.a = 0.55 * sin(min(1, k * 1.05) * PI)), (FUR.y = 0.2 + k * 0.5); }); });
  em(2.4, () => { estouro(eu(), 3, R), fx.onda(eu(), PI / 2, C, 5, 160, 1.1, 4), treme(0.8); for (const q of [b, c]) derruba(q, 1.2, 0.8); });
  const aura = () => { if (H.forca > 0.02) { G.vfx.sparks.spawn({ pos: eu(0.2 + rnd() * 1.5).add(v((rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9)), vel: v(0, 1.6 + rnd() * 2, 0), color: "#ff8a3a", color2: R, life: 0.5, size: 13 + rnd() * 10, drag: 0.5, tipo: "chama" }); daqui(0.022, aura); } }; em(2.1, aura);
  em(3.0, () => { apaga(0), cam(7.2, 0.4, 4.4, 0); });
  const garra = (q: typeof a, n: number, ang: number, crit = false) => { for (let i = -1; i <= 1; i++) risco(em3(q, q.cai > 0.5 ? 0.5 : 1).add(v(i * 0.3 * sin(ang), i * 0.3 * cos(ang), 0)), ang, 2.9, i ? C : "#ffd0a0", 0.36, 0.4); bate(q, n, { cor: C, crit, forte: true }), toca("felino*.5^.7"); };
  em(3.1, () => { nome("Garras da Fera"), levanta(b), levanta(c), vai(4.1, -1.4, 0.26, { alt: 0.9, rastro: R }), gesto("frenesi", 1.2); }); em(3.38, () => garra(b, 3180, 0.7)); em(3.56, () => garra(b, 3240, -0.6)); em(3.74, () => { garra(b, 6900, 0.1, true), derruba(b, 1.8, 1.2); });
  em(4.1, () => { vai(4.2, 1.4, 0.26, { alt: 0.9, rastro: R }), gesto("frenesi", 1.2); }); em(4.38, () => garra(c, 3350, -0.7)); em(4.56, () => garra(c, 3280, 0.5)); em(4.74, () => { garra(c, 7100, -0.1, true), derruba(c, 1.8, 1.2); });
  em(5.0, () => [a, b, c].forEach((q) => some(q, C)));
  em(5.15, () => { vai(6, -1.2, 0.35, { corre: true }), ataca(o, 0.5), cam(7, 0.4, 6, -0.8); }); em(5.5, () => { olha(o.x, o.z), gesto("brutal"), aviso("Nada interrompe!", "#ff9a7a"), G.vfx.impact(eu(1.2), true, "#ffffff"), toca("pancada-forte*1.1"), treme(0.5); });
  em(5.95, () => { garra(o, 8400, 0.4, true), derruba(o, 1.5, 1); });
  em(6.6, () => { levanta(o), poe("desertor", [[6, 1], [9, 0], [7, -3], [8, 2]]); I.forEach(vira); }); em(6.75, () => { suprema("TERREMOTO", "#ff7a4a"), cam(8.6, 0.5, 6, -0.2), olha(7, 0), gesto("salto"), toca("rugido*1.2^.75"); });
  em(7.5, () => { gesto("salto", 0.8), vai(6.2, -0.2, 0.85, { alt: 3.4, rastro: R }); });
  em(8.35, () => { const p = eu(); clarao(0.3, "#ffd8b0"), toca("explosao desaba*1.3 tremor*1.3 chao*1.4^.7"), estouro(p, 6, C), racha(p, 5, "#ff4a10", 3), treme(1.35), (S.ritmo = 0.35), daqui(0.2, () => (S.ritmo = 1));
    const pedra = new THREE.MeshToonMaterial({ color: "#5a463c", emissive: "#ff3a08", emissiveIntensity: 0.28 }); for (let l = 0; l < 7; l++) for (let i = 1; i < 6; i++) { const an = (l / 7) * 6.283 + 0.3, r = i * 0.85, h = 1.7 - i * 0.13 + rnd() * 0.5, m = new THREE.Mesh(new THREE.ConeGeometry(0.3, h, 5), pedra); m.position.copy(p).add(v(sin(an) * r, -h, cos(an) * r)); m.rotation.set((rnd() - 0.5) * 0.5 + cos(an) * 0.35, rnd() * 3, (rnd() - 0.5) * 0.5 - sin(an) * 0.35); G.scene.add(m); daqui(i * 0.045, () => { tw(0.12, (k) => (m.position.y = -h * 0.5 + h * (sai(k) * 0.92 - 0.02))), G.vfx.dustBurst(m.position.clone().setY(0.1), 3, 1.5); }); daqui(1.55, () => tw(0.3, (k) => (m.position.y = h * 0.4 - h * k * 1.3), () => m.removeFromParent())); }
    I.forEach((q) => q.vis && daqui(hypot(q.x - H.x, q.z - H.z) * 0.05, () => { bate(q, 21600, { crit: true, cor: C, mudo: true }), derruba(q, 2.1, 2.3); })); });
  em(10.1, () => { fimSuprema(); for (const q of I) some(q, C); tw(0.5, (k) => ((H.k = 1.42 - 0.42 * k), (H.forca = 0.2 * (1 - k)))), cam(7.2, 0.6, 5, 0); });
}
