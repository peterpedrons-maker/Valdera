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

### Números de partida, no nível 20 (entre parênteses, o ataque de hoje)
- Guerreiro: Montante 110 (100) e dano crítico; Daikatana 95 (89), velocidade e penetração; Espada Longa 82 e precisão + Broquel: defesa, vida e 8% de bloqueio.
- Paladino: Martelo de Guerra 112 e penetração; Espada 91 (91) e velocidade; Maça 100 (100) e vida; Escudo: defesa e 14% de bloqueio (como hoje).
- Bárbaro: Machado 118 (110) e dano crítico; Machados Gêmeos 98 (98) e velocidade; Machado de Mão 86 e precisão + Machadinha: ataque e chance de crítico.
- Ladino: Adagas 75 (75) e velocidade; Garras 88 (85) e penetração; Espada Curta 72 e dano crítico + Adaga de Aparar: esquiva e chance de crítico.
- Caçador: Arco 88 (86) e chance de crítico; Besta 104 (95) e penetração; Besta de Mão 76 e velocidade + Aljava: precisão e dano crítico.
- Mago: Cajado 114 (106) e dano de habilidade; Varinha 88 (98 com o orbe) e velocidade + Orbe: mana, recuperação de mana e chance de crítico.
- Clérigo: Báculo 100 (94) e dano de habilidade; Sineta 80 (86 com o livro) e precisão + Livro: força de cura e mana.
- Bardo: Alaúde 106 (100) e dano de habilidade; Flauta 91 (91) e velocidade; Trompa 82 e vida + Pandeiro: força dos reforços e mana.
