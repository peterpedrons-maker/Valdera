# Valdera

MMO oldschool em quadrados (câmera fixa de cima, tudo anda de quadrado em quadrado), por enquanto para um jogador, em Three.js + React + Vite +
TypeScript. Tudo é feito por código: modelos, texturas e animações. A música é composta aqui e gravada com instrumentos do banco livre FluidR3; os efeitos sonoros são gravações reais de domínio público (`CREDITOS.md`). Nasceu em `peterpedrons-maker/dungeon-depths`
(`apps/valdera-classico`) e agora mora aqui: **trabalhe só neste repositório**.

- `npm install`, depois `npm run dev` (porta 8085). Conferir tipos: `npx tsc --noEmit -p tsconfig.app.json`.
- **Publicação**: cada push no `main` publica o jogo pelo GitHub Pages (`.github/workflows/deploy.yml`). O `base` do Vite é relativo.
- História, nações e economia: `DESIGN-MMO.md` (onde discordar, valem o `REGRAS.md` e o `MUNDO.md`).

## REGRA CRUCIAL: o jogo nunca pode derrubar o navegador nem o Windows

Vale acima de prazo, de beleza e de qualquer outra regra daqui. Já aconteceu duas vezes: uma congelou e reiniciou o PC, a outra fechou a porta do
jogo pra todo mundo com Windows.

1. **Nada vai pro ar sem abrir no Windows.** `.github/workflows/windows.yml` entra no jogo em Windows de verdade, com todas as classes e mapas,
   todas as masmorras, todos os chefes e também no Firefox, e usa todas as habilidades no gráfico Alto procurando borrão preto. Falhou um, não publica. **Nunca desligar, pular nem afrouxar esse teste pra publicar.**
2. **Conteúdo novo entra no teste no mesmo commit**: mapa e classe ganham linha na lista do `windows.yml`; masmorra e chefe entram sozinhos.
3. **Mudança em programa de vídeo, material, luz ou carregamento** passa primeiro num ramo `conserto-*`, que roda o teste sem publicar.
4. **Limites**: função de programa de vídeo com até duas saídas (`npm run video` barra), corpo até 6 milhões de pontos (`npm run corpos` barra), nada
   montado de uma vez nem pela primeira vez no meio do jogo, memória medida antes e depois. O resto está no VISUAL.md, seção 13.
5. **Passar no Linux não prova nada** sobre o Windows. Se um jogador contar que caiu, isso vem antes de qualquer outro trabalho: reproduzir no
   Windows, achar a causa, consertar e deixar um teste que pegue aquilo de novo.

## Como o projeto é organizado

As regras ficam em `src/sim/tiles.ts` (TypeScript puro, sem Three.js: ocupação de quadrados, A*, alvo e golpe automático, IA,
corpos com saque, renascimento), as 8 classes (`data/classes.ts`, REGRAS.md 10b): habilidades (prontas até o nível 40), caminhos e treino em `src/sim/data/skills.ts` (Guerreiro e Paladino) e `skills-outras.ts` (Caçadora, Bárbaro e Mago) e `skills-suporte.ts` (Clérigo, Bardo e Ladino; molde em `skills-molde.ts`), moradores/lojas/missões em `src/sim/data/people.ts`, refino/encaixes/gravação em `src/sim/craft.ts`, acessórios e materiais em `src/sim/data/extras.ts`, armazém da conta em `src/sim/vault.ts` (balcões em `src/ui/Craft.tsx`).
`src/game/Game.ts` só desenha e lê a entrada (teleobjetiva quase ortográfica, dia e noite, recorte do que tapa o personagem),
a colisão sai do próprio desenho (`src/game/solid.ts`: o que é sólido na altura do corpo fecha o quadrado; enfeite pisável leva `userData.soft`),
golpes do jogador: gesto em `src/game/coreo.ts` (coreógrafo: passos → corpo inteiro a 40 poses/s) com `coreo-<classe>.ts`, efeito em `golpes-heroi.ts` (peças em `fx-heroi.ts`) e som em `sons.ts`, um de cada por habilidade (VISUAL.md, seção 12),
`src/game/shots.ts` desenha o que voa e o que fica fincado (flechas, magias, totem, armadilha), roupas da Caçadora, do Bárbaro e do Mago em `src/game/gear-outras.ts`, a segunda arma de cada classe (daikatana, maça, machados gêmeos, besta, varinha com orbe) em `src/game/armas.ts`,
`src/game/hero.ts` é o personagem e `src/game/doll.ts` o mesmo personagem fora do mundo (retrato e janela de equipamento). Interface em
`src/ui/` (`kit.tsx` peças, `Hud.tsx` o que fica na tela, `Windows.tsx` janelas, `Skills.tsx` a de habilidades) montada em `src/App.tsx`: molduras esculpidas por
`tools/interface.py`, ícones fotografados dos modelos por `tools/icones.mjs` (rodar de novo ao criar item, recurso, monstro ou morador). **Ofícios (coleta, ferramentas, runas, poções): siga `OFICIOS.md`** — dados em `src/sim/data/oficios.ts`, regras em `src/sim/coleta.ts`, desenho em `src/game/coleta.ts`, telas em `src/ui/Oficios.tsx`; mapa novo ganha linhas em `REGIOES`.

