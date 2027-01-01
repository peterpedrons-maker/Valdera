# Online: o servidor

O mesmo jogo serve pros dois modos. Sozinho, tudo roda no navegador; no online, quem decide é o servidor, que vai morar no PC do dono. A primeira tela do site é o login: entrou, vai pra escolha de personagem; conta sem ninguém, pra criação. O jogo de um só ficou pra quem faz e testa (`#teste` no endereço).

- `npm run servidor`: abre em `127.0.0.1:8787`, com o banco em `dados/valdera.db` (fora do repositório).
- `npm run online`: a prova. Sobe o servidor, liga jogadores de verdade e tenta quebrar. `SO=grupo npm run online` roda só a masmorra de grupo.

## Como está montado

| Peça | Onde | O que faz |
|---|---|---|
| Protocolo | `src/sim/rede/protocolo.ts` | O que viaja entre o jogo e o servidor, e o teste de forma de cada mensagem. **O que vem do jogo é pedido, nunca fato** |
| Porta | `servidor/porta.ts` | Ligações, origem permitida, limite por endereço, ritmo de mensagens |
| Contas | `servidor/contas.ts` | Senha com scrypt e sal próprio, chave de entrada de 30 dias, espera pra quem erra muito |
| Mundo | `servidor/mundo.ts` | Quem está dentro, quem enxerga quem, velocidade, mochila e a Central social (`SOCIAL.md`) |
| Luta | `servidor/luta.ts` | O mundo inteiro numa `Arena`, vinte passos por segundo. Recebe vontades, confere cada passo, e conta a cada um só o que mudou perto dele |
| Ações | `src/sim/acoes.ts` | Loja, mochila, armazém, refino, ofício, missão, montaria e viagem. **A mesma conta** roda no jogo de um só e no servidor |
| Banco | `servidor/banco.ts` | SQLite, num arquivo só. Trocar por PostgreSQL é reescrever este arquivo |

## O lado do jogo

| Peça | Onde | O que faz |
|---|---|---|
| Linha | `src/rede/linha.ts` | Abre, mede o ping e volta sozinha quando cai, com o mesmo personagem. O endereço vem do convite (`#servidor=wss://…`) e fica guardado no navegador |
| Telas | `src/ui/Online.tsx` | Entrar, criar conta, escolher e apagar personagem |
| Espelho | `src/sim/rede/espelho.ts` | Por fora é o mundo de sempre, então tela, efeito e som nem percebem. Por dentro, só o seu passo é decidido aqui; monstro, vida, golpe, saque e coleta chegam do servidor (`foto.ts` diz o que viaja) |
| Ação | `Game.age` | Toda ação passa por ela. O que só depende da mochila aparece feito na hora (`NA_HORA`); o que tem sorte ou preço espera a resposta |
| Vizinhos | `src/game/rede.ts` | Manda onde você está e desenha os outros 0,17 s no passado, sempre entre dois pontos que já chegaram: é o que deixa o andar liso com internet ruim |
| Social | `src/game/social.ts` | As janelas perguntam as mesmas coisas; quem responde é a Central daqui ou o servidor |

- O site abre chamando o servidor do convite. Sem convite nenhum guardado no navegador, a tela diz que falta o convite, em vez de um login que não funcionaria.
- O personagem do online e o de um jogador só **não se misturam**: um não lê nem grava o save do outro, e o armazém do online viaja com o personagem.

## Contas

Pensado pra um grupo de amigos, sem serviço pago e sem guardar dado pessoal de ninguém (não se pede e-mail).

- **Login e senha**, dentro do jogo. Do banco só se tira o resumo embaralhado da senha.
- **Convite**: aberto pra fora, o servidor só cria conta com um código (`VALDERA_CONTAS=livre` desliga). O link do convite já traz o endereço e o código: `#servidor=wss://…&convite=ABCD-2345`. Vale 14 dias e tantas vagas quantas o dono quiser.
- **Código de recuperação**: aparece uma vez, ao criar a conta. Esqueceu a senha, é com ele que se escolhe outra. Usou, sai um novo. Trocar a senha derruba quem estava com a conta aberta.
- **Perdeu a senha e o código**: só o dono do servidor resolve, com `npm run dono libera <login>`.
- `npm run dono` lista tudo: convite, convites, cancela, contas, libera, bloqueia, desbloqueia, avisos. Funciona com o servidor aberto.

