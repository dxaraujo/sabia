// `sabia roadmap`: o roadmap completo, a página gerencial de todas as equipes. Só lê: o `roadmap.md`, o backlog e as
// sprints de cada equipe na branch base dela, no remoto (`roadmapCompleto`), com a previsão pela vazão de cada uma. O
// Gantt é o da aba Roadmap do painel (`sabiaGantt`), um grupo por equipe num eixo comum; no topo, o resumo (em curso,
// atrasadas, em risco e o avanço de cada equipe) e os filtros por equipe, estado e tag. Servidor node:http próprio,
// sem ação nenhuma: cada carga lê de novo (o fetch do remoto vale por um minuto).
import http from "node:http";
import path from "node:path";
import { CSS, tema, AVE, SOL, LUA, PALETA, CERTO, esc, linksDaRede } from "./kanban.mjs";
import { CSS_TELAS } from "./telas.mjs";
import { CSS_GANTT, scriptDoGantt } from "./roadmap.mjs";
import { remotoDoProjeto, roadmapCompleto } from "./remoto.mjs";

// portas fixas, como as do painel (o tema fica guardado por origem), e outras que as dele, para os dois abrirem juntos
const PORTA = 4791, PORTA_REDE = 4781;

/** Os dados da página: o `roadmapCompleto` com o nome do projeto; a equipe sem nome (o projeto de uma equipe só)
 *  leva o do projeto. */
export function dadosDoRoadmapCompleto({ projeto = ".", exec, agora = new Date() } = {}) {
  const raiz = path.resolve(projeto), nome = path.basename(raiz), r = roadmapCompleto(raiz, remotoDoProjeto(raiz, exec), { hoje: agora.toISOString().slice(0, 10) });
  for (const e of r.equipes) e.nome ??= nome;
  return { versao: 1, projeto: nome, gerado_em: agora.toISOString(), ...r };
}

const CSS_PAGINA = `
body{overflow:auto}
main{padding:16px 20px 40px}
.filtros{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:0 0 14px}
.filtros .campo select{min-width:150px}
.filtros .conta{font-size:13px;color:var(--muted)}
.tela .tile .val .flag{vertical-align:middle}
`;

