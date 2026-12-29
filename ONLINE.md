# Online: o servidor

O jogo publicado continua sendo de um jogador só. Esta é a base do online, que roda na própria máquina enquanto é construída.

- `npm run servidor`: abre em `127.0.0.1:8787`, com o banco em `dados/valdera.db` (fora do repositório).
- `npm run online`: a prova. Sobe o servidor, liga jogadores de verdade e tenta quebrar.

## Como está montado

| Peça | Onde | O que faz |
|---|---|---|
| Protocolo | `src/sim/rede/protocolo.ts` | O que viaja entre o jogo e o servidor, e o teste de forma de cada mensagem. **O que vem do jogo é pedido, nunca fato** |
| Porta | `servidor/porta.ts` | Ligações, origem permitida, limite por endereço, ritmo de mensagens |
| Contas | `servidor/contas.ts` | Senha com scrypt e sal próprio, chave de entrada de 30 dias, espera pra quem erra muito |
| Mundo | `servidor/mundo.ts` | Quem está dentro, quem enxerga quem, velocidade, mochila e a Central social (`SOCIAL.md`) |
| Banco | `servidor/banco.ts` | SQLite, num arquivo só. Trocar por PostgreSQL é reescrever este arquivo |

## O lado do jogo

| Peça | Onde | O que faz |
|---|---|---|
| Linha | `src/rede/linha.ts` | Abre, mede o ping e volta sozinha quando cai, com o mesmo personagem. O endereço vem do convite (`#servidor=wss://…`) e fica guardado no navegador |
| Telas | `src/ui/Online.tsx` | Entrar, criar conta, escolher e apagar personagem |
| Vizinhos | `src/game/rede.ts` | Manda onde você está e desenha os outros 0,17 s no passado, sempre entre dois pontos que já chegaram: é o que deixa o andar liso com internet ruim |
| Social | `src/game/social.ts` | As janelas perguntam as mesmas coisas; quem responde é a Central daqui ou o servidor |

- O botão "Jogar online" **só aparece** pra quem abriu um convite (ou rodando na própria máquina). Sem servidor, ninguém vê botão quebrado.
- O personagem do online e o de um jogador só **não se misturam**: um não lê nem grava o save do outro, e o armazém do online viaja com o personagem.

## Contas

Pensado pra um grupo de amigos, sem serviço pago e sem guardar dado pessoal de ninguém (não se pede e-mail).

- **Login e senha**, dentro do jogo. Do banco só se tira o resumo embaralhado da senha.
- **Convite**: aberto pra fora, o servidor só cria conta com um código (`VALDERA_CONTAS=livre` desliga). O link do convite já traz o endereço e o código: `#servidor=wss://…&convite=ABCD-2345`. Vale 14 dias e tantas vagas quantas o dono quiser.
- **Código de recuperação**: aparece uma vez, ao criar a conta. Esqueceu a senha, é com ele que se escolhe outra. Usou, sai um novo. Trocar a senha derruba quem estava com a conta aberta.
- **Perdeu a senha e o código**: só o dono do servidor resolve, com `npm run dono libera <login>`.
- `npm run dono` lista tudo: convite, convites, cancela, contas, libera, bloqueia, desbloqueia. Funciona com o servidor aberto.

## A luta com vários jogadores (`Arena`, em `src/sim/tiles.ts`)

O motor é **um só**: o mesmo código do jogo de uma pessoa. O que é de todos (monstros, corpos, avisos no chão, renascimento) mora na `Arena`; alvo, recargas, reforços e vida moram no `TileWorld` de cada jogador.

- Quem faz as contas de um monstro é o mundo do jogador que ele persegue. Ele muda de alvo pelo ódio (dano, cura, provocação), como já era no grupo.
- Golpe marcado no chão acerta **todo mundo** que ficou nele, cada um com a sua defesa.
- O saque e a experiência são de quem mais bateu e do grupo dele.
- Jogador não tranca o caminho de jogador. Monstro tranca, e não entra em cima de ninguém.
- **Masmorra com entrada no mapa é uma só**, com todos os jogadores e grupos dentro. Como nunca esvazia, cada bando volta sozinho em uns 6 minutos (chefe, 15), e só quando não tem ninguém a menos de 14 quadrados. No jogo de um só continua a regra antiga: limpo enquanto você está lá dentro.
- **Masmorra especial** (ainda não existe nenhuma): não tem entrada no mapa, só se chega por portal, e cada grupo tem a sua cópia (`new Arena(true, true)`). A dificuldade que cresce com o grupo (`src/sim/data/grupo.ts`) é só delas.
- Fúria de chefe continua se ele troca de alvo no meio, e pega todo mundo que está na briga.
- `npm run arena` é a prova. **Mudou `tiles.ts`, `bicho.ts` ou `mec-chefe.ts`: rode.**

## Regras que não mudam

- **Senha e chave nunca vão pro banco nem pro registro**: só o resumo delas.
- Troca, venda e guilda gravam os lados **juntos** ou não gravam nada, e **na hora**: servidor que perde a energia logo depois não desfaz negócio fechado.
- Toda mudança de mochila feita pelo servidor sobe a **revisão** do personagem. O que o jogo mandar com revisão velha é ignorado: é o que impede duplicar item salvando na hora certa. Com coisa na mesa de troca ou na barraca, só o servidor mexe na mochila.
- Uma conta tem um personagem no mundo por vez. Nome vale pra todos, sem diferença de acento.
- Quem está a mais de 26 quadrados não é enviado: nem pesa na rede, nem dá pra espiar.

## O que falta, em ordem

1. ✅ Contas, personagem no servidor, grupo, amigos, guilda, troca, barraca e conversa entre pessoas, e um vendo o outro andar.
2. ✅ O jogo ligado ao servidor: conta, escolha do personagem no palco da classe, os outros desenhados, conversa, grupo, troca, barraca, ping na tela, queda e volta sozinho.
3. **A luta no servidor.** Em partes:
   - ✅ O motor aceita vários jogadores no mesmo chão (`Arena`), sem mudar o jogo de um só.
   - ✅ O servidor sabe onde se pisa: `servidor/chao.gz`, lido por `servidor/chao.ts` e gravado por `tools/chao.mjs`. **Mudou cenário, casa, morador ou masmorra: grave de novo** e rode `npm run chao`.
   - Falta o servidor rodar a Arena: o mundo é um só pra todo mundo, **masmorra incluída**.
   - Falta o jogo desenhar monstros, golpes e saque que vêm de lá, com o seu personagem andando na hora.
   - Falta loja, ofício, missão, equipamento e armazém serem decididos lá. Aí o servidor para de aceitar personagem vindo do jogo (`guarda`).
   Até lá o modo **ensaio só abre em 127.0.0.1**: hoje dá pra inventar ouro.
4. Hospedagem: endereço com cadeado (wss), cópia diária do banco, e recuperação de senha por e-mail.

Enquanto o passo 3 não estiver pronto, **não abrir pra fora**.
