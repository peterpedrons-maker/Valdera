import type { Mapa } from "./passagens";
import type { SpawnZone } from "./spots";

// TERRITÓRIOS DE FEROZES (REGRAS.md, "Ferozes"): o lugar de caça de quem prefere lutar um contra um. Seis inimigos por território, cada um sozinho no seu canto, longe
// bastante dos outros pra ninguém vir junto. Os cantos foram achados no chão de verdade (dá pra chegar a pé, com folga em volta, longe de spot, cidade, gruta e passagem);
// tools/confere-spots.ts confere tudo isso a cada mudança. Ficam fora das listas de spot de cada mapa de propósito: o cenário se monta por elas, e aqui nada muda de lugar
const f = (monster: string, levels: [number, number], name: string, dica: string, ferozes: [number, number][]): SpawnZone => {
  const x = Math.round(ferozes.reduce((s, q) => s + q[0], 0) / 6), z = Math.round(ferozes.reduce((s, q) => s + q[1], 0) / 6);
  return { monster, x, z, radius: Math.ceil(Math.max(...ferozes.map((q) => Math.hypot(q[0] - x, q[1] - z)))) + 2, groups: 6, groupSize: [1, 1], respawn: 45, levels, ferozes,
    spot: { id: `f-${monster}-${Math.abs(z)}`, name, lider: "", renda: "xp", modo: "sozinho", dica } };
};
export const ISOLADOS: Record<Mapa, SpawnZone[]> = {
  vale: [
    f("raposa", [3, 4], "Rastro da Raposa Velha", "Cada raposa daqui tem o seu canto e não divide com ninguém.", [[-197, 426], [-212, 435], [-224, 425], [-224, 411], [-212, 401], [-197, 409]]),
    f("vespa-trigal", [4, 6], "Vespeiro Quebrado", "O enxame se desfez. Sobraram as maiores, cada uma por si.", [[36, 316], [32, 333], [12, 333], [5, 316], [12, 299], [31, 301]]),
    f("lobo", [5, 7], "Ronda dos Lobos Sós", "Foram expulsos da alcateia por serem fortes demais.", [[-39, 145], [-52, 150], [-66, 142], [-63, 125], [-48, 122], [-34, 130]]),
    f("javali", [8, 10], "Focinho de Pedra", "Javali velho anda sozinho, e só recua pra pegar impulso.", [[-377, -21], [-390, -19], [-406, -28], [-401, -49], [-381, -48], [-366, -36]]),
    f("aranha", [10, 12], "Teias do Fundo", "Uma aranha em cada teia, e elas não gostam de vizinha.", [[-332, -301], [-344, -285], [-364, -296], [-359, -316], [-344, -328], [-327, -318]]),
    f("urso", [12, 14], "Lombo do Urso", "Cada urso marcou a sua parte do mato. Respeite uma de cada vez.", [[-121, -313], [-137, -303], [-153, -309], [-153, -325], [-144, -343], [-127, -331]]),
  ],
  estrada: [
    f("cao-selvagem", [12, 13], "Coleira Partida", "Cães que largaram o dono, ou o contrário.", [[-132, -956], [-143, -941], [-159, -944], [-166, -956], [-160, -971], [-142, -973]]),
    f("gaviao-estrada", [13, 15], "Céu Vigiado", "Cada gavião cuida do seu pedaço de estrada.", [[315, -1040], [307, -1025], [290, -1025], [284, -1040], [290, -1055], [307, -1055]]),
    f("esqueleto", [14, 16], "Guarda Sem Troca", "Ninguém veio render estes sentinelas em cem anos.", [[-133, -1077], [-143, -1065], [-157, -1073], [-162, -1088], [-149, -1099], [-133, -1093]]),
    f("bode", [16, 17], "Chifre Lascado", "Um bode por pedra. Eles resolveram isso na cabeçada.", [[-279, -1135], [-296, -1129], [-310, -1144], [-301, -1161], [-285, -1164], [-273, -1151]]),
    f("mula", [17, 19], "Passo da Teimosa", "Cada mula empacou num lugar diferente.", [[-150, -1434], [-159, -1423], [-175, -1423], [-178, -1438], [-170, -1452], [-153, -1449]]),
  ],
  morro: [
    f("bode", [16, 17], "Patamar do Bode Velho", "Quem chega até aqui em cima fica sozinho.", [[-192, -2144], [-197, -2129], [-214, -2129], [-223, -2144], [-214, -2159], [-197, -2159]]),
    f("rocha-rolante", [18, 19], "Pedras Que Voltam", "Rolaram morro abaixo e subiram de novo.", [[-198, -2232], [-205, -2215], [-223, -2221], [-226, -2236], [-217, -2247], [-203, -2245]]),
    f("ogro", [19, 21], "Mesa de Um Só", "Ogro grande não divide panela.", [[118, -2407], [106, -2394], [91, -2405], [91, -2422], [106, -2431], [123, -2424]]),
    f("ogro-atirador", [20, 22], "Mira Torta", "Cada atirador escolheu o seu canto pra jogar pedra.", [[-268, -2448], [-287, -2439], [-303, -2445], [-303, -2461], [-293, -2470], [-277, -2467]]),
    f("mastim-cela", [23, 24], "Grade Aberta", "Estes mastins arrebentaram a cela por conta própria.", [[-130, -2648], [-143, -2637], [-157, -2645], [-159, -2659], [-150, -2677], [-133, -2665]]),
  ],
  baixada: [
    f("cera-viva", [20, 21], "Vela Que Não Acaba", "Derrete, junta tudo e levanta maior.", [[16, -3427], [4, -3420], [-11, -3425], [-11, -3442], [4, -3451], [16, -3441]]),
    f("abobora", [21, 22], "Rama Perdida", "As abóboras que rolaram pra longe cresceram mais que as outras.", [[-60, -3356], [-67, -3344], [-82, -3341], [-91, -3356], [-82, -3371], [-65, -3371]]),
    f("aldeao-corrompido", [22, 23], "Quem Ficou Pra Trás", "Cada um ainda guarda a porta de uma casa que não existe mais.", [[123, -3482], [113, -3470], [99, -3470], [89, -3482], [98, -3497], [115, -3497]]),
    f("corvo", [22, 24], "Poleiro Alto", "Corvo deste tamanho já não cabe no bando.", [[275, -3363], [265, -3351], [249, -3357], [246, -3374], [259, -3382], [273, -3377]]),
    f("lobo-negro", [25, 27], "Uivo Sozinho", "Ninguém responde. Nem precisa.", [[347, -3729], [337, -3720], [323, -3725], [318, -3740], [331, -3751], [345, -3743]]),
  ],
  breu: [
    f("morcego-tronco", [25, 27], "Oco Escuro", "Um morcego por tronco, e nenhum tronco sobrando.", [[-87, -4517], [-98, -4504], [-115, -4507], [-121, -4523], [-109, -4533], [-95, -4531]]),
    f("lenhador-perdido", [26, 28], "Machado Sem Volta", "Perderam o caminho de casa e pararam de procurar.", [[132, -4485], [112, -4476], [97, -4487], [95, -4506], [112, -4510], [132, -4508]]),
    f("cogumelo", [28, 29], "Chapéu Grande", "Longe da roda, o cogumelo cresce o quanto quer.", [[-118, -4800], [-136, -4788], [-153, -4797], [-162, -4816], [-143, -4825], [-129, -4817]]),
    f("viuva-cinza", [30, 31], "Fio Comprido", "Uma viúva em cada ponta do fio.", [[-141, -5048], [-151, -5036], [-165, -5036], [-181, -5048], [-169, -5068], [-149, -5063]]),
    f("lobo-negro", [31, 32], "Olho no Pinheiro", "Lobo velho caça sozinho, sem fazer barulho.", [[39, -4862], [32, -4845], [14, -4847], [5, -4862], [15, -4874], [29, -4874]]),
  ],
  brejo: [
    f("mosquito", [28, 29], "Zumbido Grosso", "Dá pra ouvir cada um de longe.", [[-243, -6167], [-254, -6154], [-271, -6157], [-274, -6172], [-266, -6186], [-251, -6181]]),
    f("sanguessuga", [29, 30], "Água de Dono", "Cada poça tem a sua, e ela está com fome.", [[-183, -6301], [-201, -6292], [-208, -6311], [-209, -6331], [-189, -6330], [-177, -6317]]),
    f("lagarto-brejo", [30, 31], "Pedra Morna", "O lagarto maior fica com o melhor lugar no sol.", [[147, -6128], [137, -6116], [122, -6113], [113, -6128], [118, -6148], [139, -6143]]),
    f("bagre-andejo", [32, 34], "Barro Fundo", "Andam devagar, até sentir passo na lama.", [[43, -5826], [28, -5817], [8, -5822], [13, -5842], [28, -5851], [40, -5841]]),
    f("sapo-boi", [34, 35], "Coaxo Rouco", "Um sapo por poça. O resto virou comida.", [[159, -5737], [142, -5731], [131, -5747], [133, -5767], [155, -5772], [165, -5753]]),
  ],
  altamonte: [
    f("desertor", [30, 32], "Sem Bandeira", "Desertaram até do bando dos desertores.", [[102, -6972], [93, -6961], [77, -6961], [71, -6977], [82, -6990], [101, -6989]]),
    f("mastim", [32, 33], "Canil Vazio", "Treinados pra guerra, e agora sem ninguém pra mandar.", [[42, -6947], [27, -6937], [13, -6939], [5, -6953], [16, -6966], [33, -6963]]),
    f("arqueiro-desertor", [33, 34], "Flecha Contada", "Atiram pouco e não erram. Chegue perto depressa.", [[309, -7145], [295, -7137], [282, -7148], [285, -7165], [301, -7171], [311, -7159]]),
    f("falcao-caca", [35, 36], "Voo do Conde", "Cada falcão ainda cuida do pedaço que o Conde lhe deu.", [[-93, -7277], [-107, -7269], [-120, -7280], [-117, -7297], [-101, -7303], [-91, -7291]]),
    f("touro", [36, 37], "Chão Riscado", "Um touro por pasto. As marcas no chão são o aviso.", [[-291, -7339], [-306, -7339], [-319, -7349], [-313, -7365], [-298, -7365], [-285, -7355]]),
  ],
  ferrovale: [
    f("goblin", [40, 41], "Turno Dobrado", "Trabalham por três e batem por três.", [[306, -8202], [297, -8191], [279, -8189], [269, -8208], [286, -8220], [303, -8217]]),
    f("morcego-cego", [41, 42], "Eco de Volta", "Não enxergam nada, e sabem muito bem onde você está.", [[-51, -8099], [-63, -8089], [-77, -8091], [-85, -8105], [-74, -8118], [-55, -8117]]),
    f("toupeira", [43, 44], "Túnel Raso", "A terra treme um pouco antes. É ela.", [[-249, -8099], [-260, -8086], [-277, -8089], [-280, -8104], [-271, -8115], [-255, -8115]]),
    f("lampiao", [44, 46], "Última Lamparina", "Ficaram acesos depois que a mina fechou.", [[-258, -8282], [-269, -8267], [-285, -8270], [-292, -8282], [-286, -8297], [-269, -8297]]),
    f("escoriano", [45, 47], "Brasa Desgarrada", "Cresceram longe da ninhada, e cresceram muito.", [[204, -8558], [199, -8543], [182, -8543], [173, -8558], [182, -8573], [197, -8570]]),
  ],
  floresta: [
    f("galhudo", [32, 33], "Galhada Alta", "O dono do trecho é o que tem a galhada inteira.", [[91, -9309], [78, -9307], [65, -9317], [71, -9333], [87, -9336], [99, -9323]]),
    f("lodo-musgo", [33, 34], "Musgo Parado", "Parece chão, até andar.", [[122, -9416], [109, -9408], [95, -9413], [90, -9428], [103, -9439], [119, -9433]]),
    f("tronco-vivo", [34, 35], "Raiz Funda", "Cada tronco levou cem anos pra dar o primeiro passo.", [[207, -9421], [191, -9418], [179, -9431], [187, -9445], [200, -9447], [210, -9437]]),
    f("troll-raiz", [34, 35], "Ponte de Um Troll", "Um troll por raiz. Nenhum gosta de visita.", [[-285, -9383], [-296, -9370], [-313, -9373], [-316, -9388], [-307, -9399], [-291, -9399]]),
    f("vigia-pedra", [37, 38], "Vigia Sem Marco", "O marco sumiu. O vigia não foi avisado.", [[-81, -9655], [-98, -9649], [-106, -9665], [-101, -9679], [-87, -9684], [-75, -9671]]),
  ],
  salinas: [
    f("encrostado", [36, 37], "Casco Branco", "O sal cresceu por cima deles, camada por camada.", [[339, -10664], [332, -10647], [314, -10649], [305, -10664], [315, -10676], [331, -10679]]),
    f("olho-vidro", [37, 38], "Olhar de Longe", "Eles veem você bem antes do contrário.", [[93, -10579], [78, -10579], [68, -10589], [71, -10605], [87, -10608], [99, -10595]]),
    f("diabrete-seco", [38, 39], "Poeira Que Ri", "O riso vem de um lado, o diabrete do outro.", [[-37, -10707], [-47, -10698], [-63, -10701], [-66, -10718], [-53, -10729], [-37, -10723]]),
    f("viuva-cais", [39, 40], "Véu de Sal", "Cada uma espera um barco diferente.", [[214, -10903], [202, -10896], [187, -10901], [187, -10918], [202, -10927], [217, -10919]]),
    f("ferrao-sal", [40, 41], "Ferrão Enterrado", "Olhe pro chão. O ferrão fica pra fora.", [[307, -10935], [293, -10930], [284, -10943], [287, -10959], [303, -10962], [312, -10949]]),
  ],
  passo: [
    f("gargula-passo", [40, 41], "Asa Parada", "Parecem estátua até a neve cair do ombro.", [[136, -11767], [124, -11757], [112, -11767], [109, -11782], [124, -11791], [139, -11783]]),
    f("bloco-vivo", [41, 42], "Pedra Sobre Pedra", "Se empilharam sozinhos, e não querem ajuda.", [[-39, -11843], [-51, -11833], [-65, -11835], [-73, -11849], [-61, -11859], [-47, -11857]]),
    f("goblin-neve", [42, 42], "Pegada Funda", "Goblin que anda sozinho aqui em cima aprendeu a bater primeiro.", [[307, -11826], [292, -11817], [280, -11827], [277, -11842], [292, -11851], [309, -11844]]),
    f("garra-branca", [44, 44], "Garra no Gelo", "Um por gruta, e cada marca na parede é um aviso.", [[327, -11939], [315, -11929], [299, -11929], [293, -11945], [305, -11955], [319, -11953]]),
    f("sineiro-gelo", [44, 45], "Sino Sem Hora", "Tocam sozinhos, cada um no seu tempo.", [[67, -12009], [53, -12004], [44, -12017], [47, -12033], [63, -12036], [72, -12023]]),
  ],
  garganta: [
    f("saqueador", [42, 43], "Parte do Saque", "Fugiram com a parte dos outros. Ninguém teve coragem de cobrar.", [[249, -13480], [232, -13473], [217, -13481], [220, -13497], [232, -13504], [247, -13499]]),
    f("lanceiro-saqueador", [43, 44], "Lança Fincada", "Cada lança no chão marca até onde dá pra chegar.", [[315, -13394], [307, -13379], [290, -13379], [284, -13394], [291, -13406], [305, -13406]]),
    f("serpe-areia", [44, 45], "Areia Que Anda", "A serpe maior caça longe do ninho.", [[345, -13331], [333, -13321], [317, -13321], [305, -13338], [322, -13350], [339, -13347]]),
    f("besta-carga", [45, 45], "Carga Solta", "Romperam os arreios e nunca mais deixaram ninguém chegar perto.", [[-166, -13346], [-179, -13335], [-193, -13343], [-195, -13357], [-185, -13369], [-169, -13363]]),
    f("atirador-funda", [47, 47], "Funda Longa", "Cada atirador tem a sua pedra alta e uma pilha de munição.", [[-287, -13242], [-302, -13236], [-314, -13243], [-317, -13258], [-302, -13267], [-287, -13259]]),
  ],
};
