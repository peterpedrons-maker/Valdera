// SERRARIA VELHA (masmorra de garimpo 30–32, Mata do Breu). Planta feita à mão, uma história só, de cima pra baixo:
//
//   O império fez a serraria pra cortar o pinheiro do Breu. Não havia rio: quem tocava a serra era a roda de pisar, com oito bois
//   andando dentro dela, no subsolo. A serra era de aço bom, e aço bom enferruja: guardavam as lâminas deitadas em caixa de serragem
//   seca. Era o lugar mais seco da mata, e por isso os vigias também tinham o posto lá embaixo.
//   Há sessenta anos o coveiro de Vila Velha encomendou duzentos e doze caixões, com pressa. Não mandou nome: mandou medida. Quem lia era
//   Mestre Olegário, o carpinteiro, que sabia a medida de todo mundo de olhar. Entregou noventa e sete. No meio da conta reconheceu a
//   medida da mulher. Depois a do irmão. Depois os quarenta do corte, os sete vigias, a turma da serra. A última linha era a dele.
//   Olegário fez a conta de quem entende de encomenda: caixão sem tampa não se entrega, e caixão que não se entrega não enterra ninguém.
//   Na noite em que os lampiões apagaram, ele pregou a porta por dentro e foi serrar a tampa do último. Serra todo dia. Ela nunca serve.
//   Os sete vigias que Simão mandou buscar a turma já estavam lá dentro. Ouviram a corneta dele chamar, dois longos e um curto, até acabar.
//   A madeira dos últimos quarenta caixões era a do Pinheiro-Mãe. Não secou: criou raiz. Quem ficou perto foi ficando de madeira também.
//   Ninguém ali morreu. Ninguém ali está vivo. O último boi caiu na roda, e ninguém desatrelou: ele continua andando.
//
// 1º andar, o galpão: a serra anda, a porta está pregada, e só a serragem ainda sai, pela bica. É por ela que se entra.
// 2º, embaixo: a roda, o breu que vedava os caixões e o posto dos vigias. 3º, a oficina: a lista, os quarenta que enraizaram, e a tampa.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));

