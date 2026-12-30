# Bestiário de Aurem

Todo monstro dos mapas abertos: **174 comuns**, cada um só no seu mapa e com um jeito próprio de lutar, mais **58 raros com nome** e os
chefes. O plano geral está no [`MUNDO.md`](MUNDO.md). As masmorras têm os seus próprios, que entram aqui quando cada uma for feita.

✅ **Os 174 comuns e os 58 raros já existem**, com corpo, retrato, números e jeito de lutar. Dá pra enfrentar qualquer um no **Campo de Prova**, na
tela de início. No mundo, por enquanto, só os do Vale do Trigal e das cavernas têm onde morar: os outros entram junto com o mapa deles.
✅ Os 58 raros têm marca própria (peça, coroa, roupa ou arma que só eles usam) e os 31 chefes têm corpo, golpes, poses, efeitos e fases só deles (`src/sim/data/chefes.ts`). Todos dá pra enfrentar no Campo de Prova. 🕓 Os monstros das masmorras vêm depois.

Os dados ficam em `src/sim/data/bestiario.ts`, e quem executa golpes e manias é `src/sim/bicho.ts`.

**Como ler:** são 6 comuns por mapa, espalhados pelas áreas de nível dele. O **raro** demora de 1 a 3 horas pra voltar, é mais forte e
sempre derruba algo bom; cada um tem um item que só ele dá.


## Ritmo de chefe (vale pra todos, e pra todo chefe novo)

Quem joga achou os chefes lentos e os efeitos estranhos. Medido em luta simulada: **79% do tempo o chefe estava congelado** (31% de pé, 48% na mesma pose
esperando o golpe), e em 56 golpes a coisa caía do céu sem ele encostar. Em outros jogos o chefe bate sem parar (no WoW clássico, a cada 2 s, e os golpes
fortes entram no meio), persegue, puxa e investe; o aviso de golpe médio fica perto de 0,65 a 0,9 s e só o muito forte passa disso. A regra daqui:

- **Chefe bate com o que tem na mão ou com o corpo.** Arma, corrente, ombro, dente. Coisa caindo do céu só quando alguém ou algo de verdade a derruba, e no
  máximo um golpe assim por chefe. Nunca comida, enfeite ou objeto miúdo.
- **O que ele arremessa sai da mão dele** (`joga:` em `golpes-fx.ts`): faz a curva no ar e chega com a pancada. Rola pelo chão: `rola:`. Vai na corrente e volta:
  `gancho:`. Voa de ponta, sem girar: `voa:` com o objeto em `RETO`. Cair do céu (`cai:`) é só flecha de aliado, teto e muro que desabam (`tools/confere-sons.mjs` barra o resto).
- **Meio segundo pra internet** (`REACAO`, em `src/sim/bicho.ts`): todo golpe marcado de chefe fica canalizando 0,5 s a mais do que a conta abaixo dá, inclusive nas fúrias. A área vermelha aparece na mesma hora e cai depois. Só chefe; `npm run arena` mede todos (nenhum avisa menos de 0,9 s).
- **Aviso curto e justo**: escreva `w` normalmente em `chefes.ts`; `preparo` (`src/sim/bicho.ts`) encolhe e nunca passa do que dá pra sair andando.
- **Não para**: golpe comum em sequência (dois rápidos e um pesado, `bate`), um passo em volta de você depois dela (`rodeia`), vem atrás se você sai no meio
  de uma sequência (`follow`), e continua lutando enquanto a chuva dele cai (`SOLTO`).
- **O corpo mostra a força**: a pose vai carregando até a pancada, desce junto com o dano e repete o esforço em cada queda da série (`play` em `creature.ts`); a
  arma deixa rastro. Golpe que repete (`again`) volta pelo mesmo caminho sozinho; se quiser outra pose, escreva `"id@"`.
- **Confira numa luta de verdade**, não em golpe solto: `node tools/filma-chefe.mjs`. Dificuldade se mede com as oito classes, antes e depois.

## Barra de vida de chefe

Todo chefe (`boss: true`) tem a vida dele **no topo da tela**, grande, com rosto, nome, nível e porcentagem. Ela aparece quando a luta começa e fica até o fim, mesmo que o alvo marcado seja um ajudante. Os riscos na barra são as viradas de fase. Embaixo dela saem o golpe grande que ele prepara (barra de conjuração) e o recado do que ele está fazendo. É automático (`Game.luta` e `Luta` em `ui/Hud.tsx`): chefe novo já nasce com ela. Só o rosto
precisa ser gerado: `node tools/icones.mjs bichos` a cada leva de monstro (`npm run sons` barra quem ficou sem).

## Fúria de chefe (todo chefe tem a sua)

Uma ou duas vezes por luta, quando a vida dele passa de certo ponto, o chefe parte pra cima de verdade. **É sempre luta: ou se foge de um ataque, ou se bate
em alguma coisa.** A primeira versão tinha charada (adivinhar em qual barril ele entrou, decorar a ordem das velas, ficar parado quando o olho abre, esperar
12 segundos no círculo certo) e o chefe congelava enquanto isso. Quem joga reprovou, com razão: o jogo é de ação o tempo todo. Isso **não volta**:

- **Proibido**: adivinhar, decorar, contar, esperar parado, ficar num lugar certo, montar quebra-cabeça. `npm run sons` só aceita os dez tipos abaixo.
- **O chefe nunca para**: ele anda, arma ou bate do primeiro ao último segundo. Virada de fase espera a fúria acabar. Meta medida: parado menos de 20% do tempo,
  e nunca mais que um instante de cada vez.
- **Emendado**: sequência não tem golpe comum no meio; do começo ao fim leva de 4 a 8 segundos.

| Tipo | O que ele faz | O que se faz | Quem usa hoje |
|---|---|---|---|
| `investida` | corre em linha várias vezes seguidas, mirando em você | sai da frente | Barriguda, a Mortalha, Trinco, Baio, Barroso, Mil-Rebites, a Broca, o Conde |
| `salto` | pula em cima de você, um atrás do outro | corre | Lobo Alfa, Cala-Bico, Olegário, Anselma, Dona Cinza, o Uivo |
| `varre` | meia sala de cada vez, sempre pro seu lado, avançando | passa por trás dele | Rei Sepulto, Brites, Arslan, Damásia, Tomás |
| `puxa` | puxa você e bate em volta | foge antes da pancada | Honório, Sarnai, Tibúrcio, Gaspar, Cevado, Fornalho, o Capataz, Boca-Larga |
| `rastro` | o chão estoura onde você pisa, e ele continua batendo | não para de correr | Brandão, Elias, Cunha, Quirino, Dona Cinza, o Coveiro-Mor |
| `redemoinho` | gira e vem atrás de você | foge dele | João-de-Palha, o Casal, Fabrício, Dois-Turnos |
| `bomba` | está em você, e ele vem atrás | leva pra longe dele | Pavio, Leocádia, Balbina, Tomás |
| `escudo` | se fecha e continua lutando; no fim, estoura | quebra a guarda | Rangel, Boldo, o Quadrado |
| `reforco` | chama ajudantes que curam ele | derruba todos | Aranha-Mãe, Celestino, Dorvalina, a Rendeira |
| `persegue` | pegou alguma coisa e fugiu | alcança e bate | Nalva, Varro |

