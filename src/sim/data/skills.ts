import type { ClassId } from "../types";
import { IMPETO } from "./mecanicas";
import { LEVA_2 } from "./skills-leva2";
import { LEVA_3 } from "./skills-leva3";
import { OUTRAS } from "./skills-outras";
import { SUPORTE } from "./skills-suporte";

// Habilidades (REGRAS.md, seções 5 a 10). Cada uma sobe do nível 1 ao 19 com pontos: a força vai a
// ×1,82, o custo de mana dobra e `val` anda do primeiro ao segundo número.
//  melee: alvo encostado · rush: corre até o alvo · ring: os 8 quadrados em volta
//  bolt: de longe, no alvo · line: em linha reta na direção do alvo · cone: leque de 3 quadrados à frente · ground: área 3×3 que fica no chão
//  arc: os 3 quadrados da frente · blast: 3×3 no alvo, de longe · leap: salta no alvo e acerta 3×3 · shout: efeito em volta, sem dano
//  curse: efeito no alvo (qual, em `fx`) · plow: corre em linha reta levando todo mundo na frente · back: recua do alvo · blink: some e aparece adiante · trap e totem: coisa fincada no chão
//  flank: aparece atrás do alvo · hook: puxa o alvo pra perto · song: canção do Bardo, toca até trocar · revive: só depois de cair · heal: cura na hora · buff: efeito em si mesmo · channel: parado, fora de luta · passive: sobe com o uso
export type SkillKind = "melee" | "rush" | "bolt" | "ring" | "line" | "cone" | "arc" | "blast" | "leap" | "shout" | "curse" | "back" | "blink" | "trap" | "totem" | "ground" | "plow" | "heal" | "buff" | "channel" | "passive" | "revive" | "song" | "flank" | "hook" | "monta";
export type PathId = "lamina" | "fortaleza" | "cruzado" | "guardiao" | "atirador" | "sombra" | "furia-c" | "totem" | "elemental" | "arcano" | "luz" | "juizo" | "guerra" | "estrada" | "veneno" | "emboscada";
export type SkillGroup = "basica" | "geral" | "passiva" | PathId;
export const isPath = (g: SkillGroup): g is PathId => g !== "basica" && g !== "geral" && g !== "passiva";
export interface Skill {
  id: string;
  name: string;
  cls?: ClassId; // sem classe = todo mundo tem
  group: SkillGroup;
  lv: number; // nível do personagem em que chega
  kind: SkillKind;
  mp: number;
  imp?: number; // Guerreiro não usa mana: quanto de Ímpeto custa (mecanicas.ts, IMPETO.custo)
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
  bounce?: number; // salta pra mais inimigos que já estão na luta
  bounceMax?: number; // e no nível 19 salta pra tantos
  dot?: number; // × ataque, somado, ao longo de `dur` (veneno, sangramento)
  root?: number; // segundos preso no lugar
  conj?: number; // segundos de conjuração no nível 1 (`skillConj`): parado, e andar cancela. Levar golpe não atrasa nem interrompe. Só as fortes; o Mago tem as mais longas
  cresce?: number; // quanto o dano sobe do nível 1 ao 19 da habilidade (0,82 é o de todas: quase o dobro). Maior: começa fraca e alcança as outras
  delay?: number; // segundos até cair (dá pra ver no chão)
  pace?: number; // linha lenta: segundos por quadrado
  r?: number; // raio da área no chão (sem ele, 1)
  fx?: "marca" | "provoca" | "atrai" | "corta" | "cala"; // o que a maldição faz: ver TileWorld.curse
  hot?: "hp" | "mp"; // buff que recupera `val`% aos poucos, de segundo em segundo
  free?: boolean; // reação: não espera nem gasta o intervalo entre habilidades
  calm?: boolean; // só fora de luta
  unit?: "s"; // `val` em segundos, não em %
  abre?: number; // Ladino: brechas que o golpe abre (sem ele, 1)
  suga?: boolean; // Ladino: parte do dano causado (`val`) volta em vida, e mais SUGA_BRECHA por brecha aberta em quem apanhou
  pulsa?: { n: number; cada: number; power: number; segue?: boolean; slow?: number; cresce?: boolean }; // depois do primeiro golpe, a área continua ferindo: `n` vezes, de `cada` em `cada` segundos, com `power` × ataque. `cresce`: cada uma pega um quadrado a mais; `segue`: vai com a pessoa; sem ele, fica no chão
  gasta?: boolean; // Ladino: golpe em área que gasta as brechas de cada um, com 25% a mais de dano por brecha
  final?: boolean; // Ladino: golpe final, gasta todas as brechas do alvo; `power` e `dot` são por brecha
  vaza?: number; // flecha que atravessa: quem está colado no alvo leva esta parte (golpe largo de quem atira)
  so?: boolean; // de um alvo só, por escolha: não pega quem está colado
  exec?: number; // só em alvo com menos que esta parte da vida
  fixed?: boolean; // não tem níveis
  color: string;
  desc: string; // {p} = dano em %, {v} = val, {x} = dano de cada pulso (`pulsa`)
  soon?: boolean; // já está nas regras, mas ainda não dá pra usar
}

