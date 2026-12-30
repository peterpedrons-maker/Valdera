// roda na página: todo botão visível da janela de cima tem que caber na tela, ser alcançável rolando e não estar coberto
window.audita = () => {
  const W = innerWidth, H = innerHeight, out = [], raiz = [...document.querySelectorAll(".card, .modal .win, .win, .escolhe")].filter((e) => e.offsetWidth), nome = (e) => (e.getAttribute("aria-label") || e.textContent || e.className || e.tagName).trim().slice(0, 34);
  const cima = document.querySelector(".card") ?? raiz[raiz.length - 1]; if (!cima) return ["sem janela"];
  const c = cima.getBoundingClientRect(); if (c.left < -1 || c.right > W + 1 || c.top < -1 || c.bottom > H + 1) out.push(`JANELA fora: ${[c.left, c.top, c.right, c.bottom].map(Math.round)}`);
  for (const e of cima.querySelectorAll("*")) { const o = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 60 && /auto|scroll/.test(o.overflowX) && !e.matches(".tabs, .chart, .mundo")) out.push(`ROLA DE LADO .${e.className}: ${e.scrollWidth}>${e.clientWidth}`); }
  const ja = new Set();
  for (const e of cima.querySelectorAll("button, input, select, a, [role=button]")) {
    if (!e.offsetWidth && !e.getBoundingClientRect().width) continue; if (e.closest("svg, .chart")) continue;
    e.scrollIntoView({ block: "center", inline: "center" }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);
    let q = ""; if (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2) q = `FORA ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`; else if (!t || !(e === t || e.contains(t) || t.contains(e) && t !== cima)) q = `COBERTO por .${t?.className?.baseVal ?? t?.className ?? t?.tagName}`; else if ((r.height < 30 || r.width < 24) && !e.matches("input[type=range]")) q = `PEQUENO ${Math.round(r.width)}x${Math.round(r.height)}`;
    if (q) { const k = q.split(" ")[0] + e.className; if (!ja.has(k)) ja.add(k), out.push(`${q}: ${nome(e)}`); }
  }
  return out;
};
