# Duas mãos, ou uma mão e acessório: toda classe escolhe

**O que vale no jogo está em [`REGRAS.md`](REGRAS.md), seção 3.** Este arquivo é a história das ideias; a lista final está no fim dele.

Pedido do dono, 31/12/2026: "todas classes terem opções de arma de duas mãos, ou armas de uma mão/acessório". Aceito pelo dono em 31/12/2026 e feito. O pandeiro virou **tamboril**, preso no cinto (Kurt: o pandeiro não ficava legal; tampava o rosto).

| Classe | Duas mãos | Uma mão | Mão esquerda |
|---|---|---|---|
| Guerreiro | Montante, Daikatana (já tem) | Espada Longa (nova) | Broquel (novo) |
| Paladino | Martelo de Guerra (novo) | Espada, Maça (já tem) | Escudo (já tem) |
| Bárbaro | Machado, Machados Gêmeos (já tem) | Machado de Mão (novo) | Machadinha (nova) |
| Ladino | Adagas, Garras (já tem) | Espada Curta (nova) | Adaga de Aparar (nova) |
| Caçador | Arco, Besta (já tem) | Besta de Mão (nova) | Aljava (nova) |
| Mago | Cajado (já tem) | Varinha (hoje vem junto com o orbe) | Orbe (separado) |
| Clérigo | Báculo (já tem) | Sineta (hoje vem junto com o livro) | Livro (separado) |
| Bardo | Alaúde, Flauta (já tem) | Trompa (nova) | Tamboril (novo) |

## Regras
- Duas mãos: mais dano. Uma mão e acessório: menos dano, e o acessório devolve em defesa, vida, precisão, mana ou velocidade.
- O dano NÃO precisa ser igual (dono, 31/12/2026: "elas precisam ter algo, sabe?"). Cada arma tem os seus atributos; o que se mede é nenhuma virar a única que presta. O acessório é uma peça a mais (bônus, reforço e encaixe próprios), então a arma de duas mãos sobe pra compensar. Medir em bandos, arena e tríade.
- Toda habilidade funciona com qualquer arma da classe. A arma nova usa o treino da parecida, ninguém recomeça do zero.
- Pôr arma de duas mãos devolve o acessório pra bolsa (sem espaço, não troca e avisa). Pôr acessório com arma de duas mãos: tira a arma, com a mesma regra.
- Varinha e Orbe, Livro e Sineta que já existem: quem tem recebe o orbe ou o livro do mesmo nível, raridade e reforço. Ninguém perde nada.
- O broquel do Guerreiro bloqueia menos que o escudo do Paladino, que segue o melhor bloqueio.
- Valem todas as faixas, mais masmorra, covil, feitas à mão e lendárias; saque, loja, fabricação, desmanche, leilão e comparação.
- Desenho na mão, guardado no corpo e ícone no Blender pra cada peça nova.

## O que diferencia cada arma: só os atributos do item
Dono, 31/12/2026: "pode ser apenas coisa de stats mesmo, nos itens". Nada de efeito especial. Os números estão em src/sim/data/items.ts.