- **Regras do personagem (atributos, treino, habilidades, ritmo, números): siga `REGRAS.md`**.

- **Plano do nível 1 ao 100 (faixas de equipamento, regiões, monstros, masmorras, ordem de trabalho): siga `MUNDO.md`; monstros por mapa em `BESTIARIO.md`**.

- **Equipamento feito à mão e armas lendárias** (`OFICIOS.md`, seções 5 a 7): linhas, lendárias e passos do despertar em `src/sim/data/fabrico.ts`; receitas geradas em `oficios.ts` (`equipamento`), sorteio em `loot.ts` (`fabrica`, `lendaria`), despertar em `craft.ts`, poder da arma em `Character.poder` + `tiles.ts`; roupas em `src/game/trajes-feitos.ts`, armas nas variantes 41 a 47 de `oficina-armas.ts`. Nada disso entra no sorteio comum (`EQUIP_TPLS`).
- **Tiers de cima dos ofícios: ainda só no desenho (`OFICIOS.md`).** Fera nova com pelo ou escama entra em `FERAS` (`oficios.ts`). 

- **Monstros dos mapas**: dados em `src/sim/data/bestiario.ts` (raros incluídos), golpes e manias em `src/sim/bicho.ts`, corpos em `src/game/bichos/` (bichos e coisas) e `src/game/pessoas.ts` (gente e mortos-vivos, com `gear-inimigos.ts`), poças e efeitos no jogador em `src/game/perigo.ts`. Chefes: dados e fases em `src/sim/data/chefes.ts`, uma pose por golpe em `src/game/bichos/chefes-gente.ts` e `chefes-feras.ts` (estes também com o corpo); os humanos vestem o corpo do personagem (`src/game/corpo-heroi.ts`, figurino em `figurinos.ts`, armas em `armas-chefes.ts`), objetos dos golpes em `src/game/golpes-fx.ts`. Escultura dos bichos (pele em degradê, pelo, pena, cristal, braço aberto): `src/game/bichos/esculpe.ts`, `pelo.ts`, `pele.ts`; receita em VISUAL.md, seção 5. Feras do Vale em `src/game/bichos/vale.ts`. Marca de cada raro em `src/game/bichos/enfeites.ts` (bichos) e no fim de `pessoas.ts` (gente). O mesmo item veste diferente por classe: `src/game/gear-classe.ts`. Roupas do nível 12 ao 40: moldes em `src/game/oficina.ts`, trajes (conjuntos e faixas) em `src/game/trajes.ts`; armas de faixa, masmorra e covil por tema em `src/game/oficina-armas.ts`; conjuntos e bônus em `src/sim/data/conjuntos.ts`.

