// O que cada morador diz, vende e pede (ids iguais aos de game/npcs.ts)
export interface Quest {
  id: string;
  title: string;
  monster: string;
  n: number;
  xp: number;
  gold: number;
  item?: [string, number];
  ask: string;
  wait: string;
  thanks: string;
}
export type Service = "refino" | "gravacao" | "armazem";
export interface Person {
  hello: string;
  service?: Service;
  sells?: string[];
  buys?: boolean;
  quest?: Quest;
}
export const PEOPLE: Record<string, Person> = {
  berta: { hello: "Bom dia, freguês! Tenho poções fresquinhas. Quem vai pro mato sem poção não volta.", sells: ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"] },
  tobias: { hello: "Pão quente! Hoje a fornada acabou, mas volte amanhã cedo." },
  nilo: {
    hello: "Aço bom não é barato. Compro o que você não usa, vendo o que falta e refino o que presta.",
    service: "refino",
    sells: ["pedra-refino-baixo", "pedra-refino-medio", "montante-enferrujado", "espada-enferrujado", "escudo-enferrujado", "arco-enferrujado", "machado-enferrujado", "cajado-enferrujado", "daikatana-enferrujado", "maca-enferrujado", "besta-enferrujado", "machados-enferrujado", "varinha-enferrujado", "head-enferrujado", "legs-enferrujado", "hands-enferrujado", "shoulders-enferrujado", "montante-bronze", "espada-bronze", "escudo-bronze", "arco-bronze", "machado-bronze", "cajado-bronze", "daikatana-bronze", "maca-bronze", "besta-bronze", "machados-bronze", "varinha-bronze", "head-bronze", "chest-bronze", "legs-bronze", "feet-bronze", ...["couro10", "pele10", "tecido10"].flatMap((k) => ["head", "chest", "legs", "feet"].map((s) => `${s}-${k}`))],
    buys: true,
  },
  iolanda: {
    hello: "Pode olhar de perto. Anel bom muda uma luta inteira.",
    sells: ["anel-combatente", "anel-arcano", "anel-muralha", "anel-critico", "anel-mira", "colar-vida", "colar-fonte", "brinco-sabio", "brinco-raposa", "bracelete-furia", "bracelete-pedra", "capa-guardiao", "capa-andarilho", "capa-arcanista"],
  },
  vasco: {
    hello: "Traga o pergaminho e a essência. Do encaixe cuido eu.",
    service: "gravacao",
    sells: ["essencia-baixo", "gravacao-atk-baixo", "gravacao-hpMax-baixo", "gravacao-def-baixo", "essencia-medio", "gravacao-atk-medio", "gravacao-hpMax-medio", "gravacao-def-medio"],
  },
  olivia: { hello: "O que entra aqui, fica aqui. Até você voltar.", service: "armazem" },
  g1: {
    hello: "Alto lá! O portão está fechado, mas a guarda paga por quem ajuda.",
    quest: { id: "lobos", title: "Lobos na Campina", monster: "lobo", n: 8, xp: 420, gold: 60, item: ["pocao-vida-p", 10], ask: "Os lobos da Campina, a oeste da estrada, estão atacando os viajantes. Abata 8 lobos e volte aqui.", wait: "Ainda ouço uivos lá fora. Termine o serviço.", thanks: "A estrada está mais segura. Aqui está o combinado." },
  },
  g2: { hello: "Ninguém entra sem ordem da Coroa. Fale com o Henrique se quiser trabalho." },
  lia: { hello: "Oi! Se for pro sítio, siga a estrada e vire a leste depois da estátua." },
  davi: { hello: "Vim do sul a pé. Se ficar sem vida, sente longe dos bichos que você se recupera." },
  rui: { hello: "Minha carroça tombou perto das Pedras Antigas. Não chegue lá sem uma boa armadura." },
  anselmo: {
    hello: "Você tem cara de quem sabe usar isso aí nas costas.",
    quest: { id: "javalis", title: "O trigal do moleiro", monster: "javali", n: 8, xp: 1500, gold: 160, item: ["legs-enferrujado", 1], ask: "Os javalis estão acabando com o meu trigal! Dê um jeito em 8 deles e eu pago bem.", wait: "Ainda tem javali pisando no meu trigo!", thanks: "Meu trigal agradece! Tome, você mereceu." },
  },
  ivo: {
    hello: "Senta aí. O ensopado é de javali.",
    quest: { id: "ursos", title: "Caça grande", monster: "urso", n: 5, xp: 6500, gold: 420, item: ["pocao-vida-m", 15], ask: "Quer caça de verdade? Tem urso no bosque ao norte do rio. Traga 5 pra conta e fico te devendo.", wait: "Cinco ursos. Nem um a menos.", thanks: "Você é caçador de verdade. Isto é seu." },
  },
  tereza: { hello: "Shhh… você vai espantar os peixes." },
  selene: {
    hello: "As runas respondem à Pedra-Mãe. Não toque nas lascas.",
    quest: { id: "rei-sepulto", title: "O rei que não dorme", monster: "rei-sepulto", n: 1, xp: 30000, gold: 1400, item: ["shoulders-bronze", 1], ask: "Debaixo da toca dos ursos, ao norte, há uma cripta mais antiga que Tresvias. Quem está enterrado lá voltou a andar. Desça três andares e devolva o sossego a ele.", wait: "A cripta fica no terceiro andar. Não vá sem uma boa armadura.", thanks: "O silêncio voltou às pedras. O reino lhe deve isto." },
  },
  kaelen: {
    hello: "Opa! Chame um lobo por vez. Se juntar mais de três, corra pro portão.",
    quest: { id: "aranha-mae", title: "O ninho debaixo do carvalho", monster: "aranha-mae", n: 1, xp: 2600, gold: 260, item: ["shoulders-enferrujado", 1], ask: "Tem uma gruta do lado do Carvalho Ancião, a oeste da estrada. No fundo dela vive uma aranha do tamanho de um boi. Ela marca o chão antes de atacar: quando ficar vermelho, saia andando. Acaba com ela?", wait: "Ela fica no segundo andar. Leve poção.", thanks: "Você acabou com a Aranha-Mãe? A primeira rodada é minha!" },
  },
  morwen: { hello: "Deixe a poção no atalho. Quem para pra procurar na mochila morre." },
};
export const QUESTS: Quest[] = Object.values(PEOPLE).flatMap((p) => (p.quest ? [p.quest] : []));