// ================================================================= 1º andar: o galpão
function galpao(): AndarMina {
  const P = new Planta()
    .sala(8, 22, 39, 37) // o galpão: a tora entra pelo oeste, passa na serra e sai tábua pro leste
    .sala(7, 7, 17, 18).sala(11, 19, 13, 21) // pátio coberto das toras
    .sala(22, 7, 40, 16).sala(24, 17, 26, 21) // o secador
    .sala(41, 24, 45, 34).sala(40, 28, 40, 29); // onde se afiava
  P.fecha(11, 29, 22, 30).fecha(24, 28, 25, 31).fecha(28, 29, 33, 30).fecha(30, 23, 32, 24);
  for (const z of [25, 34]) for (const x of [16, 27, 36]) P.fecha(x, z, x, z);
  P.fecha(25, 9, 29, 10).fecha(25, 13, 29, 14).fecha(33, 9, 37, 10).fecha(33, 13, 37, 14);
  // a bica da serragem, larga; e a porta, que tomava seis passos e não abre
  for (let z = 38; z <= 40; z++) for (let x = 33; x <= 38; x++) P.open[z * FS + x] = 2;
  for (let x = 19; x <= 25; x++) P.open[38 * FS + x] = 2;
  return {
    sub: "O galpão · térreo", levels: [30, 31], open: P.open, up: [35, 37], down: [9, 9], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "bica", x: 35.5, z: 38 }, { k: "monte-serragem", x: 38.2, z: 36, n: 1.1 }, { k: "porta-pregada", x: 22, z: 38 }, { k: "prego-chao", x: 24.4, z: 36.4 },
      ...varios("chao-serraria", [[24, 32.6, 1], [30, 27, 1], [18, 26.6, 0.8], [33, 33.4, 1], [12, 33, 0.8], [18, 33, 1], [31, 11.6, 0.8], [12, 12, 0.7], [43, 29, 0.4], [25, 19, 0.4], [12, 20, 0.4]]),
      // a serra de quadro, com a tora no carro e as tábuas do outro lado: anda sozinha
      { k: "carro-tora", x: 16.5, z: 29.5 }, { k: "quadro-serra", x: 24.5, z: 29.5 }, { k: "tabuas-saindo", x: 30.5, z: 29.5 }, { k: "monte-serragem", x: 26.6, z: 32.2, n: 0.9 }, { k: "monte-serragem", x: 22.6, z: 27, n: 0.7 },
      ...varios("esteio", [25, 34].flatMap((z) => [16, 27, 36].map((x): [number, number] => [x, z]))),
      ...varios("lampiao-breu", [[10, 22], [20, 22], [30, 22], [38, 22]]), { k: "quadro-turma", x: 33.6, z: 22 }, { k: "banco-espera", x: 17.4, z: 22.6 }, { k: "ganchos-tora", x: 13.8, z: 22 }, { k: "pilha-ripa", x: 9, z: 36.4, ry: 0.1 }, { k: "pilha-ripa", x: 8.6, z: 27, ry: W + 0.1 }, { k: "machado-toco", x: 38.4, z: 30.6 }, { k: "bancada-caixao", x: 31.4, z: 23.6, n: 0 }, { k: "barrica-breu", x: 39, z: 23.4 }, { k: "barrica-breu", x: 38, z: 22.6 }, { k: "caixao-pilha", x: 13, z: 36.6, n: 3 }, { k: "caixao-pilha", x: 28.4, z: 36.7, n: 2 },
      // pátio das toras: as de pinheiro novo e uma fatia da Mãe, em pé, do tamanho de uma porta de igreja
      { k: "fatia-mae", x: 14.4, z: 8.2 }, ...varios("pilha-tora", [[9.2, 16, 3], [15.2, 15.6, 3]]), { k: "guincho", x: 16.6, z: 11.6, v: "poco-grao" }, { k: "lampiao-breu", x: 11, z: 7 }, { k: "machado-toco", x: 11, z: 13 },
      // secador: tábua com ripa no meio, pro vento passar. Umas brotaram
      ...varios("pilha-tabua", [[27, 9.5, 5], [27, 13.5, 4], [35, 9.5, 4, 0, "broto"], [35, 13.5, 5, 0, "broto"]]), ...varios("lampiao-breu", [[24, 7], [31, 7], [39, 7]]), { k: "giz-datas", x: 28, z: 7 },
      // afiação: as lâminas na parede e as caixas de aço, deitadas em serragem
      { k: "laminas-parede", x: 43, z: 24 }, { k: "cavalete-afiar", x: 44, z: 27 }, ...varios("caixa-aco", [[41.8, 33.4, 3], [44.4, 33, 2, 0.2], [45, 30, 2, W]]), { k: "lampiao-breu", x: 41.4, z: 24 },
    ],
    notas: [
      { x: 35, z: 35, titulo: "Bica da serragem", texto: "A serragem cai morna na mão. Está fresca." },
      { x: 22, z: 36, titulo: "A porta, por dentro", texto: "Duzentos e doze pregos, um pra cada caixão da encomenda. Os últimos entraram tortos." },
      { x: 23, z: 33, titulo: "A serra", texto: "Sobe e desce no compasso de quem anda. Não há água nem vento aqui: alguém está andando lá embaixo." },
      { x: 33, z: 24, titulo: "Quadro da turma", texto: "Nove ganchos, nove plaquinhas viradas pra “dentro”. Quem saía virava pra “fora”." },
      { x: 14, z: 10, titulo: "Fatia do Pinheiro-Mãe", texto: "Setecentos anéis. Alguém contou com o dedo e parou no do ano em que nasceu. No miolo a resina ainda corre." },
      { x: 31, z: 11, titulo: "Secador", texto: "A tábua de cima tem broto verde. Foi serrada há sessenta anos." },
      { x: 43, z: 31, titulo: "Caixas de aço", texto: "“Guardar deitada, na serragem seca. Aço molhado não corta: morde.” As lâminas estão como novas." },
    ],
    props: [{ k: "teia", x: 8, z: 22 }, { k: "teia", x: 22, z: 7 }],
    zones: [
      { mix: [["serrador", 2]], x: 31, z: 34 }, { mix: [["serragem-viva", 3]], x: 36, z: 27 }, { mix: [["serrador", 1], ["cupim-soldado", 3]], x: 33, z: 26 },
      { mix: [["lamina-solta", 2]], x: 43, z: 30 }, { mix: [["cupim-soldado", 4]], x: 31, z: 12 }, { mix: [["cupim-soldado", 3], ["serrador", 1]], x: 38, z: 12 }, { mix: [["serragem-viva", 2], ["serrador", 1]], x: 23, z: 12 },
      { mix: [["serrador", 2], ["serragem-viva", 1]], x: 20, z: 25 }, { mix: [["lamina-solta", 1], ["serrador", 1]], x: 11, z: 25 }, { mix: [["cupim-soldado", 3]], x: 12, z: 12 },
      { mix: [["tiburcio", 1]], x: 17, z: 33, levels: [31, 31], boss: true },
    ],
  };
}

