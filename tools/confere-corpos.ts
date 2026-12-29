// Confere o tamanho da escultura de todos os corpos do jogo sem esculpir de verdade (mede a grade e monta uma versão bem grossa).
import { defDe, esculpeBicho, temBicho } from "../src/game/bichos/esculpe";
import { isCreature } from "../src/game/creature";
import { CLASS_APPEARANCE, characterGeometry } from "../src/game/gear";
import { vestir } from "../src/game/gear-classe";
import { chefeEq, FIGURINOS } from "../src/game/figurinos";
import { NPCS } from "../src/game/npcs";
import { MAN, PESSOAS, isPessoa } from "../src/game/pessoas";
import { GRADE } from "../src/game/sculpt";
import { CLASSES, type ClassId } from "../src/sim/data/classes";
import { ITEM_TPL } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import { fighter } from "../src/sim/prova";

const LIMITE = 6e6;
let maior = 0;
GRADE.mede = (p) => {
  maior = Math.max(maior, Number.isFinite(p) ? p : 1e12);
};
const ruins: string[] = [], lista: [string, number][] = [];
const ve = (nome: string, f: () => void) => {
  maior = -1;
  try {
    f();
  } catch (e) {
    ruins.push(`${nome}: ${(e as Error).message}`);
  }
  if (!(maior < LIMITE)) ruins.push(`${nome}: ${(maior / 1e6).toFixed(0)} milhões de pontos (limite ${LIMITE / 1e6})`);
  lista.push([nome, maior]);
};
for (const [id, t] of Object.entries(MONSTERS)) {
  const body = t.body ?? id;
  if (isPessoa(id) || isPessoa(body)) {
    const p = PESSOAS[isPessoa(id) ? id : body];
    ve(id, () => characterGeometry({ ...MAN, ...p.app }, p.eq, 1.6));
  } else if (isCreature(body)) ve(id, () => esculpeBicho(body, id));
  else ve(id, () => esculpeBicho("fera:" + body, id));
}
// Inimigo se mexe como gente (VISUAL.md): bicho com corpo próprio tem esqueleto completo. Fora disto só objeto que não dobra e bicho de
// mapa que ainda não abriu (ganha juntas quando o mapa entrar). O sineiro-gelo é um sino pendurado: tem os ossos dele (ombro, cotovelo, badalo). O canequinho mora num caneco duro: cintura, cabeça, ombro e cotovelo são dele
const SEM_JUNTA = new Set("canequinho olho-vidro vigia-pedra rocha-rolante abobora carrinho lampiao bloco-vivo ancora gelo-vivo fole corrente bolha-enxofre carroca-guerra estilhaco raiz-cristal rasgo homem-bau rebolo massa-azeda boneco-treino serragem-viva lamina-solta mal-acordado carretel-solto escorpiao-muralha foca agua-viva estrela-espinho polvo peixe-lanterna morsa pinguim frasco gosma devorador presa-longa rosa-brava coracao-pedra casal quadrado sineiro-gelo".split(" "));
const semJunta = [...new Set(Object.entries(MONSTERS).map(([id, t]) => t.body ?? id))].filter((b) => temBicho(b) && !SEM_JUNTA.has(b) && !defDe(b).juntas && !(b in FIGURINOS));
if (semJunta.length) ruins.push("sem esqueleto completo: " + semJunta.join(" "));
for (const [id, f] of Object.entries(FIGURINOS)) ve("figurino " + id, () => characterGeometry(f.app, chefeEq(id), 1));
for (const n of NPCS) ve("morador " + n.id, () => characterGeometry(n.app, n.eq, 1.75));
for (const cls of Object.keys(CLASSES) as ClassId[])
  for (const lv of [1, 5, 12, 18, 24, 30, 40]) {
    const d = fighter(cls, lv), eq = Object.fromEntries(Object.values(d.equip).flatMap((q) => { const t = q && ITEM_TPL[q.tpl]; return t?.visual && t.slot ? [[t.slot, t.visual]] : []; }));
    const w = CLASSES[cls].weapon as keyof typeof CLASS_APPEARANCE;
    ve(`${cls} nível ${lv}`, () => characterGeometry(CLASS_APPEARANCE[w], vestir(w, eq), 1));
  }
if (ruins.length) {
  console.error("Corpos com escultura quebrada:\n  " + ruins.join("\n  "));
  process.exit(1);
}
const m = lista.sort((a, b) => b[1] - a[1])[0];
console.log(`Corpos: ${lista.length} conferidos, o maior é ${m[0]} com ${(m[1] / 1e6).toFixed(1)} milhões de pontos.`);
