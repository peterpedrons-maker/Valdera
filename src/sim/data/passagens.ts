import { CHEGADA, CHEGADA_NORTE, EZ, SAIDA_VALE, estradaX } from "./estrada";
import { CHEGADA_M, MZ, morroX, naMorro } from "./morro";
import { NORTH_EXIT, roadX } from "./vale";

// Os mapas ao ar livre e os quadrados que levam de um ao outro. Todos moram na mesma malha, um ao norte do outro.
export type Mapa = "vale" | "estrada" | "morro";
export const NOME_MAPA: Record<Mapa, string> = { vale: "Vale do Trigal", estrada: "Estrada Velha", morro: "Morro dos Ogros" };
export const mapaDe = (z: number): Mapa => (z >= -200 ? "vale" : naMorro(z) ? "morro" : "estrada");
export function passagem(x: number, z: number): { to: [number, number]; map: Mapa } | null {
  if (z <= NORTH_EXIT.z - 4 && z >= NORTH_EXIT.z - 7 && Math.abs(x - roadX(z)) < 3.4) return { to: CHEGADA, map: "estrada" };
  if (z >= 126 + EZ && z <= 129 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.6) return { to: SAIDA_VALE, map: "vale" };
  if (z <= -126 + EZ && z >= -129 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.2) return { to: CHEGADA_M, map: "morro" };
  if (z >= 126 + MZ && z <= 129 + MZ && Math.abs(x - morroX(z - MZ)) < 3.6) return { to: CHEGADA_NORTE, map: "estrada" };
  return null;
}
