// Curva de XP dura (oldschool): 1→10 leva por volta de 1 hora de caça.

export const MAX_LEVEL = 99;

// XP pra sair do nível n e ir pro n+1
export function xpToNext(n: number): number {
  if (n >= MAX_LEVEL) return Infinity;
  return Math.round(40 * Math.pow(n, 2.2) + 60 * n);
}

// multiplicador de XP pela diferença de nível (monstro − jogador)
export function levelDiffXp(diff: number): number {
  if (diff >= 5) return 1.2;
  if (diff >= -3) return 1;
  if (diff >= -6) return 0.7;
  if (diff >= -10) return 0.35;
  if (diff >= -14) return 0.15;
  return 0.05;
}

// nos mapas abertos, monstro muito abaixo do jogador não derruba nada de valor
export const DROP_PENALTY_DIFF = -10;

// perda de XP ao morrer: 2% a 5% do nível atual, crescendo com o nível
export function deathXpLossPct(level: number): number {
  return Math.min(5, 2 + level * 0.03);
}
