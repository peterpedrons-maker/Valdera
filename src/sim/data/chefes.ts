import type { Fx, MonsterTpl, Move, Phase, Shape, Traits } from "./monsters";

// Os 31 chefes de mapa. Cada um tem corpo, quatro golpes com pose e efeito próprios e viradas de fase com fala.
// `id` do golpe = pose em src/game/bichos/chefes-*.ts; `v` = receita do efeito em src/game/golpes-fx.ts; o som, em src/game/sons-chefes.ts.
// Régua: dá pra sair de todo golpe forte andando; quem fica leva. O último golpe da lista só entra depois da virada.
type M = Omit<Move, "id" | "name" | "s" | "w" | "p" | "every" | "v" | "c">;
const g = (id: string, name: string, s: Shape, w: number, p: number, v: string, c: string, o: M & { every?: [number, number] } = {}): Move => ({ id, name, s, w, p, v, c, every: [7, 11], ...o });
const D1: [number, number] = [5, 8], D2: [number, number] = [9, 14];
const dot = (n: string, p: number, s: number): Fx => ({ dot: [n, p, s] });
interface Row { id: string; name: string; title: string; map: string; lv: number; a: "agil" | "forte" | "bruto" | "mago"; mv: Move[]; ph: Phase[]; t?: Traits; o?: Partial<MonsterTpl> }
const FASE2: [number, number] = [1, 9];

