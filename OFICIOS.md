# Ofícios de Valdera: coleta, reforço e runas

Como o jogador junta recursos no mundo e o que faz com eles.

**No jogo:** os cinco ofícios, nos tiers Baixo e Médio, com ferramentas, Saco de Recursos, reforço, runas, poções e comida.
**Falta:** os tiers de cima, que chegam com os mapas.

Onde está no código: dados em `src/sim/data/oficios.ts` (recursos, ferramentas, ritmo, regiões, receitas), regras em `src/sim/coleta.ts`, desenho em
`src/game/coleta.ts`, gestos em `clips.ts` (`colher-*`), telas em `src/ui/Oficios.tsx`.

O plano geral está no [`MUNDO.md`](MUNDO.md) e o refino e os encaixes que já funcionam, no [`REGRAS.md`](REGRAS.md) (seção 12).

**A regra principal:** ninguém fabrica equipamento. Arma, armadura, escudo, acessório e capa **só caem de monstro**. A coleta serve pra
melhorar o que você já tem, de dois jeitos:

1. **Reforço:** materiais pra levar um item de +1 pra +2, de +2 pra +3, até o +9.
2. **Runas:** pedras gravadas que entram nos encaixes do item e dão mais vida, ataque, taxa crítica etc.

---

## 1. Os cinco ofícios

Todo personagem pode aprender todos. Cada um tem nível próprio, de 1 a 100, e sobe **usando**, igual ao treino de arma.

| Ofício | Ferramenta | Onde | O que dá | Pra que serve mais |
|---|---|---|---|---|
| **Lenhador** | Machadinha | Árvores marcadas, nos mapas de mata | Lenha, madeira de lei, seiva | Carvão, que toda Pedra de Refino pede |
| **Mineração** | Picareta | Veios em cavernas, minas e serras | Minério, pedra lisa, cristal | Pedra de Refino, e a pedra de toda runa |
| **Ervas** | Foice | Campos, brejos e florestas | Folhas, flores, raízes | Tinta das runas, poções |
| **Couro** | Faca | No corpo das feras, depois do saque | Couro, garras, tendão | Pergaminhos de Bênção e de Precisão |
| **Pesca** | Vara | Rios, lagos e mar | Peixe, óleo, concha, e às vezes um baú | Comida com bônus, óleo de têmpera |

### Como é coletar

- Clica na árvore, no veio ou na planta: o personagem vai até lá e trabalha sozinho, de **3 a 6 segundos** por vez. Andar ou apanhar interrompe.
- Cada ponto dá de 2 a 4 coletas, some e volta depois de **1 a 4 minutos**, em outro lugar da mesma região. Não dá pra ficar parado num só.
- **Achado:** cerca de 1 em 40 coletas rende a versão rara do recurso. No nível 100 do ofício, 1 em 20.
- Os pontos melhores ficam no meio dos monstros. Quem quer coletar sossegado pega o básico.

### Ferramentas

Sem ferramenta não se coleta. Ela mora no **cinto** (não ocupa mochila nem o lugar da arma), aparece na mão na hora do trabalho e **não quebra**.

| Nível | Pede | Custa, com o Nilo |
|---|---|---|
| **1, simples** | nada | Picareta e Machadinha 120 de ouro, Vara 100, Foice e Faca 80 |
| **2, de prata** | ofício 20 | 2.800 a 3.200 de ouro, ferro e tábua de pinho, e 2 achados raros do próprio ofício |
| 3 a 5 | ofício 40, 60 e 80 | chegam com os mapas de cada tier |

- Coletar um tier pede **as duas coisas**: o nível do ofício e a ferramenta do mesmo tier.
- Ferramenta melhor trabalha mais rápido (5,6 s na simples, 4,7 s na de prata, mais o que o nível tira, com piso de 3 s) e acha mais raridade.

### Onde nasce

Cada região sorteia os pontos, mas o lugar tem que fazer sentido (`abreColeta`, em `Game.ts`):

