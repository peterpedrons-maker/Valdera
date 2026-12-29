import type * as THREE from "three";
// O CHÃO DE VERDADE, pra quem quer levantar um pedaço dele (terra-fx.ts). Cada bloco pintado do mapa e cada andar de masmorra se anota aqui,
// e a placa que sobe num golpe usa o MESMO material no MESMO lugar: é aquele pedaço de piso, não uma pedra parecida.
export interface Bloco { mat: THREE.Material; x0: number; z0: number; l: number; y: number; so?: (x: number, z: number) => boolean } // pintado em camadas: uv de 0 a 1 no bloco
export interface Construido { mat: THREE.Material; tex: number; cor: string; m: number; troca: boolean; y: number } // laje ou tábua: superfície e cor
export const BLOCOS = new Set<Bloco>();
export type Andar = Bloco | Construido;
let andar: Andar[] = [];
export const poeAndar = (a: Andar[] | undefined) => void (andar = a ?? []);
const dentro = (b: Bloco, x: number, z: number) => x >= b.x0 && z >= b.z0 && x < b.x0 + b.l && z < b.z0 + b.l;
export function soloEm(x: number, z: number): Andar | null {
  if (andar.length) return andar.find((a) => !("so" in a) || !a.so || a.so(x, z)) ?? null;
  for (const b of BLOCOS) if (dentro(b, x, z)) return b;
  return null;
}
