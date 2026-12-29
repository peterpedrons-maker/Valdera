import * as THREE from "three";
// CRISTAL: prisma de seis lados com ponta torta, face lisa e aresta clara. Massa de modelar arredonda a quina, e cristal sem quina parece vela.
// Todos saem do mesmo pé e descem um palmo abaixo do chão.
type Moita = [baixo: string, meio: string, ponta: string, n: number, alto: number, abre: number];
const MOITAS: Record<string, Moita> = {
  gelo: ["#2f78b8", "#7cc4ee", "#d8f0fc", 7, 1.05, 0.34], florgelo: ["#3a84c4", "#84caf0", "#dcf2fc", 5, 0.98, 0.5], sal: ["#c08fa0", "#ecc8d0", "#fbeef0", 6, 0.95, 0.42],
  cristal: ["#5a22a8", "#a45cec", "#ecc4ff", 6, 1.12, 0.38], ambar: ["#9a4a10", "#e08a22", "#ffd884", 5, 0.95, 0.36],
};
export const ehCristal = (id: string) => id in MOITAS;
const { sin, cos, PI, hypot } = Math;
export function moita(id: string): THREE.BufferGeometry {
  const [c0, c1, c2, n, H, abre] = MOITAS[id], pos: number[] = [], nor: number[] = [], col: number[] = [], C = [c0, c1, c2].map((c) => new THREE.Color(c)), q = new THREE.Color();
  const ac = (i: number, k = 0) => { const v = sin(i * 91.7 + k * 47.3 + n * 13.1) * 9187.3; return v - Math.floor(v); };
  const cor = (u: number, m: number) => (u < 0.5 ? q.copy(C[0]).lerp(C[1], u * 2) : q.copy(C[1]).lerp(C[2], u * 2 - 1)).multiplyScalar(m);
  const face = (p: number[][], us: number[], m: number) => {
    const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(k[0], k[1], k[2]) || 1;
    for (let i = 1; i + 1 < p.length; i++) for (const j of [0, i, i + 1]) pos.push(...p[j]), nor.push(k[0] / l, k[1] / l, k[2] / l), cor(us[j], m), col.push(q.r, q.g, q.b);
  };
  for (let i = 0; i < n; i++) {
    const meio = i === 0, g = (i / Math.max(1, n - 1)) * 2 * PI + ac(i) * 0.7, h = H * (meio ? 1 : 0.42 + ac(i, 1) * 0.34), r = (meio ? 0.15 : 0.085 + ac(i, 2) * 0.045), d = meio ? 0 : 0.12 + ac(i, 3) * 0.05, tomb = meio ? 0.05 : abre * (0.7 + ac(i, 4) * 0.6), x = sin(g) * d, z = cos(g) * d, vira = ac(i, 5) * 2, L = 6, fuste = 0.52 + ac(i, 6) * 0.16;
    const em = (k: number, u: number, e: number, sobe = 0): number[] => { const a = vira - (k / L) * 2 * PI, y = h * u + sobe, lado = tomb * (h * u); return [x + sin(g) * lado + sin(a) * r * e, y - 0.14 * (1 - u), z + cos(g) * lado + cos(a) * r * e]; };
    const alto = Array.from({ length: L }, (_, k) => (ac(i * 7 + k, 8) - 0.5) * h * 0.16), px = (ac(i, 9) - 0.5) * r * 0.9, pz = (ac(i, 10) - 0.5) * r * 0.9, t = em(0, 1, 0), topo = [t[0] + px, t[1], t[2] + pz];
    for (let k = 0; k < L; k++) {
      const j = (k + 1) % L, m = 0.84 + ((k * 2) % 3) * 0.12;
      face([em(k, 0, 0.8), em(j, 0, 0.8), em(j, fuste, 1, alto[j]), em(k, fuste, 1, alto[k])], [0, 0, 0.6, 0.6], m);
      face([em(k, fuste, 1, alto[k]), em(j, fuste, 1, alto[j]), topo], [0.62, 0.62, 1], m * 1.08);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}
