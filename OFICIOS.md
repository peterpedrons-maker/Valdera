# Ofícios de Aurem: coleta, equipamento, reforço e runas

Como o jogador junta recursos no mundo e o que faz com eles.

**No jogo:** os cinco ofícios, em **seis graus de material** (ofício 1, 10, 20, 30, 40 e 50), com uma ferramenta por grau, Saco de Recursos, equipamento feito à mão, reforço, runas, poções, comida e o despertar das lendárias.
**Falta:** os graus acima do 50, que chegam com os mapas, e um desenho só do conjunto de Grão-Mestre.

Onde está no código: dados em `src/sim/data/oficios.ts` (recursos, ferramentas, ritmo, regiões, receitas), regras em `src/sim/coleta.ts`, desenho em
`src/game/coleta.ts`, gestos em `clips.ts` (`colher-*`), telas em `src/ui/Oficios.tsx`.

O plano geral está no [`MUNDO.md`](MUNDO.md) e o refino e os encaixes que já funcionam, no [`REGRAS.md`](REGRAS.md) (seção 12).

**A regra principal:** fabrica-se equipamento, mas **o mais forte sempre cai de monstro**. A ordem é esta, do mais fraco pro mais forte, no mesmo nível:

**comum da faixa → feito à mão → masmorra → covil → lendária desperta**

A coleta serve pra quatro coisas:

1. **Equipamento feito à mão:** um conjunto e uma arma honestos, sem depender da sorte (seção 5).
2. **Reforço:** materiais pra levar um item de +1 pra +2, de +2 pra +3, até o +15.
3. **Runas:** pedras gravadas que entram nos encaixes do item e dão mais vida, ataque, taxa crítica etc.
4. **Despertar:** a arma lendária cai adormecida de um chefe, quase nunca. Quem acorda é a oficina (seção 6).

**Coletar e fabricar dão experiência ao personagem**, não só ao ofício (seção 7).

---

## 1. Os cinco ofícios

Todo personagem pode aprender todos. Cada um tem nível próprio, de 1 a 100, e sobe **usando**, igual ao treino de arma.

| Ofício | Ferramenta | Onde | O que dá | Pra que serve mais |
|---|---|---|---|---|
| **Lenhador** | Machadinha | Árvores marcadas, nos mapas de mata | Lenha, madeira de lei, seiva | Carvão, que toda Pedra de Refino pede |
| **Mineração** | Picareta | Veios em cavernas, minas e serras | Minério, pedra lisa, cristal | Pedra de Refino, e a pedra de toda runa |
| **Ervas** | Foice | Campos, brejos e florestas | Folhas, flores, raízes | Tinta das runas, poções |
| **Couro** | Faca | No corpo das feras, depois do saque | Couro, garras, tendão | Pergaminhos de Bênção e de Precisão |
| **Pesca** | Vara | Rios, lagos e mar | Peixe, óleo, concha, e às vezes um baú | Comida com bônus, óleo de têmpera |

### Como é coletar

- Clica na árvore, no veio ou na planta: o personagem vai até lá e trabalha sozinho, de **3 a 6 segundos** por vez. Andar ou apanhar interrompe.
- Cada ponto dá de 2 a 4 coletas, some e volta depois de **1 a 4 minutos**, em outro lugar. Não dá pra ficar parado num só.
- **Metade fica, metade anda** (pedido do dono, 01/01/2027). Toda área tem sempre metade dos pontos dela. A outra metade passeia entre as áreas do mesmo mapa, material e nível: uma em cada três fica **farta**, e de 25 em 25 a 35 em 35 minutos o sorteio troca. Ponto parado há 10 a 25 minutos também muda de lugar sozinho. Nada se mexe a menos de 30 passos de um jogador. O total no mundo não muda.
- **Achado:** cerca de 1 em 40 coletas rende a versão rara do recurso. No nível 100 do ofício, 1 em 20.
- Os pontos melhores ficam no meio dos monstros. Quem quer coletar sossegado pega o básico.

### Ferramentas

Sem ferramenta não se coleta. Ela mora na aba **Recursos** da mochila (não ocupa espaço nem o lugar da arma), dá pra ter mais de uma e jogar fora qualquer uma, aparece na mão na hora do trabalho e **não quebra**.

| Ferramenta | Pede | Custa, com o Nilo |
|---|---|---|
| **I, simples** | nada | 80 a 120 de ouro |
| **II, de ferro** | ofício 10 | 700 de ouro, material de cobre e 1 achado |
| **III, de prata** | ofício 20 | 2.800, material de ferro e 2 achados |
| **IV, de ferro-frio** | ofício 30 | 6.500, material de prata e 3 achados |
| **V, de aço negro** | ofício 40 | 13.000, material de ferro-frio e 4 achados |
| **VI, de ferro-estrela** | ofício 50 | 26.000, material de aço negro e 5 achados |

