// O grafo das precedências na tela Entregas: um item por caixa, em colunas da esquerda para a direita, com as setas de quem
// precisa terminar antes de quem. O caminho crítico fica em destaque; os outros mostram a folga. O cálculo está no
// cronograma.mjs (`precedenciasDe`, em documentos.mjs); aqui só se desenha.
export const CSS_GRAFO = `
.gf-rola{overflow:auto;max-height:620px;border-radius:8px;background:var(--mesa)}
.gf{position:relative}
.gf svg{position:absolute;inset:0;overflow:visible}
.gf path{fill:none;stroke:color-mix(in srgb,var(--muted) 55%,transparent);stroke-width:1.5}
.gf path.cr{stroke:var(--orange);stroke-width:2.5}
.gf marker path{stroke:none;fill:var(--muted)}
.gf marker path.c{fill:var(--orange)}
.gf-no{position:absolute;display:block;width:188px;height:58px;padding:7px 10px;border:0;border-radius:8px;background:var(--card);box-shadow:var(--sombra),inset 4px 0 0 color-mix(in srgb,var(--muted) 45%,transparent);text-align:left;font:400 12px/16px var(--body);color:var(--title);overflow:hidden;cursor:pointer}
.gf-no b{display:flex;justify-content:space-between;gap:6px;font:600 11px/16px var(--mono)}
.gf-no b small{font:400 11px/16px var(--body);color:var(--muted)}
.gf-no span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:14px}
.gf-no.and{box-shadow:var(--sombra),inset 4px 0 0 var(--brand)}
.gf-no.cr{box-shadow:var(--sombra),inset 0 0 0 2px var(--orange),inset 5px 0 0 var(--orange)}
.gf-no.ok{background:var(--suave);color:var(--muted);box-shadow:inset 4px 0 0 var(--bom,#2E8B57)}
.gf.sel .gf-no:not(.lig),.gf.sel svg>path:not(.lig){opacity:.18}
.gf-no.eu{outline:2px solid var(--blue);outline-offset:2px}
.gf-bt[aria-pressed="true"]{background:var(--title);color:var(--card)}
`;

