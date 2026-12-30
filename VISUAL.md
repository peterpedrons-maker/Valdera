# Padrão visual — Aurem

Tudo que aparece no cenário segue estas regras. Conteúdo novo (cidade, caverna, item de mapa)
usa as mesmas peças; se faltar uma, ela entra aqui primeiro.


**A época.** Fantasia medieval. Máquina, só de madeira, corda, roda d'água, fole e contrapeso (e a Broca, que é a exceção da história de Ferrovale). Nada de trilho de trem, relógio de ponto, cartola ou coisa de fábrica.

## 1. Câmera e escala
- Câmera fixa de cima (57°), quase sem perspectiva. O que conta é **o topo e a face sul** das coisas.
- 1 quadrado = 1 metro. Personagem ≈ 1,8 m; porta 2 m; pé-direito 2,5–3 m; muralha 6 m.
- O que bloqueia ocupa quadrados inteiros: o que se vê é o que se desvia.
- **Colisão sai do desenho** (`src/game/solid.ts`): tudo que é sólido entre a canela e o peito bloqueia o
  quadrado sozinho, no vale e nas cavernas. Peça fina (cerca, muro, varal) vai no **centro** do quadrado.
  Folha, capim e flor não bloqueiam; arbusto fechado sim. Coisa sólida que se deve atravessar: `userData.soft`.
- Cerca de campo: `fieldFence` no `vale.ts`, sempre com porteira ou rombo dos dois lados.

## 2. Estilo: pintado à mão

O jogo é um desenho pintado, na linha dos MMOs de fantasia clássicos. Vale pra tudo que entrar no cenário:

1. **Forma grande, detalhe pouco.** Se de longe vira chuvisco, está errado. Telha tem meio metro, folha tem palmo e meio.
2. **O volume é pintado.** Topo claro e quente, base escura e fria, um fio de luz na quina de cima, sombra larga embaixo.
3. **O chão é fundo.** Calçada, laje e terra ficam quase de um tom só: quem salta é gente, bicho e saque. Pedra de muito contraste, só em parede.
4. **Poucas cores por lugar.** A cidade tem as cores dela (Tresvias: vermelho-tijolo, creme e ouro). Cor forte é guardada pra o que importa.
5. **Sol quente, sombra azulada.** Nunca sombra cinza.
6. **Mancha larga vem do mundo, não da textura.** O que é grande e repete aparece: sol e sombra no chão são do shader (`groundColor`).

### Superfícies
Pintadas por `tools/pintura.py` (código nosso, sem foto e sem nada baixado): grama, terra, folhiço, cascalho, calçada, lajota, terra
arada, rocha, pedra, cantaria, alvenaria, tijolo, reboco, madeira, telha, lasca, palha, casca e pano. Ferro, couro e pelo (roupa e bicho)
continuam em `tools/texturas.py`, que também guarda as ferramentas das duas.
- Cada uma traz **cor + altura + inclinação** (relevo de leve; quem dá o volume é a pintura).
- A textura dá o desenho; **a cor vem da tinta** do modelo. Mudar de cor não pede textura nova.
- **Escala única** (`SURF_M` em `src/game/surface.ts`): tijolo tem o mesmo tamanho em todo lugar. Nos telhados, `rows` em `ROOFS` (kit.ts)
  tem que bater com o número de fiadas pintadas.
- `volume()` pinta luz e sombra de uma forma, `tom()` põe quente ou frio, `pincel()` (Kuwahara) junta tudo em pincelada.
- Pra mudar ou criar: função nova em `pintura.py`, nome em `surface.ts`, rodar `python3 tools/pintura.py <nome> --prova=/tmp/prova.png`.
  Não rodar `texturas.py` sem nome: ele escreveria por cima das pintadas.
- No chão, cada material tem quanto de contraste mostra (último número de `gPut`, em `materials.ts`).

### Folhagem
O atlas é pintado em `src/game/flora.ts`: folha larga, meia clara e meia escura, poucas por cartão. O capim (`grass.ts`) é ralo de propósito:
o chão pintado aparece entre as touceiras. Folhagem solta usa o mesmo tamanho de folha das copas.

## 3. Kit de construção (`src/game/kit.ts`)
- `box` sempre com quina chanfrada; nada de canto vivo. `drum` pra torre e poço, `wall` pra parede contínua.
- `roof` / `spire`: telhado em fiadas com relevo, cumeeira, testeira e beiral. Tipos: telha, telha
  velha, ardósia, lasca, verde, palha.
- `house({...})`: embasamento de alvenaria + corpo (enxaimel, reboco, pedra ou cantaria), 1 ou 2
  andares, água-furtada, chaminé com fumaça, floreira, placa. Janela e lampião acendem à noite.
- Nenhuma casa é um caixote: `wing` (ala em L com frontão), `porch` (alpendre com pilares), `dormers`, `turn`
  e `moss` (musgo e tábua de remendo) mudam a silhueta. Vizinhas nunca repetem a mesma combinação.
- Em volta da casa há vida: muro baixo (`lowWall`), horta, varal, banco, vaso. No campo, cada área tem uma
  cena pequena que conta algo (`scenes` em `village.ts`).
- Telhado diz o que a casa é: telha = moradia/taverna, ardósia = ofício e templo, palha = gente
  simples, lasca = beira d'água e mata.

### Casas em que se entra (`src/game/casas.ts`, `src/game/interiores.ts`)

**Regra: casa habitada abre.** Quem anda até a porta (ou clica na casa) entra, sem tela de carregar. Casa fechada precisa de motivo na história.

- **Tamanho: isto é um MMO.** Onde muita gente se junta (taverna, armazém, ferraria, botica, joalheria, gravador, capela) é salão: no mínimo 11 × 7 quadrados
  por dentro, balcão comprido, porta dupla de 3 quadrados e um miolo grande livre. Casa de morador pode ser menor, com porta de 1.
- A planta está em `src/sim/data/casas.ts`, em quadrados inteiros: parede na borda, porta na parede da frente. O chão embaixo tem que ser plano (`terrain.ts`; barranco e
  rampa contam).
- Partes: **casca** (fundo, lados e mureta de 0,5 m na frente) fica sempre. **Alto** (telhado e resto da frente) some pontilhado com o jogador dentro. **Meio** (só no
  sobrado: frente do térreo e paredes de cima) some só com ele no térreo. **Folhas** da porta giram sozinhas pra quem vem entrar ou sair (quem só passa na rua não abre porta), com peso: embalam, assentam, e fecham devagar com a batida no fim. **Dentro** só se desenha com a porta aberta ou com ele lá.
- **Dois andares** (`cima`): mesmo x e z do térreo, outra planta por cima (`#` chão, `.` vão). Pelo vão se vê o salão lá embaixo, e a beira ganha guarda-corpo sozinha. A escada é
  uma fileira de degraus encostada na parede, que se sobe andando (4 quadrados): só se entra nela pelo pé ou pelo patamar. Clicar na escada, em alguém de cima ou no salão leva até lá.
  Andar de cima precisa de motivo: quarto de hóspede, cofre, ateliê.
- Dentro: atrás do balcão é de quem atende, o resto é do freguês. Tem que sobrar caminho livre da porta até o balcão. Móvel no meio do quadrado fecha o quadrado
  sozinho; encostado no fundo (até 0,4 m) não fecha. Pilar vai na quina dos quadrados, onde não fecha nada.
- Cada casa mostra o ofício de quem mora nela: nada de caixa genérica. Chão calmo (tábua escura ou laje do tamanho do quadrado), branco sempre rebaixado, fogo com a luz
  **na frente** dele. Peça com menos de 13 cm vai sem quina chanfrada, e coisa repetida em prateleira usa poucos gomos (`interiores.ts`, `box`).
- Quem está ao sul tapa quem está ao norte: sobrado só na fileira de trás, e nada de cumeeira virada pra câmera com casa logo atrás.
- Quem trabalha dentro só aparece pra quem entrou. Bicho não entra em casa.
- Tipo novo só compila com uma linha em `FACHADA`, uma em `FAZ` (interiores; `FAZ_CIMA` pro andar de cima) e uma em `DENTRO` (som, `sonoplasta.ts`).
- **Cidade nova**: linhas em `casas.ts` (use `v(id, tipo, nome, x, z, W)`, com o id começando pelo nome da cidade), cor dos panos em `COR`
  (`interiores.ts`) e jeito do telhado em `JEITO` (`casas.ts` do desenho). O mapa chama `montaCasas(site, casasDe(cz))` e devolve `casas`.
