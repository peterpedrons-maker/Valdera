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
- **Dois lados**, os que a história já tem: a **Coroa de Altamonte** e a **Liga de Ferrovale**. Dois e não três: com pouca gente, três lados ficam vazios.
- Cor do nome: aliado em azul, inimigo em vermelho. O brasão da facção fica junto do nome.
- **Tresvias é neutra:** barracas, troca e amizade valem entre os dois lados.

## Mapas

| Tipo | Onde | Regra |
|---|---|---|
| **Seguro** | Cidades, vilarejos e o Vale do Trigal | Ninguém ataca ninguém. Só duelo |
| **Disputado** | Os mapas a partir do nível 16 | Inimigo de facção pode ser atacado a qualquer hora |
| **Aberto** | Mapas de nível alto e a Marca de Cinza | Qualquer um pode ser atacado, menos grupo e guilda |

Avisos: o nome do mapa muda de cor na entrada. Quem acaba de chegar, de renascer ou de pousar tem 10 segundos de proteção, que somem se atacar.

## Morrer pra outro jogador

- Não tira XP. Quem morre acorda na pedra marcada, como sempre.
- Quem vence ganha **honra**, e menos a cada vez que derruba a mesma pessoa no mesmo dia. Bater em alguém 8 níveis abaixo não dá honra nenhuma.
- **Mapa aberto:** derrubar quem não reagiu deixa o nome **vermelho** por um tempo. Nome vermelho pode ser atacado por todos, os guardas batem nele, e
  ao morrer larga um item da mochila no chão (nunca o que está vestido).

## O que falta decidir

1. Os dois lados: Coroa de Altamonte e Liga de Ferrovale, ou outros?
2. Pode ter gente de facções diferentes na mesma guilda e no mesmo grupo?
3. Dá pra trocar de facção depois?
4. Quem morre num mapa aberto perde alguma coisa, ou só quem está de nome vermelho?
