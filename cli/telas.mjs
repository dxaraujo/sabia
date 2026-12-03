// As telas de documentação da página do quadro (`sabia painel`) (Equipe, Acordos, Entregas, Roadmap, Métricas, Regras
// aprendidas, Documentos e Projeto) e as abas que trocam entre elas e o quadro. Tudo aqui só mostra: os dados vêm de
// `documentos.mjs`, embutidos em `documentos` no JSON da página. Sem eles (ou sem nenhum arquivo), as abas não aparecem
// e a página é só o quadro. O desenho: o destaque fica só no que pede atenção; o resto é texto comum ou bloco leve.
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
.tela .bloco{margin-inline:0}
/* o bloco leve (o que é consulta), a tabela solta (o principal da tela), a linha de resumo e o rodapé com a fonte */
.bloco.leve{background:none;box-shadow:inset 0 0 0 1px var(--suave-h);margin-bottom:8px}
.bloco.leve summary h2{font-weight:500;color:var(--ink)}
.bloco.leve .rola{background:none}
.rola.solta{margin:0 0 14px;box-shadow:var(--sombra)}
.linha-r{margin:0 0 12px;font-size:15px;line-height:22px;color:var(--ink)}
.linha-r b{font:600 18px/22px var(--display);color:var(--title)}
.linha-r.men,.men{font-size:13px;color:var(--muted)}
.alerta{display:inline-flex;align-items:baseline;gap:6px;padding:1px 10px;border-radius:999px;background:color-mix(in srgb,var(--atencao) 18%,var(--card));color:var(--title);font-weight:600;font-size:13px}
.alerta.leve-a{background:var(--suave);font-weight:500}
.pe{margin:14px 0 0;font-size:12px;color:var(--muted)}
.pe code{font-size:11px;background:none;padding:0;color:var(--muted)}
.av{display:inline-grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;background:var(--suave);color:var(--title);font:600 12px/1 var(--display);font-style:normal}
.med{display:inline-block;width:90px;height:6px;margin-left:8px;border-radius:3px;background:var(--suave);overflow:hidden;vertical-align:middle}
.med i{display:block;height:100%;border-radius:3px;background:var(--blue)}
.med.cheio i{background:var(--atencao)}
.med.estourado i{background:var(--critico)}
td .ponto,.agora .ponto,.sub .ponto,.res .ponto{margin-right:7px}
td.num,th.num,.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--title)}
th.num{color:var(--muted)}
td.tit small{display:block;font-weight:400;color:var(--muted)}
.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:0 14px;align-items:start}
.barra-i{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px}
.barra-i .busca{margin-left:auto}
.tela a.item{font:600 12px/18px var(--mono)}
/* equipe: uma linha por pessoa; só quem está fora nesta sprint e o papel produto têm cor */
.gente td{vertical-align:middle;padding:10px 14px}
.pessoa-l{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--title)}
.pessoa-l span{display:grid;min-width:0}
.pessoa-l small{font:500 11px/14px var(--mono);color:var(--muted)}
.papel{display:inline-block;margin-right:6px;font-size:12px;color:var(--muted)}
.papel.forte{padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--orange) 20%,var(--card));color:var(--title);font-weight:600}
.ausente{padding:2px 10px;border-radius:999px;background:color-mix(in srgb,var(--atencao) 22%,var(--card));color:var(--title);white-space:nowrap}
.depois{font-size:13px;color:var(--muted)}
details.menor{margin:0 0 6px;font-size:13px;color:var(--muted)}
details.menor summary{padding:4px 0}
details.menor p{padding:2px 0 6px 16px}
.tempo{display:grid;gap:6px;padding:10px 14px}
.tempo-l{display:grid;grid-template-columns:110px 1fr;gap:12px;align-items:center;font-size:13px;color:var(--title)}
.semanas{display:grid;grid-template-columns:repeat(6,1fr);font-size:12px;color:var(--muted)}
.semanas i{font-style:normal;padding-left:4px;box-shadow:inset 1px 0 0 var(--suave-h)}
.faixa-t{position:relative;height:16px;border-radius:4px;background:var(--suave);overflow:hidden}
.faixa-t i{position:absolute;top:3px;bottom:3px;min-width:6px;border-radius:3px;background:var(--atencao)}
.faixa-t b{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--brand) 20%,transparent)}
/* acordos: a faixa do que pede atenção agora e a tabela do acordo contra o medido */
.agora{margin:0 0 14px;padding:14px 18px;border-radius:var(--r);background:color-mix(in srgb,var(--atencao) 14%,var(--card));box-shadow:inset 4px 0 0 var(--atencao)}
.agora h2{font:600 12px/16px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--title)}
.agora p{margin-top:4px;font-size:15px;line-height:22px;color:var(--title)}
.acordos td{padding:10px 14px;vertical-align:middle}
.acordos td:first-child{color:var(--title)}
.acordos tr.forte td:first-child{font-weight:600}
.check{list-style:none;margin:0;padding:6px 14px 10px;font-size:13px;color:var(--title)}
.check li{display:flex;align-items:center;gap:8px;padding:4px 0}
.check svg,.res svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--bom);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
/* entregas: a última sprint aberta, as anteriores em bloco leve */
.entrega{margin:0 0 14px;padding:18px 22px 16px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.entrega.dentro{margin:0;padding:2px 14px 12px;background:none;box-shadow:none}
.entrega header{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 12px}
.entrega header h2{font-size:18px;line-height:24px}
.entrega header span{font-size:13px;color:var(--muted)}
.entrega .res{display:inline-flex;align-items:center;gap:5px;margin-left:auto;font-weight:600;color:var(--title)}
.entrega .res.ok{color:var(--bom)}
.entrega .meta{margin-top:2px;font-size:14px;color:var(--ink)}
.entrega h3{margin:16px 0 4px;font:600 12px/16px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.novid{list-style:none;margin:0;padding:0}
.novid li{display:grid;grid-template-columns:1fr auto;gap:0 14px;padding:8px 0;border-top:1px solid var(--mesa)}
.novid li:first-child{border-top:0}
.novid b{font-size:15px;line-height:21px;font-weight:600;color:var(--title)}
.novid span{grid-column:1;font-size:13px;color:var(--ink)}
.novid small{grid-column:2;grid-row:1/3;align-self:center;font:500 11px/16px var(--mono);color:var(--muted)}
.novid small a,.regras small a,.simples a{color:inherit}
.simples{margin:0;padding-left:18px;font-size:13px;color:var(--ink)}
.simples small{margin-left:6px;color:var(--muted)}
.tambem{margin-top:14px;padding-top:10px;border-top:1px solid var(--mesa);font-size:13px;color:var(--muted)}
/* roadmap: só a release em curso tem a borda e o título maior */
.release{margin:0 0 8px;border-radius:var(--r);box-shadow:inset 0 0 0 1px var(--suave-h)}
.release.atual{background:var(--card);box-shadow:var(--sombra),inset 4px 0 0 var(--yellow)}
.release summary{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:12px 16px;list-style:none}
.release summary::-webkit-details-marker{display:none}
.rn{font:600 13px/20px var(--mono);color:var(--muted)}
.release h2{font-size:14px;line-height:20px;font-weight:500;color:var(--ink)}
.release.atual h2{font-size:17px;line-height:24px;font-weight:600;color:var(--title)}
.tag{padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--yellow) 35%,var(--card));font:600 11px/18px var(--body);color:var(--title)}
.tag.fraca{background:var(--suave);font-weight:500}
.prev{margin-left:auto;font-size:13px;color:var(--muted)}
.prev b{color:var(--title)}
.prog{min-width:150px;font-size:12px;color:var(--muted);white-space:nowrap}
.prog .med{margin:0 8px 0 0}
.release ul{list-style:none;margin:0;padding:0 16px 12px 48px;font-size:13px;color:var(--ink)}
.release li{padding:3px 0}
.release li a{margin-right:8px}
.release li small{margin-left:8px;color:var(--muted)}
/* métricas: três números grandes e a vazão por sprint; o feito abaixo do previsto é o único com cor */
.heroi{display:flex;align-items:flex-start;flex-wrap:wrap;gap:14px 48px;margin:0 0 14px;padding:18px 22px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.heroi .rot{font:600 12px/16px var(--body);color:var(--muted)}
.heroi .val{font:600 34px/40px var(--display);color:var(--title);font-variant-numeric:tabular-nums}
.heroi .val small{font:500 13px/16px var(--body);color:var(--muted)}
.heroi .sub{font-size:12px;color:var(--muted)}
.vaz{padding:12px 18px 14px;display:grid;gap:8px}
.vaz-l{display:grid;grid-template-columns:120px 1fr 50px 64px 54px 54px;gap:12px;align-items:center;min-width:480px;font-size:13px;color:var(--title)}
.vaz-l.topo{font-size:12px;font-weight:600;color:var(--muted)}
.vaz-l.topo span:nth-child(n+3){text-align:right}
.vaz-l b{font-weight:500}
.vaz-l b small{font-weight:400;color:var(--muted)}
.barra-v{height:14px}
.barra-v i{display:block;height:100%;border-radius:3px;background:var(--blue)}
.num.baixo{color:var(--critico);font-weight:600}
.escolha{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:10px 12px 6px}
/* regras: o texto em tamanho de leitura; as da última retrospectiva primeiro, com a marca */
.regras{list-style:none;margin:0;padding:4px 0}
.regras li{display:flex;align-items:baseline;gap:10px;padding:10px 18px;border-top:1px solid var(--mesa);font-size:15px;line-height:22px;color:var(--title)}
.regras li:first-child{border-top:0}
.regras li span{flex:1}
.regras li.nova{box-shadow:inset 3px 0 0 var(--yellow)}
.regras em{font:600 11px/18px var(--body);font-style:normal;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--yellow) 35%,var(--card))}
.regras small{font:500 11px/16px var(--mono);color:var(--muted);white-space:nowrap}
/* documentos: o índice; o conteúdo é da página do item */
.indice td{padding:10px 14px;vertical-align:middle}
.indice td.tit a{color:var(--title);text-decoration:none;font-size:14px}
.indice td.tit a:hover{text-decoration:underline}
.chip{display:inline-block;margin:1px 4px 1px 0;padding:1px 9px;border-radius:999px;background:var(--suave);font:500 12px/20px var(--body);text-decoration:none;white-space:nowrap}
.chip:hover{background:var(--suave-h)}
.falta{display:inline-block;margin:1px 4px 1px 0;padding:1px 9px;border-radius:999px;background:color-mix(in srgb,var(--atencao) 20%,var(--card));font:600 12px/20px var(--body);color:var(--title);white-space:nowrap}
@media (max-width:820px){.abas{padding-inline:12px}.tempo-l{grid-template-columns:96px 1fr}.vaz{overflow-x:auto}.prev{margin-left:0}.release ul{padding-left:16px}}
`;

/** O cliente das telas: desenha as abas e, a cada troca (o `#<tela>` do endereço), a tela pedida. O quadro é a tela
 *  inicial e segue com o cliente dele. */
