# Gente contra gente

Como um jogador luta contra outro. O **duelo**, as **facções** e os **mapas de PvP** estão no jogo.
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
  em lutas de todas contra todas (níveis 20 e 40): metade dos duelos acaba em até 30 segundos, e cada classe ganha de 46% a 55%, medido em mais de 2 mil lutas por nível.
  `npm run arena` mede de novo.
- Lutar contra gente não treina atributo.

## Facções

Dados em `src/sim/faccoes.ts`, a guerra pelas terras em `src/sim/social/guerra.ts`, a regra de cada lugar em `src/sim/regra-mapa.ts`, a janela em `src/ui/Faccao.tsx` (tecla Y) e a prova em `npm run guerra`.

- **Dravok** (brasa: a coroa partida sobre a bigorna, quer soldar o império) e **Lioren** (mar: a estrela de navegar, não quer coroa nenhuma). Dois e não três: com pouca gente, três lados ficam vazios.
- **A escolha é no nível 16**, na janela da Facção, que abre sozinha uma vez por dia em hora calma até a pessoa escolher. Sem lado: não é atacado em terra disputada, e também não ganha honra, soldo nem o bônus de experiência.
- **Em cima da cabeça**, de cima pra baixo: facção (brasão, nome e patente), guilda, nome. Aliado em azul, inimigo em vermelho. Reputação ruim aparece escrita.
- **Um lado só** por guilda (quem escolhe é o Mestre ou um Oficial; o resto segue) e por grupo. Os dois lados só se misturam nas masmorras de grupo, pela fila. Troca, barraca, amizade e sussurro valem entre os dois.
- **Trocar de lado**: 30 dias depois de jurar, e a honra volta a zero.
- **Conversa**: canal da facção, `/f`.

## Mapas

| Tipo | Onde | Regra |
|---|---|---|
| **Seguro** | Vale do Trigal, Estrada Velha e toda masmorra | Ninguém ataca ninguém. Só duelo |
| **Disputado** | Do Morro dos Ogros a Ferrovale | O outro lado ataca, do nível 16 em diante |
| **Aberto** | Subida do Passo e Garganta dos Saqueadores | Qualquer um do nível 16 em diante, menos grupo e guilda |

- **Zona de paz**: cidades e vilarejos inteiros (até o último morador, com folga) e as bocas de passagem. O selo do minimapa fica verde.
- **Quem apanhou devolve por 10 segundos**, mesmo que o outro corra pra cidade. Só ele devolve.
- **Proteção de chegada**: 10 segundos ao chegar, acordar ou pousar; 4 ao ser levantado. Some se atacar.
- **Golpe em área** só pega quem é inimigo de fato: o outro lado, o procurado, quem está brigando com você ou quem você mirou. Num mapa aberto, quem só está passando não apanha sem querer; pra atacar há o botão Atacar.
- **Em briga com gente** (8 segundos desde o último golpe, e no duelo): a cura rende 45% e a poção tem a recarga da masmorra de grupo (30 s de vida, 12 de mana). Senão ninguém cai nunca. Acabou a briga, volta a 1,5 s.
- **Sair do jogo no meio da briga conta como cair.** Servidor reiniciando, não.

## Morrer pra outro jogador

- Não tira experiência. Quem cai acorda na cidade ou no vilarejo, com proteção.
- **Honra** só contra o outro lado: 20 no mesmo nível, até 30 contra quem é maior. A mesma pessoa vale metade, um quarto e nada no mesmo dia. Quem está 8 níveis abaixo não vale nada. O grupo que estava ali leva metade. Ela dá a patente: Aspirante, Sentinela (100), Vanguarda (350), Estandarte (900), Tenente (2.000), Comandante (4.500), Marechal (9.000).
- **Reputação** (0 é limpa, mínimo −800): derrubar inimigo que não reagiu, −10; alguém sem ser inimigo que não reagiu, −40; quem está 8 níveis abaixo, −40; insistir na mesma pessoa, mais 15 a cada vez. Derrubar gente de nome sujo, +15. Volta 20 por hora jogada.

| Reputação | Nome | O que cai quando morre pra jogador |
|---|---|---|
| até −29 | nome limpo | nada |
| −30 | Suspeito | 1 item da mochila |
| −100 | Procurado | 2 a 3 da mochila. Perde a zona de paz, e o próprio lado pode caçar |
| −250 | Carrasco | 4 a 6 da mochila, e 1 chance em 4 de cair uma peça vestida |
| −500 | Maldito | metade da mochila e uma peça vestida, com certeza |

- O que cai fica numa sacolinha; quem derrubou (e o grupo) tem a vez, e depois é de quem passar.

## As terras e o soldo

- Cada uma das dez terras disputadas ou abertas soma pontos por lado: 1 por inimigo, 20 por líder, 40 por chefe de campo e 3 por ponto de honra ganho ali. O lado com menos gente ganha até 1,5 vez por ponto.
- **À meia-noite** (relógio do servidor) cada terra fica com quem juntou mais nela. Quem tem mais terras reparte **25% do cofre do leilão** entre os seus que lutaram naquele dia, em partes iguais, até 150 de ouro vezes o nível de cada um. O soldo espera na janela.
- **Experiência**: 5% a mais em terra de guerra pra quem tem lado, 10% se a terra é do lado dele.

## O que vale contra jogador

Tudo: toda passiva e toda mecânica de classe. `npm run arena` mede cada uma em duelo, com e sem ela ("toda passiva e toda mecânica de classe vale contra jogador"). Passiva nova entra nessa prova.

- **Alvo de habilidade é `alvos`, nunca `mobs`.** `mobs` é só monstro. A onda do Ímpeto, as reações do Mago e a peçonha olhavam só pra `mobs`, e em gente não faziam nada.
- **Escudo bloqueia golpe de gente** (`bloqueio`), e com isso a Fé no Escudo do Paladino cura.
- **Precisão tem régua própria** (`PVP.mira`). A de um jogador é feita pra acertar monstro: sem a régua todo golpe em gente acertava 98%, e esquiva, couro e as passivas de couro não valiam nada.
- **Desprevenido**: rival de costas, atordoado, ou que apanha de quem acabou de sair das sombras.
- **Na tela**: brechas, mira, marca de elemento, tontura, veneno e corrente aparecem no rival como num monstro (`sinais` e `marcas`, em `Game.ts`).
- **Golpe de perto alcança dois quadrados contra gente** (`PERTO_GENTE`, em `tiles.ts`; dono, 02/01/2027: "um guerreiro não consegue, um bárbaro não consegue"). Quem corre está sempre um passo à frente, e o golpe nem começava. Vale pro automático e pra habilidade num alvo só; contra monstro continua colado. Saiu, acerta mesmo que a pessoa ande, e a esquiva vale igual. Medido com um arqueiro correndo em roda sem parar: o Bárbaro acertava 0,1 golpe em 10 segundos, e passou a 2,7.
- **Força por classe em dois níveis** (`PVP.classe`, no 20 e no 40): uma só deixava o Mago ganhando 75% no 20 e 20% no 40. Mexeu em defesa, precisão ou passiva, meça de novo.
- **Sangue Quente** (cura ao abater): cura ao vencer o duelo.