export const SKILL_MAX = 19;
export const skillPower = (s: Skill, n: number) => (s.power ?? 0) * (1 + ((n - 1) / 18) * (s.cresce ?? 180 / 220));
export const skillDot = (s: Skill, n: number) => (s.dot ?? 0) * (1 + ((n - 1) / 18) * (180 / 220));
export const ECO = 5; // segundos em que a canção que saiu ainda vale
export const skillMp = (s: Skill, n: number) => s.imp ?? Math.round(s.mp * (1 + (n - 1) / 18));
// saltos no nível n: começa em `bounce` e ganha um a cada 3 níveis, até `bounceMax` (Corrente de Raios: 2, e mais um nos níveis 4, 7, 10 e 13)
export const saltos = (s: Skill, n: number) => Math.min(s.bounceMax ?? s.bounce ?? 0, (s.bounce ?? 0) + Math.floor((Math.max(1, n) - 1) / 3));
// a recarga encolhe 1% por nível da habilidade (18% no máximo). As sem nível e as canções ficam como são
export const skillCd = (s: Skill, n: number) => (s.fixed || s.kind === "song" || s.kind === "passive" ? s.cd : Math.round(s.cd * (1 - 0.01 * (Math.max(1, n) - 1)) * 10) / 10);
export const skillVal = (s: Skill, n: number) => (s.val ? s.val[0] + ((s.val[1] - s.val[0]) * (n - 1)) / (s.kind === "passive" ? 99 : 18) : 0);
// conjurar também se aprende: do nível 1 ao 19 da habilidade, o tempo cai 35%
// MIRADA CURTA (só o Caçador): o pé finca sozinho, a flecha sai, e o passo continua de onde estava, sem soltar a tecla. Andar não cancela, apanhar também não
export const firma = (s?: Skill) => s?.cls === "cacador" && !!s.conj && s.conj <= 0.6;
export const skillConj = (s: Skill, n: number) => (s.conj ? Math.round(s.conj * (1 - 0.35 * ((Math.min(SKILL_MAX, Math.max(1, n)) - 1) / 18)) * 100) / 100 : 0);
const segs = (v: number) => `${v.toLocaleString("pt-BR")} segundo${v >= 2 ? "s" : ""}`;
const pct = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");
// segundos com duas casas, pra o ganho de cada nível aparecer
export const valTxt = (s: Skill, n: number, short = false) => {
  const v = skillVal(s, n);
  return s.unit !== "s" ? pct(v) + "%" : (Math.round(v * 100) / 100).toLocaleString("pt-BR") + (short ? " s" : v < 2 ? " segundo" : " segundos");
};
// Golpe largo: habilidade de encostar pega também quem está colado no alvo, com uma parte da força. Quanto, é da classe: o Guerreiro abre caminho, o Ladino é de
// um alvo só. Execução e golpe de precisão (`so`) não respingam nunca.
export const LARGO: Partial<Record<ClassId, number>> = { guerreiro: 0.6, barbaro: 0.8, paladino: 0.5, ladino: 0.45 };
export const LARGO_MAX = 3;
export const largo = (s: Skill) => (s.vaza ? s.vaza : !s.so && !s.exec && !s.soon && !!s.power && (s.kind === "melee" || s.kind === "rush") ? LARGO[s.cls!] ?? 0 : 0);
// Área do Mago: até `cheio` inimigos cada um leva o golpe inteiro; daí em diante a força se reparte, e quanto mais gente, menos em cada um. Chefe e jogador levam
// sempre inteiro, e não contam. Sem isso, com vinte em cima, o Mago matava o triplo de qualquer outra classe (tools/bandos.ts mede)
export const REPARTE: Partial<Record<ClassId, { cheio: number; p: number }>> = { mago: { cheio: 3, p: 0.58 } };
export const reparte = (cls: ClassId, n: number) => { const q = REPARTE[cls]; return q && n > q.cheio ? (q.cheio / n) ** q.p : 1; };
// Limpar bando: o golpe em área destas classes bate mais forte em bicho comum. Chefe e jogador levam o de sempre, então duelo e luta de chefe não mudam. Veio de quem joga:
// contra cinco, no 35, o Mago limpava 26 por minuto e as outras de 12 a 17 (tools/bandos.ts mede)
// Cresce com o nível: até o 10 vale o primeiro número, do 35 em diante o segundo. No começo elas já limpavam bem; quem ficava pra trás era o nível alto
type Cresce = Partial<Record<ClassId, [number, number]>>;
export const LIMPA: Cresce = { guerreiro: [1.35, 1.95], paladino: [1.35, 1.95], barbaro: [1.1, 1.5], ladino: [1.25, 1.55], cacador: [1.2, 1.35], clerigo: [1.45, 2], bardo: [1.45, 1.95] };
// E o golpe num alvo só, automático ou habilidade, em bicho comum: as que demoravam mais pra derrubar um sozinho (7 por minuto no 35, contra 9 a 11 das outras)
export const FIRME: Cresce = { guerreiro: [1, 1.3], paladino: [1, 1.3], barbaro: [1, 1.3], clerigo: [1, 1.35], cacador: [1, 1.1], ladino: [1, 1.05] };
export const forteEm = (q: Cresce, cls: ClassId, lv: number) => { const v = q[cls]; return v ? v[0] + (v[1] - v[0]) * Math.min(1, Math.max(0, (lv - 10) / 25)) : 1; };
const REPARTIDA = new Set<SkillKind>(["blast", "ring", "ground", "line"]);
const EM_VOLTA = new Set<SkillKind>(["ring", "cone", "arc", "blast", "leap", "ground", "line", "plow"]);
export const describe = (s: Skill, n: number) => (s.desc + (firma(s) ? ` Você firma o pé por ${segs(skillConj(s, n))} e atira.` : s.conj ? ` ${s.cls === "cacador" ? "Mira" : s.cls === "guerreiro" ? "Arma o golpe" : "Conjura"} parado por ${segs(skillConj(s, n))}: andar cancela, apanhar não.` : "") + (s.power && LIMPA[s.cls!] && EM_VOLTA.has(s.kind) ? ` Em inimigo comum, de ${LIMPA[s.cls!]!.map((q) => Math.round((q - 1) * 100)).join("% a ")}% mais forte, conforme o seu nível.` : "") + (s.power && REPARTE[s.cls!] && (REPARTIDA.has(s.kind) || s.bounce) ? ` Com mais de ${REPARTE[s.cls!]!.cheio} inimigos, a força se reparte entre eles.` : "") + (largo(s) ? ` Quem estiver colado no alvo leva ${Math.round(largo(s) * 100)}% disso.` : "")).replace("{s}", String(saltos(s, n))).replace("{p}", `${Math.round(skillPower(s, n) * 100)}%`).replace("{v}", valTxt(s, n)).replace("{x}", `${Math.round((s.pulsa ? skillPower(s, n) * (s.pulsa.power / s.power!) : 0) * 100)}%`).replace("{d}", `${Math.round(skillDot(s, n) * 100)}%`);
// o que muda no próximo nível: [nome, agora, depois]
export function nextLevel(s: Skill, n: number): [string, string, string][] {
  const out: [string, string, string][] = [];
  if (s.power) out.push([s.hits ? "Dano de cada golpe" : "Dano", `${Math.round(skillPower(s, n) * 100)}%`, `${Math.round(skillPower(s, n + 1) * 100)}%`]);
  if (s.pulsa) out.push(["Dano de cada pulso", ...([n, n + 1].map((k) => `${Math.round(skillPower(s, k) * (s.pulsa!.power / s.power!) * 100)}%`) as [string, string])]);
  if (s.dot) out.push(["Dano ao longo do tempo", `${Math.round(skillDot(s, n) * 100)}%`, `${Math.round(skillDot(s, n + 1) * 100)}%`]);
  if (s.val) out.push([s.valName ?? "Efeito", valTxt(s, n, true), valTxt(s, n + 1, true)]);
  if (saltos(s, n) !== saltos(s, n + 1)) out.push(["Saltos", String(saltos(s, n)), String(saltos(s, n + 1))]);
  if (skillCd(s, n) !== skillCd(s, n + 1)) out.push(["Recarga", `${skillCd(s, n).toLocaleString("pt-BR")} s`, `${skillCd(s, n + 1).toLocaleString("pt-BR")} s`]);
  if (skillConj(s, n) !== skillConj(s, n + 1)) out.push([s.cls === "cacador" ? "Mira" : s.cls === "guerreiro" ? "Preparo" : "Conjuração", `${skillConj(s, n).toLocaleString("pt-BR")} s`, `${skillConj(s, n + 1).toLocaleString("pt-BR")} s`]);
  if (s.mp && skillMp(s, n) !== skillMp(s, n + 1)) out.push(["Mana", String(skillMp(s, n)), String(skillMp(s, n + 1))]);
  return out;
}

