import * as THREE from "three";
import { sorte } from "./fx-heroi";
import type { VFX } from "./vfx";

// ORBE ARCANO: um mundo pequeno e pesado. Miolo escuro com um redemoinho de luz girando dentro, três aros de runas cada um no seu eixo, e lascas de cristal em
// órbita que riscam o ar. Tem o tamanho do quadrado que ele fere. Só material simples (o mesmo programa de vídeo das outras magias): nada pra compilar na hora.
const { sin, cos, PI, random: rnd, min } = Math;
const pinta = (n: number, f: (c: CanvasRenderingContext2D) => void) => { const v = document.createElement("canvas"); v.width = v.height = n; f(v.getContext("2d")!); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t; };
// redemoinho: cinco braços que se enrolam pro meio
const redemoinho = () => pinta(256, (c) => {
  c.translate(128, 128), (c.lineCap = "round");
  for (let b = 0; b < 5; b++) for (let i = 0; i < 90; i++) { const k = i / 90, a = (b / 5) * 2 * PI + k * 4.6, r = 8 + k * 104; c.fillStyle = `rgba(255,255,255,${(0.34 * (1 - k) ** 0.7 * min(1, (1 - k) * 4)).toFixed(3)})`, c.beginPath(), c.arc(cos(a) * r, sin(a) * r, 3 + 11 * sin(PI * min(1, k * 1.1)), 0, 7), c.fill(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, "rgba(255,255,255,1)"), g.addColorStop(0.35, "rgba(255,255,255,.7)"), g.addColorStop(1, "rgba(255,255,255,0)"), (c.fillStyle = g), c.fillRect(-128, -128, 256, 256);
});
// casca: escura no meio e acesa na beira, pra bola ter volume sem luz
const casca = () => pinta(256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, "rgba(26,6,58,.92)"), g.addColorStop(0.62, "rgba(48,12,104,.9)"), g.addColorStop(0.82, "rgba(150,70,240,.95)"), g.addColorStop(0.93, "rgba(240,208,255,1)"), g.addColorStop(1, "rgba(200,120,255,0)"), (c.fillStyle = g), c.fillRect(0, 0, 256, 256); });
const halo = () => pinta(128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.9], [0.3, 0.5], [0.6, 0.14], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`); c.fillStyle = g, c.fillRect(0, 0, 128, 128); });
// faixa de runas: traços de letra antiga, um atrás do outro, entre duas linhas
const runas = () => pinta(512, (c) => {
  c.clearRect(0, 0, 512, 512), (c.strokeStyle = "#fff"), (c.lineCap = "round"), (c.lineWidth = 7);
  for (const y of [22, 490]) c.beginPath(), c.moveTo(0, y), c.lineTo(512, y), c.stroke();
  const L = [[0, 0, 0, 1, 0, 0.3, 0.8, 0], [0.4, 0, 0.4, 1, 0, 0.35, 0.8, 0.65], [0, 0, 0.8, 0, 0.4, 0, 0.4, 1], [0, 1, 0.4, 0, 0.4, 0, 0.8, 1], [0, 0, 0, 1, 0.8, 0, 0.8, 1, 0, 0.5, 0.8, 0.5], [0.4, 0, 0, 0.5, 0, 0.5, 0.4, 1, 0.4, 1, 0.8, 0.5]];
  c.lineWidth = 22; for (let i = 0; i < 6; i++) { const q = L[i], x = 14 + i * 85; c.beginPath(); for (let k = 0; k < q.length; k += 4) c.moveTo(x + q[k] * 62, 110 + q[k + 1] * 290), c.lineTo(x + q[k + 2] * 62, 110 + q[k + 3] * 290); c.stroke(); }
});
let p: { casca: THREE.Texture; giro: THREE.Texture; halo: THREE.Texture; faixa: THREE.BufferGeometry; caco: THREE.BufferGeometry; runa: THREE.MeshBasicMaterial; vidro: THREE.MeshBasicMaterial } | null = null;
export const pecasDoOrbe = () => (p ??= (() => {
  const r = runas(); r.wrapS = THREE.RepeatWrapping, r.repeat.set(3, 1);
  return { casca: casca(), giro: redemoinho(), halo: halo(), faixa: new THREE.CylinderGeometry(1, 1, 0.36, 56, 1, true), caco: new THREE.OctahedronGeometry(0.075).scale(0.7, 1.9, 0.7), runa: new THREE.MeshBasicMaterial({ map: r, color: "#f4d8ff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), vidro: new THREE.MeshBasicMaterial({ color: "#f6e2ff" }) };
})());
const folha = (map: THREE.Texture, color: string, s: number, soma = true, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending })); m.scale.setScalar(s); return m; };

export interface Vivo extends THREE.Group { vive(dt: number, k: number, V: VFX): void; morre(V: VFX): void }
export function fazOrbe(cor = "#b45aff"): Vivo {
  const P = pecasDoOrbe(), g = new THREE.Group() as Vivo, R = 0.52;
  const luz = folha(P.halo, cor, R * 6.2, true, 0.6), bola = folha(P.casca, "#ffffff", R * 2.1, false), a = folha(P.giro, "#c88aff", R * 1.75), b = folha(P.giro, "#7ae0ff", R * 1.25, true, 0.85), olho = folha(P.halo, "#ffffff", R * 0.6);
  [luz, bola, a, b, olho].forEach((m, i) => ((m.renderOrder = 5 + i), g.add(m)));
  const aros = [[1.3, 0.5, 0.2, 2.6], [1.62, -0.7, 0.5, -2.0], [1.95, 0.12, -0.35, 1.5]].map(([r, x, z, v]) => { const e = new THREE.Group(), m = new THREE.Mesh(P.faixa, P.runa); m.scale.set(R * r, R * (0.7 + r * 0.35), R * r), (m.renderOrder = 12), e.add(m), e.rotation.set(x, 0, z), g.add(e); return { e, m, v }; });
  const cacos = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(P.caco, P.vidro); g.add(m); return { m, a: (i / 7) * 2 * PI, r: R * (1.75 + (i % 3) * 0.28), y: ((i * 0.37) % 1) - 0.5, v: 3.4 + (i % 3) }; });
  let t = 0, solta = 0;
  g.vive = (dt, k, V) => {
    t += dt;
    const abre = min(1, t / 0.2), e = (1 - (1 - abre) ** 3) * (1 + sin(t * 11) * 0.035); // nasce da mão e cresce
    g.scale.setScalar(0.25 + 0.75 * e);
    (a.material.rotation = -t * 5.2), (b.material.rotation = t * 7.6), olho.scale.setScalar(R * (0.6 + sin(t * 17) * 0.1)), luz.scale.setScalar(R * (6 + sin(t * 9) * 0.5));
    for (const q of aros) (q.m.rotation.y += q.v * dt), (q.e.rotation.x += dt * 0.7 * Math.sign(q.v)), (q.e.rotation.z += dt * 0.45);
    for (const q of cacos) { q.a += q.v * dt; const r = q.r * (1 + 0.12 * sin(t * 6 + q.a)); q.m.position.set(cos(q.a) * r, q.y * R * 1.5 + sin(q.a * 2) * 0.1, sin(q.a) * r), (q.m.rotation.y = q.a * 2), (q.m.rotation.z = 0.5); }
    // cada caco deixa um risco, e o chão embaixo acende e solta pó de luz
    if ((solta += dt) > 0.03) {
      solta = 0; const o = g.position;
      for (const q of cacos) if (rnd() < 0.6) V.spark({ pos: q.m.position.clone().multiplyScalar(g.scale.x).add(o), color: "#f4dcff", color2: cor, life: 0.32, size: 4.2, drag: 1 });
      for (let i = 0; i < 2; i++) { const w = rnd() * 6.28, r = 0.3 + rnd() * 0.5; V.spark({ pos: new THREE.Vector3(o.x + cos(w) * r, 0.08, o.z + sin(w) * r), vel: new THREE.Vector3(-sin(w) * 1.2, 1.3 + rnd(), cos(w) * 1.2), color: "#ffffff", color2: i ? cor : "#7ae0ff", life: 0.5, size: 4, drag: 1.2 }); }
      if (rnd() < 0.5) V.ring(new THREE.Vector3(o.x, 0, o.z), 0.95, 0.4, cor, 0.35, 0.6);
    }
    void k;
  };
  // no fim do caminho ele se fecha e estoura
  g.morre = (V) => {
    const o = g.position.clone(), c = o.clone().setY(0);
    V.light(o, cor, 8, 0.45, 8), V.ring(c, 1.5, 0.34, "#ffffff", 0.3), V.ring(c, 1.9, 0.55, cor, 0.6), V.impact(o, true, cor);
    for (let i = 0; i < 34; i++) { const w = (i / 34) * 2 * PI, s = 2.6 + rnd() * 2.6; V.spark({ pos: o.clone(), vel: new THREE.Vector3(cos(w) * s, sorte(3.4) + 0.8, sin(w) * s), color: "#ffffff", color2: i % 3 ? cor : "#7ae0ff", life: 0.4 + rnd() * 0.35, size: 6, drag: 2.4 }); }
    // os sprites têm material próprio: devolve. As peças comuns ficam
    for (const m of [luz, bola, a, b, olho]) m.material.dispose();
  };
  return g;
}