- Coletar um grau pede **as duas coisas**: o nível do ofício e a ferramenta do mesmo grau. A ferramenta nova se faz sempre com o material do **grau de baixo**.
- Ferramenta melhor trabalha mais rápido (5,8 s na simples, 3,1 s na de ferro-estrela no ofício 50, com piso de 2,5 s) e acha mais raridade.
- Quem já tinha ferramenta antes dos seis graus não perdeu nada: a de ferro virou II, a de prata III e a de aço negro V (`migraFerr`).

### Onde nasce

Cada região sorteia os pontos, mas o lugar tem que fazer sentido (`abreColeta`, em `Game.ts`):

- **Veio:** só encostado em paredão ou pedra grande e, nas cavernas, na rocha viva, longe da mobília e dos trilhos.
- **Árvore marcada:** na beira da mata, sem nada na frente tapando. É alta, de tronco limpo, com um **pano vermelho** amarrado.
- **Erva:** no capim ou debaixo da mata, nunca na estrada, na praça ou em porta de casa.
- **Cardume:** em água funda, com margem ou píer a no máximo três quadrados. No rio, basta uma das margens. Pesca-se **da margem**, porque na água não se entra, e no raso não há peixe (peixe próprio de água rasa fica pra depois). No Vale, **lambari** em qualquer margem,
  **dourado** só do píer do Lago Espelho e na **cisterna do Fortim**, onde o peixe está fechado há trezentos anos. O Brejo Fundo também tem cardumes, nas margens, nos diques e no porto.
- **Couro não tem ponto no mapa:** sai do corpo das feras (lista `FERAS`), depois de pegar o saque. Comum dá 1 corte, grande 2, raro 3 e chefe 6. Cada corte tira **de 2 a 4 couros** e ensina o dobro, pra uma fera render o mesmo que um veio de minério. O
  tier é o do nível do bicho. Clica no corpo de novo, ou aperta G. O corpo espera mais tempo pra quem tem a Faca. Morto-vivo e inseto não têm couro.
- Nenhum ponto fecha passagem. As regiões aparecem no mapa (M) como ferramentas, e os pontos, como losangos no minimapa.

### Os níveis do recurso

Seis graus, um a cada dez níveis de ofício, **seguindo os mapas**: o começo do mundo não dá o material do fim.

| Grau | Ofício | Minério | Madeira | Erva | Peixe | Onde |
|---|---|---|---|---|---|---|
| **I** (`cru`) | 1 | Cobre | Bétula | Erva-mansa | Piaba | Vale do Trigal e as cavernas dele |
| **II** (`baixo`) | 10 | Ferro | Pinho | Erva-do-trigal | Lambari | Estrada, Morro dos Ogros, Baixada e a Mina |
| **III** (`medio`) | 20 | Prata | Carvalho | Folha-do-breu | Dourado | Breu, Brejo Fundo, Altamonte e o Fortim |
| **IV** (`frio`) | 30 | Ferro-frio | Nogueira | Folha-funda | Surubim | Floresta Funda, Salinas e Ferrovale |
| **V** (`alto`) | 40 | Aço negro | Freixo | Folha-de-geada | Pirarucu | Subida do Passo, Garganta, Poços e Pedreira |
| **VI** (`topo`) | 50 | Ferro-estrela | Pau-ferro | Folha-estrela | Jaú | O alto do Passo e o fundo da Garganta |

O couro segue o nível do bicho. Peixe é a exceção do lugar: água funda só há em poucos mapas, e o Brejo Fundo guarda do III ao VI.

**O mais alto serve no lugar do mais baixo, e nunca o contrário** (`escada`, em `coleta.ts`). Um lingote de prata entra numa receita que pede cobre; cobre não entra onde se pede prata. O balcão gasta
primeiro o material pedido, que é o barato, e só depois sobe a escada. Vale também pra Pedra de Refino, pergaminho, essência e runa.

**Refino em cadeia** (lingote, haste, couro curtido e pano): do grau II em diante, cada um leva **um do grau de baixo**, além do material bruto. Por isso o cobre do iniciante nunca deixa de ter comprador. Aqui a escada não
vale: o lingote pedido na receita de um lingote tem que ser exatamente o de baixo.

