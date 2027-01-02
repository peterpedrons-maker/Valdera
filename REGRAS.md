# Aurem: regras de base

Este documento define como o personagem funciona: atributos, treino, habilidades e ritmo de luta.
As classes seguem o mesmo molde: **Guerreiro**, **Paladino**, **Caçadora**, **Bárbaro**, **Mago**, **Clérigo**, **Bardo** e **Ladino**.

- **Vale mais que o [`DESIGN-MMO.md`](DESIGN-MMO.md)** onde os dois discordarem (ver [seção 14](#14-o-que-muda-em-relação-ao-documento-antigo)).
  Itens, refino, acessórios, nações, mapas e economia continuam lá.
- **Os números foram testados numa simulação** com as fórmulas do jogo, do nível 1 ao 100, com
  equipamento fraco, normal e forte. Falta o teste que importa: jogar.
- **Já está no jogo até o nível 50 das oito classes, e 50 é o nível máximo por enquanto** (`MAX_LEVEL`, em `progression.ts`: só sobe quando a leva seguinte estiver completa). O que tem 🕓 ainda não dá pra usar. A [seção 13](#13-o-que-já-existe-e-o-que-falta) diz o que
  existe e o que falta, e onde fica no código.

---

## 1. O personagem cresce de três jeitos

| | Como sobe | O que dá |
|---|---|---|
| **Nível** (1 a 100) | Matando monstros | 3 pontos de atributo e 1 de habilidade |
| **Treino** (1 a 100) | Usando a arma, o escudo ou a magia | Acerto, dano e velocidade com aquilo |
| **Equipamento** | Drop raro e refino | O maior salto de força |

A luta é ágil. A evolução é lenta.

---

## 2. Ritmo de luta

1. **Andar** fica como está: 4,5 quadrados por segundo.
2. **Golpe automático** no alvo encostado: o tempo entre um e outro é o da arma (1,45 s com alabarda, 1,7 s com
   montante, 2 s com besta), antes dos bônus de velocidade.
3. **Intervalo de 1 segundo entre habilidades**, qualquer que seja. O golpe automático não conta.
4. **Recargas em três faixas:** curtas (4 a 12 s), médias (15 a 45 s) e fortes (1 a 3 min).
5. **Desviar é andar:** golpe forte de monstro pinta a sua forma no chão antes de cair, e leva quem está com o **centro do quadrado** dentro dela.
   Círculo, cone, faixa ou anel: o miolo enche de dentro pra fora, e a pancada vem quando chega na borda. Canto de círculo é lugar seguro.
6. **O cajado só atira parado; o Caçador atira correndo**, uma flecha a cada uma vez e meia o tempo (`CORRENDO`, em `tiles.ts`). O automático (e as flechas da Rajada e da Barragem) saindo andando deixa o Caçador **30% mais lento por 1 segundo** e tira **25% menos** (`TIRO_ANDANDO`; dono, 02/01/2027); parado, nada muda, e o Passo de Caça corta isso pela metade. **Habilidade não sai andando:** pede a mirada curta (ver Conjuração). O corpo olha pro alvo enquanto dura o golpe e as pernas seguem na direção da corrida, de costas se for pra trás (`olha` e `rumo`, em `hero.ts`; vale pra toda classe e pra quem vê de fora). Chegar perto e recuar é a graça de quem luta de longe.
7. **Sem mira livre:** tudo sai no alvo marcado, em volta do personagem ou na direção dele.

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

São 4. Todos servem pra todas as classes, com pesos diferentes.

| Atributo | O que dá por ponto, pra qualquer classe |
|---|---|
| **Força (FOR)** | +2 de ataque corpo a corpo (+0,8 com arco) e mais peso que consegue carregar |
| **Vitalidade (VIT)** | +14 de vida, +0,5 de defesa e recuperação de vida |
| **Destreza (DES)** | +1,2 de acerto, +0,8 de esquiva, +0,15% de crítico, +0,2% de velocidade de ataque e +0,5 de ataque (+1,7 com arco) |
| **Inteligência (INT)** | +8 de mana, +2,4 de ataque mágico, +0,2% de resistência mágica, recuperação de mana e +0,2% na força de buffs e curas |

Peso ainda não existe no jogo. Até existir, Força quase não ajuda o Mago; fica registrado.

### Pontos iniciais (32 por classe)

| Classe | FOR | VIT | DES | INT |
|---|---|---|---|---|
| Guerreiro | 12 | 10 | 7 | 3 |
| Paladino | 10 | 11 | 5 | 6 |
| Bárbaro | 13 | 12 | 5 | 2 |
| Caçadora | 7 | 7 | 13 | 5 |
| Mago | 3 | 7 | 7 | 15 |
| Clérigo | 3 | 10 | 6 | 13 |
| Bardo | 3 | 8 | 9 | 12 |
| Ladino | 7 | 8 | 13 | 4 |

### Pontos por nível e custo crescente

**3 pontos por nível**, 297 até o 100. Quanto mais alto o atributo, mais caro:

| Valor do atributo | Custo de cada +1 |
|---|---|
| até 60 | 1 ponto |
| 61 a 100 | 2 pontos |
| acima de 100 | 3 pontos |

Não há limite fixo. Levar dois atributos a 100 gasta uns 258 pontos e deixa uns 39 pro resto. O
personagem do fim do jogo tem dois pontos fortes, não quatro.

### O que o equipamento pede

| Nível do item | Montante | Alabarda | Armadura de placas |
|---|---|---|---|
| 1 | FOR 11 | FOR 9, DES 7 | VIT 6 |
| 10 | FOR 21 | FOR 15, DES 11 | VIT 12 |
| 20 | FOR 31 | FOR 22, DES 16 | VIT 19 |
| 30 | FOR 42 | FOR 29, DES 21 | VIT 26 |
| 60 | FOR 73 | FOR 50, DES 36 | VIT 47 |
| 90 | FOR 105 | FOR 71, DES 51 | VIT 68 |

Fórmulas: montante `10 + 1,05 × nível`; alabarda `8 + 0,7 × nível` e `6 + 0,5 × nível`; placas
`5 + 0,7 × nível`. No 100, a arma e a armadura consomem uns 70% dos pontos do Guerreiro de montante e
60% do de alabarda. O resto é escolha.

### As armas de cada classe

Pedido do dono, 31/12/2026, lista fechada com o grupo. Cada classe tem três ou quatro armas, **todas desde o nível 1**, e **cada uma é um item só**: de duas mãos, um
par (uma igual em cada mão) ou um conjunto (arma e a peça da esquerda, que vêm, se reforçam e se trocam juntas). Nenhuma tem efeito especial: a diferença está só nos
atributos. O Cetro se segura com uma mão. Penetração é só da Besta Pesada. A Daikatana saiu daqui e fica guardada pra uma classe futura, o Samurai.

Números do nível 20, peça de ferro, sem raridade nem reforço (tirados do jogo):

| Classe | Arma | É | Golpe | Atributos | Pede |
|---|---|---|---|---|---|
| Guerreiro | Montante | duas mãos | 1,8 s | +107 Ataque, +18 Precisão, +4% Bloqueio | FOR 31 |
|  | Alabarda | duas mãos | 1,5 s | +91 Ataque, +36 Precisão, +2,5% Taxa crítica | FOR 22, DES 16 |
|  | Espadas Gêmeas | par | 1,2 s | +77 Ataque, +27 Precisão, +3% Velocidade de ataque, +7% Dano crítico | FOR 24, DES 12 |
|  | Espada e Broquel | conjunto | 1,3 s | +78 Ataque, +27 Precisão, +3% Velocidade de ataque, +30 Defesa, +10% Bloqueio | FOR 28 |
| Paladino | Maça e Escudo | conjunto | 1,6 s | +96 Ataque, +24 Precisão, +2,5% Força de buff e cura, +42 Defesa, +14% Bloqueio | FOR 22 |
|  | Martelo de Guerra | duas mãos | 2 s | +125 Ataque, +18 Precisão, +3,5% Força de buff e cura | FOR 30 |
|  | Mangual | duas mãos | 1,7 s | +106 Ataque, +33 Precisão, +36 MP máx., +2 Regeneração de MP | FOR 25, DES 9 |
|  | Maça e Lanterna Sagrada | conjunto | 1,6 s | +89 Ataque, +24 Precisão, +7,5% Força de buff e cura, +4 Regeneração de MP | FOR 21, INT 10 |
| Caçador | Arco Longo | duas mãos | 1,7 s | +88 Ataque, +40 Precisão, +2% Taxa crítica | DES 25, FOR 10 |
|  | Besta Pesada | duas mãos | 2,1 s | +99 Ataque, +27 Precisão, +3,5% Penetração | DES 32 |
|  | Bestas Leves | par | 1,3 s | +70 Ataque, +27 Precisão, +3% Velocidade de ataque, +2% Velocidade de movimento | DES 29 |
| Bárbaro | Machado | duas mãos | 2 s | +116 Ataque, +15 Precisão, +13% Dano crítico | FOR 33 |
|  | Machados Gêmeos | par | 1,6 s | +99 Ataque, +27 Precisão, +3% Velocidade de ataque, +2% Taxa crítica | FOR 23, DES 13 |
|  | Clava de Guerra | duas mãos | 2,2 s | +131 Ataque, +15 Precisão, +3% Dano de habilidade | FOR 34 |
| Mago | Cajado de Cristal | duas mãos | 1,7 s | +108 Ataque mágico, +42 Precisão, +2,5% Dano de habilidade, +36 MP máx. | INT 33 |
|  | Varinha e Orbe de Cristal | conjunto | 1,5 s | +98 Ataque mágico, +54 Precisão, +2% Velocidade de ataque, +2% Taxa crítica, +2 Regeneração de MP | INT 24, DES 12 |
|  | Foice Arcana | duas mãos | 1,5 s | +99 Ataque mágico, +51 Precisão, +11% Dano crítico | INT 27, DES 8 |
|  | Varinha e Tomo de Cristal | conjunto | 1,5 s | +97 Ataque mágico, +48 Precisão, +3% Dano de habilidade, +36 MP máx. | INT 30 |
| Clérigo | Cetro | uma mão | 1,7 s | +96 Ataque mágico, +39 Precisão, +3,5% Força de buff e cura, +36 MP máx. | INT 25, VIT 10 |
|  | Sineta e Livro | conjunto | 1,5 s | +86 Ataque mágico, +51 Precisão, +2% Velocidade de ataque, +3 Regeneração de MP, +3% Resistência mágica | INT 20, VIT 15 |
|  | Estandarte | duas mãos | 1,6 s | +88 Ataque mágico, +39 Precisão, +6,5% Força de buff e cura, +1,5% Velocidade de movimento | INT 20, VIT 14 |
|  | Sineta e Relicário | conjunto | 1,5 s | +83 Ataque mágico, +45 Precisão, +5,5% Força de buff e cura, +22 MP máx. | INT 23, VIT 12 |
| Bardo | Alaúde | duas mãos | 1,7 s | +102 Ataque mágico, +39 Precisão, +5% Força de buff e cura | INT 22, DES 13 |
|  | Flauta | duas mãos | 1,5 s | +92 Ataque mágico, +51 Precisão, +4% Velocidade de ataque, +1,5% Velocidade de movimento | INT 18, DES 19 |
|  | Maracas | par | 1,3 s | +87 Ataque, +30 Precisão, +3% Velocidade de ataque, +2% Taxa crítica | DES 27 |
| Ladino | Adagas | par | 1,2 s | +75 Ataque, +31 Precisão, +3% Velocidade de ataque, +2% Taxa crítica | DES 25, FOR 10 |
|  | Garras | par | 1,4 s | +86 Ataque, +18 Precisão, +10% Dano crítico | DES 32 |
|  | Espada e Adaga | par | 1,4 s | +82 Ataque, +27 Precisão, +15 Esquiva | DES 29 |

- **Quem já tinha arma antiga** recebeu a nova no lugar dela uma vez só, da mesma raridade, reforço e encaixes (`src/sim/pares.ts`). Nada se perde.
- **Todas as habilidades da classe funcionam com todas as armas dela.** O gesto muda junto: o par bate um braço de cada vez, a alabarda varre, a foice ceifa.
- **Cada caminho tem as suas armas:** a Maestria do caminho deixa as habilidades dele até 10% mais fortes com elas na mão. Com as outras, tudo continua funcionando.
- **Maracas são de perto:** o Bardo com elas bate com ataque físico, encostado. Com Alaúde ou Flauta, de longe.
- **Sineta com Livro e Sineta com Relicário** têm seis desenhos cada, um por material: sino, capa do livro e relicário mudam de forma, não só de cor.
- **Mais ataque rende mais nas habilidades**, porque o dano delas sai do ataque. **Mais velocidade e precisão rendem no golpe automático** e contra quem desvia.
- Alcance: arco e bestas 6, arma de magia e instrumento de longe 5, o resto encostado.

### Refazer pontos

Por enquanto de graça e quantas vezes quiser; as habilidades, só fora de luta. **Redistribuir pontos** (janela C) e **Refazer pontos** (janela K) mostram um **−** em cada um,
que devolve um ponto pelo mesmo preço que custou, e um botão que devolve tudo. Habilidade não desce do nível 1, que
veio de graça. A peça que ficar sem o requisito para de contar, sem sair do corpo.

## 4. Treino

Cada tipo de arma tem o seu treino, de 1 a 100. Cada golpe automático que acerta conta 1, e cada habilidade que acerta também
(uma área conta uma vez, não importa quantos pega). **No Mago a habilidade conta 2,5**, porque ele quase não bate com o cajado; no **Clérigo**
e no **Bardo**, 2, porque metade da luta deles é cuidar dos outros. Medido em 5 minutos de luta: Guerreiro 72 a 79 por minuto, e o Mago
só de habilidade, uns 83 a 94 com mana sobrando (conta feita sobre 100 a 113 medidos com peso 3; antes, uns 35).

- **Por nível de treino:** +0,3% de dano e +0,5 de acerto com aquela arma.
- **A cada 10 níveis:** +2% de velocidade de ataque, até +20%.
- **Escudo** treina bloqueando e dá +0,1% de chance de bloquear por nível. O **cajado** treina como as outras armas, acertando.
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

### Golpe largo

Habilidade de encostar pega também quem está **colado no alvo** (até 3, já na briga ou do mesmo bando), com uma parte da força (`LARGO` em `skills.ts`): **Bárbaro 80%, Guerreiro 60%, Paladino 50%, Ladino 45%**. Execução e golpe de precisão (Sangria, Punhalada, Colheita Amarga) são de um alvo só. Contra um inimigo sozinho nada muda. A Caçadora tem isso em duas flechas só (`vaza`): **Tiro Certeiro (metade)** e **Tiro Triplo (40%)**, a qualquer distância, em quem já está na briga (pedido do dono, 01/01/2027). O Ladino segue sendo o de alvo único, mas a área dele (Frasco Verde, Leque de Facas) chega no 15.

### Reforços: o comum e o forte

Pedido do dono (01/01/2027). A tabela é uma só, `src/sim/data/reforcos.ts`, e corrige também o texto de cada habilidade.

- **Comum** (`COMUNS`): dura **30 minutos**, passa pela morte e por sair do jogo (volta com o tempo que faltava).
- **Forte** (`FORTES`): dura de 6 a 20 segundos e demora de 45 a 90 pra voltar. Vale mais enquanto está no ar, pra ser usado na hora certa. Onde as tabelas de classe abaixo disserem outra coisa, vale esta.

### O reforço de grupo do nível 8

Toda classe ganha um, dura 30 minutos, vale pra ela e pro grupo a até 10 quadrados. Cada um dá uma coisa diferente (`DE_GRUPO` em `skills.ts`, `apoio.ts`):

| Classe | Habilidade | O que dá |
|---|---|---|
| Guerreiro | **Linha de Frente** | 4% → 8% menos dano recebido |
| Paladino | **Pão Repartido** | 5% → 10% de vida máxima |
| Caçador | **Faro da Matilha** | 3% → 6% de chance de crítico |
| Bárbaro | **Batuque de Caça** | golpes e recargas 3% → 6% mais rápidos |
| Mago | **Runa Partilhada** | 3% → 6% de dano |
| Clérigo | **Prece da Manhã** | 2% → 4% da vida a cada 10 segundos |
| Bardo | **Cantiga de Estrada** | mana volta 20% → 40% mais rápido (não ocupa o lugar das canções) |
| Ladino | **Sinal Combinado** | 8% → 16% de dano crítico |

## 5. Habilidades: como funcionam

### Quantas são

| Grupo | Por personagem | Como evolui |
|---|---|---|
| Básicas da classe | 6 | Pontos |
| Caminho principal | 10 | Pontos |
| Gerais (4 iguais pra todos, 4 da classe) | 8 | Pontos, menos as 4 iguais pra todos |
| Passivas da classe | 4 | Uso |
| **Total** | **28** | |
| Habilidades do outro caminho | 7 | Nada: chegam sozinhas, nos mesmos níveis |

Mais os 2 treinos de arma.

### Quando chegam

As datas são as mesmas pra toda classe; os nomes abaixo são os do Guerreiro.

| Nível | Novas | Quais (Guerreiro) |
|---|---|---|
| **1** | 4 | Golpe Brutal, Giro de Aço, Investida, Grito de Guerra |
| **5** | 3 | **A 1ª de cada caminho**, Primeiros Socorros, Descansar |
| **10** | 2 | Rasteira, Aparar |
| **15** | 2 | 2ª do caminho, Armadura Pesada |
| **20** | 3 | 3ª do caminho, Quebra-Guarda, Retorno à Cidade |
| **30** | 3 | 4ª do caminho, Provocar, Contragolpe |
| **40** | 2 | Segundo Fôlego, Corrida |
| **50** | 3 | 5ª e 6ª do caminho, Golpe de Misericórdia |
| **60** | 2 | Varredura, Postura Firme |
| **70, 80, 90** | 1 em cada | 7ª, 8ª e 9ª do caminho |
| **100** | 1 | A habilidade máxima do caminho |

### Níveis da habilidade

- A habilidade chega no **nível 1** dela. Cada ponto sobe 1, até o **19**.
- **Área do Mago se reparte:** até 3 inimigos, cada um leva o golpe inteiro; com 5, 74%; com 10, 50%; com 20, 33% (`REPARTE`, em `skills.ts`). Chefe e jogador levam sempre inteiro. Medido em `npm run bandos`: antes, com 10 em cima, o Mago Elemental derrubava de duas a três vezes mais que as outras; agora fica na frente por pouco.
- **As outras classes batem mais forte em bicho comum** (31/12/2026, pedido do dono: "elas precisam ficar mais fortes"; `LIMPA` e `FIRME`, em `skills.ts`). O aumento cresce com o nível: até o 10 vale o primeiro número, do 35 em diante o segundo. **Em área:** Guerreiro e Paladino 35% a 95%, Bardo 45% a 95%, Clérigo 45% a 100%, Ladino 25% a 55%, Bárbaro 10% a 50%, Caçador 20% a 35%. **Num alvo só** (automático e habilidade): Guerreiro, Paladino e Bárbaro até 30%, Clérigo até 35%, Caçador até 10%, Ladino até 5%. Chefe, inimigo feroz e jogador levam o de sempre. As áreas do Mago ganharam de 2 a 3 s de recarga. Medido no 35, contra 5: as outras foram de 12 a 24 por minuto pra 22 a 32, e o Mago Elemental faz 27. Contra 10, quem luta de perto passa do Mago, porque apanha no meio do bando.
- **Bicho bravo segue, e juntar bando custa caro:** quem se irritou vai atrás até 26 quadrados da casa, sozinho ou em grupo, e ninguém desiste antes disso nem volta curado no meio da luta. Em troca, eles são mais agressivos no mapa: reparam de mais longe (3 quadrados até o nível 4, 5 até o 9, 7 dali em diante), correm 20% mais que antes (sempre um pouco menos que uma pessoa a pé) e, com quatro ou mais em cima de alguém, cada um bate uns 40% mais vezes (`CORRE`, `BANDO` e `AFOITO`, em `tiles.ts`). Chefe e masmorra de grupo não mudam.
- **Alvo único é do Ladino:** num alvo que não cai, ele tira mais que qualquer outra classe em todos os níveis (de 8 a 30% mais que a segunda). A área dele não mudou, e contra gente a força foi compensada (`PVP.classe`).
- **Golpe em área não erra de todo:** quem escaparia leva um raspão, 35% do dano, sem crítico e sem prender, atordoar ou empurrar (`RASPAO` em `tiles.ts`). Num alvo só, errar continua sendo errar.
- **Refazer pontos** (janela de Habilidades) devolve pontos e caminho, de graça, enquanto o jogo está em teste. Treino e atributos ficam.
- **Cada nível da habilidade também encurta a recarga em 1%** (18% no nível 19). Canção e as sem nível (Retorno, Primeiros Socorros…) não mudam.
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

- **Os dois caminhos são de todo mundo** (pedido do dono, 01/01/2027): as habilidades dos dois chegam sozinhas, nos mesmos níveis, e o ponto vai em qualquer uma. Não se escolhe caminho, e não há atraso nem preço pra abrir o outro. Quem tinha pago ponto por isso recebeu de volta (`juntaCaminhos`, `character.ts`).
- A janela (tecla K) mostra um de cada vez, em abas: a classe, os dois caminhos e o treino. Habilidades de um lado, passivas do outro, cada lista com os pontos dela em cima, e a
  escolhida grande ao lado (desenho aprovado pelo dono em 01/01/2027; a árvore de antes estava "muito confusa"). **Refazer pontos** tira um de cada vez ou devolve tudo.
- As armas de cada caminho aparecem embaixo das passivas e acendem quando estão na mão.

### O molde clássico (01/01/2027, em teste)

As **oito classes** (`src/sim/data/classico.ts`) têm uma **base** do nível 1 ao 14, com 8 habilidades e 2 passivas de treino, e no **15** escolhe **uma subclasse**, com mais 7 habilidades e 2 passivas que sobem sozinhas com o nível. Trocar de subclasse custa 100 de ouro por nível (a primeira é de graça) e devolve os pontos. A base sempre tem dano em área; uma subclasse aperta num inimigo só, a outra em área.

- **Ladino**: Assassino (um alvo) e Envenenador (área). **Arqueiro**: Atirador (um alvo) e Caçador (luta com um lobo e pega vários). O lobo luta 60 segundos e volta a cada 90; não segura inimigo, e ninguém o ataca.
- **Guerreiro**: Gladiador (um alvo: sangra, corta em linha, execução) e Defensor (puxa todo mundo e aguenta). As posturas continuam. **Mago**: Elementalista (área e reações) e Arcanista (um alvo, com o familiar). O Mago ficou com as magias que já tinha, só arrumadas.
- O golpe de perto pega também quem está colado no alvo, agora até no ataque comum (Bárbaro 80%, Guerreiro 60%, Paladino 50%, Ladino 45%). Execução continua num só.
- **Paladino**: Cruzado (fere de longe, em leque e em linha, execução) e Guardião (puxa, bloqueia, enfraquece e cura o grupo). **Bárbaro**: Berserker (um alvo: sangra, bebe vida, execução) e Xamã (totens, prende e atordoa em volta, aguenta mais).
- **Clérigo**: Sacerdote (a maior cura) e Inquisidor (dano de luz, execução). **Bardo**: Arauto (hinos pro grupo) e Trovador (dano próprio, execução).
- Medido com robô do mesmo nível: tanque e suporte derrubam um Feroz uns 20 a 30% mais devagar que quem só bate; contra bando de cinco, todos entre 8 e 15 segundos do nível 30 em diante.
- Habilidade que ficou de fora do molde vira `velha`: continua na regra, ninguém aprende. Os pontos de antes ficam guardados em `antes` na ficha, pra dar pra voltar.

### Habilidades e passivas da reforma (01/01/2027)

Três habilidades novas por classe (uma de todos no 6, uma de cada caminho no 10; eram 18 e 25 até 01/01/2027) e quatro passivas por caminho (níveis 10, 20, 30 e 40), de três graus cada, compradas
com ponto. O dano é o do nível 1 da habilidade. Regra de balanço: um caminho inteiro não passa de uns 15% a mais de força (`npm run dons`).
**Guerreiro**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Chão de Espadas** | da classe | Crava lâminas numa área de 5 × 5, a até 5 quadrados: por 5 segundos, quem estiver dentro leva **28%** de dano por segundo, ferido duas vezes a cada segundo. | 16 s |
| 10 | **Salto Cortante** | Caminho da Lâmina | Salta a até 5 quadrados e cai cortando: **135%** de dano numa área de 3 × 3. | 13 s |
| 10 | **Lâmina Cravada** | Caminho da Fortaleza | Crava a arma no chão: **125%** de dano numa área de 5 × 5, e por 4 segundos todos que ela pegou só atacam você. | 16 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria da Lâmina** | Caminho da Lâmina | Com Alabarda ou Espadas Gêmeas na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Ritmo de Batalha** | Caminho da Lâmina | Cada golpe ou habilidade que acerta deixa você 0,8 / 1,4 / 2% mais forte, até cinco vezes. Quatro segundos sem acertar, e o ritmo se perde. |
| 30 | **Corte Fundo** | Caminho da Lâmina | Seus sangramentos duram 12 / 24 / 36% a mais, e cada segundo a mais também fere. |
| 40 | **Sem Descanso** | Caminho da Lâmina | Cada inimigo que você derruba adianta todas as suas recargas em 0,5 / 1 / 1,5 s. |
| 10 | **Maestria da Fortaleza** | Caminho da Fortaleza | Com Montante ou Espada e Broquel na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Postura Firme** | Caminho da Fortaleza | Atordoamento, lentidão e prisão duram 10 / 20 / 30% menos em você. |
| 30 | **Mão Pesada** | Caminho da Fortaleza | Suas habilidades de um alvo só batem 3 / 6 / 9% mais forte. |
| 40 | **Cercado** | Caminho da Fortaleza | Cada inimigo a até 2 quadrados tira 1 / 1,6 / 2,2% do dano que você recebe, até cinco inimigos. |

**Paladino**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Martelo de Luz** | da classe | Um martelo de luz cai do alto, a até 5 quadrados: **120%** de dano numa área de 3 × 3, e todos ficam atordoados por 1 segundo. | 14 s |
| 10 | **Martelo Orbital** | Caminho do Cruzado | Um martelo de luz gira em volta de você por 6 segundos, e vai aonde você for: **19%** de dano a cada volta, numa área de 5 × 5. | 20 s |
| 10 | **Lume no Chão** | Caminho do Guardião | Deixa uma luz acesa no lugar, a até 5 quadrados: por 8 segundos, numa área de 5 × 5, você e o grupo recuperam **1,5%** da vida por segundo, e os inimigos levam **24%** de dano. | 18 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria do Cruzado** | Caminho do Cruzado | Com Martelo de Guerra ou Mangual na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Juramento Ardente** | Caminho do Cruzado | A explosão do Juramento bate 25 / 50 / 75% mais forte em quem está em volta do alvo, e alcança um quadrado a mais. |
| 30 | **Mão da Justiça** | Caminho do Cruzado | Suas habilidades têm 2 / 4 / 6% a mais de chance de crítico. |
| 40 | **Fogo Sagrado** | Caminho do Cruzado | Suas habilidades em área batem 3 / 6 / 9% mais forte. |
| 10 | **Maestria do Guardião** | Caminho do Guardião | Com Maça e Escudo ou Maça e Lanterna Sagrada na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Juramento Sereno** | Caminho do Guardião | A explosão do Juramento também recupera 0,4 / 0,7 / 1% da vida de quem é do grupo e está por perto. |
| 30 | **Passo Firme** | Caminho do Guardião | Você fica 15 / 30 / 45% menos tempo lento ou preso. |
| 40 | **Voz de Comando** | Caminho do Guardião | A Palavra Dura dura 10 / 20 / 30% a mais, e volta mais cedo na mesma medida. |

**Caçador**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Flecha Ricochete** | da classe | Acerta um inimigo a até 6 quadrados e salta pra mais três que já estejam na luta: **150%** de dano em cada um. | 10 s |
| 10 | **Barragem** | Caminho do Tiro | Por 3 segundos, atira sem parar num leque à frente, na direção do alvo: **60%** de dano a cada instante em todos a até 5 quadrados. Dá pra andar. Outro ataque interrompe. | 18 s |
| 10 | **Falcão** | Caminho da Sombra | Chama um falcão por 12 segundos: ele mergulha no seu alvo a cada 1,6 segundo, com **55%** de dano. | 30 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria do Atirador** | Caminho do Tiro | Com Arco ou Besta Pesada na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Cadência** | Caminho do Tiro | Cada tiro seguido no mesmo alvo bate 0,7 / 1,1 / 1,5% mais forte que o anterior, até cinco vezes. Trocar de alvo começa de novo. |
| 30 | **Vista Longa** | Caminho do Tiro | Suas habilidades de tiro alcançam 1 quadrado a mais. |
| 40 | **Ponta de Aço** | Caminho do Tiro | Seus críticos causam 5 / 10 / 15% a mais de dano. |
| 10 | **Maestria da Sombra** | Caminho da Sombra | Com Bestas Leves na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Veneno Forte** | Caminho da Sombra | Seus venenos causam 6 / 12 / 18% a mais de dano. |
| 30 | **Mão Firme** | Caminho da Sombra | Quando a sua armadilha dispara, o Sumiço volta 3 / 6 / 9 s mais cedo. |
| 40 | **Pés Leves** | Caminho da Sombra | Depois de usar uma habilidade, você anda 4 / 8 / 12% mais rápido por 3 segundos. |

**Bárbaro**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Três Abalos** | da classe | Três pancadas no chão, cada uma maior que a outra: **72%** de dano em 3 × 3, depois em 5 × 5, depois em 7 × 7. Quem está colado leva as três. | 14 s |
| 10 | **Furacão** | Caminho da Fúria | Roda com a arma por 4 segundos, andando: **42%** de dano duas vezes por segundo numa área de 5 × 5, e os de fora são puxados um passo pra dentro. Outro ataque interrompe. | 18 s |
| 10 | **Raízes** | Caminho do Totem | O chão agarra: **85%** de dano numa área de 5 × 5, a até 5 quadrados, e todos ficam presos por 2 segundos. | 20 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria da Fúria** | Caminho da Fúria | Com Machado ou Machados Gêmeos na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Cicatrizes** | Caminho da Fúria | Cada golpe que você leva deixa a sua próxima habilidade 2 / 3 / 4% mais forte, até cinco golpes. |
| 30 | **Sangue no Fio** | Caminho da Fúria | Seus cortes sangram 7 / 14 / 21% a mais. |
| 40 | **Última Fúria** | Caminho da Fúria | Com a Fúria cheia, seus críticos causam 8 / 16 / 24% a mais de dano. |
| 10 | **Maestria do Totem** | Caminho do Totem | Com Clava de Guerra na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Elo dos Totens** | Caminho do Totem | Seus totens e os Espíritos do Mato ficam 15 / 30 / 45% mais tempo. |
| 30 | **Couro de Bicho** | Caminho do Totem | 2 / 4 / 6% a mais de vida máxima. |
| 40 | **Passo do Gigante** | Caminho do Totem | Suas habilidades em área deixam os inimigos lentos por 1 / 1,6 / 2,2 s. |

**Mago**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Onda de Gelo** | da classe | Uma onda de gelo se abre num leque de 3 quadrados à frente: **170%** de dano, e todos ficam lentos por 3 segundos. | 11 s |
| 10 | **Redemoinho de Fogo** | Caminho dos Elementos | Um redemoinho de chamas avança devagar por 7 quadrados: **210%** de dano em cada um que ele tocar. | 15 s |
| 10 | **Dreno Arcano** | Caminho Arcano | Puxa a força do alvo, a até 6 quadrados: **170%** de dano, e você recupera **5%** da mana. | 10 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria Elemental** | Caminho dos Elementos | Com Foice Arcana ou Varinha e Orbe na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Faísca** | Caminho dos Elementos | As reações entre elementos causam 8 / 16 / 24% a mais de dano. |
| 30 | **Três Elementos** | Caminho dos Elementos | Fogo, gelo e raio, um atrás do outro em qualquer ordem: a próxima magia sai 8 / 13 / 18% mais forte. |
| 40 | **Calor** | Caminho dos Elementos | Crítico de magia deixa o alvo queimando: mais 12 / 24 / 36% de dano em 4 segundos. |
| 10 | **Maestria Arcana** | Caminho Arcano | Com Cajado ou Varinha e Tomo na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Memória** | Caminho Arcano | Suas habilidades gastam 4 / 8 / 12% menos mana. |
| 30 | **Mente Rápida** | Caminho Arcano | Você conjura 4 / 8 / 12% mais depressa. |
| 40 | **Familiar Fiel** | Caminho Arcano | O Familiar bate 12 / 24 / 36% mais forte, e fica esse tanto a mais. |

**Clérigo**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Anel de Sol** | da classe | Um anel de luz se abre até 3 quadrados: **110%** de dano nos inimigos, e você e quem for do grupo ali dentro recuperam **4%** da vida. | 14 s |
| 10 | **Sino da Vigília** | Caminho da Luz | Deixa um sino no lugar por 12 segundos. A cada 2 segundos ele toca, e todo o grupo a até 3 quadrados recupera **3%** da vida. | 26 s |
| 10 | **Cruz de Fogo** | Caminho do Juízo | Uma cruz de luz se acende no chão, a até 6 quadrados, com 5 de ponta a ponta: por 5 segundos, quem pisa nela leva **52%** de dano por segundo. | 14 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria da Luz** | Caminho da Luz | Com Cetro ou Sineta e Relicário na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Cântico** | Caminho da Luz | Cada cura seguida sai 1,5 / 2,5 / 3,5% mais forte que a anterior, até cinco. Seis segundos sem curar, e começa de novo. |
| 30 | **Mão Leve** | Caminho da Luz | Suas curas gastam 6 / 12 / 18% menos mana. |
| 40 | **Luz que Fica** | Caminho da Luz | Quem você cura com o Alento recupera mais 8 / 16 / 24% do que recebeu, aos poucos, por 4 segundos. |
| 10 | **Maestria do Juízo** | Caminho do Juízo | Com Estandarte ou Sineta e Livro na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Luz Partilhada** | Caminho do Juízo | A parte do seu dano que vira cura é 10 / 20 / 30% maior. |
| 30 | **Voz Alta** | Caminho do Juízo | A Badalada e o Raio de Sol alcançam 1 quadrado a mais. |
| 40 | **Sem Perdão** | Caminho do Juízo | Em inimigo com menos da metade da vida, você causa 3 / 6 / 9% a mais de dano. |

**Bardo**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Onda de Som** | da classe | Uma onda atravessa 6 quadrados em linha reta, numa faixa de 3 de largura: **160%** de dano em todos no caminho. | 9 s |
| 10 | **Dança das Maracas** | Caminho da Guerra | Seis golpes no ritmo, em quem está na frente: **46%** de dano cada um. | 9 s |
| 10 | **Canção de Ninar** | Caminho da Estrada | Uma cantiga mansa numa área de 5 × 5, a até 6 quadrados: todos dormem por **3%**, ou até alguém bater neles. Em chefe e em jogador, metade do tempo. | 24 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria da Guerra** | Caminho da Guerra | Com Maracas na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Pé no Ritmo** | Caminho da Guerra | Com uma canção no ar, você ataca 3 / 6 / 9% mais rápido. |
| 30 | **Viva!** | Caminho da Guerra | Cada inimigo que você derruba alonga os seus reforços em 0,7 / 1,4 / 2 s. |
| 40 | **Corpo Fechado** | Caminho da Guerra | Com uma canção no ar, você recebe 2 / 4 / 6% menos dano. |
| 10 | **Maestria da Estrada** | Caminho da Estrada | Com Alaúde ou Flauta na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Verso de Praga** | Caminho da Estrada | Quando cai um inimigo com a sua Sátira, ela pula pro mais próximo, com 50 / 75 / 100% do tempo dela. |
| 30 | **Voz de Estandarte** | Caminho da Estrada | Suas canções chegam no grupo 1 / 2 / 3 quadrados mais longe. |
| 40 | **Dedos Rápidos** | Caminho da Estrada | Suas habilidades voltam 2 / 4 / 6% mais cedo. |

**Ladino**

| Nv | Habilidade | De quem | O que faz | Recarga |
|---|---|---|---|---|
| 6 | **Estrepes** | da classe | Espalha pontas de ferro numa área de 5 × 5, a até 5 quadrados: por 6 segundos, quem pisa leva **27%** de dano por segundo e anda 40% mais devagar. | 16 s |
| 10 | **Bomba de Veneno** | Caminho do Veneno | Um frasco estoura numa área de 5 × 5, a até 5 quadrados: **45%** de dano, e todos ficam envenenados por 6 segundos, com {d} de dano ao todo. | 15 s |
| 10 | **Passo entre Sombras** | Caminho da Emboscada | Passa por até três inimigos num piscar, cortando cada um: **150%** de dano. Você termina atrás do último, e ele leva um instante pra se virar. | 18 s |

| Nv | Passiva | Caminho | Efeito nos três graus |
|---|---|---|---|
| 10 | **Maestria do Veneno** | Caminho do Veneno | Com Garras na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Ferida Aberta** | Caminho do Veneno | Cada golpe seu estica em 0,3 / 0,6 / 0,9 s o sangramento e o veneno que já estão no alvo, até 8 segundos. |
| 30 | **Sangue Ruim** | Caminho do Veneno | Inimigo que você envenena ou faz sangrar causa 3 / 6 / 9% menos dano enquanto isso dura. |
| 40 | **Antídoto** | Caminho do Veneno | 4 / 8 / 12% do dano dos seus venenos e sangramentos volta como vida. |
| 10 | **Maestria da Emboscada** | Caminho da Emboscada | Com Adagas ou Espada e Adaga na mão, as habilidades deste caminho ficam 4 / 7 / 10% mais fortes. |
| 20 | **Embalo** | Caminho da Emboscada | Cada inimigo que você derruba tira 35 / 70 / 100% do que falta na recarga do Passo nas Costas. |
| 30 | **Lâmina Fria** | Caminho da Emboscada | Seus críticos causam 5 / 10 / 15% a mais de dano. |
| 40 | **Vulto** | Caminho da Emboscada | Depois de sumir ou pular pras costas de alguém, você anda 8 / 16 / 24% mais rápido por 3 segundos. |

---

## 5a. Mira livre e escape

**De perto não importa pra onde o corpo está virado.** Guerreiro, Paladino, Bárbaro e Ladino acertam quem está ao alcance da habilidade, mesmo de
costas. Se o alvo marcado ficou longe, ela vai em quem já está lutando ali do lado, e a marca continua onde estava; bicho quieto não é acordado. A
corrida apontada pra trás de um inimigo pega nele (`aoAlcance` e `mira`, em `tiles.ts`; `npm run arena` testa os oito lados).

**Quem escolhe o lugar é o jogador.** Habilidade de área, de salto e de corrida não precisa de alvo marcado: cai (ou leva você) onde o mouse aponta.

- **Na tecla**: segurar mostra no chão o alcance e o lugar exato, na cor da habilidade; soltar usa ali. Um toque rápido já sai no cursor.
- **No celular**: tocar usa no alvo; apertar e arrastar mira com o dedo. **Trocar de lugar:** fora de luta, segurar o dedo parado em cima de um botão por quase meio segundo pega a habilidade; arrasta até outro botão e solta. Parar em cima do botão da fileira passa pra outra fileira. Em luta isso não existe, e o botão responde na hora (`gesto`, em `Toque.tsx`).
- **Botão direito num inimigo**: só marca. As habilidades vão nele, mas não há golpe automático nem corrida atrás, e isso vale pros próximos alvos (Tab, revide) até você atacar um com o botão esquerdo. No celular, a chave fica em Opções.
- **Barras**: até quatro fileiras, de 10 a 20 botões de largura (sem escolha, até 15, conforme a tela), com − e + de Largura e de Fileiras em cima da barra. Teclas de fábrica: 1 a 0, Shift + 1 a 0, Alt + 1 a 0 e F1 a F10; do lado, − e =, letras com Shift, Alt e Ctrl, e o teclado numérico. Dá pra trocar qualquer uma, inclusive pondo só o Shift, o Ctrl ou o Alt num botão: se ele também é par de outro botão em uso, vale ao soltar. Ctrl com número, T, N, R ou Tab é do navegador. Fileira ou coluna com alguma coisa dentro aparece sempre. A escolha fica guardada no aparelho.
- **Trocar teclas**: botão Teclas, em cima da barra, ou nas Opções. Clica no atalho e aperta a tecla nova: letra, número, F1 a F10, com Shift ou Alt, ou os dois botões do lado do mouse. Tecla que já era de outro atalho: os dois trocam. Letra que abria janela para de abrir enquanto estiver na barra. WASD, setas, Enter, Esc e Ctrl não dá. Tem voltar ao padrão, e fica guardado no aparelho (`aurem-teclas`).
- **Clicando na barra**: o próximo clique no chão escolhe. Tocar de novo na habilidade usa no alvo marcado. Esc ou botão direito desiste.
- Passou do alcance, vale o ponto mais longe naquela direção. Parede segura. A mira nunca é vermelha: vermelho é do inimigo.
- **Investida e Avanço de Escudo**: apontados pra um inimigo, batem nele. Apontados pro chão vazio, só correm, pra qualquer lado: não causam dano e não prendem você na luta.
- Habilidade nova de área (`blast`, `ground` com alcance), salto (`leap`), corrida (`rush`) ou sumiço curto (`blink`) já nasce com mira: `tipoMira` em `tiles.ts`.

**Toda classe tem pelo menos um jeito de sair**, cada uma do seu:

| Classe | Escape | Nv | Que tipo |
|---|---|---|---|
| Guerreiro | Investida | 1 | corre 5 quadrados pra onde apontar |
| Paladino | Avanço de Escudo | 10 | corre 5 quadrados atrás do escudo |
| Bárbaro | Salto Esmagador | 1 | pula 5 quadrados, por cima de todo mundo |
| Mago | Passo Arcano | 1 | some e aparece a até 5 quadrados; solta de prisão |
| Caçadora | Salto para Trás; Sumiço (caminho da Sombra) | 1; 20 | ganha distância; perdem ela de vista |
| Ladino | Cortina de Fumaça | 10 | invisível por 6 s, todo mundo larga ele |
| Clérigo | Afastar; Véu de Luz | 1 | não foge: empurra quem está em cima e segura o próximo dano |
| Bardo | Passo de Dança; Pausa | 1; 40 | sai de lado e deixa lento; ninguém ataca |

## 5b. A mecânica de cada classe

Cada classe tem uma coisa só dela pra cuidar no meio da luta. Dados e números em `src/sim/data/mecanicas.ts`; a conta em `src/sim/mecanica.ts`.
As brechas do Ladino e as canções do Bardo ficam em `tiles.ts` (seções 10d e 10e).

**A regra da casa:** a mecânica se alimenta só do que **sempre acontece**, acertar o inimigo. Vale desde o nível 1, com qualquer equipamento. Nada
de depender de aparar, bloquear ou estar com pouca vida. E enche por acerto, **nunca pelo tamanho do dano**: senão arma melhor vira bola de neve.

| Classe | Nome | Como enche | O que faz |
|---|---|---|---|
| Guerreiro | **Posturas** | Uma de cada vez, desde o nível 1. Troca nos três botões embaixo da vida ou na tecla X, com 3 s entre trocas; fica guardada | **Ofensiva**: causa 15% a mais e recebe 10% a mais. **Defensiva**: recebe 15% menos, irrita 60% mais, causa 10% menos. **Oportunista**: em inimigo lento, preso ou atordoado causa 25% a mais, e 8% desse dano volta em vida; nos outros causa 10% menos |
| Guerreiro | **Ímpeto** (energia) | 12 por golpe automático, 9 por habilidade que acerta e mais 1 por inimigo ou corte a mais, 15 na Investida, até 100. Some 5 por segundo fora de luta | **Fica no lugar da mana**: é com ele que se paga habilidade. A barra cheia não dá mais bônus de dano (era parecido demais com a Fúria); só o Abalo ainda aproveita |
| Paladino | **Juramento** | 1 por ataque ou habilidade que acerta (área conta 1; Golpe Sagrado e Pancada de Escudo contam 2) | O quinto explode em luz: 65% de dano a mais no alvo, metade disso em quem estiver colado nele, e 0,4% da vida de volta |
| Caçadora | **Mira** | 1 por ataque ou habilidade que acerta, em qualquer inimigo, até 5. Área conta 1. Fica na Caçadora, não no alvo, e só afrouxa depois de 30 s parada fora de luta | Com 5, o próximo ataque ou habilidade é crítico certo em todos que pegar, com 25 pontos a mais de dano crítico. Gasta quando acerta, não quando sai: flecha em bicho já caído não leva a mira |
| Bárbaro | **Fúria** | 7 por acerto, 6 por golpe que leva, até 100 | Até 25% mais velocidade de ataque. Não se gasta: esfria 4 s depois que a luta para |
| Mago | **Elementos** | Cada magia marca o alvo com o elemento dela, por 8 s. O ataque do cajado deixa a marca arcana em quem não tem marca, então uma magia só já reage, desde o nível 1 | Acertar com outro elemento reage (tabela abaixo), e a magia nova deixa a marca dela pra próxima. O mesmo alvo só reage de novo depois de 2 s |
| Clérigo | **Luz Viva** | Não junta nada: vale sempre | **O dano cura**: 15% do que ele causa com ataque ou habilidade vira vida de quem estiver pior, ele ou alguém do grupo a até 10 quadrados, uma vez por segundo. **A cura queima**: Alento fere 40%, e Clamor, Chuva Mansa e Mão Estendida 60%, em quem já está na briga a até 2 quadrados de quem foi curado |

| Reação | Elementos | Efeito |
|---|---|---|
| **Vapor** | fogo e gelo | 100% de dano no alvo e 35% disso em quem está encostado; todos batem 20% mais fraco por 4 s |
| **Estouro** | fogo e raio | 160% de dano, tudo no alvo |
| **Condução** | gelo e raio | 90% de dano no alvo, 35% disso em até 3 vizinhos, e todos travam por 0,7 s |
| **Ruptura** | arcano com qualquer um | 120% de dano e 4% da mana de volta |

Toda reação também deixa quem a sofreu batendo 10% mais fraco por 4 s (Vapor, 20%), e irrita o inimigo só 30% do que o dano dela irritaria: o Mago bate mais forte sem tomar o chefe do tanque.

**Masmorra de grupo:** com a Postura Defensiva e a Luz Viva o grupo aguenta mais, então ali o inimigo bate 7% mais forte (`DOI_EM_GRUPO`, medido com `npm run triade`). No resto do mundo nada mudou.

### Leva 2: duas por classe, em cima da mecânica

Ideias do dono pro Ladino, e a mesma pegada nas outras (31/12/2026). Chegam nos níveis 8 e 14. Dados em `data/skills-leva2.ts`, o que fazem a mais em `LEVA2` (`mecanicas.ts`), cenas em `golpes-leva2.ts`, gestos em `coreo-leva2.ts`.

| Classe | 8 | 14 |
|---|---|---|
| Ladino | **Fura-Couraça**: tira 4% da defesa por brecha por 8 s, sem gastar | **Lâminas Inquietas**: guarda as brechas do último alvo (mesmo caído), perde uma a cada 2 a 3 s, e crava no próximo |
| Guerreiro | **Peso do Ferro**: gasta todo o Ímpeto, e muda com a postura | **Golpe Armado**: 1,5 s parado, e um golpe enorme. Alvo que sai ou atordoamento perdem o golpe, sem gastar |
| Bárbaro | **Estouro de Fúria**: gasta toda a Fúria (30 no mínimo) em 5 × 5 | **Ainda Não Acabou**: 20 s sem a Fúria esfriar, e abate enche |
| Paladino | **Selo de Luz**: o Juramento que explode no selado pega 5 × 5 e cura o grupo | **Luz Purificada**: as outras habilidades batem mais por 8 s |
| Caçador | **Flecha Cravada**: o próximo crítico de quem cravou explode em 3 × 3 | **Passo de Caça**: 6 s atirando correndo sem perder ritmo, e cada flecha comum conta 2 de Mira |
| Mago | **Contágio**: o elemento do alvo passa pra até 4 vizinhos; neles a reação sai com metade da força e não respinga | **Prisma**: a próxima magia leva dois elementos e reage sozinha |
| Clérigo | **Ferida de Luz**: quem do grupo bater no alvo recupera parte do dano | **Luz Severa**: 8 s com a cura queimando mais forte e a 3 quadrados, curando 25% menos |
| Bardo | **Acorde Final**: encerra a canção num golpe que muda com ela; 4 s sem canção | **Coro do Povo**: 10 s com a canção mais forte e sem gastar mana |

- **Tudo tem ícone** (pedido do dono): o que fica preso no inimigo (`Mob.sinais`) aparece em cima dele, pra todo mundo. O quadro do alvo e a barra do chefe mostram isso e também lento, preso, atordoado, guarda quebrada, enfraquecido, calado e sangrando (`males.ts`).
- **Robô de teste:** pergunta antes se a habilidade cabe (`cabe`, em `prova.ts`), e o personagem de prova divide os pontos entre as habilidades de sempre.

### Habilidades com a cara da classe

Além da passiva, algumas habilidades mexem com a mecânica da classe (números em `data/mecanicas.ts`). As do Ladino já são assim: abrem e gastam brechas.

| Classe | Habilidade | O que faz a mais |
|---|---|---|
| Guerreiro | Golpe Triplo | Cada corte depois do primeiro enche 4 de Ímpeto |
| Guerreiro | Abalo | Com a barra cheia, atordoa por 1 s |
| Paladino | Golpe Sagrado, Pancada de Escudo | Contam dois golpes do Juramento |
| Paladino | Julgamento | Completa o Juramento se faltarem até dois golpes |
| Bárbaro | Machadada, Ceifada | Até 30% mais fortes, conforme a Fúria |
| Bárbaro | Pisão | 14 de Fúria por inimigo, em vez de 7 |
| Caçadora | Tiro Triplo | Cada flecha conta pra Mira |
| Caçadora | Armadilha de Espinhos, Rede | Acertar inimigo preso conta 2 pra Mira |
| Mago | Foco Elemental | Reações 25% mais fortes |
| Mago | Bola de Fogo | Com alguém marcado por outro elemento na área, explode em 5 × 5 |
| Bardo | Nota Cortante | Muda com a canção no ar: Marcha, 25% mais forte; Hino da Lâmina, sangra 60% em 5 s; Cantiga do Eco, acerta de novo com 35%; Hino da Tempestade, metade da recarga; Hino da Muralha, inimigo 12% mais fraco por 4 s |
| Bardo | Rufo | A canção que saiu ecoa por mais 5 s |

**Onde aparece:** barra ou cinco losangos **embaixo da vida**, no quadro do personagem (Ímpeto no lugar da mana, Fúria numa barra fina, Juramento e Mira em
losangos). O que mora no inimigo aparece só nele, embaixo da vida: brechas e elementos. Nada desenhado solto no meio da tela nem em cima dos atalhos.

**Guerreiro sem mana:** ataque gasta Ímpeto; o que defende, provoca, salva ou dura minutos é de graça, pra nunca faltar na hora do aperto. O preço não sobe com o
nível da habilidade. Mana e recuperação de mana no equipamento dele viram vida e recuperação de vida (`statsDe`, em `stats.ts`), e poção de mana não faz nada.
Medido quando a barra nasceu, contra o de antes, que nunca ficava sem mana no teste: de 8% a menos a 9% a mais de dano, nos níveis 1, 10, 20, 35 e 50, contra um e contra três.

**Quanto soma** (robô contra boneco que não morre, 90 s, níveis 1, 10, 20 e 35, os dois caminhos): contra um alvo, de 2% a 11% de dano a mais (o
Clérigo de nível 1 ganha 19%, e ainda assim fica entre os que menos batem); contra três, de 2% a 18%, com o Mago e o Guerreiro na frente. É de propósito
que seja pouco: a mecânica dá ritmo, não decide a luta. Número novo se mede de novo.

## 6. Guerreiro

Dois jeitos de lutar, com qualquer uma das duas armas:

- **Lâmina:** mata mais rápido e limpa grupos. Aguenta menos.
- **Fortaleza:** segura muitos inimigos e protege o grupo. A partir do nível 20, causa uns 70 a 85% do dano da Lâmina.

### Armas

| | Montante | Alabarda |
|---|---|---|
| Ataque da arma | 100% | 89% |
| Golpe automático | 1,7 s | 1,45 s |
| Acerto | menor | maior |
| Atributos | FOR alta, sobra pra VIT | FOR e DES divididas |
| Rende mais contra | alvo lento (uns 2 a 7% a mais) | alvo que desvia (uns 5 a 18% a mais, do nível 30 pra cima) |

Contra um alvo comum, as duas ficam a até 8% uma da outra. A alabarda ainda desvia mais: 22% dos
golpes no nível 50, contra 9% do montante.

**Como ler as tabelas:** o efeito vai do nível 1 ao 19 da habilidade. A porcentagem de dano é sobre o seu
ataque. O Guerreiro não usa mana: o custo é em Ímpeto (seção 5b) e não muda com o nível.

### Básicas

| Nv | Habilidade | Efeito | Ímpeto | Recarga |
|---|---|---|---|---|
| 1 | **Golpe Brutal** | 220% → 400% no alvo | 20 | 4 s |
| 1 | **Giro de Aço** | 130% → 235% nos 8 quadrados em volta | 25 | 6 s |
| 10 | **Rasteira** | 120% → 220% e deixa 40% mais lento por 4 s | 10 | 8 s |
| 20 | **Quebra-Guarda** | 160% → 290% e tira 15% → 30% da defesa por 8 s | 20 | 12 s |
| 50 | **Golpe de Misericórdia** | O montante inteiro num alvo que já não se aguenta: **460% → 836%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 35 | 14 s |
| 60 | **Varredura** | 170% → 310% nos 3 quadrados da frente | 25 | 7 s |

### Gerais

| Nv | Habilidade | Efeito | Ímpeto | Recarga |
|---|---|---|---|---|
| 1 | **Investida** *(escapar)* | Corre até 5 quadrados, pra onde apontar. Num inimigo: 140% → 255% e atordoa por 1,4 s | —, e dá 15 | 8 s |
| 1 | **Grito de Guerra** *(grupo)* | +15% → +30% de dano pra você e o grupo por 12 s | — | 25 s |
| 30 | **Provocar** *(controle)* | Um inimigo a até 6 quadrados ataca só você por 4 → 8 s. Quem atira de longe larga a distância e vem pra perto; quem fugia volta | — | 15 s |
| 40 | **Segundo Fôlego** *(emergência)* | Recupera 20% → 35% da vida em 4 s | — | 90 s |
| 5 | **Primeiros Socorros** | Parado por 5 s, recupera 25% da vida. Fora de luta | — | 60 s |
| 5 | **Descansar** | Sentado, recupera vida 3 vezes mais rápido | — | — |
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

| # | Nv | Habilidade | Efeito | Ímpeto | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe Triplo** | 3 cortes de 87% → 158% no alvo | 25 | 6 s |
| 2 | 15 | **Fio da Lâmina** | +8% → +16% de dano por 3 min | — | 10 s |
| 3 | 20 | **Corte em Linha** | 170% → 310% em 5 quadrados em linha reta, com 3 de largura | 25 | 8 s |
| 4 | 30 | **Sangria** | 100% → 180%, e sangra mais 150% → 275% em 5 s | 20 | 12 s |
| 5 | 50 | **Redemoinho de Aço** | Gira por 4 segundos, andando: **65% → 118%** de dano duas vezes por segundo em tudo que estiver em volta. Usar outro ataque interrompe. | 35 | 24 s |
| 6 | 50 | **Sede de Sangue** | Por 15 segundos, você bate **15% → 30%** mais rápido e 6% do dano que causa vira vida. | 20 | 45 s |
| 7 | 70 | **Salto Cortante** | Salta até 5 quadrados e acerta 3 × 3: 200% → 365% | 25 | 20 s |
| 8 | 80 | **Ritmo de Batalha** | Fica ligado: cada acerto dá +1% → +2% de dano, até 10 vezes. Some após 5 s sem bater | — | 10 s |
| 9 | 90 | **Duelo** | Marca um inimigo: +15% → +25% de dano nele por 15 s | — | 60 s |
| 10 | 100 | **Tempestade de Lâminas** | 8 cortes de 100% → 180% em 5 × 5, por 3 s | 60 | 150 s |

### Caminho da Fortaleza

| # | Nv | Habilidade | Efeito | Ímpeto | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe de Ombro** | 130% → 235%, empurra 2 quadrados e atordoa por 1 s | 15 | 8 s |
| 2 | 15 | **Pele de Ferro** | Recebe 10% → 20% menos dano por 3 min | — | 10 s |
| 3 | 20 | **Abalo** | Crava a arma no chão: 150% → 275% em 3 × 3 e lentidão de 40% por 3 s | 25 | 10 s |
| 4 | 30 | **Contra-ataque** | Por 4 s, cada golpe corpo a corpo que pega em você leva troco na hora: 50% → 90% do seu ataque | 15 | 25 s |
| 5 | 50 | **Chamado à Luta** | Todos a até 4 quadrados passam a atacar só você por 6 segundos, e com **15% → 30%** menos dano. | 10 | 24 s |
| 6 | 50 | **Muralha** | Finca o pé: por 8 segundos, você recebe **35% → 55%** menos dano. | — | 60 s |
| 7 | 70 | **Escudo do Grupo** | Absorve 8% → 15% da sua vida máxima em você e num aliado, por 10 s | 20 | 45 s |
| 8 | 80 | **Corrente de Ferro** | Puxa um inimigo a até 6 quadrados e segura por 2 s | 15 | 25 s |
| 9 | 90 | **Sangue-Frio** | Tira atordoamento e lentidão e fica imune por 4 → 8 s | — | 90 s |
| 10 | 100 | **Baluarte** | Finca um estandarte em 5 × 5 por 12 s: o grupo recebe 25% → 40% menos dano e recupera 2% → 3% da vida por segundo | — | 180 s |

Chefes não são empurrados nem puxados, e o atordoamento neles dura metade.

### Três exemplos de Guerreiro no nível 100

| | Atributos | Onde põe os pontos |
|---|---|---|
| **Montante, Lâmina** | FOR 122, VIT 85 | Golpe Brutal, Golpe Triplo, Giro, Redemoinho, Tempestade |
| **Alabarda, Lâmina** | FOR 91, DES 72, VIT 88 | Golpe Triplo, Sangria, Corte em Linha, Sede de Sangue, Ritmo |
| **Montante, Fortaleza com um pouco de Lâmina** | FOR 110, VIT 100 | Abalo, Pele de Ferro, Muralha, Baluarte e Golpe Triplo do outro caminho |

---

## 7. Paladino

Espada, escudo e luz. Mata mais devagar que o Guerreiro do caminho parecido (de 5 a 40%, conforme o alvo), e em
troca bloqueia, se cura e termina a luta com mais vida.

- **Cruzado:** o dano dele. Acerta de longe, em leque e com a lâmina acesa.
- **Guardião:** cura enquanto bate, bloqueia mais e enfraquece os inimigos. É o que protege o grupo.

A segunda arma dele, a **maça** (mais ataque, menos acerto, só FOR), também vai com o escudo.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Golpe Sagrado** | 220% → 400% no alvo | 10 | 4 s |
| 1 | **Consagração** | Chão de 3 × 3: 50% → 91% por segundo, por 5 s | 20 | 10 s |
| 10 | **Pancada de Escudo** | 120% → 218% e atordoa por 1,4 s | 10 | 10 s |
| 20 | **Escudo Arremessado** | 135% → 245% a até 6 quadrados; salta pra mais 2 inimigos que já estejam na luta | 16 | 9 s |
| 50 | **Veredito** | A espada desce com o peso da luz: **440% → 800%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 22 | 14 s |
| 60 | **Arco de Luz** | 170% → 310% nos 3 quadrados da frente | 18 | 7 s |

As duas de escudo pedem um escudo na mão. O Arremessado não acorda bicho parado.

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Luz Curativa** *(emergência)* | Recupera 16% → 30% da vida na hora | 18 | 20 s |
| 1 | **Escudo da Fé** *(defesa)* | Recebe 40% → 60% menos dano por 6 s | 22 | 30 s |
| 10 | **Avanço de Escudo** *(escapar)* | Corre até 5 quadrados, pra onde apontar. Num inimigo: 130% → 235% e derruba por 1 s | 14 | 14 s |
| 40 | **Voto de Coragem** *(grupo)* | +12% → +24% de dano pra você e o grupo por 12 s | 24 | 30 s |

Mais as iguais pra todos: Primeiros Socorros, Descansar, Retorno à Cidade, Corrida e, no nível 10, Chamar Montaria.

### Passivas

| Nv | Passiva | Efeito (1 → 100) | Como treina |
|---|---|---|---|
| 10 | **Fé no Escudo** | A cura dos outros rende 35% a mais nele, e cada golpe bloqueado devolve **0,3% → 1%** da vida | Bloqueando |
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
| 4 | 30 | **Lança de Luz** | 200% → 365% em 6 quadrados em linha reta, com 3 de largura | 20 | 11 s |
| 5 | 50 | **Fervor** | Por 15 segundos, você bate **14% → 28%** mais rápido e ganha metade disso em chance de crítico. | 26 | 45 s |
| 6 | 50 | **Solo em Brasa** | O chão se acende onde você pisa: por 8 segundos, **45% → 82%** de dano por segundo em tudo a até 2 quadrados. Anda com você. | 34 | 22 s |
| 7 | 70 | **Martelo de Luz** | 200% → 365% em 3 × 3, a até 6 quadrados, e atordoa por 1 s | 26 | 22 s |
| 8 | 80 | **Chama Votiva** | Fica ligada: cada habilidade acende uma chama; com cinco, explodem em 250% → 455% | 20 | 10 s |
| 9 | 90 | **Sentença** | Marca um inimigo por 10 s; 15% → 25% do dano causado nele cai de novo no fim | 25 | 60 s |
| 10 | 100 | **Sol do Meio-Dia** | Colunas de luz em 7 × 7 por 4 s: 200% → 365% por segundo | 60 | 150 s |

### Caminho do Guardião

| # | Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|---|
| 1 | 5 | **Golpe da Graça** | 130% → 235% no alvo, e recupera 4% → 8% da vida | 12 | 8 s |
| 2 | 15 | **Bênção da Guarda** | +10% → +20% de chance de bloquear por 3 min | 30 | 10 s |
| 3 | 20 | **Clarão** | 130% → 235% em volta; os atingidos causam 12% → 24% menos dano por 6 s | 20 | 10 s |
| 4 | 30 | **Manto de Luz** | Absorve 8% → 15% da sua vida máxima, em você ou num aliado, por 10 s | 22 | 20 s |
| 5 | 50 | **Muralha de Fé** | Ergue um cercado de luz de 3 × 3 em volta de você por 8 segundos: quem estiver dentro recebe **30% → 50%** menos dano. | 32 | 40 s |
| 6 | 50 | **Bênção da Coragem** | Mais **6% → 12%** de dano e metade disso em chance de crítico por 30 minutos. | 34 | 10 s |
| 7 | 70 | **Socorro** | Corre até um aliado e recebe metade do dano dele por 4 → 8 s | 20 | 30 s |
| 8 | 80 | **Bênção da Celeridade** | Em outro jogador: +8% → +15% de velocidade de ataque e de andar por 5 min | 35 | 10 s |
| 9 | 90 | **Reerguer** | Levanta um aliado caído com 30% → 60% da vida e metade da perda de experiência | 60 | 180 s |
| 10 | 100 | **Santuário** | Chão de 5 × 5 por 8 s em que ninguém do grupo cai abaixo de 1 de vida, e recupera 2% → 3% por segundo | 60 | 180 s |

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

## 8. Caçadora

Arco ou besta, passo leve e distância. O golpe automático alcança 6 quadrados, mas **só sai parada**: andar e atirar ao
mesmo tempo não dá. Aguenta pouco, então o jogo dela é não deixar ninguém encostar.

- **Ataque com arco ou besta:** `1,7 × DES + 0,8 × FOR + 1,5 × nível`. A Destreza faz aqui o papel da Força.
- **Armadura de couro:** 74% da defesa das placas, com esquiva e precisão. Pede Destreza.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Tiro Certeiro** | Uma flecha puxada até o fim: **210% → 382%** de dano num alvo a até 6 quadrados. Atravessa: quem está colado nele leva metade. | 10 | 4 s |
| 1 | **Chuva de Flechas** | Flechas caem numa área de 5 × 5 no alvo: **65% → 137%** de dano por segundo, por 5 segundos. | 20 | 9 s |
| 10 | **Tiro na Perna** | Causa **120% → 218%** de dano, e o alvo fica 40% mais lento por 5 segundos. Quem estiver colado nele leva 40%. | 9 | 9 s |
| 20 | **Flecha Perfurante** | Atravessa todos em linha reta, até 6 quadrados: **185% → 336%** de dano em cada um. | 18 | 8 s |
| 50 | **Tiro de Abate** | Uma flecha só, no lugar certo, a até 7 quadrados: **440% → 800%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 22 | 14 s |
| 60 | **Leque de Flechas** 🕓 | Acerta tudo num leque de 5 quadrados à frente. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Salto para Trás** | Salta 3 quadrados pra longe do alvo. Quem estava encostado fica 40% mais lento por 3 segundos. | 8 | 10 s |
| 16 | **Recuo com Leque** | Salta 3 quadrados pra trás e solta um leque de flechas: **130% → 237%** em todos a até 3 quadrados, na frente de onde estava. Divide a recarga com o Salto para Trás. | 16 | 12 s |
| 1 | **Mira da Caça** | Reforço em si mesmo: **12% → 24%** a mais de dano em qualquer inimigo, por 15 segundos. | 15 | 20 s |
| 30 | **Assobio** | O inimigo larga você e vai ver o que foi, por **3 → 6 s**. Golpe nele quebra o engano. Chefe: metade do tempo. | 10 | 18 s |
| 40 | **Ervas do Mato** | Recupera **18% → 32%** da vida em 4 s, mesmo andando. | 22 | 75 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Passo Leve** | **2% → 10%** de chance de desviar de qualquer golpe. Treina quando atacam você. |
| 15 | **Olho Treinado** | +**2% → 10%** de chance de crítico. Treina acertando críticos. |
| 30 | **Couro Bem Cuidado** | **+3% → +15%** de esquiva com couro no peito. Treina quando atacam você. |
| 60 | **Rastro** 🕓 | Anda mais rápido fora de luta. |

### Caminho do Tiro

O maior dano de longe: rajadas, explosões e mais alcance.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Tiro Triplo** | Três flechas seguidas no alvo, cada uma com **80% → 145%** de dano. Quem está colado nele leva 40%. | 14 | 6 s |
| 15 | **Olho de Águia** | Você causa **8% → 16%** a mais de dano e o golpe automático alcança 1 quadrado a mais, por 30 minutos. | 30 | 10 s |
| 20 | **Flecha Explosiva** | Explode no alvo: **185% → 336%** de dano numa área de 3 × 3. | 18 | 8 s |
| 30 | **Prender o Fôlego** | O próximo tiro (ou a próxima habilidade inteira) não erra, sai crítico e com **+20% → +40%** de dano crítico. Dura 8 s. | 14 | 16 s |
| 50 | **Rajada** | Atira sem parar por 4 segundos, mesmo andando: uma flecha a cada instante no seu alvo, cada uma com **70% → 127%** de dano. | 32 | 26 s |
| 50 | **Passo do Vento** | Por 8 segundos, você anda 30% mais rápido e tem **20% → 40%** de chance de desviar de qualquer golpe. | 18 | 35 s |
| 70 | **Flecha Fincada** 🕓 | Prende um inimigo no chão de longe. |  |  |
| 80 | **Cadência** 🕓 | Cada acerto seguido no mesmo alvo aumenta o dano. |  |  |
| 90 | **Atalaia** 🕓 | Parada, você alcança muito mais longe. |  |  |
| 100 | **Céu de Flechas** 🕓 | Flechas caem por toda a volta. A habilidade máxima do caminho. |  |  |

### Caminho da Sombra

Veneno, armadilhas e sumiço. Escolhe a hora de cada luta.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Flecha Envenenada** | Causa **90% → 164%** de dano, e o veneno tira mais **150% → 273%** em 6 segundos. Quem estiver colado no alvo leva 40% da flecha, sem o veneno. | 12 | 7 s |
| 15 | **Armadilha de Espinhos** | Arma no chão uma armadilha que dura 30 segundos. Quem chega perto leva **190% → 345%** de dano e fica preso por 3 segundos. | 16 | 14 s |
| 20 | **Sumiço** | Os inimigos perdem você de vista por 6 segundos. O próximo ataque causa **60% → 120%** a mais de dano. | 25 | 45 s |
| 30 | **Rede** | **60% → 109%** numa área de 3 × 3, e todos ficam presos por 3 s. | 16 | 16 s |
| 50 | **Névoa** | Uma névoa cobre 5 × 5 onde você apontar, por 8 segundos: quem estiver lá dentro erra **35% → 60%** dos golpes. | 24 | 30 s |
| 50 | **Peçonha** | Por 12 segundos, o seu veneno salta de um inimigo pra quem estiver a até 2 quadrados dele, com **60% → 100%** da força. | 20 | 35 s |
| 70 | **Ponto Cego** 🕓 | Mais dano em quem não está olhando pra você. |  |  |
| 80 | **Isca** 🕓 | Um boneco de palha que atrai os inimigos. |  |  |
| 90 | **Mão Firme** 🕓 | Cada armadilha que dispara recarrega o Sumiço. |  |  |
| 100 | **Última Caça** 🕓 | Marca e envenena todos por perto. A habilidade máxima do caminho. |  |  |

---

## 9. Bárbaro

Machado grande, golpe a cada 1,9 s, o mais pesado de todos; ou um machado em cada mão, a cada 1,55 s. Tem mais vida que o Guerreiro e menos defesa.

- **Armadura de peles:** 86% da defesa das placas, com mais vida. Pede Vitalidade.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Machadada** | O machado desce com tudo: **260% → 473%** de dano no alvo. | 10 | 4.5 s |
| 1 | **Ceifada** | Um golpe largo: **140% → 255%** de dano nos 3 quadrados da frente. | 14 | 5 s |
| 10 | **Grito Feroz** | Um berro que assusta: todos a até 2 quadrados perdem **15% → 30%** da defesa por 8 segundos. | 12 | 14 s |
| 20 | **Machado Arremessado** | O machado voa 5 quadrados em linha reta e volta: **95% → 173%** de dano na ida e de novo na volta. | 16 | 9 s |
| 50 | **Golpe Final** | O machado vem de trás do ombro e não para: **480% → 873%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 22 | 14 s |
| 60 | **Terremoto** 🕓 | Racha o chão à frente e derruba quem estiver em cima. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Salto Esmagador** | Salta no alvo, a até 5 quadrados: **120% → 218%** de dano numa área de 3 × 3, e todos ficam 40% mais lentos por 2 segundos. | 14 | 10 s |
| 1 | **Ira** | Você ataca **20% → 40%** mais rápido por 12 segundos, mas recebe 10% a mais de dano. | 18 | 25 s |
| 30 | **Chamar pra Briga** | Um inimigo a até 6 quadrados ataca só você por 6 s, sem guardar distância, e recebe **+10% → +20%** de dano. | 8 | 15 s |
| 40 | **Teimosia** | Por 10 s, o golpe que derrubaria deixa você com **5% → 15%** da vida. Vale uma vez. | 20 | 120 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Casca Grossa** | Com menos da metade da vida, você recebe **5% → 20%** menos dano. Treina apanhando. |
| 15 | **Sangue Quente** | Cada inimigo abatido devolve **2% → 8%** da vida máxima. Treina abatendo. |
| 30 | **Peles Curtidas** | **+3% → +15%** na defesa das peças de pele. Treina apanhando com peles no corpo. |
| 60 | **Vigor** 🕓 | Recupera vida mesmo durante a luta. |

### Caminho da Fúria

Quanto mais ferido, mais perigoso. Sangra o inimigo e bebe da luta.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Dilacerar** | Causa **120% → 218%** de dano e abre um corte que sangra mais **150% → 273%** em 5 segundos. | 12 | 7 s |
| 15 | **Sede de Guerra** | **3% → 6%** do dano que você causa volta como vida, por 30 minutos. | 30 | 10 s |
| 20 | **Frenesi** | Quatro golpes sem parar, cada um com **62% → 113%** de dano. Quanto menos vida você tem, mais forte: até 50% a mais. | 18 | 8 s |
| 30 | **Arranque** | Corre 5 quadrados em linha reta e leva até 6 inimigos na frente: **120% → 218%** e atordoa por 0,6 s. Chefe segura a corrida. | 16 | 12 s |
| 50 | **Sangue Fervendo** | Por 15 segundos, você causa **12% → 24%** a mais de dano. Cada inimigo que cai devolve 3 segundos, e à Ira também. | 24 | 45 s |
| 50 | **Dois Gumes** | Por 12 segundos, cada ataque cobra 3% da sua vida no lugar da mana e sai com **15% → 30%** a mais de dano. Não derruba você. | 0 | 40 s |
| 70 | **Furacão** 🕓 | Gira o machado por 4 segundos, andando. |  |  |
| 80 | **Cicatrizes** 🕓 | Cada golpe recebido aumenta o seu próximo golpe. |  |  |
| 90 | **Sem Freio** 🕓 | Fica imune a lentidão, prisão e atordoamento. |  |  |
| 100 | **Última Batalha** 🕓 | Por 10 segundos você não cai, não importa o golpe. A habilidade máxima do caminho. |  |  |

### Caminho do Totem

Finca totens, chama o urso e atordoa quem chega perto. Aguenta mais.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Totem da Brasa** | Finca um totem por 8 segundos. Ele queima quem estiver a até 2 quadrados: **42% → 76%** de dano por segundo. | 18 | 14 s |
| 15 | **Pele de Urso** | Mais **10% → 20%** de vida máxima por 30 minutos. | 30 | 10 s |
| 20 | **Rugido do Urso** | O rugido causa **90% → 164%** de dano a até 2 quadrados e atordoa por 1,2 segundo. Depois, todos causam **12% → 24%** menos dano por 6 segundos. | 20 | 14 s |
| 30 | **Totem de Guerra** | Totem por 12 s: a até 3 quadrados dele, **+10% → +20%** de dano. Fica junto do Totem da Brasa. | 20 | 20 s |
| 50 | **Totem de Pedra** | Finca um totem por 12 segundos. A cada 3, ele bate no chão: **55% → 100%** de dano a até 2 quadrados e um instante de tontura. Chefe só fica lento. | 28 | 30 s |
| 50 | **Espíritos do Mato** | Duas máscaras de fumaça lutam do seu lado por 15 segundos: investem no seu alvo, uma de cada vez, com **35% → 65%** do seu ataque. | 28 | 40 s |
| 70 | **Raízes** 🕓 | Prende todos numa área de 5 × 5. |  |  |
| 80 | **Totem da Fonte** 🕓 | Recupera a vida do grupo em volta dele. |  |  |
| 90 | **Elo dos Totens** 🕓 | Todos os totens agem duas vezes mais rápido. |  |  |
| 100 | **Grande Urso** 🕓 | Você vira o urso por 20 segundos. A habilidade máxima do caminho. |  |  |

---

## 10. Mago

Cajado, ou varinha com orbe. O golpe automático alcança 5 quadrados, também **só parado**. É quem mais machuca grupos e quem
menos aguenta.

- **Bate com o ataque mágico:** `2,4 × INT + nível + arma`. O treino de cajado e o de varinha contam como os das outras armas.
- **Armadura de tecido:** 52% da defesa das placas, com mana e resistência mágica. Pede Inteligência.
- A roupa de couro gasto do nível 1 serve em todas as classes; as próprias começam no 10.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Dardo de Fogo** | Um dardo em brasa: **220% → 400%** de dano num alvo a até 6 quadrados. | 11 | 4 s |
| 1 | **Nova Gélida** | O ar congela em volta, numa área de 5 × 5: **120% → 218%** de dano, e todos ficam 40% mais lentos por 4 segundos. O gelo fica no chão por 5 segundos: quem pisar nele toma metade desse dano, uma vez só (quem levou o golpe e continuar em cima também, pouco mais de 1 segundo depois). | 16 | 8 s |
| 10 | **Corrente de Raios** | Um raio de **130% → 236%** de dano, que salta pra mais **2 → 6** inimigos do mesmo bando ou que já estejam na luta (um a mais nos níveis 4, 7, 10 e 13 da habilidade). | 16 | 10 s |
| 20 | **Estaca de Gelo** | Causa **150% → 273%** de dano e congela o alvo por 1,6 segundo. | 14 | 12 s |
| 50 | **Virar Cinzas** | Fogo por dentro: **460% → 836%** de dano num alvo a até 6 quadrados. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 26 | 14 s |
| 60 | **Vendaval** 🕓 | Empurra tudo num leque à frente. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Passo Arcano** | Some e aparece onde você apontar, a até 5 quadrados, por cima de inimigo, mesa e barril (parede e porta fechada, não; a céu aberto, um quadrado de objeto por vez). Com inimigo colado e a mira perto, o salto vai até o fim naquela direção: nunca cai na roda se houver lugar melhor. Solta de prisão. | 12 | 12 s |
| 1 | **Escudo de Mana** | Por 12 segundos, **45% → 65%** do dano sai da mana (1 de mana segura 2 de dano). | 10 | 25 s |
| 30 | **Contramagia** | Corta o golpe que o inimigo está preparando e atordoa por **1 → 2,5 s** (chefe: metade). Não espera nem gasta o intervalo de 1 s; sem nada pra cortar, não gasta nada. | 10 | 20 s |
| 40 | **Fonte de Mana** | Recupera **25% → 45%** da mana em 4 s. | — | 90 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Concentração** | +**20% → 100%** de recuperação de mana durante a luta. Treina acertando habilidades. |
| 15 | **Ponto Fraco** | +**5% → 20%** de dano em alvo lento, preso ou atordoado. Treina batendo neles. |
| 30 | **Tecido Bem Costurado** | **+4% → +16%** de resistência mágica com a túnica no corpo. Treina quando atacam você. |
| 60 | **Memória** 🕓 | Chance de a habilidade não gastar mana. |

### Caminho dos Elementos

Fogo, gelo e raio em área. O maior estrago do jogo, com a menor vida.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Bola de Fogo** | Explode no alvo: **180% → 327%** de dano numa área de 3 × 3. | 16 | 9 s |
| 15 | **Foco Elemental** | Você causa **8% → 16%** a mais de dano por 30 minutos. | 30 | 10 s |
| 20 | **Meteoro** | Uma pedra em chamas cai depois de 1 segundo: **300% → 545%** de dano numa área de 3 × 3. | 26 | 17 s |
| 30 | **Chão de Geada** | Área de 5 × 5 por 6 s: **30% → 55%** por segundo, e quem pisa fica 40% mais lento. | 20 | 16 s |
| 50 | **Tempestade de Raios** | Raios caem em 5 × 5 onde você apontar: **75% → 136%** de dano por segundo, por 6 segundos. | 44 | 28 s |
| 50 | **Brasa Viva** | Por 12 segundos, toda magia sua de fogo deixa o alvo queimando: mais **50% → 100%** do seu ataque em 4 segundos. | 26 | 35 s |
| 70 | **Parede de Fogo** 🕓 | Uma linha de chamas que fere quem atravessa. |  |  |
| 80 | **Armadura de Gelo** 🕓 | Quem bate em você fica lento. |  |  |
| 90 | **Três Elementos** 🕓 | Fogo, gelo e raio em sequência causam mais dano. |  |  |
| 100 | **Chuva de Fogo** 🕓 | Meteoros caem por toda a volta. A habilidade máxima do caminho. |  |  |

### Caminho Arcano

Prende, controla e luta com um familiar do lado.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Orbe Arcano** | Uma esfera lenta que atravessa 6 quadrados: **180% → 327%** de dano em tudo que tocar. | 14 | 10 s |
| 15 | **Familiar Arcano** | Uma luz viva voa com você por 30 minutos e atira no seu alvo a cada 2 segundos: **30% → 55%** de dano. | 35 | 10 s |
| 20 | **Prisão Arcana** | Correntes de luz numa área de 3 × 3: **120% → 218%** de dano, e ninguém sai do lugar por 2,5 segundos. | 18 | 14 s |
| 30 | **Silêncio** | O alvo não usa golpes especiais por **4 → 8 s** (chefe: metade). | 16 | 18 s |
| 50 | **Clareza** | Por 30 minutos, a sua mana volta **30% → 60%** mais rápido, mesmo lutando. | 30 | 10 s |
| 50 | **Eco** | A próxima magia de ataque sai duas vezes: a segunda, um instante depois, com **40% → 75%** da força. Não vale pra magia que fica no chão. | 20 | 30 s |
| 70 | **Porta Arcana** 🕓 | Abre uma passagem entre dois lugares por perto. |  |  |
| 80 | **Dreno Arcano** 🕓 | Tira mana do alvo e devolve pra você. |  |  |
| 90 | **Tempo Parado** 🕓 | Congela todos por perto, menos você. |  |  |
| 100 | **Colapso** 🕓 | Puxa tudo pro mesmo ponto e explode. A habilidade máxima do caminho. |  |  |

---

## 10b. A tríade e as oito classes

O jogo em grupo se apoia em três papéis, e toda masmorra de grupo é pensada pra um de cada. **O jogo fecha em oito classes.**

| Papel | Quem faz |
|---|---|
| **Tanque** | Guerreiro (Fortaleza), Paladino (Guardião) |
| **Dano** | Guerreiro (Lâmina), Paladino (Cruzado), Caçadora, Bárbaro, Mago, **Ladino** ✅ |
| **Suporte** | **Clérigo** ✅ (cura) e **Bardo** ✅ (reforça o ataque do grupo) |

Toda classe continua podendo jogar sozinha.

**Cura em companheiro rende mais** (`CURA_ALIADO` em `data/apoio.ts`): o Clérigo cura o dobro nele, o Refrão do Bardo rende cinco vezes mais no grupo e dá um véu curto. Em si mesmo, no jogo
solo e no duelo, nada muda. **A recarga longa da poção é só da masmorra de grupo** (fora dela, 1,5 s a de vida e 2 s a de mana) (`esperaPocao` em `data/grupo.ts`):
30 segundos a de vida e 12 a de mana. No resto do jogo, masmorra comum inclusive, 1,5 segundo (pedido do dono). Era 1 segundo, e um tanque bebia 96 numa luta e dispensava quem curasse. Medido com robô sozinho em cinco
masmorras e oito classes: com 12 segundos, o tempo, as mortes e as poções gastas ficam iguais aos de antes.

Os dois tanques provocam desde o nível 10, e puxam o bando inteiro no 12 e no 15. Ver MASMORRAS-GRUPO.md.

| | **Clérigo** ✅ | **Bardo** ✅ |
|---|---|---|
| Pra que se chama | Manter o grupo de pé | Fazer o grupo bater mais |
| Dano próprio | Uns 65% de uma classe de dano na Luz, uns 80% no Juízo | Uns 80% na Guerra, uns 95% na Estrada |
| Reforço | Defesa e resistência | O maior do jogo: ataque, crítico e velocidade do grupo |
| Cura | A maior do jogo, num alvo e em área | Uma ou outra, pequena |
| Levantar quem caiu | **Só ele** | Não |
| Armas | Cetro, Estandarte, Sineta e Livro, ou Sineta e Relicário, de longe | Alaúde ou Flauta, de longe; Maracas, de perto |
| Roupa | Tecido, com corte próprio | Couro, com corte próprio |
| Atributos | Inteligência e Vitalidade | Inteligência e Destreza |
| Caminhos | **Luz** (cura) e **Juízo** (dano sagrado) | **Guerra** (canções de ataque) e **Estrada** (dano e truque) |

- **Ladino ✅** (seção 10e): adagas ou garras, colado no inimigo. Cada golpe abre uma brecha, e um golpe final gasta todas. Sangramento, veneno na lâmina e
  bônus por pegar desprevenido. Não repete o caminho da Sombra da Caçadora, que é de armadilha, rede e veneno de longe.
- Cada uma com 38 habilidades no plano e 23 prontas até o nível 40, com gesto, efeito e som próprios, como as outras.
- **Ficam pra depois:** Necromante (o primeiro da fila, pra uma terra de nível alto), Druida e Monge.

---

### A personalidade de cada classe

Toda habilidade nova passa por esta tabela. Se servisse igual em outra classe, está errada: ou muda, ou não entra.

| Classe | Como começa a briga | Como luta | O que nunca faz |
|---|---|---|---|
| **Guerreiro** | Investida: chega batendo | Golpe largo, no meio de vários | Fugir, atirar de longe |
| **Paladino** | Provoca e espera com o escudo | Aguenta, cura a si mesmo, devolve | Atacar pelas costas |
| **Caçadora** | De longe, e o bando vem todo | Recua atirando, prende e arma armadilha | Trocar pancada de perto |
| **Bárbaro** | Salta no meio | Quanto mais apanha, mais bate; gira | Se defender, calcular |
| **Mago** | Prepara de longe e solta tudo | Derruba grupo inteiro, controla o chão | Aguentar encostado |
| **Clérigo** | Atrás dos outros | Cura, protege e queima com luz | Sair na frente |
| **Bardo** | Começa a música antes da luta | Troca de canção na hora certa | Ficar em silêncio |
| **Ladino** | Escolhe um, crava a adaga de longe e espera no canto | Um inimigo por vez, pelas costas, some e volta | Rodopiar, encarar o bando |

### Reforços de grupo (`src/sim/data/apoio.ts`)
Todo caminho de toda classe tem pelo menos um reforço que chega no grupo até o nível 20. Alcance: 10 quadrados. Sozinho, nada muda.

| Classe | O que dá | Habilidades |
|---|---|---|
| Guerreiro | Dano por pouco tempo, defesa na hora ruim | Grito de Guerra, Muralha (30%) |
| Paladino | Defesa, ou luz na arma de todos | Bênção da Guarda, Lâmina Acesa, Voto de Coragem, Bênção da Coragem |
| Caçador | Crítico, ou tira o grupo da vista | Olho de Águia, Sumiço |
| Bárbaro | Velocidade e vida máxima | Ira, Pele de Urso |
| Mago | Mana | Foco Elemental, Familiar Arcano, Clareza |
| Ladino | Dano crítico, ou veneno emprestado | Sangue-Frio, Lâmina Verde |
| **Clérigo** | Véu, vida, dano, limpeza | Véu de Luz, Vela Acesa, Clamor, Zelo, Lavar a Alma |
| **Bardo** | Quase tudo: ataque, crítico, velocidade, defesa, vida | Refrão, Toque de Avançar e os três hinos |

- Do mesmo tipo, vale só o mais forte que veio de fora; a mesma habilidade nunca conta duas vezes. A vida que volta soma. É isso que segura o balanço.
- Alento, Luz Curativa e Anjo da Guarda vão pra quem está pior (você incluído) ou pro amigo escolhido no quadro do grupo. Poço e chuva curam quem do grupo estiver em cima.
- Reviver, de pé, levanta um amigo caído a até 6 quadrados, a cada 2 minutos. Continua sendo só do Clérigo.

### Em quem o monstro bate (`odeia`, `provoca`, `escolhe` em `tiles.ts`)
Cada ponto de dano irrita um ponto; quem está de **tanque** irrita cinco vezes mais, e a cura irrita metade, dividida entre os que estão brigando. O monstro só troca de alvo se o outro passar
20% de quem ele já está batendo, e nunca no meio de um golpe. Provocar põe você na frente na hora. A barra do alvo diz em quem ele está batendo.

### Masmorra de grupo (`src/sim/data/grupo.ts`)
A masmorra de sempre continua feita pra um. Com três ou mais, o líder liga a versão de grupo na janela Social. O chefe fica com metade da vida normal vezes o número de pessoas e bate 2,6 a 2,9 vezes mais forte; o golpe
avisado no chão cresce menos (62% disso), porque pega qualquer um. Rende mais experiência, e o chefe larga em dobro. Medido com robôs em três chefes (Cunha, Quadrado e Dona Cinza, três lutas cada): tanque e cura vencem 9 de 9
com cinco pessoas e 9 de 9 com três, em 4 a 5 minutos; sem cura, 0 de 9; sem tanque, 3 de 9.

## 10c. Clérigo

Cetro, Estandarte, ou sineta numa mão e livro ou relicário na outra. O golpe automático alcança 5 quadrados, também **só parado**. Bate menos que os outros e
aguenta mais que qualquer um que luta de longe.

- **Bate com o ataque mágico**, como o Mago, com arma mais fraca: `14 + 4 × nível` no cetro, contra `16 + 4,5 × nível` no cajado.
- **As curas gastam muita mana de propósito.** É o que ele precisa administrar: numa luta longa contra cinco, a mana chega perto de acabar.
- **Armadura de tecido:** as mesmas peças do Mago, que nele ganham outro corte (hábito, estola, mitra). O item é o mesmo, então serve pros dois.
- **Reviver:** ninguém mais tem. De pé, levanta um amigo do grupo caído por perto. Caído, levanta o próprio Clérigo, no lugar em que caiu e sem perder
  experiência, uma vez a cada 10 minutos. O botão aparece na janela de quando se cai.
- **Curas passam do limite:** com Transbordar, o que sobra da cura vira véu.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Centelha** | Uma faísca de luz: **190% → 345%** de dano num alvo a até 6 quadrados. | 9 | 4 s |
| 1 | **Alento** | Um sopro morno na ferida: recupera **12% → 24%** da vida máxima. | 26 | 8 s |
| 10 | **Água Benta** | Um frasco que se quebra numa área de 3 × 3: **120% → 218%** de dano, e, se pegar alguém, você recupera **4% → 8%** da vida máxima. | 16 | 9 s |
| 20 | **Peso da Culpa** | O alvo sente o que fez: **120% → 218%** de dano, fica 40% mais lento por 5 segundos e causa **15% → 30%** menos dano por 6 segundos. | 13 | 11 s |
| 50 | **Última Palavra** | O que faltava dizer, a até 5 quadrados: **420% → 764%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 24 | 14 s |
| 60 | **Vento Santo** 🕓 | Empurra tudo num leque à frente. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Véu de Luz** | Um véu segura o próximo dano, até **10% → 18%** da sua vida máxima, por 10 segundos. | 26 | 20 s |
| 1 | **Afastar** | A luz abre espaço: **70% → 127%** de dano em volta, e todos são empurrados 2 quadrados e ficam lentos por 2 segundos. Chefe não sai do lugar. | 12 | 12 s |
| 10 | **Reviver** | Só o Clérigo faz isto. Levanta um amigo do grupo caído por perto, com **30% → 55%** da vida e a experiência de volta. Se quem caiu foi ele, levanta a si mesmo, a cada 10 minutos. | — | 2 min |
| 40 | **Lavar a Alma** | Tira na hora lentidão, prisão, cegueira, veneno e o que mais puseram em você, e nada disso pega de novo por **3 → 6 s**. | 20 | 25 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Devoção** | Suas curas recuperam **5% → 25%** a mais. Treina curando no meio da luta. |
| 15 | **Transbordar** | Cura que passa da vida cheia não se perde: **25% → 70%** do que sobra vira um véu, até 10% da vida máxima. Treina curando no meio da luta. |
| 30 | **Vestes Bentas** | +**3% → 15%** na defesa das peças de roupa. Treina quando atacam você com a túnica no corpo. |
| 60 | **Jejum** 🕓 | As habilidades gastam menos mana. |

### Caminho da Luz

A cura. É o caminho que segura um grupo de pé e, sozinho, o que mais aguenta apanhar.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Poço de Luz** | O chão de 3 × 3 debaixo de você se acende por 6 segundos: quem está dentro recupera **2,5% → 5%** da vida por segundo, e o inimigo que pisar leva **35% → 64%** de dano por segundo. | 34 | 14 s |
| 15 | **Vela Acesa** | Uma vela que não apaga: recupera **0,7% → 1,4%** da vida máxima a cada 3 segundos, por 30 minutos, mesmo lutando. | 30 | 10 s |
| 20 | **Clamor** | Pede ajuda em voz alta, e ela vem: recupera **24% → 42%** da vida máxima ao longo de 8 segundos. | 44 | 24 s |
| 30 | **Anjo da Guarda** | Alguém olha por você durante 20 segundos: se a vida cair abaixo de 30%, recupera **25% → 45%** dela na hora. Vale uma vez. | 36 | 45 s |
| 50 | **Chuva Mansa** | Chove manso em 5 × 5 em volta de você por 8 segundos: quem estiver debaixo recupera **2% → 4%** da vida por segundo. | 46 | 26 s |
| 50 | **Mão Estendida** | Alguém puxa você pra longe do perigo: aparece onde apontou, a até 6 quadrados, e recupera **8% → 16%** da vida. | 24 | 20 s |
| 70 | **Partilha** 🕓 | Metade do dano de um aliado passa pra você. |  |  |
| 80 | **Cântico** 🕓 | Cada cura seguida é mais forte que a anterior. |  |  |
| 90 | **Mãos Limpas** 🕓 | Tira todos os males do grupo de uma vez. |  |  |
| 100 | **Milagre** 🕓 | Levanta todos os que caíram por perto. A habilidade máxima do caminho. |  |  |

### Caminho do Juízo

O dano sagrado, pra quem joga sozinho ou quer ajudar batendo.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Raio de Sol** | Um feixe de sol atravessa 6 quadrados em linha reta: **170% → 309%** de dano em todos no caminho. | 14 | 7 s |
| 15 | **Zelo** | Você causa **8% → 16%** a mais de dano por 30 minutos. | 30 | 10 s |
| 20 | **Colunas do Juízo** | O chão avisa e, um instante depois, a luz desce em colunas: **250% → 455%** de dano numa área de 3 × 3. | 24 | 13 s |
| 30 | **Expiação** | Por 10 segundos, **8% → 16%** do dano que você causa volta como vida. | 20 | 26 s |
| 50 | **Sol a Pino** | O próximo Raio de Sol sai pra todos os lados, em tudo a até 4 quadrados, com **20% → 50%** a mais de dano. | 20 | 30 s |
| 50 | **Confissão** | **220% → 400%** de dano, e mais quanto mais ele já machucou você nesta luta: até **80% → 150%** a mais. | 20 | 14 s |
| 70 | **Cruz de Fogo** 🕓 | Uma cruz de luz no chão que queima quem a atravessa. |  |  |
| 80 | **Marca do Juízo** 🕓 | Marca o alvo; parte do dano nele cura você. |  |  |
| 90 | **Sino do Fim** 🕓 | Um sino que atordoa todos os inimigos por perto. |  |  |
| 100 | **Juízo Final** 🕓 | Colunas de luz caem por toda a volta. A habilidade máxima do caminho. |  |  |

---

## 10d. Bardo

Alaúde, ou flauta. O golpe automático alcança 5 quadrados, também **só parado**. Todo golpe dele é uma batida de corda ou um sopro.

- **Uma canção de cada vez, e ela não acaba.** Usar a canção liga; usar de novo desliga. O ícone dela mostra ♪ no lugar do tempo.
- **A que sai ainda ecoa por 5 segundos.** Quem troca na hora certa soma as duas. Trocar quase não quebra o ritmo: prende por 0,4 s, não por 1 s, e
  todas as canções esperam 6 s até a próxima troca.
- **Em luta, a canção gasta 1% da mana por segundo.** Fora de luta não gasta nada. Sem mana, ela para.
- A canção vale pro grupo inteiro, a até 10 quadrados, enquanto toca.
- **Bate com o ataque mágico:** `15 + 4,25 × nível` no alaúde, `13 + 3,9 × nível` na flauta: entre o Clérigo e o Mago.
- **Armadura de couro:** as mesmas peças da Caçadora, que nele ganham outro corte (gibão, manga bufante, meia-capa, chapéu de pluma).

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Nota Cortante** | Uma nota aguda que corta: **200% → 364%** de dano num alvo a até 6 quadrados. | 9 | 4 s |
| 1 | **Marcha** | Canção. Enquanto toca, você causa **6% → 12%** a mais de dano. Em luta, gasta um pouco de mana por segundo. | 12 | 6 s |
| 10 | **Acorde Aberto** | Todas as cordas de uma vez: **170% → 309%** de dano num leque de 3 quadrados à frente. | 14 | 8 s |
| 20 | **Desafino** | A nota errada, de propósito e bem no ouvido: **120% → 218%** de dano, e o alvo fica atordoado por 1,5 segundo. | 14 | 14 s |
| 50 | **Última Nota** | A nota que encerra a canção, a até 5 quadrados: **420% → 764%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 22 | 14 s |
| 60 | **Vaia** 🕓 | Empurra tudo num leque à frente. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Refrão** | Um verso que todo mundo conhece: recupera **11% → 19%** da vida máxima ao longo de 8 segundos. | 22 | 24 s |
| 1 | **Passo de Dança** | Gira e sai até 3 quadrados pra trás. Quem estava colado tropeça e fica lento por 2 segundos. | 10 | 12 s |
| 30 | **Bis!** | O povo pede de novo: tira **30% → 60%** do que falta na recarga de todas as outras habilidades. | 16 | 60 s |
| 40 | **Pausa** | Silêncio de um compasso: por **1,5 → 3 s**, nenhum golpe acerta você. Atacar com uma habilidade quebra a pausa. | 18 | 45 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Ouvido Bom** | Suas canções ficam **8% → 40%** mais fortes. Treina lutando com uma canção no ar. |
| 15 | **Contratempo** | O golpe automático logo depois de uma habilidade bate **25% → 80%** mais forte. Treina acertando na hora certa. |
| 30 | **Casaco de Estrada** | +**3% → 15%** de esquiva com o gibão de couro no corpo. Treina quando atacam você. |
| 60 | **Fama** 🕓 | Quem já ouviu falar de você cobra menos e paga mais. |

### Caminho da Guerra

Os hinos que fazem o grupo bater mais. Sozinho, bate um pouco menos que o outro caminho.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Rufo** | Bate no corpo do instrumento como num tambor: **135% → 245%** de dano em volta, e quem ouviu causa **10% → 20%** menos dano por 5 segundos. | 14 | 9 s |
| 15 | **Hino da Lâmina** | Canção. Enquanto toca, você tem **6% → 12%** a mais de chance de crítico, e o crítico bate 20% mais forte. | 20 | 6 s |
| 20 | **Toque de Avançar** | O toque que manda ir pra cima: **16% → 30%** a mais de dano por 8 segundos, somado à canção. | 26 | 40 s |
| 30 | **Hino da Tempestade** | Canção. Enquanto toca, seus golpes saem **9% → 18%** mais rápido e as recargas andam {v} mais rápido. | 26 | 6 s |
| 50 | **Hino da Muralha** | Enquanto você toca, recebe **8% → 16%** menos dano. É a canção pra hora de aguentar. | 20 | 6 s |
| 50 | **Compasso** | Marca o tempo por 20 segundos: cada quarto golpe seu é crítico certo, com **10% → 30%** a mais de dano crítico. | 24 | 40 s |
| 70 | **Viva!** 🕓 | Cada inimigo que cai alonga os reforços do grupo. |  |  |
| 80 | **Voz de Estandarte** 🕓 | Suas canções alcançam muito mais longe. |  |  |
| 90 | **Coro** 🕓 | Por alguns segundos, todas as suas canções tocam juntas. |  |  |
| 100 | **Epopeia** 🕓 | O grupo inteiro luta como nas histórias. A habilidade máxima do caminho. |  |  |

### Caminho da Estrada

Rima, truque e dedo rápido, pra quem viaja sozinho.

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Sátira** | Uma rima maldosa que gruda na cabeça: **90% → 164%** de dano na hora e mais **160% → 291%** ao longo de 6 segundos. | 13 | 9 s |
| 15 | **Cantiga do Eco** | Canção. Enquanto toca, cada golpe seu tem **16% → 30%** de chance de ecoar e acertar de novo com 60% da força. | 20 | 6 s |
| 20 | **Solo** | Dedos que ninguém acompanha: 4 notas seguidas, cada uma com **80% → 145%** de dano. | 22 | 13 s |
| 30 | **Ciranda** | Ninguém resiste: **140% → 255%** de dano numa área de 3 × 3, e quem estiver nela dança no mesmo lugar por 2,5 segundos. | 22 | 16 s |
| 50 | **Corda Solta** | A próxima habilidade não entra em recarga e custa **30% → 80%** menos mana. | 0 | 45 s |
| 50 | **História de Pescador** | Deixa no lugar um você que não existe: os inimigos a até 8 quadrados batem nele por **3,5 segundos → 6 segundos**. Chefe acredita só metade do tempo. | 22 | 40 s |
| 70 | **Canção de Ninar** 🕓 | Faz dormir quem ainda não apanhou. |  |  |
| 80 | **Imitação** 🕓 | Devolve o último golpe forte que o inimigo usou. |  |  |
| 90 | **Verso de Praga** 🕓 | A Sátira passa de um inimigo pro outro. |  |  |
| 100 | **Obra da Vida** 🕓 | Um solo que ninguém esquece, porque quase ninguém sobra. A habilidade máxima do caminho. |  |  |

---

## 10e. Ladino

Duas adagas, ou garras de punho. O golpe mais rápido do jogo e o mais fraco sozinho: o dano dele está em juntar e gastar.

- **Brechas.** Cada golpe que acerta abre uma brecha no alvo, até 5. Aparecem em losangos embaixo da vida do monstro. Ficam no monstro, não no
  Ladino: trocar de alvo não leva junto. Doze segundos sem apanhar, e elas fecham.
- **Golpe final.** Arremate, Rasgo e Leque de Facas gastam todas as brechas de uma vez, e o dano escrito é **por brecha**. Sem nenhuma aberta, não saem.
- **Desprevenido.** Conta quem está de costas, atordoado, ainda se virando depois do Passo nas Costas, ou nem viu você. Todo golpe nele bate 15% mais
  forte, antes de qualquer passiva. O risco roxo no monstro avisa que pegou.
- **Bate com a Destreza:** `1,7 × DES + 0,8 × FOR + 1,5 × nível`, como a Caçadora. Adagas `11 + 3,2 × nível`, garras `13 + 3,6 × nível`.
- **Armadura de couro:** as mesmas peças da Caçadora e do Bardo, que nele viram capuz, rosto coberto, jaqueta fechada de lado e faixa na cintura.
- **Caça um de cada vez.** Escolhe um no meio do bando, crava uma adaga de longe e espera no canto. O alvo vem sozinho, com 2 brechas já abertas
  (`isca` em `tiles.ts`: não acorda o grupo nem dispara alarme, e o Ladino não corre atrás). Vale pra bando de mapa e de masmorra. Quem chegar perto demais do bando acorda todo mundo do mesmo jeito.
- **Não rodopia.** Giro é de Guerreiro e de Bárbaro. Ladino corta curto, some e arremessa: a área dele é o Leque de Facas.
- **Não repete a Sombra da Caçadora:** lá é armadilha, rede e veneno de longe. Aqui o veneno está na lâmina e o truque é estar colado.

### Básicas

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Talho Duplo** | Uma lâmina e logo a outra: 2 golpes, cada um com **125% → 227%** de dano. Abre 2 brechas. | 11 | 4 s |
| 1 | **Arremate** | Golpe final. Entra por todas as brechas de uma vez: **110% → 200%** de dano por brecha aberta no alvo, até 5. | 13 | 5 s |
| 6 | **Sangue por Sangue** | As duas lâminas cruzam a frente inteira: **135% → 245%** de dano nos 3 quadrados à frente. **25% → 45%** do dano volta em vida, e mais 5% por brecha aberta em quem apanhou. Não gasta as brechas. | 16 | 9 s |
| 10 | **Adaga Arremessada** | A adaga voa reta, de ponta, e crava, a até **8 quadrados**: **130% → 236%** de dano e 2 brechas. Fora de luta é **isca**: só o alvo vem, o bando dele não percebe, e você espera ele chegar. | 12 | 6 s |
| 20 | **Areia nos Olhos** | Ninguém disse que era pra ser justo: **90% → 164%** de dano, e o alvo fica atordoado por 1,8 segundo. Atordoado, está desprevenido. | 14 | 14 s |
| 50 | **Misericórdia** | Uma lâmina fina, entre duas costelas: **420% → 764%** de dano. Só pega em alvo com menos de 25% da vida, e, se ele cair, metade da recarga volta. | 20 | 14 s |
| 60 | **Rasteira** 🕓 | Derruba todos num arco à frente. |  |  |

### Gerais

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 1 | **Passo nas Costas** | Some da frente e aparece atrás do alvo, a até 5 quadrados. Ele leva 1,4 segundo pra se virar (chefe, a metade). | 10 | 12 s |
| 1 | **Corpo Mole** | Por 4 segundos, **30% → 50%** dos golpes passam no vazio. | 12 | 24 s |
| 10 | **Cortina de Fumaça** *(escapar)* | Some por 6 segundos: todos largam você. Se atacar, o primeiro golpe sai **40% → 80%** mais forte, com o alvo desprevenido, e a fumaça acaba. | 18 | 40 s |
| 30 | **Gancho** | Joga o gancho e puxa o alvo até você: **80% → 145%** de dano e 2 brechas. Chefe não vem: quem vai é você. | 14 | 16 s |
| 40 | **Por um Triz** | Nos próximos 8 segundos, o primeiro golpe que ia acertar passa de raspão: não causa dano, você recupera **10% → 20%** da vida, e quem bateu fica com 5 brechas. | 16 | 45 s |

### Passivas

| Nv | Passiva | Efeito (1 → 100) |
|---|---|---|
| 10 | **Pelas Costas** | Em inimigo desprevenido, **8% → 35%** a mais de dano. Treina acertando pelas costas, em quem está atordoado ou em quem ainda não viu você. |
| 15 | **Mão Ligeira** | O golpe automático tem **12% → 45%** de chance de abrir duas brechas. Treina com golpe final em alvo de 5 brechas. |
| 30 | **Couro Silencioso** | +**3% → 15%** de esquiva com couro no corpo. Treina quando atacam você. |
| 60 | **Dedos Leves** 🕓 | Os inimigos deixam mais ouro. |

### Caminho @veneno@

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Rasgo** | Golpe final. Por brecha: **35% → 64%** de dano na hora e **100% → 182%** de sangramento ao longo de 6 segundos. | 15 | 7 s |
| 20 | **Lâmina Verde** | Por 30 minutos, cada golpe seu envenena: **1,8% → 3,6%** do ataque por segundo, durante 5 segundos. Soma até 5 vezes no mesmo alvo. | 30 | 10 s |
| 15 | **Frasco Verde** | O frasco quebra, e o que tinha dentro sobe: uma nuvem de 3 × 3 causa **42% → 76%** de dano por segundo, por 5 segundos, e deixa lento quem está nela. | 24 | 12 s |
| 30 | **Colheita Amarga** | Causa **100% → 182%** de dano, e todo sangramento e veneno que ainda ia doer no alvo dói agora, **25% → 50%** mais forte. | 22 | 14 s |
| 50 | **Maré Verde** | Por 25 segundos, quem cai envenenado passa o veneno pra todos a até 2 quadrados, com **60% → 100%** da força. | 22 | 45 s |
| 50 | **Dose Certa** | O próximo golpe final não gasta as brechas e sai com **5% → 20%** a mais de dano. | 16 | 30 s |
| 70 | **Sono de Botica** 🕓 | Um pó que adormece quem ainda não apanhou. |  |  |
| 80 | **Ferida Aberta** 🕓 | O sangramento não para enquanto você bater. |  |  |
| 90 | **Antídoto** 🕓 | Quem envenena sabe curar: tira o veneno de você e devolve vida. |  |  |
| 100 | **Peste** 🕓 | Todas as feridas de todos os inimigos abrem ao mesmo tempo. A habilidade máxima do caminho. |  |  |

### Caminho @emboscada@

| Nv | Habilidade | Efeito | Mana | Recarga |
|---|---|---|---|---|
| 5 | **Punhalada** | Um golpe só, no lugar certo: **220% → 400%** de dano. Em alvo desprevenido, 60% mais forte e abre 2 brechas a mais. | 15 | 6 s |
| 20 | **Sangue-Frio** | Por 30 minutos, **7% → 14%** a mais de chance de crítico, e cada crítico abre uma brecha a mais. | 30 | 10 s |
| 15 | **Leque de Facas** | Golpe final. Uma faca pra cada brecha, todas de uma vez, num leque de 3 quadrados à frente: **54% → 98%** de dano por brecha do alvo em todos no caminho. | 26 | 10 s |
| 30 | **Hora Certa** | Por 7 segundos, todo inimigo conta como desprevenido, e você causa **10% → 22%** a mais de dano. | 18 | 30 s |
| 50 | **Sombra Dupla** | Por 8 segundos, a sua sombra repete cada golpe um instante depois, com **25% → 45%** da força. | 26 | 45 s |
| 50 | **Ponto Vital** | Por 12 segundos, golpe final em quem está desprevenido é crítico certo, com **20% → 50%** a mais de dano crítico. | 20 | 35 s |
| 70 | **Troca de Lugar** 🕓 | Você e o alvo trocam de lugar. |  |  |
| 80 | **Embalo** 🕓 | Cada inimigo que cai devolve o Passo nas Costas. |  |  |
| 90 | **Calada da Noite** 🕓 | Todos os inimigos por perto ficam desprevenidos. |  |  |
| 100 | **Mil Facas** 🕓 | Você está em todo lugar ao mesmo tempo. A habilidade máxima do caminho. |  |  |

### O robô, nível a nível

Segundos até vencer, e a vida que sobra. Guerreiro da Lâmina do lado, pra comparar.

| | 1 javali | 1 urso | 3 javalis |
|---|---|---|---|
| Nível 10, Veneno | 7,9 s, 90% | 18,5 s, 48% | 32,1 s, 22% |
| Nível 10, Emboscada | 7,8 s, 91% | 17,6 s, 56% | 33,7 s, 14% |
| Nível 10, Guerreiro | 7,5 s, 92% | 20,3 s, 51% | 38,1 s, 15% |
| Nível 20, Veneno | 8,3 s, 91% | 17,9 s, 62% | 29,9 s, 47% |
| Nível 20, Emboscada | 8,2 s, 94% | 17,2 s, 71% | 35,1 s, 28% |
| Nível 20, Guerreiro | 6,7 s, 93% | 16,5 s, 69% | 32,4 s, 44% |
| Nível 40, Veneno | 10,4 s, 90% | 21,4 s, 72% | 31,8 s, 60% |
| Nível 40, Emboscada | 7,8 s, 93% | 18,7 s, 74% | 27,1 s, 69% |
| Nível 40, Guerreiro | 8,4 s, 93% | 19,6 s, 68% | 32,8 s, 60% |

---

## 11. Os números do jogo

A simulação mostrou três problemas nos números antigos, que estas fórmulas corrigem:

1. **Monstro comum morria em 1 a 2 segundos.** Agora tem umas 3 vezes mais vida.
2. **O acerto ficava sempre no máximo (98%).** A segunda arma não teria razão de existir.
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
| Resistência mágica | corta esta % do dano de fogo, gelo, veneno, ácido, chão perigoso e de quem atira magia; flecha, pedra e bala não contam. Limite de 60% |
| Mana do Guerreiro | `40 + 5 L + 8 INT`, e metade da recuperação normal durante a luta |
| Vida do chefe | a mesma fórmula, com 25 no lugar da espécie (um javali usa 1,25) |

Poções de mana maiores entram junto com as faixas de equipamento. A conta usou uma poção que devolve
20% da mana a cada 12 segundos, quando ela está acabando.

### Limpar bando desde cedo

Cada classe tem um **ataque em área no 4** e um **enfraquecimento em área no 12** (`DE_AREA`, em `skills.ts`; o que cada um tira está em `PRAGA`, `tiles.ts`). São duas coisas separadas de propósito: o ataque serve
pra caçar vários de uma vez, e contra um alvo só os golpes principais batem mais; o enfraquecimento não fere. O Mago já nasce com o ataque (Nova Gélida) e o Bárbaro tem o Grito Feroz no 10.

| Classe | Ataque, nível 4 | Enfraquece, nível 12 (até 3 quadrados) |
|---|---|---|
| Guerreiro | **Meia-Lua**: 125% em leque de 3 | **Abrir a Guarda**: recebem 8% → 16% mais dano, 8 s |
| Paladino | **Queda de Luz**: 130% em 5 × 5 | **Peso da Lei**: causam 10% → 20% menos, 8 s |
| Bárbaro | **Pisão**: 125% em 5 × 5 | Grito Feroz (nível 10) |
| Ladino | **Dança das Lâminas**: 145% em 5 × 5, +25% por brecha que o alvo já tinha (gasta todas; 2,25 vezes com 5), e abre 1 nova em cada | **Pó de Vidro**: 3 brechas e lentidão de 2 → 4 s |
| Caçador | **Tiro em Leque**: 175% em leque de 3 | **Rede de Cipó**: presos por 1,5 → 3 s |
| Mago | Nova Gélida (nível 1) | **Peso do Ar**: por 3,5 → 7 s, quem estiver ou chegar a até 3 quadrados do Mago anda e bate 40% mais devagar |
| Clérigo | **Badalada**: 135% em 5 × 5 | **Quietude**: sem golpe especial por 3 → 6 s |
| Bardo | **Todo Mundo Junto**: 140% em 5 × 5 | **Olho Pesado**: dormem por 1,5 → 2,8 s |

Chefe sofre a metade do tempo de prisão, silêncio e sono. Sete lobos do mesmo nível, robô sozinho no 14: Mago 25 s, Guerreiro e Bárbaro 30, Clérigo 32, Ladino, Paladino e Bardo 34, Caçador 44 (antes, até 51).

### Vida de chefe

### Balcão: a janela de todo comerciante
Pedido do dono, 31/12/2026: "todos os comerciantes precisam ter opções de vender", e janela melhor pra vender, aprimorar e gravar runa. Peça vendida vale metade do que valia desde 01/01/2027 (`precoVenda`: comum 9% do preço, encantada 19%, rara 55%, heroica 112%, lendária 225%): do nível 20 em diante a venda rendia mais que a moeda. Poção, material e joia não mudaram. A tela é `src/ui/Balcao.tsx`, igual pra todos: em cima o retrato, a fala e o ouro da pessoa; do lado, o que aquele morador faz, com ícone; no meio, a tela de cada coisa. Leilão e armazém têm janela própria.

- **Todo mundo que vende, reforça, grava ou fabrica também compra** (`buys`, posto no fim de `people.ts`).
- **Vender:** marca na mochila (uma a uma, "Peças comuns", "Até encantadas"), vê a conta e vende tudo de uma vez (`vendeLote`). Peça rara, reforçada, com runa ou feita à mão pede confirmação, e não entra nos botões de marcar.
- **Botão direito num item da mochila só marca:** nada se vende sem apertar Vender.
- **Pegar de volta:** as últimas 210 coisas vendidas (`RECOMPRA`, uma mochila cheia), pelo mesmo preço que recebeu, em qualquer comerciante e mesmo depois de sair do jogo.
- **Comparar** (`Comparada`, em `Windows.tsx`): duas fichas lado a lado; em cada uma, logo depois do nome e antes dos números, o que a peça exige, só em texto ("Nível: 20 DES: 25"), com o número em vermelho se falta; a do item e a do que está no corpo (moldura dourada, "Equipado"), com as linhas na mesma altura. Na ficha do item, cada número já vem com a seta do lado: ▲ verde quanto melhora, ▼ vermelho quanto piora (pedido do dono, 01/01/2027). Encaixes com as runas, poder de lendária e maestria aparecem **nas duas** fichas.
- **Comprar:** prateleiras por tipo, comparação com o que está no corpo e quantidade.
- **Reforçar** já abre com a arma na bigorna. **Runas:** o item no meio, os encaixes como soquetes, as runas que servem nele (e as que faltam, com onde conseguir) e a chance de cada nível.

**Morreu no chefe (ou no bicho comum)?** Ele guarda a vida em que está, junto com o dano que cada um já deu, que vale pro saque: **25 minutos** no chefe de masmorra do mapa (`LEMBRA_CHEFE`, em `src/sim/tiles.ts`: dá pra voltar da cidade e descer os três andares), 5 minutos nos outros (`LEMBRA`). Um recado na conversa diz por quanto tempo. Nesse prazo, voltar e recuar vivo não faz ele esquecer: ele só se cura até a vida que tinha quando derrubou o último. Passou disso, se cura aos poucos. Recomeça na hora se quem lutava fugiu vivo sem ninguém ter caído, se um bicho de campo foi levado a mais de 12 quadrados de casa, e na cópia de um grupo só (masmorra de portal).

**As três forças** (dono, 02/01/2027; `npm run solo`). A chave é o **ataque**:
- **Mapa aberto:** o mais leve. Dentro de masmorra do mapa, o inimigo comum tem 12% a mais de vida, 20% a mais de ataque e dá 15% a mais de XP (`DE_DENTRO`, em `calibre.ts`).
- **Chefe do mapa** (o de masmorra comum e o de campo aberto): difícil, mas qualquer classe vence sozinha com peça média do nível. Medido com robôs das 16 subclasses contra 57 chefes: jogando com atenção, 8 em 10 lutas; sem sair do vermelho, 4 em 10; com peça boa, 96 em 100. A luta dura de 1 minuto e pouco no 8 a uns 4 no 50.
- **Chefe de dupla** (`DUPLA`: Vigário Honório, Tomás de Altamonte e Dona Cinza): bate de 2 a 2,5 vezes mais que a régua. Sozinho com peça média não dá; um de dano e um Clérigo, ou um Paladino, bastam. Larga heroico e lendário com mais frequência (`DUPLA_LARGA`), e a barra dele diz "pra duas pessoas".
- **Masmorra de grupo** (portal): a mais forte. Só com tanque, cura e dano.

Cada chefe tem dois números em `CALIBRE`: quanto o ataque e a vida dele fogem da régua do nível. Saem da medida (`LIMITE=1 npm run solo` diz quantas vezes o ataque ainda poderia subir até a classe perder metade das lutas). Mexeu em classe, peça ou mecânica de chefe, mede de novo.
No chefe do mapa o golpe comum pesa mais que o vermelho (`VERMELHO_SO`), o escudo que se quebra a tempo tira até 65% e não 95% da vida, e os saltos, corridas e varridas em sequência batem perto de dois terços do que batiam.

**Armadura e resistência mágica** (dono, 02/01/2027; `divide`, em `monsters.ts`). Arma bate na armadura, magia (Mago, Clérigo e Bardo com arma mágica) bate na resistência. Corpo duro (ogro, golem, cavaleiro, casco) tem quase o dobro de armadura; quem vive de magia (xamã, curandeira, sineiro) tem mais que o dobro de resistência; bicho e gente comum ficam no meio. Nos chefes a diferença é menor, pra nenhuma classe ficar de fora.

**Modo admin** (`src/sim/ajustes.ts`, janela em `src/ui/Admin.tsx`). A conta do dono vê e muda os números de inimigo, habilidade, item, classe, XP de cada nível e do jogo inteiro. Abre pelo botão na tela ou pelo endereço com `#admin`; quem não é dono não vê nada, e o servidor recusa. Cada mudança é uma chave com um valor, por cima das tabelas: vale na hora, fica no banco do servidor, chega a todos, e volta ao original uma a uma. Inimigo que está brigando só muda depois da luta.

**Chefe de masmorra de grupo** (`deGrupo`, em teste desde 01/01/2027 com o Capitão Afogado): não cai pra uma pessoa só. Vale com ele, em qualquer lugar, o que vale na masmorra de portal: a pancada comum é de tanque (`esmaga`: quem não tem armadura de tanque leva até 6 vezes),
a cada 10 segundos um golpe pega todo mundo (10% da vida), ficar no vermelho tira um quarto da vida, a poção leva 30 segundos, e depois de 11 minutos ele perde a paciência. A pancada comum dele é 5,6 vezes a da régua (`maoDeChefe`). Robôs no nível 50: tanque, cura e dois de dano com peça boa vencem em quase 5 minutos sem ninguém cair (a melhor possível: 2); com peça média, caem;
sem cura ou sem tanque caem todos; tanque sozinho cai em cerca de 1, até com a melhor peça do jogo. **Tanque aguenta, mas não é imortal:** quem segura ele de pé é quem cura.
**Poção contra chefe comum:** 12 segundos entre uma e outra de vida, 6 entre as de mana (`POCAO_CHEFE_S`, em teste).
**Modo admin completo** (dono, 01/01/2027: "completo, podendo alterar até mesmo quests" e "de uma forma intuitiva e fácil"). Além dos números, muda missão (alvo, quantos, nível, prêmio, textos, ligar e desligar), cria missão nova, muda a fala e a loja de cada morador, os lugares de caça (quem mora, nível, tempo de volta) e nome e descrição de inimigo, habilidade e item. Só as tabelas mudam: nada se grava no código, e `tudo` volta ao original, conferido tabela por tabela em `npm run itens`.
- Chaves: `q/` missão, `n/` missão criada (ficha inteira em JSON, vira `adm-<chave>`), `p/` morador, `z/` lugar de caça, `v/` nome de versão, `t|h|i/<id>/name|desc`. Toda chave passa por `vale()`, que recusa o que não serve; mudança que deixe missão sem lugar onde cumprir é recusada com o nome dela.
- Janela: menu do lado, uma busca que acha qualquer coisa do jogo, Desfazer, e cada mudança grava ao sair do campo. Abre já no inimigo escolhido. Missão nova só pede quem dá e quem se derrota: nível, XP e ouro vêm do que as missões daquele nível costumam pagar.

**Chefe é o desafio do jogo** (pedido do dono, 01/01/2027: o Capitão Afogado, nível 58, caía em minuto e meio sem poção). Medido com um robô de equipamento médio que sai do vermelho, mas não recua do golpe comum:
o do nível 19 leva uns 2 minutos e 6 poções; o do 38, de 3 a 4 e meio; o Capitão, de 4 a 5, com umas 15 poções, e quem só fica parado batendo cai. Os `DUROS` (Honório, Brites, Olegário, Leocádia, Tomás, Esteio, Dona Cinza, A Sede, Khaled
e os de desafio) têm mais vida ainda. A régua é `vidaDeChefe` e `maoDeChefe` (`monsters.ts`), e a folga entre um golpe marcado e o outro, em que ele bate, é `FOLGA` (`bicho.ts`). Os de masmorra de grupo (`pulso`) têm a medida própria da tríade.

### O que cai

- **Equipamento:** um a cada quatro monstros comuns do seu nível (era um a cada doze). Por monstro morto, o comum cai 3,4 vezes mais que antes, o encantado 2,8, o raro 1,6, o heroico 15% menos, o lendário igual. Chefe sorteia três peças (`FARTURA` e `rollGrade`, `loot.ts`).
- **Conjunto pelo nível do inimigo**, não pelo mapa (`POR_NIVEL`, `conjuntos.ts`): 40% do equipamento de um monstro é do conjunto do nível dele, e na masmorra 55% é do dela. Viajante até o 6, equipamento liso de nível 10 do 7 ao 10,
  Lenhador 11 a 13, Batedor 14 a 16, Milícia 17 a 19, Caminhante 20 a 22, Carcereiro 23 a 25, Forasteiro 26 a 29, Vigia 30 a 33, Caçada 34 a 36, Desertor 37 a 41, Saqueador 42 a 46, Alcateia do 47 em diante. O mapa diz em cada ponto de caça.
- **A peça atrasada vem primeiro:** 30% das vezes o sorteio vai pra um espaço vazio, ou com coisa de uns cinco níveis abaixo, de quem matou (`atrasadas`, `loot.ts`), e só com o que já dá pra vestir. No 20 com roupa de 10, uns 90 monstros trocam tudo.
- **Vender:** equipamento comum vale 18% do preço, encantado 38%, raro 110%, heroico 225% e lendário 450%. É a metade do que já foi: o ouro tem que vir da caça, não da loja.
- **Ouro que cai** (`ouroDe`, em `src/sim/loot.ts`): `3 + 2,6 × nível × (1 + nível ÷ 20)` no meio da faixa. Cresce mais que o nível, igual ao preço das peças. Em todo nível, moeda e venda ficam parecidas (`npm run itens` mede).
- **Comprar** (`FIXO` e `LOJA`, em `src/sim/acoes.ts`; dono, 01/01/2027): poção de vida ou de mana 8, 25, 50, 85 e 120, de metade a pouco menos do ouro de um inimigo do nível dela; Pedra de Refino 40, 90 e 140; Essência Rúnica 40, 100 e 150; equipamento liso uns vinte inimigos. Comprar sai sempre mais caro que vender (`npm run itens`).
- **Poções de loja:** Pequena (1), Média (10), Reforçada (18), Grande (28) e Forte (42).
- **Da sua classe:** sozinho, umas 6 em cada 10 peças (7 em 10 com roupa atrasada). Em grupo, cada monstro sorteia um dos que estão por perto, e a peça sai pensada pra ele umas 5 em 10 vezes: não importa quem deu o último golpe. O resto vem variado, pra trocar e vender (`DA_CLASSE`, `loot.ts`). **Em grupo**, com alguém por perto, a chance de cair item sobe 5% (`SORTE_GRUPO`).

### Tempo até o 100

**A XP de cada monstro** depende do tipo e do nível dele, e cai pra quem está mais de 3 níveis acima (tabela em "Bicho fraco rende pouco"). A curva faz o resto.

Monstros do seu nível pra sair do nível `n`: `8 + 0,35 n² + 6 × 1,09^n`, e **do nível 5 em diante mais 10% por nível** (o dobro no 15, 3,5 vezes no 30, 5,4 no 49). Por cima disso vem a **folga do começo**: até o 6 pede só 42%, a folga vai acabando até o 40, e dali em diante aperta mais 1,5% por nível. Vem ainda o **alívio** (`alivio`): do 8 ao 20 pede só a metade disso, volta aos poucos até o 40, e do 40 em diante nada muda. Missão, chefe e raro acompanham o alívio, pra continuarem valendo a mesma parte do nível. Quem estava no meio do nível fica com a mesma parte da barra (`CURVA` em `progression.ts`). Contando 200 por hora:

| Até o nível | Horas somadas |
|---|---|
| 10 | 0,4 |
| 20 | 3,4 |
| 30 | 22 |
| 40 | 110 |
| 50 | 376 |

### Como os monstros se juntam

- **O bando luta junto**, mas só quem nasceu junto. Lobo não chama o bando do lado.
- **Percebem você** a 3 quadrados até o nível 7, a 4 até o 13 e a 5 depois. Chefe percebe a 6.
- **Monstro 10 níveis abaixo ou mais** não ataca sozinho.
- **Voltam** pro mesmo lugar em 25 a 45 segundos, sempre o bando inteiro (veja os spots, logo abaixo). Varro, em 15 minutos.
- **No online**, masmorra com entrada no mapa é a mesma pra todos, e os bandos voltam com gente lá dentro, longe da vista (ONLINE.md). As duas linhas abaixo valem pro jogo de um só e pras masmorras especiais, que serão por portal e só do seu grupo.
- **Em gruta e masmorra, o que você limpou continua limpo.** Enquanto você está lá dentro, em qualquer andar, ninguém volta: nem bando, nem chefe.
  **Saiu, em 3 minutos o lugar inteiro se enche de novo**, pra quem ainda precisa de mais uma volta (missão, item, moeda). Entrar antes disso
  segura tudo como estava. **Morreu lá dentro, são 10 minutos**, que dão pra voltar andando e seguir de onde parou. Chefe tem um descanso
  a mais, contado da morte dele: 10 minutos na masmorra, uns 5 na gruta. Chefe de masmorra de desafio continua uma vez por dia. O jogo avisa na
  conversa quando você sai. **Quando houver servidor, cada grupo entra na sua própria cópia da masmorra**: a limpeza de um não esvazia a do outro.
- **Desistem** se forem levados longe demais de casa: param de notar você, se curam e voltam andando.
- **Cercado e sem caminho até o alvo**, o personagem passa a bater em quem está na frente.

Com isso, um jogador automático caçando sem parar no vale chegou ao nível 10 em uns 50 minutos e ao 13 em
2 horas, sem morrer, nos dez caminhos das cinco classes.

### Água

**Água é barreira.** Ninguém entra nela, nem monstro: rio, lago, brejo, canal e tanque. Pisa-se só na beirinha molhada, na areia e no barro. Atravessa-se por ponte, dique ou tábua.
Pesca-se da margem, com o cardume a até três quadrados, e só na parte funda: no raso não há peixe. Barco, se vier, é outro sistema.

### O primeiro minuto: o primeiro spot é na saída da cidade
Quem acabou de criar o personagem vê o que matar **em poucos passos**, sem caminhada longa antes da primeira luta. Quem resolve isso é **um spot só, bem na saída do portão** (Canteiro das Vespas, nível 1, uma por flor), e não bicho sorteado pelo campo.
- Dali, o próximo é escolha: o **Porão dos Palheiros** (ratazanas 1 a 5, dentro da casa abandonada), a Campina dos Lobos, a Beira do Muro.
- Entre um spot e outro o campo é vazio de propósito.

### Spots: os lugares fixos de caça

Todo mapa ao ar livre é feito de spots. É a regra pra qualquer mapa novo, e `npm run spots` barra na construção quem sair dela.

- **Nada de bicho sorteado pelo mapa.** Fora de spot só existe o raro (um de cada) e o chefe do mapa.
- **Um spot, uma espécie.** Duas só quando elas convivem (a aranha e a presa, o desertor e o cachorro dele, a quadrilha). Nunca três bichos diferentes no mesmo lugar.
- **O bicho mora onde faz sentido.** Vespa na flor, gralha no restolho, urso na mata fechada, sapo no brejo. Ratazana e morcego moram em porão, gruta, casa abandonada e celeiro: a céu aberto a conferência barra.
- **Desgarrado:** cada spot tem um ou dois da mesma espécie na beirada, a poucos passos dos outros. É só isso que fica espalhado.
- **Vão entre spots de bichos diferentes:** pelo menos 14 passos de campo livre.

| Regra | Como é |
|---|---|
| Ninhos | 5 a 8 por spot, sempre nos mesmos quadrados, longe uns dos outros o bastante pra puxar um por vez |
| Volta | Só quando o bando daquele ninho morreu inteiro. Não nasce em cima de quem está lutando, e o recém-nascido leva 1,5 s pra reparar em alguém |
| Bônus | Cada spot rende mais de uma coisa: +60% de ouro, +60% de equipamento, +80% de pedra de refino, o dobro de essência ou de poção, ou +15% de experiência |
| Quantos | 26 ou 27 num mapa de 780 m; 40 no Vale do Trigal, que tem 960 m |
| Líder | A cada 30 abates no spot, o bando seguinte traz o líder: 4 vezes a vida, 6 vezes a experiência, equipamento e pedra garantidos |
| Dificuldade | Três marcas no mapa: dá pra ir sozinho, sozinho com cuidado, e difícil (puxe um bando por vez) |
| Na tela | Caixa com nome, nível, bônus e contagem pro líder; no mapa (M), pontinho da cor do perigo, com anel dourado no que é do seu nível; o número do nível só de perto ou na dica; tudo na dica (no toque, uma ficha com botão de andar até lá). Caça, coleta e missões ligam e desligam embaixo do mapa |

#### A missão no mapa

O mapa mostra **uma missão de cada vez** (dono, 02/01/2027: "vai ficar ruim com esse monte de número"). A lista fica ao lado do mapa (no celular, embaixo): clicar mostra a **área vermelha** dela, com o
número no centro; clicar de novo limpa; missão de outra região abre o mapa de lá. Ninguém escolheu, aparece a primeira que tem alvo ali. O minimapa segue a mesma (`ui/foco.ts`).
A área é a região do alvo, e não o ponto exato: junta os acampamentos vizinhos e fica um pouco fora do centro; alvo em mais de uma região, área em todas (`areasDaMissao`, em `objetivo.ts`;
`npm run spots` confere que nenhum acampamento fica de fora). Missão do dia é azul. Missão pronta vira o "?" em cima de quem recebe.

#### Ferozes: pra quem prefere um contra um

São 122 pelo mundo, de 10 a 12 por mapa, em pares da mesma espécie. **Um só em cada lugar:** cai e volta ali mesmo uns 12 segundos depois (com alguém em cima do lugar, espera sair). O próximo fica a mais de 55 passos, e ele larga a 26 da casa: não dá pra juntar dois.

- **A força é a dele**, igual pra toda espécie (`FEROZ`, em `spots.ts`): uns 35 segundos de luta e perto de uma vida inteira de dano, contra alguém do mesmo nível, sem poção nem cura. Quase 5 vezes a vida do lobo comum, mais que o dobro da defesa, e golpe quase três vezes mais forte (mais leve até o nível 16). Subiu 15% quando os dois caminhos abriram juntos: com mais habilidade na mão, ele estava saindo barato.
- **Experiência:** vale 2 comuns até o nível 8, e vai subindo até 5 no nível 25. Por minuto rende metade de limpar bando de cinco: é caça calma, sem bando em cima, com 3 vezes a chance de equipamento e pedra (e mais 60% de equipamento do lugar). Conta como dois níveis abaixo do que é, na regra de cima do bicho fraco.
- **No mapa (M):** anel vermelho; no seu nível, moldura vermelha com dois dentes. `npm run spots` confere cada lugar: um só, chão livre em volta, caminho a pé desde a cidade, longe de spot, gente, gruta, passagem e de outro feroz.

Dados em `src/sim/data/isolados.ts`, fora das listas de spot de cada mapa: o cenário se monta por aquelas, e um feroz novo não muda nada de lugar.

#### Bicho fraco rende pouco

Vale pra todo inimigo, chefe também (`xpPorNivel`, em `progression.ts`). Em grupo, cada pessoa pelo próprio nível. Missão, coleta e ofício não mudam. Quem mata um desses é avisado na conversa, e a ficha do lugar no mapa mostra quanto rende.

| Quantos níveis abaixo de você | até 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 ou mais |
|---|---|---|---|---|---|---|---|---|---|
| Experiência | inteira | 85% | 70% | 55% | 40% | 28% | 18% | 10% | 5% |

#### Área que continua, e a conjuração do Mago

- **Dano contínuo** (`pulsa`, em `skills.ts`): até o nível 5 toda classe tem uma área que fere várias vezes. Guerreiro, Giro de Aço (o ciclone: 3 segundos girando, dá pra andar, outro ataque interrompe). Paladino, Queda de Luz (a luz queima no chão) e Consagração. Bárbaro, Pisão (o chão treme e atrasa). Ladino, Dança das Lâminas (golpe que gasta as brechas e mais 4 cortes). Caçador, Chuva de Flechas (atrasa quem está dentro). Clérigo, Badalada (três toques). Bardo, Todo Mundo Junto (a batida segue no ritmo). O Redemoinho do Guerreiro, no 50, é o ciclone de 5 × 5.
- **Força por nível da habilidade** (`cresce`, em `skills.ts`): quanto a habilidade ganha do nível 1 ao 19 dela; sem o campo, 82%. A Chuva de Flechas usa 110%: começa um pouco mais fraca e chega ao fim com a mesma força (em 31/12/2026 ela caiu um terço no começo; o dono achou demais, e em 01/01/2027 voltou quase toda, junto com mais força no Leque, na Perfurante, na Explosiva, no Ricochete e na Barragem: contra bando a Caçadora era a mais lenta das oito).
- **Mão esquerda na janela do personagem:** com arma de duas mãos, a casa mostra a própria arma, apagada e sem inverter. Com arma de uma mão, ela fica livre pra peça da esquerda da classe.
- **Runa diz quanto dá** (`RunaDa`, em `Windows.tsx`): o bônus em verde na loja e na ficha, a tabela por nível da runa e da peça, e em que peças entra. Os números saem de `engraveValue`, nunca escritos à mão.
- **Esquiva passa por dentro dos inimigos** (dono, 01/01/2027; `reta`, em `tiles.ts`): salto pra trás, passo de dança, sumiço e a corrida das investidas no chão vazio. Para no quadrado livre; com todo o alcance tomado, anda até 2 passos a mais (`ATRAS`). Parede segura.
- **Mana sozinha** (dono, 01/01/2027; `bebeMana`): habilidade sem mana bebe a melhor poção de mana da mochila e sai na mesma hora. Sem gesto, número nem som. Recarga de 2 s (`MANA_S`); na masmorra de grupo e em luta com gente, 12 s. Elixir não entra, porque gasta a recarga da vida.
- **O botão do ataque básico mostra a recarga** (`Giro`, em `kit.tsx`), no celular e em cima da barra no computador: uma volta por golpe, no tempo da arma com a velocidade de ataque.
- **Toda área no chão que fere** bate duas vezes por segundo, cada uma com metade.
- **Pra onde sai:** com alvo marcado, tudo que sai pra frente (linha, leque, arco) vai na direção dele, na regra e no desenho (`ladoDe`, em `arremessos.ts`). Sem alvo, pra onde o corpo olha.
- **Conjuração** (`conj` e `skillConj`): as habilidades fortes de longe pedem um tempo parado, cada uma o seu, e cada ponto nela encurta (35% a menos no nível 19). Andar cancela, sem gastar mana nem recarga. Apanhar não atrasa nem interrompe. A próxima da fila sai em seguida; as instantâneas saem na hora, largando a conjuração. O tempo parado já conta como intervalo entre habilidades.
  - **Mago, todo ataque, os mais longos:** Meteoro e Tempestade de Raios 1,6 s; Virar Cinzas 1,3; Bola de Fogo 1,1; Orbe 1; Chão de Geada 0,9; Corrente de Raios e Prisão 0,8; Estaca de Gelo 0,7; Dardo de Fogo 0,6. Batem 20% mais forte e custam 30% mais mana. Na hora só o que é defesa ou controle: Nova Gélida, Passo Arcano, Silêncio, Contramagia e os reforços.
  - **Clérigo:** Colunas do Juízo 1; Última Palavra 0,9; Confissão 0,7; Raio de Sol 0,5. Cura nunca conjura.
  - **Caçador, toda habilidade de ataque** (dono, 02/01/2027: "só faz com que o arqueiro precise parar pra lançar"). Não é conjuração e não mostra barra: é **mirada curta** (`firma`, em `skills.ts`), só o instante de parar: Chuva de Flechas, Tiro de Abate, Explosiva, Perfurante, Certeiro, Triplo, Leque, Ricochete, Rede, Névoa, Rajada e Barragem 0,4; Cravada, Envenenada, Espinhos e Rede de Cipó 0,35; Tiro na Perna 0,3. O pé firma sozinho, a flecha sai inteira e o passo continua sem soltar a tecla; andar não cancela. Na hora só a fuga (Salto para Trás, Recuo com Leque), o Assobio e os reforços. A tela firma o pé assim que você aperta, sem esperar o servidor (`firmaPe`, em `espelho.ts`).
  - **Bardo:** Última Nota 0,8; Ciranda 0,6.
  - **Paladino:** Lança de Luz 0,7; Julgamento 0,4.
- **Nova Gélida prende** os pés por 1,5 segundo, e depois deixa lento.

#### Força do nível

A cada nível, gente e bicho ficam mais fortes em **vida, ataque e defesa** pela mesma curva: o total (atributo, equipamento, reforço, tudo) é multiplicado por `1 + 0,08 × (nível − 1)` (`forcaDoNivel`, em `progression.ts`). Nível 5 é 1,3; 20 é 2,5; 40 é 4,1; 50 é 4,9.

- **Cada classe cresce mais no que é boa** (`cresce` e `ponto`, em `data/classes.ts`). Os 8% são a média, e a dos bichos. Um ponto de atributo também rende mais em quem usa aquilo, e vale mais a cada nível, porque o total é multiplicado. A dica de cada atributo na janela do personagem diz quanto dá o próximo ponto.

| Classe | Vida por nível | Ataque por nível | Defesa por nível | Vida por Vitalidade | Ataque por Força | Ataque por Destreza | Mágico por Inteligência |
|---|---|---|---|---|---|---|---|
| Guerreiro | 8,8% | 7,8% | 9,0% | 16 | 2 | 0,5 | 0,8 |
| Paladino | 8,6% | 7,6% | 9,0% | 17 | 2 | 0,5 | 1,2 |
| Bárbaro | 9,0% | 8,3% | 7,2% | 17 | 2,1 | 0,4 | 0,6 |
| Ladino | 7,6% | 8,7% | 7,6% | 12 | 0,8 | 1,7 | 0,8 |
| Caçador | 8,4% | 8,8% | 8,3% | 13 | 0,8 | 1,7 | 1 |
| Mago | 8,8% | 8,4% | 8,5% | 13 | 0,8 | 0,4 | 2,45 |
| Clérigo | 8,0% | 7,9% | 7,8% | 13 | 1 | 0,4 | 2,4 |
| Bardo | 8,1% | 8,1% | 8,0% | 13 | 1 | 0,6 | 2,4 |

- **Do mesmo nível nada muda:** o que um ganha, o outro ganha. Chefe, tríade, duelo e guerra continuam com o mesmo equilíbrio.
- **De níveis diferentes, vira abismo:** a defesa conta contra a força do nível de quem bate (`corte`, em `combat.ts`), então quem vem de baixo quase não fura. Nível 20 contra 40, sozinho: mais de três minutos e de 70 a 110 barras de vida.
- **Guerreiro do 5 ao 20:** a vida passa de umas 700 pra mais de 3.000, o ataque e a defesa crescem perto de 7 e 10 vezes.
- **Cura em porcentagem** acompanha sozinha; a poção de vida cresce com a força do nível de quem bebe, e a ficha já mostra o número certo.
- **A pessoa vê:** subir de nível diz quanto ganhou, e a janela do personagem mostra Vida e Força do nível.

#### Bicho muito acima é duro de verdade

Até 4 níveis acima de você, nada muda. Dali em diante, a cada nível você tira 10% a menos dele e apanha 12% a mais (`acima`, em `progression.ts`): com 10 níveis de diferença, tira 40% e apanha 1,7 vez. Vale no mundo todo, menos na masmorra de grupo. A ficha do lugar no mapa avisa.

**Ciclone andando** (`GIRA`, em `hero.ts`): Giro de Aço e Redemoinho de Aço giram o corpo inteiro até o fim, parado ou andando. Os outros golpes continuam largando o gesto quando a pessoa sai andando.

**Bicho comum luta assim** (`ARRANCA` e `JUNTOS`, em `tiles.ts`; tudo cobrado por `npm run bandos`):

- **Vem o bando inteiro:** do nível 8 em diante, mexer com um chama todos os que nasceram com ele. Antes disso, só alcateia.
- **Não trava atrás de você:** acabou o caminho, procura outro na hora. Persegue a pelo menos 2,2 quadrados por segundo (os pesados, 1,8) e no máximo 3,8; o lobo, a raposa e a vespa vêm a 3,2, e a pessoa a pé anda 4,5. Já foi mais rápido, duas vezes.
- **Não foge sem parar:** pra dar o bote ele recua um passo, uma vez a cada 9 segundos; atirador recua a cada 6 e morcego a cada 7. A ladra (raposa, gaivota, doninha) rouba, corre até 6 quadrados, para e volta a lutar com o ouro no bolso: derrubou, ele volta. Nunca some com o que levou.
- **Linha reta tem 3 quadrados de largura** (`lados`, em `tiles.ts`): a fileira do meio e uma de cada lado. Vale pro Corte em Linha, Lança de Luz, Flecha Perfurante, Machado Arremessado, Arranque, Orbe Arcano e Raio de Sol.
- **Você fugiu, ninguém te leva de volta** (`deixa` e `porVontade`, em `tiles.ts`): andou pra longe do alvo marcado, parar não faz correr de volta pra ele. O alvo continua marcado; clicar nele de novo, usar habilidade de ataque ou voltar pra perto retoma a briga.
- **Disparou, contou:** ataque básico, de perto ou de longe, vai atrás de quem saiu andando. O que ainda erra é a sorte, acerto contra esquiva. Só não alcança quem sumiu pra mais de seis quadrados do alcance dele (habilidade de fuga, passagem). Desviar no pé é pros golpes marcados no chão, que são os fortes. Do lado do jogador é igual: flecha e magia com alvo seguem o alvo.
- **Arranca:** 6 segundos atrás de alguém sem alcançar (3 se for muito acima do seu nível), dispara um pouco mais depressa que uma pessoa e chega mordendo. Lentidão, raiz, atordoamento e habilidade de escape seguram. Não vale pra chefe nem na masmorra de grupo.
- **Quatro ou mais em cima** batem mais depressa.

Medido: rodando no meio de seis bichos, a pessoa levava 0,1 barra de vida por minuto; agora leva perto de 2,5 (parada, de 5 a 9). Recuar e atirar continua bom no próprio nível, e contra bando 10 níveis acima não funciona mais.

**Bicho gordo paga o que custa:** a XP segue o tempo que ele leva pra cair, pela vida e pela defesa (`xpJusta`, em `monsters.ts`). O urso levava 2,4 vezes o tempo de um comum e pagava 1,65.

**Missão tem nível mínimo:** três abaixo do dela; na de masmorra, três abaixo do primeiro chefe (`nvMin`, em `people.ts`). Antes disso o morador diz em que nível voltar. Quem já estava com ela na mão segue e entrega.

#### Missões que ensinam, e o cartão da primeira vez

- **Lições** (`LICOES`, em `people.ts`): cinco missões em Tresvias em que o objetivo é fazer, e não caçar. O Brás ensina a reforçar, o Vasco a pôr runa no encaixe, a Berta a colher e a fazer poção, a Valéria a usar o leilão. Quem ensina dá o material e o ouro na hora (uma vez só por personagem) e paga um décimo do nível. Tentar conta: runa que trincou também vale.
- **O quadro de missões** sugere a próxima lição até o nível 15; clicar leva até a pessoa.
- **Primeira vez** (`src/ui/Dicas.tsx`): pegou uma coisa que nunca tinha pegado, aparece um cartão com o que é, pra que serve e quem usa, com o botão de ir. Um por vez, nunca em luta. Dá pra desligar. Item novo no jogo precisa de cartão: `npm run janelas` barra se faltar.
- **Onde usar e onde conseguir** (`src/sim/data/onde.ts`, janela em `src/ui/Onde.tsx`): toda ficha de material diz. Sai sozinho das receitas, lojas, balcões e regiões de coleta. O guia completo fica em Como jogar, aba Onde fazer cada coisa, e no botão "Onde melhorar" da mochila.
- **Embaixo do nome de quem presta serviço** está escrito o que faz. Quem tem missão e balcão tem um botão pra cada um.

**Quanto rende** (robô com equipamento do nível, pagando as poções, uma hora sem parar): 200 a 550 abates por hora na Estrada
Velha e 160 a 520 no Morro dos Ogros, conforme a classe e o spot (de 1 a 4 níveis por hora no Morro, contra 2 a 6 na Estrada). É o mesmo ritmo por nível que o Vale já tinha: o spot organiza a caça, não acelera a subida.

Dados em `src/sim/data/spots.ts` (regra), `vale.ts`, `estrada.ts` e `morro.ts` (lugares); a conta fica em `src/sim/tiles.ts`.

> Em grupo, a experiência e o saque seguem a tabela do [`SOCIAL.md`](SOCIAL.md): até 5 pessoas, e juntos rendem até o dobro.

### Masmorras

- O bando volta 4 minutos depois de morrer inteiro; o chefe, 10.
- **Chefe não sai da sala dele.** Se você for pra longe, ele desiste e volta. Por 12 segundos ele fica como estava (a briga pode ter
  escorregado pro corredor); depois esquece a luta e se cura.
- Chefe tem no máximo 4 ajudantes ao mesmo tempo.
- Quem cura não cura a si nem a outro que cura: caindo ele, a cura acaba. Em chefe e raro, a cura é uma parte da vida **de quem cura**.
- Estátua e espantalho não passeiam, mas, quando desistem de você, voltam andando pro lugar deles.
- **Esconderijo dos Bandidos**: robô das cinco classes no nível 25, com equipamento do nível: 22 a 28 minutos, sem morrer, gastando de 89 a 179 poções.
- **Cripta da Vila Velha**: robô das cinco classes no nível 22, com equipamento do nível: 17 a 24 minutos, sem morrer, gastando de 64 a 138 poções.
- Quem cai numa masmorra da Estrada Velha acorda no Posto da Estrada; no Fortim e no Esconderijo, no Pouso dos Canteiros; na Cripta, na Porteira da Baixada; na Serraria e nos Casulos, no Pouso da Lanterna; no Moinho, no Porto das Estacas; no Castelo dos Desertores, na Seara; nos Poços de Ferrovale, em Toco Aceso.
- **Castelo dos Desertores**: robô das oito classes no nível 39, com equipamento do nível: 24 a 41 minutos, no máximo duas mortes, gastando de 114 a 312 poções; cada chefe, de 3 a 6 minutos sozinho.
- **Pedreira de Salgema** (garimpo): robô no nível 44, com equipamento do nível: 27 a 34 minutos, no máximo seis mortes; cada chefe, de 3 a 5 minutos sozinho.
- **Forte dos Saqueadores**: robô das oito classes no nível 48, com equipamento do nível: 27 a 44 minutos, no máximo três mortes, gastando de 79 a 324 poções; cada chefe, de 4 a 7 minutos sozinho.
- **Poços de Ferrovale**: robô das oito classes no nível 46, com equipamento do nível: 25 a 43 minutos, no máximo cinco mortes, gastando de 97 a 315 poções; cada chefe, de 3 a 7 minutos sozinho.
- **O que se vem buscar** cai bem mais ali: na Mina do Corvo, as armas do Corvo e o conjunto do Batedor; no Celeiro Abandonado, o
  conjunto da Milícia; na Cripta da Vila Velha, as armas da Cripta e o conjunto do Caminhante; no Esconderijo dos Bandidos, as armas do Cofre e o conjunto do Carcereiro; no Fortim Abandonado, o do Forasteiro; na Serraria Velha, o da Vigia; nos Casulos do Breu, as armas da Cordoaria (arco e besta mais que as outras) e o conjunto da Caçada; no Moinho Submerso, o da Caçada; no Castelo dos Desertores, as armas do Castelo (escudo mais que as outras) e o conjunto do Desertor; nos Poços de Ferrovale, as armas de Ferrovale (espadão, machado, maça e sino mais que as outras); no Forte dos Saqueadores, os conjuntos do Saqueador (pátio e depósito) e da Alcateia (A Farda e a cisterna).
- **Garimpo** (Celeiro Abandonado, Serraria Velha e Pedreira de Salgema): 2,4 vezes mais equipamento e pedra de refino, o chefe sorteia quatro peças em vez de três, e o metal da
  faixa de baixo também cai. É onde se junta bronze e ferro (Celeiro) e aço (Serraria).
- **Desafio** (Fortim Abandonado e Moinho Submerso): cada chefe aparece **uma vez por dia**, e o lugar dele fica vazio até o dia seguinte; os bandos seguem
  a regra das outras masmorras. O chefe sempre derruba uma runa (com os raros bem mais prováveis), 20% de Cinzel da faixa e 35% de Cinzel da primeira faixa.
  Missão aceita depois de o chefe já ter caído no mesmo dia conta na hora. O dia muda à meia-noite do relógio de quem joga (no online, do servidor).
  Robô de quatro classes no nível 28, com equipamento do nível: 22 a 26 minutos (34 com o Bárbaro), sem morrer, gastando de 140 a 330 poções.
  No **Moinho Submerso**, robô das cinco classes no nível 36, com equipamento do nível: 21 a 32 minutos, sem morrer, gastando de 86 a 258 poções.
- Robô das cinco classes no nível 16, com equipamento do nível: 16 a 25 minutos pra limpar os três andares, sem morrer, e pouco mais de um
  nível de experiência.

### As cinco classes lado a lado, nível 20

Jogador automático com equipamento comum, sem poção. Os 5 javalis atacam todos de uma vez:

| | 1 javali | 1 urso | 3 javalis | 5 javalis |
|---|---|---|---|---|
| Guerreiro, Lâmina | 7,3 s | 12,2 s | 20,9 s, sobra 55% | morre 8 em 10 |
| Guerreiro, Fortaleza | 7,8 s | 17,0 s | 24,9 s, sobra 57% | morre 5 em 10 |
| Paladino, Cruzado | 7,4 s | 16,6 s | 24,8 s, sobra 76% | 36,6 s, sobra 51% |
| Paladino, Guardião | 9,8 s | 19,6 s | 24,8 s, sobra 87% | 34,9 s, sobra 67% |
| Caçadora, Tiro | 7,7 s | 15,6 s | 25,1 s, sobra 42% | morre 8 em 10 |
| Caçadora, Sombra | 7,0 s | 16,7 s | 28,8 s, sobra 40% | morre 9 em 10 |
| Bárbaro, Fúria | 7,7 s | 14,6 s | 23,6 s, sobra 78% | 38,0 s, sobra 31% |
| Bárbaro, Totem | 8,1 s | 17,9 s | 21,3 s, sobra 68% | 27,4 s, sobra 41% |
| Mago, Elementos | 6,4 s | 14,5 s | 17,4 s, sobra 39% | morre 8 em 10 |
| Mago, Arcano | 7,8 s | 16,6 s | 21,2 s, sobra 36% | morre sempre |

O Clérigo e o Bardo entraram depois, já com os bichos de hoje. No mesmo robô, com as outras medidas de novo no nível 20:

| | 1 javali | 1 urso | 3 javalis | 5 javalis |
|---|---|---|---|---|
| Guerreiro, Lâmina | 6,7 s | 14,5 s | 32,5 s, sobra 50% | morre sempre |
| Paladino, Guardião | 10,4 s | 23,0 s | 31,0 s, sobra 77% | 61,4 s, sobra 20% |
| Mago, Elementos | 8,0 s | 15,8 s | 16,4 s, sobra 43% | morre 8 em 12 |
| Clérigo, Luz | 12,1 s | 25,2 s | 33,2 s, sobra 73% | 46,9 s, sobra 76%, morre 1 em 12 |
| Clérigo, Juízo | 10,6 s | 18,6 s | 29,5 s, sobra 64% | morre sempre |
| Bardo, Guerra | 7,5 s | 19,5 s | 28,0 s, sobra 43% | morre sempre |
| Bardo, Estrada | 7,1 s | 15,9 s | 26,4 s, sobra 39% | morre sempre |

Quem luta de longe parece fraco contra grupos porque o robô recua mal e fica parado apanhando. É o que mais precisa
de teste jogando.

Esses números são com a primeira arma. Com a segunda, no nível 20 e no mesmo caminho:

| | 1 javali | 1 urso | 3 javalis | Rei Sepulto |
|---|---|---|---|---|
| Guerreiro: montante / alabarda | 7,3 / 7,1 s | 12,2 / 13,2 s | 21,1 / 22,5 s | 151 / 155 s |
| Paladino: espada / maça | 7,4 / 7,2 s | 16,6 / 15,8 s | 24,4 / 24,3 s | 180 / 171 s |
| Caçadora: arco / besta | 7,7 / 7,6 s | 15,8 / 15,4 s | 25,3 / 24,2 s | 259 / 235 s |
| Bárbaro: machado / gêmeos | 8,0 / 7,8 s | 13,8 / 16,0 s | 22,5 / 23,6 s | 172 / 176 s |
| Mago: cajado / varinha | 6,5 / 7,0 s | 14,4 / 15,2 s | 17,9 / 19,3 s | 231 / 240 s |

Quase tudo fica a até 9% de diferença. A exceção é o Bárbaro com machados gêmeos contra o urso (16% mais lento).
Poucos monstros desviam até o nível 20; é nos mapas de cima que a arma precisa vai se pagar mais.

### O golpe de cada bicho

A forma do golpe aparece em vermelho no chão antes de ele cair, e sair dela é a defesa. Leva quem estiver com o centro do quadrado dentro da forma. **Atordoar interrompe.**
Chefe pinta a marca dele dentro do aviso e recorta a beirada; o recorte também conta.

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
defesa e controle, e o que elas valem em grupo, só dá pra acertar jogando. A conta até o topo só foi feita com o
Guerreiro; as outras quatro classes foram testadas até o nível 20.

---

### O que os monstros deixam em você

Golpe forte sempre avisa no chão antes. Quem fica pode levar, além do dano:

| Efeito | O que faz |
|---|---|
| Lento | Anda 40% mais devagar |
| Preso | Não sai do lugar; não dá pra usar investida, salto nem recuo |
| Atordoado | Não anda, não bate, não usa habilidade |
| Cego | Precisão cai pra 45% |
| Fraco | Causa 25% menos dano |
| Exposto | Recebe 25% mais dano |
| Confuso | Quase metade dos passos sai pro lado errado |
| Sem cura | Nem poção nem habilidade cura a vida |
| Veneno, sangue, fogo… | Tira vida por segundo; junta até 4 |

- **Não emenda:** depois de preso, atordoado ou confuso, são 5 segundos de resistência ao mesmo efeito.
- Fogo e veneno no chão só pegam quem para em cima: atravessar correndo dá tempo.
- Ataque dos monstros: `10 + 3,6 L + 0,1 L²`, mais `0,2 × (L − 20)²` depois do nível 20, vezes a espécie.

## 12. Itens, refino e gravação

Quem reforça é o **Brás**, na praça de Tresvias, e só ele: põe a peça na bigorna, as pedras e o que for ajudar, vê o preço e bate. A janela diz o risco em
palavras ("quase sempre dá certo", "coisa de lenda") e pra quanto volta se falhar; a porcentagem não aparece, por escolha. O Nilo ficou com arma, ferramenta e ofício.
+10 ou mais é anunciado pra todo mundo que está no jogo; +13 ou mais, no meio da tela.

As decisões vêm do documento antigo; aqui estão os números que valem no jogo.

**Três faixas, cada uma de dois materiais inteiros** (dono, 02/01/2027: "o tipo do item tem que seguir o nível do item, e não o nível do aprimoramento"; `tierOf`, em `data/extras.ts`). Pedra, Núcleo, pergaminho, óleo, runa, essência, Cinzel e Solvente levam o material no nome, e a ficha de cada peça diz qual pedra usa.

| Nome no jogo | Itens | Serve em | Pedra no balcão |
|---|---|---|---|
| (Enferrujado e Bronze) | 1 a 19 | e Couro Batido, Pele de Javali, Linho | 40 |
| (Ferro e Aço) | 20 a 39 | e Couro Reforçado e Fervido, Pele de Urso e de Lobo Negro, Veludo, Lã Fina | 600 |
| (Temperado e Damasco) | 40 a 50 | e Couro de Lagarto e de Foca, Pele de Hiena e de Lobo Branco, Algodão Real, Seda | 3.000 |

**Um item nunca quebra.** No refino ele pode voltar de nível; na gravação só se perde o material.

### Conjuntos

Seis peças de roupa com o mesmo nome. O bônus aparece com 2, 3, 4 e 5 vestidas e vai somando; a 6ª é livre. É um valor fixo, que cresce com o
nível do conjunto (L), e peça que você não consegue usar não conta. A tabela dos conjuntos está no [`MUNDO.md`](MUNDO.md).

| Estilo | 2 peças | 3 peças | 4 peças | 5 peças |
|---|---|---|---|---|
| Força | `0,3 L` ataque | `0,22 L` precisão | `1,6 L` vida | `0,6 + 0,595 L` ataque |
| Resistência | `1,6 L` vida | `0,9 L` defesa | `1 + 0,12 L` res. mágica | `3,2 L` vida |
| Crítico | `1 + 0,02 L` taxa | `0,85 + 0,1 L` dano crítico | `0,3 L` ataque | `1,7 + 0,2 L` dano crítico |
| Velocidade | `0,22 L` esquiva | `1 + 0,02 L` vel. de ataque | `0,22 L` precisão | `0,36 L` esquiva e `0,3 L` ataque |

No Mago, ataque é ataque mágico. **Chance de cair**, comparada com uma peça comum da faixa (1): conjunto 0,16, arma de masmorra 0,12, arma de
covil 0,05. No chefe: 0,6, 0,6 e 0,4. Num monstro do nível 14, dá uma peça de conjunto a cada 40 abatidos, somando todas as classes.

### Raridade

A raridade decide **quantos** bônus o item tem, a força de cada um e quanto a base cresce (`GRADE_BONUS`, `GRADE_MULT`, `GRADE_BASE_BONUS` em `stats.ts`):

| Raridade | Bônus | Base | Um bônus de ataque total, no nível 20 | Força de uma arma, contra a Comum |
|---|---|---|---|---|
| Comum | 0 | | | |
| Encantado | 1 | +4% | 1,6 a 2,2% | +3% |
| Raro | 1 ou 2 | +8% | 2,9 a 3,9% | +6% |
| Heroico | 2 ou 3 | +14% | 4,2 a 5,7% | +13% |
| Lendário | sempre 4 | +22% | 5 a 7% | +22% |

- A faixa do Lendário encosta na do Heroico de propósito: num bônus solto ele sai pior em 7 de cada 100 vezes. O item inteiro perde em 4.
- Item de antes desta regra ganha, quando o dono entra, os bônus que faltam pro mínimo da raridade dele (`completa`, em `loot.ts`). Nunca perde nada.
- **Vida dos chefes:** de 8% a mais no nível 10 até 28% no 40 (`vidaDeChefe`, em `monsters.ts`), pra luta não encurtar com o equipamento melhor.
- **A ficha em camadas, uma cor por tipo de atributo, igual em todo item** (dono, 01/01/2027; `Mods`, `Encaixes` e `DoOficio`, em `Windows.tsx`): branco, o que a peça é (reforço já dentro); amarelo, os modificadores; turquesa, as runas; e, na cor do item, o extra de quem fez à mão. Nada é somado. Na comparação, as setas ficam na parte branca, e uma linha embaixo diz o que muda nos bônus.
- **Lendário tem sempre 4 bônus**, um a mais que o melhor Heroico. O antigo que tinha 3 ganha o quarto quando a pessoa entra (`completa`).
- `npm run itens` confere tudo isso. Robô todo Lendário contra os chefes de três masmorras (31, 40 e 48): cada chefe dura de 2 a 6 minutos sozinho.

### Refino: Nilo, o Ferreiro

Arma, escudo e armadura vão de +0 a **+15**. Cada nível soma 8% na base, com 5% a mais no +7 e no +8; do +9 em diante, 4% cada: o +8 dá +74%, o +10 +82%, o +15
+102%. Dali pra cima rende menos de propósito (dono, 01/01/2027: a melhor peça não pode valer o dobro da boa). Até o +5 qualquer um chega. Do +10 pra cima é o fim do jogo, pra peça que se tem certeza de manter.

| Refino | Chance | Pedras | Se falhar |
|---|---|---|---|
| até +2 | 100% | 1 | |
| +3 | 95% | 2 | Só perde o material |
| +4 | 85% | 2 | Volta 1 nível |
| +5 | 75% | 3 | Volta 1 nível |
| +6 | 60% | 4 | Volta 1 nível |
| +7, +8, +9, +10 | 40%, 30%, 22%, 15% | 5, 6, 8, 10 | Volta 1 nível |
| +11 | 10% | 12 | Fica no +10 |
| +12, +13 | 7%, 4,5% | 15, 18 | Volta pro +10 |
| +14, +15 | 2,5%, 1% | 22, 26 | Volta pro +10 |

- **Quem chegou ao +10 não desce mais dele.** Em média: 6 tentativas até o +5, 24 até o +10 e umas 210 até o +15, usando Bênção. No nível 50 isso dá
  perto de 3 milhões de ouro, 4 mil pedras e 500 Bênçãos, coisa de cem horas. Sem Bênção, o +15 é quase impossível.
- **Só ouro não leva ao topo** (dono, 02/01/2027). Cada tentativa, dando certo ou não, pede também (`extraRefino`, em `craft.ts`): pro +7 e +8, **1 Núcleo de Reforço**; +9 e +10, 2; +11 e +12, 3; do +13 ao +15, 3 Núcleos, **2 achados raros** do material da peça (cristal no metal, cerne no arco e no cajado, tendão no couro, flor no pano) e **1 Relíquia**. Nada disso se vende em loja. Com Bênção, uma peça do +6 ao +8 gasta uns 6 Núcleos, e ao +10 uns 28.
- **Ouro:** `(30 + 12 L + 0,5 L²) × (1 + 0,6 × refino)`, com L = nível do item.
- **Passar o reforço:** a peça velha volta pra +0 e a nova fica com 2 níveis a menos do que ela tinha (3, se era +11 ou mais). Não falha, mas custa o ouro
  as pedras e os Núcleos de todos os passos até ali, no nível da peça nova, e do +8 em diante uma Relíquia por nível. Só entre peças do mesmo lugar do corpo, e pra
  uma até 10 níveis acima.
- **Pergaminho de Bênção:** se falhar, não volta; do +11 pra cima vão três por tentativa. **Precisão:** +10% de chance, e **Óleo de Têmpera**, +3%; do +10 em
  diante eles multiplicam a chance (por 1,3 e 1,1).
- **Brilho:** a arma acende no +7, muda de cor no +8 e ganha aura no +9; a aura fica dourada no +12 e vermelha no +15.

### Encaixes: Vasco, o Gravador

O item cai com 0 (50%), 1 (35%) ou 2 (15%) encaixes. O **Cinzel** abre mais um, nunca falha, e cada item só aceita um
na vida. Por isso só quem caiu com 2 chega a 3.

- **Encaixar** gasta 1 runa, de 1 a 10 essências e ouro (`80 + 22 L`).
- **Chance:** `35% + 6% × essências`: de 41% com uma a 95% com dez.
- **Nível da runa:** mais essência, melhor resultado. O nível 4 só sai com **Essência Pura**, 35% das vezes.
- **Solvente** limpa um encaixe. O mesmo atributo não entra duas vezes no mesmo item.
- **Só existem gravados:** Dano de Habilidade (arma) e Limite de Crítico (arma e mãos), que leva o teto de 55% até 70%.

| Runa | Atributos | Cor do risco |
|---|---|---|
| Fácil | Ataque, Vida, Defesa | Verde |
| Média | Precisão, Resistência, Regeneração, Movimento, Bloqueio | Azul |
| Difícil | Esquiva, Velocidade de Ataque, Penetração | Roxo |
| Muito difícil | Ataque em %, Dano Crítico, Dano de Habilidade | Laranja |
| Raríssima | Taxa Crítica, Limite de Crítico | Vermelho |

A runa cai pronta ou se faz com o Vasco, com material dos ofícios ([`OFICIOS.md`](OFICIOS.md)). As de Fúria, Carrasco, Mestre, Sorte e Limite
pedem **Relíquia**, que só cai de raro, líder e chefe.

### Quem faz o quê, no mapa
Cada serviço tem um ícone só, igual no minimapa, no mapa e nas listas (`src/ui/sinais.tsx`). São objetos feitos no Blender (`tools/blender/servicos.py`), numa medalha com a cor do serviço. Pedido do dono, 31/12/2026: "os ícones do mapa estão muito ruins".

**Versões dos inimigos** (`data/versoes.ts`, 01/01/2027): a espécie que aparece em muitos níveis tem duas ou três versões, com nome, cor, tamanho e um detalhe no corpo (Lobo Jovem, Lobo Cinzento, Lobo Alfa). Quem decide é o nível do meio do acampamento, então um lugar nunca mistura versões. Luta, saque, som e conquista são os da espécie. Bicho leva a marca de `game/bichos/marcas.ts`; gente troca de roupa (`"saqueador@1"`, em `pessoas.ts`).

**Como se escreve uma missão**: o pedido (`data/missoes-texto.ts`) diz o motivo em uma ou duas frases curtas, sem poesia e sem número. Quantos, quem, onde e pra que lado o jogo monta sozinho (`data/objetivo.ts`), com o alvo de verdade. Cada missão conta **só a versão do nível dela**. Uma missão principal por mapa anda em etapas (`ETAPAS`, em `people.ts`): falar com alguém, investigar uma Pedra de Viagem, derrotar o chefe e voltar. O chefe conta mesmo se cair antes da hora. Habilidade também se escreve direto: começa pelo que faz. `npm run janelas` confere tudo isto.

**Pedras de Viagem** (`data/pedras.ts`, 01/01/2027): nove por mapa, as duas Pedras de Retorno das cidades e mais sete em lugares com nome. Aparecem na folha desde o começo; quem está a até 5 quadrados de uma delas vê as outras acesas e escolhe aonde ir. De graça, só dentro do mesmo mapa e fora de luta. `npm run spots` confere que são de 7 a 9 por mapa, alcançáveis, afastadas umas das outras e sem inimigo em cima.

**Chegada** (dono, 02/01/2027: "alguns estão ficando sobrepostos"). Quem chega por Retorno, pedra, grifo, escada ou renascimento cai no quadrado livre mais perto, até 3 passos, nunca em cima de outro jogador, morador ou inimigo (`vagaPerto`, em `tiles.ts`). Andando, um continua passando pelo outro. Nos mapas, o ícone da pedra se afasta dos outros, e a pedra acesa de uma cidade entra no lugar do ícone dela. `npm run spots` confere cada chegada; `npm run arena`, dez pessoas chegando juntas.

**A folha da região aproxima** (`Lupa`, em `Mapa.tsx`): rolagem do mouse, dois dedos no celular ou os botões + e −; arrastar move; o botão direito volta pra folha inteira. De longe, cada cidade é uma Pedra de Retorno com o nome; clicar nela aproxima até caber a cidade toda. De perto, cada serviço aparece no lugar dele, com o nome embaixo, e clicar anda até lá. Só a folha cresce: ícone e nome ficam do mesmo tamanho. Procurar alguém pelo botão "Onde" já abre o mapa aproximado na pessoa.
De perto entra a foto nítida da cidade (`c-<pedra>.webp`, 24 delas, só baixadas quando se aproxima). Mudou uma cidade? `node tools/mundo.mjs cidades <mapa>`.

### Acessórios e capas: Iolanda, a Joalheira

4 anéis, 1 colar, 2 brincos, 2 braceletes e a capa, que aparece no corpo. São itens fixos, sem sorteio, sem refino e
sem encaixe. A Iolanda vende o +0; daí em diante **só cai pronto**. As versões vão até o +6: as três primeiras são do Vale, e o **+3, +4, +5 e +6 são
dos níveis 20, 30, 40 e 50** (`ACC_NV`). Até 02/01/2027 só cinco inimigos, todos do Vale, largavam acessório.

| Chance por abate (`loot.ts`) | No mapa | Em masmorra e gruta | Raro e líder | Chefe |
|---|---|---|---|---|
| Núcleo de Reforço | 0,1% | 0,3% | 3% | 10% |
| Acessório, na versão do nível do inimigo | 0,05% | 0,2% | 3% | 8% |

Baixa de propósito: mata-se de 200 a 550 por hora. Nas três grutas do Vale, os chefes continuam com as chances próprias de antes:

| Caverna | O que cai lá |
|---|---|
| Gruta do Carvalho | Anel da Mira, Colar da Fonte, Brinco do Sábio, Capa do Arcanista |
| Toca da Alcateia | Anel do Crítico, Brinco da Raposa, Bracelete da Fúria, Capa do Andarilho |
| Gruta do Urso-Rei | Anel do Combatente, do Arcano e da Muralha, Colar da Vida, Bracelete de Pedra, Capa do Guardião |

**Teto só nos 4 anéis juntos:** 33% de dano crítico e 10% de taxa crítica.

### O que cai, na prática

Média simulada: 300 javalis por hora, 200 esqueletos por hora, e por chefe abatido.

| | Javali, 1 hora | Esqueleto, 1 hora | Aranha-Mãe | Lobo Alfa | Rei Sepulto |
|---|---|---|---|---|---|
| Pedra de Refino | 15 | 18 | 2,4 | 2,7 | 3 |
| Essência Rúnica | 10 | 7 | 3 | 3,5 | 4 |
| Runa | 3,6 | 2,5 | 75% | 75% | 75% |
| Runa de crítico | 1 a cada 20 h | 1 a cada 25 h | 3% | 3% | 3% |
| Bênção | 0,7 | 0,4 | 18% | 18% | 18% |
| Cinzel | não cai | 1 a cada 5 h | 4% | 8% | 12% |
| Essência Pura | não cai | não cai | 5% | 10% | 15% |
| Acessório +1 | não cai | 1 a cada 3 h | 10% | 18% | 30% |
| Acessório +2 | não cai | não cai | não cai | 4% | 12% |

### Armazém: Olívia

45 espaços e o ouro que quiser. É da conta, não do personagem: quem começa outro herói encontra tudo lá. A senha entra
com o jogo online. A mochila tem 210 espaços, em cinco abas de 42 (`INV_ABAS`), e um botão que organiza. Item novo entra no primeiro espaço livre, da aba 1 em diante; arrastar por cima de uma aba abre ela, e soltar na aba guarda ali.

---

### Nível pra entrar em cada mapa
Pedido do dono, 01/01/2027. `NV_MAPA` e `entraEm` (`src/sim/data/passagens.ts`): Estrada 9, Morro 13, Baixada 17, Breu 22, Brejo 25, Altamonte 27, Floresta 29, Ferrovale e Salinas 33, Passo 37, Garganta 39 (três antes da faixa de cada um; Ferrovale abre cedo porque é o único caminho das Salinas).
- Vale a pé, de grifo e de carroça. Na passagem a pessoa para e lê "Estrada Velha abre no nível 9."; o nome em cima dela e o mapa (M) já avisam antes, em vermelho.
- **Quem já esteve no mapa entra sempre**, com qualquer nível. Voltar pra um mapa mais baixo nunca é barrado.

### Terreno próprio (Campo Novo)

Pedido do dono, 01/01/2027. Dados em `sim/data/terreno.ts`, regras em `sim/terreno.ts`, cópia em `servidor/luta.ts` (`vaiPraTerra`), desenho em `game/terreno.ts`, janela em `ui/Terreno.tsx`, prova em `npm run terreno`.

- **Um por personagem, de graça, no nível 10.** É uma cópia só da pessoa, como o pátio da arena. Entra pela **porteira do Campo Novo** (gramado a oeste da saída norte de Tresvias) ou encostando em **qualquer Pedra de Retorno**, fora de luta. Sai pela porteira ou pela placa, e volta pra onde estava.
- **Primeira tarefa:** as quatro covas vêm tomadas de mato. Limpou as quatro, começa a plantar.
- **Ferramenta é de quem comprou** (dono, 02/01/2027). Fica na aba Recursos da mochila, sem ocupar espaço; comprar outra não apaga a antiga, trabalha-se sempre com a melhor, e cada uma pode ser jogada fora (o nível do ofício continua). O ferreiro **só mostra a que o nível do ofício já liberou** (1, 10, 20, 30, 40 e 50): a seguinte aparece de tanto usar, e não de comprar a primeira (`ferrsNaLoja`, em `coleta.ts`).
- **A aba Recursos tem o tamanho e os 42 espaços da aba Itens**, em qualquer tela; passou disso, ganha abas numeradas. Desmanchar tem a mesma altura.
- **Armazém:** 324 espaços, em seis abas de 54 (eram 45; dono, 02/01/2027). Três telas: o que está guardado, **Guardar vários** e **Tirar vários**, que marcam na grade (ou por tipo) e levam tudo num clique. Não coube: vai o que couber, e o resto fica onde estava (`lote`, em `vault.ts`).
- **Plantio** (ofício novo, sem ferramenta): plantar, regar, colher. A hora é a do relógio de verdade e cresce com a pessoa fora do jogo. **Nada morre.** Duas regas, uma em cada metade: sem regar rende 4, com uma 6, com as duas 8.

| Plantio | Colheita | Horas | Semente | Ervas da faixa |
|---|---|---|---|---|
| 1 | Trigo | 2 | 4 | no 3, 3 horas, 6 de ouro |
| 10 | Milho | 4 | 12 | no 13, 5 horas, 16 |
| 20 | Batata | 6 | 30 | no 23, 7 horas, 38 |
| 30 | Cenoura | 8 | 60 | no 33, 9 horas, 75 |
| 40 | Repolho | 12 | 110 | no 43, 13 horas, 135 |
| 50 | Abóbora | 16 | 180 | no 53, 16 horas, 210 |
| 5, 15, 25, 35, 45, 55 | Cebola, Tomate, Feijão, Pimenta, Uva, Melancia | 3, 5, 7, 9, 13, 16 | 6, 15, 36, 70, 130, 200 | |
| 18 | **Macieira** (árvore) | 12, depois de 8 em 8 | 80 | cinco colheitas no mesmo pé |
| 38 | **Laranjeira** (árvore) | 16, depois de 10 em 10 | 400 | cinco colheitas no mesmo pé |

- **Construir** (na placa, com material e ouro): covas de 4 pra 6, 9 e 12 (as duas últimas pedem a casa maior); casa em três tamanhos; poço (rega tudo de uma vez); moinho (3 de trigo viram 2 de farinha); mesa de trabalho (costurar e fazer poções em casa); flores, lampiões e espantalho. Nada dá força em luta.
- **Dentro da casa:** fogão (Cozinha) e baú (o mesmo armazém das cidades).
- **Visita:** ninguém, amigos, ou amigos e guilda (o dono escolhe). Visita rega, e o dono é avisado; não planta, não colhe, não constrói, não cozinha nem abre o baú. O dono saiu do jogo, a visita volta pra rua.
- **Contra ouro de graça:** comerciante não compra colheita nem farinha. Entre jogadores e no leilão, vale.
- **Da horta** (aba da Cozinha): sopão (vida e defesa), empadão (ataque e crítico), massa (ataque e mana) em seis faixas, e três pães (petisco de vida e mana). Das plantas de 02/01/2027: cozido (vida e velocidade de ataque) e salada (defesa e crítico) em seis faixas, quatro sucos (passo e mana) e dois doces (experiência e vida). Toda colheita entra em pelo menos dois pratos. Sem animais, por escolha do dono.

### Cozinha e a janela de criar

- **Cozinha é ofício próprio** desde 01/01/2027. Quem já jogava começou nela com o maior nível entre Pesca e Ervas, uma vez só (`migraCozinha`). Todo prato usa Cozinha; poção e tônico continuam em Ervas.
- **Criar** (`Bancada`, em `ui/Oficios.tsx`; a mesma no balcão, no livro de receitas e em casa): abas por tipo, a lista em três montes (**Dá pra fazer agora**, **Falta pouco**, **Mais tarde**) e uma receita por vez, com cada ingrediente contado, menos, mais, Tudo e um botão Fazer. Maestria, capricho e "a mão de quem faz" ficam recolhidos.

### Fantasias
Dados em `src/sim/data/fantasias.ts`; ações `presente` e `fantasia` (`src/sim/acoes.ts`); roupas em `src/game/trajes-natal.ts` e armas em `src/game/armas-natal.ts` (desenho 60 de cada tipo).
- **Só aparência.** Quem veste aparece com a fantasia pra todo mundo (mundo, retrato, inspecionar, tela de escolher personagem). O equipamento fica escondido e vale igual; o brilho do reforço some junto.
- A arma da fantasia é do **mesmo tipo** da arma vestida: trocou de arma, ela troca.
- Não ocupa a mochila, não se vende nem se troca, e é do personagem pra sempre. Veste e tira a qualquer hora, na janela Fantasias (tecla T).
- **Natal** (pedido do dono, 01/01/2027): uma por classe, com as 28 armas. O aviso do presente abre ao entrar no jogo, entregue até 31/01/2027, uma vez por personagem.

### Montarias
Dados em `src/sim/data/montarias.ts`; regras em `monta`, `apeia` e `naSela` (`src/sim/tiles.ts`).

| Montaria | Nível | Ouro | Velocidade |
|---|---|---|---|
| Baio de Estrada, Alazão de Meia Branca, Tordilho do Vale | 10 | 2.000 | +50% |
| Malhado de Tropa, Palomino de Altamonte | 32 | 38.000 | +65% |
| Corcel de Guerra | 42 | 160.000 | +80% |

- **Onde:** todo tratador de grifo vende, e o Rui, carroceiro de Tresvias. A janela é a **J**; a tecla **R** chama a escolhida e desce dela. O botão redondo dela fica sempre na tela.
- **Chamar é fácil:** dá pra chamar andando, e em luta ela vem assim que a luta acabar (espera até 12 segundos).
- **Chamar Montaria** é uma habilidade geral que todos aprendem no nível 10 (`kind: "monta"`): vai pra qualquer atalho, mostra a cara da montaria escolhida e faz o mesmo que a R. Sem custo, sem recarga e sem níveis.
- **Chamar** leva 1,15 s parado, fora de luta, e só ao ar livre: casa, masmorra e Campo de Prova não. Andar no meio cancela.
- **Lutar é a pé.** Usar habilidade, bater ou colher faz descer na hora, sem custo. Três golpes em 6 segundos derrubam; um atordoamento derruba direto.
- A velocidade não soma com Corrida nem com Vento: vale a maior.
- **Da mesma faixa, só muda a cara.** Quem quer a mais bonita não paga com velocidade.

### Missões

**Masmorra tem uma missão só.** Quem pede (um morador por masmorra) pede todos os chefes dela de uma vez, e o prêmio é a soma de XP, ouro e itens (`MASMORRA`, em `people.ts`). Cada chefe conta uma vez, em qualquer ordem. Na ficha de quem já tinha entregue parte dela na forma antiga (uma missão por chefe), o que já foi feito vem junto e o que já foi pago não se paga de novo (`juntaMissoes`, `pagaDe`). Missão de masmorra não vira trabalho do dia.

- **Caçar é o que sobe de nível.** Cada missão única dá uma fatia do nível dela: 10 a 14% até o 5, 8 a 10% até o 15, 5 a 7,5% até o 30 e 5 a 5,5% dali em diante, onde há até nove por nível; a do dia, metade. Todas as únicas juntas dão perto de **35%** da XP do 1 ao 50, e nenhuma faixa de cinco níveis passa da metade; `npm run janelas` barra a que sair da fatia dela
  (22% de um nível até o 4, 12% até o 9, 6% do 10 em diante). Cada missão tem o seu nível (`nv`), que é o do lugar onde o alvo mora.
- **Única:** "!" dourado. Faz uma vez, e a seguinte do mesmo morador se abre.
- **Trabalho do dia:** "!" azul. Aparece quando o morador não tem mais nenhuma única: a mesma caçada, uma vez por dia, por 40% da recompensa, sem item.
- **Chefe** vale de 6 a 16 inimigos comuns do nível dele.

### No chão

- **Saque junto:** clicar numa sacolinha abre todas as suas que estão à vista a até 5 passos, numa janela só: o que se junta aparece somado, e o mais raro vem na frente. **Pegar tudo**, ou um toque em cada coisa. **G** pega tudo sem abrir. Se a mochila encher, entra primeiro o mais raro.
- **Sacolinha:** o que o inimigo deixa fica **5 minutos** no chão. Nos primeiros 100 segundos é de quem causou mais dano; depois, de quem passar.
- **O corpo** some antes: em 25 segundos, ou 75 quando ainda dá couro. A sacolinha continua lá.
- **Largar um item** (na mochila, **Largar no chão**) deixa ele numa sacolinha de verdade, e qualquer um pode pegar.

## 13. O que já existe e o que falta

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
| Habilidades do nível 30 e 40: 20 ativas, 5 passivas e a Corrida | ✅ `data/skills.ts`, `skills-outras.ts`; gestos, efeitos e sons conforme `VISUAL.md`, seção 12 |
| Habilidades do nível 50: 40, cinco por classe | ✅ `data/skills*.ts`; regras em `tiles.ts`, cenas em `golpes-50.ts`, gestos em `coreo-50.ts`. Execução (`exec`) só pega em alvo com menos de 25% da vida, e o atalho acende na hora |
| Habilidades do nível 60 em diante | 🕓 Aparecem na janela com cadeado |
| Segunda arma de cada classe, com treino, desenho e golpes próprios | ✅ `data/items.ts`, `src/game/armas.ts`, `src/game/coreos.ts` |
| Spots de caça: ninhos fixos, líder e bônus | ✅ `src/sim/data/spots.ts`, `src/sim/tiles.ts`, caixa em `src/ui/Hud.tsx` |
| Segundo mapa: Estrada Velha, com 27 spots, Posto, Légua Sete, missões e Varro | ✅ `src/sim/data/estrada.ts`, `src/game/estrada.ts`, `estrada-marcos.ts` |
| Terceiro mapa: Morro dos Ogros, com 26 spots, Pouso, Meia Encosta, missões e o Capataz | ✅ `src/sim/data/morro.ts`, `src/game/morro.ts`, `morro-marcos.ts` |
| Quarto mapa: Baixada dos Corvos, com 26 spots, Porteira, Vigília, missões e o Coveiro-Mor | ✅ `src/sim/data/baixada.ts`, `src/game/baixada.ts`, `baixada-marcos.ts` |
| Masmorra: Mina do Corvo, três andares, três chefes | ✅ `src/sim/data/mina.ts` (planta e história), `src/game/mina.ts` (desenho) |
| Masmorra de garimpo: Celeiro Abandonado, três andares, três chefes | ✅ `src/sim/data/celeiro.ts` (planta e história), `src/game/celeiro.ts` (desenho) |
| Masmorra: Cripta da Vila Velha, três andares, quatro chefes | ✅ `src/sim/data/cripta.ts` (planta e história), `src/game/cripta.ts` (desenho) |
| Masmorra: Esconderijo dos Bandidos, três andares, quatro chefes, armas do Cofre | ✅ `src/sim/data/esconderijo.ts` (planta e história), `src/game/esconderijo.ts` (desenho) |
| Masmorra de garimpo: Serraria Velha, três andares, quatro chefes | ✅ `src/sim/data/serraria.ts` (planta e história), `src/game/serraria.ts` (desenho) |
| Masmorra de especialidade: Casulos do Breu, três andares, quatro chefes, armas da Cordoaria | ✅ `src/sim/data/casulos.ts` (planta e história), `src/game/casulos.ts` (desenho) |
| Masmorra de garimpo: Pedreira de Salgema, três andares, quatro chefes criaturas | ✅ `src/sim/data/pedreira.ts` (planta e história), `src/game/pedreira.ts` (desenho) |
| Masmorra de especialidade: Forte dos Saqueadores, três andares, quatro chefes criaturas, conjuntos do Saqueador e da Alcateia | ✅ `src/sim/data/forte.ts` (planta e história), `src/game/forte.ts` (desenho) |
| Masmorra de especialidade: Poços de Ferrovale, três andares, quatro chefes criaturas, armas de Ferrovale | ✅ `src/sim/data/pocos.ts` (planta e história), `src/game/pocos.ts` (desenho) |
| Masmorra de especialidade: Castelo dos Desertores, três andares, quatro chefes, armas do Castelo | ✅ `src/sim/data/castelo.ts` (planta e história), `src/game/castelo.ts` (desenho) |
| Masmorra de desafio: Moinho Submerso, três andares, quatro chefes, uma vez por dia | ✅ `src/sim/data/moinho.ts` (planta e história), `src/game/moinho.ts` (desenho) |
| Masmorra de desafio: Fortim Abandonado, três andares, quatro chefes, uma vez por dia | ✅ `src/sim/data/fortim.ts` (planta e história), `src/game/fortim.ts` (desenho) |
| Música por lugar, som ambiente, voz dos monstros, passos e vinhetas | ✅ [`SOM.md`](SOM.md) |
| Textos pra ler nos marcos | ✅ `src/sim/data/notas.ts` |
| Peso da mochila | 🕓 Falta |
| Refino, encaixes, runas, Cinzel, acessórios +0 a +2, capas | ✅ `src/sim/craft.ts`, `src/sim/data/extras.ts` |
| Os cinco ofícios, comida, óleo de têmpera, ferramentas, Saco de Recursos, receitas | ✅ `src/sim/coleta.ts`, `src/sim/data/oficios.ts` |
| Armazém da conta | ✅ `src/sim/vault.ts` |
| Livros, cristais e estágio Mestre | 🕓 Depois |
| Caçadora, Bárbaro e Mago até o nível 20: 15 ativas e 2 passivas cada | ✅ `src/sim/data/skills-outras.ts` |
| Ataque à distância, magia, veneno, armadilha, totem, familiar | ✅ `src/sim/tiles.ts`; desenho em `src/game/shots.ts` |
| Clérigo até o nível 40: 16 ativas e 3 passivas, duas armas, 18 trajes, Reviver | ✅ `src/sim/data/skills-suporte.ts`; `src/game/armas-suporte.ts`, `trajes-clerigo.ts`, `coreo-clerigo.ts`, `golpes-suporte.ts` |
| Bardo até o nível 40: 16 ativas (4 delas canções) e 3 passivas, duas armas, 18 trajes | ✅ `data/skills-suporte.ts`, `TileWorld.song` em `tiles.ts`; `src/game/armas-bardo.ts`, `trajes-bardo.ts`, `coreo-bardo.ts`, `golpes-bardo.ts` |
| Ladino até o nível 40: 16 ativas (3 delas golpes finais) e 3 passivas, duas armas, 18 trajes, brechas | ✅ `data/skills-suporte.ts`, `TileWorld.abre` e `desprevenido` em `tiles.ts`; `src/game/armas-ladino.ts`, `trajes-ladino.ts`, `coreo-ladino.ts`, `golpes-ladino.ts` |
| Roupa própria por classe do nível 10 ao 40 | ✅ `FAMILIES` em `data/items.ts`, `src/game/gear-outras.ts`, `trajes.ts` |
| Conjuntos do nível 1 ao 38, com bônus | ✅ `src/sim/data/conjuntos.ts`, desenho em `src/game/trajes.ts` |
| Armas de masmorra e de covil até o nível 40 | ✅ `TEMAS` em `data/items.ts`, desenho em `src/game/oficina-armas.ts` |
| Materiais dos tiers Médio (itens 21 a 40) e Alto (41 a 60) | ✅ `src/sim/data/extras.ts` |

**Ordem de trabalho:**

1. ✅ Fórmulas, treino, pontos, janela de habilidades, atalhos e Guerreiro até o nível 20.
2. **Teste jogando** e ajuste dos números.
3. ✅ As cinco classes até o nível 20.
4. ✅ Refino, encaixes, acessórios e armazém.
5. ✅ A segunda arma de cada classe: alabarda, maça, besta, dois machados, varinha e orbe.
6. Do 20 ao 100: faixas de equipamento, habilidades, regiões e masmorras. O plano está no [`MUNDO.md`](MUNDO.md).

---

## 14. O que muda em relação ao documento antigo

| Antes | Agora |
|---|---|
| Limite de 90 por atributo | Sem limite, com custo crescente |
| Montante de nível 60 pedia FOR 170 | Pede FOR 73 |
| 6 habilidades por doutrina, escolha fechada | 10 por caminho, e metade do outro dá pra misturar |
| Pontos de habilidade a partir do nível 5 | A partir do 2 |
| Puxar 10 a 20 monstros de uma vez | 5 do mesmo nível já podem matar |
| Combate com combos, pulo e esquiva | Quadrados, alvo marcado e habilidades |
| Montaria no 25, com três estágios, ração e combate montado | Seis cavalos em três faixas (10, 32 e 42), sem ração. Por enquanto lutar é a pé |

### Ideias guardadas pra depois

- **Regiões de origem:** 8 ou mais, cada uma com um ganho e uma perda. Exemplos: mais vida e menos XP;
  mais dano e menos defesa; mais mana e menos vida.
- **Nações e PvP**, que dependem do jogo online. Grupo, amigos, guilda, troca, barraca e conversa já têm regra e janela: [`SOCIAL.md`](SOCIAL.md).

## Arena e mercado das cidades

- **Arena de PvP** (tecla V, de qualquer lugar): 1x1 e 2x2, fila, ligas e temporada. Regras e números em [`ARENA-PVP.md`](ARENA-PVP.md). **Por enquanto, qualquer nível
  entra e enfrenta qualquer nível**, pra testar (dono, 01/01/2027). Depois: nível 10 em diante e no máximo 5 de diferença.
- **Mercado:** dez cidades têm agora joalheiro, gravador de runas e leiloeiro (`src/sim/data/mercado.ts`), e o ferreiro de cada uma vende as armas da faixa dali e tem forja.

## Conquistas

`src/sim/conquistas.ts` (lista, contas, prêmio e bolsinha) e `src/ui/Conquistas.tsx` (tecla U).

- **Categorias:** caça, chefes (com quem for, e alguns **sem ajuda de ninguém**), masmorras, caminho (nível, missões, regiões, montarias), ofícios e duelos.
- **Contagem:** quem conta é o servidor (`servidor/luta.ts`, `missao`). O que já existia na ficha vale pra trás: nível, missões, regiões, ofícios, reforço, abates e chefes do ranking, duelos; e o que as missões entregues provam entra uma vez só (`semeia`).
- **Sem ajuda:** só uma pessoa tirou vida do chefe, e ninguém do grupo dela estava por perto.
- **Título:** libera ao cumprir, escolhe-se na aba Títulos, e aparece em dourado na mesma linha do nome, pra todo mundo. No máximo 22 letras, e sem gênero.
- **Prêmio:** pouco ouro (60, 400 ou 1.800; todas somadas ficam abaixo de 70 mil) e uma bolsinha (couro, azul, real). Dentro: dois lotes de material ou poção, e a chance de uma peça da classe (35%, 80%, 100%). O conteúdo segue o nível de quem ganhou, mesmo se outro abrir ou se guardar pra depois.
