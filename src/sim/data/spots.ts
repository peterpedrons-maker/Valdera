// SPOTS: os lugares fixos de caça (REGRAS.md, "Spots"). Uma zona com `spot` vira vários ninhos parados no mesmo
// lugar: cada ninho tem o seu bando, volta sozinho depois de morrer inteiro, e quem caça ali aprende a volta.
import type { MonsterTpl } from "./monsters";

export type Renda = "ouro" | "equip" | "pedra" | "essencia" | "xp" | "pocao";
export type Modo = "sozinho" | "cuidado" | "grupo";
export interface Spot {
  id: string;
  name: string;
  lider: string; // nome do líder que aparece depois de tantos abates
  renda: Renda; // o que este lugar dá mais que os outros
  modo: Modo;
  dica: string;
}
export interface SpawnZone {
  monster: string;
  x: number;
  z: number;
  radius: number;
  groups: number; // num spot: quantos ninhos
  groupSize: [number, number];
  respawn: number; // segundos
  levels: [number, number];
  mix?: [string, number][]; // bando misturado: quem e quantos (vale mais que `monster` e `groupSize`)
  spot?: Spot;
  feroz?: boolean; // um inimigo só, forte e isolado (isolados.ts)
  dentro?: string; // masmorra ou gruta: com o jogador lá dentro (em qualquer andar) ninguém volta; ele saiu, em 3 minutos tudo se enche (tiles.ts)
}

// FEROZ: inimigo isolado, pra quem prefere caçar um por um. A força é a dele, igual pra toda espécie: multiplicar o bicho comum deixava a vespa fraca e o urso impossível.
// Medido em tools/bandos.ts. `atk` é por segundo: quem bate devagar bate mais forte, na mesma conta; até o nível 16 o golpe é mais leve, que ali o equipamento ainda é pouco
export const FEROZ = { hp: 3.7, def: 1.7, atk: 2.65, saque: 3 };
const entre = (a: number, v: number, b: number) => Math.max(a, Math.min(b, v));
// experiência: quantos comuns ele vale. No começo do jogo cada bicho já é um pedação do nível, então vale menos; depois do 25, cheio
export const ferozVale = (L: number) => 2 + 3 * entre(0, (L - 8) / 17, 1);
export const feroz = (t: MonsterTpl, L: number): MonsterTpl => ({
  ...t, name: `${t.name} Feroz`, feroz: true, scale: t.scale * 1.35, how: `Vive sozinho, e é muito mais forte que os outros. ${t.how ?? ""}`,
  hp: FEROZ.hp * (0.85 + 0.15 * entre(0.6, t.hp, 1.8)), def: entre(FEROZ.def, t.def * 1.25, 2.3), eva: Math.min(t.eva, 1.15), acc: Math.max(t.acc, 1.15),
  atk: ((FEROZ.atk * (t.attackCd[0] + t.attackCd[1])) / 2 / 1.9 / (t.power || 1)) * (0.7 + 0.3 * entre(0, (L - 8) / 8, 1)), xp: ferozVale(L),
  drops: { gold: Math.min(1, t.drops.gold * 2), potHp: t.drops.potHp * 2, potMp: t.drops.potMp * 2, equip: Math.min(1, t.drops.equip * FEROZ.saque), refine: Math.min(1, t.drops.refine * FEROZ.saque) },
  relics: t.relics?.map((q) => ({ ...q, p: Math.min(1, q.p * FEROZ.saque) })),
});
export const LIDER_A_CADA = 30; // abates no spot até o líder aparecer
export const RENDA: Record<Renda, { nome: string; k: number }> = {
  ouro: { nome: "+60% de ouro", k: 1.6 },
  equip: { nome: "+60% de chance de equipamento", k: 1.6 },
  pedra: { nome: "+80% de chance de pedra de refino", k: 1.8 },
  essencia: { nome: "o dobro de chance de essência", k: 2 },
  xp: { nome: "+15% de experiência", k: 1.15 },
  pocao: { nome: "o dobro de chance de poção", k: 2 },
};
export const MODO: Record<Modo, string> = { sozinho: "Dá pra ir sozinho", cuidado: "Sozinho, com cuidado", grupo: "Difícil: puxe um bando por vez" };

// posição de cada ninho: girassol — espalha por igual, sempre nos mesmos pontos
export function ninhos(z: SpawnZone): [number, number][] {
  if (z.groups === 1) return [[z.x, z.z]];
  return Array.from({ length: z.groups }, (_, k) => {
    const a = k * 2.39996 + z.x * 0.7, r = z.radius * Math.sqrt((k + 0.5) / z.groups);
    return [Math.round(z.x + Math.cos(a) * r), Math.round(z.z + Math.sin(a) * r)];
  });
}
// Desgarrados: um ou dois da mesma espécie na beirada do spot, sempre à vista dos outros. É o que deixa o lugar vivo sem misturar bicho
export function desgarrados(z: SpawnZone): [number, number][] {
  if (z.feroz) return [];
  const n = z.groups >= 7 ? 2 : 1;
  return Array.from({ length: n }, (_, k) => { const a = z.z * 0.7 + z.x * 0.31 + k * 2.6, r = z.radius + 5 + ((Math.abs(z.x * 3 + z.z + k * 5)) % 4); return [Math.round(z.x + Math.cos(a) * r), Math.round(z.z + Math.sin(a) * r)]; });
}
// a que distância do meio ainda se está "no spot"
export const alcance = (z: SpawnZone) => z.radius + 5;