**Ritmo:** cada corte dá 10, 15, 23, 34, 48 ou 68 de experiência, do grau I ao VI, e o achado vale 4 vezes isso. Só coletando, sem parar e contando a caminhada: ofício **10 em 1 h, 20 em 6 h, 30 em 16 h, 40 em 30 h, 50 em 48 h,
60 em 67 h, 80 em 140 h e 100 em 274 h**. Fabricar encurta. A conta é refeita em todo build (`npm run itens`).

---

## 2. Reforço: de +1 pra +2, de +2 pra +3

O refino (hoje com o Brás) **continua como está**: mesmas chances, mesmo risco, item nunca quebra. O que muda é de onde vem o material.

| Material | Receita (Baixo usa grau I, Médio usa III, Alto usa V) | Pra quê |
|---|---|---|
| **Pedra de Refino** | 4 minérios + 2 carvões | Todo reforço, de 1 a 8 por tentativa |
| **Carvão** | 3 lenhas | Entra na Pedra de Refino |
| **Pergaminho de Bênção** | 6 couros + 3 tintas + 1 tendão raro | Se falhar, o item não volta de nível |
| **Pergaminho de Precisão** | 6 couros + 3 tintas + 1 cristal raro | +10% de chance |
| **Óleo de têmpera** | 5 óleos de peixe + 3 seivas | +3% de chance. Dá pra somar com o Pergaminho de Precisão |

- **Monstro continua derrubando pedra**, na mesma quantidade de hoje. Coletar é o caminho de quem quer mais ou quer vender.
- Conta de conferência: levar uma arma do +0 ao +6 gasta em média 34 pedras, com as falhas. São uns 140 minérios e 200 lenhas: perto de
  **1 hora de coleta**, ou o que cai em 2 horas de caça.

---

## 3. Runas

A **runa tomou o lugar do pergaminho de gravação**: mesmo sistema, mesmos encaixes, mesma raridade por atributo, só que agora dá pra fazer. Por
dentro o item continua se chamando `gravacao-*`, então quem tinha pergaminho guardado abriu a mochila e achou a runa equivalente.

**Receita:** 1 pedra lisa + 3 tintas + 2 Essências Rúnicas (caem de monstro) + ouro. O que muda entre as runas é o **ingrediente principal**:

| Runa | Dá | Ingrediente principal | Como se consegue |
|---|---|---|---|
| Runa da Lâmina | Ataque | 4 minérios | Coleta |
| Runa do Vigor | Vida | 4 raízes | Coleta |
| Runa da Muralha | Defesa | 4 madeiras de lei | Coleta |
| Runa do Olho | Precisão | 2 garras | Coleta, das feras |
| Runa do Véu | Resistência mágica | 2 cristais | Coleta |
| Runa da Seiva | Recuperação de vida | 2 seivas | Coleta |
| Runa do Passo | Velocidade de movimento | 2 tendões | Coleta, das feras |
| Runa do Escudo | Bloqueio | 2 conchas | Coleta, na água |
| Runa da Névoa | Esquiva | 1 flor rara | Achado das ervas |
| Runa do Punho | Velocidade de ataque | 1 tendão raro | Achado do couro |
| Runa da Agulha | Penetração | 1 cristal raro | Achado da mineração |
| Runa da Fúria | Ataque em % | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa do Carrasco | Dano crítico | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa do Mestre | Dano de habilidade | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa da Sorte | Taxa crítica | 3 **Relíquias** | Só de monstro raro e chefe |
| Runa do Limite | Teto de taxa crítica | 3 **Relíquias** | Só de monstro raro e chefe |

- **Relíquia:** cai de chefe de desafio (70%), chefe (30%, mais a sorte dele), monstro raro (25%) e líder de spot (10%).
- **A decisão antiga continua valendo:** ataque é fácil, crítico é difícil de verdade. A Relíquia é o que segura isso: coleta nenhuma dá.
- A runa pronta também pode **cair inteira**, na mesma chance em que o pergaminho cai hoje.
- **Encaixes:** o item cai com 0, 1 ou 2. O Cinzel abre mais um, nunca falha e só vale uma vez por item: o máximo é 3.
- **Colocar:** a chance vai de 41% a 95%, conforme a essência que você põe. Se falhar, some a runa e a essência; o item fica intacto.
- **Trocar:** o Solvente limpa o encaixe, e a runa que estava lá se perde.
- A mesma runa não entra duas vezes no mesmo item.

---

## 4. Onde se faz

**A janela** (`src/ui/Oficios.tsx`, `Bancada`): à esquerda o que fazer, no meio as receitas (busca, "dá pra fazer", "minha classe", nível), à direita a ficha com o que tem e o que falta. Tocar num ingrediente leva à receita dele ou diz onde achar. A mesma janela, só pra ver, é o **Livro de receitas** (tecla O). A fita na ficha deixa a receita acompanhada na tela.

