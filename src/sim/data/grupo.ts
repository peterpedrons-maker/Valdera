import { aj } from "./aj";
// MASMORRA DE GRUPO (REGRAS.md, 10b). A masmorra de sempre continua feita pra um; o líder de um grupo de três ou mais pode ligar a versão de grupo.
// Nela os inimigos têm vida pra várias mãos e batem forte demais pra quem não veste armadura: é preciso quem segure, quem cure e quem bata.
export const GRUPO_MIN = 3;
export type ModoMasmorra = "normal" | "grupo";
export const MODO: Record<ModoMasmorra, [string, string]> = {
  normal: ["Normal", "Feita pra uma pessoa só. Em grupo, passa rápido."],
  grupo: ["De grupo", "Pra três a seis pessoas. Os inimigos aguentam muito mais e derrubam quem não é tanque: sem quem segure e sem quem cure, não vai. Rende mais experiência, e o chefe larga o dobro."],
};
// golpe avisado no chão pega qualquer um: cresce menos que a pancada comum, que é a do tanque
export const AVISADO = 0.62;
// quanto o inimigo cresce com `n` pessoas (2 ou menos: nada muda)
export function porte(n: number, chefe: boolean) {
  if (n < GRUPO_MIN) return { hp: 1, atk: 1, xp: 1 };
  const gente = Math.min(6, n);
  return chefe ? { hp: 0.5 * gente, atk: 2.6 + 0.15 * (gente - 3), xp: 0.75 * gente } : { hp: 0.5 * gente, atk: 1.6 + 0.1 * (gente - 3), xp: 0.62 * gente };
}

// quanto o inimigo cresce na masmorra por portal. A vida acompanha quantos entraram; a pancada não, porque o tanque é um só. Medido em tools/triade.ts: no nível dela,
// tanque, cura e dano passam sem cair ninguém; sem tanque não se passa, e sem quem cure o chefe derruba
// Quem o chefe chama no meio da luta (`chamado`) vem mais fraco: o tanque já está com o chefe em cima.
export const porteEspecial = (n: number, chefe: boolean, chamado = false) => { const g = Math.max(GRUPO_MIN, Math.min(6, n)); const q = chefe ? { hp: 1.2 * g, atk: 1.5, xp: 0.75 * g } : chamado ? { hp: 0.4 * g, atk: 1.8, xp: 0.3 * g } : { hp: 0.66 * g, atk: 3, xp: 0.62 * g }; return { hp: q.hp * aj("g/grupo-vida"), atk: q.atk * aj("g/grupo-atk"), xp: q.xp }; };
// MASMORRA DE GRUPO POR PORTAL: a pancada comum é peso puro. Quem tem a armadura de um tanque do nível do inimigo leva o normal; quem tem menos leva mais, e quem tem de
// sobra (nível bem acima) leva menos. Não olha classe nem papel, só a defesa: por isso no nível certo só o tanque segura, e com vinte níveis a mais qualquer um segura.
// As duas armaduras de tanque (Guerreiro e Paladino) seguram igual; o escudo do Paladino já rende no bloqueio.
// do 15 em diante a armadura de tanque cresce mais que isso (medido com peça média: Guerreiro 839 no 40, 1080 no 50)
export const defesaDeTanque = (nv: number) => 9.4 * nv ** 1.126 * (1 + 0.3 * Math.max(0, Math.min(1, (nv - 15) / 35)));
// chefe de grupo encontrado fora da cópia: não se sabe quantos vêm, então é feito pra quatro
export const GRUPO_FORA = 4;
export const esmaga = (nv: number, def: number, teto = 6) => { const q = defesaDeTanque(nv) / Math.max(1, def); return q > 1 ? Math.min(teto, q ** 6) : q > 0.75 ? 1 : Math.max(0.35, (q / 0.75) ** 1.35); };
// golpe avisado de chefe na masmorra de grupo: parte da vida de quem ficou no vermelho, vezes a força do golpe. Não olha armadura: senão o tanque ignorava a luta
export const VERMELHO = 0.25;
// chefe do mundo aberto e de masmorra comum: o vermelho também tira parte da vida, menos. No começo do jogo quase nada
export const VERMELHO_SO = 0.72; // e a força dele, contra a do golpe comum
export const vermelhoSo = (nv: number) => 0.12 * Math.max(0, Math.min(1, (nv - 6) / 14));
// armadura de quem não é tanque não segura chefe de grupo, por melhor que seja a peça: na conta do `esmaga` ela vale isto
export const SEM_PLACA = 0.6;
// recarga das poções, em segundos; vida e mana, cada uma com a sua. No mundo todo é quase na hora (pedido do dono), masmorra comum inclusive. Só na masmorra de
// grupo, a que é uma cópia do grupo, ela pesa: com um segundo, um tanque bebia cem numa luta e ninguém precisava de quem curasse
export const POCAO_S = 1.5, MANA_S = 2, POCAO_GRUPO_S = 30, MANA_GRUPO_S = 12;
// lutando com chefe no mundo aberto ou em masmorra comum: com um segundo e meio, quem tivesse a mochila cheia não caía nunca, e chefe nenhum era desafio (01/01/2027, em teste)
export const POCAO_CHEFE_S = 12, MANA_CHEFE_S = 6;
export const esperaPocao = (qual: "pocao-vida" | "pocao-mana", grupo: boolean) => (!grupo ? (qual === "pocao-vida" ? POCAO_S : MANA_S) : qual === "pocao-vida" ? POCAO_GRUPO_S : MANA_GRUPO_S);
export const goleDe = (heal?: { hp?: number; mp?: number }) => (heal?.hp ? "pocao-vida" as const : heal?.mp ? "pocao-mana" as const : null);