- **Capital, cidade menor e vilarejo**: o que cada tamanho tem (e não tem) está na tabela de MUNDO.md; toda cidade nova segue. Viagem rápida de grifo: `src/sim/data/voo.ts` (poleiros e preços) e `src/game/voo.ts` (cena); tratador em `people.ts` com `viagem: voa(...)`.
- **Casas em que se entra** (em todas as cidades e no Recanto das Ervas): planta em `src/sim/data/casas.ts`, fachada e abrir/sumir telhado em `src/game/casas.ts`, móveis em `src/game/interiores.ts`, dois andares com escada que se sobe andando (`cima` na planta), som em `DENTRO` (`sonoplasta.ts`). Regras em VISUAL.md, seção 3. Lojista fica atrás do balcão, dentro de casa.
- **Mapas ao ar livre**: Vale (`data/vale.ts` + `src/game/world.ts` + `village.ts` + `vale-marcos.ts`; 960 m de lado, os outros 780; Tresvias em medidas locais + `CIDADE_Z`), Estrada Velha (`data/estrada.ts` + `src/game/estrada.ts` + `estrada-marcos.ts`) e Morro dos Ogros (`data/morro.ts` + `src/game/morro.ts` + `morro-marcos.ts`) e Baixada dos Corvos (`data/baixada.ts` + `src/game/baixada.ts` + `baixada-marcos.ts`) e Mata do Breu (`data/breu.ts` + `src/game/breu.ts` + `breu-marcos.ts`) e Brejo Fundo (`data/brejo.ts` + `src/game/brejo.ts` + `brejo-marcos.ts`, água de verdade: `agua` em metros pra dentro, `fundo` bloqueia, `tabua` é passagem, e o que boia é montado com `boia()`, que desconta o relevo), na mesma malha, enfileirados em z a cada 1200 m (**endereço só em `src/sim/data/faixas.ts`**; cavernas em x ≥ 1400); todos menos o Vale são montados só na primeira visita. Corpos de monstro são esculpidos num Worker por ordem de pressa (`src/game/escultor.ts`); `Game.adianta` pede os do mapa atual ao chegar.

- **Mapa grande pesa na montagem**: conta cara de mata e bioma passa por `naGrade` (`src/sim/data/grade.ts`), instância se divide em quadras de 128 m (`instanced`) e caminho comprido (clique no mapa) usa `src/sim/rota.ts`.

- **Mapa novo**: dados em `src/sim/data`, caminhos com `tracado.ts`, passagens em `passagens.ts`, uma linha na tabela de `src/game/terras.ts`; peças comuns em `src/game/mapa.ts`, relevo de todos em `src/sim/terrain.ts` (na placa, `src/game/relevo.ts`).

- **Chefe: siga "Ritmo de chefe" em `BESTIARIO.md`.** Não fica parado, bate com o que tem na mão, nada cai do céu à toa. Filme uma luta com `tools/filma-chefe.mjs` antes de publicar. Todo chefe tem **mecânica** própria ("Mecânica de chefe"), **sem texto dizendo o que o jogador deve fazer** (só o recado do que o chefe faz; o desenho ensina), e **masmorra nova é de criatura, não de gente** ("Chefe não precisa ser gente").
- **Som: siga `SOM.md`. Nada entra no jogo mudo**: inimigo, chefe, arma, habilidade, item com barulho próprio, mapa, masmorra e coisa de cenário já vêm com som na mesma entrega. Se não houver gravação que sirva, procure uma (CC0) antes de dar por pronto. `npm run sons` confere e roda no build: faltou som, não publica. Mesa em `src/game/audio.ts`, música gravada em `musica.ts` (partituras em `tools/partituras.py`), quem escolhe o que se ouve em `sonoplasta.ts`, ambiente em `ambiente.ts`, voz dos monstros em `vozes.ts`, receitas dos golpes do jogador em `sons.ts` e dos golpes de chefe em `sons-chefes.ts` (um som por golpe). Efeito é gravação real montada por `tools/sons.py` (receitas em `tools/sons.json`), nunca sintetizada, e a pancada é seca: nada soa antes dela.

- **Todo mapa é feito de spots de caça** (`src/sim/data/spots.ts`: ninhos fixos, bônus, líder; regra em REGRAS.md, "Spots").

- **Mapas grandes** (780 m, fora o Vale): os lugares antigos são ILHAS (`src/sim/data/ilhas.ts`), escritos nas medidas de quando nasceram e levados inteiros pro lugar novo: casa, gente, nota e marco antigos continuam nas medidas antigas (`leva`, `antigo`, `naIlha`); coisa nova vai direto nas novas (`NOVOS_X` nos dados, `novo: true` em `npcs.ts`, `src/game/<mapa>-novos.ts` no desenho, peças comuns em `src/game/obras.ts`). Vilarejo de cada mapa: `VILAS` em `terras.ts`. Montar um mapa é um gerador (`build*` com `yield`): quem acrescentar trabalho pesado põe um `yield` no meio, senão a página congela. Planta instanciada só nasce perto do jogador (`instanced`/`corta` em `mapa.ts`). Conta cara vai em `naGrade`/`tabela` (`src/sim/data/grade.ts`).

