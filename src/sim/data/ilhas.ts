import { MEIO } from "./faixas";
import { tabela } from "./grade";
import type { Mapa } from "./passagens";
import type { P2 } from "./tracado";

// Os cinco mapas ao norte do Vale nasceram com 260 m de lado e cresceram pra 780. Cada lugar antigo é uma ILHA: um disco nas medidas
// de quando nasceu, que mudou de endereço inteiro, sem esticar (construções, gente, casas, notas e caminhos de dentro continuam nas
// medidas antigas). O que fica entre as ilhas é três vezes maior. Coisa nova se escreve direto nas medidas novas.
//   leva  = medida antiga → nova      volta = medida nova → antiga      desl = quanto uma ilha andou
export const ESCALA = 3;
export interface Ilha { id: string; x: number; z: number; r: number; dx: number; dz: number }
type Linha = [id: string, x: number, z: number, r: number, nx?: number, nz?: number]; // meio antigo, raio e, se não for o triplo, o meio novo
export class Terra {
  readonly ilhas: Ilha[];
  constructor(readonly k: number, l: Linha[]) {
    this.ilhas = l.map(([id, x, z, r, nx, nz]) => ({ id, x, z, r, dx: Math.round((nx ?? x * k) - x), dz: Math.round((nz ?? z * k) - z) }));
  }
  private em(x: number, z: number): Ilha | null {
    let b: Ilha | null = null, bd = 1;
    for (const i of this.ilhas) { const d = Math.hypot(x - i.x, z - i.z) / i.r; if (d <= bd) (bd = d), (b = i); }
    return b;
  }
  leva(x: number, z: number): P2 {
    const i = this.em(x, z);
    return i ? [x + i.dx, z + i.dz] : [x * this.k, z * this.k];
  }
  desl(id: string): P2 {
    const i = this.ilhas.find((q) => q.id === id)!;
    return [i.dx, i.dz];
  }
  // conta que pinta o mapa (mata, bioma, flor), escrita nas medidas antigas: na ilha, igual; fora, três vezes maior; na beira, mistura
  campo(f: (x: number, z: number) => number): (x: number, z: number) => number {
    if (this.k === 1) return f;
    return (X, Z) => {
      let s = 0, v = 0;
      for (const i of this.ilhas) {
        const d = Math.hypot(X - i.dx - i.x, Z - i.dz - i.z) - i.r;
        if (d > 16) continue;
        const w = Math.max(1e-6, Math.min(1, 1 - d / 16));
        (s += w), (v += w * f(X - i.dx, Z - i.dz));
      }
      return s >= 1 ? v / s : v + (1 - s) * f(X / this.k, Z / this.k);
    };
  }
  // conta de desenho miúdo (ondinha da margem, sorteio de moita): na ilha, a mesma de antes; fora, corre solta, sem esticar
  mistura(f: (x: number, z: number) => number): (x: number, z: number) => number {
    if (this.k === 1) return f;
    return (X, Z) => {
      for (const i of this.ilhas) {
        const d = Math.hypot(X - i.dx - i.x, Z - i.dz - i.z) - i.r;
        if (d > 12) continue;
        const w = Math.min(1, 1 - d / 12);
        return w >= 1 ? f(X - i.dx, Z - i.dz) : w * f(X - i.dx, Z - i.dz) + (1 - w) * f(X, Z);
      }
      return f(X, Z);
    };
  }
  // o que fica na redondeza de uma ilha (poço, aterro) vai com ela, mesmo de fora do disco
  junto(x: number, z: number): P2 {
    let b = this.ilhas[0], bd = 1e9;
    for (const i of this.ilhas) { const d = Math.hypot(x - i.x, z - i.z) - i.r; if (d < bd) (bd = d), (b = i); }
    return [x + b.dx, z + b.dz];
  }
  // conta que só existe dentro das ilhas (terreiro)
  nasIlhas(f: (x: number, z: number) => number): (x: number, z: number) => number {
    if (this.k === 1) return f;
    return (X, Z) => {
      let v = 0;
      for (const i of this.ilhas) if (Math.hypot(X - i.dx - i.x, Z - i.dz - i.z) < i.r + 6) v = Math.max(v, f(X - i.dx, Z - i.dz));
      return v;
    };
  }
}
// linha comprida (estrada, ribeirão, canal) que passa por dentro de ilhas: em cada trecho [de, até] ela é a linha antiga, andada junto
// com a ilha; entre um trecho e outro as duas continuam e se misturam macio. Trechos em ordem crescente
export type Trecho = [de: number, ate: number, dArg: number, dVal: number];
export function emenda(f: (t: number) => number, l: Trecho[]): (t: number) => number {
  const v = ([, , a, d]: Trecho, t: number) => f(t - a) + d;
  return tabela((t) => {
    let i = 0;
    while (i + 1 < l.length && t > l[i][1]) i++;
    if (!i || t >= l[i][0]) return v(l[i], t);
    const u = (t - l[i - 1][1]) / (l[i][0] - l[i - 1][1]), s = u * u * (3 - 2 * u);
    return v(l[i - 1], t) * (1 - s) + v(l[i], t) * s;
  });
}

