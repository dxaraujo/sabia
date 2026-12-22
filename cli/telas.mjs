// As telas de documentação da página do quadro (`sabia painel`) (Equipe, Acordos, Entregas, Roadmap, Métricas, Regras
// aprendidas, Backlog e Projeto) e as abas que trocam entre elas e o quadro. Tudo aqui só mostra: os dados vêm de
// `documentos.mjs`, embutidos em `documentos` no JSON da página. Sem eles (ou sem nenhum arquivo), as abas não aparecem
// e a página é só o quadro. O desenho veio do protótipo kanban-documentos (v1, já apagado): a linha da fonte no
// topo de cada tela, o painel com os cartões de número, os blocos que abrem e fecham e, no Backlog, o leitor das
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
.abas a[aria-current="page"]{color:var(--title);font-weight:600;box-shadow:inset 0 -3px 0 var(--aba-ativa)}
:root:not([data-tela="quadro"]) :is(#ciclo,.barra,#quadro,#lista){display:none!important}
:root[data-tela="quadro"] #telas{display:none}
#telas{padding-top:16px}
/* a tela: um contêiner só, centrado, com teto de 1560px; as calhas de 20px são as do quadro (o padding do #telas) */
.tela{max-width:1560px;margin:0 auto}
/* o resto vale só dentro da tela: as páginas da review e da retrospectiva levam este CSS pelas abas e têm o painel,
   os cartões e os selos delas */
.tela .bloco{max-width:none;margin-inline:0}
/* o verde e o vermelho como texto, puxados para o tom do título: o --bom e o --critico puros não passam de 4,5:1 na raia clara */
.tela .bloco summary b.ok{color:color-mix(in srgb,var(--bom) 72%,var(--title))}
.tela .bloco summary b.nok{color:color-mix(in srgb,var(--critico) 78%,var(--title))}
.tela td.tit small{display:block;font-weight:400;color:var(--muted)}
.tela .doc td.tit{min-width:0}
.tela a.item{font:600 12px/18px var(--mono)}
.tela .em-curso{--cor:var(--brand)}
.tela .neutro{--cor:var(--suave-h)}
.tela .geral{color:var(--muted)}
/* o cabeçalho da tela: o título, a frase que resume e a fonte recolhida no botão "De onde vem" */
.tela .cab-tela{display:flex;align-items:flex-end;flex-wrap:wrap;gap:6px 16px;margin:4px 0 16px}
.tela .cab-tela h1{font-size:22px;line-height:28px}
.tela .cab-tela .resumo{flex:1 1 360px;font-size:14px;line-height:20px;color:var(--muted)}
.tela .cab-tela .resumo b{font-weight:600;color:var(--title)}
.tela .fonte-btn{position:relative}
.tela .fonte-btn summary{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:999px;background:var(--suave);font:500 12px/1 var(--body);color:var(--muted);list-style:none}
.tela .fonte-btn summary::-webkit-details-marker{display:none}
.tela .fonte-btn summary:hover,.tela .fonte-btn[open] summary{background:var(--suave-h);color:var(--title)}
.tela .fonte-btn dl{position:absolute;right:0;top:34px;z-index:5;display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;width:max-content;max-width:min(560px,90vw);margin:0;padding:12px 14px;border-radius:var(--r);background:var(--card);box-shadow:var(--overlay);font-size:13px;line-height:19px}
.tela .fonte-btn dt{font:600 11px/19px var(--body);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.tela .fonte-btn dd{margin:0;color:var(--title)}
/* a grade de 12 colunas: cada célula diz quantas ocupa; abaixo de 1100px, todas empilham */
.tela .g{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px;align-items:start;margin-bottom:14px}
.tela .g>*{min-width:0}
.tela .g td.tit{min-width:0}
.tela .g :is(.painel,.bloco){margin:0}
.tela .c3{grid-column:span 3}.tela .c4{grid-column:span 4}.tela .c5{grid-column:span 5}.tela .c6{grid-column:span 6}.tela .c7{grid-column:span 7}.tela .c8{grid-column:span 8}.tela .c12{grid-column:1/-1}
@media (max-width:1100px){.tela .g>*{grid-column:1/-1}}
/* a lista de pares (políticas, retrospectiva, especificação) e a nota miúda embaixo de uma célula */
.tela .lista-def{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 16px;margin:0;padding:12px 14px;font-size:13px;line-height:19px}
.tela .lista-def dt{color:var(--muted)}
.tela .lista-def dd{margin:0;color:var(--title)}
.tela table td>small{display:block;font-weight:400;color:var(--muted)}
.tela .decide{flex:none;font:600 11px/16px var(--body);color:color-mix(in srgb,var(--orange) 42%,var(--title))}
.tela .metas{list-style:none;margin:0;padding:4px 14px 12px;font-size:13px;color:var(--title)}
.tela .metas li{display:flex;align-items:baseline;gap:8px;padding:3px 0}
/* backlog: os filtros, o tipo na linha, o urgente e o tempo na fila */
.tela .filtros{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-bottom:12px}
.tela .filtro-d{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:0;border-radius:999px;background:var(--card);box-shadow:var(--sombra);font:500 12px/1 var(--body);color:var(--title)}
.tela .filtro-d:hover{background:var(--suave)}
.tela .tag-b{cursor:pointer}
.tela .filtro-d[aria-pressed="true"]{background:var(--title);color:var(--card)}
.tela .filtro-d .ponto{width:8px;height:8px}
.tela tr[data-tipo] td{--tipo:inherit}
.tela :is(td,.filtro-d) .t{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:3px;background:var(--tipo)}
.tela .filtro-d .t{margin-right:0}
.tela .selo.urg{--g:var(--critico)}
.tela .idade{font-size:12px;color:var(--muted)}
.tela .idade.velho{font-weight:600;color:color-mix(in srgb,var(--critico) 78%,var(--title))}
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
/* o valor que é texto (nomes, branch, formato): menor, para não quebrar em três linhas e esticar a fileira */
.tela .tile .val.txt{font-size:18px;line-height:24px}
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
.tela .vazao-sem{display:block;width:100%;height:auto;margin:12px 0 4px}
.tela .vazao-sem rect{fill:var(--brand)}
.tela .dispersao,.tela .envelhece{display:block;width:100%;height:auto}
.tela .dispersao text,.tela .envelhece text{font-size:10px;fill:var(--muted)}
.tela .dispersao circle{fill:var(--brand);opacity:.75}
.tela .dispersao .p50{stroke:var(--muted);stroke-dasharray:3 3}
.tela .dispersao .p85{stroke:var(--atencao);stroke-dasharray:5 3}
.tela .envelhece rect{fill:var(--brand)}
.tela .envelhece .perto-sle rect{fill:var(--atencao)}
.tela .envelhece .fora-sle rect{fill:var(--critico)}
.tela .envelhece .sle{stroke:var(--critico);stroke-dasharray:3 3}
.tela :has(>.expl){align-self:stretch}
.tela .expl{box-sizing:border-box;height:100%;padding:14px 16px;background:var(--card);box-shadow:var(--sombra)}
.tela .expl header{padding:0;margin-bottom:6px}
.tela .expl p{font-size:14px;line-height:21px}
.tela .burnup{display:block;width:100%;max-width:640px;height:auto;margin:10px 0}
.tela .burnup text{font-size:10px;fill:var(--muted)}
.tela .burnup .escopo{stroke:var(--title);stroke-dasharray:4 3;stroke-width:1.5}
.tela .burnup .fim{stroke:var(--critico);stroke-dasharray:2 3}
.tela .burnup .feito{fill:none;stroke:var(--brand);stroke-width:2}
.tela .burnup circle{fill:var(--brand)}
.tela tr.corte td{padding:4px 10px;font-size:12px;color:var(--muted);border-top:2px dashed var(--brand);background:transparent}
.tela tr.corte.p50 td{border-top-color:var(--atencao)}
.tela .vazao-sem .fora rect{fill:var(--muted);opacity:.45}
.tela .vazao-sem text{font-size:10px;fill:var(--muted)}
.tela .pilha i{display:block;min-width:4px;border-radius:3px}
.tela :is(.pilha,.leg) .p{background:var(--blue)}
.tela :is(.pilha,.leg) .d{background:color-mix(in srgb,var(--blue) 42%,var(--card))}
.tela :is(.pilha,.leg) .a{background:var(--suave-h)}
.tela .leg{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-weight:500}
.tela .leg i{width:10px;height:10px;border-radius:3px}
.tela .leg i:not(:first-child){margin-left:8px}
.tela .selo{display:inline-block;min-width:0;padding:2px 9px;border-radius:var(--r-sm);background:color-mix(in srgb,var(--g,var(--brand)) 22%,var(--card));color:color-mix(in srgb,var(--g,var(--brand)) 42%,var(--title));font:600 12px/18px var(--body);text-align:left}
.tela .selo:is([data-p="produto"],[data-p="cor"]){--g:var(--orange)}
.tela .selo:is([data-p="especificador"],[data-p="epi"]){--g:var(--epico)}
.tela .selo[data-p="ate"]{--g:var(--sust)}
.tela .av{display:inline-grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--suave);color:var(--title);font:600 13px/1 var(--display);font-style:normal}
.tela .barra-i{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px}
.tela .conta{font:400 13px/20px var(--body);color:var(--muted)}
/* equipe: um cartão por pessoa e a linha do tempo das ausências */
.tela .pessoas{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-bottom:14px}
.tela .pessoa{display:grid;gap:10px;align-content:start;padding:14px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
/* a pessoa inativa: sem opacidade (deixava o texto abaixo de 4,5:1); fica no fundo da mesa, sem sombra, com o texto apagado e os papéis em cinza */
.tela .pessoa.inativa{background:var(--mesa);box-shadow:inset 0 0 0 1px var(--suave-h)}
.tela .pessoa.inativa :is(h3,dd){color:var(--muted)}
.tela .pessoa.inativa .selo{--g:var(--sust)}
.tela .pessoa header{display:flex;align-items:center;gap:10px}
.tela .pessoa header div{flex:1;min-width:0}
.tela .pessoa h3{font-size:15px;line-height:20px;overflow-wrap:anywhere}
.tela .papeis{display:flex;flex-wrap:wrap;gap:4px}
.tela .pessoa dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:13px}
.tela .pessoa dt{color:var(--muted)}
.tela .pessoa dd{margin:0;text-align:right;color:var(--title)}
/* o que a pessoa puxou na sprint vai numa linha inteira, item e trabalho lado a lado, sem empurrar a altura da fileira */
.tela .pessoa :is(dt,dd).lin{grid-column:1/-1}
.tela .pessoa dt.lin{margin-top:4px}
.tela .pessoa dd.lin{text-align:left}
.tela .tempo{display:grid;gap:6px;padding:12px 14px}
.tela .tempo-l{display:grid;grid-template-columns:110px 1fr;gap:12px;align-items:center;font-size:13px;color:var(--title)}
.tela .semanas{display:grid;grid-template-columns:repeat(6,1fr);font-size:12px;color:var(--muted)}
.tela .semanas i{font-style:normal;padding-left:4px;box-shadow:inset 1px 0 0 var(--suave-h)}
.tela .faixa-t{position:relative;height:18px;border-radius:4px;background:var(--suave);overflow:hidden}
/* a ausência: um âmbar mais fundo que o --atencao puro (no escuro ele é o #FFB703, aceso demais para uma faixa larga) */
.tela .faixa-t i{position:absolute;top:3px;bottom:3px;min-width:6px;border-radius:3px;background:color-mix(in srgb,var(--atencao) 82%,#000)}
:root[data-modo="escuro"] .tela .faixa-t i{background:color-mix(in srgb,var(--atencao) 72%,var(--card))}
.tela .faixa-t b{position:absolute;top:0;bottom:0;display:grid;place-items:center;border-radius:4px;background:var(--suave-h);font:500 11px/1 var(--body);color:var(--ink);white-space:nowrap;overflow:hidden}
.tela .tempo-l.sprints .faixa-t{background:none}
.tela .check{list-style:none;margin:0;padding:6px 14px 10px;font-size:13px;color:var(--title)}
.tela .check li{display:flex;align-items:center;gap:8px;padding:5px 0}
.tela :is(.check,.aprov) svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--bom);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
/* roadmap: um bloco por release, com o avanço das fatias dos épicos */
.tela .release{margin-bottom:14px;padding:12px 8px 8px;border-radius:var(--r);background:var(--raia)}
.tela .release>header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:0 6px}
.tela .release>header h2{font-size:15px;line-height:20px}
.tela .prev{margin-left:auto;font-size:13px;color:var(--muted)}
.tela .selo-p{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:500;color:var(--title)}
.tela .objetivos{margin:6px 6px 0;padding-left:18px;font-size:13px;line-height:20px;color:var(--title)}
.tela p.objetivos{padding-left:0}
.tela .vista-r{margin:0 0 12px}
.tela .rel-med{display:flex;align-items:center;gap:10px;padding:6px 6px 10px;font-size:12px;color:var(--muted)}
.tela .rel-med .med{flex:1;max-width:420px}
.tela .release .rola{margin:0}
.tela .release .release{margin:10px 0 6px 14px;padding:10px 6px 6px;background:var(--card);box-shadow:inset 3px 0 0 var(--mesa)}
.tela .release .tags-r{display:inline-flex;flex-wrap:wrap;gap:4px}
[data-sem-tags] .tela .release .tags-r{display:none}
.tela td.prog{width:200px}
.tela td.prog .med{display:inline-block;width:110px;margin:0 8px 0 0;vertical-align:middle}
.tela .velhas{list-style:none;margin:0 0 12px;padding:0;font-size:13px}
.tela .velhas li{display:flex;align-items:center;gap:6px}
/* entregas: as notas de cada sprint */
.tela .notas{padding:6px 16px 14px;font-size:13px;color:var(--title)}
.tela .notas h3{margin-top:10px}
.tela .notas ul{margin:6px 0 0;padding-left:18px}
.tela .notas li{margin-top:4px}
.tela .notas small{margin-left:6px;color:var(--muted);font-family:var(--mono);font-size:12px}
.tela .notas small a{color:inherit}
.tela .elos{margin-top:14px;padding-top:10px;border-top:1px solid var(--mesa)}
/* backlog: as subabas, o índice dos itens e as atas */
.tela .chip{display:inline-block;margin:0 4px 2px 0;padding:1px 9px;border-radius:999px;background:var(--suave);font:500 12px/20px var(--body);text-decoration:none;white-space:nowrap}
/* o link do chip, mais fundo que o --blue: o azul puro no --suave fica em 4:1 */
.tela a.chip{color:color-mix(in srgb,var(--blue) 72%,var(--title))}
.tela a.chip:hover{background:var(--suave-h)}
/* o documento que falta: tracejado, sem opacidade (a .7 deixava o texto em 3:1) */
.tela .chip.sem-doc{background:none;box-shadow:none;outline:1px dashed color-mix(in srgb,var(--muted) 55%,transparent);outline-offset:-1px;color:var(--muted)}
.tela .sub-abas{display:inline-flex;gap:2px;margin-bottom:12px;padding:3px;border-radius:8px;background:var(--suave)}
.tela .sub-abas button{padding:4px 12px;border:0;border-radius:var(--r-sm);background:none;font:500 13px/18px var(--body);color:var(--muted)}
.tela .sub-abas button:hover{color:var(--title)}
.tela .sub-abas button[aria-selected="true"]{background:var(--card);color:var(--title);box-shadow:var(--sombra)}
.tela .sub-abas small{margin-left:4px;font-size:12px;color:var(--muted)}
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
/** Roda no navegador: o padrão do id chega pela constante global ID_FONTE, que a página define antes. */
export function telasCliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), Q = D.quadro, DOC = D.documentos, raiz = document.documentElement;
  const $ = (s) => document.querySelector(s), BASE = D.painel?.base ?? "";
  if (!DOC) return;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  // o item que o backlog conhece ganha o link para a página dele
  const CARD = new Map(Q.itens.map((c) => [c.id, c])), paraItem = (id) => "/item/" + encodeURIComponent(id);
  const elo = (id, cls, texto) => (CARD.has(id) ? "<a" + (cls ? ' class="' + cls + '"' : "") + ' href="' + paraItem(id) + '">' + esc(texto || id) + "</a>" : esc(texto || id));
  // o texto do .md numa linha: escapado, com o **negrito**, o `código` e os ids de item
  const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(new RegExp("\\b" + ID_FONTE + "\\b(?![^<]*<\\/code>)", "g"), (m) => elo(m, "item"));
  const dataBr = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => dataBr(d).slice(0, 5);
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10);
  const n = (x) => (x == null ? "—" : String(x).replace(".", ","));
  const pl = (q, um, muitos) => n(q) + " " + (q === 1 ? um : muitos), emDias = (x) => (x == null ? "—" : pl(x, "dia", "dias"));
  const SETA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>', CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  // o cabeçalho de cada tela: o título, a frase que resume o que ela mostra e o botão "De onde vem", com a fonte, quem
  // altera e a nota (`resumo`, `fonte`, `quem` e `nota` já vêm em HTML)
  let tituloAtual = "";
  const cab = (resumo, fonte, quem, nota) => '<header class="cab-tela"><h1>' + esc(tituloAtual) + '</h1><p class="resumo">' + resumo + '</p><details class="fonte-btn"><summary>De onde vem · só leitura</summary><dl><dt>Fonte</dt><dd>' + fonte
    + "</dd><dt>Quem altera</dt><dd>" + quem + "</dd>" + (nota ? "<dt>Nota</dt><dd>" + nota + "</dd>" : "") + "</dl></details></header>";
  // o bloco que abre e fecha: o título, a conta ao lado dele e a nota (`nota` e `corpo` já vêm em HTML)
  const bloco = (titulo, conta, nota, corpo, aberto) => '<details class="bloco"' + (aberto === false ? "" : " open") + "><summary>" + SETA + "<h2>" + esc(titulo) + "</h2>" + (conta == null || conta === "" ? "" : '<span class="n">' + esc(conta) + "</span>")
    + (nota ? "<span>" + nota + "</span>" : "") + '</summary><div class="rola">' + corpo + "</div></details>";
  const nada = (texto) => '<p class="nada">' + texto + "</p>";
  const ponto = (nivel) => '<span class="ponto ' + nivel + '"></span>';
  const med = (p, cls) => '<div class="med ' + (cls || "") + '" role="img" aria-label="' + p + '%"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  // o painel e os cartões de número: o rótulo, o valor, a barra, o estado (`[nível, texto]`) e a linha de baixo
  const tile = (rot, val, sub, o) => '<div class="tile"><p class="rot">' + rot + '</p><p class="val' + (o && o.texto ? " txt" : "") + '">' + val + "</p>" + (o && o.med != null ? med(o.med, o.cls) : "") + (o && o.estado ? '<p class="estado">' + ponto(o.estado[0]) + o.estado[1] + "</p>" : "")
    + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>";
  const painel = (titulo, nota, tiles, depois) => '<section class="painel"><header><h2>' + esc(titulo) + "</h2>" + (nota ? "<span>" + nota + "</span>" : "") + '</header><div class="tiles">' + tiles.join("") + "</div>" + (depois || "") + "</section>";
  const SP = DOC.sprint, M = DOC.metricas, KB = DOC.modo === "kanban";
  // a situação do item como o quadro a chama: o nome da raia ou, sem raia, a situação
  const situacao = (c) => (Q.situacoes || {})[c.status] || (Q.colunas.find((x) => x.id === c.coluna) || {}).nome || c.status || "";
  // a chave da sprint sem o ano, quando todas são do mesmo
  const umAno = new Set((M ? M.sprints : []).map((s) => s.chave.slice(0, 4))).size <= 1, curta = (c) => (umAno ? c.replace(/^\d{4}\//, "") : c);
  // a sprint das entregas na tela Métricas (a escolhida ou a mais nova com entrega) e a ata aberta e a subaba da tela Backlog
  let sprintM = null, docAberto = null, subBacklog = "itens", vistaR = (() => { try { return localStorage.getItem("sabia-roadmap") === "lista" ? "lista" : "gantt"; } catch { return "gantt"; } })();

  // a grade de 12 colunas da tela: cada célula diz quantas ocupa; abaixo de 1100px, todas empilham
  const g = (...cels) => '<div class="g">' + cels.filter((c) => c && c[1]).map(([span, html]) => '<div class="c' + span + '">' + html + "</div>").join("") + "</div>";
  const lista = (pares) => '<dl class="lista-def">' + pares.filter((p) => p && p[1] != null && p[1] !== "").map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>").join("") + "</dl>";
  const dd = (x) => (x ? dia(x) : "—"), naFila = (c) => (c.entrou_em && !["concluida", "cancelada"].includes(c.status) ? dias(c.entrou_em, DOC.hoje) : null);
  const TELA = {
    equipe() {
      const E = DOC.equipe, C = DOC.capacidade, NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id));
      const de = ["<code>" + esc(DOC.arquivos.equipe) + "</code>", "<code>sa-planejamento.inicial</code> (rever a equipe)"];
      if (!E.length) return cab("ninguém cadastrado", ...de) + nada("O <code>" + esc(DOC.arquivos.equipe) + "</code> não tem ninguém em <code>membros</code>: a <code>sa-planejamento.inicial</code> cadastra a equipe.");
      const iniciais = (x) => { const p = String(x).trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
      const periodo = (a) => (a.inicio === a.fim ? dia(a.inicio) : dia(a.inicio) + " → " + dia(a.fim)), papeis = (m) => ["desenvolvedor", "especificador", "produto"].filter((p) => m[p]);
      const emCurso = (m) => Q.itens.filter((c) => c.responsavel && c.responsavel === m.usuario && NO_GRUPO.has(c.coluna)).length;
      // o que a pessoa tem na sprint atual: as linhas da tabela `## Itens` do sprint-<nn>.md com ela de responsável
      const naSprint = (m) => (SP && SP.linhas ? SP.linhas.filter((l) => m.usuario && l.responsavel === m.usuario) : null);
      const cap = SP && SP.capacidade;
      // a capacidade: as pessoas e as horas são do arquivo; o compromisso é do cabeçalho da sprint; as ausências, as que caem nela
      const J = C.janela, capacidade = painel(KB ? "Capacidade das próximas 2 semanas" : "Capacidade da sprint atual", KB ? dia(J.inicio) + " → " + dia(J.fim) + " · modo kanban, sem sprint" : SP ? esc(SP.chave) + " · " + dia(SP.inicio) + " → " + dia(SP.fim) : "sem sprint: a <code>sa-planejamento.sprint</code> planeja a primeira", [
        tile("Pessoas ativas", C.ativos, C.inativos ? pl(C.inativos, "inativa (não some", "inativas (não somem") + " do histórico)" : "ninguém inativo"),
        tile("Horas por semana", n(C.horas.total) + " <small>h</small>", "desenvolvimento " + n(C.horas.desenvolvimento) + " · especificação " + n(C.horas["especificação"]) + " · produto " + n(C.horas.produto)),
        cap ? tile("Compromisso da sprint", cap.prevista + " <small>" + (cap.prevista === 1 ? "linha" : "linhas") + " de vazão prevista</small>",
          [SP.reserva != null ? "reserva de atendimento " + pl(SP.reserva, "item", "itens") + (DOC.acordos && DOC.acordos.valores.reserva_capacidade_pct != null ? " (" + esc(DOC.acordos.valores.reserva_capacidade_pct) + "%)" : "") : "", cap.migrados ? pl(cap.migrados, "migrado", "migrados") : "", "sobra " + cap.sobra].filter(Boolean).join(" · ")) : "",
        tile(KB ? "Ausências nas próximas 2 semanas" : "Ausências na sprint", SP || KB ? C.dias_ausentes + " <small>" + (C.dias_ausentes === 1 ? "dia" : "dias") + "</small>" : "—",
          !SP && !KB ? "sem sprint" : KB && !C.ausencias.length ? "ninguém fora nas próximas 2 semanas" : C.ausencias.length ? C.ausencias.map((a) => esc(a.nome) + (a.inicio === a.fim ? " em " + dia(a.inicio) : " de " + dia(a.inicio) + " a " + dia(a.fim))).join(" · ") : "ninguém fora nesta sprint")].filter(Boolean));
      const ausencias = (m) => { const prox = m.ausencias.filter((a) => a.fim >= DOC.hoje).sort((a, b) => a.inicio.localeCompare(b.inicio));
        return prox.length ? prox.map((a) => periodo(a) + (a.inicio === a.fim ? " (1 dia)" : "")).join(" · ") : "—"; };
      const pessoa = (m) => {
        const q = m.ativo ? emCurso(m) : 0, ns = m.ativo ? naSprint(m) : null;
        const agora = ns ? ["Na sprint", ns.length ? ns.map((l) => elo(l.item, "item") + (l.trabalho ? " · " + esc(l.trabalho) : "") + (l.concluida ? ' <span class="geral">(concluída)</span>' : "")).join("<br>") : "nada puxado"]
          : ["Em andamento agora", !m.ativo ? "—" : q ? '<a href="#quadro">' + pl(q, "item", "itens") + " no quadro</a>" : "nada puxado"];
        return '<article class="pessoa' + (m.ativo ? "" : " inativa") + '"><header><i class="av">' + esc(iniciais(m.nome)) + "</i><div><h3>" + esc(m.nome) + "</h3>" + (m.usuario ? "<code>" + esc(m.usuario) + "</code>" : "") + "</div>"
          + (m.ativo ? (m.produto ? '<span class="decide" title="produto: ordena o backlog, aprova pitch e PRD">decide</span>' : "") : '<span class="ja">inativa</span>') + '</header><p class="papeis">'
          + (papeis(m).map((p) => '<span class="selo" data-p="' + p + '">' + p + "</span>").join("") || '<span class="geral">sem papel marcado</span>') + "</p>"
          + "<dl><dt>Horas por semana</dt><dd>" + (m.horas_semana != null ? n(m.horas_semana) + " h" : "—") + "</dd><dt>Ausências</dt><dd>" + ausencias(m) + "</dd>" + (m.elm_login ? "<dt>Login do ELM</dt><dd><code>" + esc(m.elm_login) + "</code></dd>" : "")
          + (m.ativo ? (ns && ns.length ? '<dt class="lin">' + agora[0] + '</dt><dd class="lin">' : "<dt>" + agora[0] + "</dt><dd>") + agora[1] + "</dd>" : "") + "</dl></article>"; };
      // a linha do tempo: seis semanas a partir do início da sprint em curso (sem ela, de hoje), com as sprints que o projeto já tem
      const de0 = SP && SP.fim >= DOC.hoje ? SP.inicio : DOC.hoje, JANELA = 42, ate = mais(de0, JANELA - 1), pos = (d) => Math.max(0, Math.min(100, 100 * dias(de0, d) / JANELA)), larg = (a) => pos(mais(a.fim, 1)) - pos(a.inicio);
      const ativos = E.filter((m) => m.ativo), previstas = ativos.reduce((s, m) => s + m.ausencias.filter((a) => a.fim >= DOC.hoje).length, 0);
      const comAusencia = ativos.map((m) => ({ m, as: m.ausencias.filter((a) => a.fim >= de0 && a.inicio <= ate) })).filter((x) => x.as.length);
      const sprints = (M ? M.sprints : []).filter((s) => s.fim >= de0 && s.inicio <= ate).reverse();
      const tempo = comAusencia.length ? '<div class="tempo"><div class="tempo-l topo"><span></span><div class="semanas">' + [0, 1, 2, 3, 4, 5].map((k) => "<i>" + dia(mais(de0, 7 * k)) + "</i>").join("") + "</div></div>"
        + comAusencia.map(({ m, as }) => '<div class="tempo-l"><span>' + esc(m.nome) + '</span><div class="faixa-t">' + as.map((a) => '<i style="left:' + pos(a.inicio) + "%;width:" + larg(a) + '%" title="' + periodo(a) + '"></i>').join("") + "</div></div>").join("")
        + (sprints.length ? '<div class="tempo-l sprints"><span>Sprints</span><div class="faixa-t">' + sprints.map((s) => '<b style="left:' + pos(s.inicio) + "%;width:" + larg(s) + '%" title="' + esc(s.chave) + " · " + periodo(s) + '">' + esc(curta(s.chave)) + "</b>").join("") + "</div></div>" : "") + "</div>"
        : nada("Nenhuma ausência nas próximas 6 semanas.");
      return cab("<b>" + pl(C.ativos, "pessoa ativa", "pessoas ativas") + "</b> · " + n(C.horas.total) + " h por semana" + (SP ? " · " + esc(SP.chave) + ", de " + dia(SP.inicio) + " a " + dia(SP.fim) : ""), ...de)
        + g([12, capacidade], [12, '<div class="pessoas">' + [...ativos, ...E.filter((m) => !m.ativo)].map(pessoa).join("") + "</div>"],
          [12, bloco("Ausências", pl(previstas, "prevista", "previstas"), "linha do tempo das próximas 6 semanas", tempo)]);
    },
    acordos() {
      const A = DOC.acordos.valores, R = DOC.acordos.medido, T = DOC.acordos.duracao_por_tamanho || {}, sle = A.sle && A.sle.dias != null ? A.sle : null, medidoSle = R && R.sle, reserva = A.reserva_capacidade_pct;
      // os limites com o estado de agora ao lado: o WIP do quadro, o SLE e a parte do atendimento medidos na sprint atual
      const tiles = [], estado = [];
      if (A.timebox_semanas != null) tiles.push(tile("Timebox", n(A.timebox_semanas) + " <small>" + (A.timebox_semanas === 1 ? "semana" : "semanas") + "</small>",
        !SP ? "sem sprint" : DOC.hoje > SP.fim ? "a sprint acabou em " + dia(SP.fim) : DOC.hoje < SP.inicio ? "a sprint começa em " + dia(SP.inicio) : "sprint atual: dia " + (dias(SP.inicio, DOC.hoje) + 1) + " de " + (dias(SP.inicio, SP.fim) + 1)));
      for (const w of Q.wip) {
        const cheio = w.atual === w.limite, estourado = w.atual > w.limite;
        if (estourado) estado.push("WIP de " + esc(w.nome) + " <b>estourado</b>");
        tiles.push(tile("WIP · " + esc(w.nome), esc(w.atual) + " <small>de " + esc(w.limite) + "</small>", w.status === "em-revisao" ? "MR aberto conta aqui" : "conta fatia e bug",
          { med: w.limite ? Math.round(100 * w.atual / w.limite) : 0, cls: estourado ? "estourado" : cheio ? "cheio" : "", estado: estourado ? ["critico", "estourado: ninguém puxa"] : cheio ? ["atencao", "no limite: ninguém puxa"] : null }));
      }
      if (sle) {
        const abaixo = medidoSle && sle.percentual != null && medidoSle.pct < sle.percentual;
        if (medidoSle && sle.percentual != null) estado.push("SLE <b>" + (abaixo ? "abaixo do alvo" : "dentro do alvo") + "</b>");
        tiles.push(tile("SLE", (sle.percentual != null ? esc(sle.percentual) + "% " : "") + "<small>em até " + pl(sle.dias, "dia", "dias") + "</small>",
          KB && M && M.fluxo.cycle_time.itens ? "cycle time: P85 " + emDias(M.fluxo.cycle_time.p85) + " (" + pl(M.fluxo.cycle_time.itens, "item", "itens") + ")" : medidoSle ? "na sprint atual: " + medidoSle.pct + "% (" + medidoSle.dentro + " de " + pl(medidoSle.medidos, "item", "itens") + ")" : "sem item medido na sprint atual",
          { estado: medidoSle && sle.percentual != null ? (abaixo ? ["atencao", "abaixo do alvo"] : ["bom-s", "dentro do alvo"]) : null }));
      }
      if (reserva != null) {
        const usado = R && R.linhas ? R.atendimento.pct : null, acima = usado != null && usado > reserva;
        if (usado != null) estado.push("reserva <b>" + (acima ? "acima" : "dentro") + "</b>");
        tiles.push(tile("Reserva de capacidade", esc(reserva) + "%", usado != null ? "atendimento na sprint: " + usado + "% das linhas" : "sem linha na sprint atual", { estado: usado == null ? null : acima ? ["atencao", "acima da reserva"] : ["bom-s", "dentro da reserva"] }));
      }
      const dod = Array.isArray(A.dod) ? A.dod : [], tam = Object.entries(A.tamanhos || {});
      // as políticas: o resto do acordos.json que rege o quadro e o agente (cada linha só com o campo no arquivo)
      const CS = A.classes_de_servico, DJ = A.disjuntor, AL = A.alertas, sim = (x) => typeof x === "boolean";
      const politicas = [
        CS && CS.urgente ? ["Urgente", md(CS.urgente) + (CS.urgente_passa_wip === true ? " · passa por cima do WIP" : CS.urgente_passa_wip === false ? " · respeita o WIP" : "")] : null,
        DJ && typeof DJ === "object" ? ["Disjuntor da IA autopilot", [DJ.tentativas != null && pl(DJ.tentativas, "tentativa", "tentativas"), DJ.horas != null && n(DJ.horas) + " h", pl(DJ.reprovacoes != null ? DJ.reprovacoes : 2, "reprovação seguida", "reprovações seguidas")].filter(Boolean).join(" · ") + " por item · " + pl(DJ.paralelo != null ? DJ.paralelo : 1, "item", "itens") + " em paralelo nesta máquina"] : null,
        AL && typeof AL === "object" && (AL.mr_parado_dias != null || AL.impedimento_dias != null || AL.publicacao_pendente_dias != null) ? ["Alertas", [AL.mr_parado_dias != null && "MR parado há " + pl(AL.mr_parado_dias, "dia", "dias"), AL.impedimento_dias != null && "impedido há " + pl(AL.impedimento_dias, "dia", "dias"), AL.publicacao_pendente_dias != null && "publicação pendente há " + pl(AL.publicacao_pendente_dias, "dia", "dias")].filter(Boolean).join(" · ")] : null,
        sim(A.id_no_commit) || sim(A.ct_no_teste) ? ["Rastreabilidade", [sim(A.id_no_commit) && (A.id_no_commit ? "id da tarefa do EWM no commit" : "sem id no commit"), sim(A.ct_no_teste) && (A.ct_no_teste ? "marca <code>CT-nn</code> no teste" : "sem marca de CT no teste")].filter(Boolean).join(" · ")] : null].filter(Boolean);
      const blDod = dod.length ? bloco("Definição de pronto (DoD)", pl(dod.length, "item", "itens"), "", '<ul class="check">' + dod.map((x) => "<li>" + CERTO + "<span>" + md(x) + "</span></li>").join("") + "</ul>") : "";
      const blTam = tam.length ? bloco("Tamanhos", tam.map(([k]) => k).join(" · "), "maior que G é épico", "<table><tbody>"
        + tam.map(([k, v]) => '<tr><td class="id">' + esc(k) + '</td><td class="tit">' + md(v) + '</td><td class="nw">' + (T[k] ? "real: " + emDias(T[k].mediana) : '<span class="geral">sem medida</span>') + "</td></tr>").join("") + "</tbody></table>") : "";
      const blPol = politicas.length ? bloco("Políticas", "", "o resto do <code>acordos.json</code>", lista(politicas)) : "";
      // as colunas se ajustam ao que existe: os três lado a lado (5, 3 e 4 de 12), dois meio a meio ou um na largura toda
      const tem = [blDod, blTam, blPol].filter(Boolean), spans = tem.length === 3 ? [5, 3, 4] : tem.length === 2 ? [6, 6] : [12];
      return cab("Os limites do time contra o quadro de agora" + (estado.length ? " · " + estado.join(", ") : ""), "<code>" + esc(DOC.arquivos.acordos) + "</code>", "<code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto")
        + (Object.keys(A).length ? "" : nada("O <code>" + esc(DOC.arquivos.acordos) + "</code> está vazio: a <code>sa-planejamento.inicial</code> grava os acordos do time; até lá valem só os padrões abaixo."))
        + g([12, tiles.length ? painel("Fluxo", "os limites contra o quadro de agora" + (SP ? " · sprint atual, " + esc(SP.chave) : ""), tiles) : ""], ...tem.map((b, k) => [spans[k], b]));
    },
    entregas() {
      const S = DOC.entregas, de = KB ? ["<code>" + esc(DOC.arquivos.backlog) + "</code> (a <code>concluida_em</code> dos itens)", "ninguém: é calculado, uma seção por semana"] : ["<code>" + esc(DOC.arquivos.entregas) + "</code>", "<code>sa-planejamento.review</code> (passo historico)"];
      if (!S.length) return cab(KB ? "nenhuma entrega ainda" : "nenhuma sprint no histórico", ...de) + nada(KB ? "Nenhum item concluído ainda: cada item concluído entra na semana da <code>concluida_em</code>." : "O histórico ainda não tem sprint: a <code>sa-planejamento.review</code> grava a primeira.");
      const ref = (r) => elo(r), SELO = [[/^Novidades/i, "nov"], [/^Corre/i, "cor"], [/^Atendimentos/i, "ate"], [/^Épicos/i, "epi"]], selo = (t) => (SELO.find(([r]) => r.test(t)) || [0, "nov"])[1];
      // novidade e correção: o título do que mudou em negrito, a frase e as referências; atendimento e épico: o id e o título
      const item = (i) => "<li>" + (i.frase || i.refs.length ? "<b>" + md(i.titulo) + "</b>" + (i.frase ? " — " + md(i.frase) : "") + (i.refs.length ? " <small>" + i.refs.map(ref).join(" · ") + "</small>" : "")
        : (i.id ? ref(i.id) + " · " : "") + md(i.titulo) + (i.nota ? " <small>" + md(i.nota) + "</small>" : "")) + "</li>";
      const grupo = (gr) => '<h3><span class="selo" data-p="' + selo(gr.titulo) + '">' + esc(gr.titulo) + "</span></h3><ul>" + gr.itens.map(item).join("") + "</ul>";
      const u = S[0];
      // todas as sprints na mesma página, a mais nova aberta; cada uma com os atalhos da review, da retrospectiva e das métricas dela
      if (KB) return cab("<b>" + pl(S.length, "semana", "semanas") + "</b> com entrega · " + pl(S.reduce((q, s) => q + s.grupos.reduce((a, gr) => a + gr.itens.length, 0), 0), "item concluído", "itens concluídos"), ...de)
        + S.map((s, k) => bloco(s.chave, dia(s.inicio) + " → " + dia(s.fim), "", '<div class="notas">' + s.grupos.map(grupo).join("") + "</div>", k === 0)).join("");
      return cab("<b>" + pl(S.length, "sprint", "sprints") + "</b> no histórico · a mais nova, " + esc(u.chave) + (u.resultado ? ": meta <b>" + esc(u.resultado) + "</b>" : ""), ...de)
        + S.map((s, k) => bloco(s.chave, s.inicio ? dia(s.inicio) + " → " + dia(s.fim) : "", s.meta ? "Meta: " + md(s.meta) + (s.resultado ? ' — <b class="' + (s.resultado === "atingida" ? "ok" : "nok") + '">' + s.resultado + "</b>" : "") : "",
          '<div class="notas">' + (s.grupos.map(grupo).join("") || '<p class="geral">Nenhuma entrega registrada nesta sprint.</p>')
          + '<p class="elos"><a href="' + BASE + '/review/?sprint=' + encodeURIComponent(s.chave) + '">Review desta sprint</a> · <a href="' + BASE + '/retrospectiva/?sprint=' + encodeURIComponent(s.chave) + '">Retrospectiva desta sprint</a>'
          + (M && M.sprints.some((x) => x.chave === s.chave) ? ' · <a href="#metricas" data-sprint="' + esc(s.chave) + '">Métricas</a>' : "") + "</p></div>", k === 0)).join("");
    },
    roadmap() {
      const RM = DOC.roadmap, R = RM.releases, FORA = RM.sem_release || [];
      const de = ["<code>" + esc(DOC.arquivos.roadmap) + "</code> e, a previsão, o Monte Carlo das fatias e bugs concluídos por sprint ou por semana (P50, P85 e P95)", "<code>sa-planejamento.inicial</code> (as releases, as datas, os itens e a conclusão, por quem tem produto)"];
      const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
      const tagsDe = (x) => (x.tags || []).map((g) => '<span class="chip">' + esc(g) + "</span>").join("") || '<span class="geral">—</span>';
      const avisos = RM.avisos.length ? '<ul class="velhas">' + RM.avisos.map((a) => "<li>" + ponto("atencao") + "<span>" + md(a) + "</span></li>").join("") + "</ul>" : "";
      const fora = FORA.length ? bloco("Sem release", FORA.length, "os itens abertos do <code>backlog.md</code> que nenhuma release cita (nem o épico pai)", "<table><thead><tr><th>Item</th><th>Tipo</th><th>Título</th><th>Tags</th><th>Situação</th></tr></thead><tbody>"
        + FORA.map((x) => '<tr data-tipo="' + esc(x.tipo) + '"><td class="id"><span class="t"></span>' + elo(x.id) + '</td><td class="nw">' + esc(x.tipo || "—") + '</td><td class="tit">' + (x.titulo ? esc(x.titulo) : "—") + "</td><td>" + tagsDe(x) + '</td><td class="nw">' + esc(situacao(x)) + "</td></tr>").join("") + "</tbody></table>", false) : "";
      const TODAS = R.flatMap((r) => [r, ...(r.subs || [])]);
      const conta = TODAS.filter((r) => r.prazo === "atrasada").length, risco = TODAS.filter((r) => r.prazo === "em risco").length;
      const resumo = (R.length ? "<b>" + pl(R.length, "release", "releases") + "</b>" : "<b>Nenhuma release</b> ainda") + (conta ? " · " + pl(conta, "atrasada", "atrasadas") : "") + (risco ? " · " + risco + " em risco" : "")
        + (RM.vazao ? " · vazão média " + n(RM.vazao.media) + " por " + RM.vazao.unidade + " (" + pl(RM.vazao.periodos, RM.vazao.unidade, RM.vazao.unidade + "s") + ")" : "") + (FORA.length ? " · " + pl(FORA.length, "item", "itens") + " sem release" : "");
      if (!R.length) return cab(resumo, ...de) + avisos + (fora || nada("O roadmap ainda não tem release: a <code>sa-planejamento.inicial</code> monta as releases."));
      const SITU = { "a-moldar": "a moldar", "em-especificacao": "em especificação" };
      // o avanço do item: do épico, as fatias concluídas; dos outros, terminado ou não
      const avanco = (x) => (x.fora ? '<span class="geral">fora do backlog</span>' : x.tipo === "épico" ? (x.fatias ? med(pct(x.concluidas, x.fatias)) + "<span>" + x.concluidas + "/" + x.fatias + "</span>" : '<span class="geral">' + (x.status === "a-moldar" ? "a moldar" : "sem fatias") + (x.estimado ? " · ≈" + x.unidades : "") + "</span>")
        : ["concluida", "concluido"].includes(x.status) ? med(100) + "<span>feito</span>" : med(0));
      const item = (x) => '<tr data-tipo="' + esc(x.tipo) + '"><td class="id"><span class="t"></span>' + elo(x.id) + '</td><td class="nw">' + esc(x.tipo || "—") + '</td><td class="tit">' + (x.titulo ? esc(x.titulo) : "—") + "</td><td>" + tagsDe(x)
        + '</td><td class="nw">' + (x.status ? esc(SITU[x.status] || situacao(x)) : "—") + '</td><td class="nw prog">' + avanco(x) + '</td><td class="nw">' + (x.responsavel ? esc(x.responsavel) : '<span class="geral">—</span>') + "</td></tr>";
      // a previsão do Monte Carlo: o P85 (o compromisso), com o P50 e o P95 no título, e o farol contra o Fim
      const FAROL = { verde: ["ok", "no prazo com 85% de chance"], amarelo: ["atencao", "no prazo só com 50% de chance"], vermelho: ["critico", "mais provável depois do Fim"], cinza: ["", "sem previsão bastante"] };
      const farol = (p) => (p?.farol && p.farol !== "cinza" ? '<span class="farol ' + p.farol + '" title="' + esc(FAROL[p.farol][1]) + '">' + ponto(FAROL[p.farol][0]) + "</span>" : "");
      const prev = (r) => (r.concluida_em ? "concluída em " + dia(r.concluida_em) : !r.previsao ? "sem previsão" : farol(r.previsao) + '<span title="P50 ' + esc(dia(r.previsao.p50)) + " · P85 " + esc(dia(r.previsao.p85)) + " · P95 " + esc(r.previsao.p95 ? dia(r.previsao.p95) : "?") + '">previsão ' + (r.previsao.aproximada ? "≈ " : "") + "P85 " + dia(r.previsao.p85) + "</span>");
      // o burn-up (kanban + escopo fechado): o feito acumulado por semana contra a linha de escopo, e o Fim
      const burnup = (r) => {
        const B = r.burnup;
        if (!B || !B.semanas.length) return "";
        const W = B.semanas, LW = 560, AL = 140, L0 = 30, topo = Math.max(B.escopo, ...W.map((w) => w.feitas), 1), passo = (LW - L0 - 10) / Math.max(1, W.length - 1);
        const X = (k) => L0 + k * passo, Y = (v) => 10 + AL - AL * v / topo, pts = W.map((w, k) => X(k).toFixed(1) + "," + Y(w.feitas).toFixed(1)).join(" ");
        const kFim = r.fim ? W.findIndex((w) => w.semana > r.fim) : -1;
        return '<svg class="burnup" viewBox="0 0 ' + LW + " " + (AL + 34) + '" role="img" aria-label="Burn-up da ' + esc(r.release) + '">'
          + '<line class="escopo" x1="' + L0 + '" x2="' + (LW - 10) + '" y1="' + Y(B.escopo) + '" y2="' + Y(B.escopo) + '"><title>escopo: ' + pl(B.escopo, "item", "itens") + "</title></line>"
          + '<text x="' + (L0 - 6) + '" y="' + (Y(B.escopo) + 4) + '" text-anchor="end">' + B.escopo + '</text><text x="' + (L0 - 6) + '" y="' + (Y(0) + 4) + '" text-anchor="end">0</text>'
          + (kFim > 0 ? '<line class="fim" x1="' + X(kFim - 0.5) + '" x2="' + X(kFim - 0.5) + '" y1="10" y2="' + (AL + 10) + '"><title>Fim ' + dia(r.fim) + "</title></line>" : "")
          + '<polyline class="feito" points="' + pts + '"></polyline>'
          + W.map((w, k) => '<circle cx="' + X(k).toFixed(1) + '" cy="' + Y(w.feitas).toFixed(1) + '" r="2.5"><title>semana de ' + dia(w.semana) + ": " + w.feitas + " de " + B.escopo + "</title></circle>").join("")
          + '<text x="' + L0 + '" y="' + (AL + 28) + '">' + dia(W[0].semana) + '</text><text x="' + (LW - 10) + '" y="' + (AL + 28) + '" text-anchor="end">' + dia(W.at(-1).semana) + "</text></svg>";
      };
      const selo = (r) => (r.prazo ? '<span class="selo-p ' + (r.prazo === "atrasada" ? "critico" : "atencao") + '">' + ponto(r.prazo === "atrasada" ? "critico" : "atencao") + esc(r.prazo) + "</span>" : r.marca ? '<span class="selo-p">' + esc(r.marca) + "</span>" : "");
      const seg = '<div class="seg vista-r" role="group" aria-label="Vista do roadmap"><button type="button" data-vista-r="gantt" aria-pressed="' + (vistaR === "gantt") + '">Gantt</button><button type="button" data-vista-r="lista" aria-pressed="' + (vistaR === "lista") + '">Lista</button></div>';
      if (vistaR === "gantt") return cab(resumo, ...de) + avisos + seg + window.sabiaGantt.html([{ releases: R }], { hoje: RM.hoje, paraItem }) + fora;
      // a release com sub-releases: o avanço somado e um sub-bloco por sub-release, cada um com os itens dele
      const secao = (r) => {
        const subs = r.subs || [];
        const marcaSub = r.sub_atrasada ? '<span class="selo-p ' + (r.sub_atrasada === "atrasada" ? "critico" : "atencao") + '">' + ponto(r.sub_atrasada === "atrasada" ? "critico" : "atencao") + "sub-release " + esc(r.sub_atrasada) + "</span>" : "";
        const tagsR = r.tags && r.tags.length ? '<span class="tags-r">' + r.tags.map((g) => '<span class="chip">' + esc(g) + "</span>").join("") + "</span>" : "";
        return '<section class="release" data-estado="' + esc(r.estado || "") + '"' + (r.dentro_de ? ' data-dentro-de="' + esc(r.dentro_de) + '"' : "") + '><header><span class="selo">' + esc(r.release) + "</span>" + selo(r) + marcaSub + tagsR
          + '<span class="prev">' + (r.inicio ? dia(r.inicio) + " → " + dia(r.fim) : "sem datas") + " · " + prev(r) + "</span></header>"
          + (r.objetivos.length ? '<ul class="objetivos">' + r.objetivos.map((o) => "<li>" + md(o) + "</li>").join("") + "</ul>" : '<p class="objetivos geral">sem objetivos</p>')
          + burnup(r)
          + '<div class="rel-med">' + med(pct(r.feitos, r.total)) + "<span>" + (r.total ? r.feitos + " de " + pl(r.total, "item", "itens") : "sem itens") + (subs.length ? " · " + pl(subs.length, "sub-release", "sub-releases") : "") + "</span></div>"
          + (subs.length ? subs.map(secao).join("") : '<div class="rola">' + (r.itens.length || r.outros.length ? "<table><thead><tr><th>Item</th><th>Tipo</th><th>Título</th><th>Tags</th><th>Situação</th><th>Avanço</th><th>Responsável</th></tr></thead><tbody>" + r.itens.map(item).join("")
            + r.outros.map((x) => '<tr><td class="id">—</td><td class="tit geral" colspan="6">' + md(x) + "</td></tr>").join("") + "</tbody></table>" : nada("Nenhum item nesta release.")) + "</div>") + "</section>";
      };
      return cab(resumo, ...de) + avisos + seg + R.map(secao).join("") + fora;
    },
    metricas() {
      // a previsão nos dois modos (D13): as fatias e bugs concluídos por sprint (scrum) ou por semana (kanban), em SVG;
      // o período antes do ponto de partida (previsao.a_partir_de) fica em cinza, fora do sorteio
      const F = M.fluxo, SP_ = F.unidade === "sprint", U = SP_ ? ["sprint", "sprints"] : ["semana", "semanas"], W = F.periodos.slice(-16), topo = Math.max(1, ...W.map((w) => w.vazao)), L0 = 28, AL = 120, LB = SP_ ? 64 : 40;
      const rot = (w) => (SP_ ? curta(w.periodo) : dia(w.inicio)), usadas = F.periodos.filter((w) => !w.fora).length;
      const svg = W.length ? '<svg class="vazao-sem" style="max-width:' + (W.length * LB + L0) + 'px" viewBox="0 -10 ' + (W.length * LB + L0) + " " + (AL + 34) + '" role="img" aria-label="Fatias e bugs concluídos por ' + U[0] + '">'
        + [0, topo].map((v) => '<text x="' + (L0 - 6) + '" y="' + (AL - AL * v / topo + 4) + '" text-anchor="end">' + v + "</text>").join("")
        + W.map((w, k) => { const h = Math.round(AL * w.vazao / topo); return "<g" + (w.fora ? ' class="fora"' : "") + "><title>" + (SP_ ? esc(w.periodo) : "semana de " + dia(w.inicio)) + ": " + pl(w.vazao, "item", "itens") + (w.fora ? " · fora da previsão" : "") + '</title><rect x="' + (L0 + k * LB + 4) + '" y="' + (AL - h) + '" width="' + (LB - 8) + '" height="' + Math.max(h, 1) + '" rx="3"></rect>'
          + '<text x="' + (L0 + k * LB + LB / 2) + '" y="' + (AL + 16) + '" text-anchor="middle">' + esc(rot(w)) + "</text></g>"; }).join("") + "</svg>" : nada(SP_ ? "Nenhuma sprint fechada ainda." : "Nenhuma semana fechada com entrega ainda.");
      const Q = F.quantos, CT = F.cycle_time, emQ = SP_ ? "Na próxima sprint" : "Em 4 semanas";
      const nota = "fatias e bugs concluídos por " + U[0] + ", pela <code>concluida_em</code> do <code>backlog.md</code>" + (F.pouco ? " · pouco histórico (menos de " + (SP_ ? 3 : 4) + " " + U[1] + "): sem Monte Carlo" : F.curto ? " · histórico curto: a previsão ainda oscila" : "")
        + (F.periodos.some((w) => w.fora) ? " · em cinza, antes do ponto de partida (fora da previsão)" : "") + (F.avisos.length ? " · " + F.avisos.map(md).join(" · ") : "");
      const fluxo = painel("Fluxo e previsão", nota, [
        tile("Vazão média", n(F.media) + " <small>por " + U[0] + "</small>", pl(usadas, U[0] + " na previsão", U[1] + " na previsão") + " · fatias e bugs, sem especificação nem atendimento"),
        tile(emQ, Q ? Q.p85 + " <small>" + (Q.p85 === 1 ? "item" : "itens") + " ou mais</small>" : "—", Q ? "Monte Carlo: 85% de chance · P50 " + Q.p50 + " · P95 " + Q.p95 : "sem previsão ainda"),
        tile("Tempo em revisão", F.revisao && F.revisao.p50_horas != null ? "P50 " + n(F.revisao.p50_horas) + " <small>h</small>" : "—", F.revisao ? (F.revisao.p85_horas != null ? "P85 " + n(F.revisao.p85_horas) + " h · " : "") + "retrabalho em " + F.revisao.taxa_retrabalho + "% dos itens (" + n(F.revisao.voltas_media) + " voltas em média) · " + pl(F.revisao.itens, "item com MR", "itens com MR") + " · indicativo" : "pela linha Execução do <code>status.md</code> dos itens concluídos"),
        tile("Cycle time", CT.itens ? "P85 " + emDias(CT.p85) : "—", CT.itens ? "P50 " + emDias(CT.p50) + " · " + pl(CT.itens, "item concluído", "itens concluídos") : "nenhum item concluído ainda")], svg);
      // a dispersão do cycle time (cada item concluído: a data × os dias, com as linhas do P50 e do P85) e o envelhecimento
      // (a idade de cada item em andamento, com a linha do SLE): os dois em SVG
      const SLE = DOC.acordos && DOC.acordos.valores.sle && DOC.acordos.valores.sle.dias != null ? DOC.acordos.valores.sle.dias : null;
      const DP = F.dispersao || [], EV = F.envelhecimento || [];
      const dispersao = DP.length ? (() => {
        const LW = 560, AL = 140, L0 = 30, topo = Math.max(1, ...DP.map((x) => x.dias), CT.p85 || 0), t0 = Date.parse(DP[0].concluida_em), t1 = Math.max(t0 + 864e5, Date.parse(DP.at(-1).concluida_em));
        const X = (d) => L0 + (LW - L0 - 10) * (Date.parse(d) - t0) / (t1 - t0), Y = (v) => 10 + AL - AL * v / topo;
        const linha = (v, cls, rot) => (v == null ? "" : '<line class="' + cls + '" x1="' + L0 + '" x2="' + (LW - 10) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"></line><text x="' + (LW - 12) + '" y="' + (Y(v) - 3) + '" text-anchor="end">' + rot + " " + emDias(v) + "</text>");
        return '<svg class="dispersao" viewBox="0 0 ' + LW + " " + (AL + 34) + '" role="img" aria-label="Dispersão do cycle time">' + linha(CT.p50, "p50", "P50") + linha(CT.p85, "p85", "P85")
          + '<text x="' + (L0 - 6) + '" y="' + (Y(topo) + 4) + '" text-anchor="end">' + topo + '</text><text x="' + (L0 - 6) + '" y="' + (Y(0) + 4) + '" text-anchor="end">0</text>'
          + DP.map((x) => '<circle cx="' + X(x.concluida_em).toFixed(1) + '" cy="' + Y(x.dias).toFixed(1) + '" r="3"><title>' + esc(x.id) + ": " + emDias(x.dias) + ", concluído em " + dia(x.concluida_em) + "</title></circle>").join("")
          + '<text x="' + L0 + '" y="' + (AL + 28) + '">' + dia(DP[0].concluida_em) + '</text><text x="' + (LW - 10) + '" y="' + (AL + 28) + '" text-anchor="end">' + dia(DP.at(-1).concluida_em) + "</text></svg>";
      })() : nada("Nenhum item concluído com o início e a conclusão gravados ainda.");
      const envelhecimento = EV.length ? (() => {
        const AL = 18, topo = Math.max(1, SLE || 0, ...EV.map((x) => x.dias)), LW = 560, L0 = 90;
        return '<svg class="envelhece" viewBox="0 0 ' + LW + " " + (EV.length * AL + 12) + '" role="img" aria-label="Idade dos itens em andamento">'
          + EV.map((x, k) => '<g class="' + (SLE != null && x.dias > SLE ? "fora-sle" : SLE != null && x.dias > SLE * 0.7 ? "perto-sle" : "") + '"><title>' + esc(x.id) + ": " + emDias(x.dias) + " em andamento" + (x.status ? " · " + esc(x.status) : "") + "</title>"
            + '<text x="' + (L0 - 6) + '" y="' + (k * AL + 13) + '" text-anchor="end">' + esc(x.id) + '</text><rect x="' + L0 + '" y="' + (k * AL + 3) + '" height="' + (AL - 6) + '" width="' + Math.max(2, (LW - L0 - 50) * x.dias / topo).toFixed(1) + '" rx="3"></rect>'
            + '<text x="' + (L0 + 4 + Math.max(2, (LW - L0 - 50) * x.dias / topo)).toFixed(1) + '" y="' + (k * AL + 13) + '">' + x.dias + "d</text></g>").join("")
          + (SLE != null ? '<line class="sle" x1="' + (L0 + (LW - L0 - 50) * SLE / topo).toFixed(1) + '" x2="' + (L0 + (LW - L0 - 50) * SLE / topo).toFixed(1) + '" y1="0" y2="' + (EV.length * AL + 6) + '"><title>SLE ' + emDias(SLE) + "</title></line>" : "") + "</svg>";
      })() : nada("Nenhum item em andamento.");
      const idade = g([6, bloco("Dispersão do cycle time", pl(DP.length, "item", "itens"), "cada ponto é um item concluído: a data × os dias, do primeiro início à conclusão", dispersao)],
        [6, bloco("Envelhecimento", pl(EV.length, "item em andamento", "itens em andamento"), "a idade de cada item, do primeiro início até hoje" + (SLE != null ? " · a linha é o SLE (" + emDias(SLE) + ")" : ""), envelhecimento)]);
      if (KB) return cab("<b>" + n(F.media) + "</b> por semana" + (Q ? " · em 4 semanas, " + Q.p85 + " ou mais (85%)" : ""), "<code>kanban.md</code> + <code>backlog.md</code>", "ninguém: é calculado (<code>sabia metricas</code>)") + g([12, fluxo]) + idade;
      const V = M.vazao_media, PF = M.previsto_feito, sle = DOC.acordos && DOC.acordos.valores.sle && DOC.acordos.valores.sle.dias != null ? DOC.acordos.valores.sle : null;
      // o histórico: a vazão média e o previsto contra o feito das três últimas sprints fechadas, e a vazão de cada sprint fechada (as oito mais novas)
      const fechadas = M.sprints.filter((s) => !s.aberta).slice(0, 8), soma = (s) => s.vazao.desenvolvimento + s.vazao.atendimento + s.vazao["especificação"], maior = Math.max(1, ...fechadas.map(soma));
      const seg = (cls, q, nome) => (q ? '<i class="' + cls + '" style="flex:' + q + '" title="' + nome + ": " + q + '"></i>' : "");
      // as metas medidas pela review (a primeira linha da ## Métricas de cada sprint fechada), a não atingida com o porquê
      const metas = fechadas.filter((s) => s.meta_medida);
      const vazao = '<div class="trab"><div class="trab-l cab-l"><span>Sprint</span><span class="leg"><i class="p"></i>desenvolvimento<i class="d"></i>atendimento<i class="a"></i>especificação</span><span class="trab-n">prevista</span><span class="trab-n">feita</span></div>'
        + (fechadas.map((s) => '<div class="trab-l"><b>' + esc(curta(s.chave)) + '</b><span class="pilha" style="width:' + Math.round(100 * soma(s) / maior) + '%">' + seg("p", s.vazao.desenvolvimento, "desenvolvimento") + seg("d", s.vazao.atendimento, "atendimento") + seg("a", s.vazao["especificação"], "especificação")
          + '</span><span class="trab-n">' + n(s.prevista) + '</span><span class="trab-n" title="desenvolvimento ' + s.vazao.desenvolvimento + " + especificação " + s.vazao["especificação"] + " · atendimento " + s.vazao.atendimento + ' fora da vazão">' + s.vazao.planejavel + "</span></div>").join("") || nada("Nenhuma sprint fechada ainda.")) + "</div>"
        + (metas.length ? '<ul class="metas">' + metas.map((s) => "<li>" + ponto(s.meta_medida.resultado === "atingida" ? "bom-s" : "critico") + "<span><b>" + esc(curta(s.chave)) + " · meta " + esc(s.meta_medida.resultado) + "</b>" + (s.meta_medida.porque ? " — " + md(s.meta_medida.porque) : "") + "</span></li>").join("") + "</ul>" : "");
      // a última sprint fechada: a conclusão das linhas e o atendimento contra a reserva (a mesma conta da ## Métricas)
      const u = fechadas[0], ru = u && u.resumo, estourou = u && u.reserva != null && ru.atendimento.linhas > u.reserva;
      const historico = painel("Histórico da equipe", "sprints fechadas", [
        tile("Vazão média", n(V.planejavel) + " <small>" + (V.planejavel === 1 ? "linha" : "linhas") + " por sprint</small>", V.sprints.length ? "desenvolvimento e especificação, sem o atendimento · " + (V.sprints.length === 1 ? "a última sprint fechada" : "média das " + V.sprints.length + " últimas") + (M.capacidade_85 ? "" : " · base do próximo planejamento") : "sem sprint fechada ainda"),
        M.capacidade_85 ? tile("Capacidade (85%)", M.capacidade_85.p85 + " <small>" + (M.capacidade_85.p85 === 1 ? "linha" : "linhas") + " por sprint</small>", "Monte Carlo de " + pl(M.capacidade_85.sprints, "sprint fechada", "sprints fechadas") + " · P50 " + M.capacidade_85.p50 + " · base do próximo planejamento") : "",
        tile("Previsto × feito", PF.pct != null ? PF.pct + "%" : "—", PF.sprints.length ? "vazão prevista somada: " + PF.prevista + " · feita: " + PF.feita + " · " + (PF.sprints.length === 1 ? "a última sprint fechada" : "as " + PF.sprints.length + " últimas") : "sem sprint fechada com a vazão prevista"),
        ru && ru.linhas ? tile("Conclusão", ru.pct_conclusao + "%", ru.concluidas + " de " + pl(ru.linhas, "linha", "linhas") + " · no prazo " + ru.no_prazo + " · depois " + ru.depois + " · em aberto " + ru.abertas + " · " + esc(curta(u.chave))) : "",
        u && u.reserva != null ? tile("Reserva consumida", ru.atendimento.linhas + " <small>de " + pl(u.reserva, "item", "itens") + "</small>", (u.reserva && estourou ? "o atendimento usou " + n(Math.round(10 * ru.atendimento.linhas / u.reserva) / 10) + "× a reserva" : "atendimento na sprint") + " · " + esc(curta(u.chave)),
          { estado: estourou ? ["critico", "estourada"] : ["bom-s", "dentro da reserva"] }) : ""].filter(Boolean));
      // a sprint escolhida: o lead time e o SLE são dela, como na `sabia metricas`, e as entregas são as da seção ## Métricas
      const S = M.sprints.find((s) => s.chave === sprintM) || M.sprints.find((s) => s.entregas.length) || M.sprints[0], r = S.resumo, L = r.lead_medio, comAtend = S.entregas.some((e) => e.dias.atendimento != null);
      const escolha = '<div class="barra-i"><label class="campo">Sprint <select id="sprint-metricas">' + M.sprints.map((s) => '<option value="' + esc(s.chave) + '"' + (s === S ? " selected" : "") + ">" + esc(s.chave) + (s.aberta ? " (atual)" : "") + "</option>").join("")
        + '</select></label><span class="conta">só os blocos abaixo mudam com a sprint</span></div>';
      const daSprint = painel("Números da sprint", esc(S.chave) + " · " + dia(S.inicio) + " → " + dia(S.fim), [
        // o desenvolvimento do item inteiro (do primeiro início, especificação ou desenvolvimento, à conclusão); sem item concluído, diz
        tile("Lead time médio", L.desenvolvimento == null ? "— <small>nenhum item concluído</small>" : n(L.desenvolvimento) + " <small>" + (L.desenvolvimento === 1 ? "dia" : "dias") + " · desenvolvimento</small>",
          "do primeiro início à conclusão do item · atendimento " + (L.atendimento == null ? "nenhum concluído" : L.atendimento === 0 ? "no mesmo dia" : emDias(L.atendimento))),
        sle ? tile("SLE · até " + pl(sle.dias, "dia", "dias"), r.sle ? r.sle.pct + "%" : "—", r.sle ? r.sle.dentro + " de " + pl(r.sle.medidos, "item", "itens") + (sle.percentual != null ? " · alvo " + esc(sle.percentual) + "%" : "") : "sem item medido nesta sprint",
          { estado: r.sle && sle.percentual != null ? (r.sle.pct >= sle.percentual ? ["bom-s", "dentro do alvo"] : ["atencao", "abaixo do alvo"]) : null }) : ""].filter(Boolean));
      const entregas = bloco("Entregas da sprint", S.chave, "a seção <code>## Métricas</code> do <code>" + esc(S.arquivo.split("/").pop()) + "</code>", S.entregas.length
        ? "<table><thead><tr><th>Item</th><th>Tipo</th><th>Tam.</th><th>Especificação</th><th>Desenvolvimento</th>" + (comAtend ? "<th>Atendimento</th>" : "") + "<th>Lead time</th><th>No prazo</th></tr></thead><tbody>"
          + S.entregas.map((e) => '<tr><td class="id">' + elo(e.id) + "</td><td>" + esc(e.tipo || "—") + "</td><td>" + esc(e.tamanho || "—") + "</td><td>" + emDias(e.dias["especificação"]) + "</td><td>" + emDias(e.dias.desenvolvimento) + "</td>" + (comAtend ? "<td>" + emDias(e.dias.atendimento) + "</td>" : "")
            + "<td>" + emDias(e.lead_time) + "</td><td>" + (e.aberto ? '<span class="geral">em aberto</span>' : e.no_prazo ? "sim" : "não") + "</td></tr>").join("") + "</tbody></table>"
        : nada("Nenhuma tarefa concluída nesta sprint ainda."));
      const resumo = u ? [esc(curta(u.chave)) + " fechada" + (u.meta_medida ? " com meta <b>" + esc(u.meta_medida.resultado) + "</b>" : ""), u.prevista != null ? "vazão " + u.vazao.planejavel + " de " + u.prevista + " prevista" : "", estourou ? "reserva <b>estourada</b>" : ""].filter(Boolean).join(" · ") : "nenhuma sprint fechada ainda";
      return cab(resumo, "<code>sprints/**/sprint-&lt;nn&gt;.md</code> + <code>backlog.md</code>", "ninguém: é calculado (<code>sabia metricas</code>)")
        + g([12, fluxo]) + idade + g([12, historico], [12, bloco("Vazão por sprint", "", "", vazao)], [12, escolha], [4, daSprint], [8, entregas]);
    },
    regras() {
      const R = DOC.regras, RT = DOC.retro, CR = (DOC.sabia && DOC.sabia.regras_criticas) || [], ultima = R.regras.map((r) => r.desde).filter(Boolean).sort().at(-1), todas = !ultima || R.regras.every((r) => r.desde === ultima), novas = todas ? 0 : R.regras.filter((r) => r.desde === ultima).length;
      // as mais novas primeiro; a sem data fica no fim, na ordem do arquivo
      const ordem = R.regras.map((r, k) => ({ r, k })).sort((a, b) => (b.r.desde || "").localeCompare(a.r.desde || "") || a.k - b.k).map((x) => x.r);
      const regras = bloco("Regras aprendidas", R.regras.length, "as da equipe e as do repositório, que valem para todas", ordem.length ? '<table class="regras-t"><thead><tr><th>Regra</th><th>Origem</th><th>Desde</th></tr></thead><tbody>'
        + ordem.map((r) => '<tr><td class="tit">' + md(r.regra) + (novas && r.desde === ultima ? '<span class="ja">nova</span>' : "") + (r.repositorio ? ' <span class="geral">· do repositório</span>' : "") + '</td><td class="id">' + (r.origem ? elo(r.origem) : "—") + '</td><td class="nw">' + (r.desde ? dataBr(r.desde) : "—") + "</td></tr>").join("") + "</tbody></table>"
        : nada("Nenhuma regra ainda: elas nascem das lições que a retrospectiva mantém."));
      // da retrospectiva mais nova com linha: as lições, as três melhorias mais votadas e as ações com o dono
      const retro = RT ? bloco("Da última retrospectiva", RT.chave, "a seção <code>## Retro</code>", lista([
        ["Lições", RT.licoes.map((l) => md(l.texto) + (l.origem ? ' <span class="geral">· ' + elo(l.origem) + "</span>" : "")).join("<br>")],
        ["Melhorias", RT.melhorias.slice(0, 3).map((m) => md(m.texto) + (m.votos ? ' <span class="geral">· ' + pl(m.votos, "voto", "votos") + "</span>" : "")).join("<br>")],
        ["Ações", RT.acoes.map((a) => md(a.texto) + (a.dono ? ' <span class="geral">· dono ' + esc(a.dono) + "</span>" : "")).join("<br>")]])) : "";
      const criticas = CR.length ? bloco("Regras críticas do projeto", CR.length, "<code>.sabia/sabia.md</code>, <code>## Projeto</code>", '<ul class="check">' + CR.map((x) => "<li>" + CERTO + "<span>" + md(x) + "</span></li>").join("") + "</ul>") : "";
      const espera = KB ? "" : bloco("Lições à espera da próxima retrospectiva", R.licoes.length, "dos itens concluídos nesta sprint: ainda não são regra", R.licoes.length ? "<table><tbody>"
          + R.licoes.map((l) => '<tr><td class="tit">' + md(l.texto) + (l.detalhe ? "<small>" + md(l.detalhe) + "</small>" : "") + '</td><td class="id">' + (l.origem ? elo(l.origem) : "—") + "</td></tr>").join("") + "</tbody></table>"
          : nada("Nenhuma lição à espera: as dos itens concluídos nesta sprint aparecem aqui."), false);
      return cab("<b>" + pl(R.regras.length, "regra", "regras") + "</b> que o plano e a revisão cobram" + (R.licoes.length ? " · " + pl(R.licoes.length, "lição esperando", "lições esperando") + " a retrospectiva" : ""), "<code>" + esc(DOC.arquivos.regras) + "</code> · <code>" + esc(DOC.arquivos.sabia) + "</code>, <code>## Regras aprendidas</code>", KB ? "o fim do item, com o sim de quem o concluiu (modo kanban)" : "só a <code>sa-planejamento.retrospectiva</code>")
        + '<div class="barra-i"><input class="busca" type="search" data-filtra=".regras-t tbody tr" placeholder="Filtrar por regra ou origem" aria-label="Filtrar regras"><span class="conta">' + pl(R.regras.length, "regra", "regras")
        + (novas ? " · " + novas + " da última retrospectiva" : "") + "<span data-conta></span></span></div>"
        + g([retro ? 8 : 12, regras], [4, retro], [12, criticas], [12, espera]);
    },
    backlog() {
      const I = DOC.indice, doItem = new Map(I.itens.map((x) => [x.id, x])), G = I.glossario, ORDEM = ["Pitch", "PRD", "Registro", "Ficha", "Plano", "Status"], TERM = ["concluida", "cancelada"];
      // uma linha por item: o documento que existe leva à página dele; o que falta para a etapa aparece apagado
      const linha = (c) => { const x = doItem.get(c.id) || { docs: [], falta: [] }, nomes = [...x.docs, ...x.falta].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b)), fila = naFila(c), urg = c.prioridade === "crítica";
        const chips = nomes.map((d) => (x.docs.includes(d) ? '<a class="chip" href="' + paraItem(c.id) + '">' + esc(d) + "</a>" : '<span class="chip sem-doc" title="ainda não existe">' + esc(d) + "</span>")).join("") + (x.fatias ? '<a class="chip" href="' + paraItem(c.id) + '">Fatias (' + x.fatias + ")</a>" : "");
        const tg = (c.tags || []).map((x) => '<span class="chip tag-b">' + esc(x) + "</span>").join("");
        return '<tr data-tipo="' + esc(c.tipo) + '" data-tags="' + esc((c.tags || []).join(" ")) + '" data-aberto="' + !TERM.includes(c.status) + '" data-urgente="' + urg + '"><td class="id"><span class="t"></span>' + elo(c.id) + '</td><td class="tit">' + esc(c.titulo || "sem título") + "</td><td>" + (urg ? '<span class="selo urg">urgente</span>' : "")
          + "</td><td>" + (c.tamanho ? esc(c.tamanho) : '<span class="geral">—</span>') + '</td><td class="nw">' + (c.responsavel ? esc(c.responsavel) : '<span class="geral">—</span>') + "</td><td>" + (chips || '<span class="geral">—</span>') + "</td><td>" + (tg || '<span class="geral">—</span>') + '</td><td class="nw">'
          + [esc(situacao(c)), x.prd_aprovado ? "PRD aprovado" : x.decisao && c.status !== "cancelada" ? "pitch: " + esc(x.decisao) : ""].filter(Boolean).join(" · ") + '</td><td class="nw">' + (fila == null ? "" : '<span class="idade' + (fila > 30 ? " velho" : "") + '">' + pl(fila, "dia", "dias") + "</span>") + "</td></tr>"; };
      const abertos = Q.itens.filter((c) => !TERM.includes(c.status)), urgentes = abertos.filter((c) => c.prioridade === "crítica"), velhos = abertos.filter((c) => (naFila(c) ?? 0) > 30), tipos = [...new Set(Q.itens.map((c) => c.tipo).filter(Boolean))];
      // os filtros: a busca (como a das regras) e os botões de situação e de tipo, que somam
      const fil = (f, rot, extra) => '<button type="button" class="filtro-d" data-f="' + f + '" aria-pressed="false">' + (extra || "") + rot + "</button>";
      const filtros = Q.itens.length ? '<div class="filtros"><input class="busca" type="search" data-filtra=".indice-t tbody tr" placeholder="Filtrar por id, título ou responsável · tag:&lt;tag&gt;" aria-label="Filtrar itens">'
        + fil("aberto", "Abertos") + fil("fechado", "Concluídos e cancelados") + (urgentes.length ? fil("urgente", "Urgentes " + urgentes.length, ponto("critico")) : "") + tipos.map((t) => fil("tipo:" + t, esc(t), '<span class="t" data-tipo="' + esc(t) + '"></span>')).join("")
        + '<span class="conta" data-conta></span></div>' : "";
      // a linha de corte (o Monte Carlo do "quanto até a data"): até onde o backlog ordenado chega com 85% e com 50% de chance
      const CO = DOC.corte, corte = (c) => (!CO ? "" : CO.p85.ate_id === c.id ? '<tr class="corte"><td colspan="9">' + ponto("ok") + "até aqui, 85% de chance até " + dia(CO.ate) + (CO.release ? " (Fim da " + esc(CO.release) + ")" : "") + "</td></tr>" : "")
        + (!CO || CO.p50.ate_id !== c.id || CO.p50.ate_id === CO.p85.ate_id ? "" : '<tr class="corte p50"><td colspan="9">' + ponto("atencao") + "até aqui, 50% de chance até " + dia(CO.ate) + "</td></tr>");
      const notaCorte = CO ? " · a linha de corte: " + pl(CO.p85.itens, "fatia ou bug", "fatias e bugs") + " com 85% de chance até " + dia(CO.ate) + " (P50 " + CO.p50.itens + ")" : "";
      const indice = bloco("Itens do backlog", pl(Q.itens.length, "item", "itens"), "na ordem do <code>backlog.md</code> (a ordem é a prioridade) · o link abre a página do item" + notaCorte, Q.itens.length
        ? '<table class="indice-t"><thead><tr><th>Item</th><th>Título</th><th>Prior.</th><th>Tam.</th><th>Responsável</th><th>Documentos</th><th>Tags</th><th>Situação</th><th>Na fila</th></tr></thead><tbody>' + Q.itens.map((c) => linha(c) + corte(c)).join("") + "</tbody></table>" : nada("O backlog ainda não tem item."));
      // as atas: a escolhida na árvore (a mais nova, de saída) desenhada ao lado
      const aberto = (I.atas.find((a) => a.id === docAberto) || I.atas[0] || {}).id || null, atual = (id) => (id === aberto ? ' aria-current="true"' : "");
      const arvore = '<nav class="arvore" aria-label="Atas"><h3>Atas</h3>' + I.atas.map((a) => '<button type="button" data-doc="' + esc(a.id) + '"' + atual(a.id) + ">" + dia(a.data) + " · " + esc(a.titulo) + "<small>"
        + [pl(a.decisoes.length, "decisão", "decisões"), (a.itens && a.itens.length ? a.itens : [a.item]).filter(Boolean).join(", ")].filter(Boolean).map(esc).join(" · ") + "</small></button>").join("") + "</nav>";
      const ata = (a) => '<article class="doc"><header>' + (a.aprovada ? '<span class="aprov">' + CERTO + " Aprovada: " + esc(a.aprovada.por) + " · " + dataBr(a.aprovada.em) + "</span>" : "") + "<code>" + esc(a.arquivo) + "</code></header><h1>" + esc(a.titulo) + "</h1>"
        + "<p><small>" + [dataBr(a.data), a.participantes.map(esc).join(", ")].filter(Boolean).join(" · ") + "</small></p>"
        + (a.decisoes.length ? '<h2>Decisões</h2><table><thead><tr><th>Decisão</th><th>Quem</th><th>Foi para</th></tr></thead><tbody>'
          + a.decisoes.map((d) => '<tr><td class="tit">' + md(d.decisao) + "</td><td>" + (d.quem ? esc(d.quem) : "—") + '</td><td class="id">' + ((d.item || a.item) ? elo(d.item || a.item, "", (d.item || a.item) + " · " + d.id) : esc(d.id)) + "</td></tr>").join("") + "</tbody></table>" : "")
        + (a.encaminhamentos.length ? "<h2>Encaminhamentos</h2><ul>" + a.encaminhamentos.map((e) => "<li>" + md(e.oque) + (e.quem ? " — " + esc(e.quem) : "") + (e.ate ? " <small>até " + dia(e.ate) + "</small>" : "") + "</li>").join("") + "</ul>" : "")
        + (a.decisoes.length || a.encaminhamentos.length ? "" : "<p>A ata não tem decisão nem encaminhamento.</p>") + "</article>";
      const glossario = () => '<article class="doc"><header><code>' + esc(G.arquivo) + "</code></header><h1>Glossário</h1>" + (G.termos.length ? "<table><thead><tr><th>Termo</th><th>Definição</th><th>Evitar</th><th>Fonte</th></tr></thead><tbody>"
        + G.termos.map((t) => '<tr><td class="tit">' + md(t.termo) + "</td><td>" + md(t.definicao) + "</td><td>" + (t.evitar ? md(t.evitar) : "—") + '</td><td class="nw">' + (t.fonte ? md(t.fonte) : "—") + "</td></tr>").join("") + "</tbody></table>"
        : "<p>O glossário ainda não tem termo: a <code>sa-entrevistar</code> acrescenta.</p>") + "</article>";
      // as subabas: os itens do backlog, as atas e o glossário (no DOORS, quando o sabia.md diz que ele fica lá e não há o arquivo)
      const noDoors = !G && ((DOC.sabia && DOC.sabia.especificacao) || []).some((l) => /^gloss/i.test(l.item) && /doors/i.test(l.valor));
      const SUB = [["itens", "Itens", String(Q.itens.length)], ["atas", "Atas", String(I.atas.length)], ["glossario", "Glossário", G ? String(G.termos.length) : noDoors ? "no DOORS" : "0"]];
      const sub = SUB.some(([id]) => id === subBacklog) ? subBacklog : "itens";
      const subabas = '<div class="sub-abas" role="tablist" aria-label="Partes do backlog">' + SUB.map(([id, rot, n]) => '<button type="button" role="tab" data-sub="' + id + '" aria-selected="' + (id === sub) + '">' + rot + " <small>" + esc(n) + "</small></button>").join("") + "</div>";
      const corpo = sub === "atas" ? (aberto ? '<div class="leitor">' + arvore + ata(I.atas.find((a) => a.id === aberto)) + "</div>" : nada("Nenhuma ata ainda: a <code>sa-especificar.reuniao</code> grava a ata de cada reunião em <code>" + esc(DOC.arquivos.atas) + "</code>."))
        : sub === "glossario" ? (G ? glossario() : nada(noDoors ? "O glossário do projeto fica no DOORS (GL), como diz o <code>.sabia/sabia.md</code>: aqui só aparece o glossário em arquivo." : "Sem glossário em arquivo: a <code>sa-entrevistar</code> cria e acrescenta os termos."))
        : filtros + indice;
      return cab("<b>" + pl(Q.itens.length, "item", "itens") + "</b> · " + pl(abertos.length, "aberto", "abertos") + (urgentes.length ? " · " + pl(urgentes.length, "urgente", "urgentes") : "") + (velhos.length ? " · " + pl(velhos.length, "aberto há mais de 30 dias", "abertos há mais de 30 dias") : ""),
        "<code>backlog.md</code> · pasta de produto · specs · atas · glossário", "<code>sa-triar</code> · <code>sa-refinar</code> · <code>sa-prd</code> · <code>sa-plano</code> · <code>sa-especificar.reuniao</code> · <code>sa-entrevistar</code>",
        "Os documentos de um item abrem na página dele: a subaba Itens é o índice deles. As atas e o glossário, que não são de um item, ficam nas outras subabas.")
        + subabas + corpo;
    },
    projeto() {
      const P = DOC.projeto, K = P.config, S = DOC.sabia || { especificacao: [], categorias: [] }, varios = P.modulos.length > 1, cod = (v) => (v ? "<code>" + esc(v) + "</code>" : '<span class="geral">—</span>'), alvo = (a) => (a === "kiro" ? "Kiro" : a);
      // o que o modo e o escopo da equipe significam, e a meta e o prazo do escopo fechado
      const T = DOC.acordos?.valores.timebox_semanas, F = DOC.escopo === "fechado", expl = (t, x) => '<section class="painel expl"><header><h2>' + t + "</h2></header><p>" + x + "</p></section>", tipo = [
        KB ? expl("Kanban", "Sem sprint. A equipe puxa o próximo item quando há vaga, na ordem do backlog. Tudo é medido por semana.")
          : expl("Scrum", "O trabalho anda em sprints" + (T ? " de " + pl(T, "semana", "semanas") : "") + ", com planejamento, review e retrospectiva. Tudo é medido por sprint."),
        F ? expl("Escopo fechado", "O projeto começou com o trabalho conhecido e uma meta. Item novo, bug e retrabalho podem entrar: a conta do que falta acompanha.")
          : expl("Escopo aberto", "O projeto começou com poucos itens. Os novos são cadastrados com o tempo e puxados aos poucos. Não há 100% a atingir."),
        F ? expl("Meta e prazo", (DOC.meta ? esc(DOC.meta[0].toUpperCase() + DOC.meta.slice(1)) : "Sem meta gravada no <code>" + esc(DOC.arquivos.acordos) + "</code>") + ".<br>" + (DOC.prazo ? "Prazo: <b>" + esc(DOC.prazo.split("-").reverse().join("/")) + "</b>" : "Sem prazo: a pergunta é quando termina")) : null];
      // a ficha técnica: o que a sa-setup gravou no agentes.json
      const ficha = K ? painel("Projeto", esc(D.projeto || ""), [
        tile("Formato de spec", esc(K.formato_spec), "<code>" + esc(K.pasta_spec) + "/&lt;id&gt;-…</code>" + (K.validar_spec ? " · com validação" : ""), { texto: true }),
        tile("Branch base", K.branch_base ? esc(K.branch_base) : "—", "o planejamento vai direto nela" + (K.prefixo_branch ? " · branch da fatia <code>" + esc(K.prefixo_branch.fatia || "sem prefixo") + "</code> · do bug <code>" + esc(K.prefixo_branch.bug || "sem prefixo") + "</code> · da correção urgente <code>" + esc(K.prefixo_branch.urgente || "sem prefixo") + "</code>" : ""), { texto: true }),
        tile("Agentes", K.alvos.length ? K.alvos.map((a) => esc(alvo(a))).join(" · ") : "—", "os 2 agentes fixos" + (K.sabia ? " · gerados com o Sabiá " + esc(K.sabia) : ""), { texto: true }),
        tile("ELM", K.elm ? "ligado" : "desligado", K.elm ? (K.elm.pa ? "pa_" + esc(K.elm.pa) + " · " : "") + "DOORS Next e EWM" : "requisitos e tarefas só no repositório", { texto: true })])
        : nada("Sem o <code>" + esc(DOC.arquivos.agentes) + "</code>: a <code>sa-setup</code> grava as escolhas do projeto.");
      const comandos = P.comandos.length || P.ci ? "<table>" + (varios ? "<thead><tr><th></th>" + P.modulos.map((m) => "<th>" + esc(m) + "</th>").join("") + "</tr></thead>" : "") + "<tbody>"
        + P.comandos.map((l) => '<tr><td class="tit">' + md(l.acao) + "</td>" + (varios ? P.modulos.map((_, k) => "<td>" + cod(l.valores[k]) + "</td>").join("") : "<td>" + cod(l.valores.find(Boolean)) + "</td>") + "</tr>").join("")
        + (P.ci ? '<tr><td class="tit">CI</td><td' + (varios ? ' colspan="' + P.modulos.length + '"' : "") + ">" + md(P.ci) + "</td></tr>" : "") + "</tbody></table>"
        : nada("O <code>" + esc(DOC.arquivos.sabia) + "</code> não tem a tabela <code>## Comandos</code> preenchida: a <code>sa-setup</code> detecta e grava os comandos.");
      // a especificação e a sustentação, como o sabia.md as descreve (cada parte só com a tabela dela)
      const espec = S.especificacao.length || S.categorias.length ? bloco("Especificação e sustentação", "", "<code>.sabia/sabia.md</code>", lista([...S.especificacao.map((l) => [esc(l.item), esc(l.valor)]),
        S.categorias.length ? ["Categorias de sustentação", S.categorias.map((c) => '<span title="' + esc(c.nome || "") + '">' + esc(c.codigo) + "</span>").join(" · ")] : null])) : "";
      // as personalizações do fluxo só aparecem quando o projeto tem alguma: abaixo, na largura toda
      const mudancas = P.mudancas.length ? bloco("Personalizações do fluxo", P.mudancas.length, ".sabia/fluxo e .sabia/template", "<table><tbody>" + P.mudancas.map((m) => '<tr><td class="tit">' + esc(m.nome) + (m.forma || m.resumo ? "<small>" + [m.forma && esc(m.forma), m.resumo && md(m.resumo)].filter(Boolean).join(": ") + "</small>" : "") + "</td></tr>").join("") + "</tbody></table>") : "";
      return cab(K ? "Spec no <b>" + esc(K.formato_spec) + "</b>" + (K.branch_base ? " · branch base <b>" + esc(K.branch_base) + "</b>" : "") + " · ELM " + (K.elm ? "ligado" : "desligado") : "sem a configuração da <code>sa-setup</code>",
        "<code>.sabia/sabia.md</code> · <code>.sabia/config/*.json</code>", "<code>sa-setup</code>")
        + g(...tipo.map((x) => [F ? 4 : 6, x]), [12, ficha], [espec ? 7 : 12, bloco("Comandos", P.comandos.length + (P.ci ? 1 : 0), "o que os agentes rodam", comandos)], [5, espec], [12, mudancas]);
    },
  };
  // as abas, na ordem: [id, nome na aba, título da tela, a chave do dado]; depois do traço, as de consulta
  const ABAS = [["quadro", "Quadro", "Quadro Kanban"], ["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["roadmap", "Roadmap"], null,
    ["metricas", "Métricas"], ["regras", "Lições aprendidas"], ["backlog", "Backlog", "Backlog", "indice"], ["projeto", "Projeto"]].filter((a) => !a || a[0] === "quadro" || DOC[a[3] || a[0]]);
  const NOMES = ABAS.filter(Boolean), titulo = (id) => { const a = NOMES.find(([x]) => x === id); return a[2] || a[1]; }, corte = ABAS.indexOf(null);
  const abas = $("#abas"), telas = $("#telas"), onde = $("#onde");
  // a review e a retrospectiva são páginas próprias do painel: abrem pelo ⋯ da sprint, no quadro
  abas.innerHTML = ABAS.map((a, k) => (a ? '<a href="#' + a[0] + '"' + (k > corte ? ' class="n2"' : "") + ">" + esc(a[1]) + "</a>" : k > 1 && k < ABAS.length - 1 ? "<i></i>" : "")).join("");
  abas.hidden = false;
  let atual = null;
  function ir() {
    // #documentos é o endereço antigo da aba Backlog
    const pedida = location.hash.slice(1) === "documentos" ? "backlog" : location.hash.slice(1), id = NOMES.some(([x]) => x === pedida) ? pedida : "quadro", rolagem = id === atual ? telas.scrollTop : 0;
    atual = id;
    raiz.dataset.tela = id;
    for (const a of abas.querySelectorAll("a")) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    onde.firstChild.textContent = titulo(id);
    tituloAtual = titulo(id);
    telas.innerHTML = id === "quadro" ? "" : '<section class="tela" data-t="' + id + '" aria-label="' + esc(titulo(id)) + '">' + TELA[id]() + "</section>";
    telas.scrollTop = rolagem;
    if (id === "roadmap" && window.sabiaGantt) window.sabiaGantt.ligar(telas);
  }
  // o filtro de uma tela: esconde as linhas (`data-filtra`) sem o texto e diz quantas ficaram
  // os botões de filtro (tela Backlog) somam à busca: a situação (aberto, fechado, urgente) e o tipo; dois de tipo valem um ou outro
  function filtrar(campo) {
    // `tag:<tag>` na busca filtra pela tag (várias somam: o item com qualquer delas); o resto é o texto
    const partes = campo.value.trim().toLowerCase().split(/\s+/).filter(Boolean), comTag = partes.filter((p) => p.startsWith("tag:")).map((p) => p.slice(4)).filter(Boolean);
    const q = partes.filter((p) => !p.startsWith("tag:")).join(" "), ls = [...telas.querySelectorAll(campo.dataset.filtra)], conta = telas.querySelector("[data-conta]");
    const on = [...telas.querySelectorAll('.filtro-d[aria-pressed="true"]')].map((b) => b.dataset.f), tipos = on.filter((f) => f.startsWith("tipo:")).map((f) => f.slice(5));
    const passa = (l) => (!on.includes("aberto") || l.dataset.aberto === "true") && (!on.includes("fechado") || l.dataset.aberto === "false") && (!on.includes("urgente") || l.dataset.urgente === "true") && (!tipos.length || tipos.includes(l.dataset.tipo))
      && (!comTag.length || (l.dataset.tags || "").split(" ").some((x) => comTag.includes(x)));
    let vis = 0;
    for (const l of ls) { l.hidden = (Boolean(q) && !l.textContent.toLowerCase().includes(q)) || !passa(l); if (!l.hidden) vis++; }
    if (conta) conta.textContent = q || comTag.length || on.length ? " · " + vis + " de " + ls.length + " no filtro" : "";
  }
  telas.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.filtra) filtrar(e.target); });
  // a sprint das entregas, na tela Métricas: o seletor dela e o atalho da tela Entregas
  telas.addEventListener("change", (e) => { if (e.target.id === "sprint-metricas") { sprintM = e.target.value; ir(); } });
  telas.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-sprint]"), b = e.target.closest && e.target.closest(".arvore button[data-doc]");
    if (a) sprintM = a.dataset.sprint;
    // a árvore das atas (tela Backlog) troca a ata desenhada ao lado
    if (b) { docAberto = b.dataset.doc; ir(); }
    // as subabas do Backlog: itens, atas e glossário
    const vr = e.target.closest && e.target.closest("[data-vista-r]");
    if (vr) { vistaR = vr.dataset.vistaR; try { localStorage.setItem("sabia-roadmap", vistaR); } catch {} ir(); return; }
    const sb = e.target.closest && e.target.closest(".sub-abas button[data-sub]");
    if (sb) { subBacklog = sb.dataset.sub; ir(); return; }
    const f = e.target.closest && e.target.closest(".filtro-d"), campo = telas.querySelector(".busca[data-filtra]");
    // o chip da tag na tabela do backlog filtra por ela
    const tb = e.target.closest && e.target.closest(".tag-b");
    if (tb && campo) { campo.value = "tag:" + tb.textContent; filtrar(campo); return; }
    if (f) { f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") !== "true")); if (campo) filtrar(campo); }
    // o "De onde vem" fecha ao clicar fora dele
    for (const d of telas.querySelectorAll(".fonte-btn[open]")) if (!d.contains(e.target)) d.open = false;
  });
  addEventListener("hashchange", ir);
  ir();
}

/** As telas que o projeto tem, na ordem das abas (`[id, nome]`): as mesmas que o cliente monta, para as páginas da
 *  review e da retrospectiva mostrarem as abas do painel. */
export const telasDe = (doc) => [["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["roadmap", "Roadmap"], ["metricas", "Métricas"], ["regras", "Lições aprendidas"], ["backlog", "Backlog", "indice"], ["projeto", "Projeto"]]
  .filter(([id, , chave]) => doc?.[chave || id]).map(([id, nome]) => [id, nome]);
