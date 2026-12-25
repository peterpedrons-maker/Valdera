// CASAS ONDE SE ENTRA. A planta é em quadrados: a parede ocupa os quadrados da borda (x ± W/2, z ± D/2, sempre inteiros), a porta são
// `vao` quadrados da parede da frente, e o que sobra dentro é chão. O desenho de cada interior fica em game/interiores.ts.
// SEGUNDO ANDAR: mesmo x e z do térreo, outra planta por cima (`cima`). Quem está em cima só pisa no que a planta de cima deixa.
export type TipoCasa = "taverna" | "ferraria" | "botica" | "armazem" | "gravador" | "capela" | "lar" | "joalheria" | "padaria" | "guarda" | "cabana" | "sitio";
export type Andar = 0 | 1;
type P = [number, number];
export interface Casa {
  id: string;
  nome: string;
  tipo: TipoCasa;
  x: number; // meio da casa
  z: number;
  W: number; // de meio a meio das paredes
  D: number;
  porta: number; // x do meio da porta (parede da frente)
  vao: 1 | 3; // quadrados de largura da porta
  piso: "madeira" | "pedra";
  cima?: {
    nome: string;
    planta: string[]; // uma linha por fileira, do fundo pra frente: # é chão, . é vão (dali se vê o térreo)
    escada: P[]; // em coordenadas do mundo: pé (térreo), degraus de baixo pra cima, patamar (em cima)
  };
}
export const PE_DIREITO = 2.7; // do térreo ao assoalho de cima, nas casas de dois andares
const c = (id: TipoCasa, nome: string, x: number, z: number, W: number, D: number, porta: number, vao: 1 | 3 = 3, piso: Casa["piso"] = "madeira"): Casa => ({ id, tipo: id, nome, x, z, W, D, porta, vao, piso });
// põe o andar de cima: escada na coluna `i`, com o pé na fileira `j` e subindo pro fundo
const sobrado = (q: Casa, nome: string, i: number, j: number, degraus: number, planta: string[]): Casa => {
  const X = q.x - q.W / 2 + 1 + i, Z = q.z - q.D / 2 + 1;
  return { ...q, cima: { nome, planta, escada: Array.from({ length: degraus + 2 }, (_, k): P => [X, Z + j - k]) } };
};
export const CASAS: Casa[] = [
  sobrado(c("taverna", "Taverna do Caneco", -26, 137, 18, 12, -26), "Quartos da taverna", 16, 8, 4, [
    "#################",
    "#################",
    "#################",
    "#################",
    "################.",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
  ]),
  sobrado(c("armazem", "Armazém da Olívia", 24, 138, 14, 10, 24), "Galeria do armazém", 12, 7, 4, [
    "#############",
    "#############",
    "#############",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
  ]),
  sobrado(c("joalheria", "Joalheria da Iolanda", 41, 138, 12, 10, 41), "Ateliê da Iolanda", 10, 8, 4, [
    "###########",
    "###########",
    "###########",
    "###########",
    "##########.",
    "##########.",
    "##########.",
    "##########.",
    "##########.",
  ]),
  c("ferraria", "Ferraria do Nilo", 20, 151, 14, 8, 20, 3, "pedra"),
  c("botica", "Botica da Berta", -20, 151, 12, 8, -20),
  c("gravador", "Oficina do Vasco", 16, 122, 12, 8, 16),
  c("capela", "Capela do Sol", 36, 122, 10, 10, 36, 3, "pedra"),
  c("guarda", "Casa da Guarda", 38, 151, 12, 8, 38),
  c("padaria", "Padaria do Tobias", -35, 151, 10, 8, -35),
  c("lar", "Casa da Lia", -44, 139, 10, 8, -44, 1),
  c("cabana", "Cabana da Tereza", 91, 50, 6, 4, 90, 1),
  c("sitio", "Casa do Moleiro", 84, 94, 10, 6, 82, 1),
];
export const frente = (c: Casa) => c.z + c.D / 2;
export const naPorta = (c: Casa, x: number, z: number) => Math.abs(x - c.porta) <= (c.vao - 1) / 2 && z === frente(c);
export const dentroDe = (c: Casa, x: number, z: number) => (Math.abs(x - c.x) < c.W / 2 && Math.abs(z - c.z) < c.D / 2) || naPorta(c, x, z);
// a casa em que este quadrado está (a soleira conta)
export function casaEm(x: number, z: number): Casa | null {
  if (z < 40) return null;
  for (const c of CASAS) if (Math.abs(x - c.x) <= c.W / 2 && Math.abs(z - c.z) <= c.D / 2 && dentroDe(c, x, z)) return c;
  return null;
}
// a planta de cima tem chão aqui?
export const chaoDeCima = (c: Casa, x: number, z: number) => c.cima?.planta[z - (c.z - c.D / 2 + 1)]?.[x - (c.x - c.W / 2 + 1)] === "#";
// lugar na escada: 0 é o pé, 1 em diante os degraus, o último o patamar; -1 fora dela
const naEscada = (c: Casa, x: number, z: number) => c.cima?.escada.findIndex((q) => q[0] === x && q[1] === z) ?? -1;
export const degrau = (c: Casa, x: number, z: number) => { const k = naEscada(c, x, z); return k > 0 && k < c.cima!.escada.length - 1 ? k : 0; };
// na escada só se anda pra cima e pra baixo: nada de entrar nela pelo lado
export function passa(andar: Andar, ax: number, az: number, bx: number, bz: number): boolean {
  const c = casaEm(ax, az);
  if (!c?.cima) return true;
  const i = naEscada(c, ax, az), j = naEscada(c, bx, bz), n = c.cima.escada.length - 1, d = (k: number) => k > 0 && k < n;
  if (!d(i) && !d(j)) return true;
  if (i < 0 || j < 0 || Math.abs(i - j) !== 1) return false;
  // o patamar só existe em cima, e o pé só existe embaixo
  return andar ? i !== 0 && j !== 0 : i !== n && j !== n;
}
// em que andar fica quem pisa neste degrau (o último já é em cima, o primeiro já é embaixo)
export function andarDe(c: Casa, x: number, z: number, atual: Andar): Andar {
  if (!c.cima) return 0;
  const k = degrau(c, x, z);
  return !k ? atual : k === c.cima.escada.length - 2 ? 1 : k === 1 ? 0 : atual;
}
// altura do pé de quem está em (x, z), contínua: sobe com a escada
export function alturaEm(c: Casa, x: number, z: number, andar: Andar): number {
  if (!c.cima) return 0;
  const e = c.cima.escada, n = e.length - 2, [px, pz] = e[0];
  if (Math.abs(x - px) < 0.6) { const t = (pz - z - 0.5) / n; if (t > 0 && t < 1) return t * PE_DIREITO; }
  return andar * PE_DIREITO;
}