export const ILHAS: Record<Mapa, Terra> = {
  vale: new Terra(1, []),
  estrada: new Terra(ESCALA, [
    ["posto", 2, 100, 48, 2, 360], // com a chegada do Vale
    ["vala", -62, 88, 23], ["pasto", 66, 98, 36], ["forca", 10, 42, 24], ["arcos", 88, 47, 40], ["caravana", -70, 34, 20], ["mina", -107, 55, 19],
    ["aterro", 11, 20, 14, 34, 60], ["olaria", 64, -2, 22, 192, 10], ["canil", -92, -22, 21], ["pedagio", -12, -31, 21], ["ninho", 101, -67, 26], ["curral", -46, -70, 21],
    ["quadrilha", 44, -78, 23], ["forte", -84, -106, 29], ["norte", 4, -124, 22, 4, -384], ["leste", 128, 8, 20, 388, 24],
  ]),
  morro: new Terra(ESCALA, [
    ["pouso", 1, 100, 48, 1, 360], // com a chegada da Estrada Velha
    ["cabras", -57, 91, 25], ["texugos", 62, 92, 20], ["pomar", 62, 44, 22], ["encosta", -82, 47, 25], ["nova", -62, 4, 47], ["cozinha", 48, -3, 19], ["fundas", 102, 2, 21],
    ["baixo", -53, -46, 29], ["casario", 51, -52, 25], ["monte", -102, -72, 20], ["tambores", 95, -82, 26], ["cima", -12, -96, 44, -36, -290], ["intendente", 31, 22, 11], ["grilhoes", 15, -25, 10, 34, -92], ["fortim", 109, 63, 21],
  ]),
  baixada: new Terra(ESCALA, [
    ["porteira", -98, 66, 34, -358, 190], // com a chegada da Estrada Velha
    ["roca", -58, 96, 19], ["viveiro", -46, 34, 34], ["aboboral", -14, 88, 17], ["curral", 42, 98, 19], ["casas", 36, 52, 21], ["moinho", 92, 66, 19], ["praca", 2, 8, 28], ["vala", 88, 4, 18], ["leste", 128, 4, 13, 388, 12],
    ["milharal", -78, -20, 19], ["igreja", -14, -44, 23], ["cemiterio", 66, -60, 21], ["covas", -56, -82, 21], ["figueira", -104, -64, 15], ["ultima", -1, -114, 18], ["muro", -3, 114, 14],
  ]),
  breu: new Terra(ESCALA, [
    ["pouso", -98, 46, 42, -358, 126], // com a chegada da Baixada
    ["resineiro", -62, 84, 18], ["cumbucas", -22, 90, 18], ["fornos", 40, 88, 19], ["serraria", 90, 108, 20], ["toca", -84, 8, 20], ["pinguela", 94, 46, 17], ["derrubada", 44, 40, 21], ["roda", -40, -14, 17], ["oco", -82, -34, 17],
    ["rancho", 50, 3, 19], ["veu", -52, -70, 17], ["mae", 8, -34, 20], ["casulos", 108, -58, 24], ["torre", 2, -112, 24], ["sul", 0, 122, 26, 0, 382], // com a descida pro Brejo
  ]),
  brejo: new Terra(ESCALA, [
    ["norte", -5, -122, 24, -5, -382], // com a chegada da Mata do Breu
    ["porto", 58, -78, 42], ["arrozal", -46, -92, 18], ["talhas", -92, -70, 17], ["curral", 92, -38, 17], ["varal", -46, -44, 17], ["eira", 44, -30, 17], ["canoas", -92, -14, 18], ["alambique", 96, 12, 17],
    ["varzea", -46, 17, 22], ["jangada", 48, 30, 18], ["tanques", -94, 50, 18], ["coreto", 62, 72, 17], ["dique", -38, 92, 19], ["sul", 24, 106, 36, 28, 366], // comporta e moinho
  ]),
  altamonte: new Terra(1, []), // nasceu grande
  ferrovale: new Terra(1, []),
  floresta: new Terra(1, []),
  salinas: new Terra(1, []),
  passo: new Terra(1, []),
  garganta: new Terra(1, []),
};
// lugar antigo de um mapa, em quadrados do mundo
export const noMundo = (m: Mapa, x: number, lz: number): P2 => { const [X, Z] = ILHAS[m].leva(x, lz); return [Math.round(X), Math.round(Z) + MEIO[m]]; };