Nada de janela de fabricação no meio do mato. Cada receita é feita **com alguém**, no balcão, como o jogo já funciona:

| Quem | O que faz |
|---|---|
| **Nilo, o Ferreiro** | Ferramentas, carvão, lingote, haste, Pedra de Refino, óleo de têmpera, **armas, placas e escudos**, o reforço e o **despertar** |
| **Gaspar, na barraca de panos** | Couro curtido, pano, e **roupa de couro, de pele e de tecido** |
| **Vasco, o Gravador** | Tinta, Bênção, Precisão, as runas, e o encaixe |
| **Berta, a Boticária** | Poções e elixires, com as ervas |
| **Zilda, a Taberneira** | Comida, com o peixe |

### Cozinha (`src/sim/data/cozinha.ts`)

Tudo sai em lote de 5 e barato: quem cozinha ganha na quantidade. Os números, nomes, preços e receitas moram num arquivo só; daqui saem as contas.

| Prato (um por vez, fora de luta) | Dá, do grau 1 ao 6 |
|---|---|
| Caldo | +6 a +16% de vida |
| Na Brasa | +4 a +11,5% de ataque |
| Ensopado | +7 a +19,5% de defesa e resistência mágica |
| em Crosta de Sal | 3 a 8% menos dano sofrido |
| Moqueca | +20 a +60% de recuperação de mana |
| Torta | +3 a +8% de velocidade de ataque |
| Espeto Apimentado | +1,5 a +4% de taxa crítica |

- **Mão de quem faz:** cada panelada sai simples (20 min), **caprichada** (+15%, 25 min) ou **de mestre** (+30%, 30 min). A chance cresce com os níveis de ofício acima da receita (`chanceMao`): no máximo 45% e 18%.
- **Petisco** (10 min, soma com o prato): Bolinho (andar), Iscas (coletar mais rápido), Chá (recuperação de vida), Biscoito (experiência ao derrubar). Chá e biscoito são de quem mexe com erva.
- **Banquete** (30 min): um só serve todo o grupo que está perto. Dá vida, ataque e defesa ao mesmo tempo, cada um menor que no prato próprio.
- **Tônicos** (Berta, com ervas; bebem-se lutando, valem contra monstro e contra jogador): Limpeza, Regeneração (25% da vida em 10 s), Pele de Pedra (−20% de dano por 8 s), Vento (+25% de passo por 8 s), Fúria (+12% de ataque por 10 s) e **Sombra** (invisível por 5 s; atacar desfaz). A espera é uma só pra todos: 1 minuto, e 2 depois da Sombra. A Sombra esconde, mas não dá o bote das sombras do Ladino e da Caçadora.
- Nada disso se compra em loja, e cozinhar pra vender à loja não paga o ouro da panela (`npm run itens` confere).

**Baú:** 1 fisgada em 40 traz um baú com ouro.

**Elixir** é a vantagem de quem colhe: cura vida e mana de um gole só, e não se vende em loja nenhuma.

As receitas de coleta pedem nível do ofício e **nunca falham**. O risco fica só no reforço e na hora de encaixar a runa.

---

### Leva de 01/01/2027: peixes, carne, pratos e 16 tônicos

**Peixes** (`src/sim/data/peixes.ts`). Cada faixa tem três comuns, um raro e um lendário (0,4% de chance). Nas receitas, qualquer comum da faixa vale pelo outro. Todo peixe
tem tamanho, e o **Álbum de pesca** (janela de Ofícios) guarda o maior de cada um. Há quatro conquistas, três com título.

| Pesca | Comuns | Raro | Lendário |
|---|---|---|---|
| 1 | Piaba, Barrigudinho, Cascudo | Piaba Dourada | Dona Piaba |
| 10 | Lambari, Traíra, Mandi | Traíra Negra | Dente-de-Prego |
| 20 | Dourado, Piau, Corvina | Dourado Real | Sol do Lago |
| 30 | Surubim, Tucunaré, Pacu | Tucunaré Azul | Bigode de Ferro |
| 40 | Pirarucu, Tambaqui, Pirarara | Pirarucu Vermelho | A Velha do Poço |
| 50 | Jaú, Piraíba, Enguia | Jaú Branco | O Sem-Fundo |

**Carne** vem junto do couro, com a Faca.

**Pratos** (um por vez, 20 minutos, fora de luta):

