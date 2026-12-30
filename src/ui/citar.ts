import { sfx } from "@/game/audio";
import { citado } from "@/sim/stats";
import type { ItemInstance } from "@/sim/types";
import { hideTip } from "./kit";

// MOSTRAR UM ITEM NA CONVERSA: põe ‹nome› na linha que se está escrevendo. No celular a janela da conversa ainda vai abrir, por isso o rascunho mora aqui fora.
export const rascunho = { texto: "", itens: new Map<string, string>() };
export function linkaItem(it: ItemInstance) {
  const c = citado(it);
  if (rascunho.itens.size > 20) rascunho.itens.clear();
  rascunho.itens.set(c, it.uid), (rascunho.texto += `${c} `);
  hideTip(), sfx.click(), window.dispatchEvent(new Event("aurem-link"));
}
export const junta = (t: string) => { const x = rascunho.texto; rascunho.texto = ""; return x ? (t && !t.endsWith(" ") ? t + " " : t) + x : t; };
