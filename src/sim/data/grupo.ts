// MASMORRA DE GRUPO (REGRAS.md, 10b). A masmorra de sempre continua feita pra um; o líder de um grupo de três ou mais pode ligar a versão de grupo.
// Nela os inimigos têm vida pra várias mãos e batem forte demais pra quem não veste armadura: é preciso quem segure, quem cure e quem bata.
export const GRUPO_MIN = 3;
export type ModoMasmorra = "normal" | "grupo";
export const MODO: Record<ModoMasmorra, [string, string]> = {
  normal: ["Normal", "Feita pra uma pessoa só. Em grupo, passa rápido."],
  grupo: ["De grupo", "Pra três a cinco. Os inimigos aguentam muito mais e derrubam quem não é tanque: sem quem segure e sem quem cure, não vai. Rende mais experiência, e o chefe larga o dobro."],
};
// golpe avisado no chão pega qualquer um: cresce menos que a pancada comum, que é a do tanque
export const AVISADO = 0.62;
// quanto o inimigo cresce com `n` pessoas (2 ou menos: nada muda)
export function porte(n: number, chefe: boolean) {
  if (n < GRUPO_MIN) return { hp: 1, atk: 1, xp: 1 };
  const gente = Math.min(6, n);
  return chefe ? { hp: 0.5 * gente, atk: 2.6 + 0.15 * (gente - 3), xp: 0.75 * gente } : { hp: 0.5 * gente, atk: 1.6 + 0.1 * (gente - 3), xp: 0.62 * gente };
}
