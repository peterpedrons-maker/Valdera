import { AVES } from "./aves";
import type { Def } from "./base";
import { COISAS } from "./coisas";
import { GIGANTES } from "./gigantes";
import { INSETOS } from "./insetos";
import { QUADS } from "./quad";
import { RASTEIROS } from "./rasteiros";

// de qual desenho sai cada monstro (id do bestiário → construtor)
export const BICHOS: Record<string, () => Def> = { ...QUADS, ...INSETOS, ...AVES, ...RASTEIROS, ...GIGANTES, ...COISAS };