- **Campos de Altamonte** (30–38, o primeiro mapa que já nasceu grande: sem ilhas, `new Terra(1, [])`): dados em `data/altamonte.ts`, montagem em `src/game/altamonte.ts`, vila/castelo/vilarejo em `altamonte-marcos.ts`, os 26 lugares em `altamonte-lugares.ts`, peças que se repetem (estandarte, etiqueta do leilão, moinho, espada) em `altamonte-pecas.ts`. É a receita pros próximos mapas.
- **Minas de Ferrovale** (40–48, o primeiro mapa de criatura): dados em `data/ferrovale.ts`, montagem em `src/game/ferrovale.ts`, cidade/vilarejo/cratera em `ferrovale-marcos.ts`, os 27 lugares em `ferrovale-lugares.ts`, peças (engrenagem, cano, carreta de minério, carrinho, correia, barraco de goblin, `brasa`/`quente` pro que brilha) em `ferrovale-pecas.ts`, corpos em `bichos/ferrovale.ts`. **Morador que não é gente**: `corpo` no `NpcDef` (npcs.ts) usa o corpo de uma criatura. Nada de vermelho ou laranja vivo deitado no chão do mapa: parece aviso de golpe. **É mundo medieval**: em mapa aberto não entra trilho de trem, estação, relógio de ponto, cartola nem coisa de fábrica. Transporte é carreta, mula, grifo e barco; hora é sino.

- **Memória**: só ficam montados o Vale, o mapa atual e o anterior (`Game.arruma`, `desmonta` em `mapa.ts`); o chão, os bichos e a coleta de cada mapa ficam (`chaos`). Construção passa por `entrega(g)` depois de `solidTiles` (a cópia da memória some quando a placa recebe), textura que só a placa usa leva `onUpdate = larguei`, e o escultor (`escultor.ts`) se desliga sozinho sem serviço. Coisa que guarde referência a um mapa (casa, luz, textura) tem que ser solta em `arruma`/`solta`, senão ele nunca vai embora. Textura dividida entre mapas ou com outra tela (retrato) não pode usar `larguei`.

- **Casa em que se entra pede chão plano** embaixo dela inteira (`PLANOS_X` do mapa): no morro a parede fura o telhado.

- **Toda classe tem a sua mecânica** (REGRAS.md 5b; `src/sim/data/mecanicas.ts`, `src/sim/mecanica.ts`, desenho em `src/ui/Mecanica.tsx`, efeito em `src/game/golpes-mecanica.ts`, som `mec-…` em `sons.ts`). Ela se alimenta só de acertar o inimigo, desde o nível 1 e com qualquer equipamento, e nenhuma repete o jeito da outra. Classe nova já nasce com a dela.
- **Início de jogo é pra matar logo:** o jogador novo vê inimigo em poucos passos da cidade (`SOLTOS`, em `src/sim/data/vale.ts`; REGRAS.md, "O primeiro minuto"). Lugar de início vazio se resolve com bicho do nível dele, não com cerca, lavoura ou casa. Isso vale pro começo: o resto do mapa não é pra lotar.
- **Todo lugar conta uma história** (regra em MUNDO.md): nada entra no cenário sem motivo; textos dos marcos em `src/sim/data/notas.ts`.

- **Mina do Corvo** (masmorra 14–18): planta feita à mão e história em `src/sim/data/mina.ts`, desenho das peças em `src/game/mina.ts`, montada por `caves.ts`/`cave.ts` (estilo `mina`).

- **Celeiro Abandonado** (masmorra de garimpo 17–20): mesma receita em `src/sim/data/celeiro.ts` e `src/game/celeiro.ts`.

- **Cripta da Vila Velha** (masmorra 20–22, na Baixada, embaixo do sino da igreja): `src/sim/data/cripta.ts` (planta e história) e `src/game/cripta.ts` (peças), estilo `capela` em `cave.ts` (cantaria fria, chama azul).