Quem faz o quê está em `src/sim/data/mec-chefes.ts`; as regras, em `src/sim/mec-chefe.ts` (`pulsa` roda a cada instante, `passa` decide o que ele faz agora); o
desenho, em `src/game/mec-fx.ts`. As de sequência usam os golpes do próprio chefe (`golpe`: de qual vêm a pose e o efeito), com o vermelho de sempre.

- **Sai da história do dono**: a balança do Fabrício, a viga do Dois-Turnos, as filhas da Rendeira. Na mesma masmorra, nenhum tipo se repete (`npm run sons` barra).
- **Recado, nunca ordem.** `emote` narra o chefe em terceira pessoa, `nome` vai na barra dele, `diz` é a fala. Nada de "fique", "saia", "pise".
- **Vermelho é saia; azul é vá até ele.** Não existe terceira cor.
- **Dá sempre pra escapar andando**: quem estava preso é solto antes de começar, e o aviso nunca é menor que o tempo de sair.
- **Ele não larga a briga** no meio da fúria, por mais longe que você corra. **Escapar bem abre o chefe** por uns 3 segundos; ficar parado custa de um terço da vida pra cima.
- **Pronto pro grupo**: as contas olham pra `W.gente()`. A bomba soma cada um que estiver perto, e a guarda cresce.
- **Teste com quem desvia e com quem fica parado**, em várias classes, e filme uma luta (`MEC=0.6 node tools/filma-chefe.mjs`).

## Chefe não precisa ser gente (daqui pra frente)

Quem joga achou humano demais: os chefes de masmorra são quase todos pessoas. Os que existem ficam (um ogro no fim de um castelo de soldados não faria sentido), mas
**masmorra nova nasce com tema de criatura inteiro, do bicho comum ao chefe**: goblins, demônios, ogros, dragões, coisas gigantes, coisas que nem corpo de gente têm.
Humano como chefe, só quando a história do lugar exigir, e no máximo um por masmorra. A primeira assim são os **Poços de Ferrovale**: troll de duas cabeças, demônio, lacraia
gigante e dragão.

## Nada de animal que existe (daqui pra frente)

Lobo, cachorro, urso, cervo, onça: todo mundo sabe de cor como é o de verdade, e qualquer diferença parece erro. **Inimigo novo é criatura inventada**
(goblin, troll, demônio, dragão, planta que anda, pedra viva, espírito, coisa sem nome), nunca bicho de zoológico, de quatro patas ou não. Também não vale
o animal com um enfeite por cima (urso com cristal nas costas continua sendo urso).

- **Gente e humanoide pode, sem medo**: bandido, saqueador, zumbi, vampiro, goblin, ogro. Esses saem bem. O que sai ruim é bicho: lobo, jacaré, cobra, ave, inseto conhecido.
- Os que já estão nos mapas prontos **ficam**.
- Quatro patas pode, quando o corpo não lembra nenhum animal conhecido (dragão, fera de pedra, coisa de seis olhos).
- Nas tabelas dos mapas que ainda não abriram, **o animal cai fora na hora de montar o mapa**; o jeito de lutar dele passa pra criatura que entra no lugar.
  Já trocados: Floresta Funda, Salinas Mortas, Subida do Passo e Garganta dos Saqueadores.

## Continente


### Vale do Trigal (1–15)

| Monstro | Corpo | Como luta |
|---|---|---|
| Lobo Cinzento | Quadrúpede | Em bando; bote |
| Javali Selvagem | Quadrúpede | Arrancada em linha |
| Urso Pardo | Quadrúpede | Patada larga |
| Raposa Ladra | Quadrúpede | Rouba ouro e foge |
| Vespa do Trigal | Inseto | Enxame rápido |
| Espinheiro | Planta | Não anda; prende quem passa |
| Ratazana | Quadrúpede | Só debaixo da terra: Porão dos Palheiros e Gruta do Carvalho |
| Gralha do Restolho | Ave | Aos pares, no grão queimado do Moinho dos Irmãos; bica e sobe |
| Rói-Corda | Quadrúpede, rara | A mãe das ratazanas, no fundo do Porão dos Palheiros |
| Aranha das Fendas | Inseto | Teia em linha; do Corte Novo pra cima, no oeste e no norte |
| Esqueleto da Guarda | Morto-vivo | Lento e forte; só no Cemitério sem Portão |

**Raros:** Orelha-Cortada, a loba velha; Presa de Ferro, o javali. **Chefe do mapa:** Aranha-Mãe, Lobo Alfa e Rei Sepulto, nas cavernas.

- **Aranha-Mãe**: *Senhora da Gruta do Carvalho.* Golpes: Teia · Bote · Chuva de fios; depois da virada, **Ninhada**.
- **Lobo Alfa**: *O primeiro da alcateia.* Golpes: Caçada · Rasgo · Uivo; depois da virada, **Luar**.
- **Rei Sepulto**: *Aquele que não quis morrer.* Golpes: Golpe real · Cortejo · Decreto; depois da virada, **Corte dos mortos**.

### Estrada Velha (12–20) ✅ mapa pronto

| Monstro | Corpo | Como luta |
|---|---|---|
| Cão Selvagem | Quadrúpede | Em bando; morde e recua |
| Bandido | Gente | Golpe duplo |
| Besteiro Bandido | Gente | De longe; foge de perto |
| Batedor Bandido | Gente | Joga areia: você erra mais |
| Mula Endoidada | Quadrúpede | Coice que empurra |
| Gavião da Estrada | Ave | Mergulha em linha |

**Raros:** Zé Três-Dedos, o cobrador; Mula-Sem-Dono. **Chefe do mapa:** Varro, o Rei dos Bandidos.

- **Varro, o Rei dos Bandidos**: *Cobra pedágio até de defunto.* Golpes: Três talhos · Troco! · Sumiu na fumaça; depois da virada, **Fogo, rapazes!**.

### Mina do Corvo ✅ (masmorra da Estrada Velha, 14–18)

| Monstro | Corpo | Como luta |
|---|---|---|
| Barrileiro da Quadrilha | Gente | Joga barril de pólvora de longe |
| Mineiro Soterrado | Morto-vivo | A picareta quebra a sua defesa |
| Carregador Soterrado | Morto-vivo | Pedra de longe, pancada de perto |
| Corvo da Mina | Ave | Em revoada; cega por um instante |
| Preso no Âmbar | Morto-vivo | Lento e duro; a resina prende |

- **Pavio-Curto**: *Abriu o que era pra ficar fechado.* Golpes: Marretada · Olha o barril! · Pra todo lado; depois da virada, **Estopim**.
- **Mestre Brandão**: *Quatorze desceram. Ele ainda conta.* Golpes: Picareta do Mestre · A escora cedeu · De volta ao serviço!; depois da virada, **O dia que caiu**.
- **Cala-Bico**: *O corvo que não avisou.* Golpes: Bicada · Rasante · Gaiola vazia · Revoada; depois da virada, **Silêncio**.

### Celeiro Abandonado ✅ (masmorra de garimpo da Estrada Velha, 17–20)

| Monstro | Corpo | Como luta |
|---|---|---|
| Ratazana da Tulha | Quadrúpede | Em bando; a mordida adoece |
| Ratazana Inchada | Quadrúpede | Ao morrer, estoura em pó de esporão, que confunde |
| Peão Endoidado | Gente | O forcado fura dois quadrados em linha; ferido, não para mais |
| Miliciano Endoidado | Gente | Lado a lado, um cobre o outro com o escudo |
| Besteiro Endoidado | Gente | Atira de longe e recua |
| Cabo Endoidado | Gente | Grita, e os outros batem mais forte |

