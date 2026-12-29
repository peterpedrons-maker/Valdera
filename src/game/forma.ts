// FORMA: a peça que desenha contorno. Bola, cone e caixa somados sempre deixam cara de boneco montado; aqui o corpo nasce de uma linha
// (a espinha, a perna, o focinho) com a secção desenhada em cada ponto dela: meia-largura, altura pra cima, altura pra baixo e quina.
// Músculo, costela, dobra e placa da barriga são relevo na própria superfície (`rel`), e a cor pode mudar ao longo dela (`cor`).
type V3 = [number, number, number];
export interface Forma {
  kind: "forma";
  pts: number[][]; // [x, y, z, largura, pra cima, pra baixo, quina (2 = oval, 3 = quase caixa)]
  up?: V3; // pra onde é "cima" da secção (padrão: y; perna usa z, a frente)
  rel?: (t: number, a: number) => number; // relevo em t (0..1 na linha) e a (0 = em cima, ±PI = embaixo)
  cor?: (t: number, a: number) => string | undefined;
  folga?: number; // maior relevo pra fora
  e?: number; // escala do relevo
  color: string; k?: number; paint?: boolean; sub?: boolean;
  q?: Pronta;
}
interface Pronta { n: number; c: Float64Array; s: [number, number, number, number]; min: V3; max: V3; al: Float64Array }
const PASSO = 4, CH = 16; // x y z w hu hd n  S(3) U(3) T(3)
const sq = Math.sqrt, ab = Math.abs;

