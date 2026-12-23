# Valdera Clássico: do nível 1 ao 100

O plano inteiro do jogo antes de construir: nível máximo, faixas de equipamento, regiões, monstros,
masmorras e a ordem de trabalho. As regras do personagem ficam no [`REGRAS.md`](REGRAS.md); a história, as
nações e a economia, no [`DESIGN-MMO.md`](../valdera/DESIGN-MMO.md). Onde este documento discordar do
antigo, **vale este**.

✅ já está no jogo · 🕓 definido, falta fazer · 🆕 ideia nova deste documento, ainda pra aprovar

---

## 1. O nível vai até o 100

**100 é o último nível.** O que muda por causa disso:

- **297 pontos de atributo** no total (eram 294).
- **A habilidade máxima do caminho** chega no 100.
- **O Mítrio passa a ser de nível 100** (era 95). As faixas ficam de 10 em 10, sem exceção, e vestir
  Mítrio quer dizer "cheguei ao fim".

| Até o nível | Horas de caça somadas | Onde o jogador está |
|---|---|---|
| 10 | 1,3 | Vale do Trigal |
| 20 | 6,6 | Estrada Velha |
| 30 | 20 | Estrada Velha, Mata do Breu, Brejo Fundo |
| 40 | 48 | Brejo Fundo, Salinas Mortas |
| 50 | 97 | Serra Branca |
| 60 | 184 | Costa dos Naufrágios, Cratera de Brasa |
| 70 | 337 | Cratera de Brasa, Necrópole |
| 80 | 625 | Necrópole |
| 90 | 1.200 | Aurem |
| **100** | **2.420** | O fim |

A conta é de 200 monstros do mesmo nível por hora. **Do 90 ao 100 é metade do caminho**, como nos jogos antigos.

---

## 2. Faixas de equipamento

São **11 faixas**, uma a cada 10 níveis. Cada classe tem duas armas e a própria roupa em todas elas.

| Nível | Armas e placas (Guerreiro, Paladino) | Couro (Caçadora) | Pele (Bárbaro) | Tecido (Mago) | Material de refino | |
|---|---|---|---|---|---|---|
| 1 | Enferrujado | Couro Gasto, pra todos | | | Baixo | ✅ |
| 10 | Bronze | Couro Batido | Javali | Linho | Baixo | ✅ |
| 20 | Ferro | Couro Reforçado | Urso | Veludo | Baixo | ✅ |
| 30 | Aço | Couro Fervido | Lobo Negro | Lã Fina | Médio | 🕓 |
| 40 | Aço Temperado | Couro de Lagarto | Hiena | Algodão Real | Médio | 🕓 |
| 50 | Aço Damasco | Couro de Alce | Lobo Branco | Seda | Alto | 🕓 |
| 60 | Cobalto | Couro de Foca | Troll | Brocado | Alto | 🕓 |
| 70 | Platina | Couro de Salamandra | Javali das Cinzas | Cetim | Altíssimo | 🕓 |
| 80 | Tungstênio | Couro Cravejado | Urso Cinzento | Tafetá | Altíssimo | 🕓 |
| 90 | Aço Negro | Couro Negro | Mastim Negro | Seda Negra | Supremo | 🕓 |
| **100** | **Mítrio** | Couro e Mítrio | Pele e Mítrio | Fio de Mítrio | Supremo | 🕓 |

As armas de todas as classes usam o nome da primeira coluna. Os nomes de couro, pele e tecido do 30 em diante são 🆕.

**O desenho muda junto, não só a cor.** Batendo o olho dá pra saber em que ponto do jogo a pessoa está:

| Faixas | Como a silhueta fica |
|---|---|
| 1 | Peça solta, gasta, remendada |
| 10 e 20 | Conjunto simples: peito, ombro pequeno, elmo aberto |
| 30 e 40 | Conjunto fechado: placas por cima de cota, ombro maior, elmo com viseira |
| 50 e 60 | Trabalhado: bordas, brasão, saiote, capuz e capa combinando |
| 70 e 80 | Imponente: ombros altos, crista, arma maior, pedras encravadas |
| 90 | Escuro e pesado: preto fosco com metal claro na borda |
| 100 | Claro e limpo: a peça mais bonita do jogo, com brilho próprio |

**Como se consegue:**

