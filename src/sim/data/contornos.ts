import { PONTOS } from "./contornos-pontos";
import type { Mapa } from "./passagens";

// O CONTORNO de cada mapa ao ar livre: a linha onde ele acaba. É uma linha só pra tudo: a mata e a serra que fecham o mapa, o que se
// pisa, o relevo e o desenho do mapa-múndi (mundo.ts) saem todos daqui. Mapa nenhum é quadrado.
// Os pontos são gerados por tools/contornos.ts, que lê o que existe em cada mapa. Coordenadas locais (z local, sul = +).
export const METADE: Record<Mapa, number> = { vale: 480, estrada: 390, morro: 390, baixada: 390, breu: 390, brejo: 390, altamonte: 390, ferrovale: 390, floresta: 390, salinas: 390, passo: 390, garganta: 390 };
// por onde se passa pro mapa vizinho: um corredor aberto até a borda da caixa (ponta de dentro, ponta de fora, meia-largura)
const CORREDOR: Record<Mapa, [number, number, number, number, number][]> = {
  vale: [[2, -452, 2, -510, 6], [0, 468, 0, 512, 16]],
  estrada: [[6, 350, -6, 430, 7], [-2, -340, 6, -430, 7], [340, 24, 430, 24, 7]],
  morro: [[0, 350, -8, 430, 7]],
  baixada: [[-340, 186, -430, 186, 7], [340, 12, 430, 12, 7], [262, -322, 262, -430, 7]],
  breu: [[-366, 120, -410, 120, 6], [2, 364, -6, 410, 7], [108, -312, 112, -430, 6]],
  brejo: [[-5, -366, -5, -410, 6]],
  altamonte: [[219, 356, 219, 430, 7], [-340, -238, -430, -238, 7]],
  ferrovale: [[214, 356, 214, 430, 7], [-330, 270, -430, 270, 7]],
  floresta: [[-40, 356, -40, 430, 7], [186, -300, 184, -430, 7]],
  salinas: [[340, 200, 430, 200, 7], [-26, 344, -26, 430, 7]],
  passo: [[60, 356, 60, 430, 7]],
  garganta: [[30, -356, 30, -430, 7]],
};
const FORA = 28;
const PASSOS: Record<Mapa, number> = { vale: 4, estrada: 4, morro: 4, baixada: 4, breu: 4, brejo: 4, altamonte: 4, ferrovale: 4, floresta: 4, salinas: 4, passo: 4, garganta: 4 }; // a conta fica pronta numa grade deste tanto de metros
const grades: Partial<Record<Mapa, Float32Array>> = {};
function pronta(id: Mapa): Float32Array {
  const PASSO = PASSOS[id], l = PONTOS[id], R = METADE[id] + FORA, S = R * 2 / PASSO + 1, g = new Float32Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = i * PASSO - R, z = j * PASSO - R;
      let d = 1e9, dentro = false;
      for (let k = 0, q = l.length - 1; k < l.length; q = k++) {
        const ax = l[q][0], az = l[q][1], bx = l[k][0], bz = l[k][1], dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = x - ax - dx * t, v = z - az - dz * t;
        d = Math.min(d, u * u + v * v);
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) dentro = !dentro;
      }
      let f = Math.sqrt(d) * (dentro ? -1 : 1);
      for (const [ax, az, bx, bz, w] of CORREDOR[id]) {
        const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        f = Math.min(f, Math.hypot(x - ax - dx * t, z - az - dz * t) - w);
      }
      g[j * S + i] = f;
    }
  return (grades[id] = g);
}
// metros pra fora do contorno (negativo: dentro do mapa)
export function fora(id: Mapa, x: number, lz: number): number {
  const g = grades[id] ?? pronta(id), PASSO = PASSOS[id], R = METADE[id] + FORA, S = R * 2 / PASSO + 1;
  const fx = Math.max(0, Math.min(S - 1.001, (x + R) / PASSO)), fz = Math.max(0, Math.min(S - 1.001, (lz + R) / PASSO)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * S + i;
  return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + S] * (1 - u) + g[o + S + 1] * u) * v;
}
const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};
// 0 … 1: a mata que fecha o mapa por fora. Mais longe do que a vista alcança não nasce nada
export const SUMIU = 24;
export const mataFora = (id: Mapa, x: number, lz: number) => { const f = fora(id, x, lz); return f > SUMIU ? 0 : ss(-1.5, 3, f); };
// 0 … 1: a serra em volta
export const serra = (id: Mapa, x: number, lz: number) => ss(-1, 27, fora(id, x, lz));
// dentro do mapa, e o tanto que ainda se pisa da beirada
export const PISA = 1.6;
export const noMapa = (id: Mapa, x: number, lz: number) => fora(id, x, lz) <= PISA;
