// npm run teto: até onde o personagem chega com peça média, boa e a melhor possível (tools/teto.ts)
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const saida = resolve(`node_modules/.valdera/teto-${process.env.MEDE ?? process.env.FERA?.replace(/[:,]/g, "-") ?? process.env.PARTE?.replace("/", "-") ?? "tudo"}.mjs`.replace(",", "-"));
mkdirSync(resolve("node_modules/.valdera"), { recursive: true });
await build({ entryPoints: [resolve("tools/teto.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", sourcemap: "inline", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await import(pathToFileURL(saida).href);
