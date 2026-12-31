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

### Atributos, do jeito simples que o dono pediu (31/12/2026)
"Uma montante ter um ataque mais alto, e uma espada ter dano menor e mais velocidade de ataque, por exemplo, e escudo dar defesa."
- Duas mãos: ataque alto, golpe lento. A segunda arma de duas mãos da classe (Daikatana, Machados Gêmeos, Garras ou Adagas, Arco, Flauta) fica no meio: um pouco menos ataque, um pouco mais rápida.
- Uma mão: ataque menor, golpe rápido. A Maça é a de uma mão mais pesada e lenta.
- Mão esquerda, um papel por peça: Escudo, defesa e bloqueio. Broquel, defesa. Machadinha, ataque. Adaga de Aparar, esquiva. Aljava, precisão. Orbe, mana. Livro, cura. Pandeiro, força dos reforços.
- Exemplo no nível 20: Montante 110 a cada 1,7 s; Espada Longa 80 a cada 1,35 s; Broquel com defesa. Habilidade usa o ataque da arma, então a de duas mãos bate mais forte nelas.
- Desde o nível 1 (dono, 31/12/2026: "precisa ser desde o nível mais baixo"): toda arma e todo acessório da lista existem na primeira faixa (nível 1) e em todas as outras, na primeira loja de Tresvias, no saque dos primeiros monstros e na fabricação. O personagem novo segue com a arma inicial de hoje e pode trocar já na primeira loja.
