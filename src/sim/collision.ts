// Obstáculos circulares (árvores, pedras, água, construções) numa grade espacial, pra que a
// colisão e a escolha de lugares livres continuem rápidas com milhares de obstáculos.

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

const CELL = 8;
const key = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);

export class ObstacleGrid {
  private cells = new Map<number, Obstacle[]>();
  private maxR = 0;
  count = 0;

  add(o: Obstacle) {
    const k = key(Math.floor(o.x / CELL), Math.floor(o.z / CELL));
    let c = this.cells.get(k);
    if (!c) this.cells.set(k, (c = []));
    c.push(o);
    this.maxR = Math.max(this.maxR, o.r);
    this.count++;
  }

  // lugar reservado: fecha enquanto o cenário é plantado e abre no fim (chão das casas em que se entra)
  tira(o: Obstacle) {
    const c = this.cells.get(key(Math.floor(o.x / CELL), Math.floor(o.z / CELL))), i = c ? c.indexOf(o) : -1;
    if (i >= 0) c!.splice(i, 1), this.count--;
  }

  // chama fn pra cada obstáculo que pode encostar num círculo (x, z, r)
  near(x: number, z: number, r: number, fn: (o: Obstacle) => void) {
    const R = r + this.maxR;
    const i0 = Math.floor((x - R) / CELL), i1 = Math.floor((x + R) / CELL);
    const j0 = Math.floor((z - R) / CELL), j1 = Math.floor((z + R) / CELL);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const c = this.cells.get(key(i, j));
        if (c) for (const o of c) fn(o);
      }
  }

  free(x: number, z: number, r: number, pad = 0): boolean {
    let ok = true;
    this.near(x, z, r + pad, (o) => {
      if (ok && Math.hypot(o.x - x, o.z - z) < o.r + r + pad) ok = false;
    });
    return ok;
  }

  // empurra um ponto pra fora de todos os obstáculos que ele invadiu
  push(p: { x: number; z: number }, r: number) {
    this.near(p.x, p.z, r, (o) => {
      const dx = p.x - o.x, dz = p.z - o.z;
      const d = Math.hypot(dx, dz);
      const min = o.r + r;
      if (d < min && d > 1e-4) {
        p.x += (dx / d) * (min - d);
        p.z += (dz / d) * (min - d);
      }
    });
  }
}

// quadrados onde dá pra chegar andando a partir de um ponto (mesma regra de quina do passo): canto
// fechado vira parede, e ninguém nasce preso nele
export function flood(free: (i: number, j: number) => boolean, S: number, si: number, sj: number): Uint8Array {
  const ok = new Uint8Array(S * S), out = new Uint8Array(S * S), q = [sj * S + si];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) ok[j * S + i] = free(i, j) ? 1 : 0;
  out[q[0]] = 1;
  while (q.length) {
    const k = q.pop()!, i = k % S, j = (k - i) / S;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const x = i + di, z = j + dj, n = z * S + x;
        if (x < 0 || z < 0 || x >= S || z >= S || !ok[n] || out[n]) continue;
        if (di && dj && !ok[j * S + x] && !ok[z * S + i]) continue;
        out[n] = 1;
        q.push(n);
      }
  }
  return out;
}
