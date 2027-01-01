import { ORDEM, faixaDe } from "./faixas";
import { AHALF, AZ, CHEGADA_A, CHEGADA_A_OESTE, OESTE_A, altaX } from "./altamonte";
import { CHEGADA_H, CHEGADA_H_NORTE, HHALF, HZ, NORTE_H, picadaX } from "./floresta";
import { CHEGADA_G, CHEGADA_G_OESTE, GHALF, GZ, OESTE_G, ferroX } from "./ferrovale";
import { CHEGADA_N, NHALF, NZ, passoX } from "./passo";
import { CHEGADA_K, KHALF, KZ, gargX } from "./garganta";
import { CHEGADA_S, CHEGADA_S_SUL, LESTE_S, SHALF, SUL_X, SZ } from "./salinas";
import { CHEGADA_B, CHEGADA_B_LESTE, CHEGADA_B_NORTE, BZ, BHALF, LESTE_B, NORTE_B, OESTE } from "./baixada";
import { CHEGADA_D, CHEGADA_D_NORTE, CHEGADA_D_SUL, DZ, DHALF, NORTE_D, OESTE_D, breuX } from "./breu";
import { CHEGADA_F, FZ, FHALF, NORTE_F } from "./brejo";
import { CHEGADA, CHEGADA_LESTE, CHEGADA_NORTE, EHALF, EZ, LESTE, SAIDA_VALE, estradaX } from "./estrada";
import { CHEGADA_M, MZ, MHALF, morroX } from "./morro";
import { NORTH_EXIT, roadX } from "./vale";

