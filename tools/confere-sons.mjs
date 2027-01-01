// Nada entra no jogo mudo: confere se todo monstro, arma, habilidade, mapa e masmorra tem som, e se toda gravação tem autor anotado.
// Roda sozinho no `npm run build`: faltou som, não publica. À mão: `npm run sons`.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

// os módulos do jogo mexem com tela ao carregar; aqui só interessam as tabelas
const oco = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : oco), set: () => true, apply: () => oco, construct: () => oco });
globalThis.document ??= { createElement: () => oco, createElementNS: () => oco, addEventListener() {}, documentElement: oco, body: oco };
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

// junta só o que tem tabela, na mesma ordem de carga do jogo
const DIR = path.resolve("node_modules/.cache/confere-sons");
const ENTRA = `import "/src/game/Game.ts";
export { SONS, temSom, le } from "/src/game/sons.ts"; export { VOZ, familia, semVoz } from "/src/game/vozes.ts"; export { GOLPE, receitaDeChefe, MEC_SOM } from "/src/game/audio.ts"; export { MEC_CHEFE } from "/src/sim/data/mec-chefes.ts"; export { FLOORS } from "/src/sim/data/caves.ts"; export { DE_CHEFE } from "/src/game/sons-chefes.ts"; export { defDe, temBicho } from "/src/game/bichos/esculpe.ts"; export { MAPA, CAVERNA, DENTRO } from "/src/game/sonoplasta.ts";
export { REACAO } from "/src/sim/data/mecanicas.ts"; export { MONSTERS } from "/src/sim/data/monsters.ts"; export { SKILLS } from "/src/sim/data/skills.ts"; export { ITEM_TPL } from "/src/sim/data/items.ts";`;
await build({
  logLevel: "error",
  plugins: [{ name: "tabelas", enforce: "pre", resolveId: (id) => (id === "tabelas" ? "\0tabelas" : null), load: (id) => (id === "\0tabelas" ? ENTRA : null) }],
  build: { ssr: true, outDir: DIR, emptyOutDir: true, copyPublicDir: false, minify: false, rollupOptions: { input: "tabelas", output: { entryFileNames: "tabelas.mjs" } } },
});
const falta = [], diz = (q) => falta.push(q);
const conta = {};
{
  const { SONS, temSom, le: receita, VOZ, familia, semVoz, GOLPE, receitaDeChefe, DE_CHEFE, MAPA, CAVERNA, DENTRO, MONSTERS, SKILLS, ITEM_TPL: ITEMS, REACAO, defDe, temBicho, MEC_SOM, MEC_CHEFE, FLOORS } = await import(pathToFileURL(DIR + "/tabelas.mjs"));

  // monstros e chefes: família de voz, e gravação pra cada fala dela
  for (const id of semVoz()) diz(`monstro "${id}" sem voz: ponha em FAMILIA (src/game/vozes.ts)`);
  for (const t of Object.values(MONSTERS)) if (!VOZ[familia(t)[0]]) diz(`monstro "${t.id}": família "${familia(t)[0]}" não existe em VOZ`);
  for (const [f, l] of Object.entries(VOZ)) {
    const q = l.split(" ");
    if (q.length !== 5) diz(`família "${f}": são 5 falas (alerta ataque dor morte manso), tem ${q.length}`);
    for (const r of q) if (r !== "-") for (const [id] of receita(r)) temSom(id) || diz(`família "${f}": falta a gravação "${id}"`);
  }
  // as frases do Bardo existem nos dois instrumentos
  for (const l of Object.values(SONS)) for (const [id] of l) if (id.startsWith("al-") && !temSom(id.replace("al-", "fl-"))) diz(`frase "${id}" sem a versão de flauta (tools/sons.py, bardo)`);
  conta.monstros = Object.keys(MONSTERS).length;

  // a mecânica de cada classe: o som de encher e o de agir
  for (const k of ["cheia-guerreiro", "cheia-cacador", "cheia-clerigo", "impeto", "juramento", "mira", "graca", "bencao", ...Object.keys(REACAO)]) SONS["mec-" + k] || diz(`mecânica "${k}" sem som: ponha "mec-${k}" em src/game/sons.ts`);

  // golpes de chefe (e de quem mais tem golpe com efeito próprio): um som pra cada, sem repetir no mesmo chefe
  let golpes = 0;
  const usadas = new Set();
  for (const t of Object.values(MONSTERS)) {
    const seus = new Map();
    for (const o of t.moves ?? []) for (const [q, chave] of [[o, o.id ?? ""], [o.then, (o.then?.id ?? "") + ">"]]) {
      if (!q || (!q.v && !t.boss)) continue;
      const onde = DE_CHEFE[t.id] ?? DE_CHEFE[t.body], r = onde?.[chave] ?? (t.boss ? undefined : receitaDeChefe(t, q));
      golpes++;
      if (!r) { diz(`golpe "${q.name}" de "${t.id}": falta "${chave}" em DE_CHEFE (src/game/sons-chefes.ts)`); continue; }
      usadas.add(t.id + "/" + chave);
      if (seus.has(r)) diz(`"${t.id}": "${q.name}" e "${seus.get(r)}" têm o mesmo som`);
      seus.set(r, q.name);
    }
  }
  for (const [c, l] of Object.entries(DE_CHEFE)) for (const [k, r] of Object.entries(l)) {
    if (c in MONSTERS && MONSTERS[c].boss && !usadas.has(c + "/" + k)) diz(`DE_CHEFE: "${c}" não tem o golpe "${k}"`);
    if (!(c in MONSTERS)) diz(`DE_CHEFE: não existe o monstro "${c}"`);
    for (const p of r.split("|")) for (const [id] of receita(p.trim())) temSom(id) || diz(`"${c}/${k}": falta a gravação "${id}"`);
  }
  conta["golpes de chefe"] = golpes;

  // armas: com o que batem e, se atiram, o som do disparo
  const armas = Object.values(ITEMS).filter((i) => i.kind === "weapon" && i.weaponVisual);
  for (const tipo of new Set(armas.map((i) => i.weaponVisual.type))) {
    if (!GOLPE[tipo]) diz(`arma "${tipo}" sem pancada: ponha em GOLPE (src/game/audio.ts)`);
    if (armas.some((i) => i.weaponVisual.type === tipo && (i.arm?.range ?? 1) > 1) && !SONS["auto-" + tipo]) diz(`arma "${tipo}" atira e não tem "auto-${tipo}" (src/game/sons.ts)`);
  }
  conta.armas = armas.length;

  // habilidades que já dá pra usar
  const usa = SKILLS.filter((s) => s.kind !== "passive" && s.kind !== "monta" && !s.soon);
  for (const s of usa) SONS[s.id] || diz(`habilidade "${s.id}" (${s.name}) sem receita em RECEITAS (src/game/sons.ts)`);
  for (const [k, l] of Object.entries(SONS)) for (const [id] of l) temSom(id) || diz(`receita "${k}": falta a gravação "${id}"`);
  conta.habilidades = usa.length;

  // mapas e masmorras: a música existe, e o que se ouve nelas também
  const musicas = JSON.parse(fs.readFileSync("src/assets/musica/tabela.json", "utf8"));
  for (const [k, m] of [...Object.entries(MAPA), ...Object.entries(CAVERNA), ...Object.entries(DENTRO)]) {
    if (m.musica && !(m.musica in musicas) && !fs.existsSync(`src/assets/musica/${m.musica}.mp3`)) diz(`"${k}": falta a música "${m.musica}"`);
    for (const [id] of [...(m.dia ?? []), ...(m.noite ?? []), ...(m.vez ?? [])]) temSom(id) || diz(`"${k}": falta a gravação "${id}"`);
  }
  conta.lugares = Object.keys(MAPA).length + Object.keys(CAVERNA).length + Object.keys(DENTRO).length;

  // efeitos citados direto no código
  for (const f of ["audio.ts", "vozes.ts", "ambiente.ts"]) for (const [, r] of fs.readFileSync("src/game/" + f, "utf8").matchAll(/\btoca\("([^"]+)"/g)) if (!r.endsWith("-")) for (const [id] of receita(r)) temSom(id) || diz(`${f}: falta a gravação "${id}"`);

  // ritmo de chefe (BESTIARIO.md): todo golpe tem pose, e do céu só cai o que alguém ou alguma coisa derruba, no máximo uma vez por chefe
  {
    const CEU = new Set(["flecha", "estalactite", "bloco"]);
    let n = 0;
    for (const m of Object.values(MONSTERS)) {
      if (!m.phases) continue;
      const b = m.body ?? m.id, a = temBicho(b) ? defDe(b).acts ?? {} : null, l = (m.moves ?? []).flatMap((q) => [q, q.then].filter(Boolean)), cai = l.flatMap((q) => (q.v ?? "").match(/\bcai:[a-z-]+/g) ?? []);
      n += l.length;
      if (a) for (const q of l) a[q.id] || diz(`chefe "${m.id}": golpe "${q.name}" sem pose ("${q.id}")`);
      for (const c of cai) CEU.has(c.slice(4)) || diz(`chefe "${m.id}": "${c}" cai do céu sem ninguém derrubar (use joga:, rola: ou gancho:)`);
      if (cai.length > 1) diz(`chefe "${m.id}": ${cai.length} golpes caindo do céu (no máximo um)`);
    }
    conta["poses de chefe"] = n;
    // toda masmorra ensina alguma coisa: chefe de andar tem mecânica (sim/data/mec-chefes.ts), e o recado conta o que ele faz sem dizer o que fazer
    for (const f of FLOORS) for (const z of f.zones) { const id = z.mix?.[0]?.[0] ?? z.monster; if (z.boss || MONSTERS[z.monster]?.boss) MEC_CHEFE[id] || diz(`chefe "${id}" (${f.name}) sem mecânica`); }
    // na mesma masmorra, nenhum tipo se repete
    const visto = {};
    for (const f of FLOORS) { const casa = f.id.replace(/-\d+$/, ""); for (const z of f.zones) { const id = z.mix?.[0]?.[0] ?? z.monster; for (const d of new Set(MEC_CHEFE[id] ?? [])) { const k = casa + " " + d.k; if (visto[k] && visto[k] !== id) diz(`"${id}" e "${visto[k]}" têm o mesmo tipo de mecânica (${d.k}) na mesma masmorra`); visto[k] = id; } } }
    // fúria é luta (BESTIARIO.md): fugir de ataque ou bater. Adivinhar, decorar, esperar parado e círculo certo ficaram de fora de vez
    { const LUTA = new Set(["investida", "salto", "varre", "puxa", "rastro", "redemoinho", "bomba", "escudo", "reforco", "persegue"]); for (const [id, l] of Object.entries(MEC_CHEFE)) for (const d of l) { LUTA.has(d.k) || diz(`"${id}": "${d.k}" não é fúria de luta`); d.chama && !MONSTERS[d.chama[0]] && diz(`"${id}": ajudante "${d.chama[0]}" não existe`); const g = (MONSTERS[id]?.moves ?? []).flatMap((q) => [q.id, q.then?.id]); d.golpe && !g.includes(d.golpe) && diz(`"${id}": golpe "${d.golpe}" não existe`); } }
    for (const [id, l] of Object.entries(MEC_CHEFE)) for (const d of l) { MONSTERS[id]?.phases || diz(`mecânica de "${id}": chefe não existe`); if (d.emote.length > 64) diz(`mecânica "${d.nome}": o recado não cabe na tela (${d.emote.length} letras)`); if (/\b(fique|saia|corra|pise|pare|bata|entre|ande|quebre|afaste|esconda|suba|apague|tape|tampe|fuja|cuidado|não se mexa|longe)\b/i.test(d.emote)) diz(`mecânica "${d.nome}": o recado manda no jogador. Conte o que o chefe faz`); }
    for (const [k, r] of Object.entries(MEC_SOM)) for (const [id] of receita(r)) temSom(id) || diz(`som de mecânica "${k}": falta a gravação "${id}"`);
  }
  // todo monstro tem rosto na folha de retratos (barra do alvo, barra do chefe, lista de perto). Mesma conta de `faceOf` em Game.ts
  const at = JSON.parse(fs.readFileSync("src/atlas.json", "utf8")), rosto = (t) => (t.body?.startsWith("eco-") ? "eco-imperio" : t.rare && !t.lider ? t.id : t.body ?? t.id);
  for (const t of Object.values(MONSTERS)) rosto(t) in at.retratos.map || rosto(t) in at.bichos.map || diz(`monstro "${t.id}" sem rosto: rode \`node tools/icones.mjs bichos\` com o \`npm run dev\` no ar`);
  // e todo morador tem retrato: trinta já ficaram sem, com o quadro vazio na conversa
  for (const [, id] of [...fs.readFileSync("src/game/npcs.ts", "utf8").matchAll(/\{ id: "([\w-]+)", name: "[^"]+", role: "/g), ...fs.readFileSync("src/sim/data/mercado.ts", "utf8").matchAll(/^  [A-Z]\("([\w-]+)", "/gm)]) id in at.retratos.map || diz(`morador "${id}" sem retrato: rode \`node tools/icones.mjs retratos\` com o \`npm run dev\` no ar`);
  // toda gravação usada tem página de origem e autor em CREDITOS.md
  const R = JSON.parse(fs.readFileSync("tools/sons.json", "utf8")), cred = fs.readFileSync("CREDITOS.md", "utf8"), fontes = new Set();
  for (const v of Object.values(R.sons)) for (const c of v[3]) for (const l of c) fontes.add(l[0]);
  for (const v of Object.values(R.camas)) fontes.add(v[0]);
  const origem = (g) => (g.startsWith("oga:") ? `opengameart.org/content/${g.slice(4).split("/")[0]})` : `freesound.org/s/${g.split("/").pop()}/)`);
  for (const o of new Set([...fontes].map(origem))) cred.includes(o) || diz(`CREDITOS.md: falta ${o.slice(0, -1)}`);
  conta.gravações = fontes.size;
}
if (falta.length) {
  console.error("\nTem coisa muda ou fora da regra no jogo (SOM.md; chefes: BESTIARIO.md):\n" + falta.map((q) => "  - " + q).join("\n") + "\n");
  process.exit(1);
}
console.log("Sons conferidos: " + Object.entries(conta).map(([k, n]) => `${n} ${k}`).join(", ") + ". Nada mudo.");
process.exit(0);
