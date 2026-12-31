# Masmorras de grupo
Pronto: cópias por grupo (`servidor/luta.ts`, `npm run copias`), fila própria (`src/sim/social/fila.ts`), regra da tríade (`data/grupo.ts`, `npm run triade`), salas com portão (`src/sim/salas.ts`, `npm run especiais`), a aba Masmorras em Social, o portal de Tresvias e a primeira masmorra: **Aqueduto Afogado** (nível 15). Faltam as outras sete.

## Como funciona pra quem joga
- Entra-se na fila em Social, aba Masmorras, de qualquer lugar, ou pelo portal de Tresvias, que abre a mesma aba. Sozinho ou com o grupo pronto. Fechou o grupo, todos têm 30 s pra dizer sim.
- Cada grupo tem a sua cópia. Portão só abre com a sala limpa.
- Todos voltam pra onde estavam antes de entrar: ao vencer (pisando no portal, ou sozinho em 3 min), se o grupo inteiro cair, ou se a pessoa sair.
- Chefe larga em dobro. A primeira vitória do dia dá a cada um uma peça da própria classe, rara ou melhor (`premioDaMasmorra` em loot.ts; o dia fica em `dia["fim:<nome>"]`).
- Clérigo levanta aliado caído com Reviver a partir do nível 10, a cada 2 min.

## A tríade (pedido do dono: "tem que funcionar perfeito")
- **O tanque segura de verdade.** Na cópia, a pancada comum pesa pela armadura de quem leva (`esmaga`): tanque do nível leva o normal, tecido leva mais que o dobro. Não olha classe: quem vem muitos níveis acima aguenta na força.
- **O nível é o da masmorra, nunca o do jogador.** No nível dela, sem tanque não se passa; vinte níveis acima, qualquer grupo passa.
- **Provocar vem cedo.** Guerreiro: Provocar (10), Abrir a Guarda (12, colado), Chamado à Luta (15, o bando inteiro a 6 quadrados). Paladino: Palavra Dura (10) e Peso da Lei (12, colado). Provocar e Palavra Dura dão 15% menos dano enquanto duram, e Abrir a Guarda 25%; contra jogador vale um terço disso.
- **Poção não substitui o suporte:** a de vida leva 30 s pra voltar lá dentro. O dano que pega o grupo todo é o que um Clérigo do nível repõe (uns 60 de vida por segundo no 17), nem mais nem menos.
- **Quem o chefe chama vem mais fraco** que o bando da sala (`porteEspecial(..., chamado)`): o tanque já está com o chefe em cima.
- **Ter as classes não basta (pedido do dono).** Equipamento: com peça do nível 8 num grupo de nível 17, ninguém passa. Mecânica: golpe avisado de chefe tira 24% da vida, vezes a força dele, com qualquer armadura (`VERMELHO`); quem veio muito acima do nível sente menos.
- **Medir com seis tentativas por caso, não três** (`npm run triade`, em partes: `PARTE=0/13` a `12/13`). Robô de nível 17, peças do nível, encantadas, +1. Desviando de 85% dos avisos: com guerreiro 6 em 6, com paladino 5, em trio 3, com bardo curando 2. Desviando de 30%, ou sem tanque, ou sem cura: 0.
- **O suporte tem que fazer falta:** todo chefe tem dano que pega o grupo inteiro e não dá pra desviar, no ritmo que um Clérigo repõe.
- **Quem bate** bate no alvo do tanque e sai do vermelho; golpe avisado no chão não usa `esmaga`.

## Como se arruma o bando (toda sala)
- Bando junto: todos a até 3 quadrados do meio dele. Mexeu em um, vem o bando inteiro.
- Um bando de cada vez: do mais perto de um até o mais perto do outro, pelo menos 10 quadrados, ou uma parede no meio.
- No caminho do grupo, de frente, com chão livre de 7 quadrados antes dele: o tanque entra primeiro e puxa todos.
- Quem atira de longe fica atrás do bando, dentro do alcance do Chamado à Luta, nunca num canto separado.
- Nenhum bando nas costas do grupo, nem nascendo em cima do suporte. Reforço de chefe entra por uma porta que se vê, com aviso.
- Sala de chefe: pelo menos 13 x 13 livres, pra o tanque virar o chefe de costas pro grupo.
- Cada masmorra só entra no jogo depois de medida em `tools/triade.ts` com ela mesma, no nível dela.