- Fileira de cima com a frente pro terreiro e fileira de baixo de costas pra ele: o meio fica livre pra gente, fogueira, carroça e poleiro.
- Cerca com a cara do lugar: paliçada no Posto, muro seco nos Canteiros, cerca de vara e lampião na Lanterna, ripa clara no Recanto.

### Outros jogadores e as janelas de gente (`src/game/social.ts`, `src/ui/Social.tsx`)
- O corpo é o mesmo `Hero` de quem joga, em malha mais leve (0,62), e nasce um por quadro. Ao sair de vista só para de se mexer; ao ir embora devolve esqueleto e material.
- Nome branco; azul se é do grupo; amarelo se está escolhido. Embaixo, a guilda em verde. A barraca é uma placa de madeira em cima da cabeça.
- Cor de cada canal da conversa: local amarelo, grupo azul, guilda verde, sussurro rosa, comércio laranja. É a mesma na linha, na aba e no campo de escrever.
- **Brasão** (`Brasao.tsx`): tudo desenhado em traço, com a mesma borda de latão das janelas. Símbolo novo entra no fim da lista, senão muda o brasão de quem já tem.
- Rosto de cada classe em `classes.webp` (`node tools/icones.mjs classes`).

### Cavalo e montaria (`bichos/cavalos.ts`, `src/game/montada.ts`)
- **Um cavalo só, no jogo inteiro:** o da carroça, o amarrado na estalagem e o que se monta são o mesmo corpo, com pelagem (`PELAGEM`) e arreio
  (`Arreio`: cabresto, carroça, viagem, tropa, guerra) diferentes. Pelagem nova é uma linha.
- A mancha e a rodela da pelagem são cor do **contorno** (`pelagem`), e não `paint`: a pintura solta vazava pra cima da manta.
- `reto: true` no `quad`: perna comprida não agacha pra pastar, estica o pescoço. Cavalo não senta nem se coça com a pata.
- Os da cidade (`critters.ts`) só ganham corpo quando alguém chega perto, e dividem a mesma malha.
- A cena da montaria: ele chega a galope pelo lado com mais chão livre, o herói pula na sela, e na descida ele vai embora sozinho até sumir na poeira.
  O herói fica colado no osso do tronco (`Def.sela`), com a pose `sela` e a rédea na mão.
- Retratos em `montarias.webp` (`node tools/icones.mjs montarias`).

### Poleiro e voo de grifo (`poleiro` em `village.ts`, `src/game/voo.ts`)

- O estrado é igual em toda cidade (tem que ser reconhecido de longe); só a flâmula muda de cor.
- Um grifo só na cena, no poleiro do mapa em que se está. O corpo é `grifo-montaria` (`bichos/aves.ts`) e as asas obedecem a `MONTA`.
- O caminho é calculado na hora e procura um lugar que valha a pena ver de cima (`sai` e `vem` de cada poleiro, em `sim/data/voo.ts`):
  cidade nova escolhe os seus. A chegada é o mesmo caminho de trás pra frente.
- Tempos: 0,6 s pra montar, 6,9 s de voo (a nuvem fecha no último segundo), a troca, 4,6 s de chegada. Não tem como pular.
- **A nuvem** (`nuvem.ts`) só abre com o outro mapa pronto e o chão pintado. Mapa que ainda não foi montado mostra a mesma nuvem em CSS, que
  continua andando com o jogo ocupado.
- Durante o voo as regras do mundo param, a tela fica limpa, a vista abre e a câmera sobe só metade da altura, pra sombra no chão contar o
  quanto ele subiu. Quem decide o que aparece é o `foco` (o ponto debaixo do grifo), e não o personagem. Barranco não dá solavanco (`chao`).
- A posição é sempre interpolada entre os pontos do caminho. Arredondar pro ponto mais perto fazia a velocidade variar 115% de um quadro pro outro
  (o voo "engasgava" mesmo a 60 quadros por segundo). Vale pra qualquer coisa que ande por uma lista de pontos.
- O chão da rota (`PINCEL.rumo`) começa a ser pintado já na conversa com o tratador; no ar, no máximo um monstro novo por quadro, e a qualidade
  automática não mexe em nada durante o voo.

## 4. Chão em camadas
- Um mapa diz quanto de cada material há em cada ponto; quem desenha a borda é a **altura das
  texturas** (a grama entra na junta da calçada, a folha cai por cima da terra). Nada de borrão.
- Calçada = cidade; terra = estrada e terreiro; folhiço = mata; cascalho = margem; arada = lavoura.
- **Chão é fundo**: onde tem gente e luta, ele é calmo (pedras quase do mesmo tom, junta rasa, um pouco mais escuro que as roupas).
  Quem salta aos olhos é personagem e monstro. Chão novo: fotografe com moradores em cima, de dia e de noite.
- Barrancos (`PLATEAUS` em `src/sim/data/vale.ts`): degrau de rocha que bloqueia, com uma rampa.

### Água que tem fundo (Brejo Fundo)

- A superfície é uma lâmina só, na mesma altura (`aguaParada` em `water.ts`), e quem desce é o relevo: 0,3 m no raso, 1,1 m no fundo. **Água é barreira** (REGRAS.md): só a beirinha se pisa, então a margem tem que se ler de longe, com barro escuro, junco ou areia antes da lâmina. Em masmorra, canal e tanque têm meio-fio (`agua` na planta, montado por `cave.ts`).
- As cores vêm por mapa (`aguaMat`). Água parada: turva, quase sem espuma. A lâmina é desenhada antes de tudo que é transparente, então o **aviso de golpe aparece por cima dela**.
- Beira e fundo são barro (`lodo` em `paintGround`), e não areia de praia.
- O relevo é somado a tudo que se desenha. O que boia ou fica em estaca passa por `boia()` (`brejo-marcos.ts`), que desconta a altura do fundo ponto a ponto.
- Tábua só onde o caminho cruza água, e a rua inteira do porto. Cor cinza: tábua amarela briga com o personagem.

## 5. Gente e bichos (`src/game/gear.ts`, `rig.ts`, `stance.ts`)
**O jogo é um MMO clássico de quadrados, e a gente dele é de desenho animado ELEGANTE**: não é
realista, não é anime, não é chibi.
- **Proporção**: cabeça ≈ 1/4,5 da altura, tronco em V, cintura fina, mãos e pés grandes; braço e perna
  afinam e abrem de novo (joelho fino → bota larga). `BONE_DEFS` + `stocky` em `hero.ts`.
- **Corpo base primeiro, equipamento por cima.** Existe um esqueleto só e um corpo só (pele, camisa,
  calça e sapato: `baseBody`). Cada peça é esculpida POR CIMA dele, um encaixe por vez, presa aos
  mesmos ossos: trocar a peça muda a forma, e toda animação serve pra toda roupa.
- **O personagem é UMA escultura só, do pescoço ao pé** (`buildCharacter` em `gear.ts`): tronco, gola, braço com
  mão, ombreira, quadril, saia e perna se fundem no mesmo volume, com junção macia (`ks` em `sculpt.ts`). Nada de
  peça pousada em cima: ombreira veste o ombro (`wear`), correia é relevo do braço, e saia, túnica e robe são volume
  maciço do corpo (`saia`), que anda com a coxa (`skirtWeights`). Pano solto só capa e tabardo.
- **O movimento é encadeado**: quadril e cabeça puxam, depois peito, braço e mão (`CHAIN` em `anim.ts`; nos golpes, quem faz isso é o coreógrafo, seção 12); nenhuma pose
  para com todas as juntas ao mesmo tempo. Parado, o corpo inteiro respira (`sway` em `articulation.ts`).