// A página no navegador: o resumo, os filtros e o Gantt, desenhados de novo a cada mudança de filtro.
function cliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), $ = (s) => document.querySelector(s);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const pl = (n, um, varios) => n + " " + (n === 1 ? um : varios);
  const EQ = D.equipes, sel = { equipe: $("#f-equipe"), estado: $("#f-estado"), tag: $("#f-tag") };
  const ESTADOS = { curso: (r) => !r.concluida_em && r.estado === "andamento", atrasada: (r) => r.prazo === "atrasada", risco: (r) => r.prazo === "em risco", futura: (r) => r.estado === "futura", concluida: (r) => !!r.concluida_em };
  // as tags da release (ou da sub-release) e as dos itens dela; a release com sub-releases leva também as das subs
  const subsDe = (r) => r.subs || [];
  const proprias = (r) => [...(r.tags || []), ...r.itens.flatMap((x) => x.tags || [])];
  const tagsDe = (r) => [...proprias(r), ...subsDe(r).flatMap(proprias)];
  const tags = [...new Set(EQ.flatMap((e) => (e.roadmap ? e.roadmap.releases.flatMap(tagsDe) : [])))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  sel.equipe.innerHTML = '<option value="">todas</option>' + EQ.map((e) => '<option value="' + esc(e.sigla ?? "") + '">' + esc(e.nome) + (e.sigla ? " (" + esc(e.sigla) + ")" : "") + "</option>").join("");
  sel.tag.innerHTML = '<option value="">todas</option>' + tags.map((t) => '<option value="' + esc(t) + '">' + esc(t) + "</option>").join("");
  sel.tag.closest("label").hidden = !tags.length;
  if (EQ.length < 2) sel.equipe.closest("label").hidden = true;
  const tile = (rot, val, sub) => '<div class="tile"><p class="rot">' + rot + '</p><p class="val">' + val + "</p>" + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>";
  const med = (p) => '<div class="med" role="img" aria-label="' + p + '%"><i style="width:' + p + '%"></i></div>';
  function desenhar() {
    const fe = sel.equipe.value, fs = sel.estado.value, ft = sel.tag.value;
    // a sub-release vale pela tag dela, da release dela ou dos itens dela; a release, pela dela, das subs ou dos itens.
    // A release fica quando ela vale ou uma sub-release dela vale; dentro, só as sub-releases que valem
    const est = (r) => !fs || ESTADOS[fs](r), temTag = (xs) => !ft || xs.includes(ft);
    const filtrar = (r) => {
      const subs = subsDe(r), naRelease = ft && (r.tags || []).includes(ft);
      const ficam = subs.filter((s) => (naRelease || temTag(proprias(s))) && (est(s) || (est(r) && !subs.some(est))));
      if (subs.length) return ficam.length || (est(r) && temTag(tagsDe(r))) ? [{ ...r, subs: ficam.length ? ficam : subs.filter((s) => naRelease || temTag(proprias(s))) }] : [];
      return est(r) && temTag(tagsDe(r)) ? [r] : [];
    };
    const eqs = EQ.filter((e) => !fe || (e.sigla ?? "") === fe);
    const todas = eqs.flatMap((e) => (e.roadmap ? e.roadmap.releases : [])), comSubs = todas.flatMap((r) => [r, ...subsDe(r)]);
    // o resumo é das equipes escolhidas, sem o filtro de estado e de tag; o avanço de cada uma é o da release em curso.
    // Em curso conta as releases de topo; atrasadas e em risco, também as sub-releases
    const conta = (f) => todas.filter(f).length, contaSub = (f) => comSubs.filter(f).length, soSub = (f) => comSubs.filter((r) => r.dentro_de && f(r)).length;
    const nSub = (f) => (soSub(f) ? (soSub(f) === 1 ? "1 delas sub-release" : soSub(f) + " delas sub-releases") : "");
    const avanco = eqs.map((e) => {
      const r = e.roadmap && (e.roadmap.releases.find((x) => x.marca === "em curso") || e.roadmap.releases.find((x) => !x.concluida_em));
      const p = r && r.total ? Math.round(100 * r.feitos / r.total) : 0, s = r && subsDe(r).find((x) => x.marca === "em curso");
      return '<div class="tile"><p class="rot">' + esc(e.nome) + (e.sigla ? " · " + esc(e.sigla) : "") + '</p><p class="val txt">' + (r ? esc(r.release) + (s ? " · " + esc(s.release) : "") + " <small>" + r.feitos + " de " + pl(r.total, "item", "itens") + "</small>" : "<small>" + (e.roadmap ? "nenhuma release aberta" : "sem roadmap.md") + "</small>") + "</p>"
        + (r && r.total ? med(p) : "") + (r && r.prazo ? '<p class="sub"><span class="flag ' + (r.prazo === "atrasada" ? "atrasada" : "risco") + '">' + esc(r.prazo) + "</span></p>" : "") + "</div>";
    });
    $("#resumo").innerHTML = '<section class="painel"><header><h2>Resumo</h2><span>' + pl(todas.length, "release", "releases") + " de " + pl(eqs.length, "equipe", "equipes") + '</span></header><div class="tiles">'
      + tile("Em curso", conta(ESTADOS.curso)) + tile("Atrasadas", contaSub(ESTADOS.atrasada), ["passou do Fim sem a conclusão", nSub(ESTADOS.atrasada)].filter(Boolean).join(" · ")) + tile("Em risco", contaSub(ESTADOS.risco), ["a previsão depois do Fim", nSub(ESTADOS.risco)].filter(Boolean).join(" · ")) + "</div></section>"
      + '<section class="painel"><header><h2>Avanço por equipe</h2><span>a release em curso de cada uma</span></header><div class="tiles">' + avanco.join("") + "</div></section>";
    const velhas = eqs.filter((e) => !e.atualizada), avisos = eqs.flatMap((e) => (e.roadmap ? e.roadmap.avisos.map((a) => [e, a]) : []));
    $("#avisos").innerHTML = velhas.length || avisos.length ? '<ul class="velhas">' + velhas.map((e) => '<li><span class="ponto atencao"></span><span><b>' + esc(e.nome) + "</b>: " + esc(e.motivo) + "</span></li>").join("")
      + avisos.map(([e, a]) => '<li><span class="ponto atencao"></span><span><b>' + esc(e.nome) + "</b>: " + esc(a) + "</span></li>").join("") + "</ul>" : "";
    const grupos = eqs.map((e) => ({ titulo: esc(e.nome) + (e.sigla ? "<small>" + esc(e.sigla) + (e.atualizada ? "" : " · não atualizada") + "</small>" : ""), chave: e.sigla || "eq",
      releases: e.roadmap ? e.roadmap.releases.flatMap(filtrar) : [], sprints: e.roadmap ? e.roadmap.sprints : [],
      nota: !e.roadmap ? "sem roadmap.md" : !e.roadmap.releases.length ? "o roadmap ainda não tem release" : fs || ft ? "nenhuma release com esse filtro" : null }));
    const n = grupos.reduce((s, g) => s + g.releases.length, 0);
    $("#conta").textContent = fs || ft ? pl(n, "release", "releases") + " no filtro" : "";
    const g = $("#gantt");
    g.innerHTML = window.sabiaGantt.html(grupos, { hoje: D.hoje, paraItem: null });
    window.sabiaGantt.ligar(g);
  }
  for (const s of Object.values(sel)) s.addEventListener("change", desenhar);
  desenhar();
}

