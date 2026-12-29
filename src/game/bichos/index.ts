import { AVES } from "./aves";
import type { Def } from "./base";
import { COISAS } from "./coisas";
import { GIGANTES } from "./gigantes";
import { INSETOS } from "./insetos";
import { SERRARIA_BICHOS } from "./serraria";
import { MOINHO_BICHOS } from "./moinho";
import { CASTELO_BICHOS } from "./castelo";
import { FERROVALE_BICHOS } from "./ferrovale";
import { FORTE_COMUNS } from "./forte";
import { FORTE_CHEFES } from "./forte-chefes";
import { PEDREIRA_BICHOS } from "./pedreira";
import { POCOS_BICHOS } from "./pocos";
import { CASULOS_BICHOS } from "./casulos";
import { FLORESTA_BICHOS } from "./floresta";
import { SALINAS_BICHOS } from "./salinas";
import { GARGANTA_BICHOS } from "./garganta";
import { PASSO_BICHOS } from "./passo";
import { CAVALOS } from "./cavalos";
import { QUADS } from "./quad";
import { RASTEIROS } from "./rasteiros";

// de qual desenho sai cada monstro (id do bestiário → construtor)
import { CHEFES_FERAS } from "./chefes-feras";
import { CHEFES_GENTE } from "./chefes-gente";
export const BICHOS: Record<string, () => Def> = { ...QUADS, ...CAVALOS, ...INSETOS, ...AVES, ...RASTEIROS, ...GIGANTES, ...COISAS, ...CHEFES_GENTE, ...CHEFES_FERAS, ...MOINHO_BICHOS, ...SERRARIA_BICHOS, ...CASULOS_BICHOS, ...CASTELO_BICHOS, ...FERROVALE_BICHOS, ...POCOS_BICHOS, ...FORTE_COMUNS, ...FORTE_CHEFES, ...PEDREIRA_BICHOS, ...FLORESTA_BICHOS, ...SALINAS_BICHOS, ...PASSO_BICHOS, ...GARGANTA_BICHOS };
