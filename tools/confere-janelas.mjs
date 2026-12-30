// npm run janelas: junta tools/confere-janelas.tsx e roda no Node
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const pasta = mkdtempSync(join(tmpdir(), "janelas-")), saida = join(pasta, "c.mjs");
const nada = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada, construct: () => nada });
Object.assign(globalThis, { document: nada, window: globalThis, location: { hash: "", href: "http://x/", search: "", pathname: "/", origin: "http://x" }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, Image: class {} });
await build({ entryPoints: [resolve("tools/confere-janelas.tsx")], bundle: true, platform: "node", format: "esm", outfile: saida, logLevel: "error", jsx: "automatic", alias: { "@": resolve("src") }, define: { "import.meta.env.DEV": "false", "import.meta.glob": "__glob" }, banner: { js: "import { createRequire } from \"node:module\"; const require = createRequire(\"file:///x/\"); const __glob = () => ({});" }, loader: { ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty", ".css": "empty" } });
try {
  await import(pathToFileURL(saida).href);
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
process.exit(0);