- **João-de-Palha**: *Ficou pra guardar a colheita.* Golpes: Ceifa · Fardo! · Pó de esporão · A foice gira; depois da virada, **Ninguém leva a colheita!**.
- **A Barriguda**: *Comeu a colheita de três anos.* Golpes: Bocarra · Rolo de banha · Rabada · Ninhada; depois da virada, **Centeio azedo**.
- **Sargento Rangel**: *Ainda espera o inimigo.* Golpes: Alabarda · Limpa a frente · Besteiros, fogo! · Fecha a muralha!; depois da virada, **Ninguém passa da porta!**.

### Cripta da Vila Velha ✅ (masmorra da Baixada dos Corvos, 20–22)

| Monstro | Corpo | Como luta |
|---|---|---|
| Traça de Mortalha | Inseto | Em nuvem; o pó da asa cega por um instante |
| Cera Viva | Coisa | Lenta; espalha cera e deixa uma poça fria ao cair |
| Finado de Família | Morto-vivo | Segura pela mão; levanta de novo se não cair com uma habilidade |
| Irmão da Vela | Morto-vivo | Atira chama fria e cura os outros |
| Irmão do Coro | Morto-vivo | Enquanto canta, os outros batem mais forte |
| Jacente | Pedra | Estátua de túmulo: parado até você chegar perto |

- **Irmão Elias, o Acendedor**: *Noventa e sete acesas. Faltam cento e quinze.* Golpes: Vara de acender · Uma por uma · Apagador · Cera derretida; depois da virada, **Noventa e sete**.
- **A Mortalha**: *Comeu a roupa de trezentos anos de mortos.* Golpes: Voo rasante · Pó das asas · Enrola seguido de Mergulho · Casulos abertos (chama traças); depois da virada, **Atrás da luz**.
- **Dom Celestino, o Regente**: *Há sessenta anos na mesma página.* Golpes: Os baixos · Os tenores · Os sopranos · Pausa; depois da virada, **Todos**.
- **Vigário Honório**: *Ainda não tocou.* Golpes: Cajado · Turíbulo (corta a cura) · Penitência seguida de Absolvição · Três toques; depois da virada, **Os que faltam** e, na última fase, **A sua vela**.

### Esconderijo dos Bandidos ✅ (masmorra do Morro dos Ogros, 23–25)

| Monstro | Corpo | Como luta |
|---|---|---|
| Carcereiro Falso | Gente | Grilhão que prende o pé, e a maça vem depois |
| Mastim das Celas | Quadrúpede | Em matilha; a dentada sangra |
| Besteiro de Tocaia | Gente | Mira demorada; o tiro atravessa a sala |
| Arrombador | Gente | O pé de cabra abre a guarda; bate duas vezes |
| Moedeiro | Gente | Chumbo derretido que fica queimando no chão |
| Homem do Baú | Objeto | Parece baú até você chegar perto; rouba ouro |

- **Trinco, o Porteiro**: *Ninguém entra. Ninguém sai. Ninguém explica.* Golpes: Chave mestra · Porta na cara · Cadeado seguido de E tranca · Molho de chaves; depois da virada, **Hora do silêncio**.
- **Mestre Cunha, o Moedeiro**: *O dinheiro é falso. O chumbo, não.* Golpes: Concha de chumbo · Carimbo · Troco errado · Cara ou coroa; depois da virada, **Fundição**.
- **Nalva Tiro-Certo**: *Acerta a moeda no ar, e fica com a moeda.* Golpes: Tiro certo · Duas no mesmo buraco · Vai mais pra lá seguido de Olha pra trás · Moeda no ar; depois da virada, **Ninguém respira**.
- **Dona Brites, a Guarda-Livros**: *Varro assinava onde ela mandava.* Golpes: Estocada · Saldo devedor seguido de Cobrança · Juros · Tinta vermelha; depois da virada, **Assine aqui** e, na última fase, **Liquidação**.

### Serraria Velha ✅ (masmorra de garimpo da Mata do Breu, 30–32)

| Monstro | Tipo | Como luta |
|---|---|---|
| Serrador | Gente | Serrote de tora: vai e vem, e o corte sangra |
| Breeiro | Gente | De longe: concha de breu fervendo, que gruda no pé e fica queimando; foge de perto |
| Vigia de Dentro | Gente | Apanhou, toca a corneta: quem ouve, vem. Meio de casca, segura parte do dano |
| Cupim Soldado | Bicho | Em bando; a pinça abre a armadura |
| Serragem Viva | Coisa | Redemoinho de pó: cega e escapa da lâmina |
| Lâmina Solta | Coisa | Fita de aço que rasteja e dá o bote em linha reta |
| Caixão Enraizado | Coisa | Parece mais um da fila; a raiz prende o pé e a tampa bate |
| **Tibúrcio, do Cabo de Cá** | Chefe 31 | Serra de dois cabos com um dono só: vai e vem, tora que rola, serragem na cara, cunha e marreta que racham o piso; na segunda fase, "Puxa daí!" traz você pra perto e racha no meio |
| **Barroso** | Chefe 31 | O oitavo boi, com a canga rachada: chifrada que empurra, corrida em linha, a roda passando em faixas, lampião no chifre; no fim, bate por oito |
| **Dorvalina, a Vigia de Dentro** | Chefe 32 | Alabarda e lampião: ronda, facho que cega, **dois longos e um curto** na corneta, volta inteira de alabarda; chama a turma da noite |
| **Mestre Olegário** | Chefe 32 | **Tira a medida** (prende) **e fecha** (salta em cima: sai de baixo!), prego por prego arremessado, a encomenda de um lado e do outro, a Mãe pegando de volta e, no fim, a serra que não para |

### Casulos do Breu ✅ (masmorra de especialidade da Mata do Breu, 33–35)

| Monstro | Tipo | Como luta |
|---|---|---|
| Aranhiço | Bicho | Em bando; pula no que se mexe e deixa o passo lento |
| Aranha Cordoeira | Bicho | Com o carretel nas costas: joga o fio de longe e puxa você; de perto, enrola |
| Perdigueiro da Cordoaria | Bicho | Em matilha; aponta a caça, e quem é apontado apanha mais de todos |
| Caçador que Dorme | Gente | De olhos fechados; a flecha leva fio e prende o passo; foge de perto |
| Armadeiro | Gente | Joga a boca de ferro onde você vai pisar e vem de facão |
| Mal-Acordado | Gente | Meio dentro do casulo; na metade da vida, acorda mais e bate mais |
| Carretel Solto | Coisa | Rola em linha reta; quebrado, solta os aranhiços que moravam dentro |
| **Gaspar, o Cordoeiro** | Chefe 33 | Chicote de corda; dez passos pra trás puxando você, **e o tranco**; na segunda fase, o nó de dezoito pernas |
| **Quirino, o Armador** | Chefe 34 | Boca de ferro na corrente, armadilhas em xadrez, a rede **e o fosso**, o pio que chama os cães; no fim, todas de uma vez |
| **A Rendeira** | Chefe 34 | Cega: apalpa, crava perna por perna, faz o ponto miúdo no chão, embala e canta; **segue o guizo** em linha reta |
| **Mestra Leocádia, a Caçadora-Mor** | Chefe 35 | Arco longo: flecha de fio, três de uma vez; **apaga a luz e atira no escuro**; acorda quem dorme e, no fim, atira quarenta pro alto |

