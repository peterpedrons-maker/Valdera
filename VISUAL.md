# Padrão visual — Valdera Clássico

Tudo que aparece no cenário segue estas regras. Conteúdo novo (cidade, caverna, item de mapa)
usa as mesmas peças; se faltar uma, ela entra aqui primeiro.

## 1. Câmera e escala
- Câmera fixa de cima (57°), quase sem perspectiva. O que conta é **o topo e a face sul** das coisas.
- 1 quadrado = 1 metro. Personagem ≈ 1,8 m; porta 2 m; pé-direito 2,5–3 m; muralha 6 m.
- O que bloqueia ocupa quadrados inteiros: o que se vê é o que se desvia.

## 2. Superfícies (texturas próprias)
Pintadas por `tools/texturas.py` (código nosso, sem foto e sem nada baixado), 22 no total:
grama, terra, folhiço, cascalho, calçada, lajota, terra arada, rocha, pedra lavrada, cantaria,
alvenaria, tijolo, reboco, madeira, telha, lasca, palha, casca, pano, ferro, couro, pelo.
- Cada uma traz **cor + altura + inclinação** (relevo iluminado pelo sol).
- A textura dá o desenho; **a cor vem da tinta** do modelo. Mudar de cor não pede textura nova.
- **Escala única** (`SURF_M` em `src/game/surface.ts`): tijolo tem o mesmo tamanho em todo lugar.
- Mesma pincelada em todas: fresta escura, quina clara, luz de cima à esquerda, sem ruído fino.
- Pra mudar ou criar: função nova em `texturas.py`, nome em `surface.ts`, rodar
  `/usr/bin/python3 tools/texturas.py <nome> --prova=/tmp/prova.png`.

## 3. Kit de construção (`src/game/kit.ts`)
- `box` sempre com quina chanfrada; nada de canto vivo. `drum` pra torre e poço, `wall` pra parede contínua.
- `roof` / `spire`: telhado em fiadas com relevo, cumeeira, testeira e beiral. Tipos: telha, telha
  velha, ardósia, lasca, verde, palha.
- `house({...})`: embasamento de alvenaria + corpo (enxaimel, reboco, pedra ou cantaria), 1 ou 2
  andares, água-furtada, chaminé com fumaça, floreira, placa. Janela e lampião acendem à noite.
- Telhado diz o que a casa é: telha = moradia/taverna, ardósia = ofício e templo, palha = gente
  simples, lasca = beira d'água e mata.

## 4. Chão em camadas
- Um mapa diz quanto de cada material há em cada ponto; quem desenha a borda é a **altura das
  texturas** (a grama entra na junta da calçada, a folha cai por cima da terra). Nada de borrão.
- Calçada = cidade; terra = estrada e terreiro; folhiço = mata; cascalho = margem; arada = lavoura.
- Barrancos (`PLATEAUS` em `src/sim/data/vale.ts`): degrau de rocha que bloqueia, com uma rampa.

## 5. Gente e bichos (`src/game/stance.ts`)
- **Perspectiva fixa**, como nos clássicos: o corpo é inclinado pra câmera (`LEAN`) e aparece quase
  de frente, com rosto, roupa e arma à vista. Na profundidade ele continua em pé (`materials.ts`).
- **Quem anda vira pra direção exata do passo**, num giro macio (jogador, bicho e morador). Nunca travar o
  corpo em 4 lados: na diagonal ele anda de lado e dá tranco. Só o morador parado usa a pose de três
  quartos (`facing4`).
- Roupa, couro, metal e pelo usam as mesmas texturas pintadas do cenário; contorno escuro de pincel.
- Nome, vida e balão vão no alto da cabeça **inclinada** (`headAt`).
- Quadrúpede em `monster.ts`; o resto (asa, oito pernas, esqueleto) em `creature.ts`.
- Pra conferir um modelo sem carregar o vale: `npm run dev` → `/tools/estudio.html`.

## 6. Cavernas (`src/game/cave.ts`)
- Fora da luz é quase preto; a luz vem do personagem, tocha, vela, cristal, cogumelo e escada.
- Três estilos: `terra` (raiz e lama), `rocha` (paredão natural) e `cripta` (cantaria e laje).
- Tocha sempre na parede do norte, a face que a câmera vê. Objeto encostado, nunca fechando corredor.
- Golpe de chefe avisa com **quadrados vermelhos** no chão. Vermelho no chão nunca é enfeite.

## 7. Plantas e pedras
- Copa = cachos redondos de folha miúda, claros no lado do sol. Folha do mesmo tamanho em toda árvore.
- Pedra puxa pro **cinza quente**; nunca azulada.

## 8. Luz
- Sol do leste-sul, sombra fria, sombra de contato (SSAO) em fresta e pé de parede.
- Noite azul com círculos de luz quente: janela, lampião, tocha, forja, fogueira.

## 9. Cor
- O gramado é fundo: verde médio, pouco contraste. Cor viva só em toldo, bandeira, flor e telhado.
- Nada de branco puro nem preto puro no cenário.

## 10. Tela de início (`src/Start.tsx`)
- Toda arte é fotografada do próprio jogo (`src/assets/menu/`): a vila ao entardecer, o letreiro de
  ouro e os heróis. Mudou o visual, fotografa de novo no estúdio.

## 11. Interface (`src/ui/`, `src/index.css`)
- **O mapa ocupa a tela toda**; a interface flutua por cima e o meio fica livre. Retrato em cima à
  esquerda, alvo em cima no centro, minimapa e missões à direita, golpes embaixo no centro, conversa
  embaixo à esquerda, botões das janelas embaixo à direita.
- **Material diz pra que serve**: couro + latão = o que é seu (`.leather`); pergaminho = palavras
  (`.paper`: conversa, missão, mapa, ajuda); chapa escura com fio de latão = informação rápida
  (`.fine`: dica, alvo); ferro = encaixe de item (`.slot`), que fica de latão com o mouse em cima.
- As peças são **esculpidas** por `tools/interface.py` (altura + luz, → `src/assets/ui/`). Nada de
  degradê de CSS fingindo relevo, nem quina reta de 1 px.
- **Ícone é fotografia do modelo do jogo** (`tools/icones.mjs`, com o `npm run dev` rodando): itens,
  retratos, botões e ponteiros. Golpe = modelo + efeito pintado na cor do golpe. Item novo no
  `items.ts` pede rodar `node tools/icones.mjs itens` de novo.
- Letra: Alegreya (títulos e falas) e Alegreya Sans (números e botões), em `src/assets/fonts/`.
- Vermelho-vinho com texto creme = ação principal; uma só por janela.
- Toda coisa clicável tem dica com o mouse; item mostra ▲/▼ comparado com o que está vestido.
- Esc desfaz de fora pra dentro: cartão, conversa/saque, janela da frente, alvo e, por fim, opções.
- Celular: uma janela por vez, presa embaixo; golpes e botões na altura do polegar.
