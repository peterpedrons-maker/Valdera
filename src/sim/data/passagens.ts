import { CHEGADA_B, CHEGADA_B_LESTE, BZ, LESTE_B, OESTE, naBaixada } from "./baixada";
import { CHEGADA_D, CHEGADA_D_SUL, DZ, OESTE_D, breuX, naBreu } from "./breu";
import { CHEGADA_F, FZ, NORTE_F, naBrejo } from "./brejo";
import { CHEGADA, CHEGADA_LESTE, CHEGADA_NORTE, EZ, LESTE, SAIDA_VALE, estradaX } from "./estrada";
import { CHEGADA_M, MZ, morroX, naMorro } from "./morro";
import { NORTH_EXIT, roadX } from "./vale";

// Os mapas ao ar livre e os quadrados que levam de um ao outro. Todos moram na mesma malha, enfileirados em z.
export type Mapa = "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo";
export const NOME_MAPA: Record<Mapa, string> = { vale: "Vale do Trigal", estrada: "Estrada Velha", morro: "Morro dos Ogros", baixada: "Baixada dos Corvos", breu: "Mata do Breu", brejo: "Brejo Fundo" };
export const mapaDe = (z: number): Mapa => (z >= -200 ? "vale" : naBrejo(z) ? "brejo" : naBreu(z) ? "breu" : naBaixada(z) ? "baixada" : naMorro(z) ? "morro" : "estrada");
export function passagem(x: number, z: number): { to: [number, number]; map: Mapa } | null {
  if (z <= NORTH_EXIT.z - 4 && z >= NORTH_EXIT.z - 7 && Math.abs(x - roadX(z)) < 3.4) return { to: CHEGADA, map: "estrada" };
  if (z >= 126 + EZ && z <= 129 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.6) return { to: SAIDA_VALE, map: "vale" };
  if (z <= -126 + EZ && z >= -129 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.2) return { to: CHEGADA_M, map: "morro" };
  if (z >= 126 + MZ && z <= 129 + MZ && Math.abs(x - morroX(z - MZ)) < 3.6) return { to: CHEGADA_NORTE, map: "estrada" };
  if (x >= 126 && x <= 129 && Math.abs(z - EZ - LESTE) < 3.4) return { to: CHEGADA_B, map: "baixada" };
  if (x <= -126 && x >= -129 && Math.abs(z - BZ - OESTE) < 3.4) return { to: CHEGADA_LESTE, map: "estrada" };
  if (x >= 126 && x <= 129 && Math.abs(z - BZ - LESTE_B) < 3.4) return { to: CHEGADA_D, map: "breu" };
  if (x <= -126 && x >= -129 && Math.abs(z - DZ - OESTE_D) < 3.4) return { to: CHEGADA_B_LESTE, map: "baixada" };
  if (z >= 126 + DZ && z <= 129 + DZ && Math.abs(x - breuX(z - DZ)) < 3.4) return { to: CHEGADA_F, map: "brejo" };
  if (z <= -126 + FZ && z >= -129 + FZ && Math.abs(x - NORTE_F) < 3.4) return { to: CHEGADA_D_SUL, map: "breu" };
  return null;
}
