# Social: grupo, amigos, guilda, troca e barraca

O que envolve mais de um jogador. Hoje roda dentro do jogo, sem servidor; foi escrito pra mudar de lugar sem ser reescrito.

## Como está montado

| Peça | Onde | O que faz |
|---|---|---|
| **Central** | `src/sim/social/central.ts` | Decide tudo: recebe `Pedido`, responde com `Aviso` e com a `Visao` de cada um. Não conhece tela, não confia em quem pede. **É ela que vai morar no servidor.** |
| Tipos | `src/sim/social/tipos.ts` | O que circula entre o jogo e a Central. No online, são as mensagens da rede |
| Números | `src/sim/social/regras.ts` | Limites, preços, cargos, listas do brasão |
| Lado do jogo | `src/game/social.ts` | Leva os pedidos, traz a visão, desenha os outros jogadores |
| Janelas | `src/ui/Social.tsx`, `src/ui/Brasao.tsx` | Mostram e pedem. **Nunca decidem** |
| Ensaio | `src/sim/social/ensaio.ts` | Oito jogadores de mentira, só no Campo de Prova. Usam os mesmos pedidos de uma pessoa |
| Prova | `tools/confere-social.ts` (`npm run social`, vai na build) | Cada regra uma vez e 40 mil pedidos ao acaso: nenhum ouro nem item pode nascer ou sumir |

**Regra de ouro:** troca, venda e sorteio são tudo ou nada. A Central monta as duas mochilas prontas antes de mexer em qualquer uma.

## Grupo (tecla P)

- Até **6**. Só o líder convida, tira e escolhe a divisão do saque. Sozinho, o grupo se desfaz. Se o líder sai, a liderança passa.
- Cada um diz o seu **papel**: tanque, suporte ou atacante. A classe sugere, mas quem escolhe é a pessoa.
- **Experiência:** cada um leva uma parte, e juntos rendem mais.

| No grupo | Cada um leva | O grupo rende |
|---|---|---|
| 1 | 100% | 100% |
| 2 | 72% | 143% |
| 3 | 57% | 172% |
| 4 | 50% | 198% |
| 5 | 44% | 220% |
| 6 | 41% | 244% |

A conta já tem o **bônus de andar junto**: +10% pra cada um, seja o grupo de dois ou de seis.

- Só conta quem está a até 45 quadrados, e quem está mais de 12 níveis abaixo do monstro não ganha: ninguém sobe carregado.
- **Saque:** *Rodízio e dado* (padrão: do raro pra cima, quem quer joga de 1 a 100 em 20 segundos), *Rodízio* ou *Livre*.
- **A janela** tem cinco partes, com ícone e contagem: Grupo, Procurar, Amigos, Guilda e Ranking. No computador elas ficam na lateral; no celular em pé, em cima. As masmorras de grupo têm janela própria (MASMORRAS-GRUPO.md).
- **Procurar grupo** é um quadro: a masmorra, um recado e quantos faltam de cada papel. Quem pede entra pelo papel; vaga preenchida sai do anúncio.

## Amigos e ignorados

- A amizade só vale quando a outra pessoa aceita, e é dos dois lados. Cada um pode guardar uma anotação que só ele lê.
- **Ignorado** não é ouvido em canal nenhum, não convida e não troca. Ele não é avisado disso.

## Ranking

Aba **Ranking** da janela social (tecla P), só no online. Quatro listas: **nível** (empate decide pela experiência), **chefes derrubados**, **inimigos derrubados** e **guildas** (pela experiência doada).
As três primeiras filtram por classe. Chefe conta pra todo mundo que lutou; inimigo comum, pra quem derrubou e o grupo que estava perto. Mostra os 50 primeiros e a sua posição, e se
refaz a cada meio minuto. Conta bloqueada não aparece. Cálculo em `Mundo.ranking` (servidor/mundo.ts), contagem em `d.feitos`.

## Guilda

- Fundar: **nível 10** e **2.500 de ouro**. Nome de 3 a 24 letras e sigla de 2 a 4, sem repetir.
- **Brasão:** 5 escudos, 8 campos, 10 cores e 16 símbolos.

