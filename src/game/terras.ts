import type * as THREE from "three";
import * as E from "../sim/data/estrada";
import * as M from "../sim/data/morro";
import type { Mapa } from "../sim/data/passagens";
import type { SpawnZone } from "../sim/data/spots";
import type { Critters } from "./critters";
import { buildEstrada } from "./estrada";
import { buildMorro } from "./morro";
import type { WorldBuild } from "./world";

// Os mapas ao ar livre fora do Vale: o que o Game precisa saber de cada um. São montados só na primeira visita.
// Mapa novo: dados em sim/data, desenho em game, passagem em passagens.ts e uma linha aqui.
export interface Terra {
  build(g: THREE.Group): WorldBuild;
  half: number;
  cz: number;
  chegada: [number, number];
  zones: SpawnZone[];
  lugarAt(x: number, z: number): string;
  povoa(c: Critters): void;
  ola: string;
}
export interface Montada {
  g: THREE.Group;
  land: WorldBuild;
  abertos: Uint8Array; // quadrados livres
}
export const TEMPLE: [number, number] = [1, 146]; // portão de Tresvias
export const ANDAR: Record<Mapa, number> = { vale: -1, estrada: -2, morro: -3 }; // "andar" de cada mapa, pras passagens
export const VOLTA: Record<Mapa, [number, number]> = { vale: TEMPLE, estrada: E.POSTO_VOLTA, morro: M.POUSO_VOLTA }; // onde se acorda
export const TERRAS: Record<Exclude<Mapa, "vale">, Terra> = {
  estrada: { build: buildEstrada, half: E.EHALF, cz: E.EZ, chegada: E.CHEGADA, zones: E.ESTRADA_ZONES, lugarAt: E.lugarAt, povoa: (c) => c.povoaEstrada(), ola: "Você chegou à Estrada Velha (níveis 12 a 20). O Posto da milícia fica logo à frente." },
  morro: { build: buildMorro, half: M.MHALF, cz: M.MZ, chegada: M.CHEGADA_M, zones: M.MORRO_ZONES, lugarAt: M.lugarAt, povoa: (c) => c.povoaMorro(), ola: "Você chegou ao Morro dos Ogros (níveis 16 a 26). O Pouso dos Canteiros fica logo à frente." },
};