// ligar(caixa, P, { pl, dia, elo, situacao }) desenha dentro de `caixa` e cuida dos filtros e do clique. `P`, o
// `documentos.precedencias`.
function grafo() {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), L = 188, A = 58, DX = 236, DY = 72;
  function ligar(caixa, P, { pl, dia, elo, situacao }) {
    const por = new Map(P.itens.map((i) => [i.id, i])), ligados = new Set(P.itens.flatMap((i) => (i.deps.length ? [i.id, ...i.deps] : [])));
    let critico = false, tudo = false, release = "", sel = null;
    // quem não espera ninguém nem segura ninguém não tem o que mostrar no desenho
    const visiveis = () => {
      const m = new Set(P.itens.filter((i) => ligados.has(i.id) && (tudo || !i.concluida) && (!critico || i.critico) && (!release || i.release === release)).map((i) => i.id));
      // com o concluído escondido, fica quem já terminou e libera direto um item aberto; no filtro por release, também quem é de outra e ainda segura
      if (!tudo && !critico) for (const i of [...m]) for (const d of por.get(i).deps) if (!release || por.get(d).release === release || !por.get(d).concluida) m.add(d);
      return m;
    };
    function desenho() {
      const mostra = visiveis(), reais = [...mostra].map((x) => por.get(x)), ns = [...reais], niv = new Map(), dep = (i) => i.deps.filter((d) => mostra.has(d));
      if (!reais.length) return '<p class="geral">' + (critico ? "Não há caminho crítico: nenhum item aberto espera outro." : "Nenhum item aberto com precedência" + (release ? " na " + esc(release) : "") + ".") + "</p>";
      const N = (i) => { if (!niv.has(i.id)) { const ds = dep(i); niv.set(i.id, ds.length ? 1 + Math.max(...ds.map((d) => N(por.get(d)))) : 0); } return niv.get(i.id); };
      reais.forEach(N);
      // quem não espera ninguém fica encostado no primeiro que ele libera
      for (const i of reais) if (!dep(i).length) { const s = reais.filter((x) => x.deps.includes(i.id)); if (s.length) niv.set(i.id, Math.min(...s.map((x) => niv.get(x.id))) - 1); }
      // a seta que pula colunas passa por um ponto em cada uma, para não cruzar as caixas
      const rotas = [], ultimo = new Map(reais.map((i) => [i.id, []]));
      for (const i of reais) for (const d of dep(i)) {
        let a = d; const via = [];
        for (let l = niv.get(d) + 1; l < niv.get(i.id); l++) { const v = { id: "~" + d + ">" + i.id + "~" + l, deps: [a], v: true }; ns.push(v); niv.set(v.id, l); via.push(v); a = v.id; }
        rotas.push([por.get(d), via, i]); ultimo.get(i.id).push(a);
      }
      const cols = []; for (const i of ns) (cols[niv.get(i.id)] ??= []).push(i);
      for (let c = 0; c < cols.length; c++) cols[c] ??= [];
      cols.forEach((c) => c.sort((a, b) => !!b.critico - !!a.critico || a.id.localeCompare(b.id)));
      const pos = new Map(), ant = (i) => (i.v ? i.deps : ultimo.get(i.id)), dp = new Map(), marca = (c) => c.forEach((i, k) => pos.set(i.id, k));
      cols.forEach(marca); for (const i of ns) for (const d of ant(i)) dp.set(d, [...(dp.get(d) || []), i.id]);
      const med = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null), usa = (i, f) => med(f(i).map((x) => pos.get(x))) ?? pos.get(i.id), dps = (i) => dp.get(i.id) || [];
      for (let r = 0; r < 8; r++) for (const [cs, f] of [[cols, ant], [[...cols].reverse(), dps]]) for (const c of cs) { c.sort((a, b) => usa(a, f) - usa(b, f)); marca(c); }
      // cada coluna escolhe o topo que deixa as caixas perto de quem elas esperam
      const y = new Map(), mx = Math.max(1, ...cols.map((c) => c.length));
      cols.forEach((c) => { let livre = 0; c.forEach((i, k) => { const m = med(ant(i).filter((d) => y.has(d)).map((d) => y.get(d))), v = Math.max(livre, Math.min(m ?? k, mx - (c.length - k))); y.set(i.id, v); livre = v + 1; }); });
      const X = (i) => 16 + niv.get(i.id) * DX, Y = (i) => 14 + y.get(i.id) * DY, w = cols.length * DX - 16, h = mx * DY + 14, meio = A / 2;
      const setas = rotas.map(([a, via, i]) => {
        const cr = i.critico && a.critico, pt = [[X(a) + L, Y(a) + meio]];
        for (const v of via) pt.push([X(v), Y(v) + meio], [X(v) + L, Y(v) + meio]);
        pt.push([X(i) - 3, Y(i) + meio]);
        const d = pt.slice(1).reduce((s, [x2, y2], k) => { const [x1, y1] = pt[k]; return s + (k % 2 ? "L" + x2 + " " + y2 : "C" + (x1 + 24) + " " + y1 + " " + (x2 - 24) + " " + y2 + " " + x2 + " " + y2); }, "M" + pt[0].join(" "));
        return '<path class="' + (cr ? "cr" : "") + '" marker-end="url(#gf-p' + (cr ? "c" : "") + ')" data-a="' + esc(a.id) + '" data-b="' + esc(i.id) + '" d="' + d + '"/>';
      }).join("");
      const ponta = (id, t, c) => '<marker id="' + id + '" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="' + t + '" markerHeight="' + t + '" markerUnits="userSpaceOnUse" orient="auto"><path class="' + c + '" d="M0 0L8 4L0 8z"/></marker>';
      const no = (i) => '<button type="button" class="gf-no' + (i.concluida ? " ok" : i.critico ? " cr" : "") + (i.status === "em-andamento" ? " and" : "") + '" data-no="' + esc(i.id) + '" style="left:' + X(i) + "px;top:" + Y(i) + 'px" title="' + esc([i.id, i.titulo, situacao(i), i.tamanho && "tamanho " + i.tamanho, i.release, i.periodo].filter(Boolean).join(" · ")) + '"><b>' + esc(i.id.replace(/^[a-z]+-(?=[a-z]+-\d)/i, "")) + "<small>"
        + (i.concluida ? "✓ feito" : i.critico ? "sem folga" : i.folga == null ? "" : "folga " + pl(i.folga, "dia", "dias")) + "</small></b><span>" + esc(i.titulo) + "</span></button>";
      return '<div class="gf-rola" tabindex="0" role="region" aria-label="Precedência dos itens"><div class="gf" style="width:' + w + "px;height:" + h + 'px"><svg width="' + w + '" height="' + h + '" aria-hidden="true"><defs>' + ponta("gf-p", 7, "") + ponta("gf-pc", 10, "c") + "</defs>" + setas + "</svg>" + reais.map(no).join("") + "</div></div>";
    }
    const C = P.critico, geral = () => (C ? "<b>Caminho crítico: " + pl(C.itens, "item", "itens") + ", " + pl(C.dias, "dia", "dias") + " de trabalho em sequência.</b> Sozinho, terminaria em " + dia(C.fim) + ": o projeto não acaba antes disso. " : "Nenhum item aberto espera outro. ") + "Clique num item para ver o que ele espera e o que ele segura.";
    const abertas = [...new Set(P.itens.filter((i) => ligados.has(i.id) && !i.concluida).map((i) => i.release).filter(Boolean))].sort();
    caixa.innerHTML = '<header><h2>Precedência dos itens</h2><span>quem precisa terminar antes de quem</span><div class="dir">' + (abertas.length > 1 ? '<label class="campo">Release <select data-gf-r><option value="">todas</option>' + abertas.map((r) => "<option>" + esc(r) + "</option>").join("") + "</select></label>" : "")
      + (C ? '<button type="button" class="btn gf-bt" data-gf-c aria-pressed="false">Só o caminho crítico</button>' : "") + (P.itens.some((i) => i.concluida && ligados.has(i.id)) ? '<button type="button" class="btn gf-bt" data-gf-t aria-pressed="false">Mostrar tudo que já foi feito</button>' : "") + '</div></header><div data-gf-d></div><p class="frase" data-gf-f aria-live="polite"></p>';
    const area = caixa.querySelector("[data-gf-d]"), fala = caixa.querySelector("[data-gf-f]");
    const refaz = () => { sel = null; area.innerHTML = desenho(); fala.innerHTML = geral(); };
    refaz();
    caixa.addEventListener("change", (e) => { if (e.target.matches("[data-gf-r]")) { release = e.target.value; refaz(); } });
    caixa.addEventListener("click", (e) => {
      const b = e.target.closest(".gf-bt"), no = e.target.closest("[data-no]"), g = area.querySelector(".gf");
      if (b) { if (b.dataset.gfC != null) critico = !critico; else tudo = !tudo; b.setAttribute("aria-pressed", String(b.dataset.gfC != null ? critico : tudo)); return refaz(); }
      if (!g || !g.parentNode.contains(e.target)) return;
      g.querySelectorAll(".lig,.eu").forEach((x) => x.classList.remove("lig", "eu")); g.classList.remove("sel");
      if (!no || sel === no.dataset.no) { sel = null; fala.innerHTML = geral(); return; }
      sel = no.dataset.no;
      const antes = new Set(), depois = new Set(), sobe = (id) => { for (const d of por.get(id).deps) if (!antes.has(d)) { antes.add(d); sobe(d); } }, desce = (id) => { for (const x of P.itens) if (x.deps.includes(id) && !depois.has(x.id)) { depois.add(x.id); desce(x.id); } };
      sobe(sel); desce(sel);
      const S = new Set([sel, ...antes, ...depois]), i = por.get(sel), espera = i.deps.filter((d) => !por.get(d).concluida);
      g.classList.add("sel"); no.classList.add("eu");
      g.querySelectorAll("[data-no]").forEach((x) => { if (S.has(x.dataset.no)) x.classList.add("lig"); });
      g.querySelectorAll("path[data-a]").forEach((x) => { if (S.has(x.dataset.a) && S.has(x.dataset.b)) x.classList.add("lig"); });
      fala.innerHTML = "<b>" + elo(i.id) + " · " + esc(i.titulo) + "</b>: " + esc(situacao(i)) + (i.periodo && !i.concluida ? ", planejado para " + esc(i.periodo) : "") + ". " + (i.concluida || i.status === "em-andamento" && !espera.length ? "" : espera.length ? "Espera " + espera.map((d) => elo(d) + " (" + esc(por.get(d).titulo) + ")").join(" e ") + ". " : i.status === "impedida" ? "Não espera outro item, mas está impedido por algo de fora. " : "Pode começar: não espera ninguém. ")
        + (depois.size ? "Segura " + pl(depois.size, "item", "itens") + " depois dele." : "Não segura ninguém.") + (i.critico ? " <b>Está no caminho crítico: se atrasar, a sequência toda atrasa.</b>" : "");
    });
  }
  return { ligar };
}

/** O <script> do grafo: `window.sabiaGrafo` = { ligar }. */
export const scriptDoGrafo = () => `window.sabiaGrafo = (${grafo})();`;
