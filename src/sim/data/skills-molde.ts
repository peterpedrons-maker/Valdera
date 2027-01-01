import type { ClassId } from "../types";
import type { PathId, Skill, SkillGroup } from "./skills";

// Molde das habilidades de cada classe: `s` pronta, `p` do caminho, `l` ainda só no papel, `pas` passiva.
type S = Omit<Skill, "cls" | "group" | "lv">;
export const mk = (cls: ClassId) => ({
  s: (group: SkillGroup, lv: number, s: S): Skill => ({ cls, group, lv, ...s }),
  // do caminho: 5, 10, 15, 20, 30 e 50. Os dois caminhos abrem nos mesmos níveis, pra todo mundo
  p: (group: PathId, lv: 5 | 10 | 15 | 20 | 30 | 50, s: S): Skill => ({ cls, group, lv, ...s }),
  // ainda não dá pra usar
  l: (group: SkillGroup, lv: number, id: string, name: string, desc: string): Skill => ({ id, name, cls, group, lv, kind: group === "passiva" ? "passive" : "melee", mp: 0, cd: 0, color: "#c8b48a", desc, soon: true }),
});
export const pas = (id: string, name: string, val: [number, number], color: string, desc: string): S => ({ id, name, kind: "passive", mp: 0, cd: 0, val, color, desc });
