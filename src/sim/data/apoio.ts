// APOIO: o que cada habilidade dá pra quem está no seu grupo (REGRAS.md, 10b). O número é a parte do valor da habilidade que chega no amigo.
// Todo caminho de toda classe tem o que dar até o nível 20; Clérigo e Bardo têm bem mais. De quem vem de fora vale a regra: do mesmo tipo, só o mais forte (a vida que volta soma).
import type { ClassId } from "../types";
import { SKILL, skillVal, type Skill } from "./skills";

export type TipoApoio = "dano" | "critico" | "critdano" | "velocidade" | "defesa" | "vidamax" | "mana" | "vida" | "veu";
export interface Apoio { da: Partial<Record<TipoApoio, number>>; limpa?: true }
export const APOIO_LONGE = 10; // quadrados até onde chega
export const CURA_LONGE = 8; // idem, pra cura num amigo
// cura em companheiro é o ofício do suporte: rende mais nele do que em si mesmo. Assim o Clérigo salva o grupo sem ficar imortal sozinho nem no duelo
export const CURA_ALIADO: Partial<Record<ClassId, number>> = { clerigo: 2 };
export const APOIO: Record<string, Apoio> = {
  // o de cada classe no nível 8 (DE_GRUPO em skills.ts): vale igual pra quem usa e pra quem recebe
  "linha-frente": { da: { defesa: 1 } },
  "pao-repartido": { da: { vidamax: 1 } },
  "faro": { da: { critico: 1 } },
  "batuque": { da: { velocidade: 1 } },
  "runa-partilhada": { da: { dano: 1 } },
  "prece-manha": { da: { vida: 1 } },
  "cantiga-estrada": { da: { mana: 1 } },
  "sinal": { da: { critdano: 1 } },
  // Guerreiro: o empurrão curto
  grito: { da: { dano: 1 } },
  muralha: { da: { defesa: 0.3 } },
  // Paladino: a guarda, ou a luz na arma de todos
  fulgor: { da: { dano: 0.16 } },
  bencao: { da: { defesa: 0.4, dano: 0.4 } },
  voto: { da: { dano: 1 } },
  "bencao-coragem": { da: { dano: 1, critico: 0.5 } },
  // Caçador: aponta o alvo, ou tira o grupo da vista
  sumico: { da: { defesa: 0.15 } },
  aguia: { da: { critico: 0.4 } },
  uivo: { da: { dano: 0.5 } },
  // Bárbaro: a pressa e mais corpo
  furia: { da: { velocidade: 0.25 } },
  "pele-urso": { da: { vidamax: 0.5 } },
  // Mago: mana
  foco: { da: { mana: 2.5 } },
  familiar: { da: { mana: 0.7 } },
  clareza: { da: { mana: 1 } },
  // Ladino: mostra onde dói, ou empresta o veneno
  "lamina-verde": { da: { dano: 2 } },
  "sangue-frio": { da: { critdano: 1.5 } },
  // Clérigo: de pé
  veu: { da: { veu: 1.2 } },
  vela: { da: { vida: 2 } },
  clamor: { da: { vida: 2 } },
  zelo: { da: { dano: 0.5 } },
  lavar: { da: {}, limpa: true },
  // Bardo: tudo que toca é pra todo mundo
  refrao: { da: { vida: 5, veu: 2 } },
  avancar: { da: { dano: 1 } },
  "hino-lamina": { da: { critico: 1, critdano: 1.5 } },
  "hino-tempestade": { da: { velocidade: 1 } },
  "hino-muralha": { da: { defesa: 1 } },
};
// curas e guardas de um só: vão pra quem está pior no grupo (ou pro amigo escolhido), você incluído
export const NUM_AMIGO = new Set(["alento", "cura", "anjo"]);

// de quanto em quanto a vida desta habilidade volta (a Vela é de 3 em 3 segundos, a Prece de 10 em 10; o resto é o total ao longo da duração)
const CADA: Record<string, number> = { vela: 3, "prece-manha": 10 };
const ritmo = (s: Skill) => CADA[s.id] ?? (s.dur || 1);
export const vidaPorSegundo = (s: Skill, v: number) => v / ritmo(s);
const n = (x: number) => x.toLocaleString("pt-BR", { maximumFractionDigits: x < 10 ? 1 : 0 });
const FALA: Record<TipoApoio, (x: string, s: Skill) => string> = {
  dano: (x) => `${x}% a mais de dano`,
  critico: (x) => `${x}% a mais de chance de crítico`,
  critdano: (x) => `${x}% a mais de dano crítico`,
  velocidade: (x) => `golpes e recargas ${x}% mais rápidos`,
  defesa: (x) => `${x}% menos dano recebido`,
  vidamax: (x) => `${x}% a mais de vida máxima`,
  mana: (x) => `mana voltando ${x}% mais rápido`,
  vida: (x, s) => `${x}% da vida ${CADA[s.id] ? "a cada" : "em"} ${ritmo(s)} segundos`,
  veu: (x) => `um véu que segura ${x}% da vida máxima`,
};
// o que está valendo agora, com os números já prontos (o que o amigo mandou)
export const falaRecebido = (id: string, da: Apoio["da"]) => (Object.entries(da) as [TipoApoio, number][]).map(([t, v]) => FALA[t](n(t === "vida" ? v * 100 * ritmo(SKILL[id]) : v * 100), SKILL[id])).join(" e ") + ".";
export function falaApoio(id: string, lv: number): string | null {
  const s = SKILL[id];
  if (id === "reviver") return "Em grupo: usada de pé, levanta um amigo caído a até 6 quadrados.";
  if (id === "alento") return "Em grupo: vai pra quem estiver pior por perto, ou pro amigo que você escolher, e nele cura o dobro.";
  if (id === "agua-benta") return "Em grupo: cura também quem estiver pior por perto, e nele o dobro.";
  if (id === "poco" || id === "chuva-mansa") return "Em grupo: cura todos que estiverem dentro, e neles o dobro.";
  if (NUM_AMIGO.has(id)) return "Em grupo: vai pra quem estiver pior por perto, ou pro amigo que você escolher.";
  const a = APOIO[id];
  if (!s || !a) return null;
  const v = skillVal(s, Math.max(1, lv)), l = (Object.entries(a.da) as [TipoApoio, number][]).map(([t, k]) => FALA[t](n(v * k), s));
  if (a.limpa) l.push("tudo de ruim sai na hora");
  return `Pro grupo: ${l.join(" e ")}.`;
}
