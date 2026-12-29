import { existsSync } from "node:fs";
import { Banco } from "./banco";
import { frase } from "./cerca";
import { Contas, limpaCodigo, novoConvite } from "./contas";

// FERRAMENTAS DO DONO (npm run dono). Fala direto com o banco, e pode ser usado com o servidor aberto. Quem está bloqueado cai em até cinco segundos.
const [cmd = "ajuda", ...a] = process.argv.slice(2), arq = process.env.VALDERA_BANCO ?? "dados/valdera.db", DIAS = 14;
const dia = (t: number) => new Date(t).toLocaleDateString("pt-BR"), AJUDA = `Ferramentas do dono do servidor:
  convite [quantas pessoas] [pra quem]   gera um convite, que vale ${DIAS} dias
  convites                               os que ainda valem
  cancela <código>                       cancela um convite
  contas                                 quem tem conta, e os personagens de cada um
  libera <login>                         quem perdeu a senha e o código: gera um código novo pra pessoa trocar a senha
  bloqueia <login> [motivo]              tira a pessoa do jogo e não deixa voltar
  desbloqueia <login>
  avisos                                 trapaças e suspeitas que o servidor percebeu`;
if (cmd === "ajuda" || !["convite", "convites", "cancela", "contas", "libera", "bloqueia", "desbloqueia", "avisos"].includes(cmd)) { console.log(AJUDA); process.exit(0); }
if (!existsSync(arq)) { console.log(`Não achei o banco em ${arq}. Abra o servidor uma vez antes.`); process.exit(1); }
const b = new Banco(arq), c = new Contas(b), acha = () => { const q = b.conta((a[0] ?? "").trim().toLowerCase()); if (!q) console.log(`Não existe conta com o login "${a[0] ?? ""}".`), b.fecha(), process.exit(1); return q; };
switch (cmd) {
  case "convite": {
    const usos = Math.max(1, Math.min(200, Math.floor(Number(a[0])) || 1)), codigo = novoConvite();
    b.poeConvite({ codigo, usos, ate: Date.now() + DIAS * 864e5, nota: a.slice(Number(a[0]) ? 1 : 0).join(" ").slice(0, 60) });
    const onde = process.env.VALDERA_ENDERECO, site = process.env.VALDERA_SITE ?? "https://jogaraurem.github.io/";
    console.log(`Convite ${codigo}, pra ${usos === 1 ? "uma pessoa" : usos + " pessoas"}, até ${dia(Date.now() + DIAS * 864e5)}.`);
    if (onde) console.log(`Link pra mandar:\n${site}#servidor=${encodeURIComponent(onde)}&convite=${codigo}`);
    break;
  }
  case "convites": { const l = b.convites(); console.log(l.length ? l.map((q) => `${q.codigo}  ${q.usos} ${q.usos === 1 ? "vaga" : "vagas"}  até ${dia(q.ate)}  ${q.nota}`).join("\n") : "Nenhum convite valendo."); break; }
  case "cancela": console.log(b.tiraConvite(limpaCodigo(a[0] ?? "").replace(/(.{4})(?=.)/g, "$1-")) ? "Convite cancelado." : "Esse convite não existe."); break;
  case "contas": { const l = b.contas(); console.log(l.length ? l.map((q) => `${q.login}  desde ${dia(q.criada)}${q.bloqueada !== null ? "  BLOQUEADA " + q.bloqueada : ""}  ${q.bonecos ?? "sem personagem"}`).join("\n") : "Ninguém tem conta ainda."); break; }
  case "avisos": { const l = b.alertas(); console.log(l.length ? l.map((q) => `${new Date(q.ultima).toLocaleString("pt-BR")}  ${q.vezes}x  ${frase(q)}${q.visto ? "" : "  (novo)"}`).join("\n") : "Nenhum aviso."); break; }
  case "libera": { const q = acha(); console.log(`Código novo de ${q.login}: ${c.libera(q.login)}\nA pessoa entra em "Esqueci a senha", põe esse código e escolhe outra senha. Entregue só pra ela.`); break; }
  case "bloqueia": { const q = acha(); b.bloqueia(q.id, a.slice(1).join(" ").slice(0, 120)); console.log(`${q.login} foi bloqueado. O personagem continua guardado.`); break; }
  case "desbloqueia": { const q = acha(); b.bloqueia(q.id, null); console.log(`${q.login} pode entrar de novo.`); break; }
}
b.fecha();
