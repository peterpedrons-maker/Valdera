import type { Skill } from "./skills";

// REFORÇOS (REGRAS.md, "Reforços"). Dois tipos, e só dois:
//  - o COMUM fica ligado o tempo todo: 30 minutos, passa por morte e por sair do jogo;
//  - o FORTE é pra hora certa: dura pouco e demora a voltar (de 5 a 8 vezes o que dura), e por isso vale mais enquanto está no ar.
export const COMUM_S = 1800;
export const COMUNS = new Set([
  "linha-frente", "pao-repartido", "faro", "batuque", "runa-partilhada", "prece-manha", "cantiga-estrada", "sinal", // o de grupo de cada classe
  "fio", "pele", "fulgor", "bencao", "bencao-coragem", "aguia", "sede-guerra", "pele-urso", "foco", "familiar", "clareza", "vela", "zelo", "lamina-verde", "sangue-frio",
]);
type Forte = [dura: number, volta: number, val?: [number, number]];
export const FORTES: Record<string, Forte> = {
  grito: [10, 60, [25, 45]], sede: [12, 75, [20, 40]],
  voto: [10, 60, [20, 38]], fervor: [12, 75, [20, 38]],
  marca: [10, 60, [25, 45]], falcao: [10, 50, [90, 160]], peconha: [12, 60],
  furia: [10, 60, [30, 55]], "nao-acabou": [15, 75], "sangue-ferve": [12, 75, [18, 34]], "dois-gumes": [10, 60, [20, 40]], espiritos: [12, 65, [50, 90]], "totem-guerra": [12, 60, [20, 36]],
  "escudo-magico": [10, 50, [55, 75]], "brasa-viva": [10, 60, [75, 150]], eco: [10, 50, [55, 100]],
  "luz-severa": [8, 50, [130, 240]], expiacao: [10, 60, [14, 28]], anjo: [20, 90], "sol-a-pino": [12, 60, [35, 80]],
  "coro-povo": [10, 60, [40, 65]], avancar: [8, 60, [22, 42]], compasso: [12, 70, [20, 50]],
  cortina: [6, 45], "mare-verde": [15, 75], "hora-certa": [7, 50, [16, 32]], "sombra-dupla": [8, 60, [32, 58]], "ponto-vital": [10, 60, [30, 70]],
};
// o texto da habilidade fala a duração: troca junto, pra ficha nunca dizer uma coisa e a regra fazer outra
export function comReforco(s: Skill): Skill {
  if (COMUNS.has(s.id)) return { ...s, dur: COMUM_S, desc: s.desc.replace(/\b[35] minutos/, "30 minutos") };
  const f = FORTES[s.id];
  if (!f) return s;
  return { ...s, dur: f[0], cd: f[1], ...(f[2] && { val: f[2] }), desc: s.desc.replace(new RegExp(`\\b${s.dur} segundos`), `${f[0]} segundos`) };
}
