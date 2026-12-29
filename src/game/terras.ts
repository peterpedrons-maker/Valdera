import type * as THREE from "three";
import * as B from "../sim/data/baixada";
import * as D from "../sim/data/breu";
import * as A from "../sim/data/altamonte";
import * as G from "../sim/data/ferrovale";
import * as K0 from "../sim/data/garganta";
import * as P0 from "../sim/data/passo";
import * as S from "../sim/data/salinas";
import * as H from "../sim/data/floresta";
import * as F from "../sim/data/brejo";
import * as E from "../sim/data/estrada";
import * as M from "../sim/data/morro";
import type { Mapa } from "../sim/data/passagens";
import type { SpawnZone } from "../sim/data/spots";
import type { Critters } from "./critters";
import { buildBaixada } from "./baixada";
import { buildBreu } from "./breu";
import { buildAltamonte } from "./altamonte";
import { buildFerrovale } from "./ferrovale";
import { buildFloresta } from "./floresta";
import { buildGarganta } from "./garganta";
import { buildPasso } from "./passo";
import { buildSalinas } from "./salinas";
import { buildBrejo } from "./brejo";
import { buildEstrada } from "./estrada";
import { buildMorro } from "./morro";
import type { WorldBuild } from "./world";

// Os mapas ao ar livre fora do Vale: o que o Game precisa saber de cada um. São montados só na primeira visita.
// Mapa novo: dados em sim/data, desenho em game, passagem em passagens.ts e uma linha aqui.
export interface Terra {
  build(g: THREE.Group): Generator<void, WorldBuild>; // aos pedaços: cada `yield` é um respiro pra tela
  half: number;
  cz: number;
  chegada: [number, number];
  zones: SpawnZone[];
  lugarAt(x: number, z: number): string;
  povoa(c: Critters): void;
  ola: string;
  breu?: number; // sombra da mata em pleno dia, de 0 a 1: as lanternas fazem diferença o dia inteiro
  luz?: { sol: string; k: number; ceu: number }; // céu próprio: cor que puxa o sol, força do sol e da luz do alto
}
export interface Montada {
  g: THREE.Group;
  land: WorldBuild;
  abertos: Uint8Array; // quadrados livres
}
export { ANDAR, TEMPLE, VILAS, VOLTA } from "../sim/data/lugares";
export const TERRAS: Record<Exclude<Mapa, "vale">, Terra> = {
  estrada: { build: buildEstrada, half: E.EHALF, cz: E.EZ, chegada: E.CHEGADA, zones: E.ESTRADA_ZONES, lugarAt: E.lugarAt, povoa: (c) => c.povoaEstrada(), ola: "Você chegou à Estrada Velha (níveis 12 a 20). O Posto da milícia fica logo à frente." },
  morro: { build: buildMorro, half: M.MHALF, cz: M.MZ, chegada: M.CHEGADA_M, zones: M.MORRO_ZONES, lugarAt: M.lugarAt, povoa: (c) => c.povoaMorro(), ola: "Você chegou ao Morro dos Ogros (níveis 16 a 26). O Pouso dos Canteiros fica logo à frente." },
  baixada: { build: buildBaixada, half: B.BHALF, cz: B.BZ, chegada: B.CHEGADA_B, zones: B.BAIXADA_ZONES, lugarAt: B.lugarAt, povoa: (c) => c.povoaBaixada(), ola: "Você chegou à Baixada dos Corvos (níveis 20 a 28). A Porteira, com gente e fogo aceso, fica logo à frente.", luz: { sol: "#b8c4d8", k: 0.78, ceu: 0.92 } },
  breu: { build: buildBreu, half: D.DHALF, cz: D.DZ, chegada: D.CHEGADA_D, zones: D.BREU_ZONES, lugarAt: D.lugarAt, povoa: (c) => c.povoaBreu(), ola: "Você chegou à Mata do Breu (níveis 25 a 33). O Pouso da Lanterna, com luz acesa, fica logo à frente.", breu: 0.42, luz: { sol: "#cfe0d8", k: 0.9, ceu: 0.94 } },
  brejo: { build: buildBrejo, half: F.FHALF, cz: F.FZ, chegada: F.CHEGADA_F, zones: F.BREJO_ZONES, lugarAt: F.lugarAt, povoa: (c) => c.povoaBrejo(), ola: "Você chegou ao Brejo Fundo (níveis 28 a 36). O Porto das Estacas fica a leste, na primeira passagem de tábua.", luz: { sol: "#f0e8c8", k: 0.94, ceu: 1 } },
  altamonte: { build: buildAltamonte, half: A.AHALF, cz: A.AZ, chegada: A.CHEGADA_A, zones: A.ALTAMONTE_ZONES, lugarAt: A.lugarAt, povoa: (c) => c.povoaAltamonte(), ola: "Você chegou aos Campos de Altamonte (níveis 30 a 38). A Vila da Penhora fica logo ao norte, na estrada real.", luz: { sol: "#ffe2b0", k: 1.06, ceu: 1 } },
  ferrovale: { build: buildFerrovale, half: G.GHALF, cz: G.GZ, chegada: G.CHEGADA_G, zones: G.FERROVALE_ZONES, lugarAt: G.lugarAt, povoa: (c) => c.povoaFerrovale(), ola: "Você chegou às Minas de Ferrovale (níveis 40 a 48). Bocaferro, a cidade da Liga, fica logo ao norte, na estrada do minério.", luz: { sol: "#ffe0c4", k: 1, ceu: 0.98 } },
  floresta: { build: buildFloresta, half: H.HHALF, cz: H.HZ, chegada: H.CHEGADA_H, zones: H.FLORESTA_ZONES, lugarAt: H.lugarAt, povoa: (c) => c.povoaFloresta(), ola: "Você chegou à Floresta Funda (níveis 32 a 40). Marco Zero, a cidade dos medidores, fica logo ao norte, na picada.", breu: 0.12, luz: { sol: "#e8ffc8", k: 1, ceu: 1.02 } },
  salinas: { build: buildSalinas, half: S.SHALF, cz: S.SZ, chegada: S.CHEGADA_S, zones: S.SALINAS_ZONES, lugarAt: S.lugarAt, povoa: (c) => c.povoaSalinas(), ola: "Você chegou às Salinas Mortas (níveis 36 a 44). Maré Baixa, o porto sem mar, fica logo a oeste, na estrada.", luz: { sol: "#fff2e0", k: 0.92, ceu: 0.96 } },
  passo: { build: buildPasso, half: P0.NHALF, cz: P0.NZ, chegada: P0.CHEGADA_N, zones: P0.PASSO_ZONES, lugarAt: P0.lugarAt, povoa: (c) => c.povoaPasso(), ola: "Você chegou à Subida do Passo (níveis 40 a 48). Trinta e Uma, a cidade das fogueiras, fica logo adiante, na estrada.", luz: { sol: "#eef4ff", k: 0.84, ceu: 0.98 } },
  garganta: { build: buildGarganta, half: K0.KHALF, cz: K0.KZ, chegada: K0.CHEGADA_K, zones: K0.GARGANTA_ZONES, lugarAt: K0.lugarAt, povoa: (c) => c.povoaGarganta(), ola: "Você chegou à Garganta dos Saqueadores (níveis 42 a 50). Sombra Grande, a cidade debaixo do arco, fica logo adiante, na estrada.", luz: { sol: "#fff0d8", k: 0.92, ceu: 0.94 } },
};
