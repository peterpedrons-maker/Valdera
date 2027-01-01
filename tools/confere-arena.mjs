// npm run arena: a luta com vários jogadores, do jeito que o servidor roda (tools/confere-arena.ts)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const saida = resolve(`node_modules/.valdera/confere-arena${(process.env.PARTE ?? "").replace("/", "-")}.mjs`) /* PARTE=0/4: só um quarto das provas, pra rodar lado a lado */;
mkdirSync(resolve("node_modules/.valdera"), { recursive: true });
await build({ entryPoints: [resolve("tools/confere-arena.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await import(pathToFileURL(saida).href);
