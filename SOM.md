# Som do Valdera

Medieval e de fantasia, tocado por instrumento de madeira, corda, couro e metal. **Nada de bipe, nada de sintetizador, nada de
bateria moderna.** Todo som diz do que é feita a coisa: ferro, pedra, couro, palha, água.

## A regra

**Nada entra no jogo mudo.** O que se cria já vem com som, na mesma entrega. A ordem é sempre esta:

1. **Do que é feito e que barulho faz?** Bicho, gente, ferro, pedra, fogo; o que ele diz quando te vê, bate, apanha e cai.
2. **Já existe gravação que sirva?** Olhe em `src/assets/sons/indice.json`. Só reaproveite se for a mesma coisa (lobo serve pra lobo maior,
   mais grave; não serve pra raposa que ri).
3. **Não existe: procure uma de verdade** (ver "Efeitos são gravações") antes de dar a coisa por pronta. Nunca invente com sintetizador.
4. **Confira**: `npm run sons`. Ele também roda no `npm run build`: monstro, chefe, golpe de chefe (ou dois iguais no mesmo chefe), arma, habilidade, mapa ou masmorra sem som, gravação que
   falta ou gravação sem autor em `CREDITOS.md`, e **o jogo não é publicado**.


| Criou | O que tem que vir junto | Onde |
|---|---|---|
| Mapa | música própria (ou a de um mapa irmão, com motivo), vento, o que se ouve de dia e de noite, o piso | `MAPA` e `piso` em `src/game/sonoplasta.ts` |
| Acampamento seguro | o nome dele em `pouso`: toca a música de acampamento | `MAPA` |
| Masmorra | o ambiente dela; música só se a história pedir | `CAVERNA` em `sonoplasta.ts` |
| Monstro | uma família de voz e a afinação (gente e morto se resolvem sozinhos) | `FAMILIA` em `src/game/vozes.ts` |
| Bicho de corpo inédito | família nova, com as cinco falas: alerta, ataque, dor, morte e manso | `VOZ` em `vozes.ts` |
| Chefe | voz com tom só dele (gente também: linhas `homem` e `mulher`); a música de chefe já entra sozinha | `FAMILIA` em `vozes.ts` |
| Golpe de chefe | um som só dele, saído do que se vê cair ou brotar, com a batida na frente; golpe em série separa o que abre do que se repete | `DE_CHEFE` em `src/game/sons-chefes.ts` |
| Tipo de arma | com o que ela bate (corte, pancada, flecha ou magia); se atira, o som do disparo; se é de material ou jeito novo, gravação nova | `GOLPE` em `audio.ts`, `"auto-<arma>"` em `sons.ts` |
| Corpo de material novo | a pancada nele (carne, osso, pedra, metal, madeira, palha...) | `FEITO` em `vozes.ts`, `BATE` em `audio.ts` |
| Habilidade | receita própria, no tempo do gesto | `RECEITAS` em `src/game/sons.ts` |
| Coisa de cenário que faz barulho (fogo, água, oficina, bicho manso) | o som dela, vindo do lugar dela | `lugar` em `sonoplasta.ts`, `ambiente.ts` |
| Ofício de coleta | a ferramenta batendo (no instante do gesto, `BATIDA` em `clips.ts`), o ponto que se esgota e o que se faz no balcão | `colhe`, `esgota` e `fisga` em `audio.ts`, `fazReceita` em `Game.ts` |
| Janela, botão, item | os efeitos gerais já cobrem | `sfx` em `src/game/audio.ts` |

**Nada estridente.** Som de habilidade toca centenas de vezes por hora. Arco é corda e madeira, grave e curto; magia é sopro; igreja é sino baixo e coro, ouvidos
de dentro da nave. O corte de agudo, a entrada e o volume de cada um estão em `MACIO` (`tools/sons.py`); não suba o tom (`^`) de sino, harpa ou coro nas receitas.

**Casa em que se entra**: tabela `DENTRO` (`src/game/sonoplasta.ts`), uma linha por tipo: eco, o que se ouve do ofício e, se for o caso, música própria. A rua fica
abafada (22%), a porta range ao abrir e bate ao fechar, e o passo muda pro assoalho. O `npm run sons` confere.

## Efeitos são gravações

Espada, passo, bicho, fogo, água: **tudo é gravação de verdade**, de domínio público (CC0). Nenhum efeito é feito com oscilador ou ruído de
computador; tambor, sino, coro e harpa vêm dos mesmos instrumentos da música. Quem gravou cada um está em `CREDITOS.md`.

- **A pancada é seca.** O som começa na batida: nada de ar assobiando, gemido ou chiado antes dela. `seco()`, em `tools/sons.py`, corta tudo o
  que vem antes do golpe (som novo de pancada entra na lista `SECOS`). O vento da arma só existe quando o golpe **erra**.