| Prato | Ofício | Nível | O que faz |
|---|---|---|---|
| Caldo de Piaba | Pesca | 1 | +6% de vida. |
| Caldo de Lambari | Pesca | 10 | +8% de vida. |
| Caldo de Dourado | Pesca | 20 | +10% de vida. |
| Caldo de Surubim | Pesca | 30 | +12% de vida. |
| Caldo de Pirarucu | Pesca | 40 | +14% de vida. |
| Caldo de Jaú | Pesca | 50 | +16% de vida. |
| Piaba na Brasa | Pesca | 3 | +4% de ataque. |
| Lambari na Brasa | Pesca | 12 | +5,5% de ataque. |
| Dourado na Brasa | Pesca | 22 | +7% de ataque. |
| Surubim na Brasa | Pesca | 32 | +8,5% de ataque. |
| Pirarucu na Brasa | Pesca | 42 | +10% de ataque. |
| Jaú na Brasa | Pesca | 52 | +11,5% de ataque. |
| Ensopado de Piaba | Pesca | 4 | +7% de defesa e resistência mágica. |
| Ensopado de Lambari | Pesca | 13 | +9,5% de defesa e resistência mágica. |
| Ensopado de Dourado | Pesca | 23 | +12% de defesa e resistência mágica. |
| Ensopado de Surubim | Pesca | 33 | +14,5% de defesa e resistência mágica. |
| Ensopado de Pirarucu | Pesca | 43 | +17% de defesa e resistência mágica. |
| Ensopado de Jaú | Pesca | 53 | +19,5% de defesa e resistência mágica. |
| Piaba em Crosta de Sal | Pesca | 5 | Sofre 3% menos dano. |
| Lambari em Crosta de Sal | Pesca | 14 | Sofre 4% menos dano. |
| Dourado em Crosta de Sal | Pesca | 24 | Sofre 5% menos dano. |
| Surubim em Crosta de Sal | Pesca | 34 | Sofre 6% menos dano. |
| Pirarucu em Crosta de Sal | Pesca | 44 | Sofre 7% menos dano. |
| Jaú em Crosta de Sal | Pesca | 54 | Sofre 8% menos dano. |
| Moqueca de Piaba | Pesca | 6 | +20% de recuperação de mana. |
| Moqueca de Lambari | Pesca | 15 | +28% de recuperação de mana. |
| Moqueca de Dourado | Pesca | 25 | +36% de recuperação de mana. |
| Moqueca de Surubim | Pesca | 35 | +44% de recuperação de mana. |
| Moqueca de Pirarucu | Pesca | 45 | +52% de recuperação de mana. |
| Moqueca de Jaú | Pesca | 55 | +60% de recuperação de mana. |
| Torta de Piaba | Pesca | 7 | +3% de velocidade de ataque. |
| Torta de Lambari | Pesca | 16 | +4% de velocidade de ataque. |
| Torta de Dourado | Pesca | 26 | +5% de velocidade de ataque. |
| Torta de Surubim | Pesca | 36 | +6% de velocidade de ataque. |
| Torta de Pirarucu | Pesca | 46 | +7% de velocidade de ataque. |
| Torta de Jaú | Pesca | 56 | +8% de velocidade de ataque. |
| Espeto Apimentado de Piaba | Pesca | 8 | +1,5% de taxa crítica. |
| Espeto Apimentado de Lambari | Pesca | 17 | +2% de taxa crítica. |
| Espeto Apimentado de Dourado | Pesca | 27 | +2,5% de taxa crítica. |
| Espeto Apimentado de Surubim | Pesca | 37 | +3% de taxa crítica. |
| Espeto Apimentado de Pirarucu | Pesca | 47 | +3,5% de taxa crítica. |
| Espeto Apimentado de Jaú | Pesca | 57 | +4% de taxa crítica. |
| Assado de Lebre | Pesca | 3 | +3,5% de vida e +2,5% de ataque. |
| Assado de Javali | Pesca | 12 | +5% de vida e +3,5% de ataque. |
| Assado de Cervo | Pesca | 22 | +6,5% de vida e +4,5% de ataque. |
| Assado de Urso | Pesca | 32 | +8% de vida e +5,5% de ataque. |
| Assado de Alce | Pesca | 42 | +9,5% de vida e +6,5% de ataque. |
| Assado de Fera Antiga | Pesca | 52 | +11% de vida e +7,5% de ataque. |
| Guisado de Lebre | Pesca | 5 | +4,5% de defesa e resistência mágica e +30% de recuperação de vida. |
| Guisado de Javali | Pesca | 14 | +6% de defesa e resistência mágica e +45% de recuperação de vida. |
| Guisado de Cervo | Pesca | 24 | +7,5% de defesa e resistência mágica e +60% de recuperação de vida. |
| Guisado de Urso | Pesca | 34 | +9% de defesa e resistência mágica e +75% de recuperação de vida. |
| Guisado de Alce | Pesca | 44 | +10,5% de defesa e resistência mágica e +90% de recuperação de vida. |
| Guisado de Fera Antiga | Pesca | 54 | +12% de defesa e resistência mágica e +105% de recuperação de vida. |
| Sopa de Cura de Trevo | Ervas | 4 | Suas curas e reforços ficam 3% mais fortes e +10% de recuperação de mana. |
| Sopa de Cura de Malva | Ervas | 13 | Suas curas e reforços ficam 4% mais fortes e +15% de recuperação de mana. |
| Sopa de Cura de Lanterna | Ervas | 23 | Suas curas e reforços ficam 5% mais fortes e +20% de recuperação de mana. |
| Sopa de Cura de Flor de Sal | Ervas | 33 | Suas curas e reforços ficam 6% mais fortes e +25% de recuperação de mana. |
| Sopa de Cura de Flor-de-gelo | Ervas | 43 | Suas curas e reforços ficam 7% mais fortes e +30% de recuperação de mana. |
| Sopa de Cura de Flor-do-vento | Ervas | 53 | Suas curas e reforços ficam 8% mais fortes e +35% de recuperação de mana. |
| Caldeirada de Riacho | Pesca | 9 | +1,2% de taxa crítica e +2,4% de velocidade de ataque. |
| Caldeirada de Rio | Pesca | 18 | +1,6% de taxa crítica e +3,2% de velocidade de ataque. |
| Caldeirada de Lago | Pesca | 28 | +2% de taxa crítica e +4% de velocidade de ataque. |
| Caldeirada de Brejo | Pesca | 38 | +2,4% de taxa crítica e +4,8% de velocidade de ataque. |
| Caldeirada de Poço | Pesca | 48 | +2,8% de taxa crítica e +5,6% de velocidade de ataque. |
| Caldeirada de Rei | Pesca | 58 | +3,2% de taxa crítica e +6,4% de velocidade de ataque. |
| Bolinho de Piaba | Pesca | 2 | Anda 4% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Bolinho de Dourado | Pesca | 21 | Anda 6% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Bolinho de Pirarucu | Pesca | 41 | Anda 8% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Iscas de Piaba | Pesca | 4 | Coleta 8% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Iscas de Dourado | Pesca | 23 | Coleta 12% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Iscas de Pirarucu | Pesca | 43 | Coleta 16% mais rápido por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Chá de Trevo | Ervas | 3 | +40% de recuperação de vida por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Chá de Lanterna | Ervas | 22 | +70% de recuperação de vida por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Chá de Flor-de-gelo | Ervas | 42 | +100% de recuperação de vida por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Carne Seca de Lebre | Pesca | 3 | +3% de defesa e resistência mágica por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Carne Seca de Cervo | Pesca | 22 | +4,5% de defesa e resistência mágica por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Carne Seca de Alce | Pesca | 42 | +6% de defesa e resistência mágica por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Geleia de Trevo | Ervas | 5 | +15% de recuperação de mana por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Geleia de Lanterna | Ervas | 24 | +25% de recuperação de mana por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Geleia de Flor-de-gelo | Ervas | 44 | +35% de recuperação de mana por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Biscoito de Raiz Miúda | Ervas | 6 | +3% de experiência ao derrubar inimigos por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Biscoito de Raiz Amarga | Ervas | 25 | +4% de experiência ao derrubar inimigos por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Biscoito de Raiz Fria | Ervas | 45 | +5% de experiência ao derrubar inimigos por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro. |
| Banquete da Vila | Pesca | 29 | Serve todo o grupo que estiver perto: +7% de vida, +5% de ataque e +8% de defesa e resistência mágica por 30 minutos. Come-se fora de luta, e um prato toma o lugar do outro. |
| Banquete do Castelo | Pesca | 49 | Serve todo o grupo que estiver perto: +10% de vida, +7% de ataque e +12% de defesa e resistência mágica por 30 minutos. Come-se fora de luta, e um prato toma o lugar do outro. |
| Banquete de Aurem | Pesca | 59 | Serve todo o grupo que estiver perto: +12% de vida, +8,5% de ataque e +14% de defesa e resistência mágica por 30 minutos. Come-se fora de luta, e um prato toma o lugar do outro. |

