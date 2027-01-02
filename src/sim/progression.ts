import { AJ, aj } from "./data/aj";
// Curva de XP oldschool: o começo anda (1→10 em menos de 1 hora de caça), e a dureza fica pro fim.

// O jogo está completo até aqui. O resto (mapas, habilidades e equipamentos do 60 ao 100) entra por levas, e só então isto sobe.
export const MAX_LEVEL = 50;

// FORÇA DO NÍVEL (pedido do dono, 31/12): a cada nível, gente e bicho ficam 8% da força do nível 1 mais fortes em vida, ataque e defesa, pela mesma curva.
// Do mesmo nível a luta não muda (o que um ganha o outro também ganha); de níveis diferentes, a distância pesa nas duas pontas: quem bate de baixo quase não
// fura a armadura de cima (`corte`, em combat.ts). Multiplica o total, equipamento e atributos incluídos.
// Cada classe cresce mais no que é boa (`cresce`, em data/classes.ts); 8 é a média, e é a dos bichos.
export const forcaDoNivel = (L: number, porNivel = 8): number => 1 + (porNivel / 100) * (Math.max(1, L) - 1);

// monstros comuns do mesmo nível pra sair do nível n (REGRAS.md, seção 8)
export const killsFor = (n: number) => 8 + 0.35 * n * n + 6 * Math.pow(1.09, n);
// do 6 em diante aperta cada vez mais, no passo dos MMOs antigos: 10% a mais por nível (o dobro no 15, 3,5 vezes no 30, 5,4 no 49)
export const dureza = (n: number) => 1 + 0.1 * Math.max(0, n - 5);
// folga do começo: até o 6 pede 42% do que a conta acima diria, e a folga vai acabando até o 40; dali em diante aperta mais 1,5% por nível
export const folga = (n: number) => (0.42 + 0.58 * Math.pow(Math.max(0, Math.min(1, (n - 6) / 34)), 1.2)) * (1 + 0.015 * Math.max(0, n - 40));
// alívio de quem ainda está subindo: do 8 ao 20 pede metade, e volta devagar até o 40. Os três primeiros níveis já passam em 6 a 8 monstros; do 40 em diante nada muda
export const alivio = (n: number) => (n <= 20 ? 1 - 0.5 * Math.max(0, Math.min(1, (n - 3) / 5)) : 0.5 + 0.5 * Math.min(1, (n - 20) / 20));
const bruta = (n: number) => killsFor(n) * (8 + n * 9 + n * n * 0.8) * dureza(n);
// XP pra sair do nível n e ir pro n+1
export function xpToNext(n: number): number {
  if (n >= MAX_LEVEL) return Infinity;
  return (AJ[`x/${n}`] as number | undefined) ?? Math.max(1, Math.round(bruta(n) * folga(n) * alivio(n) * aj("g/xp-nivel")));
}
// a curva muda de tempos em tempos: quem está no meio do nível fica com a mesma parte da barra. `curva` no personagem diz em qual ele está
export const CURVA = 3;
const ANTES: Record<number, (n: number) => number> = { 1: (n) => Math.round(bruta(n)), 2: (n) => Math.round(bruta(n) * folga(n)) }; // o que cada curva velha pedia
export function acertaCurva(d: { level: number; xp: number; curva?: number }) {
  if (d.curva === CURVA) return;
  if (d.level < MAX_LEVEL) d.xp = Math.min(xpToNext(d.level) - 1, Math.round((d.xp * xpToNext(d.level)) / ANTES[d.curva ?? 1](d.level)));
  d.curva = CURVA;
}

// Bicho fraco rende pouco (pedido do dono, 31/12: "ir diminuindo conforme ele fica muito level acima"). Até 3 níveis abaixo de quem mata, a XP é inteira; dali cai a cada
// nível, até 5% com 11 ou mais. Vale pra todo inimigo, chefe também, e em grupo cada um pelo próprio nível. Missão não muda
const QUEDA = [0.85, 0.7, 0.55, 0.4, 0.28, 0.18, 0.1];
export const xpPorNivel = (eu: number, dele: number): number => { const d = eu - dele; return d <= 3 ? 1 : QUEDA[d - 4] ?? 0.05; };
// Bicho muito acima não é só questão de paciência (Petry e Stall, 31/12: "só muda o tempo de matar"). Até 4 níveis acima, nada muda; dali, a cada nível, quem bate nele tira 10%
// a menos e apanha 12% a mais. Vale no mundo todo, menos na masmorra de grupo, que tem a conta dela
export const ACIMA_LIVRE = 4;
export const acima = (eu: number, dele: number): { tira: number; leva: number } => { const d = Math.max(0, dele - eu - ACIMA_LIVRE); return { tira: Math.max(0.2, 1 - 0.1 * d), leva: Math.min(2.5, 1 + 0.12 * d) }; };
export const FEROZ_CONTA = 2; // o feroz conta como dois níveis abaixo do que é: enfrentar os do próprio nível é que rende

// nos mapas abertos, monstro muito abaixo do jogador não derruba nada de valor
export const DROP_PENALTY_DIFF = -10;

// perda de XP ao morrer: 2% a 5% do nível atual, crescendo com o nível
export function deathXpLossPct(level: number): number {
  return Math.min(5, 2 + level * 0.03);
}