- A escultura roda num Worker (`escultor.ts`): trocar de roupa ou aparecer inimigo novo não para o jogo.
- **Cada faixa tem desenho, metal e pano próprios**, nunca a mesma peça repintada:
  1 aventureiro (couro, linho, chapéu de pena, lenço vermelho) → 2 bronze (legionário: formas
  redondas, saiote carmesim) → 3 ferro (cavaleiro: aço, azul do reino, placas em leque, penacho).
  Faixa nova = silhueta nova, mais imponente que a anterior.
- **O mesmo item veste diferente em cada classe** (`gear-classe.ts`, função `vestir`): a roupa gasta do nível 1
  vira gambeson de recruta (Guerreiro), túnica do templo (Paladino), batedora do bosque (Caçadora), peito nu
  com peles (Bárbaro) e manto de aprendiz (Mago). No ferro o Guerreiro é placa nua, bico e carmesim; o
  Paladino, do bronze em diante, é cota de malha, sobrecota comprida, marfim e asas.
- **Oficina de roupas** (`oficina.ts` + `trajes.ts`; os feitos à mão em `trajes-feitos.ts`): moldes (calota, elmo, capuz, peitoral, lâminas de ombro, luva, calça, bota) e enfeites
  (corda, corrente, xadrez, penas, galhada, chaves, lampião) que cada traje combina do seu jeito, em cinco cortes: g Guerreiro, p Paladino,
  c Caçadora, b Bárbaro, m Mago, l Clérigo (o mesmo tecido do Mago, trocado por `pecaDaClasse`), d Bardo e a Ladino (o mesmo couro da Caçadora). **Cabeça, peito e ombros são exclusivos**; luva, calça e bota mudam o acabamento. Cada conjunto tem UM
  assunto que se lê de longe (Lenhador: xadrez e corda; Carcereiro: grade e corrente; Vigia: torre; Caçada: galhada). Cuidados: `cone` tem
  ponta redonda (disco se faz com `ell`), `carve` come o que veio antes na lista, `paint` pinta o tronco todo (pra ficar por cima, `porCima`)
  e risco com menos de 0,007 some.
- **Clérigo** (`trajes-clerigo.ts`): hábito comprido, estola ou escapulário, manto curto no ombro. Chapéu pela história de cada conjunto: mitra (duas
  pontas com forro no vão, senão de lado parece orelha), barrete, coifa, capuz com raios. Armas em `armas-suporte.ts`: seis topos de báculo, livro
  aberto e sineta de torno (oca, com a boca pra baixo; maciça parece microfone).
- **Ladino** (`trajes-ladino.ts`): capuz ou pano na cabeça e o rosto sempre meio coberto, jaqueta fechada de lado com fivelas, faixa larga na cintura
  com as pontas soltas, facas à vista, antebraço enfaixado. Máscara de corpo inteiro (madeira, bico, focinho) precisa de um `paint` da mesma cor por cima,
  senão o capuz, mais fundo, manda na cor. Armas aos pares em `armas-ladino.ts` (cinco formas de adaga, garra de 2 a 4 lâminas); quem está em `PARES`
  (`rig.ts`) ganha a segunda espelhada. Efeito dele é linha fina, fumaça, sangue e veneno com peso: pouca luz.
- **Bardo** (`trajes-bardo.ts`): gibão justo de abas curtas, manga bufante com cortes de outra cor, meia-capa num ombro só, chapéu grande com pluma.
  Instrumentos em `armas-bardo.ts` (cinco caixas de alaúde, quatro tubos de flauta). O alaúde fica na mão **esquerda**, pelo braço, e `Hero.alaude`
  o gira até o tampo olhar pra frente; a direita toca. Fita de chapéu é `ring`: `cone` tem ponta redonda e vira uma bola. Cor de peça chata por
  cima de outra se faz com `paint`, senão quem está embaixo ganha.
- **Ícone da peça por classe**: `corte-<classe>.webp` guarda as peças que mudam de corte; só quem joga com a classe baixa a folha. Classe nova com
  roupa compartilhada entra em `CORTE_DE` (`tools/fotos.ts`), em `tools/blender/paletas.mjs` e em `tools/blender/monta.py`.
- **Oficina de armas** (`oficina-armas.ts`): um TEMA define lâmina, guarda, pomo, perfil de machado, cabeça de maça, topo de cajado, arco,
  besta, orbe e escudo, e os dez tipos saem dele. Variante 30 em diante. Em arma, a silhueta vem primeiro e a cor da pedra é a assinatura.
- **Poucas formas, grandes e limpas.** Uma ombreira são 2 ou 3 volumes. O cabelo são mechas largas que só
  afinam na ponta (`lock`), em três tons, encostadas umas nas outras: mecha solta vira dedo, mecha redonda
  vira balão. Se some a 60 px de altura, não precisa existir.
- **Cor chapada com um sopro de textura.** Pele, cabelo e lâmina são lisos; pano, couro e metal quase.
  Volume vem da escultura, do sombreado e do contorno escuro. Um detalhe dourado por peça.
- **Lâmina** em losango, com uma face clara e a outra escura já pintadas (`blade` em `rig.ts`).
- Rosto: olho grande e limpo, sobrancelha cheia, nariz de uma forma só, bochecha corada. No feminino,
  olho maior com cílio, sobrancelha fina, nariz e boca pequenos.
- **Luz**: a borda do lado do sol acende e a do lado da sombra escurece (contorno de pincel); o pé é mais
  escuro e azulado que a cabeça. Branco puro estoura: marfim e aço ficam um tom abaixo.
- Morador se reconhece pelo ofício de longe: touca de padeiro, avental de ferreiro, chapéu de palha.
- **Bicho tem o mesmo acabamento da gente** (monstro mais pobre que o herói é defeito). De cima se lê orelha, cara e dorso,
  então é ali que vai o contraste. Nunca marrom-escuro inteiro: some no chão. A receita, igual pra todas as famílias:
  - **Anatomia antes de enfeite**: omoplata, coxa, costela, barriga recolhida, junta, pata com dedo e unha, casco fendido;
    no gigante, peitoral, feixes do ombro, antebraço, mão com dedos (`biped` em `gigantes.ts`, `quad` em `quad.ts`).
  - **Pele é degradê**: os tons do mesmo bicho entram em `pele` (Def) e o escultor mistura um no outro; borda nítida só
    entre materiais diferentes. Tinta de pele nunca passa por cima de correia ou fivela.
  - **Pelo é volume** (`pelo` no Def, `bichos/pelo.ts`): tufos deitados no sentido do corpo; cerda em pé no lombo do javali.
    Pena é forma própria (`pena` no `box`, com haste e ponta); folha e pétala são a mesma peça (`folha`, `copa`).
  - **Olho** com órbita escura, íris, pupila, brilho e pálpebra pesada (`eyes`); aceso é brasa no fundo da órbita (`glowEyes`).
  - **Matéria tem forma**: cristal e gelo são prismas lapidados (`cristal`), basalto é coluna de seis lados (`fac` + `reto`),
    pedra é bloco lascado (`lascas`), chifre tem anel de crescimento (`chifre`), barba e cipó são mechas curvas (`mecha`).
  - Correia, colar e fivela assentam no músculo: `em(x, y)` dá o ponto da superfície, `cinta` acompanha, `bracelete` abraça.
  - Texturas de pele em `detail.ts`: 12 pelo, 14 couro grosso, 15 escama. São um sopro: se virar paralelepípedo, está forte demais.
  - Braço que levanta é **esculpido aberto** (`abre` no Def) e volta pro descanso na hora de pesar: sem isso a pele cola no
    tronco e vira teia. Bicho novo: fotografe parado, correndo, armando e golpeando.
  - Peso: esculpa com o detalhe que quiser (comum ~50 mil triângulos, chefe ~120 mil); `enxuga.ts` tira depois os que não
    aparecem (fica cerca de um terço, igual na tela) e guarda uma versão ainda mais leve só pra sombra. A escultura sai no Worker, e `adianta` (Game.ts) já põe na fila os
    bichos do mapa, do mais perto pro mais longe.
- **Perspectiva fixa**: o corpo é inclinado pra câmera (`LEAN`); quem anda vira pra direção exata do
  passo, num giro macio. Só o morador parado usa a pose de três quartos (`facing4`).
