import { BRIDGE, SPAWN_ZONES } from "./vale";
import * as B from "./baixada";
import * as D from "./breu";
import * as A from "./altamonte";
import * as G from "./ferrovale";
import * as K0 from "./garganta";
import * as P0 from "./passo";
import * as S from "./salinas";
import * as H from "./floresta";
import * as F from "./brejo";
import * as E from "./estrada";
import * as M from "./morro";
import { ISOLADOS } from "./isolados";
import type { Mapa } from "./passagens";
import type { SpawnZone } from "./spots";

// LUGARES: onde se acorda, onde se chega e que bicho nasce em cada mapa ao ar livre. Só dado, sem desenho: o servidor também lê daqui.
export const TEMPLE: [number, number] = [1, 466]; // portão de Tresvias
// vilarejo do outro lado do mapa: quem cai do lado dele (`la`) acorda nele, e a carroça passa a levar pra lá depois da primeira visita (`chave` em ch.d.viu)
export const VILAS: Partial<Record<Mapa, { la: (x: number, z: number) => boolean; em: [number, number]; area: string; chave: string; botao: string }>> = {
  vale: { la: (_, z) => z < BRIDGE.z, em: [29, 52], area: "Pouso dos Barqueiros", chave: "pouso", botao: "Acordar no Pouso" },
  estrada: { la: (_, z) => z < E.EZ - 20, em: E.LEGUA7_VOLTA, area: "Légua Sete", chave: "legua7", botao: "Acordar na Légua Sete" },
  morro: { la: (_, z) => z < M.MZ + 40, em: M.ENCOSTA_VOLTA, area: "Meia Encosta", chave: "encosta", botao: "Acordar na Meia Encosta" },
  baixada: { la: (x) => x > 40, em: B.VIGILIA_VOLTA, area: "Vigília", chave: "vigilia", botao: "Acordar na Vigília" },
  breu: { la: (_, z) => z < D.DZ - 40, em: D.VOLTA_VOLTA, area: "Boa Volta", chave: "volta", botao: "Acordar em Boa Volta" },
  brejo: { la: (_, z) => z > F.FZ + 20, em: F.TABUADO_VOLTA, area: "Tabuado", chave: "tabuado", botao: "Acordar em Tabuado" },
  altamonte: { la: (_, z) => z < A.AZ - 10, em: A.SEARA_VOLTA, area: "Seara", chave: "seara", botao: "Acordar em Seara" },
  ferrovale: { la: (_, z) => z < G.GZ + 10, em: G.TOCO_VOLTA, area: "Toco Aceso", chave: "toco", botao: "Acordar em Toco Aceso" },
  floresta: { la: (_, z) => z < H.HZ + 20, em: H.FALA_VOLTA, area: "Fala Baixa", chave: "fala", botao: "Acordar em Fala Baixa" },
  salinas: { la: (x, z) => x < 20 && z < S.SZ + 150, em: S.POCO_VOLTA, area: "Poço Doce", chave: "pocodoce", botao: "Acordar em Poço Doce" },
  passo: { la: (_x, z) => z < P0.NZ + 60, em: P0.BRASA_VOLTA, area: "Última Brasa", chave: "brasa", botao: "Acordar em Última Brasa" },
  garganta: { la: (_x, z) => z > K0.KZ - 20, em: K0.VAU_VOLTA, area: "Vau Seco", chave: "vau", botao: "Acordar em Vau Seco" },
};
export const ANDAR: Record<Mapa, number> = { vale: -1, estrada: -2, morro: -3, baixada: -4, breu: -5, brejo: -6, altamonte: -7, ferrovale: -8, floresta: -9, salinas: -10, passo: -11, garganta: -12 }; // "andar" de cada mapa, pras passagens
export const VOLTA: Record<Mapa, [number, number]> = { vale: TEMPLE, estrada: E.POSTO_VOLTA, morro: M.POUSO_VOLTA, baixada: B.PORTEIRA_VOLTA, breu: D.POUSO_D_VOLTA, brejo: F.PORTO_VOLTA, altamonte: A.PENHORA_VOLTA, ferrovale: G.BOCAFERRO_VOLTA, floresta: H.MARCO_VOLTA, salinas: S.MARE_VOLTA, passo: P0.TRINTA_VOLTA, garganta: K0.SOMBRA_VOLTA }; // onde se acorda
const SPOTS: Record<Mapa, SpawnZone[]> = { vale: SPAWN_ZONES, estrada: E.ESTRADA_ZONES, morro: M.MORRO_ZONES, baixada: B.BAIXADA_ZONES, breu: D.BREU_ZONES, brejo: F.BREJO_ZONES, altamonte: A.ALTAMONTE_ZONES, ferrovale: G.FERROVALE_ZONES, floresta: H.FLORESTA_ZONES, salinas: S.SALINAS_ZONES, passo: P0.PASSO_ZONES, garganta: K0.GARGANTA_ZONES };
// tudo que nasce em cada mapa: os spots, e os territórios de ferozes
export const ZONAS = Object.fromEntries((Object.keys(SPOTS) as Mapa[]).map((m) => [m, [...SPOTS[m], ...ISOLADOS[m]]])) as Record<Mapa, SpawnZone[]>;
// onde acorda quem caiu em (x, z) deste mapa: na cidade, ou no vilarejo do outro lado
export const acorda = (m: Mapa, x: number, z: number): [number, number] => { const v = VILAS[m]; return v?.la(x, z) ? v.em : VOLTA[m]; };
