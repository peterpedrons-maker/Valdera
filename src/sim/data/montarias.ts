// MONTARIAS (REGRAS.md, "Montarias"). Quem vende são os tratadores de grifo, em toda cidade, e o carroceiro de Tresvias. O personagem guarda
// quantas quiser e deixa uma escolhida; a tecla R chama a escolhida e desce dela. Montaria nova: uma linha aqui e o corpo em bichos/cavalos.ts.
export interface Montaria {
  id: string; // o mesmo nome do corpo no desenho e do retrato
  nome: string;
  nv: number;
  ouro: number;
  vel: number; // quanto anda a mais que a pé, em %
  texto: string;
}
export const MONTARIAS: Montaria[] = [
  { id: "monta-baio", nome: "Baio de Estrada", nv: 10, ouro: 2000, vel: 50, texto: "Já fez a Estrada Velha mais vezes que o carteiro. Não se assusta com nada, só com galinha." },
  { id: "monta-alazao", nome: "Alazão de Meia Branca", nv: 10, ouro: 2000, vel: 50, texto: "Quatro patas brancas. Sabe que é bonito e anda como quem sabe." },
  { id: "monta-tordilho", nome: "Tordilho do Vale", nv: 10, ouro: 2000, vel: 50, texto: "Nasceu preto e vai clareando com a idade. Este está na melhor." },
  { id: "monta-malhado", nome: "Malhado de Tropa", nv: 32, ouro: 38000, vel: 65, texto: "De tropeiro: carrega o dobro e pede metade. Pelo comprido no casco, bom de barro." },
  { id: "monta-palomino", nome: "Palomino de Altamonte", nv: 32, ouro: 38000, vel: 65, texto: "Da última criação do conde. O conde vendeu os cavalos pra pagar a tropa, e este ninguém quis devolver." },
  { id: "monta-guerra", nome: "Corcel de Guerra", nv: 42, ouro: 160000, vel: 80, texto: "Preto, de chapa e penacho. Foi treinado pra ir na direção do barulho." },
];
export const montariaDe = (id?: string | null) => MONTARIAS.find((m) => m.id === id);
export const TEMPO_MONTAR = 1.15, GOLPES_CAIR = 3, JANELA_CAIR = 6, ESPERA_SELA = 12; // segundos pra montar; quantos golpes, em quantos segundos, derrubam
