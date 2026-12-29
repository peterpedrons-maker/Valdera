import { AZ } from "./altamonte";
import { FZ } from "./brejo";
import { DZ } from "./breu";
import { EZ } from "./estrada";
import { MZ } from "./morro";
import { KZ } from "./garganta";
import { NZ } from "./passo";
import { SZ } from "./salinas";
import { HZ } from "./floresta";
import { GZ } from "./ferrovale";
import type { Mapa } from "./passagens";

// VOO DE GRIFO: a viagem rápida. A capital leva a toda cidade que o jogador já conhece; cidade menor só leva de volta à capital.
// Vilarejo não tem poleiro. Cidade nova: uma linha aqui, o poleiro no desenho do mapa (`poleiro` em village.ts) e um tratador em people.ts.
export interface Poleiro {
  mapa: Mapa;
  nome: string;
  x: number; // meio do estrado, onde o grifo pousa
  z: number;
  desce: [number, number]; // quadrado em que o viajante põe o pé
  sai: [number, number]; // pra que lado do mapa ele voa ao partir, e de que lado chega: um lugar que valha a pena ver de cima
  vem: [number, number];
  capital?: true;
}
export const POLEIROS: Poleiro[] = [
  { mapa: "vale", nome: "Tresvias", x: 12, z: 454, desce: [9, 455], sai: [2, 360], vem: [84, 412], capital: true },
  { mapa: "estrada", nome: "Posto da Estrada", x: -21, z: 357 + EZ, desce: [-18, 359 + EZ], sai: [34, 250 + EZ], vem: [150, 280 + EZ] },
  { mapa: "morro", nome: "Pouso dos Canteiros", x: 26, z: 343 + MZ, desce: [23, 347 + MZ], sai: [40, 236 + MZ], vem: [-120, 290 + MZ] },
  { mapa: "breu", nome: "Pouso da Lanterna", x: -349, z: 138 + DZ, desce: [-349, 134 + DZ], sai: [-262, 60 + DZ], vem: [-262, 196 + DZ] },
  { mapa: "altamonte", nome: "Vila da Penhora", x: 236, z: 342 + AZ, desce: [230, 339 + AZ], sai: [150, 262 + AZ], vem: [306, 270 + AZ] },
  { mapa: "ferrovale", nome: "Bocaferro", x: 238, z: 340 + GZ, desce: [232, 338 + GZ], sai: [120, 120 + GZ], vem: [330, 240 + GZ] },
  { mapa: "garganta", nome: "Sombra Grande", x: -24, z: -262 + KZ, desce: [-16, -266 + KZ], sai: [6, -196 + KZ], vem: [90, -230 + KZ] },
  { mapa: "passo", nome: "Trinta e Uma", x: 6, z: 322 + NZ, desce: [14, 318 + NZ], sai: [30, 236 + NZ], vem: [110, 340 + NZ] },
  { mapa: "salinas", nome: "Maré Baixa", x: 344, z: 235 + SZ, desce: [336, 233 + SZ], sai: [262, 150 + SZ], vem: [200, 180 + SZ] },
  { mapa: "floresta", nome: "Marco Zero", x: -1, z: 334 + HZ, desce: [-7, 332 + HZ], sai: [30, 210 + HZ], vem: [120, 250 + HZ] },
  { mapa: "brejo", nome: "Porto das Estacas", x: 201, z: -252 + FZ, desce: [198, -248 + FZ], sai: [130, -170 + FZ], vem: [280, -170 + FZ] },
];
export const poleiroDe = (m: Mapa) => POLEIROS.find((p) => p.mapa === m);
export const PRECO_VOO: Partial<Record<Mapa, number>> = { vale: 100, estrada: 150, morro: 260, breu: 380, brejo: 460, altamonte: 540, ferrovale: 640, floresta: 590, salinas: 620, passo: 660, garganta: 680 }; // pelo destino
