// FACÇÕES (PVP.md): os dois lados, a honra, a reputação e o que cada uma muda. Só número e palavra: quem pode bater em quem é `hostil`, em pvp.ts,
// e quem domina cada terra é a Guerra, em social/guerra.ts.
export type Lado = "dravok" | "lioren";
export const LADOS: Record<Lado, { nome: string; lema: string; texto: string; quer: string; cor: string; claro: string; fundo: string }> = {
  dravok: {
    nome: "Dravok", lema: "O que se partiu, o fogo solda.", cor: "#d8452e", claro: "#ff9a6a", fundo: "#3a0f0c",
    texto: "Descendem dos ferreiros da coroa. Quando a Pedra-Mãe quebrou, foram eles que ficaram de pé no meio das brasas, juntando os pedaços.",
    quer: "Querem o império de volta, inteiro, nem que seja preciso bater o mundo na bigorna de novo.",
  },
  lioren: {
    nome: "Lioren", lema: "Nenhuma coroa acima do céu.", cor: "#3f9fd0", claro: "#9fe0ff", fundo: "#0b2536",
    texto: "Descendem dos navegantes que guiaram o povo pelas estrelas na noite em que o mar entrou nas rachaduras.",
    quer: "Sabem que foi a coroa que quebrou a pedra. Juraram que ninguém nunca mais vai mandar no mundo sozinho.",
  },
};
export const OUTRO: Record<Lado, Lado> = { dravok: "lioren", lioren: "dravok" };
export const ehLado = (v: unknown): v is Lado => v === "dravok" || v === "lioren";
export const NV_FACCAO = 16, TROCA_LADO_DIAS = 30;

// ---- honra: só sobe, e dá a patente que aparece junto do nome da facção
export const PATENTES: [number, string][] = [[0, "Aspirante"], [100, "Sentinela"], [350, "Vanguarda"], [900, "Estandarte"], [2000, "Tenente"], [4500, "Comandante"], [9000, "Marechal"]];
export const patenteDe = (h = 0) => { let i = 0; while (i + 1 < PATENTES.length && h >= PATENTES[i + 1][0]) i++; return i; };
export const DEGRAU = 8; // quem está tantos níveis abaixo não dá honra nenhuma, e derrubar suja o nome
// derrubar a mesma pessoa outra vez no mesmo dia vale cada vez menos
const VEZES = [1, 0.5, 0.25, 0];
export const honraPor = (meuNv: number, nvDele: number, vezes: number) =>
  meuNv - nvDele >= DEGRAU ? 0 : Math.round(20 * Math.min(1.5, Math.max(0.6, 1 + (nvDele - meuNv) * 0.05)) * VEZES[Math.min(VEZES.length - 1, vezes)]);

// ---- reputação: 0 é limpa. Cai derrubando quem não reagiu, volta com o tempo e derrubando gente procurada
export const REPUTACAO: { de: number; nome: string; cor: string; perde: string }[] = [
  { de: -29, nome: "Nome limpo", cor: "#8fe07a", perde: "Nada cai quando você morre." },
  { de: -99, nome: "Suspeito", cor: "#ffa53a", perde: "Cai 1 item da mochila." },
  { de: -249, nome: "Procurado", cor: "#ff5a42", perde: "Caem 2 ou 3 itens da mochila. A paz das cidades não protege mais, e o seu próprio lado pode caçar você." },
  { de: -499, nome: "Carrasco", cor: "#d0202a", perde: "Caem de 4 a 6 itens da mochila, com 1 chance em 4 de cair uma peça vestida." },
  { de: -Infinity, nome: "Maldito", cor: "#b04adf", perde: "Cai metade da mochila e uma peça vestida, sempre." },
];
export const REP_MIN = -800, REP_VOLTA = 1 / 3; // por minuto jogado: 20 por hora
export const repDe = (r = 0) => { const n = Math.round(r); return REPUTACAO.findIndex((q) => n >= q.de); };
export const cacado = (r = 0) => repDe(r) >= 2;
// quanto a reputação de quem derrubou muda. `vezes`: quantas vezes já derrubou esta pessoa hoje
export function repPor(q: { inimigo: boolean; reagiu: boolean; degrau: boolean; repDele: number; vezes: number }): number {
  if (repDe(q.repDele) >= 1) return 15; // fez justiça
  let n = 0;
  if (q.degrau) n -= 40;
  else if (!q.reagiu) n -= q.inimigo ? 10 : 40;
  if (n || q.vezes >= 2) n -= 15 * q.vezes; // insistir na mesma pessoa pesa cada vez mais
  return n;
}
// o que cai de quem morreu pra outro jogador
export function quedaDe(rep: number, naMochila: number, sorte: () => number): { itens: number; peca: boolean } {
  const r = repDe(rep), entre = (a: number, b: number) => a + Math.floor(sorte() * (b - a + 1));
  const itens = r === 0 ? 0 : r === 1 ? 1 : r === 2 ? entre(2, 3) : r === 3 ? entre(4, 6) : Math.ceil(naMochila / 2);
  return { itens: Math.min(itens, naMochila), peca: r === 4 || (r === 3 && sorte() < 0.25) };
}

// ---- domínio das terras (social/guerra.ts)
export const DOMINIO = {
  bicho: 1, lider: 20, chefe: 40, honra: 3, // pontos: inimigo, líder de ponto, chefe de campo, e cada ponto de honra ganho ali
  menor: 1.5, // o lado com menos gente ganha até tanto a mais por ponto
  parte: 0.25, // do cofre do leilão, por dia, pra quem domina mais terras
  tetoNv: 150, // ninguém recebe mais que isto vezes o nível
  xp: 0.05, // de experiência a mais em terra disputada ou aberta pra quem tem lado; outro tanto se a terra é do lado dele
};
