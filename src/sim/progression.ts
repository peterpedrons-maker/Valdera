// Curva de XP dura (oldschool): 1→10 leva por volta de 1 hora de caça.

// O jogo está completo até aqui. O resto (mapas, habilidades e equipamentos do 60 ao 100) entra por levas, e só então isto sobe.
export const MAX_LEVEL = 50;

// monstros comuns do mesmo nível pra sair do nível n (REGRAS.md, seção 8)
export const killsFor = (n: number) => 8 + 0.35 * n * n + 6 * Math.pow(1.09, n);
// do 6 em diante aperta cada vez mais, no passo dos MMOs antigos: 10% a mais por nível (o dobro no 15, 3,5 vezes no 30, 5,4 no 49)
export const dureza = (n: number) => 1 + 0.1 * Math.max(0, n - 5);
// XP pra sair do nível n e ir pro n+1
export function xpToNext(n: number): number {
  if (n >= MAX_LEVEL) return Infinity;
  return Math.round(killsFor(n) * (8 + n * 9 + n * n * 0.8) * dureza(n));
}

// A XP de cada monstro é fixa (tipo e nível dele): não muda com o nível de quem bate. O que afasta do monstro fraco é a curva acima, que cresce muito mais rápido que ela.

// nos mapas abertos, monstro muito abaixo do jogador não derruba nada de valor
export const DROP_PENALTY_DIFF = -10;

// perda de XP ao morrer: 2% a 5% do nível atual, crescendo com o nível
export function deathXpLossPct(level: number): number {
  return Math.min(5, 2 + level * 0.03);
}