export const PATHS: Partial<Record<ClassId, { id: PathId; name: string; short: string; art: "a" | "o" | "os"; text: string }[]>> = {
  guerreiro: [
    { id: "lamina", name: "Caminho da Lâmina", short: "Lâmina", art: "a", text: "Mata mais rápido e limpa grupos. Aguenta menos." },
    { id: "fortaleza", name: "Caminho da Fortaleza", short: "Fortaleza", art: "a", text: "Segura muitos inimigos e protege. Causa menos dano." },
  ],
  paladino: [
    { id: "cruzado", name: "Caminho do Cruzado", short: "Cruzado", art: "o", text: "Luta com a luz: acerta de longe, em leque e com a lâmina acesa." },
    { id: "guardiao", name: "Caminho do Guardião", short: "Guardião", art: "o", text: "Cura enquanto bate, bloqueia mais e enfraquece os inimigos. Causa menos dano." },
  ],
  cacador: [
    { id: "atirador", name: "Caminho do Tiro", short: "Tiro", art: "o", text: "O maior dano de longe: rajadas, explosões e mais alcance." },
    { id: "sombra", name: "Caminho da Sombra", short: "Sombra", art: "a", text: "Veneno, armadilhas e sumiço. Escolhe a hora de cada luta." },
  ],
  barbaro: [
    { id: "furia-c", name: "Caminho da Fúria", short: "Fúria", art: "a", text: "Quanto mais ferido, mais perigoso. Sangra o inimigo e bebe da luta." },
    { id: "totem", name: "Caminho do Totem", short: "Totem", art: "o", text: "Finca totens, chama o urso e atordoa quem chega perto. Aguenta mais." },
  ],
  mago: [
    { id: "elemental", name: "Caminho dos Elementos", short: "Elementos", art: "os", text: "Fogo, gelo e raio em área. O maior estrago do jogo, com a menor vida." },
    { id: "arcano", name: "Caminho Arcano", short: "Arcano", art: "o", text: "Prende, controla e luta com um familiar do lado." },
  ],
  clerigo: [
    { id: "luz", name: "Caminho da Luz", short: "Luz", art: "a", text: "A maior cura do jogo. Ninguém cai enquanto você está de pé." },
    { id: "juizo", name: "Caminho do Juízo", short: "Juízo", art: "o", text: "A luz que queima: mais dano, menos cura. O melhor pra caçar sozinho." },
  ],
  bardo: [
    { id: "guerra", name: "Caminho da Guerra", short: "Guerra", art: "a", text: "Os hinos que fazem um grupo inteiro bater mais. O maior reforço de ataque do jogo." },
    { id: "estrada", name: "Caminho da Estrada", short: "Estrada", art: "a", text: "Rima, truque e dedo rápido: mais dano seu, pra quem viaja sozinho." },
  ],
  ladino: [
    { id: "veneno", name: "Caminho do Veneno", short: "Veneno", art: "o", text: "Lâmina suja: sangra, envenena e colhe tudo de uma vez. Bom contra quem demora a cair." },
    { id: "emboscada", name: "Caminho da Emboscada", short: "Emboscada", art: "a", text: "Pelas costas, no crítico e antes que percebam. O golpe mais forte num alvo só." },
  ],
};

const G = "guerreiro" as const, P = "paladino" as const;
const later = (id: string, name: string, group: SkillGroup, lv: number, desc: string, cls: ClassId = G): Skill => ({ id, name, cls, group, lv, kind: group === "passiva" ? "passive" : "melee", mp: 0, cd: 0, color: "#c8b48a", desc, soon: true });
const laterP = (id: string, name: string, group: SkillGroup, lv: number, desc: string) => later(id, name, group, lv, desc, P);

// ---- o reforço de grupo de cada classe: chega no 8, dura 3 minutos e vale pra quem está em volta. Cada uma dá uma coisa diferente, pra valer a pena juntar (apoio.ts, DE_GRUPO)
export const DE_GRUPO: Skill[] = [
  { id: "linha-frente", name: "Linha de Frente", cls: "guerreiro", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [4, 8], valName: "Dano a menos", color: "#8fb4e8", desc: "Finca o ferro e fecha a linha: por 3 minutos, você e o grupo recebem {v} menos dano." },
  { id: "pao-repartido", name: "Pão Repartido", cls: "paladino", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [5, 10], valName: "Vida máxima a mais", color: "#ffd9a0", desc: "O que é de um é de todos: por 3 minutos, você e o grupo têm {v} a mais de vida máxima." },
  { id: "faro", name: "Faro da Matilha", cls: "cacador", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [3, 6], valName: "Chance de crítico", color: "#b8d870", desc: "Um joelho no chão, e você sabe por onde ele passou: por 3 minutos, você e o grupo têm {v} a mais de chance de crítico." },
  { id: "batuque", name: "Batuque de Caça", cls: "barbaro", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [3, 6], valName: "Pressa", color: "#ff9a4a", desc: "Três pancadas no chão, e o coração acompanha: por 3 minutos, os golpes e as recargas de vocês correm {v} mais." },
  { id: "runa-partilhada", name: "Runa Partilhada", cls: "mago", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [3, 6], valName: "Dano a mais", color: "#a890ff", desc: "Uma runa só, repartida entre todos: por 3 minutos, você e o grupo causam {v} a mais de dano." },
  { id: "prece-manha", name: "Prece da Manhã", cls: "clerigo", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [36, 72], valName: "Vida ao longo do tempo", color: "#fff0c0", desc: "Baixa a cabeça e pede por todos: você e o grupo recuperam {v} da vida, aos poucos, ao longo de 3 minutos." },
  { id: "cantiga-estrada", name: "Cantiga de Estrada", cls: "bardo", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [20, 40], valName: "Mana mais rápida", color: "#ffb8d8", desc: "Passo a passo a estrada encurta: por 3 minutos, a mana de vocês volta {v} mais rápido. Não ocupa o lugar das canções." },
  { id: "sinal", name: "Sinal Combinado", cls: "ladino", group: "basica", lv: 8, kind: "buff", mp: 16, cd: 10, dur: 180, val: [8, 16], valName: "Dano crítico a mais", color: "#c8a8ff", desc: "Dois dedos, um aceno, e todo mundo entendeu onde bater: por 3 minutos, você e o grupo têm {v} a mais de dano crítico." },
];