- Nome, vida e balão vão no alto da cabeça **inclinada** (`headAt`).
- Corpo de bicho mora em `bichos/` e é desenhado por `creature.ts`; quem transforma as formas em malha é `bichos/esculpe.ts` (pesos em `bichos/pele.ts`).
- **Raro não é parente pintado**: o de bicho leva peças assentadas no corpo (`bichos/enfeites.ts`: crista, coral,
  panela, mastro, coroa); o de gente tem figurino próprio em `pessoas.ts`. A marca tem que se ler na sombra.
- **Chefe humano veste o corpo do personagem** (`corpo-heroi.ts`): mesmo esqueleto, rosto, mão e capa do herói, com figurino só dele
  (`figurinos.ts`) e arma só dele (`armas-chefes.ts`). A tabela `acts` continua escrita nos 15 ossos simples e é passada pro esqueleto fino.
- **Chefe é único em tudo**: golpes em `bichos/chefes-gente.ts` e corpo e golpes das feras em `bichos/chefes-feras.ts`, uma pose por golpe com
  três tempos (arma, pancada, solta; tabela `acts`), objeto de verdade caindo ou brotando no quadrado
  marcado (`golpes-fx.ts`: bigorna, lápide, âncora, cristal), nome na tela quando entra e fala na virada de fase.
- Pra conferir sem carregar o vale: `npm run dev` → `/tools/estudio.html`. Mudou alguém? Rode
  `node tools/icones.mjs` (ícones e retratos), `node tools/capa.mjs` (os oito personagens da tela de criação). Os cenários pintados e o letreiro saem do Blender: seção "Tela de início".

### Bicho nasce de contorno, não de bola (`src/game/forma.ts`)
- Corpo, pescoço, perna, focinho, mandíbula, chifre e rabo são **`forma`**: uma linha com a secção desenhada em cada ponto (largura, altura
  pra cima, altura pra baixo, quina). Bola, cone e caixa somados sempre deixam cara de boneco montado; ficam só pra miudeza (dente, olho, espinho).
- Músculo, costela e placa da barriga são **relevo** na própria superfície (`rel`: `calo`, `placas`), nunca peça colada por cima.
- Silhueta primeiro: peito fundo, barriga recolhida, coxa cheia, canela seca, pata com dedo arqueado. É o que se lê na câmera do jogo.
- **Predador tem os olhos na frente**, olhando pra onde o focinho aponta, debaixo da sobrancelha. Olho do lado da cabeça é de presa (cervo, cavalo).
  Olho pequeno e fundo; nunca com branco em volta, nunca saltado.
- A `forma` custa mais conta que o cone: `mede` só procura em volta do ponto mais próximo. Bicho novo não passa de 3 s de escultura.

### Inimigo se mexe como gente

Inimigo tem que ficar tão vivo quanto o personagem do jogador. Vale pra todo bicho, dos comuns aos chefes:

- **Esqueleto completo** (`bichos/juntas.ts`): três ossos por perna (coxa, canela, pata), coluna que dobra em dois lugares, pescoço, mandíbula, orelha,
  ponta de asa e de cauda. A escultura continua em poucas peças; `anat` no Def diz onde ficam as juntas, e os ossos novos entram **no fim da lista**
  (as poses de chefe usam o número dos antigos). A pele se reparte pela distância até a peça vizinha, e o tufo de pelo segue a raiz dele: é o que impede rasgo.
- **Um motor por jeito de corpo**: `gestos4.ts` (quatro patas), `gestosBi.ts` (duas pernas), `gestosAr.ts` (ave, morcego, inseto que voa), `gestosPatas.ts`
  (aranha, escorpião, lagarto), `gestosChao.ts` (cobra, sapo, peixe), `thing` em `coisas.ts` (planta, massa, objeto). Bicho novo usa um deles e só diz o estilo.
- **A pata fica onde pisou.** Decide-se onde vai cada pé e o que faz o tronco; a perna se dobra sozinha pra alcançar (`alcanca`).
- **Parado também vive**: respira, troca o peso, muda o olhar, e de vez em quando faz a mania dele (uiva, coça, fareja, bica o chão, ajeita a pena, estala o pescoço).
  Ave à toa pousa e fecha a asa; cobra parada se enrola.
- **Golpe em três tempos, com o corpo inteiro**: recolhe e treme, solta e passa do ponto, volta com peso. Quem bate alterna entre dois ou três golpes.
- **Morte própria de cada tipo**: quadrúpede tropeça ou tomba, ogro e goblin caem de costas, de cara ou de joelhos antes, osso e pedra desmontam e a cabeça
  rola, ave despenca rodando, aranha vira e encolhe as pernas, cobra se debate, planta murcha, objeto emborca. `assenta` (creature.ts) põe o corpo no chão.
- **Conferir** com o `npm run dev` ligado: `tools/tira-bichos.mjs` (quadro a quadro, com o esqueleto vermelho e azul por cima), `tools/painel-bichos.mjs`
  (doze momentos de cada bicho, e avisa quem afunda, flutua ou estica) e `tools/golpes-chefes.mjs` (os golpes dos chefes).

## 6. Cavernas (`src/game/cave.ts`)
- Fora da luz é quase preto; a luz vem do personagem, tocha, vela, cristal, cogumelo e escada.
- Estilos: `terra` (raiz e lama), `rocha` (paredão natural), `cripta` (cantaria e laje), `capela` (a cantaria em azul frio, com chama azul) e `carcere` (a cantaria em pedra parda, no tamanho de ogro).
- Tocha sempre na parede do norte, a face que a câmera vê. Objeto encostado, nunca fechando corredor.
- Golpe forte avisa com a **forma dele em vermelho** no chão (`src/game/avisos.ts`): risco claro na beirada e o miolo enchendo até a pancada. Nunca em quadrados. O desenho e o
  acerto saem da mesma conta (`src/sim/formas.ts`): golpe novo, forma nova lá, e nada de lista de quadrados à mão. Vermelho no chão nunca é enfeite.
- **Corte varre a própria área** (`corte` em `golpes-fx.ts`): lâmina de luz do tamanho do golpe, de um lado pro outro. Nada de meia-lua que sai voando, nem
  clarão que esconde o chefe na troca de fase. O ritmo e o jeito de lutar dos chefes estão em `BESTIARIO.md`, "Ritmo de chefe".
- **Azul é entre, vermelho é saia** (fúria de chefe, `mec-fx.ts`): são as duas únicas cores de área no chão. Fogo no chão é laranja, veneno é verde.
- **O vermelho é liso**: só a forma, o risco na beirada e o miolo enchendo. Nem desenho no meio, nem beirada enfeitada, nem em chefe. Quem diz de quem é o golpe é o que cai em cima.
- **O efeito tem o tamanho da área que machuca.** Num círculo cai **uma** coisa, que enche o círculo; numa faixa, coisas do tamanho da largura dela. Objeto pequeno repetido de quadrado
  em quadrado parece enfeite, e ninguém tem medo de enfeite. `GolpesFx.cabe()` mede o objeto e põe no tamanho; `pontos()` diz onde.
- **Golpe pesado sacode o chão, e o chão continua lá** (`src/game/terra-fx.ts`): placas grandes saltam por cima do piso e tombam pra fora, com um risco de luz da cor do golpe e pedra voando.
  Buraco e fenda preta, nunca: é efeito em cima do chão, não falta de chão. A cor é a do
  que se pisa ali (pedra, terra, capim), e assoalho solta tábua. O que tomba pro lado da câmera fica baixo, pra nunca tapar o herói nem o alvo.
- Nas habilidades de jogador, cada uma quebra o chão do seu jeito (`jeito`: placa é do Guerreiro, torrão do Bárbaro, gelo e brasa do Mago) e numa forma só dela. `npm run efeitos` barra repetição.
- **Ler vem antes de admirar.** O jogador tem que saber, num relance, onde não pisar. Golpe em série mostra cada queda na vez dela (a chuva, as duas próximas; o que alterna, só a metade da
  vez), com pelo menos 0,7 s de reação. Com vermelho no chão, o entulho do golpe anterior afunda, a quebra sai baixa, e o que caiu some logo. Herói, alvo e aviso nunca ficam tapados.
