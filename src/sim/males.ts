import { SINAL } from "./data/mecanicas";
import type { Mob } from "./tiles";

// O QUE ESTÁ PEGANDO NO INIMIGO, em ícones: aparece no quadro do alvo e na barra do chefe. O desenho é o da habilidade que mais faz aquilo.
export interface Mal { id: string; icone: string; nome: string; cor: string; diz: string; n?: number }
const TEMPO: [keyof Mob, string, string, string, string][] = [
  ["stun", "areia", "Atordoado", "#ffe08a", "Não anda nem ataca."],
  ["rootT", "rede-cipo", "Preso", "#a8e07a", "Não sai do lugar."],
  ["slowT", "rasteira", "Lento", "#8ab8ff", "Anda e ataca 40% mais devagar."],
  ["weakT", "quebra", "Guarda quebrada", "#ffb45a", "Está com menos defesa."],
  ["markT", "abrir-guarda", "Guarda aberta", "#9ac0f0", "Recebe mais dano de todo mundo."],
  ["dullT", "clarao", "Enfraquecido", "#fff0a0", "Causa menos dano."],
  ["muteT", "quietude", "Calado", "#e8e0ff", "Não usa golpes especiais."],
];
export function malesDe(m: Mob): Mal[] {
  const l: Mal[] = (m.sinais ?? []).map((q) => ({ id: q.id, icone: q.id, nome: SINAL[q.id].nome, cor: SINAL[q.id].cor, diz: SINAL[q.id].diz, n: q.n || undefined }));
  for (const [k, icone, nome, cor, diz] of TEMPO) if ((m[k] as number) > 0) l.push({ id: k, icone, nome, cor, diz });
  if (m.dots.length) l.push({ id: "dots", icone: "rasgo", nome: "Ferida que dói", cor: "#ff7a6a", diz: "Sangramento, veneno ou fogo: perde vida aos poucos.", n: m.dots.length > 1 ? m.dots.length : undefined });
  return l;
}