**Tônicos** (bebem-se lutando, e a espera é a mesma pra todos). Fora Limpeza e Sombra, todos têm três tamanhos: Menor (70%), comum e Maior (130%). Na tabela, o comum:

| Tônico | Dura | Espera | O que faz |
|---|---|---|---|
| Tônico de Limpeza | 0 s | 60 s | Tira na hora veneno, fogo, sangramento, lentidão e tudo que os inimigos deixaram em você. |
| Tônico de Regeneração | 10 s | 60 s | Recupera 25% da vida em 10 segundos. |
| Tônico da Mente | 10 s | 60 s | Recupera 30% da mana em 10 segundos. No Guerreiro, enche o Ímpeto. |
| Tônico Pele de Pedra | 8 s | 60 s | Sofre 20% menos dano por 8 segundos. |
| Tônico do Espelho | 10 s | 60 s | +40% de resistência mágica por 10 segundos. |
| Tônico do Olho Vivo | 10 s | 60 s | +8% de taxa crítica por 10 segundos. |
| Tônico do Vento | 8 s | 60 s | Anda 25% mais rápido por 8 segundos, e lentidão não pega. |
| Tônico do Gigante | 20 s | 60 s | +15% de vida máxima por 20 segundos, já cheia. |
| Tônico da Pressa | 10 s | 60 s | +15% de velocidade de ataque por 10 segundos. |
| Tônico do Véu | 12 s | 60 s | Um escudo de luz segura o próximo dano, até 15% da sua vida, por 12 segundos. |
| Tônico da Fúria | 10 s | 60 s | +12% de ataque por 10 segundos. |
| Tônico do Carrasco | 10 s | 60 s | +25% de dano crítico por 10 segundos. |
| Tônico do Fura-Ferro | 10 s | 60 s | Seus golpes ignoram mais 20% da defesa do inimigo por 10 segundos. |
| Tônico da Sanguessuga | 10 s | 60 s | 6% do dano que você causa volta em vida por 10 segundos. |
| Tônico do Foco | 10 s | 60 s | Suas recargas andam 30% mais rápido por 10 segundos. |
| Tônico da Sombra | 5 s | 120 s | Fica invisível por 5 segundos: quem perseguia perde você de vista. Atacar desfaz. |

