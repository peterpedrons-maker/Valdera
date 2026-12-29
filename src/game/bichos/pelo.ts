import { bounds, campo, cone, type Prim } from "../sculpt";
import { dado, type Pelo, type V3 } from "./base";

// Espalha os tufos: sorteia pontos na superfície de cada osso (só onde a cor é de pelo, e só do lado de
// fora do corpo inteiro) e deita uma cunha em cada um, acompanhando o sentido do pelo.
export function espalhaPelo(pelo: Pelo | Pelo[] | undefined, groups: Prim[][]): Prim[][] {
  const lista = pelo ? (Array.isArray(pelo) ? pelo : [pelo]) : [];
  if (!lista.length) return groups;
  const solidos = groups.map((g) => g.filter((p) => !p.paint)), caixas = solidos.map((g) => (g.length ? bounds(g) : null)), campos = solidos.map((g) => campo(g));
  const dist = (x: number, y: number, z: number, m = 0.12) => {
    let d = 1e9;
    for (let i = 0; i < solidos.length; i++) { const b = caixas[i]; if (!b || x < b.min.x - m || x > b.max.x + m || y < b.min.y - m || y > b.max.y + m || z < b.min.z - m || z > b.max.z + m) continue; d = Math.min(d, campos[i](x, y, z)); }
    return d;
  };
  const novos: Prim[][] = groups.map(() => []);
  lista.forEach((o, oi) => {
    const rnd = dado(31 + oi * 17 + groups.length), cols = new Set(o.cols), flow = o.flow ?? [0, -0.75, -0.65], tons = o.cor;
    solidos.forEach((g, gi) => {
      if (o.ossos && !o.ossos.includes(gi)) return;
      const fontes = g.filter((p) => !p.sub && cols.has(p.color) && (p.kind === "ell" || p.kind === "cone" || p.kind === "forma"));
      if (!fontes.length) return;
      const soltas = g.filter((p) => !p.sub).map((p) => ({ cor: p.color, f: campo([p]) }));
      const area = (p: Prim) => (p.kind === "ell" ? p.r[0] * p.r[1] + p.r[1] * p.r[2] + p.r[0] * p.r[2] : p.kind === "cone" ? (p.ra + p.rb) * (Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]) + p.ra) : p.kind === "forma" ? p.pts.slice(1).reduce((q, v, i) => q + Math.hypot(v[0] - p.pts[i][0], v[1] - p.pts[i][1], v[2] - p.pts[i][2]) * (v[3] + v[4]) * 1.4, 0) : 0);
      const pesos = fontes.map(area), total = pesos.reduce((a, b) => a + b, 0), quer = Math.round(o.n * Math.min(1, Math.sqrt(total) / 0.55)), min2 = (o.r * 1.15) ** 2, postos: V3[] = [];
      for (let t = 0; t < quer * 7 && postos.length < quer; t++) {
        let w = rnd() * total, i = 0;
        while (i < fontes.length - 1 && (w -= pesos[i]) > 0) i++;
        const p = fontes[i], u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - u * u), dx = Math.cos(a) * q, dy = u, dz = Math.sin(a) * q;
        let c: V3, r: V3;
        if (p.kind === "ell") (c = p.c), (r = p.r);
        else if (p.kind === "cone") { const k = rnd(); c = [p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + (p.b[1] - p.a[1]) * k, p.a[2] + (p.b[2] - p.a[2]) * k]; const R = p.ra + (p.rb - p.ra) * k; r = [R, R, R]; }
        else if (p.kind === "forma") { const k = rnd() * (p.pts.length - 1), j = Math.min(p.pts.length - 2, Math.floor(k)), f = k - j, m = (n: number) => p.pts[j][n] + (p.pts[j + 1][n] - p.pts[j][n]) * f, h = Math.max(m(4), m(5)); c = [m(0), m(1), m(2)]; r = p.up ? [m(3), h, h] : [m(3), h, Math.min(m(3), h)]; }
        else continue;
        let x = c[0] + dx * r[0], y = c[1] + dy * r[1], z = c[2] + dz * r[2];
        // sai até a pele de verdade; se ainda ficar enterrado, outro lugar
        let d = dist(x, y, z), k = 0;
        for (; k < 5 && Math.abs(d) > 0.006; k++) (x -= dx * d), (y -= dy * d), (z -= dz * d), (d = dist(x, y, z));
        if (Math.abs(d) > 0.012 || y < 0.05 || (o.y && (y < o.y[0] || y > o.y[1])) || (o.z && (z < o.z[0] || z > o.z[1]))) continue;
        if (postos.some((v) => (v[0] - x) ** 2 + (v[1] - y) ** 2 + (v[2] - z) ** 2 < min2)) continue;
        // a peça mais próxima ali tem que ser pelo mesmo (não cinto, olho, armadura)
        let perto = 1e9, cor = "";
        for (const s of soltas) { const e = s.f(x, y, z); if (e < perto + 0.003) (perto = Math.min(perto, e)), (cor = s.cor); }
        if (!cols.has(cor)) continue;
        const e = 0.012, nx = dist(x + e, y, z) - dist(x - e, y, z), ny = dist(x, y + e, z) - dist(x, y - e, z), nz = dist(x, y, z + e) - dist(x, y, z - e), nl = Math.hypot(nx, ny, nz) || 1, n: V3 = [nx / nl, ny / nl, nz / nl];
        const f0 = flow[0] + n[0] * 0.25 + (rnd() - 0.5) * 0.5, f1 = flow[1] + (rnd() - 0.5) * 0.3, f2 = flow[2] + (rnd() - 0.5) * 0.3, dt = f0 * n[0] + f1 * n[1] + f2 * n[2];
        const T: V3 = [f0 - n[0] * dt, f1 - n[1] * dt, f2 - n[2] * dt], tl = Math.hypot(...T);
        if (tl < 0.25) continue;
        const L = o.len * (0.7 + rnd() * 0.6), s = o.sai ?? 0.25, R = o.r * (0.8 + rnd() * 0.45);
        const base: V3 = [x - n[0] * R * 0.45, y - n[1] * R * 0.45, z - n[2] * R * 0.45], ponta: V3 = [x + (T[0] / tl) * L + n[0] * L * s, y + (T[1] / tl) * L + n[1] * L * s, z + (T[2] / tl) * L + n[2] * L * s];
        if (ponta[1] < 0.02) continue;
        postos.push([x, y, z]);
        novos[gi].push(cone(base, ponta, R, R * 0.08, tons ? tons[Math.floor(rnd() * tons.length)] : o.alt && rnd() < 0.33 ? o.alt : cor, R * 0.5, o.sz ? ({ sz: o.sz } as Partial<Prim>) : undefined));
      }
    });
  });
  return groups.map((g, i) => [...g, ...novos[i]]);
}