| Faixa | Loja | Monstro | Masmorra |
|---|---|---|---|
| 1 e 10 | ✅ | ✅ | ✅ |
| 20 e 30 | Só a versão comum, sem encaixe | Sim | Sim |
| 40 a 90 | Não | Raro | É o melhor lugar |
| 100 | Não | Não | Só nas três últimas masmorras |

**Tamanho do trabalho:** cada faixa tem 35 peças (10 armas, 1 escudo e 4 roupas de 6 partes). Três faixas estão
prontas e faltam 8, ou seja, **280 peças**. É o maior bloco do projeto.

---

## 3. O mundo

O mapa do continente é desenhado por `tools/continente.html`. Tresvias fica no sul. Quanto mais ao norte, mais perto da capital destruída e mais perigoso.

| | Região | Nível | Onde fica | Povoado (loja, armazém, renascer) | |
|---|---|---|---|---|---|
| 1 | **Vale do Trigal** | 1–15 | Sul, em volta da cidade | **Tresvias** | ✅ |
| 2 | **Estrada Velha** | 15–30 | Logo ao norte do vale | Estalagem do Marco Sete | 🕓 |
| 3 | **Mata do Breu** | 25–40 | Oeste | Posto dos Lenhadores | 🕓 |
| 4 | **Brejo Fundo** 🆕 | 30–45 | Sudoeste | Palafitas | 🕓 |
| 5 | **Salinas Mortas** | 35–50 | Leste | Poço Alto | 🕓 |
| 6 | **Serra Branca** | 45–60 | Noroeste | Refúgio do Passo | 🕓 |
| 7 | **Costa dos Naufrágios** 🆕 | 55–70 | Sudeste, no mar | Porto Velho | 🕓 |
| 8 | **Cratera de Brasa** | 60–80 | Nordeste | Forja de Cima | 🕓 |
| 9 | **Necrópole de Aurem** | 70–90 | Norte | Acampamento da Vigília | 🕓 |
| 10 | **Aurem, a Cidadela Caída** | 85–100 | Extremo norte | Portão Quebrado | 🕓 |
| — | **Marca de Cinza** | 30+ | Centro | Fortalezas das 2 nações | Só com o jogo online |

**Por que duas regiões novas:** sem elas, do 30 ao 35 e do 60 ao 70 só haveria um lugar pra caçar. Com elas, do 25
ao 90 quase sempre há pelo menos dois mapas do seu nível.

**Toda região tem o mesmo esqueleto,** pra ficar fácil de construir e de o jogador aprender:

- um povoado seguro, com 4 a 6 moradores e uma linha de missões;
- 4 ou 5 áreas com nome, da mais fraca à mais forte, longe do povoado conforme o nível sobe;
- 5 monstros comuns, cada um com o próprio golpe forte avisado no chão;
- 1 chefe de região;
- 2 a 4 masmorras.

---

## 4. Região por região

### 1. Vale do Trigal (1–15) ✅

Campo, trigo e bosque. Lobo, Javali e Urso, com três cavernas de andares: Gruta do Carvalho, Toca da Alcateia e
Gruta do Urso-Rei.

### 2. Estrada Velha (15–30) 🕓

A estrada do império, cheia de mato, com uma vila vazia no meio e bandidos nas pedreiras.

| Área | Nível | Monstro principal |
|---|---|---|
| Marco Sete | 15–18 | Cão Selvagem |
| Bosque da Forca | 17–22 | Bandido |
| Pedreira Velha | 20–24 | Besteiro Bandido (ataca de longe) |
| Vila Velha | 22–26 | Aldeão Corrompido (morto-vivo) |
| Morro dos Ogros | 25–30 | Ogro |

**Chefe:** Varro, o Rei dos Bandidos (30).

### 3. Mata do Breu (25–40) 🕓

Mata fechada, quase sem sol, com teia entre as árvores.

| Área | Nível | Monstro principal |
|---|---|---|
| Orla Escura | 25–28 | Lobo Negro |
| Vale das Teias | 28–32 | Aranha Gigante |
| Clareira Torta | 31–35 | Cervo Corrompido |
| Raiz Oca | 33–38 | Urso Negro |
| Ninho Velho | 36–40 | Viúva-Cinza (veneno) |

**Chefe:** A Tecelã (40).