### Pedreira de Salgema ✅ (masmorra de garimpo das Salinas Mortas, 43–45)

Só criatura. Ninguém ali nasceu: foi esculpido por saudade, ou por quem foi esculpido.

| Monstro | Tipo | Como luta |
|---|---|---|
| Cópia de Mineiro | Estátua | Em fila, no mesmo passo: a picaretada abre a sua armadura |
| Saudade de Sal | Estátua | De longe: levanta o lampião em linha e cega por um instante; foge de perto |
| Arandela | Castiçal | Em bando, anda nas velas: pula e pinga cera que queima |
| Rascunho | Estátua | Ficou pela metade: a mão que ainda é bloco atordoa em área; vira o ombro em quem dá a volta |
| Salmoura Viva | Água | Rasteja, deixa o chão molhado, golfada que atrasa |
| **O Cabrestante** | Chefe 43 | O tambor de corda que perdeu os cavalos: gira as varas, joga a caçamba, **engancha e recolhe quem estiver na ponta**, atropela três vezes, solta a carga rolando; no fim a corda arrebenta em ondas. *Fúria: tem alguém na corda (três puxões)* |
| **O Lustre** | Chefe 44 | Anda em oito braços com vela no joelho: braçada, **despenca do teto três vezes**, chove pingente, mil pontas de luz que cegam, roda acesa; no fim, xadrez de velas. *Fúria: sem corrente (quatro quedas)* |
| **Mestre Cinzel** | Chefe 44 | Escultor sem rosto: marteladas em quatro, cinzel fundo em linha, **solta lasca de sal do chão**, entalhe em xis, molde que prende; no fim refaz tudo em faixas. *Fúria: vira bloco e continua batendo (quebre)* |
| **O Esteio** | Chefe 45 | O gigante que segurava o mar, de braços pra cima: baixa um, troca de perna, solta o teto, passa de ombro, **desaba com duzentos anos de peso**; depois o mar inteiro em faixas e quarenta braças em estrela. *Fúrias: o teto cai atrás de você, e os dois braços livres* |

### Forte dos Saqueadores ✅ (masmorra de especialidade da Garganta dos Saqueadores, 47–50)

Só criatura. O que a sede de vinte e sete homens pôs em pé: jarra, caneco, farda, portão, e ela mesma.

| Monstro | Tipo | Como luta |
|---|---|---|
| Guarda de Barro | Jarra | Em dupla e em passo: quem está do lado dele apanha menos; tampada que empurra |
| Carregador de Barro | Jarra | Duas jarras num pau: gira com as duas; larga a carga em cima de você |
| O Sedento | Seco | Magro como corda: corre, agarra, e você fica lento |
| Canequinho | Goblin | Um caneco com pé, em bando e com fome de ser enchido |
| Água Presa | Água | De longe: jorro em leque que empurra e atrasa |
| **O Rastrilho** | Chefe 47 | O portão do forte, solto da parede: morde com a grade, joga a bola da ponte levadiça, **puxa com a corrente e despenca em cima**, corre de grade aberta, faz grade subir em faixas; no fim, as vinte mãos que o empurraram. *Fúria: ninguém entra (quatro corridas)* |
| **A Mãe das Jarras** | Chefe 48 | Trezentas jarras, e ela é a primeira: colher de forno, **joga as filhas**, rola as filhas, gira feito torno, faz chão de caco em xadrez; no fim, fornada em ondas. *Fúria: a filharada desce da parede pra acudir* |
| **A Farda** | Chefe 49 | A armadura vazia do comandante que fugiu: sabre em quatro cortes, **três estocadas seguidas**, joga a água do caneco, chove caneco, marcha em cruz; no fim, reclamação em xis. *Fúrias: revista de tropa, e confisca o seu cantil* |
| **A Sede** | Chefe 50 | Sonhada por vinte e sete homens; ninguém lembrou da boca: mão estendida, chão de açude que racha em linha, **puxa tudo que é molhado e bebe**, vinte e sete mãos do chão, corre atrás procurando a boca; depois vira enchente e seca de uma vez. *Fúrias: o chão seca onde você pisa, e a água toda da sala vai pra ela* |

### Poços de Ferrovale ✅ (masmorra de especialidade das Minas de Ferrovale, 45–48)

Do bicho comum ao chefe, só criatura.

| Monstro | Tipo | Como luta |
|---|---|---|
| Goblin Foguista | Goblin | De longe: joga uma pá de brasa em leque, e o chão fica quente; foge de perto |
| Goblin da Comporta | Goblin | Anda atrás de uma porta de forno: quem está do lado dele apanha menos; investe de porta na cara |
| Troll de Carga | Troll | Vigada larga que empurra; joga entulho; se você para de bater, a ferida fecha |
| Diabrete de Fole | Demônio | Em bando e correndo: pula e deixa queimando |
| Salamandra de Caldeira | Bicho | Bafo curto; o chão por onde passa continua em brasa |
| Lacraia de Ferro | Bicho | Em bando: a pinça abre a sua armadura |
| Draco de Cinza | Dragão | Da ninhada passada: sopro largo que deixa fogo no chão, e rabada pra quem dá a volta |
| **Dois-Turnos** | Chefe 45 | Troll de duas cabeças que não se entendem: uma varre com a viga, a outra responde com o pilão; pisa em ondas; empurra barril; **quando discutem, sobra em xis pra todo mundo**; no fim as duas acordam e ele gira com tudo na mão. *Mecânica: uma cabeça dorme e a outra pede silêncio* |
| **Fornalho** | Chefe 46 | Demônio com uma fornalha na barriga: unhada em brasa, bafo de forno, **corrente que puxa e abraço que queima**, salto, línguas de fogo em faixas; no fim escancara a porta e saem diabretes. *Mecânica: puxa o ar da sala, e vem carvão junto* |
| **Mil-Rebites** | Chefe 47 | Lacraia gigante de quinze gomos: bote de ponta a ponta, tesoura, **mergulha no chão três vezes**, cospe rebite, crava todas as pernas em xadrez; no fim cospe o veio inteiro. *Mecânica: some numa de quatro tocas* |
| **Dona Cinza** | Chefe 48 | Dragão velho: mordida, sopro que varre, rabo, queixo no chão com o pescoço inteiro atrás, **voo com três ventos de asa**; depois cospe brasa pro alto e varre de parede a parede. *Mecânicas: fogo de mil anos (só atrás do basalto), e os ovos esfriando (leve o fogo até eles)* |

### Castelo dos Desertores ✅ (masmorra de especialidade dos Campos de Altamonte, 38–40)

