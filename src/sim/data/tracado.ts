import type { RoadKind } from "./vale";

// Caminhos de um mapa: a estrada principal (uma curva em função de z) e as voltas, que são linhas suaves por pontos.
// A distância até a borda da volta mais perto fica pronta numa grade de meio metro (`res` pontos por metro), só em volta de cada trecho.
export type P2 = [number, number];
export interface Volta { kind: RoadKind; w: number; p: P2[] }
export interface Caminho { d: number; w: number; kind: RoadKind }
const liso = (p: P2[]): P2[] => {
  const g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))], o: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    const q = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
    o.push([q(0), q(1)]);
  }
  return o.push(p[p.length - 1]), o;
};
// ponta de caminho que parou a poucos metros de outro caminho vai até ele. Quem termina longe de todos (mais de `max`) é fim de linha de propósito
export function amarra(voltas: Volta[], half: number, max: number, estrada?: (lz: number) => number, fim = -1e9): Volta[] {
  const l = voltas.map((v) => liso(v.p)), dentro = ([x, z]: P2) => Math.abs(x) < half - 5 && Math.abs(z) < half - 5;
  if (estrada) { const r: P2[] = []; for (let z = Math.max(-half, fim); z <= half; z += 2) r.push([estrada(z), z]); l.push(r); }
  return voltas.map((v, i) => {
    const p = [...v.p];
    for (const comeco of [true, false]) {
      const q = comeco ? p[0] : p[p.length - 1];
      let bd = max, b: P2 | null = null;
      if (dentro(q)) l.forEach((r, j) => { if (j !== i) for (const s of r) { const d = Math.hypot(s[0] - q[0], s[1] - q[1]); if (d < bd) (bd = d), (b = s); } });
      if (b && bd > 2.4) comeco ? p.unshift(b) : p.push(b);
    }
    return { ...v, p };
  });
}
export function tracado(voltas: Volta[], half: number, cz: number, estrada: { x: (lz: number) => number; w: number; fim?: number; sul?: number }, res = 2) {
  const DN = half * 2 * res, dist = new Float32Array(DN * DN).fill(9), tipo = new Uint8Array(DN * DN);
  voltas.forEach((v, vi) => {
    const pts: P2[] = [], p = v.p, g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++)
      for (let k = 0; k < 14; k++) {
        const t = k / 14, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
        const q = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
        pts.push([q(0), q(1)]);
      }
    pts.push(p[p.length - 1]);
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      for (let j = Math.max(0, Math.floor((Math.min(az, bz) - 8 + half) * res)); j < Math.min(DN, (Math.max(az, bz) + 8 + half) * res); j++)
        for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - 8 + half) * res)); i < Math.min(DN, (Math.max(ax, bx) + 8 + half) * res); i++) {
          const x = i / res - half, z = j / res - half, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
          const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - v.w;
          if (d < dist[j * DN + i]) (dist[j * DN + i] = d), (tipo[j * DN + i] = vi);
        }
    }
  });
  // a estrada principal também fica pronta: um ponto a cada meio metro de z
  const TN = half * 4 + 81, eixo = new Float32Array(TN); for (let i = 0; i < TN; i++) eixo[i] = estrada.x((i - 40) / 2 - half);
  const ex = (lz: number) => { const f = Math.max(0, Math.min(TN - 1.001, (lz + half) * 2 + 40)), i = Math.floor(f); return eixo[i] + (eixo[i + 1] - eixo[i]) * (f - i); };
  const caminho = (x: number, z: number): Caminho => {
    const lz = z - cz, passou = estrada.fim !== undefined && lz < estrada.fim;
    const best: Caminho = { d: lz > (estrada.sul ?? 1e9) ? 99 : passou ? Math.hypot(x - estrada.x(estrada.fim!), lz - estrada.fim!) : Math.abs(x - ex(lz)) * 0.93, w: estrada.w, kind: "road" };
    const fx = (x + half) * res, fz = (lz + half) * res;
    if (fx < 0 || fz < 0 || fx >= DN - 1 || fz >= DN - 1) return best;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * DN + i;
    const d = (dist[o] * (1 - u) + dist[o + 1] * u) * (1 - v) + (dist[o + DN] * (1 - u) + dist[o + DN + 1] * u) * v;
    if (d < best.d - best.w) {
      const q = voltas[tipo[o]];
      return { d: Math.max(0, d + q.w), w: q.w, kind: q.kind };
    }
    return best;
  };
  const noCaminho = (x: number, z: number, pad = 0) => {
    const r = caminho(x, z);
    return r.d < r.w + pad;
  };
  return { caminho, noCaminho };
}