### 4. Brejo Fundo (30–45) 🕓 🆕

Água rasa, névoa baixa e passarelas de madeira. O jogador anda por ilhas de terra.

| Área | Nível | Monstro principal |
|---|---|---|
| Margem Mole | 30–33 | Sapo-Boi |
| Juncal | 32–36 | Sanguessuga (rouba vida) |
| Passarelas Quebradas | 35–39 | Catador do Brejo (gente) |
| Lagoa Parada | 38–42 | Lagarto do Brejo |
| Vila Alagada | 41–45 | Afogado (morto-vivo) |

**Chefe:** Boca-Larga, o Jacaré Ancião (45).

### 5. Salinas Mortas (35–50) 🕓

Deserto branco de sal, ossadas e acampamentos de saqueadores.

| Área | Nível | Monstro principal |
|---|---|---|
| Beira do Sal | 35–38 | Escorpião do Sal (veneno) |
| Planície Branca | 38–42 | Hiena (em bando) |
| Ossada | 41–45 | Abutre |
| Tendas | 43–47 | Saqueador |
| Garganta Seca | 46–50 | Lanceiro Saqueador (alcança 2 quadrados) |

**Chefe:** Khaled, Senhor dos Saqueadores (50).

### 6. Serra Branca (45–60) 🕓

Montanha com neve, vento e passagem estreita.

| Área | Nível | Monstro principal |
|---|---|---|
| Subida do Passo | 45–48 | Carneiro da Serra |
| Pinheiral Branco | 47–52 | Lobo Branco (em bando) |
| Lago Congelado | 51–55 | Montanhês Desgarrado (gente) |
| Penhasco dos Ventos | 53–57 | Águia Gigante |
| Dentes de Gelo | 56–60 | Troll do Gelo (recupera vida) |

**Chefe:** O Grifo da Serra (60).

### 7. Costa dos Naufrágios (55–70) 🕓 🆕

Praia de pedra, navios partidos e grutas que a maré enche.

| Área | Nível | Monstro principal |
|---|---|---|
| Praia Cinza | 55–58 | Caranguejo-Rocha (defesa alta) |
| Cais Partido | 57–62 | Pirata |
| Enseada das Focas | 60–64 | Foca-Leopardo |
| Cemitério de Navios | 63–67 | Marujo Afogado (morto-vivo) |
| Recife Negro | 66–70 | Serpente da Maré |

**Chefe:** O Capitão Afogado (70).

### 8. Cratera de Brasa (60–80) 🕓

Terra preta, rio de lava e forjas abandonadas.

| Área | Nível | Monstro principal |
|---|---|---|
| Campos de Cinza | 60–65 | Javali das Cinzas |
| Trilha de Enxofre | 64–69 | Salamandra (fogo) |
| Mina Queimada | 68–73 | Mineiro Corrompido |
| Paredão | 71–76 | Golem de Pedra |
| Boca da Cratera | 75–80 | Golem de Brasa |

**Chefe:** Colosso de Basalto (80).

### 9. Necrópole de Aurem (70–90) 🕓

O cemitério do império: ruas de túmulos, estátuas e capelas.

| Área | Nível | Monstro principal |
|---|---|---|
| Portão dos Mortos | 70–74 | Soldado de Ossos |
| Alamedas | 73–78 | Cão de Ossos (em bando) |
| Capelas | 77–82 | Carpideira (magia de longe) |
| Mausoléus | 81–86 | Guarda Imperial Caído |
| Colina do Rei | 85–90 | Cavaleiro sem Rosto |

**Chefe:** O Rei Ossudo (90).

### 10. Aurem, a Cidadela Caída (85–100) 🕓

A capital destruída, onde a Pedra-Mãe se partiu. É a única região com dois mapas, porque é onde se passa metade do jogo.

| Área | Nível | Monstro principal |
|---|---|---|
| Arrabalde | 85–89 | Mastim Imperial |
| Muralha Partida | 88–92 | Legionário Corrompido |
| Bairro dos Alquimistas | 91–95 | Alquimista Corrompido (magia) |
| Praça das Estátuas | 94–98 | Estátua Viva |
| Ferida da Pedra-Mãe | 97–100 | Estilhaço Vivo |

**Chefe:** Ausônio, o Último Imperador (100), o chefe final.