// Os mapas ao ar livre e os quadrados que levam de um ao outro. Todos moram na mesma malha, enfileirados em z.
export type Mapa = "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo" | "altamonte" | "ferrovale" | "floresta" | "salinas" | "passo" | "garganta";
export const NOME_MAPA: Record<Mapa, string> = { vale: "Vale do Trigal", estrada: "Estrada Velha", morro: "Morro dos Ogros", baixada: "Baixada dos Corvos", breu: "Mata do Breu", brejo: "Brejo Fundo", altamonte: "Campos de Altamonte", ferrovale: "Minas de Ferrovale", floresta: "Floresta Funda", salinas: "Salinas Mortas", passo: "Subida do Passo", garganta: "Garganta dos Saqueadores" };
// nível pra entrar em cada mapa (pedido do dono, 01/01/2027): três antes da faixa dele. Ferrovale abre antes porque é o único caminho pras Salinas. Quem já esteve lá entra sempre
export const NV_MAPA: Record<Mapa, number> = { vale: 1, estrada: 9, morro: 13, baixada: 17, breu: 22, brejo: 25, altamonte: 27, floresta: 29, ferrovale: 33, salinas: 33, passo: 37, garganta: 39 };
export const entraEm = (d: { level: number; viu?: string[] }, m: Mapa) => d.level >= NV_MAPA[m] || !!d.viu?.includes(m);
export const mapaDe = (z: number): Mapa => ORDEM[faixaDe(z)];
// onde se pisa ao sair de cada passagem (zona de paz: ninguém espera ninguém na porta)
export const CHEGADAS: [number, number][] = [CHEGADA, SAIDA_VALE, CHEGADA_M, CHEGADA_NORTE, CHEGADA_B, CHEGADA_LESTE, CHEGADA_D, CHEGADA_B_LESTE, CHEGADA_F, CHEGADA_D_SUL, CHEGADA_A, CHEGADA_B_NORTE, CHEGADA_G, CHEGADA_A_OESTE, CHEGADA_H, CHEGADA_D_NORTE, CHEGADA_S, CHEGADA_G_OESTE, CHEGADA_N, CHEGADA_H_NORTE, CHEGADA_K, CHEGADA_S_SUL];
export function passagem(x: number, z: number): { to: [number, number]; map: Mapa } | null {
  if (z <= NORTH_EXIT.z - 4 && z >= NORTH_EXIT.z - 7 && Math.abs(x - roadX(z)) < 3.4) return { to: CHEGADA, map: "estrada" };
  if (z >= EHALF - 4 + EZ && z <= EHALF - 1 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.6) return { to: SAIDA_VALE, map: "vale" };
  if (z <= 4 - EHALF + EZ && z >= 1 - EHALF + EZ && Math.abs(x - estradaX(z - EZ)) < 3.2) return { to: CHEGADA_M, map: "morro" };
  if (z >= MHALF - 4 + MZ && z <= MHALF - 1 + MZ && Math.abs(x - morroX(z - MZ)) < 3.6) return { to: CHEGADA_NORTE, map: "estrada" };
  if (x >= EHALF - 4 && x <= EHALF - 1 && Math.abs(z - EZ - LESTE) < 3.4) return { to: CHEGADA_B, map: "baixada" };
  if (x <= 4 - BHALF && x >= 1 - BHALF && Math.abs(z - BZ - OESTE) < 3.4) return { to: CHEGADA_LESTE, map: "estrada" };
  if (x >= BHALF - 4 && x <= BHALF - 1 && Math.abs(z - BZ - LESTE_B) < 3.4) return { to: CHEGADA_D, map: "breu" };
  if (x <= 4 - DHALF && x >= 1 - DHALF && Math.abs(z - DZ - OESTE_D) < 3.4) return { to: CHEGADA_B_LESTE, map: "baixada" };
  if (z >= DHALF - 4 + DZ && z <= DHALF - 1 + DZ && Math.abs(x - breuX(z - DZ)) < 3.4) return { to: CHEGADA_F, map: "brejo" };
  if (z <= 4 - FHALF + FZ && z >= 1 - FHALF + FZ && Math.abs(x - NORTE_F) < 3.4) return { to: CHEGADA_D_SUL, map: "breu" };
  if (z <= 4 - BHALF + BZ && z >= 1 - BHALF + BZ && Math.abs(x - NORTE_B) < 3.4) return { to: CHEGADA_A, map: "altamonte" };
  if (z >= AHALF - 4 + AZ && z <= AHALF - 1 + AZ && Math.abs(x - altaX(z - AZ)) < 3.6) return { to: CHEGADA_B_NORTE, map: "baixada" };
  if (x <= 4 - AHALF && x >= 1 - AHALF && Math.abs(z - AZ - OESTE_A) < 3.4) return { to: CHEGADA_G, map: "ferrovale" };
  if (z >= GHALF - 4 + GZ && z <= GHALF - 1 + GZ && Math.abs(x - ferroX(z - GZ)) < 3.6) return { to: CHEGADA_A_OESTE, map: "altamonte" };
  if (z <= 4 - DHALF + DZ && z >= 1 - DHALF + DZ && Math.abs(x - NORTE_D) < 3.4) return { to: CHEGADA_H, map: "floresta" };
  if (z >= HHALF - 4 + HZ && z <= HHALF - 1 + HZ && Math.abs(x - picadaX(z - HZ)) < 3.6) return { to: CHEGADA_D_NORTE, map: "breu" };
  if (x <= 4 - GHALF && x >= 1 - GHALF && Math.abs(z - GZ - OESTE_G) < 3.4) return { to: CHEGADA_S, map: "salinas" };
  if (x >= SHALF - 4 && x <= SHALF - 1 && Math.abs(z - SZ - LESTE_S) < 3.4) return { to: CHEGADA_G_OESTE, map: "ferrovale" };
  if (z <= 4 - HHALF + HZ && z >= 1 - HHALF + HZ && Math.abs(x - NORTE_H) < 3.4) return { to: CHEGADA_N, map: "passo" };
  if (z >= NHALF - 4 + NZ && z <= NHALF - 1 + NZ && Math.abs(x - passoX(z - NZ)) < 3.6) return { to: CHEGADA_H_NORTE, map: "floresta" };
  if (z >= SHALF - 4 + SZ && z <= SHALF - 1 + SZ && Math.abs(x - SUL_X) < 3.4) return { to: CHEGADA_K, map: "garganta" };
  if (z <= 4 - KHALF + KZ && z >= 1 - KHALF + KZ && Math.abs(x - gargX(z - KZ)) < 3.6) return { to: CHEGADA_S_SUL, map: "salinas" };
  return null;
}