## A luta com vários jogadores (`Arena`, em `src/sim/tiles.ts`)

O motor é **um só**: o mesmo código do jogo de uma pessoa. O que é de todos (monstros, corpos, avisos no chão, renascimento) mora na `Arena`; alvo, recargas, reforços e vida moram no `TileWorld` de cada jogador.

- Quem faz as contas de um monstro é o mundo do jogador que ele persegue. Ele muda de alvo pelo ódio (dano, cura, provocação), como já era no grupo.
- Golpe marcado no chão acerta **todo mundo** que ficou nele, cada um com a sua defesa.
- O saque e a experiência são de quem mais bateu e do grupo dele.
- Jogador não tranca o caminho de jogador. Monstro tranca, e não entra em cima de ninguém.
- **Masmorra com entrada no mapa é uma só**, com todos os jogadores e grupos dentro. Como nunca esvazia, cada bando volta sozinho em uns 8 minutos (chefe, 15), gruta também, e só quando não tem ninguém a menos de 14 quadrados. No jogo de um só continua a regra antiga: limpo enquanto você está lá dentro.
- **Masmorra especial** (ainda não existe nenhuma): não tem entrada no mapa, só se chega por portal, e cada grupo tem a sua cópia (`new Arena(true, true)`). A dificuldade que cresce com o grupo (`src/sim/data/grupo.ts`) é só delas.
- Fúria de chefe continua se ele troca de alvo no meio, e pega todo mundo que está na briga.
- `npm run arena` é a prova. **Mudou `tiles.ts`, `bicho.ts` ou `mec-chefe.ts`: rode.**

## Conversa e versão nova

- O que se digita sai no **Geral**, que todo mundo lê, em qualquer mapa. **Perto** (`/l`) só chega a 26 quadrados. O padrão já foi o de perto, e ninguém lia ninguém: cada um caça num canto.
- **A página se recarrega sozinha.** Quando a ligação volta depois de o servidor reabrir, ou quando os dois falam versões diferentes, `renova` (`src/rede/linha.ts`) olha se o site já tem outra versão. No máximo uma vez por minuto.

## A cerca: trapaça (`servidor/cerca.ts`)

O navegador é de quem joga, e com F12 dá pra mexer em tudo o que está nele. Não existe jeito de impedir, e esconder não adianta. Por isso o jogo de cada um só **pede**, e o servidor decide: vida, dano, ouro, item, experiência, lugar e velocidade são contas dele. Quem muda o número na própria tela só engana a própria tela.

- **Ninguém confia no que chega**: `leDoJogo` confere forma, tamanho e limite, e recusa nomes que todo objeto do JavaScript já tem (`constructor`, `__proto__`…). Com um deles dava pra ficar com mana infinita. Tabela consultada com código que veio de fora usa `hasOwnProperty`.
- **A cerca percebe quem tenta.** Cada tentativa é anotada; várias na mesma janela viram **aviso** (tabela `alertas`): mensagem forjada, teleporte, velocidade, parede, loja de longe, comandos em ritmo de programa, senha ou convite chutado, ouro demais em uma hora, muitas horas matando sem descanso, fechar o jogo pra não morrer.
- `certeza` marca o que o jogo de verdade nunca faz ("Trapaça"). O resto sai como "Suspeita", porque pode ter explicação.
- Quem insiste é **desligado**. A cerca nunca bloqueia: isso é do dono.
- **Onde o dono vê**: no painel do PC, num aviso do Windows (um a cada cinco minutos no máximo) e na conversa do jogo, na conta marcada com "Sou eu" no painel. De dentro do jogo: `/anuncio texto` (grande, no meio da tela de todo mundo, por 9 segundos), `/avisos`, `/expulsar Nome`, `/bloquear Nome motivo`, `/desbloquear Nome`. `npm run dono avisos` lista tudo.
- **Limite novo se mede antes**: internet ruim faz o jogo honesto errar passo. Em sete minutos com atraso de 550 ms e travadas de 2,5 s, o pior fez 6 "teleportes" em cinco minutos; o limite é 40. `npm run espelho` falha se alguém honesto virar aviso.
- O que ela **não** pega: programa que joga devagar e descansa, feito gente, e quem desenha na própria tela os monstros que já estão a 26 quadrados.

