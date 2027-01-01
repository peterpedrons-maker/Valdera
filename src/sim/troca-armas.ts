import type { CharacterData } from "./character";
import { refineCost } from "./craft";
import { ENGRAVE, scrollId, tierOf } from "./data/extras";
import { ITEM_TPL } from "./data/items";
import { findSpot } from "./inventory";
import { modValue } from "./loot";
import { Rng } from "./rng";
import { GRADES } from "./stats";
import type { Grade, ItemInstance, StatKey } from "./types";

// CADA ARMA VIROU UM ITEM SÓ (31/12/2026, ARMAS-MAOS.md). Aqui mora a passagem de quem jogava antes: a Daikatana (guardada pro Samurai) vira Alabarda; a Espada e o Escudo do
// Paladino viram Maça e Escudo. Espada ou maça com escudo no corpo viram UMA peça, com a melhor raridade e o melhor reforço das duas; as runas e o material do reforço da outra
// voltam. Ninguém perde nada. Dá pra rodar quantas vezes quiser: depois da primeira não sobra nada pra trocar.
const VIROU: Record<string, string> = { daikatana: "alabarda", espada: "maca", escudo: "maca" };
const TREINO: [string, string][] = [["daikatana", "alabarda"], ["espada", "maca"]];
const tipo = (id: string) => id.slice(0, id.indexOf("-"));
const semente = (t: string) => { let n = 7; for (const c of t) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; };

// uma peça só, no lugar em que estiver (mochila, armazém, leilão, barraca)
export function trocaArma(it: ItemInstance): ItemInstance {
  const de = tipo(it.tpl), para = VIROU[de], id = para && `${para}-${it.tpl.slice(de.length + 1)}`;
  if (!id || !ITEM_TPL[id]) return it;
  it.tpl = id;
  if (de === "escudo" && it.mods?.length) { // os bônus do escudo são de defesa: na arma, viram os de arma, da mesma raridade
    const rng = new Rng(semente(it.uid)), pool: StatKey[] = ["atk", "acc", "critRate", "critDmg", "atkPct", "atkSpd", "pen"], g: Grade = it.grade ?? "comum";
    it.mods = it.mods.slice(0, pool.length).map(() => { const stat = pool.splice(Math.floor(rng.next() * pool.length), 1)[0]; return { stat, value: modValue(stat, g, ITEM_TPL[id].level, rng) }; });
  }
  return it;
}
// só pra mostrar (tela de escolher personagem): o que a pessoa vai vestir quando entrar. Peça que não existe mais fica de fora, em vez de derrubar a tela
export function trocaVeste(equip: CharacterData["equip"]): CharacterData["equip"] {
  const { offhand, ...eq } = structuredClone(equip ?? {}) as CharacterData["equip"] & { offhand?: ItemInstance };
  if (eq.weapon) trocaArma(eq.weapon); else if (offhand) eq.weapon = trocaArma(offhand);
  for (const k of Object.keys(eq) as (keyof typeof eq)[]) if (!eq[k] || !ITEM_TPL[eq[k]!.tpl]) delete eq[k];
  return eq;
}
const grau = (it: ItemInstance) => GRADES.indexOf(it.grade ?? "comum");

// devolve se mexeu em alguma coisa
export function trocaArmas(d: CharacterData, novo: () => string): boolean {
  const eq = d.equip as CharacterData["equip"] & { offhand?: ItemInstance }, esc = eq.offhand, sobra: ItemInstance[] = (d.espera ??= []);
  let mudou = false;
  if (esc) {
    delete eq.offhand, (mudou = true);
    const w = eq.weapon;
    if (w && VIROU[tipo(w.tpl)] === "maca" || (w && tipo(w.tpl) === "maca")) {
      // a base é a arma; a raridade, o nível e o reforço são os da melhor
      const nvE = ITEM_TPL[`maca-${esc.tpl.slice(esc.tpl.indexOf("-") + 1)}`]?.level ?? 0;
      trocaArma(w!);
      if (nvE > ITEM_TPL[w!.tpl].level && nvE <= d.level && grau(esc) >= grau(w!)) w!.tpl = `maca-${esc.tpl.slice(esc.tpl.indexOf("-") + 1)}`;
      if (grau(esc) > grau(w!)) { const q = trocaArma({ ...esc }); (w!.grade = esc.grade), (w!.mods = q.mods), esc.mae && !w!.mae && (w!.mae = esc.mae); }
      const a = w!.refine ?? 0, b = esc.refine ?? 0, menos = Math.min(a, b), T = tierOf(ITEM_TPL[w!.tpl].level);
      (w!.refine = Math.max(a, b)), (w!.sockets = Math.max(w!.sockets ?? 0, esc.sockets ?? 0)), (w!.chis ||= esc.chis);
      let pedras = 0, ouro = 0; for (let k = 0; k < menos; k++) { const c = refineCost(w!, k); (pedras += c.stones), (ouro += c.gold); }
      if (pedras && ITEM_TPL[`pedra-refino-${T}`]) sobra.push({ uid: novo(), tpl: `pedra-refino-${T}`, qty: pedras });
      d.gold += ouro;
      for (const g of esc.engr ?? []) if (g && ENGRAVE[g.stat]) sobra.push({ uid: novo(), tpl: scrollId(g.stat, T), qty: 1 });
    } else sobra.push(trocaArma(esc));
  }
  const ve = (it?: ItemInstance | null) => { if (it && VIROU[tipo(it.tpl)]) trocaArma(it), (mudou = true); };
  for (const it of [...Object.values(d.equip), ...d.inv.map((q) => q.item), ...(d.cofre?.inv ?? []).map((q) => q.item), ...(d.vendidos ?? []).map((q) => q.it)]) ve(it);
  for (const [de, para] of TREINO) if (d.train?.[de]) { const a = d.train[de], b = d.train[para]; if (!b || a[0] > b[0]) d.train[para] = a; delete d.train[de]; }
  while (sobra.length) { const q = sobra[0], junto = d.inv.find((e) => e.item.tpl === q.tpl && (ITEM_TPL[q.tpl].stack ?? 1) >= e.item.qty + q.qty); if (junto) junto.item.qty += q.qty; else { const s = findSpot(d.inv, q); if (!s) break; d.inv.push({ item: q, x: s[0], y: s[1] }); } sobra.shift(); }
  if (!sobra.length) delete d.espera;
  return mudou;
}
