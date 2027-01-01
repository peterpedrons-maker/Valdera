// npm run armas: cada arma contra as outras da mesma classe (tools/mede-armas.ts)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const saida = resolve(`node_modules/.valdera/mede-armas-${process.env.MEDE ?? process.env.FERA?.replace(/[:,]/g, "-") ?? process.env.PARTE?.replace("/", "-") ?? "tudo"}.mjs`.replace(",", "-"));
mkdirSync(resolve("node_modules/.valdera"), { recursive: true });
await build({ entryPoints: [resolve("tools/mede-armas.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await import(pathToFileURL(saida).href);
