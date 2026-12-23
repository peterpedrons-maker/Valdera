import type { Clip } from "./anim";
import type { HandPose } from "./articulation";
import { coreografar, GUARDA, type Coreo } from "./coreo";
import { DOIS, MACHADO } from "./coreo-barbaro";
import { ARCO, BESTA } from "./coreo-cacadora";
import { GERAL } from "./coreo-geral";
import { GUERREIRO, KATANA } from "./coreo-guerreiro";
import { CAJADO, VARINHA } from "./coreo-mago";
import { MACA, PALADINO } from "./coreo-paladino";
import type { WeaponId } from "./rig";

// Qual coreografia cada arma usa em cada golpe. A segunda arma da classe herda as da primeira e troca só as que
// pedem outro gesto. Montadas na primeira vez que aparecem e guardadas.
const TABELA: Record<WeaponId, Record<string, Coreo>> = {
  greatsword: GUERREIRO,
  katana: { ...GUERREIRO, ...KATANA },
  sword: PALADINO,
  mace: { ...PALADINO, ...MACA },
  bow: ARCO,
  crossbow: BESTA,
  axe: MACHADO,
  axes: DOIS,
  staff: CAJADO,
  wand: VARINHA,
};
const feitas = new Map<string, Clip>();
export const AUTOS: Record<WeaponId, string[]> = { greatsword: ["auto1", "auto2", "auto3"], katana: ["auto1", "auto2"], sword: ["auto1", "auto2", "auto3"], mace: ["auto1", "auto2", "auto3"], axe: ["auto1", "auto2"], axes: ["auto1", "auto2"], bow: ["auto1"], crossbow: ["auto1"], staff: ["auto1", "auto2"], wand: ["auto1", "auto2"] };

export function coreo(id: string, w: WeaponId): Clip | null {
  const k = `${w}/${id}`, ok = feitas.get(k);
  if (ok) return ok;
  const c = TABELA[w][id] ?? GERAL[id];
  if (!c) return null;
  const clip = coreografar(k, { ...c, mL: c.mL ?? MAOS[id]?.[0] ?? (w === "staff" || w === "wand" ? "open" : undefined), mR: c.mR ?? MAOS[id]?.[1] }, w);
  feitas.set(k, clip);
  return clip;
}
const MAOS: Record<string, [HandPose?, HandPose?]> = { raios: ["spread"], prisao: ["spread"], foco: ["point"], "pele-urso": ["spread"], marca: ["point", "point"], aguia: ["open", "open"], espinhos: ["relax", "relax"], retorno: ["open", "open"], socorros: ["relax", "relax"], fio: ["open"], pele: ["grip"] };
// parado com a arma na mão: a própria guarda, com a ponta da arma vagando devagar
export function guarda(w: WeaponId): Clip {
  const k = `${w}/guarda`, ok = feitas.get(k);
  if (ok) return ok;
  const g = GUARDA[w], R = g.R!, b = g.b!;
  const clip = coreografar(k, { dur: 3.6, loop: true, passos: [
    { t: 0, ...g },
    { t: 0.9, R: [R[0] + 0.012, R[1] + 0.014, R[2] + 0.01], b: b && [b[0] + 0.05, b[1] + 0.03, b[2] + 0.02] },
    { t: 1.9, R: [R[0] - 0.008, R[1] - 0.012, R[2] + 0.016], b: b && [b[0] - 0.04, b[1] - 0.03, b[2] + 0.05] },
    { t: 2.8, R: [R[0] + 0.004, R[1] - 0.004, R[2] - 0.008], b: b && [b[0] - 0.02, b[1] + 0.03, b[2] - 0.03] },
  ], mL: w === "staff" ? "relax" : w === "wand" ? "open" : undefined }, w);
  feitas.set(k, clip);
  return clip;
}
