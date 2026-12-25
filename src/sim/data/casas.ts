// CASAS ONDE SE ENTRA. A planta é em quadrados: a parede ocupa os quadrados da borda (x ± W/2, z ± D/2, sempre inteiros), a porta é um
// quadrado da parede da frente, e o que sobra dentro é chão. O desenho de cada interior fica em game/interiores.ts.
export type TipoCasa = "taverna" | "ferraria" | "botica" | "armazem" | "gravador" | "capela" | "lar" | "joalheria" | "padaria" | "guarda" | "cabana" | "sitio";
export interface Casa {
  id: string;
  nome: string;
  tipo: TipoCasa;
  x: number; // meio da casa
  z: number;
  W: number; // de meio a meio das paredes
  D: number;
  porta: number; // x da porta (parede da frente)
  piso: "madeira" | "pedra";
}
const c = (id: TipoCasa, nome: string, x: number, z: number, W: number, D: number, porta: number, piso: Casa["piso"] = "madeira"): Casa => ({ id, tipo: id, nome, x, z, W, D, porta, piso });
export const CASAS: Casa[] = [
  c("taverna", "Taverna do Caneco", -18, 141, 10, 6, -19),
  c("ferraria", "Ferraria do Nilo", 20, 141, 8, 6, 22, "pedra"),
  c("botica", "Botica da Berta", -20.5, 152.5, 7, 5, -19),
  c("armazem", "Armazém da Olívia", 20.5, 152.5, 7, 5, 19),
  c("gravador", "Oficina do Vasco", -17.5, 129.5, 7, 5, -18),
  c("capela", "Capela do Sol", 17, 127.5, 6, 9, 17, "pedra"),
  c("lar", "Casa da Lia", -31, 141, 8, 6, -29),
  c("joalheria", "Joalheria da Iolanda", 32, 141, 8, 6, 31),
  c("padaria", "Padaria do Tobias", -30.5, 152.5, 7, 5, -31),
  c("guarda", "Casa da Guarda", 31, 152.5, 8, 5, 29),
  c("cabana", "Cabana da Tereza", 91, 50, 6, 4, 90),
  c("sitio", "Casa do Moleiro", 84, 94, 10, 6, 82),
];
export const naPorta = (c: Casa, x: number, z: number) => x === c.porta && z === c.z + c.D / 2;
export const dentroDe = (c: Casa, x: number, z: number) => (Math.abs(x - c.x) < c.W / 2 && Math.abs(z - c.z) < c.D / 2) || naPorta(c, x, z);
// a casa em que este quadrado está (a soleira conta)
export function casaEm(x: number, z: number): Casa | null {
  if (z < 40) return null;
  for (const c of CASAS) if (Math.abs(x - c.x) <= c.W / 2 && Math.abs(z - c.z) <= c.D / 2 && dentroDe(c, x, z)) return c;
  return null;
}
