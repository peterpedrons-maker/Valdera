import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { attrCost } from "../src/sim/data/classes";
import { ITEM_TPL } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import { QUESTS } from "../src/sim/data/people";
import { premioDe } from "../src/sim/acoes";
import { Character } from "../src/sim/character";
import { PATHS, SKILL, classSkills } from "../src/sim/data/skills";
import { fighter } from "../src/sim/prova";
import type { ClassId } from "../src/sim/types";
import ATLAS from "../src/atlas.json";
import { rostoDe } from "../src/ui/kit";
import { Quests } from "../src/ui/Windows";
import { Skills } from "../src/ui/Skills";

// As janelas abrem com qualquer dado do jogo? (npm run janelas) Uma janela que quebrava ao desenhar derrubava a tela inteira: a missão do Varro, com
// prêmio "da sua classe", deixava tudo preto. Aqui cada missão é desenhada em cada classe, e cada habilidade em cada nível. Também: devolver pontos fecha a conta.
const CLS: ClassId[] = ["guerreiro", "paladino", "cacador", "barbaro", "mago", "clerigo", "bardo", "ladino"];
let n = 0;
for (const q of QUESTS) { const id = rostoDe(MONSTERS[q.monster]); assert.ok(id in ATLAS.retratos.map || id in ATLAS.bichos.map, `"${q.title}": ${q.monster} sem retrato`); }
for (const cls of CLS) {
  const ch = new Character(fighter(cls, 40, false)), game = { ch } as never;
  for (const q of QUESTS) {
    const p = premioDe(q, cls);
    assert.ok(!q.item || (p && ITEM_TPL[p]), `prêmio de "${q.title}" pra ${cls}: ${q.item?.[0]}`);
    for (const [done, ready] of [[false, false], [false, true], [true, false]]) {
      const hud = { quests: [{ id: q.id, title: q.title, name: MONSTERS[q.monster].name, giver: "Alguém", n: 0, need: q.n, done, ready }] } as never;
      const t = renderToStaticMarkup(<Quests game={game} hud={hud} />); assert.ok(t.includes(q.title.replace(/&/g, "&amp;")) && !t.includes("undefined"), q.id), n++;
    }
  }
  for (const lv of [1, 4, 5, 20, 50]) { const c = new Character(fighter(cls, lv, false)); assert.ok(renderToStaticMarkup(<Skills game={{ ch: c } as never} hud={{ level: lv, sp: c.d.sp, choose: false, bar: [] } as never} start={() => () => {}} place={() => {}} />).length > 500), n++; }
  // atributos: devolver um a um e tudo dá o que se gastou, sem ponto nascer nem sumir, passando pelas faixas de 2 e 3 pontos
  const c = new Character(fighter(cls, 50, false)), soma = () => { const b = new Character(fighter(cls, 1, false)); let t = c.d.points; for (const k of ["vit", "int", "for", "des"] as const) { const base = c.prim[k] - c.d.alloc[k]; for (let v = base; v < c.prim[k]; v++) t += attrCost(v); } void b; return t; };
  const antes = soma(); for (let i = 0; i < 400; i++) { const k = (["vit", "int", "for", "des"] as const)[(i * 7 + (i >> 3)) % 4]; if (i % 3) c.devolve(k); else c.allocate(k); assert.equal(soma(), antes), assert.ok(c.d.points >= 0 && c.d.alloc[k] >= 0); }
  c.devolveTudo(); assert.equal(c.d.points, antes); assert.deepEqual(Object.values(c.d.alloc), [0, 0, 0, 0]); assert.equal(c.devolve("for"), false);
  // habilidades: descer devolve o ponto; no começo dela não desce mais, e a do outro caminho fecha e sai da barra
  const h = new Character(fighter(cls, 50, false)), conta = () => h.d.sp + Object.entries(h.d.skills).reduce((t, [id, v]) => t + v - 1 + (h.other(SKILL[id]) ? 1 : 0), 0);
  h.refazHabilidades(); const total = h.d.sp; h.d.path = null; const livre = h.canChoose; if (livre) { h.choosePath(PATHS[cls]![0].id); }
  for (let i = 0; i < 300; i++) { const ids = Object.keys(h.d.skills), outros = classSkills(cls).map((s) => s.id), id = i % 5 ? ids[(i * 13) % ids.length] : outros[(i * 11) % outros.length]; if (i % 2) h.raise(id); else h.desce(id); assert.equal(conta(), total, `${cls}: ${id}`); for (const r of h.d.bar) if (r?.startsWith("s:")) assert.ok(h.skillLv(r.slice(2)) > 0, r); }
  assert.equal(h.desce("constructor"), false);
}
console.log(`Janelas conferidas: ${n} telas em 8 classes, ${QUESTS.length} missões. Devolver pontos fecha a conta.`);
