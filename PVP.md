# Gente contra gente

Como um jogador luta contra outro. O **duelo** já existe. As **facções** e os **mapas de PK aberto** são plano: o que ainda depende de decisão está no fim.
As regras de luta moram em `src/sim/pvp.ts`; quem pode bater em quem é decidido num lugar só, a função `hostil`.

## Como funciona por dentro

Toda habilidade do jogo mira num monstro. Cada jogador ganha um **vulto**: um "monstro" que é ele mesmo, lido ao vivo (lugar, vida, defesa), e que só
aparece como alvo pra quem é rival dele. Assim as oito classes lutam entre si com as mesmas habilidades, sem uma segunda versão de cada uma.
Tudo é decidido no servidor. Facção, guerra de guilda e mapa aberto entram mudando só `hostil`.

## Duelo (já existe)

- **Chamar:** clique no jogador e escolha **Duelo**. Ele recebe o convite. Precisa estar a até 12 quadrados, vivo, fora de luta e de outro duelo.
- **Começo:** contagem de 3 segundos, e cada um já fica mirado no outro.
- **Fim:** perde quem fica sem vida, quem se afasta mais de 22 quadrados ou quem desiste. Depois de 3 minutos é empate.
- **Ninguém morre:** quem perde continua de pé, com 30% da vida. Não se perde XP, ouro nem item.
- **Vitórias** ficam contadas no personagem, e quem está perto vê quem venceu.
- **Força:** no duelo o dano vale 40% do normal, a cura 45%, e atordoar, prender e atrasar duram a metade. Cada classe tem um ajuste próprio, medido
  em lutas de todas contra todas (níveis 20 e 40): metade dos duelos acaba em até 30 segundos, e cada classe ganha de 39% a 64%.
  `npm run arena` mede de novo.
- Lutar contra gente não treina atributo.

## Facções (plano)

- **Nível 16**, por uma missão em Tresvias. Antes disso ninguém ataca nem é atacado fora de duelo.
- **Dois lados**, cada um com um nome só, próprio, que não é nome de lugar do mapa. Falta escolher o par; sugestões: **Valkar e Ildren**, **Morvane e
  Solenar**, **Dravok e Lioren**. Dois e não três: com pouca gente, três lados ficam vazios.
- **Em cima da cabeça**, de cima pra baixo: facção (com o brasão dela), guilda, nome. Todo mundo vê de que lado cada um é.
- Cor do nome: aliado em azul, inimigo em vermelho.
- **Tresvias é neutra:** barracas, troca e amizade valem entre os dois lados.

## O ouro do leilão
O leilão já guarda tudo que cobra (`Central.cofreLeilao`). Quando houver facções, a que estiver dominando reparte uma parte por dia entre os seus, como recompensa de quem entrou naquele dia. Falta decidir a parte e a hora da virada.

## Mapas
A regra de cada mapa mora em `REGRA_MAPA` (`src/sim/pvp.ts`): `seguro`, `disputado` ou `aberto`. A placa de chegada, o escudo do minimapa e o aviso na conversa já leem dali. Hoje todos são `seguro`.


| Tipo | Onde | Regra |
|---|---|---|
| **Seguro** | Cidades, vilarejos e o Vale do Trigal | Ninguém ataca ninguém. Só duelo |
| **Disputado** | Os mapas a partir do nível 16 | Inimigo de facção pode ser atacado a qualquer hora |
| **Aberto** | Mapas de nível alto e a Marca de Cinza | Qualquer um pode ser atacado, menos grupo e guilda |

Avisos: o nome do mapa muda de cor na entrada. Quem acaba de chegar, de renascer ou de pousar tem 10 segundos de proteção, que somem se atacar.

## Morrer pra outro jogador

- Não tira XP. Quem morre acorda na pedra marcada, como sempre.
- Quem vence ganha **honra**, e menos a cada vez que derruba a mesma pessoa no mesmo dia. Bater em alguém 8 níveis abaixo não dá honra nenhuma.
- **Reputação.** Derrubar quem não reagiu tira reputação; ela volta aos poucos, com o tempo jogado e derrubando gente de reputação ruim. Quanto mais
  negativa, mais se perde ao morrer pra outro jogador, e a partir de Procurado os guardas batem:

| Reputação | Nome | O que cai quando ele morre |
|---|---|---|
| 0 ou mais | cor normal | nada |
| Suspeito | laranja | 1 item da mochila |
| Procurado | vermelho | 2 a 3 da mochila |
| Carrasco | vermelho escuro | 4 a 6 da mochila, e 1 chance em 4 de cair uma peça vestida |
| Maldito | preto e vermelho | metade da mochila e 1 peça vestida, com certeza |

- O que cai fica no chão, e quem o derrubou tem a prioridade. Item de missão nunca cai.

## O que falta decidir

1. ~~O par de nomes das facções.~~ Escolhido pelo dono: **Dravok** e **Lioren**.
2. Guilda de uma facção só, e grupo misturado só nas masmorras especiais: proposta feita, sem objeção até agora.
3. Trocar de lado uma vez a cada 30 dias, perdendo a honra: idem.

## O que vale contra jogador

Tudo: toda passiva e toda mecânica de classe. `npm run arena` mede cada uma em duelo, com e sem ela ("toda passiva e toda mecânica de classe vale contra jogador"). Passiva nova entra nessa prova.

- **Alvo de habilidade é `alvos`, nunca `mobs`.** `mobs` é só monstro. A onda do Ímpeto, as reações do Mago e a peçonha olhavam só pra `mobs`, e em gente não faziam nada.
- **Escudo bloqueia golpe de gente** (`bloqueio`), e com isso a Fé no Escudo do Paladino cura.
- **Precisão tem régua própria** (`PVP.mira`). A de um jogador é feita pra acertar monstro: sem a régua todo golpe em gente acertava 98%, e esquiva, couro e as passivas de couro não valiam nada.
- **Desprevenido**: rival de costas, atordoado, ou que apanha de quem acabou de sair das sombras.
- **Na tela**: brechas, mira, marca de elemento, tontura, veneno e corrente aparecem no rival como num monstro (`sinais` e `marcas`, em `Game.ts`).
- **Força por classe em dois níveis** (`PVP.classe`, no 20 e no 40): uma só deixava o Mago ganhando 75% no 20 e 20% no 40. Mexeu em defesa, precisão ou passiva, meça de novo.
- **Sangue Quente** (cura ao abater): cura ao vencer o duelo.