- **Acertou, soa o alvo.** O golpe automático de perto não faz som ao armar: quem soa é a carne, o osso, a pedra ou o ferro atingido.
- **Nunca igual duas vezes seguidas.** Som que se repete muito tem de 3 a 5 versões, e o jogo ainda mexe um pouco no tom.
- **Ladino**: tudo curto e baixo, com gravações que já existiam (lâmina fina em tom alto, pano, vidro, corda). Nada de magia.
- **Bardo**: as frases (`al-…` no alaúde, `fl-…` na flauta) são tocadas pelos instrumentos da música e gravadas por
  `/usr/bin/python3 tools/sons.py bardo`, no compasso exato dos gestos de `coreo-bardo.ts`; mudou o tempo do gesto, mude o da frase. Ficam num pacote só dele,
  que as outras classes não baixam. A canção repete baixinho a cada 7 s de luta.
- **Som novo**: ache uma gravação CC0 (OpenGameArt ou FSD50K), ponha o corte em `tools/sons.json`, rode `python3 tools/sons.py`, que corta,
  mistura, nivela e grava os pacotes em `src/assets/sons/` (`geral`, `bichos`, `lugar` e `golpes`, os de chefe; cada um só é baixado quando precisa), e anote em `CREDITOS.md`.
  Só um som ou dois: `python3 tools/sons.py so nome nome` acrescenta (ou troca) esses e deixa os outros como estão, sem baixar o acervo inteiro.
  Outra licença, só com motivo e com o crédito junto.
- No código, um som é uma receita em texto: `"corte@.2*.8^.95"` é o som `corte`, aos 0,2 s, com 80% do volume e o tom 5% mais grave.

## A mesa

Três canais, cada um com o seu volume nas opções e na tela de início: **música**, **ambiente** e **efeitos** (`src/game/audio.ts`). O som tem
lugar: vem do lado certo e some com a distância. O navegador só deixa tocar depois do primeiro toque; com a página escondida, tudo para.

## Música

As partituras estão em `tools/partituras.py` e o estúdio que grava, em `tools/musica.py` (`/usr/bin/python3 tools/musica.py nome`). A
composição é nossa; os instrumentos são do banco FluidR3 GM (Frank Wen, licença MIT), e o jogo leva só a gravação pronta, em
`src/assets/musica/`. Cada faixa tem uns 90 segundos e emenda nela mesma. Lugar toca duas voltas e descansa de 35 a 60 segundos, e nesse
tempo sobra o ambiente. À noite e com luta por perto ela abaixa; com chefe acordado, entra a dele.

**Registro: grave e neutro.** A música é o fundo do lugar, não um solo no ouvido de quem joga. `registro` em `tools/musica.py` cuida disso em toda faixa: quatro semitons
abaixo do escrito, e a voz que ainda ficar acima do lá médio desce uma oitava e troca pelo irmão grave (flauta → clarinete, rabeca → viola, oboé → corne inglês, trompete →
trombone). Melodia e percussão ficam um passo atrás do colchão, e o brilho acima de 1,8 kHz é aparado. Escreva a partitura normalmente; os instrumentos da tabela abaixo são os
escritos, não os tocados.

O motivo lá-ré-mi-fá liga tudo: abre o menu em maior, aparece virado pra menor na Estrada e com raiva no chefe.