- **Veio:** só encostado em paredão ou pedra grande e, nas cavernas, na rocha viva, longe da mobília e dos trilhos.
- **Árvore marcada:** na beira da mata, sem nada na frente tapando. É alta, de tronco limpo, com um **pano vermelho** amarrado.
- **Erva:** no capim ou debaixo da mata, nunca na estrada, na praça ou em porta de casa.
- **Cardume:** em água funda, com margem ou píer a no máximo três quadrados e, no rio, ao alcance das duas margens. Pesca-se **da margem**, porque na água não se entra, e no raso não há peixe (peixe próprio de água rasa fica pra depois). No Vale, **lambari** em qualquer margem,
  **dourado** só do píer do Lago Espelho e na **cisterna do Fortim**, onde o peixe está fechado há trezentos anos. O Brejo Fundo também tem cardumes, nas margens, nos diques e no porto.
- **Couro não tem ponto no mapa:** sai do corpo das feras (lista `FERAS`), depois de pegar o saque. Comum dá 1 coleta, grande 2, raro 3 e chefe 6. O
  tier é o do nível do bicho. Clica no corpo de novo, ou aperta G. O corpo espera mais tempo pra quem tem a Faca. Morto-vivo e inseto não têm couro.
- Nenhum ponto fecha passagem. As regiões aparecem no mapa (M) como ferramentas, e os pontos, como losangos no minimapa.

### Os níveis do recurso

Os mesmos cinco tiers dos itens. O nível do ofício libera o recurso, e o mapa diz onde ele está.

| Tier | Serve em itens | Ofício | Madeira | Minério | Erva | Couro | Peixe |
|---|---|---|---|---|---|---|---|
| **Baixo** | até o 20 | 1 | Pinho | Ferro bruto | Erva-do-trigal | Couro cru | Lambari |
| **Médio** | 21 a 40 | 20 | Carvalho | Prata | Folha-do-breu | Couro grosso | Dourado |
| **Alto** | 41 a 60 | 40 | Freixo | Aço negro | Flor-de-gelo | Couro de urso | Atum |
| **Altíssimo** | 61 a 80 | 60 | Ébano | Basalto | Pimenta-de-brasa | Couro de lagarto | Peixe-brasa |
| **Supremo** | 81 a 100 | 80 | Teixo | Mítrio | Raiz-da-pedra | Couro imperial | Peixe-lua |

**Ritmo:** cada coleta dá 10 de experiência no Baixo e 22 no Médio, e o achado vale 4 vezes isso. Nível 20 em umas 3 a 4 horas de coleta, 40 em 15 horas, 60 em 40 e 100 em 150 horas. Quem só coleta de passagem, indo caçar,
acompanha com o tier do próprio nível.

---

## 2. Reforço: de +1 pra +2, de +2 pra +3

O refino do Nilo **continua como está**: mesmas chances, mesmo risco, item nunca quebra. O que muda é de onde vem o material.

| Material | Receita (de cada tier) | Pra quê |
|---|---|---|
| **Pedra de Refino** | 4 minérios + 2 carvões | Todo reforço, de 1 a 8 por tentativa |
| **Carvão** | 3 lenhas | Entra na Pedra de Refino |
| **Pergaminho de Bênção** | 6 couros + 3 tintas + 1 tendão raro | Se falhar, o item não volta de nível |
| **Pergaminho de Precisão** | 6 couros + 3 tintas + 1 cristal raro | +10% de chance |
| **Óleo de têmpera** | 5 óleos de peixe + 3 seivas | +3% de chance. Dá pra somar com o Pergaminho de Precisão |

- **Monstro continua derrubando pedra**, na mesma quantidade de hoje. Coletar é o caminho de quem quer mais ou quer vender.
- Conta de conferência: levar uma arma do +0 ao +6 gasta em média 34 pedras, com as falhas. São uns 140 minérios e 200 lenhas: perto de
  **1 hora de coleta**, ou o que cai em 2 horas de caça.

---

## 3. Runas

A **runa tomou o lugar do pergaminho de gravação**: mesmo sistema, mesmos encaixes, mesma raridade por atributo, só que agora dá pra fazer. Por
dentro o item continua se chamando `gravacao-*`, então quem tinha pergaminho guardado abriu a mochila e achou a runa equivalente.

**Receita:** 1 pedra lisa + 3 tintas + 2 Essências Rúnicas (caem de monstro) + ouro. O que muda entre as runas é o **ingrediente principal**:

