import { marcaDe, temMarca } from "../src/game/bichos/marcas";
import { VERSOES } from "../src/sim/data/versoes";
import { MAIN_OF } from "../src/game/rig";
// Confere o tamanho da escultura de todos os corpos do jogo sem esculpir de verdade (mede a grade e monta uma versão bem grossa).
import { defDe, esculpeBicho, temBicho } from "../src/game/bichos/esculpe";
import { ehCristal } from "../src/game/cristais";
import { MODELOS } from "../src/game/golpes-fx";
import { MEC_CHEFE } from "../src/sim/data/mec-chefes";
import * as THREE from "three";
import { CreatureView, isCreature } from "../src/game/creature";
import { CLASS_APPEARANCE, characterGeometry } from "../src/game/gear";
import { vestir } from "../src/game/gear-classe";
import { chefeEq, FIGURINOS } from "../src/game/figurinos";
import { NPCS } from "../src/game/npcs";
import { brilhaDe, trajeDe } from "../src/game/aparencia";
import { V_NATAL } from "../src/game/armas-natal";
import { PADRAO } from "../src/sim/data/aparencia";
import { FANTASIAS } from "../src/sim/data/fantasias";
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
for (const [id, p] of Object.entries(PESSOAS)) if (id.includes("@")) ve("versão " + id, () => characterGeometry({ ...MAN, ...p.app }, p.eq, 1));
for (const [id, l] of Object.entries(VERSOES)) l.forEach(([, nome, , det], i) => { const b = MONSTERS[id].body ?? id; if (det === "@") { if (!(`${id}@${i}` in PESSOAS)) ruins.push(`${nome}: sem roupa em pessoas.ts`); } else if (det) { if (!temMarca(det) || !isCreature(b)) ruins.push(`${nome}: detalhe "${det}" não existe`); else if (!marcaDe(det, b, defDe(b)).length) ruins.push(`${nome}: detalhe vazio`); } });
for (const [id, f] of Object.entries(FIGURINOS)) ve("figurino " + id, () => characterGeometry(f.app, chefeEq(id), 1));
// fantasias: as oito, no homem e na mulher, com cada arma que a classe usa (a roupa não pode passar do limite nem faltar peça)
for (const cls of Object.keys(CLASSES) as ClassId[]) for (const ap of PADRAO[cls]) for (const f of FANTASIAS) {
  const tipos = new Map(Object.values(ITEM_TPL).filter((t) => t.slot === "weapon" && t.classes?.includes(cls)).map((t) => [t.id.slice(0, t.id.indexOf("-")), t.id]));
  if (!f.por[cls] || tipos.size < 3) ruins.push(`fantasia ${f.id} ${cls}: ${tipos.size} armas`);
  for (const [tipo, tpl] of tipos) { const d = { cls, ap, fant: f.id, equip: { weapon: { uid: "x", tpl } } } as never, t = trajeDe(d); if (t.w.variant !== V_NATAL || Object.keys(brilhaDe(d)).length || (t.shield >= 0 && t.shield % 10000 !== V_NATAL)) ruins.push(`fantasia ${f.id} ${cls} ${tipo}: mostra o equipamento`); if (tipo === [...tipos.keys()][0]) ve(`fantasia ${f.id} ${cls} ${ap.fem ? "f" : "m"}`, () => characterGeometry(t.app, t.look, 1)); }
}
for (const n of NPCS) ve("morador " + n.id, () => characterGeometry(n.app, n.eq, 1.75));
for (const cls of Object.keys(CLASSES) as ClassId[])
  for (const lv of [1, 5, 12, 18, 24, 30, 40]) {
    const d = fighter(cls, lv), eq = Object.fromEntries(Object.values(d.equip).flatMap((q) => { const t = q && ITEM_TPL[q.tpl]; return t?.visual && t.slot ? [[t.slot, t.visual]] : []; }));
    const w = MAIN_OF[CLASSES[cls].weapon] as keyof typeof CLASS_APPEARANCE;
    ve(`${cls} nível ${lv}`, () => characterGeometry(CLASS_APPEARANCE[w], vestir(w, eq), 1));
  }
// monta de verdade todo inimigo com corpo emprestado: o Severino, com o corpo do Capitão Afogado, parava o desenho do jogo
for (const t of Object.values(MONSTERS)) if (t.body && t.body !== t.id && isCreature(t.body)) ve("corpo emprestado " + t.id, () => { new CreatureView({ tpl: t, level: t.levels[0], pos: new THREE.Vector3(), facing: 0, state: "idle", t: 0 } as never, new THREE.Scene()); });
// tudo que um golpe joga, faz subir ou puxa precisa existir: um nome errado parava o jogo de quem entrasse no andar do chefe (o Moinho, com a Balbina)
const tem = (id: string) => typeof MODELOS[id] === "function" || ehCristal(id);
for (const m of Object.values(MONSTERS)) for (const q of m.moves ?? []) for (const v of [q.v, q.then?.v]) for (const t of (v ?? "").split(" ")) if (t.includes(":") && !tem(t.split(":")[1])) ruins.push(`${m.id}, golpe ${q.id}: não existe o objeto ${t}`);
for (const [id, l] of Object.entries(MEC_CHEFE)) for (const m of l) if (m.obj && !tem(m.obj)) ruins.push(`${id}, mecânica ${m.nome}: não existe o objeto ${m.obj}`);
if (ruins.length) {
  console.error("Corpos com escultura quebrada:\n  " + ruins.join("\n  "));
  process.exit(1);
}
const m = lista.sort((a, b) => b[1] - a[1])[0];
console.log(`Corpos: ${lista.length} conferidos, o maior é ${m[0]} com ${(m[1] / 1e6).toFixed(1)} milhões de pontos.`);
