import type { Rng } from "./rng";

// Fórmula de dano única, usada por jogador e monstros (e, no online, só pelo servidor).

export interface Attacker {
  atk: number;
  acc: number;
  critRate: number; // %
  critDmg: number; // % extra
  pen: number; // % da defesa ignorada
  corte?: number; // força do nível de quem bate: contra ela é que a defesa conta
}
export interface Defender {
  def: number;
  eva: number;
  block?: number; // % de chance de bloquear (escudo)
}
export interface HitResult {
  dmg: number;
  miss: boolean;
  crit: boolean;
  blocked: boolean;
}

export function hitChance(acc: number, eva: number) {
  return Math.min(0.98, Math.max(0.5, 0.9 + (0.6 * (acc - eva)) / (eva + 60)));
}

export function rollHit(a: Attacker, d: Defender, power: number, rng: Rng): HitResult {
  if (a.acc !== Infinity && !rng.chance(hitChance(a.acc, d.eva))) return { dmg: 0, miss: true, crit: false, blocked: false };
  const raw = a.atk * power * rng.range(0.92, 1.08);
  const defEff = d.def * (1 - a.pen / 100);
  let dmg = raw * (100 / (100 + defEff / (a.corte ?? 1)));
  const crit = rng.chance(a.critRate / 100);
  if (crit) dmg *= 1 + a.critDmg / 100;
  const blocked = !!d.block && rng.chance(d.block / 100);
  if (blocked) dmg *= 0.5; // bloqueio segura metade
  return { dmg: Math.max(1, Math.round(dmg)), miss: false, crit, blocked };
}