Ainda não feitos: óleos de arma, frascos, encomendas e fazenda ([`PLANO-OFICIOS.md`](PLANO-OFICIOS.md)).

## 5. Equipamento feito à mão ✅

Quatro linhas, com o nome dos degraus de uma guilda. Dados em `src/sim/data/fabrico.ts`; receitas geradas em `oficios.ts` (`equipamento`).

| Linha | Nível | Ofício (roupa / arma) | Recurso | Bônus do conjunto | Desenho |
|---|---|---|---|---|---|
| **Aprendiz** | 10 | 5 / 8 | I | Resistência | Avental, remendo e ponto torto |
| **Oficial** | 20 | 14 / 17 | II | Força | Mostarda e carvão, compasso e esquadro |
| **Mestre** | 30 | 24 / 27 | III, com 1 achado | Velocidade | Veludo preto, arminho, a corrente do ofício |
| **Obra-Prima** | 40 | 34 / 37 | IV, com achados | Crítico | Louça branca, ramo azul e filete de ouro |
| **Grão-Mestre** | 50 | 52 / 55 | VI, com 3 achados | o mesmo da casa dele em `conjuntos.ts` | Por enquanto, o da Obra-Prima |

- Cada linha tem as **10 armas, o escudo e as 6 peças nos 4 materiais**: 35 itens, 140 no total. Nenhum deles cai de monstro.
- **Números:** a base é a do comum do mesmo nível. A arma leva metade do atributo extra de uma arma de masmorra, e o conjunto, 60% do bônus de um de masmorra.
- **Maestria:** toda peça feita à mão traz a de quem fez, e item caído de monstro nunca tem. É um atributo a mais, por fora dos bônus da raridade da peça, com raridade própria, a mesma dos itens: Encantada (verde), Rara (azul), Heroica (roxa) ou Lendária (laranja). Ela aparece na ficha; o nome da peça continua só o da linha, de Aprendiz a de Grão-Mestre (dono, 01/01/2027).
  Arma e luva puxam pra ataque; elmo, peito, perna e escudo, pra vida e defesa; bota, pra velocidade e esquiva (`MAE_POOL`, `loot.ts`).
  - **Ofício:** cada nível acima do que a receita pede melhora a chance (até 30 níveis) e a força (2% por nível, até +50%).
  - **Capricho:** na hora de fazer dá pra gastar 1, 3 ou 6 **achados raros** do ofício e do grau da peça. Sem folga nem capricho: 75,5% Encantada, 20% Rara, 4% Heroica, 0,5% Lendária. Com 30 níveis de folga e capricho cheio: 17,2%, 52%, 26% e 4,8%. As chances exatas aparecem na bancada, antes de fazer.
  - Peça feita antes de a maestria existir ganhou a verde.
