// node tools/pacote.mjs [pasta de saída = dist/servidor] : monta o servidor que vai pro PC do dono, e a nota de versão que o vigia procura (ONLINE.md).
// A versão é a impressão digital do que mudou: publicar só desenho não reinicia o servidor de ninguém.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";
const NODE = "22.24.0", SHA = "4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366"; // de nodejs.org/dist/v22.24.0/SHASUMS256.txt
const saida = resolve(process.argv[2] ?? "dist/servidor"), SITE = process.env.SITE ?? "https://jogaraurem.github.io/", ORIGENS = (process.env.ORIGENS ?? "https://jogaraurem.github.io,https://peterpedrons-maker.github.io").split(",");
rmSync(saida, { recursive: true, force: true }), mkdirSync(saida, { recursive: true });
const junta = (de, para) => build({ entryPoints: [resolve(de)], bundle: true, preserveSymlinks: true, platform: "node", target: "node22", format: "esm", outfile: join(saida, para), logLevel: "error", minifyWhitespace: true, legalComments: "none", alias: { "@": resolve("src") }, define: { "import.meta.env.DEV": "false" }, external: ["bufferutil", "utf-8-validate"], banner: { js: 'import{createRequire as __cr}from"node:module";const require=__cr(import.meta.url);' }, loader: { ".html": "text", ".webp": "empty", ".mp3": "empty", ".png": "empty", ".jpg": "empty" } });
await junta("servidor/index.ts", "servidor.mjs"), await junta("servidor/vigia.ts", "vigia.mjs");
writeFileSync(join(saida, "chao.gz"), readFileSync("servidor/chao.gz"));
const nomes = ["servidor.mjs", "chao.gz", "vigia.mjs"], h = (b) => createHash("sha256").update(b).digest("hex"), arquivos = Object.fromEntries(nomes.map((n) => { const b = readFileSync(join(saida, n)); return [n, { sha256: h(b), bytes: b.length }]; }));
const protocolo = Number(/export const VERSAO = (\d+)/.exec(readFileSync("src/sim/rede/protocolo.ts", "utf8"))[1]), versao = h(nomes.map((n) => arquivos[n].sha256).join()).slice(0, 12), nota = { versao, protocolo, site: SITE, origens: ORIGENS, arquivos };
writeFileSync(join(saida, "versao.json"), JSON.stringify(nota));
// ---- zip, na mão: nome, conta de conferência e conteúdo de cada arquivo, e o índice no fim
const L = (p) => readFileSync(join("pacote", p)), ps = Buffer.from(L("prepara.ps1").toString().replaceAll("@NODE@", NODE).replaceAll("@SHA@", SHA)), P = "Aurem Servidor/";
const itens = [["Aurem Servidor.cmd", L("Aurem Servidor.cmd")], ["LEIA-ME.txt", L("LEIA-ME.txt")], ["programa/prepara.ps1", ps], ["programa/vigia.mjs", readFileSync(join(saida, "vigia.mjs"))], ["programa/de-fabrica.json", Buffer.from(JSON.stringify(nota))], [`versoes/${versao}/servidor.mjs`, readFileSync(join(saida, "servidor.mjs"))], [`versoes/${versao}/chao.gz`, readFileSync(join(saida, "chao.gz"))]];
const partes = [], indice = []; let em = 0; const d = new Date(), hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
for (const [nome, b] of itens) {
  const n = Buffer.from(P + nome), z = deflateRawSync(b, { level: 9 }), c = Buffer.alloc(26); [[0, 20], [2, 0x800], [4, 8], [6, hora], [8, dia]].forEach(([o, v]) => c.writeUInt16LE(v, o)), c.writeUInt32LE(crc32(b), 10), c.writeUInt32LE(z.length, 14), c.writeUInt32LE(b.length, 18), c.writeUInt16LE(n.length, 22);
  const i = Buffer.alloc(46 - 4 - 2 - 26); i.writeUInt32LE(em, 10); partes.push(Buffer.from("PK\x03\x04"), c, n, z), indice.push(Buffer.from("PK\x01\x02"), Buffer.from([20, 0]), c, i, n), (em += 30 + n.length + z.length);
}
const ind = Buffer.concat(indice), f = Buffer.alloc(18); f.writeUInt16LE(itens.length, 4), f.writeUInt16LE(itens.length, 6), f.writeUInt32LE(ind.length, 8), f.writeUInt32LE(em, 12);
const zip = Buffer.concat([...partes, ind, Buffer.from("PK\x05\x06"), f]); writeFileSync(join(saida, "aurem-servidor.zip"), zip);
console.log(`Servidor ${versao}, protocolo ${protocolo}: ${nomes.map((n) => `${n} ${(arquivos[n].bytes / 1024).toFixed(0)} KB`).join(", ")}; pacote ${(zip.length / 1024).toFixed(0)} KB.`);
