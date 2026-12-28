// SPOTS: os lugares fixos de caça (REGRAS.md, "Spots"). Uma zona com `spot` vira vários ninhos parados no mesmo
// lugar: cada ninho tem o seu bando, volta sozinho depois de morrer inteiro, e quem caça ali aprende a volta.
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
  dentro?: string; // masmorra ou gruta: com o jogador lá dentro (em qualquer andar) ninguém volta; ele saiu, em 3 minutos tudo se enche (tiles.ts)
}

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
  const n = z.groups >= 7 ? 2 : 1;
  return Array.from({ length: n }, (_, k) => { const a = z.z * 0.7 + z.x * 0.31 + k * 2.6, r = z.radius + 5 + ((Math.abs(z.x * 3 + z.z + k * 5)) % 4); return [Math.round(z.x + Math.cos(a) * r), Math.round(z.z + Math.sin(a) * r)]; });
}
// a que distância do meio ainda se está "no spot"
export const alcance = (z: SpawnZone) => z.radius + 5;
