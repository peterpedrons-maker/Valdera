import type { ClassId } from "../types";
import type { PathId, Skill, SkillGroup } from "./skills";

// Molde das habilidades de cada classe: `s` pronta, `p` do caminho, `l` ainda só no papel, `pas` passiva.
type S = Omit<Skill, "cls" | "group" | "lv" | "altLv">;
export const mk = (cls: ClassId) => ({
  s: (group: SkillGroup, lv: number, s: S): Skill => ({ cls, group, lv, ...s }),
  // do caminho: 5, 15, 20 e 30 pra quem escolheu; dez níveis depois pra quem é do outro
  p: (group: PathId, lv: 5 | 15 | 20 | 25 | 30 | 50, s: S): Skill => ({ cls, group, lv, altLv: lv + 10, ...s }),
  // ainda não dá pra usar
  l: (group: SkillGroup, lv: number, id: string, name: string, desc: string, altLv?: number): Skill => ({ id, name, cls, group, lv, altLv, kind: group === "passiva" ? "passive" : "melee", mp: 0, cd: 0, color: "#c8b48a", desc, soon: true }),
});
export const pas = (id: string, name: string, val: [number, number], color: string, desc: string): S => ({ id, name, kind: "passive", mp: 0, cd: 0, val, color, desc });
