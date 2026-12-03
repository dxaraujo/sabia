// As telas de documentação da página do quadro (`sabia painel`) (Equipe, Acordos, Entregas e Regras aprendidas) e as abas que
// trocam entre elas e o quadro. Tudo aqui só mostra: os dados vêm de `documentos.mjs`, embutidos em `documentos` no
// JSON da página. Sem eles (ou sem nenhum arquivo), as abas não aparecem e a página é só o quadro.
export const CSS_TELAS = `
/* as abas: o quadro e as telas de documentação; a barra e a faixa da sprint são do quadro e somem nas outras telas */
:root{--bom:#2E8B57}
:root[data-modo="escuro"]{--bom:#5CC08B}
.bom-s{--cor:var(--bom)}
.abas{display:flex;gap:2px;padding:0 20px;overflow-x:auto;box-shadow:inset 0 -1px 0 var(--suave)}
.abas a{padding:8px 12px 9px;border-radius:var(--r-sm) var(--r-sm) 0 0;font:500 13px/18px var(--body);color:var(--muted);text-decoration:none;white-space:nowrap}
.abas a:hover{background:var(--suave);color:var(--title)}
.abas a[aria-current="page"]{color:var(--title);font-weight:600;box-shadow:inset 0 -3px 0 var(--yellow)}
:root:not([data-tela="quadro"]) :is(#ciclo,.barra,#quadro,#lista){display:none!important}
:root[data-tela="quadro"] #telas{display:none}
#telas{padding-top:16px}
.tela{max-width:1400px;margin:0 auto}
.tela .bloco,.tela .painel{margin-inline:0}
.fonte{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:0 0 12px;font-size:13px;color:var(--title)}
.fonte>span:not(.ja){font:600 11px/16px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.fonte>span:not(.ja):not(:first-child){margin-left:10px}
.ja{display:inline-block;margin-left:8px;padding:0 7px;border-radius:999px;background:var(--suave);color:var(--muted);font:500 12px/18px var(--body)}
.geral{color:var(--muted)}
td.tit small{display:block;font-weight:400;color:var(--muted)}
/* o painel e os cartões de número, como os da retrospectiva */
.painel{margin:0 0 14px;padding:10px 8px 8px;border-radius:var(--r);background:var(--raia)}
.painel>header{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:0 6px 8px}
.painel>header h2{font-size:14px;line-height:20px}
.painel>header span{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}
.tile{display:flex;flex-direction:column;gap:2px;min-width:0;padding:12px 14px;border-radius:8px;background:var(--card);box-shadow:var(--sombra)}
.tile .rot{font:600 12px/16px var(--body);color:var(--muted)}
.tile .val{font:600 26px/32px var(--display);color:var(--title);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.tile .val small{font:500 12px/16px var(--body);color:var(--muted)}
.tile .sub{margin-top:auto;padding-top:4px;font-size:12px;line-height:16px;color:var(--muted);font-variant-numeric:tabular-nums}
.med{height:6px;margin:4px 0 2px;border-radius:3px;background:var(--suave);overflow:hidden}
.med i{display:block;height:100%;border-radius:3px;background:var(--blue)}
.med.cheio i{background:var(--atencao)}
.med.estourado i{background:var(--critico)}
.estado{display:flex;align-items:baseline;gap:6px;font:600 12px/16px var(--body);color:var(--title)}
.selo{display:inline-block;padding:2px 9px;border-radius:var(--r-sm);background:color-mix(in srgb,var(--g,var(--brand)) 20%,var(--card));color:color-mix(in srgb,var(--g,var(--brand)) 62%,var(--title));font:600 12px/18px var(--body)}
.selo[data-p="produto"]{--g:var(--orange)}
.selo[data-p="especificador"]{--g:var(--epico)}
.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:0 14px;align-items:start}
/* equipe: um cartão por pessoa e a linha do tempo das ausências */
.pessoas{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-bottom:14px}
.pessoa{display:grid;gap:10px;align-content:start;padding:14px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.pessoa.inativa{opacity:.6}
.pessoa header{display:flex;align-items:center;gap:10px}
.pessoa header div{flex:1;min-width:0}
.pessoa h3{font-size:15px;line-height:20px;overflow-wrap:anywhere}
.pessoa .av{display:inline-grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--suave);color:var(--title);font:600 13px/1 var(--display);font-style:normal}
.papeis{display:flex;flex-wrap:wrap;gap:4px;min-height:22px}
.pessoa dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:13px}
.pessoa dt{color:var(--muted)}
.pessoa dd{margin:0;text-align:right;color:var(--title)}
.tempo{display:grid;gap:6px;padding:12px 14px}
.tempo-l{display:grid;grid-template-columns:140px 1fr;gap:12px;align-items:center;font-size:13px;color:var(--title)}
.semanas{display:grid;grid-template-columns:repeat(6,1fr);font-size:12px;color:var(--muted)}
.semanas i{font-style:normal;padding-left:4px;box-shadow:inset 1px 0 0 var(--suave-h)}
.faixa-t{position:relative;height:18px;border-radius:4px;background:var(--suave);overflow:hidden}
.faixa-t i{position:absolute;top:3px;bottom:3px;min-width:6px;border-radius:3px;background:var(--atencao)}
.faixa-t b{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--brand) 22%,transparent)}
.check{list-style:none;margin:0;padding:6px 14px 10px;font-size:13px;color:var(--title)}
.check li{display:flex;align-items:center;gap:8px;padding:5px 0}
.check svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--bom);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
/* entregas: as notas de cada sprint */
.notas{padding:6px 16px 14px;font-size:13px;color:var(--title)}
.notas h3{margin-top:10px}
.notas ul{margin:6px 0 0;padding-left:18px}
.notas li{margin-top:4px}
b.ok{color:var(--bom)}
b.nok{color:var(--critico)}
.barra-i{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px}
.tambem{margin:12px 0 0;font-size:13px;color:var(--muted)}
@media (max-width:820px){.abas{padding-inline:12px}.tempo-l{grid-template-columns:96px 1fr}}
`;