---

## 5. Masmorras

Os três tipos já combinados: **especialidade** (um tipo de item), **garimpo** (muito item, pra fazer ouro) e
**desafio** (chefe difícil, recompensa rara).

| Masmorra | Nível | Região | Tipo | O que se busca | Chefe | |
|---|---|---|---|---|---|---|
| Gruta do Carvalho | 2–8 | Vale | Iniciação | Primeiras peças | Aranha-Mãe | ✅ |
| Celeiro Abandonado | 10 | Vale | Garimpo | Bronze em quantidade | — | 🕓 |
| Toca da Alcateia | 9–14 | Vale | Especialidade | Armas de Bronze | Lobo Alfa | ✅ |
| Gruta do Urso-Rei | 12–19 | Vale | Desafio | Cinzel (Baixo) | Rei Sepulto | ✅ |
| Mina do Corvo | 20 | Estrada | Especialidade | Armas pesadas de Ferro | O Capataz | 🕓 |
| Cripta da Vila Velha | 22 | Estrada | Especialidade | Cajados, varinhas e tecido | Sacristão Corrompido | 🕓 |
| Esconderijo dos Bandidos | 25 | Estrada | Garimpo | Ferro em quantidade | — | 🕓 |
| Fortim Abandonado | 28 | Estrada | Desafio | Placas de Ferro, Cinzel (Baixo) | Capitão Desertor | 🕓 |
| Serraria Velha 🆕 | 30 | Breu | Garimpo | Aço em quantidade | — | 🕓 |
| Covil da Tecelã | 35–40 | Breu | Especialidade | Arcos, bestas e couro de nível 30 | A Tecelã | 🕓 |
| Moinho Submerso 🆕 | 36 | Brejo | Desafio | Cinzel (Médio) | A Moleira | 🕓 |
| Templo Afundado 🆕 | 42 | Brejo | Especialidade | Cajados, varinhas e tecido | O Sacerdote de Lodo | 🕓 |
| Pedreira de Salgema | 40 | Salinas | Garimpo | Aço Temperado em quantidade | — | 🕓 |
| Forte dos Saqueadores | 45 | Salinas | Especialidade | Armas pesadas de Aço Temperado | Sargento Saqueador | 🕓 |
| Torre de Morvan, andares 1–4 | 40–55 | Salinas, na borda da Marca de Cinza | Desafio | Cinzel (Médio), um chefe por andar | Guardiões | 🕓 |
| Mosteiro do Silêncio | 55 | Serra | Especialidade | Armas precisas de Aço Damasco | O Abade Silencioso | 🕓 |
| Minas de Cobalto | 60 | Serra | Garimpo | Cobalto em quantidade | — | 🕓 |
| Câmaras de Gelo | 62 | Serra | Especialidade | Placas, escudos e peles de nível 60 | Troll Ancião | 🕓 |
| Grutas da Maré 🆕 | 64 | Costa | Especialidade | Arcos, bestas e couro de nível 60 | Mãe-Caranguejo | 🕓 |
| Galeão Encalhado 🆕 | 68 | Costa | Desafio | Cinzel (Alto) | O Capitão Afogado | 🕓 |
| Torre de Morvan, andares 5–9 | 55–75 | Salinas, na borda da Marca de Cinza | Desafio | Cinzel (Alto) | Morvan, o Alquimista | 🕓 |
| Forja da Cratera | 72 | Cratera | Especialidade | Armas pesadas de Platina | Ferreiro de Brasa | 🕓 |
| Galerias de Enxofre 🆕 | 76 | Cratera | Garimpo | Platina em quantidade | — | 🕓 |
| Catacumbas Imperiais | 80 | Necrópole | Especialidade | Armas precisas e mágicas de Tungstênio | Guarda Imperial Caído | 🕓 |
| Salão do Rei Ossudo | 86–90 | Necrópole | Desafio | Cinzel (Altíssimo) | O Rei Ossudo | 🕓 |
| Cárcere Imperial 🆕 | 92 | Aurem | Especialidade | Armas e roupas de Aço Negro | O Carcereiro | 🕓 |
| Arsenal de Aurem | 97 | Aurem | Especialidade | **Armas de Mítrio** | Mestre de Armas Imperial | 🕓 |
| Jardins Imperiais | 98 | Aurem | Especialidade | **Roupas, escudos e capas de Mítrio** | A Jardineira de Pedra | 🕓 |
| Sala do Trono | 100 | Aurem | Desafio | **Tudo de Mítrio**, Cinzel (Supremo), Essência Pura | Ausônio | 🕓 |

