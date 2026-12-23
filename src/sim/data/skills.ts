import type { ClassId } from "../types";

// Habilidades (REGRAS.md, seções 5 e 6). Cada uma sobe do nível 1 ao 19 com pontos: a força vai a
// ×1,82, o custo de mana dobra e `val` anda do primeiro ao segundo número.
//  melee: alvo encostado · rush: corre até o alvo · ring: os 8 quadrados em volta
//  line: em linha reta na direção do alvo · ground: área 3×3 que fica no chão
//  heal: cura na hora · buff: efeito em si mesmo · channel: parado, fora de luta · passive: sobe com o uso
export type SkillKind = "melee" | "rush" | "ring" | "line" | "ground" | "heal" | "buff" | "channel" | "passive";
export type SkillGroup = "basica" | "geral" | "lamina" | "fortaleza" | "passiva";
export type PathId = "lamina" | "fortaleza";
export interface Skill {
  id: string;
  name: string;
  cls?: ClassId; // sem classe = todo mundo tem
  group: SkillGroup;
  lv: number; // nível do personagem em que chega
  altLv?: number; // nível em que chega pra quem é do outro caminho
  kind: SkillKind;
  mp: number;
  cd: number;
  power?: number; // × ataque, por acerto
  hits?: number;
  range?: number;
  val?: [number, number]; // outro efeito, do nível 1 ao 19 (passiva: do 1 ao 100)
  valName?: string;
  dur?: number;
  stun?: number;
  slow?: number; // segundos 40% mais lento
  push?: number;
  fixed?: boolean; // não tem níveis
  color: string;
  desc: string; // {p} = dano em %, {v} = val
  soon?: boolean; // já está nas regras, mas ainda não dá pra usar
}

export const SKILL_MAX = 19;
export const skillPower = (s: Skill, n: number) => (s.power ?? 0) * (1 + ((n - 1) / 18) * (180 / 220));
export const skillMp = (s: Skill, n: number) => Math.round(s.mp * (1 + (n - 1) / 18));
export const skillVal = (s: Skill, n: number) => (s.val ? s.val[0] + ((s.val[1] - s.val[0]) * (n - 1)) / (s.kind === "passive" ? 99 : 18) : 0);
const pct = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");
export const describe = (s: Skill, n: number) => s.desc.replace("{p}", `${Math.round(skillPower(s, n) * 100)}%`).replace("{v}", `${pct(skillVal(s, n))}%`);
// o que muda no próximo nível: [nome, agora, depois]
export function nextLevel(s: Skill, n: number): [string, string, string][] {
  const out: [string, string, string][] = [];
  if (s.power) out.push([s.hits ? "Dano de cada corte" : "Dano", `${Math.round(skillPower(s, n) * 100)}%`, `${Math.round(skillPower(s, n + 1) * 100)}%`]);
  if (s.val) out.push([s.valName ?? "Efeito", `${pct(skillVal(s, n))}%`, `${pct(skillVal(s, n + 1))}%`]);
  if (s.mp && skillMp(s, n) !== skillMp(s, n + 1)) out.push(["Mana", String(skillMp(s, n)), String(skillMp(s, n + 1))]);
  return out;
}

export const PATHS: Partial<Record<ClassId, { id: PathId; name: string; short: string; text: string }[]>> = {
  guerreiro: [
    { id: "lamina", name: "Caminho da Lâmina", short: "Lâmina", text: "Mata mais rápido e limpa grupos. Aguenta menos." },
    { id: "fortaleza", name: "Caminho da Fortaleza", short: "Fortaleza", text: "Segura muitos inimigos e protege. Causa menos dano." },
  ],
};

const G = "guerreiro" as const, P = "paladino" as const;
const later = (id: string, name: string, group: SkillGroup, lv: number, desc: string, altLv?: number): Skill => ({ id, name, cls: G, group, lv, altLv, kind: group === "passiva" ? "passive" : "melee", mp: 0, cd: 0, color: "#c8b48a", desc, soon: true });