| Faixa | Onde toca | Ideia |
|---|---|---|
| `menu` | Tela de início | O tema: harpa e flauta, depois rabeca e trompa, e o coro no fim |
| `tresvias` | Cidade | Dança de feira em 6 por 8: flauta doce e rabeca se revezam, alaúde, pandeiro |
| `vale` | Vale do Trigal | Três por quatro calmo, de campo: harpa, flauta e oboé |
| `estrada` | Estrada Velha | Passo de marcha cansada: alaúde que não para, corne inglês e rabeca |
| `morro` | Morro dos Ogros | Canto de trabalho: o malho na pedra marca o tempo, fagote e violoncelo cantam grave |
| `baixada` | Baixada dos Corvos | A valsa do casamento de Clarice, com notas faltando. Sem sino: ele caiu |
| `brejo` | Brejo Fundo | Barcarola em 6 por 8, no balanço do remo: harpa, ocarina e viola. Os sapos são dois fagotes, um de cada lado da água, sempre fora do tempo |
| `altamonte` | Campos de Altamonte | A marcha da tropa que foi embora: uma trompa só, longe, e um tambor abafado. No meio volta o tempo bom, em maior, com rabeca e oboé, e a marcha acaba sem o último compasso |
| `acampamento` | Posto, Pouso, Porteira, Porto, Penhora e acampamento do caçador | Um alaúde na fogueira, e uma ocarina que passa |
| `serraria` | Serraria Velha | Trabalho que não acaba: a serra marca o compasso, o violoncelo carrega e a trompa do Simão chama de longe, dois longos e um curto, sem resposta |
| `casulos` | Casulos do Breu | Cantiga de ninar de quem está acordada há quarenta e três anos, cantada de boca fechada pra não acordar ninguém. Uma corda de arco dedilha, um coração bate a cada dois compassos, e a melodia nunca chega na última nota |
| `ferrovale` | Minas de Ferrovale | Canto de trabalho de quem gosta do trabalho: baixo teimoso de martelo, fagote torto de goblin e rabeca. No meio abre: é a cava vista de cima, com trompa e cordas, e alguma coisa grande lá embaixo |
| `floresta` | Floresta Funda | Valsa de quem anda devagar porque pesa: o contrabaixo é o passo de uma árvore, um pé e o outro quase atrasado, e em volta a madeira estala fora do tempo. Clarinete sozinho, flauta que responde de longe, e no meio a copa se abre com trompa, oboé e coro |
| `salinas` | Salinas Mortas | Canção de marujo cantada em terra seca: o balanço do casco continua, mas ninguém sai do lugar. Concertina que respira feito maré, viola dedilhada, o sino do porto fora da conta, e no meio o violino pedindo o mar de volta |
| `passo` | Subida do Passo | Quem sobe canta baixo. O berrante chama de longe, em duas notas, e o coro responde sem palavra; o violoncelo anda no passo de quem leva peso. No meio, o calor da cidade: rabeca e alaúde. No fim o berrante volta e ninguém responde |
| `garganta` | Garganta dos Saqueadores | Tropa que anda na hora do sol baixo: alaúde no grave, tambor de mão sem pressa e o violoncelo na nota do chão. A flauta de cana chama; no meio são quatro vozes, e na volta falta uma de cada vez |
| `castelo` | Castelo dos Desertores | A marcha de Altamonte, de quem voltou dela: em menor e devagar. O tambor da ronda bate trinta e seis compassos sem falhar, um clarinete assobia a marcha e esquece o fim, e de vez em quando se ouve uma trompa do outro lado do muro. Podia ser verdade |
| `pedreira` | Pedreira de Salgema | O hino que os mineiros cantavam no domingo, com o mar em cima. Agora quem canta são as estátuas, que decoraram de ouvido: a primeira volta é certa, na segunda cada frase acaba um tempo antes, e na última cada voz segue a do lado. Harmônio, coro grave, uma picareta que não perde o passo e a celesta de pingente batendo em pingente |
| `forte` | Forte dos Saqueadores | O tema da Garganta com sede: a mesma melodia, devagar, com buraco no lugar das notas que faltam. Cordas beliscadas pingam o tempo todo, uma gota de cada vez e nunca duas juntas. O coro dorme embaixo, e um tambor só marca a ordem unida. Na última volta a melodia vem inteira, com a harpa: é a água quem canta |
| `pocos` | Poços de Ferrovale | O canto de trabalho dos goblins, o mesmo de cima, só que cochichado: tem alguém dormindo. Contrabaixo que enche e esvazia de dois em dois compassos, que é a respiração dela. No meio ela canta pros ovos, no corne inglês, a mesma melodia mais lenta e virada do avesso. No fim, cinco gotas de cristal: ela conta. Faltam sete |
| `moinho` | Moinho Submerso | A valsa que a banda tocava no coreto na noite da cheia, lembrada devagar: caixinha de música, harpa e, lá no fundo, a tuba. A mó marca o tempo |
| `fortim` | Fortim Abandonado | Gente de longe: tambor de mão, saltério, escala de fora |
| `cripta` | Cripta da Vila Velha | Órgão baixo e vozes de homem, devagar, com notas que demoram a resolver. De longe, uma batida no bronze |
| `esconderijo` | Esconderijo dos Bandidos | Ponta de pé: corda beliscada, fagote sonso e um cravo que conta moeda |
| `mina` | Mina do Corvo | Quase nada: bordão, vozes longe e uma harpa que se perde no escuro |
| `chefe` | Luta com chefe | Tambor grande, cordas batidas, trompas e coro |

Grutas e Celeiro não têm música: são goteira, pedra, madeira que range e rato. Vinhetas curtas tocam por cima: subir de nível, missão aceita,
missão cumprida, achado raro, chefe derrotado, morte e primeira chegada a um mapa.

## Gente
`sfx.social`: `convite` (papel e um sino baixo), `entrou` e `saiu` (tambor), `moeda` (troca e venda), `fecha` (a barraca), `dado` (três batidas de madeira) e
`carta` (sussurro). Nenhum toca duas vezes em 0,2 s.

## Montaria
`sfx.montaria` tem quatro tempos: `chama` (relincho e galope chegando), `sobe` (couro da sela e um bufo), `desce` e `cai` (derrubado). No chão, o
passo do herói vira `sfx.casco`: dois cascos por passada, no som do piso em que ele está.

## Voo de grifo

`sfx.monta` (couro da sela e pio), `sfx.asa` (uma por batida, no ponto mais baixo da asa), `sfx.asas` (o vento da decolagem, da nuvem e da chegada),
`sfx.pousa` (garras no estrado) e `sfx.grifo` (o pio de quem está descansando no poleiro). Lá em cima o vento de fundo cresce e as folhas somem (`alto`, em `sonoplasta.ts`).
Tudo com gravação que o jogo já tinha.
