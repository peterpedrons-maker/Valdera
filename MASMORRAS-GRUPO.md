# Plano das masmorras de grupo (ainda sem código)
- Servidor: cada grupo ganha uma `new Arena(true, true)` (isolada). Em luta.ts trocar `this.A` por `J.W.A` onde é do jogador; `cheb` entre jogadores só vale com a mesma arena; `mapa` vira `masmorra:<n>` em mundo.ts situa().
- Portão: conjunto de quadrados fechados por cópia, embrulhando `W.map.blocked`; o cliente recebe o estado em `eu.sala` e fecha igual.
- Entrar guarda `ch.d.volta`; sair, cair fora do grupo ou fechar a cópia devolve pra lá. Cópia vazia fecha em 10 min. Respawn zerado (A.respawns = []).
- Salas: limpa, ondas, fontes (chamadores), ladrão da chave (MEC persegue), travessia com perigo no chão (Ev "perigo"), gêmeos (um levanta o outro em 12 s).
- Andares: colunas CAVE_X + 1120 + k*70; `zones: []` e `povo` pra aquecer; não entram no mundo comum.
- Oito: 15 Aqueduto Afogado, 16 Ossuário do Estandarte, 18 Abadia dos Sinos, 18 Estufa da Rosa Brava, 26 Oficina de Morvan, 34 Fundição do Rei Morto, 42 Baile sem Fim, 50 Cofre da Pedra-Mãe. Chefes a partir de corpos nunca vistos (velho-casco, ferrugem, capitao-afogado, porta-estandarte, rei-ossudo, rei-gorila, rosa-brava, centuriao, morvan, mestre-bigorna, colosso-basalto, queimado-rei, camareiro, grifo-serra, avo-trolls, coracao-pedra), com `tint`, nome, falas e MEC próprios.
- Fila própria: escolhe masmorras e papel; junta 5, ou 3+ com tanque e suporte depois de 60 s, ou 3 quaisquer depois de 3 min; todos aceitam e o portal abre.
