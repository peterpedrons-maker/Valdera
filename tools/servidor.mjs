// npm run dono: ferramentas do dono (servidor/dono.ts) · npm run servidor: junta servidor/ e abre em 127.0.0.1:8787 (servidor/index.ts diz o que dá pra mudar) · npm run online: a prova do servidor
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const confere = process.argv.includes("--confere"), dono = process.argv.includes("--dono"), qual = confere ? "tools/confere-online.ts" : dono ? "servidor/dono.ts" : "servidor/index.ts", pasta = resolve("node_modules/.valdera"), saida = resolve(pasta, confere ? "confere-online.mjs" : dono ? "dono.mjs" : "servidor.mjs");
mkdirSync(pasta, { recursive: true });
await build({ entryPoints: [resolve(qual)], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", external: ["ws"], alias: { "@": resolve("src") }, define: { "import.meta.env.DEV": "false" }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
if (dono) process.argv.splice(process.argv.indexOf("--dono"), 1); // o que vem depois é o comando
if (!process.argv.includes("--so-junta")) await import(pathToFileURL(saida).href);