### Atributos: várias coisas em cada peça (dono, 31/12/2026: "não precisa ser só uma coisa")
Cada peça tem 3 ou 4 atributos fixos, além dos bônus sorteados pela raridade. Exemplos dados por ele: machadinha e machado de mão com velocidade; espada curta do Ladino com mais ataque e mais lenta; adaga de aparar com dano, esquiva e crítico; orbe com crítico.
- Regras do dono, 31/12/2026: "os atributos têm que fazer sentido" (martelo não dá vida) e "precisam ter mais personalidade com a classe, várias estão com penetração". Cada classe tem a sua marca, e penetração é só do Caçador.
- Guerreiro, técnica: bloqueio com a própria arma e dano de habilidade. Montante (ataque muito alto, dano de habilidade, bloqueio; lento). Daikatana (ataque alto, crítico, dano de habilidade; média). Espada Longa (ataque médio, velocidade, bloqueio; rápida). Broquel (defesa, bloqueio, velocidade).
- Paladino, luz: cura e proteção. Martelo de Guerra (ataque muito alto, cura, dano de habilidade; lento). Espada (ataque médio, velocidade, recuperação de mana; rápida). Maça (ataque alto, cura, mana; média). Escudo (defesa, bloqueio, defesa mágica).
- Bárbaro, fúria: dano crítico e velocidade. Machado (maior ataque do jogo, o maior dano crítico; muito lento). Machados Gêmeos (ataque alto, velocidade, crítico; médios). Machado de Mão (ataque médio, velocidade, dano crítico; rápido). Machadinha (ataque, velocidade).
- Ladino, sombra: crítico, esquiva e velocidade de andar. Adagas (ataque menor, velocidade, crítico, andar; as mais rápidas). Garras (ataque médio, dano crítico, andar; rápidas). Espada Curta (ataque mais alto, crítico, dano crítico; mais lenta). Adaga de Aparar (um pouco de ataque, esquiva, crítico).
- Caçador, pontaria: precisão e penetração. Arco (ataque alto, precisão, crítico; médio). Besta (ataque muito alto, penetração, precisão; lenta). Besta de Mão (ataque médio, velocidade, penetração; rápida). Aljava (ataque, precisão, velocidade).
- Mago, poder: dano de habilidade, mana e crítico. Cajado (ataque mágico muito alto, dano de habilidade, mana; lento). Varinha (ataque mágico médio, velocidade, crítico; rápida). Orbe (ataque mágico, crítico, recuperação de mana).
- Clérigo, cura: força de cura e mana. Báculo (ataque mágico alto, cura, mana; lento). Sineta (ataque mágico médio, velocidade, cura; rápida). Livro (cura, recuperação de mana, defesa mágica).
- Bardo, ritmo: reforços e velocidade. Alaúde (ataque mágico alto, reforços; lento). Flauta (ataque mágico médio, velocidade, andar; rápida). Trompa (ataque mágico médio, reforços, mana; média). Tamboril (reforços, velocidade, andar).
- Cura e reforço são o mesmo atributo no jogo (`buffPow`): o Clérigo e o Paladino leem como cura, o Bardo como reforço.
- Habilidade usa o ataque da arma. Os números saem das medições de luta.
- Desde o nível 1 (dono, 31/12/2026: "precisa ser desde o nível mais baixo"): toda arma e todo acessório da lista existem na primeira faixa (nível 1) e em todas as outras, na primeira loja de Tresvias, no saque dos primeiros monstros e na fabricação. O personagem novo segue com a arma inicial de hoje e pode trocar já na primeira loja.

## Segunda leva: SÓ IDEIA, não criar até o dono mandar

Dono, 31/12/2026: "Não cria ainda, apenas melhorar a ideia e depois te digo pra criar." Junta: duas armas de duas mãos por classe e uma mão com esquerda ou duas armas (dono); mais peças de mão
esquerda, como tomo (dono); Caçador e Bárbaro sem mão esquerda, com par (Kurt).

| Classe | Forte e lenta | Rápida | Par, ou uma mão e esquerda |
|---|---|---|---|
| Guerreiro | Montante: ataque, dano de habilidade, bloqueio | Daikatana: precisão, crítico | Espada Longa e Broquel: defesa, bloqueio · **Espadas Gêmeas**: velocidade, dano crítico |
| Paladino | Martelo de Guerra: ataque, força de cura | **Alabarda**: precisão, velocidade, regeneração de mana | Espada ou Maça, com Escudo (defesa, bloqueio, resistência mágica) ou **Lanterna Sagrada** (cura, mana) |
| Caçador | Besta Pesada: ataque, penetração | Arco Longo: precisão, crítico | **Bestas Leves**: velocidade, andar |
| Bárbaro | **Clava de Guerra**: o maior ataque de todos | Machado: dano crítico | Machados Gêmeos: velocidade, crítico |
| Mago | Cajado: dano de habilidade, mana | **Foice Arcana**: precisão, dano crítico | Varinha, com Orbe (crítico, regeneração) ou **Tomo** (dano de habilidade, mana) |
| Clérigo | Báculo: ataque, cura, mana | **Estandarte**: a maior força de reforço, andar, pouco ataque | Sineta, com Livro (regeneração, resistência mágica) ou **Relicário** (cura) |
| Bardo | Alaúde: ataque, reforço | Flauta: velocidade, andar | Trompa, com Tamboril (velocidade, andar) ou **Livro de Canções** (reforço, mana) |
| Ladino | Garras: ataque, dano crítico | Adagas: velocidade, crítico | Espada Curta e Adaga de Aparar: esquiva, crítico |