/** O cliente das telas: desenha as abas e, a cada troca (o `#<tela>` do endereço), a tela pedida. O quadro é a tela
 *  inicial e segue com o cliente dele. */
export function telasCliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), Q = D.quadro, DOC = D.documentos, raiz = document.documentElement;
  const $ = (s) => document.querySelector(s);
  if (!DOC) return;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // o texto do .md numa linha: escapado, com o **negrito** e o `código`
  const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const dataBr = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => dataBr(d).slice(0, 5);
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const n = (x) => (x == null ? "—" : String(x).replace(".", ","));
  const pl = (q, um, muitos) => q + " " + (q === 1 ? um : muitos);
  const SETA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>', CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  const fonte = (arquivo, quem) => '<p class="fonte"><span>Fonte</span><code>' + esc(arquivo) + "</code><span>Quem altera</span>" + quem + '<span class="ja">só leitura</span></p>';
  const bloco = (titulo, conta, sub, corpo, aberto) => '<details class="bloco"' + (aberto === false ? "" : " open") + "><summary>" + SETA + "<h2>" + esc(titulo) + "</h2><span>" + esc(conta) + "</span>" + (sub ? "<span>" + sub + "</span>" : "") + '</summary><div class="rola">' + corpo + "</div></details>";
  const tile = (rot, val, sub, mais) => '<div class="tile"><p class="rot">' + rot + '</p><p class="val">' + val + "</p>" + (mais || "") + '<p class="sub">' + sub + "</p></div>";
  const med = (p, cls) => '<div class="med ' + (cls || "") + '" role="img" aria-label="' + p + '%"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  const estado = (nivel, texto) => '<p class="estado"><span class="ponto ' + nivel + '"></span>' + texto + "</p>";
  const SP = DOC.sprint, daSprint = SP ? esc(SP.chave) + " · " + dia(SP.inicio) + " → " + dia(SP.fim) : "sem sprint";

  const TELA = {
    equipe() {
      const M = DOC.equipe, ativos = M.filter((m) => m.ativo), NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id));
      const horas = (f) => ativos.filter(f).reduce((s, m) => s + (m.horas_semana || 0), 0), iniciais = (x) => { const p = String(x).trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
      const periodo = (a) => (a.inicio === a.fim ? dia(a.inicio) : dia(a.inicio) + " → " + dia(a.fim));
      const naSprint = SP ? ativos.flatMap((m) => m.ausencias.filter((a) => a.inicio <= SP.fim && a.fim >= SP.inicio).map((a) => ({ m, a }))) : [];
      const produto = ativos.filter((m) => m.produto).map((m) => m.nome);
      const papeis = (m) => ["desenvolvedor", "especificador", "produto"].filter((p) => m[p]).map((p) => '<span class="selo" data-p="' + p + '">' + p + "</span>").join("");
      const emCurso = (m) => Q.itens.filter((c) => c.responsavel && c.responsavel === m.usuario && NO_GRUPO.has(c.coluna)).length;
      // a linha do tempo: seis semanas a partir do início da sprint atual (sem sprint, de hoje), com a sprint ao fundo
      const de = SP ? SP.inicio : DOC.hoje, JANELA = 42, pos = (d) => Math.max(0, Math.min(100, 100 * dias(de, d) / JANELA));
      const mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10), ate = mais(de, JANELA - 1);
      const comAusencia = ativos.map((m) => ({ m, as: m.ausencias.filter((a) => a.fim >= de && a.inicio <= ate) })).filter((x) => x.as.length);
      const fundo = SP ? '<b style="left:0;width:' + pos(mais(SP.fim, 1)) + '%" title="' + esc(SP.chave) + '"></b>' : "";
      const tempo = comAusencia.length ? '<div class="tempo"><div class="tempo-l"><span></span><div class="semanas">' + [0, 1, 2, 3, 4, 5].map((k) => "<i>" + dia(mais(de, 7 * k)) + "</i>").join("") + "</div></div>"
        + comAusencia.map(({ m, as }) => '<div class="tempo-l"><span>' + esc(m.nome) + '</span><div class="faixa-t">' + fundo + as.map((a) => '<i style="left:' + pos(a.inicio) + "%;width:" + (pos(mais(a.fim, 1)) - pos(a.inicio)) + '%" title="' + periodo(a) + '"></i>').join("") + "</div></div>").join("") + "</div>"
        : '<p class="nada">Nenhuma ausência nas próximas seis semanas.</p>';
      return fonte(DOC.arquivos.equipe, "<code>sa-planejamento.inicial</code> (rever a equipe)")
        + '<section class="painel" aria-label="Capacidade da sprint atual"><header><h2>Capacidade da sprint atual</h2><span>' + daSprint + '</span></header><div class="tiles">'
        + tile("Pessoas ativas", ativos.length, M.length > ativos.length ? pl(M.length - ativos.length, "inativa", "inativas") + " (seguem no histórico)" : "ninguém inativo")
        + tile("Horas por semana", horas(() => true) + " <small>h</small>", "desenvolvimento " + horas((m) => m.desenvolvedor) + " · especificação " + horas((m) => m.especificador) + " · produto " + horas((m) => m.produto))
        + tile("Ausências na sprint", SP ? naSprint.length : "—", naSprint.length ? naSprint.map(({ m, a }) => esc(m.nome) + " " + periodo(a)).join(" · ") : SP ? "ninguém fora na sprint" : "sem sprint planejada")
        + tile("Quem decide", produto.length ? esc(produto.join(", ")) : "—", "produto: ordena o backlog, aprova pitch, PRD e ficha") + "</div></section>"
        + '<div class="pessoas">' + [...ativos, ...M.filter((m) => !m.ativo)].map((m) => { const q = emCurso(m), prox = m.ausencias.filter((a) => a.fim >= DOC.hoje);
          return '<article class="pessoa' + (m.ativo ? "" : " inativa") + '"><header><i class="av">' + esc(iniciais(m.nome)) + "</i><div><h3>" + esc(m.nome) + "</h3>" + (m.usuario ? "<code>" + esc(m.usuario) + "</code>" : "") + "</div>" + (m.ativo ? "" : '<span class="ja">inativa</span>') + "</header>"
            + '<p class="papeis">' + (papeis(m) || '<span class="geral">sem papel marcado</span>') + "</p><dl><dt>Horas por semana</dt><dd>" + (m.horas_semana != null ? m.horas_semana + " h" : "—") + "</dd><dt>Ausências</dt><dd>" + (prox.length ? prox.map(periodo).join(" · ") : "—")
            + "</dd><dt>Em andamento agora</dt><dd>" + (!m.ativo ? "—" : q ? pl(q, "item", "itens") + " no quadro" : "nada puxado") + "</dd>" + (m.elm_login ? "<dt>Login no ELM</dt><dd><code>" + esc(m.elm_login) + "</code></dd>" : "") + "</dl></article>"; }).join("") + "</div>"
        + bloco("Ausências", pl(comAusencia.reduce((s, x) => s + x.as.length, 0), "prevista", "previstas"), "seis semanas a partir de " + dia(de) + (SP ? " · ao fundo, a sprint atual" : ""), tempo);
    },
    acordos() {
      const A = DOC.acordos.valores, R = DOC.acordos.medido, T = DOC.acordos.duracao_por_tamanho || {}, simNao = (x) => (x === true ? "sim" : x === false ? "não" : "—");
      const wip = Q.wip.map((w) => tile("WIP · " + esc(w.nome), w.atual + " <small>de " + w.limite + "</small>", "conta fatias e bugs do backlog inteiro",
        med(w.limite ? Math.round(100 * w.atual / w.limite) : 0, w.atual > w.limite ? "estourado" : w.atual === w.limite ? "cheio" : "") + (w.atual > w.limite ? estado("critico", "estourado") : w.atual === w.limite ? estado("atencao", "no limite: ninguém puxa") : ""))).join("");
      const tiles = (A.timebox_semanas != null ? tile("Timebox", esc(A.timebox_semanas) + " <small>" + (A.timebox_semanas === 1 ? "semana" : "semanas") + "</small>", SP ? "sprint atual: " + dia(SP.inicio) + " → " + dia(SP.fim) : "sem sprint planejada") : "") + wip
        + (A.sle && A.sle.dias != null ? tile("SLE", esc(A.sle.percentual ?? "—") + "% <small>em até " + pl(A.sle.dias, "dia", "dias") + "</small>", R && R.sle ? "sprint atual: " + R.sle.dentro + " de " + pl(R.sle.medidos, "linha", "linhas") : "sem linha concluída na sprint atual",
          R && R.sle ? estado(R.sle.pct >= R.sle.alvo ? "bom-s" : "atencao", R.sle.pct + "% · " + (R.sle.pct >= R.sle.alvo ? "dentro do alvo" : "abaixo do alvo")) : "") : "")
        + (A.reserva_capacidade_pct != null ? tile("Reserva de capacidade", esc(A.reserva_capacidade_pct) + "%", R && R.linhas ? "atendimento na sprint atual: " + n(R.atendimento.pct) + "% das linhas" : "para o atendimento, em itens",
          R && R.linhas ? estado(R.atendimento.pct > A.reserva_capacidade_pct ? "atencao" : "bom-s", R.atendimento.pct > A.reserva_capacidade_pct ? "acima da reserva" : "dentro da reserva") : "") : "");
      const dod = Array.isArray(A.dod) ? A.dod : [], tam = Object.entries(A.tamanhos || {}), d = (x) => (x == null ? "—" : pl(x, "dia", "dias").replace(".", ","));
      const C = A.classes_de_servico || {}, AL = A.alertas || {}, DJ = A.disjuntor, linha = (acordo, vale, quem) => '<tr><td class="tit">' + acordo + "</td><td>" + vale + '</td><td class="nw">' + quem + "</td></tr>";
      const demais = [C.urgente != null ? linha("Classe de serviço urgente", esc(C.urgente) + (C.urgente_passa_wip === true ? " · pode passar o WIP em 1" : C.urgente_passa_wip === false ? " · não passa o WIP" : ""), "<code>sa-triar</code> <code>sa-desenvolver</code>") : "",
        linha("Alerta de MR parado", pl(AL.mr_parado_dias ?? 1, "dia", "dias") + " sem movimento" + (AL.mr_parado_dias == null ? " (padrão)" : ""), "<code>sa-status</code>"),
        linha("Alerta de impedimento", pl(AL.impedimento_dias ?? 7, "dia", "dias") + " impedido" + (AL.impedimento_dias == null ? " (padrão)" : ""), "<code>sa-status</code>"),
        DJ ? linha("Disjuntor do autopilot", [DJ.tentativas != null && pl(DJ.tentativas, "tentativa", "tentativas"), DJ.horas != null && pl(DJ.horas, "hora", "horas"), DJ.creditos != null && DJ.creditos + " créditos"].filter(Boolean).join(" · ") + " por item", "<code>sa-desenvolver.codificar</code>") : "",
        A.id_no_commit != null ? linha("Id da tarefa no commit", simNao(A.id_no_commit), "commit na branch base") : "",
        A.ct_no_teste != null ? linha("Marca do cenário no teste", simNao(A.ct_no_teste) + (A.ct_no_teste === true ? ": <code>FT-nnn CT-nn</code>" : ""), "<code>sa-desenvolver.codificar</code>") : ""].filter(Boolean);
      return fonte(DOC.arquivos.acordos, "<code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto")
        + (tiles ? '<section class="painel" aria-label="Fluxo"><header><h2>Fluxo</h2><span>os limites contra o quadro de agora · ' + (SP ? "sprint atual, " + esc(SP.chave) : "sem sprint") + '</span></header><div class="tiles">' + tiles + "</div></section>" : "")
        + '<div class="duas">' + (dod.length ? bloco("Definição de pronto (DoD)", pl(dod.length, "item", "itens"), "", '<ul class="check">' + dod.map((x) => "<li>" + CERTO + md(x) + "</li>").join("") + "</ul>") : "")
        + (tam.length ? bloco("Tamanhos", tam.map(([k]) => k).join(" · "), "maior que o último é épico", "<table><thead><tr><th>Tamanho</th><th>Acordo</th><th>Itens medidos</th><th>Mediana</th><th>85% em até</th></tr></thead><tbody>"
          + tam.map(([k, v]) => '<tr><td class="id">' + esc(k) + '</td><td class="tit">' + esc(v) + "</td><td>" + (T[k] ? T[k].itens : "—") + '</td><td class="nw">' + d(T[k] && T[k].mediana) + '</td><td class="nw">' + d(T[k] && T[k].p85) + "</td></tr>").join("") + "</tbody></table>") : "") + "</div>"
        + bloco("Demais acordos", demais.length, "com quem lê cada um", "<table><thead><tr><th>Acordo</th><th>Vale</th><th>Quem lê</th></tr></thead><tbody>" + demais.join("") + "</tbody></table>");
    },
    entregas() {
      const S = DOC.entregas;
      return fonte(DOC.arquivos.entregas, "<code>sa-planejamento.review</code> (passo historico)")
        + (S.map((s, k) => bloco(s.chave, s.inicio ? dataBr(s.inicio) + " → " + dataBr(s.fim) : "", s.meta ? "Meta: " + md(s.meta) + (s.resultado ? ' — <b class="' + (s.resultado === "atingida" ? "ok" : "nok") + '">' + s.resultado + "</b>" : "") : "",
          '<div class="notas">' + (s.grupos.map((g) => '<h3><span class="selo">' + esc(g.titulo) + "</span></h3><ul>" + g.itens.map((i) => "<li>" + md(i) + "</li>").join("") + "</ul>").join("") || '<p class="geral">Nenhuma entrega registrada.</p>')
            + '<p class="tambem"><a href="/review/?sprint=' + encodeURIComponent(s.chave) + '">Review desta sprint</a> · <a href="/retrospectiva/?sprint=' + encodeURIComponent(s.chave) + '">Retrospectiva desta sprint</a></p></div>', k === 0)).join("")
          || '<p class="nada">O histórico ainda não tem sprint: a <code>sa-planejamento.review</code> grava a primeira.</p>');
    },
    regras() {
      const R = DOC.regras, ultima = R.regras.map((r) => r.desde).filter(Boolean).sort().at(-1), origem = (o) => (o ? esc(o) : '<span class="geral">—</span>');
      return fonte(DOC.arquivos.regras + " · ## Regras aprendidas", "só a <code>sa-planejamento.retrospectiva</code>")
        + '<div class="barra-i"><input class="busca" id="filtro-regras" type="search" placeholder="Filtrar por regra ou origem" aria-label="Filtrar regras"><span class="conta" id="conta-regras"></span></div>'
        + bloco("Regras aprendidas", R.regras.length, "todos os agentes leem como steering", R.regras.length ? '<table id="regras"><thead><tr><th>Regra</th><th>Origem</th><th>Desde</th></tr></thead><tbody>'
          + R.regras.map((r) => '<tr><td class="tit">' + md(r.regra) + (ultima && r.desde === ultima ? '<span class="ja">da última retrospectiva</span>' : "") + '</td><td class="id">' + origem(r.origem) + '</td><td class="nw">' + (r.desde ? dataBr(r.desde) : "") + "</td></tr>").join("") + "</tbody></table>"
          : '<p class="nada">Nenhuma regra ainda: elas nascem das lições que a retrospectiva mantém.</p>')
        + (R.licoes.length ? bloco("Lições à espera da próxima retrospectiva", R.licoes.length, "dos itens concluídos na sprint atual: ainda não são regra", "<table><tbody>"
          + R.licoes.map((l) => '<tr><td class="tit">' + md(l.texto) + (l.detalhe ? "<small>" + md(l.detalhe) + "</small>" : "") + '</td><td class="id">' + origem(l.origem) + "</td></tr>").join("") + "</tbody></table>", false) : "");
    },
  };
  const NOMES = [["quadro", "Quadro"], ["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["regras", "Regras aprendidas"]].filter(([id]) => id === "quadro" || DOC[id]);
  const abas = $("#abas"), telas = $("#telas"), onde = $("#onde");
  // a review e a retrospectiva são páginas próprias do painel: a aba leva a elas
  abas.innerHTML = NOMES.map(([id, nome]) => '<a href="#' + id + '">' + esc(nome) + "</a>").join("") + '<a href="/review/">Review</a><a href="/retrospectiva/">Retrospectiva</a>';
  abas.hidden = false;
  function ir() {
    const pedida = location.hash.slice(1), id = NOMES.some(([x]) => x === pedida) ? pedida : "quadro";
    raiz.dataset.tela = id;
    for (const a of abas.querySelectorAll("a")) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    onde.firstChild.textContent = id === "quadro" ? "Quadro Kanban" : NOMES.find(([x]) => x === id)[1];
    telas.innerHTML = id === "quadro" ? "" : '<section class="tela" aria-label="' + esc(NOMES.find(([x]) => x === id)[1]) + '">' + TELA[id]() + "</section>";
    telas.scrollTop = 0;
    if (id === "regras") filtrar();
  }
  // o filtro das regras: pela regra ou pela origem
  function filtrar() {
    const q = ($("#filtro-regras")?.value || "").trim().toLowerCase(), ls = [...document.querySelectorAll("#regras tbody tr")];
    let vis = 0;
    for (const l of ls) { l.hidden = !!q && !l.textContent.toLowerCase().includes(q); if (!l.hidden) vis++; }
    if ($("#conta-regras")) $("#conta-regras").textContent = q ? vis + " de " + pl(ls.length, "regra", "regras") : pl(ls.length, "regra", "regras");
  }
  telas.addEventListener("input", (e) => { if (e.target.id === "filtro-regras") filtrar(); });
  addEventListener("hashchange", ir);
  ir();
}
