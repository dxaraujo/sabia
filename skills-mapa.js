/* Arquitetura: desenha "Quem chama quem" (#sk-roda, #sk-ficha) e "O que cada skill acessa" (#sk-chips, #sk-mapa, #sk-usos)
   a partir de window.SABIA_SKILLS (skills-dados.js). */
(() => {
  const D = window.SABIA_SKILLS;
  if (!D || !document.getElementById("sk-roda")) return;
  const FONTE = "https://github.com/dxaraujo/sabia/blob/main/";
  const CATS = [
    ["skill", "Outros fluxos (chama ou passa)"], ["template", "Templates"], ["arquivo-da-skill", "References, assets e scripts"], ["schema", "Schemas"],
    ["projeto-sabia", "Projeto: .sabia/"], ["pasta-da-spec", "Projeto: pasta da spec"], ["alvo-harness", "Projeto: Kiro, opencode e agentes"],
    ["repositorio", "Projeto: repositório"], ["home", "Máquina: ~/"], ["fonte-ou-toolkit", "Toolkit e fonte"], ["mcp", "Tools de MCP"],
  ];
  const NOME_CAT = Object.fromEntries(CATS);
  const PSEUDO = { "(comum)": "passos comuns", "(requisitos)": "templates de requisitos" };
  const GERAL = "regras, references e templates";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, texto) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (texto != null) e.textContent = texto; return e; };
  const h = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k === "class" ? (e.className = v) : e.setAttribute(k, v); for (const f of filhos) e.append(f); return e; };
  const cod = (t) => h("code", {}, t);
  const corta = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
  const $ = (id) => document.getElementById(id);
  const teclas = (g, f) => { g.addEventListener("click", f); g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); f(); } }); };
  let sel = "sa-desenvolver", recSel = null;

  // arestas entre skills, somando os fluxos: {de, para, tipo}
  const ARS = (() => {
    const m = new Map();
    for (const f of D.fluxos) for (const [tipo, alvos] of [["chama", f.chama], ["passa", f.passa]]) for (const a of alvos) {
      const para = a.split(".")[0];
      if (para !== f.skill) m.set(`${f.skill}>${para}>${tipo}`, { de: f.skill, para, tipo });
    }
    return [...m.values()];
  })();

  function roda() {
    const svg = $("sk-roda"), cx = 360, cy = 300, R = 215, ids = D.skills.map((s) => s.id);
    const pos = Object.fromEntries(ids.map((id, i) => { const a = (i / ids.length) * 2 * Math.PI - Math.PI / 2; return [id, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a }]; }));
    svg.replaceChildren();
    const defs = el("defs");
    for (const [id, cor] of [["sk0", "var(--ink)"], ["sk1", "var(--acento)"], ["sk2", "var(--orange)"]]) { const mk = el("marker", { id, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }); mk.append(el("path", { d: "M0,0 L8,4 L0,8 z", style: `fill:${cor}` })); defs.append(mk); }
    const gA = el("g"), gN = el("g"); svg.append(defs, gA, gN);
    for (const a of ARS) {
      const p = pos[a.de], q = pos[a.para]; if (!p || !q) continue;
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, des = a.tipo === "chama" ? 14 : -14;
      const mx = (p.x + q.x) / 2 + (cx - (p.x + q.x) / 2) * 0.28 - uy * des, my = (p.y + q.y) / 2 + (cy - (p.y + q.y) / 2) * 0.28 + ux * des;
      const e = el("path", { d: `M${p.x + ux * 11},${p.y + uy * 11} Q${mx},${my} ${q.x - ux * 13},${q.y - uy * 13}`, class: "aresta " + a.tipo, "marker-end": "url(#sk0)" });
      e.dataset.de = a.de; e.dataset.para = a.para; gA.append(e);
    }
    for (const id of ids) {
      const p = pos[id], g = el("g", { class: "no" + (id === sel ? " sel" : ""), tabindex: 0, role: "button", "aria-label": id });
      g.dataset.id = id;
      const cos = Math.cos(p.a), anc = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
      g.append(el("circle", { cx: p.x, cy: p.y, r: 9 }), el("text", { x: p.x + Math.cos(p.a) * 18, y: p.y + Math.sin(p.a) * 18 + 4, "text-anchor": anc }, id));
      for (const [ev, k] of [["mouseenter", id], ["focus", id], ["mouseleave", null], ["blur", null]]) g.addEventListener(ev, () => focoRoda(k));
      teclas(g, () => escolher(id));
      gN.append(g);
    }
    ficha(sel);
  }

  function focoRoda(id) {
    const svg = $("sk-roda"), viz = new Set([id]);
    svg.classList.toggle("foco", !!id);
    for (const a of svg.querySelectorAll(".aresta")) {
      const sai = a.dataset.de === id, entra = a.dataset.para === id;
      a.classList.toggle("sai", !!id && sai); a.classList.toggle("entra", !!id && entra && !sai);
      a.setAttribute("marker-end", `url(#${id && sai ? "sk1" : id && entra ? "sk2" : "sk0"})`);
      if (sai) viz.add(a.dataset.para); if (entra) viz.add(a.dataset.de);
    }
    for (const n of svg.querySelectorAll(".no")) n.classList.toggle("viz", viz.has(n.dataset.id));
    ficha(id || (PSEUDO[sel] ? "sa-desenvolver" : sel));
  }

  function ficha(id) {
    const s = D.skills.find((x) => x.id === id), fl = D.fluxos.filter((f) => f.skill === id);
    const u = (tipo, campo, outro) => { const xs = [...new Set(ARS.filter((a) => a.tipo === tipo && a[campo] === id).map((a) => a[outro]))].sort(); return xs.length ? xs.join(", ") : "ninguém"; };
    $("sk-ficha").replaceChildren(h("h3", {}, id), h("dl", {},
      h("dt", {}, "Fluxos"), h("dd", {}, fl.length ? fl.map((f) => `${f.id.split(".")[1]} (${f.passos})`).join(", ") : "nenhum: é o guia"),
      h("dt", {}, "Agentes donos"), h("dd", {}, [...new Set(fl.map((f) => f.dono))].join(", ") || "—"),
      h("dt", {}, "Chama"), h("dd", {}, u("chama", "de", "para")),
      h("dt", {}, "Passa a"), h("dd", {}, u("passa", "de", "para")),
      h("dt", {}, "É chamada por"), h("dd", {}, u("chama", "para", "de")),
      h("dt", {}, "Recebe de"), h("dd", {}, u("passa", "para", "de")),
      h("dt", {}, "SKILL.md compilado"), h("dd", {}, s ? `${String(s.kb).replace(".", ",")} KB` : "—")));
  }

  function chips() {
    $("sk-chips").replaceChildren(...[...D.skills.map((s) => s.id), ...Object.keys(PSEUDO)].map((id) => {
      const b = h("button", { type: "button", "aria-pressed": String(id === sel) }, PSEUDO[id] || id);
      b.addEventListener("click", () => escolher(id));
      return b;
    }));
  }

  function escolher(id) {
    sel = id; recSel = null; chips(); mapa();
    for (const n of document.querySelectorAll("#sk-roda .no")) n.classList.toggle("sel", n.dataset.id === id);
    if (!PSEUDO[id]) ficha(id);
  }

  function mapa() {
    const svg = $("sk-mapa"), fl = D.fluxos.filter((f) => f.skill === sel), esq = new Map(), dir = new Map();
    const noEsq = (k) => esq.get(k) || esq.set(k, { k, dir: new Set() }).get(k);
    const noDir = (cat, canon) => { const k = cat + "|" + canon; return dir.get(k) || dir.set(k, { k, cat, canon, n: 0 }).get(k); };
    for (const f of fl) noEsq(f.id.split(".")[1]);
    for (const r of D.recs) for (const u of r.usos) if (u[0] === sel) { const d = noDir(r.cat, r.canon); d.n++; noEsq(u[1] || GERAL).dir.add(d.k); }
    for (const f of fl) for (const [tipo, alvos] of [["⇄", f.chama], ["⇒", f.passa]]) for (const a of alvos) if (a.split(".")[0] !== sel) { const d = noDir("skill", `${tipo} ${a}`); d.n++; noEsq(f.id.split(".")[1]).dir.add(d.k); }
    const esqs = [...esq.values()], linhas = [];
    for (const [cat, nome] of CATS) { const ns = [...dir.values()].filter((d) => d.cat === cat).sort((a, b) => a.canon.localeCompare(b.canon)); if (ns.length) linhas.push({ grupo: nome }, ...ns); }
    const AL = 19, H = Math.max(linhas.length * AL + 30, esqs.length * 40 + 30), W = 1120, XE = 10, LE = 250, XD = 560, LD = 550;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("aria-label", `Mapa de ${PSEUDO[sel] || sel}: os fluxos à esquerda, ligados aos templates, arquivos, caminhos e tools que citam, à direita.`);
    svg.classList.remove("foco"); svg.replaceChildren();
    const gA = el("g"), gN = el("g"); svg.append(gA, gN);
    const yE = Object.fromEntries(esqs.map((e, i) => [e.k, (H / (esqs.length + 1)) * (i + 1)])), yD = {};
    linhas.forEach((l, i) => { const y = 20 + i * AL; if (l.grupo) gN.append(el("text", { x: XD, y: y + 4, class: "grupo" }, l.grupo.toUpperCase())); else yD[l.k] = y; });
    const foco = (lado, k) => {
      svg.classList.toggle("foco", !!k);
      const viz = new Set([k]);
      for (const a of gA.children) { const liga = !!k && a.dataset[lado] === k; a.classList.toggle("sai", liga); if (liga) { viz.add(a.dataset.e); viz.add(a.dataset.d); } }
      for (const n of gN.querySelectorAll(".no")) n.classList.toggle("viz", viz.has(n.dataset.k));
    };
    const ouvir = (g, lado, k) => { for (const [ev, v] of [["mouseenter", k], ["focus", k], ["mouseleave", null], ["blur", null]]) g.addEventListener(ev, () => foco(lado, v)); };
    for (const e of esqs) {
      for (const k of e.dir) { const a = el("path", { class: "aresta", d: `M${XE + LE},${yE[e.k]} C${XE + LE + 150},${yE[e.k]} ${XD - 160},${yD[k]} ${XD - 8},${yD[k]}` }); a.dataset.e = e.k; a.dataset.d = k; gA.append(a); }
      const g = el("g", { class: "no", tabindex: 0 }); g.dataset.k = e.k;
      g.append(el("rect", { x: XE, y: yE[e.k] - 14, width: LE, height: 28, rx: 4 }), el("text", { x: XE + 10, y: yE[e.k] + 4 }, corta(e.k, 30)), el("text", { x: XE + LE - 10, y: yE[e.k] + 4, "text-anchor": "end", opacity: .6 }, String(e.dir.size)));
      ouvir(g, "e", e.k); gN.append(g);
    }
    for (const l of linhas.filter((l) => !l.grupo)) {
      const g = el("g", { class: "no rec" + (recSel === l.k ? " sel" : ""), tabindex: 0, role: "button", "aria-label": l.canon }); g.dataset.k = l.k;
      g.append(el("rect", { x: XD - 6, y: yD[l.k] - 9, width: LD, height: 18, rx: 3 }), el("text", { x: XD, y: yD[l.k] + 4 }, corta(l.canon, 66)), el("text", { x: XD + LD - 14, y: yD[l.k] + 4, "text-anchor": "end", opacity: .6 }, "×" + l.n), el("title", {}, l.canon));
      ouvir(g, "d", l.k); teclas(g, () => { recSel = l.k; mapa(); }); gN.append(g);
    }
    $("sk-mapa-legenda").textContent = `${PSEUDO[sel] || sel}: ${esqs.length} origens à esquerda (os fluxos e o restante do texto da skill) e ${linhas.filter((l) => !l.grupo).length} recursos à direita. O número é quantas vezes o recurso é citado. Clique num recurso para ver o arquivo e a linha de cada citação. Os passos que os fluxos incluem (entrada, cadastro, commit na branch base) ficam no botão passos comuns.`;
    usos();
  }

  function usos() {
    const cx = $("sk-usos");
    if (!recSel) { cx.replaceChildren(h("p", { class: "de" }, "Nenhum recurso escolhido. Clique numa linha da direita do mapa.")); return; }
    const i = recSel.indexOf("|"), cat = recSel.slice(0, i), canon = recSel.slice(i + 1), r = D.recs.find((x) => x.cat === cat && x.canon === canon);
    if (!r) { cx.replaceChildren(h("p", {}, cod(canon), ": ligação entre fluxos, declarada na definição do fluxo (chama, saídas ou desvios do fluxo).")); return; }
    const porSkill = new Map(); for (const u of r.usos) (porSkill.get(u[0]) || porSkill.set(u[0], []).get(u[0])).push(u);
    const itens = [];
    for (const [s, us] of [...porSkill].sort((a, b) => (a[0] === sel ? -1 : b[0] === sel ? 1 : a[0].localeCompare(b[0])))) {
      const max = s === sel ? 60 : 6;
      for (const u of us.slice(0, max)) itens.push(h("li", {}, h("a", { href: `${FONTE}${u[3]}#L${u[4]}` }, `${u[3]}:${u[4]}`), u[1] ? h("span", { class: "de" }, `  ${PSEUDO[s] ? "" : s + "."}${u[1]}${u[2] ? "." + u[2] : ""}`) : ""));
      if (us.length > max) itens.push(h("li", { class: "de" }, `mais ${us.length - max} em ${PSEUDO[s] || s}`));
    }
    cx.replaceChildren(h("h3", {}, cod(r.canon), ` · ${NOME_CAT[r.cat]} · ${r.usos.length} ${r.usos.length === 1 ? "citação" : "citações"} em ${porSkill.size} ${porSkill.size === 1 ? "skill" : "skills"}`), h("ul", {}, ...itens));
  }

  roda(); chips(); mapa();
})();
