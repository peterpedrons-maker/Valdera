import { CAVERNA_X, FAIXA, faixaDe } from "./data/faixas";
import type { TileMap } from "./tiles";

// Caminho comprido (clique no mapa, do outro lado do Vale): A* sobre tabelas fixas de um mapa inteiro, sem criar um objeto por
// quadrado. A fila é por custo inteiro (reto 20, diagonal 29), em 64 baldes que se reaproveitam. As tabelas só nascem no primeiro uso.
const L = 1024, M = L >> 1, RETO = 20, DIAG = 29, BALDES = 64;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
let custo: Int32Array | null = null, veio: Uint8Array, casa: Uint8Array; // casa: 0 não olhou, 1 livre, 2 fechado, 3 livre dentro de casa

export function rota(map: TileMap, cheio: (x: number, z: number) => boolean, sx: number, sz: number, tx: number, tz: number, near: number): [number, number][] {
  if (!custo) (custo = new Int32Array(L * L)), (veio = new Uint8Array(L * L)), (casa = new Uint8Array(L * L));
  const g = custo, cave = sx >= CAVERNA_X, ox = (cave ? (sx + tx) >> 1 : 0) - M, oz = (cave ? (sz + tz) >> 1 : -faixaDe(sz) * FAIXA) - M;
  const X = sx - ox, Z = sz - oz, U = tx - ox, V = tz - oz;
  if (Math.min(X, Z, U, V) < 1 || Math.max(X, Z, U, V) > L - 2) return [];
  g.fill(1e9), casa.fill(0);
  const olha = (x: number, z: number, o: number) => (casa[o] = map.blocked(x + ox, z + oz) ? 2 : map.casa?.(x + ox, z + oz) ? 3 : 1);
  const h = (x: number, z: number) => { const a = Math.abs(x - U), b = Math.abs(z - V); return a > b ? a * RETO + b * 9 : b * RETO + a * 9; };
  const praPassagem = !!map.portal?.(tx, tz), fila: number[][] = Array.from({ length: BALDES }, () => []);
  const o0 = Z * L + X; let f = h(X, Z), n = 1, perto = o0, hp = f;
  g[o0] = 0, fila[f % BALDES].push(o0);
  while (n) {
    const q = fila[f % BALDES];
    if (!q.length) { f++; continue; }
    const o = q.pop()!, x = o % L, z = (o - x) / L, hc = h(x, z), c = g[o];
    n--;
    if (c + hc !== f) continue; // já saiu por um caminho melhor
    if (o !== o0 && !(x === U && z === V)) {
      if (!praPassagem && map.portal?.(x + ox, z + oz)) continue; // escada e passagem só se for pra lá que se vai
      if (cheio(x + ox, z + oz)) continue;
    }
    if (hc < hp) (hp = hc), (perto = o);
    if (Math.max(Math.abs(x - U), Math.abs(z - V)) <= near) { perto = o; break; }
    if (x < 1 || z < 1 || x > L - 2 || z > L - 2) continue;
    const dentro = casa[o] === 3;
    for (let d = 0; d < 8; d++) {
      const x1 = x + DX[d], z1 = z + DZ[d], p = z1 * L + x1, k = c + (d > 3 ? DIAG : RETO);
      if (g[p] <= k || (casa[p] || olha(x1, z1, p)) === 2) continue;
      // diagonal não corta a quina de dois obstáculos
      if (d > 3 && (casa[z * L + x1] || olha(x1, z, z * L + x1)) === 2 && (casa[z1 * L + x] || olha(x, z1, z1 * L + x)) === 2) continue;
      if (dentro && map.passa && !map.passa(x + ox, z + oz, x1 + ox, z1 + oz)) continue;
      g[p] = k, veio[p] = d, n++;
      fila[(k + h(x1, z1)) % BALDES].push(p);
    }
  }
  const out: [number, number][] = [];
  for (let o = perto; o !== o0; ) { const x = o % L, z = (o - x) / L, d = veio[o]; out.push([x + ox, z + oz]), (o = (z - DZ[d]) * L + x - DX[d]); }
  return out.reverse();
}