- **A vantagem é a certeza:** sai sempre Encantado e sempre com **um encaixe**. A chance de sair Raro (15% a 45%), Heroico (1% a 10%) e com dois
  encaixes (20% a 50%) cresce com o nível do ofício acima do que a receita pede.
- Leva o nome de quem fez ("Obra de…").
- **Materiais do meio:** lingote (minério e carvão), haste (tábua e lenha), couro curtido (couro e raiz), pano (folha e raiz).
- **Quanto trabalho:** a arma pede uns 5 minutos de coleta no Aprendiz, 10 no Oficial, 14 no Mestre e 21 na Obra-Prima; o conjunto inteiro, 19, 33, 47 e 75.
- **Vender não compensa:** vale metade do que vale o comum.

## 6. Armas lendárias e o despertar ✅

A arma mais forte do jogo cai de um chefe de covil, com chance de **0,5%** (uma em duzentas), na forma de uma das armas da sua classe, e cai **adormecida**.

| Lendária | Nível | De quem | Desperta por inteiro |
|---|---|---|---|
| **O Último Turno** | 26 | O Capataz (Morro dos Ogros) | O quinto golpe automático bate duas vezes |
| **A Mata Calada** | 33 | O Uivo (Mata do Breu) | Cada inimigo que cai devolve 6% da vida e da mana |
| **O Trono Vazio** | 38 | O Conde sem Terra (Altamonte) | Inimigo com menos de 30% da vida leva 18% a mais de dano |

- Vem sempre no grau Lendário, com dois atributos extras e um encaixe.
- **Despertar**, na aba "Lendárias" do Nilo: cinco passos. Cada um soma **6% da base**, o terceiro abre um encaixe e o quinto solta o poder e acende a lâmina.
- **Nunca falha.** O preço é o trabalho de todos os ofícios, Relíquias, Essência Pura e ouro (2.500 no primeiro passo, 25.000 no último).
- Desperta, ela vale uma arma comum de uns 10 níveis acima.
- Quem não tem nenhuma vê ali as três da sua classe e o boato de onde estão.
- **Regra pra adiante:** a cada faixa de 10 níveis, pelo menos uma lendária, sempre de chefe de covil, com história, som e poder próprios.

## 7. Experiência por trabalhar ✅

- **Coletar** vale um quarto de um monstro comum do seu nível; achado raro, um monstro inteiro.
- **Fabricar** paga pelo trabalho que há dentro da peça: uns 30% do que a coleta dela já rendeu.
- O recurso tem teto: Baixo conta até o nível 20, Médio até o 40 e Alto até o 60. Minério de iniciante não ensina veterano.
- Por hora, coletar rende perto de um terço do que rende caçar. É um jeito de crescer sossegado, não o mais rápido.

---

## 7b. Desmanche ✅

Peça que não serve vira material. Regras em `src/sim/desmanche.ts`, tela em `src/ui/Desmanche.tsx`.

- **Onde:** em todo ferreiro, de graça; ou em qualquer lugar, com o **Martelo de Desmanche** (caixa de 50 usos, à venda nos ferreiros). Cada peça gasta um uso, e o martelo acaba.
- **O que volta:** parte do material de que a peça seria feita, no grau do nível dela (comum 25%, encantado 35%, raro 50%, heroico 70%, lendário 85%), mais Essência Rúnica do encantado pra cima. Raro e heroico podem trazer o achado raro do ofício; lendário traz sempre. Peça reforçada devolve um quarto das pedras. Joia devolve só essência.
- **Nunca compensa fabricar pra desmanchar:** `npm run itens` confere receita por receita.
- "Comuns / Até encantados / Até raros" marca de uma vez, e deixa de fora o que alguém mexeu: reforçada, com runa, cinzelada ou feita à mão. Essas, e do raro pra cima, pedem confirmação.

## 8. O que isso muda no resto

- **Mochila:** material de coleta empilha até 999 e tem um **Saco de Recursos** separado (tecla O), que não disputa lugar com o saque.
- **Mapas:** cada um dos 30 ganha 2 ou 3 ofícios fortes. A Mata do Breu é de madeira e erva, Ferrovale é de minério, a Praia Cinza é de pesca.
- **Comércio:** no online, é isso que quem não gosta de caçar vende pra quem caça. Todo recurso e toda runa pode ser trocada.
- **Contra robô:** o ponto muda de lugar, some depois de poucas coletas e os bons têm monstro em volta.

### O que deixa de valer do documento antigo

- O Artesão que fazia armadura de couro virou o Gaspar, na barraca de panos.
- A Joalheira continua só vendendo os acessórios +0. As versões +N só caem prontas.