- Par é sempre UM item só (como os Machados Gêmeos), nunca duas armas soltas.
- Duas mãos e par ocupam as duas casas: ganham um encaixe e um bônus a mais, pra não perder pra quem veste duas peças. Medir com o robô antes de fechar.
- Sai o que foi feito e não publicado: Aljava (fica só de visual nas costas), Besta de Mão avulsa (vira o par), Machado de Mão e Machadinha.
- Ladino fica sem segunda Espada Curta: as Adagas já fazem isso.

### Um efeito por arma (SÓ IDEIA, 31/12/2026)

Dono: "a gente pode ir um pouco mais além, ter mais tipos de coisa, o tamboril dá chance de stun"; e Bardo que também luta de perto, com espada e adaga. Muda a decisão anterior de "só atributos".
Regras: um efeito pequeno por peça, sempre com ícone à vista; nenhum repete a passiva da classe nem é preciso pra soltar habilidade; atordoar tem intervalo, não pega em chefe e vale metade contra gente.

- Guerreiro: Montante, cada 4º ataque sai com 50% a mais · Daikatana, crítico faz sangrar · Espadas Gêmeas, chance de golpe duplo · Broquel, quem bate em você às vezes fica lento.
- Paladino: Martelo, o ataque às vezes deixa lento em volta · Alabarda, alcança dois quadrados · Escudo, devolve parte do dano bloqueado · Lanterna, cura devagar quem está perto.
- Caçador: Arco Longo, mais dano de longe · Besta Pesada, o virote atravessa · Bestas Leves, chance de tiro duplo.
- Bárbaro: Clava, reduz a armadura · Machado, mais dano em quem está com pouca vida · Machados Gêmeos, crítico devolve vida.
- Mago: Cajado, reações mais fortes · Foice, derrubar inimigo devolve mana · Orbe, solta uma esfera a mais de vez em quando · Tomo, conjura mais rápido.
- Clérigo: Báculo, cura que sobra vira proteção · Estandarte, reforços duram mais e vão mais longe · Livro, Luz Viva mais forte · Relicário, socorre sozinho quem fica com pouca vida, com intervalo longo.
- Bardo: Alaúde, reduz a armadura (Kurt) · Flauta, esquiva (Kurt) · Trompa, reduz a resistência mágica (Kurt; pede separar a defesa dos inimigos) · Tamboril, chance de atordoar · Livro de Canções, a canção antiga ecoa por mais tempo · Lâmina, cada 5º ataque vira nota em volta.
- Ladino: Garras, sangramento que acumula · Adagas, chance de abrir duas brechas · Adaga de Aparar, depois de esquivar o próximo ataque é crítico.

Bardo de perto: Espada Curta e adaga, as mesmas do Ladino. A arma na mão decide: com lâmina, as habilidades usam o ataque físico, saem de perto e batem mais; as canções não mudam. Sem caminho novo.
Daikatana: fica. Nome histórico da espada é nodachi. Se o nome incomodar o grupo: mesma arma como Espada Bastarda.

### Bardo e Ladino sem mão esquerda (SÓ IDEIA; Kurt, 31/12/2026)

