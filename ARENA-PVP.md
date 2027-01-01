# Arena de PvP

Em construção desde 01/01/2027, com o ok do dono. **Por enquanto livre pra qualquer nível**, sem mínimo nem limite de diferença ("deixa livre qualquer level por enquanto, pra irmos testando"): `ARENA.nv` e `ARENA.dif` em `src/sim/social/arena.ts`.

Pedidos do dono, 31/12/2026: "E a arena de pvp? Cria até mesmo com sistema de ranking e tals."; "PvP 1v1 e 2v2 com menu próprio e fila de onde o jogador estiver, tudo instanciado".

**Menu próprio** (botão no menu e tecla): Jogar, Ranking, Prêmios, Histórico. Nada de misturar com a janela Social nem com a busca de masmorra.

**Fila:** de qualquer lugar do mundo, menos dentro de masmorra ou no meio de luta. 1v1 sozinho. 2v2 sozinho (o jogo acha a dupla) ou com uma pessoa do grupo. Dá pra continuar caçando
enquanto espera. Achou: aviso com som e 20 segundos pra aceitar. Quem recusa ou não responde sai da fila por 2 minutos, e o outro volta pro começo dela.

**A luta:** cópia só dos jogadores, num pátio fechado, chão plano e quatro colunas pra quebrar a visão. 5 segundos de contagem com todo mundo solto na sua ponta, vida e mana cheias, recargas zeradas.
Melhor de três rodadas de até 2 minutos; acabou o tempo, vence quem perdeu menos vida em porcentagem. Poção fica com a recarga longa que já existe em luta contra gente; comida e tônico não valem.
Ninguém perde nada ao morrer. No fim cada um volta pro lugar exato onde estava.

**Nível e equipamento:** a partir do 10. A fila junta por pontos e por nível, até 5 de diferença. O reforço do equipamento conta só até +6 dentro da arena, pra vencer quem joga melhor.

**Pontos e ligas** (1v1 e 2v2 separados): todo mundo começa em 1000. Ganhar de quem tem mais pontos vale mais. Cinco primeiras lutas valem o dobro, pra cada um chegar logo no seu lugar.

| Liga | Pontos |
|---|---|
| Bronze | até 1099 |
| Prata | 1100 |
| Ouro | 1250 |
| Rubi | 1400 |
| Lenda | os 10 primeiros, acima de 1550 |

**Temporada** de um mês. No fim os pontos voltam metade do caminho até 1000.

**Prêmios** (nada que deixe mais forte e nada de ouro de graça): Marcas da Arena por luta, mais pra quem vence, com limite por dia. Trocam por capas, molduras de retrato, cor de nome e montaria da
arena. No fim da temporada, título pela liga e um brilho só dos 10 primeiros. Aparece no ranking e na conquista.

**Contra trapaça:** a mesma pessoa só vale pontos três vezes por dia contra você; sair no meio conta como derrota; queda de internet tem 30 segundos pra voltar.