- Poeira e fumaça são rolo macio (`fumo: true`), nunca bolinha.

## 7. Plantas e pedras
- **Beirada de mapa** é mata fechada com pedra e moita nos vãos, subindo pra serra. A linha é curva e entra e sai: reta de árvore nunca.
- Copa = cachos redondos de folha miúda, claros no lado do sol. Folha do mesmo tamanho em toda árvore.
- Pedra puxa pro **cinza quente**; nunca azulada.

**Pontos de coleta** (`src/game/coleta.ts`): se reconhecem de longe e não se confundem com enfeite. O veio é pedra fria, maior que as do cenário,
com o metal à mostra na face que a câmera vê (cada lasca pousa por raio na pedra). A árvore de corte tem tronco limpo e um pano vermelho amarrado: a
copa fica alta, senão a câmera de cima tapa a marca. A erva tem folha larga e flor da cor do tier. O gesto mostra a ferramenta na mão, e o golpe solta
lascas da cor do material.
Cardume mostra só o lombo escuro rondando e aros na água; o peixe claro só aparece fisgado, pendurado na linha.
Pesca tem três tempos (`pesca`, em `Game.ts`): arremessa (a boia sai da ponta em `SOLTA` e cai na água), espera (a boia afunda quando mordem) e puxa. Couro se tira de joelhos, no flanco do bicho.
**Ferramenta trabalha com a parte certa:** a picareta entra de ponta, a machadinha e a foice, de fio (`GIRO` vira o cabo na mão). Gesto novo se confere
medindo: no instante da batida (`BATIDA`), a cabeça da ferramenta tem que andar na direção do corte dela, e parar no alvo sem atravessar. O personagem
para sempre ao lado do ponto (`coleta`, em `tiles.ts`), porque de costas o corpo taparia o trabalho.

## 8. Luz
- Sol do leste-sul, sombra fria, sombra de contato (SSAO) em fresta e pé de parede.
- Noite azul com círculos de luz quente: janela, lampião, tocha, forja, fogueira.

## 9. Cor
- **O campo tem desenho** (`campo.ts`, uma conta só pro chão e pra touceira): gramado rente no claro, mancha de capim alto no escuro. No pé de árvore, pedra,
  cerca e muro o mato cresce, e a peça assenta. Debaixo da mata, folha larga e capim de espiga no lugar da flor. Flor varia de tamanho, de lado e, uma em nove, de espécie.
- **Estrada de terra** é marrom, nunca laranja: marca de roda no meio (não em trilha a pé nem em pátio) e beirada úmida onde o capim encosta.
- **Sombra de nuvem** (`nuvem` em `materials.ts`): atravessa o mapa devagar, em cima de tudo ao mesmo tempo; some de noite, em casa e em masmorra.
- **Água parada** tem traço comprido e deitado, em bandos, e mancha larga de tom. Nada de anel nem rabisco. Margem desenhada é alisada (`aguaVista`): canto reto, nunca.
- O gramado é fundo: verde médio, pouco contraste. Cor viva só em toldo, bandeira, flor e telhado.
- Nada de branco puro nem preto puro no cenário.

## 10. Tela de início (`src/Start.tsx`, `src/ui/Palco.tsx`)

**A capa** é uma pintura parada: o arco de pedra partido e, do outro lado do mar, a cidade de Aurem ao amanhecer. O letreiro de ouro fica em
cima, os botões embaixo dele, e só fagulhas se mexem. Nada de 3D aqui: a primeira tela tem que abrir na hora em qualquer máquina.

**A criação de personagem** é um palco: o personagem de verdade, ao vivo, DE PÉ no cenário da classe. Classes de um lado, ficha do outro (abas
Classe e Aparência), nome e "Entrar no mundo" embaixo. Na aba Aparência a câmera chega no rosto e o fundo desfoca.

| Classe | Cenário | Luz |
|---|---|---|
| Guerreiro | Muralha no fim da tarde, estandartes e braseiros | Quente, de trás |
| Paladino | Capela branca com o vitral do sol | Branca, de cima |
| Bárbaro | Clareira na neve, fogueira, tenda e totens | Azul do céu contra o laranja do fogo |
| Ladino | Telhado à meia-noite, lua cheia, cidade dormindo | Lua de um lado, lampião do outro |
| Caçador | Mata fechada com sol na clareira | Verde, de trás |
| Mago | Biblioteca na torre, círculo mágico no chão | Azul que vem do chão |
| Clérigo | Ruína de capela tomada por hera e velas | Vela, embaixo e atrás |
| Bardo | Acampamento de festa, carroção e lanternas | Lanterna, fogueira e crepúsculo roxo |

- **Cenário é imagem, não 3D.** Pintado no Blender: `python tools/blender/cenas.py <classe|inicio>` (peças em `cenario.py`; variáveis LARG, ALT,
  AM e SAIDA). Vai pra `src/assets/menu/cena-<classe>.webp`, com uma versão pequena e desfocada (`-longe`) pro close: desfocar na hora custaria
  placa de vídeo o tempo todo.
- **As oito cenas usam a MESMA câmera** (`CAM`). A sola do pé cai em 82,91% da altura e o topo da cabeça em 36,51% (`PE` e `CABECA` em `Palco.tsx`).
  Quem mexer na câmera refaz as oito e troca os dois números, senão o personagem flutua.
- O que conta a história da cena fica entre 1 m e 1,8 m do meio: mais pro lado, a lista de classes e a ficha tampam.
- A luz do boneco é a da cena (`CENA` em `Palco.tsx`): chave, contraluz, céu e chão. É isso que faz ele parecer dentro da pintura.
- O retrato que aparece enquanto o boneco carrega é ele mesmo, no mesmo lugar (`tools/capa.mjs`): a troca não se percebe. Mudou rosto, cabelo ou
  roupa inicial: rode de novo.
- O letreiro sai de `tools/blender/letreiro.py`, e o ícone do aplicativo usa a letra A dele (`tools/icone-app.mjs`).

### Aparência (criação de personagem)
- As escolhas moram em `src/sim/data/aparencia.ts` (homem ou mulher, 4 rostos, 10 peles, 8 olhos, 23 cabelos, 12 cores, 11 barbas,
  5 marcas) e viram corpo em `src/game/aparencia.ts` (`trajeDe`, o único caminho: jogo, retrato, janela, outros jogadores e criação).
  Opção nova entra no fim da lista: o personagem salvo guarda a posição.
- A tela mostra o personagem ao vivo (`src/ui/Criador.tsx`); de perto ele fica sem elmo e sem gesto de descanso. No celular ele fica em cima do painel, nunca atrás.
- **A cabeça inteira fica no osso `head`.** Ele é 27% maior que o pescoço: vértice do rosto preso em outro osso encolhe e a pintura (boca, nariz, sobrancelha) sobra no ar. Mexeu em rosto, fotografa **de perfil** e em três quartos.
- Todo rosto tem queixo que avança e covinha embaixo do lábio; boca é lábio de cima, lábio de baixo e linha, nunca só um risco.
- Elmo e capuz ajustam o maxilar largo (`justo`, em `gear.ts`). Elmo novo se confere com o rosto Largo e barba cheia.
- Os quatro rostos têm que se reconhecer de longe (queixo, bochecha, nariz), e a barba acompanha a largura do queixo.
- **Mulher sempre de tronco coberto**: peça de peito nu (`under: { shirt: "pele" }`) ganha colete de couro no corpo feminino (`baseBody`, em `gear.ts`).
- Peça ou cabelo novo se confere nos dois corpos e nas oito classes.

## 11. Interface (`src/ui/`, `src/index.css`)
- **O mapa ocupa a tela toda**; a interface flutua por cima e o meio fica livre. Retrato em cima à
  esquerda, alvo em cima no centro, minimapa e missões à direita, golpes embaixo no centro, conversa
  embaixo à esquerda, botões das janelas embaixo à direita.
