import * as THREE from "three";
import { facaDeArremesso } from "./armas-ladino";
import type { Cena } from "./golpes-heroi";
import type { Mesa } from "./golpes-suporte";
import { paintGeo } from "./rig";
import { animeMaterial } from "./materials";
import { sorte, v, type V3 } from "./fx-heroi";

// O que se vê nas habilidades do Ladino: pouca luz e muita linha. Riscos finos que cruzam rápido, fumaça onde ele estava, sangue e veneno
// com peso de coisa molhada. A brecha é um losango claro que se abre no alvo; o golpe final entra por elas.
const { sin, cos, PI, random: rnd } = Math;
const alto = (p: V3, y: number) => p.clone().setY(y), CIMA = v(0, 1, 0);
const FUMO = "#7286dc", LUAR = "#d0dcff", SANGUE = "#c8201a", VERDE = "#8ad04a";
let faca: THREE.BufferGeometry | null = null, metal: THREE.Material | null = null;
// o mesmo material do cenário: o programa dele já está pronto na placa, então a primeira faca não engasga
const material = () => (metal ??= animeMaterial({ vertexColors: true })), umaFaca = () => new THREE.Mesh((faca ??= facaDeArremesso()), material()), peca = (g: THREE.BufferGeometry, cor: string) => new THREE.Mesh(paintGeo(g, cor), material());