export const SKILLS: Skill[] = [
  // ---------------------------------------------------------------- Guerreiro: básicas
  { id: "brutal", name: "Golpe Brutal", cls: G, group: "basica", lv: 1, kind: "melee", mp: 10, cd: 4, power: 2.2, range: 1, color: "#ffb060", desc: "Um golpe com todo o peso da arma: {p} de dano no alvo." },
  { id: "giro", name: "Giro de Aço", cls: G, group: "basica", lv: 1, kind: "ring", mp: 16, cd: 6, power: 1.3, color: "#9fe0ff", desc: "Gira a arma e causa {p} de dano nos 8 quadrados em volta." },
  { id: "rasteira", name: "Rasteira", cls: G, group: "basica", lv: 10, kind: "melee", mp: 9, cd: 8, power: 1.2, range: 1, slow: 4, color: "#d8c49a", desc: "Derruba o passo do alvo: {p} de dano, e ele fica 40% mais lento por 4 segundos." },
  { id: "quebra", name: "Quebra-Guarda", cls: G, group: "basica", lv: 20, kind: "melee", mp: 14, cd: 12, power: 1.6, range: 1, val: [15, 30], valName: "Defesa tirada", dur: 8, color: "#7ab8ff", desc: "Causa {p} de dano e tira {v} da defesa do alvo por 8 segundos." },
  later("misericordia", "Golpe de Misericórdia", "basica", 50, "Um golpe enorme, só em alvo com menos de 25% da vida."),
  later("varredura", "Varredura", "basica", 60, "Acerta os 3 quadrados da frente."),
  // ---------------------------------------------------------------- Guerreiro: gerais com o jeito da classe
  { id: "investida", name: "Investida", cls: G, group: "geral", lv: 1, kind: "rush", mp: 12, cd: 8, power: 1.4, range: 5, stun: 1.4, color: "#ffd47f", desc: "Corre até o alvo, a até 5 quadrados, causa {p} de dano e atordoa por 1,4 segundo." },
  { id: "grito", name: "Grito de Guerra", cls: G, group: "geral", lv: 1, kind: "buff", mp: 20, cd: 25, val: [15, 30], valName: "Dano a mais", dur: 12, color: "#ff7a4a", desc: "Você causa {v} a mais de dano por 12 segundos." },
  later("provocar", "Provocar", "geral", 30, "Um inimigo a até 6 quadrados passa a atacar só você."),
  later("folego", "Segundo Fôlego", "geral", 40, "Recupera boa parte da vida em 4 segundos."),
  // ---------------------------------------------------------------- Lâmina
  { id: "triplo", name: "Golpe Triplo", cls: G, group: "lamina", lv: 5, altLv: 15, kind: "melee", mp: 14, cd: 6, power: 0.87, hits: 3, range: 1, color: "#ffd0a0", desc: "Três cortes rápidos no alvo, cada um com {p} de dano." },
  { id: "fio", name: "Fio da Lâmina", cls: G, group: "lamina", lv: 15, altLv: 25, kind: "buff", mp: 30, cd: 10, val: [8, 16], valName: "Dano a mais", dur: 180, color: "#8fd0ff", desc: "Você causa {v} a mais de dano por 3 minutos." },
  { id: "linha", name: "Corte em Linha", cls: G, group: "lamina", lv: 20, altLv: 30, kind: "line", mp: 18, cd: 8, power: 1.7, range: 5, color: "#b8f0ff", desc: "Uma onda de corte: {p} de dano em 5 quadrados em linha reta." },
  later("sangria", "Sangria", "lamina", 30, "Um corte fundo que continua sangrando.", 40),
  later("redemoinho", "Redemoinho de Aço", "lamina", 50, "Gira por 4 segundos, andando, e fere tudo em volta.", 60),
  later("sede", "Sede de Sangue", "lamina", 50, "Bate mais rápido e parte do dano vira vida."),
  later("salto", "Salto Cortante", "lamina", 70, "Salta sobre o alvo e acerta uma área de 3 × 3."),
  later("ritmo", "Ritmo de Batalha", "lamina", 80, "Cada acerto seguido aumenta o seu dano."),
  later("duelo", "Duelo", "lamina", 90, "Marca um inimigo e causa mais dano nele."),
  later("tempestade", "Tempestade de Lâminas", "lamina", 99, "Oito cortes em toda a volta. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Fortaleza
  { id: "ombro", name: "Golpe de Ombro", cls: G, group: "fortaleza", lv: 5, altLv: 15, kind: "melee", mp: 10, cd: 8, power: 1.3, range: 1, stun: 1, push: 2, color: "#e8c890", desc: "Causa {p} de dano, empurra o alvo 2 quadrados e atordoa por 1 segundo." },
  { id: "pele", name: "Pele de Ferro", cls: G, group: "fortaleza", lv: 15, altLv: 25, kind: "buff", mp: 30, cd: 10, val: [10, 20], valName: "Dano evitado", dur: 180, color: "#c8d0dc", desc: "Você recebe {v} menos dano por 3 minutos." },
  { id: "abalo", name: "Abalo", cls: G, group: "fortaleza", lv: 20, altLv: 30, kind: "ring", mp: 20, cd: 10, power: 1.5, slow: 3, color: "#ffa060", desc: "Crava a arma no chão: {p} de dano em volta, e todos ficam 40% mais lentos por 3 segundos." },
  later("contra", "Contra-ataque", "fortaleza", 30, "Por 4 segundos, devolve parte do dano que recebe.", 40),
  later("chamado", "Chamado à Luta", "fortaleza", 50, "Todos por perto passam a atacar você, com menos força.", 60),
  later("muralha", "Muralha", "fortaleza", 50, "Por 8 segundos, recebe muito menos dano."),
  later("escudo-grupo", "Escudo do Grupo", "fortaleza", 70, "Protege você e um aliado com um escudo."),
  later("corrente", "Corrente de Ferro", "fortaleza", 80, "Puxa um inimigo de longe e segura."),
  later("sangue-frio", "Sangue-Frio", "fortaleza", 90, "Tira atordoamento e lentidão e fica imune."),
  later("baluarte", "Baluarte", "fortaleza", 99, "Um estandarte que protege o grupo inteiro. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Guerreiro: passivas
  { id: "aparar", name: "Aparar", cls: G, group: "passiva", lv: 10, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#e0e6ee", desc: "{v} de chance de cortar pela metade um golpe corpo a corpo. Treina apanhando de perto." },
  { id: "armadura", name: "Armadura Pesada", cls: G, group: "passiva", lv: 15, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#c8d0dc", desc: "+{v} na defesa das peças de armadura. Treina apanhando com armadura no corpo." },
  later("contragolpe", "Contragolpe", "passiva", 30, "Chance de revidar na hora quando apara um golpe."),
  later("postura", "Postura Firme", "passiva", 60, "Atordoamento, lentidão e empurrão duram menos."),
  // ---------------------------------------------------------------- Paladino (as regras completas dele ainda vão ser escritas)
  { id: "sagrado", name: "Golpe Sagrado", cls: P, group: "basica", lv: 1, kind: "melee", mp: 10, cd: 4, power: 2.2, range: 1, color: "#ffe28a", desc: "Lâmina de luz: {p} de dano no alvo." },
  { id: "consagrar", name: "Consagração", cls: P, group: "basica", lv: 1, kind: "ground", mp: 20, cd: 10, power: 0.7, dur: 5, color: "#ffd04a", desc: "Solo sagrado de 3 × 3: {p} de dano por segundo, por 5 segundos." },
  { id: "cura", name: "Luz Curativa", cls: P, group: "geral", lv: 1, kind: "heal", mp: 18, cd: 15, val: [18, 32], valName: "Vida recuperada", color: "#9cffb0", desc: "Recupera {v} da vida máxima." },
  { id: "escudo", name: "Escudo da Fé", cls: P, group: "geral", lv: 1, kind: "buff", mp: 22, cd: 28, val: [50, 70], valName: "Dano evitado", dur: 6, color: "#8fc8ff", desc: "Você recebe {v} menos dano por 6 segundos." },
  // ---------------------------------------------------------------- iguais pra todas as classes
  { id: "socorros", name: "Primeiros Socorros", group: "geral", lv: 5, kind: "channel", mp: 0, cd: 60, dur: 5, fixed: true, color: "#9cffb0", desc: "Parado por 5 segundos, recupera 25% da vida. Só fora de luta." },
  { id: "descansar", name: "Descansar", group: "geral", lv: 5, kind: "channel", mp: 0, cd: 0, fixed: true, color: "#ffd9a0", desc: "Senta e recupera vida e mana 3 vezes mais rápido. Andar ou lutar levanta." },
  { id: "retorno", name: "Retorno à Cidade", group: "geral", lv: 20, kind: "channel", mp: 0, cd: 900, dur: 8, fixed: true, color: "#c8b0ff", desc: "Parado por 8 segundos, volta pro templo de Tresvias. Só fora de luta." },
  { id: "corrida", name: "Corrida", group: "geral", lv: 40, kind: "buff", mp: 0, cd: 60, fixed: true, color: "#ffe28a", desc: "Anda 30% mais rápido por 10 segundos. Só fora de luta.", soon: true },
];
export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const classSkills = (cls: ClassId) => SKILLS.filter((s) => !s.cls || s.cls === cls);

// ------------------------------------------------------------------ treino: sobe usando (seção 4)
export const TRAIN_MAX = 100;
export const TRAIN_NAME: Record<string, string> = { montante: "Montante", espada: "Espada", escudo: "Escudo", aparar: "Aparar", armadura: "Armadura Pesada" };
export const trainNeed = (n: number) => Math.round(40 * Math.pow(1.077, n - 1));
export const trainCap = (monsterLevel: number) => Math.min(TRAIN_MAX, 25 + monsterLevel);
export const TRAIN_DMG = 0.3; // % de dano por nível
export const TRAIN_ACC = 0.5;
export const trainSpeed = (n: number) => Math.floor(n / 10) * 2; // % de velocidade de ataque
