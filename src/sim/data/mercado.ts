import { MEIO } from "./faixas"; // e não o mapa de cada um: people.ts importa daqui, e os mapas importam a gente

// MERCADO DAS OUTRAS CIDADES (Petry, 31/12/2026: "mais lojas nas cidades, só achei joalheiros na primeira"). Em cada cidade com poleiro de grifo há joalheria, gravação de runas
// e leilão, como em Tresvias, e o ferreiro de lá também fabrica e vende arma do nível da região. Todos encostados em parede, longe de porta, da pedra e do grifo: o caminho fica livre.
export type Ramo = "joias" | "runas" | "leilao" | "armazem";
export interface Mercador { id: string; name: string; fem?: true; ramo: Ramo; x: number; z: number; hello: string; say: [string, string] }
const M = (Z: number) => (id: string, name: string, fem: 0 | 1, ramo: Ramo, x: number, z: number, hello: string, a: string, b: string): Mercador => ({ id, name, ...(fem && { fem: true as const }), ramo, x, z: Z + z, hello, say: [a, b] });
const E = M(MEIO.estrada), O = M(MEIO.morro), D = M(MEIO.breu), F = M(MEIO.brejo), B = M(MEIO.baixada), A = M(MEIO.altamonte), H = M(MEIO.floresta), S = M(MEIO.salinas), N = M(MEIO.passo), K = M(MEIO.garganta), G = M(MEIO.ferrovale);
export const MERCADO: Mercador[] = [
  // Posto da Estrada: todo mundo está de passagem
  E("marcelina", "Marcelina", 1, "joias", -11, 372, "Joia de viagem: pequena, boa e fácil de esconder na bota. Olhe com calma, que a estrada espera.", "Anel cabe em qualquer bagagem.", "Comprei na capital, vendo no caminho. É isso que é estrada."),
  E("adelmo", "Adelmo", 0, "runas", 28, 348, "Gravo runa enquanto a carroça troca a roda. Nunca atrasei ninguém. Já o contrário…", "Runa de pressa não existe. Existe gravador rápido.", "Encaixe limpo, risco fundo."),
  E("palmira", "Palmira", 1, "leilao", 27, 372, "O livro da Valéria tem uma cópia aqui, e o grifo traz a página nova todo dia. Pode anunciar sem voltar à cidade.", "Quem passou ontem deixou coisa boa!", "O dono está longe. O preço está aqui."),
  // Pouso dos Canteiros: pedra por todo lado
  O("cipriano", "Cipriano", 0, "joias", -10, 348, "Os outros tiram a pedra grande. Eu fico com a pequena que brilha, e ninguém reclama.", "Achei esta no cascalho. No cascalho!", "Pedra boa não precisa ser grande."),
  O("felicia", "Felícia", 1, "runas", 18, 348, "Meu pai gravava nome em lápide. Eu gravo runa em couraça. É o mesmo cinzel e um freguês mais animado.", "Segure firme, que a pedra pula.", "Errei uma vez só. O nome dele era comprido."),
  O("amancio", "Amâncio", 0, "leilao", 7, 356, "Aqui em cima se vende muito e se compra calado. Ponha o preço no livro e vá trabalhar.", "Lote novo! Martelo usado, mas pouco.", "Vendido, e sem precisar descer o morro."),
  // ARMAZÉM nas cidades que não tinham (dono, 01/01/2027). Nas outras ele já mora numa casa
  O("valdo", "Valdo", 0, "armazem", 9, 348, "Armazém. É o mesmo cofre de Tresvias: guarde aqui, pegue em qualquer cidade.", "Pode deixar comigo!", "Guardou aqui, pega em qualquer cidade."),
  B("noemia", "Noêmia", 1, "armazem", -348, 203, "Armazém. É o mesmo cofre de Tresvias: guarde aqui, pegue em qualquer cidade.", "Mochila cheia? Deixe comigo.", "Aqui nada some."),
  // Pouso da Lanterna: escuro, resina, vigília
  D("rosenda", "Rosenda", 1, "joias", -345, 116, "No escuro daqui, um brilho no dedo ajuda a achar a própria mão. Falo sério: leve dois.", "Este acende um pouco. Não pergunte por quê.", "Limpei a resina. Quase toda."),
  D("osvaldo", "Osvaldo", 0, "runas", -360, 116, "Gravo à luz de três lampiões. Quando um apaga sozinho, eu paro e a gente conversa.", "Runa torta no Breu vira outra coisa.", "Terceiro lampião apagado. Hoje fecho cedo."),
  D("firmiana", "Firmiana", 1, "leilao", -326, 120, "Anuncio o que é seu e não conto de onde veio. No Breu, isso é boa educação.", "Achado não é roubado. Anunciado, então…", "Alguém em Tresvias acabou de comprar sua lanterna."),
  // Porto das Estacas: água, rede e ferrugem
  F("dagoberto", "Dagoberto", 0, "joias", 176, -250, "Pérola de rio, prata de naufrágio e um anel que um peixe me trouxe. O peixe não quis comissão.", "Enferruja? Não. Eu provei na água.", "Este aqui veio dentro de um bagre."),
  F("leonor", "Leonor", 1, "runas", 161, -250, "A tinta aqui demora a secar. Por isso gravo fundo: runa minha só sai com a peça junto.", "Não encoste, está molhada. Tudo está molhado.", "Risco fundo, água não leva."),
  F("valfredo", "Valfredo", 0, "leilao", 179, -226, "Leilão do cais. Antigamente era grito e empurrão. Agora é livro. Sinto falta do empurrão.", "Quem dá mais? Era assim que eu gritava.", "Saiu barco, entrou ouro."),
  // Vila da Penhora: tudo já foi de alguém
  A("graziela", "Graziela", 1, "joias", 214, 323, "Cada joia daqui foi penhorada por alguém que jurou voltar. Eu esperei trinta anos. Agora eu vendo.", "Este anel disse sim duas vezes.", "O colar era de uma baronesa. A baronesa era uma dívida."),
  A("venancio", "Venâncio", 0, "runas", 184, 322, "Gravava brasão de família. As famílias acabaram, e sobrou o cinzel. Runa pelo menos funciona.", "Brasão não para flecha. Runa, às vezes.", "Traço fino, que a casa é fina."),
  A("ermelinda", "Ermelinda", 1, "leilao", 180, 307, "O Teobaldo leiloa o que é da Coroa, e o que é seu é comigo. Não confunda os livros: ele chora.", "Lote honesto, dono vivo!", "Dou-lhe uma, e a segunda fica no livro."),
  // Marco Zero: tudo medido
  H("epaminondas", "Epaminondas", 0, "joias", -33, 275, "Cada anel meu tem o diâmetro certo até a terceira casa. Se não servir, o errado é o dedo.", "Dezessete vírgula dois. Conferi.", "O colar tem quarenta e quatro elos. Conte."),
  H("sebastiana", "Sebastiana", 1, "runas", -40, 276, "Runa é medida também: fundura, largura, distância. Aqui em Marco Zero a sua sai com certificado.", "Um fio a mais e ela muda de ideia.", "Fundura certa. Anote aí."),
  H("fulgencio", "Fulgêncio", 0, "leilao", -12, 275, "Registro o lote, o dono, o preço e a hora. O Leopoldo queria o peso também. Discutimos.", "Lote mil e duzentos! Bonito número.", "Vendido às três e quatorze."),
  // Maré Baixa: o porto sem mar
  S("adalgisa", "Adalgisa", 1, "joias", 314, 211, "Pérola? Tenho, e da boa. O mar foi embora e deixou o chão aberto: era só abaixar e pegar.", "Coral do tempo em que havia onde.", "Quando o mar voltar, o preço sobe."),
  S("bernardino", "Bernardino", 0, "runas", 333, 211, "Gravava nome em casco de navio. Os cascos estão aí, encalhados, com o nome ainda perfeito.", "O sal come tudo. Runa minha ele só lambe.", "Nome de barco, nome de espada: mesmo cinzel."),
  S("rosaura", "Rosaura", 1, "leilao", 343, 212, "Leilão de carga. Faz tempo que não chega carga, então a gente leiloa o que é de vocês.", "Lote de bordo! Sem o bordo.", "Comprador em terra firme. Como todo mundo."),
  // Trinta e Uma: frio
  N("crispim", "Crispim", 0, "joias", 33, 317, "Anel aqui se experimenta por cima da luva. Por baixo, só na primavera, e a primavera foi no ano passado.", "Aqueci na mão. Aproveite.", "Prata não congela. Eu, sim."),
  N("leonilda", "Leonilda", 1, "runas", 21, 316, "A tinta congela, então eu gravo com ela dentro do casaco. Espere um pouco, que já sai.", "Sopre aqui, por favor. Mais. Obrigada.", "Runa feita no frio não empena no calor."),
  N("agenor", "Agenor", 0, "leilao", 45, 299, "Anuncie aqui e o grifo leva lá pra baixo. Só não anuncie lenha. Lenha eu compro antes.", "Vendido! Foi o casaco. Sempre é o casaco.", "Lote trinta e dois. Não temos o trinta e um, é respeito."),
  // Sombra Grande: gente que já roubou e agora vende
  K("samira", "Samira", 1, "joias", 13, -288, "Tudo comprado e pago. Tenho recibo. O recibo também foi comprado e pago.", "Brilha no sol. Aqui tudo brilha no sol.", "Da capital? Sim. De quem? Ora."),
  K("rachid", "Rachid", 0, "runas", 5, -288, "Runa de deserto: três riscos, nenhuma sobra. O que sobra, o vento apaga.", "O vento já levou a minha assinatura.", "Areia no risco dá mais força. Ou menos."),
  K("latifa", "Latifa", 1, "leilao", 6, -267, "Antes a gente pegava a caravana. Hoje a caravana traz e eu anoto. Dá menos sede.", "Quem dá mais, leva. Novidade por aqui.", "Lote limpo. Limpíssimo. Por que essa cara?"),
  // Bocaferro: a Liga
  G("gilberta", "Gilberta", 1, "joias", 221, 322, "A Liga ficava com o ouro e eu com a limalha. Juntei dezoito anos de limalha. Olhe que beleza.", "Isto era pó. Paciência faz anel.", "Sem selo da Liga, com muito gosto."),
  G("ataulfo", "Ataulfo", 0, "runas", 220, 295, "Eu numerava lingote: um, dois, três, até doer a mão. Runa pelo menos muda de desenho.", "Lingote quarenta mil e seis. Ainda sonho com ele.", "Metal bom aceita o risco sem gritar."),
  G("eufrasia", "Eufrásia", 1, "leilao", 188, 295, "Leilão sem formulário! Bom, um formulário. Dois, se for espada.", "Via branca é sua, via rosa é minha.", "Vendido! E sem carimbo, viu? Viu?"),
];

// o que o ferreiro de cada cidade vende de arma: a faixa que serve pra quem chega lá. Acima disso é com o inimigo, com a masmorra e com quem fabrica
export const FERREIROS: Record<string, string[]> = {
  bento: ["bronze"], ciro: ["bronze", "ferro"], baltasar: ["ferro"], belmiro: ["ferro"], clemente: ["ferro", "aco"], heraldo: ["aco"], leopoldina: ["aco"], hortensia: ["aco"], faruk: ["aco"], zuleica: ["aco"],
};
