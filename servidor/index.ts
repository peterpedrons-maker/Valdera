import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { abre } from "./porta";

// npm run servidor. O que muda de uma máquina pra outra vem de fora: VALDERA_BANCO, VALDERA_PORTA, VALDERA_HOST, VALDERA_ORIGENS, VALDERA_ENSAIO, VALDERA_PROXY,
// VALDERA_CONTAS ("convite" ou "livre"; aberto pra fora, o padrão é convite)
const E = process.env, banco = E.VALDERA_BANCO ?? "dados/valdera.db";
mkdirSync(dirname(banco), { recursive: true });
const s = await abre({ banco, porta: Number(E.VALDERA_PORTA ?? 8787), host: E.VALDERA_HOST ?? "127.0.0.1", ensaio: E.VALDERA_ENSAIO === "1", origens: (E.VALDERA_ORIGENS ?? "http://localhost:8085,http://127.0.0.1:8085,http://localhost:4173,http://127.0.0.1:4173").split(","), atrasDeProxy: E.VALDERA_PROXY === "1", convite: E.VALDERA_CONTAS === "convite" || (E.VALDERA_CONTAS !== "livre" && !["127.0.0.1", "localhost", "::1", undefined].includes(E.VALDERA_HOST)) });
console.log(`Valdera aberta na porta ${s.porta}. Banco em ${banco}.`);
for (const k of ["SIGINT", "SIGTERM"] as const) process.on(k, () => void s.fecha().then(() => process.exit(0)));