## Regras que não mudam

- **Ação nova entra em `acoes.ts`, vontade nova em `Quer` (`foto.ts`)**, e cada uma confere tudo de novo: distância, ouro, dono do item, forma do pedido. Nunca mexer na mochila, no ouro ou na vida direto em `Game.ts`: no online isso some no próximo quadro.
- **Quem está carregando não é visto por monstro.** O jogo avisa `tudo` quando o lugar está montado; o servidor então manda o mundo inteiro e a pessoa passa a existir.
- No meio de uma troca a mochila não se mexe.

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
   - ✅ O servidor roda a Arena, e o mundo é um só pra todo mundo, **masmorra com entrada no mapa incluída**.
   - ✅ O jogo desenha monstros, golpes e saque que vêm de lá, com o seu personagem andando na hora.
   - ✅ Loja, ofício, missão, equipamento, armazém, viagem e coleta decididos lá. O servidor não aceita personagem vindo do jogo; o modo ensaio (`VALDERA_ENSAIO=1`) só existe pras provas e só abre em 127.0.0.1.
4. ✅ Pacote pro PC do dono (seção abaixo). Falta o dono instalar e a gente medir o ping de verdade pelo túnel.
5. Masmorra especial, por portal: uma cópia pra cada grupo (`Arena` isolada). Só nela a dificuldade cresce com o tamanho do grupo.
6. Chefe de desafio: o limite de um saque por dia ainda não vale no online.

## O servidor no PC do dono

`npm run pacote` monta `dist/servidor/`: o zip que o dono baixa, e a **nota de versão** (`versao.json`) que o servidor dele procura. A publicação já faz isso, então o pacote mora ao lado do jogo, em https://jogaraurem.github.io/servidor/aurem-servidor.zip.

| Peça | Onde | O que faz |
|---|---|---|
| Dois cliques | `pacote/Aurem Servidor.cmd` | Na primeira vez baixa o Node do site oficial e confere a impressão digital (`prepara.ps1`). Nada é instalado no Windows |
| Vigia | `servidor/vigia.ts` | Abre o servidor, reabre se cair ou travar, guarda cópia de duas em duas horas, todo dia e antes de cada troca, mantém as cinco últimas versões do servidor (o painel volta pra qualquer uma), troca de versão, cuida do túnel |
| Painel | `pacote/painel.html` | Convites, contas, cópias, versão, recado. Só atende na própria máquina, com chave que muda a cada abertura |

- **Atualização sozinha**: a versão é a impressão digital do servidor, então publicar só desenho não reinicia ninguém. Mudou `VERSAO` no protocolo: avisa e troca em um minuto, porque o jogo novo não fala com o servidor velho. Não mudou: espera a casa vazia, ou as 5 da manhã. Sempre guarda uma cópia antes, e **volta pra anterior se a nova não abrir**.
- O que chega nos PCs é o que foi publicado: as provas daqui rodam antes; o teste no Windows (`servidor.yml`) é à mão.
- Banco: mudança nele tem que ser só de acrescentar, senão voltar de versão estraga os personagens.
- Túnel: Tailscale Funnel, grátis e com nome fixo, sem mexer no roteador. O servidor só escuta em 127.0.0.1.
- Mudar o site de endereço: publicar no antigo uma nota com `site` e `origens` novos (`SITE` e `ORIGENS` no `tools/pacote.mjs`). Os servidores seguem sozinhos.
- `npm run vigia` quebra tudo isso de propósito. Mexeu em `servidor/` ou em `pacote/`: rode.