const L: Row[] = [
  // ================================================================= Vale do Trigal (cavernas)
  { id: "aranha-mae", name: "Aranha-Mãe", title: "Senhora da Gruta do Carvalho", map: "", lv: 8, a: "forte", mv: [
    g("teia", "Teia", "gaiola", 0.95, 0.5, "teia", "#f4f0ff", { fx: { slow: 3 } }),
    g("bote", "Bote", "area", 0.95, 1.25, "terra", "#ffb83a", { r: 5, go: "pula", every: D1 }),
    g("fios", "Cospe teia", "chuva", 1.1, 0.7, "joga:novelo teia", "#f4f0ff", { wave: [4, 0.45], fx: { root: 1 } }),
    g("ninhada", "Ninhada", "volta", 1.2, 0.6, "sobe:ovo", "#f4e8d0", { r: 1, call: ["aranha", 2], every: [16, 22], f: FASE2 }),
  ], ph: [{ at: 0.5, say: "Os ovos tremem!", rage: 15 }], o: { hp: 14, atk: 1.3, def: 1.2, xp: 9, speed: 2.6, power: 1.25, relics: [{ from: "Gruta do Carvalho", v: 0, p: 0.3 }, { from: "Gruta do Carvalho", v: 1, p: 0.1 }], drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 0.8 } } },
  { id: "lobo-alfa", name: "Lobo Alfa", title: "O primeiro da alcateia", map: "", lv: 14, a: "agil", mv: [
    g("cacada", "Caçada", "linha", 0.7, 1.15, "garras", "#ffd0a0", { r: 6, go: "corre", again: 1, every: D1 }),
    g("rasgo", "Rasgo", "leque", 0.9, 1.3, "garras sangue", "#ff8a7a", { r: 3, fx: dot("sangue", 0.8, 5) }),
    g("uivo", "Uivo", "volta", 1.1, 0.7, "uivo", "#c8d8ff", { r: 3, wave: [3, 0.3], fx: { weak: 5 }, call: ["lobo", 1], every: D2 }),
    g("luar", "Luar", "chuva", 1.1, 1, "luz", "#c8d8ff", { wave: [5, 0.38], f: FASE2 }),
  ], ph: [{ at: 0.55, say: "A alcateia responde!", call: ["lobo", 2] }, { at: 0.25, say: "Auuuuu!", rage: 25 }], o: { hp: 16, atk: 1.25, def: 1.25, eva: 1.3, xp: 10, speed: 3.8, power: 1.2, relics: [{ from: "Toca da Alcateia", v: 0, p: 0.25 }, { from: "Toca da Alcateia", v: 1, p: 0.18 }, { from: "Toca da Alcateia", v: 2, p: 0.04 }], drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 0.9 } } },
  { id: "rei-sepulto", name: "Rei Sepulto", title: "Aquele que não quis morrer", map: "", lv: 19, a: "bruto", mv: [
    g("golpe", "Golpe real", "meia", 1.05, 1.5, "corte", "#9ae0ff", { r: 2, every: D1 }),
    g("cortejo", "Cortejo", "estrela", 1.15, 1.2, "sobe:lapide", "#9ae0ff", { r: 5, wave: [2, 0.7] }),
    g("decreto", "Decreto", "corredor", 1.1, 1.25, "sobe:mao", "#9ae0ff", { r: 7, fx: { root: 1.2 } }),
    g("coroa", "Corte dos mortos", "gaiola", 1.1, 1, "sobe:lapide", "#5ad8ff", { then: { id: "golpe", name: "Sentença", s: "area", w: 1, p: 1.4, v: "luz", c: "#5ad8ff", r: 9, every: [0, 0] }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Levantem-se, minha guarda!", call: ["esqueleto", 2] }, { at: 0.3, say: "Eu sou o Trigal!", rage: 20 }], o: { undead: true, hp: 18, atk: 1.35, def: 1.45, xp: 13, power: 1.3, relics: [{ from: "Gruta do Urso-Rei", v: 1, p: 0.3 }, { from: "Gruta do Urso-Rei", v: 2, p: 0.12 }], drops: { gold: 1, potHp: 1, potMp: 0.8, equip: 1, refine: 1 } } },
  // ================================================================= Masmorra de grupo: Aqueduto Afogado (data/aqueduto.ts)
  // `pulso` é o trabalho de quem cura; os golpes na frente dele são do tanque; o resto anda
  { id: "barca-viva", name: "A Barca Número Três", title: "Deixaram pra amanhã, e ele se mudou", map: "Aqueduto Afogado", lv: 17, a: "bruto", mv: [
    g("pinca", "Pinça de rebite", "corredor", 1, 1.35, "terra onda", "#ffc8a0", { r: 4, every: D1 }),
    g("canhoes", "Joga a carga", "chuva", 1.2, 1.15, "joga:bala onda", "#ffd090", { wave: [5, 0.42] }),
    g("mare", "Água da doca", "faixas", 1.35, 1, "onda", "#8ad8e8", { wave: [2, 1.1], fx: { push: 2 }, every: D2 }),
    g("tranca", "Fecha a escotilha", "volta", 1.15, 1.2, "onda terra", "#d8b080", { r: 2, call: ["jorro-vivo", 1], every: [18, 24], f: FASE2 }),
  ], ph: [{ at: 0.55, say: "O casco range. Alguma coisa lá dentro se vira.", rage: 10 }, { at: 0.25, say: "A barca bate no chão com tudo!", rage: 22 }], t: { pulso: { cada: 10, k: 0.09, nome: "O casco bate, e a doca inteira treme", c: "#8ad8e8" } }, o: { body: "velho-casco", tint: "#c8e0c8", scale: 1.1, tesouro: ["-", "-"] } },
  { id: "severino", name: "Mestre Severino", title: "Fez o canal, abriu a comporta, ficou", map: "Aqueduto Afogado", lv: 18, a: "forte", mv: [
    g("ancora", "Âncora da comporta", "corredor", 1.05, 1.35, "gancho:ancora onda", "#8ad8c0", { r: 6, fx: { pull: true }, every: D1 }),
    g("redemoinho", "Ralo", "anel", 1.25, 1.1, "vortice onda", "#6ac8d8", { r: 5, wave: [3, 0.42] }),
    g("tentaculos", "O que mora no cano", "estrela", 1.2, 1.05, "sobe:tentaculo onda", "#6ab8c8", { r: 6, wave: [2, 0.95], fx: { root: 1 } }),
    g("nevoa", "Troca de turno", "volta", 1.2, 0.8, "nevoa onda", "#a8e0d0", { r: 3, call: ["aguadeiro", 2], every: [20, 26], f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Vinte homens. Eu avisei. Eu avisei, não avisei?", rage: 8 }, { at: 0.3, say: "Então desce a água. Desce tudo.", rage: 24 }], t: { pulso: { cada: 9, k: 0.105, nome: "A água sobe até o peito", c: "#7ad8d8" } }, o: { body: "capitao-afogado", undead: true, tint: "#d0e8d8", scale: 1.08, tesouro: ["-", "-"] } },
  // ================================================================= Masmorra de grupo: Fundição do Rei Morto (data/fundicao.ts)
  // Etapas de verdade: cada virada traz golpe novo (`f`), mais força e, nos dois maiores, outro corpo
  // As Duas Metades: uma vida só em dois corpos (sim/metades.ts). As duas batem no tanque ao mesmo tempo, por isso cada uma bate menos
  { id: "metade-esquerda", name: "As Duas Metades", title: "O molde do rosto. Uma não aceita ficar sem a outra", map: "Fundição do Rei Morto", lv: 23, a: "bruto", mv: [
    g("cabecada", "Cabeçada", "arco", 0.95, 1.2, "terra", "#ffb888", { r: 2, every: D1 }),
    g("caco", "Chuva de caco", "chuva", 1.15, 1.05, "joga:bloco-sal terra", "#e8a878", { wave: [5, 0.42], every: D2 }),
    g("tombo", "Tomba", "corredor", 1.05, 1.3, "terra", "#ffc090", { r: 6, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.7, say: "Fecha.", rage: 6 }], t: { par: "rosto-inteiro", pulso: { cada: 10, k: 0.045, nome: "O barro estala, e a sala inteira treme", c: "#ffb080" } }, o: { body: "metade-molde", hp: 9.5, atk: 0.82, xp: 0, speed: 2.2, tesouro: ["-", "-"], drops: { gold: 0, potHp: 0, potMp: 0, equip: 0, refine: 0 } } },
  { id: "metade-direita", name: "As Duas Metades", title: "O molde do rosto. Uma não aceita ficar sem a outra", map: "Fundição do Rei Morto", lv: 23, a: "bruto", mv: [
    g("cabecada", "Cabeçada", "arco", 0.95, 1.2, "terra", "#ffb888", { r: 2, every: D1 }),
    g("racha", "Racha o chão", "estrela", 1.2, 1.1, "sobe:lapide terra", "#e8a878", { r: 6, wave: [2, 0.8], every: D2 }),
    g("tombo", "Tomba", "corredor", 1.05, 1.3, "terra", "#ffc090", { r: 6, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.7, say: "Fecha.", rage: 6 }], t: { par: "rosto-inteiro", pulso: { cada: 10, k: 0.045, nome: "O barro estala, e a sala inteira treme", c: "#ffb080" } }, o: { body: "metade-molde", scale: 1.001, hp: 9.5, atk: 0.82, xp: 0, speed: 2.2, tesouro: ["-", "-"], drops: { gold: 0, potHp: 0, potMp: 0, equip: 0, refine: 0 } } },
  { id: "rosto-inteiro", name: "O Rosto Inteiro", title: "Fechou, e o que tinha dentro acendeu", map: "Fundição do Rei Morto", lv: 23, a: "bruto", mv: [
    g("rola", "Rola por cima", "linha", 0.95, 1.35, "terra chama", "#ffa860", { r: 8, go: "corre", again: 2, every: D1 }),
    g("bocada", "Boca do forno", "meia", 1.15, 1.35, "chama", "#ff9a40", { r: 5, pool: ["fogo", 4], every: D2 }),
    g("gira", "Gira", "anel", 1.2, 1.15, "vortice terra", "#ffb070", { r: 6, wave: [3, 0.5], every: D2 }),
  ], ph: [{ at: 0.35, say: "INTEIRO!", rage: 18 }], t: { pulso: { cada: 8, k: 0.1, nome: "O calor sai pela boca", c: "#ff9a50", f: [[7, 0.12]] } }, o: { body: "rosto-molde", hp: 12, tesouro: ["-", "-"] } },
  { id: "dona-malho", name: "Dona Malho", title: "Cansou de esperar o ferreiro", map: "Fundição do Rei Morto", lv: 23, a: "forte", mv: [
    g("malhada", "Marteladas", "arco", 0.85, 1.25, "terra corte", "#ffd8a0", { r: 2, again: 2, every: D1 }),
    g("bigorna", "Bate na bigorna", "volta", 1.15, 1.25, "sino terra", "#ffe0a8", { r: 4, wave: [3, 0.45], every: D2 }),
    g("canaleta", "Abre a canaleta", "cruz", 1.25, 1.2, "chama", "#ff9a40", { r: 8, wave: [2, 1], pool: ["fogo", 4], every: D2, f: FASE2 }),
    g("fagulha", "Fagulha", "chuva", 1.1, 1.05, "chama", "#ffb050", { wave: [6, 0.36], every: D2, f: FASE2 }),
    g("salto-malho", "Desce o malho", "area", 1.05, 1.5, "terra chama", "#ff8a30", { r: 8, go: "pula", again: 2, fx: { stun: 0.6 }, every: D1, f: [2, 9] }),
  ], ph: [{ at: 0.66, say: "Tá mole ainda. Mais fogo!", rage: 10 }, { at: 0.33, say: "Agora sim. Agora tá no ponto!", rage: 24, corpo: "dona-malho-brasa" }], t: { pulso: { cada: 10, k: 0.09, nome: "A forja respira, e o ar queima", c: "#ff9a50", f: [null, [8, 0.105]] } }, o: { hp: 21, tesouro: ["-", "-"] } },
  { id: "primeira-prova", name: "A Primeira Prova", title: "Saiu com a cara da cozinheira, e ninguém teve coragem de derreter", map: "Fundição do Rei Morto", lv: 24, a: "agil", mv: [
    g("panelada", "Panelada", "meia", 0.95, 1.35, "sino corte", "#f4d080", { r: 4, again: 1, fx: { push: 2 }, every: D1 }),
    g("tampa", "A tampa", "corredor", 1.0, 1.3, "corte vento", "#ffe0a0", { r: 9, wave: [2, 0.7], every: D2 }),
    g("mesa", "Tá na mesa!", "volta", 1.25, 1.3, "vortice sino", "#ffd070", { r: 5, wave: [3, 0.4], fx: { pull: true }, every: D2 }),
    g("fervura", "Ferveu", "tabuleiro", 1.25, 1.25, "chama", "#ff9a50", { r: 6, wave: [2, 0.9], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Quem mexeu no meu fogão?", rage: 14 }, { at: 0.25, say: "Ninguém sai da mesa!", rage: 30 }], t: { pulso: { cada: 8, k: 0.105, nome: "A panela ferve por cima", c: "#ffc070" } }, o: { hp: 21, tesouro: ["-", "-"] } },
  { id: "rei-de-bronze", name: "O Rei de Bronze", title: "Saiu do molde andando", map: "Fundição do Rei Morto", lv: 25, a: "bruto", mv: [
    // 1 O Rei: a espada, em golpe largo
    g("corte-real", "Corte real", "meia", 1.1, 1.35, "corte terra", "#ffd890", { r: 5, again: 1, every: D1 }),
    g("passo-real", "O passo", "anel", 1.15, 1.15, "terra", "#f0c880", { r: 7, wave: [3, 0.5], fx: { slow: 1.5 }, every: D2 }),
    g("sentenca", "Sentença", "corredor", 1.1, 1.4, "corte luz", "#ffe8b0", { r: 9, every: D2 }),
    // 2 Em brasa: a espada pega fogo, e ele não deixa ninguém longe
    g("lamina-brasa", "Lâmina em brasa", "leque", 0.95, 1.3, "chama corte", "#ff9a30", { r: 5, again: 2, pool: ["fogo", 4], every: D1, f: FASE2 }),
    g("queda-real", "A queda do rei", "area", 1.2, 1.55, "terra chama", "#ff8a28", { r: 9, go: "pula", again: 1, fx: { stun: 0.6 }, every: D2, f: FASE2 }),
    g("a-oficina", "A oficina responde", "volta", 1.2, 0.9, "sino chama", "#ffc070", { r: 3, call: ["concheiro", 2], every: [22, 28], f: [1, 2] }),
    // 3 A fúria: sem armadura, duas mãos, um golpe atrás do outro
    g("duas-maos", "Duas mãos", "arco", 0.9, 1.35, "corte chama", "#ff7a20", { r: 5, again: 3, every: D1, f: [2, 9] }),
    g("carga-real", "Carga", "linha", 0.95, 1.4, "terra chama", "#ff8a30", { r: 9, go: "corre", again: 2, every: D2, f: [2, 9] }),
    g("coroa-fogo", "Coroa de fogo", "estrela", 1.2, 1.3, "sobe:lapide chama", "#ff9a40", { r: 9, wave: [3, 0.6], every: D2, f: [2, 9] }),
    // 4 Último fôlego: quase a sala inteira
    g("ultimo-folego", "Último fôlego", "tabuleiro", 1.9, 1.9, "chama terra luz", "#ffd060", { r: 9, wave: [4, 0.95], every: [11, 14], f: [3, 9] }),
  ], ph: [
    { at: 0.7, say: "ESTÁ FRIO AQUI. EU ACENDO.", rage: 10, corpo: "rei-bronze-brasa" },
    { at: 0.4, say: "TIREM ISSO DE MIM!", rage: 22, corpo: "rei-bronze-nu" },
    { at: 0.15, say: "DE JOELHOS. TODOS!", rage: 36 },
  ], t: { pulso: { cada: 10, k: 0.09, nome: "O bronze ressoa no peito de todos", c: "#ffc860", f: [[9, 0.105], [8, 0.115], [5, 0.12]] } }, o: { body: "rei-bronze", scale: 1.75, hp: 30, radius: 1.3, speed: 2.7, tesouro: ["-", "-"], xp: 26 } },
  // ================================================================= Continente
  { id: "varro", name: "Varro, o Rei dos Bandidos", title: "Cobra pedágio até de defunto", map: "Estrada Velha", lv: 20, a: "agil", mv: [
    g("triplo", "Três talhos", "arco", 0.6, 1.05, "corte", "#ffe0b0", { r: 2, again: 2, every: D1 }),
    g("adagas", "Faca pra todo lado", "leque", 0.8, 0.9, "voa:punhal", "#ffe0b0", { r: 6, wave: [3, 0.42], fx: dot("sangue", 0.4, 4) }),
    g("fumaca", "Sumiu na fumaça", "area", 1, 1.4, "nevoa corte", "#a89a90", { r: 9, go: "some" }),
    g("flechas", "Fogo, rapazes!", "faixas", 1.25, 1.1, "cai:flecha", "#e8c890", { wave: [2, 0.9], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Comigo, seus inúteis!", call: ["bandido", 2] }, { at: 0.3, say: "Ninguém me rouba!", rage: 25 }] },
  { id: "capataz", name: "O Capataz", title: "Dono do morro e de quem passa nele", map: "Morro dos Ogros", lv: 26, a: "bruto", mv: [
    g("chicote", "Chicote", "corredor", 0.95, 1, "corte", "#ff9a7a", { r: 6, fx: { pull: true }, every: D1 }),
    g("bola", "Bola de ferro", "volta", 1, 1.4, "terra", "#c8d0da", { r: 3, wave: [3, 0.28] }),
    g("pedreira", "Pedreira", "chuva", 1.15, 1.35, "joga:pedra", "#c8b8a0", { wave: [5, 0.42] }),
    g("ordem", "Trabalhem!", "leque", 0.9, 1, "uivo terra", "#ffd0a0", { r: 3, call: ["ogro-filhote", 2], every: [16, 22], f: FASE2 }),
  ], ph: [{ at: 0.55, say: "Mais rápido, vermes!", rage: 15 }, { at: 0.25, say: "Eu mesmo resolvo!", rage: 35 }] },
  { id: "coveiro-mor", name: "O Coveiro-Mor", title: "Já cavou a sua", map: "Baixada dos Corvos", lv: 28, a: "forte", mv: [
    g("cova", "Cova aberta", "gaiola", 1, 1.1, "sobe:lapide", "#c8ff6a", { every: D1, then: { id: "terra", name: "Pá de terra", s: "leque", w: 0.7, p: 1.2, v: "terra", c: "#a88a60", r: 4, every: [0, 0], fx: { blind: 2 } } }),
    g("terra", "Pá de terra", "leque", 0.85, 1.25, "terra", "#a88a60", { r: 3, fx: { blind: 2.5 } }),
    g("enterro", "Enterro", "area", 1.2, 1.5, "sobe:mao terra", "#c8ff6a", { r: 9, go: "cava", again: 1 }),
    g("corvos", "Solta os corvos", "corredor", 1, 1.1, "voa:corvo sangue", "#8a80a8", { r: 8, wave: [1, 0], again: 2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Ainda cabe mais um…", call: ["aldeao-corrompido", 2] }, { at: 0.3, say: "Todos voltam pra terra!", rage: 25 }], o: { undead: true } },
  { id: "uivo", name: "O Uivo", title: "O que a Mata do Breu escuta de noite", map: "Mata do Breu", lv: 33, a: "agil", mv: [
    g("dilacerar", "Dilacerar", "arco", 0.55, 1.05, "garras sangue", "#c6ff6a", { r: 2, again: 3, every: D1, fx: dot("sangue", 0.5, 4) }),
    g("salto", "Salto", "area", 0.95, 1.5, "terra garras", "#c6ff6a", { r: 7, go: "pula" }),
    g("uivo", "O uivo", "volta", 1.15, 0.8, "uivo", "#c6ff6a", { r: 4, wave: [4, 0.24], fx: { confuse: 1.5 }, every: D2 }),
    g("nevoa", "Dentro da névoa", "area", 0.85, 1.3, "nevoa garras", "#5a6478", { r: 12, go: "some", again: 2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "A lua subiu…", call: ["lobo-negro", 2] }, { at: 0.3, say: "Fome!", rage: 35 }] },
  { id: "boca-larga", name: "Boca-Larga", title: "O jacaré que virou brejo", map: "Brejo Fundo", lv: 36, a: "bruto", mv: [
    g("bocarra", "Bocarra", "corredor", 0.9, 1.6, "terra sangue", "#d8c88a", { r: 3, every: D1, fx: { stun: 0.8 } }),
    g("rolamento", "Rolamento", "linha", 1, 1.4, "onda terra", "#8ac8a0", { r: 8, go: "corre", fx: { push: 2 } }),
    g("rabo", "Rabada", "volta", 0.95, 1.3, "vento onda", "#a8d8a8", { r: 2, fx: { push: 3 } }),
    g("mare", "Maré de lama", "faixas", 1.3, 0.9, "onda", "#8a7a4a", { wave: [2, 1], pool: ["gelo", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "O brejo inteiro ronca.", rage: 20, call: ["sapo-boi", 1] }] },
  { id: "conde", name: "O Conde sem Terra", title: "Perdeu tudo, menos o orgulho", map: "Campos de Altamonte", lv: 38, a: "forte", mv: [
    g("duelo", "Estocada", "linha", 0.6, 1.2, "corte", "#ff8a7a", { r: 3, again: 2, every: D1 }),
    g("carga", "Carga do Conde", "corredor", 1.05, 1.5, "vento terra", "#ff9a8a", { r: 8, go: "corre", fx: { push: 2 } }),
    g("arrasta", "Isto era meu!", "meia", 0.95, 1.25, "corte terra", "#ff6a5a", { r: 4, wave: [2, 0.7] }),
    g("contradanca", "Contradança", "x", 1, 1.3, "corte vento", "#ffb0a0", { r: 4, wave: [4, 0.5], f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Em guarda!", rage: 15 }, { at: 0.3, say: "Por Altamonte!", rage: 35, call: ["desertor", 2] }] },
  { id: "broca", name: "A Broca", title: "Os mineiros soltaram, ninguém prendeu", map: "Minas de Ferrovale", lv: 48, a: "bruto", mv: [
    g("perfurar", "Perfurar", "corredor", 1, 1.6, "terra", "#ffb070", { r: 8, go: "corre", every: D1 }),
    g("subsolo", "Debaixo de você", "area", 1.15, 1.5, "terra", "#c8a078", { r: 12, go: "cava", again: 2 }),
    g("desmoronar", "Desmoronamento", "chuva", 1.15, 1.3, "cai:estalactite", "#c8b0a0", { wave: [6, 0.32] }),
    g("tremor", "Vibração", "volta", 1.1, 1.1, "terra uivo", "#ffb070", { r: 4, wave: [4, 0.3], fx: { stun: 0.7 }, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "A broca esquenta!", rage: 25 }], o: { hp: 16, def: 1.35 } },
  { id: "galhada", name: "O Galhada", title: "O que levantou primeiro", map: "Floresta Funda", lv: 40, a: "forte", mv: [
    // braço esquerdo é tronco, o direito é galho; na galhada mora a primavera inteira
    g("tronco", "Tronco", "arco", 0.75, 1.25, "terra folhas", "#d8c08a", { r: 4, again: 1, fx: { push: 2 }, every: D1 }),
    g("investida", "Abre caminho", "corredor", 1, 1.5, "folhas terra", "#b8e07a", { r: 9, go: "corre", again: 1, fx: { push: 3 } }),
    g("raizes", "Raízes", "estrela", 1.05, 1.15, "sobe:raiz", "#a8d86a", { r: 7, wave: [3, 0.62], fx: { root: 1.2 } }),
    g("chicote", "Galho comprido", "leque", 0.85, 1.1, "vento folhas", "#e0d8a0", { r: 7, again: 1, fx: dot("sangue", 0.5, 4) }),
    g("florada", "Florada", "chuva", 1.05, 1, "petalas folhas", "#ffb0d0", { wave: [7, 0.32], fx: dot("veneno", 0.5, 4), every: D2 }),
    g("ciclo", "As quatro estações", "anel", 1.1, 1.3, "sobe:raiz petalas", "#ffc8dc", { r: 8, wave: [4, 0.5], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Eu ouvi ela cair. Levou três dias pra chegar aqui.", rage: 12, call: ["galhudo", 2] }, { at: 0.3, say: "Pode medir. Eu fico parado.", rage: 30 }], t: { moss: 0.004 }, o: { hp: 17, radius: 0.95, tesouro: ["galhada", "-"] } },
  { id: "rainha-sal", name: "A Rainha do Sal", title: "Pediu que ninguém mais fosse embora", map: "Salinas Mortas", lv: 44, a: "forte", mv: [
    // a âncora do último barco numa mão, o mar na outra
    g("ancora", "Âncora", "arco", 0.75, 1.3, "corte onda", "#c8e8f0", { r: 4, again: 1, fx: { push: 2 }, every: D1 }),
    g("arrasta", "Ninguém sai", "corredor", 1, 1.5, "terra sobe:sal", "#ffe0ea", { r: 9, go: "corre", again: 1, fx: { push: 2 } }),
    g("leque", "Leque de sal", "leque", 0.85, 1.05, "sobe:sal vento", "#ffd0dc", { r: 7, again: 1, fx: { noheal: 4 } }),
    g("mare", "A maré volta", "faixas", 1.1, 1.2, "onda", "#9ad8e8", { wave: [4, 0.6], fx: { slow: 1.5 }, every: D2 }),
    g("estatua", "Vira sal", "chuva", 1.05, 1.1, "sobe:sal", "#ffffff", { wave: [7, 0.34], fx: { noheal: 3 }, every: D2 }),
    g("cheia", "Maré cheia", "anel", 1.1, 1.3, "onda sobe:sal", "#a8e4f0", { r: 8, wave: [4, 0.5], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Meu pai disse que era só uma viagem.", rage: 12, call: ["encrostado", 2] }, { at: 0.3, say: "Fique. Todo mundo fica.", rage: 30 }], o: { hp: 17, radius: 0.95, tesouro: ["mare", "-"] } },
  { id: "olho-branco", name: "Olho Branco", title: "Não vê, mas ouve você respirar", map: "Subida do Passo", lv: 48, a: "bruto", mv: [
    // o guia da serra: joga neve, pisa, chama, e corre pra onde ouviu alguém
    g("bolas", "Bola de neve", "area", 0.75, 1.1, "joga:neve", "#e8f6ff", { r: 8, again: 2, every: D1, fx: { slow: 2 } }),
    g("pisada", "Pisada", "volta", 1.0, 1.3, "terra onda", "#c8e8ff", { r: 4, wave: [4, 0.26] }),
    g("urro", "Alguém aí?", "leque", 0.9, 1.05, "vento nevoa", "#d8f0ff", { r: 7, again: 1, fx: { slow: 3, push: 2 } }),
    g("abraca", "Achei você", "corredor", 0.95, 1.5, "terra", "#ffe0b8", { r: 9, go: "corre", again: 1, fx: { stun: 0.8 }, every: D2 }),
    g("carroca", "Carroça nas costas", "arco", 0.8, 1.35, "corte terra", "#e8d0a8", { r: 4, again: 1, fx: { push: 3 } }),
    g("avalanche", "Avalanche", "corredor", 1.15, 1.6, "rola:neve terra", "#ffffff", { r: 9, again: 2, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Trinta e um. Eu contei trinta e um.", rage: 12, call: ["sineiro-gelo", 2] }, { at: 0.3, say: "Não sobe mais! Não sobe! A serra está VINDO!", rage: 30 }], o: { hp: 17.5, radius: 1.05, tesouro: ["guia", "-"] } },
  { id: "khaled", name: "Khaled", title: "Senhor dos Saqueadores", map: "Garganta dos Saqueadores", lv: 50, a: "agil", mv: [
    // quatro armas, uma de cada irmão: as lâminas da Samira, a lança do Nassim, a marreta do Tarik, e a dele, que é o vento da garganta
    g("cortes", "As lâminas da Samira", "x", 0.6, 1.1, "corte", "#ffb8a0", { r: 3, again: 3, every: D1 }),
    g("danca", "Dança das lâminas", "volta", 0.95, 1.2, "corte vento", "#ffd070", { r: 4, wave: [3, 0.3] }),
    g("lanca", "A lança do Nassim", "corredor", 0.85, 1.35, "voa:azagaia terra", "#ffd890", { r: 10, again: 2, fx: dot("sangue", 0.5, 4), every: D1 }),
    g("marreta", "A marreta do Tarik", "area", 1.0, 1.45, "terra onda", "#a8e4e8", { r: 9, go: "pula", again: 1, fx: { stun: 0.7 } }),
    g("miragem", "Miragem", "area", 0.9, 1.35, "nevoa corte", "#ffe8b0", { r: 12, go: "some", again: 2, every: D2 }),
    g("areia", "Tempestade de areia", "faixas", 1.25, 1.1, "vento terra", "#e8c888", { r: 1, wave: [4, 0.7], fx: { slow: 2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Vocês tamparam. Vocês sentem sede agora?", rage: 12, call: ["saqueador", 2] }, { at: 0.3, say: "Samira. Nassim. Tarik. Olhem pra mim.", rage: 32 }], o: { hp: 18, radius: 0.85, tesouro: ["irmaos", "-"] } },
  // ================================================================= Ilhas da Bruma
  { id: "velho-casco", name: "O Velho Casco", title: "Mora num galeão e não aluga", map: "Praia Cinza", lv: 46, a: "bruto", mv: [
    g("pinca", "Pinçada", "corredor", 0.9, 1.4, "terra", "#ffb090", { r: 4, fx: { pull: true }, every: D1 }),
    g("canhoes", "Banda de canhões", "chuva", 1.15, 1.35, "joga:bala tiro", "#ffc070", { wave: [6, 0.28] }),
    g("mare", "Onda", "faixas", 1.25, 1.1, "onda", "#8ad8f0", { wave: [2, 0.95], fx: { push: 2 } }),
    g("tranca", "Dentro do casco", "volta", 1, 1.2, "onda terra", "#c8a070", { r: 2, then: { id: "canhoes", name: "Fogo de dentro", s: "anel", w: 1.1, p: 1.3, v: "joga:bala", c: "#ffc070", r: 5, every: [0, 0] }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Fechou a escotilha!", shut: 4 }, { at: 0.3, say: "Todos ao convés!", rage: 25, call: ["caranguejo", 1] }] },
  { id: "ferrugem", name: "Capitã Ferrugem", title: "Perdeu o braço, ganhou o porto", map: "Porto Quebrado", lv: 52, a: "agil", mv: [
    g("salva", "Salva", "leque", 0.8, 1.2, "tiro", "#ffd070", { r: 5, wave: [3, 0.4], every: D1 }),
    g("abordagem", "Abordagem", "corredor", 0.9, 1.35, "corte vento", "#ffb080", { r: 7, go: "corre" }),
    g("barris", "Barris!", "chuva", 1.2, 1.3, "joga:barril fogo", "#ff8a3a", { wave: [5, 0.38], pool: ["fogo", 3] }),
    g("punho", "Punho de ferro", "area", 1, 1.7, "terra", "#d8804a", { r: 2, fx: { stun: 1 }, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Homens ao mar!", call: ["pirata", 2] }, { at: 0.3, say: "Ferrugem não quebra!", rage: 30 }] },
  { id: "capitao-afogado", name: "O Capitão Afogado", title: "Afundou de pé e continua de pé", map: "Cemitério de Navios", lv: 58, a: "forte", mv: [
    g("ancora", "Âncora", "corredor", 1, 1.4, "gancho:ancora terra", "#8ad8c0", { r: 7, fx: { pull: true }, every: D1 }),
    g("redemoinho", "Redemoinho", "anel", 1.15, 1.2, "vortice onda", "#6ac8d8", { r: 5, wave: [4, 0.3] }),
    g("tentaculos", "Tentáculos", "estrela", 1.1, 1.15, "sobe:tentaculo onda", "#6ab8c8", { r: 6, wave: [2, 0.8], fx: { root: 1.4 } }),
    g("nevoa", "Bafo do fundo", "meia", 1.1, 0.9, "nevoa", "#7ac8b0", { r: 5, fx: { weak: 6, blind: 3 }, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Subam, tripulação!", call: ["marujo-afogado", 2] }, { at: 0.3, say: "O mar cobra!", rage: 30 }], o: { undead: true } },
  // ================================================================= Terra Branca
  { id: "presa-longa", name: "Presa Longa", title: "Quebra navio por esporte", map: "Costa Gelada", lv: 54, a: "bruto", mv: [
    g("presas", "Presas", "meia", 0.95, 1.5, "corte terra", "#d8f0ff", { r: 3, every: D1, fx: { push: 2 } }),
    g("deslize", "Deslize", "corredor", 1, 1.4, "onda vento", "#c8f0ff", { r: 9, go: "corre", again: 1 }),
    g("quebra", "Quebra-gelo", "estrela", 1.15, 1.25, "sobe:gelo", "#a8e4ff", { r: 6, wave: [2, 0.7], fx: { slow: 3 } }),
    g("banho", "Banho gelado", "faixas", 1.3, 1, "onda sobe:gelo", "#a8e4ff", { wave: [2, 1], pool: ["gelo", 4], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "O gelo racha embaixo!", rage: 25 }] },
  { id: "avo-trolls", name: "O Avô dos Trolls", title: "Tão velho que nasceu montanha nele", map: "Vale dos Trolls", lv: 60, a: "bruto", mv: [
    g("tronco", "Varrida de tronco", "meia", 1, 1.5, "vento terra", "#c8b090", { r: 4, wave: [2, 0.7], fx: { push: 2 }, every: D1 }),
    g("montanha", "Pedaço de montanha", "chuva", 1.2, 1.4, "joga:pedra", "#b8bcc4", { wave: [5, 0.4] }),
    g("ronco", "Ronco", "leque", 1.1, 0.8, "vento nevoa", "#d8e4f0", { r: 5, fx: { stun: 1 } }),
    g("tremor", "Terremoto", "volta", 1.2, 1.3, "terra sobe:basalto", "#b8a890", { r: 5, wave: [5, 0.24], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "No meu tempo…", call: ["troll-gelo", 1] }, { at: 0.25, say: "Agora acordei!", rage: 35 }], t: { regen: 0.0009 }, o: { hp: 18 } },
  { id: "grifo-serra", name: "O Grifo da Serra", title: "Ninguém passa por cima dele", map: "Penhasco dos Grifos", lv: 66, a: "agil", mv: [
    g("penas", "Lâminas de pena", "leque", 0.75, 1.15, "penas corte", "#ffe08a", { r: 5, wave: [3, 0.35], every: D1 }),
    g("mergulho", "Mergulho", "area", 1, 1.6, "terra penas", "#ffe8a0", { r: 10, go: "pula", again: 1 }),
    g("vendaval", "Vendaval", "corredor", 1, 0.9, "vento penas", "#d8ecff", { r: 9, fx: { push: 4 } }),
    g("tormenta", "Tormenta", "estrela", 1.2, 1.4, "raio", "#8ac8ff", { r: 7, wave: [4, 0.55], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "As nuvens fecham.", rage: 25 }] },
  // ================================================================= Ilhas de Brasa
  { id: "queimado-rei", name: "O Queimado-Rei", title: "Mandou acender e ficou pra ver", map: "Campos de Cinza", lv: 64, a: "mago", mv: [
    g("abraco", "Abraço em chamas", "arco", 0.85, 1.4, "fogo", "#ff8a3a", { r: 2, fx: dot("fogo", 1.6, 5), every: D1 }),
    g("pira", "Pira", "chuva", 1.15, 1.2, "joga:brasa fogo", "#ff7a1a", { wave: [6, 0.32], pool: ["fogo", 4] }),
    g("cinzas", "Virou cinza", "area", 0.95, 1.35, "nevoa fogo", "#8a7a78", { r: 12, go: "some", again: 1 }),
    g("coroa", "Coroa de fogo", "anel", 1.2, 1.4, "sobe:labareda", "#ffb02a", { r: 5, wave: [4, 0.28], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Ainda arde…", call: ["queimado", 2] }, { at: 0.3, say: "Queimem comigo!", rage: 30 }], t: { range: 4, shot: "#ff7a1a" }, o: { undead: true } },
  { id: "mestre-bigorna", name: "O Mestre da Bigorna", title: "Só larga o martelo quando acabar", map: "Forjas Mortas", lv: 70, a: "bruto", mv: [
    g("martelada", "Martelada", "volta", 1, 1.35, "terra fogo", "#ffb04a", { r: 4, wave: [4, 0.24], every: D1 }),
    g("bigornas", "Ferro em brasa", "chuva", 1.2, 1.5, "joga:lingote fogo", "#c8ccd8", { wave: [6, 0.34], fx: { stun: 0.7 } }),
    g("fole", "Boca da fornalha", "leque", 1, 1.1, "fogo vento", "#ff7a1a", { r: 5, fx: dot("fogo", 1.4, 4), pool: ["fogo", 2.5] }),
    g("tempera", "Têmpera", "x", 0.8, 1.2, "fogo terra", "#ffd04a", { r: 5, wave: [4, 0.45], f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Falta têmpera!", shut: 3 }, { at: 0.3, say: "No ponto!", rage: 40 }] },
  { id: "colosso-basalto", name: "Colosso de Basalto", title: "O que esfriou na boca da cratera", map: "Boca da Cratera", lv: 76, a: "bruto", mv: [
    g("punho", "Punho", "area", 1.1, 1.7, "terra fogo", "#ff9a4a", { r: 3, every: D1, fx: { stun: 0.8 } }),
    g("colunas", "Colunas", "estrela", 1.2, 1.4, "sobe:basalto", "#ff8a3a", { r: 6, wave: [2, 0.8] }),
    g("erupcao", "Erupção", "chuva", 1.15, 1.2, "joga:brasa fogo", "#ff6a1a", { wave: [7, 0.28], pool: ["fogo", 4] }),
    g("magma", "Magma", "anel", 1.3, 1.5, "sobe:labareda fogo", "#ffb02a", { r: 5, wave: [4, 0.32], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "As rachaduras acendem.", rage: 25 }] },
  // ================================================================= Ilha Verde
  { id: "rosa-brava", name: "Rosa-Brava", title: "Regada com quem se perdeu", map: "Mata Alta", lv: 70, a: "mago", mv: [
    g("cipo", "Chicotada de cipó", "corredor", 0.75, 1.15, "sobe:espinho", "#ff8aa0", { r: 7, again: 1, every: D1 }),
    g("espinheiro", "Espinheiro", "estrela", 1.1, 1.2, "sobe:espinho", "#94d86a", { r: 6, wave: [3, 0.6], fx: { root: 1.2 } }),
    g("perfume", "Perfume", "volta", 1.15, 0.6, "petalas nevoa", "#ffb0d0", { r: 4, fx: { confuse: 3 } }),
    g("petalas", "Vendaval de pétalas", "faixas", 1.3, 1.2, "petalas corte", "#ff6a88", { wave: [3, 0.8], fx: dot("sangue", 1, 4), every: D2, f: FASE2 }),
  ], ph: [{ at: 0.5, say: "Ela floresce de novo.", rage: 20, call: ["planta-boca", 1] }], t: { still: true, range: 7, shot: "#ff6a88" }, o: { speed: 0, hp: 15.5 } },
  { id: "rei-gorila", name: "O Rei Gorila", title: "A máscara escolheu ele", map: "Ruínas Cobertas", lv: 78, a: "bruto", mv: [
    g("furia", "Socos", "arco", 0.55, 1.15, "terra", "#ffe08a", { r: 2, again: 3, every: D1 }),
    g("salto", "Salto do rei", "area", 1, 1.6, "terra folhas", "#ffe08a", { r: 9, go: "pula", again: 1 }),
    g("tambor", "Tambor de guerra", "volta", 1.15, 0.9, "uivo terra", "#5affc8", { r: 4, wave: [4, 0.26], fx: { stun: 0.7 } }),
    g("ruinas", "Joga as ruínas", "chuva", 1.15, 1.5, "joga:coluna", "#c8b898", { wave: [6, 0.32], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Bate no peito!", rage: 20 }, { at: 0.3, say: "A máscara brilha!", rage: 45 }] },
  // ================================================================= Aurem
  { id: "porta-estandarte", name: "O Porta-Estandarte", title: "O exército acabou, a ordem não", map: "Praia dos Mortos", lv: 82, a: "forte", mv: [
    g("investida", "Investida", "corredor", 0.95, 1.4, "vento terra", "#d08aff", { r: 8, go: "corre", every: D1 }),
    g("avante", "Avante!", "faixas", 1.25, 1.25, "sobe:lanca", "#ff9aa8", { wave: [2, 0.85] }),
    g("toque", "Volta do estandarte", "meia", 0.95, 1.4, "corte vento", "#ff8a9a", { r: 3, wave: [2, 0.55] }),
    g("fincar", "Fincar bandeira", "anel", 1.2, 1.3, "terra uivo sobe:lanca", "#ff6a8a", { r: 5, call: ["soldado-ossos", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Formem fileira!", call: ["soldado-ossos", 2] }, { at: 0.3, say: "Por Aurem, até o osso!", rage: 30 }], o: { undead: true } },
  { id: "rei-ossudo", name: "O Rei Ossudo", title: "Quatro braços e nenhuma piedade", map: "Necrópole de Aurem", lv: 88, a: "bruto", mv: [
    g("maos", "Mãos da cova", "estrela", 1.1, 1.3, "sobe:mao", "#d0a8ff", { r: 6, wave: [2, 0.7], fx: { root: 1.3 }, every: D1 }),
    g("costelas", "Caixa de costelas", "gaiola", 1, 1.1, "sobe:costela", "#e8dcc0", { then: { id: "maos", name: "Fecha a mão", s: "area", w: 0.95, p: 1.5, v: "sobe:mao", c: "#d0a8ff", r: 9, every: [0, 0] } }),
    g("ossada", "Ossada", "chuva", 1.15, 1.3, "joga:femur", "#e8dcc0", { wave: [7, 0.28] }),
    g("sopro", "Sopro da tumba", "meia", 1.2, 1.2, "nevoa vento", "#a86aff", { r: 5, fx: { weak: 6, noheal: 5 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Meus ossos são muitos.", call: ["cao-ossos", 2] }, { at: 0.3, say: "Junte-se à coleção!", rage: 35 }], o: { undead: true } },
  { id: "centuriao", name: "O Centurião", title: "Cem homens num só", map: "Arrabalde", lv: 92, a: "forte", mv: [
    g("pilo", "Pilo", "linha", 0.6, 1.3, "voa:lanca", "#e8d8ff", { r: 9, again: 2, every: D1 }),
    g("escudada", "Escudada", "meia", 0.85, 1.4, "terra vento", "#c8b0ff", { r: 2, fx: { push: 4, stun: 0.6 } }),
    g("legiao", "Legião", "faixas", 1.2, 1.3, "sobe:lanca", "#c08aff", { wave: [3, 0.7] }),
    g("testudo", "Testudo", "volta", 1.1, 1.2, "terra", "#c8b0ff", { r: 2, then: { id: "legiao", name: "Abrir fileiras!", s: "estrela", w: 0.9, p: 1.5, v: "sobe:lanca", c: "#c08aff", r: 7, every: [0, 0] }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Escudos!", shut: 4, call: ["legionario", 2] }, { at: 0.3, say: "Nenhum passo atrás!", rage: 35 }], t: { counter: 12 } },
  { id: "morvan", name: "Morvan, a Sombra", title: "Abriu a ferida e ficou do lado de dentro", map: "Bairro dos Alquimistas", lv: 96, a: "mago", mv: [
    g("passo", "Passo na sombra", "area", 0.75, 1.3, "nevoa corte", "#a85aff", { r: 12, go: "some", again: 2, every: D1 }),
    g("maos", "Mãos de baixo", "estrela", 1.05, 1.3, "sobe:sombra", "#c07aff", { r: 6, wave: [3, 0.55], fx: { root: 1.2 } }),
    g("veu", "Véu", "faixas", 1.2, 1.1, "nevoa luz", "#8a5ae0", { wave: [3, 0.75], pool: ["sombra", 3] }),
    g("eclipse", "Eclipse", "anel", 1.4, 1.8, "vortice raio", "#e08aff", { r: 6, wave: [5, 0.3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Você não devia estar aqui.", call: ["vulto-partido", 1] }, { at: 0.35, say: "Então veja o que eu vi!", rage: 35 }], t: { range: 6, shot: "#c07aff" } },
  { id: "camareiro", name: "O Camareiro", title: "O jantar será servido", map: "Cidade Alta", lv: 100, a: "mago", mv: [
    g("reverencia", "Reverência", "corredor", 0.85, 1.3, "corte luz", "#ffe08a", { r: 8, again: 1, every: D1 }),
    g("etiqueta", "Etiqueta", "tabuleiro", 1.05, 1.3, "luz", "#fff0c0", { then: { id: "etiqueta", name: "O outro talher", s: "tabuleiro", w: 0.95, p: 1.3, v: "luz", c: "#fff0c0", every: [0, 0] } }),
    g("talheres", "Talheres de prata", "leque", 0.9, 1.25, "voa:talher", "#f4f0ff", { r: 8, wave: [4, 0.42], fx: dot("sangue", 0.8, 4) }),
    g("sino", "Sino do jantar", "volta", 1.2, 0.8, "sino", "#ffe8a0", { r: 5, wave: [5, 0.2], fx: { confuse: 2.5 }, call: ["armadura-vazia", 1], every: [14, 19], f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Mais convidados!", call: ["dama-corte", 1] }, { at: 0.3, say: "Isto é inadmissível!", rage: 40 }], t: { range: 4, shot: "#ffe08a" } },
  { id: "coracao-pedra", name: "Coração da Pedra", title: "Ainda bate", map: "Ferida da Pedra-Mãe", lv: 100, a: "bruto", mv: [
    g("batida", "Batida", "volta", 1.05, 1.3, "uivo onda", "#e08aff", { r: 6, wave: [6, 0.2], every: D1 }),
    g("estilhacos", "Estilhaços", "estrela", 1.1, 1.4, "sobe:cristal", "#e0a0ff", { r: 7, wave: [4, 0.5] }),
    g("fenda", "Fenda", "corredor", 0.85, 1.35, "sobe:cristal terra", "#c04aff", { r: 9, again: 2 }),
    g("fim", "O fim do mundo", "faixas", 1.35, 1.6, "raio sobe:cristal", "#f0c0ff", { wave: [4, 0.7], every: [14, 18], f: FASE2 }),
  ], ph: [{ at: 0.7, say: "Tum… tum… tum…", call: ["estilhaco", 2] }, { at: 0.4, say: "O chão canta.", rage: 25, shut: 3 }, { at: 0.15, say: "TUM. TUM. TUM.", rage: 60 }], t: { still: true, range: 7, shot: "#e08aff" }, o: { speed: 0, hp: 21 } },
  // ================================================================= masmorra: Mina do Corvo
  { id: "pavio", name: "Pavio-Curto", title: "Abriu o que era pra ficar fechado", map: "Mina do Corvo", lv: 16, a: "forte", mv: [
    g("marreta", "Marretada", "arco", 0.8, 1.25, "terra", "#ffd0a0", { r: 2, every: D1, fx: { push: 1 } }),
    g("rola", "Olha o barril!", "linha", 1, 1.35, "rola:barril fogo", "#ff9a3a", { r: 7 }),
    g("pacote", "Pra todo lado", "chuva", 1.15, 1.1, "joga:barril fogo", "#ff9a3a", { wave: [4, 0.42], fx: dot("fogo", 0.6, 3) }),
    g("estopim", "Estopim", "cruz", 1.25, 1.2, "fogo", "#ffb84a", { r: 6, wave: [3, 0.35], pool: ["fogo", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "Eu já derrubei montanha maior!", call: ["barrileiro", 1] }, { at: 0.25, say: "Se eu cair, cai tudo!", rage: 25 }], o: { tesouro: ["corvo", "batedor"] } },
  { id: "brandao", name: "Mestre Brandão", title: "Quatorze desceram. Ele ainda conta.", map: "Mina do Corvo", lv: 17, a: "bruto", mv: [
    g("picareta", "Picareta do Mestre", "meia", 1, 1.4, "terra", "#ffc86a", { r: 2, every: D1, fx: { expose: 4 } }),
    g("golpeia", "Abre caminho!", "corredor", 0.95, 1.05, "terra lascas", "#ffd0a0", { r: 6, again: 2 }),
    g("apito", "De volta ao serviço!", "volta", 1.1, 0.7, "uivo", "#ffe0a0", { r: 2, call: ["mineiro-soterrado", 2], every: [16, 22] }),
    g("desaba", "O dia que caiu", "chuva", 1.15, 1.3, "cai:estalactite terra", "#c8b0a0", { wave: [6, 0.34], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Faltam três na contagem…", rage: 10 }, { at: 0.3, say: "Ninguém sobe sem a minha ordem!", rage: 25, call: ["mineiro-soterrado", 2] }], o: { undead: true, tesouro: ["corvo", "batedor"] } },
  { id: "cala-bico", name: "Cala-Bico", title: "O corvo que não avisou", map: "Mina do Corvo", lv: 18, a: "agil", mv: [
    g("bicada", "Bicada", "area", 0.8, 1.25, "terra sangue", "#ffc040", { r: 5, go: "pula", every: D1 }),
    g("rasante", "Rasante", "corredor", 1, 1.35, "vento garras", "#ffc040", { r: 8, go: "corre", fx: { push: 2 } }),
    g("bicadas", "Bica, bica, bica", "arco", 0.6, 0.75, "garras sangue", "#ffc040", { r: 2, again: 3, then: { id: "bicada", name: "Bicada", s: "area", w: 0.9, p: 1.3, v: "terra sangue", c: "#ffc040", r: 9, go: "pula", every: [0, 0] }, every: D2 }),
    g("revoada", "Revoada", "leque", 1, 1.1, "voa:corvo sangue", "#8a80a8", { r: 5, fx: { blind: 3 }, call: ["corvo-mina", 2], every: D2 }),
    g("silencio", "Silêncio", "tabuleiro", 1.35, 1.25, "sobe:ambar", "#ffb02a", { r: 5, wave: [2, 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Cráá! Cráá!", rage: 12 }, { at: 0.3, say: "…", rage: 30 }], o: { tesouro: ["corvo", "batedor"], xp: 20 } },
  // ================================================================= masmorra: Celeiro Abandonado
  { id: "joao-palha", name: "João-de-Palha", title: "Ficou pra guardar a colheita", map: "Celeiro Abandonado", lv: 18, a: "agil", mv: [
    g("ceifa", "Ceifa", "meia", 0.85, 1.25, "corte folhas", "#ffe08a", { r: 2, every: D1, fx: dot("sangue", 0.6, 4) }),
    g("fardo", "Fardo!", "chuva", 1.1, 1.05, "joga:fardo", "#e8ca78", { wave: [4, 0.4], fx: { slow: 2 } }),
    g("po", "Pó de esporão", "leque", 0.95, 0.8, "nevoa", "#8a6aa8", { r: 4, fx: { confuse: 1.6 } }),
    g("roda", "A foice gira", "volta", 1.05, 1.2, "corte vento", "#ffe08a", { r: 3, wave: [3, 0.32] }),
    g("fogo", "Ninguém leva a colheita!", "faixas", 1.3, 1.05, "fogo", "#ff9a3a", { wave: [2, 0.95], pool: ["fogo", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Isto é meu! É TUDO MEU!", call: ["peao-endoidado", 2] }, { at: 0.3, say: "Então queima!", rage: 25 }], o: { tesouro: ["-", "milicia"], garimpo: true } },
  { id: "barriguda", name: "A Barriguda", title: "Comeu a colheita de três anos", map: "Celeiro Abandonado", lv: 19, a: "bruto", mv: [
    g("roer", "Bocarra", "area", 0.9, 1.35, "terra sangue", "#d8b070", { r: 5, go: "pula", every: D1 }),
    g("rolo", "Rolo de banha", "corredor", 1.05, 1.4, "terra vento", "#d8b070", { r: 7, go: "corre", fx: { push: 2 } }),
    g("rabo", "Rabada", "volta", 0.9, 1.15, "vento", "#e8a0a0", { r: 2, fx: { push: 2 } }),
    g("ninhada", "Ninhada", "volta", 1.2, 0.6, "uivo", "#e8c8a0", { r: 2, call: ["ratazana-silo", 3], every: [15, 21] }),
    g("vomito", "Centeio azedo", "leque", 1.1, 1.1, "nevoa lascas", "#8a6aa8", { r: 5, pool: ["veneno", 4], fx: { weak: 4 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "A tulha inteira treme.", rage: 10, call: ["ratazana-inchada", 1] }, { at: 0.25, say: "Ela ainda tem fome.", rage: 25 }], o: { tesouro: ["-", "milicia"], garimpo: true, hp: 17 } },
  { id: "rangel", name: "Sargento Rangel", title: "Ainda espera o inimigo", map: "Celeiro Abandonado", lv: 20, a: "forte", mv: [
    g("alabarda", "Alabarda", "linha", 0.7, 1.15, "corte", "#d4dce4", { r: 3, again: 1, every: D1 }),
    g("varre", "Limpa a frente", "meia", 0.95, 1.3, "corte vento", "#d4dce4", { r: 3, fx: { push: 2 } }),
    g("fogo", "Besteiros, fogo!", "faixas", 1.25, 1.05, "cai:flecha", "#e8c890", { wave: [2, 0.9] }),
    g("gira", "Fecha a muralha!", "volta", 1, 0.95, "corte vento", "#d4dce4", { r: 4, wave: [3, 0.42], then: { id: "alabarda", name: "Avança!", s: "corredor", w: 1, p: 1.4, v: "corte terra", c: "#d4dce4", r: 6, go: "corre", every: [0, 0], fx: { push: 2 } }, every: D2 }),
    g("cruzada", "Ninguém passa da porta!", "x", 1.1, 1.2, "corte terra", "#ffe0a0", { r: 6, wave: [4, 0.7], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Em formação! Eles vêm pela porta!", call: ["miliciano-endoidado", 2] }, { at: 0.35, say: "A capitã… mandou segurar…", rage: 25, call: ["besteiro-endoidado", 1] }], o: { tesouro: ["-", "milicia"], garimpo: true, hp: 17.5, xp: 20 } },
  // ================================================================= masmorra: Cripta da Vila Velha
  { id: "elias", name: "Irmão Elias, o Acendedor", title: "Noventa e sete acesas. Faltam cento e quinze.", map: "Cripta da Vila Velha", lv: 20, a: "agil", mv: [
    g("vara", "Vara de acender", "linha", 0.75, 1.15, "corte", "#8ad8ff", { r: 4, again: 1, every: D1 }),
    g("acende", "Uma por uma", "linha", 0.7, 0.85, "corte chama", "#ffd890", { r: 5, again: 4, pool: ["fogo", 1.5] }),
    g("apaga", "Apagador", "leque", 1, 0.9, "nevoa vento", "#5a6a9a", { r: 4, fx: { blind: 3 } }),
    g("cera", "Cera derretida", "volta", 1.05, 1.1, "onda", "#f0e4c0", { r: 3, wave: [3, 0.32], fx: { slow: 2 } }),
    g("noventa", "Noventa e sete", "estrela", 1.15, 1.1, "chama terra", "#ffd890", { r: 6, wave: [3, 0.7], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Esta é a sua. Já está pronta faz tempo.", rage: 10, call: ["irmao-vela", 1] }, { at: 0.28, say: "Não deixa apagar. NÃO DEIXA APAGAR!", rage: 25 }], o: { undead: true, tesouro: ["cripta", "caminhante"] } },
  { id: "mortalha", name: "A Mortalha", title: "Comeu a roupa de trezentos anos de mortos", map: "Cripta da Vila Velha", lv: 21, a: "agil", mv: [
    g("rasante", "Voo rasante", "corredor", 0.95, 1.3, "vento", "#d8ccb0", { r: 8, go: "corre", fx: { push: 2 }, every: D1 }),
    g("po", "Pó das asas", "leque", 1, 0.85, "nevoa", "#c8b898", { r: 5, fx: { blind: 2.5, weak: 3 } }),
    g("enrola", "Enrola", "gaiola", 1.05, 0.7, "fio", "#e8e0cc", { fx: { root: 1.2 }, then: { id: "mergulho", name: "Mergulho", s: "area", w: 0.95, p: 1.45, v: "terra vento", c: "#d8ccb0", r: 9, go: "pula", every: [0, 0] }, every: D2 }),
    g("larvas", "Casulos abertos", "volta", 1.2, 0.6, "nevoa", "#d8ccb0", { r: 2, call: ["traca-mortalha", 3], every: [15, 21] }),
    g("chama", "Atrás da luz", "estrela", 1.15, 1.2, "vento chama", "#8ad8ff", { r: 7, wave: [3, 0.5], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "As mortalhas do varal começam a se mexer.", rage: 15, call: ["traca-mortalha", 2] }, { at: 0.25, say: "Ela engoliu a última vela da sala.", rage: 28 }], o: { tesouro: ["cripta", "caminhante"], hp: 17 } },
  { id: "celestino", name: "Dom Celestino, o Regente", title: "Há sessenta anos na mesma página", map: "Cripta da Vila Velha", lv: 21, a: "mago", mv: [
    g("baixos", "Os baixos", "volta", 1.1, 1.2, "onda terra", "#8a9ad8", { r: 4, wave: [4, 0.3], every: D1 }),
    g("tenores", "Os tenores", "corredor", 1, 1.25, "uivo", "#a8b8f0", { r: 7, fx: { push: 2 } }),
    g("sopranos", "Os sopranos", "chuva", 1.1, 1.05, "raio", "#d8e4ff", { wave: [5, 0.34] }),
    g("pausa", "Pausa", "anel", 1.35, 1.35, "vortice", "#5a5a98", { r: 4, fx: { stun: 0.6 }, every: D2 }),
    g("tutti", "Todos", "tabuleiro", 1.35, 1.25, "uivo onda", "#e0b24a", { r: 6, wave: [2, 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Do começo. E desta vez com fôlego.", rage: 10, call: ["coralista", 2] }, { at: 0.3, say: "Mais alto! Têm que ouvir lá de cima!", rage: 25 }], o: { undead: true, tesouro: ["cripta", "caminhante"] } },
  { id: "honorio", name: "Vigário Honório", title: "Ainda não tocou", map: "Cripta da Vila Velha", lv: 22, a: "forte", mv: [
    g("cajado", "Cajado", "meia", 0.9, 1.3, "corte terra", "#ffc04a", { r: 3, fx: { push: 1 }, every: D1 }),
    g("turibulo", "Turíbulo", "volta", 1.1, 1.15, "nevoa fogo", "#8ad8ff", { r: 4, wave: [3, 0.32], fx: { noheal: 4 } }),
    g("corrente", "Penitência", "linha", 0.9, 0.5, "gancho:incenso", "#ffe0a0", { r: 7, fx: { pull: true, root: 0.5 }, then: { id: "absolvicao", name: "Absolvição", s: "area", w: 1.05, p: 1.55, v: "luz terra", c: "#ffe0a0", r: 9, every: [0, 0] }, every: D2 }),
    g("toques", "Três toques", "volta", 1.25, 1.25, "sino", "#ffd890", { r: 5, wave: [3, 0.62], fx: { stun: 0.5 }, every: D2 }),
    g("faltam", "Os que faltam", "faixas", 1.25, 1.3, "chama", "#ffb02a", { wave: [3, 0.75], every: D2, f: FASE2 }),
    g("sua", "A sua vela", "leque", 0.85, 0.9, "chama vento", "#ffd890", { r: 5, again: 3, fx: dot("fogo", 0.6, 3), every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Você veio de cima. Então tocou? Eu não ouvi.", rage: 8 }, { at: 0.4, say: "Eu teria ouvido. Eu nunca dormi.", rage: 20, call: ["irmao-vela", 2] }, { at: 0.15, say: "Sessenta anos… e ninguém tocou?", rage: 38 }], o: { undead: true, tesouro: ["cripta", "caminhante"], hp: 21, xp: 22 } },
  // ================================================================= masmorra do Morro: Esconderijo dos Bandidos
  { id: "trinco", name: "Trinco, o Porteiro", title: "Ninguém entra. Ninguém sai. Ninguém explica.", map: "Esconderijo dos Bandidos", lv: 23, a: "bruto", mv: [
    g("chave", "Chave mestra", "meia", 1, 1.35, "corte terra", "#c8b890", { r: 2, every: D1 }),
    g("porta", "Porta na cara", "corredor", 0.95, 1.2, "vento terra", "#aab0ba", { r: 6, go: "corre", fx: { push: 2 } }),
    g("portada", "Fecha na cara!", "arco", 0.85, 0.75, "terra vento", "#c8b890", { r: 2, again: 1, fx: { slow: 1.5 }, every: D2, then: { id: "tranca", name: "E tranca", s: "area", w: 0.95, p: 1.45, v: "terra onda", c: "#c8b890", r: 9, go: "pula", every: [0, 0] } }),
    g("giro", "Volta na chave", "volta", 1, 1, "corte vento", "#e0d0a0", { r: 4, wave: [3, 0.42] }),
    g("silencio", "Hora do silêncio", "cruz", 1.15, 1.2, "terra uivo", "#aab0ba", { r: 6, wave: [3, 0.7], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Quarenta uniformes. O seu eu já separei.", rage: 10, call: ["carcereiro-falso", 1] }, { at: 0.28, say: "A porta fica. EU fico. Todo mundo FICA!", rage: 28 }], o: { tesouro: ["cofre", "carcereiro"] } },
  { id: "cunha", name: "Mestre Cunha, o Moedeiro", title: "O dinheiro é falso. O chumbo, não.", map: "Esconderijo dos Bandidos", lv: 24, a: "forte", mv: [
    g("concha", "Concha de chumbo", "leque", 0.95, 1.05, "fogo", "#ff9a3a", { r: 4, pool: ["fogo", 3], every: D1 }),
    g("carimbo", "Carimbo", "area", 0.95, 1.2, "terra lascas", "#e8c060", { r: 7, go: "pula", again: 2, fx: { weak: 3 } }),
    g("troco", "Respingo de chumbo", "chuva", 1, 0.85, "joga:chumbo fogo", "#c8ccd4", { wave: [5, 0.36], fx: { slow: 2 } }),
    g("martelo", "Cara ou coroa", "tabuleiro", 1.15, 1.2, "terra onda", "#ffb05a", { r: 5, wave: [2, 0.9], every: D2 }),
    g("forja", "Fundição", "volta", 1.25, 1.15, "fogo onda", "#ff7a2a", { r: 5, wave: [4, 0.34], pool: ["fogo", 2], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Sabe quanto pesa um homem em moeda? Eu sei.", rage: 12, call: ["moedeiro", 1] }, { at: 0.25, say: "Derrete tudo! Derrete ELE!", rage: 28 }], o: { tesouro: ["cofre", "carcereiro"] } },
  { id: "nalva", name: "Nalva Tiro-Certo", title: "Acerta a moeda no ar, e fica com a moeda", map: "Esconderijo dos Bandidos", lv: 24, a: "agil", mv: [
    g("certeiro", "Tiro certo", "linha", 0.85, 1.35, "tiro", "#ffe0a0", { r: 9, every: D1 }),
    g("dois", "Duas no mesmo buraco", "corredor", 1, 1.05, "tiro vento", "#ffe0a0", { r: 9, again: 1, fx: { push: 1 } }),
    g("recua", "Vai mais pra lá", "area", 0.9, 0.95, "vento", "#d8c8a0", { r: 9, go: "some", then: { id: "costas", name: "Olha pra trás", s: "linha", w: 0.7, p: 1.3, v: "tiro", c: "#ff8a6a", r: 9, every: [0, 0] }, every: D2 }),
    g("rajada", "Três no ar", "leque", 0.85, 1, "voa:virote tiro", "#ffd890", { r: 7, wave: [3, 0.42] }),
    g("salva", "Ninguém respira", "faixas", 1.3, 1.25, "tiro vento", "#ffe0a0", { wave: [3, 0.75], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "Fica parado que dói menos.", rage: 12, call: ["besteiro-tocaia", 1] }, { at: 0.25, say: "Eu não erro. EU NÃO ERRO!", rage: 26 }], o: { hp: 16.5, speed: 3.4, tesouro: ["cofre", "carcereiro"] } },
  { id: "brites", name: "Dona Brites, a Guarda-Livros", title: "Varro assinava onde ela mandava", map: "Esconderijo dos Bandidos", lv: 25, a: "agil", mv: [
    g("estocada", "Estocada", "linha", 0.7, 1.2, "corte", "#f0e0ff", { r: 4, go: "corre", again: 1, every: D1 }),
    g("saldo", "Saldo devedor", "x", 0.9, 0.85, "corte", "#ff9ab0", { r: 4, wave: [3, 0.7], every: D2, then: { id: "cobranca", name: "Cobrança", s: "corredor", w: 0.8, p: 1.5, v: "corte vento", c: "#f0e0ff", r: 7, go: "corre", every: [0, 0] } }),
    g("juros", "Juros", "volta", 1.15, 1.1, "onda", "#e0b24a", { r: 5, wave: [4, 0.36], fx: { weak: 4 } }),
    g("tinta", "Tinta vermelha", "leque", 1, 0.95, "nevoa sangue", "#c83a4a", { r: 5, fx: { blind: 2, dot: ["sangue", 0.8, 5] } }),
    g("rubrica", "Assine aqui", "estrela", 1.15, 1.2, "fio corte", "#e04a5a", { r: 6, wave: [2, 0.65], every: D2, f: FASE2 }),
    g("liquida", "Liquidação", "corredor", 0.75, 0.95, "corte vento", "#ffd0dc", { r: 7, go: "corre", again: 4, every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Você custou caro. Está tudo anotado.", rage: 8 }, { at: 0.42, say: "Varro? Varro ganhava menos que o cozinheiro.", rage: 18, call: ["carcereiro-falso", 1] }, { at: 0.15, say: "Fecha a conta. Fecha a conta AGORA!", rage: 38 }], o: { hp: 20, xp: 24, tesouro: ["cofre", "carcereiro"] } },
  // ================================================================= masmorra de desafio: Fortim Abandonado
  { id: "boldo", name: "Boldo, o do Portão", title: "Segura uma porta que ninguém empurra", map: "Fortim Abandonado", lv: 26, a: "bruto", mv: [
    g("tranca", "A tranca", "meia", 0.95, 1.35, "vento terra", "#e2bf6a", { r: 3, fx: { push: 3 }, every: D1 }),
    g("empurra", "Empurra!", "corredor", 1.05, 1.45, "terra vento", "#dcbd80", { r: 7, go: "corre", fx: { push: 3, stun: 0.5 } }),
    g("rebate", "Rebate", "volta", 1.2, 0.8, "sino", "#ffd84a", { r: 4, wave: [3, 0.3], call: ["vigia-forasteiro", 2], fx: { stun: 0.6 }, every: [17, 23] }),
    g("escora", "Escora!", "cruz", 1.05, 0.95, "terra lascas", "#d8a860", { r: 5, wave: [3, 0.7], then: { id: "tranca", name: "A tranca desce", s: "area", w: 1.05, p: 1.5, v: "terra", c: "#e2bf6a", r: 6, every: [0, 0], fx: { stun: 0.8 } }, every: D2 }),
    g("rui", "O portão cede", "chuva", 1.15, 1.25, "cai:bloco", "#c8b8a0", { wave: [6, 0.36], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "Eles vieram! ELES VIERAM!", rage: 10 }, { at: 0.3, say: "Meu pai segurou. Eu seguro!", rage: 25, call: ["arqueiro-forasteiro", 2] }], o: { tesouro: ["-", "forasteiro"], desafio: true, hp: 17.5, xp: 19, aggro: 5 } },
  { id: "sarnai", name: "Sarnai, a Tecelã", title: "Sabe o nome de todos que nasceram aqui", map: "Fortim Abandonado", lv: 27, a: "agil", mv: [
    g("lancadeira", "Lançadeira", "linha", 0.6, 1, "fio", "#d9822e", { r: 6, again: 2, every: D1, fx: dot("sangue", 0.6, 4) }),
    g("urdume", "Urdume e trama", "faixas", 1.2, 1.05, "fio", "#2fa8a8", { wave: [2, 0.95], fx: { slow: 2 } }),
    g("lacada", "Laçada", "gaiola", 1, 0.6, "fio", "#e2bf6a", { fx: { root: 1.4 }, then: { id: "corta", name: "Corta o fio", s: "x", w: 1.05, p: 1.55, v: "fio vento", c: "#ff9a4a", r: 5, every: [0, 0] }, every: D2 }),
    g("fuso", "O fuso gira", "volta", 1.05, 1.2, "vortice corte", "#e0d3b6", { r: 3, wave: [3, 0.34] }),
    g("fitas", "Doze gerações", "estrela", 1.2, 1.2, "fio vento", "#d9822e", { r: 7, wave: [3, 0.62], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "A sua fita eu ainda não teci. Qual é o seu nome?", rage: 12, call: ["tecela-forasteira", 2] }, { at: 0.28, say: "Todo fio acaba. O meu, não hoje!", rage: 28 }], o: { tesouro: ["-", "forasteiro"], desafio: true, hp: 16.5, xp: 19 } },
  { id: "baio", name: "Baio", title: "O último dos quarenta cavalos", map: "Fortim Abandonado", lv: 27, a: "agil", mv: [
    g("disparada", "Disparada", "corredor", 1, 1.4, "terra vento", "#f0e4c8", { r: 10, go: "corre", again: 1, fx: { push: 2 }, every: D1 }),
    g("coice", "Coice", "arco", 0.8, 1.3, "vento", "#dcbd80", { r: 2, fx: { push: 3, stun: 0.7 }, every: D1 }),
    g("empina", "Empina", "area", 1.05, 1.45, "terra", "#c8b8a0", { r: 5 }),
    g("escuta", "Ele escuta você", "area", 1.35, 1.6, "uivo terra", "#fff4d8", { r: 12, go: "pula", fx: { slow: 2.5 }, every: D2 }),
    g("estouro", "Estouro", "faixas", 1.15, 1.25, "terra vento", "#ffb890", { wave: [3, 0.8], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "Ele nunca correu mais que quarenta passos.", rage: 20 }, { at: 0.25, say: "Hoje ele não vai parar na parede.", rage: 35 }], o: { tesouro: ["-", "forasteiro"], desafio: true, hp: 16, speed: 4, radius: 0.85, xp: 19 } },
  { id: "arslan", name: "Arslan, o Décimo Segundo", title: "Comandante do que sobrou", map: "Fortim Abandonado", lv: 28, a: "forte", mv: [
    g("sabre", "Sabre", "arco", 0.6, 1.1, "corte", "#ffe0b0", { r: 2, again: 2, every: D1 }),
    g("laco", "Laço", "linha", 0.9, 0.6, "fio", "#e2bf6a", { r: 8, fx: { pull: true, root: 0.5 }, then: { id: "degola", name: "Talho de volta", s: "meia", w: 0.95, p: 1.6, v: "corte vento", c: "#ffb070", r: 2, every: [0, 0], fx: dot("sangue", 0.9, 5) } }),
    g("arqueiros", "À muralha!", "chuva", 1.1, 1, "cai:flecha", "#e8c890", { wave: [6, 0.34], call: ["arqueiro-forasteiro", 1], every: D2 }),
    g("cerca", "Ninguém sai", "anel", 1.05, 0.9, "corte vento", "#dcbd80", { r: 6, wave: [3, 0.55], then: { id: "carga", name: "Carga da estepe", s: "corredor", w: 1, p: 1.6, v: "terra corte", c: "#dcbd80", r: 9, go: "corre", every: [0, 0], fx: { push: 2 } }, every: D2 }),
    g("roda", "Roda da estepe", "volta", 1.1, 1.3, "corte vento", "#ffe0b0", { r: 4, wave: [4, 0.3], f: FASE2 }),
    g("palmos", "Dois palmos de terra", "meia", 1.1, 1.3, "terra corte", "#d0a060", { r: 5, wave: [4, 0.72], every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Você veio de fora. Então é verdade que existe um fora.", rage: 10 }, { at: 0.4, say: "Eu sei onde fica a saída. Todos nós soubemos!", rage: 22, call: ["vigia-forasteiro", 2] }, { at: 0.15, say: "Se você abrir, eles vão embora…", rage: 40 }], o: { tesouro: ["-", "forasteiro"], desafio: true, hp: 19, atk: 1.5, xp: 24 } },
  // ================================================================= masmorra de desafio: Moinho Submerso
  { id: "balbina", name: "Balbina, a Peneireira", title: "Peneira o que a mó deixou passar", map: "Moinho Submerso", lv: 35, a: "agil", mv: [
    g("sacode", "Sacode a peneira", "leque", 0.8, 1.2, "farinha", "#f4efe2", { r: 4, fx: { blind: 2 }, every: D1 }),
    g("rodopio", "Peneira rodada", "linha", 0.7, 1.05, "farinha corte", "#e8dcc0", { r: 7, again: 2, fx: { push: 1 } }),
    g("nuvem", "Nuvem de farinha", "area", 1.05, 0.6, "farinha nevoa", "#fbf8ee", { r: 6, fx: { slow: 2.5 }, then: { id: "faisca", name: "Uma faísca basta", s: "volta", w: 1.35, p: 1.9, v: "fogo terra", c: "#ffb04a", r: 5, every: [0, 0], pool: ["fogo", 3], fx: { stun: 0.6 } }, every: D2 }),
    g("pa", "Pá de grão", "arco", 0.7, 1.05, "terra farinha", "#e8dcc0", { r: 3, again: 2, fx: { push: 1 }, every: D2 }),
    g("ensaca", "Ensaca!", "chuva", 1.1, 1.15, "joga:saco farinha", "#e8e2d2", { wave: [5, 0.42], call: ["ensacadora", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Está com caroço. Outra vez, tudo do começo!", rage: 12 }, { at: 0.28, say: "Você não passa nem na malha grossa!", rage: 28, call: ["enfarinhado", 2] }], o: { tesouro: ["-", "cacada"], desafio: true, hp: 14, xp: 19 } },
  { id: "casal", name: "O Casal", title: "Duas mós que não param de se procurar", map: "Moinho Submerso", lv: 36, a: "bruto", mv: [
    g("rola", "Desce a rampa", "corredor", 1, 1.5, "terra farinha", "#d2cdc2", { r: 9, go: "corre", again: 1, fx: { push: 3 }, every: D2 }),
    g("mordida", "As duas se encontram", "volta", 0.95, 1.45, "terra", "#c8c0b0", { r: 2, fx: { stun: 0.7 }, every: D1 }),
    g("puxa", "Pra esquerda, ela puxa", "anel", 1.15, 0.6, "vortice farinha", "#e8e2d2", { r: 6, fx: { pull: true, slow: 1.5 }, then: { id: "moi", name: "Mói", s: "volta", w: 0.95, p: 1.75, v: "terra", c: "#d2cdc2", r: 3, every: [0, 0], fx: dot("sangue", 0.9, 5) }, every: D2 }),
    g("dentes", "Dente por dente", "cruz", 1.1, 1.2, "terra lascas", "#c8a06a", { r: 7, wave: [3, 0.62] }),
    g("moega", "A moega vira", "corredor", 0.95, 1.2, "rola:mo terra", "#d2cdc2", { r: 9, again: 4, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "A pedra de cima chama. A de baixo responde.", rage: 12, call: ["rebolo", 1] }, { at: 0.3, say: "Não há mais nada entre as duas. Só você.", rage: 28 }], o: { tesouro: ["-", "cacada"], desafio: true, hp: 12.5, def: 1.3, xp: 19, radius: 0.95, speed: 2.7 } },
  { id: "cevado", name: "O Cevado", title: "O bagre que comeu sessenta anos de farelo", map: "Moinho Submerso", lv: 36, a: "bruto", mv: [
    g("chupa", "Chupada", "corredor", 0.95, 1.3, "onda", "#7ac0b8", { r: 6, fx: { pull: true, root: 0.6 }, every: D1 }),
    g("barriga", "Barrigada", "area", 1.1, 1.55, "onda terra", "#a8d8d0", { r: 7, go: "pula", again: 1, fx: { stun: 0.6 } }),
    g("bigodes", "Seis bigodes", "estrela", 1.05, 1.25, "raio", "#9ae8ff", { r: 7, wave: [2, 0.75], fx: { stun: 0.4, slow: 2 } }),
    g("arroto", "Arroto de farelo", "leque", 1.1, 1.1, "nevoa farinha", "#b8a878", { r: 5, pool: ["gelo", 5], fx: { weak: 5 }, every: D2 }),
    g("remexe", "Remexe o fundo", "faixas", 1.25, 1.2, "onda", "#6a9a8a", { wave: [3, 0.85], call: ["bagre-andejo", 2], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "O tanque transborda.", rage: 15 }, { at: 0.25, say: "Ele nunca passou fome. Hoje descobriu o que é.", rage: 32 }], o: { tesouro: ["-", "cacada"], desafio: true, hp: 12, def: 1.3, xp: 19, radius: 1, speed: 2.6 } },
  { id: "damasia", name: "Damásia, a Moleira", title: "Segura a água há sessenta anos", map: "Moinho Submerso", lv: 37, a: "forte", mv: [
    g("manivela", "Manivelada", "meia", 0.7, 1.15, "corte vento", "#d8e4e8", { r: 2, again: 2, every: D1 }),
    g("fecha", "Fecha a comporta", "gaiola", 1.05, 0.8, "onda", "#8a7458", { fx: { root: 0.8 }, then: { id: "desce", name: "E a água desce", s: "area", w: 1.05, p: 1.75, v: "onda", c: "#8ad0c8", r: 6, every: [0, 0], fx: { slow: 2 } }, every: D2 }),
    g("contra", "Contracorrente", "faixas", 1.2, 1.1, "onda", "#7ac8c0", { wave: [2, 0.95], fx: { push: 2 } }),
    g("lampiao", "Quem está aí?", "corredor", 0.95, 1.3, "chama fogo", "#ffd890", { r: 8, fx: { blind: 2.5 }, pool: ["fogo", 3] }),
    g("coroa", "A roda não para", "volta", 1.1, 1.3, "corte onda", "#d0b080", { r: 5, wave: [4, 0.34], every: D2, f: FASE2 }),
    g("ar", "Prendam o ar!", "anel", 1.5, 1.7, "onda vortice", "#9ae0d8", { r: 8, wave: [2, 1.1], fx: { noheal: 5 }, every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Foi você que abriu? FOI VOCÊ QUE ABRIU?", rage: 10 }, { at: 0.42, say: "Se a água baixa, a roda para. Se a roda para, acaba o ar!", rage: 22, call: ["enfarinhado", 2] }, { at: 0.16, say: "Nove pratos. Eu conto os nove toda noite.", rage: 40 }], o: { tesouro: ["-", "cacada"], desafio: true, hp: 15.5, atk: 1.45, xp: 24, aggro: 5 } },
  // ================================================================= masmorra de garimpo: Serraria Velha
  { id: "tiburcio", name: "Tibúrcio, do Cabo de Cá", title: "Serra com quem já não está do outro lado", map: "Serraria Velha", lv: 31, a: "forte", mv: [
    g("vaivem", "Vai e vem", "corredor", 0.75, 1.05, "corte serragem", "#e8c890", { r: 4, again: 2, fx: dot("sangue", 0.8, 5), every: D1 }),
    g("tora", "Olha a tora!", "corredor", 1, 1.25, "rola:tronco terra", "#d8b080", { r: 9, again: 2, fx: { push: 2 } }),
    g("po", "Serragem na cara", "leque", 0.85, 0.9, "serragem", "#f0d8a0", { r: 4, fx: { blind: 2.5 } }),
    g("cunha", "Cunha e marreta", "cruz", 1.05, 1.25, "terra serragem", "#d8b080", { r: 6, wave: [2, 0.7], fx: { stun: 0.6 } }),
    g("puxa", "Puxa daí!", "anel", 1.2, 0.7, "vento serragem", "#e8c890", { r: 6, fx: { pull: true }, then: { id: "racha", name: "Racha no meio", s: "volta", w: 0.95, p: 1.8, v: "corte serragem", c: "#fff0c8", r: 3, every: [0, 0], fx: dot("sangue", 1, 5) }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Puxa daí, compadre! Puxa!", rage: 12, call: ["serrador", 1] }, { at: 0.28, say: "Ele não larga o cabo. Eu também não.", rage: 28 }], o: { tesouro: ["-", "vigia"], garimpo: true, hp: 17, aggro: 5 } },
  { id: "barroso", name: "Barroso", title: "O oitavo boi, que ninguém desatrelou", map: "Serraria Velha", lv: 31, a: "bruto", mv: [
    g("chifrada", "Chifrada", "arco", 0.85, 1.35, "vento terra", "#d8b890", { r: 2, fx: { push: 3 }, every: D1 }),
    g("volta", "Mais uma volta", "linha", 1.05, 1.5, "terra", "#c8a078", { r: 9, go: "corre", again: 2, fx: { stun: 0.6 } }),
    g("roda", "A roda passa", "faixas", 1.25, 1.25, "terra", "#b8946a", { wave: [3, 0.85] }),
    g("lampiao", "Lampião no chifre", "leque", 1, 1, "chama fogo", "#ffb84a", { r: 5, pool: ["fogo", 5], every: D2 }),
    g("canga", "Oito num só", "volta", 1.2, 1.35, "terra uivo", "#e8c8a0", { r: 5, wave: [4, 0.34], fx: { stun: 0.5 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.55, say: "Ele ouviu o chicote que ninguém estalou.", rage: 15 }, { at: 0.25, say: "A canga racha. Ele não sabe andar solto.", rage: 32 }], o: { tesouro: ["-", "vigia"], garimpo: true, hp: 17, radius: 1, aggro: 5 } },
  { id: "dorvalina", name: "Dorvalina, a Vigia de Dentro", title: "Ouviu a corneta e não respondeu", map: "Serraria Velha", lv: 32, a: "agil", mv: [
    g("ronda", "Ronda", "meia", 0.65, 1.1, "corte", "#c8e0ff", { r: 2, again: 2, every: D1 }),
    g("facho", "Quem vem lá?", "leque", 0.85, 0.95, "luz", "#ffe8a0", { r: 5, fx: { blind: 2.5 } }),
    g("toque", "Dois longos", "corredor", 0.95, 1.15, "uivo vento", "#a8d0ff", { r: 8, again: 1, then: { id: "curto", name: "E um curto", s: "area", w: 0.6, p: 1.45, v: "uivo", c: "#d8ecff", r: 7, every: [0, 0], fx: { stun: 0.7 } }, every: D2 }),
    g("varre", "Ninguém sai", "volta", 0.95, 1, "corte vento", "#c8e0ff", { r: 4, wave: [3, 0.4], fx: { slow: 1.5 } }),
    g("apito", "A turma da noite", "estrela", 1.15, 1.2, "luz", "#ffd890", { r: 6, wave: [2, 0.7], call: ["vigia-dentro", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Era o Simão chamando. Eu mandei calar a boca. Mandei todo mundo calar.", rage: 14, call: ["vigia-dentro", 2] }, { at: 0.28, say: "Se eu respondesse, ele entrava. Entende? Ele entrava!", rage: 30 }], o: { tesouro: ["-", "vigia"], garimpo: true, hp: 17.5, aggro: 5 } },
  { id: "olegario", name: "Mestre Olegário", title: "Falta a tampa do último", map: "Serraria Velha", lv: 32, a: "forte", mv: [
    g("enxo", "Enxó", "arco", 0.6, 1.05, "corte serragem", "#ffe0b0", { r: 2, again: 2, fx: dot("sangue", 0.6, 4), every: D1 }),
    g("medida", "Tira a medida", "linha", 0.8, 0.7, "corte", "#f0e0b0", { r: 6, fx: { root: 0.9 }, then: { id: "tampa", name: "E fecha", s: "area", w: 1, p: 1.7, v: "terra serragem", c: "#d8b080", r: 8, go: "pula", every: [0, 0], fx: { stun: 0.6 } }, every: D2 }),
    g("pregos", "Prego por prego", "leque", 0.8, 0.9, "voa:prego", "#c8d0dc", { r: 6, wave: [3, 0.42], fx: { slow: 2 } }),
    g("encomenda", "A encomenda", "meia", 0.95, 1.2, "terra serragem", "#c8a070", { r: 4, wave: [2, 0.7] }),
    g("mae", "A Mãe pega de volta", "estrela", 1.15, 1.2, "sobe:raiz", "#c8a060", { r: 7, wave: [2, 0.8], fx: { root: 1.4 }, call: ["caixao-raiz", 1], every: D2, f: FASE2 }),
    g("serra", "A serra não para", "faixas", 1.2, 1.35, "corte serragem", "#fff0c8", { wave: [4, 0.75], fx: dot("sangue", 1, 5), every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Fique parado. Preciso da sua medida.", rage: 10 }, { at: 0.42, say: "Um dedo. Sempre falta um dedo!", rage: 22, call: ["serrador", 2] }, { at: 0.16, say: "Se fechar, acaba. Se acabar, eles… não feche. NÃO FECHE!", rage: 40 }], o: { tesouro: ["-", "vigia"], garimpo: true, hp: 19, xp: 21, aggro: 5 } },
  // ================================================================= masmorra de especialidade: Casulos do Breu
  { id: "gaspar", name: "Gaspar, o Cordoeiro", title: "Anda de costas há sessenta anos", map: "Casulos do Breu", lv: 33, a: "forte", mv: [
    g("estala", "Ponta de corda", "leque", 0.65, 1.05, "corte vento", "#f0e2bc", { r: 3, again: 2, every: D1 }),
    g("estica", "Corda esticada", "faixas", 1.2, 1.15, "fio terra", "#f4eed8", { wave: [2, 0.95], fx: { slow: 2 } }),
    g("passo", "Dez passos pra trás", "corredor", 0.95, 0.7, "fio vento", "#f4eed8", { r: 8, fx: { pull: true, root: 0.6 }, then: { id: "tranco", name: "E o tranco", s: "volta", w: 0.95, p: 1.7, v: "terra corte", c: "#ffe0b0", r: 2, every: [0, 0], fx: { push: 3 } }, every: D2 }),
    g("torce", "Roda de torcer", "volta", 1.1, 1.2, "vortice corte", "#e8d8b0", { r: 5, wave: [4, 0.34] }),
    g("no", "Nó de dezoito pernas", "estrela", 1.2, 1.25, "fio terra", "#ffe8b8", { r: 7, wave: [2, 0.8], fx: { root: 1.2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "…trinta e oito, trinta e nove… Não me faça perder a conta.", rage: 12 }, { at: 0.28, say: "Corda que para no meio não presta. Sai da minha carreira!", rage: 28, call: ["carretel-solto", 1] }], o: { tesouro: ["cordoaria", "cacada"], aggro: 5 } },
  { id: "quirino", name: "Quirino, o Armador", title: "Armou pra segurar aranha. Pegou gente", map: "Casulos do Breu", lv: 34, a: "agil", mv: [
    g("dentada", "Dentada de ferro", "meia", 0.7, 1.15, "corte sangue", "#ffcaa8", { r: 2, fx: dot("sangue", 0.8, 5), every: D1 }),
    g("semeia", "Olha onde pisa", "tabuleiro", 1.25, 1.15, "sobe:armadilha", "#c8b090", { r: 6, wave: [2, 0.98], fx: { root: 0.9 }, every: D2 }),
    g("rede", "Rede!", "area", 0.95, 0.5, "joga:rede", "#d8c8a0", { r: 7, fx: { root: 1.3 }, then: { id: "puas", name: "E o fosso", s: "volta", w: 1.05, p: 1.75, v: "sobe:puas terra", c: "#e0b880", r: 3, every: [0, 0], fx: dot("sangue", 1, 5) }, every: D2 }),
    g("pio", "Pio de chamar", "cruz", 1, 1.05, "uivo folhas", "#e8dca8", { r: 6, call: ["perdigueiro", 2], every: [14, 20] }),
    g("todas", "Todas de uma vez", "chuva", 1.1, 1.2, "joga:armadilha terra", "#ffb890", { wave: [8, 0.26], fx: { slow: 2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Quieto. Quieto… Ela sente o chão mexer.", rage: 12 }, { at: 0.28, say: "Eram vinte e duas. Vinte e duas! Quem desarmou a do soldado?", rage: 30, call: ["armadeiro", 1] }], o: { tesouro: ["cordoaria", "cacada"], hp: 17.5, aggro: 5 } },
  { id: "rendeira", name: "A Rendeira", title: "Cega, e ainda vem comer na mão", map: "Casulos do Breu", lv: 34, a: "bruto", mv: [
    g("apalpa", "Apalpa", "leque", 0.8, 1.2, "terra", "#f0e6d0", { r: 3, again: 1, every: D1 }),
    g("bilros", "Perna por perna", "area", 0.75, 0.9, "terra fio", "#e8dcc0", { r: 5, again: 4, fx: { stun: 0.3 } }),
    g("ponto", "Ponto miúdo", "anel", 1.15, 1.1, "renda", "#f4ecd8", { r: 7, wave: [2, 0.9], fx: { slow: 2.5 } }),
    g("embala", "Embala", "gaiola", 1.05, 0.7, "fio", "#f4ecd8", { fx: { root: 1.1 }, then: { id: "cantiga", name: "Dorme, dorme", s: "area", w: 1.05, p: 1.7, v: "nevoa fio", c: "#d8e0ff", r: 9, every: [0, 0], fx: { stun: 0.7, weak: 4 } }, every: D2 }),
    g("guizo", "Segue o guizo", "linha", 1, 1.45, "terra sino", "#ffe0a0", { r: 9, go: "corre", again: 1, fx: { push: 2 }, every: D2 }),
    g("enxoval", "O enxoval", "faixas", 1.2, 1.2, "renda nevoa", "#f0e6d0", { wave: [3, 0.82], fx: { slow: 2 }, call: ["cordoeira", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Ela procura a mão que dava de comer.", rage: 12, call: ["aranhico", 3] }, { at: 0.27, say: "Os guizos param. Ela está ouvindo você respirar.", rage: 30 }], o: { tesouro: ["cordoaria", "cacada"], hp: 17.5, radius: 1, speed: 2.7, aggro: 5 } },
  { id: "leocadia", name: "Mestra Leocádia, a Caçadora-Mor", title: "Apagou quarenta lampiões", map: "Casulos do Breu", lv: 35, a: "agil", mv: [
    g("flecha", "Flecha de fio", "linha", 0.65, 1.1, "tiro fio", "#f4eed8", { r: 9, again: 2, fx: { slow: 1.5 }, every: D1 }),
    g("tres", "Três de uma vez", "leque", 0.85, 1.25, "voa:flecha", "#ffe0b0", { r: 6, fx: { push: 1 } }),
    g("apaga", "Apague isso", "anel", 1.1, 0.6, "vento nevoa", "#8a90b8", { r: 7, fx: { blind: 3.5 }, then: { id: "escuro", name: "No escuro", s: "corredor", w: 0.95, p: 1.8, v: "tiro vento", c: "#c8d0ff", r: 9, every: [0, 0], fx: dot("sangue", 0.9, 5) }, every: D2 }),
    g("dorme", "Durma. Eu velo", "gaiola", 1.05, 0.9, "fio", "#f4ecd8", { fx: { root: 1, weak: 5 } }),
    g("vez", "Acorda, é a sua vez", "estrela", 1.2, 1.15, "fio vento", "#e8e0ff", { r: 6, wave: [2, 0.8], call: ["mal-acordado", 1], every: D2, f: FASE2 }),
    g("quarenta", "Os quarenta", "chuva", 1.05, 1.1, "cai:flecha", "#ffd890", { wave: [8, 0.28], every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Apague isso. Elas vêm pela luz.", rage: 10 }, { at: 0.42, say: "Nenhum foi comido. Nenhum! Eu salvei os quarenta!", rage: 22, call: ["cacador-dormindo", 2] }, { at: 0.16, say: "Sessenta anos, e ninguém veio perguntar. Pergunte!", rage: 40 }], o: { tesouro: ["cordoaria", "cacada"], hp: 19, atk: 1.42, xp: 21, aggro: 5 } },
  // ================================================================= Castelo dos Desertores
  { id: "fabricio", name: "Fabrício, o Despenseiro", title: "Guardou pra quando acabar", map: "Castelo dos Desertores", lv: 38, a: "forte", mv: [
    // tudo sai da mão dele: o travessão da balança na direita, o facão na esquerda, a barriga na frente
    g("romana", "Contrapeso", "arco", 0.72, 1.1, "corte terra", "#f0d088", { r: 3, again: 2, every: D1 }),
    g("gancho", "Volta aqui!", "linha", 0.85, 0.5, "gancho", "#d8dce4", { r: 8, fx: { pull: true, slow: 1 }, then: { id: "facao", name: "Meia fatia", s: "leque", w: 0.55, p: 1.5, v: "corte sangue", c: "#fff0c8", r: 3, every: [0, 0], fx: dot("sangue", 0.7, 5) } }),
    g("barriga", "Fora da minha despensa!", "corredor", 0.9, 1.4, "vento terra", "#f0c860", { r: 8, go: "corre", fx: { push: 3 }, every: D2 }),
    g("giro", "Pesa tudo de novo", "volta", 0.95, 1.2, "peso", "#e8d8a8", { r: 5, wave: [5, 0.42], fx: { push: 1 }, every: D2 }),
    g("brasa", "Quem mexeu no meu fogão?", "leque", 0.85, 1.05, "brasas fogo", "#ff9a3a", { r: 4, pool: ["fogo", 3] }),
    g("fatias", "Fatia por fatia", "arco", 0.6, 0.85, "corte sangue", "#fff0c8", { r: 2, again: 5, every: D2, f: FASE2, fx: dot("sangue", 0.4, 4) }),
  ], ph: [{ at: 0.6, say: "Isso é de março! Larga! Isso é de março!", rage: 12, call: ["racionado", 2] }, { at: 0.28, say: "Se eu abrir um, eles vão querer saber por que não abri antes.", rage: 28 }], o: { tesouro: ["castelo", "desertor"], aggro: 5, radius: 0.6 } },
  { id: "quadrado", name: "O Quadrado", title: "Seis homens e uma ordem de um ano atrás", map: "Castelo dos Desertores", lv: 39, a: "bruto", mv: [
    g("fecha", "Fechar!", "volta", 0.95, 1.35, "sobe:paves terra", "#a8c0f0", { r: 2, fx: { push: 2 }, every: D1 }),
    g("avanca", "Um passo à frente!", "corredor", 1, 1.5, "terra vento", "#c8d8f8", { r: 8, go: "corre", again: 1, fx: { push: 3 }, every: D2 }),
    g("piques", "Piques!", "estrela", 1.15, 1.2, "sobe:pique", "#e0e8f8", { r: 6, wave: [2, 0.8] }),
    g("meia-volta", "Meia-volta, volver!", "meia", 0.8, 1.15, "corte vento", "#d0dcf4", { r: 3, again: 2 }),
    g("porcima", "Por cima dos escudos!", "chuva", 1.1, 1.1, "cai:flecha", "#e8d0a0", { wave: [7, 0.3], fx: dot("sangue", 0.5, 4) }),
    g("telhado", "Telhado!", "cruz", 1.15, 1.3, "terra vento", "#a8c0f0", { r: 7, wave: [3, 0.66], fx: { stun: 0.4 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Seis vozes, uma só: “Aguardando ordens!”", rage: 10 }, { at: 0.28, say: "Quem falou em descansar? Ninguém falou em descansar!", rage: 28 }], t: { guard: [7, 3, 45] }, o: { tesouro: ["castelo", "desertor"], hp: 17, def: 1.45, radius: 1.05, speed: 2.4 } },
  { id: "anselma", name: "Anselma, a Tamboreira", title: "Não perdeu uma batida em trezentos e quarenta dias", map: "Castelo dos Desertores", lv: 39, a: "agil", mv: [
    g("rufo", "Rufo", "leque", 0.55, 0.95, "vento", "#ffc890", { r: 3, again: 3, every: D1 }),
    g("batida", "Batida da guarda", "anel", 1.05, 1.1, "uivo terra", "#ffd8a0", { r: 7, wave: [3, 0.62], fx: { push: 1 } }),
    g("marcha", "Marcha!", "faixas", 1.1, 1.15, "terra", "#f0b880", { wave: [4, 0.6] }),
    g("turno", "Troca de turno", "tabuleiro", 1.2, 1.2, "uivo terra", "#ffd090", { r: 6, wave: [3, 0.86], every: D2 }),
    g("alvorada", "Alvorada", "area", 1.15, 1.25, "uivo luz", "#fff0c0", { r: 9, go: "pula", fx: { stun: 0.6 }, then: { id: "recolher", name: "Recolher", s: "estrela", w: 0.95, p: 1.4, v: "vento uivo", c: "#a8b8e8", r: 6, every: [0, 0], fx: { weak: 4 } }, every: D2 }),
    g("sempausa", "Sem pausa", "volta", 0.95, 0.95, "vento terra", "#ffb878", { r: 6, wave: [6, 0.32], call: ["sentinela-cerco", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "De pé! Quem deixou dormir?", rage: 14, call: ["racionado", 3] }, { at: 0.27, say: "Se eu parar, eles escutam. E lá fora não tem barulho nenhum.", rage: 32 }], o: { tesouro: ["castelo", "desertor"], aggro: 5 } },
  { id: "tomas", name: "Tomás de Altamonte", title: "O primeiro que voltou pra casa", map: "Castelo dos Desertores", lv: 40, a: "agil", mv: [
    g("estocada", "A estocada do pai", "linha", 0.6, 1.15, "corte", "#c8d8ff", { r: 4, again: 2, every: D1 }),
    g("conhecemos", "Não conhecemos", "leque", 0.95, 1.15, "uivo vento", "#a8b8e8", { r: 6, fx: { weak: 5, push: 2 } }),
    g("riscado", "Brasão riscado", "corredor", 0.9, 1.3, "voa:brasao", "#ff8a78", { r: 8, again: 1, fx: { stun: 0.4 } }),
    g("danca", "Contradança a dois", "x", 1, 1.2, "corte vento", "#d8e0ff", { r: 4, wave: [4, 0.5], every: D2 }),
    g("travessia", "Atravessa a ponte", "corredor", 0.8, 1.2, "corte vento", "#a8c0f8", { r: 8, go: "corre", again: 2, fx: dot("sangue", 0.5, 4), every: D2 }),
    g("ponte", "Ninguém passa", "meia", 0.95, 1.5, "corte terra", "#ffcf98", { r: 4, wave: [3, 0.72], fx: { stun: 0.5 }, every: D2, f: FASE2 }),
    g("solta", "Soltem a corrente!", "estrela", 1.2, 1.35, "sobe:elos", "#c8ccd8", { r: 7, wave: [3, 0.72], fx: { root: 0.8 }, every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Foi a Coroa que mandou? Então é verdade. Eles ainda estão lá.", rage: 10 }, { at: 0.42, say: "O Rodrigo não largou a espada. Fui eu. Fui eu que larguei!", rage: 22, call: ["sentinela-cerco", 2] }, { at: 0.16, say: "Toda manhã ele bate. E toda manhã eu digo que não conheço.", rage: 40 }], o: { tesouro: ["castelo", "desertor"], hp: 19, atk: 1.42, xp: 22, aggro: 5 } },
  // ================================================================= Poços de Ferrovale (só criatura)
  { id: "dois-turnos", name: "Dois-Turnos", title: "Uma cabeça trabalha de dia, a outra de noite", map: "Poços de Ferrovale", lv: 45, a: "bruto", mv: [
    // a viga é da cabeça da direita, o martelo de pilão é da esquerda; quando discutem, sobra pra todo mundo
    g("viga", "Viga", "meia", 0.85, 1.25, "corte terra", "#e8c890", { r: 4, again: 1, fx: { push: 1 }, every: D1 }),
    g("pilao", "Quem bateu fui eu!", "alvo", 0.7, 1.15, "terra", "#c8b8a0", { r: 5, again: 3, fx: { stun: 0.3 } }),
    g("vizinho", "Vizinho de baixo", "anel", 1.1, 1.2, "terra", "#e8b070", { r: 7, wave: [3, 0.62], fx: { slow: 1.5 }, every: D2 }),
    g("mudanca", "Leva isso daqui!", "corredor", 1, 1.4, "rola:barril terra", "#d8a860", { r: 9, again: 1, fx: { push: 2 } }),
    g("discussao", "A culpa é sua! É sua!", "x", 0.95, 1.2, "uivo vento", "#ffd8a0", { r: 6, wave: [4, 0.5], fx: { weak: 4 }, every: D2 }),
    g("hora-extra", "Hora extra", "volta", 1.1, 1.35, "corte terra", "#ffb060", { r: 4, wave: [5, 0.42], fx: { push: 2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Acorda! Tem gente! …Me deixa, é o seu turno!", rage: 10, call: ["foguista", 2] }, { at: 0.28, say: "As duas cabeças abrem os olhos ao mesmo tempo. Nunca tinha acontecido.", rage: 30 }], o: { tesouro: ["ferrovale", "-"], hp: 18, aggro: 5, radius: 0.95 } },
  { id: "fornalho", name: "Fornalho", title: "Veio pelo calor e ficou com a fornalha", map: "Poços de Ferrovale", lv: 46, a: "forte", mv: [
    g("unhada", "Unha em brasa", "arco", 0.6, 1.0, "garras fogo", "#ffb04a", { r: 3, again: 2, every: D1 }),
    g("boca", "Boca de forno", "leque", 1, 1.25, "brasas fogo", "#ff7a2a", { r: 7, pool: ["fogo", 3], fx: dot("fogo", 0.6, 4) }),
    g("vem", "Está com frio?", "linha", 0.85, 0.5, "gancho:elo", "#ff9a5a", { r: 8, fx: { pull: true, slow: 1.2 }, then: { id: "abraco", name: "Chega mais", s: "area", w: 0.6, p: 1.5, v: "fogo terra", c: "#ffcf60", r: 9, every: [0, 0], fx: dot("fogo", 0.8, 4) } }),
    g("salto", "Lenha!", "area", 1, 1.45, "terra fogo", "#ff8a3a", { r: 9, go: "pula", again: 1, every: D2 }),
    g("linguas", "Línguas", "faixas", 1.1, 1.15, "sobe:labareda", "#ffa040", { wave: [4, 0.58] }),
    g("escancara", "Porta escancarada", "estrela", 1.15, 1.25, "sobe:labareda fogo", "#ffd060", { r: 8, wave: [3, 0.72], call: ["diabrete", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Três anos sem carvão. Vocês acham que é de graça?", rage: 12, call: ["diabrete", 3] }, { at: 0.27, say: "Se ela apagar, eu apago. Não deixo ninguém fechar esse cano!", rage: 30 }], o: { tesouro: ["ferrovale", "-"], hp: 19.5, aggro: 5, radius: 0.8 } },
  { id: "mil-rebites", name: "Mil-Rebites", title: "Comeu o melhor veio da serra e continua com fome", map: "Poços de Ferrovale", lv: 47, a: "agil", mv: [
    g("bote", "Bote", "corredor", 0.7, 1.25, "terra corte", "#e8c0a0", { r: 8, go: "corre", again: 1, every: D1 }),
    g("pinca", "Tesoura", "arco", 0.6, 1.15, "corte", "#ffe0c8", { r: 3, again: 2, fx: { expose: 4 } }),
    g("mergulha", "Por baixo", "area", 0.95, 1.4, "terra", "#c89878", { r: 9, go: "cava", again: 2, every: D2 }),
    g("rebites", "Cospe rebite", "leque", 0.75, 1.05, "voa:rebite", "#ffc890", { r: 8, again: 2, fx: dot("sangue", 0.5, 4) }),
    g("cem-pernas", "Cem pernas", "tabuleiro", 1.1, 1.1, "sobe:puas terra", "#d8a888", { r: 7, wave: [3, 0.7] }),
    g("veio", "Cospe o veio inteiro", "chuva", 1.05, 1.15, "joga:lingoteira terra", "#c8b0a8", { wave: [7, 0.32], call: ["lacraia-ferro", 2], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "Um arrepio desce pelo corpo dela, de placa em placa.", rage: 14, call: ["lacraia-ferro", 2] }, { at: 0.28, say: "A casca racha. A de baixo é maior.", rage: 34 }], o: { tesouro: ["ferrovale", "-"], hp: 18, def: 1.4, aggro: 5, radius: 0.9 } },
  { id: "dona-cinza", name: "Dona Cinza", title: "Chegou antes do ferro", map: "Poços de Ferrovale", lv: 48, a: "forte", mv: [
    g("mordida", "Mordida", "arco", 0.65, 1.2, "garras", "#ffe0c0", { r: 4, again: 1, every: D1 }),
    g("sopro", "Sopro de cinza", "leque", 1.1, 1.45, "brasas fogo", "#ff8a3a", { r: 9, pool: ["fogo", 4], fx: dot("fogo", 0.6, 4) }),
    g("cauda", "Rabo", "volta", 0.9, 1.25, "terra vento", "#d8ccd0", { r: 5, fx: { push: 3 } }),
    g("queixo", "Escuta aqui", "corredor", 0.95, 1.5, "terra", "#ffc080", { r: 7, fx: { stun: 0.6 } }),
    g("voo", "Abre as asas", "area", 1.25, 1.6, "terra vento fogo", "#ffb060", { r: 11, go: "pula", then: { id: "vendaval", name: "Vento de asa", s: "anel", w: 0.95, p: 1.1, v: "vento brasas", c: "#ffd8a0", r: 8, wave: [3, 0.5], every: [0, 0], fx: { push: 2 } }, every: D2 }),
    g("chove", "Chove cinza acesa", "chuva", 1.05, 1.1, "joga:brasa fogo", "#ff9a4a", { wave: [9, 0.28], every: D2, f: FASE2 }),
    g("ponta", "De parede a parede", "faixas", 1.15, 1.35, "chama fogo", "#ffc060", { wave: [5, 0.62], fx: dot("fogo", 0.6, 4), every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "Eram doze. Eu sei contar.", rage: 10 }, { at: 0.42, say: "O seu pé tem areia da calha. Era você que descia com o cesto?", rage: 22, call: ["draco-cinza", 1] }, { at: 0.16, say: "Só me diz uma coisa. Quantos dentes ele já tem?", rage: 38 }], o: { tesouro: ["ferrovale", "-"], hp: 20, atk: 1.48, xp: 24, aggro: 5, radius: 1.25, speed: 2.7 } },
  // ================================================================= Forte dos Saqueadores (só criatura: portão, jarra, farda e sede)
  { id: "rastrilho", name: "O Rastrilho", title: "Já deixou passar a única pessoa que queria", map: "Forte dos Saqueadores", lv: 47, a: "bruto", mv: [
    // ele é um portão: morde de cima pra baixo, empurra pra fora, e joga as correntes da ponte que não tem mais
    g("dentes", "Dente de ferro", "meia", 0.8, 1.25, "corte terra", "#dfe4f0", { r: 4, again: 1, fx: dot("sangue", 0.5, 4), every: D1 }),
    g("corrente", "Bola da ponte", "alvo", 0.75, 1.2, "terra", "#c8d0e0", { r: 6, again: 2, fx: { stun: 0.3 } }),
    g("gancho", "Volta aqui", "linha", 0.85, 0.6, "gancho:elo", "#c8d0e0", { r: 8, fx: { pull: true, slow: 1.2 }, then: { id: "desce", name: "Portão abaixo", s: "area", w: 0.62, p: 1.55, v: "terra", c: "#ffe0b0", r: 9, every: [0, 0], fx: { stun: 0.4 } } }),
    g("fecha", "Fechado!", "corredor", 0.95, 1.35, "terra vento", "#e8d0b0", { r: 8, go: "corre", again: 1, fx: { push: 3 } }),
    g("vaivem", "Sobe e desce", "faixas", 1.05, 1.15, "sobe:grade", "#d0d8e8", { wave: [4, 0.56], every: D2 }),
    g("vinte-maos", "Vinte mãos", "estrela", 1.1, 1.25, "sobe:puas terra", "#ffd8a8", { r: 8, wave: [3, 0.66], fx: { push: 2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "O portão range. Dava pra jurar que foi “abram”.", rage: 12, call: ["guarda-barro", 2] }, { at: 0.28, say: "As correntes se soltam da parede sozinhas.", rage: 30 }], o: { tesouro: ["-", "saqueador"], hp: 19.5, def: 1.75, aggro: 5, radius: 0.95 } },
  { id: "mae-jarras", name: "A Mãe das Jarras", title: "A primeira, com a mão da oleira na barriga", map: "Forte dos Saqueadores", lv: 48, a: "forte", mv: [
    g("colher", "Colher de forno", "arco", 0.62, 1.1, "corte fogo", "#ffc890", { r: 4, again: 2, every: D1 }),
    g("jarrada", "Vai, filho!", "leque", 0.85, 1.15, "joga:jarra", "#e8a880", { r: 8, wave: [3, 0.42] }),
    g("embala", "Colo de mãe", "corredor", 0.9, 1.35, "rola:jarra terra", "#e8b48a", { r: 9, again: 1, fx: { push: 2 } }),
    g("roda", "Torno", "volta", 1, 1.2, "corte terra", "#f0c8a0", { r: 5, wave: [3, 0.44], fx: { push: 2 }, every: D2 }),
    g("cacos", "Pisa nos cacos", "tabuleiro", 1.05, 1.1, "sobe:caco", "#e0a078", { r: 7, wave: [3, 0.66], fx: dot("sangue", 0.5, 4) }),
    g("fornada", "Fornada", "anel", 1.1, 1.3, "sobe:labareda fogo", "#ffb060", { r: 8, wave: [4, 0.54], fx: dot("fogo", 0.6, 4), call: ["canequinho", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Trinta anos em pé. Vieram encher vocês? Vieram?", rage: 12, call: ["canequinho", 4] }, { at: 0.3, say: "Quebraram a trezentos e doze. Ela era a caçula.", rage: 30, call: ["guarda-barro", 2] }], o: { tesouro: ["-", "saqueador"], hp: 20, aggro: 5, radius: 1.0 } },
  { id: "farda", name: "A Farda", title: "O comandante saiu pela janela. Ela ficou no posto", map: "Forte dos Saqueadores", lv: 49, a: "agil", mv: [
    g("sabrada", "Sabre de gala", "arco", 0.55, 1.05, "corte", "#eaf4ff", { r: 3, again: 3, every: D1 }),
    g("estocada", "Em guarda", "linha", 0.62, 1.2, "corte vento", "#ffffff", { r: 7, go: "corre", again: 2 }),
    g("brinde", "À saúde de quem?", "leque", 0.9, 1.15, "onda", "#a8f0f4", { r: 7, fx: { slow: 2, push: 1 } }),
    g("ordem", "Meio caneco!", "chuva", 1, 1.05, "joga:caneco", "#dfe8f4", { wave: [7, 0.3], every: D2 }),
    g("marcha", "Ordinário, marche", "cruz", 1.05, 1.1, "sobe:pique", "#e8d8a8", { r: 7, wave: [3, 0.62], every: D2 }),
    g("queixa", "Reclamações: nenhuma", "x", 0.95, 1.25, "corte onda", "#c8f4f8", { r: 7, wave: [4, 0.44], fx: { weak: 4 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.65, say: "O senhor está fora da fila.", rage: 14, call: ["sedento", 2] }, { at: 0.3, say: "Dia quatro mil cento e treze. Tudo em ordem. TUDO EM ORDEM.", rage: 32 }], o: { tesouro: ["-", "alcateia"], hp: 19, def: 1.35, aggro: 5, radius: 0.8 } },
  { id: "a-sede", name: "A Sede", title: "Sonhada por vinte e sete homens. Ninguém sonhou a boca", map: "Forte dos Saqueadores", lv: 50, a: "mago", mv: [
    g("mao", "Mão estendida", "arco", 0.62, 1.15, "garras vento", "#ffc890", { r: 4, again: 2, every: D1 }),
    g("racha", "Chão de açude", "corredor", 0.9, 1.35, "sobe:puas terra", "#e8a878", { r: 10, again: 1, fx: { slow: 1.5 } }),
    g("aspira", "Tudo que é molhado", "area", 1.05, 1.3, "vento onda", "#a8f0f4", { r: 9, fx: { pull: true, slow: 1.2 }, then: { id: "bebe", name: "Um gole", s: "volta", w: 0.7, p: 1.45, v: "terra vento", c: "#ffb070", r: 5, every: [0, 0], fx: { weak: 4 } }, every: D2 }),
    g("sonhos", "Vinte e sete sonhos", "chuva", 1, 1.1, "sobe:mao", "#e8c8a8", { wave: [9, 0.27], fx: { slow: 1.5 } }),
    g("busca", "Onde está a minha boca?", "linha", 0.8, 1.35, "vento terra", "#ffd0a0", { r: 9, go: "corre", again: 2 }),
    g("cheia", "Enchente", "faixas", 1.15, 1.3, "onda vento", "#8ae8f0", { wave: [5, 0.58], fx: { push: 2 }, call: ["agua-presa", 2], every: D2, f: FASE2 }),
    g("seca", "Vinte e sete lugares", "estrela", 1.1, 1.3, "sobe:labareda terra", "#ff9a4a", { r: 9, wave: [4, 0.54], fx: dot("fogo", 0.6, 4), every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.72, say: "Ela não fala. Mas vinte e sete vozes, dormindo, pedem água.", rage: 10, call: ["sedento", 2] }, { at: 0.44, say: "A cisterna desce um palmo. Ela não sabe pra onde foi.", rage: 22 }, { at: 0.17, say: "A pele racha no lugar da boca. Ela quase consegue.", rage: 38 }], o: { tesouro: ["-", "alcateia"], hp: 21, atk: 1.5, def: 1.3, xp: 25, aggro: 5, radius: 0.95, speed: 3 } },
  // ================================================================= masmorra de garimpo: Pedreira de Salgema (só criatura: máquina, lustre e estátua)
  { id: "cabrestante", name: "O Cabrestante", title: "Puxou gente e sal duzentos anos", map: "Pedreira de Salgema", lv: 43, a: "bruto", mv: [
    // tambor de corda que perdeu os cavalos: gira as varas, joga o gancho e a caçamba, e recolhe quem estiver na ponta
    g("varas", "Volta inteira", "volta", 0.85, 1.2, "corte vento", "#f0d8a0", { r: 4, again: 1, fx: { push: 2 }, every: D1 }),
    g("cacamba", "Caçamba", "alvo", 0.75, 1.2, "terra", "#ffe8d8", { r: 6, again: 2, fx: { stun: 0.3 } }),
    g("ganchada", "Sobe!", "linha", 0.85, 0.6, "gancho:elo", "#e8d0a0", { r: 9, fx: { pull: true, slow: 1.2 }, then: { id: "recolhe", name: "Recolhe a corda", s: "volta", w: 0.62, p: 1.5, v: "terra corte", c: "#ffe0a0", r: 4, every: [0, 0], fx: { push: 2 } } }),
    g("atropela", "Quatro cavalos", "corredor", 0.9, 1.3, "terra vento", "#e0c8a8", { r: 9, go: "corre", again: 2, every: D2 }),
    g("carga", "Carga solta", "leque", 0.9, 1.15, "rola:bloco-sal terra", "#fff0e8", { r: 9, again: 1, fx: { push: 1 } }),
    g("solta", "Corda arrebentada", "anel", 1.05, 1.25, "corte vento", "#f4e0b0", { r: 9, wave: [4, 0.5], fx: { push: 2 }, every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "O tambor range. Tem alguém na ponta da corda, ele acha.", rage: 12, call: ["copia-mineiro", 2] }, { at: 0.28, say: "Ele gira sozinho. Mais depressa do que cavalo nenhum girou.", rage: 30 }], o: { tesouro: ["-", "-"], garimpo: true, hp: 18.5, def: 1.5, aggro: 5, radius: 0.95 } },
  { id: "lustre-mor", name: "O Lustre", title: "Mil cristais, trinta domingos, nenhuma escada", map: "Pedreira de Salgema", lv: 44, a: "agil", mv: [
    g("bracada", "Braço de vela", "arco", 0.55, 1.05, "corte fogo", "#ffd070", { r: 4, again: 2, every: D1 }),
    g("despenca", "Despenca", "area", 0.9, 1.45, "terra luz", "#fff0c0", { r: 9, go: "pula", again: 2 }),
    g("chove", "Chuva de pingente", "chuva", 0.95, 1.05, "joga:pingente", "#f4f8ff", { wave: [8, 0.28], every: D2 }),
    g("raios", "Mil pontas de luz", "estrela", 1.05, 1.2, "luz sobe:pingente", "#fff0b0", { r: 8, wave: [3, 0.6], fx: { blind: 1.5 }, every: D2 }),
    g("gira", "Roda acesa", "volta", 0.9, 1.15, "fogo corte", "#ffc050", { r: 5, wave: [3, 0.42], fx: dot("fogo", 0.6, 4) }),
    g("apaga", "Missa das velas", "tabuleiro", 1.1, 1.2, "sobe:labareda luz", "#ffc860", { r: 8, wave: [4, 0.6], call: ["arandela", 3], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.6, say: "As arandelas da parede se soltam, uma por uma, e vêm atrás dele.", rage: 14, call: ["arandela", 4] }, { at: 0.28, say: "Todas as velas acendem juntas.", rage: 32 }], o: { tesouro: ["-", "-"], garimpo: true, hp: 17.5, def: 1.25, aggro: 5, radius: 0.95 } },
  { id: "mestre-cinzel", name: "Mestre Cinzel", title: "Fez trinta vezes o próprio rosto, e em cada uma esqueceu um pedaço", map: "Pedreira de Salgema", lv: 44, a: "forte", mv: [
    g("martelada", "Marteladas", "arco", 0.58, 1.1, "terra corte", "#ffe8d8", { r: 4, again: 3, every: D1 }),
    g("estoca", "Cinzel fundo", "linha", 0.62, 1.2, "corte", "#f0f4ff", { r: 7, go: "corre", again: 1, fx: { expose: 4 } }),
    g("lasca", "Solta a lasca", "corredor", 0.9, 1.25, "sobe:lasca-sal terra", "#fff0e8", { r: 9, again: 2 }),
    g("entalhe", "Entalhe em cruz", "x", 0.95, 1.2, "corte terra", "#ffe0d8", { r: 7, wave: [3, 0.5], fx: { weak: 3 }, every: D2 }),
    g("molde", "Tira o molde", "gaiola", 1.0, 1.1, "sobe:lasca-sal", "#e8e0e8", { fx: { root: 0.8 }, then: { id: "martelada", name: "Acabamento", s: "area", w: 0.8, p: 1.5, v: "terra", c: "#ffe8d8", r: 9, every: [0, 0] }, every: D2 }),
    g("rosto", "Assim não", "faixas", 1.1, 1.25, "sobe:lasca-sal corte", "#fff4ec", { wave: [5, 0.52], call: ["rascunho", 1], every: D2, f: FASE2 }),
  ], ph: [{ at: 0.62, say: "Fique de perfil. Isso. Eu lembrava que tinha um nariz.", rage: 12, call: ["copia-mineiro", 2] }, { at: 0.28, say: "O seu rosto está inteiro. Empresta?", rage: 30 }], o: { tesouro: ["-", "-"], garimpo: true, hp: 18.5, aggro: 5, radius: 0.75 } },
  { id: "esteio", name: "O Esteio", title: "Segurou o mar. Ninguém avisou que o mar foi embora", map: "Pedreira de Salgema", lv: 45, a: "bruto", mv: [
    g("bracada", "Baixa um braço", "meia", 0.8, 1.25, "terra vento", "#e8f4f0", { r: 5, again: 1, every: D1 }),
    g("pisa", "Troca de perna", "anel", 0.95, 1.2, "terra", "#ffe8d8", { r: 8, wave: [3, 0.55], fx: { slow: 1.5 } }),
    g("teto", "Solta o teto", "chuva", 0.95, 1.15, "joga:bloco-sal terra", "#fff0e8", { wave: [7, 0.36], every: D2 }),
    g("ombro", "Deixa passar", "corredor", 0.9, 1.4, "terra vento", "#d8e8e4", { r: 9, go: "corre", again: 1, fx: { push: 3 } }),
    g("desaba", "Duzentos anos", "area", 1.05, 1.6, "terra", "#ffe0c8", { r: 9, go: "pula", again: 1, fx: { stun: 0.6 }, every: D2 }),
    g("mar", "O mar inteiro", "faixas", 1.15, 1.35, "onda vento", "#a0ece0", { wave: [5, 0.56], fx: { push: 2 }, call: ["salmoura-viva", 1], every: D2, f: FASE2 }),
    g("quarenta", "Quarenta braças", "estrela", 1.1, 1.35, "sobe:lasca-sal terra", "#fff4ec", { r: 9, wave: [4, 0.54], every: D2, f: [2, 9] }),
  ], ph: [{ at: 0.7, say: "NÃO ENCOSTA. ESTÁ PESADO.", rage: 10 }, { at: 0.42, say: "ESTÁ LEVE. POR QUE ESTÁ LEVE?", rage: 22, call: ["rascunho", 1] }, { at: 0.16, say: "SE EU SOLTAR… O QUE CAI?", rage: 38 }], o: { tesouro: ["-", "-"], garimpo: true, hp: 20, atk: 1.48, def: 1.6, xp: 24, aggro: 5, radius: 1.15, speed: 2.6 } },
];

const A: Record<Row["a"], Partial<MonsterTpl>> = {
  agil: { behavior: "charger", hp: 18, atk: 1.35, def: 1.2, acc: 1.15, eva: 1.3, speed: 3.6, attackCd: [1.2, 1.9], windup: 0.42, power: 1.2, radius: 0.6 },
  forte: { behavior: "brute", hp: 20, atk: 1.42, def: 1.4, acc: 1.12, eva: 0.95, speed: 2.9, attackCd: [1.5, 2.3], windup: 0.52, power: 1.3, radius: 0.7 },
  bruto: { behavior: "brute", hp: 21, atk: 1.5, def: 1.5, acc: 1.1, eva: 0.7, speed: 2.4, attackCd: [1.8, 2.7], windup: 0.62, power: 1.4, radius: 0.9 },
  mago: { behavior: "charger", hp: 18.5, atk: 1.42, def: 1.15, acc: 1.15, eva: 1, speed: 2.7, attackCd: [1.6, 2.4], windup: 0.55, power: 1.15, radius: 0.6 },
};
export const CHEFES: Record<string, MonsterTpl> = Object.fromEntries(L.map((r) => [r.id, {
  id: r.id, name: r.name, title: r.title, map: r.map || undefined, levels: [r.lv, r.lv], boss: true, aggro: 7, reach: 1.7, scale: 1, xp: 16, ...A[r.a],
  moves: r.mv, phases: r.ph, t: r.t ?? {}, how: r.mv.map((q) => q.name).join(" · "), drops: { gold: 1, potHp: 1, potMp: 0.8, equip: 1, refine: 1 }, ...r.o,
} as MonsterTpl]));
// quanto o chefe vale perto de um inimigo comum do nível dele. Era 16 a 25 vezes, voltando a cada 10 minutos: rendia mais que caçar
for (const c of Object.values(CHEFES)) c.xp = Math.round(c.xp! * 0.65 * 10) / 10;
