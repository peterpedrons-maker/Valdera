# Duas mãos, ou uma mão e acessório: toda classe escolhe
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

## Segunda leva (ideia, esperando o ok do dono)

Pedido do dono, 31/12/2026: "duas opções de 2handed para cada classe igual ao guerreiro, e além disso uma opção com one hand/off hand ou até mesmo dual wielding (espada/espada)"; e "mais itens de
offhands, por exemplo mago: tomo ou alguma outra coisa". Resultado: toda classe com **duas armas de duas mãos** e **duas escolhas de mão esquerda**.

| Classe | Duas mãos | Uma mão | Mão esquerda |
|---|---|---|---|
| Guerreiro | Montante, Daikatana | Espada Longa | Broquel ou **segunda Espada Longa** |
| Paladino | Martelo de Guerra, **Alabarda** | Espada, Maça | Escudo ou **Lanterna Sagrada** |
| Caçador | Arco, Besta | Besta de Mão | Aljava ou **segunda Besta de Mão** |
| Bárbaro | Machado, Machados Gêmeos | Machado de Mão | Machadinha ou **segundo Machado de Mão** |
| Mago | Cajado, **Foice Arcana** | Varinha | Orbe ou **Tomo** |
| Clérigo | Báculo, **Estandarte** | Sineta | Livro ou **Relicário** |
| Bardo | Alaúde, Flauta | Trompa | Tamboril ou **Livro de Canções** |
| Ladino | Adagas, Garras | Espada Curta | Adaga de Aparar ou **segunda Espada Curta** |

- Alabarda: ataque alto, precisão, regeneração de mana. Mais rápida que o Martelo.
- Foice Arcana: ataque mágico médio, crítico e dano crítico, rápida. O Cajado continua o de dano de habilidade e mana.
- Estandarte: força de cura e reforço alta, velocidade de andar, pouco ataque.
- Lanterna Sagrada: força de cura e regeneração de mana, sem defesa: Paladino que cura em vez de segurar.
- Tomo: dano de habilidade e mana. O Orbe continua crítico e regeneração.
- Relicário: a maior força de cura da mão esquerda, sem resistência mágica.
- Livro de Canções: força de reforço e mana. O Tamboril continua velocidade e andar.
- Segunda arma igual: soma metade do ataque dela e os bônus sorteados inteiros, e o golpe automático alterna as mãos. Sem defesa nem bloqueio. Reforço e encaixe próprios.