| Monstro | Tipo | Como luta |
|---|---|---|
| Sentinela do Cerco | Gente | Escudo na frente: quem está do lado dela apanha menos; empurra com a escudada |
| Piqueiro da Brecha | Gente | Espeta a três passos e empurra; de perto, varre |
| Besteiro da Seteira | Gente | Demora pra armar; o virote atravessa a sala inteira; foge de perto |
| Racionado | Gente | Em bando e correndo: pula e leva uma poção da bolsa |
| Caldeireiro do Piche | Gente | Vira a concha de piche aceso onde você está, e o chão fica queimando; caiu, derrama o resto |
| Ganso de Guarda | Bicho | Apanhou, grita, e quem estiver perto acorda; beliscão que sangra |
| Escorpião de Muralha | Coisa | Balista com um homem só. Não anda; a lança empurra três passos |
| **Fabrício, o Despenseiro** | Chefe 38 | Três pancadas com o travessão da balança; **joga o gancho, puxa você e corta com o facão**; investe de barriga; roda o contrapeso na corrente, cada volta mais longe; varre brasa do fogão. No fim perde a conta e vem cortando |
| **O Quadrado** | Chefe 39 | Seis homens num corpo só: fecham, avançam, giram, deitam as lanças em estrela; escudo em cima que apara; no fim, **o telhado de escudos bate no chão** |
| **Anselma, a Tamboreira** | Chefe 39 | Cada golpe é um toque: a batida abre em três ondas, a marcha varre em faixas, a troca de turno inverte o xadrez; no fim, sem pausa |
| **Tomás de Altamonte** | Chefe 40 | A esgrima do pai; o brasão riscado arremessado; a contradança a dois sem par; **atravessa o salão três vezes de espada na frente**; varre a ponte com o corpo inteiro e solta a corrente |

### Moinho Submerso ✅ (masmorra de desafio do Brejo Fundo, 34–37)

| Monstro | Tipo | Como luta |
|---|---|---|
| Enfarinhado | Gente | Bate com a pá; caído, levanta uma vez, a não ser que caia com habilidade |
| Ensacadora | Gente | De longe: o saco estoura e a farinha cega; foge de perto |
| Rebolo | Coisa | Pedra de afiar solta do cavalete: atravessa a sala em linha reta |
| Massa Azeda | Coisa | Fermento do ano da cheia, de tampa na cabeça: gruda no pé e, morta, cresce de novo em duas |
| Pitu de Loca | Bicho | Fecha a casca e quase não sente; a pinça prende |
| Bagre-Andejo | Bicho | Anda na nadadeira, em bando; o bigode dá choque |
| **Balbina, a Peneireira** | Chefe 35 | Levanta farinha e risca a pá no chão: **o pó pega fogo**. Peneira feito disco, pá de grão em três golpes, saco arremessado |
| **O Casal** | Chefe 36 | Duas mós num eixo só: afastam-se e batem, rolam pela rampa, giram pra esquerda e puxam você pro meio; no fim, soltam as mós rolando |
| **O Cevado** | Chefe 36 | Suga, desaba de barriga, solta choque pelos seis bigodes e remexe o fundo do tanque |
| **Damásia, a Moleira** | Chefe 37 | Luta com a manivela arrancada: fecha a comporta em volta de você e a água desce; no fim, "Prendam o ar!": só escapa quem encosta nela |

### Fortim Abandonado ✅ (masmorra de desafio do Morro dos Ogros, 25–28)

| Monstro | Corpo | Como luta |
|---|---|---|
| Vigia do Fortim | Gente | Lança que fura 3 quadrados e empurra; lado a lado, um cobre o outro |
| Arqueiro do Fortim | Gente | Três flechas seguidas, cada uma onde você está; foge de perto |
| Laçador do Fortim | Gente | O laço puxa você pra perto e a faca vem logo atrás |
| Tecelã do Fortim | Gente | Estica o fio no chão: quem pisa fica preso |
| Cavador do Fortim | Gente | A picareta quebra a defesa; ferido, não para mais |
| Cabra-Cega | Quadrúpede | Em bando; marrada em linha reta que atordoa |

- **Boldo, o do Portão**: *Segura uma porta que ninguém empurra.* Golpes: A tranca · Empurra! · Rebate (chama vigias) · Escora! seguida da tranca; depois da virada, **O portão cede**.
- **Sarnai, a Tecelã**: *Sabe o nome de todos que nasceram aqui.* Golpes: Lançadeira · Urdume e trama · Laçada seguida de Corta o fio · O fuso gira; depois da virada, **Doze gerações**.
- **Baio**: *O último dos quarenta cavalos.* Golpes: Disparada · Coice · Empina · Ele escuta você; depois da virada, **Estouro**.
- **Arslan, o Décimo Segundo**: *Comandante do que sobrou.* Golpes: Sabre · Laço seguido de Talho de volta · À muralha! · Ninguém sai seguido de Carga da estepe; depois da virada, **Roda da estepe** e, na última fase, **Dois palmos de terra**.

### Morro dos Ogros ✅ (16–26)

| Monstro | Corpo | Como luta |
|---|---|---|
| Bode Montês | Quadrúpede | Cabeçada que atordoa |
| Ogro | Gigante | Pancada em área |
| Ogro Atirador | Gigante | Pedra de longe, com aviso |
| Filhote de Ogro | Gigante | Chama os grandes quando apanha |
| Texugo Bravo | Quadrúpede | Enterra e sai do outro lado |
| Rocha Rolante | Pedra | Desce o morro em linha reta |

**Raros:** Panela-Funda, o ogro cozinheiro; Chifre-Torto. **Chefe do mapa:** O Capataz.

- **O Capataz**: *Dono do morro e de quem passa nele.* Golpes: Chicote · Bola de ferro · Pedreira; depois da virada, **Trabalhem!**.

### Baixada dos Corvos ✅ (20–28)

| Monstro | Corpo | Como luta |
|---|---|---|
| Corvo Gigante | Ave | Em bando; cega por um instante |
| Aldeão Corrompido | Morto-vivo | Lento; agarra |
| Espantalho Vivo | Objeto | Parado até você chegar perto |
| Coveiro Corrompido | Morto-vivo | Pá em meia-lua |
| Cão de Curral Morto | Morto-vivo | Rápido; sangra |
| Abóbora Brava | Planta | Explode ao morrer |

**Raros:** A Noiva do Poço; Penas-Negras. **Chefe do mapa:** O Coveiro-Mor.

- **O Coveiro-Mor**: *Já cavou a sua.* Golpes: Cova aberta · Pá de terra · Enterro; depois da virada, **Solta os corvos**.

### Mata do Breu (25–33)

| Monstro | Corpo | Como luta |
|---|---|---|
| Lobo Negro | Quadrúpede | Em bando; ataca pelas costas |
| Aranha Gigante | Inseto | Teia que prende |
| Viúva-Cinza | Inseto | Veneno forte |
| Morcego de Tronco | Ave | Suga vida |
| Cogumelo Andante | Planta | Nuvem de esporo no chão |
| Lenhador Perdido | Gente | Machado pesado, com aviso |

**Raros:** Oito-Olhos; O Lenhador sem Sombra. **Chefe do mapa:** O Uivo.

- **O Uivo**: *O que a Mata do Breu escuta de noite.* Golpes: Dilacerar · Salto · O uivo; depois da virada, **Dentro da névoa**.

### Brejo Fundo (28–36)

| Monstro | Corpo | Como luta |
|---|---|---|
| Sapo-Boi | Rasteiro | Puxa com a língua |
| Sanguessuga | Rasteiro | Gruda e rouba vida |
| Lagarto do Brejo | Rasteiro | Rabada pra trás |
| Mosquito Gigante | Inseto | Enxame; febre |
| Afogado do Brejo | Morto-vivo | Sai da água de surpresa |
| Catador do Brejo | Gente | Rede que prende |