- **Material diz pra que serve**: couro + latão = o que é seu (`.leather`); pergaminho = palavras
  (`.paper`: conversa, missão, mapa, ajuda); chapa escura com fio de latão = informação rápida
  (`.fine`: dica, alvo); ferro = encaixe de item (`.slot`), que fica de latão com o mouse em cima.
- As peças são **esculpidas** por `tools/interface.py` (altura + luz, → `src/assets/ui/`). Nada de
  degradê de CSS fingindo relevo, nem quina reta de 1 px.
- **Ícone de item é modelado no Blender, só pro ícone** (`tools/blender/`): a peça que veste o boneco é simples de propósito, pra ler de longe, e de perto parece massinha.
  O ícone tem forma própria, com o que o jogo em 3D não aguentaria (sulco e gravação na lâmina, rebite, costura, pelo fio por fio, vidro), e mantém a silhueta, as cores
  e o enfeite do conjunto, que vêm do código do jogo. No jogo ele continua sendo uma imagem parada. **Só o item na imagem**, nunca um boneco.
  - Preparar uma vez: `python3 -m venv bl && bl/bin/pip install bpy shapely pillow numpy scipy OpenEXR` (o Blender vem no pacote `bpy`).
  - Dados do jogo: `node tools/blender/temas.mjs temas.json` (os 26 conjuntos de arma) e, com o `npm run dev` rodando, `node tools/blender/paletas.mjs pecas.json` (cores das armaduras e dos cortes de classe). Os dois arquivos na mesma pasta.
  - Fazer: `SAIDA=fotos PX=208 AM=20 bl/bin/python tools/blender/armas.py temas.json espada:aco,arco:mare`, `…/armaduras.py pecas.json head-aco,chest-couro40~p` e `…/outros.py pecas.json pocao-vida-p,ouro`.
  - Sai um `.exr` por peça, com cor, normal e profundidade. **O retoque é por cima da foto** (`moldura.py`): quina clara e vão escuro pela curvatura, tom em degrau como pincelada, sombra fria e luz quente, traço onde uma peça passa na frente da outra. Pedra e runa acesas mantêm a cor (não estouram pra branco) e peça escura ganha luz. Mudar só o retoque não pede gerar as fotos de novo.
  - A matéria (`base.py`) tem uso: metal com risco, mancha e martelada; couro e pano com prega e puído; madeira com veio; pedra com rachadura. Liso e redondo vira massinha.
  - Montar: `bl/bin/python tools/blender/monta.py fotos` põe fundo, contorno e as marcas II e III e grava `itens.webp`, as `corte-*.webp` e `src/atlas.json`. Peça sem foto nova fica como estava; item novo entra no fim. A moeda (`ouro`) não tem fundo, porque aparece no meio do texto.
  - Item novo: precisa do modelo em `outros.py` (ou do tema em `oficina-armas.ts`, ou da paleta da armadura). Olhar sempre em 52 px, que é o tamanho da mochila: peça grossa, cheia no quadro e clara.
- **Habilidade, retrato, bicho, montaria e menu** continuam em `node tools/icones.mjs <grupo>` (com o `npm run dev` rodando). `itens` e `corte-*` não saem mais de lá.
- Letra: Alegreya (títulos e falas) e Alegreya Sans (números e botões), em `src/assets/fonts/`.
- Vermelho-vinho com texto creme = ação principal; uma só por janela.
- Toda coisa clicável tem dica com o mouse; item mostra ▲/▼ comparado com o que está vestido.
- Esc desfaz de fora pra dentro: cartão, conversa/saque, janela da frente, alvo e, por fim, opções.
- Celular: seção "Celular", logo abaixo.

### Celular (`src/ui/Toque.tsx`, fim do `src/index.css`)
- **Polegar esquerdo anda**: o direcional nasce debaixo do dedo, em qualquer ponto do canto. Tocar no chão também anda.
- **Polegar direito luta**: Atacar no canto (bate no mais perto; com alvo, troca), quatro habilidades coladas nele e seis no arco de fora. O botão com número troca de fileira.
- **Habilidade de lugar**: um toque usa no alvo; segurar e arrastar mira com o dedo, e soltar dispara.
- **Botão de agir**: aparece sozinho quando há morador, sacolinha, couro, pedra ou recurso ao alcance. Com mais de um, abre a lista.
- **O resto fica recolhido**: menu e tela cheia num botão, mochila e conversa ao lado; três últimas falas e só a primeira missão na tela.
- **Janela aberta é a tela**: direcional e botões somem até fechar. Dois dedos no mapa aproximam a câmera.
- **Toda janela cabe**: `tools/audita-celular.js`, colado na página, abre um relatório do que ficou fora da tela, coberto ou pequeno na janela de cima. Rode em 360 × 600 e 740 × 340 ao mexer em janela. A ficha do item é uma folha no pé da tela, com os botões presos; Ofícios mostra a lista **ou** a receita.
- Botão nunca menor que 38 px. Todo canto respeita o recorte da tela (`safe-area-inset`).

### Várias coisas no mesmo lugar
- Clicou onde há mais de uma coisa (sacolinhas, corpo pra esfolar, morador, jogador): abre **"O que você quer?"** ao lado do clique. Inimigo vivo vem sempre primeiro, sem lista. Regra em `opcoes` e `abreLista` (`Game.ts`).

### Placa em cima da cabeça
- O brasão com o nome da guilda em cima, em serifa dourada, e embaixo o nome do personagem (`poeGuilda`, `overlay.ts`). O desenho do brasão é um só: `src/game/brasao.ts`.

### Brilho do reforço (`src/game/reforco-cor.ts`, `reforco-fx.ts`)
Do +1 em diante a arma acende na cor do nível. Do +7 ela ganha aura em volta (duas camadas do +9), e com as seis peças de roupa em +7 ou mais o corpo inteiro ganha contorno. Todo mundo vê o de todo mundo.
A aura é a própria malha inchada, somada por cima, sem luz nova. O programa dela é aquecido junto dos outros (`aquecimento.ts`): efeito novo de reforço entra lá também, senão trava na hora de acender.

### O que não pode passar despercebido
Chegar num mapa mostra a placa com o nome, os níveis e a regra de PvP (`placaDoMapa`), e o escudo ao lado do minimapa fica sempre à vista. O que se abre pra pessoa (montaria, facção) usa `marco()`: faixa dourada, som próprio e uma linha na conversa. Recado comum não apaga nenhum dos dois.

### Rua livre (`src/game/ruas.ts`)
- Entre as casas de cidade e vilarejo **nada solto fica no chão**: poste, vaso, barril, caixa, banco. `add` já deixa de fora o que é pequeno e nasce de pé na rua, com a sombra e a luz dele. Não ponha cerca nem muro fechando beco. Mudou, rode `node tools/chao.mjs`.

## 12. Golpes do jogador: gesto, efeito e som

Toda habilidade usável tem **gesto, efeito e som só dela**, e os três mostram o que ela faz: estocada estoca, giro gira,
flecha pro céu é atirada pro céu. Bênção e reforço podem ser mais simples, mas também têm gesto próprio.

- **Gesto** (`src/game/coreo.ts` + `coreo-<classe>.ts`): o coreógrafo recebe *passos* — por onde passa o punho, pra onde a
  lâmina aponta, onde está o peso, onde cada pé pisa — e devolve o corpo inteiro, **40 poses por segundo**. O pé só sai do
  chão quando dá um passo; cotovelo e joelho são resolvidos; a arma roda no cabo pro fio ir na frente do corte. `w: "seco"`
  é a pancada que trava; `seg(t)` segura a pose; `giro` roda o corpo, `vira` é cambalhota, `crava` deixa a lâmina entrar na terra.
- **Tempo**: a pancada do gesto cai na hora da regra (`tiles.ts`): 0,2 s de perto, 0,16 s pra soltar flecha ou magia, 0,32 s no
  abalo e na nova, 0,4 s no salto, 1 s no meteoro. O gesto pode continuar depois; a regra não muda.
- **Duas armas**: `coreos.ts` diz que tabela cada arma usa. A segunda herda a da primeira e troca só o que pede outro gesto.
  Dois machados sem ordem pra esquerda batem juntos. Inimigo humano usa os mesmos gestos.