// ================================================================= 2º andar: a casa da roda
function roda(): AndarMina {
  const P = new Planta()
    .sala(33, 6, 43, 13) // pé da escada: onde se guardava a canga
    .sala(37, 14, 39, 20) // descida
    .sala(20, 21, 43, 36) // a casa da roda
    .sala(22, 37, 41, 42) // as baias dos oito
    .sala(16, 28, 19, 30).sala(5, 24, 15, 37) // cozinha do breu: vedava o caixão
    .sala(9, 20, 11, 23).sala(5, 7, 24, 19); // posto dos vigias
  P.fecha(28, 26, 35, 28).fecha(26, 39, 26, 42).fecha(31, 39, 31, 42).fecha(36, 39, 36, 42);
  P.fecha(7, 27, 8, 28).fecha(11, 27, 12, 28).fecha(23, 31, 23, 31).fecha(40, 31, 40, 31).fecha(10, 13, 13, 14);
  return {
    sub: "A casa da roda · 1º subsolo", levels: [30, 32], open: P.open, up: [41, 8], down: [7, 9], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      // chegada: as oito cangas, com o nome queimado na madeira
      { k: "cangas", x: 37, z: 6 }, { k: "lampiao-breu", x: 34, z: 6 }, { k: "arreio", x: 42.6, z: 6 }, { k: "sacos", x: 34, z: 12.4 }, { k: "escora", x: 38, z: 15, n: 3 }, { k: "escora", x: 38, z: 19, n: 3 },
      // a roda de pisar: mais alta que a sala, um pedaço dela roda dentro do chão
      { k: "roda-pisar", x: 31.5, z: 27 }, { k: "lampiao-breu", x: 24, z: 21 }, { k: "lampiao-breu", x: 35, z: 21 }, { k: "lampiao-breu", x: 41.6, z: 21 }, { k: "trilha-casco", x: 31.5, z: 31.4 }, { k: "esteio", x: 23, z: 31 }, { k: "esteio", x: 40, z: 31 }, { k: "monte-serragem", x: 21.4, z: 22.6, n: 1 },
      // as baias: sete vazias e varridas, uma com a palha mexida
      ...varios("divisa", [[26, 40.5], [31, 40.5], [36, 40.5]]), ...varios("cocho", [[24, 37.6], [28.6, 37.6], [33.6, 37.6], [38.8, 37.6]]), { k: "meda", x: 40.4, z: 41.6, n: 0.8 }, { k: "sinos-boi", x: 24.4, z: 21 },
      // cozinha do breu: dois tachos, um aceso
      { k: "tacho-breu", x: 7.5, z: 27.5, n: 1 }, { k: "tacho-breu", x: 11.5, z: 27.5 }, ...varios("barrica-breu", [[6, 33.4], [6, 35], [7.4, 36.4]]), { k: "caixao-vedar", x: 13.6, z: 34, ry: 0.2 }, { k: "poca-breu", x: 10, z: 31.6 }, { k: "poca-breu", x: 17.6, z: 29.2 }, { k: "lampiao-breu", x: 13.6, z: 24 },
      // posto dos vigias: sete camas, sete capas no gancho, a mesa da ronda e o cano por onde se ouvia lá fora
      ...varios("cama-vigia", [[15.6, 8], [17.6, 8], [19.6, 8], [21.6, 8], [23.4, 8]]), ...varios("cama-vigia", [[21.6, 17.4], [23.4, 17.4]]), { k: "capas-vigia", x: 11.4, z: 7 }, { k: "mesa-ronda", x: 11.5, z: 13.5 }, { k: "cano-escuta", x: 18.6, z: 7 }, { k: "caixa-aco", x: 6, z: 18, n: 3 }, { k: "caixa-aco", x: 6.2, z: 15.6, n: 2, ry: W }, { k: "escudos-vigia", x: 14, z: 7 }, { k: "lampiao-breu", x: 8.6, z: 7 }, { k: "lampiao-breu", x: 20.6, z: 7 }, { k: "conta-toque", x: 23, z: 7 },
    ],
    notas: [
      { x: 38, z: 8, titulo: "Oito cangas", texto: "Malhado. Pintado. Estrela. Mimoso. Cravo. Rochedo. Sereno. Sete estão no gancho. Falta a do Barroso." },
      { x: 27, z: 31, titulo: "Roda de pisar", texto: "A tábua do piso gastou no meio, na largura de um casco. Já foi trocada. Gastou de novo." },
      { x: 29, z: 38, titulo: "Baias", texto: "Sete varridas. Alguém ainda põe água no oitavo cocho." },
      { x: 10, z: 30, titulo: "Tacho de breu", texto: "O breu vedava o caixão pra terra não entrar. Aqui embaixo passaram nas paredes, nas frestas e, no fim, em si mesmos." },
      { x: 12, z: 16, titulo: "Mapa da ronda", texto: "Sete nomes, sete trilhas na mata. No canto, letra do Simão: “Vão buscar a turma da serraria. Eu fico tocando.”" },
      { x: 18, z: 10, titulo: "Cano de escuta", texto: "Sai na parede do pátio. Por aqui ouviram a corneta a noite toda: dois longos e um curto. Depois um longo. Depois só o fôlego." },
      { x: 23, z: 10, titulo: "Riscos", texto: "Um risco por toque que ninguém respondeu. A parede acabou antes." },
    ],
    props: [{ k: "osso", x: 41, z: 34 }, { k: "teia", x: 43, z: 6 }],
    zones: [
      { mix: [["cupim-soldado", 4]], x: 36, z: 11 }, { mix: [["serrador", 2]], x: 24, z: 25 }, { mix: [["serrador", 1], ["breeiro", 1]], x: 40, z: 25 },
      { mix: [["breeiro", 1], ["serragem-viva", 2]], x: 24, z: 40 }, { mix: [["cupim-soldado", 4]], x: 39, z: 40 },
      { mix: [["breeiro", 2]], x: 10, z: 34 }, { mix: [["breeiro", 1], ["serrador", 2]], x: 13, z: 30 }, { mix: [["serragem-viva", 3]], x: 7, z: 25 },
      { mix: [["vigia-dentro", 2]], x: 10, z: 17 }, { mix: [["vigia-dentro", 2], ["breeiro", 1]], x: 17, z: 17 }, { mix: [["vigia-dentro", 1], ["lamina-solta", 2]], x: 7, z: 12 },
      { mix: [["barroso", 1]], x: 31, z: 33, levels: [31, 31], boss: true }, { mix: [["dorvalina", 1]], x: 18, z: 12, levels: [32, 32], boss: true },
    ],
  };
}

