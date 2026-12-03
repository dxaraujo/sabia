// As telas de documentação da página do quadro (`sabia painel`) (Equipe, Acordos, Entregas, Roadmap, Métricas, Regras
// aprendidas, Documentos e Projeto) e as abas que trocam entre elas e o quadro. Tudo aqui só mostra: os dados vêm de
// `documentos.mjs`, embutidos em `documentos` no JSON da página. Sem eles (ou sem nenhum arquivo), as abas não aparecem
// e a página é só o quadro. O desenho é o do protótipo `docs/prototipos/kanban-documentos.html`: a linha da fonte no
// topo de cada tela, o painel com os cartões de número, os blocos que abrem e fecham e, na Documentos, o leitor das
// atas e do glossário.
export const CSS_TELAS = `
/* as abas: o quadro e as telas de documentação; a barra e a faixa da sprint são do quadro e somem nas outras telas */
:root{--bom:#2E8B57}
:root[data-modo="escuro"]{--bom:#5CC08B}
.bom-s{--cor:var(--bom)}
.abas{display:flex;align-items:center;gap:2px;padding:0 20px;overflow-x:auto;box-shadow:inset 0 -1px 0 var(--suave)}
.abas a{padding:8px 12px 9px;border-radius:var(--r-sm) var(--r-sm) 0 0;font:500 13px/18px var(--body);color:var(--title);text-decoration:none;white-space:nowrap}
.abas a.n2{color:var(--muted);font-weight:400}
.abas i{flex:none;width:1px;height:16px;margin:0 8px;background:var(--suave-h)}
.abas a:hover{background:var(--suave)}
.abas a[aria-current="page"]{color:var(--title);font-weight:600;box-shadow:inset 0 -3px 0 var(--yellow)}
:root:not([data-tela="quadro"]) :is(#ciclo,.barra,#quadro,#lista){display:none!important}
:root[data-tela="quadro"] #telas{display:none}
#telas{padding-top:16px}
/* a tela ocupa 10/12 da largura; na janela estreita, toda ela */
.tela{width:83.333%;min-width:min(100%,1040px);margin:0 auto}
/* o resto vale só dentro da tela: as páginas da review e da retrospectiva levam este CSS pelas abas e têm o painel,
   os cartões e os selos delas */
.tela .bloco{max-width:none;margin-inline:0}
.tela .bloco summary b.ok{color:var(--bom)}
.tela .bloco summary b.nok{color:var(--critico)}
.tela td.tit small{display:block;font-weight:400;color:var(--muted)}
.tela :is(.duas,.doc) td.tit{min-width:0}
.tela a.item{font:600 12px/18px var(--mono)}
.tela .em-curso{--cor:var(--brand)}
.tela .neutro{--cor:var(--suave-h)}
.tela .geral{color:var(--muted)}
.tela .fonte{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:0 0 12px;font-size:13px;color:var(--title)}
.tela .fonte>span:not(.ja){font:600 11px/16px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.tela .fonte>span:not(.ja):not(:first-child){margin-left:10px}
.tela .ja{display:inline-block;margin-left:8px;padding:0 7px;border-radius:999px;background:var(--suave);color:var(--muted);font:500 12px/18px var(--body)}
/* o painel e os cartões de número: os da retrospectiva */
.tela .painel{margin:0 0 14px;padding:10px 8px 8px;border-radius:var(--r);background:var(--raia)}
.tela .painel>header{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:0 6px 8px}
.tela .painel>header h2{font-size:14px;line-height:20px}
.tela .painel>header span{font-size:13px;color:var(--muted)}
.tela .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}
.tela .tile{display:flex;flex-direction:column;gap:2px;min-width:0;padding:12px 14px;border-radius:8px;background:var(--card);box-shadow:var(--sombra)}
.tela .tile .rot{font:600 12px/16px var(--body);color:var(--muted)}
.tela .tile .val{font:600 26px/32px var(--display);color:var(--title);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.tela .tile .val small{font:500 12px/16px var(--body);color:var(--muted)}
.tela .tile .sub{margin-top:auto;padding-top:4px;font-size:12px;line-height:16px;color:var(--muted)}
.tela .med{height:6px;margin:4px 0 2px;border-radius:3px;background:var(--suave);overflow:hidden}
.tela .med i{display:block;height:100%;border-radius:3px;background:var(--blue)}
.tela .med.cheio i{background:var(--atencao)}
.tela .med.estourado i{background:var(--critico)}
.tela .estado{display:flex;align-items:baseline;gap:6px;font:600 12px/16px var(--body);color:var(--title)}
.tela .trab{display:grid;gap:8px;margin-top:8px;padding:10px 14px 12px;border-radius:8px;background:var(--card);box-shadow:var(--sombra)}
.tela .trab-l{display:grid;grid-template-columns:128px minmax(80px,1fr) 80px 110px;gap:12px;align-items:center;font-size:13px;line-height:18px}
.tela .trab-l b{font-weight:500;color:var(--title)}
.tela .trab-n{text-align:right;color:var(--title);font-variant-numeric:tabular-nums;white-space:nowrap}
.tela .cab-l,.tela .cab-l .trab-n{font-size:12px;font-weight:600;color:var(--muted)}
.tela .pilha{display:flex;gap:2px;height:14px}
.tela .pilha i{display:block;min-width:4px;border-radius:3px}
.tela :is(.pilha,.leg) .p{background:var(--blue)}
.tela :is(.pilha,.leg) .d{background:color-mix(in srgb,var(--blue) 42%,var(--card))}
.tela :is(.pilha,.leg) .a{background:var(--suave-h)}
.tela .leg{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-weight:500}
.tela .leg i{width:10px;height:10px;border-radius:3px}
.tela .leg i:not(:first-child){margin-left:8px}
.tela .selo{display:inline-block;min-width:0;padding:2px 9px;border-radius:var(--r-sm);background:color-mix(in srgb,var(--g,var(--brand)) 20%,var(--card));color:color-mix(in srgb,var(--g,var(--brand)) 62%,var(--title));font:600 12px/18px var(--body);text-align:left}
.tela .selo:is([data-p="produto"],[data-p="cor"]){--g:var(--orange)}
.tela .selo:is([data-p="especificador"],[data-p="epi"]){--g:var(--epico)}
.tela .selo[data-p="ate"]{--g:var(--sust)}
.tela .av{display:inline-grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--suave);color:var(--title);font:600 13px/1 var(--display);font-style:normal}
.tela .duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:0 14px;align-items:start}
.tela .barra-i{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px}
.tela .conta{font:400 13px/20px var(--body);color:var(--muted)}
/* equipe: um cartão por pessoa e a linha do tempo das ausências */
.tela .pessoas{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-bottom:14px}
.tela .pessoa{display:grid;gap:10px;align-content:start;padding:14px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.tela .pessoa.inativa{opacity:.6}
.tela .pessoa header{display:flex;align-items:center;gap:10px}
.tela .pessoa header div{flex:1;min-width:0}
.tela .pessoa h3{font-size:15px;line-height:20px;overflow-wrap:anywhere}
.tela .papeis{display:flex;flex-wrap:wrap;gap:4px}
.tela .pessoa dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:13px}
.tela .pessoa dt{color:var(--muted)}
.tela .pessoa dd{margin:0;text-align:right;color:var(--title)}
.tela .tempo{display:grid;gap:6px;padding:12px 14px}
.tela .tempo-l{display:grid;grid-template-columns:110px 1fr;gap:12px;align-items:center;font-size:13px;color:var(--title)}
.tela .semanas{display:grid;grid-template-columns:repeat(6,1fr);font-size:12px;color:var(--muted)}
.tela .semanas i{font-style:normal;padding-left:4px;box-shadow:inset 1px 0 0 var(--suave-h)}
.tela .faixa-t{position:relative;height:18px;border-radius:4px;background:var(--suave);overflow:hidden}
.tela .faixa-t i{position:absolute;top:3px;bottom:3px;min-width:6px;border-radius:3px;background:var(--atencao)}
.tela .faixa-t b{position:absolute;top:0;bottom:0;display:grid;place-items:center;border-radius:4px;background:var(--suave-h);font:500 11px/1 var(--body);color:var(--muted);white-space:nowrap;overflow:hidden}
.tela .tempo-l.sprints .faixa-t{background:none}
.tela .check{list-style:none;margin:0;padding:6px 14px 10px;font-size:13px;color:var(--title)}
.tela .check li{display:flex;align-items:center;gap:8px;padding:5px 0}
.tela :is(.check,.aprov) svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--bom);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
/* roadmap: um bloco por release, com o avanço das fatias dos épicos */
.tela .release{margin-bottom:14px;padding:12px 8px 8px;border-radius:var(--r);background:var(--raia)}
.tela .release>header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:0 6px}
.tela .release>header h2{font-size:15px;line-height:20px}
.tela .prev{margin-left:auto;font-size:13px;color:var(--muted)}
.tela .rel-med{display:flex;align-items:center;gap:10px;padding:6px 6px 10px;font-size:12px;color:var(--muted)}
.tela .rel-med .med{flex:1;max-width:420px}
.tela .release .rola{margin:0}
.tela td.prog{width:200px}
.tela td.prog .med{display:inline-block;width:110px;margin:0 8px 0 0;vertical-align:middle}
/* entregas: as notas de cada sprint */
.tela .notas{padding:6px 16px 14px;font-size:13px;color:var(--title)}
.tela .notas h3{margin-top:10px}
.tela .notas ul{margin:6px 0 0;padding-left:18px}
.tela .notas li{margin-top:4px}
.tela .notas small{margin-left:6px;color:var(--muted);font-family:var(--mono);font-size:12px}
.tela .notas small a{color:inherit}
.tela .elos{margin-top:14px;padding-top:10px;border-top:1px solid var(--mesa)}
/* documentos: o aviso, o índice dos itens, a árvore e o arquivo desenhado */
.tela .aviso-doc{margin:0 0 12px;padding:10px 14px;border-radius:var(--r);background:color-mix(in srgb,var(--brand) 12%,var(--raia));box-shadow:inset 3px 0 0 var(--brand);font-size:13px;color:var(--title)}
.tela .chip{display:inline-block;margin:0 4px 2px 0;padding:1px 9px;border-radius:999px;background:var(--suave);font:500 12px/20px var(--body);text-decoration:none;white-space:nowrap}
.tela a.chip:hover{background:var(--suave-h)}
.tela .chip.sem-doc{background:none;box-shadow:inset 0 0 0 1px var(--suave-h);color:var(--muted);opacity:.7}
.tela .leitor{display:grid;grid-template-columns:260px minmax(0,1fr);gap:12px;align-items:start}
.tela .arvore{display:grid;gap:2px;padding:8px;border-radius:var(--r);background:var(--raia)}
.tela .arvore h3{padding:8px 8px 4px;font:600 11px/16px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.tela .arvore button{display:block;padding:7px 10px;border:0;border-radius:var(--r-sm);background:none;text-align:left;font:500 13px/18px var(--body);color:var(--title)}
.tela .arvore button small{display:block;font:400 12px/16px var(--body);color:var(--muted)}
.tela .arvore button:hover{background:var(--suave)}
.tela .arvore button[aria-current="true"]{background:var(--card);box-shadow:var(--sombra)}
.tela .doc{padding:16px 24px 24px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra);color:var(--ink)}
.tela .doc>header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--mesa)}
.tela .doc>header code{margin-left:auto;overflow-wrap:anywhere}
.tela .aprov{display:inline-flex;align-items:center;gap:6px;font:600 12px/16px var(--body);color:var(--title)}
.tela .doc h1{font-size:22px;line-height:28px}
.tela .doc h2{margin:18px 0 6px;font-size:15px;line-height:20px}
.tela .doc :is(p,ul){max-width:76ch;font-size:14px;line-height:22px}
.tela .doc ul{margin:0;padding-left:20px}
.tela .doc small{color:var(--muted)}
.tela .doc table{margin-top:4px}
.tela .doc :is(td,th){padding-left:0}
@media (max-width:820px){.abas{padding-inline:12px}.tela .leitor{grid-template-columns:1fr}.tela .tempo-l{grid-template-columns:96px 1fr}.tela .prev{margin-left:0}}
@media (max-width:720px){.tela .trab-l{grid-template-columns:1fr 1fr}.tela .trab-l :is(.pilha,.leg){grid-column:1/-1;order:3}}
`;