## Ao fazer a próxima
- Planta em `data/<nome>.ts`, linha em `especiais.ts` e em `deGrupo()` de caves.ts, monstros e chefes com `body`, som em `sons-chefes.ts`, rosto (`node tools/icones.mjs bichos`).
- `node tools/chao.mjs masmorras` grava o chão do servidor. Depois: `especiais`, `copias`, `triade`, `sons`, `corpos`, `online`.
- Só a prova do grupo ligado de verdade: `SO=grupo npm run online`.

## Plano
- Servidor: cada grupo ganha uma `new Arena(true, true)` (isolada). Em luta.ts trocar `this.A` por `J.W.A` onde é do jogador; `cheb` entre jogadores só vale com a mesma arena; `mapa` vira `masmorra:<n>` em mundo.ts situa().
- Portão: conjunto de quadrados fechados por cópia, embrulhando `W.map.blocked`; o cliente recebe o estado em `eu.sala` e fecha igual.
- Entrar guarda `ch.d.volta`; sair, cair fora do grupo ou fechar a cópia devolve pra lá. Cópia vazia fecha em 10 min. Respawn zerado (A.respawns = []).
- Salas: limpa, ondas, fontes (chamadores), ladrão da chave (MEC persegue), travessia com perigo no chão (Ev "perigo"), gêmeos (um levanta o outro em 12 s).
- Andares: colunas CAVE_X + 1120 + k*70; `zones: []` e `povo` pra aquecer; não entram no mundo comum.
- **Fundição: o que o dono decidiu (31/12/2026).** Só em grupo. "Bem elaborada" é a PROGRESSÃO, não a história: bando, chefe, bando, chefe, cada um pior que o anterior, e chefe épico com etapas. **Sem mini missão dentro** (nada de escolta, quebrar fole, objeto escondido, corrida). **O cenário não muda no meio da luta** (nada de chão que quebra). O Rei de Bronze: 1 O Rei (100 a 70), 2 Em brasa (70 a 40), 3 A fúria (40 a 15), 4 Último fôlego (15 a 0), bem maior que qualquer chefe, com entrada e música que cresce. As Duas Metades e Dona Malho: 3 etapas cada. Grupo inteiro caiu: volta pra fora, como hoje. Masmorra solo: outra, diferente, pra pensar depois.
- **Fundição do Rei Morto (22): cenário pronto no jogo, esperando o dono aprovar.** Planta em `src/sim/data/fundicao.ts`, peças em `src/game/fundicao.ts`, estilo `fundicao` em cave.ts (`fosso`: buraco sem chão; `pisos`: sala com chão de outra cor), corpo `rei-bronze` em figurinos.ts. Não está em `especiais.ts`: ninguém entra. Em `desenhos/fundicao/`: `planta.mjs` (salas, bandos, tranca, segredos), `confere.mjs` (as regras acima no chão do jogo) e `texto.html` + `pagina.py` (o documento do dono, com fotos de `tools/fotos-andar.mjs`; **nunca maquete em Blender: ele quer ver o gráfico do jogo**). Falta no motor: tranca com duas chaves, corpo do rei que enche por etapas (`rei-molde` já tem vazio, meio, quente e frio), gêmeos que se remontam, poça que fica no chão.
- Oito: 15 Aqueduto Afogado, 16 Ossuário do Estandarte, 18 Abadia dos Sinos (repensar: sino, coro e vela já são da Cripta da Vila Velha), 18 Estufa da Rosa Brava, 22 Fundição do Rei Morto, 26 Oficina de Morvan, 42 Baile sem Fim, 50 Cofre da Pedra-Mãe. Chefes a partir de corpos nunca vistos (velho-casco, ferrugem, capitao-afogado, porta-estandarte, rei-ossudo, rei-gorila, rosa-brava, centuriao, morvan, mestre-bigorna, colosso-basalto, queimado-rei, camareiro, grifo-serra, avo-trolls, coracao-pedra), com `tint`, nome, falas e MEC próprios.
- Fila própria: escolhe masmorras e papel; junta 5, ou 3+ com tanque e suporte depois de 60 s, ou 3 quaisquer depois de 3 min; todos aceitam e o portal abre.
