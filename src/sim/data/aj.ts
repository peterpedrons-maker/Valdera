// OS NÚMEROS QUE O DONO MUDOU no modo admin (src/sim/ajustes.ts): chave → valor. Vazio, o jogo é o que está escrito nas tabelas. Quem faz conta pergunta aqui na hora
export const AJ: Record<string, number> = {};
export const aj = (k: string, sem = 1): number => AJ[k] ?? sem;
