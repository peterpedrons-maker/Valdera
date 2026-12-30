# Masmorras de grupo
Pronto: cópias por grupo (`servidor/luta.ts`, `npm run copias`), fila própria (`src/sim/social/fila.ts`), regra da tríade (`data/grupo.ts`, `npm run triade`). Falta: a janela da fila, salas com portão, e as masmorras.

## A tríade (pedido do dono: "tem que funcionar perfeito")
- **O tanque segura de verdade.** Na cópia, a pancada comum pesa pela armadura de quem leva (`esmaga`): tanque do nível leva o normal, tecido leva mais que o dobro. Não olha classe: quem vem muitos níveis acima aguenta na força.
- **O nível é o da masmorra, nunca o do jogador.** No nível dela, sem tanque não se passa; vinte níveis acima, qualquer grupo passa.
- **Provocar vem cedo.** Guerreiro: Provocar (10), Abrir a Guarda (12, colado), Chamado à Luta (15, o bando inteiro a 6 quadrados). Paladino: Palavra Dura (10) e Peso da Lei (12, colado). Provocar e Palavra Dura dão 15% menos dano enquanto duram, e Abrir a Guarda 25%; contra jogador vale um terço disso.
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

## Plano
- Servidor: cada grupo ganha uma `new Arena(true, true)` (isolada). Em luta.ts trocar `this.A` por `J.W.A` onde é do jogador; `cheb` entre jogadores só vale com a mesma arena; `mapa` vira `masmorra:<n>` em mundo.ts situa().
- Portão: conjunto de quadrados fechados por cópia, embrulhando `W.map.blocked`; o cliente recebe o estado em `eu.sala` e fecha igual.
- Entrar guarda `ch.d.volta`; sair, cair fora do grupo ou fechar a cópia devolve pra lá. Cópia vazia fecha em 10 min. Respawn zerado (A.respawns = []).
- Salas: limpa, ondas, fontes (chamadores), ladrão da chave (MEC persegue), travessia com perigo no chão (Ev "perigo"), gêmeos (um levanta o outro em 12 s).
- Andares: colunas CAVE_X + 1120 + k*70; `zones: []` e `povo` pra aquecer; não entram no mundo comum.
- Oito: 15 Aqueduto Afogado, 16 Ossuário do Estandarte, 18 Abadia dos Sinos, 18 Estufa da Rosa Brava, 26 Oficina de Morvan, 34 Fundição do Rei Morto, 42 Baile sem Fim, 50 Cofre da Pedra-Mãe. Chefes a partir de corpos nunca vistos (velho-casco, ferrugem, capitao-afogado, porta-estandarte, rei-ossudo, rei-gorila, rosa-brava, centuriao, morvan, mestre-bigorna, colosso-basalto, queimado-rei, camareiro, grifo-serra, avo-trolls, coracao-pedra), com `tint`, nome, falas e MEC próprios.
- Fila própria: escolhe masmorras e papel; junta 5, ou 3+ com tanque e suporte depois de 60 s, ou 3 quaisquer depois de 3 min; todos aceitam e o portal abre.
