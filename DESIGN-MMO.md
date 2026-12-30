# Aurem: documento de design do MMO oldschool (a partir da Arena do Guerreiro)

> **Status:** documento revisado pra ficar coeso com tudo o que já foi decidido. As referências
> são MMOs dos anos 2000 (principalmente **Cabal**, e também Metin e Ragnarok): **upar é difícil,
> tem muitas skills e buffs, o refino é arriscado, o drop é raro e a economia é dos jogadores.** A
> inspiração é nas mecânicas; **nomes, monstros, mundo e arte são nossos, com nomes "realistas"**
> (sem fantasia exagerada e sem copiar nomes de outros jogos).
>
> **Atributos, treino, habilidades e ritmo de luta mudaram:** no `apps/valdera-classico` vale o
> `REGRAS.md` de lá. **Nível máximo (100), faixas de equipamento, regiões e masmorras** valem pelo
> `MUNDO.md` de lá. O resto deste documento (itens, refino, nações, mapas, economia) continua valendo.
>
> **Todas as decisões desta versão estão fechadas (✅).** O que mudar daqui pra frente entra como
> nova proposta e é marcado de novo quando for decidido.
>
> Nada aqui foi implementado ainda, exceto o que está marcado como **já existe**.
>
> **Linhas-mestras** (valem pra tudo):
> - **Poucos números, bem escolhidos:** o item tem poucos atributos; a raridade muda a
>   **qualidade**, não a quantidade.
> - **Tiers em tudo:** a mesma escada de 5 tiers (Baixo, Médio, Alto, Altíssimo, Supremo) vale pra
>   todo item de progressão.
> - **Previsível onde dá pra planejar, sorteado onde dá emoção:** acessórios e capas são fixos; armas
>   e armaduras têm grau e modificadores sorteados no drop.
> - **Risco sem ruína:** perde-se material, tempo e nível de refino, mas o investimento de fim de
>   jogo (encaixes e gravações) não some de uma vez.

## Índice