- **Andando**: o tronco golpeia e as pernas seguem na corrida (`Hero.stride`).
- **Efeito** (`golpes-heroi.ts`, peças em `fx-heroi.ts`): corte em arco, lança de luz, onda de grito, símbolo no chão, brasão sobre
  a cabeça, lascas, fumaça, objeto que brota. O rastro da lâmina segue a arma de verdade (`Game.rastro`). Nada de clarão branco
  que esconda o personagem: a cor da habilidade manda, o branco é só o fio.
- **O que tem ponta voa de ponta** (`finca()` em `golpes-fx.ts`): flecha, lança, prego e virote descem em linha reta, com a ponta na frente, e ficam fincados no mesmo
  ângulo em que chegaram, tremendo um instante. Objeto novo com ponta entra em `RETO`. Nada pontudo cai deitado nem rodando.
- **O que sai do chão tem raiz nele** (`terra-fx.ts`): o golpe pesado racha **o próprio piso**. A área se parte em pedaços que se encaixam, com a pintura exata daquele lugar
  (`solo.ts` diz qual é o chão ali); uma beira fica presa, a outra sobe, e embaixo tem terra até o fundo. Nada de placa pronta girando no ar. O que brota ou crava (`GolpesFx.put`)
  nasce um palmo enterrado e racha o piso em volta do pé dele. **Efeito nunca usa o material de gente** (`char: true`): ele puxa 42 cm pra câmera e lê a altura do morro no
  lugar errado, e a coisa boia.
- **Partícula é pintura**: fumaça, chama, terra, faísca, raio e estouro vêm de `src/assets/fx/particulas.webp` (Kenney, CC0; `tools/particulas.py`). `tipo` em `VFX.spark`/`puff`; o que voa
  depressa vira risco na direção do voo sozinho. Fogo é `VFX.fogo`, nunca cone laranja. Cristal é `cristais.ts`, facetado.
- **Som** (`sons.ts`): receita por habilidade feita de gravações (corte, escudo, terra, fogo, gelo, raio, voz, arco), no tempo do gesto.
  A pancada é seca, sem vento antes; o golpe automático de perto só soa no alvo (SOM.md).
- **Troco** (Contra-ataque e Contragolpe): evento `riposte` da regra → gesto `revide` e `GolpesHeroi.revida`. Efeito que fica no corpo
  enquanto dura (manto, teimosia, voto, corrida, mira) é `GolpesHeroi.aura`.
- **Nenhum efeito serve a duas habilidades**, nem na mesma classe. Cada uma tem o próprio desenho de chão ou de cabeça (`SELOS` em `src/game/selos.ts`, usado
  como `"@id"`), o próprio objeto que brota, cai ou voa (`MODELOS` em `golpes-fx.ts`: laje no Abalo, sulco na Linha de Aço, magma no Meteoro, flor de gelo
  na Nova…), o próprio anel e o próprio clarão da pancada (`FEITIO` em `src/game/feitio.ts`, uma família de formas por classe, desenhada por `formas-fx.ts`).
  O corte muda de feitio por classe (aço, luz, brasa, lâmina fina). Trocar só a cor não vale. `npm run efeitos` confere e roda no build: repetiu, não publica.
- **Adaga e faca voam retas**, de ponta, sem girar. **Machado arremessado gira** em torno da cabeça pesada, com o plano virado pra câmera, e chega no alvo com o fio na frente, na ida e na volta (`Game.updateAxe`).
- **Habilidade nova**: um gesto em `coreo-<classe>.ts`, uma cena em `CENAS` e uma receita em `RECEITAS` (`sons.ts`), com o mesmo `id`; mais o selo, o objeto e a linha em `FEITIO` só dela.

### Corpo vivo: descansos, reações e gestos (`src/game/coreo-vida.ts`)

- **Toda animação de gente é conferida no esqueleto antes do corpo vestido.** Esquerda azul, direita vermelha, coluna clara; o que está atrás escurece.
  Num olhar se vê qual braço e qual perna passam na frente, pé que escorrega, cotovelo que abre à toa e tronco que entra no chão. A roupa esconde tudo isso.
  No estúdio: `estudio.tira("greatsword", "vida:tranco", 9)` dá a tira de quadros (`corpo: true` mostra o vestido, `nua: true` com a arma guardada; serve
  também pra habilidade, `"triplo"`, e pra passada, `"jog"`). No jogo: Campo de Prova → "Ver o esqueleto". Desenho em `src/game/esqueleto.ts`.
- **Dois pedaços por osso comprido** (braço, antebraço, coxa e canela): a junta do meio torce e, no movimento rápido, arqueia (`articulation.ts`, "arco"). A
  ponta do osso não sai do lugar, então pé no chão e mão no cabo continuam certos.
- **Ninguém fica parado feito poste.** Em paz, de 6 a 12 s, um descanso comum (nove) ou o jeito da classe (`JEITO`, um por classe); de arma na mão, o floreio
  dela (`FLOREIO`, um por arma). Classe ou arma nova entra com o seu.
- **O corpo responde ao que acontece**: pancada empurra o tronco e a cabeça chicoteia (`Hero.empurra`, vale também pros inimigos humanos), pancada forte faz dar um
  passo atrás, golpe que erra vira esquiva, bloqueio levanta o escudo ou a arma (`APARA`, por arma), poção se bebe, saque se cata, nível e chefe se
  comemoram, e há três jeitos de cair. Nada disso atrasa ou corta golpe: reação só toca com o corpo livre, e golpe novo passa por cima.
- Braço solto cai ao lado do corpo (`SOLTO`): todo descanso sai dele e volta pra ele.

## 13. Desempenho (vale pra tudo que entrar no jogo)
- **Nada de trabalho longo num quadro só**: corpo se esculpe no Worker (`esculpir`), nunca na linha principal; chão se pinta em
  fatias de 4 linhas com o que já foi calculado guardado no bloco (`GroundMem`). Andando, nenhum quadro deve passar de ~15 ms de CPU.
- **Escultura tem tamanho máximo**: peça longe do corpo faz a grade crescer com o espaço vazio (já pediu 1,6 GB e congelou o PC).
  `npm run corpos` (roda em todo build) mede os corpos do jogo e barra o que passar de 6 milhões de pontos; em jogo, `GRADE.max`
  engrossa em vez de crescer, e o `escultor.ts` troca o Worker que passar de 40 s. Enfeite de raro assenta no corpo de verdade.
- **Malha passa por `enxuga`** (corpo, arma, peça solta de chefe) antes de ir pra cena.
- **Fora da tela não se anima nem se desenha** (`Game.naVista`): monstro, morador, barra de vida. Chefe tem folga maior.
- **Tela que sumiu sai da página**: escondida por CSS ela continua animando (foi o caso da tela de carregamento).
- **Nenhum material é montado no meio do jogo**: a placa compila um programa por tipo de material e por quantidade de luzes, e no
  PC isso congela a tela. Por isso as luzes pontuais são sempre 6 (`luzes.ts`: quem quer luz entra na lista, nunca
  `scene.add(new PointLight)`), e todo tipo de material de efeito aparece uma vez no carregamento (`aquecimento.ts`), **um por vez** (`preparaAosPoucos` no `render.ts`: tudo junto congela o PC). Efeito com
  material de tipo novo entra lá. Transparente de dois lados leva `forceSinglePass: true`.
- **Programa curto**: o compilador do Windows leva segundos com laço e fórmula comprida. O relevo entra nos materiais como mapa de
  alturas (`relevo.ts`), não como conta. Material com `onBeforeCompile` próprio chama `poeRelevo`; mapa novo ganha camada lá.
- **Potência e raiz só de número preso** (`clamp`, `max`): na beirada suavizada o `vUv` passa um pouco de 0 a 1, e potência de negativo vira borrão preto no
  Windows em gráfico Alto. No Linux e na qualidade mínima não aparece. `npm run video` barra a conta solta e o teste do Windows procura preto na tela.
- **Efeito de habilidade nunca é escuro**: fumaça de magia usa `fx.nevoa` (miolo claro, corpo colorido, fagulha). Cinza ou preto no chão de pedra some
  ou parece sujeira. Escuro só como contorno fino atrás de um desenho claro.