**Raros:** Dona Lama; Papo-Verde. **Chefe do mapa:** Boca-Larga, o Jacaré Ancião.

- **Boca-Larga**: *O jacaré que virou brejo.* Golpes: Bocarra · Rolamento · Rabada; depois da virada, **Maré de lama**.

### Campos de Altamonte ✅ (30–38)

| Monstro | Corpo | Como luta |
|---|---|---|
| Desertor | Gente | Em dupla; um defende o outro |
| Cavaleiro Desertor | Gente | Carga em linha longa |
| Mastim de Guerra | Quadrúpede | Segura e não solta |
| Arqueiro Desertor | Gente | Chuva de flecha em área |
| Touro Bravo | Quadrúpede | Arrancada que vira na parede |
| Falcão de Caça | Ave | Marca você pros outros |

**Raros:** Sir Ulrico, o Traidor; Chifre-de-Prata. **Chefe do mapa:** O Conde sem Terra.

- **O Conde sem Terra**: *Perdeu tudo, menos o orgulho.* Golpes: Estocada · Carga do Conde · Isto era meu!; depois da virada, **Contradança**.

### Minas de Ferrovale ✅ (40–48)

| Monstro | Corpo | Como luta |
|---|---|---|
| Goblin de Turno | Goblin | Picareta que quebra a defesa |
| Goblin do Estopim | Goblin | Bomba de pavio comprido: estoura depois, onde você estava |
| Goblin Feitor | Goblin | O apito apressa os outros |
| Filhote de Escória | Dragão | Enche o peito e sopra brasa em leque; o chão continua queimando |
| Morcego Cego | Ave | Grito que atordoa |
| Golem de Ferro | Pedra | Defesa alta, lento |
| Toupeira de Rocha | Quadrúpede | Surge embaixo de você |
| Carrinho Desgovernado | Objeto | Corre em linha reta e não para |
| Lampião Vivo | Objeto | Queima quem encosta |

**Raros:** O Vagoneiro; Veio-Vivo. **Chefe do mapa:** A Broca.

- **A Broca**: *Os mineiros soltaram, ninguém prendeu.* Golpes: Perfurar · Debaixo de você · Desmoronamento; depois da virada, **Vibração**.
  Mecânica própria: a frente não deixa passar nada, e a alavanca de parada está nas costas.

### Floresta Funda ✅ (32–40)

Corpos em `src/game/bichos/floresta.ts`, todos por contorno. Nenhum bicho de verdade.

| Monstro | Corpo | Como luta |
|---|---|---|
| Galhudo | Homem-árvore magro, de galhada seca e peito oco | Galhada em leque |
| Lodo de Musgo | Massa que engoliu pedra, cogumelo e uma estaca | Abraço molhado em volta: deixa lento. Encostado em árvore, se cura |
| Vigia de Pedra | Marco que flutua, três olhos, lascas em volta | Encara (lento) e olhar reto, em linha |
| Sombra do Mato | Vulto com o contorno da copa que ela fazia | Invisível até atacar; pula no escuro. Morre se espalhando no chão |
| Troll da Raiz | Troll com raiz crescida no corpo | Patada larga e torrão de longe; fúria com pouca vida |
| Tronco Vivo | Tronco largo, com a cara nele e a copa em cima | Raiz que prende em volta |

**Raros:** Musgo-Velho; A Dama da Raiz. **Chefe do mapa:** O Galhada.

- **O Galhada**: *O que levantou primeiro.* Golpes: Tronco · Abre caminho · Raízes · Galho comprido · Florada; depois da virada, **As quatro
  estações**. Fúrias: a raiz que estoura onde você pisa, e o vendaval de outono, que varre a clareira.

### Salinas Mortas ✅ (36–44)

Corpos em `src/game/bichos/salinas.ts`. Gente que o sal guardou, sal que resolveu andar, e o que o mar esqueceu no seco. Nenhum bicho de verdade.

| Monstro | Corpo | Como luta |
|---|---|---|
| Encrostado | Marinheiro de gorro e japona, com metade da cara e um ombro tomados pelo sal; pá de salina | Joga sal em leque: você não se cura |
| Ferrão de Sal | Lanceiro de cristal cor-de-rosa; a lança é o antebraço | Ferroada comprida, em linha, com veneno |
| Diabrete Seco | Diabrete magro de chapéu de concha e arpão quebrado | Em bando; morde mais forte quem já está ferido |
| Viúva do Cais | Vestido e véu que flutuam, com um lampião; morre ajoelhando e virando sal | Fareja quem está machucado e vem de longe |
| Golem de Sal | Pilha de sal da Coroa, com a pá fincada no ombro | Braçada larga; quebra em dois ao morrer |
| Olho de Vidro | Boia de rede com um olho dentro; pálpebra de corda | Raio em linha, de longe; o reflexo cega |

**Raros:** O Capitão da Vela; Riso-Seco. **Chefe do mapa:** A Rainha do Sal.

- **A Rainha do Sal**: *Pediu que ninguém mais fosse embora.* Golpes: Âncora · Ninguém sai · Leque de sal · A maré volta · Vira sal; depois da
  virada, **Maré cheia**. Fúrias: Ressaca (quatro varridas de âncora, avançando) e o sal que sobe atrás de você. Derruba as armas **da Maré**.

### Subida do Passo ✅ (40–48)

Corpos em `src/game/bichos/passo.ts`. O que desceu do alto quando a neve subiu, e o que gelou no lugar e continuou de serviço. Nenhum bicho de verdade.

| Monstro | Corpo | Como luta |
|---|---|---|
| Goblin da Neve | Goblin azulado de casaco acolchoado, capuz de pele e machadinhas nas costas | Joga o machado em linha; de perto se atrapalha |
| Ogro da Serra | Ogro de pele grossa, placa de osso na testa e uma roda de carroça nas costas | Abaixa a cabeça e vem: joga longe |
| Garra-Branca | Demônio da neve: máscara de osso, juba branca, galhada de gelo e braço até o joelho | Dois botes seguidos |
| Gárgula do Passo | Pedra talhada com asa de verdade, musgo e pingente de gelo | Sobe e cai em cima; a sombra chega primeiro |
| Sineiro de Gelo | Capuz e capote saindo de dentro do próprio sino rachado | Apanhou, toca: quem está perto vem ajudar |
| Bloco Vivo | Marco de cinco pedras empilhadas, com cara no meio e bandeirinha em cima | Pula e desmonta em cima de você |

**Raros:** Barba-de-Gelo (o irmão do guia, com a barba até o joelho); A Velha do Passo (cozinheira da carroça nove). **Chefe do mapa:** Olho Branco.

- **Olho Branco**: *Não vê, mas ouve você respirar.* O guia da serra, com a última carroça que achou nas costas. Golpes: Bola de neve · Pisada ·
  Alguém aí? · Achei você · Carroça nas costas; depois da virada, **Avalanche**. Fúrias: corre de braço aberto quatro vezes atrás de quem ouviu, e a
  serra solta neve a cada passo seu. Derruba as armas **do Guia**.

### Garganta dos Saqueadores ✅ (42–50)