1. [Filosofia oldschool](#1-filosofia-oldschool)
2. [Nações (facções)](#2-nações-facções)
3. [Classes e doutrinas](#3-classes-e-doutrinas)
4. [Skills: lista completa](#4-skills-lista-completa)
5. [Evolução de skills](#5-evolução-de-skills)
6. [Buffs](#6-buffs)
7. [Nível, XP e atributos](#7-nível-xp-e-atributos)
8. [Combate](#8-combate)
9. [Itens e equipamento](#9-itens-e-equipamento)
10. [Refino](#10-refino)
11. [Modificadores e gravação](#11-modificadores-e-gravação)
12. [Drop](#12-drop)
13. [Inventário, armazém e comércio](#13-inventário-armazém-e-comércio)
14. [Consumíveis](#14-consumíveis)
15. [Life skills e produção](#15-life-skills-e-produção)
16. [Mundo, mapas e Pedras Corrompidas](#16-mundo-mapas-e-pedras-corrompidas)
17. [Missões](#17-missões)
18. [Montaria](#18-montaria)
19. [Grupo e guilda](#19-grupo-e-guilda)
20. [PvP, alinhamento e guerra](#20-pvp-alinhamento-e-guerra)
21. [Morte e penalidades](#21-morte-e-penalidades)
22. [Economia](#22-economia)
23. [Monetização](#23-monetização)
24. [Plataforma e técnica](#24-plataforma-e-técnica)
25. [Primeira versão jogável](#25-primeira-versão-jogável)
26. [Resumo das decisões](#26-resumo-das-decisões)

---

## 1. Filosofia oldschool

O que separa este jogo de um MMO moderno, e que deve guiar toda decisão:

1. **Upar é uma conquista.** O XP vem principalmente de matar monstros (grind), não de missões.
   Um personagem nível 90 é raro e respeitado.
2. **Muitas skills, muitos buffs.** Cada classe tem 2 doutrinas com 6 skills cada. Os buffs são
   parte da rotina, e algumas classes vivem de buffar os outros, o que cria dependência social.
3. **Risco de verdade, sem ruína:**
   - o refino pode falhar e fazer o item voltar de nível;
   - a gravação pode falhar e consumir o material;
   - a morte tira XP;
   - quem mata inocentes pode derrubar itens ao morrer.
4. **Escassez:** livros de skill, cinzéis, pergaminhos de gravação raros, acessórios +N altos e
   itens com bons modificadores são raros. Ter um item bom significa ter trabalhado ou negociado muito por ele.
5. **A economia é dos jogadores:** a loja do NPC só vende o básico. O resto se compra e vende de
   jogador pra jogador, nas barracas da cidade.
6. **Pouca mão na roda:** sem marcador dourado pra tudo, sem viagem instantânea grátis, sem nível
   que sobe sozinho. Tem tutorial, mas curto.
7. **O social é necessário:** grupo pra Pedra Corrompida e chefe, guilda pra guerra, buffer pra
   upar mais rápido.
8. **Pensado pra uma população pequena:** é um projeto independente, então o mundo não pode ser
   dividido demais (poucas facções, cidade central compartilhada, canais que se ajustam).

---

## 2. Nações (facções)

> ✅ **Decidido:** a escolha vem **depois do nível 16** (era 30), e os mapas têm PK aberto. O plano atual está no `PVP.md`, que vale onde
> discordar daqui.
>
> **2 nações** rivais: a **Coroa de Altamonte** e a
> **Liga de Ferrovale**.

**Por que 2 e não 3:** com 3 reinos, um jogo novo e independente divide a população em três
logo no começo. Cada reino fica vazio, precisa de cidade e mapas iniciais próprios (o triplo de
conteúdo) e a guerra fica desequilibrada. **2 nações** mantêm a rivalidade e a guerra, que é o
coração do PvP oldschool, sem esvaziar o mundo. É também o modelo do Cabal.

- **Do 1 ao 15, todo mundo é neutro**: mesma cidade (**Tresvias**) e mesmos mapas iniciais. O jogador
  novo encontra gente, faz grupo e aprende o jogo sem PvP de facção.
- **No nível 16**, uma missão faz o jogador **escolher uma das 2 nações**. A escolha vale pro
  personagem e só muda com um item raro.
- Cada nação tem uma **fortaleza** na **Marca de Cinza** (o mapa de guerra) e uma cor. **Tresvias**
  continua neutra e é onde ficam as barracas e o comércio.
- **Guerra de nações** semanal, com bônus pra nação vencedora (ver
  [PvP](#20-pvp-alinhamento-e-guerra)).

| | **Coroa de Altamonte** | **Liga de Ferrovale** |
|---|---|---|
| O que é | Monarquia antiga, herdeira da nobreza do império | Aliança de cidades mineiras e mercantes que se separou do império |
| Jeito | Cavalaria, fé, honra, tradição | Pragmática, mercenários, ouro e aço |
| Cores | Azul e prata | Vermelho e preto |
| Fortaleza na Marca de Cinza | Bastião de Altamonte | Forte Rubro |

---

## 3. Classes e doutrinas

**Já existe:** 5 classes jogáveis, com arma própria, combos e 4 skills cada.

Todo personagem começa com as **skills básicas da classe**. No **nível 5**, escolhe uma das 2
**doutrinas**. A escolha é permanente; mudar só com um item raro, o "Pergaminho do Esquecimento".

| Classe | Doutrina A | Doutrina B |
|---|---|---|
| Guerreiro | **Lâmina:** dano em área, buffs ofensivos | **Fortaleza:** tanque, provocar, defesa |
| Paladino | **Cruzado:** dano sagrado, buffs de arma | **Guardião:** suporte, cura e buffs de grupo |
| Bárbaro | **Fúria:** berserker, velocidade, roubo de vida | **Totem:** totens no chão, maldições, controle |
| Caçador(a) | **Atirador:** dano à distância, crítico | **Sombra:** veneno, armadilhas, invisibilidade |
| Mago | **Elemental:** fogo, gelo e raio em área | **Arcano:** escudos, teleporte, maldições, buffs de mana |

- **Gênero escolhível** em todas as classes. O visual da classe se adapta.
- **Recursos:** Vida (HP) e Mana (MP) pra todas as classes, como no oldschool. Todas as skills
  gastam mana. Uma classe forte em buff fica sem mana se não tomar poção.

> ✅ **Decidido:**
> - 5 classes com 2 doutrinas cada no lançamento.
> - Gênero escolhível em todas; a classe da arqueira passa a se chamar **Caçador(a)**.
> - **Só humanos**: combina com os nomes realistas, e não multiplica modelos nem animações.

### Dois tipos de arma por classe

Cada classe tem **2 tipos de arma**: uma **pesada** e uma **precisa**. Qualquer doutrina da classe
usa as duas.

#### Como as duas armas se diferenciam (modelo "pesada × precisa")

As duas armas da classe **não têm efeitos especiais**. Elas se diferenciam por **números gerais e
por requisito de atributo**, como no Cabal. Efeitos específicos (dano contra mortos-vivos,
atordoar, sangrar) ficam nas **skills e passivas das doutrinas**, nunca na arma.

- **Arma pesada:** mais **ataque base**, menos **precisão**. Pede **muito** do atributo principal
  da classe.
- **Arma precisa:** um pouco menos de ataque base, mais **precisão**. Pede **menos** do atributo
  principal, **mais um segundo atributo** (em geral Destreza).

Assim a arma define a **build de atributos**:
- quem quer a pesada coloca quase tudo no atributo principal;
- quem quer a precisa divide entre dois atributos.

Trocar de arma no meio do caminho exige redistribuir pontos (Pergaminho da Renovação), o que é bem
oldschool.

| Classe | Arma pesada | Pede | Arma precisa | Pede |
|---|---|---|---|---|
| Guerreiro | **Montante** (2 mãos) | FOR muito alta | **Daikatana** (lâmina longa curva, 2 mãos) | FOR + DES |
| Paladino | **Maça + escudo** | FOR muito alta | **Espada + escudo** | FOR + DES |
| Bárbaro | **Machado grande** (2 mãos) | FOR muito alta | **Dois machados** | FOR + DES |
| Caçador(a) | **Besta** | DES muito alta | **Arco** | DES + FOR |
| Mago | **Cajado** (2 mãos) | INT muito alta | **Varinha + orbe** | INT + DES |

**Números de referência** (mesmo nível de item; ajustados nos testes):

| | Arma pesada | Arma precisa |
|---|---|---|
| Ataque base (físico ou mágico) | 100% | ~90% |
| Precisão da arma | ~90% | ~115% |
| Requisito no nível 30 (ex. Guerreiro) | FOR 85 | FOR 60 + DES 30 |
| Requisito no nível 60 (ex. Guerreiro) | FOR 170 | FOR 120 + DES 60 |

**Regras de equilíbrio:**
1. **Mesmo orçamento:** contra um alvo de esquiva média do mesmo nível, o dano por segundo das duas
   fica dentro de ±5%.
2. **A precisão tem que importar de verdade.** O que muda a escolha é o alvo:
   - **alvo de esquiva baixa** (golens, chefes pesados): a **pesada** rende mais;
   - **alvo de esquiva alta** (lobos, fantasmas, assassinos, jogadores com build de esquiva):
     a **precisa** rende mais, porque a pesada erra.

   Os monstros precisam ter esquivas variadas por espécie, senão uma arma ganha sempre.
3. **A velocidade vem da animação, não do item.** A Daikatana bate mais rápido que o Montante e os
   Dois machados mais rápido que o Machado grande, porque os golpes são outros. O ataque base de
   cada arma é calibrado pra compensar isso e manter a regra 1.
4. **O visual acompanha:** cada tipo de arma tem os seus modelos por nível e os seus golpes.

**Requisitos em todo o equipamento**, não só nas armas:
- armadura de placas pede FOR + VIT;
- couro pede DES;
- robe pede INT;
- joias pedem só nível.

O mesmo princípio vale pra armadura: a de placas dá mais defesa, a de couro dá mais esquiva, e o
robe dá mais resistência mágica e MP.

- **O Guerreiro de Daikatana é um guerreiro ágil:** cortes rápidos e encadeados, passos curtos de
  avanço entre os golpes e saque rápido. Continua sendo guerreiro (armadura pesada, aguenta
  pancada), só que mais leve e móvel que o de Montante. Não chega à agilidade do Caçador/Sombra.
- **A arma é livre pra qualquer doutrina.** Quem decide a arma é a build de atributos, não a
  doutrina.
- **As skills funcionam com as duas armas** (a animação se adapta). Só os combos do ataque básico
  mudam de uma arma pra outra.
- **Custo de produção:** cada tipo novo precisa de modelos em todos os níveis, combos de chão e do
  ar e ajustes nas animações das skills. Por isso as armas parecidas dividem a base:
  - **Barata (divide os golpes):** Maça com Espada (mesmos golpes de uma mão).
  - **Médias:** Besta (mira e recarga próprias, o resto igual ao arco) e Daikatana (combos novos e
    mais rápidos, mas no mesmo esqueleto de 2 mãos do Montante).
  - **Caras (golpes novos):** Dois machados e Varinha + orbe.
- **Ordem sugerida:** lançar com a 1ª arma de cada classe, que já existe, e acrescentar as segundas
  por fases: Maça, depois Daikatana e Besta, e por último as caras.

> ✅ **Decidido:** modelo "pesada × precisa" com requisito de atributo, sem efeitos especiais na
> arma. Guerreiro com Montante (pesada) × Daikatana (precisa, mais ágil).
>
> ✅ **Decidido:** as outras duplas como na tabela. Os números de referência são ajustados
> nos testes.

---

## 4. Skills: lista completa

Cada doutrina tem **6 skills**. Legenda: ⚔ ataque · 🛡 defesa · ✨ **buff** · ☠ debuff/maldição ·
🎯 controle. Os nomes são provisórios.

### Guerreiro

| Lâmina | Tipo | Efeito |
|---|---|---|
| Golpe Triplo | ⚔ | 3 cortes rápidos à frente |
| Redemoinho de Aço | ⚔ | Gira com o montante, dano em volta |
| Investida | ⚔🎯 | Avança e atordoa o primeiro inimigo |
| Lâmina Celestial | ⚔ | Onda de corte em linha longa |
| **Aura da Lâmina** | ✨ | +dano corpo a corpo, brilho azul no montante (3 min) |
| **Sede de Sangue** | ✨ | +velocidade de ataque e roubo de vida, mas drena HP (2 min) |

| Fortaleza | Tipo | Efeito |
|---|---|---|
| Golpe de Ombro | ⚔🎯 | Empurra e derruba |
| Montante Sísmico | ⚔🎯 | Crava no chão: dano em área e lentidão |
| Provocar | 🎯 | Puxa todos os monstros próximos pra você |
| Postura de Contra-ataque | 🛡 | 3 s: reflete parte do dano recebido |
| **Pele de Ferro** | ✨ | +defesa grande e imunidade a derrubar (3 min) |
| **Grito de Guerra** | ✨ | Buff de grupo: +ataque pros aliados próximos (1 min) |

### Paladino

| Cruzado | Tipo | Efeito |
|---|---|---|
| Golpe Sagrado | ⚔ | Golpe que explode em luz |
| Julgamento | ⚔🎯 | Coluna de luz no alvo, lança pro alto |
| Consagração | ⚔ | Área sagrada que fere com o tempo |
| Aurora | ⚔ | Onda de luz em leque |
| **Espada Flamejante** | ✨ | A arma causa dano extra de fogo sagrado (3 min) |
| **Fervor** | ✨ | +crítico e +velocidade de ataque (2 min) |
| *Passiva: Luz Purificadora* | ⚔ | +dano contra mortos-vivos e demônios (sobe com a doutrina) |

| Guardião | Tipo | Efeito |
|---|---|---|
| Cura | ✨ | Cura um aliado ou a si mesmo |
| **Bênção da Proteção** | ✨ | Buff em outro jogador: +defesa (5 min) |
| **Bênção da Coragem** | ✨ | Buff em outro jogador: +ataque e +crítico (5 min) |
| **Bênção da Celeridade** | ✨ | Buff em outro jogador: +velocidade de movimento e ataque (5 min) |
| Escudo Divino | 🛡 | Invulnerável por poucos segundos |
| Muralha de Fé | 🛡 | Área onde os aliados recebem menos dano |

> O **Guardião é o "buffer" do jogo:** muita gente vai pedir buff na cidade e nas áreas de grind.
> Isso cria a dependência social clássica do oldschool.

### Bárbaro

| Fúria | Tipo | Efeito |
|---|---|---|
| Machado Giratório | ⚔ | Arremessa o machado, que corta na ida e na volta |
| Salto Devastador | ⚔🎯 | Salta no alvo e esmaga em área |
| Terremoto | ⚔🎯 | Racha o chão à frente |
| Grito Feroz | ☠ | Inimigos próximos perdem defesa |
| **Fúria** | ✨ | +dano e +velocidade de ataque; recebe mais dano (2 min) |
| **Sangue Quente** | ✨ | +velocidade de movimento e regeneração de HP em combate (3 min) |

| Totem | Tipo | Efeito |
|---|---|---|
| Totem de Guerra | ✨ | Totem no chão: +ataque pros aliados na área |
| Totem de Pedra | 🎯 | Totem que atordoa em pulsos |
| Maldição da Fraqueza | ☠ | Alvo causa menos dano |
| Rugido do Urso | 🎯 | Medo: os inimigos fogem por 2 s |
| Pancada Ancestral | ⚔ | Golpe pesado que espalha espíritos |
| **Pele de Urso** | ✨ | +HP máximo e +resistência (5 min) |

### Caçador(a)

| Atirador | Tipo | Efeito |
|---|---|---|
| Tiro Triplo | ⚔ | 3 flechas em leque |
| Chuva de Flechas | ⚔ | Área cheia de flechas |
| Flecha Perfurante | ⚔ | Atravessa todos em linha |
| Flecha Explosiva | ⚔ | Explode no impacto |
| **Olho de Águia** | ✨ | +alcance e +crítico (3 min) |
| **Passo do Vento** | ✨ | +velocidade de movimento e esquiva (3 min) |

| Sombra | Tipo | Efeito |
|---|---|---|
| Flecha Envenenada | ☠ | Veneno que fere com o tempo |
| Armadilha de Espinhos | 🎯 | Prende quem pisa |
| Disparo Atordoante | 🎯 | Atordoa o alvo |
| Névoa | 🎯 | Área que cega e reduz a precisão inimiga |
| Marca do Caçador | ☠ | Alvo marcado recebe mais dano de todos |
| **Furtividade** | ✨ | Fica invisível até atacar (1 min) |

### Mago

| Elemental | Tipo | Efeito |
|---|---|---|
| Bola de Fogo | ⚔ | Projétil que explode |
| Nova Gélida | ⚔🎯 | Congela em volta |
| Corrente de Raios | ⚔ | Raio que pula entre alvos |
| Meteoro | ⚔ | Grande área, demora a cair |
| **Armadura de Gelo** | ✨ | +defesa; quem bate fica lento (3 min) |
| **Foco Elemental** | ✨ | +dano mágico (3 min) |

| Arcano | Tipo | Efeito |
|---|---|---|
| Orbe Arcano | ⚔ | Orbe lento que fere tudo no caminho |
| Teleporte Curto | 🛡 | Pisca alguns metros |
| Maldição do Silêncio | ☠ | Alvo não usa skills por 3 s |
| Invocar Familiar | ⚔ | Criatura arcana luta ao seu lado (1 min) |
| **Escudo Mágico** | ✨ | Absorve dano usando mana (3 min) |
| **Clareza** | ✨ | Buff em outro jogador: +regeneração de mana (5 min) |

**Total: 60 skills de doutrina, 24 delas buffs**, fora as skills básicas da classe e as de guilda,
montaria e life skills.

---

## 5. Evolução de skills

Sistema em 4 estágios: o "sobe com ponto" até um nível, depois tem que **caçar livros, cristais e
chefes**. Os nomes são nossos.

| Estágio | Níveis | Como sobe | Dificuldade |
|---|---|---|---|
| **Básico** | 1 a 19 | 1 ponto de skill por nível do personagem (a partir do 5) | Fácil |
| **Avançado** | A1 a A10 | Ler **Livros de Técnica**; 1 leitura por skill a cada 24 h; o livro pode falhar | Médio: caem de Pedras Corrompidas e monstros nível 30+ |
| **Especialista** | E1 a E10 | Usar **Cristais de Foco**; 1 tentativa por skill a cada 24 h; pode falhar | Difícil: caem em mapas de nível 60+ |
| **Mestre** | M | Missão própria da skill + item raríssimo de chefe | Muito difícil (fim de jogo) |

- **Livros e cristais têm tier** (Baixo → Supremo), como tudo no jogo: o tier acompanha o nível da
  skill (A1–A3 usa Baixo, A4–A6 Médio, etc.).
- Cada estágio aumenta **muito** o efeito: um buff no estágio Mestre dura mais e é bem mais forte.
- Ao chegar no nível 20 com pontos, a skill vira A1 automaticamente.
- **Pontos de skill:** 1 por nível, do 5 ao 99. Não dá pra maximizar tudo: o jogador escolhe quais
  skills levar adiante, e isso define a build.
- **Visual:** a skill ganha efeitos mais caprichados conforme sobe (aura maior, mais partículas).

> ✅ **Decidido:** limite de 1 tentativa por dia em livros e cristais (o ritmo lento é parte do
> oldschool). **Sem custo de alinhamento** na evolução: o alinhamento fica só no PvP, mais claro.

---

## 6. Buffs

Os buffs são centrais. Regras:

- **Duração longa** (1 a 5 minutos, aumentando com o estágio da skill) e **custo de mana alto**.
- **Buffs do mesmo tipo não se somam:** fica o mais forte. Tipos diferentes se somam.
- **Ícones na tela** com o tempo restante. Avisa quando vai acabar.
- **Buffs em outros jogadores:**
  - Bênçãos do Guardião, Clareza do Mago e Grito/Totem de grupo.
  - Dá pra buffar **qualquer jogador**, não só do grupo. "Buffar na cidade" é tradição oldschool.
- **Remoção:** Maldições e algumas skills de PvP podem remover 1 buff do alvo.
- **Fontes de buff:**

| Fonte | Exemplos | Soma com skill? |
|---|---|---|
| Skills | Aura da Lâmina, Bênçãos, Fúria | — |
| Poções de atributo | Poção de Ataque, de Defesa, de Velocidade (verde), de Crítico | Sim |
| Elixires raros | Elixir do Combatente (+ataque e +defesa por 30 min) | Sim |
| Comida | Peixe grelhado (+regeneração), Ensopado (+HP máx.) | Sim |
| Pergaminhos de XP/drop | Pergaminho da Experiência (+50% XP por 1 h), Pergaminho da Fortuna (+drop por 1 h) | Sim |
| Guilda | Skills de guilda (durante guerra) | Sim |
| Evento | Bênção da Nação (nação vencedora da guerra) | Sim |

---

## 7. Nível, XP e atributos

**Nível máximo: 99** no lançamento. Uma expansão futura pode subir pra 120.

**A curva é dura** (tempo estimado jogando ativamente, sem buffs de XP):

| Faixa | Tempo pra atravessar |
|---|---|
| 1 → 10 | ~1 hora |
| 10 → 30 | ~15 horas |
| 30 → 50 | ~60 horas |
| 50 → 75 | ~250 horas |
| 75 → 90 | ~600 horas |
| 90 → 99 | ~1000+ horas (meta de anos pra quase todos) |

- **O XP vem do grind:** matar monstros dá a maior parte. As missões dão pouco XP e servem pra
  outras recompensas.
- **Diferença de nível:**
  - um monstro muito abaixo de você (−15 ou mais) dá quase nada;
  - um monstro acima de você dá bônus, mas é perigoso.
- **Bônus de grupo:** XP extra ao caçar em grupo (ver [seção 19](#19-grupo-e-guilda)).
> ✅ **Decidido:** nível máximo 99, com a curva da tabela, ajustada depois dos testes de
> grind.

### Atributos: primários × secundários

A regra que evita confusão: **primários são os 4 que o jogador distribui. Secundários são todo o
resto e saem dos primários, do equipamento e dos buffs.** Os números de dano usam só os
secundários. Os primários nunca entram direto numa fórmula de dano; eles alimentam os secundários.

#### Primários (4)

| Primário | Sigla | O que alimenta |
|---|---|---|
| **Vitalidade** | VIT | HP máximo, regeneração de HP, defesa |
| **Inteligência** | INT | MP máximo, regeneração de MP, ataque mágico, **força dos buffs e das curas**, resistência mágica |
| **Força** | FOR | Ataque físico corpo a corpo, peso/limite de carga |
| **Destreza** | DES | Precisão, esquiva, ataque à distância (arco/besta), velocidade de ataque |

- Todo personagem começa com valores base por classe. Exemplo: o Guerreiro começa com mais FOR e
  VIT, o Mago com mais INT.
- **3 pontos por nível** pra distribuir à mão, **limite de 90 por primário**.
- Redistribuir só com o "Pergaminho da Renovação" (raro), 1 ponto por uso.
- **De onde vêm os primários:** só dos pontos distribuídos e da base da classe. **Equipamento e
  bônus não dão primário.** Fica claro que o primário é a "build" do personagem e o resto é
  equipamento. A única exceção são buffs raros de evento, que dão +primário com um ícone próprio.

#### Secundários

São muitos, então ficam agrupados. **Itens, modificadores, gravações, refino e buffs só mexem em
secundários.**

| Grupo | Secundário | Vem de (primário) | Também vem de | Limite |
|---|---|---|---|---|
| **Ataque** | Ataque físico | FOR (corpo a corpo) / DES (distância) | Arma, refino, bônus, buff | — |
| | Ataque mágico | INT | Arma, refino, bônus, buff | — |
| | Velocidade de ataque | DES (pouco) | Bônus, poção, buff | +100% |
| | Chance de crítico (taxa: % dos golpes que saem críticos) | DES (pouco) | Modificador, gravação, buff | **55%**, ampliável pelo "Limite de crítico" |
| | **Limite de crítico** (aumenta o teto acima) | — | Gravação (pergaminho raríssimo), skill passiva | **+15%** (teto absoluto: 70%) |
| | Dano crítico | — | Bônus | +150% |
| | Precisão | DES | Modificador, gravação | — |
| | Penetração (ignora defesa) | — | Modificador, gravação | 40% |
| | Dano contra espécie (monstro, morto-vivo, animal, demônio, jogador) | — | Bônus | +50% cada |
| | Dano de skill / Dano de ataque básico | — | Bônus | +50% |
| **Defesa** | HP máximo | VIT | Armadura, bônus, buff | — |
| | Defesa física | VIT (pouco) | Armadura, refino, bônus, buff | — |
| | Resistência mágica | INT (pouco) | Armadura, bônus | 60% |
| | Esquiva | DES | Modificador, gravação, buff | 40% |
| | Bloqueio (com escudo) | — | Escudo, bônus | 40% |
| | Resistências (fogo, gelo, raio, veneno, flecha, espada…) | — | Modificador, gravação | 60% cada |
| | Redução de dano crítico recebido | — | Bônus | 50% |
| **Recurso** | MP máximo | INT | Bônus, buff | — |
| | Regeneração de HP / MP | VIT / INT | Bônus, comida, buff | — |
| | Roubo de vida / Roubo de mana | — | Bônus, buff | 10% |
| **Utilidade** | Velocidade de movimento | — | Bônus, poção, buff, montaria | +60% |
| | Velocidade de conjuração | INT (pouco) | Bônus, buff | +50% |
| | Bônus de XP / de drop / de ouro | — | Itens de XP/drop, evento, guilda | — |
| | Chance de atordoar / desacelerar / envenenar | — | Arma (ex.: Maça), bônus | 20% |
| | Força de buff e cura | INT | Bônus | +50% |

- **Os limites valem pro total**, depois de somar tudo. Assim ninguém fica imortal nem com 100% de
  crítico.
- **No PvP, alguns limites são mais baixos** (ex.: esquiva no máximo 25%) e existe "resistência
  contra jogador".

#### Ordem de cálculo

Sempre a mesma, pra não ter ambiguidade:

1. **Base da classe + primários distribuídos** → primários finais (+ buff raro de evento, se houver).
2. **Primários → secundários base** (fórmulas fixas por classe; ex.: HP = base da classe +
   VIT × 40 + nível × 12).
3. **+ Equipamento:** ataque/defesa base do item × multiplicador do refino.
4. **+ Bônus dos itens e pedras** (valores planos e percentuais).
5. **+ Buffs e consumíveis** (do mesmo tipo, vale só o mais forte).
6. **Aplicar os limites** de cada secundário.
7. **Dano final** = (ataque × multiplicador da skill) × (1 + bônus percentuais) × (1 − defesa
   efetiva do alvo após penetração) × crítico × resistências.

> ✅ **Decidido:**
> - **Equipamento nunca dá primário**, nem acessórios. Isso é coerente com os acessórios fixos, que
>   só dão secundários.
> - Os limites da tabela ficam como ponto de partida, com os ✅ já decididos: taxa crítica com teto
>   de 55%, ampliável até 70%, e teto dos anéis.

---

## 8. Combate

**Já existe:** combate de ação com combos, lançador, aéreo, esquiva e impacto.

**Proposta oldschool:**
- **Monstros em bandos** e muitos **agressivos**: puxar 10 a 20 monstros e limpar com skill de área
  é o jeito de upar. O Guerreiro/Lâmina e o Mago/Elemental brilham nisso.
- **Clicar segurado ataca sem parar** (o "auto-ataque" de segurar o botão), além dos combos.
- **Poção no atalho** (teclas 1 a 4 pra poções, F1 a F4 pras skills).
- **Atributos de combate:** precisão vs. esquiva (o golpe pode errar), crítico, penetração
  (ignora defesa), bloqueio (escudo), resistências por elemento e **dano contra espécie** (+dano
  em mortos-vivos, animais, demônios), como no oldschool.
- **Monstros com espécie e elemento:** dá motivo pra ter equipamento diferente por mapa.

---

## 9. Itens e equipamento

**Já existe:**
- 9 espaços com visual: arma, escudo, cabeça, peito, ombros, mãos, pernas, pés e costas;
- armas, escudos e capas com desenho por nível.

**Proposta:**
- **Acessórios (sem visual):** 4 anéis, 1 colar, 2 brincos e 2 braceletes. Eles e a **capa** seguem
  um modelo próprio, de itens fixos com versões +N (ver [Acessórios e capas](#acessórios-e-capas)).
- **Faixas de material:** todo equipamento pertence a uma **faixa** (nível + material), com desenho
  próprio pra cada arma e armadura, cada vez mais imponente. Os nomes seguem uma **progressão de
  metal "realista"**, sem fantasia exagerada, e terminam no **Mítrio**:

  | Faixa | Nível | Faixa | Nível |
  |---|---|---|---|
  | Enferrujado | 1 | Aço Damasco | 50 |
  | Bronze | 10 | Cobalto | 60 |
  | Ferro | 20 | Platina | 70 |
  | Aço | 30 | Tungstênio | 80 |
  | Aço Temperado | 40 | Aço Negro | 90 |
  | | | **Mítrio** | 95 |

  Exemplo: o "Montante de Ferro" é nível 20 e qualquer monstro da faixa pode derrubar. Até a faixa
  Aço se compra no NPC (sem encaixes); depois, só drop e comércio.
- **Itens com nome** (de chefe): mesma base da faixa de material, mas com **visual exclusivo** e
  sempre grau **Lendário**. Valem pelo visual e pelo grau; não quebram a escada de faixas.
- **Restrição:** classe, nível mínimo e **requisito de atributo** em todo equipamento (ver [Dois tipos de arma por classe](#dois-tipos-de-arma-por-classe)).
- **O valor está no refino, no grau e na gravação** (seções 10 e 11). O item de fim de jogo de
  verdade é **Mítrio +9, grau Lendário, 3 encaixes (com Cinzel Supremo) e pergaminhos raríssimos
  gravados no nível 4**.

---

## 10. Refino

O refino é feito pelo **Ferreiro** na cidade e vale pra **armas, escudos e armaduras** (acessórios e
capas não refinam; eles sobem por versões +N). Cada nível pede **ouro + Pedra de Refino do tier do
item** (Baixo → Supremo).

> ✅ **Decidido: a falha não destrói o item.** No fim de jogo, o valor do item está nos
> encaixes e nas gravações (Cinzel Supremo, pergaminhos raríssimos). Um sistema que destrói o item
> apagaria meses de busca num clique e faria todo mundo parar de refinar. No modelo do Cabal, a
> falha faz o item **voltar de nível**, o que mantém o risco e a emoção sem ruína.

| Refino | Chance de sucesso | Se falhar |
|---|---|---|
| +0 → +1 | 95% | Só perde o material |
| +1 → +2 | 90% | Só perde o material |
| +2 → +3 | 85% | Só perde o material |
| +3 → +4 | 70% | Volta 1 nível |
| +4 → +5 | 60% | Volta 1 nível |
| +5 → +6 | 45% | Volta 1 nível |
| +6 → +7 | 30% | **Volta pra +3** |
| +7 → +8 | 18% | **Volta pra +3** |
| +8 → +9 | 10% | **Volta pra +3** |

- **Pergaminho de Bênção** (raro, com tier): impede que o item volte de nível; na falha só se perde
  o material.
- **Pergaminho de Precisão** (muito raro, com tier): +10% de chance naquela tentativa.
- **Os encaixes e as gravações nunca são afetados pelo refino.**
- **Visual do refino:** a arma brilha a partir do +7 e ganha aura e partículas no +9.
- Cada nível de refino aumenta muito o ataque/defesa base. **Um +9 é status.**

---

## 11. Modificadores e gravação

Poucos modificadores por item: **o que muda entre um item fraco e um forte é a *qualidade* do
modificador, não a quantidade.** A meta de fim de jogo é o **3º encaixe** e os **pergaminhos de
gravação raríssimos**.

### Anatomia de um item

| Camada | O que é | De onde vem | Muda? |
|---|---|---|---|
| **1. Base** | Ataque/defesa base, precisão base, requisitos de atributo e nível | Faixa de material + tipo do item | Nunca |
| **2. Grau** | Comum, Encantado, Raro, Heroico ou Lendário: define a **força** dos modificadores | Sorteado no drop/produção | Nunca |
| **3. Modificadores de drop** | **0 a 2** atributos secundários sorteados | Drop ou produção | Nunca (vêm com o item) |
| **4. Encaixes rúnicos** | **0 a 3** espaços onde o jogador **grava** o atributo que escolher | 0–2 vêm com o item; o Cinzel adiciona 1 | O jogador grava |
| **5. Refino** | +0 a +9, multiplica a base | Ferreiro ([seção 10](#10-refino)) | Sobe (ou o item quebra) |

**Máximo absoluto por item: 2 modificadores de drop + 3 gravações = 5 atributos extras**, além da
base e do refino.

### Grau: a qualidade, não a quantidade

Todos os graus podem vir com os mesmos 0 a 2 modificadores. **O grau decide o valor de cada um:**

| Grau | Cor | Chance no drop | Multiplicador | Ex.: HP máx. | Ex.: Chance de crítico | Ex.: Ataque |
|---|---|---|---|---|---|---|
| **Comum** | Branco | Comum | 1× | +20 | +1% | +4 |
| **Encantado** | Verde | Incomum | 2,5× | +50 | +2% | +10 |
| **Raro** | Azul | Raro | 4,5× | +90 | +3% | +18 |
| **Heroico** | Roxo | Muito raro | 6,5× | +130 | +4% | +26 |
| **Lendário** | Laranja | Raríssimo / chefe | 9× | +180 | +5% | +36 |

- Os exemplos são do nível de item 50. Itens de nível menor têm valores proporcionalmente menores.
- **Quantos modificadores de drop vêm**, igual pra todos os graus: 0 (40%), 1 (45%) ou 2 (15%).
- Cada modificador sai **só da lista do seu espaço** (tabela abaixo) e **não se repete** no mesmo
  item.
- O grau também melhora levemente a **base** (+0% a +10%), pra um Lendário "sem sorte" nos
  modificadores ainda valer algo.
- **Os modificadores de drop são definitivos.** O tipo e o valor ficam como o item caiu, sem
  pergaminho pra sortear de novo, e o valor é sempre o do grau do item. Quem quiser mudar o item
  usa os encaixes (gravação) e o refino, que são camadas separadas.
- Um drop Lendário tem **feixe de luz laranja, som próprio e anúncio no chat do mapa**.

### Tiers: os mesmos 5 em tudo

**Todo item de progressão** (Cinzel, Pergaminho de Gravação, Essência Rúnica, materiais de refino)
usa os **mesmos 5 tiers**, sempre ligados ao nível do equipamento em que funciona:

| Tier | Funciona em itens até o nível | Faixas de material |
|---|---|---|
| **Baixo** | 20 | Enferrujado, Bronze, Ferro |
| **Médio** | 40 | Aço, Aço Temperado |
| **Alto** | 60 | Aço Damasco, Cobalto |
| **Altíssimo** | 80 | Platina, Tungstênio |
| **Supremo** | 95+ | Aço Negro, Mítrio |

Ex.: "Cinzel (Alto)", "Pergaminho de Gravação: Taxa Crítica (Supremo)", "Essência Rúnica (Médio)".

### Encaixes rúnicos

- **Ao cair**, o item vem com **0, 1 ou 2 encaixes** (sorteado, independente do grau): 0 (50%),
  1 (35%) ou 2 (15%).
- **O máximo é 3.**
- **Cinzel** (o extensor):
  - abre **+1 encaixe** com **100% de acerto**, sem chance de falha;
  - **cada item só aceita 1 Cinzel na vida**: 0 → 1, 1 → 2 ou 2 → 3;
  - depois de usado, o item fica marcado "cinzelado" e não aceita outro;
  - por isso, **só um item que caiu com 2 encaixes chega a 3**. Um item de 2 encaixes "virgem" é o
    que todo mundo procura no fim de jogo.

| Cinzel | Onde cai | Dificuldade |
|---|---|---|
| **Baixo** | Masmorras de desafio de nível 1–30, monstros 15+ (raro) | Fácil (mas não trivial) |
| **Médio** | Masmorras de desafio 30–50, Pedras Corrompidas | Média |
| **Alto** | Masmorras de desafio 50–70, Pedras Corrompidas de nível alto | Difícil |
| **Altíssimo** | Masmorras de desafio 70–90, chefes de mundo | Muito difícil |
| **Supremo** | Masmorras de desafio 90+ e o chefe final | Raríssimo: a grande busca do jogo |

O tier do Cinzel (e de todo item de progressão) **acompanha o nível da fonte**: uma masmorra de
nível 20 dá coisas de tier Baixo, uma de nível 60 dá tier Alto. Ver [Masmorras](#masmorras).

### Gravação (preencher os encaixes)

Feita com o NPC **Gravador**, na cidade. Precisa de 3 coisas:

1. **Pergaminho de Gravação:** define **qual atributo** vai no encaixe (ex.: "Pergaminho de
   Gravação: Taxa Crítica (Alto)").
   - Existe um pergaminho por atributo da lista do espaço, em cada um dos 5 tiers.
   - O tier tem que alcançar o nível do item. Assim o jogador experimenta o crítico cedo num item
     barato, e o pergaminho Supremo de crítico fica pro fim de jogo.
2. **Essência Rúnica**, de **1 a 10**, do tier do item. Mais essência dá mais chance de sucesso e de
   sair o nível mais alto.
3. **Ouro.**

**Resultado:**
- **Sucesso:** o encaixe recebe o atributo em **nível 1, 2 ou 3**.
- **Nível 4:** só é possível usando **Essência Rúnica Pura** (variante raríssima de cada tier, que cai
  de chefes) junto com a essência normal. É o topo da busca.
- **Falha:** perde o pergaminho e a essência, e o encaixe continua vazio. **O item nunca quebra** na
  gravação; esse risco fica no refino.
- **Apagar:** o **Solvente** limpa 1 encaixe pra gravar de novo, perdendo o que estava nele.
- **Valores da gravação:** fixos por nível (1 a 4) e pelo nível do item, sem depender do grau.
  Exemplos no nível de item 50:
  - HP: +60 / +100 / +150 / +200;
  - Taxa crítica: +2% / +3% / +4% / +5%.

**Raridade dos pergaminhos de gravação, por atributo** (vale dentro de cada tier):

| Raridade | Atributos |
|---|---|
| **Fácil** | Ataque base, HP máx., defesa |
| **Média** | Precisão, resistências, regeneração |
| **Difícil** | Penetração, velocidade de ataque/conjuração, esquiva |
| **Muito difícil** | Dano crítico, dano em skills, dano contra espécie |
| **Raríssima** | **Taxa crítica**, **limite de crítico** |

- Gravar ataque base é fácil. Gravar taxa crítica no nível 4 num item de Mítrio com 3 encaixes é
  **a busca de fim de jogo**.
- **Só por gravação:** limite de crítico e dano em skills nunca vêm no drop.

### Lista de atributos por espaço

| Espaço | Atributos possíveis (drop e gravação) |
|---|---|
| **Arma** | Ataque físico/mágico, precisão, taxa crítica, dano crítico, penetração, velocidade de ataque/conjuração, dano contra espécie (monstro, morto-vivo, animal, demônio, jogador), dano do ataque básico, roubo de vida/mana · *só gravação:* limite de crítico, dano em skills |
| **Peito, pernas, cabeça** | HP máx., defesa, resistência mágica, resistências por elemento/tipo, redução de dano crítico recebido, regeneração de HP |
| **Ombros, mãos, pés** | Esquiva, velocidade de movimento, velocidade de ataque (mãos), precisão (mãos), resistências · *só gravação (mãos):* limite de crítico |
| **Escudo** | Bloqueio, defesa, HP máx., resistências, redução de dano à distância |

Acessórios e capa não entram nesta lista: eles não têm grau, modificadores sorteados nem encaixes
(ver abaixo).

### Acessórios e capas

Aqui não tem sorteio: **cada acessório é um item fixo e conhecido**, com **2 atributos fixos** (um
principal e um secundário). Ninguém "torce pra cair um anel bom". O jogador sabe que quer o *Anel do
Crítico* e vai atrás dele.

**Espaços:** 4 anéis, 1 colar, 2 brincos, 2 braceletes e a capa (a capa aparece no corpo).

**Regras:**
- **Sem grau, sem modificadores de drop, sem encaixes e sem refino no Ferreiro.**
- **A progressão é por versões +N** do mesmo item: *Anel do Crítico*, *Anel do Crítico +1*… até
  **+7**.
  - Cada versão **só cai pronta**, de fontes específicas. Não dá pra subir um +3 pra +4.
  - O jogador sabe onde farmar cada versão.
- **Pode usar acessórios iguais** (ex.: 2 Anéis do Combatente), **a não ser os marcados como
  "Único"**, que só podem ser usados 1 vez.
- **A capa segue o mesmo modelo** (atributos fixos e versões +N) e **muda de visual com o +N**:
  - barra e fivelas mais trabalhadas a partir do +3;
  - brasão e brilho a partir do +5;
  - a capa +7 de fim de jogo parece de fim de jogo.

**Teto dos anéis (só nos 4 anéis):**

| Atributo | Teto da soma dos 4 anéis |
|---|---|
| **Dano crítico** | **33%** |
| **Taxa crítica** | **10%** |

- O teto vale **só pros anéis**. Colar, brincos, braceletes e capa não têm teto próprio. Neles o
  crítico é raro e baixo (em torno de +1%), então ficam controlados pelo próprio desenho.
- **Os demais atributos dos anéis** (ataque, HP, precisão…) **não têm teto**: o valor fixo de cada
  anel já os controla.
- **O valor do anel raro é eficiência por espaço, não poder sem limite:**
  - o *Anel do Crítico +7* dá **30%** de dano crítico sozinho e quase bate o teto com **1 espaço**,
    deixando 3 livres;
  - sem ele, o jogador chega perto com 3 anéis fracos (3 × 10% = 30%), mas gasta 3 espaços;
  - um 2º anel de crítico em cima do +7 só rende os 3% que faltam: é desperdício;
  - quem chegou no fim de jogo com **taxa crítica e limite de crítico gravados na arma** não precisa
    de taxa crítica nos anéis e pode pôr tudo em dano crítico. **Isso é uma build eficiente, não um
    defeito do jogo.**
- O teto dos anéis é **separado** do teto geral do personagem: a taxa crítica total continua limitada
  a 55% (ampliável até 70%).

**Exemplos** (números hipotéticos, ajustados nos testes):

| Acessório | Principal | Secundário | +0 → +7 (principal) |
|---|---|---|---|
| Anel do Crítico | Dano crítico | Precisão | 5% → 30% |
| Anel da Mira | Taxa crítica | Precisão | 1% → 7% |
| Anel do Combatente | Ataque | HP | +5 → +40 |
| Anel do Arcano | Ataque mágico | MP | +5 → +40 |
| Anel da Muralha | Defesa | Resistências | +5 → +40 |
| Colar da Vida | HP | Regeneração de HP | +100 → +800 |
| Brinco do Sábio | MP | Força de buff/cura | +60 → +480 |
| Bracelete da Fúria | Velocidade de ataque | Ataque | 2% → 12% |
| Capa do Guardião | Defesa | HP | — |
| Capa do Andarilho | Esquiva | Velocidade de movimento | — |
| Capa do Arcanista | Resistência mágica | MP | — |

**Onde cai cada versão:**

| Versão | Onde cai |
|---|---|
| +0 | Loja do NPC, Joalheiro e masmorras de nível 1–30 |
| +1, +2 | Masmorras de nível 15–45 e Pedras Corrompidas |
| +3, +4 | Masmorras de nível 45–70 |
| +5, +6 | Masmorras de nível 70–90 |
| +7 | Só masmorras de desafio 90+ (raríssimo) |

Cada acessório tem as **suas** masmorras: o Anel do Crítico cai na Toca dos Lobos (+0), no
Mosteiro do Silêncio (+3/+4) e assim por diante. O jogador sabe onde farmar cada um (ver
[Masmorras](#masmorras)).

> ✅ **Decidido:**
> - Encaixes 0–2 no drop, máximo 3.
> - Cinzel com 100% de acerto, 1 por item.
> - Os mesmos 5 tiers (Baixo → Supremo) em Cinzel, Pergaminho, Essência e materiais.
> - Pergaminhos com raridade por atributo.
> - Nível 4 de gravação só com Essência Pura.
> - Modificadores de drop definitivos, sem sortear de novo.
> - Taxa crítica com teto de 55%, ampliável até 70%.
> - Nomes realistas, sem copiar outro jogo.
> - Acessórios e capa:
>   - itens fixos com 2 atributos e versões +N até o +7, que só caem prontas;
>   - acessórios iguais permitidos, menos os "Únicos";
>   - teto só nos anéis: 33% de dano crítico e 10% de taxa crítica.

---

## 12. Drop

**Proposta oldschool:**
- O item cai **no chão**.
  - **Dono temporário:** por **10 segundos** o item é de quem deu mais dano (ou do grupo dele).
    Depois fica livre pra qualquer um, então ser rápido importa.
  - O ouro também cai no chão e se pega andando por cima.
- **Chance baixa:**

| O quê | Chance aproximada |
|---|---|
| Ouro | Quase sempre |
| Poções, materiais comuns | Comum |
| Equipamento | Em monstros do mapa ~1%; em masmorras bem mais, com foco no tipo da masmorra (grau e encaixes sorteados, ver [seção 11](#11-modificadores-e-gravação)) |
| Livro de Técnica | ~0,1% em monstros 30+; mais alto em Pedras Corrompidas |
| Pedra de Refino | Comum em monstros, farta em Pedras Corrompidas (tier pelo nível do mapa) |
| Essência Rúnica | Comum em Pedras Corrompidas; rara em monstros |
| Pergaminhos de Gravação | Fáceis ~0,5%; raríssimos ~0,005% (mais em Pedras Corrompidas e chefes) |
| Cinzel | Ver a tabela na [seção 11](#encaixes-rúnicos) |
| Cristal de Foco | ~0,05% em mapas 60+ |
| Item com nome (chefe) | 2 a 10% por chefe |
| Acessórios e capas +N | Por faixa de masmorra (ver [Acessórios e capas](#acessórios-e-capas)) |

- **Chefes** têm respawn longo (2 a 8 horas, com variação) e são disputados. Quem estiver lá
  ganha, e isso gera conflito e PvP. É o oldschool.
- **Sem proteção contra azar.** Isso é deliberado: a raridade faz parte do valor.
- **Todo item do jogo pode cair**, em todos os níveis. Não existe item que "só se compra": a loja do
  NPC vende o básico (equipamento até a faixa Aço, sem encaixes), mas tudo também cai.
- **O nível do drop acompanha a fonte:** um monstro ou uma masmorra de nível N derruba equipamento
  de nível **N−5 a N+3** e, às vezes (~5%), até **N+5**. O tier dos itens de progressão segue a
  mesma regra.
- **Penalidade por diferença de nível:** nos **mapas abertos**, monstros muito abaixo de você não
  derrubam nada de valor. **Nas masmorras de garimpo essa penalidade não existe** (só a de XP),
  porque elas são feitas pra farmar ouro na quantidade (ver [Masmorras](#masmorras)).

> ✅ **Decidido:** o drop tem dono por 10 s e depois fica livre (oldschool). Os itens de chefe
> ficam com o grupo que deu mais dano por 30 s.

---

## 13. Inventário, armazém e comércio

- **Inventário em grade com tamanhos:**
  - poções, pergaminhos, essências e acessórios ocupam 1 quadrado; armas 1×3 e armaduras 2×2;
  - **45 quadrados** no início, até 90 com expansão (item raro ou missão);
  - organizar a mochila faz parte da graça.
- **Itens empilháveis:** até 200 por pilha.
- **Armazém:**
  - **45 espaços** na cidade, **com senha**;
  - compartilhado entre os personagens da conta;
  - expande pra 90 com item.
- **Comércio entre jogadores:**
  - **Troca direta:** janela dupla com confirmação.
  - **Barraca pessoal:** o jogador abre uma barraca na cidade com preços e pode ficar ausente
    vendendo. A cidade vira um mercado vivo, estilo oldschool.
  - **Sem casa de leilões global:** quem quer comprar procura nas barracas, e o preço é decidido
    pelos jogadores.

> ✅ **Decidido:** inventário em grade com tamanhos; comércio só por barracas + troca direta.
> Com poucos jogadores, uma casa de leilões global esvazia a cidade; as barracas concentram todo
> mundo em Tresvias.

---

## 14. Consumíveis

- **Poções de HP (vermelha) e MP (azul)** em 3 tamanhos. Usadas o tempo todo, são a base da
  economia de ouro.
- **Poções de atributo:** velocidade de ataque, velocidade de movimento, ataque, defesa e crítico,
  com 10 a 30 minutos de duração.
- **Elixires raros** (ver [Buffs](#6-buffs)).
- **Pergaminhos:**
  - de retorno à cidade;
  - de localização (volta pra um ponto marcado);
  - Bênção e Renovação (vistos acima). Cinzel, Pergaminhos de Gravação, Essência e Solvente: ver a [seção 11](#11-modificadores-e-gravação).
- **Comida** feita pela pesca e coleta, com buffs leves e longos.

---

## 15. Life skills e produção

> ⚠️ **Substituída** por [`../valdera-classico/OFICIOS.md`](../valdera-classico/OFICIOS.md): equipamento não se fabrica, só cai; a coleta vira
> material de reforço e runas. O texto abaixo fica só como histórico.

Estilo oldschool: **a produção passa por NPCs e materiais**, não por um sistema de crafting livre.

| Life skill | Como funciona | Produz |
|---|---|---|
| **Pesca** | Isca + vara, num rio ou lago; um minigame simples de "fisgar". O nível da pesca sobe com o uso | Peixes (comida); peixes raros que, ao abrir, têm itens (anéis, essência rúnica, ouro) |
| **Mineração** | Picareta nos veios das cavernas e montanhas | Minério, usado no refino e pra fazer joias no Joalheiro |
| **Coleta de ervas** | Nos campos e florestas | Ervas, levadas ao Alquimista pra virar poções e elixires |
| **Esfolar** | Em monstros-fera | Couro, pra armaduras de couro no Artesão |

- **NPCs produtores:** Ferreiro (refino), Gravador (gravação), Alquimista (poções), Joalheiro
  e Artesão (armaduras e bolsas de couro). Cada receita pede **materiais + ouro** e tem chance de
  falha.
- **Joalheiro:** por enquanto, faz **só as versões +0** dos acessórios (anéis, colar, brincos,
  braceletes) a partir de minério. As versões +N continuam vindo **só de drop**. Ele pode ganhar
  mais funções no futuro.
- **Pesquisador:** um NPC que pede itens específicos de monstros (pena de harpia, dente de lobo
  velho) em grande quantidade.
  - **Cada entrega pode ser rejeitada** (50% de chance).
  - Ao completar, o bônus é **permanente** e sempre de **secundário** (+velocidade de movimento,
    +ataque, +defesa).
  - É um grind clássico.

> ✅ **Decidido:** a produção é feita pelos NPCs (Ferreiro, Gravador, Alquimista, Joalheiro,
> Artesão) com materiais das life skills e do drop. Não existe crafting livre do jogador.

---

## 16. Mundo, mapas e Pedras Corrompidas

### Aurem: a história

Há 300 anos, o **Império de Aurem** dominava o continente de **Valdera**. No auge, o último
imperador, **Ausônio**, tentou dominar uma pedra de poder, a **Pedra-Mãe**. Ela se partiu, a capital
caiu e os fragmentos se espalharam pela terra.

Esses fragmentos são as **Pedras Corrompidas**: até hoje brotam do chão e corrompem os animais e as
pessoas em volta. Por isso elas surgem nos mapas e chamam monstros.

**Os mortos-vivos também vêm da corrupção**, não de magia de necromancia (que não existe como classe
no jogo). Perto dos fragmentos, os corpos antigos se levantam. Por isso a Necrópole e a Cidadela
Caída, onde a Pedra-Mãe se partiu, estão cheias deles. O alquimista imperial **Morvan** estudava os
fragmentos numa torre e foi o primeiro a ser consumido por eles.

Do império caído nasceram duas nações rivais, que disputam a terra e as ruínas da capital antiga:
- a **Coroa de Altamonte**, herdeira da nobreza;
- a **Liga de Ferrovale**, que nasceu das cidades mineiras e mercantes.

Entre elas fica **Tresvias**, "a cidade das três estradas", uma cidade de comércio neutra onde todo
mundo começa.

### Mapas

**Mapas grandes e abertos** por faixa de nível, com **canais** (o mesmo mapa em 4 a 6 cópias pra
dividir os jogadores).

| Mapa | Nível | Monstros / destaque | Chefe |
|---|---|---|---|
| **Tresvias** | — | Cidade neutra: NPCs, Ferreiro, Gravador, armazém, barracas | — |
| **Vale do Trigal** | 1–15 | Lobos, javalis, ursos; primeiras Pedras Corrompidas | — |
| **Estrada Velha** | 15–30 | Bandidos, ogros | **Varro, o Rei dos Bandidos** |
| **Marca de Cinza** (mapa de guerra) | 30+ | Fortalezas das 2 nações; **PvP entre nações** | — |
| **Mata do Breu** | 25–40 | Floresta fechada e escura; aranhas gigantes | **A Tecelã** (aranha-mãe) |
| **Salinas Mortas** | 35–50 | Deserto de sal; escorpiões, saqueadores | **Khaled, Senhor dos Saqueadores** |
| **Serra Branca** | 45–60 | Montanhas nevadas; lobos brancos, trolls | **O Grifo da Serra** (chefe de mundo, sem aviso) |
| **Cratera de Brasa** | 60–80 | Vulcão; golens de pedra, salamandras | **Colosso de Basalto** |
| **Necrópole de Aurem** | 70–90 | Cemitério do antigo império; mortos-vivos; Cristais de Foco | **O Rei Ossudo** |
| **Aurem, a Cidadela Caída** | 85–99 | A capital destruída, onde a Pedra-Mãe se partiu | **Ausônio, o Último Imperador** (chefe final) |

**Pedras Corrompidas** (a mecânica central de grind):
- pedras grandes que **surgem aleatoriamente** nos mapas, conforme o nível do mapa;
- quando você as ataca, **chamam ondas de monstros** pra defendê-las;
- ao quebrar, dão um **drop farto**: Livros de Técnica, Essência Rúnica, Pergaminhos de Gravação, Cinzéis, materiais de refino,
  ouro e itens;
- são a principal fonte de progresso, e o grupo as disputa.

**Chefes de mundo:** respawn longo e aleatório, sem aviso.

### Masmorras

**Há várias masmorras em cada faixa de nível, do nível 8 ao 97.** Chegar ao nível máximo não é o
único objetivo: no caminho, o jogador faz masmorras, e cada uma serve pra uma coisa. Grupo de 1 a 8
jogadores.

**3 tipos de masmorra:**

| Tipo | Pra que serve | O que cai | Entrada |
|---|---|---|---|
| **Especialidade** | Farmar **um tipo de item** específico | Chance bem maior dos tipos da masmorra (ex.: "armas pesadas", "cajados e robes") e dos acessórios dela | Passe que cai no mapa; 1 entrada a cada 2 h |
| **Garimpo** | **Fazer ouro na quantidade** | **Muitos** monstros e **muitos** itens de tier **Médio ou Alto**, mais materiais e Pedras de Refino. **Nunca** Altíssimo/Supremo, Cinzel nem pergaminho raríssimo | Passe barato na loja; sem limite de entradas |
| **Desafio** | Chefe difícil, recompensa rara | Poucos itens, mas com chance de Cinzel do tier, pergaminhos difíceis/raríssimos, acessórios +N altos e itens com nome | Passe raro; 1 entrada por dia |

- **O nível do drop acompanha a masmorra** (N−5 a N+3, às vezes N+5).
- **O garimpo é o "emprego" do jogador forte.** Um jogador de fim de jogo pode farmar uma masmorra
  de garimpo de nível 60 sem a penalidade de drop. Ele tira muitos itens de tier Alto e vende
  barato, mas em quantidade: ganha dinheiro **na base da quantidade, não da qualidade**. Isso
  também abastece o mercado dos jogadores de nível médio.
- **Cada masmorra tem identidade:** mapa próprio, monstros, chefe e uma lista do que cai com mais
  frequência, pra o jogador saber **onde farmar o quê**.

**Lista inicial** (nomes provisórios no mesmo estilo; o conteúdo cresce por fases):

| Masmorra | Nível | Tipo | Foco do drop | Chefe |
|---|---|---|---|---|
| **Toca dos Lobos** | 8 | Especialidade | Armas precisas (espada, daikatana, arco, varinha) de Enferrujado/Bronze; Anel do Crítico +0 | Lobo Cinzento |
| **Celeiro Abandonado** | 10 | Garimpo | Equipamento Enferrujado/Bronze em quantidade, poções, Pedra de Refino (Baixo) | — |
| **Gruta do Javali-Rei** | 14 | Desafio | Cinzel (Baixo), Colar da Vida +1 | Javali-Rei |
| **Mina do Corvo** | 20 | Especialidade | Armas pesadas (montante, maça, machado grande, besta) de Bronze/Ferro | O Capataz (ogro) |
| **Cripta da Vila Velha** | 22 | Especialidade | Cajados, varinhas e robes; Brinco do Sábio +0/+1 | Sacristão Corrompido |
| **Esconderijo dos Bandidos** | 25 | Garimpo | Equipamento de Ferro e couro em quantidade, ouro | — |
| **Fortim Abandonado** | 28 | Desafio | Armaduras de placas de Ferro, Cinzel (Baixo), pergaminhos difíceis (Baixo) | Capitão Desertor |
| **Covil da Tecelã** | 35 | Especialidade | Arcos, bestas e couro de Aço; Anel da Mira +1 | A Tecelã |
| **Pedreira de Salgema** | 40 | Garimpo | Equipamento de Aço/Aço Temperado em quantidade, Pedra de Refino (Médio) | — |
| **Torre de Morvan**, andares 1–4 | 40–55 | Desafio | Cinzel (Médio), pergaminhos difíceis (Médio); um chefe por andar | Guardiões da torre |
| **Forte dos Saqueadores** | 45 | Especialidade | Armas pesadas de Aço Temperado; Bracelete da Fúria +1/+2 | Sargento Saqueador |
| **Mosteiro do Silêncio** | 55 | Especialidade | Armas precisas de Aço Damasco; Anel do Crítico +3/+4 | O Abade Silencioso |
| **Minas de Cobalto** | 60 | Garimpo | Equipamento de Aço Damasco/Cobalto (tier **Alto**) em grande quantidade. O garimpo favorito do fim de jogo | — |
| **Câmaras de Gelo** | 62 | Especialidade | Armaduras de placas e escudos de Cobalto; Capa do Guardião +3/+4 | Troll Ancião |
| **Torre de Morvan**, andares 5–9 | 55–75 | Desafio | Cinzel (Alto), pergaminhos muito difíceis (Alto) | **Morvan, o Alquimista Imperial** (topo) |
| **Forja da Cratera** | 72 | Especialidade | Armas pesadas de Platina/Tungstênio; Bracelete da Fúria +5 | Ferreiro de Brasa |
| **Catacumbas Imperiais** | 80 | Especialidade | Armas precisas, cajados e varinhas de Tungstênio; Anel do Crítico +5/+6 | Guarda Imperial Caído |
| **Salão do Rei Ossudo** | 86 | Desafio | Cinzel (Altíssimo), pergaminhos raríssimos (Altíssimo) | O Rei Ossudo |
| **Arsenal de Aurem** | 92 | Especialidade | Armas de Aço Negro e Mítrio | Mestre de Armas Imperial |
| **Jardins Imperiais** | 94 | Especialidade | Armaduras, escudos e capas de Aço Negro e Mítrio; capas +6 | A Jardineira de Pedra |
| **Aurem, a Cidadela Caída** | 97 | Desafio | Cinzel (Supremo), pergaminhos raríssimos (Supremo), Essência Pura, acessórios +7 | **Ausônio, o Último Imperador** |

> ✅ **Decidido:**
> - Várias masmorras por faixa, de 3 tipos (especialidade, garimpo, desafio).
> - O nível do drop acompanha a masmorra.
> - O garimpo dá tier Médio/Alto em quantidade, sem penalidade de drop, pra fazer ouro.

> ✅ **Decidido:** mundo, história, nações, cidade, mapas e chefes como acima.

---

## 17. Missões

Poucas e funcionais. **Elas não são o principal caminho de XP.**

- **Missões de nível:** a cada 5 níveis, uma carta com "mate X monstros", que dá ouro, alguns itens
  e um pouco de XP.
- **Missões de skill:** liberar a doutrina (nível 5), a montaria (nível 25), a escolha de nação
  (nível 30) e o estágio Mestre de cada skill.
- **Pesquisador:** ver [seção 15](#15-life-skills-e-produção).
- **Missões diárias de caça:** "derrote 50 monstros no Deserto", com recompensa em pergaminhos e
  poções.
- **Pergaminhos de missão aleatórios:** caem de monstros e pedem coisas variadas, com recompensas
  surpresa.

---

## 18. Montaria

- **Licença no nível 25** (missão).
- **Cavalo com 3 estágios:**
  - **Cavalo de Viagem:** só anda rápido;
  - **Cavalo de Combate:** luta montado, com 1 skill de investida;
  - **Cavalo de Guerra:** 3 skills montadas e mais defesa.
- O cavalo sobe de estágio com **Insígnias de Montaria** (com tier, de missões e drop) e precisa
  ser **alimentado** (consumível), senão fica fraco.
- Pode morrer em combate. Revive com item.

> ✅ **Decidido:** montaria com 3 estágios e combate montado.

---

## 19. Grupo e guilda

> ✅ **Feito, sem servidor:** as regras valendo estão no [`SOCIAL.md`](SOCIAL.md). O grupo ficou em **5**, pra caber na tríade das masmorras.

**Grupo:**
- até **8 jogadores**;
- **XP dividida com bônus**: quanto mais membros, mais XP total;
- o **líder** pode ativar 1 "postura de grupo" (+ataque, +defesa ou +XP) que sobe com o nível dele.

**Guilda:**
- Criar exige nível 40 e muito ouro.
- **Cargos** com permissões.
- **Nível da guilda:** sobe com XP doada pelos membros (o membro abre mão de XP própria, um
  sacrifício oldschool) e libera **skills de guilda**:
  - buffs pros membros durante a guerra (+ataque, +defesa, cura em área);
  - mais vagas.
- **Terra da guilda:** um terreno comprado num mapa especial onde a guilda constrói sede, ferreiro
  próprio (com chance de refino um pouco maior) e altar de bônus.
- **Guerra de guildas:** ver [PvP](#20-pvp-alinhamento-e-guerra).
- **Ranking de guildas** por pontos de guerra.

---

## 20. PvP, alinhamento e guerra

> O duelo já existe, e as regras dele estão no `PVP.md`, que vale onde discordar daqui.

**PvP aberto com alinhamento** (karma):
- Fora da cidade, você pode **ligar o modo PK** e atacar qualquer um.
- **Alinhamento:** um número sob o nome, com cor.
  - Matar monstros sobe o alinhamento devagar.
  - **Matar jogador inocente** derruba bastante. Matar quem já é negativo não pune.
- **Alinhamento negativo** (o jogador vira "assassino", nome em vermelho):
  - **ao morrer, pode derrubar itens do inventário** (não os equipados);
  - no **fundo do poço** do alinhamento ("Assassino Infame"), há também uma chance pequena de
    derrubar **1 peça equipada** (nunca a arma);
  - os guardas da cidade atacam;
  - o jogador perde descontos nas lojas.
- Quem é **positivo** não perde itens ao morrer em PvP.
- **Modos:** paz, guilda (ataca só inimigos de guerra), nação (ataca só a outra nação) e livre.

**Guerra de nações:**
- Na Marca de Cinza, a outra nação é sempre alvo livre.
- **Evento semanal de guerra**: as 2 nações disputam as fortalezas da Marca de Cinza, e a vencedora ganha
  a **Bênção da Nação** (+XP e +drop por uma semana).
- **Equilíbrio de números:** se uma nação estiver bem menor, ela ganha um bônus de defesa na guerra
  e um bônus de XP pra atrair jogadores novos.

**Guerra de guildas:**
- Declarada pelo líder, em vários tipos:
  - **campo aberto:** os membros se atacam em qualquer mapa;
  - **arena:** batalha agendada num mapa fechado;
  - **bandeira:** capturar e defender.
- Com placar e ranking.

**Duelo e torneio:** duelo consentido em qualquer lugar e torneio mensal com prêmio.

> ✅ **Decidido:** PvP aberto fora da cidade, com alinhamento. Assassinos perdem itens do
> inventário, e só no fundo do poço arriscam 1 peça equipada. O risco existe, mas o investimento de
> fim de jogo não some por um erro.

---

## 21. Morte e penalidades

- **Perde XP ao morrer**: de 2% a 5% do nível atual, crescendo com o nível. Não cai de nível.
- **Renascer:**
  - **na cidade**, sem custo extra;
  - **no local**, com 50% de HP e 10 s de fraqueza (−dano).
- O Paladino/Guardião pode reviver aliados, com perda menor.
- **Morrer pra jogador** não tira XP, a não ser que você seja assassino (alinhamento negativo).
- **Assassinos** podem derrubar itens (ver [seção 20](#20-pvp-alinhamento-e-guerra)).

---

## 22. Economia

- **Moeda:** ouro.
- **Fontes de ouro:** chão (monstros), venda pro NPC e missões.
- **Sumidouros:**
  - **refino e gravação** (os maiores);
  - poções;
  - consertos/serviços dos NPCs;
  - taxa ao abrir barraca;
  - criação de guilda, terra da guilda;
  - teleporte por NPC entre mapas.
- **Itens de valor real** (livros, cinzéis, pergaminhos de gravação raros, pergaminhos de bênção, itens +9, itens com 2 encaixes "virgens") viram a "moeda forte"
  entre jogadores.
- **Limites de ouro** por personagem (ex.: 2 bilhões) pra evitar exploração.

---

## 23. Monetização

> ✅ **Decidido:** se houver monetização, **só cosmético e conveniência** (visuais, mais espaço
> de armazém, montarias visuais). **Nunca** vender Cinzel, Pergaminho de Gravação, Pergaminho de
> Bênção, Livro de Técnica nem acessórios +N. Toda a busca do fim de jogo depende de esses itens
> serem conquistados, e vendê-los foi o que estragou muitos MMOs oldschool (pay-to-win).

---

## 24. Plataforma e técnica

- **Navegador, foco no PC** (teclado + mouse, com atalhos 1–4 e F1–F4). Celular fica pra depois.
- **Arquitetura:**
  - a **lógica do jogo** (regras, dano, IA, drop, itens, refino) fica separada do **desenho na
    tela** desde já, pra poder ir pro servidor sem reescrever;
  - no online, **o servidor manda em tudo**: chance de refino, drop e dano são decididos lá,
    nunca no cliente;
  - servidor em **Node.js + WebSocket**, banco **PostgreSQL**;
  - cada mapa/canal é um processo.
- **Repositório próprio** quando o online começar.
- **Hospedagem paga** pro servidor.

> ✅ **Decidido:** PC primeiro. O celular fica pra depois do online estável.

---

## 25. Primeira versão jogável

A **v0.1 (single-player)** existe pra provar o ciclo oldschool antes de crescer:

- [ ] Tresvias + Vale do Trigal (1–15) + Estrada Velha (15–30)
- [ ] Masmorras: Toca dos Lobos (especialidade), Celeiro Abandonado (garimpo), Gruta do Javali-Rei (desafio) e Mina do Corvo (especialidade)
- [ ] 6 tipos de monstro em bandos, 1 chefe, **Pedras Corrompidas**
- [ ] XP com curva dura, nível até 30, 3 pontos de atributo por nível
- [ ] Doutrinas no nível 5 com **todas as 6 skills de doutrina** + buffs, evolução Básico → Avançado (livros)
- [ ] Drop no chão com ouro, poções, equipamento (faixas Enferrujado, Bronze e Ferro), livros, Pedras de Refino e Pergaminhos de Gravação (Baixo)
- [ ] Inventário em grade (45), armazém, NPC loja e **Ferreiro com refino +0 a +9**
- [ ] Graus (Comum → Lendário), modificadores de drop, encaixes, Cinzel (Baixo) e gravação
- [ ] Acessórios fixos +0 a +2 (4 anéis, colar, brincos, braceletes) e capas
- [ ] Perda de XP ao morrer
- [ ] Missões de nível a cada 5 níveis
- [ ] Save no navegador

**v0.2 online:** os mesmos mapas com vários jogadores, chat, grupo, troca, barraca e PvP com
alinhamento.

Depois: guildas, nações e Marca de Cinza, montaria, life skills e mapas acima do nível 30.

---

## 26. Resumo das decisões

| # | Tema | Situação | O quê |
|---|---|---|---|
| 1 | Facções | ✅ Decidido | 2 nações (Coroa de Altamonte × Liga de Ferrovale), escolhidas depois do nível 16; Tresvias neutra |
| 2 | Classes | ✅ Decidido | 5 classes × 2 doutrinas; gênero escolhível; só humanos; "Caçador(a)" |
| 3 | Armas | ✅ Decidido | 2 por classe, "pesada × precisa" com requisito de atributo; Guerreiro: Montante × Daikatana |
| 4 | Skills | ✅ Decidido | Básico → Avançado (livros) → Especialista (cristais) → Mestre; 1 tentativa/dia; sem custo de alinhamento |
| 5 | Nível | ✅ Decidido | Máximo 99, curva dura |
| 6 | Atributos | ✅ Decidido | Primário × secundário separados; equipamento nunca dá primário |
| 7 | Taxa crítica | ✅ Decidido | Teto 55%, ampliável até 70% pelo Limite de crítico |
| 8 | Tiers | ✅ Decidido | Os mesmos 5 (Baixo → Supremo) em todo item de progressão |
| 9 | Faixas de material | ✅ Decidido | Enferrujado → Bronze → Ferro → Aço → … → Aço Negro → Mítrio |
| 10 | Modificadores | ✅ Decidido | Grau muda a qualidade; 0–2 de drop, definitivos |
| 11 | Encaixes e gravação | ✅ Decidido | 0–2 no drop, máx. 3; Cinzel 100%, 1 por item; pergaminhos com tier e raridade; nível 4 com Essência Pura |
| 12 | Acessórios e capas | ✅ Decidido | Fixos, +0 a +7 só por drop; iguais permitidos (menos "Únicos"); teto só nos anéis: 33% dano crítico, 10% taxa crítica; Joalheiro faz só +0 |
| 13 | Refino | ✅ Decidido | +0 a +9; a falha **não destrói**: volta de nível (até +3 no pior caso); Bênção protege |
| 14 | Drop | ✅ Decidido | No chão, dono por 10 s (chefe: 30 s pro grupo); todo item pode cair; o nível do drop acompanha a fonte |
| 15 | Inventário e comércio | ✅ Decidido | Grade com tamanhos; barracas + troca direta, sem leilão |
| 16 | Produção | ✅ Decidido | Pelos NPCs, sem crafting livre |
| 17 | Montaria | ✅ Decidido | 3 estágios (Viagem, Combate, Guerra) |
| 18 | PvP | ✅ Decidido | Aberto com alinhamento; assassino perde inventário (equipado só no fundo do poço, nunca a arma) |
| 19 | Monetização | ✅ Decidido | Só cosmético/conveniência, se houver |
| 20 | Plataforma | ✅ Decidido | PC primeiro |
| 21 | Mundo e lore | ✅ Decidido | O jogo se chama **Aurem** (nome do império caído); continente de Valdera; Império de Aurem e a Pedra-Mãe (origem das Pedras Corrompidas e dos mortos-vivos, sem necromancia); Tresvias; mapas e chefes da seção 16 |
| 22 | Masmorras | ✅ Decidido | Várias por faixa, de 3 tipos (especialidade, garimpo, desafio); lista inicial na seção 16 |
