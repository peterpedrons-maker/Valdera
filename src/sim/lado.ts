import { SKILL } from "./data/skills";

// PRA ONDE O CORPO OLHA numa habilidade. O servidor vira o corpo pro alvo antes de bater, mas isso não chega em quem joga: sem esta conta, a magia que sai pra frente acertava o
// bicho marcado e era desenhada pro lado em que o boneco estava andando. O que sai em frente segue os quadrados que feriram; o resto, o lugar escolhido ou o alvo
const EM_FRENTE = new Set(["line", "cone", "arc", "plow"]), SEM_LADO = new Set(["ring", "shout", "buff", "heal", "song", "back", "blink", "channel", "revive", "monta", "trap", "totem"]);
export function ladoDe(id: string, tiles: [number, number][], eu: { x: number; z: number }, at: [number, number] | null, mob: { x: number; z: number } | null): number | null {
  const k = SKILL[id]?.kind; if (!k || SEM_LADO.has(k)) return null;
  let x = 0, z = 0;
  if (EM_FRENTE.has(k)) for (const [a, b] of tiles) (x += a - eu.x), (z += b - eu.z);
  else if (at) (x = at[0] - eu.x), (z = at[1] - eu.z);
  else if (mob) (x = mob.x - eu.x), (z = mob.z - eu.z);
  return Math.abs(x) + Math.abs(z) < 0.01 ? null : Math.atan2(x, z);
}