Kurt: o Bardo usa sempre as duas mãos pra tocar, e o Ladino é sempre duas armas. A Clava do Bárbaro foi bem recebida. Proposta:
- Com mão esquerda: Guerreiro, Paladino, Mago, Clérigo. Sem: Caçador, Bárbaro, Bardo, Ladino (tudo ocupa as duas mãos, com o encaixe e o bônus a mais).
- Bardo: Alaúde · Flauta · **Trompa e Tamboril** (um item só; atordoa) · **Espada e Adaga** (de perto). Sai o Livro de Canções; o efeito dele (canção antiga ecoa mais) passa pro Alaúde ou some.
- Ladino: Adagas · Garras · **Espada e Adaga** (um item só, o mesmo do Bardo; esquiva).

### Já decidido no grupo (31/12/2026)
- **Par é um item só** (Kurt, Petry e o dono): adagas, garras, bestas leves. Cai junto, reforça junto; ninguém precisa achar duas peças boas.
- **Ladino sem arma de longe:** a shuriken (ideia do Petry) não combina (dono).

### Bardo só com instrumento (SÓ IDEIA; Kurt, 31/12/2026)
Kurt: só instrumento musical; alaúde, flauta e trompa de longe; percussão de longe fica sem graça; maracas em par, de perto (brincando). Não conhecia tamboril.
Proposta no lugar de Espada e Adaga: a percussão É o Bardo de perto. **Pratos** (par de metal, um item só, ataque físico, chance de atordoar). Alternativa: Tambor de Guerra (onda em volta dele).
Maracas não são do tempo do jogo; podem virar aparência ou lendária de brincadeira.

### Bardo de perto: maracas (dono, 31/12/2026; ainda SÓ IDEIA)
O dono escolheu a ideia do Kurt: uma em cada mão, "independente de combinar ou não", mas com nome melhor que maracas. Par num item só, ataque físico. Substitui Pratos e Espada e Adaga.
Nome sugerido: **Chocalhos** (Chocalhos de Bronze, Chocalhos do Corvo). Outros: Guizos, Maracás, Sistros. Enfeite por faixa: cabaça, bronze, ferro cravejado, aço. Efeito: chance de atordoar.

### Daikatana sai do Guerreiro e fica guardada pro Samurai (dono, 31/12/2026; troca ainda SÓ IDEIA)
Dono: guardar a Daikatana pra futura classe Samurai e achar outra arma de duas mãos pro Guerreiro. Não apagar nada dela: modelos, bainha, poses (KATANA), ícones, sons e treino ficam.
Sugestão: **Alabarda** no Guerreiro (alcança dois quadrados; mesma velocidade e mesmos requisitos da Daikatana, FOR e DES). Outras: Lança, Espada Bastarda, Mangual.
Se a Alabarda for do Guerreiro, a segunda de duas mãos do Paladino vira o **Mangual** (corrente e bola de ferro).
Quem já tem Daikatana recebe a arma nova no lugar, com a mesma raridade, reforço, bônus, encaixes e treino. Ninguém perde nada.

## LISTA ATUAL (31/12/2026, substitui todas as anteriores; ainda não criar)
Dono: a lista está boa, mas SEM efeito especial nas armas ("exagerou de novo", "senão acaba com a diversificação que cada classe tem"). Só atributo de base, pouco e pequeno: ex. Arco Longo vem com precisão e
chance de crítico. Quem dá o jeito de lutar é a passiva e as habilidades da classe. A seção "Um efeito por arma" está descartada; separar armadura mágica dos inimigos não é mais preciso por causa das armas.
Toda arma tem ataque; abaixo, só o que vem a mais. Alabarda aprovada. (*) = arma ainda não confirmada.

