// O Gantt das releases: uma linha por release e sub-release, com a coluna dos nomes fixa e os meses rolando de lado. A
// barra vai do início ao fim (declarados ou calculados) e mostra a parte feita; a release dividida é um colchete sobre as
// sub-releases, sem datas. É o mesmo desenho na aba Roadmap do painel (com os períodos e os itens de cada release) e na
// página de todas as equipes (um grupo por equipe). O cálculo está no roadmap.mjs; aqui só se desenha.
export const CSS_GANTT = `
.flag{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:10px;font:600 11px/1 var(--body);white-space:nowrap;vertical-align:middle}
.flag.atrasada{background:color-mix(in srgb,var(--critico) 16%,var(--card));color:color-mix(in srgb,var(--critico) 75%,var(--title))}
.flag.risco{background:color-mix(in srgb,var(--atencao) 22%,var(--card));color:color-mix(in srgb,var(--atencao) 45%,var(--title))}
.g-leg{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;font-size:12px;line-height:18px;color:var(--ink)}
.g-leg span{display:inline-flex;align-items:center;gap:6px}
.g-leg svg{flex:none}
.gantt{position:relative;border-radius:8px;background:var(--mesa);overflow:clip}
.gantt.rola-x{padding-bottom:16px}
.gantt .g-tempo{position:absolute;left:300px;right:0;top:0;bottom:0;z-index:1;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:none}
.gantt .g-dentro{position:relative;overflow:clip}
.gantt .g-c0{box-sizing:border-box;width:300px;height:42px;padding:4px 10px;border-bottom:1px solid var(--suave-h);background:var(--mesa);box-shadow:1px 0 0 var(--suave-h);font:600 12px/16px var(--body);color:var(--title)}
.gantt .g-cab{box-sizing:border-box;position:relative;height:42px;border-bottom:1px solid var(--suave-h)}
.gantt .g-cab span{position:absolute;margin-left:4px;font-size:12px;line-height:16px;color:var(--muted);white-space:nowrap}
.gantt .g-cab .m{top:4px;font-weight:600;color:var(--title)}
.gantt .g-cab .s{top:22px;font-size:11px;font-variant-numeric:tabular-nums}
.gantt .g-cab .s.ag{margin-left:-1px;padding:0 5px;border-radius:999px;background:var(--brand);color:#fff}
.gantt .g-l{box-sizing:border-box;position:relative;min-height:46px;border-bottom:1px solid var(--suave)}
.gantt .g-rot{box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;width:300px;height:45px;padding:0 12px 0 10px;background:var(--mesa);box-shadow:1px 0 0 var(--suave-h)}
.gantt .g-sub .g-rot{padding-left:34px}
.gantt .g-nome{display:flex;align-items:center;gap:8px;min-width:0;padding:0;border:0;background:none;text-align:left;text-decoration:none;font:600 14px/18px var(--display);color:var(--title)}
.gantt .g-nome i{flex:none;width:14px;font-style:normal;font-size:11px;color:var(--muted)}
.gantt .g-nome[aria-expanded] i::before{content:"▸"}
.gantt .g-nome[aria-expanded="true"] i::before{content:"▾"}
.gantt a.g-nome:hover{text-decoration:underline}
.gantt .g-o{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:var(--muted)}
.gantt .g-nome:not(a)+.g-o{padding-left:22px}
.gantt .g-b{position:absolute;top:8px;min-width:10px;height:16px;border-radius:4px;background:color-mix(in srgb,var(--brand) 22%,var(--card));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--brand) 55%,transparent);overflow:hidden}
.gantt .g-b i{position:absolute;inset:0 auto 0 0;background:var(--brand)}
.gantt .g-b.ok{background:color-mix(in srgb,var(--bom,#2E8B57) 30%,var(--card));box-shadow:none}
.gantt .g-b.ok i{background:var(--bom,#2E8B57)}
.gantt .g-b.est{box-sizing:border-box;background:none;box-shadow:none;border:1.5px dashed color-mix(in srgb,var(--muted) 80%,transparent)}
.gantt .g-t{position:absolute;top:26px;z-index:3;background:var(--mesa);font-size:11px;line-height:15px;color:var(--muted);white-space:nowrap}
.gantt .g-t.sd{top:15px;left:14px;font-size:12px}
.gantt .g-soma{box-sizing:border-box;position:absolute;top:29px;min-width:10px;height:11px;border:2px solid var(--muted);border-bottom:0;border-radius:3px 3px 0 0}
.gantt .g-t.st{top:8px;z-index:4;margin:0 -5px;padding:0 5px;background:var(--mesa);color:var(--title)}
.gantt .g-v{position:absolute;top:0;bottom:0;width:0;border-left:1px solid var(--suave)}
.gantt .g-v.hj{z-index:1;border-color:var(--muted)}
.gantt .g-v.pz{z-index:2;border-left:2px solid var(--critico)}
.gantt .g-setas{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:visible}
.gantt .g-setas path{fill:none;stroke:var(--title);stroke-width:1.5}
.gantt .g-setas marker path{fill:var(--title);stroke:none}
.gantt .g-setas .al{stroke:transparent;stroke-width:12;pointer-events:stroke}
.gantt .g-it{box-sizing:border-box;position:relative;z-index:5;width:100%;padding:0 12px 14px 32px;background:var(--mesa)}
.gantt .g-it table{border-radius:8px;background:var(--card)}
.gantt .g-it p{margin:8px 0 0;font-size:13px;line-height:19px;color:var(--ink)}
.gantt .g-eq{display:flex;align-items:center;gap:10px;min-height:30px;height:30px;padding:0 10px;background:var(--raia);font:600 13px/18px var(--display);color:var(--title)}
.gantt .g-eq a{color:var(--title)}
.gantt .g-eq small{font:400 12px/18px var(--body);color:var(--muted);white-space:nowrap}
@media (max-width:640px){.gantt .g-c0,.gantt .g-rot{width:170px}.gantt .g-tempo{left:170px}.gantt .g-sub .g-rot{padding-left:22px}}
`;