// ================================================================= 3º andar: sob medida
function medida(): AndarMina {
  const P = new Planta()
    .sala(5, 6, 15, 15) // chegada: o depósito das alças e dos pregos
    .sala(16, 9, 19, 11).sala(20, 6, 43, 17) // a oficina
    .sala(38, 18, 40, 21).sala(23, 22, 43, 40) // os quarenta que enraizaram
    .sala(19, 30, 22, 32).sala(5, 21, 18, 41); // a sala do último
  P.fecha(24, 11, 26, 12).fecha(30, 11, 32, 12).fecha(36, 11, 38, 12);
  // duas fileiras de caixões, e o corredor que as raízes deixaram
  P.fecha(26, 25, 30, 26).fecha(34, 25, 39, 26).fecha(26, 30, 30, 31).fecha(34, 30, 39, 31).fecha(26, 35, 30, 36).fecha(34, 35, 39, 36);
  P.fecha(10, 28, 12, 31);
  return {
    sub: "Sob medida · 2º subsolo", levels: [31, 32], open: P.open, up: [8, 8], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "prateleira-alca", x: 12, z: 6 }, { k: "lampiao-breu", x: 10, z: 6 }, { k: "caixao-pilha", x: 13.4, z: 14.4, n: 4 }, { k: "caixao-pilha", x: 6.6, z: 14.4, n: 3 }, { k: "caixa-aco", x: 14.6, z: 8.4, n: 2, ry: W },
      // a oficina: três cavaletes, as medidas em ripa e, na parede, a encomenda inteira
      ...varios("bancada-caixao", [[25, 11.5, 0], [31, 11.5, 1], [37, 11.5, 2]]), { k: "rol-medidas", x: 31, z: 6 }, ...varios("ripas-medida", [[24, 6], [38, 6]]), { k: "lampiao-breu", x: 27, z: 6 }, { k: "lampiao-breu", x: 35, z: 6 }, { k: "lampiao-breu", x: 42, z: 6 }, { k: "monte-serragem", x: 22, z: 16, n: 0.9 }, { k: "monte-serragem", x: 41.6, z: 15.6, n: 1.1 }, ...varios("chao-serraria", [[25, 14, 0.9], [31, 14.6, 1], [38, 14, 0.9], [11, 34, 0.8], [11, 25, 0.8]]), { k: "ferramentas", x: 21.4, z: 6 },
      // os quarenta: madeira da Mãe. A raiz desceu do fundo do caixão e procurou o chão
      ...varios("enraizados", [[28, 25.5, 4], [36.5, 25.5, 5, 0, "aceso"], [28, 30.5, 4, 0, "aceso"], [36.5, 30.5, 5], [28, 35.5, 4], [36.5, 35.5, 5, 0, "aceso"]]), ...varios("raizes", [[32, 28, 1], [24, 33, 1], [41, 28, 1], [32, 38, 1]]), ...varios("resina", [[24, 23], [42.4, 34], [32.4, 33]]), { k: "lampiao-breu", x: 31.6, z: 22, v: "apagado" },
      // a sala do último: a serra de mão, o caixão da medida dele e, em volta, as tampas que não serviram
      { k: "ultimo-caixao", x: 11, z: 29.5 }, ...varios("tampas", [[6.6, 24, 9], [16.6, 25, 8], [6.4, 34, 9], [16.6, 36, 7], [6.8, 39.6, 6]]), { k: "cama-mestre", x: 15.6, z: 40 }, { k: "lampiao-breu", x: 8, z: 21 }, { k: "lampiao-breu", x: 14.6, z: 21 }, { k: "riscos-tampa", x: 11.4, z: 21 }, { k: "raizes", x: 16, z: 32, n: 1 },
    ],
    notas: [
      { x: 12, z: 8, titulo: "Alças", texto: "Oitocentas e quarenta e oito, quatro por caixão. Sobraram quatrocentas e sessenta: nos que ficaram, ninguém pregou. Sem alça não se carrega." },
      { x: 31, z: 8, titulo: "A encomenda", texto: "Nenhum nome, só medida. Do lado de umas, a carvão: “Rosa”. “Meu irmão”. “O menino do Tibúrcio”. “Simão”. A última: “eu”." },
      { x: 25, z: 9, titulo: "Ripas", texto: "Uma ripa pra cada pessoa da mata, cortada na altura dela. As das crianças têm vários cortes, um por ano." },
      { x: 32, z: 24, titulo: "Os quarenta do corte", texto: "Tábua do Pinheiro-Mãe. Ela não aceitou guardar os que a derrubaram: criou raiz e levantou." },
      { x: 32, z: 33, titulo: "Raiz", texto: "Entrou pelo chão de pedra e não parou. Dá pra sentir puxar, devagar, como quem bebe." },
      { x: 9, z: 26, titulo: "Tampas", texto: "Vinte e uma mil e novecentas. Uma por dia. Todas um dedo mais curtas." },
      { x: 13, z: 33, titulo: "O último caixão", texto: "É da medida dele. Por fora não falta nada. Por dentro tem um travesseiro." },
    ],
    props: [{ k: "teia", x: 43, z: 22 }],
    zones: [
      { mix: [["caixao-raiz", 1], ["serragem-viva", 2]], x: 9, z: 12 }, { mix: [["serrador", 2], ["vigia-dentro", 1]], x: 28, z: 9 }, { mix: [["lamina-solta", 3]], x: 34, z: 15 }, { mix: [["vigia-dentro", 2], ["breeiro", 1]], x: 40, z: 9 }, { mix: [["serrador", 2], ["breeiro", 1]], x: 28, z: 15 },
      { mix: [["caixao-raiz", 2]], x: 41, z: 24 }, { mix: [["caixao-raiz", 2], ["cupim-soldado", 3]], x: 32, z: 28 }, { mix: [["caixao-raiz", 2]], x: 24, z: 28 }, { mix: [["caixao-raiz", 1], ["vigia-dentro", 1], ["serrador", 1]], x: 32, z: 38 }, { mix: [["cupim-soldado", 4]], x: 41, z: 38 }, { mix: [["caixao-raiz", 1], ["serrador", 2]], x: 24, z: 38 },
      { mix: [["olegario", 1]], x: 11, z: 35, levels: [32, 32], boss: true },
    ],
  };
}
export const SERRARIA_ANDARES: (() => AndarMina)[] = [galpao, roda, medida];
export const SERRARIA_ENTRADA: [number, number] = noMundo("breu", 95, 112);