## O mundo de teste

Um segundo servidor no mesmo PC (`VALDERA_TESTE=1`, pasta e banco próprios, portas 8788 e 8791, túnel na 8443), com a página em `…/teste/` (servidor, conta e convite guardados à parte: `PAGINA_TESTE` em `src/rede/linha.ts`). Quem entra chega no campo gramado do Campo de Prova com todas as habilidades abertas e, na janela "Campo de Teste", escolhe o nível (a roupa média acompanha), a arma e que inimigos invocar. Invocado só ataca quem chamou, o grupo dele ou quem bater, some quando ele sai, e não larga nada. Regras em `src/sim/teste.ts`; no jogo de verdade essas ações respondem que não existem.

Só entra quem já tem conta no jogo, com o mesmo login e senha; quem já está logado naquele navegador entra sem digitar. `servidor/portaria.ts` confere no banco do jogo (`VALDERA_JOGO`), só lendo e fechando em seguida; não se cria conta nem se troca senha no teste, e bloqueado lá é bloqueado aqui.

Publicar só ele: `tools/casa-teste.sh <clone do site>`. O `tools/casa-nova.sh` do jogo não apaga `/teste/`.

## Saque, efeitos dos outros e Retorno

- **Sacolinha.** O que o inimigo deixa cai numa sacolinha no chão (`src/game/sacolinhas.ts`). É de quem **mais tirou vida** dele; se for de um grupo, soma o grupo, e o comum se divide com
  cada um na sua (`Corpse.partes`), começando por quem mais bateu. Os outros veem a sacolinha apagada, com o nome do dono. Nos últimos 25 segundos, o que sobrou é de quem pegar.
- **Chefe.** Concorre todo mundo que lutou, com ou sem grupo (`Arena.participou`). Equipamento vai pro dado, e **só recebe a pergunta quem pode usar** (se ninguém pode, todos). Ouro e o resto
  se dividem. O servidor só manda pra cada um a parte dele.
- **O que os outros fazem.** Evento `deoutro` (`servidor/luta.ts`): a habilidade inteira, mais o que está ligado em cada um. Quem desenha é `src/game/palco-outro.ts`, com a mesma cena das
  suas habilidades (`encena`, em `arremessos.ts`), sem tremer a sua tela e com o som mais baixo, vindo de onde a pessoa está.
- **Pedra de Retorno.** Uma por cidade e vilarejo (`src/sim/data/pedras.ts`). A ação `marca` grava `d.lar`; o Retorno leva pra lá, a cada 10 minutos (`d.retornou` guarda a hora, então sair não zera).
- **Sair e entrar** volta pro mesmo quadrado (`d.onde`), não importa quanto tempo depois. Quem saiu caído acorda na cidade.
- **Morador que passeia** tem no `chao.gz` até onde se afasta do lugar dele; sem isso o servidor dizia "chegue mais perto".
- **Grupo no mapa.** Mensagem `grupo`, de segundo em segundo, com lugar e vida dos companheiros, estejam onde estiverem.
- **Quantos cabem** (medido, um núcleo de uma máquina mais fraca que a do dono): 200 espalhados gastam 7% do tempo do servidor; 50 lutando no mesmo lugar, 33%.

## Aba escondida

O navegador para de pedir quadros quando a aba some (alt-tab, outra janela por cima). No mundo online, um relógio à parte (`semTela`, em `src/game/Game.ts`) continua dando os passos sem desenhar: quem mandou andar longe chega. No celular o sistema congela a página inteira, e isso não dá pra contornar. Sozinho (fora do online), sair da aba continua sendo pausa.

## Convite

Link: `https://jogaraurem.github.io/convite/#CÓDIGO`. A página é `public/convite/` (cartão do WhatsApp em `cartao.jpg`, 1200 × 630). O painel do servidor já dá o link assim, e um convite vale pra até 200 pessoas.