// O Gantt no navegador. html(grupos, o) desenha; ligar(caixa) acerta as alturas e abre os itens da release no clique.
// `grupos`: [{ titulo, nota, prazo, href, releases, setas }] (um só, sem título, no painel da equipe). `o`: { hoje, periodos,
// detalhe }: os períodos (sprints ou semanas) do cabeçalho e a função que dá, em HTML, os itens da release.
function gantt() {
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10);
  const br = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => br(d).slice(0, 5);
  const FAROL = { verde: ["ok", "no prazo com 85% de chance"], amarelo: ["atencao", "no prazo só com 50% de chance"], vermelho: ["critico", "mais provável depois do Fim"] };
  const itens = (r) => r.feitos + " de " + r.total + (r.total === 1 ? " item" : " itens");
  // as datas da barra: a concluída acaba no dia da conclusão; a dividida abraça as sub-releases
  const datas = (r) => {
    if (r.subs && r.subs.length) { const v = r.subs.map(datas), a = v.map((x) => x[0]).filter(Boolean).sort()[0], b = v.map((x) => x[1]).filter(Boolean).sort().at(-1); return [a, b]; }
    return [r.inicio, r.concluida_em || r.fim];
  };
  const sinal = (r) => {
    if (r.concluida_em) return "";
    const f = r.previsao && FAROL[r.previsao.farol] || (r.prazo === "atrasada" ? ["critico", "passou do Fim sem a conclusão"] : null);
    return f ? ' <span class="ponto ' + f[0] + '" title="' + esc(f[1]) + '"></span>' : "";
  };
  const amostra = (x) => '<svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true">' + x + "</svg>";
  function legenda(grupos) {
    const rs = grupos.flatMap((g) => g.releases), folhas = rs.flatMap((r) => (r.subs && r.subs.length ? r.subs : [r]));
    return '<p class="g-leg"><span>' + amostra('<rect width="26" height="10" rx="3" fill="var(--bom,#2E8B57)"/>') + "concluída</span><span>" + amostra('<rect width="26" height="10" rx="3" fill="color-mix(in srgb,var(--brand) 24%,var(--card))"/><rect width="13" height="10" rx="3" fill="var(--brand)"/>') + "aberta, com a parte feita</span>"
      + (folhas.some((r) => !r.total) ? "<span>" + amostra('<rect x="1" y="1" width="24" height="8" rx="3" fill="none" stroke="var(--muted)" stroke-dasharray="3 2"/>') + "ainda sem itens divididos</span>" : "")
      + (grupos.some((g) => g.prazo) ? "<span>" + amostra('<line x1="13" x2="13" y1="0" y2="10" stroke="var(--critico)" stroke-width="2"/>') + "prazo</span>" : "")
      + (grupos.some((g) => g.setas && g.setas.length) ? "<span>" + amostra('<path d="M1 5H20" stroke="var(--title)" stroke-width="1.5"/><path d="M19 1L26 5L19 9z" fill="var(--title)"/>') + "espera a outra terminar</span>" : "")
      + (rs.some((r) => r.subs && r.subs.length) ? "<span>" + amostra('<path d="M1 10V2H25V10" fill="none" stroke="var(--muted)" stroke-width="2"/>') + "soma das sub-releases</span>" : "") + "</p>";
  }
  function html(grupos, { hoje, periodos = [], detalhe = null } = {}) {
    const todas = grupos.flatMap((g) => g.releases.flatMap((r) => [r, ...(r.subs || [])])), ds = [hoje, ...todas.flatMap(datas), ...grupos.map((g) => g.prazo)].filter(Boolean).sort();
    // com períodos, o eixo vai do primeiro ao último; sem eles, do mês da primeira release ao da última, com folga
    const de = periodos.length ? [periodos[0].inicio, ds[0]].sort()[0] : ds[0].slice(0, 8) + "01", ate = [ds.at(-1), periodos.length ? periodos.at(-1).fim : mais(ds.at(-1), 28)].sort().at(-1);
    const total = dias(de, ate) + 1, X = (d) => 100 * Math.max(0, Math.min(total, dias(de, d))) / total, em = (d) => X(d).toFixed(3) + "%";
    const meses = []; for (let m = de.slice(0, 7); m <= ate.slice(0, 7);) { meses.push(m); const [a, k] = m.split("-").map(Number); m = k === 12 ? a + 1 + "-01" : a + "-" + String(k + 1).padStart(2, "0"); }
    const largura = Math.max(760, meses.length * 64), agora = periodos.findIndex((p) => hoje >= p.inicio && hoje <= p.fim), passo = Math.max(1, Math.ceil(periodos.length * 34 / largura));
    // o primeiro mês, quando o eixo começa quase no fim dele, cede o lugar ao seguinte, que leva o ano
    const corta = meses.length > 1 && X(meses[1] + "-01") < 9, anoEm = corta ? 1 : 0;
    const cab = '<div class="g-cab">' + meses.map((m, k) => ((k === 0 && corta) || (k && X(m + "-01") > 97) ? "" : '<span class="m" style="left:' + (k ? em(m + "-01") : "0%") + '">' + MES[+m.slice(5) - 1] + (k === anoEm || m.endsWith("-01") ? " " + m.slice(0, 4) : "") + "</span>")).join("")
      + (periodos.length ? periodos.map((p, k) => ((k - Math.max(0, agora)) % passo || X(p.inicio) > 97 ? "" : '<span class="s' + (k === agora ? " ag" : "") + '" style="left:' + em(p.inicio) + '" title="' + esc(p.longo + (k === agora ? " · agora" : "")) + '">' + esc(p.nome) + "</span>")).join("") : '<span class="s" style="left:' + em(hoje) + '">hoje</span>') + "</div>";
    const vert = meses.slice(1).map((m) => '<i class="g-v" style="left:' + em(m + "-01") + '"></i>').join("") + '<i class="g-v hj" style="left:' + em(hoje) + '" title="hoje"></i>';
    const esq = [], dir = [];
    for (const [ng, g] of grupos.entries()) {
      const fundo = vert + (g.prazo ? '<i class="g-v pz" style="left:' + em(g.prazo) + '" title="prazo ' + br(g.prazo) + '"></i>' : "");
      if (g.titulo) { esq.push('<div class="g-l g-eq">' + g.titulo + (g.nota ? "<small>" + esc(g.nota) + "</small>" : "") + "</div>"); dir.push('<div class="g-l g-eq">' + fundo + "</div>"); }
      for (const [r, sub] of g.releases.flatMap((r) => [[r, false], ...(r.subs || []).map((s) => [s, true])])) {
        const dividida = !!(r.subs && r.subs.length), obj = (r.objetivos || []).join(" · "), [ini, fim] = datas(r), abre = detalhe && !dividida, nome = esc(r.release) + sinal(r);
        esq.push('<div class="g-l' + (sub ? " g-sub" : "") + '" data-release="' + esc(r.release) + '"><div class="g-rot">' + (g.href ? '<a class="g-nome" href="' + esc(g.href) + '">' + nome + "</a>" : abre ? '<button type="button" class="g-nome" aria-expanded="false"><i></i>' + nome + "</button>" : '<span class="g-nome"><i></i>' + nome + "</span>")
          + '<span class="g-o" title="' + esc(obj) + '">' + esc(obj || "sem objetivos") + "</span></div>" + (abre ? '<div class="g-it" hidden>' + detalhe(r) + "</div>" : "") + "</div>");
        const quanto = r.total ? itens(r) : "", noFim = fim && X(fim) > 72, lado = noFim ? "right:" + (100 - X(fim)).toFixed(3) + "%" : "left:" + (ini ? em(ini) : 0), faixa = ini && fim ? "left:" + em(ini) + ";width:" + (X(fim) - X(ini)).toFixed(3) + "%" : "";
        dir.push('<div class="g-l" data-g="' + ng + '" data-de="' + esc(r.release) + '">' + fundo + (!faixa ? '<span class="g-t sd">' + [quanto, r.calculada || dividida ? "ainda sem datas" : "sem datas: declare o início e o fim"].filter(Boolean).join(" · ") + "</span>"
          : dividida ? '<span class="g-soma" style="' + faixa + '"></span><span class="g-t st" style="' + lado + '">' + esc([r.release, quanto].filter(Boolean).join(" · ")) + "</span>"
          : '<span class="g-b' + (r.concluida_em ? " ok" : !r.total ? " est" : "") + '" style="' + faixa + '" title="' + esc([r.release + ": " + br(ini) + " → " + br(fim), quanto, r.previsao ? "previsão " + (r.previsao.aproximada ? "≈ " : "") + br(r.previsao.p85) + ", com 85% de chance" : ""].filter(Boolean).join(" · ")) + '"><i style="width:' + (r.total ? 100 * r.feitos / r.total : 0) + '%"></i></span>'
            + '<span class="g-t" style="' + lado + '">' + (r.concluida_em ? "concluída em " + dia(r.concluida_em) : [quanto, dia(ini) + " → " + dia(fim)].filter(Boolean).join(" · ")) + "</span>") + "</div>");
      }
    }
    const setas = grupos.flatMap((g, ng) => (g.setas || []).map((s) => ({ ...s, g: ng })));
    return '<div class="gantt"' + (setas.length ? ' data-setas="' + esc(JSON.stringify(setas)) + '"' : "") + '><div class="g-c0">Release</div>' + esq.join("") + '<div class="g-tempo" tabindex="0" role="region" aria-label="Período das releases"><div class="g-dentro" style="min-width:' + largura + 'px">' + cab + dir.join("") + "</div></div></div>";
  }
  function ligar(caixa) {
    const g = caixa.querySelector(".gantt");
    if (!g) return;
    const tempo = g.querySelector(".g-tempo"), hj = g.querySelector(".g-v.hj"), dentro = g.querySelector(".g-dentro"), setas = JSON.parse(g.dataset.setas || "[]");
    // do fim de uma barra ao começo da outra; quando a segunda começa antes, a seta desce ao lado e volta
    const ligarSetas = () => {
      const sv = dentro.querySelector(".g-setas");
      if (sv) sv.remove();
      const barra = (s, nome) => [...dentro.querySelectorAll('.g-l[data-g="' + s.g + '"]')].filter((l) => l.dataset.de === nome).map((l) => { const b = l.querySelector(".g-b,.g-soma"); return b && { ini: b.offsetLeft, fim: b.offsetLeft + b.offsetWidth, topo: l.offsetTop + b.offsetTop, meio: l.offsetTop + b.offsetTop + (b.className === "g-soma" ? 2 : 8), soma: b.className === "g-soma" }; })[0];
      const ds = setas.map((s) => {
        const a = barra(s, s.de), b = barra(s, s.para);
        if (!a || !b) return "";
        const desce = b.topo > a.topo, y1 = a.meio, y2 = desce ? b.topo - 1 : b.topo + (b.soma ? 11 : 17), xm = b.ini + 9, d = a.fim <= xm ? "M" + a.fim + " " + y1 + "H" + xm + "V" + y2 : "M" + a.fim + " " + y1 + "h9V" + (desce ? y2 - 8 : y2 + 8) + "H" + xm + "V" + y2;
        return '<path marker-end="url(#g-ponta)" d="' + d + '"/><path class="al" d="' + d + '"><title>' + esc(s.para + " espera " + s.de + (s.itens.length ? ": " + s.itens.map(([p, q]) => q + " espera " + p).join(" · ") : "")) + "</title></path>";
      }).join("");
      if (ds) dentro.insertAdjacentHTML("beforeend", '<svg class="g-setas" width="' + dentro.offsetWidth + '" height="' + dentro.offsetHeight + '" aria-hidden="true"><defs><marker id="g-ponta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs>' + ds + "</svg>");
    };
    // cada linha do tempo tem a altura da linha do nome, com os itens abertos ou não
    const acertar = () => {
      g.classList.toggle("rola-x", tempo.scrollWidth > tempo.clientWidth + 1);
      const alt = [...g.querySelectorAll(":scope > .g-l")].map((l) => l.getBoundingClientRect().height);
      tempo.querySelectorAll(".g-l").forEach((l, k) => { l.style.height = alt[k] + "px"; });
      if (setas.length) ligarSetas();
    };
    acertar();
    // quando não cabe, abre com o dia de hoje à vista
    if (hj && tempo.scrollWidth > tempo.clientWidth) tempo.scrollLeft = Math.max(0, hj.offsetLeft - tempo.clientWidth / 2);
    if (window.ResizeObserver) new ResizeObserver(acertar).observe(g);
    g.addEventListener("click", (e) => {
      const b = e.target.closest("button.g-nome");
      if (!b) return;
      const aberto = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(aberto));
      b.closest(".g-l").querySelector(".g-it").hidden = !aberto;
      acertar();
    });
  }
  return { html, ligar, legenda };
}

/** O <script> do Gantt: `window.sabiaGantt` = { html, ligar, legenda }. */
export const scriptDoGantt = () => `window.sabiaGantt = (${gantt})();`;