| Runa | Dá | Ingrediente principal | Como se consegue |
|---|---|---|---|
| Runa da Lâmina | Ataque | 4 minérios | Coleta |
| Runa do Vigor | Vida | 4 raízes | Coleta |
| Runa da Muralha | Defesa | 4 madeiras de lei | Coleta |
| Runa do Olho | Precisão | 2 garras | Coleta, das feras |
| Runa do Véu | Resistência mágica | 2 cristais | Coleta |
| Runa da Seiva | Recuperação de vida | 2 seivas | Coleta |
| Runa do Passo | Velocidade de movimento | 2 tendões | Coleta, das feras |
| Runa do Escudo | Bloqueio | 2 conchas | Coleta, na água |
| Runa da Névoa | Esquiva | 1 flor rara | Achado das ervas |
| Runa do Punho | Velocidade de ataque | 1 tendão raro | Achado do couro |
| Runa da Agulha | Penetração | 1 cristal raro | Achado da mineração |
| Runa da Fúria | Ataque em % | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa do Carrasco | Dano crítico | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa do Mestre | Dano de habilidade | 1 **Relíquia** | Só de monstro raro e chefe |
| Runa da Sorte | Taxa crítica | 3 **Relíquias** | Só de monstro raro e chefe |
| Runa do Limite | Teto de taxa crítica | 3 **Relíquias** | Só de monstro raro e chefe |

- **Relíquia:** cai de chefe de desafio (70%), chefe (30%, mais a sorte dele), monstro raro (25%) e líder de spot (10%).
- **A decisão antiga continua valendo:** ataque é fácil, crítico é difícil de verdade. A Relíquia é o que segura isso: coleta nenhuma dá.
- A runa pronta também pode **cair inteira**, na mesma chance em que o pergaminho cai hoje.
- **Encaixes:** o item cai com 0, 1 ou 2. O Cinzel abre mais um, nunca falha e só vale uma vez por item: o máximo é 3.
- **Colocar:** a chance vai de 41% a 95%, conforme a essência que você põe. Se falhar, some a runa e a essência; o item fica intacto.
- **Trocar:** o Solvente limpa o encaixe, e a runa que estava lá se perde.
- A mesma runa não entra duas vezes no mesmo item.

---

## 4. Onde se faz

Nada de janela de fabricação no meio do mato. Cada receita é feita **com alguém**, no balcão, como o jogo já funciona:

| Quem | O que faz |
|---|---|
| **Nilo, o Ferreiro** | Ferramentas, carvão, Pedra de Refino, óleo de têmpera, e o reforço |
| **Vasco, o Gravador** | Tinta, Bênção, Precisão, as runas, e o encaixe |
| **Berta, a Boticária** | Poções e elixires, com as ervas |
| **Zilda, a Taberneira** | Comida, com o peixe |

**Comida** (Zilda, na Taverna do Caneco): dura 20 minutos, come-se fora de luta, um prato por vez, e o tempo que falta fica no save.

| Prato | Dá | No tier Médio |
|---|---|---|
| Caldo | +6% de vida | +10% |
| Na brasa | +4% de ataque | +7% |
| Ensopado | +7% de defesa e resistência mágica | +12% |

**Baú:** 1 fisgada em 40 traz um baú com ouro.

**Elixir** é a vantagem de quem colhe: cura vida e mana de um gole só, e não se vende em loja nenhuma.

As receitas de coleta pedem nível do ofício e **nunca falham**. O risco fica só no reforço e na hora de encaixar a runa.

---

## 5. O que isso muda no resto

- **Mochila:** material de coleta empilha até 999 e tem um **Saco de Recursos** separado (tecla O), que não disputa lugar com o saque.
- **Mapas:** cada um dos 30 ganha 2 ou 3 ofícios fortes. A Mata do Breu é de madeira e erva, Ferrovale é de minério, a Praia Cinza é de pesca.
- **Comércio:** no online, é isso que quem não gosta de caçar vende pra quem caça. Todo recurso e toda runa pode ser trocada.
- **Contra robô:** o ponto muda de lugar, some depois de poucas coletas e os bons têm monstro em volta.

### O que deixa de valer do documento antigo

- O Artesão que fazia armadura de couro **sai**: equipamento só cai.
- A Joalheira continua só vendendo os acessórios +0. As versões +N só caem prontas.
