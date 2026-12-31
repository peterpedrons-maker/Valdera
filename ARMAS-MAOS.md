# Duas mãos, ou uma mão e acessório: toda classe escolhe
Pedido do dono, 31/12/2026: "todas classes terem opções de arma de duas mãos, ou armas de uma mão/acessório". Esperando o ok do dono ("Antes de criar, me passe a ideia", 31/12/2026).

| Classe | Duas mãos | Uma mão | Mão esquerda |
|---|---|---|---|
| Guerreiro | Montante, Daikatana (já tem) | Espada Longa (nova) | Broquel (novo) |
| Paladino | Martelo de Guerra (novo) | Espada, Maça (já tem) | Escudo (já tem) |
| Bárbaro | Machado, Machados Gêmeos (já tem) | Machado de Mão (novo) | Machadinha (nova) |
| Ladino | Adagas, Garras (já tem) | Espada Curta (nova) | Adaga de Aparar (nova) |
| Caçador | Arco, Besta (já tem) | Besta de Mão (nova) | Aljava (nova) |
| Mago | Cajado (já tem) | Varinha (hoje vem junto com o orbe) | Orbe (separado) |
| Clérigo | Báculo (já tem) | Sineta (hoje vem junto com o livro) | Livro (separado) |
| Bardo | Alaúde, Flauta (já tem) | Trompa (nova) | Pandeiro (novo) |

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
- Regra (dono, 31/12/2026: "os atributos têm que fazer sentido", sobre o martelo dar vida): arma só dá o que uma arma faz (ataque, velocidade, precisão, crítico, penetração; nas mágicas, também mana, dano de habilidade, cura e reforço). Proteção (defesa, bloqueio, esquiva, defesa mágica) só na mão esquerda. Vida em nenhuma.
- Guerreiro: Montante (ataque muito alto, dano crítico, penetração; lento). Daikatana (ataque alto, crítico, precisão; média). Espada Longa (ataque médio, velocidade, precisão, crítico; rápida). Broquel (defesa, bloqueio menor, esquiva).
- Paladino: Martelo de Guerra (ataque muito alto, penetração, dano crítico; lento). Espada (ataque médio, velocidade, precisão, crítico; rápida). Maça (ataque alto, penetração, precisão; média). Escudo (defesa, bloqueio, defesa mágica).
- Bárbaro: Machado (maior ataque do jogo, dano crítico, penetração; muito lento). Machados Gêmeos (ataque alto, velocidade, crítico; médios). Machado de Mão (ataque médio, velocidade, crítico; rápido). Machadinha (ataque, velocidade, dano crítico).
- Ladino: Adagas (ataque menor, velocidade, crítico, precisão; as mais rápidas). Garras (ataque médio, velocidade, dano crítico; rápidas). Espada Curta (ataque mais alto, dano crítico, penetração; mais lenta). Adaga de Aparar (um pouco de ataque, esquiva, crítico, bloqueio pequeno).
- Caçador: Arco (ataque alto, precisão, crítico; médio). Besta (ataque muito alto, penetração, dano crítico; lenta). Besta de Mão (ataque médio, velocidade, crítico; rápida). Aljava (ataque, velocidade, precisão).
- Mago: Cajado (ataque mágico muito alto, dano de habilidade, mana; lento). Varinha (ataque mágico médio, velocidade, precisão; rápida). Orbe (ataque mágico, crítico, mana, recuperação de mana).
- Clérigo: Báculo (ataque mágico alto, dano de habilidade, mana; lento). Sineta (ataque mágico médio, velocidade, cura; rápida). Livro (cura, mana, recuperação de mana).
- Bardo: Alaúde (ataque mágico alto, dano de habilidade, reforços; lento). Flauta (ataque mágico médio, velocidade, crítico; rápida). Trompa (ataque mágico médio, dano de habilidade, reforços; média). Pandeiro (reforços, velocidade, recuperação de mana).
- Habilidade usa o ataque da arma. Os números saem das medições de luta.
- Desde o nível 1 (dono, 31/12/2026: "precisa ser desde o nível mais baixo"): toda arma e todo acessório da lista existem na primeira faixa (nível 1) e em todas as outras, na primeira loja de Tresvias, no saque dos primeiros monstros e na fabricação. O personagem novo segue com a arma inicial de hoje e pode trocar já na primeira loja.
