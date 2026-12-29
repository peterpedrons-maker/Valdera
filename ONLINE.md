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

## Regras que não mudam

- **Senha e chave nunca vão pro banco nem pro registro**: só o resumo delas.
- Troca, venda e guilda gravam os lados **juntos** ou não gravam nada.
- Toda mudança de mochila feita pelo servidor sobe a **revisão** do personagem. O que o jogo mandar com revisão velha é ignorado: é o que impede duplicar item salvando na hora certa. Com coisa na mesa de troca ou na barraca, só o servidor mexe na mochila.
- Uma conta tem um personagem no mundo por vez. Nome vale pra todos, sem diferença de acento.
- Quem está a mais de 26 quadrados não é enviado: nem pesa na rede, nem dá pra espiar.

## O que falta, em ordem

1. ✅ Contas, personagem no servidor, grupo, amigos, guilda, troca, barraca e conversa entre pessoas, e um vendo o outro andar.
2. O jogo ligado ao servidor: tela de entrar e criar conta, escolha do personagem, os outros jogadores desenhados com a posição que vem de lá, aviso de queda e volta sozinho.
3. **A luta no servidor.** Hoje monstro, dano, saque e experiência ainda rodam no jogo de cada um, e o servidor aceita o personagem que ele manda (`guarda`). Dá pra inventar ouro assim. Por isso o modo **ensaio só abre em 127.0.0.1**, e com `VALDERA_ENSAIO=0` o servidor recusa esse personagem. O `tiles.ts` conhece um jogador só e precisa passar a conhecer vários.
4. Hospedagem: endereço com cadeado (wss), cópia diária do banco, e recuperação de senha por e-mail.

Enquanto o passo 3 não estiver pronto, **não abrir pra fora**.
