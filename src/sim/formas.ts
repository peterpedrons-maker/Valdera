// Forma do golpe no chão. O jogo continua andando de quadrado em quadrado, mas o golpe não: ele é um círculo, um cone,
// uma faixa ou um anel. O desenho (game/avisos.ts) e o acerto saem da MESMA conta: leva quem está com o centro do
// quadrado dentro da forma. Assim, o que se vê é sempre o que vale.
//  arco: anel ou fatia, em volta de (x, z): de r0 a r1, virado pra `a`, com `ha` de abertura pra cada lado (PI = volta inteira)
//  faixa: reta que sai de (x, z) no rumo `a`: de f0 a f1 metros, com `hw` de meia largura
//  b: beirada recortada (só chefe, data/marcas.ts). O recorte sai sempre pra fora do risco liso, e conta no acerto
export type Forma = ({ k: "arco"; x: number; z: number; r0: number; r1: number; a: number; ha: number } | { k: "faixa"; x: number; z: number; a: number; f0: number; f1: number; hw: number }) & { b?: Borda };
export const BORDA = { lisa: 0, dente: 1, teia: 2, chama: 3, petala: 4, cristal: 5, racha: 6, onda: 7, espinho: 8 } as const;
export type Borda = (typeof BORDA)[keyof typeof BORDA];
// recorte de 0 a 1 no ponto `t` (em dentes). A mesma conta está em GLSL logo abaixo
const tri = (t: number) => 1 - Math.abs(2 * (t - Math.floor(t)) - 1);
export function recorte(b: Borda | undefined, t: number): number {
  switch (b) {
    case 1: return Math.max(0, Math.min(1, Math.sin(t * 6.28318) * 2.5 + 0.5));
    case 2: return Math.abs(Math.cos(t * 3.14159)) ** 3;
    case 3: { const f = t - Math.floor(t); return f * f; }
    case 4: return Math.abs(Math.sin(t * 3.14159));
    case 5: return tri(t);
    case 6: return tri(t) * 0.55 + tri(t * 2.7 + 0.3) * 0.45;
    case 7: return 0.5 + 0.5 * Math.sin(t * 6.28318);
    case 8: return tri(t) ** 4;
  }
  return 0;
}
// uma saída só, de propósito: com um `return` por beirada o compilador do Windows entrava em laço, caía e levava a placa de vídeo junto
export const RECORTE_GLSL = `
float triF(float t) { return 1.0 - abs(2.0 * fract(t) - 1.0); }
float recorte(float b, float t) {
  float c = triF(t), f = fract(t), s = sin(t * 6.28318), h = 0.0;
  if (b > 0.5 && b < 1.5) h = clamp(s * 2.5 + 0.5, 0.0, 1.0);
  else if (b > 1.5 && b < 2.5) { float q = abs(cos(t * 3.14159)); h = q * q * q; }
  else if (b > 2.5 && b < 3.5) h = f * f;
  else if (b > 3.5 && b < 4.5) h = abs(sin(t * 3.14159));
  else if (b > 4.5 && b < 5.5) h = c;
  else if (b > 5.5 && b < 6.5) h = c * 0.55 + triF(t * 2.7 + 0.3) * 0.45;
  else if (b > 6.5 && b < 7.5) h = 0.5 + 0.5 * s;
  else if (b > 7.5) h = c * c * c * c;
  return h;
}`;
export const ALTO = 0.24; // quanto o recorte sai do risco, em metros
export const dentes = (f: Forma) => (f.k === "arco" ? Math.max(6, Math.round(f.r1 * 5)) : 1.1); // em volta inteira · por metro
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
    return u >= f.f0 - E && u <= f.f1 + E && abs(v) <= f.hw + ALTO * recorte(f.b, u * dentes(f)) + E;
  }
  const r = hypot(i, j);
  if (r > f.r1 + ALTO * recorte(f.b, ((atan2(i, j) + PI) / (2 * PI)) * dentes(f)) + E || r < f.r0 - E) return false;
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
