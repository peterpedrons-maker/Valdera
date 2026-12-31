import type { CharacterData } from "./character";
import { ITEM_TPL } from "./data/items";
import { findSpot } from "./inventory";
import { modValue } from "./loot";
import { Rng } from "./rng";
import type { ItemInstance, StatKey } from "./types";

// A Varinha vinha com o Orbe, e a Sineta com o Livro, numa peça só. Agora são duas. Quem já tinha recebe a outra metade, uma vez,
// com o mesmo nível, raridade, reforço e encaixes. Se a mochila estiver cheia ela espera (`d.espera`) e entra quando houver lugar.
const PAR: Record<string, string> = { varinha: "orbe", sineta: "livro" };
const outraMetade = (it: ItemInstance, uid: string): ItemInstance | null => {
  const [tipo, ...resto] = it.tpl.split("-"), id = `${PAR[tipo]}-${resto.join("-")}`, t = ITEM_TPL[id];
  if (!PAR[tipo] || !t) return null;
  let n = 7; for (const c of it.uid + it.tpl) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const rng = new Rng(n), pool: StatKey[] = ["hpMax", "def", "mres"], g = it.grade ?? "comum";
  const mods = (it.mods ?? []).slice(0, 3).map(() => { const stat = pool.splice(Math.floor(rng.next() * pool.length), 1)[0]; return { stat, value: modValue(stat, g, t.level, rng) }; });
  return { uid, tpl: id, qty: 1, grade: g, mods, sockets: it.sockets ?? 0, refine: it.refine ?? 0, ...(it.por ? { por: it.por } : {}) };
};
export function separaPares(d: CharacterData): void {
  if (!d.pares) {
    const novo = () => "i" + d.uidSeq++;
    d.pares = true;
    const mao = d.equip.weapon && outraMetade(d.equip.weapon, novo());
    if (mao && !d.equip.offhand) d.equip.offhand = mao;
    for (const it of [...d.inv.map((q) => q.item), ...(d.cofre?.inv ?? []).map((q) => q.item)]) { const o = outraMetade(it, novo()); if (o) (d.espera ??= []).push(o); }
  }
  while (d.espera?.length) { const s = findSpot(d.inv, d.espera[0]); if (!s) return; d.inv.push({ item: d.espera.shift()!, x: s[0], y: s[1] }); }
  delete d.espera;
}
