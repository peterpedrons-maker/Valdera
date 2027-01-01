// Os lugares com nome de cada mapa, e as portas de caverna e masmorra: o mapa desenha, e a missão usa pra dizer onde é (objetivo.ts)
import { CAVE_ENTRANCES } from "./caves";
import { LUGARES_B } from "./baixada";
import { LUGARES_A } from "./altamonte";
import { LUGARES_K } from "./garganta";
import { LUGARES_N } from "./passo";
import { LUGARES_S } from "./salinas";
import { LUGARES_H } from "./floresta";
import { LUGARES_G } from "./ferrovale";
import { LUGARES_F } from "./brejo";
import { LUGARES_D } from "./breu";
import { CELEIRO_ENTRADA } from "./celeiro";
import { CRIPTA_ENTRADA } from "./cripta";
import { ESCONDERIJO_ENTRADA } from "./esconderijo";
import { LUGARES } from "./estrada";
import { FORTIM_ENTRADA } from "./fortim";
import { MINA_ENTRADA } from "./mina";
import { CASTELO_ENTRADA } from "./castelo";
import { PEDREIRA_ENTRADA } from "./pedreira";
import { FORTE_ENTRADA } from "./forte";
import { POCOS_ENTRADA } from "./pocos";
import { PORAO_ENTRADA } from "./porao";
import { CASULOS_ENTRADA } from "./casulos";
import { SERRARIA_ENTRADA } from "./serraria";
import { MOINHO_ENTRADA } from "./moinho";
import { LUGARES_M } from "./morro";
import { AREAS } from "./vale";
import type { Mapa } from "./passagens";
import type { Area } from "./vale";

export const LUG: Record<Mapa, Area[]> = { vale: AREAS, estrada: LUGARES, morro: LUGARES_M, baixada: LUGARES_B, breu: LUGARES_D, brejo: LUGARES_F, altamonte: LUGARES_A, ferrovale: LUGARES_G, floresta: LUGARES_H, salinas: LUGARES_S, passo: LUGARES_N, garganta: LUGARES_K };
export const ENTRADAS: [Mapa, string, [number, number], string][] = [
  ...CAVE_ENTRANCES.map((a): [Mapa, string, [number, number], string] => ["vale", a.name, [a.x, a.z], "Entrada de caverna"]),
  ["vale", "Porão dos Palheiros", PORAO_ENTRADA, "Porão de ratazanas, níveis 1 a 5, dois andares"],
  ["estrada", "Mina do Corvo", MINA_ENTRADA, "Masmorra, níveis 14 a 18, três andares e três chefes"],
  ["estrada", "Celeiro Abandonado", CELEIRO_ENTRADA, "Masmorra de garimpo, níveis 17 a 20, três andares e três chefes. Cai muito bronze e ferro"],
  ["morro", "Esconderijo dos Bandidos", ESCONDERIJO_ENTRADA, "Masmorra, níveis 23 a 25, três andares e quatro chefes. Armas do Cofre (dano crítico) e o conjunto do Carcereiro"],
  ["morro", "Fortim Abandonado", FORTIM_ENTRADA, "Masmorra de desafio, níveis 25 a 28, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro"],
  ["baixada", "Cripta da Vila Velha", CRIPTA_ENTRADA, "Masmorra, níveis 20 a 22, três andares e quatro chefes. Armas mágicas e o conjunto do Caminhante"],
  ["breu", "Serraria Velha", SERRARIA_ENTRADA, "Masmorra de garimpo, níveis 30 a 32, três andares e quatro chefes. Cai muito aço, e o conjunto do Vigia"],
  ["altamonte", "Castelo dos Desertores", CASTELO_ENTRADA, "Masmorra, níveis 38 a 40, três andares e quatro chefes. Escudos e armas do Castelo, e o conjunto do Desertor"],
  ["salinas", "Pedreira de Salgema", PEDREIRA_ENTRADA, "Masmorra de garimpo, níveis 43 a 45, três andares e quatro chefes. Muito equipamento, pedra de refino e Aço Temperado"],
  ["garganta", "Forte dos Saqueadores", FORTE_ENTRADA, "Masmorra, níveis 47 a 50, três andares e quatro chefes. Conjuntos do Saqueador (força) e da Alcateia (velocidade)"],
  ["ferrovale", "Poços de Ferrovale", POCOS_ENTRADA, "Masmorra, níveis 45 a 48, três andares e quatro chefes. Armas pesadas de Ferrovale (penetração)"],
  ["breu", "Casulos do Breu", CASULOS_ENTRADA, "Masmorra, níveis 33 a 35, três andares e quatro chefes. Arcos e bestas da Cordoaria, e o conjunto da Caçada"],
  ["brejo", "Moinho Submerso", MOINHO_ENTRADA, "Masmorra de desafio, níveis 34 a 37, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro"],
];
