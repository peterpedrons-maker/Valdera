import { FZ } from "./brejo";
import { DZ } from "./breu";
import { EZ } from "./estrada";
import { MZ } from "./morro";
import type { Mapa } from "./passagens";

// VOO DE GRIFO: a viagem rápida. A capital leva a toda cidade que o jogador já conhece; cidade menor só leva de volta à capital.
// Vilarejo não tem poleiro. Cidade nova: uma linha aqui, o poleiro no desenho do mapa (`poleiro` em village.ts) e um tratador em people.ts.
export interface Poleiro {
  mapa: Mapa;
  nome: string;
  x: number; // meio do estrado, onde o grifo pousa
  z: number;
  desce: [number, number]; // quadrado em que o viajante põe o pé
  capital?: true;
}
export const POLEIROS: Poleiro[] = [
  { mapa: "vale", nome: "Tresvias", x: 12, z: 134, desce: [9, 135], capital: true },
  { mapa: "estrada", nome: "Posto da Estrada", x: -21, z: 97 + EZ, desce: [-18, 99 + EZ] },
  { mapa: "morro", nome: "Pouso dos Canteiros", x: 26, z: 83 + MZ, desce: [23, 87 + MZ] },
  { mapa: "breu", nome: "Pouso da Lanterna", x: -89, z: 58 + DZ, desce: [-89, 54 + DZ] },
  { mapa: "brejo", nome: "Porto das Estacas", x: 85, z: -96 + FZ, desce: [82, -92 + FZ] },
];
export const poleiroDe = (m: Mapa) => POLEIROS.find((p) => p.mapa === m);
export const PRECO_VOO: Partial<Record<Mapa, number>> = { vale: 100, estrada: 150, morro: 260, breu: 380, brejo: 460 }; // pelo destino