// ---- limpar bando desde cedo: um ataque em área no 4 (o Mago já nasce com o dele) e um enfraquecimento em área no 12 (o Bárbaro tem o Grito Feroz). O ataque serve pra
// caçar vários de uma vez; contra um alvo só, os golpes principais da classe batem mais. O enfraquecimento não fere, e cada classe tira uma coisa (PRAGA, em tiles.ts)
export const DE_AREA: Skill[] = [
  { id: "meia-lua", name: "Meia-Lua", cls: "guerreiro", group: "basica", lv: 4, kind: "cone", mp: 14, cd: 8, power: 1.25, range: 3, color: "#dfe8f4", desc: "A lâmina corre de um lado ao outro: {p} de dano em todos num leque à frente, a até 3 quadrados." },
  { id: "queda-luz", name: "Queda de Luz", cls: "paladino", group: "basica", lv: 4, kind: "ring", mp: 15, cd: 7, power: 0.9, range: 2, delay: 0.36, pulsa: { n: 6, cada: 0.5, power: 0.16 }, color: "#ffe28a", desc: "Bate a arma no chão, e a luz se abre em volta: {p} de dano numa área de 5 × 5. A luz fica no chão por 3 segundos e queima quem estiver nela: mais {x} duas vezes por segundo." },
  { id: "pisao", name: "Pisão", cls: "barbaro", group: "basica", lv: 4, kind: "ring", mp: 14, cd: 7, power: 0.9, range: 2, delay: 0.36, pulsa: { n: 6, cada: 0.5, power: 0.16, slow: 0.7 }, color: "#e8a05a", desc: "Um pé, com tudo, no chão: {p} de dano em volta, numa área de 5 × 5, e cada inimigo atingido enche o dobro de Fúria. O chão racha e treme por 3 segundos: mais {x} duas vezes por segundo, e quem está em cima anda devagar." },
  { id: "danca-laminas", name: "Dança das Lâminas", cls: "ladino", group: "basica", lv: 4, kind: "ring", mp: 14, cd: 6, power: 1.15, range: 2, delay: 0.3, gasta: true, pulsa: { n: 4, cada: 0.3, power: 0.2, segue: true }, color: "#b8c8ff", desc: "As duas lâminas soltas: {p} de dano em volta, numa área de 5 × 5. Gasta as brechas de cada inimigo e bate 25% mais forte por brecha gasta, mais que o dobro com 5. Depois abre uma nova em cada um. E a dança continua com você: mais 4 cortes rápidos de {x}." },
  { id: "tiro-leque", name: "Tiro em Leque", cls: "cacador", group: "basica", lv: 4, kind: "cone", conj: 0.4, mp: 14, cd: 6, power: 1.75, range: 3, color: "#d8e88a", desc: "Cinco flechas numa corda só: {p} de dano em todos num leque à frente, a até 3 quadrados." },
  { id: "badalada", name: "Badalada", cls: "clerigo", group: "basica", lv: 4, kind: "ring", mp: 16, cd: 7, power: 0.75, range: 2, delay: 0.36, pulsa: { n: 2, cada: 0.8, power: 0.45, segue: true }, color: "#fff0b0", desc: "Um sino que ninguém vê toca três vezes, e anda com você: {p} de dano em volta, numa área de 5 × 5, e mais {x} em cada um dos outros dois toques." },
  { id: "todos-juntos", name: "Todo Mundo Junto", cls: "bardo", group: "basica", lv: 4, kind: "ring", mp: 15, cd: 7, power: 0.8, range: 2, delay: 0.36, pulsa: { n: 4, cada: 0.45, power: 0.36, segue: true }, color: "#ffa8c8", desc: "A parte que todo mundo conhece, bem alto: {p} de dano em volta, numa área de 5 × 5. A batida segue no ritmo, com você: mais 4 vezes de {x}." },
  { id: "abrir-guarda", name: "Abrir a Guarda", cls: "guerreiro", group: "basica", lv: 12, kind: "shout", mp: 14, cd: 15, range: 3, dur: 8, val: [8, 16], valName: "Dano a mais neles", color: "#9ac0f0", desc: "Bate no ferro e tira todo mundo da posição: por 8 segundos, quem estiver a até 3 quadrados recebe {v} a mais de dano, de qualquer um. Todos se viram contra você por 4 segundos, e você recebe 25% menos dano enquanto dura (9% se for de jogador)." },
  { id: "peso-lei", name: "Peso da Lei", cls: "paladino", group: "basica", lv: 12, kind: "shout", mp: 16, cd: 18, range: 3, dur: 8, val: [10, 20], valName: "Dano tirado deles", color: "#ffd070", desc: "A mão aberta manda baixar as armas: por 8 segundos, quem estiver a até 3 quadrados causa {v} menos dano. E todos se viram contra você por 4 segundos." },
  { id: "rede-cipo", name: "Rede de Cipó", cls: "cacador", group: "basica", lv: 12, kind: "shout", conj: 0.35, mp: 16, cd: 22, range: 3, dur: 3, val: [1.5, 3], unit: "s", valName: "Presos por", color: "#8ac85a", desc: "O cipó sobe do chão e segura: quem estiver a até 3 quadrados fica preso no lugar por {v}. Chefe se solta na metade do tempo." },
  { id: "peso-ar", name: "Peso do Ar", cls: "mago", group: "basica", lv: 12, kind: "shout", mp: 18, cd: 20, range: 3, dur: 6, val: [3.5, 7], unit: "s", valName: "Dura", color: "#8aa8ff", desc: "Por {v}, o ar pesa em volta de você, e vai junto com você: quem estiver ou chegar a até 3 quadrados anda e bate 40% mais devagar." },
  { id: "po-vidro", name: "Pó de Vidro", cls: "ladino", group: "basica", lv: 12, kind: "shout", mp: 14, cd: 18, range: 3, dur: 4, val: [2, 4], unit: "s", valName: "Lentos por", color: "#c8f0e8", desc: "Um punhado jogado no ar, e todo mundo pisca: abre 3 brechas em quem estiver a até 3 quadrados, e eles ficam 40% mais lentos por {v}." },
  { id: "quietude", name: "Quietude", cls: "clerigo", group: "basica", lv: 12, kind: "shout", mp: 16, cd: 20, range: 3, dur: 5, val: [3, 6], unit: "s", valName: "Calados por", color: "#e8e0ff", desc: "Um dedo nos lábios: quem estiver a até 3 quadrados não usa golpe especial por {v}. Chefe, metade do tempo." },
  { id: "olho-pesado", name: "Olho Pesado", cls: "bardo", group: "basica", lv: 12, kind: "shout", mp: 18, cd: 24, range: 3, dur: 3, val: [1.5, 2.8], unit: "s", valName: "Dormem por", color: "#b8a8ff", desc: "Três notas, e os olhos pesam: quem estiver a até 3 quadrados cochila por {v}. Chefe, metade do tempo." },
];
const TODAS: Skill[] = [...DE_GRUPO, ...DE_AREA, ...LEVA_2, ...LEVA_3, 
  // ---------------------------------------------------------------- Guerreiro: básicas
  { id: "brutal", name: "Golpe Brutal", cls: G, group: "basica", lv: 1, kind: "melee", mp: 10, cd: 4, power: 2.2, range: 1, color: "#ffb060", desc: "Um golpe com todo o peso da arma: {p} de dano no alvo." },
  { id: "giro", name: "Giro de Aço", cls: G, group: "basica", lv: 1, kind: "ring", mp: 16, cd: 6, power: 0.45, dur: 3, color: "#9fe0ff", desc: "O ciclone: gira a arma por 3 segundos, e dá pra andar girando. {p} de dano duas vezes por segundo nos 8 quadrados em volta. Outro ataque interrompe." },
  { id: "rasteira", name: "Rasteira", cls: G, group: "basica", lv: 10, kind: "melee", mp: 9, cd: 8, power: 1.2, range: 1, slow: 4, color: "#d8c49a", desc: "Derruba o passo do alvo: {p} de dano, e ele fica 40% mais lento por 4 segundos." },
  { id: "quebra", name: "Quebra-Guarda", cls: G, group: "basica", lv: 20, kind: "melee", mp: 14, cd: 12, power: 1.6, range: 1, val: [15, 30], valName: "Defesa tirada", dur: 8, color: "#7ab8ff", desc: "Causa {p} de dano e tira {v} da defesa do alvo por 8 segundos." },
  { cls: G, group: "basica", lv: 50, id: "golpe-misericordia", name: "Golpe de Misericórdia", kind: "melee", mp: 22, cd: 14, power: 4.6, range: 1, exec: 0.25, color: "#ffd9b0", desc: "O montante inteiro num alvo que já não se aguenta: {p} de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta." },
  later("varredura", "Varredura", "basica", 60, "Acerta os 3 quadrados da frente."),
  // ---------------------------------------------------------------- Guerreiro: gerais com o jeito da classe
  { id: "investida", name: "Investida", cls: G, group: "geral", lv: 1, kind: "rush", mp: 12, cd: 8, power: 1.4, range: 5, stun: 1.4, color: "#ffd47f", desc: "Arranca até 5 quadrados, pra onde você apontar. Num inimigo: {p} de dano, e ele fica atordoado por 1,4 segundo. No chão vazio, só corre: serve pra chegar e serve pra sair." },
  { id: "grito", name: "Grito de Guerra", cls: G, group: "geral", lv: 1, kind: "buff", mp: 20, cd: 25, val: [15, 30], valName: "Dano a mais", dur: 12, color: "#ff7a4a", desc: "Você causa {v} a mais de dano por 12 segundos." },
  { id: "provocar", name: "Provocar", cls: G, group: "geral", lv: 10, kind: "curse", fx: "provoca", mp: 8, cd: 10, range: 6, val: [4, 8], unit: "s", valName: "Duração", color: "#ff6a4a", desc: "Desafia um inimigo a até 6 quadrados: por {v}, ele só ataca você, e você recebe 15% menos dano (5% se for de jogador). Quem atira de longe larga a distância e vem pra briga." },
  { cls: G, group: "geral", lv: 15, id: "chamado", name: "Chamado à Luta", kind: "shout", mp: 22, cd: 20, range: 6, dur: 5, val: [8, 16], valName: "Dano tirado deles", color: "#ffb43a", desc: "Chama o bando inteiro: todos a até 6 quadrados largam o que estavam fazendo e vêm só em você por 5 segundos, batendo com {v} menos força. Quem atira de longe também vem." },
  { id: "folego", name: "Segundo Fôlego", cls: G, group: "geral", lv: 40, kind: "buff", hot: "hp", mp: 25, cd: 90, dur: 4, val: [20, 35], valName: "Vida recuperada", color: "#9cffb0", desc: "Toma fôlego no meio da luta: recupera {v} da vida máxima em 4 segundos." },
  // ---------------------------------------------------------------- Lâmina
  { id: "triplo", name: "Golpe Triplo", cls: G, group: "lamina", lv: 5, kind: "melee", mp: 14, cd: 6, power: 0.87, hits: 3, range: 1, color: "#ffd0a0", desc: "Três cortes rápidos no alvo, cada um com {p} de dano. Cada corte enche um pouco de Ímpeto." },
  { id: "fio", name: "Fio da Lâmina", cls: G, group: "lamina", lv: 15, kind: "buff", mp: 30, cd: 10, val: [8, 16], valName: "Dano a mais", dur: 180, color: "#8fd0ff", desc: "Você causa {v} a mais de dano por 3 minutos." },
  { id: "linha", name: "Corte em Linha", cls: G, group: "lamina", lv: 20, kind: "line", mp: 18, cd: 8, power: 1.7, range: 5, color: "#b8f0ff", desc: "Uma onda de corte: {p} de dano em 5 quadrados em linha reta, numa faixa de 3 de largura." },
  { id: "sangria", so: true, name: "Sangria", cls: G, group: "lamina", lv: 30, kind: "melee", mp: 16, cd: 12, power: 1, range: 1, dot: 1.5, dur: 5, color: "#e0403a", desc: "Um corte fundo: {p} de dano, e o alvo sangra mais {d} em 5 segundos." },
  { cls: G, group: "lamina", lv: 50, id: "redemoinho", name: "Redemoinho de Aço", kind: "buff", mp: 30, cd: 24, dur: 4, power: 0.65, color: "#b8e0f0", desc: "O ciclone inteiro: gira por 4 segundos, andando, numa área de 5 × 5. {p} de dano duas vezes por segundo em todos. Outro ataque interrompe." },
  { cls: G, group: "lamina", lv: 50, id: "sede", name: "Sede de Sangue", kind: "buff", mp: 24, cd: 45, dur: 15, val: [15, 30], valName: "Velocidade a mais", color: "#e0405a", desc: "Por 15 segundos, você bate {v} mais rápido e 6% do dano que causa vira vida." },
  later("salto-cortante", "Salto Cortante", "lamina", 70, "Salta sobre o alvo e acerta uma área de 3 × 3."),
  later("ritmo", "Ritmo de Batalha", "lamina", 80, "Cada acerto seguido aumenta o seu dano."),
  later("duelo", "Duelo", "lamina", 90, "Marca um inimigo e causa mais dano nele."),
  later("tempestade", "Tempestade de Lâminas", "lamina", 100, "Oito cortes em toda a volta. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Fortaleza
  { id: "ombro", name: "Golpe de Ombro", cls: G, group: "fortaleza", lv: 5, kind: "melee", mp: 10, cd: 8, power: 1.3, range: 1, stun: 1, push: 2, color: "#e8c890", desc: "Causa {p} de dano, empurra o alvo 2 quadrados e atordoa por 1 segundo." },
  { id: "pele", name: "Pele de Ferro", cls: G, group: "fortaleza", lv: 15, kind: "buff", mp: 30, cd: 10, val: [10, 20], valName: "Dano evitado", dur: 180, color: "#c8d0dc", desc: "Você recebe {v} menos dano por 3 minutos." },
  { id: "abalo", name: "Abalo", cls: G, group: "fortaleza", lv: 20, kind: "ring", mp: 20, cd: 10, power: 1.5, slow: 3, color: "#ffa060", desc: "Crava a arma no chão: {p} de dano em volta, e todos ficam 40% mais lentos por 3 segundos. Com o Ímpeto cheio, também atordoa por 1 segundo." },
  { id: "contra", name: "Contra-ataque", cls: G, group: "fortaleza", lv: 30, kind: "buff", mp: 18, cd: 25, dur: 4, val: [50, 90], valName: "Dano do troco", color: "#ffd890", desc: "Por 4 segundos, todo golpe corpo a corpo que pegar em você leva troco na hora: {v} do seu ataque." },
  { cls: G, group: "fortaleza", lv: 50, id: "muralha", name: "Muralha", kind: "buff", mp: 26, cd: 60, dur: 8, val: [35, 55], valName: "Dano segurado", color: "#b8c4d0", desc: "Finca o pé: por 8 segundos, você recebe {v} menos dano." },
  later("escudo-grupo", "Escudo do Grupo", "fortaleza", 70, "Protege você e um aliado com um escudo."),
  later("corrente", "Corrente de Ferro", "fortaleza", 80, "Puxa um inimigo de longe e segura."),
  later("sangue-gelado", "Sangue-Frio", "fortaleza", 90, "Tira atordoamento e lentidão e fica imune."),
  later("baluarte", "Baluarte", "fortaleza", 100, "Um estandarte que protege o grupo inteiro. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Guerreiro: passivas
  { id: "aparar", name: "Aparar", cls: G, group: "passiva", lv: 10, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#e0e6ee", desc: "{v} de chance de cortar pela metade um golpe corpo a corpo. Treina apanhando de perto." },
  { id: "armadura", name: "Armadura Pesada", cls: G, group: "passiva", lv: 15, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#c8d0dc", desc: "+{v} na defesa das peças de armadura. Treina apanhando com armadura no corpo." },
  { id: "contragolpe", name: "Contragolpe", cls: G, group: "passiva", lv: 30, kind: "passive", mp: 0, cd: 0, val: [10, 40], color: "#ffe0b0", desc: "{v} de chance de revidar na hora, com um golpe normal, quando apara. Treina aparando." },
  later("postura", "Postura Firme", "passiva", 60, "Atordoamento, lentidão e empurrão duram menos."),
  // ---------------------------------------------------------------- Paladino: básicas e gerais
  { id: "sagrado", name: "Golpe Sagrado", cls: P, group: "basica", lv: 1, kind: "melee", mp: 10, cd: 4, power: 2.2, range: 1, color: "#ffe28a", desc: "Lâmina de luz: {p} de dano no alvo. Conta dois golpes pro Juramento." },
  { id: "consagrar", name: "Consagração", cls: P, group: "basica", lv: 1, kind: "ground", mp: 20, cd: 10, power: 0.55, dur: 5, r: 2, color: "#ffd04a", desc: "Solo sagrado de 5 × 5, por 5 segundos: {p} de dano por segundo, ferindo duas vezes a cada segundo." },
  { id: "pancada", name: "Pancada de Escudo", cls: P, group: "basica", lv: 10, kind: "melee", mp: 10, cd: 10, power: 1.2, range: 1, stun: 1.4, color: "#cfe0ff", desc: "Bate com o escudo, ou com o cabo da arma: {p} de dano, e o alvo fica atordoado por 1,4 segundo. Conta dois golpes pro Juramento." },
  { id: "arremesso", name: "Escudo Arremessado", cls: P, group: "basica", lv: 20, kind: "bolt", mp: 16, cd: 9, power: 1.35, range: 6, bounce: 2, color: "#ffe9a8", desc: "Arremessa o escudo (sem ele, um escudo de luz) a até 6 quadrados: {p} de dano, e ele salta pra mais 2 inimigos que estejam na luta." },
  { cls: P, group: "basica", lv: 50, id: "veredito", name: "Veredito", kind: "melee", mp: 22, cd: 14, power: 4.4, range: 1, exec: 0.25, color: "#fff4c0", desc: "A espada desce com o peso da luz: {p} de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta." },
  laterP("arco-luz", "Arco de Luz", "basica", 60, "Acerta os 3 quadrados da frente."),
  { id: "cura", name: "Luz Curativa", cls: P, group: "geral", lv: 1, kind: "heal", mp: 18, cd: 20, val: [16, 30], valName: "Vida recuperada", color: "#9cffb0", desc: "Recupera {v} da vida máxima." },
  { id: "escudo", name: "Escudo da Fé", cls: P, group: "geral", lv: 1, kind: "buff", mp: 22, cd: 30, val: [40, 60], valName: "Dano evitado", dur: 6, color: "#8fc8ff", desc: "Você recebe {v} menos dano por 6 segundos." },
  { id: "palavra-dura", name: "Palavra Dura", cls: P, group: "geral", lv: 10, kind: "curse", fx: "provoca", mp: 10, cd: 10, range: 6, val: [4, 8], unit: "s", valName: "Duração", color: "#ffd24a", desc: "Ergue o escudo e chama um inimigo a até 6 quadrados pelo que ele é: por {v}, ele só ataca você, e você recebe 15% menos dano (5% se for de jogador). Quem atira de longe larga a distância e vem." },
  { id: "avanco", name: "Avanço de Escudo", cls: P, group: "geral", lv: 10, kind: "rush", mp: 14, cd: 14, power: 1.3, range: 5, stun: 1, color: "#cfe0ff", desc: "Corre 5 quadrados de ombro baixo, pra onde você apontar. Num inimigo: {p} de dano, e ele fica atordoado por 1 segundo. No chão vazio, só corre: serve pra chegar e serve pra sair." },
  { id: "voto", name: "Voto de Coragem", cls: P, group: "geral", lv: 40, kind: "buff", mp: 24, cd: 30, dur: 12, val: [12, 24], valName: "Dano a mais", color: "#ffd86a", desc: "Um juramento de espada erguida: você causa {v} a mais de dano por 12 segundos." },
  // ---------------------------------------------------------------- Cruzado
  { id: "julgamento", name: "Julgamento", cls: P, group: "cruzado", lv: 5, kind: "bolt", mp: 14, cd: 7, power: 1.9, range: 5, conj: 0.4, color: "#fff0a0", desc: "Uma coluna de luz desce no alvo, a até 5 quadrados: {p} de dano. Se faltarem até dois golpes pro Juramento, ele completa." },
  { id: "fulgor", name: "Lâmina Acesa", cls: P, group: "cruzado", lv: 15, kind: "buff", mp: 30, cd: 10, val: [25, 50], valName: "Dano do golpe automático", dur: 180, color: "#ffc24a", desc: "Sua arma queima com luz: o golpe automático causa {v} a mais de dano por 3 minutos." },
  { id: "aurora", name: "Aurora", cls: P, group: "cruzado", lv: 20, kind: "cone", mp: 18, cd: 8, power: 1.6, range: 3, color: "#ffd98a", desc: "Uma onda de luz se abre em leque: {p} de dano em até 3 quadrados à frente." },
  { id: "lanca-luz", name: "Lança de Luz", cls: P, group: "cruzado", lv: 30, kind: "line", mp: 20, cd: 11, power: 2, range: 6, pace: 0.035, conj: 0.7, color: "#fff0a0", desc: "Uma lança de luz atravessa 6 quadrados em linha reta, numa faixa de 3 de largura: {p} de dano em todos no caminho." },
  { cls: P, group: "cruzado", lv: 50, id: "fervor", name: "Fervor", kind: "buff", mp: 26, cd: 45, dur: 15, val: [14, 28], valName: "Velocidade e crítico", color: "#ffb870", desc: "Por 15 segundos, você bate {v} mais rápido e ganha metade disso em chance de crítico." },
  { cls: P, group: "cruzado", lv: 50, id: "brasa", name: "Solo em Brasa", kind: "buff", mp: 34, cd: 22, dur: 8, power: 0.45, color: "#ff9d4a", desc: "O chão se acende onde você pisa: por 8 segundos, {p} de dano por segundo em tudo a até 2 quadrados. Anda com você." },
  laterP("martelo-luz", "Martelo de Luz", "cruzado", 70, "Um martelo de luz cai numa área de 3 × 3 e atordoa."),
  laterP("chama-votiva", "Chama Votiva", "cruzado", 80, "Cada habilidade acende uma chama; com cinco, elas explodem no alvo."),
  laterP("sentenca", "Sentença", "cruzado", 90, "Marca um inimigo; parte do dano causado nele cai de novo no fim."),
  laterP("meio-dia", "Sol do Meio-Dia", "cruzado", 100, "Colunas de luz caem por toda a volta. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Guardião
  { id: "graca", name: "Golpe da Graça", cls: P, group: "guardiao", lv: 5, kind: "melee", mp: 12, cd: 8, power: 1.3, range: 1, val: [4, 8], valName: "Vida recuperada", color: "#b8ffb0", desc: "Causa {p} de dano no alvo, e você recupera {v} da vida máxima." },
  { id: "bencao", name: "Bênção da Guarda", cls: P, group: "guardiao", lv: 15, kind: "buff", mp: 30, cd: 10, val: [10, 20], valName: "Chance de bloquear", dur: 180, color: "#9fc8ff", desc: "Mais {v} de chance de bloquear por 3 minutos, com qualquer arma." },
  { id: "clarao", name: "Clarão", cls: P, group: "guardiao", lv: 20, kind: "ring", mp: 20, cd: 10, power: 1.3, val: [12, 24], valName: "Dano tirado do inimigo", dur: 6, color: "#fff6d0", desc: "Uma explosão de luz: {p} de dano em volta, e todos causam {v} menos dano por 6 segundos." },
  { id: "manto", name: "Manto de Luz", cls: P, group: "guardiao", lv: 30, kind: "buff", mp: 22, cd: 20, dur: 10, val: [8, 15], valName: "Dano absorvido", color: "#fff2c0", desc: "Um manto de luz segura o próximo dano, até {v} da sua vida máxima, por 10 segundos." },
  { cls: P, group: "guardiao", lv: 50, id: "muralha-fe", name: "Muralha de Fé", kind: "ground", mp: 32, cd: 40, dur: 8, val: [30, 50], valName: "Dano segurado", color: "#d8ecff", desc: "Ergue um cercado de luz de 3 × 3 em volta de você por 8 segundos: quem estiver dentro recebe {v} menos dano." },
  { cls: P, group: "guardiao", lv: 50, id: "bencao-coragem", name: "Bênção da Coragem", kind: "buff", mp: 34, cd: 10, dur: 300, val: [6, 12], valName: "Ataque e crítico", color: "#ffcf5a", desc: "Mais {v} de dano e metade disso em chance de crítico por 5 minutos." },
  laterP("socorro", "Socorro", "guardiao", 70, "Corre até um aliado e recebe os golpes no lugar dele."),
  laterP("bencao-celeridade", "Bênção da Celeridade", "guardiao", 80, "Mais velocidade em outro jogador, por 5 minutos."),
  laterP("reerguer", "Pé Firme", "guardiao", 90, "Enquanto bloqueia, nada empurra, atordoa nem derruba você."),
  laterP("santuario", "Santuário", "guardiao", 100, "Chão sagrado de 5 × 5 em que ninguém do grupo morre. A habilidade máxima do caminho."),
  // ---------------------------------------------------------------- Paladino: passivas
  { id: "fe", name: "Fé no Escudo", cls: P, group: "passiva", lv: 10, kind: "passive", mp: 0, cd: 0, val: [1, 4], color: "#9fc8ff", desc: "Cada golpe bloqueado devolve {v} da vida máxima. Treina bloqueando." },
  { id: "purificar", name: "Braço de Luz", cls: P, group: "passiva", lv: 15, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#fff0a0", desc: "+{v} de dano nas habilidades do Juramento e no golpe automático. Treina batendo." },
  { id: "placas-sagradas", name: "Placas Consagradas", cls: P, group: "passiva", lv: 30, kind: "passive", mp: 0, cd: 0, val: [3, 15], color: "#e8dcc0", desc: "+{v} na defesa das peças de armadura. Treina apanhando com placas no corpo." },
  laterP("vigilia", "Vigília", "passiva", 60, "Bloquear também devolve mana."),
  ...OUTRAS,
  ...SUPORTE,
  // ---------------------------------------------------------------- iguais pra todas as classes
  { id: "socorros", name: "Primeiros Socorros", group: "geral", lv: 5, kind: "channel", mp: 0, cd: 60, dur: 5, fixed: true, color: "#9cffb0", desc: "Parado por 5 segundos, recupera 25% da vida. Só fora de luta." },
  { id: "descansar", name: "Descansar", group: "geral", lv: 5, kind: "channel", mp: 0, cd: 0, fixed: true, color: "#ffd9a0", desc: "Senta e recupera vida e mana 3 vezes mais rápido. Andar ou lutar levanta." },
  { id: "montar", name: "Chamar Montaria", group: "geral", lv: 10, kind: "monta", mp: 0, cd: 0, fixed: true, color: "#e8c07a", desc: "Assobia pra sua montaria e sobe nela. De novo, desce. Lutar ou colher também faz descer." },
  { id: "retorno", name: "Retorno à Cidade", group: "geral", lv: 1, kind: "channel", mp: 0, cd: 600, dur: 8, fixed: true, color: "#c8b0ff", desc: "Parado por 8 segundos, volta pra cidade marcada. Começa em Tresvias; pra mudar, clique na Pedra de Retorno de outra cidade. Só fora de luta." },
  { id: "corrida", name: "Corrida", group: "geral", lv: 40, kind: "buff", mp: 0, cd: 60, dur: 10, calm: true, fixed: true, color: "#ffe28a", desc: "Anda 30% mais rápido por 10 segundos. Só fora de luta." },
];
// as que eram só ideia pro 60 em diante não entram: o jogo vai até o 50, e várias viraram de verdade na leva 3
export const SKILLS = TODAS.filter((s) => !s.soon);
export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
for (const [id, n] of Object.entries(IMPETO.custo)) SKILL[id].imp = n;
export const classSkills = (cls: ClassId) => SKILLS.filter((s) => !s.cls || s.cls === cls);

// ------------------------------------------------------------------ treino: sobe usando (seção 4)
export const TRAIN_MAX = 100;
export const TRAIN_NAME: Record<string, string> = { montante: "Montante", alabarda: "Alabarda", espadas: "Espadas", espada: "Espada", escudo: "Escudo", aparar: "Aparar", armadura: "Armadura Pesada", contragolpe: "Contragolpe", "placas-sagradas": "Placas Consagradas", fe: "Fé no Escudo", purificar: "Braço de Luz", arco: "Arco", machado: "Machado e Clava", cajado: "Cajado e Foice Arcana", daikatana: "Daikatana", maca: "Maça", martelo: "Martelo e Mangual", besta: "Bestas", machados: "Machados Gêmeos", varinha: "Varinha", baculo: "Cetro e Estandarte", sineta: "Sineta", adagas: "Adagas e Espada com Adaga", garras: "Garras", alaude: "Alaúde", flauta: "Flauta", maracas: "Maracas", ...Object.fromEntries([...OUTRAS, ...SUPORTE].filter((s) => s.kind === "passive").map((s) => [s.id, s.name])) };
export const trainNeed = (n: number) => Math.round(40 * Math.pow(1.077, n - 1));
export const trainCap = (monsterLevel: number) => Math.min(TRAIN_MAX, 25 + monsterLevel);
// por quantos golpes conta uma habilidade que acerta, no treino da arma (o golpe automático conta 1). O Mago vive de habilidade e quase não bate com o
// cajado; Clérigo e Bardo gastam metade da luta em quem está do lado. Sem isto os três ficavam pra trás
export const TREINO_HAB: Partial<Record<ClassId, number>> = { mago: 2.5, clerigo: 2, bardo: 2 };
export const TRAIN_DMG = 0.3; // % de dano por nível
export const TRAIN_ACC = 0.5;
export const trainSpeed = (n: number) => Math.floor(n / 10) * 2; // % de velocidade de ataque
