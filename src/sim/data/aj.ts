// O QUE O DONO MUDOU no modo admin (src/sim/ajustes.ts): chave → valor (número, texto ou lista). Vazio, o jogo é o que está escrito nas tabelas. Quem faz conta pergunta aqui na hora
export type Valor = number | string;
export const AJ: Record<string, Valor> = {};
export const aj = (k: string, sem = 1): number => (AJ[k] as number | undefined) ?? sem;
export const VEZ = { n: 0 }; // cresce a cada mudança: quem guarda conta pronta (linha do objetivo, áreas do mapa) sabe que é hora de refazer