export function telasCliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), Q = D.quadro, DOC = D.documentos, raiz = document.documentElement;
  const $ = (s) => document.querySelector(s);
  if (!DOC) return;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // o item que o backlog conhece ganha o link para a página dele
  const CARD = new Map(Q.itens.map((c) => [c.id, c])), elo = (id, cls) => (CARD.has(id) ? '<a class="' + (cls || "item") + '" href="/item/' + encodeURIComponent(id) + '">' + esc(id) + "</a>" : esc(id));
  // o texto do .md numa linha: escapado, com o **negrito**, o `código` e os ids de item
  const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\b[A-Z]{2,3}-\d{1,5}\b(?![^<]*<\/code>)/g, (m) => elo(m));
  const dataBr = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => dataBr(d).slice(0, 5);
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const n = (x) => (x == null ? "—" : String(x).replace(".", ","));
  const pl = (q, um, muitos) => n(q) + " " + (q === 1 ? um : muitos), emDias = (x) => (x == null ? "—" : pl(x, "dia", "dias"));
  const SETA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>', CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  const pe = (arquivo, muda) => '<p class="pe">Só leitura · <code>' + esc(arquivo) + "</code> · " + muda + "</p>";
  // o bloco que abre e fecha: o leve é o de consulta, sem fundo
  const bloco = (titulo, conta, corpo, o) => '<details class="bloco' + (o && o.leve ? " leve" : "") + '"' + (o && o.aberto === false ? "" : " open") + "><summary>" + SETA + "<h2>" + esc(titulo) + "</h2><span>" + esc(conta) + '</span></summary><div class="rola">' + corpo + "</div></details>";
  const nada = (texto) => '<p class="nada">' + texto + "</p>";
  const med = (p, cls) => '<span class="med ' + (cls || "") + '" role="img" aria-label="' + p + '%"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></span>';
  const ponto = (nivel) => '<span class="ponto ' + nivel + '"></span>';
  const SP = DOC.sprint, M = DOC.metricas;
  // a situação do item como o quadro a chama: o nome da raia ou, sem raia, a situação
  const situacao = (c) => (Q.situacoes || {})[c.status] || (Q.colunas.find((x) => x.id === c.coluna) || {}).nome || c.status || "";
  // a sprint das entregas na tela Métricas: a escolhida ou a mais nova com entrega
  let sprintM = null;

  const TELA = {
    equipe() {
      const E = DOC.equipe, ativos = E.filter((m) => m.ativo), inativos = E.filter((m) => !m.ativo), NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id));
      if (!E.length) return nada("O <code>" + esc(DOC.arquivos.equipe) + "</code> não tem ninguém em <code>membros</code>: a <code>sa-planejamento.inicial</code> cadastra a equipe.");
      const horas = (f) => ativos.filter(f).reduce((s, m) => s + (m.horas_semana || 0), 0), iniciais = (x) => { const p = String(x).trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
      const periodo = (a) => (a.inicio === a.fim ? "em " + dia(a.inicio) : "de " + dia(a.inicio) + " a " + dia(a.fim)), papeis = (m) => ["produto", "desenvolvedor", "especificador"].filter((p) => m[p]);
      // fora nesta sprint: a ausência que cruza a sprint atual e ainda não acabou
      const nestaSprint = (a) => Boolean(SP) && a.inicio <= SP.fim && a.fim >= SP.inicio && a.fim >= DOC.hoje, fora = ativos.reduce((s, m) => s + m.ausencias.filter(nestaSprint).length, 0);
      const emCurso = (m) => Q.itens.filter((c) => c.responsavel && c.responsavel === m.usuario && NO_GRUPO.has(c.coluna)).length;
      const ausencias = (m) => { const prox = m.ausencias.filter((a) => a.fim >= DOC.hoje).sort((a, b) => a.inicio.localeCompare(b.inicio));
        return prox.length ? prox.map((a) => (nestaSprint(a) ? '<b class="ausente">fora ' + periodo(a) + "</b>" : '<span class="depois">fora ' + periodo(a) + "</span>")).join(" ") : '<span class="men">—</span>'; };
      // a linha do tempo: seis semanas a partir do início da sprint atual (sem sprint, de hoje), com a sprint ao fundo
      const de = SP ? SP.inicio : DOC.hoje, JANELA = 42, pos = (d) => Math.max(0, Math.min(100, 100 * dias(de, d) / JANELA));
      const mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10), ate = mais(de, JANELA - 1);
      const comAusencia = ativos.map((m) => ({ m, as: m.ausencias.filter((a) => a.fim >= de && a.inicio <= ate) })).filter((x) => x.as.length);
      const fundo = SP ? '<b style="left:0;width:' + pos(mais(SP.fim, 1)) + '%" title="' + esc(SP.chave) + '"></b>' : "";
      const tempo = '<div class="tempo"><div class="tempo-l"><span></span><div class="semanas">' + [0, 1, 2, 3, 4, 5].map((k) => "<i>" + dia(mais(de, 7 * k)) + "</i>").join("") + "</div></div>"
        + comAusencia.map(({ m, as }) => '<div class="tempo-l"><span>' + esc(m.nome) + '</span><div class="faixa-t">' + fundo + as.map((a) => '<i style="left:' + pos(a.inicio) + "%;width:" + (pos(mais(a.fim, 1)) - pos(a.inicio)) + '%" title="fora ' + periodo(a) + '"></i>').join("") + "</div></div>").join("")
        + (SP ? '<p class="men">ao fundo, a sprint atual</p>' : "") + "</div>";
      return '<p class="linha-r"><b>' + ativos.length + "</b> " + (ativos.length === 1 ? "pessoa" : "pessoas") + " · <b>" + horas(() => true) + ' h</b> por semana <span class="men">(desenvolvimento ' + horas((m) => m.desenvolvedor) + " · especificação " + horas((m) => m.especificador) + " · produto " + horas((m) => m.produto) + ")</span>"
        + (fora ? ' · <span class="alerta">' + ponto("atencao") + pl(fora, "ausência", "ausências") + " nesta sprint</span>" : "") + "</p>"
        + (ativos.length ? '<div class="rola solta"><table class="gente"><thead><tr><th>Pessoa</th><th>Papéis</th><th>Ausências</th><th class="num">Horas</th><th class="num">Em andamento</th></tr></thead><tbody>'
          + ativos.map((m) => { const q = emCurso(m); return '<tr><td><div class="pessoa-l"><i class="av">' + esc(iniciais(m.nome)) + "</i><span><b>" + esc(m.nome) + "</b>" + (m.usuario ? "<small>" + esc(m.usuario) + "</small>" : "") + "</span></div></td><td>"
            + (papeis(m).map((p) => '<span class="papel' + (p === "produto" ? " forte" : "") + '">' + p + "</span>").join("") || '<span class="men">sem papel marcado</span>') + "</td><td>" + ausencias(m) + '</td><td class="num">' + (m.horas_semana != null ? m.horas_semana + " h" : "—")
            + '</td><td class="num men">' + (q ? pl(q, "item", "itens") : "nada puxado") + "</td></tr>"; }).join("") + "</tbody></table></div>" : nada("Ninguém ativo na equipe."))
        + (comAusencia.length ? bloco("Ausências nas próximas 6 semanas", comAusencia.reduce((s, x) => s + x.as.length, 0), tempo, { leve: true }) : "")
        + (inativos.length ? '<details class="menor"><summary>' + pl(inativos.length, "pessoa inativa", "pessoas inativas") + "</summary>" + inativos.map((m) => "<p>" + esc(m.nome) + (papeis(m).length ? " · " + papeis(m).join(" · ") : "") + " · segue no histórico</p>").join("") + "</details>" : "")
        + pe(DOC.arquivos.equipe, "muda pela <code>sa-planejamento.inicial</code> (rever a equipe)");
    },
    acordos() {
      const A = DOC.acordos.valores, R = DOC.acordos.medido, T = DOC.acordos.duracao_por_tamanho || {}, sle = A.sle && A.sle.dias != null ? A.sle : null, medidoSle = R && R.sle, reserva = A.reserva_capacidade_pct;
      // o que pede atenção agora: o WIP no limite ou estourado, o SLE abaixo do alvo e o atendimento acima da reserva
      const atencao = [], linhas = [], linha = (acordo, vale, agora, forte) => linhas.push('<tr' + (forte ? ' class="forte"' : "") + "><td>" + acordo + "</td><td>" + vale + "</td><td>" + agora + "</td></tr>");
      let critico = false;
      for (const w of Q.wip) {
        const cheio = w.atual === w.limite, estourado = w.atual > w.limite, conta = w.atual + " de " + w.limite;
        if (estourado) { critico = true; atencao.push("<b>WIP de " + esc(w.nome) + " estourado: " + conta + ".</b> Ninguém puxa item novo até voltar ao limite."); }
        else if (cheio) atencao.push("<b>WIP de " + esc(w.nome) + " no limite: " + conta + ".</b> Ninguém puxa item novo até um sair.");
        linha("WIP · " + esc(w.nome), "até " + esc(w.limite), ponto(estourado ? "critico" : cheio ? "atencao" : "bom-s") + (cheio || estourado ? "<b>" + conta + "</b>" : conta) + " " + med(w.limite ? Math.round(100 * w.atual / w.limite) : 0, estourado ? "estourado" : cheio ? "cheio" : ""), cheio || estourado);
      }
      if (sle) {
        const abaixo = medidoSle && sle.percentual != null && medidoSle.pct < sle.percentual;
        if (abaixo) atencao.push("<b>SLE abaixo do alvo: " + medidoSle.pct + "% em até " + pl(sle.dias, "dia", "dias") + ".</b> O acordo é " + esc(sle.percentual) + "%, medido na sprint atual.");
        linha("SLE", (sle.percentual != null ? esc(sle.percentual) + "% " : "") + "em até " + pl(sle.dias, "dia", "dias"), medidoSle ? ponto(abaixo ? "atencao" : "bom-s") + (abaixo ? "<b>" + medidoSle.pct + "%</b>" : medidoSle.pct + "%") + ' <span class="men">na sprint atual</span>' : '<span class="men">sem item medido</span>', abaixo);
      }
      if (reserva != null) {
        const usado = R && R.linhas ? R.atendimento.pct : null, acima = usado != null && usado > reserva;
        if (acima) atencao.push("<b>Atendimento acima da reserva: " + usado + "% das linhas da sprint.</b> A reserva é de " + esc(reserva) + "%.");
        linha("Reserva para atendimento", esc(reserva) + "% da capacidade", usado != null ? ponto(acima ? "atencao" : "bom-s") + (acima ? "<b>" + usado + "% das linhas</b>" : usado + "% das linhas") + ' <span class="men">nesta sprint</span>' : '<span class="men">sem sprint</span>', acima);
      }
      if (A.timebox_semanas != null) linha("Timebox", pl(A.timebox_semanas, "semana", "semanas"), '<span class="men">' + (!SP ? "sem sprint" : DOC.hoje > SP.fim ? "a sprint acabou em " + dia(SP.fim) : DOC.hoje < SP.inicio ? "a sprint começa em " + dia(SP.inicio) : "dia " + (dias(SP.inicio, DOC.hoje) + 1) + " de " + (dias(SP.inicio, SP.fim) + 1)) + "</span>");
      const dod = Array.isArray(A.dod) ? A.dod : [], tam = Object.entries(A.tamanhos || {});
      const C = A.classes_de_servico || {}, AL = A.alertas || {}, DJ = A.disjuntor, par = (a, v) => '<tr><td class="tit">' + a + "</td><td>" + v + "</td></tr>";
      const demais = [C.urgente != null ? par("Urgente", esc(C.urgente) + (C.urgente_passa_wip === true ? " · pode passar o WIP em 1" : C.urgente_passa_wip === false ? " · não passa o WIP" : "")) : "",
        par("Alertas", "MR parado há " + pl(AL.mr_parado_dias ?? 1, "dia", "dias") + " · impedimento há " + pl(AL.impedimento_dias ?? 7, "dia", "dias")),
        DJ ? par("Disjuntor do autopilot", [DJ.tentativas != null && pl(DJ.tentativas, "tentativa", "tentativas"), DJ.horas != null && pl(DJ.horas, "hora", "horas"), DJ.creditos != null && esc(DJ.creditos) + " créditos"].filter(Boolean).join(" · ") + " por item") : "",
        A.id_no_commit != null || A.ct_no_teste != null ? par("Commit e teste", [A.id_no_commit != null && (A.id_no_commit ? "com" : "sem") + " id da tarefa no commit", A.ct_no_teste != null && (A.ct_no_teste ? "com" : "sem") + " a marca do cenário no teste"].filter(Boolean).join(" · ")) : ""].filter(Boolean);
      return (Object.keys(A).length ? "" : nada("O <code>" + esc(DOC.arquivos.acordos) + "</code> está vazio: a <code>sa-planejamento.inicial</code> grava os acordos do time; até lá valem só os padrões abaixo."))
        + (atencao.length ? '<div class="agora"><h2>' + ponto(critico ? "critico" : "atencao") + "Atenção agora</h2>" + atencao.map((x) => "<p>" + x + "</p>").join("") + "</div>" : "")
        + (linhas.length ? '<div class="rola solta"><table class="acordos"><thead><tr><th>Acordo</th><th>Vale</th><th>Agora</th></tr></thead><tbody>' + linhas.join("") + "</tbody></table></div>" : "")
        + '<div class="duas">' + (dod.length ? bloco("Definição de pronto", pl(dod.length, "item", "itens"), '<ul class="check">' + dod.map((x) => "<li>" + CERTO + "<span>" + md(x) + "</span></li>").join("") + "</ul>") : "")
        + (tam.length ? bloco("Tamanhos", "o acordo e o que se mede", "<table><thead><tr><th></th><th>Acordo</th><th>Mediana real</th></tr></thead><tbody>"
          + tam.map(([k, v]) => '<tr><td class="id">' + esc(k) + "</td><td>" + esc(v) + "</td><td>" + (T[k] ? emDias(T[k].mediana) + ' <span class="men">em ' + pl(T[k].itens, "item", "itens") + "</span>" : '<span class="men">—</span>') + "</td></tr>").join("") + "</tbody></table>") : "") + "</div>"
        + bloco("Demais acordos", demais.length, "<table><tbody>" + demais.join("") + "</tbody></table>", { leve: true })
        + pe(DOC.arquivos.acordos, "muda pela <code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto");
    },
    entregas() {
      const S = DOC.entregas, total = (s) => s.grupos.filter((g) => !/^Épicos/i.test(g.titulo)).reduce((q, g) => q + g.itens.length, 0);
      if (!S.length) return nada("O histórico ainda não tem sprint: a <code>sa-planejamento.review</code> grava a primeira.") + pe(DOC.arquivos.entregas, "muda pela <code>sa-planejamento.review</code>");
      const ref = (r) => (CARD.has(r) ? elo(r, "ref") : esc(r));
      // novidade e correção: o título do que mudou em negrito e a frase; atendimento e épico: uma lista comum
      const grupo = (g) => "<h3>" + esc(g.titulo) + "</h3>" + (g.itens.some((i) => i.frase || i.refs.length)
        ? '<ul class="novid">' + g.itens.map((i) => "<li><b>" + md(i.titulo) + "</b>" + (i.frase ? "<span>" + md(i.frase) + "</span>" : "") + (i.refs.length ? "<small>" + i.refs.map(ref).join(" · ") + "</small>" : "") + "</li>").join("") + "</ul>"
        : '<ul class="simples">' + g.itens.map((i) => "<li>" + (i.id ? ref(i.id) + " · " : "") + md(i.titulo) + (i.nota ? "<small>" + md(i.nota) + "</small>" : "") + "</li>").join("") + "</ul>");
      const corpo = (s) => (s.grupos.map(grupo).join("") || '<p class="men">Nenhuma entrega registrada nesta sprint.</p>')
        + '<p class="tambem"><a href="/review/?sprint=' + encodeURIComponent(s.chave) + '">Review desta sprint</a> · <a href="/retrospectiva/?sprint=' + encodeURIComponent(s.chave) + '">Retrospectiva desta sprint</a>'
        + (M && M.sprints.some((x) => x.chave === s.chave) ? ' · <a href="#metricas" data-sprint="' + esc(s.chave) + '">Métricas</a>' : "") + "</p>";
      const res = (s) => (s.resultado === "atingida" ? '<span class="res ok">' + CERTO + "meta atingida</span>" : s.resultado ? '<span class="res">' + ponto("atencao") + "meta não atingida</span>" : "");
      const [u, ...antes] = S;
      return '<article class="entrega"><header><h2>' + esc(u.chave) + "</h2>" + (u.inicio ? "<span>" + dia(u.inicio) + " → " + dia(u.fim) + "</span>" : "") + res(u) + "</header>" + (u.meta ? '<p class="meta">' + md(u.meta) + "</p>" : "") + corpo(u) + "</article>"
        + antes.map((s) => bloco(s.chave, [s.inicio && dia(s.inicio) + " → " + dia(s.fim), s.resultado && "meta " + s.resultado, pl(total(s), "entrega", "entregas")].filter(Boolean).join(" · "),
          '<div class="entrega dentro">' + (s.meta ? '<p class="meta">' + md(s.meta) + "</p>" : "") + corpo(s) + "</div>", { leve: true, aberto: false })).join("")
        + pe(DOC.arquivos.entregas, "muda pela <code>sa-planejamento.review</code>");
    },
    roadmap() {
      const R = DOC.roadmap, NOME = { "a-moldar": "a moldar", "em-especificacao": "em especificação", fatiado: "fatiado", concluida: "concluído", impedida: "impedido", cancelada: "cancelado" };
      if (!R.length) return nada("O roadmap ainda não tem release: a <code>sa-planejamento.inicial</code> monta a tabela.") + pe(DOC.arquivos.roadmap, "muda pela <code>sa-planejamento</code>");
      return R.map((r) => '<details class="release' + (r.marca === "em curso" ? " atual" : "") + '"' + (r.marca === "em curso" || r.marca === "a seguir" ? " open" : "") + '><summary><span class="rn">' + esc(r.release) + "</span><h2>" + md(r.objetivo || "sem objetivo") + "</h2>"
        + (r.marca ? '<span class="tag' + (r.marca === "em curso" ? "" : " fraca") + '">' + r.marca + "</span>" : "") + '<span class="prev">' + (r.previsao ? "previsão: <b>" + esc(r.previsao) + "</b>" : "sem previsão") + '</span><span class="prog">'
        + (r.fatias ? med(Math.round(100 * r.concluidas / r.fatias)) + r.concluidas + " de " + pl(r.fatias, "fatia", "fatias") : "sem fatias") + "</span></summary><ul>"
        + (r.epicos.map((e) => "<li>" + elo(e.id) + esc(e.titulo || "fora do backlog") + "<small>" + [NOME[e.status] || e.status, e.fatias ? e.concluidas + " de " + e.fatias : null].filter(Boolean).join(" · ") + "</small></li>").join("")
          + r.outros.map((x) => '<li class="men">' + md(x) + "</li>").join("") || '<li class="men">Nenhum épico nesta release.</li>') + "</ul></details>").join("")
        + pe(DOC.arquivos.roadmap, "muda pela <code>sa-planejamento</code> (a previsão, a cada sprint planejada)");
    },
    metricas() {
      const V = M.vazao_media, sle = DOC.acordos && DOC.acordos.valores.sle && DOC.acordos.valores.sle.dias != null ? DOC.acordos.valores.sle : null, T = Object.entries(M.duracao_por_tamanho || {});
      const heroi = (rot, val, sub) => '<div><p class="rot">' + rot + '</p><p class="val">' + val + '</p><p class="sub">' + sub + "</p></div>";
      // a vazão por sprint: as oito mais novas; o feito abaixo do previsto é o único número com cor (a sprint aberta ainda não conta)
      const ls = M.sprints.slice(0, 8), umAno = new Set(M.sprints.map((s) => s.chave.slice(0, 4))).size === 1, curta = (c) => (umAno ? c.replace(/^\d{4}\//, "") : c);
      const maior = Math.max(1, ...ls.map((s) => Math.max(s.vazao.desenvolvimento, s.prevista || 0)));
      const vazao = '<div class="rola solta vaz"><div class="vaz-l topo"><span>Entregas por sprint</span><span>desenvolvimento</span><span>feito</span><span>previsto</span><span>atend.</span><span>espec.</span></div>'
        + ls.map((s) => "<div class=\"vaz-l\"><b>" + esc(curta(s.chave)) + (s.aberta ? " <small>atual</small>" : "") + '</b><span class="barra-v"><i style="width:' + Math.round(100 * s.vazao.desenvolvimento / maior) + '%"></i></span><span class="num' + (!s.aberta && s.prevista != null && s.vazao.desenvolvimento < s.prevista ? " baixo" : "") + '">'
          + s.vazao.desenvolvimento + '</span><span class="num men">' + n(s.prevista) + '</span><span class="num men">' + s.vazao.atendimento + '</span><span class="num men">' + s.vazao["especificação"] + "</span></div>").join("") + "</div>";
      const S = M.sprints.find((s) => s.chave === sprintM) || M.sprints.find((s) => s.entregas.length) || M.sprints[0], r = S.resumo, L = r.lead_medio, naS = "na " + esc(S.chave), comAtend = S.entregas.some((e) => e.dias.atendimento != null);
      const entregas = '<div class="escolha"><label class="campo">Sprint <select id="sprint-metricas">' + M.sprints.map((s) => '<option value="' + esc(s.chave) + '"' + (s === S ? " selected" : "") + ">" + esc(s.chave) + (s.aberta ? " (atual)" : "") + "</option>").join("") + "</select></label>"
        + '<span class="men">' + (r.linhas ? "conclusão: " + r.concluidas + " de " + pl(r.linhas, "linha", "linhas") + " (" + (r.pct_conclusao ?? 0) + "%) · no prazo " + r.no_prazo + " · depois " + r.depois + " · em aberto " + r.abertas : "sem linha nesta sprint") + "</span></div>"
        + (S.entregas.length ? "<table><thead><tr><th>Item</th><th>Tam.</th><th>Especificação</th><th>Desenvolvimento</th>" + (comAtend ? "<th>Atendimento</th>" : "") + "<th>Lead time</th><th>No prazo</th></tr></thead><tbody>"
          + S.entregas.map((e) => { const fora = !e.aberto && !e.no_prazo; return '<tr><td class="id">' + elo(e.id, "id") + "</td><td>" + esc(e.tamanho || "—") + "</td><td>" + emDias(e.dias["especificação"]) + "</td><td>" + emDias(e.dias.desenvolvimento) + "</td>" + (comAtend ? "<td>" + emDias(e.dias.atendimento) + "</td>" : "")
            + "<td>" + (fora ? "<b>" + emDias(e.lead_time) + "</b>" : emDias(e.lead_time)) + "</td><td>" + (e.aberto ? '<span class="men">em aberto</span>' : fora ? "<b>não</b>" : "sim") + "</td></tr>"; }).join("") + "</tbody></table>"
          : nada("Nenhuma tarefa concluída nesta sprint ainda."));
      return '<div class="heroi">' + heroi("Vazão média", n(V.desenvolvimento) + " <small>" + (V.desenvolvimento === 1 ? "item" : "itens") + " por sprint</small>", V.sprints.length ? "desenvolvimento · " + (V.sprints.length === 1 ? "a última sprint fechada" : "as últimas " + V.sprints.length + " sprints fechadas") + " · base do próximo planejamento" : "sem sprint fechada ainda")
        + (sle ? heroi("SLE · até " + pl(sle.dias, "dia", "dias"), (r.sle ? r.sle.pct + "%" : "—") + (sle.percentual != null ? " <small>alvo " + esc(sle.percentual) + "%</small>" : ""),
          r.sle ? (sle.percentual != null ? ponto(r.sle.pct >= sle.percentual ? "bom-s" : "atencao") + (r.sle.pct >= sle.percentual ? "dentro do alvo" : "abaixo do alvo") + " · " : "") + r.sle.dentro + " de " + pl(r.sle.medidos, "item", "itens") + " " + naS : "sem item medido " + naS) : "")
        + heroi("Lead time médio", n(L.desenvolvimento) + " <small>" + (L.desenvolvimento === 1 ? "dia" : "dias") + "</small>", "desenvolvimento · atendimento " + n(L.atendimento) + " · especificação " + n(L["especificação"]) + " · " + naS) + "</div>"
        + vazao + bloco("Entregas da sprint", S.chave, entregas, { leve: true })
        + bloco("Duração por tamanho", T.map(([k]) => k).join(" · ") || "sem medida", T.length ? "<table><thead><tr><th>Tamanho</th><th>Itens medidos</th><th>Mediana</th><th>85% em até</th></tr></thead><tbody>"
          + T.map(([k, v]) => '<tr><td class="id">' + esc(k) + "</td><td>" + v.itens + "</td><td>" + emDias(v.mediana) + "</td><td>" + emDias(v.p85) + "</td></tr>").join("") + "</tbody></table>"
          : nada("Nenhum item de desenvolvimento concluído com tamanho e data de início."), { leve: true, aberto: false })
        + pe("calculado das sprints e do backlog", "ninguém grava: é o mesmo cálculo da <code>sabia metricas</code>");
    },
    regras() {
      const R = DOC.regras, ultima = R.regras.map((r) => r.desde).filter(Boolean).sort().at(-1), novas = ultima ? R.regras.filter((r) => r.desde === ultima).length : 0;
      // as mais novas primeiro; a sem data fica no fim, na ordem do arquivo
      const ordem = R.regras.map((r, k) => ({ r, k })).sort((a, b) => (b.r.desde || "").localeCompare(a.r.desde || "") || a.k - b.k).map((x) => x.r);
      const origem = (r) => [r.origem && elo(r.origem, "ref"), r.desde && dia(r.desde)].filter(Boolean).join(" · ");
      return '<div class="barra-i"><p class="linha-r" style="margin:0"><b>' + R.regras.length + "</b> " + (R.regras.length === 1 ? "regra" : "regras") + (novas && novas < R.regras.length ? ' · <span class="alerta leve-a">' + pl(novas, "nova", "novas") + " na última retrospectiva</span>" : "") + "</p>"
        + '<span class="conta" data-conta></span><input class="busca" type="search" data-filtra=".regras li" placeholder="Filtrar por regra ou origem" aria-label="Filtrar regras"></div>'
        + (ordem.length ? '<div class="rola solta"><ul class="regras">' + ordem.map((r) => { const nova = novas < R.regras.length && r.desde === ultima; return "<li" + (nova ? ' class="nova"' : "") + "><span>" + md(r.regra) + "</span>" + (nova ? "<em>nova</em>" : "") + "<small>" + origem(r) + "</small></li>"; }).join("") + "</ul></div>"
          : nada("Nenhuma regra ainda: elas nascem das lições que a retrospectiva mantém."))
        + (R.licoes.length ? bloco("Lições à espera da próxima retrospectiva", R.licoes.length, "<table><tbody>"
          + R.licoes.map((l) => '<tr><td class="tit">' + md(l.texto) + (l.detalhe ? "<small>" + md(l.detalhe) + "</small>" : "") + '</td><td class="id men">' + (l.origem ? elo(l.origem, "id") : "—") + "</td></tr>").join("") + "</tbody></table>", { leve: true, aberto: false }) : "")
        + pe(DOC.arquivos.regras, "muda só pela <code>sa-planejamento.retrospectiva</code>; todos os agentes leem como steering");
    },
    documentos() {
      const I = DOC.indice, doItem = new Map(I.itens.map((x) => [x.id, x])), aberto = (c) => c.status !== "concluida" && c.status !== "cancelada";
      const item = (c) => "/item/" + encodeURIComponent(c.id), chip = (c, texto) => '<a class="chip" href="' + item(c) + '">' + esc(texto) + "</a>";
      // uma linha por item: os documentos que existem levam à página dele; o que falta para a etapa fica marcado
      const linha = (c) => { const x = doItem.get(c.id) || { docs: [], falta: [] }, docs = x.docs.map((d) => chip(c, d)).join("") + (x.fatias ? chip(c, pl(x.fatias, "fatia", "fatias")) : "") + x.falta.map((f) => '<span class="falta">falta ' + esc(f) + "</span>").join("");
        return '<tr><td class="id" data-tipo="' + esc(c.tipo) + '"><span class="t" title="' + esc(c.tipo || "sem tipo") + '"></span>' + esc(c.id) + '</td><td class="tit"><a href="' + item(c) + '">' + esc(c.titulo || "sem título") + "</a></td><td>" + (docs || '<span class="men">—</span>')
          + '</td><td class="men nw">' + esc(situacao(c)) + (x.prd_aprovado ? " · PRD aprovado" : "") + "</td></tr>"; };
      const tabela = (cs) => '<table class="indice"><thead><tr><th>Item</th><th>Título</th><th>Documentos</th><th>Situação</th></tr></thead><tbody>' + cs.map(linha).join("") + "</tbody></table>";
      const abertos = Q.itens.filter(aberto), fechados = Q.itens.filter((c) => !aberto(c)), G = I.glossario;
      return '<div class="barra-i"><p class="linha-r men" style="margin:0">Os documentos de um item abrem na página dele. Aqui está o índice.</p><span class="conta" data-conta></span>'
        + '<input class="busca" type="search" data-filtra=".indice tbody tr" placeholder="Filtrar por id, título ou documento" aria-label="Filtrar itens"></div>'
        + (abertos.length ? '<div class="rola solta">' + tabela(abertos) + "</div>" : nada("Nenhum item em aberto no backlog."))
        + (I.atas.length ? bloco("Atas", I.atas.length, "<table><tbody>" + I.atas.map((a) => '<tr><td class="nw men">' + dataBr(a.data) + '</td><td class="tit">' + esc(a.titulo) + "<small>" + esc(a.id) + " · <code>" + esc(a.arquivo) + '</code></small></td><td class="men nw">'
          + [pl(a.decisoes, "decisão", "decisões"), a.item && elo(a.item, "ref")].filter(Boolean).join(" · ") + "</td></tr>").join("") + "</tbody></table>", { leve: true }) : "")
        + (G ? bloco("Glossário", pl(G.termos.length, "termo", "termos"), G.termos.length ? "<table><thead><tr><th>Termo</th><th>Definição</th><th>Evitar</th></tr></thead><tbody>"
          + G.termos.map((t) => '<tr><td class="tit">' + md(t.termo) + "</td><td>" + md(t.definicao) + '</td><td class="men">' + (t.evitar ? md(t.evitar) : "—") + "</td></tr>").join("") + "</tbody></table>"
          : nada("O <code>" + esc(G.arquivo) + "</code> ainda não tem termo: a <code>sa-entrevistar</code> acrescenta."), { leve: true, aberto: false }) : "")
        + (fechados.length ? bloco("Itens concluídos" + (fechados.some((c) => c.status === "cancelada") ? " e cancelados" : ""), fechados.length, tabela(fechados), { leve: true, aberto: false }) : "")
        + pe(".sabia/planejamento", "cada documento muda pelo fluxo dele; as atas, pela <code>sa-especificar.reuniao</code>");
    },
    projeto() {
      const P = DOC.projeto, varios = P.modulos.length > 1, par = (a, v) => '<tr><td class="tit">' + a + "</td><td>" + v + "</td></tr>", cod = (v) => (v ? "<code>" + esc(v) + "</code>" : '<span class="men">—</span>');
      const comandos = P.comandos.length || P.ci ? "<table>" + (varios ? "<thead><tr><th></th>" + P.modulos.map((m) => "<th>" + esc(m) + "</th>").join("") + "</tr></thead>" : "") + "<tbody>"
        + P.comandos.map((l) => '<tr><td class="tit">' + md(l.acao) + "</td>" + (varios ? P.modulos.map((_, k) => "<td>" + cod(l.valores[k]) + "</td>").join("") : "<td>" + cod(l.valores.find(Boolean)) + "</td>") + "</tr>").join("")
        + (P.ci ? '<tr><td class="tit">CI</td><td' + (varios ? ' colspan="' + P.modulos.length + '"' : "") + ">" + md(P.ci) + "</td></tr>" : "") + "</tbody></table>"
        : nada("O <code>" + esc(DOC.arquivos.regras) + "</code> não tem a tabela <code>## Comandos</code> preenchida: a <code>sa-setup</code> detecta e grava os comandos.");
      return '<div class="duas">' + bloco("Comandos", "o que o time e os agentes rodam", comandos)
        + bloco("Configuração", "do .sabia/config", P.config.length ? "<table><tbody>" + P.config.map((l) => par(esc(l.item), md(l.valor))).join("") + "</tbody></table>"
          : nada("Sem o <code>" + esc(DOC.arquivos.agentes) + "</code>: a <code>sa-setup</code> grava as escolhas do projeto."), { leve: true }) + "</div>"
        + (P.projeto.length ? bloco("O projeto", "do .sabia/sabia.md", "<table><tbody>" + P.projeto.map((l) => par(md(l.item), md(l.valor))).join("") + "</tbody></table>", { leve: true }) : "")
        + bloco("O que este projeto mudou no fluxo", pl(P.mudancas.length, "personalização", "personalizações"), P.mudancas.length ? "<table><tbody>" + P.mudancas.map((m) => '<tr><td class="tit">' + esc(m.nome) + "<small><code>" + esc(m.arquivo) + '</code></small></td><td class="men">' + (m.resumo ? md(m.resumo) : "—") + "</td></tr>").join("") + "</tbody></table>"
          : nada("Nenhuma personalização: o projeto usa os fluxos e os templates do Sabiá como vêm."), { leve: true })
        + pe(".sabia/sabia.md e .sabia/config", "muda pela <code>sa-setup</code>");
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
    if (conta) conta.textContent = q ? vis + " de " + ls.length : "";
    // o bloco fechado com linha achada abre, para o resultado aparecer
    if (q) for (const d of telas.querySelectorAll("details.bloco:not([open])")) if ([...d.querySelectorAll(campo.dataset.filtra)].some((l) => !l.hidden)) d.open = true;
  }
  telas.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.filtra) filtrar(e.target); });
  // a sprint das entregas, na tela Métricas: o seletor dela e o atalho da tela Entregas
  telas.addEventListener("change", (e) => { if (e.target.id === "sprint-metricas") { sprintM = e.target.value; ir(); } });
  telas.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("a[data-sprint]"); if (a) sprintM = a.dataset.sprint; });
  addEventListener("hashchange", ir);
  ir();
}

/** As telas que o projeto tem, na ordem das abas (`[id, nome]`): as mesmas que o cliente monta, para as páginas da
 *  review e da retrospectiva mostrarem as abas do painel. */
export const telasDe = (doc) => [["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["roadmap", "Roadmap"], ["metricas", "Métricas"], ["regras", "Regras"], ["documentos", "Documentos", "indice"], ["projeto", "Projeto"]]
  .filter(([id, , chave]) => doc?.[chave || id]).map(([id, nome]) => [id, nome]);
