// npm run chao: o chão do servidor confere com o jogo (tools/confere-chao.ts)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const saida = resolve("node_modules/.valdera/confere-chao.mjs");
mkdirSync(resolve("node_modules/.valdera"), { recursive: true });
await build({ entryPoints: [resolve("tools/confere-chao.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await import(pathToFileURL(saida).href);