export function pronta(p: Forma): Pronta {
  if (p.q) return p.q;
  const P = p.pts, N = (P.length - 1) * PASSO, c = new Float64Array((N + 1) * CH), up = p.up ?? [0, 1, 0], g = (i: number, k: number) => P[Math.max(0, Math.min(P.length - 1, i))][k] ?? (k === 6 ? 2 : 0);
  for (let i = 0; i <= N; i++) {
    const j = Math.min(P.length - 2, Math.floor(i / PASSO)), t = i / PASSO - j;
    for (let k = 0; k < 7; k++) {
      const b = g(j, k), d = g(j + 1, k), a = j ? g(j - 1, k) : 2 * b - d, e = j + 2 < P.length ? g(j + 2, k) : 2 * d - b;
      let v = 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
      if (k > 2) v = Math.max(k === 6 ? 1.4 : 0.0025, v);
      c[i * CH + k] = v;
    }
  }
  const min: V3 = [1e9, 1e9, 1e9], max: V3 = [-1e9, -1e9, -1e9], fo = (p.folga ?? 0) * (p.e ?? 1);
  for (let i = 0; i <= N; i++) {
    const o = i * CH, a = Math.max(0, i - 1) * CH, b = Math.min(N, i + 1) * CH;
    let x = c[b] - c[a], y = c[b + 1] - c[a + 1], z = c[b + 2] - c[a + 2], l = sq(x * x + y * y + z * z) || 1;
    (x /= l), (y /= l), (z /= l);
    let sx = up[1] * z - up[2] * y, sy = up[2] * x - up[0] * z, sz = up[0] * y - up[1] * x;
    l = sq(sx * sx + sy * sy + sz * sz);
    if (l < 1e-4) (sx = 1), (sy = 0), (sz = 0), (l = 1);
    (sx /= l), (sy /= l), (sz /= l);
    c.set([sx, sy, sz, y * sz - z * sy, z * sx - x * sz, x * sy - y * sx, x, y, z], o + 7);
    const r = Math.max(c[o + 3], c[o + 4], c[o + 5]) + fo;
    for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k], c[o + k] - r)), (max[k] = Math.max(max[k], c[o + k] + r));
  }
  const m: V3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  let R = 0;
  for (let i = 0; i <= N; i++) { const o = i * CH; R = Math.max(R, sq((c[o] - m[0]) ** 2 + (c[o + 1] - m[1]) ** 2 + (c[o + 2] - m[2]) ** 2) + Math.max(c[o + 3], c[o + 4], c[o + 5]) + fo); }
  // alcance de cada ponto desenhado: a maior secção da vizinhança mais a distância até o ponto do lado
  const al = new Float64Array(P.length);
  for (let j = 0; j < P.length; j++) { const o = j * PASSO * CH; for (let i = Math.max(0, (j - 1) * PASSO); i <= Math.min(N, (j + 1) * PASSO); i++) { const u = i * CH, l = sq((c[u] - c[o]) ** 2 + (c[u + 1] - c[o + 1]) ** 2 + (c[u + 2] - c[o + 2]) ** 2); al[j] = Math.max(al[j], (l <= 0 ? 0 : l * 0.5) + Math.max(c[u + 3], c[u + 4], c[u + 5]) + fo); } }
  return (p.q = { n: N, c, s: [m[0], m[1], m[2], R], min, max, al });
}
// posição na forma: t, ângulo e distância até a superfície lisa
const R = { t: 0, a: 0, d: 0, longe: false };
function mede(p: Forma, x: number, y: number, z: number, longe = 1e9) {
  const { n, c, al } = p.q ?? pronta(p);
  let bd = 1e18, bi = 0, bf = 0, perto = 0;
  // primeiro só os pontos desenhados, depois os trechos em volta do mais próximo
  for (let i = 0; i <= n; i += PASSO) { const o = i * CH, dx = x - c[o], dy = y - c[o + 1], dz = z - c[o + 2], d = dx * dx + dy * dy + dz * dz; if (d < bd) (bd = d), (perto = i); }
  // longe da pele basta saber que está longe
  if (longe < 1e8) { const v = sq(bd) - al[perto / PASSO]; if (v > longe) { (R.d = v), (R.longe = true); return R; } }
  R.longe = false;
  bd = 1e18;
  for (let i = Math.max(0, perto - PASSO), e = Math.min(n, perto + PASSO); i < e; i++) {
    const o = i * CH, q = o + CH, ex = c[q] - c[o], ey = c[q + 1] - c[o + 1], ez = c[q + 2] - c[o + 2], px = x - c[o], py = y - c[o + 1], pz = z - c[o + 2], l2 = ex * ex + ey * ey + ez * ez || 1e-9;
    let f = (px * ex + py * ey + pz * ez) / l2;
    f = f < 0 ? 0 : f > 1 ? 1 : f;
    const dx = px - ex * f, dy = py - ey * f, dz = pz - ez * f, d = dx * dx + dy * dy + dz * dz;
    if (d < bd) (bd = d), (bi = i), (bf = f);
  }
  const o = bi * CH, q = o + CH, g = 1 - bf;
  const vx = x - c[o] * g - c[q] * bf, vy = y - c[o + 1] * g - c[q + 1] * bf, vz = z - c[o + 2] * g - c[q + 2] * bf;
  const lx = vx * (c[o + 7] * g + c[q + 7] * bf) + vy * (c[o + 8] * g + c[q + 8] * bf) + vz * (c[o + 9] * g + c[q + 9] * bf), ly = vx * (c[o + 10] * g + c[q + 10] * bf) + vy * (c[o + 11] * g + c[q + 11] * bf) + vz * (c[o + 12] * g + c[q + 12] * bf);
  const w = c[o + 3] * g + c[q + 3] * bf, hu = c[o + 4] * g + c[q + 4] * bf, hd = c[o + 5] * g + c[q + 5] * bf, h = ly > 0 ? hu : hd, e = c[o + 6] * g + c[q + 6] * bf;
  // passou da ponta: fecha redondo
  const fim = (bi === 0 && bf === 0) || (bi === n - 1 && bf === 1), ax = fim ? vx * c[o + 13] + vy * c[o + 14] + vz * c[o + 15] : 0, cap = Math.min(w, hu, hd) * 0.9;
  const X = ab(lx) / w, Y = ab(ly) / h, Z = ab(ax) / cap;
  let f: number, gx: number, gy: number, gz: number;
  if (e < 2.02 && e > 1.98) (f = sq(X * X + Y * Y + Z * Z)), (gx = X / w), (gy = Y / h), (gz = Z / cap);
  else { const s = X ** e + Y ** e + Z ** e; (f = s ** (1 / e)), (gx = X ** (e - 1) / w), (gy = Y ** (e - 1) / h), (gz = Z ** (e - 1) / cap); }
  if (f < 1e-6) R.d = -Math.min(w, h);
  else { const k = e < 2.02 && e > 1.98 ? 1 / f : f ** (1 - e); R.d = (f - 1) / (sq(gx * gx + gy * gy + gz * gz) * k); }
  (R.t = (bi + bf) / n), (R.a = Math.atan2(lx, ly));
  return R;
}
export function sdForma(p: Forma, x: number, y: number, z: number) {
  const r = mede(p, x, y, z, 0.06);
  if (r.longe || !p.rel) return r.d * 0.92;
  const fo = (p.folga ?? 0.03) * (p.e ?? 1);
  // longe da pele o relevo não muda nada: economiza a conta
  return (r.d > fo * 3 ? r.d - fo : r.d - p.rel(r.t, r.a) * (p.e ?? 1)) * 0.88;
}
export function corForma(p: Forma, x: number, y: number, z: number) {
  if (!p.cor) return p.color;
  const r = mede(p, x, y, z);
  return p.cor(r.t, r.a) ?? p.color;
}
export const forma = (pts: number[][], color: string, k = 0.03, o: Partial<Forma> = {}): Forma => ({ kind: "forma", pts, color, k, ...o });
export const moveForma = (p: Forma, o: V3): Forma => ({ ...p, pts: p.pts.map((v) => [v[0] + o[0], v[1] + o[1], v[2] + o[2], ...v.slice(3)]), q: undefined });
export const cresceForma = (p: Forma, k: number): Forma => ({ ...p, pts: p.pts.map((v) => [...v.slice(0, 6).map((n) => n * k), ...v.slice(6)]), e: (p.e ?? 1) * k, q: undefined });
export const espelhaForma = (p: Forma): Forma => ({ ...p, pts: p.pts.map((v) => [-v[0], ...v.slice(1)]), rel: p.rel && ((t, a) => p.rel!(t, -a)), cor: p.cor && ((t, a) => p.cor!(t, -a)), q: undefined });

// ---- pincéis de relevo
const g1 = (v: number) => Math.exp(-v * v);
// calombo (ou cova, com amp negativo) em (t, a), igual dos dois lados
export const calo = (t0: number, a0: number, lt: number, la: number, amp: number) => (t: number, a: number) => amp * g1((t - t0) / lt) * g1((ab(a) - a0) / la);
// placas da barriga: uma por cima da outra, como telha, só por baixo
export const placas = (n: number, amp: number, a0 = 2.35) => (t: number, a: number) => { const m = Math.min(1, Math.max(0, (ab(a) - a0) / 0.18)); if (!m) return 0; const f = t * n - Math.floor(t * n); return amp * m * (f < 0.82 ? 0.25 + 0.92 * f : 1 - (f - 0.82) * 4.2); };
export const soma = (...l: ((t: number, a: number) => number)[]) => (t: number, a: number) => { let s = 0; for (const f of l) s += f(t, a); return s; };