/** A página: HTML único com o JSON embutido. */
export function paginaDoRoadmapCompleto(dados) {
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Roadmap completo · ${esc(dados.projeto)}</title>
<script>(${tema})()</script>
<style>${CSS}${CSS_TELAS}${CSS_GANTT}${CSS_PAGINA}</style>
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="onde">Roadmap completo<span>${esc(dados.projeto)} · só leitura</span></span>
  <div class="tema">
    <button type="button" class="modo-sw" role="switch" aria-checked="false" aria-label="Modo escuro" title="Claro ou escuro"><span class="trilha">${SOL}${LUA}</span><span class="botao">${SOL}${LUA}</span></button>
    <button type="button" class="tema-btn" popovertarget="temas" aria-label="Paleta" title="Paleta">${PALETA}</button>
    <div id="temas" popover role="menu" aria-label="Paleta">
      <button type="button" role="menuitemradio" data-v="sobria-sabia"><i class="sobria-sabia"></i>Sóbria${CERTO}</button>
      <button type="button" role="menuitemradio" data-v="sabia"><i class="sabia"></i>Sabiá${CERTO}</button>
    </div>
  </div>
</header>
<main><section class="tela" aria-label="Roadmap completo">
  <header class="cab-tela"><h1>Roadmap completo</h1><p class="resumo">As releases de todas as equipes, lidas da branch base de cada uma no remoto, com a previsão pela vazão das três últimas sprints fechadas de cada equipe. Hoje: ${esc(dados.hoje.split("-").reverse().join("/"))}.</p></header>
  <div id="resumo"></div>
  <div id="avisos"></div>
  <div class="filtros" role="group" aria-label="Filtros">
    <label class="campo">Equipe <select id="f-equipe" autocomplete="off"></select></label>
    <label class="campo">Estado <select id="f-estado" autocomplete="off"><option value="">todos</option><option value="curso">em curso</option><option value="atrasada">atrasadas</option><option value="risco">em risco</option><option value="futura">não começaram</option><option value="concluida">concluídas</option></select></label>
    <label class="campo">Tag <select id="f-tag" autocomplete="off"></select></label>
    <span class="conta" id="conta"></span>
  </div>
  <div id="gantt"></div>
</section></main>
<script type="application/json" id="dados">${JSON.stringify(dados).replace(/</g, "\\u003c")}</script>
<script>${scriptDoGantt()}</script>
<script>(${cliente})()</script>
</body>
</html>`;
}

/** O comando: sobe o servidor (só GET: `/` e `/dados.json`), escreve o link no log e devolve { url, urls, porta,
 *  host, fechar, fechou }. Sem porta pedida, a PORTA (na rede, a PORTA_REDE) e, ocupada, uma livre. */
export function abrirRoadmapCompleto({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora } = {}) {
  host ??= rede ? "0.0.0.0" : "127.0.0.1";
  const ler = () => dadosDoRoadmapCompleto({ projeto, exec, agora: agora ?? new Date() });
  const server = http.createServer((req, res) => {
    const fim = (codigo, corpo, tipo = "text/plain; charset=utf-8") => { res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store" }); res.end(corpo); };
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "só leitura: use GET");
    const url = new URL(req.url, "http://sabia").pathname;
    try {
      if (url === "/dados.json") return fim(200, JSON.stringify(ler(), null, 2), "application/json; charset=utf-8");
      if (url === "/" || url === "/index.html") return fim(200, paginaDoRoadmapCompleto(ler()), "text/html; charset=utf-8");
    } catch (e) { return fim(500, `sabia roadmap: ${e.message}`); }
    return fim(404, "não encontrado");
  });
  const pedida = Number.parseInt(porta, 10);
  return new Promise((resolve, reject) => {
    let fecharFechou;
    const fechou = new Promise((r) => { fecharFechou = r; });
    server.on("error", (e) => (e.code === "EADDRINUSE" && !pedida ? server.listen(0, host) : reject(e)));
    server.on("listening", () => {
      const { port } = server.address();
      server.on("close", fecharFechou);
      const url = `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}/`, daRede = host === "0.0.0.0" ? linksDaRede(port, exec) : { urls: [], dica: null };
      const link = (u) => (process.stdout.isTTY ? `\x1b]8;;${u}\x1b\\${u}\x1b]8;;\x1b\\` : u);
      log(`Roadmap completo do projeto ${path.basename(path.resolve(projeto))}, só leitura (Ctrl+C encerra):\n\n  ${link(url)}\n${daRede.urls.map((u) => `  ${link(u)}  (na rede)\n`).join("")}${daRede.dica ? `\n  ${daRede.dica}\n` : ""}`);
      resolve({ url, urls: daRede.urls, porta: port, host, fechou, fechar: () => { if (server.listening) { server.close(); server.closeAllConnections?.(); } else fecharFechou(); } });
    });
    // porta 0: uma livre (os testes)
    server.listen(porta === 0 ? 0 : pedida || (host === "0.0.0.0" ? PORTA_REDE : PORTA), host);
  });
}
