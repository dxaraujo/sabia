// As telas de documentação da página do quadro (`sabia painel`) (Entregas, Roadmap, Equipe, Backlog, Lições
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
.abas i{flex:none;width:1px;height:16px;margin:0 8px;background:var(--suave-h)}
.abas a:hover{background:var(--suave)}
.abas a[aria-current="page"]{color:var(--title);font-weight:600;box-shadow:inset 0 -3px 0 var(--aba-ativa)}
:root:not([data-tela="quadro"]) :is(#ciclo,.barra,#quadro,#lista){display:none!important}
:root[data-tela="quadro"] #telas{display:none}
#telas{padding-top:16px}
/* a tela: a largura toda, com as calhas de 20px do quadro (o padding do #telas), iguais em todas as abas */
.tela{margin:0}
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
/* a meta da sprint: cheia, atingida; vazada, não atingida */
.tela .meta-b{display:inline-block;flex:none;box-sizing:border-box;width:10px;height:10px;margin-left:8px;border-radius:50%;background:var(--bom);border:2px solid var(--bom)}
.tela .meta-b.nao{background:transparent;border-color:var(--critico)}
.tela .leg .metas{display:inline-flex;align-items:center;gap:6px;margin-left:18px}
.tela .leg .metas .meta-b{border-radius:50%;width:10px;height:10px;margin:0}
.tela .leg .metas .meta-b.nao{margin-left:8px}
.tela .decide{flex:none;font:600 11px/16px var(--body);color:color-mix(in srgb,var(--orange) 42%,var(--title))}
/* backlog: os filtros, o tipo na linha, o urgente e o tempo na fila */
.tela .filtros{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-bottom:12px}
.tela .filtro-d{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:0;border-radius:999px;background:var(--card);box-shadow:var(--sombra);font:500 12px/1 var(--body);color:var(--title)}
.tela .filtro-d:hover{background:var(--suave)}
.tela .tag-b{cursor:pointer}
.tela .filtro-d[aria-pressed="true"]{background:var(--title);color:var(--card)}
.tela .filtro-d .ponto{width:8px;height:8px}
.tela .passo{white-space:nowrap}
.tela .passo small{display:inline;color:var(--muted)}
.tela .reqs-t td small{color:var(--muted)}
.tela .seta{margin:0 8px;color:var(--muted)}
.tela .so-busca{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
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
.tela .pilha{display:flex;gap:2px;height:14px}
.tela :has(>.expl){align-self:stretch}
.tela .expl{box-sizing:border-box;height:100%;padding:14px 16px;background:var(--card);box-shadow:var(--sombra)}
.tela .expl header{padding:0;margin-bottom:6px}
.tela .expl p{font-size:14px;line-height:21px}
.tela .burnup{position:relative;margin-top:6px}
.tela .burnup svg{display:block;width:100%;height:auto;overflow:visible}
@media (max-width:720px){.tela .burnup{overflow-x:auto}.tela .burnup>svg{min-width:640px}}
.tela .burnup text{font:400 12px var(--body);fill:var(--muted)}
.tela .burnup text.f{font-weight:600;fill:var(--title)}
.tela .burnup .fala{paint-order:stroke;stroke:var(--card);stroke-width:5px}
.tela .burnup .grade{stroke:var(--suave)}
.tela .burnup .cem{stroke:var(--title)}
.tela .burnup .plan{fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:2 5;stroke-linecap:round}
.tela .burnup .feito{fill:none;stroke:var(--brand);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.tela .burnup .bola{fill:var(--brand);stroke:var(--card);stroke-width:2}
.tela .burnup .cone{fill:color-mix(in srgb,var(--brand) 18%,transparent)}
.tela .burnup .p85{stroke:var(--brand);stroke-width:2;stroke-dasharray:6 5}
.tela .burnup .hoje{stroke:var(--muted)}
.tela .burnup .prazo{stroke:var(--critico);stroke-width:2}
.tela .burnup .mais{fill:var(--orange)}
.tela .burnup .caiu{fill:var(--critico)}
.tela .burnup .alvo{fill:transparent}
.tela .burnup .mira{stroke:var(--muted);opacity:0}
.tela .burnup-d{position:absolute;top:60px;z-index:4;pointer-events:none;min-width:170px;padding:8px 10px;border-radius:8px;background:var(--card);box-shadow:var(--overlay);font-size:12px;line-height:18px;color:var(--title)}
.tela .burnup-d b{display:block}
.tela .burnup-l{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;font-size:12px;line-height:18px;color:var(--ink)}
.tela .burnup-l span{display:inline-flex;align-items:center;gap:6px}
.tela .burnup-l svg{flex:none}
.tela .requisitos-b{display:flex;gap:2px;height:16px;margin:4px 0 12px;border-radius:5px;overflow:hidden}
.tela .requisitos-l{display:flex;flex-wrap:wrap;gap:6px 28px;margin:0;font-size:13px;line-height:20px}
.tela .requisitos-l span{display:inline-flex;align-items:baseline;gap:7px}
.tela .requisitos-l i{flex:none;width:10px;height:10px;border-radius:3px}
.tela .requisitos-l small{font-size:12px;color:var(--muted)}
.tela :is(.requisitos-b,.requisitos-l) i.r1{background:var(--brand)}
.tela :is(.requisitos-b,.requisitos-l) i.r2{background:color-mix(in srgb,var(--brand) 42%,var(--card))}
.tela :is(.requisitos-b,.requisitos-l) i.r3{background:color-mix(in srgb,var(--muted) 26%,var(--card))}
/* as entregas, período a período: o nome, as datas, a meta, a barra do que foi feito e a conta */
.tela .barra-i h2{font-size:15px;line-height:20px}
.tela .barra-i .leg{margin-left:auto;font-size:12px;color:var(--muted)}
.tela .barra-i .leg .q{margin-left:14px}
.tela .ent>summary{display:grid;grid-template-columns:16px 84px 104px minmax(0,1fr) minmax(120px,260px) 64px;gap:12px;align-items:center}
.tela .ent.sem-meta>summary{grid-template-columns:16px 130px minmax(0,1fr) minmax(120px,260px) 64px}
.tela .ent>summary h2{white-space:nowrap}
.tela .ent .mt{display:flex;align-items:center;gap:8px;min-width:0}
.tela .ent .mt>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tela .ent .q{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.tela .ent .q b{color:var(--title)}
.tela .ent .nums{display:flex;flex-wrap:wrap;gap:4px 26px;margin:0;padding:12px 16px 0;font-size:13px;line-height:20px;color:var(--muted)}
.tela .ent .nums b{font-weight:600;color:var(--title)}
.tela .ent .nums b.nok{color:color-mix(in srgb,var(--critico) 78%,var(--title))}
.tela .ent .notas li{position:relative;padding-right:76px}
.tela .ent .notas em{position:absolute;right:0;top:0;font-style:normal;font-size:12px;color:var(--muted)}
.tela .antigas>summary{padding:8px 14px 14px;font:600 13px/20px var(--body);color:var(--brand);cursor:pointer;list-style:none}
.tela .antigas>summary::-webkit-details-marker{display:none}
.tela .antigas[open]>summary{margin-bottom:6px}
.tela .espera>summary{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;cursor:pointer;list-style:none;font-size:13px;color:var(--muted)}
.tela .espera>summary::-webkit-details-marker{display:none}
.tela .espera>summary h2{font-size:14px;line-height:20px}
.tela .espera>summary b{color:var(--title)}
.tela .espera>summary .i{width:16px;height:16px;transform:rotate(-90deg)}
.tela .espera[open]>summary .i{transform:none}
.tela .espera[open]>summary{margin-bottom:10px}
.tela .espera .gf-f{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.tela .espera .gf-f:empty{display:none}
.tela .burnup .frase{margin-bottom:10px}
.tela .cfd path{stroke:var(--card);stroke-width:1.5;stroke-linejoin:round}
.tela .cfd-l{display:flex;flex-wrap:wrap;gap:4px 6px;margin:8px 0 0}
.tela .cfd-l button{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:2px 8px;border:0;border-radius:var(--r-sm);background:none;font:400 12px/18px var(--body);color:var(--ink)}
.tela .cfd-l button:hover{background:var(--suave)}
.tela .cfd-l i,.tela .burnup-d i{display:inline-block;width:12px;height:12px;border-radius:3px;flex:none}
.tela .burnup-d i{width:9px;height:9px;margin-right:6px}
.tela .cfd-l button[aria-pressed="false"]{color:var(--muted);text-decoration:line-through}
.tela .cfd-l button[aria-pressed="false"] i{background:none!important;box-shadow:inset 0 0 0 1.5px var(--muted)}
.tela{--cfd0:#138A72;--cfd1:#C9403C;--cfd2:#2F78D0;--cfd3:#C98A00;--cfd4:#7A5BC0;--cfd5:#D4629A}
:root[data-modo="escuro"] .tela{--cfd0:#17A088;--cfd1:#EB6263;--cfd2:#3F8FE8;--cfd3:#C98A00;--cfd4:#9887EF;--cfd5:#E0609A}
.tela .grafico{margin:0 0 14px;padding:14px 16px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.tela .grafico>header{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:0;margin-bottom:10px}
.tela .grafico>header h2{font-size:14px;line-height:20px}
.tela .grafico>header>span{font-size:13px;color:var(--muted)}
.tela .frase{margin:10px 0 0;padding:10px 12px;border-radius:8px;background:var(--mesa);font-size:14px;line-height:20px;color:var(--title)}
.tela .pilha i{display:block;min-width:4px;border-radius:3px}
.tela :is(.pilha,.leg) .p{background:var(--blue)}
.tela :is(.pilha,.leg) .d{background:color-mix(in srgb,var(--blue) 42%,var(--card))}
.tela :is(.pilha,.leg) .a{background:color-mix(in srgb,var(--muted) 45%,var(--card))}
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
.tela .grafico>header .dir{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-left:auto}
.tela .grafico>header .seg{flex:none}
.tela .grafico>.gantt{margin-top:10px}
/* o quadro das releases: uma coluna por release (a sub-release no lugar da que a contém) */
.tela .q-rel{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(230px,1fr);gap:10px;align-items:start;margin-top:10px;padding-bottom:4px;overflow-x:auto}
.tela .q-c{padding:10px;border-radius:8px;background:var(--raia)}
.tela .q-c header{padding:0 2px 8px}
.tela .q-c h3{display:flex;align-items:center;gap:6px;font:600 15px/20px var(--display);color:var(--title)}
.tela .q-c header p{font-size:12px;line-height:17px;color:var(--muted)}
.tela .q-c header .o{min-height:34px;color:var(--ink)}
.tela .q-c .med{width:100%;margin:6px 0 4px}
.tela .q-c ul{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.tela .q-c li{padding:8px 10px;border-radius:6px;background:var(--card);box-shadow:var(--sombra);font-size:13px;line-height:18px;color:var(--title)}
.tela .q-c li small{display:block;font:400 11.5px/16px var(--mono);color:var(--muted)}
.tela .q-c li em{display:block;font-style:normal;font-size:12px;line-height:17px;color:var(--muted)}
.tela .q-c details{margin-top:8px}
.tela .q-c summary{padding:4px 2px;font-size:12.5px;color:var(--title);cursor:pointer}
.tela .q-c details ul{margin-top:6px}
.tela .velhas{list-style:none;margin:0 0 12px;padding:0;font-size:13px}
.tela .velhas li{display:flex;align-items:center;gap:6px}
/* migração: o caminho dos arquivos, a barra das regras e a grade grupo × etapa */
.tela .caminho{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 22px;margin:0;padding:0;list-style:none}
.tela .caminho li{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;padding:11px 13px;border-radius:8px;background:var(--card);box-shadow:var(--sombra)}
.tela .caminho li:not(:last-child)::after{content:"";position:absolute;top:50%;right:-15px;width:7px;height:7px;margin-top:-4px;border:solid var(--muted);border-width:2px 2px 0 0;transform:rotate(45deg)}
.tela .caminho b{font:600 13px/18px var(--body);color:var(--title)}
.tela .caminho .q{font:600 20px/26px var(--display);color:var(--title);font-variant-numeric:tabular-nums}
.tela .caminho .q small{font:500 12px/16px var(--body);color:var(--muted)}
.tela .caminho code{font-size:11px;overflow-wrap:anywhere;color:var(--muted);background:none;padding:0}
.tela .caminho .estado{margin-top:auto;padding-top:4px}
.tela .acertar{display:grid;gap:8px;margin:0;padding:0;list-style:none;font-size:13px;line-height:19px;color:var(--title)}
.tela .acertar li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 8px;align-items:baseline}
.tela .acertar small{grid-column:2;font-size:12.5px;color:var(--muted)}
.tela .barra-r{display:flex;gap:2px;height:22px;margin:2px 0 10px}
.tela .barra-r i{display:block;min-width:4px;border-radius:3px}
.tela .leg-r{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;font-size:12.5px;line-height:18px;color:var(--title)}
.tela .leg-r span{display:inline-flex;align-items:center;gap:6px}
.tela .leg-r i{width:11px;height:11px;border-radius:3px}
.tela :is(.barra-r,.leg-r,.est){--e:var(--suave-h)}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="provada"]{background:var(--bom)}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="exceção"]{background:color-mix(in srgb,var(--bom) 45%,var(--card))}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="sem prova"]{background:var(--atencao)}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="reprovada"]{background:var(--critico)}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="planejada"]{background:var(--blue)}
.tela :is(.barra-r i,.leg-r i,.est i)[data-e="não vai"]{background:var(--suave-h)}
.tela :is(.barra-r i,.leg-r i,.est i):is([data-e="sem destino"],[data-e="a confirmar"]){background:repeating-linear-gradient(135deg,var(--critico) 0 3px,var(--card) 3px 6px)}
.tela .est{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.tela .est i{width:9px;height:9px;border-radius:3px}
.tela .grade-m td.casa{min-width:110px;vertical-align:middle}
.tela .grade-m td.casa small{color:var(--muted);font-variant-numeric:tabular-nums}
.tela .grade-m td.casa .med{margin:2px 0 3px}
.tela .grade-m .med.ok i{background:var(--bom)}
.tela .regras-m td{vertical-align:top}
.tela .regras-m td.tit{min-width:220px;font-weight:400}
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
@media (max-width:820px){.abas{padding-inline:12px}.tela .leitor{grid-template-columns:1fr}.tela .tempo-l{grid-template-columns:96px 1fr}}
@media (max-width:900px){.tela .barra-i .leg{margin-left:0}.tela :is(.ent,.ent.sem-meta)>summary{grid-template-columns:16px auto minmax(0,1fr) auto}.tela .ent .q{grid-column:4;grid-row:1}.tela .ent .mt{grid-column:2/-1;grid-row:2}.tela .ent .mt>span:last-child{white-space:normal}.tela .ent .mt:empty{display:none}.tela .ent .vb{grid-column:2/-1;grid-row:3}}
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
  const situacao = (c) => (Q.situacoes || {})[c.status] || (Q.colunas.find((x) => x.id === c.coluna) || {}).nome || (c.status || "").replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase());
  // a chave da sprint sem o ano, quando todas são do mesmo
  const umAno = new Set((M ? M.sprints : []).map((s) => s.chave.slice(0, 4))).size <= 1, curta = (c) => (umAno ? c.replace(/^\d{4}\//, "") : c);
  // a ata aberta, a subaba e o filtro dos requisitos da tela Backlog e a vista do Roadmap
  let docAberto = null, subBacklog = "itens", filtroReq = null, vistaR = (() => { try { return localStorage.getItem("sabia-roadmap") === "quadro" ? "quadro" : "gantt"; } catch { return "gantt"; } })();

  // a grade de 12 colunas da tela: cada célula diz quantas ocupa; abaixo de 1100px, todas empilham
  const g = (...cels) => '<div class="g">' + cels.filter((c) => c && c[1]).map(([span, html]) => '<div class="c' + span + '">' + html + "</div>").join("") + "</div>";
  const lista = (pares) => '<dl class="lista-def">' + pares.filter((p) => p && p[1] != null && p[1] !== "").map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>").join("") + "</dl>";
  const dd = (x) => (x ? dia(x) : "—"), naFila = (c) => (c.entrou_em && !["concluida", "cancelada"].includes(c.status) ? dias(c.entrou_em, DOC.hoje) : null);
  // o farol do prazo nos cartões do Roadmap
  const PRAZO = { verde: ["ok", "no prazo"], amarelo: ["atencao", "no limite do prazo"], vermelho: ["critico", "depois do prazo"] };
  const peq = (q, a, b) => q + " <small>" + (q === 1 ? a : b) + "</small>", numeros = (tiles) => '<section class="painel"><div class="tiles">' + tiles.filter(Boolean).join("") + "</div></section>";
  // a release do escopo aberto com o Fim declarado. O que cabe vem primeiro: só depende do ritmo que a equipe já teve; o
  // "termina até" conta com os itens de hoje, e no escopo aberto eles mudam
  const releaseComPrazo = (r) => numeros([
    tile("Cabem na " + esc(r.release) + " até " + dia(r.fim), peq(r.cabem, "item ou mais", "itens ou mais"), "com 85% de chance · " + pl(r.periodos, r.unidade, r.unidade + "s")),
    tile("Na " + esc(r.release) + " hoje", peq(r.falta, "item a fazer", "itens a fazer"), r.feitos + " de " + r.total + " feitos"),
    tile("Termina até", dataBr(r.p85), "com 85% de chance, se nada mais entrar", { estado: [PRAZO[r.farol][0], PRAZO[r.farol][1] + " (" + dia(r.fim) + ")"] })]);
  // o projeto de escopo fechado: quanto está feito, quando termina, o ritmo contra o que o prazo pede e o burn-up até 100%
  function projetoFechado(B) {
    if (!B.total) return nada("O backlog ainda não tem fatia nem bug: o burn-up aparece quando o projeto for dividido em itens.");
    const U = B.unidade, cresceu = Math.round(100 * B.crescimento), V = B.previsao, Z = B.prazo, venceu = Z && Z < DOC.hoje;
    const tiles = [tile("Feito", B.falta ? Math.min(99, Math.round(100 * B.feitos / B.total)) + "%" : "100%", B.feitos + " de " + pl(B.total, "item", "itens") + (B.falta ? " · " + (B.falta === 1 ? "falta 1" : "faltam " + B.falta) : ""))];
    if (!B.falta) tiles.push(tile("Terminou em", B.concluido_em ? dataBr(B.concluido_em) : "—", Z ? "prazo: " + dataBr(Z) : "", Z && B.concluido_em ? { estado: B.concluido_em <= Z ? PRAZO.verde : PRAZO.vermelho } : null));
    else {
      tiles.push(V ? tile("Termina até", dataBr(V.p85), "com 85% de chance, " + (cresceu ? "já com o escopo crescendo como até aqui" : "se nada mais entrar"), Z ? { estado: [PRAZO[B.farol][0], PRAZO[B.farol][1] + " (" + dia(Z) + ")"] } : null) : tile("Termina até", "—", "ainda há poucas " + U + "s fechadas para prever"));
      const pede = V && B.precisa != null && !venceu;
      tiles.push(tile("Ritmo", B.media == null ? "—" : n(B.media) + " <small>" + (B.media === 1 ? "item" : "itens") + " por " + U + "</small>",
        B.media == null ? "sem " + U + " fechada ainda" : !pede ? "média desde o início" : B.farol === "vermelho" ? "mantido o ritmo, termina depois do prazo" : B.farol === "verde" ? "mantido o ritmo, termina antes do prazo" : "mantido o ritmo, termina perto do prazo, sem folga",
        pede ? { estado: [PRAZO[B.farol][0], "o prazo pede " + n(B.precisa)] } : null));
    }
    const frase = B.falta && venceu ? '<p class="frase"><b>O prazo venceu em ' + dataBr(Z) + " e " + (B.falta === 1 ? "falta 1 item" : "faltam " + B.falta + " itens") + ".</b></p>" : "";
    const sem = B.sem_fatias.length ? '<p class="frase">' + ponto("atencao") + " " + (B.sem_fatias.length === 1 ? "O épico " : "Os épicos ") + B.sem_fatias.map((x) => elo(x)).join(", ") + (B.sem_fatias.length === 1 ? " ainda não tem fatias e não entra" : " ainda não têm fatias e não entram") + " na conta.</p>" : "";
    const C = B.corte, corte = !C ? "" : '<p class="frase">' + ponto("atencao") + " " + (C.basta ? "Para caber no prazo, " + (C.itens.length === 1 ? "sairia do escopo o último item do backlog que pode sair: " : "sairiam do escopo os " + C.itens.length + " últimos itens do backlog que podem sair: ") + C.itens.map((x) => elo(x.id)).join(", ") + "."
      : "Tirar itens do escopo não basta para caber no prazo.") + "</p>";
    return numeros(tiles) + '<section class="grafico"><header><h2>Burn-up do projeto</h2><span>quanto está pronto e quando chega a 100%</span></header>' + burnup(B) + frase + corte + sem + "</section>" + mudancasDoEscopo(B.escopo, cresceu);
  }
  // o que entrou e saiu depois do plano: quem fez e por quê
  function mudancasDoEscopo(E, cresceu) {
    const L = E.mudancas, ent = L.filter((x) => x.entrou).length, sai = L.length - ent, vazio = '<span class="geral">—</span>';
    if (!L.length) return "";
    const nota = [ent && pl(ent, "entrou", "entraram"), sai && pl(sai, "saiu", "saíram"), cresceu && "o escopo cresceu " + cresceu + "%"].filter(Boolean).join(" · ");
    const porque = (x) => (x.motivo ? md(x.motivo) : x.origem ? "nasceu de " + md(x.origem) : x.entrou && x.tipo === "bug" ? "correção de um defeito" : x.pai ? "faz parte do " + elo(x.pai) : vazio);
    return bloco("O que mudou no escopo desde " + dataBr(E.desde), "", nota, '<table><thead><tr><th>Dia</th><th>Mudança</th><th>Item</th><th>Título</th><th>Quem</th><th>Por quê</th></tr></thead><tbody>' + L.map((x) => '<tr><td class="nw">' + dataBr(x.em) + '</td><td class="nw">' + (x.entrou ? "entrou" : "saiu") + '</td><td class="id">' + elo(x.id) + '</td><td class="tit">' + (x.titulo ? esc(x.titulo) : "—") + '</td><td class="nw">' + (x.quem ? esc(x.quem) : vazio) + "</td><td>" + porque(x) + "</td></tr>").join("") + "</tbody></table>", false);
  }
  // a migração: as regras do legado já provadas no sistema novo. Não entra na previsão: a conferência costuma fechar em lote
  function conferencia(C) {
    // na atualização de versão, o que se prova são cenários
    const cen = C.conta === "cenário", itens = cen ? ["cenário", "cenários"] : ["regra", "regras"], nome = cen ? "Conferência com a versão anterior" : "Conferência com o legado";
    const k = Math.max(0, C.pontos.length - 1), falta = C.total - C.provadas - C.excecoes;
    const serie = { unidade: C.unidade, periodos: C.periodos, atual: k, pontos: C.pontos.map((p) => ({ ...p, entraram: 0 })) };
    const rel = C.releases.length ? '<p class="burnup-l">' + C.releases.map((r) => "<span><b>" + esc(r.release) + "</b> " + r.provadas + " de " + pl(r.total, ...itens) + "</span>").join("") + "</p>" : "";
    const frase = [falta ? (falta === 1 ? "Falta provar <b>1 " + itens[0] + "</b>" : "Faltam provar <b>" + falta + " " + itens[1] + "</b>") + (cen ? " antes de concluir a atualização." : " antes de desligar o legado.") : C.semDestino ? "" : cen ? "Tudo conferido na versão nova." : "Tudo conferido: o legado pode ser desligado.", C.excecoes ? pl(C.excecoes, "exceção aceita", "exceções aceitas") + "." : "", C.semDestino ? (cen ? pl(C.semDestino, "cenário ainda sem item", "cenários ainda sem item") : pl(C.semDestino, "regra ainda sem destino", "regras ainda sem destino")) + "." : ""].filter(Boolean).join(" ");
    return '<section class="grafico"><header><h2>' + nome + "</h2><span>" + (cen ? "cenários provados na versão nova, por " : "regras provadas no sistema novo, por ") + C.unidade + "</span></header>" + (C.pontos.length ? burnup(serie, { nome, qual: "conferencia", feito: "conferido" }) : "") + rel + (frase ? '<p class="frase">' + frase + "</p>" : "") + "</section>";
  }
  // o planejado: a linha de base do cronograma ou, sem ela, a reta do início ao prazo; sem os dois, não existe
  const planejado = (B, d) => {
    const L = B.plano, k = L ? L.findIndex(([x]) => x >= d) : 0;
    if (!L) return null;
    if (k <= 0) return k < 0 ? L[L.length - 1][1] : L[0][1];
    const [a, u] = L[k - 1], [b, v] = L[k];
    return u + (v - u) * dias(a, d) / dias(a, b);
  };
  // os gráficos saem na largura da tela e com a mesma altura: o texto não cresce na tela larga. A troca de largura redesenha
  const larguraG = () => Math.max(640, (telas.clientWidth || 1252) - 72), ALTURA_G = 250, refazer = {};
  function burnup(B, { nome = "Burn-up do projeto", qual = "burnup", feito = "feito", larg = 0 } = {}) {
    refazer[qual] = (w) => burnup(B, { nome, qual, feito, larg: w });
    const W = larg || larguraG(), H = ALTURA_G, E = 48, D = 24, TP = 34, BX = 44, per = B.periodos, ini = per[0].inicio, fim = per.at(-1).fim, hoje = DOC.hoje, r1 = (x) => Math.round(x * 10) / 10;
    const X = (d) => r1(E + (W - E - D) * Math.max(0, Math.min(1, dias(ini, d) / Math.max(1, dias(ini, fim))))), Y = (v) => r1(TP + (H - TP - BX) * (1 - v / 100));
    const A = B.pontos.at(-1), xh = X(hoje), pts = B.pontos.map((p) => [X(p.em), Y(p.pct)]), V = B.previsao, xz = B.prazo ? X(B.prazo) : null, passo = Math.ceil(per.length / Math.max(6, Math.floor(W / 54))), txt = Math.floor(A.pct) + "% " + feito;
    let s = [0, 25, 50, 75, 100].map((q) => '<line class="' + (q === 100 ? "cem" : "grade") + '" x1="' + E + '" x2="' + (W - D) + '" y1="' + Y(q) + '" y2="' + Y(q) + '"/><text x="' + (E - 8) + '" y="' + (Y(q) + 4) + '" text-anchor="end">' + q + "%</text>").join("");
    s += per.map((p, k) => (k % passo ? "" : '<text' + (k === B.atual ? ' class="f"' : "") + ' x="' + r1((X(p.inicio) + X(p.fim)) / 2) + '" y="' + (H - 22) + '" text-anchor="middle">' + esc(p.nome) + (B.unidade === "sprint" && k && p.inicio.slice(0, 4) !== per[k - passo].inicio.slice(0, 4) ? "/" + p.inicio.slice(2, 4) : "") + "</text>")).join("");
    s += '<text x="' + (W - D) + '" y="' + (H - 4) + '" text-anchor="end">' + (B.unidade === "semana" ? "semana de (segunda-feira)" : "sprint") + "</text>";
    if (V) s += '<polygon class="cone" points="' + xh + "," + Y(A.pct) + " " + X(V.p50) + "," + Y(100) + " " + X(V.p95 || V.p85) + "," + Y(100) + '"/><line class="p85" x1="' + xh + '" y1="' + Y(A.pct) + '" x2="' + X(V.p85) + '" y2="' + Y(100) + '"/>';
    if (B.plano) s += '<polyline class="plan" points="' + B.plano.map(([d, v]) => X(d) + "," + Y(v)).join(" ") + '"/>';
    // o rótulo do prazo vai para o lado de fora quando fica perto do "hoje" ou da borda
    const lado = xz == null ? "" : xz > W - D - 40 ? "end" : Math.abs(xz - xh) < 70 ? (xz < xh ? "end" : "start") : "middle";
    s += '<line class="hoje" x1="' + xh + '" x2="' + xh + '" y1="' + TP + '" y2="' + Y(0) + '"/><text x="' + xh + '" y="' + (TP - 10) + '" text-anchor="' + (xz != null && Math.abs(xz - xh) < 70 ? (xz < xh ? "start" : "end") : "middle") + '">hoje</text>';
    if (xz != null) s += '<line class="prazo" x1="' + xz + '" x2="' + xz + '" y1="' + (TP - 4) + '" y2="' + Y(0) + '"/><text class="f" x="' + xz + '" y="' + (TP - 10) + '" text-anchor="' + lado + '">prazo ' + dia(B.prazo) + "</text>";
    s += '<polyline class="feito" points="' + E + "," + Y(0) + " " + pts.map((p) => p.join(",")).join(" ") + '"/>' + pts.map(([x, y]) => '<circle class="bola" cx="' + x + '" cy="' + y + '" r="' + (pts.length > 40 ? 3 : 5) + '"/>').join("");
    // os itens que entraram: uma marca por período; as duas últimas se juntam quando ficam coladas
    const ent = B.pontos.map((p, k) => (k ? Math.max(0, p.entraram) : 0)), u = pts.length - 1;
    if (u > 1 && ent[u] && ent[u - 1] && pts[u][0] - pts[u - 1][0] < 26) { ent[u] += ent[u - 1]; ent[u - 1] = 0; }
    s += ent.map((q, k) => (q ? '<path class="mais" d="M' + r1(pts[k][0] - 5) + " " + r1(pts[k][1] - 21) + 'h10l-5 8z"/><text x="' + pts[k][0] + '" y="' + r1(pts[k][1] - 25) + '" text-anchor="middle" class="fala">+' + q + "</text>" : "")).join("");
    // o período em que uma regra provada voltou a falhar
    s += B.pontos.map((p, k) => (p.caiu ? '<path class="caiu" d="M' + r1(pts[k][0] - 5) + " " + r1(pts[k][1] + 13) + 'h10l-5 8z"/><text x="' + pts[k][0] + '" y="' + r1(pts[k][1] + 35) + '" text-anchor="middle" class="fala">-' + p.caiu + "</text>" : "")).join("");
    s += '<text class="f fala" x="' + (xh > W - 120 ? xh - 12 : xh + 12) + '" y="' + Math.min(Y(0) - 8, Y(A.pct) + 42) + '"' + (xh > W - 120 ? ' text-anchor="end"' : "") + ">" + txt + "</text>";
    s += '<line class="mira" y1="' + TP + '" y2="' + Y(0) + '"/>' + per.map((p, k) => '<rect class="alvo" data-k="' + k + '" x="' + X(p.inicio) + '" y="' + TP + '" width="' + r1(Math.max(1, (k + 1 < per.length ? X(per[k + 1].inicio) : W - D) - X(p.inicio))) + '" height="' + (H - TP - BX) + '"/>').join("");
    const tra = (cor, larg, tr) => '<svg width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" stroke-linecap="round" style="stroke:var(' + cor + ");stroke-width:" + larg + (tr ? ";stroke-dasharray:" + tr : "") + '"/></svg>', forma = (x) => '<svg width="26" height="10" aria-hidden="true">' + x + "</svg>";
    const leg = [[tra("--brand", 3), feito], B.plano && [tra("--muted", 2, "2 5"), "planejado no início"], V && [tra("--brand", 2, "6 5"), "previsão, 85% de chance"], V && [forma('<rect width="26" height="10" rx="2" style="fill:color-mix(in srgb,var(--brand) 18%,transparent)"/>'), "faixa provável"],
      ent.some(Boolean) && [forma('<path d="M8 1h10l-5 8z" style="fill:var(--orange)"/>'), "itens que entraram depois do início"],
      B.pontos.some((p) => p.caiu) && [forma('<path d="M8 1h10l-5 8z" style="fill:var(--critico)"/>'), "o que deixou de estar provado"]].filter(Boolean);
    // uma série só já tem o nome no título
    if (leg.length === 1) leg.pop();
    return '<div class="burnup" data-burnup="' + qual + '"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + nome + ": " + txt + (V ? ", término previsto até " + dataBr(V.p85) + " com 85% de chance" : "") + '">' + s + "</svg></div>" + (leg.length ? '<p class="burnup-l">' + leg.map(([a, b]) => "<span>" + a + b + "</span>").join("") + "</p>" : "");
  }
  // onde o trabalho está parando: o que está pronto para começar, em andamento e impedido, dia a dia. A fila (nova e aceita) e a
  // concluída ficam fora: no escopo aberto a fila só cresce, e quanto falta não é pergunta deste gráfico. A janela e as faixas
  // escondidas ficam nesta máquina
  const CFD = M && M.cfd, JANELAS = [["30", "30 dias"], ["90", "3 meses"], ["0", "Tudo"]];
  let cfdJ = "90", cfdFora = [];
  try { const v = JSON.parse(localStorage.getItem("sabia-cfd") || "{}"); if (JANELAS.some(([k]) => k === v.j)) cfdJ = v.j; if (Array.isArray(v.fora)) cfdFora = v.fora; } catch {}
  const somaDia = (d, q) => new Date(Date.parse(d + "T00:00:00Z") + q * 864e5).toISOString().slice(0, 10);
  // os dias da janela, com a data; e as faixas à vista, de baixo para cima
  const cfdDias = () => { const q = Number(cfdJ), corte = q ? Math.max(0, CFD.dias.length - q) : 0; return CFD.dias.slice(corte).map((v, k) => ({ em: somaDia(CFD.inicio, corte + k), v })); };
  const PARANDO = CFD ? CFD.etapas.map((e, k) => ({ ...e, k })).filter((e) => ["impedida", "em-andamento", "elegivel"].includes(e.chave)) : [];
  if (PARANDO.every((e) => cfdFora.includes(e.chave))) cfdFora = [];
  const cfdFaixas = () => PARANDO.filter((e) => !cfdFora.includes(e.chave));
  // a leitura de hoje e há quantos dias seguidos há impedimento (não diz de qual item: o histórico só tem a contagem)
  function falaDoCurso() {
    const de = (c) => PARANDO.find((e) => e.chave === c).k, u = CFD.dias.at(-1), imp = u[de("impedida")];
    let d = 0;
    while (d < CFD.dias.length && CFD.dias.at(-1 - d)[de("impedida")]) d++;
    return "<b>Hoje: " + u[de("em-andamento")] + " em andamento, " + pl(imp, "impedido", "impedidos") + " e " + pl(u[de("elegivel")], "pronto", "prontos") + " para começar.</b>" + (d > 1 ? " Há " + d + " dias seguidos existe item impedido." : "");
  }
  function cfd() {
    const P = cfdDias(), F = cfdFaixas(), W = larguraG(), H = ALTURA_G, E = 48, D = 24, TP = 14, BX = 30, r1 = (x) => Math.round(x * 10) / 10, soma = (v) => F.reduce((s, f) => s + v[f.k], 0);
    const topo = Math.max(1, ...P.map((p) => soma(p.v))), passoY = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((x) => topo / x <= 5) || 2000, max = Math.ceil(topo / passoY) * passoY;
    const X = (k) => r1(E + (W - E - D) * k / (P.length - 1)), Y = (v) => r1(TP + (H - TP - BX) * (1 - v / max));
    let s = "";
    for (let v = 0; v <= max; v += passoY) s += '<line class="grade" x1="' + E + '" x2="' + (W - D) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (E - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + "</text>";
    let base = P.map(() => 0);
    for (const f of F) {
      const alto = P.map((p, k) => base[k] + p.v[f.k]);
      // o degrau de cada dia vira reta até o dia seguinte; a faixa vazia no período todo não se desenha
      if (P.some((p) => p.v[f.k])) s += '<path style="fill:var(--cfd' + f.k + ')" d="M' + alto.map((v, k) => X(k) + " " + Y(v)).join("L") + "L" + base.map((v, k) => X(k) + " " + Y(v)).reverse().join("L") + 'z"/>';
      base = alto;
    }
    const passoX = Math.max(1, Math.ceil(P.length / 9));
    for (let k = P.length - 1; k >= 0; k -= passoX) s += '<text x="' + X(k) + '" y="' + (H - 8) + '" text-anchor="' + (k === P.length - 1 ? "end" : X(k) < E + 24 ? "start" : "middle") + '"' + (k === P.length - 1 ? ' class="f"' : "") + ">" + (k === P.length - 1 ? "hoje" : dia(P[k].em)) + "</text>";
    const meia = (W - E - D) / (P.length - 1) / 2;
    s += '<line class="mira" y1="' + TP + '" y2="' + Y(0) + '"/>' + P.map((p, k) => { const a = Math.max(E, X(k) - meia), b = Math.min(W - D, X(k) + meia); return '<rect class="alvo" data-k="' + k + '" data-cx="' + X(k) + '" x="' + r1(a) + '" y="' + TP + '" width="' + r1(b - a) + '" height="' + (H - TP - BX) + '"/>'; }).join("");
    const u = P.at(-1), semanas = P.filter((p, k) => k === P.length - 1 || new Date(p.em + "T00:00:00Z").getUTCDay() === 1).reverse(), alto = [...F].reverse();
    return '<section class="grafico"><header><h2>Onde o trabalho está parando</h2><span>fatias e bugs prontos para começar, em andamento e impedidos, dia a dia</span><div class="dir"><div class="seg" role="group" aria-label="Período do gráfico">'
      + JANELAS.map(([k, nome]) => '<button type="button" data-cfd-j="' + k + '" aria-pressed="' + (k === cfdJ) + '">' + nome + "</button>").join("") + "</div></div></header>"
      + (P.length < 2 ? "" : '<div class="burnup cfd" data-cfd><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Trabalho em curso de ' + dataBr(P[0].em) + " a hoje. Hoje: " + PARANDO.map((e) => esc(e.nome) + " " + u.v[e.k]).join(", ") + '">' + s + "</svg></div>"
        + '<div class="cfd-l" role="group" aria-label="Etapas: o clique esconde ou mostra">' + PARANDO.map((e) => '<button type="button" data-cfd-e="' + e.chave + '" aria-pressed="' + !cfdFora.includes(e.chave) + '"><i style="background:var(--cfd' + e.k + ')"></i>' + esc(e.nome) + "</button>").reverse().join("") + "</div>")
      + '<p class="frase">' + falaDoCurso() + "</p>" + (CFD.aviso ? '<p class="frase">' + esc(CFD.aviso) + "</p>" : "")
      + (P.length < 2 ? "" : '<details class="cfd-t"><summary>Ver os números, por semana</summary><table><thead><tr><th>Dia</th>' + alto.map((f) => "<th>" + esc(f.nome) + "</th>").join("") + "</tr></thead><tbody>" + semanas.map((p) => "<tr><td>" + dataBr(p.em) + "</td>" + alto.map((f) => "<td>" + p.v[f.k] + "</td>").join("") + "</tr>").join("") + "</tbody></table></details>") + "</section>";
  }
  // os requisitos já escritos: implementados (o que subiu ao ELM conta aqui), aprovados sem implementar e sem aprovação. Só no
  // escopo fechado: no aberto eles vão surgindo, e o percentual cairia sem a equipe ter piorado
  function barraDeRequisitos() {
    const RQ = DOC.requisitos;
    if (DOC.escopo !== "fechado" || !RQ || !(RQ.linhas.length + RQ.no_elm)) return "";
    const q = [RQ.no_elm, 0, 0];
    for (const l of RQ.linhas) q[l.estado === "implementado" ? 0 : l.estado === "aprovado" || (l.estado === "em-desenvolvimento" && l.aprovado) ? 1 : 2]++;
    // os três percentuais somam 100: a sobra do arredondamento vai para as maiores frações
    const T = q[0] + q[1] + q[2], cru = q.map((x) => 100 * x / T), pct = cru.map(Math.floor);
    for (const k of [0, 1, 2].sort((a, b) => cru[b] % 1 - cru[a] % 1).slice(0, 100 - pct[0] - pct[1] - pct[2])) pct[k]++;
    const NOMES_R = ["implementados", "aprovados, falta implementar", "falta aprovar"], sem = RQ.fatias_sem.length;
    return '<section class="grafico"><header><h2>Requisitos</h2><span>' + pl(T, "escrito", "escritos") + " até hoje" + (RQ.equipes > 1 ? " no projeto, somadas as " + RQ.equipes + " equipes" : "") + (sem ? " · " + pl(sem, "fatia ainda sem requisito", "fatias ainda sem requisito") : "") + '</span><div class="dir"><a href="#backlog" data-ver-req>ver a lista</a></div></header><div class="requisitos-b" role="img" aria-label="'
      + NOMES_R.map((x, k) => pct[k] + "% " + x).join("; ") + '">' + q.map((x, k) => (x ? '<i class="r' + (k + 1) + '" style="flex:' + x + '"></i>' : "")).join("") + '</div><p class="requisitos-l">' + NOMES_R.map((x, k) => '<span><i class="r' + (k + 1) + '"></i><b>' + pct[k] + "%</b> " + x + " <small>" + q[k] + "</small></span>").join("") + "</p></section>";
  }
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
        + tam.map(([k, v]) => '<tr><td class="id">' + esc(k) + '</td><td class="tit">' + (typeof v === "number" ? "até " + (k === "P" ? n(v) + " h" : pl(v, "dia", "dias")) : md(v)) + '</td><td class="nw">' + (T[k] ? "real: " + emDias(T[k].mediana) : '<span class="geral">sem medida</span>') + "</td></tr>").join("") + "</tbody></table>") : "";
      const blPol = politicas.length ? bloco("Políticas", "", "o resto do <code>acordos.json</code>", lista(politicas)) : "";
      // as colunas se ajustam ao que existe: os três lado a lado (5, 3 e 4 de 12), dois meio a meio ou um na largura toda
      const tem = [blDod, blTam, blPol].filter(Boolean), spans = tem.length === 3 ? [5, 3, 4] : tem.length === 2 ? [6, 6] : [12];
      return cab("Os limites do time contra o quadro de agora" + (estado.length ? " · " + estado.join(", ") : ""), "<code>" + esc(DOC.arquivos.acordos) + "</code>", "<code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto")
        + (Object.keys(A).length ? "" : nada("O <code>" + esc(DOC.arquivos.acordos) + "</code> está vazio: a <code>sa-planejamento.inicial</code> grava os acordos do time; até lá valem só os padrões abaixo."))
        + g([12, tiles.length ? painel("Fluxo", "os limites contra o quadro de agora" + (SP ? " · sprint atual, " + esc(SP.chave) : ""), tiles) : ""], ...tem.map((b, k) => [spans[k], b]));
    },
    entregas() {
      // o que foi entregue e o ritmo, por sprint ou, no kanban, por semana. O histórico é da review; os números são os da
      // `sabia metricas`; quando termina fica no Roadmap
      const S = DOC.entregas || [], U = KB ? "semana" : "sprint", us = (q) => pl(q, U, U + "s"), F = M && M.fluxo, sle = DOC.acordos && DOC.acordos.valores.sle && DOC.acordos.valores.sle.dias != null ? DOC.acordos.valores.sle : null;
      const de = [KB ? "<code>" + esc(DOC.arquivos.backlog) + "</code> e <code>kanban.md</code>" : "<code>" + esc(DOC.arquivos.entregas) + "</code>, <code>sprints/**/sprint-&lt;nn&gt;.md</code> e <code>backlog.md</code>", KB ? "ninguém: é calculado, uma seção por semana" : "<code>sa-planejamento.review</code> (o histórico); os números são calculados (<code>sabia metricas</code>)"];
      // cada período junta as entregas dele e os números: a sprint pela chave, a semana pelo início; a sprint aberta fica no quadro
      const chaveDe = (s) => (KB ? s.inicio : s.chave), por = new Map(), soma = (m) => m.vazao.desenvolvimento + m.vazao.atendimento + m.vazao["especificação"] + (m.vazao["prototipação"] ?? 0);
      for (const s of S) por.set(chaveDe(s), { chave: s.chave, inicio: s.inicio, fim: s.fim, meta: s.meta, resultado: s.resultado, grupos: s.grupos, m: null });
      for (const m of M ? M.sprints : []) {
        const p = por.get(chaveDe(m));
        if (p) p.m = m;
        else if (!m.aberta && (!KB || soma(m))) por.set(chaveDe(m), { chave: m.chave, inicio: m.inicio, fim: m.fim, meta: m.meta, resultado: m.meta_medida && m.meta_medida.resultado, grupos: [], m });
      }
      const P = [...por.entries()].sort(([a], [b]) => String(b).localeCompare(String(a))).map(([, p]) => p), maior = Math.max(1, ...P.map((p) => (p.m ? soma(p.m) : 0)));
      // o tempo de cada item, do primeiro início à conclusão, com os dias de cada trabalho na dica
      const TEMPO = new Map((M ? M.sprints : []).flatMap((m) => m.entregas).filter((e) => !e.aberto && e.lead_time != null).map((e) => [e.id, e]));
      const tempo = (i) => { const e = [i.id, ...i.refs].map((x) => TEMPO.get(x)).find(Boolean);
        return e ? '<em title="' + esc([e.tamanho && "tamanho " + e.tamanho, ...["especificação", "prototipação", "desenvolvimento", "atendimento"].filter((t) => e.dias[t] != null).map((t) => t + ": " + emDias(e.dias[t]))].filter(Boolean).join(" · ")) + '">' + (e.lead_time < 1 ? "no dia" : emDias(e.lead_time)) + "</em>" : ""; };
      const ref = (r) => elo(r), SELO = [[/^Novidades/i, "nov"], [/^Corre/i, "cor"], [/^Atendimentos/i, "ate"], [/^Épicos/i, "epi"]], selo = (t) => (SELO.find(([r]) => r.test(t)) || [0, "nov"])[1];
      // novidade e correção: o título do que mudou em negrito, a frase e as referências; atendimento e épico: o id e o título
      // a release da entrega: a do id dela ou a da primeira referência que tem release
      const RD = DOC.release_de || {}, relDe = (i) => [i.id, ...i.refs].filter(Boolean).map((r) => RD[String(r).toLowerCase()]).find(Boolean) || "";
      const item = (i) => '<li data-r="' + esc(relDe(i)) + '">' + tempo(i) + (i.frase || i.refs.length ? "<b>" + md(i.titulo) + "</b>" + (i.frase ? " — " + md(i.frase) : "") + (i.refs.length ? " <small>" + i.refs.map(ref).join(" · ") + "</small>" : "")
        : (i.id ? ref(i.id) + " · " : "") + md(i.titulo) + (i.nota ? " <small>" + md(i.nota) + "</small>" : "")) + "</li>";
      const grupo = (gr) => '<h3><span class="selo" data-p="' + selo(gr.titulo) + '">' + esc(gr.titulo) + '</span></h3><ul data-g="' + esc(gr.titulo) + '">' + gr.itens.map(item).join("") + "</ul>";
      const seg = (cls, q, nome) => (q ? '<i class="' + cls + '" style="flex:' + q + '" title="' + nome + ": " + q + '"></i>' : "");
      const linha = (p, k) => {
        const m = p.m, r = m && m.resumo, L = r && r.lead_medio.desenvolvimento, estourou = m && m.reserva != null && r.atendimento.linhas > m.reserva, datas = p.inicio && p.fim ? dia(p.inicio) + " → " + dia(p.fim) : "", ok = p.resultado === "atingida", v = m && m.vazao;
        const nums = m ? [!KB && p.resultado ? 'Meta <b class="' + (ok ? "ok" : "nok") + '">' + esc(p.resultado) + "</b>" : "", !KB && r.linhas ? "Terminou <b>" + r.concluidas + " de " + r.linhas + "</b> " + (r.linhas === 1 ? "trabalho" : "trabalhos") : "", L != null ? "Tempo médio de um item <b>" + emDias(L) + "</b>" : "",
          r.sle ? "Dentro do combinado" + (sle ? " (até " + pl(sle.dias, "dia", "dias") + ")" : "") + " <b>" + r.sle.dentro + " de " + r.sle.medidos + "</b>" : "", !KB && m.reserva != null ? "Atendimento <b" + (estourou ? ' class="nok"' : "") + ">" + r.atendimento.linhas + " de " + m.reserva + "</b> " + (m.reserva === 1 ? "reservado" : "reservados") : ""].filter(Boolean) : [];
        return '<details class="bloco ent' + (KB ? " sem-meta" : "") + '"' + (k ? "" : " open") + "><summary>" + SETA + "<h2>" + esc(KB ? datas || p.chave : curta(p.chave)) + "</h2>" + (KB ? "" : '<span class="n">' + datas + "</span>")
          + '<span class="mt">' + (p.meta ? (p.resultado ? '<span class="ponto ' + (ok ? "ok" : "critico") + '" role="img" aria-label="meta ' + esc(p.resultado) + '" title="Meta ' + esc(p.resultado) + '"></span>' : "") + "<span>" + md(p.meta) + "</span>" : "") + "</span>"
          + '<span class="vb">' + (v && soma(m) ? '<span class="pilha" style="width:' + Math.round(100 * soma(m) / maior) + '%">' + seg("p", v.desenvolvimento, "desenvolvimento") + seg("a", v["especificação"] + (v["prototipação"] ?? 0), v["prototipação"] ? "especificação e protótipo" : "especificação") + seg("d", v.atendimento, "atendimento") + "</span>" : "") + "</span>"
          + '<span class="q"' + (v ? ' title="desenvolvimento ' + v.desenvolvimento + " + especificação " + v["especificação"] + (v["prototipação"] ? " + protótipo " + v["prototipação"] : "") + " · atendimento " + v.atendimento + ' fora da conta"' : "") + ">" + (v ? "<b>" + v.planejavel + "</b>" + (!KB && m.prevista != null ? " de " + m.prevista : "") : "") + "</span></summary>"
          + '<div class="rola">' + (nums.length ? '<p class="nums">' + nums.map((x) => "<span>" + x + "</span>").join("") + "</p>" : "") + '<div class="notas">' + (p.grupos.map(grupo).join("") || '<p class="geral">Nenhuma entrega registrada nesta ' + U + ".</p>")
          + (KB ? "" : '<p class="elos"><a href="' + BASE + "/review/?sprint=" + encodeURIComponent(p.chave) + '">Review desta sprint</a> · <a href="' + BASE + "/retrospectiva/?sprint=" + encodeURIComponent(p.chave) + '">Retrospectiva desta sprint</a></p>') + "</div></div></details>";
      };
      // os números: o ritmo, o tempo de um item e, no scrum, o previsto contra o feito; no kanban, o que volta da revisão
      const CT = F && F.cycle_time, PF = M && M.previsto_feito, RV = F && F.revisao, grande = (q, um, muitos) => n(q) + " <small>" + (q === 1 ? um : muitos) + "</small>";
      const topo = F ? numeros([tile("Entregas", F.media == null ? "—" : grande(F.media, "item por " + U, "itens por " + U), F.media == null ? "sem " + U + " fechada ainda" : "fatias e bugs, média desde o início"),
        tile("Tempo de um item", CT.itens ? grande(CT.p85, "dia ou menos", "dias ou menos") : "—", CT.itens ? "85% dos " + pl(CT.itens, "item", "itens") + " · metade sai em " + CT.p50 : "nenhum item concluído ainda"),
        KB ? (RV && RV.itens ? tile("Volta da revisão", n(RV.taxa_retrabalho) + "%", "dos " + pl(RV.itens, "item", "itens") + " com MR voltaram ao menos uma vez") : "") : tile("Previsto × feito", PF.pct != null ? PF.pct + "%" : "—", PF.sprints.length ? PF.feita + " feitos de " + PF.prevista + " previstos · " + (PF.sprints.length === 1 ? "a última sprint" : "as " + PF.sprints.length + " últimas") : "sem sprint fechada com a previsão")]) : "";
      const doGrupo = P.flatMap((p) => p.grupos), RS = [...new Set(doGrupo.flatMap((gr) => gr.itens.map(relDe)).filter(Boolean))].sort(), GS = [...new Set(doGrupo.map((gr) => gr.titulo))], VISTAS = 6;
      const escolha = (rot, campo, todos, xs) => (xs.length > 1 ? '<label class="campo">' + rot + ' <select data-entregas="' + campo + '"><option value="">' + todos + "</option>" + xs.map((x) => "<option>" + esc(x) + "</option>").join("") + "</select></label>" : "");
      const barra = '<div class="barra-i"><h2>' + (KB ? "Semana a semana" : "Sprint a sprint") + "</h2>" + escolha("Release", "r", "todas", RS) + escolha("Tipo", "g", "todos", GS) + '<span class="conta" data-conta-e aria-live="polite"></span>'
        + (M ? '<span class="leg"><i class="p"></i>desenvolvimento<i class="a"></i>especificação<i class="d"></i>atendimento<span class="q">trabalhos feitos' + (KB ? "" : " de previstos") + "</span></span>" : "") + "</div>";
      const lista = P.length ? barra + P.slice(0, VISTAS).map(linha).join("") + (P.length > VISTAS ? '<details class="antigas"><summary>' + (P.length === VISTAS + 1 ? "Ver a mais antiga" : "Ver as " + (P.length - VISTAS) + " mais antigas") + "</summary>" + P.slice(VISTAS).map((p, k) => linha(p, k + VISTAS)).join("") + "</details>" : "")
        : nada(KB ? "Nenhum item concluído ainda: cada item concluído entra na semana da <code>concluida_em</code>." : "Nenhuma sprint fechada ainda: a <code>sa-planejamento.review</code> grava as entregas da primeira.");
      return cab("<b>O que já entregamos, e em que ritmo?</b>" + (P.length ? " · " + us(P.length) + (KB ? " com entrega" : " no histórico") : ""), ...de) + topo + barraDeRequisitos() + (CFD ? cfd() : "") + lista;
    },
    roadmap() {
      // "vamos terminar no prazo?": os números, o burn-up (escopo fechado) e o calendário das releases; no fim, quem espera quem
      const B = DOC.burnup, PR = DOC.precedencias, RM = DOC.roadmap || { releases: [], avisos: [], setas: [] }, R = RM.releases, FORA = RM.sem_release || [], F = DOC.escopo === "fechado", FEITO = ["concluida", "concluido"];
      const de = ["<code>" + esc(DOC.arquivos.roadmap) + "</code> (os objetivos" + (F ? "" : ", as datas") + " e a conclusão) e a coluna <code>release</code> do <code>backlog.md</code> (os itens)", "<code>sa-planejamento.inicial</code> (as releases) e a página do item (a release dele), por quem tem produto",
        F ? "100% são as fatias e os bugs do backlog, sem os cancelados; a sustentação fica fora, e quando entra item o percentual cai. O início e o fim de cada release são calculados pelas datas dos itens dela: as reais e, do que falta, as do <code>cronograma.md</code>. As setas saem da coluna <code>depende de</code>." : "No escopo aberto, o início e o fim são declarados; só a release com Fim tem previsão. Não há burn-up nem percentual: os itens vão surgindo, e falta o total."];
      const avisos = RM.avisos.length ? '<ul class="velhas">' + RM.avisos.map((a) => "<li>" + ponto("atencao") + "<span>" + md(a) + "</span></li>").join("") + "</ul>" : "";
      const feito = (x) => FEITO.includes(x.status), folhas = R.flatMap((r) => (r.subs && r.subs.length ? r.subs : [r])), conta = (f) => folhas.filter(f).length;
      const sit = (x) => (feito(x) ? "concluído" + (x.concluida_em ? " em " + dia(x.concluida_em) : "") : situacao(x));
      // os abertos primeiro, na ordem do backlog; depois os concluídos, do mais novo para o mais antigo
      const ordem = (xs) => [...xs.filter((x) => !feito(x)), ...xs.filter(feito).sort((a, b) => String(b.concluida_em || "").localeCompare(String(a.concluida_em || "")))];
      const PLANO = R.some((r) => [r, ...(r.subs || [])].some((q) => q.itens.some((x) => x.periodo)));
      const tab = (xs) => "<table><thead><tr><th>Item</th><th>Título</th><th>Situação</th>" + (PLANO ? "<th>Planejado para</th>" : "") + "<th>Responsável</th><th>Tags</th></tr></thead><tbody>" + xs.map((x) => '<tr data-tipo="' + esc(x.tipo) + '"><td class="id"><span class="t"></span>' + elo(x.id) + '</td><td class="tit">' + (x.titulo ? esc(x.titulo) : "—") + '</td><td class="nw">' + esc(sit(x)) + "</td>" + (PLANO ? '<td class="nw">' + (x.periodo ? esc(x.periodo) : '<span class="geral">—</span>') + "</td>" : "") + '<td class="nw">' + (x.responsavel ? esc(x.responsavel) : '<span class="geral">—</span>')
        + "</td><td>" + ((x.tags || []).map((g) => '<span class="chip">' + esc(g) + "</span>").join("") || '<span class="geral">—</span>') + "</td></tr>").join("") + "</tbody></table>";
      const porDividir = (r) => r.epicos.filter((e) => e.por_dividir);
      const detalhe = (r) => (r.itens.length ? '<div class="rola">' + tab(ordem(r.itens)) + "</div>" : "") + porDividir(r).map((e) => "<p>" + elo(e.id) + " · " + esc(e.titulo) + " ainda não foi dividido em itens. Os que nascerem dele já vêm com a release dele.</p>").join("")
        + (r.itens.length || porDividir(r).length ? "" : '<p class="geral">Nenhum item nesta release: preencha a coluna <code>release</code> do item no backlog.</p>');
      const atr = conta((r) => r.prazo === "atrasada"), risco = conta((r) => r.prazo === "em risco"), feitas = R.filter((r) => r.concluida_em).length;
      const alertas = (atr ? " · " + pl(atr, "atrasada", "atrasadas") : "") + (risco ? " · " + risco + " em risco" : "") + (FORA.length ? " · " + pl(FORA.length, "item", "itens") + " sem release" : "");
      const resumo = (R.length ? "<b>" + pl(R.length, "release", "releases") + "</b>" : "<b>Nenhuma release</b> ainda") + (feitas ? " · " + pl(feitas, "concluída", "concluídas") : "") + alertas;
      const doPlano = (PR && PR.avisos.length ? '<ul class="velhas">' + PR.avisos.map((a) => "<li>" + ponto("atencao") + "<span>" + md(a) + "</span></li>").join("") + (PR.velho ? "<li>" + ponto("neutro") + "<span>O cronograma ficou para trás: peça ao agente para refazer, ou rode <code>npx sabia cronograma --refazer</code>.</span></li>" : "") + "</ul>" : "");
      const pergunta = B && B.total ? "<b>" + (DOC.prazo ? "Vamos terminar no prazo?" : "Quando terminamos?") + "</b>" + (DOC.meta ? " · " + esc(DOC.meta) : "") : (DOC.com_prazo || []).length ? "<b>Vamos cumprir a release?</b>" + (DOC.com_prazo.length === 1 && (DOC.com_prazo[0].objetivos || []).length ? " · " + DOC.com_prazo[0].objetivos.map(md).join(" · ") : "") : "";
      const frase = pergunta ? pergunta + alertas : resumo;
      const topo = (B ? projetoFechado(B) : (DOC.com_prazo || []).map(releaseComPrazo).join("")) + (DOC.conferencia ? conferencia(DOC.conferencia) : "");
      const espera = PR && !PR.ciclo && PR.itens.some((i) => i.deps.length) ? '<details class="grafico espera"><summary>' + SETA + "<h2>Quem espera quem</h2><span>" + (PR.critico && PR.critico.itens ? "caminho crítico: <b>" + pl(PR.critico.itens, "item", "itens em sequência") + "</b>" + (PR.critico.fim ? ", até " + dia(PR.critico.fim) + ", sem folga" : "") : "a ordem entre os itens") + "</span></summary><div data-grafo></div></details>" : "";
      const fora = FORA.length ? bloco("Sem release", FORA.length, "preencha a coluna <code>release</code> do item no backlog", tab(FORA), R.length < 1) : "";
      if (!R.length) return cab(frase, ...de) + avisos + doPlano + topo + espera + (fora || nada("O roadmap ainda não tem release: a <code>sa-planejamento.inicial</code> monta as releases."));
      const cartao = (x) => '<li data-tipo="' + esc(x.tipo) + '"><small>' + elo(x.id) + "</small>" + esc(x.titulo || "sem título") + "<em>" + esc([sit(x), feito(x) ? "" : x.responsavel].filter(Boolean).join(" · ")) + "</em></li>";
      const coluna = (nome, datas, obj, xs, eps, r) => { const fe = xs.filter(feito), ab = xs.filter((x) => !feito(x)), f = r && !r.concluida_em ? (r.previsao && { verde: "ok", amarelo: "atencao", vermelho: "critico" }[r.previsao.farol]) || (r.prazo === "atrasada" ? "critico" : "") : "";
        return '<section class="q-c"><header><h3>' + esc(nome) + (f ? ponto(f) : "") + "</h3><p>" + datas + '</p><p class="o">' + esc(obj) + "</p>" + (r && xs.length ? med(Math.round(100 * fe.length / xs.length)) + "<p>" + fe.length + " de " + pl(xs.length, "item", "itens") + "</p>" : "") + "</header><ul>" + ab.map(cartao).join("")
          + eps.map((e) => '<li data-tipo="épico"><small>' + elo(e.id) + "</small>" + esc(e.titulo) + "<em>épico ainda sem itens divididos</em></li>").join("") + "</ul>" + (fe.length ? "<details><summary>" + pl(fe.length, "concluído", "concluídos") + "</summary><ul>" + ordem(fe).map(cartao).join("") + "</ul></details>" : "") + "</section>"; };
      const quadro = () => '<div class="q-rel" tabindex="0" role="region" aria-label="Itens por release">' + folhas.map((r) => coluna(r.release, r.concluida_em ? "concluída em " + dia(r.concluida_em) : r.inicio && r.fim ? dia(r.inicio) + " → " + dia(r.fim) : "sem datas", r.objetivos.join(" · "), r.itens, porDividir(r), r)).join("")
        + (FORA.length ? coluna("Sem release", "coluna release vazia", "", FORA, []) : "") + "</div>";
      const grupos = [{ releases: R, prazo: DOC.prazo, setas: RM.setas }], cal = vistaR !== "quadro", botao = (v, t) => '<button type="button" data-vista-r="' + v + '" aria-pressed="' + (vistaR === v) + '">' + t + "</button>";
      return cab(frase, ...de) + avisos + doPlano + topo + '<section class="grafico"><header><h2>Releases</h2><span>' + (F ? "início e fim calculados pelas datas dos itens" : "início e fim declarados por uma pessoa") + '</span><div class="dir">' + (cal ? window.sabiaGantt.legenda(grupos) : "")
        + '<div class="seg" role="group" aria-label="Vista do roadmap">' + botao("gantt", "Calendário") + botao("quadro", "Quadro") + "</div></div></header>" + (cal ? window.sabiaGantt.html(grupos, { hoje: RM.hoje, periodos: RM.periodos || [], detalhe }) : quadro()) + "</section>" + espera + (cal ? fora : "");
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
          + "</td><td>" + (c.tamanho ? esc(c.tamanho) : '<span class="geral">—</span>') + '</td><td class="nw">' + (c.responsavel ? esc(c.responsavel) : '<span class="geral">—</span>') + "</td><td>" + (chips || '<span class="geral">—</span>') + '</td><td class="nw">' + (c.release ? esc(c.release) : '<span class="geral">—</span>') + "</td><td>" + (tg || '<span class="geral">—</span>') + '</td><td class="nw">'
          + [esc(situacao(c)), x.prd_aprovado ? "PRD aprovado" : x.decisao && c.status !== "cancelada" ? "pitch: " + esc(x.decisao) : ""].filter(Boolean).join(" · ") + '</td><td class="nw">' + (fila == null ? "" : '<span class="idade' + (fila > 30 ? " velho" : "") + '">' + pl(fila, "dia", "dias") + "</span>") + "</td></tr>"; };
      const abertos = Q.itens.filter((c) => !TERM.includes(c.status)), urgentes = abertos.filter((c) => c.prioridade === "crítica"), velhos = abertos.filter((c) => (naFila(c) ?? 0) > 30), tipos = [...new Set(Q.itens.map((c) => c.tipo).filter(Boolean))];
      // os filtros: a busca (como a das regras) e os botões de situação e de tipo, que somam
      const fil = (f, rot, extra) => '<button type="button" class="filtro-d" data-f="' + f + '" aria-pressed="false">' + (extra || "") + rot + "</button>";
      const filtros = Q.itens.length ? '<div class="filtros"><input class="busca" type="search" data-filtra=".indice-t tbody tr" placeholder="Filtrar por id, título ou responsável · tag:&lt;tag&gt;" aria-label="Filtrar itens">'
        + fil("aberto", "Abertos") + fil("fechado", "Concluídos e cancelados") + (urgentes.length ? fil("urgente", "Urgentes " + urgentes.length, ponto("critico")) : "") + tipos.map((t) => fil("tipo:" + t, esc(t), '<span class="t" data-tipo="' + esc(t) + '"></span>')).join("")
        + '<span class="conta" data-conta></span></div>' : "";
      const indice = bloco("Itens do backlog", pl(Q.itens.length, "item", "itens"), "na ordem do <code>backlog.md</code> (a ordem é a prioridade) · o link abre a página do item", Q.itens.length
        ? '<table class="indice-t"><thead><tr><th>Item</th><th>Título</th><th>Prior.</th><th>Tam.</th><th>Responsável</th><th>Documentos</th><th>Release</th><th>Tags</th><th>Situação</th><th>Na fila</th></tr></thead><tbody>' + Q.itens.map(linha).join("") + "</tbody></table>" : nada("O backlog ainda não tem item."));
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
      // os requisitos (`requisitos/`): os totais são os filtros, e cada linha diz a situação e as fatias que o alteraram, em ordem
      const RQ = DOC.requisitos, SIT = [["em-desenvolvimento", "Em desenvolvimento", "em desenvolvimento", "atencao"], ["aprovado", "Falta implementar", "falta implementar", "em-curso"], ["em-analise", "Falta aprovar", "falta aprovar", "neutro"], ["implementado", "Implementados", "implementado", "ok"]];
      const requisitos = () => {
        const L = SIT.flatMap(([k]) => RQ.linhas.filter((l) => l.estado === k)), sobe = RQ.linhas.filter((l) => l.subir).length, semReq = filtroReq === "sem", fs = RQ.fatias_sem;
        const chip = ([k, rot, n, cor]) => '<button type="button" class="filtro-d" data-req="' + k + '" aria-pressed="' + (filtroReq === k) + '">' + (cor ? ponto(cor) : "") + rot + " " + n + "</button>";
        const chips = [...SIT.map(([k, rot, , cor]) => [k, rot, L.filter((l) => l.estado === k).length, cor]), ...(RQ.com_elm ? [["subir", "Falta subir ao ELM", sobe]] : []), ["sem", "Fatias sem requisito", fs.length, "critico"]].map(chip).join("");
        const passo = (h) => '<span class="passo">' + elo(h.item) + " <small>" + (h.em ? dia(h.em) : "agora") + "</small></span>", seta = '<span class="seta" aria-hidden="true">→</span>';
        const linha = (l) => { const [, , nome, cor] = SIT.find(([k]) => k === l.estado), passos = [...l.historico.filter((h) => !l.com.includes(h.item)), ...l.com.map((item) => ({ item }))];
          return '<tr data-sit="' + l.estado + '" data-subir="' + l.subir + '"><td class="id nw">' + esc(l.id) + '</td><td class="tit">' + esc(l.titulo || "—") + l.avisos.map((a) => "<small>" + ponto("atencao") + " " + md(a) + "</small>").join("") + "</td><td>" + esc(l.versao || "—") + '</td><td class="nw">' + ponto(cor) + nome + (l.subir ? ", falta subir ao ELM" : "")
            + l.espera.map((e) => "<br><small>" + elo(e) + " espera para começar</small>").join("") + "</td><td>" + (passos.map(passo).join(seta) || "—") + '<span class="so-busca">' + esc(l.funcionalidade || "") + "</span></td></tr>"; };
        const tab = semReq ? '<table class="reqs-t"><thead><tr><th>Fatia</th><th>Título</th><th>Situação</th></tr></thead><tbody>' + fs.map((f) => '<tr><td class="id nw">' + elo(f.id) + '</td><td class="tit">' + esc(f.titulo || "—") + "</td><td>" + esc(situacao(f)) + "</td></tr>").join("") + "</tbody></table>"
          : '<table class="reqs-t"><thead><tr><th>Requisito</th><th>Título</th><th>Versão</th><th>Situação</th><th>Fatias que alteraram, em ordem</th></tr></thead><tbody>' + L.map(linha).join("") + "</tbody></table>";
        return '<div class="filtros" role="group" aria-label="Filtrar requisitos"><input class="busca" type="search" data-filtra=".reqs-t tbody tr" placeholder="Buscar requisito ou fatia" aria-label="Buscar requisitos">' + chips + '<span class="conta" data-conta aria-live="polite"></span></div>'
          + ((semReq ? fs.length : L.length) ? '<div class="bloco reqs-b">' + tab + "</div>" : nada(semReq ? "Toda fatia em aberto tem requisito ligado." : "Nenhum requisito ainda: nascem com o PRD ou com a fatia, pela <code>sa-prd.prd</code> e pela <code>sa-especificar.elm</code>."))
          + (RQ.fora ? '<p class="frase">' + ponto("neutro") + " " + pl(RQ.fora, "documento de <code>docs/</code> parece requisito", "documentos de <code>docs/</code> parecem requisito") + ". Para trazer, peça: “documente a funcionalidade …”.</p>" : "");
      };
      // as subabas: os itens do backlog, as atas, os requisitos e o glossário (no DOORS, quando o sabia.md diz que ele fica lá e não há o arquivo)
      const noDoors = !G && ((DOC.sabia && DOC.sabia.especificacao) || []).some((l) => /^gloss/i.test(l.item) && /doors/i.test(l.valor));
      const SUB = [["itens", "Itens", String(Q.itens.length)], ["atas", "Atas", String(I.atas.length)], ["requisitos", "Requisitos", RQ ? String(RQ.linhas.length) : "0"], ["glossario", "Glossário", G ? String(G.termos.length) : noDoors ? "no DOORS" : "0"]];
      const sub = SUB.some(([id]) => id === subBacklog) ? subBacklog : "itens";
      const subabas = '<div class="sub-abas" role="tablist" aria-label="Partes do backlog">' + SUB.map(([id, rot, n]) => '<button type="button" role="tab" data-sub="' + id + '" aria-selected="' + (id === sub) + '">' + rot + " <small>" + esc(n) + "</small></button>").join("") + "</div>";
      const corpo = sub === "atas" ? (aberto ? '<div class="leitor">' + arvore + ata(I.atas.find((a) => a.id === aberto)) + "</div>" : nada("Nenhuma ata ainda: a <code>sa-especificar.reuniao</code> grava a ata de cada reunião em <code>" + esc(DOC.arquivos.atas) + "</code>."))
        : sub === "requisitos" ? (RQ ? requisitos() : nada("Os requisitos não puderam ser lidos: rode <code>npx sabia requisitos situacao</code>."))
        : sub === "glossario" ? (G ? glossario() : nada(noDoors ? "O glossário do projeto fica no DOORS (GL), como diz o <code>.sabia/sabia.md</code>: aqui só aparece o glossário em arquivo." : "Sem glossário em arquivo: a <code>sa-entrevistar</code> cria e acrescenta os termos."))
        : filtros + indice;
      return cab("<b>" + pl(Q.itens.length, "item", "itens") + "</b> · " + pl(abertos.length, "aberto", "abertos") + (urgentes.length ? " · " + pl(urgentes.length, "urgente", "urgentes") : "") + (velhos.length ? " · " + pl(velhos.length, "aberto há mais de 30 dias", "abertos há mais de 30 dias") : ""),
        "<code>backlog.md</code> · pasta de produto · specs · atas · glossário", "<code>sa-triar</code> · <code>sa-refinar</code> · <code>sa-prd</code> · <code>sa-plano</code> · <code>sa-especificar.reuniao</code> · <code>sa-entrevistar</code>",
        "Os documentos de um item abrem na página dele: a subaba Itens é o índice deles. As atas, os requisitos e o glossário, que não são de um item, ficam nas outras subabas.")
        + subabas + corpo;
    },
    // a migração do legado (ou a atualização da linguagem ou do framework): os arquivos dela, a relação entre eles e o andamento
    migracao() {
      const G = DOC.migracao, atu = G.tipo === "atualização", um = atu ? "cenário" : "regra", us = um + "s", C = G.contas, soma = (...ks) => ks.reduce((t, k) => t + (C[k] || 0), 0), A = G.arquivos;
      const vale = G.linhas.length - soma("não vai"), prontas = soma("provada", "exceção"), semDest = soma("sem destino", "a confirmar"), P = G.perguntas, abertas = P.filter((p) => !p.resposta), itens = new Set(G.linhas.flatMap((l) => l.itens));
      const com = (no) => G.pontos.filter((p) => p.entre.includes(no)), sinal = (falta, ...nos) => { const n = nos.reduce((t, x) => t + com(x).length, 0); return falta ? ponto("neutro") + falta : n ? ponto("atencao") + pl(n, "ponto a acertar", "pontos a acertar") : ponto("ok") + "em sincronia"; };
      const no = (nome, valor, sub, arq, est) => "<li><b>" + nome + '</b><span class="q">' + valor + (sub ? " <small>" + sub + "</small>" : "") + "</span>" + (arq ? "<code>" + esc(arq) + "</code>" : "") + '<p class="estado">' + est + "</p></li>";
      const caminho = '<section class="painel"><header><h2>Como os arquivos se ligam</h2><span>cada passo alimenta o seguinte' + (atu ? "" : "; o mapa é calculado de todos") + '</span></header><ol class="caminho">' + (atu
        ? no("Plano", G.atualizacao ? G.atualizacao.saltos.length : 0, G.atualizacao && G.atualizacao.saltos.length === 1 ? "salto" : "saltos", "atualizacao.md", G.atualizacao ? ponto("ok") + "gravado" : ponto("neutro") + "ainda não existe")
        : no("Extração do Reversa", G.extracao ? G.extracao.regras : "—", "regras", "extracao.json", G.semExtracao ? ponto("atencao") + "não está nesta máquina" : sinal(A.foto ? "" : "sem a foto", "foto"))
          + no("Molde", G.molde ? G.molde.grupos.length : "—", G.molde ? "grupos" : "", "molde-migracao.md", sinal(A.molde ? "" : "sem molde", "molde"))
          + no("Confronto", G.confronto ? (G.confronto.situacoes["já existe"] || 0) : "—", G.confronto ? "já existem" : "", G.confronto && G.confronto.arquivo || "confronto.md", sinal(A.confronto || G.confronto ? "" : "sem sistema novo a comparar", "confronto"))
          + no("Cobertura", G.linhas.length - semDest, "de " + G.linhas.length + " com destino", "cobertura.md", sinal("", "cobertura")))
        + (atu ? no("Cenários", G.linhas.length, "escritos", "cenarios.md", sinal(A.mapa ? "" : "nascem ao retratar o antes", "mapa")) : "")
        + no("Itens", itens.size, "no backlog", DOC.escopo === "fechado" ? "backlog.md · cronograma.md" : "backlog.md", sinal("", "cronograma"))
        + no("Provas", prontas, "de " + vale, "provas/", sinal(A.provas ? "" : "nenhuma ainda", "provas"))
        + no("Virada", G.virada ? elo(G.virada.id) : "—", "", atu ? "" : "mapa-migracao.md", vale && prontas === vale && !semDest ? ponto("ok") + "pode fechar" : ponto("neutro") + (prontas < vale ? (vale - prontas === 1 ? "falta 1 " + um : "faltam " + (vale - prontas) + " " + us) : "sem " + us + " ainda")) + "</ol></section>";
      const acertar = G.pontos.length ? '<section class="grafico"><header><h2>A acertar</h2><span>' + pl(G.pontos.length, "arquivo diz uma coisa e outro diz outra", "pontos em que os arquivos não combinam") + '</span></header><ul class="acertar">' + G.pontos.map((p) => "<li>" + ponto("atencao") + "<span>" + md(p.texto) + "</span><small>" + md(p.acertar) + "</small></li>").join("") + "</ul></section>" : "";
      const ORD = [["provada", "provada", "provadas"], ["exceção", "aceita sem prova", "aceitas sem prova"], ["sem prova", "pronta, sem prova", "prontas, sem prova"], ["reprovada", "reprovada", "reprovadas"], ["planejada", "em item aberto", "em itens abertos"], ["sem destino", "sem destino", "sem destino"], ["a confirmar", "a confirmar", "a confirmar"], ["não vai", "não vai", "não vão"]].filter(([k]) => C[k]);
      const masc = (x) => (atu ? x.replace(/ada(s?)$/, "ado$1").replace(/^pronta/, "pronto").replace(/aceita/, "aceito").replace(/aceitas/, "aceitos") : x);
      const barra = G.linhas.length ? '<section class="grafico"><header><h2>Onde estão as ' + (atu ? "conferências" : "regras do legado") + "</h2><span>" + pl(G.linhas.length, um, us) + '</span></header><div class="barra-r" role="img" aria-label="' + esc(ORD.map(([k, a, b]) => C[k] + " " + masc(C[k] === 1 ? a : b)).join(", ")) + '">' + ORD.map(([k]) => '<i data-e="' + k + '" style="flex:' + C[k] + '"></i>').join("") + '</div><p class="leg-r">'
        + ORD.map(([k, a, b]) => '<span><i data-e="' + k + '"></i><b>' + C[k] + "</b> " + masc(C[k] === 1 ? a : b) + "</span>").join("") + "</p></section>" : nada(atu ? "Ainda não há cenário: a fatia que retrata o antes escreve um por linha." : "O mapa ainda não tem regra.");
      // a grade do molde: em cada casa, quantas regras já estão provadas
      const M = G.molde, grade = M && M.grupos.length ? bloco("Andamento por grupo e etapa", pl(M.grupos.length, "grupo", "grupos"), "as regras provadas em cada casa do molde", '<table class="grade-m"><thead><tr><th>Grupo</th>' + M.categorias.map((c) => "<th>" + esc(c) + "</th>").join("") + "</tr></thead><tbody>"
        + M.grupos.map((gr) => '<tr><td class="tit">' + esc(gr) + "</td>" + M.categorias.map((ct) => { const x = G.casas[gr + " · " + ct]; return '<td class="casa">' + (x && x.total ? med(Math.round(100 * x.provadas / x.total), x.provadas === x.total ? "ok" : "") + "<small>" + x.provadas + " de " + x.total + (x.fora ? " · " + x.fora + " não " + (x.fora === 1 ? "vai" : "vão") : "") + "</small>" : "<small>" + (x && x.fora ? x.fora + " não " + (x.fora === 1 ? "vai" : "vão") : M.vazias.includes(gr + " · " + ct) ? ponto("atencao") + " vazia, sem resposta" : "sem regra") + "</small>") + "</td>"; }).join("") + "</tr>").join("") + "</tbody></table>") : "";
      const cf = G.confronto, SIT = ["já existe", "tem parte", "faz diferente", "não achada", "sem par", "a conferir", "sem confronto"], confronto = cf ? bloco("O que o sistema novo já faz", "", "o confronto" + (cf.em ? " de " + dataBr(cf.em) : ""), lista(SIT.filter((k) => cf.situacoes[k]).map((k) => [k[0].toUpperCase() + k.slice(1), pl(cf.situacoes[k], "regra", "regras")]))) : "";
      const vence = (p) => !p.resposta && p.ate && p.ate < DOC.hoje, pergs = P.length ? bloco("Perguntas", pl(abertas.length, "aberta", "abertas") + " de " + P.length, "o que falta decidir, com quem responde e o que cada uma segura", "<table><thead><tr><th>Pergunta</th><th>Dono</th><th>Segura</th><th>Até</th><th>Resposta</th></tr></thead><tbody>"
        + [...abertas, ...P.filter((p) => p.resposta)].map((p) => '<tr><td class="tit">' + md(p.pergunta) + "</td><td>" + (esc(p.dono) || "—") + '</td><td class="id">' + (p.segura.map((x) => elo(x)).join(", ") || "—") + '</td><td class="nw">' + (p.ate ? (vence(p) ? ponto("critico") + " " : "") + (/^\d{4}-/.test(p.ate) ? dataBr(p.ate) : esc(p.ate)) : "—") + "</td><td>" + (p.resposta ? md(p.resposta) : "—") + "</td></tr>").join("") + "</tbody></table>") : "";
      const tres = (titulo, xs, nota, cols, f) => (xs.length ? bloco(titulo, xs.length, nota, "<table><thead><tr>" + cols.map((c) => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" + xs.map((x) => "<tr>" + f(x).map((v, k) => "<td" + (k ? "" : ' class="tit"') + ">" + (v || "—") + "</td>").join("") + "</tr>").join("") + "</tbody></table>", false) : "");
      const decid = tres("Não vão para o sistema novo", G.fora, "decidido pela pessoa", ["Regras", "Motivo", "Quem"], (x) => [esc(x.regras), md(x.motivo), esc(x.por)]) + tres("Aceitas sem prova", G.excecoes, "exceções da virada", [atu ? "Cenários" : "Regras", "Motivo", "Quem"], (x) => [esc(x.regras), md(x.motivo), esc(x.por)])
        + tres("Descobertas", G.descobertas, "regras do legado que a extração não tinha", ["Id", "O que é", "Onde", "Item"], (x) => [esc(x.id), md(x.texto), esc(x.onde), x.item ? elo(x.item) : ""]);
      const U = G.atualizacao, plano = U ? bloco("Saltos", U.saltos.length, md(U.de) + " → " + md(U.para), "<table><thead><tr><th>Salto</th><th>Termina com</th><th>Fatias</th></tr></thead><tbody>" + U.saltos.map((x) => '<tr><td class="tit">' + md(x.salto) + "</td><td>" + md(x.termina) + "</td><td>" + md(x.fatias) + "</td></tr>").join("") + "</tbody></table>")
        + tres("Diagnóstico", U.diagnostico, "o que a troca de versão encontra no código", ["Achado", "Onde", "Situação"], (x) => [md(x.achado), md(x.onde), md(x.situacao)]) + tres("Decisões", U.decisoes, pl(U.decisoes.filter((d) => !d.resposta).length, "sem resposta", "sem resposta"), ["Pergunta", "Resposta", "Dono", "Até"], (x) => [md(x.pergunta), x.resposta && md(x.resposta), esc(x.dono), x.ate && /^\d{4}-/.test(x.ate) ? dataBr(x.ate) : esc(x.ate)]) : "";
      const nomeE = Object.fromEntries(ORD.map(([k, a]) => [k, masc(a)])), tabela = G.linhas.length ? '<div class="barra-i"><input class="busca" type="search" data-filtra=".regras-m tbody tr" placeholder="Buscar por ' + um + ', item, lugar ou situação" aria-label="Buscar ' + us + '"><span class="conta" data-conta></span></div>' + bloco(atu ? "Todos os cenários" : "Todas as regras", G.linhas.length, atu ? "do cenário à prova" : "da regra ao lugar novo e à prova", '<table class="regras-m"><thead><tr><th>' + (atu ? "Cenário" : "Regra") + "</th><th>O que diz</th><th>Situação</th><th>Item</th><th>" + (atu ? "Antes" : "No legado") + "</th><th>" + (atu ? "Depois" : "No sistema novo") + "</th><th>Prova</th></tr></thead><tbody>"
        + G.linhas.map((l) => '<tr><td class="id nw">' + esc(l.id) + '</td><td class="tit">' + md(l.texto) + (l.casa ? "<small>" + esc(l.casa) + "</small>" : "") + '</td><td><span class="est"><i data-e="' + l.estado + '"></i>' + (nomeE[l.estado] || l.estado) + '</span></td><td class="id">' + (l.itens.map((x) => elo(x)).join(", ") || (/^já existe/.test(l.decisao) ? "já existe" : "—")) + "</td><td>" + (esc(l.legado) || "—") + "</td><td>" + (esc(l.destino) || "—") + "</td><td>" + (md(l.prova) || "—") + "</td></tr>").join("") + "</tbody></table>") : "";
      return cab("<b>" + prontas + " de " + pl(vale, um + (atu ? " provado" : " provada"), us + (atu ? " provados" : " provadas")) + "</b>" + (G.pontos.length ? " · " + pl(G.pontos.length, "ponto a acertar", "pontos a acertar") : " · arquivos em sincronia"),
        "<code>" + esc(G.plan) + "/</code>: " + (atu ? "<code>atualizacao.md</code>, <code>cenarios.md</code> e <code>provas/</code>" : "<code>extracao.json</code>, <code>molde-migracao.md</code>, <code>confronto.md</code>, <code>cobertura.md</code>, <code>provas/</code> e <code>mapa-migracao.md</code>") + ", com o <code>backlog.md</code>",
        atu ? "<code>sa-planejamento.atualizacao</code> · <code>sa-verificar.verificar</code>" : "<code>sa-planejamento.projeto</code> · <code>sa-verificar.verificar</code> · <code>sa-desenvolver.encerrar</code>", "A situação de cada " + um + " é calculada agora, com o backlog e as provas de hoje.")
        + caminho + acertar + g([DOC.conferencia ? 5 : 12, barra + confronto], [7, DOC.conferencia ? conferencia(DOC.conferencia) : ""]) + plano + grade + pergs + decid + tabela;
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
        tile("ELM", K.elm ? "ligado" : "desligado", K.elm ? (K.elm.pa ? "pa_" + esc(K.elm.pa) + " · " : "") + [K.elm.requisitos && "requisitos", K.elm.itens && "itens de trabalho"].filter(Boolean).join(" e ") : "requisitos e tarefas só no repositório", { texto: true })])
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
  // as abas, na ordem do trabalho: [id, nome na aba, título da tela]; a `telasDe` diz quais o projeto tem
  const ABAS = [["quadro", "Quadro", "Quadro Kanban"], ...telasDe(DOC).map(([id, nome]) => [id, nome, id !== "migracao" ? nome : DOC.migracao.tipo === "atualização" ? "Atualização da linguagem ou do framework" : "Migração do legado"])];
  const titulo = (id) => ABAS.find(([x]) => x === id)[2];
  const abas = $("#abas"), telas = $("#telas"), onde = $("#onde");
  // a review e a retrospectiva são páginas próprias do painel: abrem pelo ⋯ da sprint, no quadro
  abas.innerHTML = ABAS.map((a) => '<a href="#' + a[0] + '">' + esc(a[1]) + "</a>").join("");
  abas.hidden = false;
  let atual = null;
  function ir() {
    const pedida = location.hash.slice(1), id = ABAS.some(([x]) => x === pedida) ? pedida : "quadro", rolagem = id === atual ? telas.scrollTop : 0;
    atual = id;
    raiz.dataset.tela = id;
    for (const a of abas.querySelectorAll("a")) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    onde.firstChild.textContent = titulo(id);
    tituloAtual = titulo(id);
    telas.innerHTML = id === "quadro" ? "" : '<section class="tela" data-t="' + id + '" aria-label="' + esc(titulo(id)) + '">' + TELA[id]() + "</section>";
    ajustarGraficos();
    telas.scrollTop = rolagem;
    if (id === "roadmap" && window.sabiaGantt) window.sabiaGantt.ligar(telas);
    // o grafo das precedências fica recolhido e só se desenha ao abrir
    const gf = telas.querySelector("[data-grafo]");
    if (gf && window.sabiaGrafo) gf.closest("details").addEventListener("toggle", () => window.sabiaGrafo.ligar(gf, DOC.precedencias, { pl, dia, elo: (x) => elo(x), situacao }), { once: true });
    if (id === "entregas" && telas.querySelector("[data-conta-e]")) filtrarEntregas();
  }
  // o filtro de uma tela: esconde as linhas (`data-filtra`) sem o texto e diz quantas ficaram
  // os botões de filtro (tela Backlog) somam à busca: a situação (aberto, fechado, urgente) e o tipo; dois de tipo valem um ou outro
  function filtrar(campo) {
    // `tag:<tag>` na busca filtra pela tag (várias somam: o item com qualquer delas); o resto é o texto
    const partes = campo.value.trim().toLowerCase().split(/\s+/).filter(Boolean), comTag = partes.filter((p) => p.startsWith("tag:")).map((p) => p.slice(4)).filter(Boolean);
    const q = partes.filter((p) => !p.startsWith("tag:")).join(" "), ls = [...telas.querySelectorAll(campo.dataset.filtra)], conta = telas.querySelector("[data-conta]");
    const on = [...telas.querySelectorAll('.filtro-d[aria-pressed="true"]')].map((b) => b.dataset.f || "req"), tipos = on.filter((f) => f.startsWith("tipo:")).map((f) => f.slice(5));
    const passa = (l) => (!on.includes("aberto") || l.dataset.aberto === "true") && (!on.includes("fechado") || l.dataset.aberto === "false") && (!on.includes("urgente") || l.dataset.urgente === "true") && (!tipos.length || tipos.includes(l.dataset.tipo))
      && (!l.dataset.sit || !filtroReq || filtroReq === l.dataset.sit || (filtroReq === "subir" && l.dataset.subir === "true")) && (!comTag.length || (l.dataset.tags || "").split(" ").some((x) => comTag.includes(x)));
    let vis = 0;
    for (const l of ls) { l.hidden = (Boolean(q) && !l.textContent.toLowerCase().includes(q)) || !passa(l); if (!l.hidden) vis++; }
    if (conta) conta.textContent = q || comTag.length || on.length ? " · " + vis + " de " + ls.length + " no filtro" : "";
  }
  telas.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.filtra) filtrar(e.target); });
  telas.addEventListener("change", (e) => { if (e.target.dataset && e.target.dataset.entregas) filtrarEntregas(); });
  // o filtro da tela Entregas: a release e o tipo somam; a sprint ou a semana sem entrega no filtro some
  function filtrarEntregas() {
    const v = Object.fromEntries([...telas.querySelectorAll("[data-entregas]")].map((x) => [x.dataset.entregas, x.value])), ligado = Boolean(v.r || v.g);
    let blocos = 0, itens = 0;
    for (const b of telas.querySelectorAll(".ent")) {
      let vis = 0;
      for (const ul of b.querySelectorAll("ul[data-g]")) {
        let q = 0;
        for (const li of ul.children) { li.hidden = Boolean((v.g && ul.dataset.g !== v.g) || (v.r && li.dataset.r !== v.r)); if (!li.hidden) q++; }
        ul.hidden = !q; ul.previousElementSibling.hidden = !q; vis += q;
      }
      b.hidden = ligado && !vis;
      if (ligado && vis) b.open = true;
      if (!b.hidden) blocos++;
      itens += vis;
    }
    const U = KB ? "semana" : "sprint";
    // com o filtro ligado, as antigas também aparecem
    const velhas = telas.querySelector(".antigas");
    if (velhas && ligado) velhas.open = true;
    telas.querySelector("[data-conta-e]").textContent = ligado ? pl(itens, "item", "itens") + " em " + pl(blocos, U, U + "s") : "";
  }
  // o gráfico que não saiu na largura da caixa dele (a coluna da aba Migração, a janela que mudou) é redesenhado
  function ajustarGraficos() {
    const troca = (gr, html) => { const t = document.createElement("div"); t.innerHTML = html; const novo = t.querySelector(".burnup"); if (novo) gr.replaceWith(novo); };
    for (const gr of telas.querySelectorAll("[data-burnup],[data-cfd]")) {
      const w = Math.max(640, Math.round(gr.clientWidth || 0));
      if (!gr.clientWidth || !gr.querySelector("svg") || Math.abs(larguraDe(gr) - w) < 4) continue;
      if (gr.dataset.burnup) troca(gr, refazer[gr.dataset.burnup](w)); else troca(gr, cfd());
    }
  }
  const larguraDe = (gr) => gr.querySelector("svg").viewBox.baseVal.width;
  // a dica do burn-up: o período debaixo do ponteiro
  telas.addEventListener("pointermove", (e) => {
    for (const gr of telas.querySelectorAll("[data-burnup]")) dicaDo(gr, DOC[gr.dataset.burnup], e);
  });
  // a dica do fluxo acumulado: o dia debaixo do ponteiro, com as etapas na ordem em que aparecem
  telas.addEventListener("pointermove", (e) => {
    const gr = telas.querySelector("[data-cfd]");
    if (!gr) return;
    const alvo = gr.contains(e.target) && e.target.closest(".alvo"), mira = gr.querySelector(".mira");
    let d = gr.querySelector(".burnup-d");
    if (!alvo) { if (d) d.remove(); mira.style.opacity = 0; return; }
    const p = cfdDias()[Number(alvo.dataset.k)], cx = Number(alvo.dataset.cx), W = larguraDe(gr), x = cx * gr.querySelector("svg").getBoundingClientRect().width / W;
    mira.setAttribute("x1", cx); mira.setAttribute("x2", cx); mira.style.opacity = 1;
    if (!d) { d = document.createElement("div"); d.className = "burnup-d"; gr.append(d); }
    d.innerHTML = "<b>" + dataBr(p.em) + "</b>" + cfdFaixas().reverse().map((f) => '<i style="background:var(--cfd' + f.k + ')"></i>' + esc(f.nome) + ": " + p.v[f.k]).join("<br>");
    d.style.left = Math.max(0, Math.min(gr.clientWidth - d.offsetWidth, cx > W * 0.68 ? x - d.offsetWidth - 14 : x + 14)) + "px";
  });
  telas.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cfd-j],[data-cfd-e]");
    if (!b) return;
    const q = b.dataset.cfdE;
    // a última faixa à vista não se esconde: sobraria um gráfico vazio
    if (!q) cfdJ = b.dataset.cfdJ;
    else if (cfdFora.includes(q)) cfdFora = cfdFora.filter((x) => x !== q);
    else if (cfdFaixas().length > 1) cfdFora = [...cfdFora, q];
    try { localStorage.setItem("sabia-cfd", JSON.stringify({ j: cfdJ, fora: cfdFora })); } catch {}
    const velho = b.closest(".grafico"), novo = document.createElement("div"), aberto = velho.querySelector(".cfd-t")?.open;
    novo.innerHTML = cfd();
    const sec = novo.firstElementChild;
    velho.replaceWith(sec);
    if (aberto) sec.querySelector(".cfd-t").open = true;
    const foco = sec.querySelector(q ? '[data-cfd-e="' + q + '"]' : '[data-cfd-j="' + cfdJ + '"]');
    if (foco) foco.focus();
  });
  function dicaDo(gr, B, e) {
    if (!B) return;
    const alvo = gr.contains(e.target) && e.target.closest(".alvo"), mira = gr.querySelector(".mira");
    let d = gr.querySelector(".burnup-d");
    if (!alvo) { if (d) d.remove(); mira.style.opacity = 0; return; }
    const k = Number(alvo.dataset.k), p = B.pontos[k], conf = p && p.provadas != null, b = conf ? null : planejado(B, p ? p.em : B.periodos[k].fim), cx = Number(alvo.getAttribute("x")) + Number(alvo.getAttribute("width")) / 2;
    mira.setAttribute("x1", cx); mira.setAttribute("x2", cx); mira.style.opacity = 1;
    if (!d) { d = document.createElement("div"); d.className = "burnup-d"; gr.append(d); }
    d.innerHTML = "<b>" + esc(B.periodos[k].longo) + "</b>" + [conf ? "Conferido: " + n(p.pct) + "% (" + p.provadas + " de " + (B.conta === "cenário" ? pl(B.total, "cenário", "cenários") : pl(B.total, "regra", "regras")) + ")" : p ? "Feito: " + n(p.pct) + "% (" + p.feitos + " de " + p.escopo + ")" : "", b != null ? "Planejado: " + Math.round(b) + "%" : "", p && k && p.entraram > 0 ? (p.entraram === 1 ? "Entrou 1 item" : "Entraram " + p.entraram + " itens") : "", p && k && p.entraram < 0 ? (p.entraram === -1 ? "Saiu 1 item" : "Saíram " + -p.entraram + " itens") : ""].filter(Boolean).join("<br>");
    const W = larguraDe(gr), x = cx * gr.querySelector("svg").getBoundingClientRect().width / W;
    d.style.left = (cx > W * 0.68 ? x - d.offsetWidth - 14 : x + 14) + "px";
  }
  telas.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".arvore button[data-doc]");
    // o "ver a lista" dos requisitos abre a subaba deles
    if (e.target.closest && e.target.closest("[data-ver-req]")) subBacklog = "requisitos";
    // a árvore das atas (tela Backlog) troca a ata desenhada ao lado
    if (b) { docAberto = b.dataset.doc; ir(); }
    // as subabas do Backlog: itens, atas e glossário
    const vr = e.target.closest && e.target.closest("[data-vista-r]");
    if (vr) { vistaR = vr.dataset.vistaR; try { localStorage.setItem("sabia-roadmap", vistaR); } catch {} ir(); return; }
    const sb = e.target.closest && e.target.closest(".sub-abas button[data-sub]");
    if (sb) { subBacklog = sb.dataset.sub; ir(); return; }
    // os totais dos requisitos: um por vez; o das fatias sem requisito troca a tabela
    const rq = e.target.closest && e.target.closest("[data-req]");
    if (rq) { const k = rq.dataset.req, busca = telas.querySelector(".busca[data-filtra]").value; filtroReq = filtroReq === k ? null : k; ir(); const c = telas.querySelector(".busca[data-filtra]"); c.value = busca; filtrar(c); telas.querySelector('[data-req="' + k + '"]').focus(); return; }
    const f = e.target.closest && e.target.closest(".filtro-d"), campo = telas.querySelector(".busca[data-filtra]");
    // o chip da tag na tabela do backlog filtra por ela
    const tb = e.target.closest && e.target.closest(".tag-b");
    if (tb && campo) { campo.value = "tag:" + tb.textContent; filtrar(campo); return; }
    if (f) { f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") !== "true")); if (campo) filtrar(campo); }
    // o "De onde vem" fecha ao clicar fora dele
    for (const d of telas.querySelectorAll(".fonte-btn[open]")) if (!d.contains(e.target)) d.open = false;
  });
  addEventListener("hashchange", ir);
  // a janela mudou de largura: só os gráficos se redesenham; o que está aberto ou filtrado fica como está
  let espera = null;
  addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(ajustarGraficos, 150); });
  ir();
}

/** As telas que o projeto tem, na ordem das abas (`[id, nome]`): as mesmas no painel e nas páginas da review e da
 *  retrospectiva. Vai também no texto da página, com o cliente. */
export function telasDe(doc) {
  const tem = { entregas: doc?.entregas || doc?.metricas, roadmap: doc?.roadmap || doc?.burnup || doc?.conferencia, backlog: doc?.indice };
  return [["entregas", "Entregas"], ["roadmap", "Roadmap"], ["migracao", doc?.migracao?.tipo === "atualização" ? "Atualização" : "Migração"], ["equipe", "Equipe"], ["backlog", "Backlog"], ["regras", "Lições aprendidas"], ["acordos", "Acordos"], ["projeto", "Projeto"]].filter(([id]) => (id in tem ? tem[id] : doc?.[id]));
}
