// npm run dons: quanto as passivas somam em cada caminho (tools/mede-dons.ts)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const saida = resolve(`node_modules/.valdera/mede-dons-${process.env.MEDE ?? process.env.FERA?.replace(/[:,]/g, "-") ?? process.env.PARTE?.replace("/", "-") ?? "tudo"}.mjs`.replace(",", "-"));
mkdirSync(resolve("node_modules/.valdera"), { recursive: true });
await build({ entryPoints: [resolve("tools/mede-dons.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await import(pathToFileURL(saida).href);