São 29, com 3 prontas. O Arsenal e os Jardins subiram de nível (eram 92 e 94) pra acompanhar o Mítrio no 100.

---

## 6. Monstros: quantos corpos

São 45 monstros comuns e 9 chefes de região a fazer, mais os chefes das masmorras. Eles saem de poucos **corpos-base**, cada um
com desenho, tamanho, movimento e golpe próprios:

| Corpo | Já existe | Monstros que usam |
|---|---|---|
| Quadrúpede | ✅ lobo, javali, urso | Cão Selvagem, Lobo Negro, Cervo, Hiena, Carneiro, Lobo Branco, Javali das Cinzas, Mastim |
| Gente | ✅ corpo do personagem | Bandido, Besteiro, Catador, Saqueador, Lanceiro, Montanhês, Pirata, Mineiro, Legionário, Alquimista |
| Morto-vivo | ✅ esqueleto | Aldeão, Afogado, Soldado de Ossos, Cão de Ossos, Carpideira, Guarda Caído, Cavaleiro sem Rosto |
| Aranha e inseto | ✅ aranha | Aranha Gigante, Viúva-Cinza, Escorpião, Caranguejo |
| Gigante | 🕓 | Ogro, Troll |
| Rasteiro | 🕓 | Sapo-Boi, Sanguessuga, Lagarto, Jacaré, Salamandra, Serpente, Foca |
| Ave | 🕓 | Abutre, Águia, Grifo |
| Pedra | 🕓 | Golens, Estátua Viva, Estilhaço, Colosso |

---

## 7. Habilidades que faltam

Cada classe tem 38 habilidades, contando os dois caminhos. Hoje 17 funcionam, as que vão até o nível 20. **Faltam 21 por
classe, 105 no total**:

| Nível | Quantas por classe |
|---|---|
| 30 | 4 |
| 40 | 2 |
| 50 | 5 |
| 60 | 2 |
| 70, 80 e 90 | 2 em cada |
| 100 | 2 (a máxima de cada caminho) |

As do Guerreiro e do Paladino já têm número no `REGRAS.md`. As da Caçadora, do Bárbaro e do Mago têm nome e ideia, sem número.

---

## 8. Ordem de trabalho

**Primeiro os personagens até o 100, depois o mundo, de baixo pra cima.** Dá pra fazer nessa ordem porque as fórmulas dos
monstros já existem pra todo nível.

| Etapa | O que entra | Quando está pronta |
|---|---|---|
| **1. Campo de Prova** | Um lugar à parte do jogo normal: escolhe classe, nível (1 a 100), equipamento e o nível do monstro | Dá pra entrar com um Guerreiro 100 e lutar |
| **2. Guerreiro até o 100** | As 21 habilidades, as 8 faixas de montante, daikatana e placas | Os dois caminhos lutam bem nos níveis 30, 50, 70 e 100 |
| **3. Paladino até o 100** | 21 habilidades, 8 faixas de espada, maça e escudo (as placas já vêm do Guerreiro) | Idem |
| **4. Caçadora, Bárbaro e Mago** | 21 habilidades, 8 faixas de armas e roupa de cada | As cinco lado a lado, equilibradas |
| **5. Regiões 2 a 5** (15–50) | Mapa, povoado, monstros, chefe e masmorras, uma região por vez | Dá pra jogar do 1 ao 50 de verdade |
| **6. Regiões 6 a 10** (45–100) | Idem | Do 1 ao 100 |
| **7. Online** | Servidor, grupo, comércio, guilda, nações e Marca de Cinza | |

- **O risco dessa ordem:** os números do 30 em diante vão ser acertados contra monstro de teste. Quando cada região entrar, um
  ajuste vai ser necessário.
- **O material de refino** de cada faixa (Médio, Alto, Altíssimo, Supremo) entra junto com a etapa 2.
- **O mapa de cada região** pode ser refeito à vontade depois: a lista de áreas e níveis é o que segura o resto.
