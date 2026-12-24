# Som do Valdera

Medieval e de fantasia, tocado por instrumento de madeira, corda, couro e metal. **Nada de bipe, nada de sintetizador que se note, nada de
bateria moderna.** Todo som diz do que é feita a coisa: ferro, pedra, couro, palha, água.

## A regra

**Nada entra no jogo mudo.** O que se cria já vem com som, na mesma entrega:

| Criou | O que tem que vir junto | Onde |
|---|---|---|
| Mapa | música própria (ou a de um mapa irmão, com motivo), vento, o que se ouve de dia e de noite, o piso | `MAPA` e `piso` em `src/game/sonoplasta.ts` |
| Acampamento seguro | o nome dele em `pouso`: toca a música de acampamento | `MAPA` |
| Masmorra | o ambiente dela; música só se a história pedir | `CAVERNA` em `sonoplasta.ts` |
| Monstro | uma família de voz e a afinação (gente e morto se resolvem sozinhos) | `FAMILIA` em `src/game/vozes.ts` |
| Bicho de corpo inédito | família nova, com as cinco falas: alerta, ataque, dor, morte e manso | `VOZ` em `vozes.ts` |
| Chefe | usa a música de chefe; o corpo dele tem voz como qualquer outro | nada a fazer |
| Habilidade | receita própria, no tempo do gesto | `SONS` em `src/game/sons.ts` |
| Coisa de cenário que faz barulho (fogo, água, oficina, bicho manso) | o som dela, vindo do lugar dela | `lugar` em `sonoplasta.ts`, receita em `COISAS` de `ambiente.ts` |
| Janela, botão, item | os efeitos gerais já cobrem | `sfx` em `src/game/audio.ts` |

Depois de mexer em voz, ambiente, passo ou pancada, rode `tools/volumes.mjs` (com o `npm run dev` ligado): ele mede cada um e grava em
`src/game/acerto.json` quanto subir ou descer pra todos ficarem no volume da sua categoria.

## A mesa

Três canais, cada um com o seu volume nas opções e na tela de início: **música**, **ambiente** e **efeitos** (`src/game/audio.ts`). O som tem
lugar: vem do lado certo e some com a distância. O navegador só deixa tocar depois do primeiro toque; com a página escondida, tudo para.

## Música

As partituras estão em `tools/partituras.py` e o estúdio que grava, em `tools/musica.py` (`/usr/bin/python3 tools/musica.py nome`). A
composição é nossa; os instrumentos são do banco FluidR3 GM (Frank Wen, licença MIT), e o jogo leva só a gravação pronta, em
`src/assets/musica/`. Cada faixa tem uns 90 segundos e emenda nela mesma. Lugar toca duas voltas e descansa de 35 a 60 segundos, e nesse
tempo sobra o ambiente. À noite e com luta por perto ela abaixa; com chefe acordado, entra a dele.

O motivo lá-ré-mi-fá liga tudo: abre o menu em maior, aparece virado pra menor na Estrada e com raiva no chefe.

| Faixa | Onde toca | Ideia |
|---|---|---|
| `menu` | Tela de início | O tema: harpa e flauta, depois rabeca e trompa, e o coro no fim |
| `tresvias` | Cidade | Dança de feira em 6 por 8: flauta doce e rabeca se revezam, alaúde, pandeiro |
| `vale` | Vale do Trigal | Três por quatro calmo, de campo: harpa, flauta e oboé |
| `estrada` | Estrada Velha | Passo de marcha cansada: alaúde que não para, corne inglês e rabeca |
| `morro` | Morro dos Ogros | Canto de trabalho: o malho na pedra marca o tempo, fagote e violoncelo cantam grave |
| `baixada` | Baixada dos Corvos | A valsa do casamento de Clarice, com notas faltando. Sem sino: ele caiu |
| `acampamento` | Posto, Pouso, Porteira e acampamento do caçador | Um alaúde na fogueira, e uma ocarina que passa |
| `fortim` | Fortim Abandonado | Gente de longe: tambor de mão, saltério, escala de fora |
| `mina` | Mina do Corvo | Quase nada: bordão, vozes longe e uma harpa que se perde no escuro |
| `chefe` | Luta com chefe | Tambor grande, cordas batidas, trompas e coro |

Grutas e Celeiro não têm música: são goteira, pedra, madeira que range e rato. Vinhetas curtas tocam por cima: subir de nível, missão aceita,
missão cumprida, achado raro, chefe derrotado, morte e primeira chegada a um mapa.