| Monstro | Corpo | Como luta |
|---|---|---|
| Saqueador | Gente | Cimitarra em giro, em volta dele |
| Lanceiro Saqueador | Gente | Alcança 2 quadrados e estoca em linha |
| Serpe de Areia (dragão que nunca teve asa: no lugar, uma gola que se abre antes do bote) | Rasteiro | Bote com veneno que soma |
| Atirador de Funda | Gente | Atordoa de longe |
| Besta de Carga (couraça em cinta, seis olhos, a mercadoria dos outros nas costas) | Bruto | Corre reto, sem fazer curva |
| Curandeira Saqueadora | Gente | Cura os outros: mate primeiro |

**Raros:** Dente-de-Ouro; A Serpe do Poço (cresceu no fundo do poço do Tarik; anda com a corda e o balde no pescoço). **Chefe do mapa:** Khaled, Senhor dos Saqueadores.

- **Khaled**: *Senhor dos Saqueadores.* Carrega a arma de cada irmão, e cada golpe é de um deles. Golpes: As lâminas da Samira · Dança das lâminas ·
  A lança do Nassim · A marreta do Tarik · Miragem; depois da virada, **Tempestade de areia**. Fúrias: vem de duas lâminas sem recuar, cinco vezes; e
  pula quatro vezes com a marreta. Derruba as armas **dos Irmãos**.

## Ilhas da Bruma


### Praia Cinza (38–46)

| Monstro | Corpo | Como luta |
|---|---|---|
| Caranguejo-Rocha | Inseto | Fecha e fica quase imune |
| Foca-Leopardo | Rasteiro | Desliza e atropela |
| Náufrago Louco | Gente | Ataca sem ritmo |
| Gaivota Ladra | Ave | Rouba poção |
| Água-Viva da Areia | Rasteiro | Choque em volta |
| Estrela-Espinho | Rasteiro | Espinhos em cruz |

**Raros:** Pinça-de-Coral; O Último Náufrago. **Chefe do mapa:** O Velho Casco.

- **O Velho Casco**: *Mora num galeão e não aluga.* Golpes: Pinçada · Banda de canhões · Onda; depois da virada, **Dentro do casco**.

### Porto Quebrado (44–52)

| Monstro | Corpo | Como luta |
|---|---|---|
| Pirata | Gente | Corte duplo |
| Atirador Pirata | Gente | Tiro em linha, com aviso |
| Papagaio de Briga | Ave | Repete a última habilidade contra você |
| Grumete Bombeiro | Gente | Bomba no chão |
| Rato de Porão | Quadrúpede | Enxame |
| Brutamontes do Cais | Gigante | Barril em área |

**Raros:** Perna-de-Ferro; A Contramestra. **Chefe do mapa:** Capitã Ferrugem.

- **Capitã Ferrugem**: *Perdeu o braço, ganhou o porto.* Golpes: Salva · Abordagem · Barris!; depois da virada, **Punho de ferro**.

### Cemitério de Navios (50–58)

| Monstro | Corpo | Como luta |
|---|---|---|
| Marujo Afogado | Morto-vivo | Agarra em grupo |
| Serpente da Maré | Rasteiro | Jato em linha |
| Polvo da Proa | Rasteiro | Prende com 4 tentáculos |
| Âncora Viva | Objeto | Puxa e esmaga |
| Canhoneiro Fantasma | Morto-vivo | Tiro em área, longe |
| Peixe-Lanterna | Rasteiro | Atrai e morde |

**Raros:** Sete-Mastros; A Sereia Muda. **Chefe do mapa:** O Capitão Afogado.

- **O Capitão Afogado**: *Afundou de pé e continua de pé.* Golpes: Âncora · Redemoinho · Tentáculos; depois da virada, **Bafo do fundo**.

## Terra Branca


### Costa Gelada (46–54)

| Monstro | Corpo | Como luta |
|---|---|---|
| Lobo Branco | Quadrúpede | Em bando; congela o passo |
| Morsa | Rasteiro | Presas em cone |
| Caçador de Gelo | Gente | Arpão que puxa |
| Pinguim-Rei | Ave | Em fila; escorrega em linha |
| Vulto da Nevasca | Morto-vivo | Some na neve |
| Gelo Vivo | Pedra | Estilhaça ao morrer |

**Raros:** Bigode-Branco; O Arpoador. **Chefe do mapa:** Presa Longa.

- **Presa Longa**: *Quebra navio por esporte.* Golpes: Presas · Deslize · Quebra-gelo; depois da virada, **Banho gelado**.

### Vale dos Trolls (52–60)

| Monstro | Corpo | Como luta |
|---|---|---|
| Troll do Gelo | Gigante | Recupera vida: não pare |
| Troll Arremessador | Gigante | Bola de neve em área |
| Mamute Jovem | Quadrúpede | Pisão em volta |
| Xamã Troll | Gigante | Fortalece os outros |
| Lobo Montado | Quadrúpede | O cavaleiro continua a pé |
| Doninha das Neves | Quadrúpede | Rouba e foge |

**Raros:** Nariz-de-Pedra; Mãe-Troll. **Chefe do mapa:** O Avô dos Trolls.

- **O Avô dos Trolls**: *Tão velho que nasceu montanha nele.* Golpes: Varrida de tronco · Pedaço de montanha · Ronco; depois da virada, **Terremoto**.

### Penhasco dos Grifos (58–66)

| Monstro | Corpo | Como luta |
|---|---|---|
| Águia Gigante | Ave | Ergue e solta |
| Grifo Jovem | Ave | Mergulho e patada |
| Urso Branco | Quadrúpede | Patada que congela |
| Harpia da Rocha | Ave | Grito que confunde |
| Cabra do Abismo | Quadrúpede | Pula por cima de você |
| Sentinela Congelada | Morto-vivo | Acorda quando você passa |

**Raros:** Pena-de-Prata; O Vigia Eterno. **Chefe do mapa:** O Grifo da Serra.

- **O Grifo da Serra**: *Ninguém passa por cima dele.* Golpes: Lâminas de pena · Mergulho · Vendaval; depois da virada, **Tormenta**.

## Ilhas de Brasa


### Campos de Cinza (56–64)

| Monstro | Corpo | Como luta |
|---|---|---|
| Javali das Cinzas | Quadrúpede | Deixa rastro de fogo |
| Besouro de Brasa | Inseto | Explode ao morrer |
| Cão de Fuligem | Quadrúpede | Em bando; fumaça que cega |
| Queimado | Morto-vivo | Abraça e incendeia |
| Arbusto em Chamas | Planta | Fogo que se espalha |
| Urubu de Cinza | Ave | Joga brasa de cima |

**Raros:** Casca-Quente; A Queimada. **Chefe do mapa:** O Queimado-Rei.

- **O Queimado-Rei**: *Mandou acender e ficou pra ver.* Golpes: Abraço em chamas · Pira · Virou cinza; depois da virada, **Coroa de fogo**.

### Forjas Mortas (62–70)

| Monstro | Corpo | Como luta |
|---|---|---|
| Ferreiro Corrompido | Gente | Martelada que atordoa |
| Golem de Pedra | Pedra | Punho em área |
| Fole Vivo | Objeto | Sopro em cone |
| Corrente Viva | Objeto | Prende dois quadrados |
| Aprendiz Queimado | Gente | Conserta os golens |
| Tenaz | Inseto | Segura e aperta |

**Raros:** Malho-Cego; A Primeira Forja. **Chefe do mapa:** O Mestre da Bigorna.

