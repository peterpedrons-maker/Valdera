// npm run corpos: junta tools/confere-corpos.ts e roda no Node
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const pasta = mkdtempSync(join(tmpdir(), "corpos-")), saida = join(pasta, "c.mjs");
const nada = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada, construct: () => nada });
Object.assign(globalThis, { document: nada, window: globalThis, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, Image: class {} });
await build({ entryPoints: [resolve("tools/confere-corpos.ts")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", alias: { "@": resolve("src") }, define: { "import.meta.env.DEV": "false", "import.meta.glob": "__glob" }, banner: { js: "const __glob = () => ({});" }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
try {
  await import(pathToFileURL(saida).href);
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
process.exit(0);