| Cargo | Convida | Tira | Muda o recado | Dá cargo | Brasão |
|---|---|---|---|---|---|
| Mestre | ✅ | ✅ | ✅ | ✅ | ✅ |
| Oficial | ✅ | ✅ | ✅ | ✅ | |
| Veterano | ✅ | | | | |
| Membro, Recruta | | | | | |

- Ninguém mexe em quem tem cargo igual ou maior. Há sempre um Mestre só, e ele não sai sem passar o cargo.
- **A guilda sobe com experiência doada:** cada um escolhe de 0 a 50%, e o que doa deixa de ir pro próprio nível. Vai até o nível 10: começa com 20 vagas e
  ganha 5 por nível; caçar com alguém da casa dá +2% de experiência, e mais 1% por nível.
- A lista da guilda mostra nome, classe, nível, cargo, lugar e doação, **sem foto**: é lista de muita gente. Os botões aparecem na linha em que está o cursor.
- O **livro da guilda** guarda quem entrou, saiu, mudou de cargo e quando ela subiu.

## Clicar em alguém

- Abre as opções: grupo, troca, **duelo** (regras no `PVP.md`), sussurro, amigo, guilda e **inspecionar**.
- **Inspecionar** mostra a pessoa vestida, girando com o arrastar, e cada peça no lugar dela. Passar o mouse mostra a ficha; clicar (ou tocar)
  prende a ficha ao lado. A vida e a mana só aparecem de quem está no seu grupo: de estranho, o servidor não manda.
- No duelo, clicar no rival é mirar nele.

## Troca

- Os dois a até 6 quadrados. Cada lado tem 12 lugares e o ouro.
- **Travar e depois confirmar.** Qualquer mudança destrava os dois e segura a trava por 2 segundos: ninguém troca a peça na última hora.

## Barraca

- Só na cidade. Abrir é **de graça**, e a cidade fica com só **3%** de cada venda: a barraca rende mais que o leilão em qualquer preço, porque prende a pessoa ali. Até 12 itens, com preço por unidade.
- A mercadoria sai da mochila e vai pro balcão. Ao salvar, ela conta como do dono: fechar o navegador de barraca aberta não perde nada.
- No celular, ou sem arrastar: toque no item da mochila, embaixo da lista.

## Leilão
A Valéria, na praça de Tresvias, guarda o que a pessoa quer vender e vende sozinha, mesmo com ela fora do jogo (`src/ui/Leilao.tsx`, regras em `social/regras.ts LEILAO`, contas em `social/central.ts`).
- Vende item solto da mochila e recurso da sacola. Sem prazo: o anúncio fica até vender ou a pessoa tirar. Até 30 anúncios por pessoa (`LEILAO.porPessoa`).
- Pôr à venda custa 2% (no mínimo 10 de ouro), que não volta. Da venda ficam 12%. Tudo isso vai pro **cofre do leilão** (`cofreLeilao`, gravado), guardado pra facção que dominar a terra repartir por dia. O ouro e o que não vendeu esperam em "Meus anúncios".
- Comprar pede confirmação. O preço que a pessoa viu vai junto: se mudou, a compra não acontece.
- O leilão tem linha própria no banco: voltar uma versão do servidor não apaga o que está guardado. Personagem com coisa no leilão não pode ser apagado.

## Conversa

**Mostrar um item:** Shift e clique nele, ou **Mostrar na conversa** no cartão. O nome entra na linha entre ‹ ›, e quem lê clica e vê a ficha. O servidor confere
que o item é de quem fala e manda a ficha como está na hora: escrever ‹Espada +15› à mão não vira link.

Canais: local (16 quadrados), grupo, guilda, sussurro e comércio. Comandos: `/g`, `/gu`, `/c`, `/s Nome mensagem`, `/r`. Clicar no nome de alguém já começa um sussurro.
Seis mensagens em 6 segundos travam a sétima.

## O que o servidor vai ter que trazer

A primeira parte já existe: ver `ONLINE.md`.

1. Conta com senha, e o personagem guardado lá, não no navegador.
2. A Central rodando no servidor: em `src/game/social.ts`, `pede` e `ouve` viram mensagens de rede.
3. Posição, golpe e vida dos outros jogadores e dos monstros vindos de lá. Hoje o mundo (`tiles.ts`) conhece um jogador só.
4. O que já está pronto pra isso e não muda: regras, números, janelas, desenho dos outros jogadores e a prova.