- **O Mestre da Bigorna**: *Só larga o martelo quando acabar.* Golpes: Martelada · Chuva de bigornas · Boca da fornalha; depois da virada, **Têmpera**.

### Boca da Cratera (68–76)

| Monstro | Corpo | Como luta |
|---|---|---|
| Salamandra | Rasteiro | Cuspe de fogo em linha |
| Golem de Brasa | Pedra | Chão quente em volta |
| Lagarto de Lava | Rasteiro | Mergulha na lava |
| Ave de Fogo | Ave | Renasce uma vez |
| Bolha de Enxofre | Objeto | Veneno em área |
| Adorador da Cratera | Gente | Chama fogo do chão |

**Raros:** Língua-de-Fogo; A Ave que Não Morre. **Chefe do mapa:** Colosso de Basalto.

- **Colosso de Basalto**: *O que esfriou na boca da cratera.* Golpes: Punho · Colunas · Erupção; depois da virada, **Magma**.

## Ilha Verde


### Mata Alta (62–70)

| Monstro | Corpo | Como luta |
|---|---|---|
| Pantera | Quadrúpede | Invisível; primeiro golpe fortíssimo |
| Jiboia | Rasteiro | Aperta e segura |
| Vespa Gigante | Inseto | Enxame; veneno |
| Macaco Atirador | Quadrúpede | Joga coco de longe |
| Planta-Boca | Planta | Engole quem chega perto |
| Caçador da Mata | Gente | Dardo que adormece |

**Raros:** Sombra-Pintada; O Cipó Vivo. **Chefe do mapa:** Rosa-Brava.

- **Rosa-Brava**: *Regada com quem se perdeu.* Golpes: Chicotada de cipó · Espinheiro · Perfume; depois da virada, **Vendaval de pétalas**.

### Ruínas Cobertas (70–78)

| Monstro | Corpo | Como luta |
|---|---|---|
| Gorila | Gigante | Bate no peito e enfurece |
| Aranha-Papagaio | Inseto | Teia colorida que confunde |
| Guardião de Pedra | Pedra | Só anda quando você anda |
| Serpente Emplumada | Rasteiro | Sopro em curva |
| Sacerdote do Musgo | Gente | Cura e amaldiçoa |
| Tatu de Pedra | Quadrúpede | Enrola e rola |

**Raros:** Costas-de-Prata; A Máscara. **Chefe do mapa:** O Rei Gorila.

- **O Rei Gorila**: *A máscara escolheu ele.* Golpes: Socos · Salto do rei · Tambor de guerra; depois da virada, **Joga as ruínas**.

## Aurem


### Praia dos Mortos (72–82)

| Monstro | Corpo | Como luta |
|---|---|---|
| Soldado de Ossos | Morto-vivo | Escudo erguido de frente |
| Arqueiro de Ossos | Morto-vivo | Salva em linha |
| Caranguejo Carniceiro | Inseto | Come os caídos e cresce |
| Cavalo de Ossos | Morto-vivo | Carga |
| Gaivota Morta | Morto-vivo | Bando que atrapalha a mira |
| Remador Eterno | Morto-vivo | Remo em meia-lua |

**Raros:** O Faroleiro; Quilha-Partida. **Chefe do mapa:** O Porta-Estandarte.

- **O Porta-Estandarte**: *O exército acabou, a ordem não.* Golpes: Investida · Avante! · Volta do estandarte; depois da virada, **Fincar bandeira**.

### Necrópole de Aurem (78–88)

| Monstro | Corpo | Como luta |
|---|---|---|
| Cão de Ossos | Morto-vivo | Em bando; não morre sozinho |
| Carpideira | Morto-vivo | Choro que enfraquece |
| Cavaleiro sem Rosto | Morto-vivo | Golpe carregado |
| Anjo de Pedra | Pedra | Só anda quando você olha pro outro lado |
| Vela Viva | Objeto | Apaga a luz em volta |
| Zelador | Gente | Levanta os mortos em volta |

**Raros:** A Viúva de Mármore; O Sineiro. **Chefe do mapa:** O Rei Ossudo.

- **O Rei Ossudo**: *Quatro braços e nenhuma piedade.* Golpes: Mãos da cova · Caixa de costelas · Ossada; depois da virada, **Sopro da tumba**.

### Arrabalde (82–92)

| Monstro | Corpo | Como luta |
|---|---|---|
| Legionário Corrompido | Gente | Em formação: juntos, defendem mais |
| Mastim Imperial | Quadrúpede | Rastreia; não perde o alvo |
| Balestreiro Imperial | Gente | Virote que atravessa |
| Porta-Escudo | Gente | Protege quem está atrás |
| Mendigo Louco | Gente | Foge e volta com ajuda |
| Carroça de Guerra | Objeto | Atropela pela rua |

**Raros:** Capitão Severo; A Cadela do Imperador. **Chefe do mapa:** O Centurião.

- **O Centurião**: *Cem homens num só.* Golpes: Pilo · Escudada · Legião; depois da virada, **Testudo**.

### Bairro dos Alquimistas (88–96)

| Monstro | Corpo | Como luta |
|---|---|---|
| Alquimista Corrompido | Gente | Frasco: fogo, gelo ou veneno |
| Cobaia | Gente | Muda de forma na metade da vida |
| Frasco Vivo | Objeto | Deixa poça ao morrer |
| Homúnculo | Gente | Pequeno, rápido, em grupo |
| Autômato | Objeto | Segue um padrão fixo de golpes |
| Gosma | Rasteiro | Se divide em duas |

**Raros:** Experimento Doze; O Destilador. **Chefe do mapa:** Morvan, a Sombra.

- **Morvan, a Sombra**: *Abriu a ferida e ficou do lado de dentro.* Golpes: Passo na sombra · Mãos de baixo · Véu; depois da virada, **Eclipse**.

### Cidade Alta (92–100)

| Monstro | Corpo | Como luta |
|---|---|---|
| Guarda Imperial | Gente | Contra-ataca se você insistir |
| Estátua Viva | Pedra | Golpe lento e devastador |
| Dama da Corte | Gente | Encanta: você ataca errado |
| Lebréu de Prata | Quadrúpede | Rapidíssimo |
| Mago da Corte | Gente | Raios em tabuleiro |
| Armadura Vazia | Objeto | Levanta de novo se não for quebrada |

**Raros:** O Provador Real; A Duquesa. **Chefe do mapa:** O Camareiro.

- **O Camareiro**: *O jantar será servido.* Golpes: Reverência · Etiqueta · Lustres; depois da virada, **Sino do jantar**.

### Ferida da Pedra-Mãe (96–100)

| Monstro | Corpo | Como luta |
|---|---|---|
| Estilhaço Vivo | Pedra | Teleporta entre cristais |
| Eco do Império | Morto-vivo | Copia a sua classe |
| Devorador | Rasteiro | Rouba bênçãos |
| Raiz de Cristal | Pedra | Fura o chão em linha |
| Vulto Partido | Morto-vivo | Existe em dois lugares |
| Rasgo | Objeto | Puxa tudo pra perto |

**Raros:** O Eco Perdido; A Lasca. **Chefe do mapa:** Coração da Pedra.

- **Coração da Pedra**: *Ainda bate.* Golpes: Batida · Estilhaços · Fenda; depois da virada, **O fim do mundo**.
