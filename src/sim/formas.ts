// Forma do golpe no chão. O jogo continua andando de quadrado em quadrado, mas o golpe não: ele é um círculo, um cone,
// uma faixa ou um anel. O desenho (game/avisos.ts) e o acerto saem da MESMA conta: leva quem está com o centro do
// quadrado dentro da forma. Assim, o que se vê é sempre o que vale.
//  arco: anel ou fatia, em volta de (x, z): de r0 a r1, virado pra `a`, com `ha` de abertura pra cada lado (PI = volta inteira)
//  faixa: reta que sai de (x, z) no rumo `a`: de f0 a f1 metros, com `hw` de meia largura
export type Forma = { k: "arco"; x: number; z: number; r0: number; r1: number; a: number; ha: number } | { k: "faixa"; x: number; z: number; a: number; f0: number; f1: number; hw: number };
export type Q = [number, number];
const { PI, abs, sin, cos, hypot, atan2, floor, ceil } = Math;

export const disco = (x: number, z: number, r: number, r0 = 0): Forma => ({ k: "arco", x, z, r0, r1: r, a: 0, ha: PI });
export const fatia = (x: number, z: number, r: number, a: number, ha: number, r0 = 0): Forma => ({ k: "arco", x, z, r0, r1: r, a, ha });
export const faixa = (x: number, z: number, a: number, f1: number, hw = 0.5, f0 = 0.5): Forma => ({ k: "faixa", x, z, a, f0, f1, hw });
// pingo do tamanho de um quadrado
export const pingo = (x: number, z: number) => disco(x, z, 0.5);

const E = 0.02; // folga: quem está em cima do risco leva
export function dentro(f: Forma, x: number, z: number): boolean {
  const i = x - f.x, j = z - f.z;
  if (f.k === "faixa") {
    const u = i * sin(f.a) + j * cos(f.a), v = i * cos(f.a) - j * sin(f.a);
    return u >= f.f0 - E && u <= f.f1 + E && abs(v) <= f.hw + E;
  }
  const r = hypot(i, j);
  if (r > f.r1 + E || r < f.r0 - E) return false;
  if (f.ha >= PI) return true;
  const d = atan2(i, j) - f.a;
  return r > 0.01 && abs(atan2(sin(d), cos(d))) <= f.ha + E;
}
const lado = (f: Forma) => ceil(f.k === "faixa" ? f.f1 + f.hw : f.r1) + 1;
// quadrados que a forma pega, tirando parede
export function quadrados(l: Forma[], fechado: (x: number, z: number) => boolean): Q[] {
  const out: Q[] = [], ja = new Set<number>();
  for (const f of l) {
    const R = lado(f), X = floor(f.x + 0.5), Z = floor(f.z + 0.5);
    for (let x = X - R; x <= X + R; x++) for (let z = Z - R; z <= Z + R; z++) {
      const k = x * 100003 + z;
      if (ja.has(k) || !dentro(f, x, z) || fechado(x, z)) continue;
      ja.add(k), out.push([x, z]);
    }
  }
  return out;
}
