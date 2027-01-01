import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { TESTE } from "../src/sim/teste";
import { abre } from "./porta";

// npm run servidor. O que muda de uma máquina pra outra vem de fora: VALDERA_BANCO, VALDERA_PORTA, VALDERA_HOST, VALDERA_ORIGENS, VALDERA_ENSAIO, VALDERA_PROXY,
// VALDERA_CONTAS ("convite" ou "livre"; aberto pra fora, o padrão é convite)
// VALDERA_TESTE=1: mundo de teste, com banco próprio (src/sim/teste.ts). Nunca no servidor de verdade
TESTE.ligado = process.env.VALDERA_TESTE === "1";
const E = process.env, banco = E.VALDERA_BANCO ?? "dados/valdera.db";
mkdirSync(dirname(banco), { recursive: true });
const s = await abre({ banco, porta: Number(E.VALDERA_PORTA ?? 8787), host: E.VALDERA_HOST ?? "127.0.0.1", ensaio: E.VALDERA_ENSAIO === "1", jogo: TESTE.ligado ? E.VALDERA_JOGO || undefined : undefined, origens: (E.VALDERA_ORIGENS ?? "http://localhost:8085,http://127.0.0.1:8085,http://localhost:4173,http://127.0.0.1:4173").split(","), atrasDeProxy: E.VALDERA_PROXY === "1", convite: E.VALDERA_CONTAS === "convite" || (E.VALDERA_CONTAS !== "livre" && !["127.0.0.1", "localhost", "::1", undefined].includes(E.VALDERA_HOST)) });
console.log(`Servidor aberto na porta ${s.porta}. Personagens em ${banco}.`);
let indo = false;
const fecha = () => { if (indo) return; indo = true; setTimeout(() => process.exit(1), 8000).unref(); void s.fecha().then(() => process.exit(0)); };
for (const k of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(k, fecha);
// quem abre o servidor no PC do dono é o vigia (servidor/vigia.ts), e os dois conversam por aqui. No Windows não há sinal de "feche com calma": tem que ser recado
if (process.send) {
  s.m.alerta = (texto) => void process.send!({ t: "alerta", texto });
  process.on("message", (m: { t?: string; texto?: string; em?: number }) => {
    if (m?.t === "fecha") fecha();
    else if (m?.t === "avisa" && m.texto) s.m.avisa(m.texto), m.em && s.m.reinicia(m.em);
    else if (m?.t === "recolhe") s.recolhe();
    else if (m?.t === "quem") process.send!({ t: "quem", l: [...s.m.dentro.values()].map((e) => ({ nome: e.f.nome, nv: e.f.nv, cls: e.f.cls, lugar: e.f.mapa })) });
  });
  process.on("disconnect", fecha); // o vigia morreu: não fica um servidor solto
  process.send({ t: "pronto", porta: s.porta });
}