- **Função de shader tem uma saída só** (no máximo uma cedo; `npm run video` barra a terceira): guarde num valor e devolva no fim. Uma escada de `return` (a beirada recortada dos avisos) fez
  o compilador do Windows cair e levar a placa de vídeo junto: ninguém entrava no jogo, em qualidade nenhuma, e no Linux tudo passava.
- **Teste no Windows, à mão**: `.github/workflows/windows.yml` entra no jogo em Windows de verdade (`tools/abre-windows.mjs`: classes, mapas, masmorras, chefes e Firefox)
  antes de cada publicação. Mapa ou classe nova com material próprio entra na lista de lá. Ramo `conserto-*` roda o teste sem publicar.
- **Posições** (`arvore.ts`): só se refaz a conta do que está visível e mudou. Esconder (`visible = false`) já economiza tudo.
- **Contas por pixel** (`shader-leve.ts`): sombra lê 4 pontos e só na borda lê os 17; luz fora do alcance é pulada.
- **Qualidade** (`qualidade.ts`, janela Opções): Alto, Médio, Baixo, Mínimo ou Automático, que mede os quadros por segundo, desce
  até passar de 50 e lembra na próxima vez. Efeito novo pesado entra na tabela `NIVEIS`.

**Mapa grande** (780 a 960 m): entrar pela primeira vez não pode parar a página mais que meio segundo seguido. Por isso a montagem é em fatias
(`yield`), o relevo, os caminhos e os terreiros ficam prontos em grade, as plantas só viram malha perto do jogador e o mapa que ficou pra trás sai da
placa de vídeo (`daPlaca`). Lugar novo passa por `add` (`village.ts`), que guarda normal e cor compactas.

## 14. Gráfico Ultra (`src/game/cine.ts`)
Nível a mais, pra placa forte. **Só existe pra quem escolhe em Opções**: é decidido ao abrir a página (trocar recarrega), o automático nunca vai
pra ele, e nos outros níveis nenhum programa da placa muda. Se a entrada passada não chegou ao fim, ele se desliga sozinho antes de montar qualquer coisa.

| O quê | Como |
|---|---|
| Ruído procedural | textura de 3 camadas feita ao abrir (`ruido`): mancha larga em parede, chão e folha, e a neblina |
| Relevo (normais) | o mesmo das pinturas, 50% mais fundo; no chão, mais raso que nas paredes |
| Rugosidade | tabela por superfície (`RUG`) + altura da pintura + ruído. Superfície nova entra na tabela |
| Oclusão | a de tela (SSAO) mais larga e forte, e o vão da própria pintura |
| Céu HDR | pintado em conta (`texCeu`), com sol de 60 vezes o branco; é o que metal, pedra e água refletem |
| Sombra suave | nítida no pé, macia longe de quem a faz |
| Reflexo planar | o mundo desenhado de novo, espelhado, só quando há água na tela (`Cinema.espelha`) |
| Dispersão | sol atravessando folha, e pele que avermelha na virada da luz |
| Luz volumétrica | facho de sol que as copas recortam e halo de tocha e lampião (`Cinema.ar`, meia resolução) |
| Partículas | poeira que só acende dentro do sol; vaga-lume de noite; cinza na caverna |
| Cor | curva de cinema, e tom de sombra e de luz pela hora do dia |

- **Chão continua calmo**: brilho e relevo do chão são metade dos da parede. Personagem e aviso vermelho leem primeiro.
- Neblina é facho, não véu: se lavar a cor da cena, está forte demais.
- Objeto que não pode aparecer no espelho (a própria água) leva `userData.semEspelho`.
- O teste do Windows tem linhas com `ultra: "1"`. Mexeu em `cine.ts`, avise o dono antes de publicar.

**Travada no meio da luta** (Lobo Alfa, dezembro de 2026): a sombra de tudo usa um material só, e o three copiava pra ele a pintura do piso que o golpe arranca. Conforme a ordem dos objetos,
nascia um programa novo na placa durante a luta. Agora só entra na sombra a pintura que recorta (`relevo.ts`, no fim). Pra conferir outro efeito: nenhum quadro da luta pode chamar `linkProgram`.
Garra (`garras`) é risco curvo (`lua`), nunca o raio elétrico (`zap`), que monta dezenas de peças por patada. Jogando, no máximo dois modelos de monstro novos por quadro.

## Travada no meio da luta: o que causa e o que vigia

- A placa de vídeo monta um programa por tipo de material **e por quantidade de luzes na cena**. Mudou a conta, tudo se refaz, e no Windows cada programa
  pode travar de 0,1 a 1 segundo. Por isso são sempre as 6 luzes de `luzes.ts`: tocha de mapa novo é `adota`da, clarão de golpe entra em `vfx.soltas`.
- Um mapa pedido duas vezes deixava a primeira montagem pela metade, com as tochas soltas. A cada golpe do Varro o programa era montado, jogado fora e
  montado de novo. `viaja` agora recusa o pedido repetido, e `luzes.varre` recolhe qualquer luz solta a cada troca de lugar (e avisa no console).
- **Arma, bainha e escudo** também saem no Worker (`PEDE_PECA` em `rig.ts`, posto pelo `escultor.ts`): uma bainha levava 270 ms na linha
  principal, e quando o Khaled chamava reforço a tela parava. Enquanto não chega, a peça existe vazia no lugar certo.
- **Quem o chefe chama** no meio da luta (`call` de golpe e de fase) entra em `adianta` junto com o chefe, com corpo e arma. O objeto da
  mecânica (`MEC_CHEFE`, `obj`) também é feito antes.
- Chefe novo: a luta inteira não pode montar programa nenhum. Material de tipo novo entra em `aquecimento.ts`.

## Peso das peças de golpe, e a caixa-preta das lutas

- **Grão das peças** (`GRAO`, em `src/game/golpes-fx.ts`): o que chefe arremessa ou faz brotar tinha de 5 a 12 mil triângulos **por unidade**, e um golpe põe dezenas. Peça nova começa em 0.05 e só afina se sumir ponta, cabo ou malha (a rede precisa de 0.03). Só as 14 primeiras de um golpe fazem sombra (`SOMBRAS`).
- **Caixa-preta** (`caixaPreta`, em `src/game/Game.ts`): quadro acima de 160 ms com chefe bravo por perto vira uma linha "Tela engasgou" no diário do servidor, com chefe, golpe, quanto foi conta do jogo e a placa de vídeo. `jogo` alto: é código nosso. `jogo` baixo com `programas` acima de 0: montagem de programa de vídeo no meio da luta. Baixo e sem programas: a placa não deu conta do desenho.

## Onde fica cada barra

- **No personagem** (`overlay.hero`): vida, mana e, logo abaixo, o que a classe junta. Fúria é barra; Juramento, Graça, Mira e Brechas são cinco losangos. O Ímpeto fica no lugar da mana. Cheio, pulsa e a moldura acende. É o que se olha lutando: coisa de luta nova vai aqui.
- **No canto**: vida, mana e barra da classe do mesmo tamanho, com nome e número.
- **XP**: faixa fina no pé da barra de atalhos (`FaixaXp`). No celular continua no quadro do canto.

## Ficha do item

- Quem fez vem logo embaixo do nome ("Obra de Fulano").
- **Encaixes** lado a lado, um quadrado cada, com o que dá escrito embaixo: vazio, com a runa dentro, ou tracejado (o que o Cinzel ainda abre). No ícone, os mesmos quadradinhos no canto.
- **Comparação:** onde se decide trocar (mochila, saque, loja, leilão, troca, conversa), a ficha da peça em uso aparece ao lado (`Comparada`, em `Windows.tsx`): no PC ao passar o mouse, no celular ao tocar.

## Ícones do menu e dos atributos

Feitos no Blender (`tools/blender/menu.py`; o troféu de Conquistas está em `outros.py`), soltos, sem fundo. Um objeto só, de forma forte: aparecem com 28 a 40 pixels. Refazer: `python menu.py pecas.json id,id` com `SAIDA=pasta`, e depois `python monta.py pasta menu`.