- **Esconderijo dos Bandidos** (masmorra 23–25, no Morro, por dentro do cofre sem fundo da casa do Intendente): `src/sim/data/esconderijo.ts` (planta e história) e `src/game/esconderijo.ts` (peças), estilo `carcere` em `cave.ts`. Armas do Cofre: tema 40 em `oficina-armas.ts`.

- **Forma dos golpes de monstro**: `src/sim/formas.ts` (círculo, fatia, anel, faixa; quem está com o centro do quadrado dentro leva), escolhida por golpe em `umaSo`/`quedas` (`src/sim/bicho.ts`) e pintada por `src/game/avisos.ts`. O aviso é liso pra todo mundo. O que cai, brota ou voa sai de `src/game/golpes-fx.ts` no tamanho da forma, e o chão quebra em `src/game/terra-fx.ts` (`GolpesFx.rompe(forma, …)`): golpe novo só escreve a receita em `v`, nunca espalha objeto de quadrado em quadrado. Material com `onBeforeCompile` próprio tem que chamar `poeRelevo` (`relevo.ts`), senão some.
- **Forma dos mapas**: `src/sim/data/contornos.ts` (`fora` = metros pra fora do contorno; mata, serra, colisão e desenho saem daí; pontos gerados por `tools/contornos.ts` em `contornos-pontos.ts`) e `cercaViva` em `src/game/mapa.ts`. **Mapa-múndi**: planta em `src/sim/data/mundo.ts`, janela em `src/ui/Mapa.tsx`, desenhos por `tools/mundo.mjs` (pintor em `tools/mundo.ts`) → `src/assets/mapa/`. Mapa novo: contorno, uma região em `mundo.ts` e as saídas em `Mapa.tsx` (MUNDO.md).
- **Água é barreira** em todo mapa (`BEIRA` em `vale.ts` e `brejo.ts`; só a beirinha se pisa; `umido` é barro, `agua` é água): pesca-se da margem.
- **Serraria Velha** (masmorra de garimpo 30–32, na Mata do Breu, entra-se pela bica da serragem): `src/sim/data/serraria.ts` (planta e história), `src/game/serraria.ts` (peças) e `src/game/bichos/serraria.ts` (corpos). Estilos `serraria`, `casa-roda` e `sob-medida` em `cave.ts`. Pó, serragem ou borra no chão: `espalha()` da `CenaMina` (mancha de beira macia; nunca bola achatada). Arma de inimigo além da 29: número 900 em diante (`buildFoe`), porque de 30 pra cima é tema de herói.
- **Casulos do Breu** (masmorra de especialidade 33–35, na Mata do Breu, entra-se pelo rasgo da cortina): `src/sim/data/casulos.ts` (planta e história), `src/game/casulos.ts` (peças) e `src/game/bichos/casulos.ts` (corpos). Estilos `cordoaria`, `viveiro` e `dormitorio` em `cave.ts`. Peça costurada na capa de um chefe entra por `naCapa()` e `pontoCapa()` (`gear.ts`), pra balançar com o pano. Arma mole (o chicote do Gaspar) são ossos soltos em `more`, presos ao osso 11.
- **Castelo dos Desertores** (masmorra de especialidade 38–40, nos Campos de Altamonte, entra-se pela brecha da muralha): `src/sim/data/castelo.ts` (planta e história; `SOLIDO` diz quantos quadrados cada peça fecha), `src/game/castelo.ts` (peças), `src/game/bichos/castelo.ts` (ganso, balista e O Quadrado) e `brecha()` em `altamonte-marcos.ts`. Estilos `despensa`, `armas` (a céu aberto) e `solar` em `cave.ts`. Escada que sobe pro andar seguinte é `degraus: ["acima"]`. Peça com o mesmo nome de outra masmorra leva `-tropa`. O Quadrado são 36 ossos: as poses dele estão em `f`, e `anim` devolve a posição de tudo a cada quadro.
- **Moinho Submerso** (masmorra de desafio 34–37, no Brejo, entra-se pela porta debaixo d'água): `src/sim/data/moinho.ts` (planta e história), `src/game/moinho.ts` (peças) e `src/game/bichos/moinho.ts` (corpos: bagre, pitu, rebolo, massa, o Casal, o Cevado). Estilos `moinho`, `mos` e `levada` em `cave.ts`. O que gira ou balança numa masmorra entra por `gira()` da `CenaMina`; água rasa por cima do chão, pelo campo `agua` da planta.
- **Fortim Abandonado** (masmorra de desafio 25–28, no Morro: cada chefe uma vez por dia, `desafio` em `monsters.ts` e `folgou` em `tiles.ts`): `src/sim/data/fortim.ts` e `src/game/fortim.ts`, com o 1º andar a céu aberto (estilo `patio` em `cave.ts`).

- **Campo de Prova** (tela de início → `src/ui/Prova.tsx`, personagem montado por `src/sim/prova.ts`, nunca vai pro save) pra lutar com qualquer monstro em qualquer nível, bater no boneco de treino (`boneco` em `Traits`: não revida e se refaz) e ver o esqueleto colorido.
- **Cada classe tem personalidade** (tabela em REGRAS.md, 10b): habilidade que serviria igual em outra classe não entra.
- **Filmar ou fotografar habilidade**: `tools/filma.mjs` (boneco de treino ou bando vivo, com som).
- **Efeito de habilidade é único** (VISUAL.md, seção 12): selo em `src/game/selos.ts`, objeto em `MODELOS` (`golpes-fx.ts`), anel e clarão em `src/game/feitio.ts` (geometria em `formas-fx.ts`). Nada serve a duas habilidades; `npm run efeitos` confere e roda no build.
- **Animação de gente** (VISUAL.md, seção 12): gestos fora de golpe em `src/game/coreo-vida.ts` (descansos, jeito da classe, floreio da arma, reações, quedas); conferir sempre no esqueleto azul e vermelho (`src/game/esqueleto.ts`, `estudio.tira`) antes do corpo vestido.

- **Desempenho** (regra em VISUAL.md, seção 13): `npm run corpos` confere o tamanho de toda escultura a cada build; malhas simplificadas por `src/game/enxuga.ts` (com versão leve pra sombra), nada fora da tela é desenhado (`Game.naVista`), luzes em número fixo (`luzes.ts`), materiais montados aos poucos no carregamento (`aquecimento.ts`), relevo como textura na placa (`relevo.ts`), posições só do que está visível (`arvore.ts`), níveis de gráfico e medidor de quadros em `src/game/qualidade.ts` (`src/ui/Graficos.tsx` em Opções).

- **Visual: siga `VISUAL.md`** — texturas próprias pintadas por
`tools/pintura.py` (estilo pintado à mão: VISUAL.md, seção 2; ferro, couro e pelo em `tools/texturas.py`; → `src/assets/surf/`, usadas por `src/game/surface.ts`, com relevo), casas/telhados/muros montados com o kit
`src/game/kit.ts`, chão em camadas (`paintGround` + `GROUND_GLSL`) e barrancos (`PLATEAUS` no `vale.ts`, parede em `src/game/cliffs.ts`). Personagens de desenho animado elegante
(cabeça ≈ 1/4,5 da altura, formas grandes e limpas, cor quase chapada): um corpo base e um esqueleto só, e cada peça de `src/game/gear.ts`
esculpida por cima, com desenho próprio por faixa (aventureiro, bronze, ferro); perspectiva fixa, com o corpo inclinado pra câmera e giro
livre ao andar (`src/game/stance.ts`). Heróis da tela de início fotografados por `tools/capa.mjs`. Cavernas com andares: mapas, escadas, zonas e chefes em `src/sim/data/caves.ts` (mesma malha, x ≥ 1400), desenho em
`src/game/cave.ts`, bichos novos em `src/game/creature.ts`. Tela de início em `src/Start.tsx`; estúdio de modelos em `tools/estudio.html`. Save em `localStorage` (as chaves começam com `valdera-classico:`; não mude, senão quem já joga perde o personagem).

- **Jogo instalável** (aplicativo, abre sem internet): `public/manifest.webmanifest` e ícones em `public/` (feitos por `tools/icone-app.mjs`), `src/instala.ts` (convite do navegador, caminho em cada um, quanto já baixou) e `tools/sw.js`, que o build transforma em `sw.js` com a lista de arquivos da versão (`vite.config.ts`). Só existe na versão publicada: teste com `npm run build` + `npx vite preview`. A página vem sempre da rede quando há rede, então quem instalou recebe cada versão nova; arquivo novo fora de `assets/` precisa estar em `public/`.