| Classe | Arma | Ataque e ritmo | Vem com |
|---|---|---|---|
| Guerreiro | Montante | alto, lenta | bloqueio |
| | Alabarda | médio | precisão, chance de crítico |
| | Espadas Gêmeas (par) | médio, rápida | dano crítico |
| | Espada Longa · Broquel | baixo, rápida | velocidade · defesa, bloqueio |
| Paladino | Martelo de Guerra | alto, lento | força de cura |
| | Mangual (*) | médio | precisão, mana |
| | Espada ou Maça · Escudo | baixo | regeneração de mana ou força de cura · defesa, bloqueio |
| | · Lanterna Sagrada (*) | | força de cura, regeneração de mana |
| Caçador | Arco Longo | médio | precisão, chance de crítico |
| | Besta Pesada | alto, lenta | penetração |
| | Bestas Leves (par) | baixo, rápida | velocidade, andar |
| Bárbaro | Clava de Guerra | o maior, a mais lenta | dano de habilidade |
| | Machado | alto, lento | dano crítico |
| | Machados Gêmeos (par) | médio, rápida | velocidade, chance de crítico |
| Mago | Cajado | alto | dano de habilidade, mana |
| | Foice Arcana (*) | médio | precisão, dano crítico |
| | Varinha · Orbe | baixo, rápida | velocidade · chance de crítico, regeneração de mana |
| | · Tomo | | dano de habilidade, mana |
| Clérigo | Báculo | médio | força de cura, mana |
| | Estandarte (*) | baixo | força de cura e reforço (a maior), andar |
| | Sineta · Livro | baixo, rápida | velocidade · regeneração de mana, resistência mágica |
| | · Relicário (*) | | força de cura |
| Bardo | Alaúde | alto | força de reforço |
| | Flauta | médio, rápida | velocidade, andar |
| | Trompa | médio | precisão, mana |
| | Maracas (par) | médio, rápido, físico e de perto | velocidade, chance de crítico (atordoar: perguntar) |
| Ladino | Garras (par) | alto | dano crítico |
| | Adagas (par) | baixo, rápida | velocidade, chance de crítico |
| | Espada e Adaga (par, *) | médio | esquiva, chance de crítico |

### Paladino com uma arma só de uma mão (Kurt, 31/12/2026; falta o ok do dono)
Dono: por ora só decidir QUAIS são as armas; atributos ficam pra depois, e não curtiu os efeitos. Gosta do Paladino com martelão. Kurt: no Paladino, só a maça ("porrete") de uma mão, as outras de duas; "o geral tá massa".
- Paladino: Martelo de Guerra (2 mãos) · Mangual (2 mãos, *) · Maça com Escudo ou Lanterna Sagrada (*). A Espada de uma mão sai; espada fica com o Guerreiro.
- Quem tem Espada de Paladino recebe a Maça no lugar, com a mesma raridade, reforço, bônus, encaixes e treino. A arma inicial do Paladino passa a ser a Maça.

### Tudo num item só, e Maracas (dono, 31/12/2026; o grupo ainda está vendo)
- Receio do dono: achar e reforçar duas peças em algumas classes. Proposta em discussão: toda arma é UM item (duas mãos, par ou conjunto com a mão esquerda). A casa da mão esquerda some.
- Paladino que já tem espada e escudo separados: viram uma peça só com a melhor raridade e o melhor reforço das duas; runas e material do outro reforço voltam.
- Nome decidido pelo dono: **Maracas** (não Chocalhos).
- Lista: Guerreiro Montante, Alabarda, Espadas Gêmeas (par), Espada e Broquel (conjunto) · Paladino Martelo de Guerra, Mangual, Maça e Escudo (conjunto), Maça e Lanterna Sagrada (conjunto) · Caçador Arco Longo,
  Besta Pesada, Bestas Leves (par) · Bárbaro Clava de Guerra, Machado, Machados Gêmeos (par) · Mago Cajado, Foice Arcana, Varinha e Orbe (conjunto), Varinha e Tomo (conjunto) · Clérigo Báculo, Estandarte, Sineta e Livro
  (conjunto), Sineta e Relicário (conjunto) · Bardo Alaúde, Flauta, Trompa, Maracas (par) · Ladino Garras (par), Adagas (par), Espada e Adaga (par).
- **Trompa sai** (dono, 31/12/2026). Bardo: Alaúde e Flauta de longe, Maracas (par) de perto. Três opções, como Caçador, Bárbaro e Ladino. Falta combinar como as habilidades dele ficam de perto com as Maracas.