/** O cliente das telas: desenha as abas e, a cada troca (o `#<tela>` do endereço), a tela pedida. O quadro é a tela
 *  inicial e segue com o cliente dele. */
export function telasCliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), Q = D.quadro, DOC = D.documentos, raiz = document.documentElement;
  const $ = (s) => document.querySelector(s);
  if (!DOC) return;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // o item que o backlog conhece ganha o link para a página dele
  const CARD = new Map(Q.itens.map((c) => [c.id, c])), paraItem = (id) => "/item/" + encodeURIComponent(id);
  const elo = (id, cls, texto) => (CARD.has(id) ? "<a" + (cls ? ' class="' + cls + '"' : "") + ' href="' + paraItem(id) + '">' + esc(texto || id) + "</a>" : esc(texto || id));
  // o texto do .md numa linha: escapado, com o **negrito**, o `código` e os ids de item
  const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\b[A-Z]{2,3}-\d{1,5}\b(?![^<]*<\/code>)/g, (m) => elo(m, "item"));
  const dataBr = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => dataBr(d).slice(0, 5);
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10);
  const n = (x) => (x == null ? "—" : String(x).replace(".", ","));
  const pl = (q, um, muitos) => n(q) + " " + (q === 1 ? um : muitos), emDias = (x) => (x == null ? "—" : pl(x, "dia", "dias"));
  const SETA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>', CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  // a linha do topo de cada tela: de onde vem o que ela mostra e quem muda (`quem` já vem em HTML)
  const fonte = (arquivo, quem) => '<p class="fonte"><span>Fonte</span><code>' + esc(arquivo) + "</code><span>Quem altera</span>" + quem + '<span class="ja">só leitura</span></p>';
  // o bloco que abre e fecha: o título, a conta ao lado dele e a nota (`nota` e `corpo` já vêm em HTML)
  const bloco = (titulo, conta, nota, corpo, aberto) => '<details class="bloco"' + (aberto === false ? "" : " open") + "><summary>" + SETA + "<h2>" + esc(titulo) + "</h2>" + (conta == null || conta === "" ? "" : '<span class="n">' + esc(conta) + "</span>")
    + (nota ? "<span>" + nota + "</span>" : "") + '</summary><div class="rola">' + corpo + "</div></details>";
  const nada = (texto) => '<p class="nada">' + texto + "</p>";
  const ponto = (nivel) => '<span class="ponto ' + nivel + '"></span>';
  const med = (p, cls) => '<div class="med ' + (cls || "") + '" role="img" aria-label="' + p + '%"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  // o painel e os cartões de número: o rótulo, o valor, a barra, o estado (`[nível, texto]`) e a linha de baixo
  const tile = (rot, val, sub, o) => '<div class="tile"><p class="rot">' + rot + '</p><p class="val">' + val + "</p>" + (o && o.med != null ? med(o.med, o.cls) : "") + (o && o.estado ? '<p class="estado">' + ponto(o.estado[0]) + o.estado[1] + "</p>" : "")
    + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>";
  const painel = (titulo, nota, tiles, depois) => '<section class="painel"><header><h2>' + esc(titulo) + "</h2>" + (nota ? "<span>" + nota + "</span>" : "") + '</header><div class="tiles">' + tiles.join("") + "</div>" + (depois || "") + "</section>";
  const SP = DOC.sprint, M = DOC.metricas;
  // a situação do item como o quadro a chama: o nome da raia ou, sem raia, a situação
  const situacao = (c) => (Q.situacoes || {})[c.status] || (Q.colunas.find((x) => x.id === c.coluna) || {}).nome || c.status || "";
  // a chave da sprint sem o ano, quando todas são do mesmo
  const umAno = new Set((M ? M.sprints : []).map((s) => s.chave.slice(0, 4))).size <= 1, curta = (c) => (umAno ? c.replace(/^\d{4}\//, "") : c);
  // a sprint das entregas na tela Métricas (a escolhida ou a mais nova com entrega) e o documento aberto na tela Documentos
  let sprintM = null, docAberto = null;

  const TELA = {
    equipe() {
      const E = DOC.equipe, C = DOC.capacidade, NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id));
      const topo = fonte(DOC.arquivos.equipe, "<code>sa-planejamento.inicial</code> (rever a equipe)");
      if (!E.length) return topo + nada("O <code>" + esc(DOC.arquivos.equipe) + "</code> não tem ninguém em <code>membros</code>: a <code>sa-planejamento.inicial</code> cadastra a equipe.");
      const iniciais = (x) => { const p = String(x).trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
      const periodo = (a) => (a.inicio === a.fim ? dia(a.inicio) : dia(a.inicio) + " → " + dia(a.fim)), papeis = (m) => ["desenvolvedor", "especificador", "produto"].filter((p) => m[p]);
      const emCurso = (m) => Q.itens.filter((c) => c.responsavel && c.responsavel === m.usuario && NO_GRUPO.has(c.coluna)).length;
      // a capacidade: as pessoas e as horas são do arquivo; as ausências, as que caem na sprint atual
      const capacidade = painel("Capacidade da sprint atual", SP ? esc(SP.chave) + " · " + dia(SP.inicio) + " → " + dia(SP.fim) : "sem sprint: a <code>sa-planejamento.sprint</code> planeja a primeira", [
        tile("Pessoas ativas", C.ativos, C.inativos ? pl(C.inativos, "inativa (não some", "inativas (não somem") + " do histórico)" : "ninguém inativo"),
        tile("Horas por semana", n(C.horas.total) + " <small>h</small>", "desenvolvimento " + n(C.horas.desenvolvimento) + " · especificação " + n(C.horas["especificação"]) + " · produto " + n(C.horas.produto)),
        tile("Ausências na sprint", SP ? C.dias_ausentes + " <small>" + (C.dias_ausentes === 1 ? "dia" : "dias") + "</small>" : "—",
          !SP ? "sem sprint" : C.ausencias.length ? C.ausencias.map((a) => esc(a.nome) + (a.inicio === a.fim ? " em " + dia(a.inicio) : " de " + dia(a.inicio) + " a " + dia(a.fim))).join(" · ") : "ninguém fora nesta sprint"),
        tile("Quem decide", C.decide.length ? C.decide.map(esc).join(" · ") : "—", C.decide.length ? "produto: ordena o backlog, aprova pitch, PRD e ficha" : "ninguém ativo com o papel <code>produto</code>")]);
      const ausencias = (m) => { const prox = m.ausencias.filter((a) => a.fim >= DOC.hoje).sort((a, b) => a.inicio.localeCompare(b.inicio));
        return prox.length ? prox.map((a) => periodo(a) + (a.inicio === a.fim ? " (1 dia)" : "")).join(" · ") : "—"; };
      const pessoa = (m) => { const q = m.ativo ? emCurso(m) : 0; return '<article class="pessoa' + (m.ativo ? "" : " inativa") + '"><header><i class="av">' + esc(iniciais(m.nome)) + "</i><div><h3>" + esc(m.nome) + "</h3>" + (m.usuario ? "<code>" + esc(m.usuario) + "</code>" : "") + "</div>"
        + (m.ativo ? "" : '<span class="ja">inativa</span>') + '</header><p class="papeis">' + (papeis(m).map((p) => '<span class="selo" data-p="' + p + '">' + p + "</span>").join("") || '<span class="geral">sem papel marcado</span>') + "</p>"
        + "<dl><dt>Horas por semana</dt><dd>" + (m.horas_semana != null ? n(m.horas_semana) + " h" : "—") + "</dd><dt>Ausências</dt><dd>" + ausencias(m) + "</dd>" + (m.elm_login ? "<dt>Login do ELM</dt><dd><code>" + esc(m.elm_login) + "</code></dd>" : "")
        + "<dt>Em andamento agora</dt><dd>" + (!m.ativo ? "—" : q ? '<a href="#quadro">' + pl(q, "item", "itens") + " no quadro</a>" : "nada puxado") + "</dd></dl></article>"; };
      // a linha do tempo: seis semanas a partir do início da sprint em curso (sem ela, de hoje), com as sprints que o projeto já tem
      const de = SP && SP.fim >= DOC.hoje ? SP.inicio : DOC.hoje, JANELA = 42, ate = mais(de, JANELA - 1), pos = (d) => Math.max(0, Math.min(100, 100 * dias(de, d) / JANELA)), larg = (a) => pos(mais(a.fim, 1)) - pos(a.inicio);
      const ativos = E.filter((m) => m.ativo), previstas = ativos.reduce((s, m) => s + m.ausencias.filter((a) => a.fim >= DOC.hoje).length, 0);
      const comAusencia = ativos.map((m) => ({ m, as: m.ausencias.filter((a) => a.fim >= de && a.inicio <= ate) })).filter((x) => x.as.length);
      const sprints = (M ? M.sprints : []).filter((s) => s.fim >= de && s.inicio <= ate).reverse();
      const tempo = comAusencia.length ? '<div class="tempo"><div class="tempo-l topo"><span></span><div class="semanas">' + [0, 1, 2, 3, 4, 5].map((k) => "<i>" + dia(mais(de, 7 * k)) + "</i>").join("") + "</div></div>"
        + comAusencia.map(({ m, as }) => '<div class="tempo-l"><span>' + esc(m.nome) + '</span><div class="faixa-t">' + as.map((a) => '<i style="left:' + pos(a.inicio) + "%;width:" + larg(a) + '%" title="' + periodo(a) + '"></i>').join("") + "</div></div>").join("")
        + (sprints.length ? '<div class="tempo-l sprints"><span>Sprints</span><div class="faixa-t">' + sprints.map((s) => '<b style="left:' + pos(s.inicio) + "%;width:" + larg(s) + '%" title="' + esc(s.chave) + " · " + periodo(s) + '">' + esc(curta(s.chave)) + "</b>").join("") + "</div></div>" : "") + "</div>"
        : nada("Nenhuma ausência nas próximas 6 semanas.");
      return topo + capacidade + '<div class="pessoas">' + [...ativos, ...E.filter((m) => !m.ativo)].map(pessoa).join("") + "</div>"
        + bloco("Ausências", pl(previstas, "prevista", "previstas"), "linha do tempo das próximas 6 semanas", tempo);
    },
    acordos() {
      const A = DOC.acordos.valores, R = DOC.acordos.medido, T = DOC.acordos.duracao_por_tamanho || {}, sle = A.sle && A.sle.dias != null ? A.sle : null, medidoSle = R && R.sle, reserva = A.reserva_capacidade_pct;
      // os limites com o estado de agora ao lado: o WIP do quadro, o SLE e a parte do atendimento medidos na sprint atual
      const tiles = [];
      if (A.timebox_semanas != null) tiles.push(tile("Timebox", n(A.timebox_semanas) + " <small>" + (A.timebox_semanas === 1 ? "semana" : "semanas") + "</small>",
        !SP ? "sem sprint" : DOC.hoje > SP.fim ? "a sprint acabou em " + dia(SP.fim) : DOC.hoje < SP.inicio ? "a sprint começa em " + dia(SP.inicio) : "sprint atual: dia " + (dias(SP.inicio, DOC.hoje) + 1) + " de " + (dias(SP.inicio, SP.fim) + 1)));
      for (const w of Q.wip) {
        const cheio = w.atual === w.limite, estourado = w.atual > w.limite;
        tiles.push(tile("WIP · " + esc(w.nome), esc(w.atual) + " <small>de " + esc(w.limite) + "</small>", w.status === "em-revisao" ? "MR aberto conta aqui" : "conta fatia e bug",
          { med: w.limite ? Math.round(100 * w.atual / w.limite) : 0, cls: estourado ? "estourado" : cheio ? "cheio" : "", estado: estourado ? ["critico", "estourado: ninguém puxa"] : cheio ? ["atencao", "no limite: ninguém puxa"] : null }));
      }
      if (sle) {
        const abaixo = medidoSle && sle.percentual != null && medidoSle.pct < sle.percentual;
        tiles.push(tile("SLE", (sle.percentual != null ? esc(sle.percentual) + "% " : "") + "<small>em até " + pl(sle.dias, "dia", "dias") + "</small>",
          medidoSle ? "na sprint atual: " + medidoSle.pct + "% (" + medidoSle.dentro + " de " + pl(medidoSle.medidos, "item", "itens") + ")" : "sem item medido na sprint atual",
          { estado: medidoSle && sle.percentual != null ? (abaixo ? ["atencao", "abaixo do alvo"] : ["bom-s", "dentro do alvo"]) : null }));
      }
      if (reserva != null) {
        const usado = R && R.linhas ? R.atendimento.pct : null, acima = usado != null && usado > reserva;
        tiles.push(tile("Reserva de capacidade", esc(reserva) + "%", usado != null ? "atendimento na sprint: " + usado + "% das linhas" : "sem linha na sprint atual", { estado: usado == null ? null : acima ? ["atencao", "acima da reserva"] : ["bom-s", "dentro da reserva"] }));
      }
      const dod = Array.isArray(A.dod) ? A.dod : [], tam = Object.entries(A.tamanhos || {});
      const C = A.classes_de_servico || {}, AL = A.alertas || {}, DJ = A.disjuntor, le = (...s) => s.map((x) => (x.startsWith("sa-") ? "<code>" + x + "</code>" : x)).join(" ");
      const acordo = (a, vale, quem) => '<tr><td class="tit">' + a + "</td><td>" + vale + '</td><td class="nw">' + quem + "</td></tr>", simNao = (v, sim) => (v ? "sim" + (sim || "") : "não");
      // os padrões dos alertas (1 e 7 dias) são os do Sabiá, quando o arquivo não os traz
      const demais = [C.urgente != null ? acordo("Classe de serviço urgente", md(C.urgente) + (C.urgente_passa_wip === true ? " · pode passar o WIP em 1" : C.urgente_passa_wip === false ? " · não passa o WIP" : ""), le("sa-triar", "sa-desenvolver")) : "",
        acordo("Alerta de MR parado", pl(AL.mr_parado_dias ?? 1, "dia", "dias") + " sem movimento", le("sa-status")), acordo("Alerta de impedimento", pl(AL.impedimento_dias ?? 7, "dia impedido", "dias impedido"), le("sa-status")),
        DJ ? acordo("Disjuntor do autopilot", [DJ.tentativas != null && pl(DJ.tentativas, "tentativa", "tentativas"), DJ.horas != null && pl(DJ.horas, "hora", "horas"), DJ.creditos != null && esc(DJ.creditos) + " créditos"].filter(Boolean).join(" · ") + " por item", le("sa-desenvolver.codificar")) : "",
        A.id_no_commit != null ? acordo("Id da tarefa no commit", simNao(A.id_no_commit), le("commit na branch base")) : "",
        A.ct_no_teste != null ? acordo("Marca do cenário no teste", simNao(A.ct_no_teste, ": <code>FT-nnn CT-nn</code>"), le("sa-desenvolver.codificar")) : ""].filter(Boolean);
      return fonte(DOC.arquivos.acordos, "<code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto")
        + (Object.keys(A).length ? "" : nada("O <code>" + esc(DOC.arquivos.acordos) + "</code> está vazio: a <code>sa-planejamento.inicial</code> grava os acordos do time; até lá valem só os padrões abaixo."))
        + (tiles.length ? painel("Fluxo", "os limites contra o quadro de agora" + (SP ? " · sprint atual, " + esc(SP.chave) : ""), tiles) : "")
        + (dod.length || tam.length ? '<div class="duas">' + (dod.length ? bloco("Definição de pronto (DoD)", pl(dod.length, "item", "itens"), "", '<ul class="check">' + dod.map((x) => "<li>" + CERTO + "<span>" + md(x) + "</span></li>").join("") + "</ul>") : "")
          + (tam.length ? bloco("Tamanhos", tam.map(([k]) => k).join(" · "), "maior que G é épico", "<table><tbody>"
            + tam.map(([k, v]) => '<tr><td class="id">' + esc(k) + '</td><td class="tit">' + md(v) + '</td><td class="nw">' + (T[k] ? "mediana real: " + emDias(T[k].mediana) : '<span class="geral">sem medida ainda</span>') + "</td></tr>").join("") + "</tbody></table>") : "") + "</div>" : "")
        + bloco("Demais acordos", demais.length, "com quem lê cada um", "<table><thead><tr><th>Acordo</th><th>Vale</th><th>Quem lê</th></tr></thead><tbody>" + demais.join("") + "</tbody></table>");
    },
    entregas() {
      const S = DOC.entregas, topo = fonte(DOC.arquivos.entregas, "<code>sa-planejamento.review</code> (passo historico)");
      if (!S.length) return topo + nada("O histórico ainda não tem sprint: a <code>sa-planejamento.review</code> grava a primeira.");
      const ref = (r) => elo(r), SELO = [[/^Novidades/i, "nov"], [/^Corre/i, "cor"], [/^Atendimentos/i, "ate"], [/^Épicos/i, "epi"]], selo = (t) => (SELO.find(([r]) => r.test(t)) || [0, "nov"])[1];
      // novidade e correção: o título do que mudou em negrito, a frase e as referências; atendimento e épico: o id e o título
      const item = (i) => "<li>" + (i.frase || i.refs.length ? "<b>" + md(i.titulo) + "</b>" + (i.frase ? " — " + md(i.frase) : "") + (i.refs.length ? " <small>" + i.refs.map(ref).join(" · ") + "</small>" : "")
        : (i.id ? ref(i.id) + " · " : "") + md(i.titulo) + (i.nota ? " <small>" + md(i.nota) + "</small>" : "")) + "</li>";
      const grupo = (g) => '<h3><span class="selo" data-p="' + selo(g.titulo) + '">' + esc(g.titulo) + "</span></h3><ul>" + g.itens.map(item).join("") + "</ul>";
      // todas as sprints na mesma página, a mais nova aberta; cada uma com os atalhos da review, da retrospectiva e das métricas dela
      return topo + S.map((s, k) => bloco(s.chave, s.inicio ? dia(s.inicio) + " → " + dia(s.fim) : "", s.meta ? "Meta: " + md(s.meta) + (s.resultado ? ' — <b class="' + (s.resultado === "atingida" ? "ok" : "nok") + '">' + s.resultado + "</b>" : "") : "",
        '<div class="notas">' + (s.grupos.map(grupo).join("") || '<p class="geral">Nenhuma entrega registrada nesta sprint.</p>')
        + '<p class="elos"><a href="/review/?sprint=' + encodeURIComponent(s.chave) + '">Review desta sprint</a> · <a href="/retrospectiva/?sprint=' + encodeURIComponent(s.chave) + '">Retrospectiva desta sprint</a>'
        + (M && M.sprints.some((x) => x.chave === s.chave) ? ' · <a href="#metricas" data-sprint="' + esc(s.chave) + '">Métricas</a>' : "") + "</p></div>", k === 0)).join("");
    },
    roadmap() {
      const R = DOC.roadmap, NOME = { "a-moldar": "a moldar", "em-especificacao": "em especificação", fatiado: "fatiado", concluida: "concluído", impedida: "impedido", cancelada: "cancelado" };
      const topo = fonte(DOC.arquivos.roadmap, "<code>sa-planejamento.inicial</code> e <code>sa-planejamento.sprint</code> (previsão)");
      if (!R.length) return topo + nada("O roadmap ainda não tem release: a <code>sa-planejamento.inicial</code> monta a tabela.");
      const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
      // o épico: o status dele no backlog; a bolinha diz se acabou, se já tem fatia concluída ou se ainda não começou
      const epico = (e) => '<tr><td class="id">' + elo(e.id) + '</td><td class="tit">' + (e.titulo ? esc(e.titulo) : '<span class="geral">fora do backlog</span>') + '</td><td class="nw">' + (e.status ? ponto(e.status === "concluida" ? "bom-s" : e.concluidas ? "em-curso" : "neutro") + esc(NOME[e.status] || e.status) : "—")
        + '</td><td class="nw prog">' + (e.fatias ? med(pct(e.concluidas, e.fatias)) + "<span>" + e.concluidas + "/" + e.fatias + "</span>" : '<span class="geral">' + (e.status === "a-moldar" ? "a moldar (sa-refinar.moldar)" : "sem fatias ainda") + "</span>") + "</td></tr>";
      return topo + R.map((r) => '<section class="release"><header><span class="selo">' + esc(r.release) + "</span><h2>" + md(r.objetivo || "sem objetivo") + '</h2><span class="prev">' + (r.previsao ? "previsão: " + esc(r.previsao) : "sem previsão") + "</span></header>"
        + '<div class="rel-med">' + med(pct(r.concluidas, r.fatias)) + "<span>" + (r.fatias ? r.concluidas + " de " + pl(r.fatias, "fatia", "fatias") : "sem fatias ainda") + "</span></div>"
        + '<div class="rola">' + (r.epicos.length || r.outros.length ? "<table><tbody>" + r.epicos.map(epico).join("") + r.outros.map((x) => '<tr><td class="id">—</td><td class="tit geral" colspan="3">' + md(x) + "</td></tr>").join("") + "</tbody></table>" : nada("Nenhum épico nesta release.")) + "</div></section>").join("");
    },
    metricas() {
      const V = M.vazao_media, PF = M.previsto_feito, sle = DOC.acordos && DOC.acordos.valores.sle && DOC.acordos.valores.sle.dias != null ? DOC.acordos.valores.sle : null, T = Object.entries(M.duracao_por_tamanho || {}), TAM = (DOC.acordos && DOC.acordos.valores.tamanhos) || {};
      // o histórico: a vazão média e o previsto contra o feito das três últimas sprints fechadas, e a vazão de cada sprint fechada (as oito mais novas)
      const fechadas = M.sprints.filter((s) => !s.aberta).slice(0, 8), soma = (s) => s.vazao.desenvolvimento + s.vazao.atendimento + s.vazao["especificação"], maior = Math.max(1, ...fechadas.map(soma));
      const seg = (cls, q, nome) => (q ? '<i class="' + cls + '" style="flex:' + q + '" title="' + nome + ": " + q + '"></i>' : "");
      const vazao = '<div class="trab"><div class="trab-l cab-l"><span>Vazão por sprint</span><span class="leg"><i class="p"></i>desenvolvimento<i class="d"></i>atendimento<i class="a"></i>especificação</span><span class="trab-n">prevista</span><span class="trab-n">feita</span></div>'
        + (fechadas.map((s) => '<div class="trab-l"><b>' + esc(curta(s.chave)) + '</b><span class="pilha" style="width:' + Math.round(100 * soma(s) / maior) + '%">' + seg("p", s.vazao.desenvolvimento, "desenvolvimento") + seg("d", s.vazao.atendimento, "atendimento") + seg("a", s.vazao["especificação"], "especificação")
          + '</span><span class="trab-n">' + n(s.prevista) + '</span><span class="trab-n">' + s.vazao.desenvolvimento + " · " + s.vazao.atendimento + " · " + s.vazao["especificação"] + "</span></div>").join("") || nada("Nenhuma sprint fechada ainda.")) + "</div>";
      const historico = painel("Histórico da equipe", "sprints fechadas", [
        tile("Vazão média", n(V.desenvolvimento) + " <small>" + (V.desenvolvimento === 1 ? "item" : "itens") + " por sprint</small>", V.sprints.length ? (V.sprints.length === 1 ? "a última sprint fechada" : "média das " + V.sprints.length + " últimas") + " · base do próximo planejamento" : "sem sprint fechada ainda"),
        tile("Previsto × feito", PF.pct != null ? PF.pct + "%" : "—", PF.sprints.length ? "vazão prevista somada: " + PF.prevista + " · feita: " + PF.feita + " · " + (PF.sprints.length === 1 ? "a última sprint fechada" : "as " + PF.sprints.length + " últimas") : "sem sprint fechada com a vazão prevista")], vazao);
      const duracao = bloco("Duração por tamanho", T.map(([k]) => k).join(" · "), "dias do desenvolvimento, itens concluídos", T.length ? "<table><thead><tr><th>Tamanho</th><th>Itens</th><th>Mediana</th><th>85% em até</th><th>Acordo</th></tr></thead><tbody>"
        + T.map(([k, v]) => '<tr><td class="id">' + esc(k) + "</td><td>" + v.itens + "</td><td>" + emDias(v.mediana) + "</td><td>" + emDias(v.p85) + "</td><td>" + (TAM[k] != null ? md(TAM[k]) : "—") + "</td></tr>").join("") + "</tbody></table>"
        : nada("Nenhum item de desenvolvimento concluído com tamanho e data de início."));
      // a sprint escolhida: o lead time e o SLE são dela, como na `sabia metricas`, e as entregas são as da seção ## Métricas
      const S = M.sprints.find((s) => s.chave === sprintM) || M.sprints.find((s) => s.entregas.length) || M.sprints[0], r = S.resumo, L = r.lead_medio, comAtend = S.entregas.some((e) => e.dias.atendimento != null);
      const escolha = '<div class="barra-i"><label class="campo">Sprint <select id="sprint-metricas">' + M.sprints.map((s) => '<option value="' + esc(s.chave) + '"' + (s === S ? " selected" : "") + ">" + esc(s.chave) + (s.aberta ? " (atual)" : "") + "</option>").join("")
        + '</select></label><span class="conta">só os blocos abaixo mudam com a sprint</span></div>';
      const daSprint = painel("Números da sprint", esc(S.chave) + " · " + dia(S.inicio) + " → " + dia(S.fim), [
        tile("Lead time médio", n(L.desenvolvimento) + " <small>" + (L.desenvolvimento === 1 ? "dia" : "dias") + " · desenvolvimento</small>", "atendimento " + n(L.atendimento) + " · especificação " + n(L["especificação"])),
        sle ? tile("SLE · até " + pl(sle.dias, "dia", "dias"), r.sle ? r.sle.pct + "%" : "—", r.sle ? r.sle.dentro + " de " + pl(r.sle.medidos, "item", "itens") + (sle.percentual != null ? " · alvo " + esc(sle.percentual) + "%" : "") : "sem item medido nesta sprint",
          { estado: r.sle && sle.percentual != null ? (r.sle.pct >= sle.percentual ? ["bom-s", "dentro do alvo"] : ["atencao", "abaixo do alvo"]) : null }) : ""]);
      const entregas = bloco("Entregas da sprint", S.chave, "a seção <code>## Métricas</code> do <code>" + esc(S.arquivo.split("/").pop()) + "</code>", S.entregas.length
        ? "<table><thead><tr><th>Item</th><th>Tipo</th><th>Tam.</th><th>Especificação</th><th>Desenvolvimento</th>" + (comAtend ? "<th>Atendimento</th>" : "") + "<th>Lead time</th><th>No prazo</th></tr></thead><tbody>"
          + S.entregas.map((e) => '<tr><td class="id">' + elo(e.id) + "</td><td>" + esc(e.tipo || "—") + "</td><td>" + esc(e.tamanho || "—") + "</td><td>" + emDias(e.dias["especificação"]) + "</td><td>" + emDias(e.dias.desenvolvimento) + "</td>" + (comAtend ? "<td>" + emDias(e.dias.atendimento) + "</td>" : "")
            + "<td>" + emDias(e.lead_time) + "</td><td>" + (e.aberto ? '<span class="geral">em aberto</span>' : e.no_prazo ? "sim" : "não") + "</td></tr>").join("") + "</tbody></table>"
        : nada("Nenhuma tarefa concluída nesta sprint ainda."));
      return fonte("sprints/**/sprint-<nn>.md + backlog.md", "ninguém: é calculado (<code>sabia metricas</code>)") + historico + duracao + escolha + daSprint + entregas;
    },
    regras() {
      const R = DOC.regras, ultima = R.regras.map((r) => r.desde).filter(Boolean).sort().at(-1), todas = !ultima || R.regras.every((r) => r.desde === ultima), novas = todas ? 0 : R.regras.filter((r) => r.desde === ultima).length;
      // as mais novas primeiro; a sem data fica no fim, na ordem do arquivo
      const ordem = R.regras.map((r, k) => ({ r, k })).sort((a, b) => (b.r.desde || "").localeCompare(a.r.desde || "") || a.k - b.k).map((x) => x.r);
      return fonte(DOC.arquivos.regras + " · ## Regras aprendidas", "só a <code>sa-planejamento.retrospectiva</code>")
        + '<div class="barra-i"><input class="busca" type="search" data-filtra=".regras-t tbody tr" placeholder="Filtrar por regra ou origem" aria-label="Filtrar regras"><span class="conta">' + pl(R.regras.length, "regra", "regras")
        + (novas ? " · " + novas + " da última retrospectiva" : "") + "<span data-conta></span></span></div>"
        + bloco("Regras aprendidas", R.regras.length, "todos os agentes leem como steering", ordem.length ? '<table class="regras-t"><thead><tr><th>Regra</th><th>Origem</th><th>Desde</th></tr></thead><tbody>'
          + ordem.map((r) => '<tr><td class="tit">' + md(r.regra) + (novas && r.desde === ultima ? '<span class="ja">nova</span>' : "") + '</td><td class="id">' + (r.origem ? elo(r.origem) : "—") + '</td><td class="nw">' + (r.desde ? dataBr(r.desde) : "—") + "</td></tr>").join("") + "</tbody></table>"
          : nada("Nenhuma regra ainda: elas nascem das lições que a retrospectiva mantém."))
        + bloco("Lições à espera da próxima retrospectiva", R.licoes.length, "dos itens concluídos nesta sprint: ainda não são regra", R.licoes.length ? "<table><tbody>"
          + R.licoes.map((l) => '<tr><td class="tit">' + md(l.texto) + (l.detalhe ? "<small>" + md(l.detalhe) + "</small>" : "") + '</td><td class="id">' + (l.origem ? elo(l.origem) : "—") + "</td></tr>").join("") + "</tbody></table>"
          : nada("Nenhuma lição à espera: as dos itens concluídos nesta sprint aparecem aqui."), false);
    },
    documentos() {
      const I = DOC.indice, doItem = new Map(I.itens.map((x) => [x.id, x])), G = I.glossario, ORDEM = ["Pitch", "PRD", "Registro", "Ficha", "Plano", "Status"];
      // uma linha por item: o documento que existe leva à página dele; o que falta para a etapa aparece apagado
      const linha = (c) => { const x = doItem.get(c.id) || { docs: [], falta: [] }, nomes = [...x.docs, ...x.falta].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
        const chips = nomes.map((d) => (x.docs.includes(d) ? '<a class="chip" href="' + paraItem(c.id) + '">' + esc(d) + "</a>" : '<span class="chip sem-doc" title="ainda não existe">' + esc(d) + "</span>")).join("") + (x.fatias ? '<a class="chip" href="' + paraItem(c.id) + '">Fatias (' + x.fatias + ")</a>" : "");
        return '<tr><td class="id">' + elo(c.id) + '</td><td class="tit">' + esc(c.titulo || "sem título") + "</td><td>" + (chips || '<span class="geral">—</span>') + '</td><td class="nw">'
          + [esc(situacao(c)), x.prd_aprovado ? "PRD aprovado" : x.decisao && c.status !== "cancelada" ? "pitch: " + esc(x.decisao) : ""].filter(Boolean).join(" · ") + "</td></tr>"; };
      const indice = bloco("Documentos dos itens", pl(Q.itens.length, "item", "itens"), "índice: o link abre a página do item", Q.itens.length
        ? "<table><thead><tr><th>Item</th><th>Título</th><th>Documentos</th><th>Situação</th></tr></thead><tbody>" + Q.itens.map(linha).join("") + "</tbody></table>" : nada("O backlog ainda não tem item."));
      // o que não é de um item lê-se aqui: a ata escolhida na árvore (a mais nova, de saída) ou o glossário
      const aberto = docAberto === "glossario" && G ? "glossario" : (I.atas.find((a) => a.id === docAberto) || I.atas[0] || {}).id || (G ? "glossario" : null), atual = (id) => (id === aberto ? ' aria-current="true"' : "");
      const arvore = '<nav class="arvore" aria-label="Atas e glossário">' + (I.atas.length ? "<h3>Atas</h3>" + I.atas.map((a) => '<button type="button" data-doc="' + esc(a.id) + '"' + atual(a.id) + ">" + dia(a.data) + " · " + esc(a.titulo) + "<small>"
        + [pl(a.decisoes.length, "decisão", "decisões"), a.item].filter(Boolean).map(esc).join(" · ") + "</small></button>").join("") : "")
        + (G ? '<h3>Glossário</h3><button type="button" data-doc="glossario"' + atual("glossario") + ">Glossário<small>" + pl(G.termos.length, "termo", "termos") + "</small></button>" : "") + "</nav>";
      const ata = (a) => '<article class="doc"><header>' + (a.aprovada ? '<span class="aprov">' + CERTO + " Aprovada: " + esc(a.aprovada.por) + " · " + dataBr(a.aprovada.em) + "</span>" : "") + "<code>" + esc(a.arquivo) + "</code></header><h1>" + esc(a.titulo) + "</h1>"
        + "<p><small>" + [dataBr(a.data), a.participantes.map(esc).join(", ")].filter(Boolean).join(" · ") + "</small></p>"
        + (a.decisoes.length ? '<h2>Decisões</h2><table><thead><tr><th>Decisão</th><th>Quem</th><th>Foi para</th></tr></thead><tbody>'
          + a.decisoes.map((d) => '<tr><td class="tit">' + md(d.decisao) + "</td><td>" + (d.quem ? esc(d.quem) : "—") + '</td><td class="id">' + (a.item ? elo(a.item, "", a.item + " · " + d.id) : esc(d.id)) + "</td></tr>").join("") + "</tbody></table>" : "")
        + (a.encaminhamentos.length ? "<h2>Encaminhamentos</h2><ul>" + a.encaminhamentos.map((e) => "<li>" + md(e.oque) + (e.quem ? " — " + esc(e.quem) : "") + (e.ate ? " <small>até " + dia(e.ate) + "</small>" : "") + "</li>").join("") + "</ul>" : "")
        + (a.decisoes.length || a.encaminhamentos.length ? "" : "<p>A ata não tem decisão nem encaminhamento.</p>") + "</article>";
      const glossario = () => '<article class="doc"><header><code>' + esc(G.arquivo) + "</code></header><h1>Glossário</h1>" + (G.termos.length ? "<table><thead><tr><th>Termo</th><th>Definição</th><th>Evitar</th><th>Fonte</th></tr></thead><tbody>"
        + G.termos.map((t) => '<tr><td class="tit">' + md(t.termo) + "</td><td>" + md(t.definicao) + "</td><td>" + (t.evitar ? md(t.evitar) : "—") + '</td><td class="nw">' + (t.fonte ? md(t.fonte) : "—") + "</td></tr>").join("") + "</tbody></table>"
        : "<p>O glossário ainda não tem termo: a <code>sa-entrevistar</code> acrescenta.</p>") + "</article>";
      return fonte("pasta de produto · specs · atas · glossário", "<code>sa-refinar</code> · <code>sa-prd</code> · <code>sa-plano</code> · <code>sa-especificar.reuniao</code> · <code>sa-entrevistar</code>")
        + '<p class="aviso-doc"><b>Os documentos de um item abrem na página dele.</b> Pitch, PRD, ficha, plano e status não são desenhados aqui de novo: esta tela é o índice deles, e cada link leva à página do item. Aqui se lê só o que não é de um item: as atas e o glossário.</p>'
        + indice + (aberto ? '<div class="leitor">' + arvore + (aberto === "glossario" ? glossario() : ata(I.atas.find((a) => a.id === aberto))) + "</div>" : "");
    },
    projeto() {
      const P = DOC.projeto, K = P.config, varios = P.modulos.length > 1, cod = (v) => (v ? "<code>" + esc(v) + "</code>" : '<span class="geral">—</span>'), alvo = (a) => (a === "kiro" ? "Kiro" : a);
      // a ficha técnica: o que a sa-setup gravou no agentes.json; segredo nenhum aparece (da tool de banco, só o nome)
      const ficha = K ? painel("Projeto", esc(D.projeto || ""), [
        tile("Formato de spec", esc(K.formato_spec), "<code>" + esc(K.pasta_spec) + "/&lt;id&gt;-…</code>" + (K.validar_spec ? " · com validação" : "")),
        tile("Branch base", K.branch_base ? esc(K.branch_base) : "—", "o planejamento vai direto nela" + (K.prefixo_branch ? " · prefixo <code>" + esc(K.prefixo_branch) + "</code>" : "")),
        tile("Agentes", K.alvos.length ? K.alvos.map((a) => esc(alvo(a))).join(" · ") : "—", "os 5 agentes fixos" + (K.sabia ? " · gerados com o Sabiá " + esc(K.sabia) : "")),
        tile("ELM", K.elm ? "ligado" : "desligado", K.elm ? (K.elm.pa ? "pa_" + esc(K.elm.pa) + " · " : "") + "DOORS Next e EWM" : "requisitos e tarefas só no repositório"),
        tile("Banco (só leitura)", K.mcps.length ? K.mcps.map(esc).join(" · ") : "não há", K.mcps.length ? "a tool de consulta que os agentes têm" : "nenhuma tool de consulta nos agentes")])
        : nada("Sem o <code>" + esc(DOC.arquivos.agentes) + "</code>: a <code>sa-setup</code> grava as escolhas do projeto.");
      const comandos = P.comandos.length || P.ci ? "<table>" + (varios ? "<thead><tr><th></th>" + P.modulos.map((m) => "<th>" + esc(m) + "</th>").join("") + "</tr></thead>" : "") + "<tbody>"
        + P.comandos.map((l) => '<tr><td class="tit">' + md(l.acao) + "</td>" + (varios ? P.modulos.map((_, k) => "<td>" + cod(l.valores[k]) + "</td>").join("") : "<td>" + cod(l.valores.find(Boolean)) + "</td>") + "</tr>").join("")
        + (P.ci ? '<tr><td class="tit">CI</td><td' + (varios ? ' colspan="' + P.modulos.length + '"' : "") + ">" + md(P.ci) + "</td></tr>" : "") + "</tbody></table>"
        : nada("O <code>" + esc(DOC.arquivos.regras) + "</code> não tem a tabela <code>## Comandos</code> preenchida: a <code>sa-setup</code> detecta e grava os comandos.");
      const mudancas = P.mudancas.length ? "<table><tbody>" + P.mudancas.map((m) => '<tr><td class="tit">' + esc(m.nome) + (m.forma || m.resumo ? "<small>" + [m.forma && esc(m.forma), m.resumo && md(m.resumo)].filter(Boolean).join(": ") + "</small>" : "") + "</td></tr>").join("") + "</tbody></table>"
        : nada("Nenhuma personalização: o projeto usa os fluxos e os templates do Sabiá como vêm.");
      // as colunas do quadro como o kanban.json as deixa: a ordem, o nome, o grupo, a cor e se está oculta
      const GRUPO = { andamento: [Q.grupo, "em-andamento"], epico: [Q.grupo_epico, "epico"] }, cor = (c) => { const k = c.grupo ? GRUPO[c.grupo][1] : c.id, v = (Q.cores || {})[c.id] || (Q.cores || {})[k] || (Q.cores_padrao || {})[k]; return v && v !== "nenhuma" ? esc(v) : "—"; };
      const colunas = "<table><thead><tr><th>#</th><th>Coluna</th><th>Grupo</th><th>Cor</th><th>No quadro</th></tr></thead><tbody>" + Q.colunas.map((c, k) => '<tr><td class="id">' + (k + 1) + '</td><td class="tit">' + esc(c.nome) + "<small><code>" + esc(c.id) + "</code></small></td><td>"
        + (c.grupo ? esc(GRUPO[c.grupo][0]) : "—") + "</td><td>" + cor(c) + '</td><td class="nw">' + (c.oculta ? '<span class="geral">oculta</span>' : "visível") + "</td></tr>").join("") + "</tbody></table>";
      return fonte(".sabia/sabia.md · .sabia/config/*.json", "<code>sa-setup</code>") + ficha
        + '<div class="duas">' + bloco("Comandos", P.comandos.length + (P.ci ? 1 : 0), "o que os agentes rodam", comandos) + bloco("Personalizações do fluxo", P.mudancas.length, ".sabia/fluxo e .sabia/template", mudancas) + "</div>"
        + bloco("Colunas do quadro", "kanban.json", Q.config.erro ? "o <code>" + esc(Q.config.arquivo) + "</code> está inválido: vale o padrão" : Q.config.do_projeto ? "<code>" + esc(Q.config.arquivo) + "</code> · muda pelo quadro (Copiar JSON)" : "o padrão do Sabiá: o projeto não tem o <code>" + esc(Q.config.arquivo) + "</code>", colunas, false);
    },
  };
  // as abas, na ordem: [id, nome na aba, título da tela, a chave do dado]; depois do traço, as de consulta
  const ABAS = [["quadro", "Quadro", "Quadro Kanban"], ["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["roadmap", "Roadmap"], null,
    ["metricas", "Métricas"], ["regras", "Regras", "Regras aprendidas"], ["documentos", "Documentos", "Documentos", "indice"], ["projeto", "Projeto"]].filter((a) => !a || a[0] === "quadro" || DOC[a[3] || a[0]]);
  const NOMES = ABAS.filter(Boolean), titulo = (id) => { const a = NOMES.find(([x]) => x === id); return a[2] || a[1]; }, corte = ABAS.indexOf(null);
  const abas = $("#abas"), telas = $("#telas"), onde = $("#onde");
  // a review e a retrospectiva são páginas próprias do painel: abrem pelo ⋯ da sprint, no quadro
  abas.innerHTML = ABAS.map((a, k) => (a ? '<a href="#' + a[0] + '"' + (k > corte ? ' class="n2"' : "") + ">" + esc(a[1]) + "</a>" : k > 1 && k < ABAS.length - 1 ? "<i></i>" : "")).join("");
  abas.hidden = false;
  let atual = null;
  function ir() {
    const pedida = location.hash.slice(1), id = NOMES.some(([x]) => x === pedida) ? pedida : "quadro", rolagem = id === atual ? telas.scrollTop : 0;
    atual = id;
    raiz.dataset.tela = id;
    for (const a of abas.querySelectorAll("a")) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    onde.firstChild.textContent = titulo(id);
    telas.innerHTML = id === "quadro" ? "" : '<section class="tela" data-t="' + id + '" aria-label="' + esc(titulo(id)) + '">' + TELA[id]() + "</section>";
    telas.scrollTop = rolagem;
  }
  // o filtro de uma tela: esconde as linhas (`data-filtra`) sem o texto e diz quantas ficaram
  function filtrar(campo) {
    const q = campo.value.trim().toLowerCase(), ls = [...telas.querySelectorAll(campo.dataset.filtra)], conta = telas.querySelector("[data-conta]");
    let vis = 0;
    for (const l of ls) { l.hidden = Boolean(q) && !l.textContent.toLowerCase().includes(q); if (!l.hidden) vis++; }
    if (conta) conta.textContent = q ? " · " + vis + " de " + ls.length + " no filtro" : "";
  }
  telas.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.filtra) filtrar(e.target); });
  // a sprint das entregas, na tela Métricas: o seletor dela e o atalho da tela Entregas
  telas.addEventListener("change", (e) => { if (e.target.id === "sprint-metricas") { sprintM = e.target.value; ir(); } });
  telas.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-sprint]"), b = e.target.closest && e.target.closest(".arvore button[data-doc]");
    if (a) sprintM = a.dataset.sprint;
    // a árvore da tela Documentos troca o arquivo desenhado ao lado
    if (b) { docAberto = b.dataset.doc; ir(); }
  });
  addEventListener("hashchange", ir);
  ir();
}

/** As telas que o projeto tem, na ordem das abas (`[id, nome]`): as mesmas que o cliente monta, para as páginas da
 *  review e da retrospectiva mostrarem as abas do painel. */
export const telasDe = (doc) => [["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["roadmap", "Roadmap"], ["metricas", "Métricas"], ["regras", "Regras"], ["documentos", "Documentos", "indice"], ["projeto", "Projeto"]]
  .filter(([id, , chave]) => doc?.[chave || id]).map(([id, nome]) => [id, nome]);
