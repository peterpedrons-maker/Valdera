// O que cada morador diz, vende e pede (ids iguais aos de game/npcs.ts)
import { aj } from "./aj";
import { TEXTO } from "./missoes-texto";
import { verDe } from "./versoes";
import { type Poleiro, poleiroDe, PRECO_VOO } from "./voo";
import { MEIO } from "./faixas";
import { FERREIROS, MERCADO } from "./mercado";
import { xpToNext } from "../progression";
import type { OficioId, Oficina } from "./oficios";
// onde a carroça do Vale para (números à mão: gravados em vale.ts, que o jogo inteiro importa)
const POUSO_V: [number, number] = [29, 52], PORTAO_V: [number, number] = [1, 466];
const LEGUA_V: [number, number] = [14, -200 + MEIO.estrada], POSTO_V: [number, number] = [4, 359 + MEIO.estrada];
const ENCOSTA_V: [number, number] = [-56, -24 + MEIO.morro], CANTEIROS_V: [number, number] = [5, 361 + MEIO.morro];
const VIGILIA_V: [number, number] = [326, 66 + MEIO.baixada], PORTEIRA_V: [number, number] = [-348, 194 + MEIO.baixada];
const BOAVOLTA_V: [number, number] = [196, -115 + MEIO.breu], LANTERNA_V: [number, number] = [-346, 129 + MEIO.breu];
const TABUADO_V: [number, number] = [300, 137 + MEIO.brejo], PORTO_V: [number, number] = [174, -238 + MEIO.brejo];
const SEARA_V: [number, number] = [-194, -146 + MEIO.altamonte], PENHORA_V: [number, number] = [196, 336 + MEIO.altamonte];
const SOMBRA_V: [number, number] = [72, -254 + MEIO.garganta], VAU_V: [number, number] = [-202, 124 + MEIO.garganta];
const TRINTA_V: [number, number] = [92, 334 + MEIO.passo], BRASA_V: [number, number] = [-192, -88 + MEIO.passo];
const MARE_V: [number, number] = [340, 208 + MEIO.salinas], POCO_V: [number, number] = [-222, -6 + MEIO.salinas];
const MARCO_V: [number, number] = [-20, 330 + MEIO.floresta], FALA_V: [number, number] = [180, -96 + MEIO.floresta];
const BOCAFERRO_V: [number, number] = [204, 336 + MEIO.ferrovale], TOCO_V: [number, number] = [-196, -90 + MEIO.ferrovale];
export interface Quest {
  id: string;
  nv: number; // de que nível ela é: o do lugar onde o alvo mora. A XP sai daí (REGRAS.md, "Missões")
  dia?: true; // trabalho do dia: volta amanhã, de graça pra repetir
  title: string;
  ver?: number; // que versão da espécie ela pede (versoes.ts). Sai do nível dela, e o dono pode trocar no modo admin
  off?: boolean; // desligada no modo admin: ninguém mais recebe; quem já está com ela termina
  nova?: true; // criada no modo admin
  monster: string;
  n: number;
  xp: number;
  gold: number;
  item?: [string, number];
  faz?: Licao; // missão que ensina: o objetivo é fazer uma coisa, e não caçar (`monster` fica vazio)
  partes?: Parte[]; // masmorra inteira numa missão só: um chefe por parte, cada um com o prêmio dele. `n`, `xp` e `gold` são a soma
  passos?: Passo[]; // missão em etapas: falar com alguém, investigar um lugar, derrotar o chefe. `n` é quantas são, e `por` guarda as feitas
  ask: string;
  wait: string;
  thanks: string;
}
// LIÇÃO (REGRAS.md, "Missões que ensinam"): o que se faz, como se diz isso na tela, e o que o morador entrega pra dar pra fazer na hora (uma vez só por personagem)
export type Oque = "reforca" | "grava" | "colhe" | "receita" | "leilao";
export interface Licao { oque: Oque; txt: string; of?: OficioId; da?: [string, number][]; ouro?: number; ferr?: OficioId }
// ETAPAS: `fala` com um morador (que responde `diz`), `vai` até uma Pedra de Viagem (e lê `ve`), `mata` o chefe. Falar e investigar seguem a ordem; o chefe conta quando cair
export type Passo = { id: string } & ({ k: "fala"; quem: string; diz: string } | { k: "vai"; pedra: string; ve: string } | { k: "mata"; monster: string });
export interface Parte { id: string; monster: string; nv: number; xp: number; gold: number; item?: [string, number] }
export type Service = "refino" | "gravacao" | "armazem" | "leilao";
export interface Viagem {
  to: "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo" | "altamonte" | "ferrovale" | "floresta" | "salinas" | "passo" | "garganta";
  nome: string;
  cost: number;
  chega?: [number, number]; // onde desce, quando não é o lugar em que se acorda no mapa
  visto?: string; // só pra quem já foi lá a pé
  nv?: number; // quem nunca foi lá pode ir a partir deste nível
  voo?: true; // no grifo (sim/data/voo.ts), e não na carroça
}
export interface Person {
  hello: string;
  fim?: string; // o que diz depois da última missão
  service?: Service;
  oficina?: Oficina; // faz coisas de ofício no balcão (oficios.ts)
  sells?: string[];
  buys?: boolean;
  preco?: number; // quanto cobra em relação às outras lojas (1)
  quest?: Quest;
  depois?: Quest[]; // as que vêm em seguida, uma de cada vez
  novas?: Quest[]; // as criadas no modo admin, depois de todas
  viagem?: Viagem[]; // carroceiro: leva de um mapa ao outro
}
// carroça anda por terra, até o mapa vizinho. Grifo: da capital pra toda cidade conhecida, e de cada cidade de volta pra capital
// cidades em que o grifo desce sem você nunca ter ido: basta o nível
const DIRETO: Partial<Record<Poleiro["mapa"], number>> = { estrada: 12 };
const voa = (...l: Poleiro["mapa"][]): Viagem[] => l.map((to) => ({ to, nome: poleiroDe(to)!.nome, cost: PRECO_VOO[to]!, visto: to === "vale" || DIRETO[to] ? undefined : to, nv: DIRETO[to], voo: true }));
const XPL = (n: number) => Math.round(xpToNext(n) * 0.1); // lição: um décimo do nível
const JOIAS = ["anel-combatente", "anel-arcano", "anel-muralha", "anel-critico", "anel-mira", "colar-vida", "colar-fonte", "brinco-sabio", "brinco-raposa", "bracelete-furia", "bracelete-pedra", "capa-guardiao", "capa-andarilho", "capa-arcanista"];
const RUNAS_V = ["essencia-baixo", "gravacao-atk-baixo", "gravacao-hpMax-baixo", "gravacao-def-baixo", "essencia-medio", "gravacao-atk-medio", "gravacao-hpMax-medio", "gravacao-def-medio", "essencia-alto", "gravacao-atk-alto", "gravacao-hpMax-alto", "gravacao-def-alto"];
export const PEOPLE: Record<string, Person> = {
  berta: { hello: "Bom dia, freguês! Vermelha fecha a ferida, azul limpa a cabeça. Traga erva fresca, que eu cozinho pra você.",
    quest: { id: "aprende-ervas", title: "Mão na terra", monster: "", n: 4, nv: 2, xp: XPL(2), gold: 20, faz: { oque: "colhe", of: "ervas", txt: "Colher ervas", ferr: "ervas" }, item: ["pocao-vida-p", 5], ask: "Poção não nasce em frasco. Leve esta foice, é sua: fica no cinto e não gasta. Saindo pelo norte, no campo, tem erva-mansa de folha clara. Clique nela e espere. Traga quatro colheitas, que eu ensino o resto.", wait: "A erva fica no campo ao norte do portão. No mapa, ligue Coleta que aparece onde.", thanks: "Está vendo? O que você colhe vai pra aba Recursos da mochila e não ocupa espaço. Agora vem a parte boa." },
    depois: [{ id: "aprende-pocao", title: "O primeiro frasco", monster: "", n: 1, nv: 3, xp: XPL(3), gold: 25, faz: { oque: "receita", of: "ervas", txt: "Fazer uma poção com a Berta" }, item: ["pocao-mana-p", 5], ask: "Com duas ervas eu faço três poções de vida. Aceite, fale comigo de novo e abra a aba Fazer poções. O livro mostra o que falta e onde achar.", wait: "Fale comigo, aba Fazer poções. Poção de Vida Pequena pede só duas ervas.", thanks: "Saiu cheirando bem. É assim em todo balcão: o Nilo faz arma e ferramenta, o Gaspar costura, a Zilda cozinha e o Vasco faz runa. O livro inteiro está em Ofícios, na tecla O." }],
    oficina: "ervas", sells: ["pocao-vida-p", "pocao-mana-p", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"] },
  tobias: {
    hello: "Pão quente! Hoje a fornada acabou, mas volte amanhã cedo.",
    fim: "A farinha amanheceu inteira! Se sobrar pão, o primeiro é seu. Nunca sobra.",
    quest: { id: "ratos", title: "Farinha com dente", monster: "ratazana", n: 8, nv: 3, xp: 37, gold: 35, item: ["pocao-vida-p", 8], ask: "Chegou agora? Tenho serviço bom pra começar. Os ratos tomaram o porão da casa velha dos Palheiros: saia pelo norte e pegue a primeira trilha a leste, até a casa caída. O alçapão está aberto. Oito a menos, e a minha farinha para de sumir. Um por vez, sem pressa.", wait: "Ouvi roer a noite inteira. Eram eles ou o Quirino.", thanks: "Oito! Eu contava três. Tome: a Berta faz, e eu troco por pão." },
  },
  nilo: {
    hello: "Compro o que você não usa. Quer trabalhar no mato? Picareta, machadinha e foice, faço todas. Com o metal na mão, faço arma e armadura também. Reforçar é com o Brás, na praça.",
    oficina: "forja",
    sells: ["montante-enferrujado", "alabarda-enferrujado", "gemeas-enferrujado", "longa-enferrujado", "maca-enferrujado", "marreta-enferrujado", "mangual-enferrujado", "lume-enferrujado", "arco-enferrujado", "besta-enferrujado", "leves-enferrujado", "machado-enferrujado", "machados-enferrujado", "clava-enferrujado", "cajado-enferrujado", "varinha-enferrujado", "foice-enferrujado", "tomo-enferrujado", "baculo-enferrujado", "sineta-enferrujado", "estandarte-enferrujado", "relicario-enferrujado", "alaude-enferrujado", "flauta-enferrujado", "maracas-enferrujado", "adagas-enferrujado", "garras-enferrujado", "aparo-enferrujado", "head-enferrujado", "legs-enferrujado", "hands-enferrujado", "shoulders-enferrujado", "montante-bronze", "alabarda-bronze", "gemeas-bronze", "longa-bronze", "maca-bronze", "marreta-bronze", "mangual-bronze", "lume-bronze", "arco-bronze", "besta-bronze", "leves-bronze", "machado-bronze", "machados-bronze", "clava-bronze", "cajado-bronze", "varinha-bronze", "foice-bronze", "tomo-bronze", "baculo-bronze", "sineta-bronze", "estandarte-bronze", "relicario-bronze", "alaude-bronze", "flauta-bronze", "maracas-bronze", "adagas-bronze", "garras-bronze", "aparo-bronze", "head-bronze", "chest-bronze", "legs-bronze", "feet-bronze", ...["couro10", "pele10", "tecido10"].flatMap((k) => ["head", "chest", "legs", "feet"].map((s) => `${s}-${k}`))],
    buys: true,
  },
  // só reforça: quem faz peça e ferramenta é o Nilo
  bras: {
    hello: "Ponha a peça na bigorna. Até o cinco é martelo; do dez pra cima é reza. Quando ela acende, a cidade inteira vê.",
    fim: "Ponha a peça na bigorna. Até o cinco é martelo; do dez pra cima é reza. Quando ela acende, a cidade inteira vê.",
    quest: { id: "aprende-reforco", title: "A primeira martelada", monster: "", n: 1, nv: 2, xp: XPL(2), gold: 40, faz: { oque: "reforca", txt: "Reforçar uma peça com o Brás", da: [["pedra-refino-baixo", 4]], ouro: 60 }, item: ["pedra-refino-baixo", 4], ask: "Essa arma aí nunca viu bigorna. Tome quatro Pedras de Refino e o ouro da primeira. Aceite, fale comigo de novo, escolha a arma e bata. Cada + deixa a peça mais forte.", wait: "Fale comigo, aba Reforçar. Escolha a arma na lista de baixo e bata.", thanks: "Sentiu o peso? Até o +5 é tranquilo; depois ela pode falhar e voltar um pouco. Pedra cai de monstro, e eu vendo também. Trocou de arma? Eu passo o reforço pra nova." },
    service: "refino",
    sells: ["martelo-desmanche", "pedra-refino-baixo", "pedra-refino-medio", "pedra-refino-alto"],
  },
  valeria: { hello: "Deixe comigo e vá viver a sua vida: eu vendo mesmo com você fora. Quem quer comprar olha, paga e leva.", service: "leilao",
    quest: { id: "aprende-leilao", title: "Quem dá mais", monster: "", n: 1, nv: 4, xp: XPL(4), gold: 60, faz: { oque: "leilao", txt: "Abrir o leilão com a Valéria" }, item: ["pocao-vida-p", 8], ask: "O que não serve pra você serve pra alguém. No meu livro, todo mundo da cidade vende pra todo mundo, mesmo fora do jogo. Aceite e fale comigo de novo pra dar uma olhada.", wait: "Fale comigo e abra o livro do leilão.", thanks: "Pra vender: aba Vender, escolha o item e diga o preço. O ouro fica comigo até você voltar." } },
  iolanda: {
    hello: "Pode olhar de perto. Anel bom muda uma luta inteira.",
    sells: JOIAS,
  },
  vasco: {
    hello: "Runa se risca em pedra lisa, com tinta de erva. Traga o material, que do encaixe cuido eu.",
    fim: "Runa se risca em pedra lisa, com tinta de erva. Traga o material, que do encaixe cuido eu.",
    quest: { id: "aprende-runa", title: "Risco na pedra", monster: "", n: 1, nv: 3, xp: XPL(3), gold: 40, faz: { oque: "grava", txt: "Pôr uma runa num encaixe", da: [["hands-enferrujado", 1], ["gravacao-acc-baixo", 2], ["essencia-baixo", 20]], ouro: 220 }, item: ["essencia-baixo", 5], ask: "Está vendo o quadradinho vazio nesta luva? É um encaixe. Runa entra ali e dá um atributo a mais. Leve a luva, a runa e a essência que prende uma na outra. Aceite, fale comigo de novo, escolha a luva e grave com dez essências: quanto mais, menor a chance de trincar.", wait: "Fale comigo, aba Gravar. Escolha a luva, o encaixe e a runa.", thanks: "Runa é assim: cai de monstro ou se faz aqui. As mais fortes pedem Relíquia, aquele pedaço de disco quebrado que chefe guarda. Não jogue fora." },
    service: "gravacao",
    oficina: "runas",
    sells: RUNAS_V,
  },
  olivia: { hello: "O que entra aqui, fica aqui. Até você voltar.", service: "armazem" },
  g1: {
    hello: "Alto lá! O portão está fechado, mas a guarda paga por quem ajuda.",
    quest: { id: "lobos", title: "Lobos na Campina", monster: "lobo", n: 8, nv: 3, xp: 37, gold: 60, item: ["pocao-vida-p", 10], ask: "Os lobos da Campina, a oeste da estrada, estão atacando os viajantes. Abata 8 lobos e volte aqui.", wait: "Ainda ouço uivos lá fora. Termine o serviço.", thanks: "A estrada está mais segura. Aqui está o combinado." },
  },
  g2: { hello: "Ninguém entra sem ordem da Coroa. Fale com o Henrique se quiser trabalho." },
  lia: { hello: "Oi! Se for pro sítio, siga a estrada pro norte e vire a leste na primeira placa. Dá pra ver as pás do moinho de longe." },
  davi: { hello: "Vim do sul a pé. Se ficar sem vida, sente longe dos bichos que você se recupera." },
  rui: { hello: "Consertei a carroça. Pra onde o grifo da Isaura não pousa, quem leva sou eu. E quem nunca foi, vá a pé primeiro: o portão do norte está aberto.", viagem: [{ to: "vale", nome: "Pouso dos Barqueiros", cost: 25, chega: POUSO_V, visto: "pouso" }, { to: "estrada", nome: "Posto da Estrada", cost: 60, visto: "estrada" }, { to: "baixada", nome: "Porteira da Baixada", cost: 170, visto: "baixada" }] },
  anselmo: {
    hello: "Você tem cara de quem sabe usar isso aí nas costas.",
    quest: { id: "javalis", title: "O trigal do moleiro", monster: "javali", n: 8, nv: 5, xp: 70, gold: 160, item: ["legs-enferrujado", 1], ask: "Os javalis estão acabando com o meu trigal! Dê um jeito em 8 deles e eu pago bem.", wait: "Ainda tem javali pisando no meu trigo!", thanks: "Meu trigal agradece! Tome, você mereceu." },
  },
  ivo: {
    hello: "Senta aí. O ensopado é de javali.",
    quest: { id: "ursos", title: "Caça grande", monster: "urso", n: 5, nv: 10, xp: 300, gold: 420, item: ["pocao-vida-m", 15], ask: "Quer caça de verdade? Tem urso no bosque ao norte do rio. Traga 5 pra conta e fico te devendo.", wait: "Cinco ursos. Nem um a menos.", thanks: "Você é caçador de verdade. Isto é seu." },
  },
  tereza: { hello: "Shhh… você vai espantar os peixes. Vara é com o Nilo, na cidade. Lambari dá em qualquer margem; dourado, só no fundo do lago." },
  selene: {
    hello: "As runas respondem à Pedra-Mãe. Não toque nas lascas.",
    quest: { id: "rei-sepulto", title: "O rei que não dorme", monster: "rei-sepulto", n: 1, nv: 19, xp: 4220, gold: 1400, item: ["shoulders-bronze", 1], ask: "Debaixo da toca dos ursos, ao norte, há uma cripta mais antiga que Tresvias. Quem está enterrado lá voltou a andar. Desça três andares e devolva o sossego a ele.", wait: "A cripta fica no terceiro andar. Não vá sem uma boa armadura.", thanks: "O silêncio voltou às pedras. O reino lhe deve isto." },
  },
  kaelen: {
    hello: "Opa! Chame um lobo por vez. Se juntar mais de três, corra pro portão.",
    quest: { id: "aranha-mae", title: "O ninho debaixo do carvalho", monster: "aranha-mae", n: 1, nv: 8, xp: 160, gold: 260, item: ["shoulders-enferrujado", 1], ask: "Tem uma gruta do lado do Carvalho Ancião, a oeste da estrada. No fundo dela vive uma aranha do tamanho de um boi. Ela marca o chão antes de atacar: quando ficar vermelho, saia andando. Acaba com ela?", wait: "Ela fica no segundo andar. Leve poção.", thanks: "Você acabou com a Aranha-Mãe? A primeira rodada é minha!" },
  },
  zilda: { oficina: "cozinha", hello: "Senta onde der, e tem mais lugar lá em cima. Traz o peixe, que eu faço o prato. Procurando loja? Atravessando a praça, o prédio de telhado azul é o armazém da Olívia, e a Iolanda vende joia na porta ao lado. O Nilo e a Berta ficam na rua da muralha. O Vasco grava runa na rua de trás do armazém, perto da capela." },
  dalva: { hello: "Tudo do sítio do Anselmo. Menos o que o javali comeu." },
  gaspar: { oficina: "costura", hello: "Pano, couro ou pele: traga, que eu corto e costuro na hora. Vim vender por um dia e já faz um ano." },
  celeste: { hello: "Entre. Quem cai no Vale acorda na praça, e ninguém sabe explicar melhor do que isso." },
  ercilia: { hello: "Ah, visita! A Lia anda de um lado pro outro da estrada, e o Pip atrás dos pombos. Sente. Ninguém mais senta." },
  quirino: { hello: "Se quer trabalho, o Henrique está no portão e paga por lobo. Eu cuido do papel. O papel não morde, mas não acaba." },
  isaura: { hello: "O Posto da Estrada recebe qualquer um do nível 12 pra cima. Pras outras cidades, só te levo se você já esteve lá. Das cidades, sempre volta pra cá: é aqui que fica o ninho.", viagem: voa("estrada", "morro", "breu", "brejo", "altamonte", "ferrovale", "floresta", "salinas", "passo", "garganta") },
  jurema: { hello: "Sobe de lado e segura na sela, na pena não. Ele desce direto na praça de Tresvias.", viagem: voa("vale") },
  cosme: { hello: "Ele chega com folha no bico e resina na pata. Vai pra Tresvias, e só pra lá.", viagem: voa("vale") },
  // Recanto das Ervas: um assunto só
  benta: { hello: "Aqui só se vende o que sai do canteiro. Por isso é mais barato: a Berta paga o frete, você não.", sells: ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"], preco: 0.8 },
  lino: { hello: "Estou aprendendo a de mana. A de vida eu já sei. A de sono eu aprendi sem querer." },
  doroteia: {
    hello: "Cinco casas o Recanto já teve. Hoje são duas, e erva pra encher dez.",
    fim: "Voltaram as abelhas! Repare no barulho. É o som de mel.",
    quest: { id: "vespas-recanto", title: "Lavanda sem abelha", monster: "vespa-trigal", n: 14, nv: 3, xp: 39, gold: 180, item: ["pocao-vida-p", 20], ask: "As vespas do trigal vêm até aqui e matam as abelhas do Elpídio, uma por uma. Sem abelha não tem flor, e sem flor não tem poção. Catorze delas. O enxame mora no tronco oco do Colmeal Bravo, entre Tresvias e o rio.", wait: "Ontem o Elpídio varreu a frente da colmeia. Era abelha morta.", thanks: "Hoje de manhã tinha zumbido, e era do bom. Leve, a Benta fez pra você." },
  },
  elpidio: { hello: "Três colmeias. Eram oito no verão passado. Pergunte à Doroteia, que ela conta melhor e chora menos." },
  // Pouso dos Barqueiros: a vila do rio, no meio do Vale
  inacio: {
    hello: "A balsa não passa mais ninguém, mas a mula ainda puxa carroça. Pra Tresvias eu vou, que é descida.",
    fim: "Hoje a mula bebeu no rio sem levantar a orelha. É por sua causa. Pra Tresvias, é só subir na carroça.",
    quest: { id: "varzea-inacio", title: "A outra margem", monster: "lobo", n: 16, nv: 6, xp: 84, gold: 260, item: ["pocao-vida-m", 8], ask: "Do outro lado da pinguela é a Várzea dos Lobos, a oeste daqui. Andavam de dois, agora andam de três, e já vieram cheirar a estrebaria. Dezesseis deles e a mula volta a dormir.", wait: "Ela ainda dorme em pé, virada pra porta.", thanks: "Dormiu deitada! Quarenta anos de rio e nunca vi uma mula roncar. Tome." },
    viagem: [{ to: "vale", nome: "Tresvias", cost: 25, chega: PORTAO_V }],
  },
  perpetua: {
    hello: "Estalagem da Balsa. A balsa parou, a estalagem não. Sopa, cama e porta com tranca.",
    fim: "Contei as galinhas hoje: deu o mesmo de ontem. Você não sabe que alegria é essa.",
    quest: { id: "raposa-perpetua", title: "Catorze galinhas", monster: "raposa", n: 10, nv: 8, xp: 135, gold: 380, item: ["essencia-baixo", 6], ask: "Eu tinha catorze galinhas. As raposas moram logo ali, no Vau Velho, a leste, e sabem o nome de cada uma. Dez raposas, e a sopa volta a ter caldo.", wait: "Hoje são cinco galinhas. Ontem eram seis.", thanks: "Silêncio no galinheiro, do tipo bom. Leve isto, que era do meu marido e ele não vem buscar." },
  },
  josefa: {
    hello: "Vermelha, azul, e juízo. O juízo está em falta. O que você achar no mato e não usar, eu compro.",
    fim: "Está vendo a prateleira de cima? Encheu por sua causa.",
    sells: ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "espinho-josefa", title: "Raiz que morde", monster: "espinheiro", n: 12, nv: 9, xp: 210, gold: 280, item: ["pocao-mana-m", 8], ask: "A raiz do espinheiro baixa febre, e o espinheiro não gosta de dar. Eles crescem no Espinhal das Pedras, seguindo a estrada pro norte. Doze, e corte embaixo.", wait: "Corte embaixo, eu disse. Em cima é onde ele morde.", thanks: "Raiz boa, ainda se mexendo. Com isso eu passo o inverno." },
    depois: [{ id: "teia-josefa", title: "Teia pra ferida", monster: "aranha", n: 16, nv: 9, xp: 220, gold: 360, item: ["pedra-refino-medio", 3], ask: "Agora a parte ruim: teia estanca sangue melhor que pano. A Ramada das Teias fica passando a pedreira, a oeste. Dezesseis aranhas. Se ela levantar as patas, saia da frente.", wait: "Fique de lado pra ela. De frente é que gruda.", thanks: "Olhe que fio! Isto fecha um corte de machado. Metade é sua, em pedra, que teia você já viu demais." }],
  },
  valdir: {
    hello: "Eu entro na mata pra marcar o caminho. Ultimamente, o caminho muda.",
    fim: "Pus um pano branco no cemitério, por conta minha. Os outros continuam não sendo meus.",
    quest: { id: "mel-valdir", title: "Quem mexe nos panos", monster: "urso", n: 8, nv: 10, xp: 300, gold: 460, item: ["pocao-vida-m", 15], ask: "Todo pano que eu amarro aparece rasgado, da altura de um homem de braço esticado. É urso. Os novos ficam no Barranco do Mel, passando as Pedras Antigas, a oeste. Oito, um de cada vez.", wait: "Rasgaram mais três. Esses eram novos.", thanks: "Faz dois dias que os vermelhos estão no lugar. Agora me explique os brancos." },
    depois: [{ id: "brancos-valdir", title: "Os panos brancos", monster: "esqueleto", n: 12, nv: 15, xp: 1640, gold: 760, item: ["essencia-medio", 4], ask: "Segui os panos brancos. Vão dar no cemitério, no fim do Vale, e não são pano: são mortalha. Alguma coisa anda saindo de lá e amarrando no caminho pra saber voltar. Doze delas, com armadura boa.", wait: "O último pano branco está a cem passos do fim do Vale. Ontem estava a cento e vinte.", thanks: "Então era isso. Eles não queriam vir pra cá: queriam achar a volta. Descansem." }],
  },
  // cidades menores: estalagem e depósito
  genoveva: { hello: "Estalagem do Arrieiro. Eram trinta mulas na porta todo dia; hoje é um arrieiro sem nenhuma, e ele ainda paga." },
  norberto: { hello: "É o mesmo cofre da Olívia: o que você guarda aqui, ela entrega lá. Não me pergunte como, que eu só anoto.", service: "armazem" },
  tonho: { hello: "O nome é Pedra Fria porque meu avô dormiu em cima de uma até fazer o primeiro quarto. Os outros quartos ele fez rápido." },
  marta: { hello: "Entre, a lamparina é por conta da casa. O quarto do canto está pago até o fim do ano pela Dona Otília: ela dorme na janela." },
  abel: { hello: "Madeira de um lado, coisa de viajante do outro. É o mesmo cofre de Tresvias.", service: "armazem" },
  morwen: { hello: "Deixe a poção no atalho. Quem para pra procurar na mochila morre." },
  // ---- Légua Sete: vilarejo da Estrada Velha
  dalila: {
    hello: "Estalagem da Légua Sete. Varro cobra da gente por mês, e a gente cobra dele em sopa fria.",
    fim: "O sino da ermida tocou ontem, com gente puxando a corda. Dormi até tarde.",
    quest: { id: "corvos-dalila", title: "O sino da ermida", monster: "corvo-mina", n: 18, nv: 17, xp: 2135, gold: 980, item: ["pocao-vida-m", 20], ask: "Quando a mina fechou, os corvos vieram pra Ermida, a oeste daqui, passando o curral. Pousam na corda, e o sino toca a noite inteira. Ninguém dorme, nem quem morreu. Dezoito, por favor.", wait: "Três da manhã. Blém. Quatro da manhã. Blém, blém.", thanks: "Escute. Nada. É a coisa mais bonita que eu já ouvi nesta casa." },
  },
  aurora: {
    hello: "Tem poção, tem corda, tem conselho. Conselho é de graça porque ninguém leva.",
    fim: "Farinha boa de novo na prateleira. Até troco eu ando dando.",
    sells: ["pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m", "pocao-vida-p", "pocao-mana-p"],
    buys: true,
    quest: { id: "tulha-aurora", title: "O trigo do império", monster: "ratazana-silo", n: 20, nv: 18, xp: 2845, gold: 1050, item: ["essencia-medio", 4], ask: "Na Tulha do Império, a leste, ainda tem trigo de baixo do podre. Tem também rato do tamanho de um bacorinho. Vinte a menos e eu mando a carroça buscar o que presta. Não encoste nas inchadas quando caírem.", wait: "Meu moleque foi olhar e voltou correndo. Sem um sapato.", thanks: "Oito sacos bons! Sabe quanto tempo faz que não entra farinha limpa aqui?" },
  },
  anacleto: {
    hello: "De Tresvias ao Morro são doze léguas e um marco faltando. Aqui é a sete. Eu varro o sete todo dia.",
    fim: "Fui até lá e li os nomes em voz alta, um por um. Demorou a tarde. Agora está certo.",
    quest: { id: "legiao-anacleto", title: "Quem ficou de guarda", monster: "esqueleto", n: 18, nv: 16, xp: 1605, gold: 900, item: ["pedra-refino-medio", 5], ask: "Meu bisavô contava: a legião recebeu ordem de guardar a estrada até a rendição chegar. A rendição não chegou nunca. Estão no Campo das Lanças e no cemitério deles, a sudoeste. Diga que podem descansar. Vai ter que ser do jeito difícil: dezoito.", wait: "Eles ainda trocam a guarda ao meio-dia. Dá pra ouvir.", thanks: "Ao meio-dia ficou tudo quieto. Trezentos anos de serviço, e ninguém deu um obrigado. Fica dado." },
    depois: [{ id: "marco-anacleto", title: "O marco dez", monster: "gaviao-estrada", n: 16, nv: 19, xp: 3620, gold: 1200, item: ["gravacao-atk-medio", 1], ask: "O marco que falta é o dez, a nordeste, depois da alfândega. Não falta: está coberto de ninho. Dezesseis gaviões, e eu subo com a escova.", wait: "Uma légua sem marco é uma légua que não existe.", thanks: "Doze léguas, doze marcos. Meu bisavô ia chorar. Eu chorei um pouco, por ele." }],
  },
  eusebio: {
    hello: "Pro Posto eu levo. Vai deitado, coberto de palha, e se alguém perguntar você é nabo.",
    fim: "Hoje passei de carroça aberta, com carga bonita. Dois me deram bom-dia.",
    quest: { id: "polvora-eusebio", title: "Barril no caminho", monster: "barrileiro", n: 14, nv: 19, xp: 3315, gold: 1100, item: ["pocao-vida-r", 25], ask: "Pedágio eu pago. Barril, não. Os da pólvora ficam no Paiol da Pedra Preta, a leste, depois da tulha, e na Carvoaria, lá embaixo. Catorze. A mula já perdeu meia orelha.", wait: "Ela agora só anda pra trás quando sente cheiro de fumaça.", thanks: "Ouviu? Nada. Nem eu. A mula agradece com a orelha e meia que tem." },
    viagem: [{ to: "estrada", nome: "Posto da Estrada", cost: 45, chega: POSTO_V }],
  },
  // ---- Posto da Estrada (Estrada Velha, 12 a 20)
  helena: {
    hello: "Capitã Helena, milícia de Tresvias. Daqui pra frente a lei sou eu, e olhe lá.",
    quest: { id: "varro", title: "O rei do pedágio", monster: "varro", n: 1, nv: 20, xp: 5250, gold: 2600, item: ["hands-milicia-*", 1], ask: "Um tal de Varro tomou o forte do império, a noroeste, e cobra pedágio de quem passa. Some na fumaça, joga moeda nos olhos e chama gente. Vá com poção, limpe a guarda da porta e me traga a notícia de que ele caiu.", wait: "A bandeira vermelha ainda está no forte. Eu vejo daqui.", thanks: "Então acabou? Homem, a estrada volta a respirar. Isto saiu do cofre da milícia." },
  },
  tome: {
    hello: "Fique dentro da paliçada se não quiser virar notícia.",
    quest: { id: "bandidos", title: "Limpeza na estrada", monster: "bandido", n: 25, nv: 15, xp: 1800, gold: 900, item: ["pocao-vida-m", 20], ask: "Os bandidos param todo mundo na Encruzilhada da Forca, logo ao norte, e andam aos pares. Derrube 25, onde quiser. Se estiver só, comece por ali: no Pedágio tem besteiro.", wait: "Ainda tem capuz vermelho demais nessa estrada.", thanks: "Hoje passaram três carroças sem parar uma vez. Bom trabalho." },
  },
  caio: {
    hello: "Se jogarem areia, feche os olhos e bata assim mesmo.",
    quest: { id: "batedores", title: "Os olhos da quadrilha", monster: "batedor-bandido", n: 15, nv: 16, xp: 1580, gold: 950, item: ["essencia-medio", 3], ask: "Varro sabe de tudo porque tem batedor em todo canto. A Olaria Velha, a leste, é o ninho deles. Quinze a menos e ele fica cego.", wait: "Alguém avisou a quadrilha de novo. Continue.", thanks: "Esta noite ninguém avisou ninguém. Obrigado." },
  },
  dita: {
    hello: "Meus cachorros fugiram quando a quadrilha soltou os deles. Os que sobraram não são mais meus.",
    quest: { id: "caes", title: "Cães sem dono", monster: "cao-selvagem", n: 20, nv: 13, xp: 940, gold: 480, item: ["pocao-vida-m", 12], ask: "Tem um bando na Vala dos Ossos, aqui do lado, a oeste. Atacam de três em três. Vinte deles, por favor: não tem mais volta pra esses.", wait: "Ainda escuto os latidos de noite.", thanks: "Doeu, mas precisava. Tome, fique com isto." },
  },
  firmino: {
    hello: "Trinta mulas eu tinha. Trinta!",
    quest: { id: "mulas", title: "Mulas endoidadas", monster: "mula", n: 12, nv: 13, xp: 885, gold: 620, item: ["pedra-refino-medio", 4], ask: "Minhas mulas endoidaram, e não foi do susto: elas tinham voltado mansas, comeram no cocho do celeiro e viraram o que viraram. Estão no Pasto Abandonado, a leste, dando coice em quem chega. Doze já me deixam dormir. E veja os alforjes: o que achar é seu.", wait: "Cuidado com o coice. Ele joga longe.", thanks: "Descansem, coitadas. Aqui, você ganhou." },
  },
  ismael: {
    hello: "Olhe pra cima antes de olhar pra frente. O grifo vai pra Tresvias, e de lá pra qualquer cidade.",
    viagem: voa("vale"),
    quest: { id: "gavioes", title: "Asas sobre os arcos", monster: "gaviao-estrada", n: 18, nv: 14, xp: 1280, gold: 700, item: ["essencia-medio", 2], ask: "Os gaviões fizeram dos Arcos Partidos a casa deles. Mergulham em linha reta: saia de lado e eles passam. Dezoito, e a estrada do leste abre.", wait: "Saia da linha do mergulho e bata quando ele passar.", thanks: "O céu ficou mais quieto. Boa mira a sua." },
  },
  nuno: {
    hello: "Eu era aprendiz. No dia, fiquei de cama com febre. Quatorze desceram e eu não.",
    quest: { id: "pavio", title: "Quem abriu a mina", monster: "pavio", n: 1, nv: 16, xp: 1825, gold: 1300, item: ["hands-batedor-*", 1], ask: "As famílias lacraram a passagem com corrente e cruz. Agora a quadrilha usa a parte de cima de depósito, e um tal de Pavio-Curto estourou o lacre com pólvora. Desde então eu ouço picareta de noite. Você entra lá e acaba com ele?", wait: "Ele fica no salão de triagem, no fim da galeria. Cuidado com o que ele joga.", thanks: "Menos um. Mas a picareta continua batendo, e não é da quadrilha." },
    depois: [
      { id: "brandao", title: "Quatorze desceram", monster: "brandao", n: 1, nv: 17, xp: 2420, gold: 1700, item: ["shoulders-batedor-*", 1], ask: "O corvo calou e o Mestre Brandão não deixou subir. É ele que está lá embaixo mandando os outros cavarem, eu conheço aquele apito. Desce até a casa da bomba e dispensa essa gente do serviço. Faz isso por mim?", wait: "O desabamento fechou a galeria. Tem uma gruta que dá a volta.", thanks: "Então ele parou de contar. Obrigado. Só falta entender por que o corvo calou." },
      { id: "cala-bico", title: "O corvo que não avisou", monster: "cala-bico", n: 1, nv: 18, xp: 3225, gold: 2400, item: ["chest-batedor-*", 1], ask: "Era meu, o corvo. Fui eu que criei. Ele não calou por causa do ar: calou porque achou alguma coisa que brilhava mais que grão. O que ele virou está no fim do veio de âmbar. Pode dar descanso pra ele também?", wait: "Vai até onde acabam os trilhos, e depois mais um pouco.", thanks: "Você trouxe as plaquinhas? As quatorze… Vou pôr uma em cada cruz. Agora sim, eles subiram." },
    ],
  },
  rosa: {
    hello: "A fazenda é minha. Era. Ainda é.",
    quest: { id: "joao-palha", title: "Quem ficou pra trás", monster: "joao-palha", n: 1, nv: 18, xp: 3225, gold: 1700, item: ["shoulders-milicia-*", 1], ask: "A milícia pediu o celeiro emprestado por uma semana. Na terceira noite trancaram a porta por dentro e atiraram na gente. Meu irmão João não quis largar a colheita. Arranquei as tábuas hoje e ouvi ele cantando lá dentro. Só que não era música. Você entra e vê o que sobrou dele?", wait: "Ele fica perto da eira, no meio. Cuidado com a foice, é a dele mesmo.", thanks: "Ele vestiu o espantalho… Ele fazia isso pra eu rir. Obrigada por não deixar ele lá assim." },
    depois: [
      { id: "barriguda", title: "Três anos de grão", monster: "barriguda", n: 1, nv: 19, xp: 4220, gold: 2000, item: ["legs-milicia-*", 1], ask: "O centeio veio preto por causa da chuva. A gente sabia que não prestava e deixou na tulha, pra queimar depois. Alguma coisa comeu tudo e não morreu: cresceu. Se ela sair pelo buraco do porão, acaba com o pasto e com o Posto. Desce lá?", wait: "O corredor do porão entupiu de grão. Os ratos abriram caminho pela adega.", thanks: "Vou tocar fogo no resto. Era pra ter feito isso no primeiro dia." },
      { id: "rangel", title: "A última ordem", monster: "rangel", n: 1, nv: 20, xp: 5250, gold: 2700, item: ["chest-milicia-*", 1], ask: "O Sargento Rangel comeu na minha mesa. Homem direito. Ele não trancou a porta de ruim: ele acha que está cercado. A Capitã Helena mandou pregar a porta por fora e nunca contou a ninguém. Alguém tem que dizer pra ele que acabou. Do jeito que der.", wait: "Fica embaixo de tudo, atrás da parede de pedra do império.", thanks: "A capitã veio aqui hoje. Tirou o elmo e ficou parada na porta, sem entrar. Depois pediu treze cruzes ao Nuno. Já é alguma coisa." },
    ],
  },
  matilde: { hello: "Poção, atadura e conselho. O conselho é de graça: volte antes de precisar.", sells: ["pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m", "pocao-vida-p", "pocao-mana-p"], buys: true },
  bento: { hello: "Agora tem telhado, e o braço é o mesmo. Conserto, reforço e arma nova, tudo aqui.", service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true },
  jonas: { hello: "Tresvias, Canteiros, Baixada: é só escolher o lado. Onde você nunca pisou eu não levo, que é má sorte.", viagem: [{ to: "estrada", nome: "Légua Sete", cost: 45, chega: LEGUA_V, visto: "legua7" }, { to: "vale", nome: "Tresvias", cost: 60 }, { to: "morro", nome: "Pouso dos Canteiros", cost: 150, visto: "morro" }, { to: "baixada", nome: "Porteira da Baixada", cost: 170, visto: "baixada" }] },
  // ---- Meia Encosta: vilarejo do Morro
  hilario: {
    hello: "Estalagem na encosta. Se a parede tremer é o turno da noite, não é o fim do mundo.",
    fim: "Ninguém sumiu esta semana, nem colher. Estou desconfiado de tanta paz.",
    quest: { id: "arrombador-hilario", title: "Hóspede que não paga", monster: "arrombador", n: 16, nv: 23, xp: 10465, gold: 2700, item: ["pocao-vida-r", 30], ask: "Quatro hóspedes, bem vestidos, pagaram a primeira noite e levaram a fechadura da porta. São da turma que treina abrindo cofre no Esconderijo de Cima, a nordeste, antes do casario. Dezesseis pés de cabra a menos e eu durmo sem cadeira na maçaneta.", wait: "Hoje levaram a dobradiça. A porta ficou, em pé, por costume.", thanks: "Achou minha fechadura! E mais onze que não são minhas. Vou pôr todas." },
  },
  nazare: {
    hello: "Poção, atadura e agulha de três tamanhos: gente, mula e ogro.",
    fim: "Desci na fenda com a lanterna e colhi o musgo. Sozinha! Não conte pra ninguém.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "corvo-nazare", title: "Olho de corvo", monster: "corvo", n: 22, nv: 22, xp: 8305, gold: 2100, item: ["pocao-mana-m", 25], ask: "Corvo grande, da Baixada, fez casa no Penedo, a leste, subindo. Bicam o olho do que está vivo, e já tenho três ogros com remendo. Remendo de ogro leva um lençol. Vinte e dois, antes que me acabe a roupa de cama.", wait: "Mais um lençol. Este era de linho.", thanks: "Os três já foram olhar o Penedo vazio. Com um olho só, mas foram." },
    depois: [{ id: "cabra-nazare", title: "O que sobe da fenda", monster: "cabra-cega", n: 20, nv: 26, xp: 22685, gold: 3600, item: ["essencia-medio", 8], ask: "Lá no alto, no noroeste, a pedra rachou, e do escuro sobem umas cabras sem olho. No fundo da fenda dá um musgo que fecha qualquer corte. Só que elas escutam a gente respirar. Vinte.", wait: "Penduraram sino pra avisar quando elas vêm. Elas vêm por causa do sino. Ninguém teve coragem de tirar.", thanks: "O sino está quieto. O musgo é meu. Olhe este corte aqui: ontem dava pra ver o osso." }],
  },
  gumercindo: {
    hello: "Eu falo ogro. São onze palavras, e seis são pedra. O resto é o tom.",
    fim: "Perguntei o que eles vão fazer quando a estrada acabar. Riram. Depois ficaram quietos.",
    quest: { id: "filhote-gumercindo", title: "Brincadeira de trenó", monster: "ogro-filhote", n: 24, nv: 19, xp: 3920, gold: 1700, item: ["pocao-vida-r", 25], ask: "Os filhotes do Pátio dos Trenós, lá embaixo, perto da casa do Intendente, descobriram que carroça também desce ladeira. Com gente dentro. Pai de ogro não ralha: espera cair. Derrube vinte e quatro. Eles se levantam, acredite, e aprendem.", wait: "Ontem foi a carroça do padre. Ele gostou, mas não fica bem.", thanks: "Um deles veio aqui e devolveu uma roda. Disse “gru”. Quer dizer desculpa, neste caso." },
    depois: [{ id: "salao-gumercindo", title: "O lugar vazio", monster: "ogro", n: 26, nv: 19, xp: 3920, gold: 3100, item: ["pedra-refino-medio", 10], ask: "No Salão de Pedra, perto da pedreira de cima, tem quarenta lugares e um vazio, que é do Capataz. Brigam toda noite: uns querem quebrar a cadeira, outros querem levar comida pra ele. Está sobrando murro pra vila. Acalme vinte e seis, do único jeito que ogro acalma.", wait: "Ontem a briga desceu até aqui. O poço ficou torto.", thanks: "Resolveram. A cadeira fica, e vazia. “Gruu”, disseram. Pedra boa." }],
  },
  serafina: {
    hello: "Pro Pouso eu desço. Segure o chapéu e não olhe pra direita.",
    fim: "Passei pela Grade hoje e nem latido. A mula até cantou. Mula não canta, mas eu ouvi.",
    quest: { id: "mastim-serafina", title: "Cão sem corrente", monster: "mastim-cela", n: 18, nv: 24, xp: 13680, gold: 2500, item: ["essencia-medio", 6], ask: "Tem uma turma criando mastim em jaula de cela, na Grade, a noroeste, antes da pedreira. Abriram as jaulas de propósito, pra ninguém passar. Dezoito, e a estrada de cima é minha outra vez.", wait: "Hoje correram atrás de mim até a ponte. Não tem ponte: eu é que inventei uma.", thanks: "Livre! Subo amanhã com sal e desço com pedra. Você viaja de graça na descida que eu quiser." },
    viagem: [{ to: "morro", nome: "Pouso dos Canteiros", cost: 60, chega: CANTEIROS_V }],
  },
  // ---- Pouso dos Canteiros (Morro dos Ogros, 16 a 26)
  abilio: {
    hello: "Meu avô comprava pedra aqui. Dizia que não havia outra igual, e não há.",
    quest: { id: "rochas", title: "Pedra que anda", monster: "rocha-rolante", n: 15, nv: 20, xp: 4340, gold: 1200, item: ["pedra-refino-medio", 5], ask: "Pedra eu conheço desde menino, e nunca vi pedra descer morro sozinha pra cima de gente. Ali na Encosta Solta, a oeste, elas vêm aos pares. Quebre quinze, por favor. Não fique na frente: elas só sabem ir reto.", wait: "Ouviu? Lá vem outra.", thanks: "Por dentro é pedra comum. Eu olhei. Não sei se isso me acalma ou me piora." },
    depois: [
      { id: "capataz", title: "O último grilhão", monster: "capataz", n: 1, nv: 26, xp: 25025, gold: 5200, item: ["chest-caminhante-*", 1], ask: "Você viu o monte de grilhões no meio do morro? Contei: trinta e nove pares. Eram quarenta ogros. Falta o dele. O império deu um chicote pra um deles bater nos outros, e é esse que ainda usa o ferro no pé. Enquanto o Capataz mandar, eles não param, e a estrada deles vai engolir o Pouso. Suba até o fim da calçada e acabe com isso.", wait: "Ele fica no alto, depois do arco sem a pedra do meio. Quando chamar a turma, cuide da turma primeiro.", thanks: "Calou o tambor. Escute só… Não. Começou de novo, mais devagar. Eles não sabem que podem parar. Mas agora ninguém apanha. Isto aqui é seu." },
    ],
  },
  quiteria: {
    hello: "Sopa de osso, pão de ontem e queijo nenhum. Pergunte ao texugo cadê o queijo.",
    quest: { id: "texugos", title: "Ladrão de despensa", monster: "texugo", n: 16, nv: 17, xp: 2080, gold: 850, item: ["pocao-vida-m", 20], ask: "Toda noite some uma caixa. Cavaram por baixo do muro! A toca fica a leste, logo ali, e tem nome de queijo escrito em cada buraco. Dezesseis texugos a menos e esse Pouso volta a jantar. Se um sumir na terra, não fique parado.", wait: "Hoje foi o toucinho. O toucinho!", thanks: "Dormi a noite inteira e a despensa também. Leve isto, e volte na hora da sopa." },
  },
  zulmira: {
    hello: "Trouxe o resgate inteiro, em prata. Faz três anos que ninguém desce pra buscar.",
    fim: "Meu pai dormiu em casa ontem. Trancou a porta, destrancou, e deixou aberta.",
    quest: { id: "trinco", title: "Chaveiro por encomenda", monster: "trinco", n: 1, nv: 23, xp: 11960, gold: 3900, item: ["feet-carcereiro-*", 1], ask: "Meu pai é Anselmo, o chaveiro de Tresvias. A quadrilha levou ele pra abrir uma porta, e disseram que devolviam quando abrisse. Eu também sei de fechadura: nenhuma leva três anos. O cofre velho aqui da casa não tem fundo, e embaixo tem escada. O porteiro anda com uma porta de cela no braço. Tira ele da frente?", wait: "Trinco fica na sala da chamada, na frente da grade. Quando ele ergue a porta, não fique na reta.", thanks: "Esse molho é dele? Trinta e nove chaves enferrujadas e um dente de cachorro. A que falta é a que eles querem." },
    depois: [
      { id: "cunha", title: "Dinheiro que risca", monster: "cunha", n: 1, nv: 24, xp: 15300, gold: 4500, item: ["shoulders-carcereiro-*", 1], ask: "Passe a unha nesta moeda. Riscou? É chumbo. Metade do troco de Tresvias é assim, e sai daí de baixo. O padeiro já não aceita mais a minha. Tem um homem com uma concha de metal quente fazendo isso o dia inteiro. Apaga aquele fogo.", wait: "Fica na segunda descida, atrás das celas. O que ele derrama continua queimando no chão.", thanks: "Um carimbo com brasão do império… Isso era do Intendente. Então ele não levou tudo quando fugiu." },
      { id: "brites", title: "A porta quarenta", monster: "brites", n: 1, nv: 25, xp: 19940, gold: 6000, item: ["head-carcereiro-*", 1], ask: "Achei a conta do meu resgate no lixo deles. Está assinada Brites, e a letra é a mesma da folha de pagamento de Varro. É ela quem manda, sempre foi. Meu pai está no quarto ao lado do dela. Acabe com isso, e depois olhe a porta que ele não conseguiu abrir. Eu quero saber que porta é essa.", wait: "Ela luta com espada fina e não erra conta. Se prender você, saia da frente antes da cobrança.", thanks: "Estava aberta? Desde o primeiro dia… Três anos fingindo que não sabia o ofício. Ele me disse agora: “Fechadura fácil, filha. Difícil era ela continuar precisando de mim.”" },
    ],
  },
  zeca: {
    hello: "Bode bom conhece o dono. Os meus conheciam.",
    quest: { id: "bodes", title: "O sal da subida", monster: "bode", n: 18, nv: 17, xp: 2135, gold: 800, item: ["pocao-mana-m", 15], ask: "Botei um cocho de sal na Subida das Cabras pra chamar umas perdidas. Vieram os de cima, os bravos, e não saem mais. Derrubaram a cerca e a mim. Dezoito, e eu recolho o cocho. A cabeçada é em linha: pule de lado.", wait: "Eles ainda estão lambendo o meu sal.", thanks: "Vou buscar o cocho antes que venha coisa pior. Obrigado, viu?" },
    depois: [
      { id: "baio", title: "Casco debaixo da terra", monster: "baio", n: 1, nv: 27, xp: 31725, gold: 6400, item: ["feet-forasteiro-*", 1], ask: "Deite o ouvido aqui, perto do Fortim. Ouviu? Isso é casco. Cavalo, a galope, debaixo da terra. Corre quarenta passos, para, volta. Cria criada no escuro, essa conta eu sei fazer: é cego e está sozinho. Cavalo sozinho endoida. Se der pra trazer, traga. Se não der, não deixe ele correr mais contra a parede.", wait: "Ele não vê você. Ele escuta. Saia de onde fez barulho.", thanks: "Foi rápido? Então está bem. Vou botar sal pra ele lá em cima, onde o vento bate de frente. Quarenta passos… Cavalo nasceu pra não contar." },
    ],
  },
  iva: {
    hello: "Cabo Iva, milícia de Tresvias. Eram seis comigo. Agora sou eu e a torre.",
    quest: { id: "ogros", title: "Braço a menos", monster: "ogro", n: 24, nv: 20, xp: 4960, gold: 1700, item: ["legs-caminhante-*", 1], ask: "Eles não descem pra brigar. Descem pra medir. Semana passada fincaram estaca a cem passos daqui, e a linha passa no meio do Pouso. Vinte e quatro ogros, onde achar. Comece pela Estrada Nova. Bata depois da porretada, nunca antes.", wait: "Fincaram outra estaca. Mais perto.", thanks: "Recolheram a linha. Por ora. Isto era de um dos cinco. Ele ia querer que servisse." },
    depois: [
      { id: "atiradores", title: "Pedra do céu", monster: "ogro-atirador", n: 18, nv: 21, xp: 6040, gold: 1900, item: ["essencia-medio", 4], ask: "O Posto das Fundas, a leste. De lá eles acertam quem anda na volta da cozinha, e foi de lá que veio a pedra que levou o Sargento Mauro. Dezoito. De longe você perde: chegue perto, que de perto eles não sabem o que fazer.", wait: "Se a sombra no chão crescer, saia dela.", thanks: "Subi a torre hoje de manhã e ninguém atirou em mim. Que coisa boa é uma manhã." },
      { id: "boldo", title: "Fumaça no Fortim", monster: "boldo", n: 1, nv: 26, xp: 25025, gold: 6000, item: ["shoulders-forasteiro-*", 1], ask: "Da torre eu vejo o Fortim. Está fechado por fora desde antes da minha avó, com pedra de ogro. E toda manhã sai fumaça de chaminé. Fumaça de pão. No fim do inverno a torre do sul caiu e abriu um vão. Entrei duas braças e me receberam a flechada, gritando que o cerco não ia passar. Que cerco? Tem um homem enorme guardando o portão, de costas pra quem entra. Sem ele, dá pra descer.", wait: "Entre pela torre caída, do lado sul. O portão, ninguém abre.", thanks: "Ele estava escorando a porta? Pra ninguém entrar? Mas faz trezentos anos que ninguém tenta entrar." },
      { id: "sarnai", title: "Um nome em cada fita", monster: "sarnai", n: 1, nv: 27, xp: 31725, gold: 6800, item: ["legs-forasteiro-*", 1], ask: "Perguntei ao Mestre Abílio. Ele diz que o avô falava de uns cavaleiros que o império pagava pra vigiar os ogros. Com família e tudo. Os forasteiros. Se tem família lá dentro, tem alguém que sabe quantos são. Embaixo, no meio dos teares. Ela não vai deixar você sair com a conta, mas eu preciso da conta.", wait: "Quando o fio esticar no chão, não pise.", thanks: "Trezentas e doze fitas. Dezenove desenhos que ainda têm quem use. São dezenove famílias, com criança de colo. Me dê um instante." },
      { id: "arslan", title: "Dois palmos de terra", monster: "arslan", n: 1, nv: 28, xp: 40110, gold: 8600, item: ["chest-forasteiro-*", 1], ask: "O comandante deles é o décimo segundo. Fica embaixo de tudo, com um túnel que não leva a lugar nenhum. É o que eles pensam. Você viu a planta: o décimo chegou do outro lado e tapou de novo. Trezentos anos presos, e os últimos sessenta por vontade de quem mandava. Ele não vai abrir. Abra você.", wait: "Vá descansado. Cada um deles só luta uma vez por dia, mas luta pelo dia inteiro.", thanks: "Saíram ontem de noite. Dezenove famílias, com uma cabra branca e um tear nas costas. A menorzinha parou no meio do capim e perguntou onde ficava o muro. Falei que não tinha. Ela sentou no chão e segurou na grama com as duas mãos. A Quitéria está fazendo sopa pra todos." },
    ],
  },
  ciro: { hello: "Aqui ponta de talhadeira dura um dia. Lâmina dura dois. Passe pra cá.", service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true },
  luzia: { hello: "Poeira de pedra no peito, eu curo com chá. Porretada, com sorte.", sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true },
  rufino: { hello: "Desço com bloco e subo com farinha. Se couber em cima da carga, eu levo até o Posto.", viagem: [{ to: "morro", nome: "Meia Encosta", cost: 60, chega: ENCOSTA_V, visto: "encosta" }, { to: "estrada", nome: "Posto da Estrada", cost: 90 }] },
  // ---- Vigília: vilarejo da Baixada
  eulalia: {
    hello: "Cama, sopa e uma vela na janela. A vela não é enfeite: enquanto está acesa, sei quem dorme.",
    fim: "Esta noite nem um uivo do lado da mata. Dormi tanto que queimei a sopa.",
    quest: { id: "lobos-eulalia", title: "O que passou da divisa", monster: "lobo-negro", n: 20, nv: 26, xp: 22685, gold: 4600, item: ["pocao-vida-r", 28], ask: "Subindo daqui pro norte acaba a Baixada e começa o Breu. Tinha uma cerca marcando, e os lobos de lá eram de respeitar cerca. Um dia pararam de respeitar, e correram pra cá como quem foge. Do quê, eu não pergunto. Vinte.", wait: "Ontem um deitou na minha soleira. Não rosnou. Queria entrar.", thanks: "Consertei a cerca. É pra eles, sim. Mas a parte de cima eu fiz virada pro outro lado." },
  },
  teofilo: {
    hello: "Poção, sabão e conselho. O conselho é ferver a água.",
    fim: "O caderno do boticário acabou na página do dia doze. Comecei a treze.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "tracas-teofilo", title: "Pano de atadura", monster: "traca-mortalha", n: 36, nv: 22, xp: 9020, gold: 3300, item: ["pocao-mana-m", 28], ask: "Preciso de linho limpo, e a Casa da Mortalha tem: passando o moinho, a sudoeste. Costuraram noventa e sete lençóis lá dentro e sobrou uma peça inteira no tear. Só que as traças estão comendo sessenta anos de pano, e cresceram com isso. Trinta e seis.", wait: "Rasguei minha segunda camisa pra enfaixar um dedo. Tenho três.", thanks: "Linho bom! Dá oitenta ataduras. Tomara que sobre." },
    depois: [{ id: "ossario-teofilo", title: "Sem sobrenome", monster: "finado", n: 24, nv: 25, xp: 18625, gold: 5200, item: ["essencia-medio", 8], ask: "Do lado de lá do cemitério, a noroeste, tem o ossário. Quem chegou lá chegou sem nome, porque o Anísio só enterrava quem estava no livro. Levantam toda noite pra reclamar, e têm razão. Vinte e quatro, e acabe com habilidade, senão eles voltam a reclamar.", wait: "Pedi os nomes pra Dona Amália. Ela sabe seis.", thanks: "Quieto. Amanhã subo com tinta e escrevo pelo menos os seis." }],
  },
  cremilda: {
    hello: "Uma vela por nome do livro. Tenho cera pra vinte e duas. Faltam cento e noventa.",
    fim: "Hoje acendi trinta. Olhe a fila! Dá pra ler sem lampião.",
    quest: { id: "coro-cremilda", title: "Quem canta por eles", monster: "coralista", n: 12, nv: 25, xp: 16375, gold: 4500, item: ["pocao-vida-r", 28], ask: "Quando o vento vira eu escuto o coro ensaiando, a oeste, antes da igreja. É a missa dos mortos, sempre a mesma parte, e a cada volta uma vela minha apaga. Não é vento. Cale doze vozes. Os da vela que estão com eles vão tentar impedir.", wait: "Apagou a do padeiro. Acendi de novo e pedi desculpa.", thanks: "Ficaram as vinte e duas até de manhã. Pela primeira vez a vela acabou, em vez de apagar." },
    depois: [{ id: "estatuas-cremilda", title: "Anjo encomendado", monster: "jacente", n: 20, nv: 27, xp: 28690, gold: 6400, item: ["pedra-refino-medio", 10], ask: "No alto, depois do cemitério, o lapidário fazia anjo por encomenda. Metade de quem encomendou não viveu pra buscar, e os anjos ficaram esperando dono. Cansaram: andam quando ninguém olha. Um eu reconheci, tem o rosto da minha avó. Vinte. Esse, se puder, deixe por último.", wait: "Ontem tinha um na beira do caminho. Não estava lá à tarde.", thanks: "Não precisou, então? Ela parou sozinha, virada pra cá. Vou levar uma vela." }],
  },
  percival: {
    hello: "Cera, barril de água e recado: é o que eu carrego. Passageiro eu sento em cima da cera.",
    fim: "Estrada lisinha, sem um buraco. A mula até estranhou.",
    quest: { id: "texugos-percival", title: "Buraco na estrada", monster: "texugo", n: 20, nv: 23, xp: 10810, gold: 3500, item: ["essencia-medio", 6], ask: "Ao sul, passando o moinho, tem um barranco de terra fofa. Os texugos descobriram, e o túnel deles já passa embaixo da estrada. A roda afunda, a mula empaca, a cera derrete no sol. Vinte. Se a terra mexer do seu lado, saia de cima.", wait: "Hoje a carroça afundou até o eixo. Achei uma lápide lá dentro. Devolvi.", thanks: "Tapei os buracos com a própria terra que eles tiraram. Sobrou terra. Não me pergunte como." },
    viagem: [{ to: "baixada", nome: "Porteira da Baixada", cost: 75, chega: PORTEIRA_V }],
  },
  // ---- Porteira da Baixada (Baixada dos Corvos, 20 a 28)
  amalia: {
    hello: "Eu nasci ali embaixo. Saí no colo, com seis anos. Voltei de bengala.",
    quest: { id: "convidados", title: "Os convidados", monster: "aldeao-corrompido", n: 26, nv: 24, xp: 14520, gold: 3400, item: ["feet-caminhante-*", 1], ask: "Tresvias inteira veio daqui, sabia? Só que ninguém conta. Contam que a gente mudou. A gente fugiu, e deixou os nossos sem reza e sem nome. Eles ainda estão sentados na festa. Eu conheço todos: um me deu bala. Faça eles levantarem da mesa, por favor. Vinte e seis. Eu risco os nomes daqui.", wait: "São lentos. Não tenha pena de perto, tenha de longe.", thanks: "Seu Horácio. Dona Beth. O padrinho… Eu lembrava do rosto e não lembrava do nome. Agora está escrito." },
    depois: [
      { id: "coveiros", title: "Cova rasa", monster: "coveiro-corrompido", n: 22, nv: 26, xp: 23140, gold: 4900, item: ["hands-carcereiro-*", 1], ask: "Trouxemos noventa e sete cruzes. Fincamos doze. De manhã estavam arrancadas, empilhadas na porteira, limpas. É a turma do Anísio: ele não aceita cruz que não seja dele. Enquanto tiver quem cave, ninguém ali descansa. Vinte e dois, no cemitério e na vala.", wait: "A pá pega em roda. Espere passar e entre.", thanks: "Fincamos todas hoje. Nenhuma voltou. Fiquei lá até escurecer, só pra ver." },
      { id: "coveiro-mor", title: "Cento e quinze", monster: "coveiro-mor", n: 1, nv: 28, xp: 40110, gold: 7800, item: ["chest-carcereiro-*", 1], ask: "Anísio não era ruim. Contou a gente no livro da igreja e abriu uma cova pra cada um, pra ninguém ficar sem. Encheu noventa e sete. Os outros foram embora, e ele levou como desaforo. Faltam cento e quinze, e um deles sou eu. Eu vi o meu nome lá, na tábua: “Amália, 6 anos”. E vi o seu do lado, com a terra molhada. Suba até a última e feche esse livro.", wait: "Fica no fim da rua velha, no alto, entre duas árvores secas.", thanks: "Me dê aqui o livro. Vou ler até o fim, em voz alta, os duzentos e doze. Os que estão vivos também. Depois eu fecho. Você ouviu? O sino. Não tem sino. Mas você ouviu." },
    ],
  },
  tiao: {
    hello: "Meu avô criava corvo. O melhor da baixada. Eu crio galinha.",
    quest: { id: "corvos", title: "Os netos dos trezentos", monster: "corvo", n: 34, nv: 21, xp: 7035, gold: 2900, item: ["essencia-medio", 5], ask: "Corvo de mina sabia calar quando o ar ficava ruim. Meu avô ensinava no assobio. No dia que soltou os trezentos, chorou o dia todo, achando que fazia um bem. Eles viraram isso: grandes, em bando, e sabem o que é olho de gente. Trinta e quatro a menos. Eu assobiei, e nenhum calou.", wait: "Quando o mundo escurecer, não ande. Bata onde você ouviu.", thanks: "Achei uma anilha na pata de um. Tinha o carimbo do meu avô. Sessenta anos, passada de um pro outro. Não sei o que eu faço com ela." },
  },
  justino: {
    hello: "Terra preta até o joelho. Sessenta anos parada. Dá uma dor.",
    quest: { id: "espantalhos", title: "Roupa de domingo", monster: "espantalho", n: 18, nv: 25, xp: 17250, gold: 2800, item: ["pocao-vida-r", 25], ask: "Eu quero plantar aqui. Vim com a semente no bolso. Só que os espantalhos descem do pau quando a gente chega. Um deles veste o paletó que o meu bisavô usou no casamento, eu tenho o retrato. Dezoito. E se der, não rasgue o paletó.", wait: "Ele só acorda se você chegar perto. Escolha a hora.", thanks: "Trouxe? Olha a costura. Minha bisavó que fez. Vou plantar o primeiro sulco amanhã, com ele vestido." },
    depois: [
      { id: "aboboras", title: "Safra de sessenta anos", monster: "abobora", n: 22, nv: 22, xp: 8305, gold: 3200, item: ["pedra-refino-medio", 6], ask: "Agora o aboboral. Ninguém planta aquilo há sessenta anos e todo ano dá. Cada uma do tamanho de um porco. Abri uma pra ver a semente e ela abriu os olhos. Vinte e duas, e de longe: quando morrem, estouram.", wait: "Dois passos pra trás. Sempre dois passos pra trás.", thanks: "Fui ver o que tinha embaixo da terra lá. Tampei de novo. Ali eu não planto, não. Ali eu cerco." },
    ],
  },
  raimundo: {
    hello: "Soldado Raimundo, milícia. A Capitã mandou gente desta vez, e disse pra que era.",
    quest: { id: "caes-baixada", title: "Três dias", monster: "cao-morto", n: 24, nv: 26, xp: 23595, gold: 3000, item: ["legs-carcereiro-*", 1], ask: "Tem um curral aí embaixo com seis casinhas de cachorro. A corrente está arrebentada nas seis. Os donos foram embora e disseram que voltavam em três dias. Dona Amália fala nisso toda noite. Eles ainda guardam a rua, só não lembram de quem. Vinte e quatro. Eu tentei. Um deles abanou o rabo antes de morder.", wait: "Vêm aos pares. Encoste numa parede.", thanks: "Achei a plaquinha do que abanou o rabo. “Fiel”. Vou levar pra Dona Amália. Acho que era o dela." },
  },
  damiao: {
    hello: "Fui embora daqui no colo, com oito anos. Meu pai era o sineiro. Fala baixo, que eu estou ouvindo.",
    fim: "Toquei três vezes, como estava combinado. Ontem à noite ninguém bateu no bronze.",
    quest: { id: "elias", title: "Três toques", monster: "elias", n: 1, nv: 20, xp: 5250, gold: 3000, item: ["hands-caminhante-*", 1], ask: "O Vigário Honório desceu com os Irmãos da Vela pra rezar até a febre passar, e trancou por dentro. O combinado era com o meu pai: três toques quando acabasse. Meu pai fugiu com a gente na mesma noite, e não tocou. Eu soube disso ontem, na carta que ele deixou. Levantei o sino e lá embaixo tem luz acesa. O primeiro deles, o que acende as velas, veio até a grade e me perguntou se era a hora. Eu não soube responder. Desça lá?", wait: "Fica na sala das velas, no fim da travessa. Não deixe ele apagar a luz com você dentro.", thanks: "Ele perguntou o seu nome? É pra pôr no pé da vela. Tomara que tenha dito errado." },
    depois: [
      { id: "celestino", title: "A mesma página", monster: "celestino", n: 1, nv: 21, xp: 7035, gold: 3500, item: ["shoulders-caminhante-*", 1], ask: "De noite, quando o vento para, sobe música por essa escada. Órgão e voz de homem. Eu fiquei aqui até decorar: é sempre a mesma página, e eles param sempre no mesmo lugar, como quem espera alguma coisa responder. É o Dom Celestino. Ele ensinou o meu pai a tocar. Alguém tem que virar a folha.", wait: "Fica embaixo de tudo, na frente do órgão. Quando ele levantar a mão e ficar quieto, corra.", thanks: "Parou hoje de tarde. Eu não sabia que dava pra sentir falta de um barulho desses." },
      { id: "honorio", title: "Ainda não tocou", monster: "honorio", n: 1, nv: 22, xp: 9020, gold: 4600, item: ["head-caminhante-*", 1], ask: "Só falta ele. Deve estar no pé do altar, de costas pra porta, contando. Ele não vai acreditar em você. Se eu tocar agora, com ele lá embaixo, eles sobem todos, e a vila já tem gente demais andando. Primeiro você. Depois eu toco. Pode ser assim?", wait: "Passe pelos lados do órgão. E não ouça o que ele fala por último, que aquilo não é pra você.", thanks: "Então agora é comigo. Chegue pra lá, que o bronze é grande… Um. Dois. Três. Pronto, pai." },
    ],
  },
  olavo: { hello: "Aqui a lâmina volta com terra de cova. Limpe antes de guardar.", service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true },
  alzira: { hello: "Água, só da que eu trouxe. Do poço, nem pra lavar a mão.", sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true },
  lauro: { hello: "Grifo não pousa aqui. Diz que é o cheiro. Então é comigo mesmo.", viagem: [{ to: "baixada", nome: "Vigília", cost: 75, chega: VIGILIA_V, visto: "vigilia" }, { to: "estrada", nome: "Posto da Estrada", cost: 110 }, { to: "vale", nome: "Tresvias", cost: 170 }, { to: "breu", nome: "Pouso da Lanterna", cost: 140, visto: "breu" }] },
  bia: { hello: "Eu assinei o livro com a minha letra! Aí de noite levaram a folha." },
  // ---- Pouso da Lanterna (Mata do Breu, 25 a 33)
  otilia: {
    hello: "Eu tinha nove anos. Meu pai tocava a corneta e eu contava os que voltavam. Naquela noite contei um.",
    fim: "Hoje escureceu e não chamou ninguém. Dormi a noite inteira. Faz sessenta anos que eu não fazia isso.",
    quest: { id: "lobos-breu", title: "Eles respondem", monster: "lobo-negro", n: 28, nv: 27, xp: 30715, gold: 5200, item: ["feet-vigia-*", 1], ask: "Escute de noite. Primeiro vem um uivo comprido, depois outro, depois um curto. É o toque de chamar gente pra casa. Só que quem responde são os lobos, e onde os lobos vão ninguém volta. Vinte e oito a menos, e talvez dê pra ouvir direito quem está chamando.", wait: "Andam em bando e procuram as suas costas. Encoste em pedra.", thanks: "Fiquei acordada. Com menos lobo dá pra ouvir melhor. É ele, sim. Eu conheço o fôlego." },
    depois: [
      { id: "quarenta", title: "Quarenta", monster: "lenhador-perdido", n: 26, nv: 29, xp: 47125, gold: 7200, item: ["legs-vigia-*", 1], ask: "Eram quarenta na turma. Um saiu: o que veio avisar. Os outros foram marcando a casca com o machado pra achar a volta, e todos marcaram, e agora toda árvore tem marca. Continuam andando lá dentro e cortam o que se mexe. Não são mais eles, eu sei. Mas eu quero poder escrever a data na tábua. Vinte e seis, dos que ainda aparecem.", wait: "Quando ele levanta o machado, conte até um e saia.", thanks: "Pus a data. Ficou torto, a mão tremeu. Faltava só um nome nessa tábua, que eu nunca escrevi, porque ele não era da turma." },
      { id: "uivo", title: "Dois longos e um curto", monster: "uivo", n: 1, nv: 33, xp: 85140, gold: 11800, item: ["chest-vigia-*", 1], ask: "Meu pai se chamava Simão. Quando a corneta não bastou, ele entrou pra buscar um por um, chamando com a boca. Voltou com um machado. Deixou no pé da torre e entrou de novo. Trinta e nove vezes. Na última já não veio andando em dois pés. Ele ainda está no turno, entende? Ninguém disse que acabou. Suba até a torre e diga.", wait: "Quando ele juntar o ar pra uivar, corra pra longe ou faça ele engolir o uivo.", thanks: "Trouxe a corneta? Me dê. Dois longos… e um curto. Pronto, pai. Voltaram todos. Pode vir." },
    ],
  },
  irineu: {
    hello: "Acendo um por noite, sempre o próximo. Na conta que eu fiz, chego na torre no ano que vem.",
    quest: { id: "morcegos-breu", title: "Quem apaga", monster: "morcego-tronco", n: 36, nv: 27, xp: 31725, gold: 4800, item: ["essencia-medio", 8], ask: "Eu acendo, viro as costas, e apaga. Pus vidro grosso, tampa, arame. Ontem fiquei olhando: é morcego. Pousa em cima, abre as asas em volta e abafa, com calma, até a chama morrer. Não é fome, bicho nenhum come lampião. É que eles moravam no escuro primeiro. Trinta e seis. O resto eu espanto com vara.", wait: "No pinhal sangrado e no tronco oco. Vêm de três e de quatro.", thanks: "Nove acesos! Dormi olhando. Agora só falta saber quem apagou os outros, naquela noite, tudo de uma vez." },
    fim: "Quarenta acesos, e ela mesma acendeu o último. A mão tremeu. Eu segurei o vidro.",
    depois: [
      { id: "leocadia", title: "Tudo de uma vez", monster: "leocadia", n: 1, nv: 35, xp: 125910, gold: 13400, item: ["cinzel-medio", 2], ask: "O Nestor veio aqui pedir pavio. Contou que lá embaixo, na garganta, tem uma parede com quarenta lampiões. Limpos. Eu contei os que faltam na estrada: quarenta. Meu avô era do corte, sabe, e a gente cresceu ouvindo que foi o vento. Vento não guarda. Tem uma mulher lá, a Mestra Leocádia, que era a caçadora-mor. Eu não quero vingança, já passou de hora. Quero que alguém pergunte por que ela apagou, e escute até o fim. Se ela não deixar perguntar, faça ela parar primeiro.", wait: "Ela apaga a luz e atira no escuro. Quando escurecer, não fique na linha em que ela viu você.", thanks: "Apagou pra salvar. As aranhas vinham pela luz, e ela não teve tempo de explicar. E ninguém achou a volta no escuro. Sessenta anos limpando vidro, com medo de acordar alguém que perguntasse… Diga a ela que o neto de um dos quarenta perguntou, e que entendeu. E que eu preciso de ajuda pra acender." },
    ],
  },
  celina: {
    hello: "Venho catar aqui desde menina, sempre na beira. No fundo quem cata é outro.",
    quest: { id: "cogumelos", title: "Os que andam", monster: "cogumelo", n: 26, nv: 26, xp: 24115, gold: 4700, item: ["pocao-vida-r", 30], ask: "Cogumelo nasce em cima do que apodrece, não tem mistério. Aí tem uma roda, lá no meio, de doze, todos do mesmo tamanho. Eu cavei embaixo de um. Era um cabo de machado, e segurando o cabo… bom. Tapei de volta. De uns tempos pra cá eles levantam e saem andando, como quem lembra o caminho. Vinte e seis. Com respeito.", wait: "Não respire dentro da nuvem. Parece bobagem, e todo mundo respira.", thanks: "Plantei os miúdos na beira da estrada, os que têm luz. Quem se perder segue. É o mínimo." },
    depois: [
      { id: "viuvas", title: "Fio de sutura", monster: "viuva-cinza", n: 24, nv: 31, xp: 55335, gold: 6600, item: ["hands-vigia-*", 1], ask: "A Guiomar costura gente com fio de viúva: não rasga, não inflama. Eu catava das teias velhas, na beira. Este ano a beira chegou até aqui. Elas penduram o pano entre os troncos como quem arma um varal, e cada dia tem um tronco a mais. Vinte e quatro, e traga o fio.", wait: "O veneno demora a passar. Beba antes de precisar.", thanks: "Quarenta metros! Dá pra costurar um regimento. Tomara que não precise." },
    ],
  },
  nestor: {
    hello: "Soldado Nestor. Éramos dois. Eu fico deste lado da luz, por enquanto.",
    quest: { id: "aranhas", title: "Eu estava na frente", monster: "aranha-gigante", n: 26, nv: 28, xp: 37940, gold: 5400, item: ["shoulders-vigia-*", 1], ask: "O Valente vinha atrás de mim com o lampião. Eu ouvia o passo dele. Aí ouvi só o meu. Quando olhei tinha um fio branco subindo e a luz indo embora no alto, devagar, sem balançar. Lá na garganta do leste tem um casulo com um lampião aceso dentro. Eu vi de longe. Mate vinte e seis dessas coisas. Eu quero chegar perto daquilo.", wait: "O fio prende de longe. Se prender, não puxe: corte.", thanks: "Cheguei. Era o lampião dele, sim. Só o lampião. Então ele largou, entende? Quem larga está com as mãos livres." },
    fim: "Ele acordou por minha conta. Achou que era o turno dele. É a minha vez de ficar na frente com o lampião.",
    depois: [
      { id: "gaspar", title: "Anda de costas", monster: "gaspar", n: 1, nv: 33, xp: 85140, gold: 9800, item: ["essencia-medio", 12], ask: "Encostei a orelha na cortina de fio, atrás do lampião. Não tem bicho ali: tem passo. Um passo contado, sempre pra trás, e alguém dizendo o número em voz baixa. Isto aqui era a cordoaria da Caçada, a Celina tem um pedaço de corda de lá. Quem torce corda anda de costas, da roda até o fim da casa. Fecharam há sessenta anos. Então quem é que está contando? Entre pelo rasgo. Eu seguro a luz deste lado, que é o que eu sei fazer.", wait: "Se ele andar pra trás com a corda na mão, corra pra perto dele. Quem fica longe vem no tranco.", thanks: "Trinta e nove, e recomeça. Ele não estava guardando nada, estava trabalhando. Dormindo e trabalhando. E o Valente passou por ali? Tem marca de bota arrastada, você disse. Arrastada é viva." },
      { id: "quirino", title: "A bota no ferro", monster: "quirino", n: 1, nv: 34, xp: 104635, gold: 10200, item: ["hands-cacada-*", 1], ask: "Essa bota é dele. Fui eu que troquei esse cadarço, olhe, é de rede. Então foi ferro que pegou o Valente, não foi aranha. Quem arma boca de ferro virada pra dentro de casa? Uma pessoa que tem medo de que alguma coisa saia. Só que quem mora lá anda em oito pernas e passa por cima, e quem anda em duas não sabe. Desça e desarme esse homem. Olhe onde pisa. Por favor.", wait: "Ele joga a rede e depois puxa o fosso. Saiu da rede, saia de perto.", thanks: "Vinte e duas armadas e a do Valente aberta. Aberta com a mão, por fora. Ninguém abre aquilo sozinho com a perna dentro. Alguém tirou ele de lá." },
      { id: "rendeira", title: "Ela vem pelo guizo", monster: "rendeira", n: 1, nv: 34, xp: 104635, gold: 11000, item: ["chest-cacada-*", 1], ask: "A Celina me contou da Rendeira. É a mais velha, cega, e comia na mão dos caçadores. Eles tocavam um guizo e ela vinha. Dava fio pra corda de um regimento em troca de um cervo por semana. Aí os cervos acabaram e ninguém explicou pra ela. Faz sessenta anos que ela ouve passo e acha que é a comida chegando. Não é maldade. Mas o Valente está do outro lado dela, e ela não vê a diferença. Se der, que seja rápido.", wait: "Ela é cega. Quando os guizos tocarem, ela já escolheu a direção: não esteja nela.", thanks: "Dezoito luvas de renda no chão. Uma pra cada mão que dava de comer. Ela fez de memória. Eu… me dê um minuto. E tem um andar pra baixo?" },
    ],
  },
  caetano: {
    hello: "Vila Velha pediu dezessete casas. Desta vez é casa. Da última encomenda que veio de lá, a mata não se recuperou.",
    fim: "Enterramos os cento e quinze. Vazios. A Otília achou melhor assim, e eu preguei as tampas: todas serviram.",
    quest: { id: "tiburcio", title: "Do outro cabo", monster: "tiburcio", n: 1, nv: 31, xp: 56030, gold: 7600, item: ["essencia-medio", 10], ask: "Meu avô era carroceiro da serraria. Levou o caixão noventa e sete e por isso eu existo. Ele contava que a serra grande tem dois cabos, e que o Tibúrcio, do cabo de cá, nunca serrou com outro que não fosse o irmão. O irmão era um dos quarenta. Pois encoste o ouvido naquela parede: a serra está andando. A porta não abre, mas a serragem sai por algum lugar, e está fresca. Vá ver com quem ele está serrando.", wait: "A bica fica do lado direito da porta, embaixo do lampião. Cai morna na mão.", thanks: "Sozinho. Sessenta anos puxando dos dois lados… Obrigado. Deixe o cabo comigo. Os dois." },
    depois: [
      { id: "barroso", title: "O oitavo cocho", monster: "barroso", n: 1, nv: 31, xp: 56030, gold: 8000, item: ["pedra-refino-medio", 24], ask: "Sem o Tibúrcio a serra devia ter parado, e não parou. É a roda. Embaixo do galpão tem uma roda de pisar, e quem pisava eram oito bois. Meu avô sabia o nome dos oito, me ensinou feito reza. Sete morreram e foram desatrelados. O oitavo era o Barroso. Caiu numa noite em que todo mundo estava olhando pra porta. Ninguém foi lá tirar a canga, entende? Então ele acha que ainda não acabou o serviço.", wait: "Ele baixa a cabeça antes de vir. Saia pro lado, nunca pra trás.", thanks: "Pronto, Barroso. Pronto. Pode deitar. A roda deu mais meia volta e parou. O chão daqui parou de tremer, reparou? Eu nunca tinha reparado que ele tremia." },
      { id: "dorvalina", title: "Quem não respondeu", monster: "dorvalina", n: 1, nv: 32, xp: 67200, gold: 9200, item: ["head-vigia-*", 1], ask: "Isto a Otília não pode ouvir de mim. O pai dela mandou sete vigias buscarem a turma da serraria. Eles entraram, a porta foi pregada, e o Simão ficou lá fora chamando a noite toda. Tem um cano na parede do pátio: lá dentro se ouve tudo. Sete corneteiros ouviram, e ninguém respondeu. A chefe deles era a Dorvalina. Vá lá e pergunte por quê. Depois me diga, que eu escolho as palavras.", wait: "Quando ela levar a corneta à boca, saia da frente. São dois longos e um curto.", thanks: "“Se eu respondesse, ele entrava.” Então foi isso. Ela tapou a própria corneta pra ele não morrer com eles. Isto eu conto pra Otília. Isto, sim. Fique com o elmo: vigia que volta usa o seu." },
      { id: "olegario", title: "Falta a tampa do último", monster: "olegario", n: 1, nv: 32, xp: 67200, gold: 11200, item: ["cinzel-medio", 2], ask: "Falta um. Mestre Olegário tirava medida de olho: olhava e já sabia a sua madeira. Quando leu a encomenda, reconheceu um por um, e no fim da lista estava ele. Caixão sem tampa não se entrega, e o que não se entrega não enterra ninguém. Então ele corta a tampa um dedo mais curta. Todo dia. É a mentira mais triste que eu já ouvi, e é de carpinteiro. Desça até o fim e feche. Eu faria, mas a minha mão ia errar o dedo também.", wait: "Se ele medir você, não fique onde estava. A tampa cai em cima da medida.", thanks: "Serviu? Serviu… Meu avô dizia que ele fazia berço também. Fazia mais berço do que caixão. É assim que eu vou contar." },
    ],
  },
  baltasar: { hello: "Resina gruda no fio. Limpe com cinza, depois me traga.", service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true },
  guiomar: { hello: "Leve duas de cada. Uma você vai usar, a outra você vai agradecer.", sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true },
  zeferino: { hello: "Desço carregado até a Baixada e volto vazio. De dia.", viagem: [{ to: "breu", nome: "Boa Volta", cost: 90, chega: BOAVOLTA_V, visto: "volta" }, { to: "baixada", nome: "Porteira da Baixada", cost: 140 }] },
  // ---- Boa Volta: vilarejo da Mata do Breu
  honorina: {
    hello: "Cama tem quarenta. Vinte e duas ocupadas, por enquanto só por quem está esperando.",
    fim: "Acordei e o jardim estava no lugar. Contei os tocos: os mesmos de ontem.",
    quest: { id: "tocos-honorina", title: "Lenha que anda", monster: "tronco-vivo", n: 14, nv: 31, xp: 54095, gold: 7000, item: ["pocao-vida-g", 32], ask: "Fomos cortar lenha nos tocos velhos, a leste daqui, descendo depois da curva. Já estava cortado, era só rachar. O primeiro levantou. Puxou a raiz do chão como quem tira a bota, e veio perguntar com o tronco quem tinha o machado. Quatorze. E traga a lenha, se sobrar: está frio.", wait: "Tem um que chega cada noite um pouco mais perto da porta.", thanks: "Lenha pro inverno! Rachei pedindo licença. Não custa." },
  },
  leoncio: {
    hello: "Poção eu tenho. Âmbar eu não vendo: âmbar se devolve.",
    fim: "Botei três pingos numa ferida de sessenta anos. Fechou. A ferida era minha.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "ambar-leoncio", title: "Ainda sangra", monster: "cogumelo", n: 30, nv: 31, xp: 56030, gold: 6800, item: ["pocao-mana-m", 32], ask: "A noroeste daqui, antes da estrada de arrasto, a raiz do Pinheiro-Mãe abriu e está correndo âmbar até hoje. Árvore cortada há sessenta anos! Isso não é resto, é teimosia. Eu queria pôr barro na ferida, mas os cogumelos fazem roda em volta e não deixam. Trinta.", wait: "Vi uma aliança lá dentro. Tem a data de um casamento em Vila Velha.", thanks: "Tapei com barro e casca, do jeito que o resineiro fazia. Diminuiu. A aliança eu mandei pra Dona Amália." },
    depois: [{ id: "fiacao-leoncio", title: "A despensa", monster: "viuva-cinza", n: 24, nv: 32, xp: 67200, gold: 7900, item: ["essencia-medio", 12], ask: "Lá no alto, ao norte daqui, elas juntaram pinheiro com pinheiro e fizeram uma despensa. Tem vaca, tem veado, tem gente. Pendurado, por tamanho. O pior é que eu encostei o ouvido num, e batia. Vinte e quatro viúvas a menos, e eu entro com a faca de abrir.", wait: "Levei o vinagre. Fio de viúva solta no vinagre.", thanks: "Abri nove. Três respiravam: duas vacas e um vendedor de panela. Ele quer saber que ano é." }],
  },
  filomena: {
    hello: "Meu avô era o mestre da turma. O prato dele é o terceiro. Senta aí, mas não nesse.",
    fim: "Tirei um prato hoje, o dele. Lavei, sequei, guardei. A mesa continua posta pros outros.",
    quest: { id: "chapeus-filomena", title: "Quarenta pregos", monster: "lenhador-perdido", n: 24, nv: 30, xp: 57750, gold: 7600, item: ["pedra-refino-medio", 12], ask: "Eles tinham uma capela, a oeste, do outro lado da estrada, feita num domingo. Tirava-se o chapéu pra entrar, e naquela noite os quarenta chapéus ficaram. Eles voltam pra buscar, sabia? Três de cada vez. Não acham a própria cabeça. Se eu pudesse, eu mesma fazia. Vinte e quatro, e que seja depressa.", wait: "Eu fui até a porta. Um deles segurou o chapéu assim, no peito, do jeito que o meu avô segura no retrato.", thanks: "Trouxe o dele? Cabe em mim. Olhe só. Cabe direitinho." },
    depois: [{ id: "muda-filomena", title: "O filho da Mãe", monster: "urso-negro", n: 16, nv: 33, xp: 78045, gold: 8400, item: ["cinzel-medio", 1], ask: "Tem uma muda. No fundo da mata, a noroeste, uma pinha do Pinheiro-Mãe pegou, e já dá na minha cintura. Eu cerquei, levei água, pus o nome do meu avô numa tábua. Agora os ursos fizeram toca do lado, e urso coça as costas no que estiver de pé. Dezesseis, antes da próxima coceira.", wait: "Tem uma marca de unha na cerca. Na cerca, só. Ainda.", thanks: "Nasceu um galho novo, desse tamanho! Daqui a setecentos anos alguém vai achar bonito." }],
  },
  galdino: {
    hello: "Pro Pouso da Lanterna eu levo. Se o lampião apagar no caminho, continue cantando que a mula conhece a letra.",
    fim: "Hoje passei calado. Só pra ver. Deu pra ouvir passarinho.",
    quest: { id: "fio-galdino", title: "Fio na altura do pescoço", monster: "aranha-gigante", n: 22, nv: 32, xp: 67200, gold: 6100, item: ["essencia-medio", 10], ask: "No leste, abaixo dos tocos que andam, elas fizeram ponte de um tronco no outro. Bonito, até. Só que o fio sai da ponte e vai atravessando a estrada, na altura de quem está sentado numa carroça. Perdi três chapéus. O quarto era meu preferido. Vinte e duas.", wait: "Agora ando com um pau em pé na frente da mula. Chegou aqui cortado no meio.", thanks: "Estrada limpa! Comprei chapéu novo. Olhe a aba." },
    viagem: [{ to: "breu", nome: "Pouso da Lanterna", cost: 90, chega: LANTERNA_V }, { to: "floresta", nome: "Marco Zero", cost: 110, chega: MARCO_V, visto: "floresta" }],
  },
  // ---- Vila da Penhora (Campos de Altamonte, 30 a 38)
  leocadia: {
    hello: "Noventa e sete chaves. Abro qualquer porta daquela casa. A casa é que não é mais nossa.",
    fim: "Tem luz no quarto dos meninos. Uma só. Eu deixo a outra vela do lado, apagada, pra ele não achar que eu esqueci.",
    quest: { id: "lotes-leocadia", title: "Lote quarenta", monster: "desertor", n: 26, nv: 31, xp: 55335, gold: 9600, item: ["hands-desertor-*", 1], ask: "Trinta anos eu governei a casa do campo. Leiloaram em quarenta lotes, mesa por mesa, e o lote quarenta era o berço. Ninguém deu lance no berço. Agora os desertores dormem na sala, no chão, do lado da cama que não coube na carroça de quem arrematou. Vinte e seis. A casa fica a oeste da estrada real. E limpe os pés.", wait: "Se um deles estiver com um castiçal de duas velas, é o do piano.", thanks: "Trouxe notícia do berço? Ainda está lá. Então está bem. Está tudo bem." },
    depois: [
      { id: "conde", title: "O nome no portão", monster: "conde", n: 1, nv: 38, xp: 209570, gold: 23500, item: ["chest-desertor-*", 1], ask: "Toda manhã ele põe a luva boa e vai até o portão. Diz o nome inteiro, com os títulos. De lá de cima respondem que não conhecem. Ele espera até escurecer e volta. Faz um tempo que ele não volta. Quem passa perto ele desafia, porque tudo ali já foi dele, o chão inclusive. Eu não estou pedindo pra matar. Estou pedindo pra acabar.", wait: "Ele só bate de frente. Foi assim que ensinaram. Dê a volta.", thanks: "Eu lavei a luva. Vai ficar comigo. Se perguntarem de quem é, eu digo o nome inteiro." },
      { id: "voz-portao", title: "A voz de cima", monster: "tomas", n: 1, nv: 40, xp: 300000, gold: 42000, item: ["chest-desertor-*", 1], ask: "Fui eu que levei a comida dele até o portão, no último inverno, e ouvi a resposta: “Não conhecemos.” Engrossada, pra ninguém reconhecer. Eu dei banho naquela voz. Eu dei xarope pra ela. O Tomás troca o R quando está com vontade de chorar, desde os quatro anos. A carta trouxe os dois nomes, e um deles está lá em cima, mandando o pai embora toda manhã. Tem uma pedra que abriu a muralha a leste do portão. Entre por ali. Não me traga ele morto. Me traga ele calado, que eu falo.", wait: "Ele aprendeu com o pai, então vem de frente. Mas foi ele que virou os retratos pra parede, e não tem luta que doa mais do que isso.", thanks: "Ele sentou na cama do irmão e não disse nada, e eu também não. Depois ele perguntou se a luva estava lavada. Está. Está lavada desde aquele dia." },
    ],
  },
  teobaldo: {
    hello: "Quem dá mais? Força do hábito. Compro também, com nota e carimbo.",
    fim: "Arrematei um berço ontem. Não me pergunte. Vou devolver, só não achei a hora.",
    buys: true,
    quest: { id: "trigo-teobaldo", title: "Lote dezenove", monster: "espantalho", n: 22, nv: 31, xp: 54715, gold: 9400, item: ["pocao-vida-g", 44], ask: "Vendi o campo aqui de trás, com o trigo em pé. O comprador foi ver e voltou branco. Tinha gente parada no meio da plantação, de braço aberto, com a farda dos que foram embora. Ele deu bom dia. Um respondeu. Quer o dinheiro de volta, e a Coroa não devolve. Vinte e dois, e o lote volta a ser só trigo.", wait: "Farda em espantalho engana corvo. E comprador.", thanks: "Vendido! De novo! Desta vez ele levou um pau, por garantia." },
    depois: [
      { id: "anjos-teobaldo", title: "Dois pedestais", monster: "jacente", n: 22, nv: 34, xp: 97155, gold: 11200, item: ["pedra-refino-medio", 16], ask: "Tem um lote que eu não consigo pregar. A capela da família. Dois pedestais vazios, com nome, esperando dois anjos que foram pagos e nunca vieram. Fui avaliar. As estátuas dos avós levantaram do túmulo e ficaram entre mim e a porta. Achei justo e saí. Vinte e dois, e eu risco a capela da lista. Digo que o papel se perdeu.", wait: "Os anjos estão prontos, sabia? Estão lá na Baixada, na chuva.", thanks: "Capela? Que capela? No meu papel não tem capela nenhuma." },
    ],
  },
  estevao: {
    hello: "Foram mil e dois. Ficamos onze. Onze guardam uma vila, se ninguém tentar entrar.",
    fim: "Os onze jantaram juntos hoje. Contei duas vezes, de costume. Onze.",
    quest: { id: "justa-estevao", title: "Carga sem cavalo", monster: "cavaleiro-desertor", n: 24, nv: 32, xp: 67200, gold: 10200, item: ["shoulders-desertor-*", 1], ask: "Cavaleiro sem cavalo devia envergonhar. O conde vendeu os cavalos pra pagar o soldo deles, e nem assim. Continuam na liça, a leste, correndo a pé com a lança na mão, no trilho certo, um de cada lado. Eu ensinei aquilo. Dói ver bem feito. Vinte e quatro.", wait: "Eles vêm em linha reta, porque eu mandei. Desculpe.", thanks: "Trouxe uma lança? Essa é a minha. Emprestei." },
    depois: [
      { id: "ulrico", title: "Sete arcas", monster: "sir-ulrico", n: 1, nv: 36, xp: 140580, gold: 21000, item: ["essencia-medio", 20], ask: "O soldo vinha em sete arcas, com um cavaleiro e doze lanças. As doze lanças juram que as arcas saíram cheias. O cavaleiro abriu na frente da tropa, e era pedra de rio, lavada, do tamanho certo, pesada na balança. Ninguém junta pedra igual por acidente. Sir Ulrico. Ele ainda anda por perto das arcas, e eu quero acreditar que é remorso.", wait: "Cavaleiro que mente bate como os outros. Só que mais forte.", thanks: "Tinha uma moeda com ele. Uma. Nem gastar ele conseguiu. Vou pôr no poste, do lado dos nomes." },
      { id: "quadrado-estevao", title: "Descansar", monster: "quadrado", n: 1, nv: 39, xp: 257890, gold: 36000, item: ["shoulders-desertor-*", 1], ask: "Eu dei uma ordem no dia da retirada. “Formar quadrado e aguardar.” Eram seis, no pátio do castelo, pra segurar enquanto o resto corria. Eu ia voltar em uma hora pra dizer descansar. Tomei uma pancada na cabeça e acordei em outro condado. Faz um ano. Quem vende ovo por lá me contou que tem seis homens parados no pátio, escudo com escudo. Os mesmos seis. Eles não me ouvem daqui, e eu não tenho cara de ir. Desmanche a formação. Do jeito que der.", wait: "De frente não entra nada, fui eu que treinei. Quando deitarem as lanças, fique entre duas.", thanks: "Seis. Então são dezessete. Eu fui até lá, fiquei na frente deles e disse a palavra. O mais novo perguntou se podia sentar." },
    ],
  },
  filipa: {
    hello: "Poção, ponto e silêncio. Aqui todo mundo tem uma história, e a ferida é sempre a mesma.",
    fim: "Uma cadela veio parir na porta da botica. Seis. Já têm nome, e nenhum é de guerra.",
    oficina: "ervas",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "mastins-filipa", title: "Segura e espera", monster: "mastim", n: 28, nv: 33, xp: 85140, gold: 9800, item: ["pocao-mana-m", 44], ask: "O conde criava mastim pra segurar fugitivo sem machucar. Segura e espera, era a ordem. Quando a tropa fugiu, os cães foram atrás, seguraram, e ficaram esperando alguém vir buscar. Ninguém veio. Um dia a ordem acabou sozinha. Eu costuro três por semana. Vinte e oito.", wait: "Se um segurar, não puxe a perna. É aí que rasga.", thanks: "Esta semana foi um só, e era unha encravada." },
  },
  clemente: {
    hello: "Eu fazia ferradura. Duzentas baias, quatro patas, a conta é essa. Hoje eu faço o que aparecer.",
    fim: "Entrou um cavalo na forja. Um cavalo! Ferrei de graça e chorei no fole.",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true,
    quest: { id: "flechas-clemente", title: "Ponta conhecida", monster: "arqueiro-desertor", n: 24, nv: 35, xp: 118040, gold: 10600, item: ["pedra-refino-medio", 14], ask: "Tiraram uma flecha do ombro do Aniceto e me trouxeram a ponta, pra ver se servia. Era minha. Quer dizer, era ferradura minha, da égua baia, eu conheço o furo. Estão derretendo ferradura pra fazer ponta. Oitocentas eu fiz naquele ano. Vinte e quatro arqueiros, e me traga o ferro.", wait: "No campo de alvos eles treinam. Entre pelo lado do alvo, que ninguém acredita.", thanks: "Vinte e sete pontas. Dá seis ferraduras e um prego. Agora só falta o resto do cavalo." },
  },
  jacinta: { hello: "Tudo aqui tem número. O que é seu entra com o seu número, e só sai com você.", service: "armazem" },
  isidoro: {
    hello: "Levanto o braço de manhã e de tarde. Nenhum desce. Mas eles olham, isso eu vejo.",
    fim: "Desceu um. Ficou o tempo de um suspiro e foi embora. Amanhã eu levanto o braço de novo.",
    quest: { id: "falcoes-isidoro", title: "A luva", monster: "falcao-caca", n: 28, nv: 36, xp: 148860, gold: 10700, item: ["essencia-medio", 16], ask: "Falcão de caça não mata. Ele marca, e o caçador vem atrás. Ninguém mais vem, então eles marcam o que veem e gritam até alguém chegar. Quem chega é quem não devia. Cinquenta e dois eu criei na mão. Fora da falcoaria já não me conhecem. Vinte e oito. Se um pousar no seu braço, pare. Esse é meu.", wait: "Quando ele gritar em cima de você, saia dali. O grito é pros outros.", thanks: "Nenhum pousou? Não, claro. Obrigado por ter prestado atenção." },
  },
  gregorio: {
    hello: "Quarenta anos na arena e nunca matei touro. A graça era ele ir embora inteiro.",
    fim: "Fui à arena sozinho, sentei na primeira fila e bati palma. Pra ninguém. Pra eles.",
    quest: { id: "touros-gregorio", title: "Três voltas e palma", monster: "touro", n: 22, nv: 34, xp: 97155, gold: 11000, item: ["legs-desertor-*", 1], ask: "Era assim: o touro entrava, dava três voltas, o povo batia palma e ele voltava pro pasto. Domingo sim, domingo não. Agora ele entra sozinho, dá as três voltas e espera a palma. Não vem. Aí ele fica nervoso, e com razão. Já derrubaram a arquibancada do sol. Vinte e dois, com respeito.", wait: "Ele vira na parede. Todo mundo esquece que ele vira na parede.", thanks: "Com respeito? Então está certo. Este chapéu eu tiro pra você." },
    depois: [
      { id: "prata-gregorio", title: "A última prata", monster: "chifre-de-prata", n: 1, nv: 37, xp: 165020, gold: 24000, item: ["pocao-vida-g", 50], ask: "Os oficiais da Coroa procuraram a prata da casa três dias. Bateram parede, cavaram horta. O conde ficou na varanda, olhando o pasto, com um sorrisinho. Ele tinha mandado cobrir de prata os chifres do touro mais bravo que já nasceu aqui. Eu segurei o bicho. Eu e mais nove. Ninguém penhora aquilo. Mas a Leocádia não recebe há dois anos, e a prata é dela por direito.", wait: "Ele brilha de longe. É a única vantagem que você vai ter.", thanks: "Dei pra ela embrulhado num pano. Ela abriu, fechou e disse que ia guardar pro conde." },
    ],
  },
  prudencia: { hello: "O poleiro foi o lote trinta e três. Quem arrematou fui eu, com dois brincos. Ele leva você de volta pra Tresvias.", viagem: voa("vale") },
  aniceto: {
    hello: "Faço Seara ou Baixada. Pro norte, nem com dois ombros bons.",
    viagem: [{ to: "altamonte", nome: "Seara", cost: 120, chega: SEARA_V, visto: "seara" }, { to: "baixada", nome: "Porteira da Baixada", cost: 110, chega: PORTEIRA_V }],
  },
  custodia: {
    hello: "Sopa de osso e nabo. O prato é do lote doze, devolva.",
    fim: "Hoje fiz pra trinta e sobrou pra três. Vieram três. De lá. Comeram de cabeça baixa e lavaram o prato.",
    quest: { id: "fornos-custodia", title: "Jantar às seis", monster: "desertor", n: 30, nv: 31, xp: 56030, gold: 10500, item: ["pocao-vida-g", 46], ask: "Os fornos do rancho assavam mil pães por dia, com farinha dos três moinhos. Eu era a chefe. No dia em que a tropa foi embora tinha pão no forno, e eles levaram o pão quente e me deixaram o fogo. Às seis ainda sai fumaça de lá, todo dia. Trinta deles, e o forno volta a ser meu.", wait: "O do meio puxa pra esquerda. Se for assar alguma coisa, vire na metade.", thanks: "Fui lá. Estava limpo! Limpo e varrido. Fui eu que ensinei, sabe?" },
    depois: [
      { id: "fabricio-custodia", title: "Meia fatia", monster: "fabricio", n: 1, nv: 38, xp: 209570, gold: 34500, item: ["pocao-vida-g", 60], ask: "Os três que vieram jantar contaram que ainda tem oitocentos lá dentro, e que quem manda na comida é o Fabrício. Foi meu ajudante! Eu ensinei ele a pesar. Diz que a despensa está cheia até o teto, e que cada um come meia fatia por dia, porque ele está guardando pra quando acabar. Já acabou, faz um ano, só que ninguém contou pra ele. Tem queijo ali que eu fiz. Queijo guardado é queijo triste. Entre pela brecha, é logo depois da cozinha. Diga que a chefe mandou servir.", wait: "Ele nunca errou uma pesagem. Se ele levantar a balança, é porque vai descer.", thanks: "Ele chegou aqui com duas rodas de queijo nas costas, chorando e pedindo desculpa pro queijo. Já está lavando panela." },
    ],
  },
  ines: { hello: "Quarenta e um, quarenta e dois... Você me fez perder a conta. Tudo bem, eu começo de novo. Todo dia tem mais uma etiqueta." },
  // ---- Seara: quem desertou pra colher
  mafalda: {
    hello: "Estalagem da Mafalda. Meu marido desertou, sim, senhor. Desertou pra me ajudar com o milho.",
    fim: "Tamparam a última trincheira. Plantei abóbora em cima. Pega bem em terra mexida.",
    quest: { id: "cerco-mafalda", title: "Cerco de costas", monster: "arqueiro-desertor", n: 28, nv: 38, xp: 209570, gold: 12400, item: ["head-desertor-*", 1], ask: "A Coroa cercou o castelo dois meses, pra tirar os desertores de dentro. Aí chamaram a tropa de volta pra guerra, e foi todo mundo embora sem avisar. Os do castelo desceram e ficaram com as trincheiras. Agora atiram nos dois sentidos. Meu varal tem furo, moço. Varal! Vinte e oito, ali no norte.", wait: "Com falcão gritando em cima não adianta correr reto. Ande de lado.", thanks: "Estendi a roupa. Fiquei olhando. Secou sem ninguém furar." },
  },
  zacarias: {
    hello: "Poção eu cobro. Conselho é de graça, e ninguém leva.",
    fim: "A cerca do norte caiu ontem de podre. Ninguém pôs de volta. É assim que acaba, não é? De podre.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "estacas-zacarias", title: "Pra que lado apontam", monster: "mastim", n: 32, nv: 37, xp: 182410, gold: 12000, item: ["pocao-mana-m", 48], ask: "Fincaram duas mil estacas, com a ponta pro norte, pra segurar cavalaria de Ferrovale. A cavalaria nunca veio. Quem corre ali é mastim, e ele aprendeu a passar entre as estacas, e a gente não. Três pessoas da vila eu desenrosquei. Trinta e dois, e eu arranco as estacas pra lenha.", wait: "Fique do lado da ponta. Parece errado. É o lado em que eles não esperam.", thanks: "Lenha pra dois invernos! Já serraram a primeira fila." },
  },
  braulio: {
    hello: "Fui o trigésimo da fila naquela noite. Larguei a espada no campo com as outras, peguei a foice e vim. Nunca mais peguei em outra coisa.",
    fim: "Vieram quatro ontem, sem arma. Dei uma foice pra cada um. Hoje colheram mais que eu.",
    quest: { id: "espadas-braulio", title: "Quem voltou pra buscar", monster: "cavaleiro-desertor", n: 28, nv: 35, xp: 125910, gold: 12800, item: ["essencia-medio", 18], ask: "A gente fincou a espada no chão, um por um. Oitocentas. Era pra ficarem lá, entende? Era pra isso. Só que veio o inverno, e fome com espada é mais fácil que fome com foice. Uns voltaram pra buscar. Os de armadura primeiro. Aquele campo era a única coisa bonita que a gente fez. Vinte e oito.", wait: "A minha é a que tem um pano azul no cabo. Se estiver lá, deixe.", thanks: "Estava? Com o pano?... Pronto. Pronto, então." },
    depois: [
      { id: "comando-braulio", title: "General de ninguém", monster: "desertor", n: 36, nv: 35, xp: 125910, gold: 13400, item: ["pedra-refino-medio", 18], ask: "Eles têm general agora. Têm tenda, mapa, hora de acordar. Fugiram de um exército e fizeram outro igual, só que esse não manda ninguém pra casa. Domingo passado levaram dois meninos daqui, com promessa de soldo. Soldo! Trinta e seis, onde encontrar, e os meninos fogem sozinhos, que nisso a gente é bom.", wait: "Pergunte a eles quanto é o soldo. Todo mundo fala um número diferente.", thanks: "Chegaram de madrugada, os dois, com as mãos vazias. A mãe bateu nos dois e depois fez bolo." },
    ],
  },
  domingas: {
    hello: "Pra Penhora eu levo. Volto com sal, prego e fofoca.",
    fim: "Passei pelo pasto com a carroça vermelha. A vermelha! Nem levantaram a cabeça.",
    quest: { id: "invernada-domingas", title: "Pasto com dono", monster: "touro", n: 26, nv: 36, xp: 148860, gold: 12200, item: ["pocao-vida-g", 48], ask: "Arrematei a cerca da invernada. Só a cerca, que era o que o meu dinheiro dava. Tirei, trouxe e fiz galinheiro. Esqueci que cerca tem dois lados. Os touros saíram de manhã, bem calmos, e desde então a estrada de Ferrovale é deles. Vinte e seis. Eu devolvia a cerca, mas as galinhas se acostumaram.", wait: "Corra em curva. Touro faz conta de reta.", thanks: "Estrada livre até a barreira! Da barreira pra lá é outra história, e a chave não é minha." },
    viagem: [{ to: "altamonte", nome: "Vila da Penhora", cost: 120, chega: PENHORA_V }],
  },
  // ---- Sombra Grande (Garganta dos Saqueadores, 42 a 50): a cidade que anda com a sombra
  malaquias: {
    hello: "Esta cidade não tem muro, tem sombra. De manhã ela fica pra lá, de tarde pra cá, e a gente atrás, com a barraca nas costas.",
    fim: "Vieram me perguntar as horas. Eu disse: hora de abrir um poço. Riram. Depois foram buscar a corda.",
    quest: { id: "porteira-malaquias", title: "Quem não pagou", monster: "saqueador", n: 26, nv: 42, xp: 391400, gold: 20600, item: ["pocao-vida-f", 37], ask: "Conheci todos esses rapazes no colo. A mãe de um me vendia pão. Quando a Coroa tampou os poços, eles foram os que ficaram com sede e com raiva ao mesmo tempo, e isso não é coisa que se beba. No começo só paravam o cobrador. Depois, quem tinha cara de cobrador. Hoje param a parteira. Não peço que goste deles, nem que deixe de gostar. Peço que abra a estrada, porque atrás da porteira de osso tem gente que a jarra acabou. Vinte e seis.", wait: "O giro deles pega em volta. Um passo pra trás, um passo pra frente. É quase dança.", thanks: "Vinte e seis. (olha a sombra andar um palmo) Passaram três carroças hoje. Uma delas assobiando. Você sabe há quanto tempo ninguém assobia nesta estrada?" },
    depois: [
      { id: "khaled-malaquias", title: "O mais novo", monster: "khaled", n: 1, nv: 50, xp: 987400, gold: 54000, item: ["cinzel-alto", 2], ask: "Eram quatro. A Samira, que ria alto. O Nassim, que não errava. O Tarik, que não falava. E o menor, que vivia atrás dos três perguntando se podia ir junto. Quando a tampa veio, os três sentaram em cima. O menor foi pra Altamonte pedir por eles. Esperou onze dias, num banco de veludo. Ofereceram água, moço. Ele não bebeu. Voltou a pé. (cala um tempo) Ele carrega as quatro armas porque não sabe onde pôr. Mora em cima do último poço e dá de beber pra quem pede, e mata quem não pede. Eu devia ter ido com ele. Vá você. E antes de tudo, se ele oferecer água, beba.", wait: "Ele troca de arma como quem troca de lembrança. A da Samira é ligeira, a do Nassim alcança, a do Tarik cai do céu.", thanks: "(fecha os olhos quando você conta) Quatro. Vou mandar riscar a quarta pedra. …Do lado, não embaixo. Ele perguntava sempre se podia ir junto." },
    ],
  },
  zaira: {
    hello: "Aguadeira. A água vem de longe, na minha cabeça, e cada um sabe a jarra que é sua.",
    fim: "Tiraram uma tampa. Só uma. Fui lá de madrugada e fiquei ouvindo. Não sabia que água fazia barulho de gente rindo.",
    quest: { id: "samira-zaira", title: "A tampa", monster: "lanceiro-saqueador", n: 24, nv: 44, xp: 508800, gold: 21400, item: ["pedra-refino-alto", 10], ask: "Tem um poço com água a trezentos passos daqui. Eu ando nove mil pra buscar em outro. Sabe por quê? Porque em cima dele tem uma pedra com o lacre do rei, e em volta dela uns moços de lança que juraram que ninguém encosta. Não é maldade, é que a Samira morreu ali, e eles acham que beber é falta de respeito. A Samira! Que dava água até pra cobrador! Se ela visse isso ela levantava só pra bater em todo mundo. Tire os da lança. Do lacre cuido eu, com um martelo e com muito gosto. Vinte e quatro.", wait: "A lança chega antes deles. Deixe ela passar e entre.", thanks: "Vinte e quatro! (já está com o martelo) Segure a minha jarra. NÃO, a azul. A azul é a minha." },
    depois: [
      { id: "tampas-zaira", title: "Três pedras no alto", monster: "curandeira", n: 22, nv: 46, xp: 664900, gold: 26800, item: ["pocao-mana-m", 68], ask: "Puseram três tampas lá no alto, uma pra cada irmão, com a cor de cada um. Bonito. Eu ia toda semana, trocar a água da jarra. Agora tem umas mulheres de verde rezando por lá, e quem cai perto delas levanta. Parece coisa boa, não parece? Também achei. Só que quem levanta, levanta e volta pra estrada, com a mesma faca. Elas não deixam ninguém descansar, moço, nem os de cima nem os de baixo. Vinte e duas. E troque a água, se puder.", wait: "Escolha uma e não largue dela. Se largar, a outra conserta.", thanks: "Trocou a água? (assente, e não diz nada por um tempo) A da Samira tem que ser até a boca. Ela dizia que meio copo é copo triste." },
    ],
  },
  faruk: {
    hello: "Ferreiro. Faço curva, reta e torta. Torta é de propósito e custa mais.",
    fim: "Fiz uma panela com o couro da besta. Não queima, não amassa e não esquenta. É a pior panela do mundo. Tenho orgulho.",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-alto", "pedra-refino-medio"], buys: true,
    quest: { id: "besta-faruk", title: "Bigorna que anda", monster: "besta-carga", n: 20, nv: 43, xp: 438900, gold: 21000, item: ["pedra-refino-alto", 11], ask: "Eu tive uma ideia. Escute até o fim antes de rir. A placa das costas da besta de carga é mais dura que a minha bigorna. Eu medi. Com a cabeça, sem querer, mas medi. Então, em vez de eu ir atrás de ferro, que não tem, eu bato ferro EM CIMA de placa de besta! Só que ela não fica parada. Ela corre. E ela só corre reto, moço, é uma coisa impressionante, nunca aprendeu a fazer curva. Atravessou a minha oficina. As duas paredes. Vinte. E venha pelo lado, que pela frente eu já fui.", wait: "Quando ela abaixar o chifre, dê dois passos pro lado e assobie. Ela não volta.", thanks: "Vinte! (bate com o nó do dedo numa placa: TÉÉÉIM) Ouviu? É um lá! A bigorna nova é afinada!" },
  },
  soraia: {
    hello: "Boticária. Antídoto eu tenho. Juízo está em falta desde a semana passada.",
    fim: "Um rapaz do bando veio aqui de noite, com febre. Tratei. Deixou dois ouros e uma tâmara. A tâmara estava boa.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "serpe-soraia", title: "Conta-gotas", monster: "serpe-areia", n: 28, nv: 43, xp: 449300, gold: 21200, item: ["pocao-vida-f", 38], ask: "Está vendo este frasco? Vazio. Este? Vazio. Este tem vinagre, não beba. O meu antídoto é feito do veneno da serpe, e as serpes resolveram ter filhote este ano. Dragão sem asa é um bicho ressentido, sabe? Olha pra cima o tempo todo. Quando abre a gola é que vai pular. Uma mordida dá coceira. Duas dão tontura. Três, a pessoa começa a me elogiar, e aí eu sei que é grave. Vinte e oito, e tire o veneno antes que esfrie.", wait: "O veneno soma. Se levou duas, saia de perto e espere passar. Não seja orgulhoso.", thanks: "Vinte e oito! (enche frasco atrás de frasco) Fique parado. …Pupila normal, língua normal. Você está ótimo. Que pena, eu ia testar." },
    depois: [
      { id: "poco-soraia", title: "O que subiu", monster: "serpe-do-poco", n: 1, nv: 49, xp: 919400, gold: 37000, item: ["essencia-pura-alto", 1], ask: "Quando tamparam o poço do meio, tinha uma serpe pequena lá embaixo. Uma coisinha, deste tamanho. Ninguém reparou. Ela cresceu no escuro, trinta anos, bebendo a água que era nossa. Mês passado a parede cedeu e ela saiu, verde, comprida que não acaba, com a corda e o balde ainda enrolados no pescoço. Onde ela deita, a areia vira poça, e a poça mata. Eu quero o veneno dela? Quero. Mas quero mais é que ela não ache outro poço. Fica perto da estrada, do meio pra baixo.", wait: "Não fique na poça. Se o chão brilhar, já é tarde: ande.", thanks: "(vira o balde na mão, devagar) Tem o nome do Tarik no fundo. Ele punha nome em tudo, já que não falava. …Este eu não vendo." },
    ],
  },
  fatima: {
    hello: "Casa de chá da Fátima. Aqui dentro não tem saqueador nem cobrador, só freguês. É a única lei, e quem faz sou eu.",
    fim: "Vieram os dois lados tomar chá na mesma tarde. Ninguém falou nada. Repetiram. É assim que começa, moço. É sempre no bolo.",
    quest: { id: "mercado-fatima", title: "O meu bule", monster: "saqueador", n: 34, nv: 42, xp: 401700, gold: 22200, item: ["pocao-vida-f", 38], ask: "Roubaram o meu bule. O DE LATÃO. Sabe o que é roubar um bule numa cidade sem água? É um poema. E é pior: tem um mercado, lá embaixo, onde eles vendem de volta o que roubam. De volta! Com desconto pra freguês antigo! Fui eu mesma, de lenço no rosto, e estava lá, na terceira banca, com uma etiqueta: “bule de família”. Era! Da MINHA! Eu ofereci três ouros, eles queriam cinco, eu achei caro. Agora mudei de ideia: não quero comprar. Trinta e quatro.", wait: "A curandeira fica na banca do fundo. Comece por ela, senão a feira não acaba.", thanks: "(segura o bule com as duas mãos) Amassaram o bico. Agora ele serve torto. …Sente. Você vai tomar o primeiro. Vai cair no seu colo, mas é uma honra." },
    depois: [
      { id: "dente-fatima", title: "Sorriso caro", monster: "dente-de-ouro", n: 1, nv: 47, xp: 707200, gold: 35000, item: ["essencia-pura-alto", 1], ask: "Tem um que não é do bando. O bando tem regra, este tem dente. Trinta e dois, todos de ouro, e nenhum era dele. Entra aqui, pede chá, sorri pra todo mundo e vai embora. No dia seguinte alguém acorda banguela. Trinta e dois, moço, e semana passada ele me perguntou se eu ainda tinha os do siso. Com educação! Anda pelo planalto do leste, perto do mercado, e só aparece quando quer. O Khaled já expulsou ele duas vezes. Quando até o Khaled acha demais, é porque é demais.", wait: "Ele pula em cima e leva a bolsa. Segure a bolsa. E feche a boca.", thanks: "Trinta e dois. (põe numa xícara, uma a uma, com cara de nojo) Vou devolver. Tem um senhor na olaria que não come tâmara há seis anos." },
    ],
  },
  nadir: {
    hello: "Oleira. Jarra, telha e bilha. A telha encalhou: não chove.",
    fim: "Reabri o forno grande. A primeira fornada saiu com uma mão marcada no barro. Não era minha. Deixei.",
    quest: { id: "olaria-nadir", title: "O forno está quente", monster: "atirador-funda", n: 24, nv: 44, xp: 508800, gold: 21600, item: ["essencia-alto", 10], ask: "A olaria era do meu avô. O barro bom é de lá, e o forno, moço, aquele forno nunca esfriou desde que ele acendeu. Aí vieram os de funda. Sentam no telhado e atiram caco nos passantes. Caco! Das MINHAS jarras! Eu passei e levei uma na testa, e sabe o que me doeu? Era de uma peça boa. Um vidrado azul que eu nunca mais acertei. Fiquei lá com o galo na cabeça e o caco na mão, chorando pelo caco. Vinte e quatro. De perto eles se atrapalham: a funda precisa girar.", wait: "Encoste neles. De longe é pedra, de perto é só um rapaz com um barbante.", thanks: "Vinte e quatro! E trouxe o barro na bota, veja só! (raspa a sua bota com uma espátula) Quieto. Isto dá uma xícara." },
    depois: [
      { id: "mae-nadir", title: "A mão no barro", monster: "mae-jarras", n: 1, nv: 48, xp: 873600, gold: 62000, item: ["cinzel-alto", 1], ask: "Venha cá, olhe a minha mão. Agora olhe esta marca. Igual, não é? É da minha avó. A Coroa encomendou trezentas jarras a ela, com número pintado e tudo, pra quando a água chegasse no forte. Chegava na semana seguinte. Ela fez as trezentas. Na primeira, a barriguda, encostou a mão no barro molhado, de carinho, que ela fazia isso com a gente também. Trinta anos elas esperaram em pé, moço. Vazias. Jarra foi feita pra uma coisa só! Agora levantaram, e a barriguda vai na frente com uma colher de forno, e quem encosta nas pequenas apanha. Está no depósito, embaixo do pátio. Eu não sei brigar com ela. Parece a minha avó brava.", wait: "Ela joga as filhas, mas é pra você segurar. Ninguém nunca segurou.", thanks: "…Trouxe um caco? É a mão? Deixe eu pôr a minha em cima. Cabe certinho. Vou fazer uma nova, e essa eu mesma encho." },
    ],
  },
  baltazar: { hello: "Armazém. Deixe comigo e esqueça. Eu também esqueço, mas anoto.", service: "armazem" },
  leila: { hello: "Ele está na corrente de ar, lá em cima. Assobio e ele desce. Pra onde?", viagem: voa("vale") },
  jamil: {
    hello: "Pro norte são as Salinas. Pra baixo, a minha irmã faz, porque ela gosta de confusão e eu gosto de almoço.",
    viagem: [{ to: "salinas", nome: "Maré Baixa", cost: 150, chega: MARE_V }, { to: "garganta", nome: "Vau Seco", cost: 150, chega: VAU_V, visto: "vau" }],
  },
  yara: { hello: "A minha jarra é a pequenininha, no fim da fila. Mas amanhã ela já vai estar na frente! A não ser que alguém chegue. Sempre alguém chega." },
  // ---- Vau Seco: onde se atravessava o rio
  omar: {
    hello: "Barqueiro. A balsa está ali, a corda está boa, eu estou aqui. O rio é que se atrasou.",
    fim: "Hoje de manhã a areia debaixo da balsa estava escura. Úmida. Eu não disse nada pra ninguém. Estou dizendo pra você.",
    quest: { id: "miragem-omar", title: "Água que não é", monster: "serpe-areia", n: 30, nv: 45, xp: 591200, gold: 26000, item: ["pocao-mana-m", 66], ask: "Tem um lago ali adiante. Azul, com tamareira em volta e tudo. Já vi quarenta e dois homens correrem pra ele. Homem com sede corre de um jeito que não se esquece. E quando chegam é areia, e na areia tem serpe, que aprendeu que ali o almoço vem sozinho, e correndo, e de braço aberto. Eu grito daqui: É MIRAGEM! Ninguém nunca parou. Eu também não pararia. Trinta. Não acaba com a miragem, mas acaba com o que tem embaixo dela.", wait: "Se vir água, olhe pro reflexo. Se não tiver você nele, volte.", thanks: "Trinta. (olha pro sul, a mão na testa) Correram dois hoje. Chegaram, viram que não era, sentaram e riram. RIRAM, moço. Eu nunca tinha visto o fim da história." },
    depois: [
      { id: "aqueduto-omar", title: "Por cima da gente", monster: "atirador-funda", n: 30, nv: 47, xp: 762400, gold: 28000, item: ["essencia-alto", 11], ask: "Sabe pra onde foi o rio? Pra cima. O rei pegou na nascente, pôs numa calha de pedra com vinte arcos, e passou por cima desta vila, pra regar rosa. Rosa! Eu deitava embaixo e ouvia a água indo embora. Trinta anos ouvindo. Aí um arco caiu, e nem isso: secou pros dois lados. Agora os de funda moram lá em cima. Eu não quero mais o rio, já estou velho. Mas o meu neto quer subir pra ver onde ele passava, e eu disse que levo. Trinta.", wait: "Vá de pilar em pilar. Eles acertam o que está no meio.", thanks: "(já com o menino pela mão) Sobe com a gente? Dizem que de lá dá pra ver o risco inteiro dele, até o mar. Eu fui rio a vida toda e nunca vi o rio." },
      { id: "sede-omar", title: "Vinte e sete sonhos", monster: "a-sede", n: 1, nv: 50, xp: 987400, gold: 76000, item: ["cinzel-alto", 1], ask: "Sente aqui na balsa. Está balançando? Não está, e devia. O rio não secou, sabe onde ele está? Debaixo do forte. Uma cisterna do tamanho desta vila, cheia até a borda. O comandante achou, trancou e fez relatório. E os homens dele dormiam em cima, sem saber, sonhando com água, os vinte e sete, o mesmo sonho, toda noite, trinta anos. Uma sede daquele tamanho não vai embora quando o homem vai. Ela ficou de pé. Está no meio da água com a mão estendida, e não bebe, porque ninguém lembrou de sonhar com a boca. Eu desci uma vez. Ela me ofereceu um caneco. Eu, com medo, corri. É do que eu mais me arrependo na vida. Faça ela dormir, você, que tem braço pra isso.", wait: "Ela puxa pra perto o que é molhado, e você é quase todo água. Não fique parado: ela também não fica.", thanks: "(a balsa range, e desce um dedo do lado do rio) …Você sentiu isso? Shh. Não diga nada ainda. Deixe eu só ficar sentado mais um pouco." },
    ],
  },
  salome: {
    hello: "Erva de jarra e poção. Se vier com sede, beba ali na cacimba antes de falar comigo. Depois a gente negocia igual.",
    fim: "Deu tomate. UM. A vila inteira fez fila pra olhar. Cortei em trinta e quatro. Foi o melhor almoço da minha vida.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "tarik-salome", title: "Marreta parada", monster: "besta-carga", n: 24, nv: 47, xp: 751400, gold: 26400, item: ["pocao-vida-f", 40], ask: "O Tarik era meu noivo. Não faça essa cara, faz trinta anos, eu casei com outro e fui muito feliz. Ele não falava. Pediu a minha mão com uma marreta: quebrou uma pedra em forma de flor. Horrível. Guardo até hoje. Quando tamparam o poço ele pôs a marreta em cima da tampa, sentou e ficou. Eu levava comida. No quinto dia ele empurrou o prato de volta e sorriu. (respira) Agora amarraram as bestas ali. Elas coçam as costas no poço dele. Está rachando. Vinte e quatro.", wait: "Elas só correm reto. Fique de um lado, chame, e saia.", thanks: "(abre a mão: uma flor de pedra, muito feia) Ponha lá pra mim, em cima da tampa. Agora ela tem companhia. O meu marido fez a caixinha." },
  },
  hassan: {
    hello: "Pouso do Vau. Cama de rede, que de noite passa coisa no chão.",
    fim: "Chegou um mercador perguntando o preço do quarto. Fazia dois anos que eu não dizia o preço do quarto. Errei. Pra menos.",
    quest: { id: "forte-hassan", title: "A Coroa fugiu daqui", monster: "lanceiro-saqueador", n: 32, nv: 49, xp: 987400, gold: 28800, item: ["pedra-refino-alto", 12], ask: "Trabalhei no forte, sabia? Cozinha. Quando ele ainda tinha soldado. Vinte e sete homens com a boca cheia de poeira guardando quatro tampas. Uma noite o Khaled bateu no portão. Sozinho. Disse: “abram, que eu trouxe água”. E tinha trazido. O comandante mandou não abrir. Os soldados abriram. Beberam todos, foram embora andando, e o comandante correu de ceroula até Altamonte. Só que quem ficou com o forte depois não foi o Khaled que bateu na porta. Foi o que sobrou dele. Trinta e dois, no portão. E se achar uma concha de cobre, é minha.", wait: "Três no portão e uma que cura atrás deles. Dê a volta e comece por ela.", thanks: "Trinta e dois! E a concha? …Ficou lá dentro. Então ainda tem alguém cozinhando. Isso me deixa mais tranquilo, e eu não sei explicar por quê." },
    depois: [
      { id: "portao-hassan", title: "Quem abriu fui eu", monster: "rastrilho", n: 1, nv: 47, xp: 762400, gold: 55000, item: ["cinzel-alto", 1], ask: "Vou contar o que eu nunca contei. O comandante gritou “ninguém abre!”. Vinte e sete homens olharam pra tranca. Quem tirou fui eu, o cozinheiro. Vinte mãos empurraram depois, mas a primeira foi esta aqui. O portão era bom, moço. Trinta anos segurou tudo que mandaram segurar, e eu passava sebo na corrente dele todo domingo e conversava. Naquela noite ele abriu tão leve que eu achei que estava ajudando. Pois agora ele se soltou da parede. Anda pelo pátio, fecha em cima de quem entra e não obedece a mais ninguém. Já deixou passar a única pessoa que queria. Diga a ele que acabou o turno.", wait: "Passe pelo pátio devagar. Se ouvir corrente, não era o vento.", thanks: "Parou de ranger? No fim? É, ele só rangia quando estava à toa. Domingo eu vou lá com o sebo." },
      { id: "farda-hassan", title: "Ela ficou no posto", monster: "farda", n: 1, nv: 49, xp: 987400, gold: 68000, item: ["cinzel-alto", 1], ask: "O comandante saiu pela janela, de meia. Eu vi! Eu estava jogando fora a água do arroz. …É, água. Todo dia vinha um balde do quarto dele pra cozinha, pra lavar arroz DELE. Eu achava que vinha do reino. Ele correu tão depressa que deixou a farda. E a farda não correu. Está lá embaixo, no quarto, de sabre e chapéu, com o caneco cheio na mão, passando revista nos mortos de sede. Todo dia anota: reclamações, nenhuma. Pois eu tenho uma. Trinta anos atrasada. Entregue por mim?", wait: "Ela avança em linha reta, que foi como ensinaram. Você não é obrigado a esperar na linha.", thanks: "Anotou? Ela ANOTOU? Dia quatro mil cento e treze, reclamações: uma. Hassan, cozinheiro. …Vou emoldurar." },
    ],
  },
  amina: {
    hello: "Levo até Sombra Grande. Rápido, sem parada, e se eu disser abaixe, abaixe.",
    viagem: [{ to: "garganta", nome: "Sombra Grande", cost: 150, chega: SOMBRA_V }],
  },
  // ---- Trinta e Uma (Subida do Passo, 40 a 48): uma fogueira por carroça que não desceu
  honorato: {
    hello: "Trinta e uma carroças subiram na noite da Grande Neve. Dez desceram. Acendo vinte e uma fogueiras por noite, e apago nenhuma.",
    fim: "Hoje apaguei uma fogueira. A primeira, em quarenta anos. A cidade inteira veio ver, e ninguém soube o que fazer com as mãos.",
    quest: { id: "ogro-honorato", title: "Os parentes do guia", monster: "ogro-serra", n: 22, nv: 41, xp: 334900, gold: 18800, item: ["pocao-vida-f", 34], ask: "O nosso guia era ogro. Você faz cara, todo mundo faz. Era o melhor homem desta serra, e nem homem era. Pegava a carroça com mula e tudo, punha nas costas e subia assobiando. Cobrava em pão. Os irmãos dele nunca entenderam: “pra que carregar, se dá pra comer?”. Enquanto ele esteve, eles ficaram no canto deles. Agora estão na descida das toras, no curral, na estrada, quebrando carroça na testa pra ver o que tem dentro. Vinte e dois. Eles abaixam a cabeça e vêm. Não têm ré.", wait: "Fique de lado de uma tora grossa. A testa deles é de pedra; o pescoço não.", thanks: "Vinte e dois. (corta um pão ao meio e deixa metade no degrau) Hábito. Não repare." },
    depois: [
      { id: "olho-honorato", title: "Pode descansar", monster: "olho-branco", n: 1, nv: 48, xp: 873600, gold: 47000, item: ["cinzel-alto", 1], ask: "(tira do bolso um papel dobrado em muitos) Ele me levou no colo quando eu tinha seis anos. Eu estava na carroça doze. Pôs a gente no chão, aqui, contou: “dez”, e olhou pra cima. O meu pai disse “fica, homem, você não enxerga nada nesse branco”. Ele disse: “mas eu ouço”. E subiu. Procurou três dias sem fechar o olho, e o olho dele foi ficando da cor do que ele olhava. Ele ainda está lá, moço. Junta as carroças numa roda, bem arrumadinhas. E quando acha alguém respirando, segura e não larga, porque da outra vez largou. Diga pra ele que desceram todos. É mentira. Diga assim mesmo.", wait: "Ele não vê você. Ele ouve. Não pare no lugar, e diga o que eu pedi.", thanks: "(desdobra o papel: é um desenho de criança, um gigante com uma carroça nas costas) …O que ele fez, quando você disse? …Ah. (dobra o papel de novo, devagar) Vinte e uma, menos uma. Hoje eu apago a dele." },
    ],
  },
  zenaide: {
    hello: "Daqui pra cima quem manda é o mourão. Pano laranja, siga. Sem pano laranja, volte.",
    fim: "Subi até o segundo mourão sozinha, só pra ver. Voltei correndo. Mas subi.",
    quest: { id: "garra-zenaide", title: "Pegada de dois pés", monster: "garra-branca", n: 24, nv: 43, xp: 449300, gold: 18600, item: ["essencia-alto", 9], ask: "Toda manhã eu olho a neve. É o meu serviço. E toda manhã tem pegada nova em volta da cidade: dois pés, descalços, compridos, com a garra na frente. Ela vem até a corda, para, e fica ali parada um tempo. A neve derrete no lugar, de tanto que ela espera! Depois vai embora por onde veio. O meu avô dizia que elas estavam aqui antes de ter gente, e que não gostaram da novidade. Pulam em cima, você desvia, sorri, e aí vem o SEGUNDO pulo. Ninguém nunca me contou do terceiro. Vinte e quatro.", wait: "São dois botes. Conte. Só bata depois do dois.", thanks: "Vinte e quatro. Hoje só tinha uma pegada na neve. Era sua, voltando. Gostei de ver." },
    depois: [
      { id: "vento-zenaide", title: "O que assobia", monster: "garra-branca", n: 28, nv: 43, xp: 449300, gold: 25200, item: ["essencia-alto", 10], ask: "Já ouviu a garganta do vento, lá em cima? Assobia de noite. Dizem que é a pedra. Eu escutei a vida toda e achei que era a pedra. Semana passada ela assobiou o meu nome. Não “parecia” o meu nome: Ze-nai-de, com pausa e tudo. Tem uma porção delas morando lá dentro, aprendendo a falar com o que a gente grita quando se perde. Eu não quero saber que outros nomes elas sabem. Vinte e oito.", wait: "Se chamarem o seu, não olhe. Eu olhei.", thanks: "Silêncio a noite inteira. Dormi feito pedra. (pausa) …Uma hora eu assobiei, só pra ver. Nada respondeu. Que alívio. Que alívio, não é?" },
    ],
  },
  hortensia: {
    hello: "Ferreira de Trinta e Uma. A forja é o lugar mais quente da cidade, por isso tem sempre nove pessoas aqui e nenhum freguês.",
    fim: "Fiz um fogareiro de bolso. Hortênsia Número Um! Explodiu. O Número Dois também. O Três está ótimo, só não encoste.",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-alto", "pedra-refino-medio"], buys: true,
    quest: { id: "bloco-hortensia", title: "Ela contou", monster: "bloco-vivo", n: 18, nv: 42, xp: 381100, gold: 19000, item: ["pedra-refino-alto", 10], ask: "Conhece o costume? Quem passa põe uma pedra em cima da outra, pra dizer “estive aqui”. Eu pus a minha com oito anos. Bonito, né? Pois um dia a pilha chegou em cinco pedras, olhou em volta e DESCEU A SERRA. Andando! Pulando, na verdade, bum, bum, bum. Acho que cada pedra trouxe um pouquinho de quem pôs. É por isso que elas são tão teimosas. Quando cai em cima de você, ela desmonta, e fica um instantinho juntando os pedaços: é a hora. Dezoito. Se achar uma com um H riscado, traga.", wait: "Pule pra trás quando ela sumir pra cima. Depois é tudo seu.", thanks: "Dezoito! E isto aqui é… (vira a pedra, passa o dedo no H) Eu escrevia muito mal. Obrigada. Vai ficar aqui, do lado do fogo." },
  },
  hipolito: {
    hello: "Boticário. Dedo roxo, põe na água morna. Dedo preto, a gente conversa.",
    fim: "Ninguém perdeu dedo este mês. NINGUÉM! Contei todo mundo duas vezes. Acham que eu estou maluco.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "sineiro-hipolito", title: "Quem está tocando?", monster: "sineiro-gelo", n: 22, nv: 42, xp: 391400, gold: 18800, item: ["pocao-mana-m", 58], ask: "Sente. Escute. …Ouviu? Longe. Um sino. Não temos sineiro há quarenta anos. Ele era o meu irmão mais velho. Na Grande Neve ele tocou a noite inteira pra dar o rumo pra quem estava lá fora, e a corda gelou na mão, e a mão gelou na corda. Agora tem uma porção deles, um em cada sino da subida, e o toque mudou, moço: quem segue não acha a cidade. Acha as coisas que moram lá. Se você bater num e ele tocar, vem tudo que estiver perto. Derrube depressa. Vinte e dois.", wait: "Se ele já tocou, não corra: vire de costas pra uma parede e espere quem vem.", thanks: "Vinte e dois. (inclina a cabeça) Escute agora. …Está ouvindo? Isso. É o som de uma pessoa dormindo, na casa ao lado. Fazia quarenta anos." },
  },
  benvinda: {
    hello: "Estalagem do Cobertor. Três por cama, sopa à vontade, e se roncar eu mudo você pra perto do cavalo.",
    fim: "Devolveram os cobertores! Todos dobrados, na porta. Com cheiro de goblin, mas DOBRADOS.",
    quest: { id: "goblin-benvinda", title: "Cobertor é sagrado", monster: "goblin-neve", n: 32, nv: 40, xp: 300000, gold: 17800, item: ["pocao-vida-f", 34], ask: "Eu tinha sessenta e quatro cobertores. Cobertor aqui é dinheiro, é família, é TUDO. Na segunda sumiu um. Na terça, seis. Na quarta eu fiquei de tocaia com a frigideira, e o que eu vejo? Um goblin deste tamanhinho, de casaco vermelho, capuz e DOIS PARES DE MEIA MINHAS, puxando a coberta de um hóspede bem devagarinho pra não acordar. Com educação! Fiquei tão pasma que segurei a porta pra ele. Agora são um bando, com machadinha, que jogam de longe. Trinta e dois. E quero as meias.", wait: "Machado voa reto. Ande torto.", thanks: "Trinta e dois! E as meias? …Furadas. As duas. Ai, que ódio. (cheira) E lavadas? Eles LAVARAM as minhas meias?" },
    depois: [
      { id: "carrocas-benvinda", title: "Mercadoria", monster: "goblin-neve", n: 38, nv: 40, xp: 300000, gold: 22000, item: ["pedra-refino-alto", 10], ask: "As oito primeiras carroças pararam logo ali, depois do segundo degrau. A minha mãe estava na quinta. Tinha um baú com o enxoval, trinta anos de bordado, e o meu berço. Os goblins moram dentro das carroças agora. Eu não quero o baú, moço, baú é madeira. É que eles acendem fogo. Um dia queima. E aí vai ter sido de verdade, entende? Enquanto está lá, inteira, ela só está atrasada. Trinta e oito.", wait: "Se vir um berço com uma lua pintada, não encoste. Só me diga que viu.", thanks: "(enxuga a mão no avental, e o rosto na mão) Com a lua pra cima? …Está certo. É assim mesmo. Coma alguma coisa." },
    ],
  },
  valdomiro: {
    hello: "Faço trenó. Levo um dia pra fazer e três pra convencer alguém a subir nele.",
    fim: "Fiz um com freio. FREIO! Ninguém pensou nisso. Eu desci sorrindo. Parei no lago, mas sorrindo.",
    quest: { id: "gargula-valdomiro", title: "Encomenda do rei", monster: "gargula-passo", n: 24, nv: 41, xp: 345100, gold: 19400, item: ["essencia-alto", 9], ask: "O rei era homem prático. Disseram: “a avalanche tem medo de cara feia”. E ele mandou esculpir trezentas gárgulas e pôr uma em cada curva. O meu bisavô esculpiu quarenta! Aí a avalanche veio, olhou, e passou por cima. E elas ficaram com vergonha, moço. É o que eu acho. Vergonha de não ter servido. Quarenta anos de cara feia pro lado errado, até que uma virou o pescoço. Agora sobem e caem em cima do que se mexe, pra ver se dessa vez assusta. A sombra chega antes. Vinte e quatro.", wait: "Olhe pro chão, não pra cima. Se a sombra crescer, saia dela.", thanks: "Vinte e quatro! Uma tinha o nariz do meu bisavô, não tinha? Ele fazia todas com o nariz dele. Era um homem feio e muito honesto." },
    depois: [
      { id: "barba-valdomiro", title: "O que ficou com o casaco", monster: "barba-de-gelo", n: 1, nv: 45, xp: 548200, gold: 33000, item: ["essencia-pura-alto", 1], ask: "Tem um ogro diferente, no patamar do meio, perto do oeste. Barba branca até o joelho, e quando ele suspira a neve sobe do chão. É o irmão mais velho do guia. Na noite da Grande Neve ele ficou na porta da toca e viu o outro passar três vezes, procurando. Três! E não disse nada, nem “entra”, nem “eu ajudo”. Só puxou o casaco. Nunca mais entrou em casa. Está há quarenta anos em pé no mesmo lugar, moço, com o casaco na mão. Tire ele de lá. Por piedade ou pelo que for.", wait: "Ele aparece quando quer. Procure onde a neve sobe em vez de cair.", thanks: "(segura o casaco enorme) Está dobrado. Quem dobra um casaco desse tamanho? …Vou levar pro Honorato. Ele vai saber onde pendurar." },
    ],
  },
  amadeu: { hello: "Armazém. Guardo o que não cabe na mochila e o que não cabe na cabeça.", service: "armazem" },
  rosalina: { hello: "Suba antes que ele se enfie na neve de novo. Pra onde vai?", viagem: voa("vale") },
  adalberto: {
    hello: "Pro sul é a Floresta. Pra cima tem uma trenozeira que faz, e ela não tem medo de nada, o que me dá medo.",
    viagem: [{ to: "floresta", nome: "Marco Zero", cost: 150, chega: MARCO_V }, { to: "passo", nome: "Última Brasa", cost: 150, chega: BRASA_V, visto: "brasa" }],
  },
  tito: { hello: "O gigante segura a gente porque acha que a gente vai cair. Foi a minha vó que disse. Eu não ia cair, eu ia mostrar o meu dente mole!" },
  // ---- Última Brasa: a vila que não deixa apagar
  aristides: {
    hello: "É a mesma brasa daquela noite. Quatro cadeiras, quatro turnos, e ninguém levanta antes do outro sentar.",
    fim: "O Tito, lá de baixo, veio fazer um turno. Dormiu no segundo minuto. Deixei. A brasa também deixou.",
    quest: { id: "parados-aristides", title: "A fila", monster: "sineiro-gelo", n: 26, nv: 47, xp: 762400, gold: 23400, item: ["pocao-mana-m", 62], ask: "A minha mulher ia na frente da fila, porque tinha a melhor lanterna. Catorze pessoas, cada uma com a mão no ombro da outra. Ouviram o sino, foram pra lá, e ela parou pra ouvir de novo. Pararam todos. Estão lá ainda, no segundo patamar. Eu levo uma vela na lua nova. Só que os do sino se meteram na fila, moço, dois ou três, feito quem entra de penetra em enterro, e tocam. E ela está gelada, eu sei que está, eu não sou bobo. Mas o ombro dela vira. Um tiquinho. Toda vez que toca. Vinte e seis.", wait: "A da lanterna é ela. Não precisa dizer nada.", thanks: "Subi lá. Estava quieto. Fiquei até a vela acabar. O ombro não mexeu nem um pouco. (sorri) Agora sim ela está descansando." },
    depois: [
      { id: "velha-aristides", title: "A que ficou esperando", monster: "velha-do-passo", n: 1, nv: 47, xp: 707200, gold: 36000, item: ["reliquia-alto", 1], ask: "Tem uma velha andando por aí. Não é gelo, não é bicho: é gente. Era cozinheira da carroça nove. Desceu, tomou uma sopa, e disse que ia só buscar o xale. Isso faz quarenta anos, e ela não envelheceu um dia, porque o frio não deixa. Ela chama a nevasca, moço. Chama com a mão, como quem chama galinha. Acha que se nevar igual, igualzinho, aquela noite volta, e dessa vez ela grita mais cedo. Ela já soterrou dois dos nossos tentando. Eu fiz a sopa dela. Leve o recado: esfriou.", wait: "No terceiro patamar, pro leste. Quando a neve começar a cair de lado, é ela.", thanks: "(põe o xale na cadeira vazia, perto da brasa) Pronto. Achou o xale. Sente aí, Dona Amélia. O turno é seu." },
    ],
  },
  gertrudes: {
    hello: "Erva, poção e um pouco de verão. O verão não vendo.",
    fim: "Uma abelha! Entrou UMA abelha na estufa! De onde ela veio? Ninguém sabe! Dei um nome. Dei onze nomes.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "cascata-gertrudes", title: "Água que não corre", monster: "garra-branca", n: 30, nv: 46, xp: 675800, gold: 23800, item: ["pocao-vida-f", 37], ask: "Planta não bebe neve, bebe água. A nossa vinha da cascata, por um caninho. Aí a cascata parou, no meio da queda, com o barulho e tudo: dizem que o barulho ainda está lá dentro. Eu ia com um martelinho, todo dia, e trazia um balde de lasca. Agora tem umas garras-brancas morando atrás da cortina de gelo, e elas saem de dentro, moço, de DENTRO, sem quebrar! Eu bato o martelo e sai uma. Bato de novo, saem duas. Trinta. As minhas couves estão com sede e com medo, e eu também.", wait: "Uma de cada vez. Se saírem três, volte pro caminho e respire.", thanks: "Trinta! Ouça: (encosta uma lasca no seu ouvido) está ouvindo? Cachoeira! É daquela noite! …Vou regar as couves com isso. Vão crescer corajosas." },
  },
  abelardo: {
    hello: "Pouso do Turno: quatro camas, dezesseis pessoas. Ninguém nunca vê a própria cama vazia.",
    fim: "Botei uma cadeira grande na cozinha. Bem grande. Não é pra ninguém. É só que ficou bonito.",
    quest: { id: "salao-abelardo", title: "Lugar na mesa", monster: "ogro-serra", n: 28, nv: 48, xp: 862400, gold: 25800, item: ["pedra-refino-alto", 11], ask: "Lá no alto tem o salão deles. Mesa de pedra, caneca de balde, e uma cadeira na ponta que ninguém usa. Era a do nosso guia. Quando ele escolheu a gente, os irmãos tiraram o prato, mas não a cadeira. Veja que coisa: eles brigam, eles comem gente, e não sentam ali. Eu mandava pão pra lá, todo mês, pela Firmina. Mês passado desceram atrás dela. Queriam mais pão. Queriam o PADEIRO. Vinte e oito, moço, antes que resolvam vir buscar a receita.", wait: "Três na mesa, e a testada de um joga você no colo do outro. Lute perto da porta.", thanks: "Vinte e oito. E a cadeira? …Continua vazia? (balança a cabeça, sorrindo de lado) Família é um negócio esquisito." },
  },
  firmina: {
    hello: "Trenó pra Trinta e Uma. Dez minutos. Oito, se você não abrir os olhos.",
    viagem: [{ to: "passo", nome: "Trinta e Uma", cost: 150, chega: TRINTA_V }],
  },
  // ---- Maré Baixa (Salinas Mortas, 36 a 44): o porto que nunca fechou
  jurandir: {
    hello: "Mestre do Porto de Maré Baixa. Anuncio a preamar às seis e doze, duas vezes por dia. Nunca atrasei. Ela é que está atrasada.",
    fim: "Hoje anunciei a maré e veio um vento molhado. Durou três segundos. Anotei no livro. Letra tremida, mas anotei.",
    quest: { id: "encrostado-jurandir", title: "Todo mundo em terra", monster: "encrostado", n: 28, nv: 37, xp: 173715, gold: 13800, item: ["pocao-vida-g", 30], ask: "Moço, tenho aqui uma lista. Cento e quarenta e dois nomes, a tripulação inteira de onze navios, e do lado de cada nome um tracinho que quer dizer “embarcado”. Eles não desceram. Não é que morreram, veja bem: ninguém deu baixa! Continuam de turno. Levantam, puxam corda, consertam casco, e se alguém chega perto jogam sal, que é o que tem à mão. Eu preciso riscar esses nomes. Direito, um por um. Vinte e oito, nos cais e no Estaleiro. Diga a cada um: “pode ir, o mestre liberou”.", wait: "Você disse a frase? Tem que dizer a frase.", thanks: "Vinte e oito. (risca, devagar) O Tomé era meu cunhado. Dormia no turno. Dormiu cento e tantos anos em pé, o desgraçado, e ninguém descontou." },
    depois: [
      { id: "rainha-jurandir", title: "A última da lista", monster: "rainha-sal", n: 1, nv: 44, xp: 519400, gold: 31000, item: ["cinzel-medio", 2], ask: "Falta um nome, e esse não é tripulação. É passageira. Embarque marcado, bagagem despachada, e ela não subiu. Eu era menino, estava no cais. Vi o pai falar, vi ela dizer que não. Aí ela olhou pro mar e pediu, baixinho, com a maior educação deste mundo. Eu estava do lado, moço. Eu ouvi. “Que ninguém mais vá embora.” E ninguém foi. Nem o mar. Ela ainda está lá, na ponta do último cais, segurando a âncora do navio. Risque pra mim. Eu não consigo.", wait: "Ela não é má. Ela só não sabe soltar.", thanks: "(fica um tempo com a pena no ar) …Desembarcada. É isso que eu vou escrever. Desembarcada, com maré boa." },
    ],
  },
  veridiana: {
    hello: "Olho o oeste. É de lá que tudo volta, e quase nada devia.",
    fim: "Vi uma luz no farol ontem, piscando fora do compasso. Pisquei de volta. Agora a gente conversa.",
    quest: { id: "ferrao-veridiana", title: "Lança sem lanceiro", monster: "ferrao-sal", n: 24, nv: 37, xp: 173715, gold: 14200, item: ["pedra-refino-medio", 18], ask: "Sabe a Rampa dos Barcos? O povo ia lá buscar tábua. Agora vai um e volta meio. Tem uns de cristal, cor-de-rosa, bonitos que só. Nasceram onde a guarda do porto foi ferida naquela noite: o sal bebeu o sangue e quis saber como era ser soldado. O braço deles é a lança. Eles furam em linha reta, moço, só em linha reta, porque ninguém ensinou o resto. Ande de lado feito caranguejo. Vinte e quatro.", wait: "De lado! Quem anda pra trás só leva o furo mais devagar.", thanks: "Vinte e quatro, e você tem o mesmo número de furos de quando saiu. Aprendeu mais rápido que o meu irmão." },
    depois: [
      { id: "fenda-veridiana", title: "A beira", monster: "ferrao-sal", n: 26, nv: 37, xp: 173715, gold: 18800, item: ["essencia-medio", 22], ask: "A última água desceu por uma fenda, no oeste, lá no fim. Encoste o ouvido no chão daquela beira e dá pra ouvir ela embaixo, indo embora ainda. Os de cristal também escutam. Fizeram guarda em volta: ninguém entra, ninguém sai, igual a ordem que ouviram na última noite. Só que tem gente em Poço Doce que depende daquela água não parar de correr. Vinte e seis, dos da Fenda. E não caia. Ninguém nunca ouviu nada bater no fundo.", wait: "Encostou o ouvido? Eu também não consegui ir embora depois.", thanks: "Mandei o recado pro poço: “continua correndo”. A Conceição respondeu com uma caneca. Cheia! Está ali. Ninguém tem coragem de beber." },
    ],
  },
  leopoldina: {
    hello: "Ferreira. Faço prego, dobradiça e âncora, e este povo só me pede âncora. Pra quê? Pra quê, meu Deus?",
    fim: "Fiz um cata-vento com a sobra. Virou pro oeste e travou. Lubrifiquei, e ele travou de novo, virado pro oeste. Deixa.",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-alto", "pedra-refino-medio"], buys: true,
    quest: { id: "golem-leopoldina", title: "Peso morto", monster: "golem-sal", n: 18, nv: 38, xp: 209570, gold: 14600, item: ["pedra-refino-medio", 18], ask: "Está vendo aquele campo de âncora lá fora? Quarenta e uma. Na noite em que a água foi, cada capitão largou a sua, achando que o navio é que estava escapando. São minhas. Da minha avó, na verdade, mas ferro bom não vence. Quando eu fui buscar, a pilha de sal do lado levantou, olhou pra mim e SENTOU EM CIMA. De propósito! Dezoito desses brutamontes. E olhe: quando quebra, quebra em dois, e os dois ficam ofendidos.", wait: "Bata, espere quebrar, e aí bata em dobro. É igual pedra de carvão.", thanks: "Dezoito! Já puxei seis âncoras. Agora tenho quarenta e sete. …Não sei o que eu achei que ia acontecer." },
    depois: [
      { id: "cinzel-leopoldina", title: "Falta o nariz", monster: "mestre-cinzel", n: 1, nv: 44, xp: 519400, gold: 45000, item: ["cinzel-medio", 2], ask: "Minha família sempre foi de ferro. Os cinzéis da pedreira são nossos, do meu bisavô, têm um L no cabo. E tinha um freguês, Mestre Aurélio, o melhor que já houve. Esculpiu a mulher, os filhos, o vizinho, esculpiu o CACHORRO do vizinho! Só não se esculpia. Uma vez o meu bisavô perguntou. Ele disse: “eu não faço falta a ninguém lá em cima”. Pois as estátuas sentiram falta dele. Fizeram um. De memória, que memória de pedra é ruim, e ele saiu sem rosto, e agora esculpe o próprio há trinta anos e não acerta. Quando vê um rosto inteiro, fica... interessado. Traga os cinzéis de volta. E diga a ele que fez falta, sim.", wait: "Se ele pedir pra ficar de perfil, não fique.", thanks: "Os cinzéis. Com o L. (vira um na mão) Sabe o que eu vou fazer? Um rosto. De ferro, que é o que eu sei. Vai ficar feio. Vai ficar inteiro." },
    ],
  },
  salustiano: {
    hello: "Boticário. Aqui ninguém adoece de coisa molhada. É só tosse, sede e saudade, e pra duas eu tenho vidro.",
    fim: "Consegui tirar o sal de um copo d'água. Levei onze dias. Bebi em pé, sozinho, e bati palma.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "olho-salustiano", title: "Alguém está olhando", monster: "olho-vidro", n: 22, nv: 39, xp: 248330, gold: 14400, item: ["pocao-mana-m", 52], ask: "O senhor conhece boia de pesca? Uma bola de vidro na rede, dessas verdes. Passa a vida olhando pra cima, esperando a maré. Pois a maré foi, e elas ficaram ali no seco, olhando, olhando… até que uma piscou. É ÓTICA, moço, é ciência: muito tempo de olhar vira olho. O raio que sai dali é o sol de cem verões guardado. Preciso de lente pra moer remédio, e aquela é a melhor do reino. Vinte e dois. Saia da frente antes que brilhe.", wait: "Se ela arregalar, ande. Não discuta com quem está arregalado.", thanks: "Vinte e dois! Montei uma na janela. Agora sei a hora, o tempo e quem do outro lado da rua não lava a mão." },
  },
  anastacia: {
    hello: "Estalagem da Preamar: cama seca, sopa, e uma janela virada pro oeste que ninguém pede pra trocar.",
    fim: "Dormiu um casal em lua de mel. Perguntaram onde era a praia. Eu disse: “é aqui”. Ficaram uma semana!",
    quest: { id: "diabrete-anastacia", title: "Mais que a conta", monster: "diabrete-seco", n: 38, nv: 38, xp: 209570, gold: 13400, item: ["pocao-vida-g", 30], ask: "Tenho peixe no Varal desde o tempo da minha bisavó. Peixe bom, seco, eterno. Eu conto toda semana, porque é tudo que eu tenho pra servir. Quatrocentos e doze. Quatrocentos e nove. TREZENTOS E NOVENTA. Tem uns capetinhos de chapéu de concha roubando, magros, coitados, secaram no sol e a fome secou junto e ficou maior que eles! Se fosse um eu dava sopa. São um monte, moço, e mordem em quem já está mordido. Trinta e oito.", wait: "Não ande com cheiro de sopa. …Você está com cheiro de sopa.", thanks: "Trinta e oito! Contei o peixe: quatrocentos e doze. Tinha um a mais, com um bilhete: “desculpa”. A letra é horrível. Pus um prato lá fora." },
  },
  dionisio: {
    hello: "Faço vela. Sem vento serve de cortina, sem navio serve de lençol. Mas é vela, e eu costuro como vela.",
    fim: "Uma delas veio ontem, ficou na porta, passou a mão no pano novo. Eu continuei costurando. É preciso ter modos.",
    quest: { id: "viuva-dionisio", title: "Pano molhado", monster: "viuva-cais", n: 24, nv: 38, xp: 209570, gold: 15000, item: ["essencia-medio", 18], ask: "As noivas vinham aqui encomendar véu. Do mesmo pano da vela, era costume: pro marido reconhecer de longe, na volta. Eu costurei os últimos dezenove. Na noite da maré elas estavam no cais, todas, de véu, acenando… e não desceram o braço nunca mais. Hoje andam por aí sem encostar no chão. O que me dói é que elas sentem quem está machucado, e correm, moço, CORREM pra ajudar. Só que esqueceram como é que ajuda. Vinte e quatro, no Farol e no Sino. Com respeito.", wait: "Cure-se antes de chegar perto. Quem não sangra, elas só olham.", thanks: "Vinte e quatro. Uma deixou o véu cair na sua sela, sabia? É ponto meu. Olhe aqui a barra. Eu era bom." },
    depois: [
      { id: "capitao-dionisio", title: "Quem prometeu voltar", monster: "capitao-vela", n: 1, nv: 41, xp: 324800, gold: 23500, item: ["essencia-pura-medio", 2], ask: "Dezenove véus, e só um noivo que levantou do sal. O capitão. Anda pelo meio do canal, entre as boias, com a minha vela amarrada nas costas, a de listra vermelha, procurando o navio dele. O navio está encostado aqui no cais da cidade! A doze braças da minha porta! Eu gritei, acenei, acendi fogueira. Ele não olha pra terra. Marinheiro bom não olha pra terra na hora de zarpar. Faça ele parar, moço. Do jeito que der.", wait: "Ele passa perto do meio do canal. Aparece quando quer, feito vento.", thanks: "(desdobra a vela) Tem uma casinha bordada no canto. Não fui eu que bordei. Foi ela." },
    ],
  },
  evaristo: { hello: "Alfândega! Nada entra sem carimbo. O senhor pode deixar aqui o que quiser, que daqui também não sai.", service: "armazem" },
  marinalva: { hello: "Ele pousa, lambe o chão e quer ir embora. Eu entendo. Pra onde?", viagem: voa("vale") },
  cesario: {
    hello: "Pro leste é Ferrovale, pro oeste é Poço Doce. No meio é tudo mar, então levante os pés.",
    viagem: [{ to: "ferrovale", nome: "Bocaferro", cost: 150, chega: BOCAFERRO_V }, { to: "salinas", nome: "Poço Doce", cost: 130, chega: POCO_V, visto: "pocodoce" }],
  },
  miuda: { hello: "Se eu encostar a concha no ouvido, ela faz “fshhh”. O meu avô encosta e chora. A minha deve estar quebrada, porque é legal!" },
  // ---- Poço Doce: a vila de uma água só
  conceicao: {
    hello: "Um poço, trinta e uma bocas. A conta fecha porque ninguém mente. Está com sede?",
    fim: "A água subiu dois dedos. Não contei pra ninguém. Estou contando pra você.",
    quest: { id: "procissao-conceicao", title: "Vinte e três", monster: "viuva-cais", n: 28, nv: 42, xp: 391400, gold: 19400, item: ["pocao-mana-m", 58], ask: "No primeiro ano, vinte e três daqui saíram a pé pro norte, com lanterna e trouxa, pra pedir a ela que devolvesse o mar. A minha mãe ia na frente. Andaram a noite toda. De manhã estavam lá, no meio do caminho, brancos, com o pé no ar. O sal pegou o passo pela metade. Eu ia todo domingo tirar o pó da mãe. Agora não consigo: as do véu acharam a procissão e entraram na fila, e não deixam ninguém chegar perto. Vinte e oito, moço. E se passar por uma de lenço, com a mão estendida… dê um oi.", wait: "Não toque em ninguém da fila. Eles quebram fácil, e eu conto.", thanks: "Fui lá. Tirei o pó. Vinte e três, todos inteiros. Ela estava com uma concha na mão estendida. Não estava antes. Foi você?" },
    depois: [
      { id: "riso-conceicao", title: "Quem está rindo", monster: "riso-seco", n: 1, nv: 43, xp: 428400, gold: 26500, item: ["reliquia-medio", 1], ask: "De noite alguém ri. Não aqui: lá fora, no escuro, perto da ilha. Uma risada seca, comprida, de quem achou graça há muito tempo e não consegue parar. O menino do Ubaldo riu junto semana passada, e só parou de manhã, chorando. É um capetinha daqueles, moço, um só, que chegou no sino na hora em que a água estava indo embora, e achou aquilo a coisa mais engraçada do mundo. Eu passei a vida tentando entender a piada. Vá lá e acabe com ela.", wait: "Se der vontade de rir, morda a manga.", thanks: "Escute. …Nada. Faz tanto tempo que eu não ouvia nada. Que silêncio bom. (ela ri, baixinho, e tampa a boca)" },
      { id: "esteio-conceicao", title: "Pode baixar os braços", monster: "esteio", n: 1, nv: 45, xp: 591200, gold: 47500, item: ["cinzel-medio", 3], ask: "O poço tremeu ontem. A água fez um anel. Eu sei o que é, só não digo aos outros. Debaixo desta areia tem um homem de sal, do tamanho de uma igreja, com os braços pra cima. Fizeram ele pra segurar o teto, e em cima do teto estava o mar. Duzentos anos! Na noite em que a água foi embora, todo mundo correu, e o último a subir escreveu na placa: “desculpa”. Era o meu avô. Ninguém disse a ele que podia parar. Ele sente que ficou leve, e não entende, e tem medo de soltar. Toda vez que troca de perna, a vila balança. Eu tenho trinta e uma pessoas aqui em cima, meu filho. Vá até lá e faça com que ele descanse. Alguém tem que dizer obrigado.", wait: "Quando ele baixar os braços, o teto começa a cair atrás de você. Continue andando.", thanks: "(o anel na água do poço vai sumindo) ...Parou. Ouviu como ficou quieto? Duzentos anos, e a gente nunca tinha ouvido o silêncio." },
    ],
  },
  iracema: {
    hello: "Erva, poção e alface. A alface não vendo. Mas pode olhar.",
    fim: "Nasceu um tomate. UM. Fizemos festa, com discurso. Ninguém quis comer. Está ali na almofada.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "ilha-iracema", title: "Terra boa", monster: "encrostado", n: 32, nv: 40, xp: 300000, gold: 18000, item: ["pocao-vida-g", 34], ask: "Aqui a terra é de balde. Cada punhado veio da Ilha do Padre, o único lugar que o sal respeitou. O padre plantou uma figueira na véspera e mandou o sal ficar longe, dizem, com aquele dedo dele. Eu ia lá de carrinho toda terça. Agora a ilha está cheia de marinheiro encrostado! Foram à missa, moço. Estão lá, sentadinhos, esperando o padre começar, e o padre está de joelhos e é de sal. Trinta e dois. Eles não vão sair antes do “amém”.", wait: "Leve um pouco de terra no bolso, na volta. Todo mundo aqui faz isso.", thanks: "(cheira a terra) Tem minhoca. TEM MINHOCA! Ubaldo, vem ver! Traz a caneca boa!" },
    depois: [
      { id: "lustre-iracema", title: "Trinta domingos", monster: "lustre-mor", n: 1, nv: 44, xp: 519400, gold: 45000, item: ["cinzel-medio", 1], ask: "Minha mãe casou lá embaixo. Na capela de sal! Desceu de vestido branco pela escada de corda, cento e oitenta degraus, com o meu pai rezando em cada um. Ela contava do lustre. Mil cristais, cortados um por um, trinta domingos de trabalho, e quando acendiam as velas as paredes acendiam junto, por dentro. “Parecia que a gente estava dentro de uma lua.” Ninguém mais subiu pra acender. Então ele desceu pra ver por quê. Anda na capela com as velas nas pernas, e qualquer coisa que se mexa ele acha que é a missa começando. Apague com jeito, por favor. É a única coisa bonita que este lugar já teve.", wait: "Ele despenca do teto. A sombra dele chega primeiro.", thanks: "Trouxe um cristal? Pra mim? (põe na janela; a parede inteira se enche de pontinhos) ...Ela tinha razão." },
    ],
  },
  ubaldo: {
    hello: "Pouso da Caneca. A cama é um bote, a coberta é uma vela, e a sopa é um milagre, porque eu não sei cozinhar.",
    fim: "Botei um olho daqueles na cozinha. Ele chora com a cebola. Me sinto acompanhado.",
    quest: { id: "funil-ubaldo", title: "O centro", monster: "olho-vidro", n: 26, nv: 41, xp: 345100, gold: 18600, item: ["essencia-medio", 22], ask: "O último redemoinho girou até a última gota e ficou lá, parado, feito caracol. Meu menino foi brincar de seguir a volta, de fora pra dentro. No meio tinha três daquelas bolas de vidro, olhando uma pra outra. Quando ele chegou, viraram as três. Voltou cego por uma tarde e feliz por uma semana: disse que viu o mar. De verdade, com onda, com cheiro. Eu não durmo desde então, moço, porque eu queria ir ver também. Vinte e seis, antes que eu vá.", wait: "Não fique no meio. No meio elas te mostram, e aí você não quer sair.", thanks: "Quebrou todas do meio? …Viu? Ele disse que tinha gaivota. Tinha gaivota?" },
    depois: [
      { id: "sereno-ubaldo", title: "O cavalo que subiu", monster: "cabrestante", n: 1, nv: 43, xp: 459800, gold: 42000, item: ["cinzel-medio", 1], ask: "Meu avô era cocheiro da pedreira. Não de rua: de baixo. Os cavalos desciam com três anos e puxavam o cabrestante até ficar cegos de escuro, em volta, em volta. O dele se chamava Sereno. Dezenove anos. Meu avô pintou um pedaço de céu na parede, na altura do olho, com pássaro e tudo, que ele nunca soube desenhar pássaro. Quando enfim subiram o Sereno, ele ficou parado na porta até anoitecer, olhando. Pois o cabrestante ainda roda, moço! Sem cavalo. Dá pra ouvir pela Fenda, de noite. Ele aprendeu a puxar e não sabe que acabou, e quem chega perto vai pra ponta da corda. Pare essa roda. Pelo Sereno.", wait: "A boca fica do lado da Fenda de Salmoura. Quando a corda esticar, corra pra trás dele.", thanks: "Parou? De rodar? (enxuga a sopa que não derramou) ...Hoje tem sopa pra você. Está ruim, mas tem." },
    ],
  },
  otaviano: {
    hello: "Levo doze barris e trago doze barris. No meio eu penso na vida, que também derrama.",
    viagem: [{ to: "salinas", nome: "Maré Baixa", cost: 130, chega: MARE_V }],
  },
  // ---- Marco Zero (Floresta Funda, 32 a 40): a cidade dos medidores
  leopoldo: {
    hello: "Medidor-Mor da Coroa. Estou quase acabando. Estou quase acabando há dezenove anos.",
    fim: "Mandei o mapa. Desenhei uma árvore no meio e escrevi “aqui não”. A Coroa pagou.",
    quest: { id: "galhudo-leopoldo", title: "Reta", monster: "galhudo", n: 28, nv: 33, xp: 85140, gold: 11600, item: ["pocao-vida-g", 45], ask: "O trabalho é simples: finca uma estaca aqui, outra ali, estica a corrente e lê. O problema é que a árvore do meio ANDOU. Eu perguntei por escrito à Coroa se devia medir até onde ela estava ou até onde ela está. Responderam “sim”. Preciso de uma reta, moço, uma só, da Estaca Um até a cova. Os magros de galho seco não me deixam. Vinte e oito, e eu consigo a minha reta.", wait: "Eu tinha uma reta aqui. Era esta. Está vendo? Agora é uma curva com esperança.", thanks: "Vinte e oito! Estiquei a corrente e deu trezentos e doze metros. Estou emocionado. Vou medir de novo só pra ouvir." },
    depois: [
      { id: "galhada-leopoldo", title: "O pedaço em branco", monster: "galhada", n: 1, nv: 40, xp: 300000, gold: 27000, item: ["cinzel-medio", 2], ask: "Dezoito mapas, e em todos o mesmo buraco no norte. O senhor sabe o que se escreve num buraco? Eu também não sabia, então escrevi “bosque”. A minha mestra foi lá medir de verdade. Voltou o chapéu dela, com uma flor cor-de-rosa dentro. Tem alguma coisa de pé naquela clareira, e o resto todo está de pé porque aquilo levantou primeiro. Eu não quero o senhor morto. Eu quero saber que altura tem.", wait: "Se der pra medir de longe, meça de longe. Se não der, corra de perto.", thanks: "Que altura tinha? …Não. Não me diga. Deixe eu escrever só isto: “chegou alguém”." },
    ],
  },
  severa: {
    hello: "Guardo o muro. Do lado de lá tem floresta, e do lado de cá também tem, mas essa eu conheço.",
    fim: "Hoje uma delas passou longe, devagar. Acenei. Acho que foi vento.",
    quest: { id: "troll-severa", title: "Inquilino", monster: "troll-raiz", n: 20, nv: 35, xp: 118040, gold: 13200, item: ["pedra-refino-medio", 16], ask: "Quando uma árvore de setecentos anos resolve sair, sobra um buraco com sala, quarto e despensa. Troll não constrói, troll OCUPA. A Cova do Troll fica a um quilômetro da minha cama, moço, e ele ronca. Eu não ligo pra ronco. Ligo é que quando apanha um pouco ele acorda de vez, e aí não tem muro. Vinte. Batam depressa no fim.", wait: "Conte até três depois que ele gritar. Se chegar no três, já conto o senhor como vivo.", thanks: "Vinte covas pra alugar. Vou pôr uma placa: “só gente”." },
    depois: [
      { id: "goela-severa", title: "Quem ensinou a andar", monster: "tronco-vivo", n: 18, nv: 35, xp: 118040, gold: 16000, item: ["essencia-medio", 20], ask: "Sabe o que me assusta? Não são os que andam. São os que ensinam. Fui até o Berçário uma noite, de rastro: os grandões ficam em roda, uma pequena no meio, e quando ela cai eles esperam. Não ajudam. Esperam. Eu tenho dois filhos, e aquilo eu entendi inteiro. Mas o último passo que uma delas deu foi por cima do telhado do Leopoldo. Dezoito dos grandes.", wait: "Não mexa com as pequenas. Isso eu não pedi.", thanks: "Dezoito. As pequenas ficaram na beira do mato me olhando. Vou guardar uma cova vazia pra elas brincarem." },
    ],
  },
  heraldo: {
    hello: "Corrente de medir: mil e duzentos elos, todos iguais. Se um sai maior, o reino fica torto.",
    fim: "Fiz um elo torto de propósito e pus no meio. O Leopoldo achou em quatro minutos. Quatro!",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true,
    quest: { id: "tronco-heraldo", title: "A serra do meu irmão", monster: "tronco-vivo", n: 14, nv: 35, xp: 118040, gold: 12800, item: ["pedra-refino-medio", 14], ask: "Eu fiz uma serra pro meu irmão. Aço bom, dois punhos, o nome dele num, o meu no outro. Ele estava no meio do corte quando a árvore levantou. Com a serra dentro! Ele veio correndo com um punho na mão. O dele. O meu continua lá, andando por aí, enferrujando na chuva. Os troncos vivos ficam na Serra Esquecida. Quatorze, e escute: um deles range diferente.", wait: "Um range de madeira. O outro é de aço. Eu fiz, eu reconheço.", thanks: "É ela! …Ela cresceu em volta. A madeira abraçou o aço. Vou deixar assim. Pendura ali, em cima da porta." },
  },
  eustaquio: {
    hello: "Musgo no corte, casca na febre, e um banho. O banho não cura nada, mas eu peço.",
    fim: "O lodo do poço deu flor. Botei num copo. Ele me olha.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "lodo-eustaquio", title: "Ele se cura, eu quero saber como", monster: "lodo-musgo", n: 30, nv: 33, xp: 85140, gold: 11800, item: ["pocao-vida-g", 50], ask: "Reparou que o lodo, quando encosta numa árvore, fecha a ferida? Eu reparei. Estudei seis anos pra curar um corte em nove dias, e uma POÇA cura em três segundos encostando a testa num pau. Já encostei. Fiquei com a testa verde. O segredo está nele, então me traga trinta, um pouquinho de cada. E puxe pro limpo antes, que perto do tronco o senhor fica lá até a noite.", wait: "Trouxe? Não aperte o vidro. Ele aperta de volta.", thanks: "Trinta! Misturei, passei no dedo, encostei na árvore e… nada. Aí pedi licença. E fechou. A receita é pedir licença, moço. Seis anos de estudo." },
  },
  generosa: {
    hello: "Estalagem do Metro e Meio. É o tamanho da cama. Mediram três vezes, e ela encolheu nas três.",
    fim: "Ontem um hóspede dormiu a noite inteira. Fui ver se estava vivo. Estava. Que luxo!",
    quest: { id: "sombra-generosa", title: "Hóspede que não paga", monster: "sombra-mato", n: 26, nv: 34, xp: 104635, gold: 12600, item: ["pocao-mana-m", 50], ask: "O quarto três tem uma sombra. Todo quarto tem, eu sei, mas aquela não é de nada: não tem cadeira, não tem cabide. Ela só fica ali, com dois olhinhos, no canto onde tinha um carvalho antes de eu construir. O carvalho foi embora e ninguém avisou ela! Dessa eu tenho pena, e já ponho um prato. O problema são as outras, no Sombra Sem Árvore e no Biombo, que não têm pena de ninguém. Vinte e seis.", wait: "Se dois olhinhos piscarem no quarto três, é a minha. Essa não conta.", thanks: "Vinte e seis! A do quarto três saiu do canto hoje. Dormiu embaixo da mesa. Acho que gosta de sopa." },
  },
  gaudencio: {
    hello: "Eu talho o marco, eles levam, ele volta. Já é o terceiro número sete que eu recebo.",
    fim: "Talhei um sem número. Esse ficou. Está ali fora, feliz.",
    quest: { id: "vigia-gaudencio", title: "Quem fez o olho", monster: "vigia-pedra", n: 22, nv: 34, xp: 97155, gold: 13000, item: ["essencia-medio", 14], ask: "Olhe a minha mão. Trinta marcos, trinta números, e nem um olho: eu não sei fazer olho! Aí no quarto dia o número onze me encarou. A pedra aqui é velha, moço, ela já estava olhando antes de eu cortar. Eu só abri a janela. Agora elas flutuam por aí, e quem é olhado anda como quem anda dentro d’água. Vinte e duas. Eu mesmo faria, mas elas me chamam de pai. Não com a boca. Você entende.", wait: "Não encare de volta. Ninguém ganha de pedra em ficar sério.", thanks: "Vinte e duas. Uma delas trouxe o próprio número, na boca, direitinho. Eu… ah, deixa. É poeira. É pedreiro, tem poeira." },
    depois: [
      { id: "musgo-gaudencio", title: "O que o musgo cobriu", monster: "musgo-velho", n: 1, nv: 37, xp: 165020, gold: 20500, item: ["essencia-pura-medio", 2], ask: "Lembra que eram trinta marcos? Um é o Zero. Vinte e oito eu já contei. Falta um. O Trinta está no lugar dele, então falta… falta o Um, moço. O primeiro que eu fiz na vida, torto, que a minha mulher riu. Dizem que tem um lodo velho, muito velho, que anda perto da picada, ao norte. Que não derrete. Que tem alguma coisa dura no meio. É o meu Um. Me traga ele.", wait: "Ele demora a aparecer. Eu também demorei a perceber.", thanks: "Olhe só. “Um.” Está torto mesmo. Ela tinha razão, ela sempre tinha. Vai ficar na minha janela, virado pra dentro." },
    ],
  },
  ambrosio: { hello: "Corrente nova, corrente velha, corrente que mede errado e a gente não teve coragem. A sua coisa fica nesta prateleira aqui.", service: "armazem" },
  tomazia: { hello: "De cima, a floresta se mexe. Parece vento. Não estava ventando.", viagem: voa("vale") },
  nicanor: {
    hello: "Levo, sim. Se a estrada estiver onde eu deixei.",
    viagem: [{ to: "breu", nome: "Boa Volta", cost: 110, chega: BOAVOLTA_V, visto: "volta" }, { to: "floresta", nome: "Fala Baixa", cost: 110, chega: FALA_V, visto: "fala" }],
  },
  tico: { hello: "Eu ensinei uma mudinha a brincar de estátua. Ela ganha sempre!" },
  // ---- Fala Baixa: o vilarejo em volta da árvore que não levantou
  silverio: {
    hello: "(sussurrando) Tire o sapato. Obrigado. Elas sentem a bota.",
    fim: "(sussurrando) Uma das minhas deu um passo hoje. Eu não vi. Mas o buraquinho estava lá.",
    quest: { id: "bercario-silverio", title: "Uma por uma", monster: "galhudo", n: 34, nv: 37, xp: 182410, gold: 15200, item: ["pocao-vida-g", 55], ask: "(sussurrando) Meu avô era lenhador no Breu. Estava lá no dia em que caiu a Mãe. Dizem que levou três dias pra parar de cair, e ele levou a vida inteira. Aí ele contou quantas tinha derrubado. Duas mil trezentas e doze. Veio pra cá com um saquinho. Eu planto as dele, agora. Só que os magros pisam. Eles não são ruins, eles só não olham pra baixo, porque quem levantou seco tem raiva do chão. Trinta e quatro, moço, dos do Berçário e do Ninho. Eu pedi pra eles primeiro. Eu sempre peço.", wait: "(sussurrando) Mais baixo. Isso. Assim ela dorme.", thanks: "(sussurrando) Duas mil e cinco. Está vendo aquela ali, miudinha? É da sua conta agora. Escreva um nome na plaquinha." },
    depois: [
      { id: "dama-silverio", title: "A que ele não derrubou", monster: "dama-da-raiz", n: 1, nv: 39, xp: 238780, gold: 24000, item: ["cinzel-medio", 1], ask: "(sussurrando) Meu avô deixou uma em pé. Uma só. Era cor-de-rosa, e ele desceu o machado e disse “você não”. Quando a floresta levantou, ela levantou também, e foi atrás dele. Ele já tinha morrido. Ela não sabe disso. Anda por aí, perto da Mesa de Pedra, e prende todo homem que passa pela raiz, pra olhar o rosto. E solta. Ou não solta. Não é dele que ela está com raiva, moço, eu acho que é saudade, mas o último ficou preso nove dias.", wait: "(sussurrando) Diga que ele falava nela. Não sei se adianta. Diga.", thanks: "(sussurrando) Parou de andar? …Vou plantar a semente dela ao lado dele. Com uma plaquinha só." },
    ],
  },
  jacira: {
    hello: "(baixinho) Semente, poção e chá de casca. A casca foi dada, não foi tirada. Pode perguntar.",
    fim: "(baixinho) A avó respondeu. Eu pus o ouvido na porta e ela estalou duas vezes. Duas é sim.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "jardim-jacira", title: "Tapete", monster: "lodo-musgo", n: 32, nv: 34, xp: 104635, gold: 14200, item: ["pocao-mana-m", 55], ask: "(baixinho) Semente quer chão macio. O melhor chão da floresta é o Jardim de Musgo, e quem mora nele são os lodos. Não são maus, são FOFOS, e esse é o problema: a semente que eu ponho lá, eles sentam em cima. Quatro anos de semente, sentada! Ali não tem árvore perto, então não se curam. Trinta e dois. E se achar um saquinho amarrado de vermelho, é meu, do primeiro ano, eu ainda tenho esperança.", wait: "(baixinho) Não pule de volta. Eles acham que é brincadeira.", thanks: "(baixinho) O saquinho! Brotou DENTRO. Tem um ano de raiz dando volta. Que teimosa. Essa vai longe." },
  },
  cece: {
    hello: "(escreve num papel) “Quarto, sopa, silêncio. Os três pelo preço de dois.”",
    fim: "(escreve) “Ontem ri alto. A avó riu também. Caiu uma folha.”",
    quest: { id: "casa-cece", title: "Ela não volta pra jantar", monster: "sombra-mato", n: 30, nv: 39, xp: 257890, gold: 14800, item: ["essencia-medio", 18], ask: "(escreve depressa) “A Agrimensora era minha irmã. A casa dela fica a oeste daqui. Um dia ela pôs a mesa, abriu a janela, e uma árvore passou POR DENTRO DA SALA. Passou, parou e ficou. Ela achou bonito! Continuou morando. Depois saiu pra medir a clareira do norte e deixou a sopa no fogo.” (vira a folha) “Hoje quem mora lá são as sombras. Trinta. Não apague a luz da mesa. Fui eu que acendi.”", wait: "(escreve) “A luz ainda está acesa?”", thanks: "(lê, dobra o papel, guarda no avental) (fala, bem baixinho) Obrigada." },
  },
  aristeu: {
    hello: "Forrei a roda com lã. Eu não faço barulho, a carroça não faz barulho, e o cavalo eu pedi.",
    viagem: [{ to: "floresta", nome: "Marco Zero", cost: 110, chega: MARCO_V }],
  },
  // ---- Bocaferro (Minas de Ferrovale, 40 a 48): a cidade da Liga, do lado de fora do portão
  onofre: {
    hello: "Fiscal da Liga de Ferrovale. A mina está fechada pra manutenção. A manutenção faz três anos.",
    fim: "Paguei a multa. Eles deram recibo.",
    quest: { id: "turno-onofre", title: "Hora extra", monster: "goblin", n: 30, nv: 41, xp: 345100, gold: 15800, item: ["pedra-refino-alto", 8], ask: "Eu fui lá com o talão, multar todo mundo. Cavando sem licença, sem capacete, sem recibo. O goblin olhou o talão, tirou o dele do bolso e me multou primeiro. Por atraso! Aí o sino deles tocou, e ele tinha razão. Isso não pode ficar assim. Trinta, na Lavra Rasa e na Pilha de Refugo, e eu recupero a minha autoridade.", wait: "Eles têm um sino. Um sino! Quem deu um sino a eles?", thanks: "Trinta. Vou lançar como “rescisão”. O outro talão, o deles, você viu? A letra é melhor que a minha." },
    depois: [
      { id: "broca-onofre", title: "Onde se desliga", monster: "broca", n: 1, nv: 48, xp: 873600, gold: 46000, item: ["cinzel-alto", 1], ask: "Vou lhe contar e você não ouviu de mim. A guerra dobrou a encomenda, e a Liga mandou fazer uma máquina que cavasse sozinha. Fui eu que assinei o recebimento. Na nota tinha um item, “alavanca de parada, uma unidade”, e do lado, com a letra do construtor: “entregue depois”. Não entregou. Ela está na cratera, ao norte, dando voltas, porque ali não tem mais pra onde. O caixote da praça é a segunda. Ninguém abre. Faça a primeira parar.", wait: "A alavanca existe. Ele pôs atrás, onde ninguém ia procurar, porque estava com vergonha.", thanks: "Está quieto. Escute só. Trinta anos eu durmo com barulho de mina, e hoje não vou conseguir dormir." },
      { id: "carvao-onofre", title: "Zero sacas de carvão", monster: "fornalho", n: 1, nv: 46, xp: 675800, gold: 49500, item: ["pedra-refino-alto", 12], ask: "Três anos de relatório, e na linha do carvão está escrito zero. Zero! E a fornalha acesa. Eu achei que era fraude, e que fraude boa. Aí me deixaram ler a planta: tem um cano, de cobre, de quarenta passos, que desce e não diz pra onde. Quem cuida da boca dele hoje não é gente nem goblin. Veio pelo calor e ficou com o emprego. Fica no segundo andar dos Poços. Tire ele de lá, que eu quero ver o que tem do outro lado do cano.", wait: "Ele puxa o ar da sala. Corra pro outro lado e desvie do carvão.", thanks: "O cano está quente e a fornalha está sozinha. Então o calor não era dele. Eu assinei isso também, não assinei?" },
    ],
  },
  ivone: {
    hello: "Capitã do Portão. Ele abre pra fora, então eu guardo do lado de dentro.",
    fim: "Comprei um apito. Soprei uma vez. Ninguém veio. Preciso conversar com a minha tropa.",
    quest: { id: "apito-ivone", title: "O apito", monster: "goblin-feitor", n: 22, nv: 43, xp: 449300, gold: 18600, item: ["essencia-alto", 9], ask: "Goblin sozinho é um problema do tamanho de um goblin. Aí um de chapelão sopra um apito, e vêm seis, correndo, na ordem certa e sem se empurrar. Os meus soldados nunca fizeram isso! Tirando os de chapelão, o resto para e fica olhando um pro outro. Vinte e dois. Tem dois na Torre do Poço, que brigam entre si, comece por lá.", wait: "Ele sopra duas vezes. Na primeira dá tempo.", thanks: "Ontem eles vieram até o portão, sem apito, olharam e foram embora. Um acenou. Eu acenei também, não sei por quê." },
    depois: [
      { id: "fumaca-ivone", title: "Fumaça no lado errado", monster: "escoriano", n: 24, nv: 46, xp: 664900, gold: 25800, item: ["pedra-refino-alto", 10], ask: "Fumaça de forno sobe reta. Essa do norte sobe, para e muda de lugar. Mandei um batedor. Voltou sem sobrancelha e disse que era um lagarto, com asa, do tamanho de um bezerro, e que o bicho tinha SOLUÇADO nele. Um só solta uma baforada. Eu contei doze baforadas ontem. Vinte e quatro, na Ninhada e no Cinzeiro, antes que eles aprendam a voar por cima do meu portão.", wait: "Quando ele encher o peito, não fique admirando.", thanks: "Meu batedor quer saber se sobrancelha cresce de novo. Cresce, não cresce?" },
    ],
  },
  zuleica: {
    hello: "A Liga mandava ferro, eu batia. Agora ninguém manda, e eu bato assim mesmo, pra não esquecer.",
    fim: "Consertei a grade. Pus de volta na janela. A janela fui eu que fiz também.",
    service: "refino", sells: ["martelo-desmanche", "pedra-refino-alto", "pedra-refino-medio"], buys: true,
    quest: { id: "golem-zuleica", title: "Ferro que anda", monster: "golem-ferro", n: 20, nv: 42, xp: 391400, gold: 18200, item: ["pedra-refino-alto", 9], ask: "Está vendo aquela pilha de lingote na praça? Não vende. O comprador era a guerra, e a guerra cansou. Agora pense: sem ninguém pedir, os goblins juntam a sucata, montam de volta e o ferro sai ANDANDO. O do Britador eu reconheci. A perna direita é a minha primeira grade de janela. Vinte, e me traga um pedaço da perna.", wait: "Bata e saia. Ele demora a lembrar que tem braço.", thanks: "É ela! Olha a solda torta. Eu tinha quinze anos." },
    depois: [
      { id: "veio-zuleica", title: "Quem comeu o ferro", monster: "mil-rebites", n: 1, nv: 47, xp: 762400, gold: 52000, item: ["essencia-alto", 12], ask: "Olhe este lingote. Agora olhe a marca. Isso não é martelo, é dente. O melhor veio da serra passava embaixo da minha bigorna, e desde o inverno ele está encolhendo. Desci até onde me deixaram: a parede está lisa, lambida. Tem um bicho lá, comprido, de perna que não acaba, e ele troca de casca cada vez que engorda. No fundo do segundo andar dos Poços. Se deixar, ele come a serra e depois vem comer a grade.", wait: "Quando ele entrar no chão, olhe qual monte solta pó primeiro.", thanks: "Trouxe a pinça! Olhe o fio disso. Trinta anos batendo ferro e quem faz o melhor aço é uma lacraia." },
    ],
  },
  dorival: {
    hello: "Tosse de mina eu trato com mel. Queimadura, com paciência. Susto, com os dois.",
    fim: "A dona Zoraide ouviu o próprio relógio hoje e chorou.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "morcegos-dorival", title: "Ouvido", monster: "morcego-cego", n: 36, nv: 42, xp: 401700, gold: 16000, item: ["pocao-vida-f", 33], ask: "Metade da cidade não me escuta. Eu falo “beba de manhã” e a pessoa responde “obrigado, igualmente”. São os morcegos dos Respiros. Eles não têm olho, então gritam pra saber onde está a parede, e a parede, nesse caso, era a dona Zoraide. Trinta e seis. E use cera no ouvido. CERA. No OUVIDO.", wait: "Espalhe a briga. O grito só pega quem está perto.", thanks: "O quê? Ah. Brincadeira. Eu escutei, obrigado." },
  },
  zoraide: {
    hello: "Estalagem do Turno da Noite. Café da manhã às seis da tarde. Nunca mudei a placa.",
    fim: "Aceitei o cartão. Só pra saber como é. O turno das duas é até tranquilo.",
    quest: { id: "estopim-zoraide", title: "Barulho depois das dez", monster: "goblin-estopim", n: 26, nv: 42, xp: 391400, gold: 17000, item: ["pocao-mana-m", 55], ask: "Minha estalagem era de mineiro da noite: dorme de dia, cortina grossa, ninguém bate porta. Aí começou o estouro. Todo dia, no meio do sono, na Casa de Pólvora. Fui lá de camisola pedir silêncio. Me ofereceram um cartão e uma cadeira! Queriam saber se eu fazia o turno das duas. Vinte e seis dos de pavio.", wait: "Hoje caiu um telhado na minha horta. Não é o meu.", thanks: "Dormi. A noite inteira. Quer dizer, o dia inteiro." },
  },
  benedita: {
    hello: "Ele saiu pro turno e disse “volto pro café”. Eu faço café todo dia. Fica bom, até.",
    fim: "Bateu na porta às seis. Eu disse que o café estava frio. Estava quente.",
    quest: { id: "lampiao-benedita", title: "Luz acesa", monster: "lampiao", n: 28, nv: 43, xp: 449300, gold: 18800, item: ["essencia-alto", 9], ask: "O Matias saía com um lampião que eu dei, de latão, com um B riscado no fundo. No dia em que a parede abriu voltaram quarenta e um, e desceram quarenta e dois. Os lampiões que ficaram continuaram acesos. Depois aprenderam a andar. Eles andam no caminho que o dono fazia, entende? Tem um que chega até a cerca da minha casa e volta. Vinte e oito, moço, lá nos Fornos de Coque. Se tiver um B no fundo, me traga. Se não tiver, também me conte.", wait: "Ele esteve aqui de novo ontem. Parou na cerca.", thanks: "Com o B. É ele... Sabe o que estava escrito embaixo, com prego? “Fui com os goblins. A sopa é boa. Volto pro café.” Homem do céu, TRÊS ANOS!" },
  },
  tiberio: {
    hello: "Carreteiro da mina, trinta anos. Mula na frente, eu do lado, ferro em cima. Nunca perdi uma carga. Uma mula, sim.",
    fim: "Sonhei que a mula voltou. Ela me olhou como quem diz “demorou”.",
    quest: { id: "linha-tiberio", title: "Sem mula", monster: "carrinho", n: 24, nv: 42, xp: 391400, gold: 17200, item: ["pocao-vida-f", 33], ask: "Carrinho de mina é bicho manso: anda porque alguém puxa. Naquele dia a gente soltou tudo na ladeira e correu, e nenhum parou. Estão rodando desde então, vazios, pra lá e pra cá, sem mula, sem ninguém, e NO HORÁRIO! Eu nunca consegui isso com mula. Vinte e quatro, na Encruzilhada das Carretas e no Pátio das Escoras. Só bata neles parados.", wait: "Um passo pro lado. Só um. Ele não sabe virar.", thanks: "Passei a tarde sentado no meio da estrada, quietinho. Que saudade de nada passando." },
    depois: [
      { id: "vagoneiro-tiberio", title: "A carreta do mestre", monster: "vagoneiro", n: 1, nv: 45, xp: 548200, gold: 33000, item: ["essencia-pura-alto", 1], ask: "Tem um que não é como os outros. Vem com lampião na frente e gente nenhuma. Anda na estrada do minério, na altura da curva grande, e para em toda porta, abre a tampa e espera. Depois fecha e vai. Era a carreta do meu mestre. Ele morreu de velho, na cama, e a carreta não foi avisada. Avise.", wait: "Demora a aparecer. Ele nunca se atrasou, então é você que está adiantado.", thanks: "Parou? Numa porta ou no meio do caminho? Numa porta. Então ela entendeu." },
    ],
  },
  ildefonso: {
    hello: "Senha quatro mil e doze. Estão atendendo a nove.",
    fim: "O guichê abriu! Era o vento.",
    quest: { id: "toupeira-ildefonso", title: "Protocolo", monster: "toupeira", n: 26, nv: 41, xp: 345100, gold: 16200, item: ["essencia-alto", 8], ask: "Eu pedi indenização pela minha casa. Pediram a escritura. A escritura estava na gaveta, a gaveta na casa, e a casa a toupeira engoliu, na Barragem. Pedi outra via. Pediram a casa. Faz três anos que eu durmo neste banco, moço, e conheço o formulário de cor. Tem um campo, “motivo da perda”, com espaço pra uma palavra só. Vinte e seis toupeiras. Vai que uma devolve a gaveta.", wait: "Quando o chão estufar embaixo de você, não é inchaço. Ande.", thanks: "A gaveta! Com a escritura! E um dente meu, de leite, olha só. Agora só falta alguém abrir o guichê." },
  },
  odete: { hello: "O que é da Liga está lacrado. O que é seu, não. Assine aqui, aqui, e aqui é só porque eu gosto.", service: "armazem" },
  marialva: { hello: "Ele não gosta de fuligem. Espirra, e perde altura. Segure firme até Tresvias.", viagem: voa("vale") },
  belarmino: {
    hello: "Pela estrada, só pro sul e pro sal. Pro norte tem um carroceiro que faz, mas ele é verde e cobra adiantado.",
    viagem: [{ to: "altamonte", nome: "Vila da Penhora", cost: 140, chega: PENHORA_V }, { to: "ferrovale", nome: "Toco Aceso", cost: 140, chega: TOCO_V, visto: "toco" }, { to: "salinas", nome: "Maré Baixa", cost: 150, chega: MARE_V }],
  },
  juca: { hello: "Meu pai diz que goblin come criança. Eu perguntei pra um. Ele disse que só come sopa, e que criança é chata no almoço." },
  // ---- Toco Aceso: os goblins que saíram do turno
  caldo: {
    hello: "Visita! Sente, sente. Sopa é de graça, colher é emprestada, reclamação é no fim da fila.",
    fim: "O homem do lampião pediu a receita. Disse que era pra esposa. Eu escrevi “silêncio” e ele entendeu na hora.",
    quest: { id: "sopa-caldo", title: "Tempero", monster: "toupeira", n: 28, nv: 46, xp: 664900, gold: 21800, item: ["pocao-vida-f", 36], ask: "Sopa de goblin tem três coisas: água, cogumelo e silêncio. O silêncio é importante, porque se alguém ri a sopa desanda. Antes a gente punha osso. Mas as toupeiras gordas do Poço de Ferrugem comeram a horta de osso. Você não planta osso? Que triste. Vinte e oito, e tem prato fundo pra você até o fim da vida, ou da sopa.", wait: "Mexa pro lado que ela já está indo. Serve pra sopa e pra toupeira.", thanks: "Prove! ... Não riu. Muito bem, muito bem." },
  },
  mofa: {
    hello: "Este vermelho cura, este amarelo dorme, e este roxo eu comi ontem e ainda estou esperando.",
    fim: "Saiu o efeito do roxo. Era só fome.",
    sells: ["pocao-vida-f", "pocao-mana-f", "pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"], buys: true,
    quest: { id: "azeite-mofa", title: "Azeite bom", monster: "lampiao", n: 30, nv: 45, xp: 591200, gold: 22600, item: ["pocao-mana-m", 60], ask: "Eu sou a única que lê bula. Está escrito: “agite antes”. Então eu agito. O remédio da tosse leva azeite de lampião, uma gota, e lampião aqui agora tem perna e opinião. Os do Grande Fole são os mais cheios. Trinta. Traga em pé, que entorna.", wait: "Não pise onde ele pisou. Continua aceso.", thanks: "Ninguém tossiu hoje. Fiquei sozinha na botica. Gostei." },
  },
  parafuso: {
    hello: "Vinte e dois anos de feitor. Pedi demissão três vezes. Eles aprovaram as três e me promoveram.",
    fim: "Hoje eu acordei tarde. Ninguém me multou. Foi horrível, e depois foi ótimo.",
    quest: { id: "demissao-parafuso", title: "Carta de demissão", monster: "goblin-feitor", n: 26, nv: 46, xp: 664900, gold: 24800, item: ["cinzel-alto", 1], ask: "A gente achou o livro da mina e leu. Todo mundo riu, porque era engraçado: hora de entrar, hora de comer, hora de ficar doente. Aí um disse “e se a gente fizesse?”, de brincadeira. Eu fui o primeiro a usar chapelão. Agora ninguém lembra que era brincadeira. Quem sopra o apito apanha do sino também, sabia? Ele só não conta. Vinte e seis chapelões, e quem sabe eles riem de novo.", wait: "No Salão do Turno tem uma ata. A última linha é “rir: ver com a chefia”.", thanks: "Um deles tirou o chapelão, olhou dentro, e tinha um passarinho. Um PASSARINHO! Riram até chorar. O turno das quatro atrasou." },
    depois: [
      { id: "pavio-parafuso", title: "Pavio curto", monster: "goblin-estopim", n: 34, nv: 48, xp: 873600, gold: 24000, item: ["gravacao-atkPct-alto", 1], ask: "Agora que uns pararam, os do estopim ficaram nervosos. Eles são pagos por estouro. Sem ninguém pra mandar, estouram por conta própria, na Rampa Alta, na Ponte, na sopa. Na SOPA! O Caldo não fala com eles desde terça. Trinta e quatro, onde você ouvir assobio de pavio.", wait: "Pavio comprido é chance. Encoste neles enquanto queima.", thanks: "Silêncio. A sopa não desandou. O Caldo mandou dizer que você é bonito por dentro, onde cabe a sopa." },
      { id: "turnos-parafuso", title: "Dois salários", monster: "dois-turnos", n: 1, nv: 45, xp: 591200, gold: 47500, item: ["cinzel-alto", 1], ask: "Quando a gente começou com os turnos, contratei um troll. Um! Na folha vieram dois nomes. Fui reclamar, e ele se virou, e tinha outra cabeça do outro lado, assinando. Uma trabalha de dia, a outra de noite. O corpo trabalha sempre. Faz dois anos que ele não dorme inteiro, e agora bate em quem passa. Fica na Rua de Baixo, depois da cozinha, nos Poços. Alguém tem que mandar os dois pra cama na mesma hora.", wait: "Quando uma cabeça pega no sono, a outra leva o dedo à boca. Se eu fosse você, eu não me mexia.", thanks: "Dormiram? As duas? Vou pagar as férias atrasadas. Em dobro, que é o justo." },
    ],
  },
  fagulha: {
    hello: "Fale alto. Setenta anos de pólvora. O quê? Isso também eu não ouvi.",
    fim: "Mandei uma fofoca pra ela, pelo respiro. Subiu um risinho quente. Ela está acordada, viu?",
    quest: { id: "leite-fagulha", title: "Dente de leite", monster: "escoriano", n: 26, nv: 48, xp: 862400, gold: 28000, item: ["essencia-alto", 10], ask: "Dona Cinza chegou antes da gente. Antes do ferro, até. Minha avó levava tributo pra ela: uma pá de prata, um bode e uma fofoca nova. Ela gostava mais da fofoca. Mas a fornalha da Liga cutucou o sono dela, e agora ela põe ovo. Setenta anos eu nunca vi ovo! Os pequenos não têm culpa, mas ninguém explicou pra eles o que é goblin e o que é lenha. Vinte e seis. Os do Rio de Escória já têm dente.", wait: "Se um deles soluçar, abaixe.", thanks: "O quê? Vinte e seis, eu ouvi. Eu ouço quando é triste." },
    depois: [
      { id: "veio-fagulha", title: "O veio que anda", monster: "veio-vivo", n: 1, nv: 47, xp: 707200, gold: 37500, item: ["reliquia-alto", 1], ask: "Ferro velho sonha. Quando eu era pequena o veio grande já mudava de lugar de noite, um palmo, dois. Os da Liga achavam que era erro no mapa. Aí furaram ele com aquela máquina, e ele acordou de vez e saiu andando, com o ouro dentro. Passa a oeste da estrada, na altura do meio. Todo mundo quer o ouro. Eu quero que ele deite. Ajude o velho a deitar.", wait: "Ele é devagar. Já viu montanha com pressa?", thanks: "Deitou? De lado? É assim que eles gostam." },
      { id: "dentes-fagulha", title: "Quantos dentes ele tem", monster: "dona-cinza", n: 1, nv: 48, xp: 873600, gold: 62000, item: ["cinzel-alto", 1], ask: "Chegue perto, que esta eu falo baixo. Os ovos dela estavam esfriando, por causa do cano. Fomos nós que levamos, um por mês, no cesto do tributo, cobertos com pano, e pusemos na escória. Abriram todos. E ninguém teve coragem de contar. Ela conta de noite, sabia? Eu ouço pelo respiro. Doze, onze, dez. Ela não vai acreditar em ninguém enquanto estiver acordada desse jeito. Faça ela deitar. E quando ela perguntar dos dentes, responda. São quatro em cima e três embaixo.", wait: "Se os ovos escurecerem no meio da briga, largue a briga. Leve o fogo até eles. Ela vai ver.", thanks: "Ela riu? Riu mesmo? Amanhã eu desço com o pequeno. Vou levar a pá também, que não se chega de mão vazia." },
    ],
  },
  "dois-cartoes": {
    hello: "Dois-Cartões, transporte. Um cartão é o da entrada, o outro também. Pago adiantado, chego atrasado.",
    fim: "Fiz a rota inteira sem ser atropelado. Fiquei até inseguro.",
    quest: { id: "trilho-dois-cartoes", title: "Preferência", monster: "carrinho", n: 28, nv: 47, xp: 762400, gold: 23200, item: ["pocao-vida-f", 36], ask: "A regra é clara: na descida, a preferência é da carreta. Na subida também. Na reta, idem. Eu li três vezes procurando onde a preferência é minha. Já fui atropelado nove vezes este mês, e em sete eu estava certo! Vinte e oito, na Rampa Alta e onde mais tiver ladeira.", wait: "Fique onde os caminhos não se cruzam. É um lugar pequeno, eu sei, eu moro lá.", thanks: "Hoje atravessei devagar. Assim, ó. De-va-gar. Um luxo." },
    viagem: [{ to: "ferrovale", nome: "Bocaferro", cost: 140, chega: BOCAFERRO_V }],
  },
  migalha: { hello: "Eu tenho um cartão também. É de folha. Eu bato ponto na árvore, e a árvore diz que está bom." },
  // ---- Tabuado: vilarejo do Brejo Fundo
  doralice: {
    hello: "Estalagem do Tabuado. A gente troca a rua um pedaço por ano. O resto do lugar troca sozinho.",
    fim: "Dormi com a porta encostada. Encostada! Só entrou vento.",
    quest: { id: "bagre-doralice", title: "Visita pela cozinha", monster: "bagre-andejo", n: 20, nv: 33, xp: 85140, gold: 9900, item: ["pocao-vida-g", 42], ask: "Bagre, aqui, quando a poça seca, levanta e anda até a outra. Eu acho bonito. Só que desde que o fundo encheu eles saem da Lavoura Funda, a oeste, antes do aterro, e vão de porta em porta. Um entrou na cozinha, comeu o jantar e ficou olhando pro forno. Vinte. A frigideira eu tenho.", wait: "Ontem veio outro. Trouxe a família.", thanks: "Bagre no leite de coco, pra vila inteira. Coco não tem. Foi bagre no leite." },
  },
  domicio: {
    hello: "Poção, repelente e bota de cano alto. A bota é alugada.",
    fim: "Moí a última casca. Nenhuma estava quente. Pela primeira vez, nenhuma.",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "casca-domicio", title: "Casca quente", monster: "lagarto-brejo", n: 24, nv: 33, xp: 85140, gold: 10800, item: ["essencia-medio", 16], ask: "Perto do moinho tem um ninho do tamanho desta botica. As cascas são velhas, e casca velha é remédio bom, então eu ia lá todo mês. Mês passado encostei a mão numa e estava quente. O bicho grande da comporta não está sozinho, entende? E os lagartos tomam conta. Vinte e quatro, e eu vou lá contar os ovos.", wait: "Eram três ovos inteiros. Hoje me disseram dois.", thanks: "Vazios. Os três. Ou não vingaram, ou já saíram. Vou escolher acreditar na primeira." },
    depois: [{ id: "mangue-domicio", title: "Mato que respira", monster: "mosquito", n: 40, nv: 32, xp: 67200, gold: 11000, item: ["pocao-mana-m", 45], ask: "No oeste, abaixo dos tanques, fica o Mangue Fechado. É lá que nasce a febre daqui: água doce, sombra e sapo gordo pra picar. A vila inteira treme três dias por mês, e a gente já marca casamento pensando nisso. Quarenta mosquitos, de lá ou de onde encontrar.", wait: "Este mês o noivo tremeu na igreja. Acharam que era emoção.", thanks: "Quatro semanas sem febre! Tem gente que não sabe o que fazer com os três dias." }],
  },
  clotilde: {
    hello: "Dou aula de manhã. A escola é aquele telhado. Os bancos a gente leva pra cima.",
    fim: "Fiz a chamada inteira hoje. Todo mundo respondeu, e todo mundo estava vivo.",
    quest: { id: "sino-clotilde", title: "Sino de baixo", monster: "afogado-brejo", n: 28, nv: 33, xp: 85140, gold: 10900, item: ["pedra-refino-medio", 14], ask: "A corda do sino da capela desce na água. Ninguém daqui puxa. Toca às sete, pontual, e os afogados saem todos ao mesmo tempo, em fila, de mochila nas costas. São os meus, entende? Eu dava aula naquele ano. Vinte e oito. Na escola ou na capela, onde você achar. Peça silêncio, que eles obedecem.", wait: "Hoje o sino tocou e eu quase fui.", thanks: "Risquei os nomes no livro de chamada. Com régua. Eles gostavam de coisa bem feita." },
    depois: [{ id: "prego-clotilde", title: "A lousa está à venda", monster: "catador-brejo", n: 28, nv: 33, xp: 85140, gold: 12000, item: ["essencia-medio", 18], ask: "Sumiu uma carteira da escola. Fui ver, está no Tudo por um Prego, lá no sudoeste, com preço. Do lado dela tinha um berço, do lado do berço uma porta com nome de gente que eu conheço. Eles vendem a Várzea de volta pra quem perdeu, e sobem o preço se a pessoa chora. Vinte e oito.", wait: "Mandaram dizer que a lousa eles entregam em casa.", thanks: "Trouxeram a carteira. Sem cobrar! Tem o nome do meu irmão riscado embaixo." }],
  },
  zenobio: {
    hello: "Pro Porto eu levo, por dentro, na vara. Sente no meio e não ponha a mão na água.",
    fim: "Naveguei até o Sangradouro com a mão dentro d'água, só pra dizer que fui.",
    quest: { id: "sangradouro-zenobio", title: "Cinco metros", monster: "sapo-boi", n: 24, nv: 35, xp: 118040, gold: 10000, item: ["pocao-vida-g", 42], ask: "Meu pai cavou aquela vala. Três verões, a vila toda na pá, pra água ter por onde sair. Faltavam cinco metros quando os sapos chegaram. Cinco! Está lá a bandeirinha. Fica logo aqui ao sul. Vinte e quatro sapos a menos, e eu levo a pá dele.", wait: "Medi de novo. São cinco metros e um palmo. O barranco cresceu.", thanks: "Cavei um metro hoje. Um! Agora são quatro." },
    viagem: [{ to: "brejo", nome: "Porto das Estacas", cost: 110, chega: PORTO_V }],
  },
  // ---- Porto das Estacas (Brejo Fundo, 28 a 36)
  januario: {
    hello: "Fechei a comporta no verão da seca e a vila bateu palma. Depois eu abri, e disso ninguém lembra.",
    fim: "Hoje tinha um peixe na minha porta, embrulhado em folha. Ninguém bateu. Mas tinha um peixe.",
    quest: { id: "lagartos", title: "O que passa por ali", monster: "lagarto-brejo", n: 26, nv: 30, xp: 58350, gold: 8400, item: ["essencia-medio", 14], ask: "A manivela ficou três braças debaixo d'água. Levei onze anos mergulhando pra chegar nela. Abri. O brejo baixou um palmo, e no dia seguinte parou. Contei pra vila e riram. Depois não riram mais, foi pior. Eu queria ir lá olhar com os meus olhos, mas o caminho é de lagarto. Vinte e seis, e um velho passa.", wait: "Na eira eles dormem no sol. No dique, não dormem.", thanks: "Fui até onde o joelho deixou. A porta está em cima, moço. Está erguida. Então o que é que segura a água?" },
    depois: [
      { id: "boca-larga", title: "Um palmo de bicho", monster: "boca-larga", n: 1, nv: 36, xp: 148860, gold: 18500, item: ["chest-cacada-*", 1], ask: "Eu lembrei. No tanque do moinho tinha um filhote de jacaré, um palmo de bicho. As crianças vinham jogar pão. Quando a água cobriu tudo eu soltei, pra não morrer preso. Ele sempre gostou de deitar na boca da comporta, com a corrente trazendo peixe. Faz sessenta anos. Quanto cresce um jacaré em sessenta anos, você sabe? Vá ver se é ele que está deitado lá.", wait: "Quando o brejo inteiro roncar, suba no seco. A lama prende o pé.", thanks: "Você ouviu? A água correu! A noite inteira! De manhã a régua do cais marcava dois palmos a menos, e a vila toda foi olhar. A Bernarda veio me contar. Sentou aí, nessa cadeira." },
      { id: "damasia", title: "De manhã parou", monster: "damasia", n: 1, nv: 37, xp: 182410, gold: 21500, item: ["cinzel-medio", 1], ask: "Correu uma noite só. De manhã parou de novo, e jacaré não tem mais. Tem uma comporta do lado de dentro, eu mesmo pus o sarilho. Na noite em que o dique cedeu tinha nove pessoas lá embaixo, acabando a colheita. A Damásia mandava nelas. Damásia é a minha mulher. Sessenta anos eu ouvi aquela mó rodar e disse pra mim que era a correnteza. Vá ver quem fechou.", wait: "A porta do moinho fica debaixo d'água. Prenda o ar, conte até vinte e suba a escada.", thanks: "Então é isso. Se a água baixa, a roda para, e se a roda para, acaba o ar. Eu abria por fora e ela fechava por dentro, pra salvar os oito, e nenhum dos dois sabia do outro. Ela levantou depois? Levantou, eu sei. Ela sempre levanta. Deixe a comporta como está. Hoje eu vou até lá e bato na verga, três vezes. Ela sabe quem bate assim." },
    ],
  },
  bernarda: {
    hello: "Barco eu tenho, vela eu tenho, freguês eu tenho. O canal é que acaba na comporta, e na comporta ninguém passa. Um dia ele leva você pras Ilhas da Bruma.",
    quest: { id: "curral-sapo", title: "Passageiro que engole", monster: "sapo-boi", n: 24, nv: 30, xp: 57750, gold: 7600, item: ["pocao-vida-g", 40], ask: "Fui testar o canal, sem ninguém a bordo, só eu e a cabra. Passei do curral e uma língua do tamanho de um cabo pegou a cabra. Ela não fez nem barulho. Eu não levo gente num caminho que come cabra. Vinte e quatro, e eu tento de novo.", wait: "Ele abre a boca antes. Dê um passo pro lado e a língua passa.", thanks: "Fui até a comporta e voltei! O caminho está limpo até ali. Dali pra frente tem uma coisa deitada, e ela é mais larga que o barco." },
  },
  candida: {
    hello: "Não tem um palmo de terra seca pra cavar. Então vai cada um na sua canoa, amarrada numa estaca, com o nome na proa.",
    quest: { id: "canoas", title: "Corda arrebentada", monster: "afogado-brejo", n: 28, nv: 31, xp: 56030, gold: 8600, item: ["shoulders-cacada-*", 1], ask: "Eu dou o nó. Duas voltas, que segura uma vida. De um tempo pra cá eu chego de manhã e a corda está partida, e a canoa vazia, e a corda partiu por dentro, entende? Alguém puxou de lá pra cá. Eles não querem ir embora, querem voltar pra casa. A casa está três braças abaixo. Vinte e oito. Devagar, e me traga os nomes.", wait: "Eles ficam debaixo da água até ouvir passo. Ande como quem visita.", thanks: "Dezenove da minha rua. Refiz os nós. Botei flor nova, daquela que boia." },
  },
  ramiro: {
    hello: "Rede é meio nó e meio paciência. Os catadores têm os nós. Os meus, inclusive.",
    quest: { id: "catadores", title: "Porta de quem", monster: "catador-brejo", n: 26, nv: 32, xp: 67200, gold: 8800, item: ["hands-cacada-*", 1], ask: "Eles mergulham na Várzea e trazem o que tem. Porta, panela, sino. Porta! Outro dia me ofereceram a porta da casa da minha mãe, com a marca da minha altura no batente, ano por ano. Pediram quatro moedas. Eu paguei. Depois fiquei com raiva de ter pago. Vinte e seis deles, por favor.", wait: "Eles jogam a rede onde você está, não onde você vai estar.", thanks: "Pendurei a porta. Não tem parede atrás, mas abre e fecha." },
  },
  amparo: {
    hello: "Vila Velha jura que a febre veio do corvo. Eu digo que o corvo só levou a culpa. Traga erva, que eu cozinho.",
    oficina: "ervas",
    sells: ["pocao-vida-g", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-mana-m"],
    buys: true,
    quest: { id: "mosquitos", title: "Duzentas talhas", monster: "mosquito", n: 44, nv: 31, xp: 56030, gold: 7400, item: ["pocao-mana-m", 40], ask: "Quando a água do poço ficou salobra, a vila guardou a da chuva em talha. Duzentas talhas, uma por casa, destampadas. Eu era menina e fui a primeira a tremer. Água limpa e parada é berço de mosquito, e ninguém tinha como saber. Hoje eles nascem do tamanho de um pombo. Quarenta e quatro, e eu durmo de janela aberta.", wait: "Nas talhas vêm de três. No alambique vêm de quatro, e bêbados.", thanks: "Dois dias sem febre nova. Anotei. Quando der sete eu acredito." },
    depois: [
      { id: "sanguessugas", title: "A criação da minha avó", monster: "sanguessuga", n: 32, nv: 29, xp: 49950, gold: 9900, item: ["head-cacada-*", 1], ask: "Minha avó criava sanguessuga em tanque de pedra. Três por pessoa, nunca mais que isso, e devolvia pro tanque com nome. Quando a água cobriu, elas saíram sozinhas, e sessenta anos sem dieta fazem o que fazem. Tem uma que ela chamava de Dona. Se topar com essa, corra. Das outras, trinta e duas.", wait: "Se grudar, não puxe. Bata até ela desistir.", thanks: "Fervi os tanques. Minha avó ia chorar. Depois ia dizer que eu fiz certo." },
    ],
  },
  genesio: {
    hello: "Aqui o peixe é grande porque só o grande escapou. Jogue a linha do cais, que dá fundo dos dois lados.",
    viagem: [{ to: "brejo", nome: "Tabuado", cost: 110, chega: TABUADO_V, visto: "tabuado" }],
    quest: { id: "coreto", title: "Fora do tom", monster: "sapo-boi", n: 30, nv: 30, xp: 60150, gold: 10400, item: ["legs-cacada-*", 1], ask: "Domingo tinha banda no coreto. Meu pai tocava tuba. Na última vez a água já estava na cadeira da frente e ninguém levantou, porque era a valsa. Agora tem dois sapos lá que cantam a mesma valsa. Juro. Desafinado, mas é ela. Pesca nenhuma presta num raio de cem passos. Trinta sapos, e se der, traga a tuba.", wait: "Um puxa e o outro espera. Nunca fique na frente dos dois.", thanks: "Trouxe amassada, mas toca. Toquei meia valsa. O resto eu não lembrava." },
    depois: [
      { id: "cevado", title: "Linha de cento e vinte", monster: "cevado", n: 1, nv: 36, xp: 148860, gold: 17800, item: ["essencia-medio", 18], ask: "Três anzóis meus estão no mesmo peixe. Sei porque a linha sai do canal e entra por baixo do dique, direto pro moinho, e um dia ela puxou o barco. O barco, comigo dentro! Lá embaixo tem o tanque onde caía o farelo. Põe um peixe num lugar onde chove comida e espera sessenta anos. Eu não quero comer. Quero saber de que tamanho ficou.", wait: "Se ele abrir a boca, não fique na frente. Fique atrás. O rabo também bate, mas não engole.", thanks: "Desse tamanho? Abre mais o braço. Mais. Não, você está de brincadeira. ...Me conte outra vez, desde o começo, que o meu cunhado está chegando." },
    ],
  },
  belmiro: {
    hello: "Traga o ferro seco e eu devolvo melhor. Molhado, a gente conversa.", service: "refino", sells: ["martelo-desmanche", "pedra-refino-medio", "pedra-refino-baixo"], buys: true,
    quest: { id: "casal", title: "Pedra não anda", monster: "casal", n: 1, nv: 36, xp: 148860, gold: 17200, item: ["pedra-refino-medio", 12], ask: "Mó anda aos pares, a de cima e a de baixo, e o nome disso é casal. Cada casal tem uma cinta de ferro, e as doze do moinho fui eu que refiz, menino, com o meu avô. Um catador me vendeu um pedaço da cinta do casal nove. Estava gasta por fora. Por fora! Cinta só gasta assim se a pedra rolar no chão. E pedra não anda.", wait: "Quando as duas se afastarem, saia do meio. É pra isso que elas se afastam.", thanks: "Andava? ...Meu avô dizia que rodar pedra ao contrário dava azar, e eu achava que era conversa de velho. Leve isto. É pra pôr cinta no seu ferro, e não em cima de gente." },
  },
  rosalva: { hello: "Peixe eu tenho o que eu pesquei e o que você trouxer. Fogo aceso o dia inteiro, é só dizer o prato.", oficina: "cozinha", sells: ["pocao-vida-r", "pocao-mana-r", "pocao-vida-m"], buys: true,
    quest: { id: "balbina", title: "Farinha sem dono", monster: "balbina", n: 1, nv: 35, xp: 125910, gold: 16400, item: ["feet-cacada-*", 1], ask: "Catador me trouxe farinha. Seca! Tirada de debaixo d'água, em saco costurado, com nome de freguês. Passei um peixe nela e fritou bonito. Não comi. Ninguém comeu, nem o gato, e o gato come sabão. É cinza, essa farinha. E é fina, fina como só a Balbina peneirava, que era tia da minha mãe e ficou no moinho na noite do dique. Vá ver quem está peneirando, e faça parar.", wait: "Se ela levantar pó, saia do pó. Farinha no ar pega fogo, qualquer cozinheira sabe.", thanks: "Era ela, não era? A touca engomada e tudo. ...Joguei os sacos no canal, com nome e com nó. Aqui em casa, de hoje em diante, peixe vai na brasa." } },
  olimpia: { hello: "Dorme gente do porto, dorme gente do mar. Do mar faz três anos que não dorme ninguém." },
  fausto: { hello: "O baú é o mesmo de Tresvias, a Olívia manda por grifo. Aqui a gente só guarda no alto.", service: "armazem" },
  jandira: { hello: "Carroça não chega aqui, o barro come a roda. Ou se vem a pé pela mata, ou se vem nele.", viagem: voa("vale") },
  nico: { hello: "O Seu Januário não é mau. Ele me ensinou a mergulhar. Não conta pra minha mãe." },
  eloi: { hello: "Mestre Abílio disse que se eu acertar cem blocos no esquadro eu viro oficial. Acertei quatro. Um era pequeno." },
};
// o mercado das outras cidades (mercado.ts): joalheria, runas, leilão, e o ferreiro que também fabrica e vende arma
for (const m of MERCADO) if (PEOPLE[m.id]) throw new Error(`mercado.ts: já existe alguém com o id ${m.id}`); else PEOPLE[m.id] = m.ramo === "joias" ? { hello: m.hello, sells: JOIAS, buys: true } : m.ramo === "runas" ? { hello: m.hello, service: "gravacao", oficina: "runas", sells: RUNAS_V, buys: true } : { hello: m.hello, service: m.ramo };
const ARMAS_V = PEOPLE.nilo.sells!.filter((id) => id.endsWith("-enferrujado") && !/^(head|chest|shoulders|hands|legs|feet)-/.test(id)).map((id) => id.slice(0, id.lastIndexOf("-")));
for (const [id, faixas] of Object.entries(FERREIROS)) { const p = PEOPLE[id]; (p.oficina ??= "forja"), (p.sells = [...p.sells!, ...faixas.flatMap((f) => ARMAS_V.map((a) => `${a}-${f}`))]); }

// UMA MISSÃO POR MASMORRA. Era uma por chefe, e cada uma mandava a pessoa de volta à cidade. Agora quem pede (o `de`) pede todos os chefes de uma vez, e o
// prêmio é a soma. As missões antigas viram as `partes`: o id delas continua na ficha de quem já entregou, e o que já foi pago não se paga de novo.
// `mais`: chefe da masmorra que não tinha missão nenhuma [quem, nível, XP, ouro]
const MASMORRA: { id: string; de: string; title: string; partes: string[]; mais?: [string, number, number, number]; ask: string; wait: string; thanks: string }[] = [
  { id: "m-mina", de: "nuno", title: "Quatorze desceram", partes: ["pavio", "brandao", "cala-bico"], ask: "Uma quadrilha estourou o lacre da mina, e um tal de Pavio-Curto faz a guarda lá em cima. Embaixo eu ouço o apito do Mestre Brandão, que morreu mandando cavar e ainda manda. E no fim do veio de âmbar está o corvo que devia ter avisado. Era meu, o corvo. Desça até onde acabam os trilhos e dê descanso aos três. Faz isso por mim?", wait: "Pavio-Curto fica na triagem, Brandão na casa da bomba, e o corvo depois de onde os trilhos acabam.", thanks: "Você trouxe as plaquinhas? As quatorze… Vou pôr uma em cada cruz. Agora sim, eles subiram." },
  { id: "m-celeiro", de: "rosa", title: "A última ordem", partes: ["joao-palha", "barriguda", "rangel"], ask: "A milícia pediu o celeiro por uma semana. Na terceira noite trancaram a porta por dentro. Meu irmão João ficou, e eu ouço ele cantando, só que não é música. No porão, alguma coisa comeu o centeio podre e cresceu. E embaixo de tudo está o Sargento Rangel, que acha que ainda está cercado. Entre, desça até o fim, e diga a todos que acabou. Do jeito que der.", wait: "João fica na eira, a Barriguda na tulha do porão, e Rangel atrás da parede de pedra do império.", thanks: "A capitã veio aqui hoje. Tirou o elmo e ficou parada na porta, sem entrar. Depois pediu treze cruzes ao Nuno. E o João… obrigada por não deixar ele lá assim." },
  { id: "m-esconderijo", de: "zulmira", title: "A porta quarenta", partes: ["trinco", "cunha", "brites"], mais: ["nalva", 24, 15300, 4500], ask: "Meu pai é Anselmo, o chaveiro de Tresvias. A quadrilha levou ele pra abrir uma porta, e nenhuma fechadura leva três anos. O cofre velho aqui da casa não tem fundo, e embaixo tem escada. São quatro que mandam: Trinco no portão, Cunha derretendo moeda falsa, Nalva com o contrabando, e a Brites, que assina tudo. Tire os quatro da frente e me diga que porta é essa.", wait: "Vão ficando mais espertos conforme você desce. A Brites está no fim, no quarto ao lado do do meu pai.", thanks: "Estava aberta? Desde o primeiro dia… Três anos fingindo que não sabia o ofício. Ele me disse agora: “Fechadura fácil, filha. Difícil era ela continuar precisando de mim.”" },
  { id: "m-cripta", de: "damiao", title: "Três toques", partes: ["elias", "celestino", "honorio"], mais: ["mortalha", 21, 7035, 3500], ask: "O Vigário Honório desceu com os Irmãos da Vela pra rezar até a febre passar, e trancou por dentro. O combinado era com o meu pai: três toques quando acabasse. Ele fugiu com a gente e não tocou. Lá embaixo Elias ainda acende as velas, Dom Celestino ainda toca a mesma página, e um pano que ninguém costurou anda sozinho entre as covas. O vigário está no altar, contando. Faça os quatro descansarem. Depois eu toco. Pode ser assim?", wait: "Desça até o altar. E não ouça o que ele fala por último, que aquilo não é pra você.", thanks: "Então agora é comigo. Chegue pra lá, que o bronze é grande… Um. Dois. Três. Pronto, pai." },
  { id: "m-fortim", de: "iva", title: "Dois palmos de terra", partes: ["boldo", "sarnai", "baio", "arslan"], ask: "O Fortim está fechado por fora desde antes da minha avó, e toda manhã sai fumaça de pão. São os forasteiros, os cavaleiros que o império pagava pra vigiar os ogros. Trezentos anos presos, e ninguém contou pra eles que acabou. Entre pela torre caída, do lado sul. Boldo escora o portão, Sarnai guarda a conta das famílias, um cavalo cego corre no escuro, e Arslan, que manda em todos, não vai abrir. Abra você.", wait: "Vá descansado. Cada um deles só luta uma vez por dia, mas luta pelo dia inteiro.", thanks: "Saíram ontem de noite. Dezenove famílias, com uma cabra branca e um tear nas costas. A menorzinha parou no meio do capim e perguntou onde ficava o muro. Falei que não tinha. Ela sentou no chão e segurou na grama com as duas mãos." },
  { id: "m-serraria", de: "caetano", title: "Falta a tampa do último", partes: ["tiburcio", "barroso", "dorvalina", "olegario"], ask: "Encoste o ouvido naquela parede: a serra está andando. Sessenta anos fechada, e andando. Meu avô contava quem ficou lá dentro. O Tibúrcio, que serrava com o irmão. O Barroso, o oitavo boi da roda. A Dorvalina, que ouviu chamarem a noite toda e não respondeu. E o Mestre Olegário, que não fecha o último caixão porque é o dele. Entre pela bica, do lado direito da porta, e termine o serviço dos quatro.", wait: "A bica fica embaixo do lampião. Desça sempre: o Olegário está no fim.", thanks: "“Se eu respondesse, ele entrava.” Isso eu conto pra Otília. E o Olegário… meu avô dizia que ele fazia berço também. Fazia mais berço do que caixão. É assim que eu vou contar." },
  { id: "m-casulos", de: "nestor", title: "A bota no ferro", partes: ["gaspar", "quirino", "rendeira", "leocadia"], ask: "O Valente entrou no rasgo atrás do lampião e só voltou a bota. Aquilo era a cordoaria da Caçada, fechada há sessenta anos, e ainda tem gente lá: um cordoeiro que anda de costas, contando; um homem que arma boca de ferro virada pra dentro de casa; a Rendeira, cega, que acha que todo passo é comida. E embaixo de tudo a Mestra Leocádia, que apagou os lampiões da estrada e nunca disse por quê. Passe pelos quatro e me diga se tem rastro dele. Eu seguro a luz deste lado.", wait: "Olhe onde pisa. E quando escurecer de repente, não fique na linha em que ela viu você.", thanks: "Alguém abriu o ferro com a mão, por fora, e tirou ele de lá. Então foi ela… E apagou pra salvar, porque as aranhas vinham pela luz. Sessenta anos com medo de que alguém perguntasse. Vou contar pro Irineu. O avô dele era um dos quarenta." },
  { id: "m-moinho", de: "belmiro", title: "Pedra não anda", partes: ["casal", "balbina", "cevado", "damasia"], ask: "O moinho está debaixo d'água há sessenta anos, e de noite a mó roda. Um catador me vendeu a cinta dela gasta por fora, e cinta só gasta assim se a pedra andar. A Rosalva recebeu farinha seca de lá, peneirada fina como só a Balbina peneirava. O Genésio tem três anzóis num peixe que entrou por baixo do dique. E o Januário diz que quem fecha a comporta por dentro é a mulher dele, a Damásia. Vá ver os quatro, e faça parar.", wait: "A porta fica debaixo d'água. Prenda o ar, conte até vinte e suba a escada. Cada um deles só aparece uma vez por dia.", thanks: "Andava mesmo? ...E a Damásia fechava pra salvar os oito, e o Januário abria por fora sem saber. Ele foi lá hoje. Bateu na verga, três vezes. Ela sabe quem bate assim." },
  { id: "m-castelo", de: "custodia", title: "Meia fatia", partes: ["fabricio-custodia", "quadrado-estevao", "voz-portao"], mais: ["anselma", 39, 257890, 36000], ask: "Tem oitocentos homens naquele castelo, e ninguém contou pra eles que a guerra acabou. O Fabrício, que foi meu ajudante, dá meia fatia por dia e guarda o resto. No pátio, seis ainda seguram a formação que o Estêvão mandou. A Anselma não perde uma batida do tambor há um ano. E lá em cima está o Tomás, o menino da Leocádia, que manda o próprio pai embora toda manhã. Entre pela brecha, suba até o alto, e faça os quatro pararem. Diga que a chefe mandou servir.", wait: "O Fabrício fica depois da cozinha, a formação e o tambor no andar de cima, e o Tomás no alto.", thanks: "O Fabrício chegou com duas rodas de queijo nas costas, chorando. Os seis perguntaram se podiam sentar. E o Tomás está em casa, na cama do irmão, sem dizer nada. Já é muito. Hoje aqui se come fatia inteira." },
  { id: "m-pedreira", de: "conceicao", title: "Pode baixar os braços", partes: ["sereno-ubaldo", "lustre-iracema", "cinzel-leopoldina", "esteio-conceicao"], ask: "Debaixo desta areia tem uma pedreira de sal que ficou trabalhando sozinha, meu filho. O cabrestante roda sem o cavalo do avô do Ubaldo. O lustre da capela, onde a mãe da Iracema casou, desceu do teto pra ver por que ninguém acende. Uma estátua sem rosto esculpe a si mesma com os cinzéis da Leopoldina. E no fundo, um homem de sal do tamanho de uma igreja segura o teto há duzentos anos, e ninguém disse a ele que podia parar. Diga aos quatro.", wait: "A boca fica do lado da Fenda de Salmoura. Quando o grande baixar os braços, continue andando.", thanks: "(o anel na água do poço vai sumindo) ...Parou. Ouviu como ficou quieto? Duzentos anos, e a gente nunca tinha ouvido o silêncio." },
  { id: "m-pocos", de: "fagulha", title: "Quantos dentes ele tem", partes: ["turnos-parafuso", "carvao-onofre", "veio-zuleica", "dentes-fagulha"], ask: "Chegue perto, que esta eu falo baixo. Lá embaixo dos Poços os ovos da Dona Cinza estavam esfriando, e fomos nós que tiramos de lá, um por mês. Ela não sabe, e conta de noite. Só que pra chegar nela você passa por três: o troll de duas cabeças que nunca dorme inteiro, o bicho que tomou conta da fornalha, e a lacraia que está comendo o ferro da Zuleica. Passe pelos três. E quando ela perguntar dos dentes, responda: quatro em cima e três embaixo.", wait: "Se os ovos escurecerem no meio da briga, largue a briga. Leve o fogo até eles.", thanks: "Ela riu? Riu mesmo? Amanhã eu desço com o pequeno. E as duas cabeças do troll dormiram juntas, o Parafuso vai pagar as férias em dobro." },
  { id: "m-forte", de: "hassan", title: "Quem abriu fui eu", partes: ["portao-hassan", "mae-nadir", "farda-hassan", "sede-omar"], ask: "Vou contar o que eu nunca contei. O comandante gritou “ninguém abre!”, e quem tirou a tranca fui eu, o cozinheiro. Agora o portão se soltou e fecha em cima de quem entra. No depósito, a jarra grande que a avó da Nadir fez defende as pequenas com uma colher de forno. No quarto do comandante, a farda dele ainda passa revista. E embaixo de tudo está a água que ele escondeu, e a sede de vinte e sete homens, de pé no meio dela. Faça os quatro dormirem. E diga à farda que eu tenho uma reclamação.", wait: "Passe pelo pátio devagar. Se ouvir corrente, não era o vento. A cisterna é no fundo.", thanks: "Anotou? Ela ANOTOU? Dia quatro mil cento e treze, reclamações: uma. Hassan, cozinheiro. …Vou emoldurar. E o Omar jura que a balsa dele balançou hoje." },
];
for (const m of MASMORRA) {
  const partes: Parte[] = [], tira = new Set(m.partes);
  for (const id of m.partes) { const q = Object.values(PEOPLE).flatMap((p) => [p.quest, ...(p.depois ?? [])]).find((k) => k?.id === id)!; partes.push({ id, monster: q.monster, nv: q.nv, xp: q.xp, gold: q.gold, item: q.item }); }
  if (m.mais) partes.push({ id: "x-" + m.mais[0], monster: m.mais[0], nv: m.mais[1], xp: m.mais[2], gold: m.mais[3] });
  partes.sort((a, b) => a.nv - b.nv);
  const s = (k: "xp" | "gold") => partes.reduce((t, p) => t + p[k], 0), nova: Quest = { id: m.id, title: m.title, nv: partes[partes.length - 1].nv, monster: partes[0].monster, n: partes.length, xp: s("xp"), gold: s("gold"), partes, ask: m.ask, wait: m.wait, thanks: m.thanks };
  for (const [k, p] of Object.entries(PEOPLE)) {
    const l = [p.quest, ...(p.depois ?? [])].filter((q): q is Quest => !!q), i = l.findIndex((q) => tira.has(q.id));
    if (i < 0) continue;
    const r = l.filter((q) => !tira.has(q.id)); if (k === m.de) r.splice(i, 0, nova);
    (p.quest = r[0]), (p.depois = r.slice(1));
  }
}
// uma missão principal de cada mapa anda em etapas: alguém que sabe, um lugar pra ver com os próprios olhos, e o chefe
const ETAPAS: Record<string, [quem: string, diz: string, pedra: string, ve: string]> = {
  "aranha-mae": ["berta", "A Aranha-Mãe? Ela prende a vítima na teia antes de morder. Leve poções e olhe primeiro perto da Serraria da Orla: foi lá que acharam os últimos casulos.", "viagem-vale-6", "Há teias grossas entre as árvores, e todas vêm da gruta do Carvalho."],
  varro: ["caio", "Varro foge na fumaça e chama ajuda. Antes de entrar, veja de perto quantos guardas ele tem no forte.", "viagem-estrada-1", "O portão do forte está aberto, e os guardas estão distraídos. É a hora de atacar."],
  capataz: ["gumercindo", "Os ogros obedecem ao tambor do Capataz. Suba até o Alto e veja onde ele fica. Quando o tambor parar, os outros desistem.", "viagem-morro-2", "O chão treme com os tambores. O Capataz está logo adiante."],
  "coveiro-mor": ["cremilda", "As velas apagam sempre que ele abre uma cova nova. Procure a última que ele cavou, no alto da rua velha.", "viagem-baixada-0", "A cova está aberta e a terra ainda está úmida. O Coveiro-Mor está por perto."],
  uivo: ["nestor", "Ouvi o uivo três noites seguidas, sempre vindo da torre. Ele ataca quem chega sem luz e chama os lobos pra cercar.", "viagem-breu-3", "Há marcas de garra por toda a torre. O Uivo mora aqui."],
  "boca-larga": ["genesio", "Joguei três anzóis nele e perdi os três! Ele dorme na boca da comporta. Veja com cuidado antes de chegar perto.", "viagem-brejo-1", "A corrente da comporta está presa embaixo de um corpo enorme. Ele se mexeu."],
  conde: ["gregorio", "O Conde desafia todo mundo no portão do castelo, todas as manhãs. Luta bem com a espada, mas não sabe recuar.", "viagem-altamonte-2", "O portão do castelo está fechado, e o Conde anda de um lado pro outro na frente dele."],
  "galhada-leopoldo": ["silverio", "O Galhada chama as raízes do chão. Nunca pare no mesmo lugar. Ele fica na clareira do norte.", "viagem-floresta-1", "As árvores formam uma roda em volta da clareira. No meio, algo enorme respira."],
  "rainha-jurandir": ["conceicao", "A Rainha levanta o sal do chão e prende quem fica parado. Ela não sai da bacia.", "viagem-salinas-0", "O chão está branco e rachado, e as estátuas de sal apontam todas pro mesmo lado."],
  "broca-onofre": ["parafuso", "Aquela máquina? Ela só enxerga o que faz barulho. Gira, para e gira de novo: bata quando ela parar.", "viagem-ferrovale-1", "O chão está cheio de buracos recentes. A Broca passou por aqui há pouco."],
  "olho-honorato": ["aristides", "Ele ainda junta as carroças numa roda, como fazia quando era o nosso guia. Não enxerga bem: ele ouve você.", "viagem-passo-1", "As carroças estão arrumadas em círculo, e as pegadas ao redor são enormes."],
  "khaled-malaquias": ["hassan", "Khaled luta com as quatro armas dos irmãos, uma de cada vez. Aprenda o golpe de cada uma e você tem chance.", "viagem-garganta-1", "A tenda está aberta. Khaled espera lá dentro, com as quatro armas ao lado."],
};
for (const q of Object.values(PEOPLE).flatMap((p) => [p.quest, ...(p.depois ?? [])])) {
  if (!q) continue;
  const e = ETAPAS[q.id], t = TEXTO[q.id];
  if (e) (q.passos = [{ id: "fala", k: "fala", quem: e[0], diz: e[1] }, { id: "vai", k: "vai", pedra: e[2], ve: e[3] }, { id: "mata", k: "mata", monster: q.monster }]), (q.n = q.passos.length);
  if (t) (q.ask = t[0]), (q.thanks = t[1]), !q.faz && (q.wait = ""); // `wait` vazio: o jogo diz o que falta (data/objetivo.ts)
}
// TRABALHO DO DIA: quem já fez tudo que o morador tinha de único pode repetir a caçada dele, uma vez por dia, por menos. Só vale pra caçada (chefe não).
const DE_NOVO = [
  ["Eles voltaram. Se quiser, hoje eu pago de novo pelo mesmo trabalho.", "", "Trabalho feito. Amanhã tem mais."],
  ["Preciso da sua ajuda outra vez. É o mesmo serviço de antes.", "", "Obrigado. Volte amanhã, se quiser."],
  ["Hoje tem trabalho do dia, e o pagamento sai na hora.", "", "Tudo certo. O próximo é só amanhã."],
];
const redondo = (n: number) => { const e = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.max(1, Math.round(n / e) * e); };
export const cadeia = (p: Person): Quest[] => [...(p.quest ? [p.quest, ...(p.depois ?? [])] : []), ...(p.novas ?? [])];
export const DIARIAS: Record<string, Quest> = Object.fromEntries(Object.entries(PEOPLE).flatMap(([id, p], i) => {
  const q = cadeia(p).filter((k) => k.n > 1 && !k.partes && !k.faz && !k.passos).pop(); // masmorra não vira trabalho do dia
  if (!q) return [];
  const [ask, wait, thanks] = DE_NOVO[i % DE_NOVO.length];
  return [[id, { id: "dia-" + id, title: q.title, monster: q.monster, n: q.n, nv: q.nv, xp: redondo(q.xp * 0.5), gold: redondo(q.gold * 0.4), dia: true, ask, wait, thanks } as Quest]];
}));
export const QUESTS: Quest[] = [...Object.values(PEOPLE).flatMap(cadeia), ...Object.values(DIARIAS)];
for (const q of QUESTS) if (!q.partes && !q.faz && !q.passos) q.ver = verDe(q.monster, q.nv); // fica escrita: mudar o nível da missão não troca o bicho
// na ordem em que vale a pena aprender: é a que o quadro de missões sugere a quem está começando
export const LICOES: Quest[] = ["aprende-reforco", "aprende-runa", "aprende-ervas", "aprende-pocao", "aprende-leilao"].map((id) => QUESTS.find((q) => q.id === id)!);
export const NV_LICAO = 15; // até que nível o quadro sugere
export const licaoAgora = (nivel: number, feitas: Feitas): Quest | null => (nivel > NV_LICAO || LICOES.some((q) => feitas[q.id] && !feitas[q.id].done) ? null : LICOES.find((q) => !q.off && !feitas[q.id]?.done) ?? null);
export const donoDe = (q: Quest) => (q.dia ? q.id.slice(4) : Object.keys(PEOPLE).find((k) => cadeia(PEOPLE[k]).includes(q))!);
export type Feitas = Record<string, { n: number; done: boolean; em?: string; por?: string[] }>; // `por`: na de masmorra, os chefes que já caíram
export const alvosDe = (q: Quest): string[] => q.partes?.map((p) => p.monster) ?? (q.faz ? [] : [q.monster]);
// caiu um monstro: conta nesta missão? Devolve se a conta mudou
// a versão da espécie que a missão pede (versoes.ts): a do nível dela. Chefe e masmorra não têm versão
export const verDaMissao = (q: Quest): number => (q.partes || q.faz || q.passos ? 0 : q.ver ?? verDe(q.monster, q.nv));
export const eAlvo = (q: Quest, monstro: string, ver = 0): boolean => alvosDe(q).includes(monstro) && (!!q.partes || verDaMissao(q) === ver);
export function contaNa(q: Quest, s: Feitas[string] | undefined, monstro: string, ver = 0): boolean {
  if (!s || s.done || s.n >= q.n || !eAlvo(q, monstro, ver)) return false;
  if (q.passos) return faz1(s, "mata");
  if (q.partes) { if (s.por?.includes(monstro)) return false; s.n = (s.por = [...(s.por ?? []), monstro]).length; return true; }
  return s.n++, true;
}
const faz1 = (s: Feitas[string], id: string) => (s.por?.includes(id) ? false : ((s.n = (s.por = [...(s.por ?? []), id]).length), true));
// a etapa que se faz agora, entre falar e investigar: uma de cada vez, na ordem
export const passoAgora = (q: Quest, s: Feitas[string] | undefined): Passo | undefined => (s && !s.done ? q.passos?.find((p) => !s.por?.includes(p.id)) : undefined);
// falou com este morador, ou chegou nesta pedra: conta em toda missão que pedia isso. Devolve as missões que andaram
export function andaPasso(feitas: Feitas | undefined, k: "fala" | "vai", onde: string): { q: Quest; p: Passo }[] {
  return QUESTS.flatMap((q) => { const s = q.passos && feitas?.[q.id], p = s ? passoAgora(q, s) : undefined; return s && p && p.k === k && (p.k === "fala" ? p.quem : p.k === "vai" ? p.pedra : "") === onde && faz1(s, p.id) ? [{ q, p }] : []; });
}
// como ela começa: o que já foi entregue na forma antiga, e o chefe de desafio que já caiu hoje (só volta amanhã), contam
export function comeca(q: Quest, feitas: Feitas, caiuHoje: (monstro: string) => boolean): Feitas[string] {
  if (q.faz) return { n: 0, done: false };
  if (q.passos) return { n: 0, done: false, por: [] };
  if (!q.partes) return { n: caiuHoje(q.monster) ? 1 : 0, done: false };
  const por = q.partes.filter((p) => feitas[p.id]?.done || caiuHoje(p.monster)).map((p) => p.monster);
  return { n: por.length, done: false, por };
}
// o que ainda se recebe: parte paga na forma antiga não paga duas vezes
export function pagaDe(q: Quest, feitas: Feitas): { xp: number; gold: number; itens: [string, number][] } {
  const l = q.partes ? q.partes.filter((p) => !feitas[p.id]?.done) : [q];
  return { xp: Math.round(l.reduce((t, p) => t + p.xp, 0) * aj("g/xp-missao")), gold: Math.round(l.reduce((t, p) => t + p.gold, 0) * aj("g/ouro-missao")), itens: l.flatMap((p) => (p.item ? [p.item] : [])) };
}
// de que nível em diante se aceita: três abaixo do dela (na de masmorra, três abaixo do primeiro chefe). Quem já está com ela na mão segue e entrega
export const nvMin = (q: Quest): number => Math.max(1, (q.partes ? Math.min(...q.partes.map((p) => p.nv)) : q.nv) - 3);
// fez uma coisa que alguma lição pede: conta nela. Devolve se mudou
export function aprendeu(d: { quests?: Feitas }, oque: Oque, of?: OficioId): boolean {
  let mudou = false;
  for (const q of LICOES) { const s = d.quests?.[q.id]; if (!s || s.done || s.n >= q.n || q.faz!.oque !== oque || (q.faz!.of && q.faz!.of !== of)) continue; s.n++, (mudou = true); }
  return mudou;
}
// ficha de antes das missões de masmorra: quem estava com uma parte na mão, ou já tinha entregue alguma, fica com a missão nova e tudo que já fez nela
export function juntaMissoes(d: { quests?: Feitas; missoesV?: number }) {
  // quem já estava com a missão quando ela ganhou etapas: se o chefe já tinha caído, está pronta; senão, começa da primeira
  for (const q of QUESTS) { const s = q.passos && d.quests?.[q.id]; if (s && !s.done && !s.por) (s.por = s.n ? q.passos!.map((p) => p.id) : []), (s.n = s.por.length); }
  if (d.missoesV) return;
  d.missoesV = 1;
  const f = (d.quests ??= {});
  for (const q of QUESTS) {
    if (!q.partes || f[q.id]) continue;
    const l = q.partes.filter((p) => f[p.id]);
    if (!l.length) continue;
    const velhas = q.partes.filter((p) => !p.id.startsWith("x-")), por = l.filter((p) => f[p.id].done || f[p.id].n >= 1).map((p) => p.monster), tudo = velhas.every((p) => f[p.id]?.done);
    f[q.id] = tudo ? { n: q.n, done: true, por: alvosDe(q) } : { n: por.length, done: false, por };
    for (const p of l) if (!f[p.id].done) delete f[p.id];
  }
}
// a missão que este morador tem agora: a primeira única que ainda não foi concluída; depois delas, o trabalho do dia, se o de hoje ainda não foi entregue
export const missaoDe = (id: string, feitas: Feitas, hoje: string): Quest | undefined => {
  const p = PEOPLE[id], l = p && cadeia(p).filter((k) => !feitas[k.id]?.done && (!k.off || !!feitas[k.id])), q = l?.find((k) => feitas[k.id]?.n >= k.n) ?? l?.[0], d = DIARIAS[id], f = d && feitas[d.id];
  return q ?? (d && !(f?.done && f.em === hoje) && (!d.off || (f && !f.done)) ? d : undefined);
};
// como ela está: por aceitar, andando, pronta. A do dia entregue ontem está por aceitar de novo
export const estadoDe = (q: Quest, feitas: Feitas): "offer" | "wait" | "ready" => { const s = feitas[q.id]; return !s || s.done ? "offer" : s.n >= q.n ? "ready" : "wait"; };
// todo mundo que vende, reforça, grava ou fabrica também compra o que a pessoa não quer mais (pedido do dono, 31/12/2026). Leilão e armazém têm a janela deles
for (const p of Object.values(PEOPLE)) if (p.sells?.length || p.oficina || p.service === "refino" || p.service === "gravacao") p.buys = true;
