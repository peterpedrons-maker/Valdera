import type { Game, Hud } from "@/game/Game";
import type { Mapa } from "@/sim/data/passagens";

// A MISSÃO QUE O MAPA MOSTRA (dono, 02/01/2027: "o mapa vai ficar ruim com esse monte de número"): uma de cada vez, escolhida na lista ao lado do mapa ou no quadro da tela.
// Ninguém escolheu: a primeira que tem área nesta região. Escolheu nenhuma (""): o mapa fica limpo. O minimapa segue a mesma
export function focoDe(game: Game, hud: Hud, m: Mapa) {
  if (game.noMapa === "") return null;
  const l = hud.quests.filter((q) => !q.done && !q.ready && q.areas[m]?.length);
  return l.find((q) => q.id === game.noMapa) ?? l.find((q) => !q.dia) ?? l[0] ?? null;
}
