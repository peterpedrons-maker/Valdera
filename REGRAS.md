# Valdera Clássico: regras de base

Este documento define como o personagem funciona: atributos, treino, habilidades e ritmo de luta.
As duas primeiras classes são o **Guerreiro** e o **Paladino**; as outras três seguem o mesmo molde.

- **Vale mais que o `apps/valdera/DESIGN-MMO.md`** onde os dois discordarem (ver [seção 10](#10-o-que-muda-em-relação-ao-documento-antigo)).
  Itens, refino, acessórios, nações, mapas e economia continuam lá.
- **Os números foram testados numa simulação** com as fórmulas do jogo, do nível 1 ao 99, com
  equipamento fraco, normal e forte. Falta o teste que importa: jogar.
- **Já está no jogo até o nível 20 do Guerreiro e do Paladino.** A [seção 9](#9-o-que-já-existe-e-o-que-falta) diz o que
  existe e o que falta, e onde fica no código.

---

## 1. O personagem cresce de três jeitos

| | Como sobe | O que dá |
|---|---|---|
| **Nível** (1 a 99) | Matando monstros | 3 pontos de atributo e 1 de habilidade |
| **Treino** (1 a 100) | Usando a arma, o escudo ou a magia | Acerto, dano e velocidade com aquilo |
| **Equipamento** | Drop raro e refino | O maior salto de força |

A luta é ágil. A evolução é lenta.

---

## 2. Ritmo de luta

1. **Andar** fica como está: 4,5 quadrados por segundo.
2. **Golpe automático** no alvo encostado: a cada 1,7 s com montante e 1,5 s com daikatana, antes dos
   bônus de velocidade.
3. **Intervalo de 1 segundo entre habilidades**, qualquer que seja. O golpe automático não conta.
4. **Recargas em três faixas:** curtas (4 a 12 s), médias (15 a 45 s) e fortes (1 a 3 min).
5. **Desviar é andar:** golpe forte de monstro marca os quadrados antes de cair.
6. **Sem mira livre:** tudo sai no alvo marcado, em volta do personagem ou na direção dele.

### Metas de duração (monstro do mesmo nível)

| Situação | Meta | O que a simulação deu, com equipamento normal |
|---|---|---|
| Monstro comum | 5 a 10 s | 4 a 10 s na Lâmina; até 16 s na Fortaleza de nível alto |
| Monstro forte (urso) | 20 a 30 s | 12 a 25 s na Lâmina; até 40 s na Fortaleza |
| Chefe | alguns minutos | 4 a 7 min |
| 1 monstro comum | tranquilo | tira uns 5 a 10% da vida |
| 3 juntos | atenção | tiram uns 35 a 50% |
| 5 juntos | pode matar | mata sem poção, ou sobra muito pouco |

O ponto fora da curva é o **nível 5**: três monstros do mesmo nível tiram uns 75% da vida, porque a
próxima armadura só vem no 10. O jogador ainda caça bicho de nível menor nessa fase; se apertar
demais no teste, a saída é uma peça de armadura intermediária como recompensa de missão.

---

## 3. Atributos

São 4. Todos servem pras 5 classes, com pesos diferentes.

| Atributo | O que dá por ponto, pra qualquer classe |
|---|---|
| **Força (FOR)** | +2 de ataque corpo a corpo e mais peso que consegue carregar |
| **Vitalidade (VIT)** | +14 de vida, +0,5 de defesa e recuperação de vida |
| **Destreza (DES)** | +1,2 de acerto, +0,8 de esquiva, +0,15% de crítico, +0,2% de velocidade de ataque e +0,5 de ataque |
| **Inteligência (INT)** | +8 de mana, +2,4 de ataque mágico, +0,2% de resistência mágica, recuperação de mana e +0,2% na força de buffs e curas |

Peso ainda não existe no jogo. Até existir, Força quase não ajuda o Mago; fica registrado.

### Pontos iniciais (32 por classe)

| Classe | FOR | VIT | DES | INT |
|---|---|---|---|---|
| Guerreiro | 12 | 10 | 7 | 3 |
| Paladino | 10 | 11 | 5 | 6 |
| Bárbaro | 13 | 12 | 5 | 2 |
| Caçador | 7 | 7 | 13 | 5 |
| Mago | 3 | 7 | 7 | 15 |

### Pontos por nível e custo crescente

**3 pontos por nível**, 294 até o 99. Quanto mais alto o atributo, mais caro:

| Valor do atributo | Custo de cada +1 |
|---|---|
| até 60 | 1 ponto |
| 61 a 100 | 2 pontos |
| acima de 100 | 3 pontos |

Não há limite fixo. Levar dois atributos a 100 gasta uns 258 pontos e deixa uns 36 pro resto. O
personagem do fim do jogo tem dois pontos fortes, não quatro.

### O que o equipamento pede

| Nível do item | Montante | Daikatana | Armadura de placas |
|---|---|---|---|
| 1 | FOR 11 | FOR 9, DES 7 | VIT 6 |
| 10 | FOR 21 | FOR 15, DES 11 | VIT 12 |
| 20 | FOR 31 | FOR 22, DES 16 | VIT 19 |
| 30 | FOR 42 | FOR 29, DES 21 | VIT 26 |
| 60 | FOR 73 | FOR 50, DES 36 | VIT 47 |
| 90 | FOR 105 | FOR 71, DES 51 | VIT 68 |

Fórmulas: montante `10 + 1,05 × nível`; daikatana `8 + 0,7 × nível` e `6 + 0,5 × nível`; placas
`5 + 0,7 × nível`. No 99, a arma e a armadura consomem uns 70% dos pontos do Guerreiro de montante e
60% do de daikatana. O resto é escolha.

---

## 4. Treino

Cada tipo de arma tem o seu treino, de 1 a 100. Cada golpe que acerta conta 1, automático ou
habilidade.

- **Por nível de treino:** +0,3% de dano e +0,5 de acerto com aquela arma.
- **A cada 10 níveis:** +2% de velocidade de ataque, até +20%.
- **Escudo** treina bloqueando e dá +0,1% de chance de bloquear por nível. **Magia** treina gastando mana.
- **Trocar de arma tem custo:** o outro treino começa do 1.

### Cada monstro só treina até certo ponto

O teto é **25 + nível do monstro**. Um lobo de nível 3 treina até o 28; pra chegar a 100 é preciso
monstro de nível 75 ou mais. Bater em bicho fraco funciona no começo, mas ninguém chega ao topo
deixando o personagem parado num lobo a noite toda.

### Quanto tempo leva

Golpes pra sair do treino `n`: `40 × 1,077^(n − 1)`. Contando 1.500 golpes por hora de caça:

| Treino | Horas somadas |
|---|---|
| 10 | uns 20 minutos |
| 30 | 2,6 |
| 50 | 13 |
| 70 | 58 |
| 90 | 255 |
| 100 | 535 |

---

## 5. Habilidades: como funcionam

### Quantas são

| Grupo | Por personagem | Como evolui |
|---|---|---|
| Básicas da classe | 6 | Pontos |
| Caminho principal | 10 | Pontos |
| Gerais (4 iguais pra todos, 4 da classe) | 8 | Pontos, menos as 4 iguais pra todos |
| Passivas da classe | 4 | Uso |
| **Total** | **28** | |
| Metade do outro caminho (opcional) | até 5 | Pontos |

Mais os 2 treinos de arma.

### Quando chegam

As datas são as mesmas pra toda classe; os nomes abaixo são os do Guerreiro.

| Nível | Novas | Quais (Guerreiro) |
|---|---|---|
| **1** | 4 | Golpe Brutal, Giro de Aço, Investida, Grito de Guerra |
| **5** | 3 | **Escolhe o caminho** (1ª dele), Primeiros Socorros, Descansar |
| **10** | 2 | Rasteira, Aparar |
| **15** | 2 | 2ª do caminho, Armadura Pesada |
| **20** | 3 | 3ª do caminho, Quebra-Guarda, Retorno à Cidade |
| **30** | 3 | 4ª do caminho, Provocar, Contragolpe |
| **40** | 2 | Segundo Fôlego, Corrida |
| **50** | 3 | 5ª e 6ª do caminho, Golpe de Misericórdia |
| **60** | 2 | Varredura, Postura Firme |
| **70, 80, 90** | 1 em cada | 7ª, 8ª e 9ª do caminho |
| **99** | 1 | A habilidade máxima do caminho |

### Níveis da habilidade

- A habilidade chega no **nível 1** dela. Cada ponto sobe 1, até o **19**.
- **1 ponto por nível de personagem**, a partir do 2: 98 no total. Levar uma ao 19 custa 18, então dá
  pra completar umas 5.
- **Teto pelo seu nível:** a habilidade vai no máximo até `1 + metade do seu nível`. Sem isso, um
  personagem de nível 20 teria um golpe no máximo. O 19 abre no nível 36.
- **Ponto não usado fica guardado**, pra gastar nas habilidades dos níveis altos.
- **Do nível 1 ao 19**, a força da habilidade quase dobra (×1,8) e o custo de mana dobra.
- **Depois do 19** entram os estágios do documento antigo, por drop raro:

| Estágio | Como sobe | Força (Golpe Brutal) |
|---|---|---|
| Básico 1 → 19 | Pontos | 220% → 400% |
| Avançado A1 → A10 | Livros de Técnica | até 500% |
| Especialista E1 → E10 | Cristais de Foco | até 600% |
| Mestre | Missão e item de chefe | 650% |

### Os dois caminhos

- No **nível 5** você escolhe o **principal**, que vai até o fim.
- Do **outro caminho** dá pra pegar só as 5 primeiras, nos níveis **15, 25, 30, 40 e 60**.
- Cada uma do outro caminho **custa 1 ponto pra abrir** e evolui só até o 19, sem livros nem cristais.
- Trocar o principal só com o Pergaminho do Esquecimento, raro.

---

## 6. Guerreiro

Dois jeitos de lutar, com qualquer uma das duas armas:

- **Lâmina:** mata mais rápido e limpa grupos. Aguenta menos.
- **Fortaleza:** segura muitos inimigos e protege o grupo. A partir do nível 20, causa uns 70 a 85% do dano da Lâmina.

### Armas

| | Montante | Daikatana |
|---|---|---|
| Ataque da arma | 100% | 86% |
| Golpe automático | 1,7 s | 1,5 s |
| Acerto | menor | maior |
| Atributos | FOR alta, sobra pra VIT | FOR e DES divididas |
| Rende mais contra | alvo lento (uns 2 a 7% a mais) | alvo que desvia (uns 5 a 18% a mais, do nível 30 pra cima) |

Contra um alvo comum, as duas ficam a até 8% uma da outra. A daikatana ainda desvia mais: 22% dos
golpes no nível 50, contra 9% do montante.

**Como ler as tabelas:** o efeito vai do nível 1 ao 19 da habilidade. A porcentagem de dano é sobre o seu
ataque. A mana é a do nível 1.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Golpe Brutal** | 220% → 400% no alvo | 10 | 4 s |
| 1 | **Giro de Aço** | 130% → 235% nos 8 quadrados em volta | 16 | 6 s |
| 10 | **Rasteira** | 120% → 220% e deixa 40% mais lento por 4 s | 9 | 8 s |
| 20 | **Quebra-Guarda** | 160% → 290% e tira 15% → 30% da defesa por 8 s | 14 | 12 s |
| 50 | **Golpe de Misericórdia** | 300% → 545%, só em alvo com menos de 25% da vida | 16 | 10 s |
| 60 | **Varredura** | 170% → 310% nos 3 quadrados da frente | 18 | 7 s |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Investida** *(escapar)* | Corre até 5 quadrados: 140% → 255% e atordoa por 1,4 s | 12 | 8 s |
| 1 | **Grito de Guerra** *(grupo)* | +15% → +30% de dano pra você e o grupo por 12 s | 20 | 25 s |
| 30 | **Provocar** *(controle)* | Um inimigo a até 6 quadrados ataca só você por 4 → 8 s | 8 | 15 s |
| 40 | **Segundo Fôlego** *(emergência)* | Recupera 20% → 35% da vida em 4 s | 25 | 90 s |
| 5 | **Primeiros Socorros** | Parado por 5 s, recupera 25% da vida. Fora de luta | — | 60 s |
| 5 | **Descansar** | Sentado, recupera vida e mana 3 vezes mais rápido | — | — |
| 20 | **Retorno à Cidade** | 8 s parado e volta pra cidade. Fora de luta | — | 15 min |
| 40 | **Corrida** | +30% de velocidade por 10 s. Fora de luta | — | 60 s |

As 4 últimas são iguais pra todas as classes e não gastam pontos.

### Passivas

Sobem com o uso, de 1 a 100, no mesmo ritmo do treino de arma.

| Nv | Passiva | Efeito (1 → 100) | Como treina |
|---|---|---|---|
| 10 | **Aparar** | 3% → 15% de chance de cortar pela metade um golpe corpo a corpo | Apanhando de perto |
| 15 | **Armadura Pesada** | +3% → +15% na defesa das placas | Apanhando com placas |
| 30 | **Contragolpe** | 10% → 40% de chance de revidar com um golpe normal ao aparar | Aparando |
| 60 | **Postura Firme** | Atordoamento, lentidão e empurrão duram 10% → 50% menos | Sofrendo esses efeitos |

### Caminho da Lâmina

| # | Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe Triplo** | 3 cortes de 87% → 158% no alvo | 14 | 6 s |
| 2 | 15 | **Fio da Lâmina** | +8% → +16% de dano por 3 min | 30 | 10 s |
| 3 | 20 | **Corte em Linha** | 170% → 310% em 5 quadrados em linha reta | 18 | 8 s |
| 4 | 30 | **Sangria** | 100% → 180%, e sangra mais 150% → 275% em 5 s | 16 | 12 s |
| 5 | 50 | **Redemoinho de Aço** | Gira 4 s, andando: 80% → 145% por segundo em volta | 34 | 25 s |
| 6 | 50 | **Sede de Sangue** | 30 s: +10% → +20% de velocidade e 2% → 5% do dano vira vida. Recebe 10% a mais de dano | 30 | 90 s |
| 7 | 70 | **Salto Cortante** | Salta até 5 quadrados e acerta 3 × 3: 200% → 365% | 24 | 20 s |
| 8 | 80 | **Ritmo de Batalha** | Fica ligado: cada acerto dá +1% → +2% de dano, até 10 vezes. Some após 5 s sem bater | 20 | 10 s |
| 9 | 90 | **Duelo** | Marca um inimigo: +15% → +25% de dano nele por 15 s | 25 | 60 s |
| 10 | 99 | **Tempestade de Lâminas** | 8 cortes de 100% → 180% em 5 × 5, por 3 s | 60 | 150 s |

### Caminho da Fortaleza

| # | Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe de Ombro** | 130% → 235%, empurra 2 quadrados e atordoa por 1 s | 10 | 8 s |
| 2 | 15 | **Pele de Ferro** | Recebe 10% → 20% menos dano por 3 min | 30 | 10 s |
| 3 | 20 | **Abalo** | Crava a arma no chão: 150% → 275% em 3 × 3 e lentidão de 40% por 3 s | 20 | 10 s |
| 4 | 30 | **Contra-ataque** | Por 4 s, devolve 40% → 75% do dano corpo a corpo que recebe | 18 | 25 s |
| 5 | 50 | **Chamado à Luta** | Todos a até 4 quadrados atacam você por 5 s, causando 10% → 20% menos dano | 24 | 30 s |
| 6 | 50 | **Muralha** | Por 8 s, recebe 35% → 55% menos dano e anda 30% mais devagar | 30 | 60 s |
| 7 | 70 | **Escudo do Grupo** | Absorve 8% → 15% da sua vida máxima em você e num aliado, por 10 s | 28 | 45 s |
| 8 | 80 | **Corrente de Ferro** | Puxa um inimigo a até 6 quadrados e segura por 2 s | 18 | 25 s |
| 9 | 90 | **Sangue-Frio** | Tira atordoamento e lentidão e fica imune por 4 → 8 s | 25 | 90 s |
| 10 | 99 | **Baluarte** | Finca um estandarte em 5 × 5 por 12 s: o grupo recebe 25% → 40% menos dano e recupera 2% → 3% da vida por segundo | 60 | 180 s |

Chefes não são empurrados nem puxados, e o atordoamento neles dura metade.

### Três exemplos de Guerreiro no nível 99

| | Atributos | Onde põe os pontos |
|---|---|---|
| **Montante, Lâmina** | FOR 122, VIT 85 | Golpe Brutal, Golpe Triplo, Giro, Redemoinho, Tempestade |
| **Daikatana, Lâmina** | FOR 91, DES 72, VIT 88 | Golpe Triplo, Sangria, Corte em Linha, Sede de Sangue, Ritmo |
| **Montante, Fortaleza com um pouco de Lâmina** | FOR 110, VIT 100 | Abalo, Pele de Ferro, Muralha, Baluarte e Golpe Triplo do outro caminho |

---

## 7. Paladino

Espada, escudo e luz. Mata mais devagar que o Guerreiro do caminho parecido (de 5 a 40%, conforme o alvo), e em
troca bloqueia, se cura e termina a luta com mais vida.

- **Cruzado:** o dano dele. Acerta de longe, em leque e com a lâmina acesa.
- **Guardião:** cura enquanto bate, bloqueia mais e enfraquece os inimigos. É o que protege o grupo.

A segunda arma dele, a **maça** (mais ataque, menos acerto, só FOR), entra junto com a daikatana.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Golpe Sagrado** | 220% → 400% no alvo | 10 | 4 s |
| 1 | **Consagração** | Chão de 3 × 3: 50% → 91% por segundo, por 5 s | 20 | 10 s |
| 10 | **Pancada de Escudo** | 120% → 218% e atordoa por 1,4 s | 10 | 10 s |
| 20 | **Escudo Arremessado** | 135% → 245% a até 6 quadrados; salta pra mais 2 inimigos que já estejam na luta | 16 | 9 s |
| 50 | **Veredito** | 300% → 545%, só em alvo com menos de 25% da vida | 16 | 10 s |
| 60 | **Arco de Luz** | 170% → 310% nos 3 quadrados da frente | 18 | 7 s |

As duas de escudo pedem um escudo na mão. O Arremessado não acorda bicho parado.

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Luz Curativa** *(emergência)* | Recupera 16% → 30% da vida na hora | 18 | 20 s |
| 1 | **Escudo da Fé** *(defesa)* | Recebe 40% → 60% menos dano por 6 s | 22 | 30 s |
| 30 | **Avanço de Escudo** *(escapar)* | Corre até 5 quadrados: 130% → 235% e derruba por 1 s | 14 | 14 s |
| 40 | **Voto de Coragem** *(grupo)* | +12% → +24% de dano pra você e o grupo por 12 s | 24 | 30 s |

Mais as 4 iguais pra todos: Primeiros Socorros, Descansar, Retorno à Cidade e Corrida.

### Passivas

| Nv | Passiva | Efeito (1 → 100) | Como treina |
|---|---|---|---|
| 10 | **Fé no Escudo** | Cada golpe bloqueado devolve 1% → 4% da vida | Bloqueando |
| 15 | **Luz Purificadora** | +8% → +25% de dano em mortos-vivos | Batendo neles |
| 30 | **Placas Consagradas** | +3% → +15% na defesa das placas | Apanhando com placas |
| 60 | **Vigília** | Bloquear devolve 1% → 3% da mana | Bloqueando |

O dano contra morto-vivo é da classe, nunca da arma.

### Caminho do Cruzado

| # | Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Julgamento** | Coluna de luz a até 5 quadrados: 190% → 345% | 14 | 7 s |
| 2 | 15 | **Lâmina Acesa** | O golpe automático causa +25% → +50% por 3 min | 30 | 10 s |
| 3 | 20 | **Aurora** | Leque de 3 quadrados à frente: 160% → 290% | 18 | 8 s |
| 4 | 30 | **Lança de Luz** | 200% → 365% em 6 quadrados em linha reta | 20 | 11 s |
| 5 | 50 | **Fervor** | 30 s: +10% → +20% de velocidade de ataque e +5% → +10% de crítico | 30 | 90 s |
| 6 | 50 | **Solo em Brasa** | Por 6 s a Consagração anda com você e vira 5 × 5 | 34 | 30 s |
| 7 | 70 | **Martelo de Luz** | 200% → 365% em 3 × 3, a até 6 quadrados, e atordoa por 1 s | 26 | 22 s |
| 8 | 80 | **Chama Votiva** | Fica ligada: cada habilidade acende uma chama; com cinco, explodem em 250% → 455% | 20 | 10 s |
| 9 | 90 | **Sentença** | Marca um inimigo por 10 s; 15% → 25% do dano causado nele cai de novo no fim | 25 | 60 s |
| 10 | 99 | **Sol do Meio-Dia** | Colunas de luz em 7 × 7 por 4 s: 200% → 365% por segundo | 60 | 150 s |

### Caminho do Guardião

| # | Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe da Graça** | 130% → 235% no alvo, e recupera 4% → 8% da vida | 12 | 8 s |
| 2 | 15 | **Bênção da Guarda** | +10% → +20% de chance de bloquear por 3 min | 30 | 10 s |
| 3 | 20 | **Clarão** | 130% → 235% em volta; os atingidos causam 12% → 24% menos dano por 6 s | 20 | 10 s |
| 4 | 30 | **Manto de Luz** | Absorve 8% → 15% da sua vida máxima, em você ou num aliado, por 10 s | 22 | 20 s |
| 5 | 50 | **Muralha de Fé** | Área de 3 × 3 por 8 s: o grupo recebe 20% → 35% menos dano | 30 | 45 s |
| 6 | 50 | **Bênção da Coragem** | Em outro jogador: +8% → +15% de ataque e +3% → +6% de crítico por 5 min | 35 | 10 s |
| 7 | 70 | **Socorro** | Corre até um aliado e recebe metade do dano dele por 4 → 8 s | 20 | 30 s |
| 8 | 80 | **Bênção da Celeridade** | Em outro jogador: +8% → +15% de velocidade de ataque e de andar por 5 min | 35 | 10 s |
| 9 | 90 | **Reerguer** | Levanta um aliado caído com 30% → 60% da vida e metade da perda de experiência | 60 | 180 s |
| 10 | 99 | **Santuário** | Chão de 5 × 5 por 8 s em que ninguém do grupo cai abaixo de 1 de vida, e recupera 2% → 3% por segundo | 60 | 180 s |

As bênçãos em outro jogador só fazem sentido no online: é o Guardião que todo mundo vai procurar na cidade.

### Paladino e Guerreiro lado a lado, nível 20

Jogador automático, sem poção e sem desviar:

| | 1 javali | 1 urso | 5 javalis |
|---|---|---|---|
| Guerreiro, Lâmina | 7,0 s | 12,3 s | 35 s, sobra 31% da vida |
| Paladino, Cruzado | 7,6 s | 17,0 s | 41 s, sobra 66% |
| Guerreiro, Fortaleza | 7,9 s | 17,1 s | 40 s, morre 1 em 10 |
| Paladino, Guardião | 9,7 s | 19,4 s | 42 s, sobra 83% |

O robô não desvia, não empurra e não foge, e é aí que o Guerreiro ganha tempo. Se no jogo de verdade o Paladino
ainda parecer fácil demais contra grupos, o primeiro número a baixar é o da Consagração.

---

## 8. Os números do jogo

A simulação mostrou três problemas nos números antigos, que estas fórmulas corrigem:

1. **Monstro comum morria em 1 a 2 segundos.** Agora tem umas 3 vezes mais vida.
2. **O acerto ficava sempre no máximo (98%).** A daikatana não teria razão de existir.
3. **O nível 99 viria em umas 35 horas**, contra as milhares que a gente tinha combinado.

### Fórmulas novas (L = nível)

| | Fórmula |
|---|---|
| Vida do monstro | `(120 + 112 L) × espécie` |
| Ataque do monstro | `(10 + 3,6 L + 0,1 L²) × espécie` |
| Defesa do monstro | `(4 + 3 L) × espécie` (igual a hoje) |
| Acerto do monstro | `18 + L` |
| Esquiva do monstro | `(70 + 3,4 L) × (1 + 0,4 × (espécie − 1))` |
| Chance de acertar | `90% + 60% × (acerto − esquiva) ÷ (esquiva + 60)`, entre 50% e 98% |
| Acerto do jogador | `50 + 1,2 DES + 2 L + equipamento + treino` |
| Esquiva do jogador | `10 + 0,8 DES + L` |
| Mana do Guerreiro | `40 + 5 L + 8 INT`, e metade da recuperação normal durante a luta |
| Vida do chefe | a mesma fórmula, com 25 no lugar da espécie (um javali usa 1,25) |

Poções de mana maiores entram junto com as faixas de equipamento. A conta usou uma poção que devolve
20% da mana a cada 12 segundos, quando ela está acabando.

### Tempo até o 99

Monstros do seu nível pra sair do nível `n`: `8 + 0,35 n² + 6 × 1,09^n`. Contando 200 por hora:

| Até o nível | Horas somadas |
|---|---|
| 10 | 1,3 |
| 30 | 20 |
| 50 | 97 |
| 75 | 460 |
| 90 | 1.200 |
| 99 | 2.250 |

### Como os monstros se juntam

- **O bando luta junto**, mas só quem nasceu junto. Lobo não chama o bando do lado.
- **Percebem você** a 3 quadrados até o nível 7, a 4 até o 13 e a 5 depois. Chefe percebe a 6.
- **Monstro 10 níveis abaixo ou mais** não ataca sozinho.
- **Renascem** em cerca de 1 minuto; os chefes, em 7.

Com isso, um jogador automático caçando sem parar no vale chegou ao nível 10 em uns 50 minutos e ao 13 em
2 horas, sem morrer, nos dois caminhos do Guerreiro e nos dois do Paladino.

### O golpe de cada bicho

Os quadrados ficam vermelhos antes de o golpe cair; sair deles é a defesa. **Atordoar interrompe.**

| Bicho | Golpe | Como escapar |
|---|---|---|
| Javali | **Arrancada**: dispara em linha reta, de 2 a 5 quadrados | Sair da linha: ele passa direto e fica tonto 1,6 s |
| Lobo (nível 6 ou mais) e Lobo Alfa | **Bote**: salta de até 3 quadrados | Dar um passo pro lado |
| Urso, Esqueleto e Rei Sepulto | **Patada**: os 3 quadrados da frente | Ir pro lado ou pra trás dele |
| Aranha e Aranha-Mãe | **Teia**: de até 5 quadrados; prende e deixa 40% mais lento por 3 s | Sair do quadrado |
| Morcego | Morde e se afasta por 1 s | |
| Chefes | Área de 3 × 3, e **chamam 2 ajudantes** na metade da vida | |

### O que a simulação não vê

Ela não sabe desviar, fugir, usar poção de vida nem escolher a hora da habilidade. As habilidades de
defesa e controle, e o que elas valem em grupo, só dá pra acertar jogando. A conta até o 99 só foi feita com o
Guerreiro; o Paladino foi testado até o nível 20.

---

## 9. O que já existe e o que falta

| | Situação |
|---|---|
| Fórmulas novas, custo crescente, requisitos | ✅ `src/sim/stats.ts`, `data/monsters.ts`, `data/items.ts`, `progression.ts` |
| Intervalo de 1 s entre habilidades (apertar um pouco antes deixa na fila) | ✅ `src/sim/tiles.ts` |
| Treino de montante, espada e escudo, com teto por monstro | ✅ `src/sim/data/skills.ts`, `character.ts` |
| Janela de habilidades (K), dois caminhos, pontos | ✅ `src/ui/Skills.tsx` |
| Duas fileiras de 10 atalhos que se monta arrastando | ✅ `src/ui/Hud.tsx` |
| Guerreiro até o nível 20: 15 ativas e 2 passivas, somando os dois caminhos | ✅ `src/sim/data/skills.ts` |
| Vida dos três chefes | ✅ Espécie 14, 19 e 25: o primeiro é mais fácil que a fórmula |
| Personagem salvo antes das regras novas | ✅ Ganha pontos, treino e habilidades pelo nível |
| Golpe forte de cada espécie, com aviso no chão | ✅ `special` em `src/sim/data/monsters.ts` |
| Paladino até o nível 20: 15 ativas e 2 passivas, somando os dois caminhos | ✅ `src/sim/data/skills.ts` |
| Habilidades do nível 30 em diante | 🕓 Aparecem na janela com cadeado |
| Peso, daikatana, maça, treino de magia | 🕓 Falta |
| Livros, cristais e estágio Mestre | 🕓 Depois |
| Bárbaro, Caçador e Mago no mesmo molde | 🕓 Próximas |

**Ordem de trabalho:**

1. ✅ Fórmulas, treino, pontos, janela de habilidades, atalhos e Guerreiro até o nível 20.
2. **Teste jogando** e ajuste dos números.
3. ✅ Paladino até o nível 20. Faltam Bárbaro, Caçador e Mago.
4. Itens e sistemas, com a daikatana e a maça.
5. Mapas e monstros de nível mais alto, com as habilidades do 30 em diante.

---

## 10. O que muda em relação ao documento antigo

| Antes | Agora |
|---|---|
| Limite de 90 por atributo | Sem limite, com custo crescente |
| Montante de nível 60 pedia FOR 170 | Pede FOR 73 |
| 6 habilidades por doutrina, escolha fechada | 10 por caminho, e metade do outro dá pra misturar |
| Pontos de habilidade a partir do nível 5 | A partir do 2 |
| Puxar 10 a 20 monstros de uma vez | 5 do mesmo nível já podem matar |
| Combate com combos, pulo e esquiva | Quadrados, alvo marcado e habilidades |

### Ideias guardadas pra depois

- **Regiões de origem:** 8 ou mais, cada uma com um ganho e uma perda. Exemplos: mais vida e menos XP;
  mais dano e menos defesa; mais mana e menos vida.
- **Pesca, mineração e coleta**, já descritas no documento antigo.
- **Nações, PvP e guildas**, que dependem do jogo online.