export function cenasLadino({ fx, V, ponta, mao, acerta, treme }: Mesa): Record<string, (c: Cena) => void> {
  const lado = (f: V3) => v(f.z, 0, -f.x);
  // risco fino que atravessa o alvo num ângulo
  const risco = (a: V3, f: V3, cor: string, ang: number, len = 1.7, y = 0.95, dur = 0.2) => { const s = lado(f), d = s.clone().multiplyScalar(cos(ang)).addScaledVector(CIMA, sin(ang)); fx.lanca(alto(a, y).addScaledVector(d, -len / 2), d, cor, len, 0.09, dur); };
  // pancada miúda: faísca, sem clarão. O clarão fica pro golpe final
  const pega = (a: V3, cor: string, y = 0.95) => (fx.jorro(alto(a, y), cor, 7, 3.4, undefined, { size: 2.6 }), V.ring(alto(a, 0), 0.6, 0.16, cor, y, 0.4));
  const sangra = (a: V3, n: number, f: V3, k = 3) => fx.jorro(alto(a, 0.9), SANGUE, n, k, f, { size: 3.4, grav: 7, life: 0.6, branco: "#ff7a6a" });
  const some = (p: V3, n = 14) => { fx.nevoa(alto(p, 0.7), LUAR, FUMO, n, 1.1, 9, { sobe: 0.7, r: 0.4, life: 0.6 }); V.dustBurst(alto(p, 0), 6, 1.6); };
  const gotas = (p: V3, n: number, cor = VERDE) => { for (let i = 0; i < n; i++) V.puff({ pos: p.clone().add(v(sorte(0.16), sorte(0.16), sorte(0.16))), vel: v(sorte(1), 0.5 + rnd() * 0.8, sorte(1)), color: cor, color2: "#3f7a1c", life: 0.55, size: 3.2, drag: 0.6, gravity: 6 }); };
  return {
    talho: ({ me, a, yaw, f, c }) => {
      fx.em(0.17, () => (fx.lua(me, yaw, c, { r: 1.35, de: -80, ate: 60, tilt: -34, y: 0.95, larg: 0.22, dur: 0.2 }), risco(a, f, c, -0.7), pega(a, c)));
      fx.em(0.37, () => (fx.lua(me, yaw, c, { r: 1.4, de: 80, ate: -60, tilt: 34, y: 0.95, larg: 0.22, dur: 0.2 }), risco(a, f, c, 0.7), pega(a, c), sangra(a, 5, f)));
    },
    // as lâminas cruzam na frente, e o sangue de cada um volta em fio pro peito de quem cortou
    "sangue-por-sangue": ({ me, yaw, q, c }) => {
      fx.junta(ponta, c, 0.14, 12, 0.7);
      fx.em(0.16, () => (fx.lua(me, yaw, "#ffe0e0", { r: 1.7, de: -105, ate: 95, tilt: -22, y: 0.95, larg: 0.3, dur: 0.22 }), fx.lua(me, yaw, c, { r: 1.85, de: -105, ate: 95, tilt: -22, y: 0.95, larg: 0.8, dur: 0.34 })));
      fx.em(0.24, () => (fx.lua(me, yaw, "#ffe0e0", { r: 1.7, de: 105, ate: -95, tilt: 22, y: 0.95, larg: 0.3, dur: 0.22 }), fx.lua(me, yaw, c, { r: 1.85, de: 105, ate: -95, tilt: 22, y: 0.95, larg: 0.8, dur: 0.34 }), treme(0.34), V.light(alto(me, 1.1), c, 3.4, 0.3, 6)));
      q.forEach((t, k) => {
        fx.em(0.22 + k * 0.04, () => (pega(t, c), sangra(t, 9, v(sin(yaw), 0.3, cos(yaw)), 3.6)));
        for (let i = 0; i < 16; i++) fx.em(0.34 + i * 0.022, () => { const u = i / 16, o = v(t.x + sorte(0.2), 0.9 + sin(u * PI) * 0.7, t.z + sorte(0.2)); V.spark({ pos: o, vel: v(me.x, 1.15, me.z).sub(o).multiplyScalar(3.4), color: "#ffd0d0", color2: SANGUE, life: 0.3, size: 7, drag: 0 }); });
      });
      fx.em(0.66, () => (V.ring(alto(me, 0), 1.25, 0.36, c, 0.3), fx.brasao(me, "@sangue-por-sangue", c, 0.8, 0.62), fx.sobe(me, "#ff9aa4", 14, 0.45, 1.7)));
    },
    // as brechas se juntam no alvo, e as duas lâminas entram por elas
    arremate: ({ a, f, c }) => {
      for (let i = 0; i < 5; i++) { const g = (i / 5) * 2 * PI, d = lado(f).multiplyScalar(cos(g)).addScaledVector(CIMA, sin(g)); fx.em(0.015 * i, () => fx.lanca(alto(a, 0.95).addScaledVector(d, 1.15), d.clone().negate(), i % 2 ? c : "#ffb8a0", 0.95, 0.1, 0.2)); }
      fx.em(0.2, () => { risco(a, f, "#ffb8a0", 0.8, 2.6, 0.95, 0.26), risco(a, f, c, -0.8, 2.6, 0.95, 0.26), acerta(a, c, 0.95, true), sangra(a, 14, f, 4), V.light(alto(a, 1), c, 4, 0.3, 7), treme(0.42); });
      fx.em(0.42, () => (V.ring(a, 1.7, 0.3, c, 0.9), sangra(a, 8, CIMA, 3)));
    },
    // sai da mão reta como flecha, de ponta, chega de bico e fica cravada um instante
    adaga: ({ p, a, f, c, vivo }) => {
      const D = Math.max(1, Math.abs(a.x - p.x), Math.abs(a.z - p.z)), voo = Math.round(D) * 0.045 + 0.02, m = umaFaca(), sobe = v(0, 0.84, 0.54).cross(f).normalize();
      if (sobe.y < 0) sobe.negate();
      const gira = (o: THREE.Object3D, g: number) => { const z = f.clone().multiplyScalar(cos(g)).addScaledVector(sobe, sin(g)), x = v(0, 0, 0).crossVectors(sobe, f).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, v(0, 0, 0).crossVectors(z, x), z)); };
      m.scale.setScalar(3.5);
      fx.em(0.16, () => {
        const de = mao("R");
        V.addTimed(m, voo, (o, k) => {
          // reta, de ponta, sem girar: um risco só no ar, da mão até o alvo
          gira(o, 0), o.position.copy(de).lerp(alto(vivo(), 1.02).addScaledVector(f, -0.36), k);
          for (const r of [-0.35, -0.6, -0.85]) V.spark({ pos: o.position.clone().addScaledVector(f, r), color: "#ffffff", color2: c, life: 0.16, size: 4.4 + r * 2, drag: 0 });
        });
      });
      fx.em(0.16 + voo, () => {
        const n = umaFaca(), b = alto(vivo(), 0);
        n.scale.setScalar(3.5), gira(n, 0);
        V.addTimed(n, 0.7, (o, k) => (o.position.copy(alto(vivo(), 1.02)).addScaledVector(f, -0.36), gira(o, sin(k * 46) * 0.16 * Math.max(0, 1 - k * 3)), o.scale.setScalar(3.5 * Math.min(1, (1 - k) * 5))));
        pega(b, c, 1.02), sangra(b, 6, f.clone().negate(), 3), risco(b, f, c, 1.2, 1.3, 1.02, 0.16), risco(b, f, "#ffffff", -0.5, 0.9, 1.02, 0.14), treme(0.16);
      });
    },
    // uma faca pra cada brecha: saem juntas e abrem no caminho; as marcas ficam no chão, em gomo
    "leque-facas": ({ me, p, yaw, c, q }) => {
      fx.em(0.17, () => {
        for (let i = 0; i < 9; i++) {
          const w = yaw + (i - 4) * 0.19, d = v(sin(w), 0, cos(w)), m = umaFaca(), L = 2.9 + sorte(0.3), z = alto(me, 1.02 + sorte(0.06));
          m.rotation.set(0, w, 0, "YXZ"), m.scale.setScalar(1.7);
          V.addTimed(m, 0.32, (o, k) => (o.position.copy(z).addScaledVector(d, 0.35 + L * k).setY(z.y - 0.35 * k * k)));
          fx.lanca(alto(me, 1).addScaledVector(d, 0.3), d, i % 2 ? "#ffffff" : c, 2.7, 0.07, 0.24);
        }
        fx.lua(me, yaw, c, { r: 1.2, de: -62, ate: 62, tilt: 0, y: 1, larg: 0.3, dur: 0.24 });
        V.light(alto(p, 1), c, 2.6, 0.26, 6), treme(0.26);
      });
      fx.em(0.3, () => fx.lua(p, yaw, c, { r: 2.9, de: -58, ate: 58, tilt: 0, y: 0.12, larg: 0.34, dur: 0.34 }));
      q.forEach((t, i) => fx.em(0.25 + i * 0.02, () => fx.jorro(alto(t, 0.6), i % 2 ? "#ffffff" : c, 4, 2.6)));
    },
    areia: ({ a, f, c }) => {
      fx.em(0.06, () => V.dustBurst(alto(mao("L"), 0), 6, 1.4));
      fx.em(0.17, () => { for (let i = 0; i < 26; i++) V.puff({ pos: mao("L"), vel: f.clone().multiplyScalar(4 + rnd() * 3).add(v(sorte(1.6), 0.7 + rnd() * 1.4, sorte(1.6))), color: i % 3 ? c : "#fff0c8", color2: "#a8824a", life: 0.42 + rnd() * 0.2, size: 3.4, drag: 3.2, gravity: 4 }); });
      fx.em(0.22, () => (fx.fumaca(alto(a, 1.3), "#d8b878", 10, 0.8, 7, { cor2: "#9a7a48", sobe: 0.4, r: 0.3, life: 0.8 }), pega(a, c, 1.3)));
    },
    "passo-costas": ({ p, q, c }) => {
      const a = q[1] ? alto(q[1], 0) : p;
      some(p, 18);
      for (let i = 0; i < 6; i++) fx.em(i * 0.01, () => { const k = i / 6; fx.nevoa(p.clone().lerp(a, k).setY(0.6), LUAR, FUMO, 4, 0.5, 6, { sobe: 0.3, r: 0.2, life: 0.4 }); });
      fx.em(0.05, () => { const d = a.clone().sub(p); if (d.lengthSq() > 0.1) for (const [y, w] of [[0.35, 0.1], [0.75, 0.22], [1.2, 0.12]]) fx.lanca(alto(p, y), d, y === 0.75 ? LUAR : c, d.length(), w, 0.26); });
      fx.em(0.07, () => (some(a, 10), V.ring(a, 1.1, 0.25, c, 0.2), fx.lua(a, rnd() * 6.28, c, { r: 0.95, de: -140, ate: 140, tilt: 0, y: 0.6, larg: 0.24, dur: 0.28 }), fx.lua(a, rnd() * 6.28, LUAR, { r: 0.75, de: -120, ate: 120, tilt: 0, y: 1.25, larg: 0.16, dur: 0.24 }), V.light(alto(a, 1), c, 2.4, 0.3, 5)));
    },
    // a bomba estoura entre os pés: rolo de fumaça que abre rente ao chão, sobe e fica parado ali enquanto ele já foi
    cortina: ({ p, c }) => {
      fx.em(0.2, () => {
        V.impact(alto(p, 0.15), false, "#e8e0ff"), V.ring(p, 2.2, 0.5, c, 0.3);
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, k = 0.3 + rnd() * 0.5; V.puff({ pos: v(p.x + cos(a) * k, 0.2 + rnd() * 0.3, p.z + sin(a) * k), vel: v(cos(a) * (2.4 + rnd()), 0.5 + rnd() * 0.8, sin(a) * (2.4 + rnd())), color: i % 3 ? "#cfc8dc" : "#a89ec0", color2: "#8c84a0", life: 1.5 + rnd() * 0.8, size: 34 + rnd() * 14, drag: 2.6, fumo: true }); }
        for (let i = 0; i < 10; i++) V.puff({ pos: v(p.x + (rnd() - 0.5) * 0.8, 0.5 + rnd() * 0.9, p.z + (rnd() - 0.5) * 0.6), vel: v(0, 0.6 + rnd() * 0.5, 0), color: "#ddd6ea", color2: "#9a92b0", life: 1.7 + rnd() * 0.7, size: 40 + rnd() * 12, drag: 1.4, fumo: true });
      });
      for (let i = 1; i < 6; i++) fx.em(0.2 + i * 0.22, () => { for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, d = 0.6 + rnd() * 1.2; V.puff({ pos: v(p.x + cos(a) * d, 0.25, p.z + sin(a) * d), vel: v(cos(a) * 0.4, 0.4, sin(a) * 0.4), color: "#bdb4d0", color2: "#8c84a0", life: 1.1, size: 28, drag: 1.2, fumo: true }); } });
    },
    "corpo-mole": ({ me, c }) => { for (let i = 0; i < 4; i++) fx.em(0.1 + i * 0.16, () => (fx.lua(me, rnd() * 6.28, c, { r: 0.85, de: -70, ate: 70, tilt: 0, y: 0.5 + i * 0.32, larg: 0.13, dur: 0.36, follow: me }), fx.sobe(me, c, 4, 0.55, 1))); },
    // corda de verdade: vai esticada, prende e volta trazendo o alvo
    gancho: ({ me, a, c }) => {
      const L = a.distanceTo(me), de = new THREE.Vector3(), ate = new THREE.Vector3(), corda = peca(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).rotateX(PI / 2), "#c8a878"), g = new THREE.Group(), fer = umaFaca();
      g.add(corda, fer), (corda.frustumCulled = false);
      const vai = 0.13 + L * 0.012, fica = alto(a, 0.95);
      fx.em(0.1, () => V.addTimed(g, vai + 0.14 + L * 0.03, (o, _k, t) => {
        de.copy(ponta()), ate.copy(de).lerp(fica, t < vai ? t / vai : 1 - ((t - vai) / (0.14 + L * 0.03)) * 0.8), o.position.set(0, 0, 0);
        corda.position.copy(de).add(ate).multiplyScalar(0.5), corda.lookAt(ate), corda.scale.set(1, 1, Math.max(0.05, de.distanceTo(ate)));
        fer.position.copy(ate), fer.lookAt(fica.clone().add(ate.clone().sub(de).multiplyScalar(0.2))), fer.scale.setScalar(1.5);
      }));
      fx.em(0.1 + vai, () => (pega(a, c), V.dustBurst(a, 8, 2)));
      fx.em(0.3, () => V.dustBurst(alto(me, 0), 8, 2));
    },
    "por-um-triz": ({ me, p, c }) => {
      fx.em(0.12, () => { for (let i = 0; i < 12; i++) fx.em(i * 0.022, () => V.spark({ pos: ponta(), vel: v(sorte(0.6), 0.2, sorte(0.6)), color: "#ffffff", color2: c, life: 0.32, size: 3.4, drag: 2 })); });
      fx.em(0.5, () => (fx.brasao(me, "@por-um-triz", c, 0.8, 0.42), V.ring(p, 1.2, 0.3, c, 0.15)));
    },
    rasgo: ({ a, f, c, dur }) => {
      fx.em(0.18, () => (fx.lanca(alto(a, 0.5).addScaledVector(f, -0.5), f, c, 1.2, 0.12, 0.18), pega(a, c, 0.6)));
      fx.em(0.27, () => (risco(a, f, c, 1.1, 2.3, 1.05, 0.3), risco(a, f, "#ffb0a0", 1.02, 2.0, 1.05, 0.2), sangra(a, 20, CIMA, 4.2), treme(0.3), V.light(alto(a, 1), c, 2.6, 0.25, 6)));
      for (let i = 1; i < dur; i++) fx.em(0.3 + i, () => sangra(a, 3, v(0, -0.4, 0), 1));
    },
    "lamina-verde": ({ me, p, c }) => {
      for (let i = 0; i < 16; i++) fx.em(0.16 + i * 0.028, () => (V.spark({ pos: ponta().lerp(mao("R"), rnd()), vel: v(sorte(0.2), 0.2, sorte(0.2)), color: "#f0ffd0", color2: c, life: 0.5, size: 4, drag: 1 }), i % 3 || gotas(ponta(), 1)));
      fx.em(0.56, () => (fx.brasao(me, "@lamina-verde", c, 0.9, 0.5), V.light(alto(p, 1.2), c, 2.6, 0.4, 6), fx.glifo(p, "@lamina-verde", c, 0.95, 0.9, { follow: me, op: 0.6 }), gotas(ponta(), 8)));
    },
    // o frasco voa girando; a nuvem fica
    "frasco-verde": ({ a, c, dur }) => {
      const g = new THREE.Group(), vid = peca(new THREE.SphereGeometry(0.1, 10, 8), "#7ad83a"), bico = peca(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8).translate(0, 0.13, 0), "#c8a878");
      g.add(vid, bico);
      fx.em(0.16, () => { const s = mao("L"); V.addTimed(g, 0.26, (o, k) => (o.position.lerpVectors(s, alto(a, 0.1), k), (o.position.y += sin(k * PI) * 1.1), o.rotation.set(k * 11, 0, k * 4))); });
      fx.em(0.42, () => { fx.lascas(alto(a, 0.2), ["#c8f0a0", "#e8ffd8", "#7ac83a"], 12, 2.6, { size: 3 }), gotas(alto(a, 0.3), 10), V.ring(a, 2, 0.45, c, 0.25), V.light(alto(a, 0.6), c, 3, 0.5, 7); });
      for (let i = 0; i < dur * 7; i++) fx.em(0.44 + i / 7, () => { const w = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.45; V.puff({ pos: v(a.x + cos(w) * r, 0.15 + rnd() * 0.3, a.z + sin(w) * r), vel: v(-sin(w) * 0.4, 0.45 + rnd() * 0.4, cos(w) * 0.4), color: i % 3 ? "#8ac84a" : "#c0e878", color2: "#3f6a1e", life: 1.2, size: 10, drag: 0.8 }); if (i % 4 === 0) V.spark({ pos: v(a.x + cos(w) * r, 0.1, a.z + sin(w) * r), vel: v(0, 0.9, 0), color: "#f0ffd0", color2: c, life: 0.7, size: 3.2, drag: 0.8 }); });
      for (let i = 0; i < dur; i++) fx.em(0.44 + i, () => V.ring(a, 1.75, 1, c, 0.1, 0.9));
    },
    // tudo que estava dentro sai de uma vez
    colheita: ({ me, a, f, yaw, c }) => {
      fx.em(0.18, () => (fx.lua(me, yaw, c, { r: 1.55, de: -110, ate: 80, tilt: 12, y: 0.75, larg: 0.4, dur: 0.26 }), acerta(a, c, 0.9)));
      fx.em(0.3, () => { for (let i = 0; i < 30; i++) { const w = rnd() * 6.28, y = rnd() * 0.6; V.spark({ pos: alto(a, 0.5 + rnd() * 0.8), vel: v(cos(w) * 2.4, 1 + y * 4, sin(w) * 2.4), color: i % 2 ? "#ffb0a0" : "#f0ffc0", color2: i % 2 ? SANGUE : c, life: 0.7, size: 4.6, drag: 1.8 }); } V.ring(a, 1.9, 0.35, c, 0.6), V.ring(a, 1.4, 0.4, SANGUE, 0.9), V.light(alto(a, 1), c, 4, 0.35, 8), treme(0.38), sangra(a, 10, f), gotas(alto(a, 1), 12); });
      fx.em(0.42, () => fx.junta(ponta, c, 0.24, 18, 1.4));
    },
    punhalada: ({ me, a, f, c }) => {
      fx.junta(ponta, c, 0.14, 10, 0.5);
      fx.em(0.18, () => (fx.lanca(alto(me, 1).addScaledVector(f, 0.2), f, "#ffffff", 2.1, 0.22, 0.2), fx.lanca(alto(me, 1).addScaledVector(f, 0.1), f, c, 2.6, 0.42, 0.26), acerta(a, c, 1, true), sangra(a, 9, f, 4), V.light(alto(a, 1), c, 3, 0.22, 6), treme(0.3)));
    },
    "sangue-frio": ({ me, p, c }) => {
      fx.em(0.2, () => { for (let i = 0; i < 18; i++) fx.em(i * 0.018, () => { const w = rnd() * 6.28; V.spark({ pos: v(me.x + cos(w) * 0.8, 1.6, me.z + sin(w) * 0.8), vel: v(-cos(w) * 0.7, -1.3, -sin(w) * 0.7), color: "#ffffff", color2: c, life: 0.6, size: 3, drag: 1 }); }); });
      fx.em(0.58, () => (fx.brasao(me, "@sangue-frio", c, 1, 0.56), fx.glifo(p, "@sangue-frio", c, 1.15, 0.9, { follow: me, gira: -0.6 }), V.ring(p, 1.7, 0.4, c, 0.2), V.light(alto(p, 1.3), c, 2.6, 0.4, 6)));
    },
    "hora-certa": ({ me, p, c }) => {
      fx.em(0.14, () => fx.brasao(me, "adaga", c, 0.6, 0.4));
      fx.em(0.5, () => (fx.glifo(p, "ampulheta", c, 1.35, 1.1, { follow: me, gira: 0.3 }), V.ring(p, 3.2, 0.5, c, 0.15), V.ring(p, 2.2, 0.4, "#ffffff", 0.15), V.light(alto(p, 1.2), c, 3, 0.4, 8), fx.sobe(me, c, 16, 0.7, 1.8)));
    },
  };
}
// o que fica no corpo enquanto o efeito dura
export function auraLadino(id: string, me: V3, dt: number, { fx, V, ponta }: Mesa) {
  const ch = (n: number) => rnd() < dt * n;
  if (id === "lamina-verde" && ch(3)) V.puff({ pos: ponta(), vel: v(0, -0.2, 0), color: VERDE, color2: "#3f7a1c", life: 0.5, size: 2.8, drag: 0.4, gravity: 5 });
  if (id === "sangue-frio" && ch(1.6)) V.spark({ pos: ponta(), vel: v(0, 0.25, 0), color: "#ffffff", color2: "#7ab8ff", life: 0.5, size: 3, drag: 1 });
  if (id === "corpo-mole" && ch(9)) { const a = rnd() * 6.28; fx.lua(me, a, "#b8f0e0", { r: 0.7, de: -35, ate: 35, y: 0.4 + rnd() * 1.1, larg: 0.1, dur: 0.3, follow: me }); }
  if (id === "hora-certa" && ch(12)) fx.sobe(me, "#ffd06a", 1, 0.6, 1.5);
  if (id === "por-um-triz" && ch(7)) { const a = rnd() * 6.28; V.spark({ pos: v(me.x + cos(a) * 0.55, 0.4 + rnd() * 1.2, me.z + sin(a) * 0.55), vel: v(-sin(a) * 1.4, 0, cos(a) * 1.4), color: "#ffffff", color2: "#ffe28a", life: 0.35, size: 3.2, drag: 1.5 }); }
}
// pegou desprevenido: risco roxo pelas costas
export function pelasCostas(p: V3, { fx, V }: Mesa) {
  const a = rnd() * 6.28;
  fx.jorro(alto(p, 1.1), "#b8a0ff", 6, 3), V.ring(alto(p, 0), 0.9, 0.22, "#b8a0ff", 0.9, 0.5), fx.lanca(v(p.x + cos(a) * 0.7, 1.5, p.z + sin(a) * 0.7), v(-cos(a), -0.6, -sin(a)), "#d8c8ff", 1.6, 0.16, 0.2);
}
// passou de raspão
export function passouRaspando(me: V3, b: V3, { fx, V, treme }: Mesa) {
  const c = "#ffe28a", d = b.clone().sub(me).setY(0).normalize();
  fx.lanca(alto(b, 1.3), v(-d.x, -0.15, -d.z), c, 2.4, 0.22, 0.24), V.ring(alto(me, 0), 1.5, 0.35, c, 0.8), fx.brasao(b.clone(), "@por-um-triz", c, 0.9, 0.5), fx.nevoa(alto(me, 0.6), "#fff0c0", "#d0a850", 9, 1, 7, { r: 0.3, life: 0.5 }), treme(0.2);
}
