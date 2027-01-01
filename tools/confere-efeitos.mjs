// Cada habilidade do jogador é única: confere se nenhum selo, objeto, casca ou feitio (anel e clarão) serve a duas. Roda no `npm run build`: repetiu,
// não publica. À mão: `npm run efeitos`. Nasceu de um pedido de quem joga: a mesma pedra saía do chão no golpe do Guerreiro e no do Mago.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const falta = [], uso = new Map(), usa = (peca, quem) => (uso.get(peca) ?? uso.set(peca, new Set()).get(peca)).add(quem);
// as notas soltas no ar são a assinatura do Bardo, e só dele
const DO_BARDO = new Set(["nota", "nota2", "nota3"]);
// quem termina o efeito de uma habilidade fora da cena dela
const DONO = { estouraSuporte: null, estouraBardo: null, resiste: "teimosia", passouRaspando: "por-um-triz", pelasCostas: "costas", anjoAge: "anjo", anjo: "anjo", ecoa: "cantiga-eco", canal: null, estoura: null, revida: "revide", pulso50: null, aura50: null, pulsoLeva2: null, auraLeva2: null, pulsoLeva3: null, auraLeva3: null, cenasLeva3: null, abalo: "tres-abalos" };
for (const arq of ["golpes-heroi", "golpes-suporte", "golpes-bardo", "golpes-ladino", "golpes-50", "golpes-leva2", "golpes-leva3", "golpes-classico"]) {
  let quem = "";
  for (const l of fs.readFileSync(`src/game/${arq}.ts`, "utf8").split("\n")) {
    const cena = l.match(/^ {4}"?([a-z][a-z-]*)"?: \(\{/), fora = l.match(/^(?:export function| {2}(?:private )?)\s*([a-zA-Z]+)\(/), caso = l.match(/id === "([a-z-]+)"\) (?:\{|for|fx)/);
    if (cena) quem = cena[1];
    else if (fora) quem = DONO[fora[1]] ?? (fora[1] in DONO ? "" : "-");
    if (caso && !cena) quem = caso[1];
    if (quem === "-" || !quem) continue;
    for (const m of l.matchAll(/\b(?:glifo|brasao|roda|voa|abala)\((?:[^"]*?)"(@?[a-z0-9-]+)"/g)) DO_BARDO.has(m[1]) || usa(`selo ${m[1].replace("@", "")}`, quem);
    for (const m of l.matchAll(/(?:G\.put\(|objeto\(|obj: )"([a-z]+)"/g)) usa(`objeto ${m[1]}`, quem);
    for (const m of l.matchAll(/rompe\((disco|faixa|fatia)\(.*?jeito: "([a-z]+)"/g)) usa(`chão quebrado em ${m[1]} de ${m[2]}`, quem);
    for (const p of ["espadaDoCeu(", ".pillar(", ".crack(", ".spike("]) if (l.includes(p)) usa(`peça ${p.replace(/\W/g, "")}`, quem);
  }
}
for (const [p, q] of uso) if (q.size > 1) falta.push(`${p} aparece em ${[...q].join(", ")}: cada habilidade tem o seu (src/game/selos.ts, MODELOS em golpes-fx.ts)`);

const dir = path.resolve("node_modules/.cache/confere-efeitos");
await build({ stdin: { contents: `export { FEITIO } from "./src/game/feitio"; export { SELOS } from "./src/game/selos"; export { SKILLS } from "./src/sim/data/skills";`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: path.join(dir, "t.mjs"), alias: { "@": path.resolve("src") }, logLevel: "error" });
const { FEITIO, SELOS, SKILLS } = await import(pathToFileURL(path.join(dir, "t.mjs")).href + "?" + Date.now());
const vistos = new Map(), prontas = SKILLS.filter((s) => s.kind !== "passive" && s.kind !== "monta" && !s.soon);
// dois ids iguais: um apaga o outro em SKILL, e a habilidade sai sem dano (aconteceu com a Rasteira do Guerreiro)
const ids = new Map();
for (const s of SKILLS) ids.has(s.id) ? falta.push(`id "${s.id}" serve a duas habilidades: ${ids.get(s.id)} e ${s.cls ?? "todas"}`) : ids.set(s.id, s.cls ?? "todas");
for (const s of prontas) {
  const f = FEITIO[s.id];
  if (!f) { falta.push(`"${s.id}" sem feitio (src/game/feitio.ts)`); continue; }
  for (const k of [`anel ${f.aro} de ${f.n}`, `clarão ${f.clarao} de ${f.m}`]) vistos.has(k) ? falta.push(`${k}: igual em "${vistos.get(k)}" e "${s.id}"`) : vistos.set(k, s.id);
}
const fonte = ["golpes-heroi", "golpes-suporte", "golpes-bardo", "golpes-ladino", "golpes-50", "golpes-leva2", "golpes-leva3", "golpes-classico"].map((a) => fs.readFileSync(`src/game/${a}.ts`, "utf8")).join("");
for (const m of fonte.matchAll(/"@([a-z-]+)"/g)) SELOS[m[1]] || falta.push(`selo "@${m[1]}" não existe em src/game/selos.ts`);
for (const id of Object.keys(SELOS)) fonte.includes(`"@${id}"`) || falta.push(`selo "${id}" desenhado e não usado`);
if (falta.length) {
  console.error(`Efeito repetido (${falta.length}):\n  ` + [...new Set(falta)].join("\n  "));
  process.exit(1);
}
console.log(`Efeitos conferidos: ${prontas.length} habilidades, ${[...uso.keys()].filter((k) => k.startsWith("selo")).length} selos, ${[...uso.keys()].filter((k) => k.startsWith("objeto")).length} objetos, ${vistos.size} formas de anel e clarão. Nada repetido.`);
