// `sabia painel`: o quadro Kanban do projeto numa página local. A página desenha só o que a `sabia status` gera
// (a seção `quadro`: colunas, cards, WIP e alertas); o tema é o do site (paletas Sóbria - Sabiá e Sabiá, modo
// claro/escuro). Quem reordena, renomeia ou oculta colunas na página copia o JSON para o CONFIG_KANBAN do projeto.
// Servidor node:http sem dependências: cada carga da página lê o projeto de novo; ao fechar, a página avisa.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { CSS_TELAS, telasCliente, telasDe } from "./telas.mjs";
import { CSS_GANTT, scriptDoGantt } from "./gantt.mjs";
import { CSS_GRAFO, scriptDoGrafo } from "./grafo.mjs";
import { ID_FONTE } from "./equipes.mjs";
import { clienteTransicoes } from "./transicoes.mjs";
import { scriptDasTags } from "./tags.mjs";

// As portas são fixas para o navegador guardar o tema e o rascunho (o localStorage é por origem). A da rede (--rede) é
// outra, a 4780: é a que a regra de firewall e o encaminhamento do WSL2 liberam, e o painel só local não a ocupa.
const PORTA = 4790, PORTA_REDE = 4780;
const LOCAIS = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];

export const CSS = `
/* Os tons do Sabiá (tema.css do site) em quatro superfícies, da mais funda à mais alta: página, mesa do quadro, raia e
   card. Quem separa uma da outra é a cor; o card tem a única sombra, e não há contorno. */
:root{
  --pagina:#FFFFFF; --mesa:#F1F5F6; --raia:#E2E9EB; --card:#FFFFFF; --suave:#E9EFF1; --suave-h:#D9E2E5;
  --ink:#38494D; --title:#023047; --muted:#55696E;
  --brand:#1A8BA6; --blue:#187F97; --navy:#023047; --cyan:#8ECAE6; --lime:#FFB703; --green:#219EBC; --orange:#D46A00; --teal:#63787D; --yellow:#FFB703;
  /* o sublinhado da aba ativa: o amarelo do Sabiá mais fundo, para se ver no branco (o botão "+ Novo item" segue amarelo) */
  --aba-ativa:#B57B00;
  --critico:#C9403C; --atencao:#C98A00; --epico:#023047; --sust:#63787D;
  --sombra:0 1px 2px rgba(2,48,71,.16); --overlay:0 8px 24px rgba(2,48,71,.2);
  --poco:color-mix(in srgb,var(--brand) 22%,var(--mesa)); --poco-sombra:inset 0 2px 5px rgba(2,48,71,.18);
  --r:10px; --r-sm:6px;
  --display:"SF UI Display",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --body:"SF UI Text",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --mono:"SF Mono",Monaco,Inconsolata,"Fira Mono","Droid Sans Mono","Source Code Pro",monospace;
}
:root[data-modo="escuro"]{
  color-scheme:dark;
  --pagina:#1F1F21; --mesa:#151617; --raia:#232427; --card:#303236; --suave:#2B2C2F; --suave-h:#393B3F;
  --ink:#CECFD2; --title:#ECEEF0; --muted:#A1A5AB; --blue:#5AB4D6;
  /* no escuro, os tons claros do Sabiá já contrastam com o card: a laranja, o azul da fatia e o sublinhado ficam como eram */
  --brand:#219EBC; --orange:#FB8500; --aba-ativa:#FFB703;
  --critico:#F0706B; --atencao:#E0A100; --epico:#6FA8C8; --sust:#93A7AC;
  --sombra:0 0 0 transparent; --overlay:0 8px 24px rgba(0,0,0,.55);
  --poco:color-mix(in srgb,var(--brand) 17%,var(--mesa)); --poco-sombra:inset 0 2px 6px rgba(0,0,0,.5);
}
*{box-sizing:border-box}
html{height:100%}
body{margin:0;display:flex;flex-direction:column;height:100dvh;overflow:hidden;background:var(--pagina);color:var(--ink);font:400 14px/20px var(--body)}
h1,h2,h3,p{margin:0}
h1,h2,h3{font-family:var(--display);font-weight:600;letter-spacing:0;color:var(--title)}
button,input,select{font:inherit;color:inherit}
button,select,summary{cursor:pointer}
a{color:var(--blue);text-underline-offset:2px}
code{font:500 12px/16px var(--mono);background:var(--suave);color:var(--title);padding:1px 5px;border-radius:4px}
:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
::selection{background:color-mix(in srgb,var(--brand) 30%,transparent)}
*{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--muted) 45%,transparent) transparent}
[hidden]{display:none!important}
svg.i{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* topo: a marca, a versão, a sprint e os controles de tema do site */
.top{display:flex;align-items:center;gap:14px;padding:10px 20px}
[data-paleta] .top{background:linear-gradient(90deg,var(--cyan) 0 14.29%,var(--lime) 0 28.57%,var(--brand) 0 42.86%,var(--navy) 0 57.14%,var(--green) 0 71.43%,var(--orange) 0 85.71%,var(--teal) 0) bottom/100% 4px no-repeat;padding-bottom:14px}
.brand{display:inline-flex;align-items:center;gap:10px;font:600 20px/1 var(--display);color:var(--title)}
.ave{width:32px;height:32px;flex:none}
.ver{font:600 12px/1 var(--mono);color:var(--muted)}
.onde{font:600 14px/20px var(--display);color:var(--title);white-space:nowrap}
.onde span{font:400 13px/20px var(--body);color:var(--muted);margin-left:6px}
/* o tipo do projeto: o modo, o escopo e o prazo; o clique leva à tela Projeto, que explica */
.tipo-p{display:inline-flex;align-items:center;height:26px;padding:0 12px;border-radius:999px;background:var(--suave);color:var(--title);font:600 12px/1 var(--body);text-decoration:none;white-space:nowrap}
.tipo-p:hover{background:var(--suave-h)}
.tipo-p span{margin-left:4px;font-weight:400;color:var(--muted)}
.campo{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--muted)}
select{height:32px;padding:0 8px;border:0;border-radius:var(--r-sm);background:var(--suave);color:var(--title);font-weight:600;font-size:13px}
select:hover{background:var(--suave-h)}
.tema{display:flex;align-items:center;gap:8px;margin-left:auto}
.tema svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tema-btn{display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:var(--r-sm);background:var(--suave);color:var(--ink)}
.tema-btn:hover{background:var(--suave-h);color:var(--title)}
.modo-sw{position:relative;width:64px;height:34px;padding:0;border:0;border-radius:999px;background:var(--suave);color:var(--muted)}
.modo-sw .trilha{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 9px}
.modo-sw .botao{position:absolute;top:4px;left:4px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--card);color:var(--atencao);box-shadow:var(--sombra);transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.modo-sw .botao svg{grid-area:1/1;width:16px;height:16px}
.modo-sw .botao .lua,.modo-sw[aria-checked="true"] .botao .sol{display:none}
.modo-sw[aria-checked="true"] .botao .lua{display:block}
.modo-sw[aria-checked="true"] .botao{transform:translateX(30px);color:var(--blue)}
[popover]{position:fixed;inset:auto;margin:0;padding:4px;min-width:180px;border:0;border-radius:var(--r);background:var(--card);color:var(--ink);box-shadow:var(--overlay)}
[popover] button{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:var(--r-sm);background:none;font:400 14px/20px var(--body);text-align:left}
[popover] button:hover{background:var(--suave)}
#sprint-menu a{display:block;padding:8px 10px;border-radius:var(--r-sm);font:400 14px/20px var(--body);color:var(--ink);text-decoration:none;white-space:nowrap}
#sprint-menu a:hover{background:var(--suave)}
#temas button svg{display:none;margin-left:auto;width:16px;height:16px}
#temas button[aria-checked="true"]{font-weight:600;color:var(--title)}
#temas button[aria-checked="true"] svg{display:block}
#temas i{width:16px;height:16px;border-radius:50%;flex:none}
#temas i.sobria-sabia{background:linear-gradient(135deg,#F0F8F9 50%,#023047 50%)}
#temas i.sabia{background:linear-gradient(135deg,#187F97 50%,#FFB703 50%)}

/* a sprint escolhida e os alertas do quadro: uma linha, a bolinha dá o nível */
.ciclo{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 18px;padding:6px 20px 0;font-size:13px}
.ciclo .quando{color:var(--muted);font-variant-numeric:tabular-nums}
.ciclo .meta b{color:var(--title);font-weight:600}
.ciclo ul{display:contents;list-style:none}
.ciclo li{display:inline-flex;align-items:baseline;gap:6px;color:var(--title);font-weight:500}
.ponto{display:inline-block;flex:none;width:9px;height:9px;border-radius:50%;background:var(--cor)}
.critico{--cor:var(--critico)}
.atencao{--cor:var(--atencao)}
.ponto.ok{--cor:#2E9E5B}
.farol{display:inline-flex;margin-right:6px;vertical-align:middle}

/* a barra: vista, tipos (legenda e filtro), busca e a configuração das colunas */
.barra{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;padding:10px 20px 12px}
.seg{display:inline-flex;padding:3px;border-radius:8px;background:var(--suave)}
.seg button{border:0;border-radius:var(--r-sm);background:none;padding:4px 12px;font:500 13px/18px var(--body);color:var(--muted)}
.seg button[aria-pressed="true"]{background:var(--card);color:var(--title);box-shadow:var(--sombra)}
[data-modo="escuro"] .seg button[aria-pressed="true"]{background:var(--suave-h)}
.chips{display:flex;flex-wrap:wrap;gap:2px}
.filtro{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border:0;border-radius:var(--r-sm);background:none;font:500 13px/1 var(--body);color:var(--title);white-space:nowrap}
.filtro:hover{background:var(--suave)}
.filtro i{width:10px;height:10px;border-radius:3px;background:var(--tipo)}
.filtro.so i{background:var(--cor)}
.filtro.so i{border-radius:50%}
.filtro:not(.so)[aria-pressed="false"],.filtro.so[aria-pressed="true"]{color:var(--muted)}
.filtro:not(.so)[aria-pressed="false"] i{background:none;box-shadow:inset 0 0 0 1.5px var(--muted)}
/* o Só com aviso alterna como os de tipo: cheio no estado em que a página abre, vazado depois do clique (o filtro ligado) */
.filtro.so[aria-pressed="true"] i{background:none;box-shadow:inset 0 0 0 1.5px var(--cor)}
.filtro b{font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
.busca{height:32px;width:280px;max-width:100%;padding:0 10px;border:0;border-radius:var(--r-sm);background:var(--suave);color:var(--title)}
.busca::placeholder{color:var(--muted)}
.btn{height:32px;padding:0 12px;border:0;border-radius:var(--r-sm);background:var(--suave);font:500 13px/1 var(--body);color:var(--title);white-space:nowrap}
.btn:hover{background:var(--suave-h)}
.btn.pri{background:var(--yellow);color:#022338;font-weight:600}
.btn.pri:hover{background:#FFC533}
.config{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-left:auto}
.config p{font-size:13px;color:var(--title)}

/* a mesa: o quadro ocupa o que sobra da janela; cada raia vai até o fundo e rola por dentro */
.mesa{flex:1;min-height:0;display:flex;background:var(--mesa)}
.quadro{flex:1;min-width:0;display:flex;align-items:stretch;gap:10px;padding:12px 20px;overflow:auto hidden}
.coluna{flex:0 0 272px;width:272px;display:flex;flex-direction:column;min-height:0;border-radius:var(--r);background:var(--raia)}
.cab{flex:none;display:flex;align-items:center;gap:8px;padding:8px 6px 6px 12px;cursor:grab}
.cab h2{flex:0 1 auto;min-width:0;font-size:13px;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.conta{font:500 12px/20px var(--body);color:var(--muted);font-variant-numeric:tabular-nums}
.wip{display:inline-flex;align-items:center;gap:5px;font:500 12px/20px var(--body);color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
.wip.estourado{color:var(--title);font-weight:600}
.menu-btn{flex:none;display:grid;place-items:center;width:28px;height:28px;margin-left:auto;padding:0;border:0;border-radius:var(--r-sm);background:none;color:var(--muted)}
.menu-btn:hover{background:color-mix(in srgb,var(--muted) 18%,transparent);color:var(--title)}
.renomear{flex:1;min-width:0;height:26px;padding:0 6px;border:0;outline:2px solid var(--blue);border-radius:4px;background:var(--card);font:600 13px/20px var(--display);color:var(--title)}
.cartoes{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:2px 8px 10px}
.vazia{padding:2px 4px;color:var(--muted);font-size:13px}
.indo{opacity:.45}
.solta-e{box-shadow:-3px 0 0 var(--blue)}
.solta-d{box-shadow:3px 0 0 var(--blue)}

/* o em andamento aberto: um poço em baixo-relevo, até o fundo, com as raias dele dentro; recolhido, é uma raia como as outras */
.grupo{flex:0 0 auto;display:flex;flex-direction:column;min-height:0;padding:0 8px 8px;border-radius:calc(var(--r) + 2px);background:var(--poco);box-shadow:var(--poco-sombra)}
.grupo>.cab{padding:8px 0 6px 2px}
.grupo>.cab h2{font-size:14px}
.grupo-colunas{flex:1;min-height:0;display:flex;gap:8px}
.grupo.recolhido{flex-basis:272px;width:272px;padding:0;border-radius:var(--r);background:var(--raia);box-shadow:none}
.grupo.recolhido>.cab{gap:6px;padding:8px 6px 6px 6px}
/* a cor da raia: uma lista fixa de nomes (CORES do status.mjs), cada um com o tom do claro e o do escuro; entra suave
   no fundo da raia e do grupo aberto. O grupo recolhido fica liso, com uma faixa no alto na cor do fundo do aberto */
:root{--cor-violeta:#7A5CC2;--cor-verde:#2E8B57;--cor-azul:#219EBC;--cor-marinho:#023047;--cor-ceu:#5FB4DC;--cor-amarelo:#FFB703;--cor-laranja:#FB8500;--cor-rosa:#C2477A;--cor-cinza:#63787D;--cor-turquesa:#1FA39A;--cor-indigo:#4F5BD5;--cor-vinho:#8E2F4F;--cor-oliva:#7C8B2E;--cor-areia:#B08D57}
:root[data-modo="escuro"]{--cor-violeta:#A892E8;--cor-verde:#5CC08B;--cor-azul:#5AB4D6;--cor-marinho:#6FA8C8;--cor-ceu:#8ECAE6;--cor-rosa:#E57FA8;--cor-cinza:#93A7AC;--cor-turquesa:#4FC9BF;--cor-indigo:#8F98F0;--cor-vinho:#D06A8C;--cor-oliva:#B3C25A;--cor-areia:#D4B483}
[data-cor="violeta"]{--c:var(--cor-violeta)}[data-cor="verde"]{--c:var(--cor-verde)}[data-cor="azul"]{--c:var(--cor-azul)}[data-cor="marinho"]{--c:var(--cor-marinho)}[data-cor="ceu"]{--c:var(--cor-ceu)}[data-cor="amarelo"]{--c:var(--cor-amarelo)}[data-cor="laranja"]{--c:var(--cor-laranja)}[data-cor="rosa"]{--c:var(--cor-rosa)}[data-cor="cinza"]{--c:var(--cor-cinza)}[data-cor="turquesa"]{--c:var(--cor-turquesa)}[data-cor="indigo"]{--c:var(--cor-indigo)}[data-cor="vinho"]{--c:var(--cor-vinho)}[data-cor="oliva"]{--c:var(--cor-oliva)}[data-cor="areia"]{--c:var(--cor-areia)}
.coluna[data-cor]{background:color-mix(in srgb,var(--c) 15%,var(--raia))}
.grupo[data-cor]{background:color-mix(in srgb,var(--c) 15%,var(--mesa))}
.grupo.recolhido[data-cor]{background:var(--raia);box-shadow:inset 0 4px 0 color-mix(in srgb,var(--c) 15%,var(--mesa))}
.cor-btn{flex:none;width:14px;height:14px;margin-left:auto;padding:0;border:0;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--title) 28%,transparent),0 0 0 2px var(--card)}
.cor-btn+.menu-btn{margin-left:4px}
:is(.coluna,.grupo):not([data-cor])>.cab .cor-btn{background:repeating-linear-gradient(45deg,var(--suave-h) 0 3px,var(--card) 3px 6px)}
.coluna:not([data-cor])>.cab .cor-btn{opacity:0}
.coluna:hover>.cab .cor-btn,.cor-btn:focus-visible{opacity:1}
.cor-btn:hover{transform:scale(1.15)}
#cores-menu{width:212px;max-height:calc(100dvh - 80px);overflow-y:auto}
#cores-menu h3{padding:2px 10px 6px;font:600 12px/16px var(--body);color:var(--muted)}
#cores-menu button{padding:6px 10px;font-size:13px}
#cores-menu button i{flex:none;width:16px;height:16px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--title) 22%,transparent)}
#cores-menu button[data-cor="nenhuma"] i{background:repeating-linear-gradient(45deg,var(--suave-h) 0 3px,var(--card) 3px 6px)}
#cores-menu button[aria-checked="true"]{background:var(--suave);font-weight:600}
#cores-menu small{margin-left:auto;color:var(--muted);font-weight:400}
.parecidos{margin:-4px 0 0;padding-left:18px;font-size:12px;line-height:17px;color:var(--muted)}
.grupo.solta-e{box-shadow:-3px 0 0 var(--blue)}
.grupo.solta-d{box-shadow:3px 0 0 var(--blue)}
.dobra{flex:none;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:var(--r-sm);background:none;color:var(--title)}
.dobra:hover{background:color-mix(in srgb,var(--title) 10%,transparent)}
.dobra svg{transition:transform .18s cubic-bezier(.2,.8,.2,1)}
.dobra[aria-expanded="false"] svg{transform:rotate(-90deg)}

/* o card, como as etapas do site: na Sóbria, branco com o filete do tipo em cima; na Sabiá, o cabeçalho na cor
   do tipo clareada, com o texto escuro por cima */
.cartao,.filtro,td{--tipo:var(--muted)}
[data-tipo="fatia"]{--tipo:var(--brand)}
[data-tipo="bug"]{--tipo:var(--orange)}
[data-tipo="épico"]{--tipo:var(--epico)}
[data-tipo="sustentação"]{--tipo:var(--sust)}
.cartao{flex:none;border-radius:8px;background:var(--card);box-shadow:var(--sombra),inset 0 3px 0 var(--tipo);overflow:hidden}
.chapeu{display:flex;align-items:center;gap:8px;padding:12px 12px 0;font-size:12px;line-height:16px}
.chapeu .id{font:600 12px/16px var(--mono);color:var(--title)}
.chapeu .tipo{font-weight:600;color:color-mix(in srgb,var(--tipo) 60%,var(--title))}
.chapeu .ponto{box-shadow:0 0 0 2px var(--card)}
[data-paleta] .cartao{box-shadow:var(--sombra)}
[data-paleta] .chapeu{padding:7px 12px;background:color-mix(in srgb,var(--tipo) 42%,#fff);color:#022338}
[data-paleta][data-modo="escuro"] .chapeu{background:color-mix(in srgb,var(--tipo) 46%,var(--card));color:#fff}
[data-paleta] .chapeu :is(.id,.tipo){color:inherit}
.corpo{padding:7px 12px 11px}
.corpo h3{font-size:14px;line-height:20px;overflow-wrap:anywhere}
.semtitulo{color:var(--muted);font-weight:400}
.quem{display:flex;align-items:center;gap:7px;margin-top:8px;font-size:13px;line-height:18px;color:var(--ink)}
.quem i{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--suave);color:var(--title);font:600 10px/1 var(--display);font-style:normal}
.quem.sem{color:var(--muted)}
.quem span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.situ{flex:none;margin-left:auto;padding:1px 7px;border-radius:999px;background:var(--suave);font:500 12px/16px var(--body);color:var(--title);white-space:nowrap}
.motivo{margin-top:6px;font-size:13px;line-height:18px;color:var(--ink)}
.tags-c{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.tag{display:inline-flex;align-items:center;height:20px;padding:0 7px;border:0;border-radius:10px;background:var(--suave);font:500 11px/1 var(--body);color:var(--title);white-space:nowrap;cursor:pointer}
.tag:hover{background:var(--suave-h)}
.tag.mais{background:none;color:var(--muted);cursor:default}
.rel-b{display:inline-flex;align-items:center;gap:4px;margin-left:2px;font:500 11.5px/16px var(--body);color:var(--muted);white-space:nowrap}
.rel-b svg{flex:none;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linejoin:round;stroke-linecap:round}
.rel-b.ag{color:var(--blue);font-weight:600}
.rel-b:is(.ag,.ok) .p{fill:currentColor}
#rel-menu{min-width:200px}
#rel-menu label{display:flex;align-items:center;gap:8px;padding:6px 10px;font:400 14px/20px var(--body)}
#rel-menu label small{margin-left:auto;color:var(--muted)}
#rel-menu label.rel-sub{padding-left:28px}
.tag.ligada{box-shadow:inset 0 0 0 1.5px var(--title)}
[data-sem-tags] :is(.tags-c,.col-tags){display:none}
.chk{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 8px;font:500 13px/1 var(--body);color:var(--title);white-space:nowrap;cursor:pointer}
#tags-menu{min-width:260px;max-height:60vh;overflow:auto}
#tags-menu label{display:flex;align-items:center;gap:8px;padding:6px 10px;font:400 14px/20px var(--body)}
#tags-menu label b{margin-left:auto;font-weight:500;color:var(--muted);font-variant-numeric:tabular-nums}
#tags-menu h3{padding:8px 10px 4px;font:600 12px/16px var(--body);color:var(--muted)}
#tags-menu .par{display:flex;align-items:center;gap:6px;padding:4px 10px;font-size:13px}
#tags-menu .par button{width:auto;margin-left:auto;padding:2px 8px;background:var(--suave)}
#tags-menu .vazio{padding:8px 10px;color:var(--muted);font-size:13px}
.parece-tag{margin:4px 0 0;padding:0;list-style:none;font-size:13px;color:var(--title)}
.parece-tag li{margin:4px 0}
.parece-tag button{border:0;border-radius:var(--r-sm);background:var(--suave);padding:2px 8px;font:500 13px/18px var(--body);color:var(--title);cursor:pointer}
.parece-tag small{color:var(--muted)}
.dados{margin-top:6px;font-size:12px;line-height:18px;color:var(--muted);font-variant-numeric:tabular-nums}
.avisos{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:3px}
.avisos li{display:flex;align-items:baseline;gap:7px;font-size:12px;line-height:17px;color:var(--title)}
.avisos .ponto{width:7px;height:7px;transform:translateY(-1px)}

/* a lista: uma tabela por sprint, da aberta para a primeira, e a do backlog */
.lista{flex:1;min-width:0;overflow:auto;padding:12px 20px 20px}
.bloco{margin:0 0 14px;border-radius:var(--r);background:var(--raia)}
.bloco summary svg{align-self:center;color:var(--title);transition:transform .18s cubic-bezier(.2,.8,.2,1)}
.bloco:not([open]) summary svg{transform:rotate(-90deg)}
.bloco summary{display:flex;align-items:baseline;gap:10px;padding:10px 14px;list-style:none}
.bloco summary::-webkit-details-marker{display:none}
.bloco summary h2{font-size:14px;line-height:20px}
.bloco summary span{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.rola{margin:0 8px 8px;border-radius:8px;background:var(--card);overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px;line-height:18px;font-variant-numeric:tabular-nums}
th{padding:8px 12px;text-align:left;font-weight:600;font-size:12px;color:var(--muted);white-space:nowrap}
td{padding:8px 12px;vertical-align:top;border-top:1px solid var(--mesa)}
td.id{font:600 12px/18px var(--mono);color:var(--title);white-space:nowrap}
td.tit{min-width:240px;color:var(--title);font-weight:500}
td.nw{white-space:nowrap}
td .t{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:3px;background:var(--tipo)}
td .ponto{margin-right:6px}
.nada{padding:10px 14px 14px;color:var(--muted);font-size:13px}

/* o que o quadro grava: o botão de ações do card, a raia que recebe o card e o modal de confirmação */
.cartao[draggable="true"]{cursor:grab}
.card-btn{flex:none;display:grid;place-items:center;width:24px;height:24px;margin:-4px -6px -4px 0;padding:0;border:0;border-radius:var(--r-sm);background:none;color:inherit;opacity:.75}
.card-btn:hover{background:color-mix(in srgb,currentColor 14%,transparent);opacity:1}
.chapeu .ponto,.chapeu .card-btn{margin-left:auto}
.chapeu .com-n{display:inline-flex;align-items:center;gap:3px;margin-left:auto;font:600 12px/16px var(--body);color:inherit;opacity:.8;text-decoration:none;font-variant-numeric:tabular-nums}
.chapeu .com-n:hover{opacity:1}
.chapeu .com-n svg.i{width:14px;height:14px}
.chapeu .com-n .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.chapeu .com-n~:is(.ponto,.card-btn){margin-left:0}
.chapeu .ponto+.card-btn{margin-left:4px}
.alvo{box-shadow:inset 0 0 0 2px var(--blue)}
.antes-de{box-shadow:var(--sombra),0 -3px 0 var(--blue)}
#gravacao{font-size:13px;color:var(--muted);white-space:nowrap}
dialog{width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:0;border:0;border-radius:12px;background:var(--card);color:var(--ink);box-shadow:var(--overlay);overflow:auto}
dialog::backdrop{background:rgba(2,24,36,.45)}
dialog form{display:grid;gap:12px;padding:20px}
dialog h2{font-size:17px;line-height:24px}
dialog .sub{color:var(--muted);font-size:13px;margin-top:-8px}
dialog label{display:grid;gap:4px;font-size:13px;font-weight:500;color:var(--title)}
dialog label.linha{display:flex;align-items:flex-start;gap:8px;font-weight:400;color:var(--ink)}
dialog :is(input[type="text"],input[type="date"],textarea,select){width:100%;padding:8px 10px;border:0;border-radius:var(--r-sm);background:var(--suave);color:var(--title);font:400 14px/20px var(--body)}
dialog select{height:36px;font-weight:400}
dialog textarea{min-height:64px;resize:vertical}
dialog .erro{color:var(--critico);font-size:13px;font-weight:500}
dialog .nota{font-size:13px;color:var(--muted)}
dialog .botoes{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
dialog ul{margin:0;padding-left:18px;font-size:13px}
/* o item novo: o tipo em botões, quem pediu, o urgente e os detalhes opcionais */
dialog.largo{width:min(840px,calc(100vw - 32px))}
dialog [hidden]{display:none!important}
dialog label small,dialog legend small{font-weight:400;color:var(--muted)}
.novo-item .tipos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.novo-item .tipos button{display:flex;align-items:center;justify-content:center;gap:8px;height:36px;border:0;border-radius:var(--r-sm);background:var(--suave);font:500 13px/1 var(--body);color:var(--title)}
.novo-item .tipos button[aria-checked="true"]{background:var(--card);box-shadow:inset 0 0 0 2px var(--tipo);font-weight:600}
.novo-item .tipos .t{display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--tipo)}
.novo-item .dois{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.novo-item .dois.centro{align-items:stretch}
.novo-item .dois.centro>*{align-content:center}
.novo-item .dois.centro .quem-p{padding:12px;border-radius:var(--r);background:var(--mesa);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--title) 10%,transparent)}
.novo-item .dois.centro .quem-p legend{float:left;width:100%}
.novo-item .linha-tit{display:grid;grid-template-columns:1fr;gap:12px}
.novo-item .linha-tit.com-cat{grid-template-columns:minmax(200px,1fr) 2fr}
.novo-item textarea{min-height:0;resize:vertical}
.novo-item .quem-p{display:grid;gap:6px;margin:0;padding:0;border:0;min-width:0}
.novo-item .quem-p legend{padding:0;margin-bottom:4px;font-size:13px;font-weight:500;color:var(--title)}
.novo-item .seg-q{display:inline-flex;justify-self:start;padding:3px;border-radius:8px;background:var(--suave)}
.novo-item .seg-q button{border:0;border-radius:var(--r-sm);background:none;padding:4px 12px;font:500 13px/18px var(--body);color:var(--muted)}
.novo-item .seg-q button[aria-pressed="true"]{background:var(--card);color:var(--title);box-shadow:var(--sombra)}
.novo-item .ajuda{font-size:12px;color:var(--muted)}
.novo-item .urgente{display:grid;gap:10px;padding:12px;border-radius:var(--r);background:color-mix(in srgb,var(--critico) 7%,var(--card));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--critico) 22%,transparent)}
.novo-item .sw{display:flex;align-items:center;gap:10px;cursor:pointer}
.novo-item .sw input{position:absolute;opacity:0;pointer-events:none}
.novo-item .sw .trilho{position:relative;flex:none;width:38px;height:22px;border-radius:999px;background:var(--suave-h);transition:background .15s}
.novo-item .sw .trilho i{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--card);box-shadow:var(--sombra);transition:transform .15s}
.novo-item .sw input:checked+.trilho{background:color-mix(in srgb,var(--critico) 85%,var(--title))}
.novo-item .sw input:checked+.trilho i{transform:translateX(16px)}
.novo-item .sw input:focus-visible+.trilho{outline:2px solid var(--blue);outline-offset:2px}
.novo-item .sw b{display:block;font-size:14px;color:var(--title)}
.novo-item .sw small{display:block;font-weight:400;font-size:12px;color:var(--muted)}
.novo-item .aviso{display:flex;align-items:baseline;font-size:12px;line-height:17px;color:var(--title)}
.novo-item .ponto{display:inline-block;flex:none;width:8px;height:8px;margin-right:8px;border-radius:50%;background:var(--cor)}
.novo-item .ponto.critico{--cor:var(--critico)}.novo-item .ponto.atencao{--cor:var(--atencao)}
.novo-item .mais{border-radius:var(--r);background:var(--mesa);padding:0 12px}
.novo-item .mais summary{padding:10px 0;font:600 13px/18px var(--body);color:var(--title);cursor:pointer}
.novo-item .mais summary small{font-weight:400;color:var(--muted);margin-left:6px}
.novo-item .mais .dois{padding-bottom:12px}
.novo-item .mais>label{padding-bottom:12px}
@media (max-width:640px){.novo-item .tipos{grid-template-columns:1fr 1fr}.novo-item :is(.dois,.linha-tit.com-cat){grid-template-columns:1fr}}

.rodape{display:flex;gap:6px 16px;flex-wrap:wrap;padding:7px 20px;color:var(--muted);font-size:12px;line-height:16px}
.fora{position:fixed;inset:0;z-index:9;display:grid;place-content:center;gap:8px;text-align:center;padding:24px;background:var(--pagina)}
.fora h1{font-size:20px;line-height:28px}
@media (max-width:820px){.top,.ciclo,.barra,.rodape{padding-inline:12px}.top{flex-wrap:wrap}.quadro,.lista{padding-inline:12px}.ver,.onde span{display:none}.busca{width:100%}.config{margin-left:0}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

// O tema antes do paint, com o mesmo contrato do tema.js do site (localStorage: sabia-paleta, sabia-modo).
export function tema() {
  const root = document.documentElement, SO = matchMedia("(prefers-color-scheme: dark)");
  const ler = (k) => { try { return localStorage.getItem("sabia-" + k); } catch { return null; } };
  const doSistema = () => (SO.matches ? "escuro" : "claro");
  let paleta = ler("paleta") === "sabia" ? "sabia" : "sobria-sabia", modo = ["claro", "escuro"].includes(ler("modo")) ? ler("modo") : doSistema();
  function aplicarPaleta(x) {
    paleta = x;
    if (x === "sabia") { root.removeAttribute("data-sobria"); root.setAttribute("data-paleta", "sabia"); }
    else { root.removeAttribute("data-paleta"); root.setAttribute("data-sobria", x); }
    document.querySelectorAll("#temas [data-v]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === x)));
  }
  function aplicarModo(x) {
    modo = x;
    if (x === "escuro") root.setAttribute("data-modo", "escuro"); else root.removeAttribute("data-modo");
    document.querySelector(".modo-sw")?.setAttribute("aria-checked", String(x === "escuro"));
  }
  aplicarPaleta(paleta); aplicarModo(modo);
  SO.addEventListener("change", () => { if (!ler("modo")) aplicarModo(doSistema()); });
  document.addEventListener("DOMContentLoaded", () => {
    const m = document.getElementById("temas"), btn = document.querySelector(".tema-btn");
    m.addEventListener("beforetoggle", (e) => {
      if (e.newState !== "open") return;
      const r = btn.getBoundingClientRect();
      m.style.top = r.bottom + 6 + "px"; m.style.left = "auto"; m.style.right = document.documentElement.clientWidth - r.right + "px";
    });
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]");
      if (b) { aplicarPaleta(b.dataset.v); try { localStorage.setItem("sabia-paleta", paleta); } catch {} m.hidePopover(); }
    });
    document.querySelector(".modo-sw").addEventListener("click", () => {
      aplicarModo(modo === "escuro" ? "claro" : "escuro");
      // voltar ao modo do sistema apaga a escolha: a página torna a segui-lo
      try { if (modo === doSistema()) localStorage.removeItem("sabia-modo"); else localStorage.setItem("sabia-modo", modo); } catch {}
    });
    aplicarPaleta(paleta); aplicarModo(modo);
  });
}

// A página no navegador: desenha o quadro e a lista do JSON embutido e guarda as mudanças de coluna como rascunho.
function cliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), Q = D.quadro, SP = Q.sprints;
  const $ = (s) => document.querySelector(s);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const dataBr = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
  const svg = (d) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  const PONTOS = svg('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'), SETA = svg('<path d="m6 9 6 6 6-6"/>');
  const BALAO = svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>');
  const NIVEL = { critico: "Crítico", atencao: "Atenção" };
  const ponto = (nivel) => '<span class="ponto ' + nivel + '" role="img" aria-label="' + NIVEL[nivel] + '"></span>';
  const nivelDe = (c) => (c.avisos.some((a) => a.nivel === "critico") ? "critico" : c.avisos.length ? "atencao" : null);
  const nome = (u) => Q.pessoas[u] ?? u;

  // o que fica só neste navegador: o rascunho das colunas, os grupos recolhidos e a vista
  const CHAVE = "sabia-kanban:" + D.projeto;
  let local = {};
  try { local = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch {}
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(local)); } catch {} };

  // a configuração: a servida (o padrão do Sabiá ou a do projeto) e a de trabalho (com o rascunho, se ainda vale)
  // a cor de cada raia: a do projeto ou a padrão (só os dois grupos têm); no JSON vai só a que saiu do padrão
  const COR_PADRAO = Q.cores_padrao ?? {}, NOMES_COR = {"violeta":"Violeta","verde":"Verde","azul":"Azul","marinho":"Azul-marinho","ceu":"Azul-céu","amarelo":"Amarelo","laranja":"Laranja","rosa":"Rosa","cinza":"Cinza","turquesa":"Turquesa","indigo":"Índigo","vinho":"Vinho","oliva":"Oliva","areia":"Areia","nenhuma":"Sem cor"};
  const chaveCor = (id) => (id === "@grupo" ? "em-andamento" : id === "@epico" ? "epico" : id === "@espec" ? "especificacao" : id), corDe = (id, c = cfg) => c.cores?.[chaveCor(id)] ?? COR_PADRAO[chaveCor(id)] ?? "nenhuma";
  const coresFora = (c) => Object.fromEntries(Object.entries(c.cores ?? {}).filter(([k, v]) => v !== (COR_PADRAO[k] ?? "nenhuma")).sort(([a], [b]) => (a < b ? -1 : 1)));
  const exportar = (c) => { const cores = coresFora(c); return { grupo: c.grupo, grupo_epico: c.grupo_epico, grupo_especificacao: c.grupo_especificacao, ...(Object.keys(cores).length ? { cores } : {}), colunas: c.colunas.map((x) => ({ id: x.id, nome: x.nome, ...(x.oculta ? { oculta: true } : {}) })) }; };
  const servido = exportar(Q), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ids = (c) => (c?.colunas ?? []).map((x) => x.id).sort().join("|");
  // os grupos de raias do quadro: o da especificação (@espec) e o do em andamento (@grupo). Abrem recolhidos, uma raia só
  // com a situação em cada card, e a escolha da pessoa fica no navegador. As do épico (@epico) ficam soltas, na vista Épicos
  const NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id)), NO_EPICO = new Set(Q.colunas.filter((c) => c.grupo === "epico").map((c) => c.id)), NO_ESPEC = new Set(Q.colunas.filter((c) => c.grupo === "especificacao").map((c) => c.id));
  const gid = (id) => (NO_GRUPO.has(id) ? "@grupo" : NO_EPICO.has(id) ? "@epico" : NO_ESPEC.has(id) ? "@espec" : null), CHAVE_G = { "@epico": "grupo_epico", "@espec": "grupo_especificacao", "@grupo": "grupo" }, nomeG = (g) => cfg[CHAVE_G[g]], doG = (g) => cfg.colunas.filter((c) => gid(c.id) === g);
  const recolhidos = { "@grupo": true, "@espec": true, ...local.grupos };
  // o nome da situação de quem ainda não começou (Nova, Aceita, Elegível), para o card do Product Backlog
  const SITU = Q.situacoes ?? {};
  let cfg = ids(local.rascunho) === ids(servido) && !igual(local.rascunho, servido) ? local.rascunho : structuredClone(servido);
  const col = (id) => cfg.colunas.find((c) => c.id === id);

  let si = 0, vista = ["lista", "epicos"].includes(local.vista) ? local.vista : "quadro", texto = "", soAvisos = false;
  // as tags: o checkbox só mostra ou esconde os chips (guardado no navegador); o filtro e a busca valem sempre
  const comTags = () => local.tags !== false, filtroTags = new Set(), filtroRel = new Set();
  // a release da sub-release do card: marcar a release no filtro vale os itens de todas as sub-releases dela
  const PAI_REL = new Map((Q.releases ?? []).filter((x) => x.dentro_de).map((x) => [x.release, x.dentro_de])), paiDe = (r) => (r ? PAI_REL.get(r) ?? null : null);
  const desligados = new Set(), TERMINAL = new Set(["concluida", "concluido", "cancelada", "cancelado"]);
  // no modo kanban não há sprint: um ciclo só, o kanban.md, e cada card na raia da situação
  const KB = Q.modo === "kanban";
  const naAtual = new Set((SP[0]?.itens ?? []).filter((l) => !KB || !l.concluida_em).map((l) => l.id));
  const linhasDe = (c, sp = SP[si]) => (sp?.itens ?? []).filter((l) => l.id === c.id);
  const passa = (c) => !desligados.has(c.tipo ?? "") && (!soAvisos || c.avisos.length) && (!filtroTags.size || (c.tags ?? []).some((x) => filtroTags.has(x))) && (!filtroRel.size || filtroRel.has(c.release ?? "") || filtroRel.has(paiDe(c.release)))
    && (!texto || [c.id, c.titulo, c.responsavel, nome(c.responsavel), ...(c.tags ?? [])].join(" ").toLowerCase().includes(texto));
  // a release do card, numa bandeirinha discreta: cheia na release em curso e nas concluídas, vazada nas que vêm depois. As
  // datas são as do roadmap calculado, quando a página o tem (no escopo fechado o arquivo não as guarda)
  const RELEASE = new Map([...(Q.releases ?? []), ...(D.documentos?.roadmap?.releases ?? []).flatMap((r) => [r, ...(r.subs ?? [])])].map((r) => [r.release, r]));
  const bandeira = (c) => {
    const r = c.release && RELEASE.get(c.release);
    if (!r) return "";
    const q = r.concluida_em ? "concluída em " + dataBr(r.concluida_em) : r.inicio && r.fim ? dataBr(r.inicio) + " a " + dataBr(r.fim) : "sem datas", d = paiDe(c.release);
    return '<span class="rel-b' + (r.concluida_em ? " ok" : r.marca === "em curso" ? " ag" : "") + '" title="' + esc(["Release " + c.release, d ? "dentro de " + d : "", q, ...(r.objetivos ?? [])].filter(Boolean).join(" · ")) + '"><svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1 1v9.5"/><path class="p" d="M1 1.2h7L6 3.7l2 2.5H1z"/></svg>' + esc(c.release) + "</span>";
  };
  const chipsDe = (c) => { const ts = c.tags ?? []; return ts.length ? '<div class="tags-c">' + ts.slice(0, 3).map((x) => '<button type="button" class="tag' + (filtroTags.has(x) ? " ligada" : "") + '" data-tag="' + esc(x) + '" title="Filtrar por ' + esc(x) + '">' + esc(x) + "</button>").join("")
    + (ts.length > 3 ? '<span class="tag mais" title="' + esc(ts.slice(3).join(", ")) + '">+' + (ts.length - 3) + "</span>" : "") + "</div>" : ""; };
  // o backlog: o item que não terminou, não começou e não está na sprint aberta
  const noBacklog = (c) => !TERMINAL.has(c.status) && !naAtual.has(c.id) && !NO_GRUPO.has(c.coluna);
  // a raia do card na sprint escolhida: o item dela fica na coluna da situação; o resto do backlog, na raia Backlog.
  // Na sprint aberta entra também o que está em andamento fora dela (com o aviso). Sem sprint, vale a situação.
  // O épico não tem raia no quadro das fatias: ele anda na vista Épicos, pelo status. O que entra aqui é a tarefa dele no
  // ciclo escolhido (o pitch, o PRD, o protótipo): em curso, na raia da especificação; terminada, na Concluída.
  const raiaDoEpico = (c) => {
    if (vista === "epicos") return c.coluna;
    const ls = linhasDe(c), abertas = ls.filter((l) => !l.concluida_em);
    return !ls.length ? null : c.coluna === "impedida" || c.coluna === "cancelada" ? c.coluna : !abertas.length ? "concluida"
      : abertas.some((l) => l.trabalho === "prototipação" && l.iniciada_em) && col("em-prototipacao") ? "em-prototipacao" : "especificando";
  };
  const raia = (c) => (c.tipo === "épico" ? raiaDoEpico(c) : vista === "epicos" ? null : KB || !SP.length || linhasDe(c).length || (si === 0 && NO_GRUPO.has(c.coluna)) ? c.coluna : noBacklog(c) ? "backlog" : null);

  // o que o quadro grava: só na sprint aberta, e só o que a pessoa pode (produto, ou o responsável da tarefa em curso)
  const BASE = D.painel?.base ?? "";  // com várias equipes, o prefixo dos endereços desta
  const G = Q.gravacao, grava = Boolean(G?.ok), produto = Boolean(G?.usuario?.produto), TOKEN = $('meta[name="sabia-token"]')?.content ?? "";
  // o que entra na sprint, e com que trabalho: a regra da sa-planejamento.sprint (a mesma do servidor)
  const entra = (c) => {
    const fb = c.tipo === "fatia" || c.tipo === "bug";
    return fb && c.status === "elegivel" ? "desenvolvimento" : fb && c.status === "aceita" ? "especificação"
      : c.tipo === "épico" && ["a-moldar", "em-especificacao"].includes(c.status) ? "especificação"
      : c.tipo === "sustentação" && ["nova", "em-andamento"].includes(c.status) ? "atendimento" : null;
  };
  // as ações do card: as que o servidor sondou para o item (`transicoes`, a mesma regra de quem grava) e que valem agora
  const transDe = (c) => (Q.transicoes?.[c.id] ?? []);
  function acoesDe(c) {
    if (!grava || (si !== 0 && vista !== "epicos")) return [];
    return transDe(c).filter((t) => t.ok).map((t) => [t.tipo, t.rotulo]);
  }
  function cartao(c, situ) {
    const acs = acoesDe(c), arrasta = acs.length || (grava && produto && si === 0 && raia(c) === "backlog");
    const nv = nivelDe(c), r = c.responsavel, ini = r ? nome(r).split(/[.\s_-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") : "–";
    const d = [];
    if (c.tamanho) d.push("tamanho " + esc(c.tamanho));
    if (c.idade_dias != null) d.push("idade " + c.idade_dias + " d");
    if (c.lead_time_dias != null) d.push("lead time " + c.lead_time_dias + " d");
    const mv = c.motivo;
    if (mv?.por) d.push("por " + esc(mv.por));
    if (c.impedida_dias != null) d.push("impedida há " + c.impedida_dias + " d");
    else if (mv?.desde) d.push("desde " + dataBr(mv.desde));
    if (mv?.ate) d.push("até " + dataBr(mv.ate));
    if (mv?.de) d.push("antes: " + esc(mv.de === "em-andamento" ? cfg.grupo : col(mv.de)?.nome ?? mv.de));
    // um MR por repositório: quantos já entraram e o link de cada um
    if (c.mrs?.length > 1) d.push("MRs " + c.mrs.filter((x) => x.estado === "mesclado").length + "/" + c.mrs.length + ": " + c.mrs.map((x) => {
      const t = esc(x.repositorio) + (x.iid ? " !" + x.iid : " —"), e = esc(x.estado ?? "sem MR");
      return (/^https?:/.test(x.url ?? "") ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + e + '">' + t + "</a>" : '<span title="' + e + '">' + t + "</span>") + (x.estado === "mesclado" ? ' <span aria-hidden="true">✓</span><span class="sr"> mesclado</span>' : "");
    }).join(", "));
    else if (c.mr) d.push(/^https?:/.test(c.mr.url) ? '<a href="' + esc(c.mr.url) + '" target="_blank" rel="noopener">MR ' + (c.mrs?.length ? esc(c.mrs[0].repositorio) + " " : "") + (c.mr.iid ? "!" + c.mr.iid : "aberto") + "</a>" : "MR " + esc(c.mr.url));
    if (c.espera?.length) d.push("espera " + c.espera.map((x) => '<a href="/item/' + encodeURIComponent(x) + '">' + esc(x) + "</a>").join(", "));
    // as tarefas da especificação em curso: a raia mostra uma; aqui, quais são e com quem
    const esp = linhasDe(c).filter((l) => ["especificação", "prototipação"].includes(l.trabalho) && l.iniciada_em && !l.concluida_em);
    if (esp.length > 1 || (esp.length && c.tipo === "épico")) d.push(esp.map((l) => esc(l.trabalho) + (l.responsavel ? " com " + esc(nome(l.responsavel)) : "")).join(" e "));
    if (c.pai) d.push("pai " + esc(c.pai));
    if (c.ib) d.push("IB " + esc(c.ib));
    if (c.trilha) d.push(esc(c.trilha));
    if (c.autonomia) d.push(esc(c.autonomia));
    for (const l of linhasDe(c)) if (l.tarefas) d.push(esc(l.tarefas));
    return '<article class="cartao" data-card="' + esc(c.id) + '" data-tipo="' + esc(c.tipo) + '"' + (arrasta ? ' draggable="true"' : "") + '><div class="chapeu"><a class="id" href="/item/' + encodeURIComponent(c.id) + '" title="Abrir o item">' + esc(c.id) + '</a><span class="tipo">' + esc(c.tipo ?? "sem tipo") + "</span>" + bandeira(c)
      + (c.comentarios ? '<a class="com-n" href="/item/' + encodeURIComponent(c.id) + '" title="' + c.comentarios + (c.comentarios === 1 ? " comentário" : " comentários") + '">' + BALAO + "<span>" + c.comentarios + '</span><span class="sr"> ' + (c.comentarios === 1 ? "comentário" : "comentários") + "</span></a>" : "") + (nv ? ponto(nv) : "")
      + (acs.length ? '<button type="button" class="card-btn" data-card-menu="' + esc(c.id) + '" aria-label="Ações de ' + esc(c.id) + '">' + PONTOS + "</button>" : "") + "</div>"
      + '<div class="corpo"><h3>' + (c.titulo ? esc(c.titulo) : '<span class="semtitulo">sem título</span>') + "</h3>"
      + (mv?.texto ? '<p class="motivo">' + esc(mv.texto) + "</p>" : "")
      + '<div class="quem' + (r ? "" : " sem") + '"><i aria-hidden="true">' + esc(ini) + "</i><span" + (r ? ' title="' + esc(r) + '"' : "") + ">" + esc(r ? nome(r) : "sem responsável") + "</span>"
      + (situ ? '<span class="situ">' + esc(((r) => SITU[r] ?? col(r)?.nome ?? r)(c.tipo === "épico" ? raia(c) : c.coluna)) + "</span>" : "") + "</div>"
      + chipsDe(c)
      + (d.length ? '<p class="dados">' + d.join(" · ") + "</p>" : "")
      + (c.avisos.length ? '<ul class="avisos">' + c.avisos.map((a) => "<li>" + ponto(a.nivel) + "<span>" + esc(a.mensagem) + "</span></li>").join("") + "</ul>" : "")
      + "</div></article>";
  }
  const chipWip = (w, rotulo) => '<span class="wip' + (w.atual > w.limite ? " estourado" : "") + '" title="WIP do acordos.json: até ' + w.limite + " (conta fatias e bugs; no Scrum, a especificação só da sprint)" + '">'
    + (w.atual > w.limite ? ponto("critico") : "") + esc(rotulo) + " " + w.atual + "/" + w.limite + "</span>";
  const cartoes = (cs, situ) => '<div class="cartoes">' + (cs.map((c) => cartao(c, situ)).join("") || '<p class="vazia">Nenhum item</p>') + "</div>";
  const corBtn = (id, nome) => '<button type="button" class="cor-btn" data-cor-de="' + esc(id) + '" title="Cor da raia" aria-label="Cor da raia ' + esc(nome) + '"></button>';
  function coluna(c, mapa) {
    const cs = mapa[c.id] ?? [], w = Q.wip.find((x) => x.colunas.length === 1 && x.colunas[0] === c.id);
    const cor = corDe(c.id);
    return '<section class="coluna' + (gid(c.id) ? " sub" : "") + '" data-id="' + esc(c.id) + '"' + (cor !== "nenhuma" ? ' data-cor="' + cor + '"' : "") + ' aria-label="' + esc(c.nome) + '">'
      + '<header class="cab" draggable="true" data-arrasta="' + esc(c.id) + '"><h2 title="' + esc(c.nome) + ' (dois cliques renomeiam)">' + esc(c.nome) + '</h2><span class="conta">' + cs.length + "</span>"
      + (w ? chipWip(w, "WIP") : "") + corBtn(c.id, c.nome) + '<button type="button" class="menu-btn" data-menu="' + esc(c.id) + '" aria-label="Opções da coluna ' + esc(c.nome) + '">' + PONTOS + "</button></header>"
      + cartoes(cs, c.id === "backlog") + "</section>";
  }
  function grupo(g, cols, mapa) {
    const fechado = recolhidos[g], nomeDoG = nomeG(g), cor = corDe(g), w = g === "@espec" ? Q.wip.find((x) => x.colunas.includes("aceita")) : null;
    // o WIP do Em andamento não aparece no cabeçalho: o limite estourado vem nos alertas do quadro
    const cs = cols.flatMap((c) => mapa[c.id] ?? []);
    return '<section class="grupo' + (fechado ? " recolhido" : "") + '" data-id="' + g + '"' + (cor !== "nenhuma" ? ' data-cor="' + cor + '"' : "") + ' aria-label="' + esc(nomeDoG) + '">'
      + '<header class="cab" draggable="true" data-arrasta="' + g + '"><button type="button" class="dobra" aria-expanded="' + !fechado + '" aria-label="' + (fechado ? "Expandir " : "Recolher ") + esc(nomeDoG) + '">' + SETA
      + '</button><h2 title="' + esc(nomeDoG) + ' (dois cliques renomeiam)">' + esc(nomeDoG) + '</h2><span class="conta">' + cs.length + "</span>" + (w ? chipWip(w, "WIP") : "")
      + corBtn(g, nomeDoG) + '<button type="button" class="menu-btn" data-menu="' + g + '" aria-label="Opções de ' + esc(nomeDoG) + '">' + PONTOS + "</button></header>"
      + (fechado ? cartoes(cs, true) : '<div class="grupo-colunas">' + cols.filter((c) => !c.oculta).map((c) => coluna(c, mapa)).join("") + "</div>") + "</section>";
  }

  // a lista: a tabela do backlog e uma por sprint (da aberta para a primeira). Na sprint, uma linha por tarefa, com o
  // início, o fim e o lead time daquele trabalho; no backlog, uma por item
  function tabela(titulo, sub, linhas, sp, aberta) {
    const dt = (d) => (d ? dataBr(d) : ""), avisos = (c) => { const nv = nivelDe(c); return nv ? ponto(nv) + esc(c.avisos.map((a) => a.mensagem).join("; ")) : ""; };
    const comum = (c) => '<td class="id"><a class="id" href="/item/' + encodeURIComponent(c.id) + '">' + esc(c.id) + '</a></td><td class="tit">' + esc(c.titulo ?? "sem título") + '</td><td class="nw" data-tipo="' + esc(c.tipo) + '"><span class="t"></span>' + esc(c.tipo ?? "") + " " + bandeira(c)
      + '</td><td class="nw">' + esc(col(c.coluna)?.nome ?? c.coluna) + '</td><td class="col-tags">' + chipsDe(c) + "</td>";
    const linha = sp
      ? ({ c, l }) => "<tr>" + comum(c) + '<td class="nw">' + esc(l.trabalho ?? "") + '</td><td class="nw">' + esc(l.responsavel ? nome(l.responsavel) : "") + '</td><td class="nw">' + dt(l.iniciada_em)
        + '</td><td class="nw">' + dt(l.concluida_em) + '</td><td class="nw">' + (l.lead_time_dias != null ? l.lead_time_dias + " d" : "") + "</td><td>" + avisos(c) + "</td></tr>"
      : ({ c }) => "<tr>" + comum(c) + '<td class="nw">' + esc(c.responsavel ? nome(c.responsavel) : "") + "</td><td>" + esc(c.tamanho ?? "") + '</td><td class="nw">' + dt(c.entrou_em) + "</td><td>"
        + esc(c.motivo?.texto ?? "") + "</td><td>" + avisos(c) + "</td></tr>";
    const cab = sp ? "<th>Trabalho</th><th>Responsável</th><th>Início</th><th>Fim</th><th>Lead time</th>" : "<th>Responsável</th><th>Tamanho</th><th>Entrou em</th><th>Motivo</th>";
    return '<details class="bloco"' + (aberta ? " open" : "") + "><summary>" + SETA + "<h2>" + esc(titulo) + "</h2><span>" + esc(sub) + "</span></summary>"
      + (linhas.length ? '<div class="rola"><table><thead><tr><th>Item</th><th>Título</th><th>Tipo</th><th>Situação</th><th class="col-tags">Tags</th>' + cab + "<th>Avisos</th></tr></thead><tbody>"
        + linhas.map(linha).join("") + "</tbody></table></div>" : '<p class="nada">Nenhum item</p>') + "</details>";
  }
  const itens = (n) => n + (n === 1 ? " item" : " itens");
  function lista() {
    const doBacklog = Q.itens.filter((c) => noBacklog(c) && passa(c)).map((c) => ({ c })), porId = Object.fromEntries(Q.itens.map((c) => [c.id, c]));
    if (KB) {
      const ls = (SP[0]?.itens ?? []).map((l) => ({ c: porId[l.id], l })).filter((x) => x.c && passa(x.c));
      return tabela("Backlog", itens(doBacklog.length), doBacklog, null, true) + tabela("Kanban", ls.length + (ls.length === 1 ? " tarefa" : " tarefas") + ", as concluídas inclusive", ls, SP[0], true);
    }
    return tabela("Backlog", itens(doBacklog.length), doBacklog, null, true) + SP.map((sp, i) => {
      const ls = sp.itens.map((l) => ({ c: porId[l.id], l })).filter((x) => x.c && passa(x.c));
      return tabela(sp.chave, dataBr(sp.inicio) + " → " + dataBr(sp.fim) + " · " + ls.length + (ls.length === 1 ? " tarefa" : " tarefas"), ls, sp, i === 0);
    }).join("");
  }

  const quadro = $("#quadro");
  function desenhar() {
    $("#quadro").hidden = vista === "lista"; $("#lista").hidden = vista !== "lista";
    if (vista === "lista") $("#lista").innerHTML = lista();
    else {
      const mapa = {};
      for (const c of Q.itens) { const r = passa(c) && raia(c); if (r) (mapa[r] ??= []).push(c); }
      const feitos = new Set();
      // na vista Épicos, as raias do épico e as três do fim; no quadro, todas menos as do épico
      const FIM = ["concluida", "impedida", "cancelada"], daVista = cfg.colunas.filter((c) => (vista === "epicos" ? NO_EPICO.has(c.id) || FIM.includes(c.id) : !NO_EPICO.has(c.id)));
      quadro.innerHTML = daVista.map((c) => { const g = gid(c.id); return g && g !== "@epico" ? (feitos.has(g) ? "" : (feitos.add(g), grupo(g, doG(g), mapa))) : c.oculta ? "" : coluna(c, mapa); }).join("");
    }
    const ocultas = cfg.colunas.filter((c) => c.oculta && (vista === "epicos" || !NO_EPICO.has(c.id))), mudado = !igual(exportar(cfg), servido);
    $("#ocultas-btn").hidden = !ocultas.length || vista === "lista";
    $("#ocultas-btn").textContent = "Colunas ocultas (" + ocultas.length + ")";
    $("#ocultas").innerHTML = ocultas.map((c) => '<button type="button" data-mostrar="' + esc(c.id) + '">Mostrar ' + esc(c.nome) + "</button>").join("");
    $("#rascunho").hidden = $("#descartar").hidden = !mudado;
    // o Copiar JSON só aparece com coluna alterada: sem isso não há o que gravar
    $("#copiar").hidden = !mudado;
    ciclo();
  }
  function ciclo() {
    const sp = SP[si], hoje = D.gerado_em.slice(0, 10);
    let h = '<span class="quando">' + (KB ? "Kanban: sem sprint" : "sem sprint: o quadro mostra o backlog inteiro") + "</span>";
    if (sp && !KB) {
      const dia = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), total = dia(sp.inicio, sp.fim) + 1, n = dia(sp.inicio, hoje) + 1;
      h = '<span class="quando">' + dataBr(sp.inicio) + " → " + dataBr(sp.fim) + " · " + (n < 1 ? "ainda não começou" : n > total ? "encerrada" : "dia " + n + " de " + total) + "</span>"
        + (sp.meta ? '<span class="meta"><b>Meta:</b> ' + esc(sp.meta) + "</span>" : "");
    }
    $("#ciclo").innerHTML = h + (Q.alertas.length ? '<ul aria-label="Alertas do quadro">' + Q.alertas.map((a) => "<li>" + ponto(a.nivel) + esc(a.mensagem) + "</li>").join("") + "</ul>" : "");
  }
  function mudou(foco) {
    local.rascunho = igual(exportar(cfg), servido) ? undefined : exportar(cfg);
    gravar(); desenhar();
    if (foco) quadro.querySelector('[data-menu="' + CSS.escape(foco) + '"]')?.focus();
  }

  // a ordem: as colunas soltas e o bloco de cada grupo num nível; as colunas de um grupo, entre si, noutro
  function mover(id, alvo, depois) {
    const g = gid(id), dentro = Object.fromEntries(["@epico", "@espec", "@grupo"].map((x) => [x, doG(x).map((c) => c.id)])), topo = [];
    for (const c of cfg.colunas) { const x = gid(c.id) ?? c.id; if (!topo.includes(x)) topo.push(x); }
    const ordem = g ? dentro[g] : topo, de = ordem.indexOf(id);
    if (de < 0 || id === alvo || !ordem.includes(alvo)) return;
    ordem.splice(de, 1); ordem.splice(ordem.indexOf(alvo) + (depois ? 1 : 0), 0, id);
    const por = Object.fromEntries(cfg.colunas.map((c) => [c.id, c]));
    cfg.colunas = topo.flatMap((x) => (dentro[x] ? dentro[x].map((y) => por[y]) : [por[x]]));
    mudou(id);
  }
  function passo(id, d) {
    const nivel = [...quadro.querySelectorAll(gid(id) ? ".coluna.sub" : ".grupo,.coluna:not(.sub)")].map((e) => e.dataset.id).filter((x) => gid(x) === gid(id));
    const v = nivel[nivel.indexOf(id) + d];
    if (v) mover(id, v, d > 0);
  }
  function renomear(id) {
    const h = quadro.querySelector('[data-id="' + CSS.escape(id) + '"] h2'), atual = id[0] === "@" ? nomeG(id) : col(id).nome;
    const i = Object.assign(document.createElement("input"), { className: "renomear", value: atual, maxLength: 40 });
    i.setAttribute("aria-label", "Nome da coluna " + atual);
    h.closest(".cab").draggable = false;
    h.replaceWith(i); i.focus(); i.select();
    let fim = (ok) => {
      fim = () => {};
      const v = i.value.trim();
      if (ok && v && v !== atual) { if (id[0] === "@") cfg[CHAVE_G[id]] = v; else col(id).nome = v; }
      mudou(id);
    };
    i.addEventListener("keydown", (e) => { if (e.key === "Enter") fim(true); else if (e.key === "Escape") fim(false); });
    i.addEventListener("blur", () => fim(true));
  }
  function dobrar(g) {
    recolhidos[g] = !recolhidos[g]; local.grupos = { ...recolhidos };
    gravar(); desenhar(); quadro.querySelector('.grupo[data-id="' + g + '"] .dobra').focus();
  }

  // o menu da coluna: o caminho do teclado para o que o arrasto e os dois cliques fazem
  const menu = $("#menu");
  let menuDe = null;
  // o modal de cada ação: mostra o que vai mudar, pede o que falta e só grava com a confirmação
  const modal = $("#modal"), porId = (id) => Q.itens.find((c) => c.id === id);
  const ROTULO = { impedir: "Impedir", liberar: "Liberar", cancelar: "Cancelar o item", "para-sprint": "Levar para a sprint", "para-backlog": "Devolver ao backlog", ordenar: "Mudar a prioridade" };
  // o diálogo é o mesmo da página do item (transicoes.mjs)
  const EPICOS = Q.itens.filter((c) => c.tipo === "épico" && !TERMINAL.has(c.status)).map((c) => ({ id: c.id, titulo: c.titulo }));
  const nomeDe = (s) => (s === "em-andamento" ? cfg.grupo : col(s)?.nome ?? s);
  function abrir(tipo, c, extra = {}) {
    window.sabiaTransicao(tipo, c, { token: TOKEN, base: BASE, hoje: D.gerado_em.slice(0, 10), rotulo: transDe(c).find((t) => t.tipo === tipo)?.rotulo ?? ROTULO[tipo], pessoas: Q.pessoas, epicos: EPICOS,
      sprint: SP[0]?.chave, trabalho: entra(c), nomeDe, usuario: G?.usuario, extra, alerta: transDe(c).find((t) => t.tipo === tipo)?.alerta });
  }

  // o item novo: o cadastro comum, sem agente — a linha no fim do backlog e o corpo mínimo, num commit
  const CATS = [["AT", "atendimento"], ["IM", "implantação"], ["BD", "banco de dados"], ["IN", "infraestrutura"], ["OP", "operação"], ["EX", "apoio a outras equipes"]];
  function novoItem() {
    const eu = G.usuario?.usuario ?? "", produto = G.usuario?.produto === true, outros = (Q.ativos ?? []).filter((u) => u !== eu);
    const TIPOS = [["fatia", "Fatia"], ["bug", "Bug"], ["sustentação", "Sustentação"], ["épico", "Épico"]];
    modal.innerHTML = '<form method="dialog" class="novo-item"><h2 id="modal-titulo">Novo item</h2><p class="sub">Entra no fim do Product Backlog.' + (eu ? " Você (" + esc(eu) + ") fica como quem cadastrou." : "") + "</p>"
      + '<div class="tipos" role="radiogroup" aria-label="Tipo">' + TIPOS.map(([v, n], k) => '<button type="button" role="radio" data-tipo="' + v + '" aria-checked="' + (k === 0) + '"><i class="t" aria-hidden="true"></i>' + n + "</button>").join("") + "</div>"
      // os campos curtos lado a lado; o texto mais longo vai em caixa de várias linhas, na largura toda
      + '<div class="linha-tit"><label data-so="sustentação">Categoria<select name="categoria">' + CATS.map(([id, n]) => '<option value="' + id + '">' + id + " · " + n + "</option>").join("") + "</select></label>"
      + '<label>Título<input type="text" name="titulo" required maxlength="120" autocomplete="off"></label></div><ul class="parecidos" hidden></ul>'
      + '<label data-menos="épico"><span data-rotulo>O pedido</span><textarea name="pedido" rows="4" maxlength="600"></textarea></label>'
      + '<label>Tags <small>opcional · separadas por vírgula</small><input type="text" name="tags" maxlength="160" list="tags-novo" placeholder="pagamento, legado" autocomplete="off"></label><ul class="parece-tag" hidden></ul>'
      + '<datalist id="tags-novo">' + (Q.tags ?? []).map((x) => '<option value="' + esc(x.tag) + '">' + window.sabiaTags.usoDaTag(x) + "</option>").join("") + "</datalist>"
      + '<label data-so="bug">Esperado<textarea name="esperado" rows="3" maxlength="300" placeholder="o que deveria acontecer"></textarea></label>'
      + '<label data-so="bug">Passos para reproduzir <small>opcional</small><textarea name="passos" rows="3" maxlength="300" placeholder="1. … 2. …"></textarea></label>'
      + '<div class="dois centro" data-menos="épico"><fieldset class="quem-p"><legend>Quem pediu</legend><div class="seg-q" role="group" aria-label="Quem pediu">'
      + '<button type="button" data-q="eu" aria-pressed="true">Eu</button>' + (outros.length ? '<button type="button" data-q="equipe" aria-pressed="false">Alguém da equipe</button>' : "") + '<button type="button" data-q="externo" aria-pressed="false">Externo</button></div>'
      + (outros.length ? '<select name="membro" aria-label="Quem da equipe" hidden>' + outros.map((u) => '<option value="' + esc(u) + '">' + esc(Q.pessoas[u] ? Q.pessoas[u] + " · " + u : u) + "</option>").join("") + "</select>" : "")
      + '<input type="text" name="externo" maxlength="70" placeholder="área ou pessoa de fora" aria-label="Área ou pessoa de fora" hidden><small class="ajuda" data-ajuda></small></fieldset>'
      + '<div class="urgente"><label class="sw"><input type="checkbox" name="urgente"><span class="trilho" aria-hidden="true"><i></i></span><span><b>Urgente</b><small>prioridade crítica · passa por cima do limite de WIP (acordos.json)</small></span></label>'
      + '<p class="aviso" data-urg hidden><span class="ponto ' + (produto ? "critico" : "atencao") + '"></span>' + (produto ? "Entra com prioridade <b>crítica</b>: a política de urgente do <code>acordos.json</code> deixa puxar acima do WIP."
        : "Você não tem o papel produto: o item entra <b>pedido como urgente</b> e quem tem produto confirma na triagem.") + "</p></div></div>"
      + '<label data-urg hidden>Por que é urgente<textarea name="porque" rows="3" maxlength="200"></textarea></label>'
      + '<details class="mais"><summary>Mais detalhes <small>opcional</small></summary><div class="dois">'
      + '<label>Nº no EWM (IB)<input type="text" name="ib" inputmode="numeric" pattern="\\d*" maxlength="12" placeholder="só o número"></label>'
      + (EPICOS.length ? '<label data-so="fatia bug">Épico pai<select name="pai"><option value="">— nenhum —</option>' + EPICOS.map((x) => '<option value="' + esc(x.id) + '">' + esc(x.id) + " · " + esc(x.titulo ?? "") + "</option>").join("") + "</select></label>" : "")
      + '<label data-so="sustentação">Prazo<input type="date" name="prazo"></label>'
      + '<label>Nasceu de outro item (origem)<input type="text" name="origem" maxlength="20" list="ids-novo" placeholder="pab-ft-011" autocomplete="off"></label>'
      + '</div><label data-so="sustentação">Origem do pedido<textarea name="origem_pedido" rows="3" maxlength="120" placeholder="chamado ESC…, EWM DM.…"></textarea></label><datalist id="ids-novo">' + Q.itens.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.titulo ?? "") + "</option>").join("") + "</datalist></details>"
      + '<p class="nota" data-nota></p><p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="submit" class="btn pri">Gravar e enviar</button></div></form>';
    const f = modal.querySelector("form"), erro = f.querySelector(".erro"), el = f.elements;
    const campoTags = window.sabiaTags.ligarCampoDeTags(el.tags, f.querySelector(".parece-tag"), Q.tags ?? []);
    const NOTA = { fatia: "Entra como <b>nova</b>, com a ficha curta: a triagem é da <code>sa-triar</code>.", bug: "Entra como <b>nova</b>, com a ficha curta do bug: a triagem é da <code>sa-triar</code>.",
      "épico": "Entra <b>a moldar</b>, só com a linha: o pitch é da <code>sa-refinar.moldar</code>.", "sustentação": "Entra como <b>nova</b>, com o registro: já fica na fila da <code>sa-atender</code>. Dado de cliente não vai aqui." };
    let tp = "fatia", q = "eu";
    const relator = () => (q === "equipe" ? el.membro.value : q === "externo" ? "externo: " + el.externo.value.trim() : eu);
    const acertar = () => {
      for (const b of f.querySelectorAll(".tipos button")) b.setAttribute("aria-checked", String(b.dataset.tipo === tp));
      for (const x of f.querySelectorAll("[data-so]")) x.hidden = !x.dataset.so.split(" ").includes(tp);
      for (const x of f.querySelectorAll('[data-menos="épico"]')) x.hidden = tp === "épico";
      el.pedido.required = tp !== "épico";
      for (const b of f.querySelectorAll(".seg-q button")) b.setAttribute("aria-pressed", String(b.dataset.q === q));
      if (el.membro) el.membro.hidden = q !== "equipe";
      el.externo.hidden = q !== "externo"; el.externo.required = q === "externo" && tp !== "épico";
      f.querySelector("[data-ajuda]").innerHTML = "Vai para o <code>relator</code> do backlog como <code>" + esc(relator() || "—") + "</code>.";
      f.querySelector(".linha-tit").classList.toggle("com-cat", tp === "sustentação");
      for (const x of f.querySelectorAll("[data-urg]")) x.hidden = !el.urgente.checked || tp === "épico";
      el.porque.required = el.urgente.checked && tp !== "épico";
      f.querySelector("[data-rotulo]").textContent = tp === "bug" ? "O que acontece hoje" : "O pedido";
      f.querySelector("[data-nota]").innerHTML = NOTA[tp];
    };
    // o duplicado: os itens abertos de título parecido, para a pessoa decidir
    const parecidos = () => {
      const palavras = el.titulo.value.toLowerCase().split(/\s+/).filter((p) => p.length > 3), ul = f.querySelector(".parecidos");
      const achados = palavras.length ? Q.itens.filter((c) => !TERMINAL.has(c.status) && palavras.some((p) => (c.titulo ?? "").toLowerCase().includes(p))).slice(0, 3) : [];
      ul.hidden = !achados.length;
      ul.innerHTML = achados.map((c) => '<li>Parecido: <a href="/item/' + encodeURIComponent(c.id) + '" target="_blank" rel="noopener">' + esc(c.id) + "</a> · " + esc(c.titulo ?? "") + "</li>").join("");
    };
    f.querySelector(".tipos").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { tp = b.dataset.tipo; acertar(); } });
    f.querySelector(".seg-q").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { q = b.dataset.q; acertar(); (q === "externo" ? el.externo : q === "equipe" ? el.membro : b).focus(); } });
    f.addEventListener("input", (e) => (e.target === el.titulo ? parecidos() : acertar()));
    el.urgente.addEventListener("change", () => { acertar(); if (el.urgente.checked) el.porque.focus(); });
    acertar();
    f.querySelector("[data-fechar]").addEventListener("click", () => modal.close());
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      // só vai o que vale para o tipo; o servidor confere tudo de novo
      const v = (n) => (el[n] ? el[n].value.trim() : ""), fb = tp === "fatia" || tp === "bug", sust = tp === "sustentação", ep = tp === "épico";
      if (campoTags.pendentes().length) { erro.textContent = "Escolha, para cada tag nova parecida com uma que já existe, a que já existe ou criar a nova."; erro.hidden = false; el.tags.focus(); return; }
      const acao = { tipo: "criar", item: tp, titulo: el.titulo.value, pedido: ep ? "" : el.pedido.value, quem: ep ? "" : relator(), ib: v("ib"), origem: v("origem"),
        ...(sust ? { categoria: el.categoria.value, prazo: v("prazo"), origem_pedido: v("origem_pedido") } : {}), ...(fb ? { pai: v("pai") } : {}),
        ...(tp === "bug" ? { esperado: v("esperado"), passos: v("passos") } : {}), ...(!ep && el.urgente.checked ? { urgente: true, porque: v("porque") } : {}),
        ...(campoTags.tags().length ? { tags: campoTags.tags(), tags_novas_confirmadas: campoTags.confirmadas() } : {}) };
      const botao = f.querySelector('[type="submit"]');
      botao.disabled = true; botao.textContent = "Gravando…"; erro.hidden = true;
      try {
        const r = await (await fetch(BASE + "/acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify(acao) })).json();
        if (!r.ok) throw new Error(r.erro || "não gravou");
        modal.innerHTML = '<form method="dialog"><h2 id="modal-titulo">' + esc(r.id) + ' criado</h2><p class="sub">Commit “' + esc(r.commit) + "”, enviado para a branch base.</p>"
          + (r.avisos?.length ? "<ul>" + r.avisos.map((a) => "<li>" + esc(a) + "</li>").join("") + "</ul>" : "") + '<div class="botoes"><button type="submit" class="btn pri">Atualizar o quadro</button></div></form>';
        modal.addEventListener("close", () => location.reload(), { once: true });
        modal.querySelector("button").focus();
      } catch (x) { erro.textContent = x.message; erro.hidden = false; botao.disabled = false; botao.textContent = "Gravar e enviar"; }
    });
    modal.classList.add("largo");
    modal.addEventListener("close", () => modal.classList.remove("largo"), { once: true });
    modal.showModal(); el.titulo.focus();
  }
  $("#novo").hidden = !grava;
  $("#novo").addEventListener("click", novoItem);

  quadro.addEventListener("click", (e) => {
    if (e.target.closest(".dobra")) return dobrar(e.target.closest(".grupo").dataset.id);
    const corB = e.target.closest(".cor-btn");
    if (corB) return abrirCores(corB);
    const cb = e.target.closest(".card-btn");
    if (cb) {
      const c = porId(cb.dataset.cardMenu);
      menuDe = null;
      menu.innerHTML = acoesDe(c).map(([t, r]) => '<button type="button" data-cacao="' + t + '" data-card="' + esc(c.id) + '">' + r + "</button>").join("");
      const r = cb.getBoundingClientRect();
      menu.style.top = r.bottom + 4 + "px"; menu.style.left = Math.min(r.left, innerWidth - 220) + "px";
      menu.showPopover(); menu.querySelector("button").focus();
      return;
    }
    const tg = e.target.closest(".tag[data-tag]");
    if (tg) return alternarTag(tg.dataset.tag);
    const b = e.target.closest(".menu-btn");
    // o clique no card (fora dos links e dos botões dele) abre a página do item
    const cartaoDoClique = e.target.closest(".cartao[data-card]");
    if (!b && cartaoDoClique && !e.target.closest("a,button")) { location.href = "/item/" + encodeURIComponent(cartaoDoClique.dataset.card); return; }
    if (!b) return;
    menuDe = b.dataset.menu;
    menu.innerHTML = '<button type="button" data-acao="renomear">Renomear</button><button type="button" data-acao="esq">Mover para a esquerda</button><button type="button" data-acao="dir">Mover para a direita</button>'
      + (menuDe[0] === "@" ? '<button type="button" data-acao="dobrar">' + (recolhidos[menuDe] ? "Expandir" : "Recolher") + "</button>" : '<button type="button" data-acao="ocultar">Ocultar coluna</button>');
    const r = b.getBoundingClientRect();
    menu.style.top = r.bottom + 4 + "px"; menu.style.left = Math.min(r.left, innerWidth - 200) + "px";
    menu.showPopover(); menu.querySelector("button").focus();
  });
  menu.addEventListener("click", (e) => {
    const ca = e.target.closest("[data-cacao]");
    if (ca) { menu.hidePopover(); return abrir(ca.dataset.cacao, porId(ca.dataset.card)); }
    const a = e.target.closest("[data-acao]")?.dataset.acao;
    if (!a) return;
    menu.hidePopover();
    if (a === "renomear") renomear(menuDe);
    else if (a === "esq") passo(menuDe, -1);
    else if (a === "dir") passo(menuDe, 1);
    else if (a === "dobrar") dobrar(menuDe);
    else { col(menuDe).oculta = true; mudou(); $("#ocultas-btn").focus(); }
  });
  // a cor da raia: a lista fixa, no botão do cabeçalho; entra no rascunho como a ordem e o nome
  const coresMenu = $("#cores-menu");
  let corDaRaia = null;
  function abrirCores(b) {
    corDaRaia = b.dataset.corDe;
    const atual = corDe(corDaRaia), padrao = COR_PADRAO[chaveCor(corDaRaia)] ?? "nenhuma";
    coresMenu.innerHTML = "<h3>Cor de " + esc(corDaRaia[0] === "@" ? nomeG(corDaRaia) : col(corDaRaia).nome) + "</h3>" + Object.entries(NOMES_COR).map(([id, n]) => '<button type="button" role="menuitemradio" data-cor="' + id + '" aria-checked="' + (atual === id) + '"><i></i>' + n + (padrao === id ? "<small>padrão</small>" : "") + "</button>").join("");
    const r = b.getBoundingClientRect();
    coresMenu.style.top = r.bottom + 6 + "px"; coresMenu.style.left = Math.max(8, Math.min(r.left - 90, innerWidth - 228)) + "px";
    coresMenu.showPopover(); coresMenu.querySelector('[aria-checked="true"]')?.focus();
  }
  coresMenu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cor]");
    if (!b) return;
    coresMenu.hidePopover();
    cfg.cores = { ...cfg.cores, [chaveCor(corDaRaia)]: b.dataset.cor };
    mudou();
    quadro.querySelector('[data-cor-de="' + CSS.escape(corDaRaia) + '"]')?.focus();
  });
  quadro.addEventListener("dblclick", (e) => { const h = e.target.closest(".cab h2"); if (h) renomear(h.closest("[data-id]").dataset.id); });
  $("#ocultas").addEventListener("click", (e) => {
    const id = e.target.closest("[data-mostrar]")?.dataset.mostrar;
    if (id) { $("#ocultas").hidePopover(); col(id).oculta = false; mudou(id); }
  });
  $("#ocultas").addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const r = $("#ocultas-btn").getBoundingClientRect();
    e.target.style.top = r.bottom + 4 + "px"; e.target.style.left = Math.min(r.left, innerWidth - 260) + "px";
  });

  // arrastar pelo cabeçalho: a coluna solta e o bloco do em andamento trocam entre si; as do bloco, dentro dele
  let arrastando = null;
  const limpar = () => quadro.querySelectorAll(".solta-e,.solta-d").forEach((e) => e.classList.remove("solta-e", "solta-d"));
  const alvoDe = (e) => {
    if (!arrastando) return null;
    const el = e.target.closest(gid(arrastando) ? ".coluna.sub" : ".grupo,.coluna:not(.sub)");
    if (!el || el.dataset.id === arrastando) return null;
    const r = el.getBoundingClientRect();
    return { el, id: el.dataset.id, depois: e.clientX > r.left + r.width / 2 };
  };
  // arrastar o card: a raia de destino diz a ação (Backlog devolve, Impedido impede, Cancelada cancela; do Backlog
  // para a raia do status leva para a sprint; do Impedido para fora libera; dentro do Backlog muda a prioridade).
  // Concluir não é do quadro: é da sa-desenvolver.encerrar
  let cardArr = null;
  const limparAlvo = () => quadro.querySelectorAll(".alvo,.antes-de").forEach((e) => e.classList.remove("alvo", "antes-de"));
  const alvoCard = (e) => {
    const el = e.target.closest(".coluna,.grupo.recolhido");
    if (!el || !cardArr) return null;
    const para = el.dataset.id, de = raia(cardArr), c0 = cardArr, tem = (t) => acoesDe(cardArr).some(([x]) => x === t), ok = (tipo, mais) => (tipo === "ordenar" || tem(tipo) ? { el, tipo, ...mais } : null);
    if (para === de || (para[0] === "@" && gid(de) === para)) {
      if (de !== "backlog" || !produto) return null;
      const outros = [...el.querySelectorAll(".cartao")].filter((x) => x.dataset.card !== cardArr.id), prox = outros.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      return prox ? ok("ordenar", { antes: prox.dataset.card, marca: prox }) : outros.length ? ok("ordenar", { depois: outros.at(-1).dataset.card }) : null;
    }
    if (para === "backlog") return ok("para-backlog");
    if (para === "impedida") return ok("impedir");
    if (para === "cancelada") return ok("cancelar");
    // as transições que a raia de destino diz sozinha: investir (A moldar → Em especificação), assumir o atendimento
    // (a sustentação nova → Iniciada) e concluir (o atendimento, ou o item com o MR mesclado → Concluída)
    if (para === "em-especificacao" && c0.status === "a-moldar") return ok("investir");
    if ((para === "iniciada" || para === "@grupo") && c0.tipo === "sustentação" && c0.status === "nova") return ok("assumir");
    if (para === "concluida" && c0.status === "em-andamento") return ok("concluir");
    // as da triagem e da ficha, de raia para raia: aceitar (Sprint Backlog → Aceita), aprovar a ficha (Aceita →
    // Elegível) e tirar a aprovação (Elegível → Aceita)
    if (de === "nova" && (para === "aceita" || para === "@espec")) return ok("aceitar");
    if (NO_ESPEC.has(de) && para === "elegivel") return ok("aprovar-ficha");
    // a tarefa de protótipo: abre na raia dela e, terminada, o item volta a Aceita
    if ((de === "aceita" || de === "especificando") && para === "em-prototipacao") return ok("prototipar");
    if (de === "em-prototipacao" && (para === "aceita" || para === "especificando")) return ok("encerrar-prototipo");
    if (de === "elegivel" && (para === "aceita" || para === "@espec")) return ok("desaprovar-ficha");
    // do Product Backlog para a sprint o item entra com o status que já tem: recebe-o a raia desse status (o Sprint
    // Backlog é a de `nova`), aberta ou no grupo recolhido
    return de === "backlog" ? (para === cardArr.coluna || para === gid(cardArr.coluna) ? ok("para-sprint") : null) : cardArr.status === "impedida" ? ok("liberar") : null;
  };
  quadro.addEventListener("dragstart", (e) => {
    const ca = e.target.closest?.('.cartao[draggable="true"]');
    if (ca) { cardArr = porId(ca.dataset.card); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", cardArr.id); ca.classList.add("indo"); return; }
    const h = e.target.closest?.("[data-arrasta]");
    if (!h) return;
    arrastando = h.dataset.arrasta;
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", arrastando);
    h.parentElement.classList.add("indo");
  });
  quadro.addEventListener("dragover", (e) => {
    if (!cardArr) return;
    limparAlvo();
    const a = alvoCard(e);
    if (a) { e.preventDefault(); (a.marca ?? a.el).classList.add(a.marca ? "antes-de" : "alvo"); }
  });
  quadro.addEventListener("drop", (e) => {
    if (!cardArr) return;
    const a = alvoCard(e), c = cardArr;
    if (a) { e.preventDefault(); const { el, marca, tipo, ...extra } = a; abrir(tipo, c, extra); }
  });
  quadro.addEventListener("dragover", (e) => { if (cardArr) return; limpar(); const a = alvoDe(e); if (a) { e.preventDefault(); a.el.classList.add(a.depois ? "solta-d" : "solta-e"); } });
  quadro.addEventListener("drop", (e) => { if (cardArr) return; const a = alvoDe(e); if (a) { e.preventDefault(); mover(arrastando, a.id, a.depois); } });
  quadro.addEventListener("dragend", () => { cardArr = null; limparAlvo(); arrastando = null; limpar(); quadro.querySelector(".indo")?.classList.remove("indo"); });

  // o seletor de equipe (só com várias): cada uma tem o quadro e as telas dela; a aba aberta continua na troca
  const eqSel = $("#equipe-sel");
  if (eqSel) eqSel.addEventListener("change", () => { location.href = eqSel.value + "/" + (eqSel.value === "/acompanhamento" ? "" : location.hash); });
  // o topo e a barra: sprint, vista, tipos, só com aviso, busca e a configuração das colunas
  const sel = $("#sprint");
  sel.innerHTML = SP.map((sp, i) => '<option value="' + i + '">' + esc(sp.chave) + (i === 0 && sp.aberta ? " (atual)" : "") + "</option>").join("");
  sel.closest(".campo").hidden = KB || !SP.length;
  sel.addEventListener("change", () => { si = +sel.value; desenhar(); });
  // o ⋯ da sprint: a review e a retrospectiva dela (páginas próprias do painel); a sprint passada abre só para leitura
  const maisSp = $("#sprint-mais"), menuSp = $("#sprint-menu");
  maisSp.hidden = KB || !SP.length;
  menuSp.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const sp = SP[si], q = si === 0 && sp.aberta ? "" : "?sprint=" + encodeURIComponent(sp.chave), r = maisSp.getBoundingClientRect();
    menuSp.innerHTML = [["review", "Review"], ["retrospectiva", "Retrospectiva"]].map(([c, n]) => '<a role="menuitem" href="' + BASE + "/" + c + "/" + q + '">' + n + " da " + esc(sp.chave) + "</a>").join("");
    menuSp.style.top = r.bottom + 4 + "px"; menuSp.style.left = r.left + "px";
  });
  const tipos = [...new Set(["fatia", "bug", "épico", "sustentação", ...Q.itens.map((c) => c.tipo)])].filter((t) => Q.itens.some((c) => c.tipo === t));
  const comAviso = Q.itens.filter((c) => c.avisos.length).length;
  $("#tipos").innerHTML = tipos.map((t) => '<button type="button" class="filtro" data-tipo="' + esc(t) + '" aria-pressed="true" title="Mostrar ou esconder ' + esc(t) + '"><i></i>' + esc(t) + "</button>").join("")
    + (comAviso ? '<button type="button" class="filtro so critico" id="so-avisos" aria-pressed="false"><i></i>Só com aviso <b>' + comAviso + "</b></button>" : "");
  $("#tipos").addEventListener("click", (e) => {
    const b = e.target.closest(".filtro");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    if (b.id === "so-avisos") soAvisos = on; else if (on) desligados.delete(b.dataset.tipo); else desligados.add(b.dataset.tipo);
    desenhar();
  });
  // as tags: o checkbox dos chips, o filtro (uma ou mais; vale o item com qualquer delas) e o juntar das parecidas
  const chkTags = $("#ver-tags"), btnTags = $("#tags-btn"), menuTags = $("#tags-menu");
  const aplicarTags = () => { if (comTags()) document.body.removeAttribute("data-sem-tags"); else document.body.setAttribute("data-sem-tags", ""); };
  chkTags.checked = comTags(); aplicarTags();
  chkTags.addEventListener("change", () => { local.tags = chkTags.checked; gravar(); aplicarTags(); });
  btnTags.hidden = !(Q.tags ?? []).some((x) => x.itens); chkTags.closest("label").hidden = btnTags.hidden && !(Q.releases ?? []).length;
  const rotuloTags = () => { btnTags.textContent = "Tags" + (filtroTags.size ? " (" + filtroTags.size + ")" : "") + " ▾"; };
  function alternarTag(x) { if (filtroTags.has(x)) filtroTags.delete(x); else filtroTags.add(x); rotuloTags(); desenhar(); }
  menuTags.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const pares = Q.tags_parecidas ?? [], r = btnTags.getBoundingClientRect();
    // o filtro é dos cards: só as tags que algum item usa (as só de release ficam no roadmap)
    menuTags.innerHTML = (Q.tags ?? []).filter((x) => x.itens).map((x) => '<label><input type="checkbox" data-filtra="' + esc(x.tag) + '"' + (filtroTags.has(x.tag) ? " checked" : "") + ">" + esc(x.tag) + "<b>" + x.itens + "</b></label>").join("")
      + (pares.length ? "<h3>Parecem a mesma</h3>" + pares.map((p) => '<div class="par"><span>' + esc(p.de) + " → " + esc(p.para) + "</span>" + (grava ? '<button type="button" data-de="' + esc(p.de) + '" data-para="' + esc(p.para) + '" title="Troca ' + esc(p.de) + " por " + esc(p.para) + ' em todos os itens, num commit">Juntar</button>' : "") + "</div>").join("") : "")
      + (filtroTags.size ? '<button type="button" data-limpar>Limpar o filtro</button>' : "");
    menuTags.style.top = r.bottom + 4 + "px"; menuTags.style.left = Math.min(r.left, innerWidth - 280) + "px";
  });
  menuTags.addEventListener("change", (e) => { const x = e.target.closest("[data-filtra]"); if (x) alternarTag(x.dataset.filtra); });
  menuTags.addEventListener("click", async (e) => {
    if (e.target.closest("[data-limpar]")) { filtroTags.clear(); rotuloTags(); desenhar(); menuTags.hidePopover(); return; }
    const j = e.target.closest("[data-de]");
    if (!j) return;
    if (!confirm("Trocar a tag " + j.dataset.de + " por " + j.dataset.para + " em todos os itens?")) return;
    j.disabled = true;
    try {
      const r = await (await fetch(BASE + "/acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify({ tipo: "juntar-tags", de: j.dataset.de, para: j.dataset.para }) })).json();
      if (!r.ok) throw new Error(r.erro || "não gravou");
      location.reload();
    } catch (x) { alert(x.message); j.disabled = false; }
  });
  $("#lista").addEventListener("click", (e) => { const tg = e.target.closest(".tag[data-tag]"); if (tg) alternarTag(tg.dataset.tag); });
  // o filtro da release: uma ou mais (vale o item de qualquer delas), e "sem release"
  const btnRel = $("#rel-btn"), menuRel = $("#rel-menu"), RELS = Q.releases ?? [];
  btnRel.hidden = !RELS.length;
  const rotuloRel = () => { btnRel.textContent = "Release" + (filtroRel.size ? " (" + filtroRel.size + ")" : "") + " ▾"; };
  menuRel.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const r = btnRel.getBoundingClientRect();
    // em árvore: a release e, recuadas logo abaixo, as sub-releases dela
    const arvore = RELS.filter((x) => !x.dentro_de).flatMap((x) => [x, ...RELS.filter((s) => s.dentro_de === x.release)]);
    menuRel.innerHTML = [...arvore.map((x) => [x.release, x.release, x.concluida_em ? "concluída" : "", x.dentro_de]), ["", "sem release", ""]].map(([v, rot, nota, sub]) => '<label' + (sub ? ' class="rel-sub" title="dentro de ' + esc(sub) + '"' : "") + '><input type="checkbox" data-rel="' + esc(v) + '"' + (filtroRel.has(v) ? " checked" : "") + ">" + esc(rot) + (nota ? "<small>" + nota + "</small>" : "") + "</label>").join("");
    menuRel.style.top = r.bottom + 4 + "px"; menuRel.style.left = Math.min(r.left, innerWidth - 220) + "px";
  });
  menuRel.addEventListener("change", (e) => { const x = e.target.closest("[data-rel]"); if (!x) return; if (x.checked) filtroRel.add(x.dataset.rel); else filtroRel.delete(x.dataset.rel); rotuloRel(); desenhar(); });
  rotuloRel();
  // o link da tag na página do item (/#tag=<tag>) abre o quadro já filtrado
  const daPagina = /^#tag=(.+)$/.exec(location.hash);
  if (daPagina) filtroTags.add(decodeURIComponent(daPagina[1]));
  rotuloTags();
  const seg = $("#vista"), marcar = () => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === vista)));
  seg.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { vista = local.vista = b.dataset.v; gravar(); marcar(); desenhar(); } });
  $("#busca").addEventListener("input", (e) => { texto = e.target.value.trim().toLowerCase(); desenhar(); });
  $("#copiar").addEventListener("click", async (e) => {
    const json = JSON.stringify(exportar(cfg), null, 2) + "\n";
    try { await navigator.clipboard.writeText(json); e.target.textContent = "Copiado"; setTimeout(() => { e.target.textContent = "Copiar JSON"; }, 2000); }
    catch { prompt("Copie o JSON:", json); }
  });
  $("#descartar").addEventListener("click", () => { cfg = structuredClone(servido); mudou(); });
  // quem está no quadro e o que pode: sem `produto`, só os itens em que a pessoa é a responsável da tarefa em curso
  const meus = Q.itens.filter((c) => c.pode && !TERMINAL.has(c.status)).length;
  // na barra, só o que muda o uso: "Só leitura" (o motivo no title). Quem grava e o que pode vai no rodapé
  const quem = !G ? "" : !grava ? "Só leitura: " + G.motivo
    : (G.usuario.nome ?? G.usuario.usuario) + (produto ? " (produto)" : meus ? " · só os seus itens (" + meus + ")" : " · sem item seu em aberto");
  $("#gravacao").textContent = G && !grava ? "Só leitura" : "";
  $("#gravacao").title = G && !grava ? G.motivo : "";
  $("#gravacao").hidden = !G || grava;
  const g = new Date(D.gerado_em), p2 = (x) => String(x).padStart(2, "0");
  $("#gerado").textContent = "Gerado em " + p2(g.getDate()) + "/" + p2(g.getMonth() + 1) + "/" + g.getFullYear() + " " + p2(g.getHours()) + ":" + p2(g.getMinutes()) + ":" + p2(g.getSeconds()) + (quem ? " · " + quem : "");
  marcar(); desenhar();

  // o servidor fechou (Ctrl+C): a página sai; se ele voltar na mesma porta, recarrega
  const vivo = new EventSource("/vivo");
  vivo.onerror = () => { $("#fora").hidden = false; };
  vivo.onopen = () => { if (!$("#fora").hidden) location.reload(); };
}

export const AVE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 20 175 185" class="ave" aria-hidden="true"><polygon points="56,57 70,42 90,38 104,46 106,62 84,74 57,70" style="fill:var(--cyan);stroke:var(--cyan)" stroke-width=".6" stroke-linejoin="round"/><polygon points="84,74 106,62 118,74 116,92 92,94" style="fill:var(--lime);stroke:var(--lime)" stroke-width=".6" stroke-linejoin="round"/><polygon points="57,70 84,74 92,94 86,122 70,112 60,92" style="fill:var(--brand);stroke:var(--brand)" stroke-width=".6" stroke-linejoin="round"/><polygon points="92,94 116,92 134,108 112,124 86,122" style="fill:var(--navy);stroke:var(--navy)" stroke-width=".6" stroke-linejoin="round"/><polygon points="86,122 112,124 132,152 118,170 94,146" style="fill:var(--green);stroke:var(--green)" stroke-width=".6" stroke-linejoin="round"/><polygon points="134,108 150,128 150,154 132,152 112,124" style="fill:var(--orange);stroke:var(--orange)" stroke-width=".6" stroke-linejoin="round"/><polygon points="132,152 150,154 180,196 164,198" style="fill:var(--teal);stroke:var(--teal)" stroke-width=".6" stroke-linejoin="round"/><polygon points="36,64 56,57 57,70" fill="#1B1F1C"/><circle cx="82" cy="54" r="4.6" fill="#0E1210"/><circle cx="83.6" cy="52.4" r="1.4" fill="#fff"/></svg>`;
export const SOL = `<svg class="sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
export const LUA = `<svg class="lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
export const PALETA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/></svg>`;
export const CERTO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>`;
export const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Os links para o time, no modo --rede: um por endereço IPv4 da máquina. No WSL em modo NAT os endereços do Linux só
 *  valem dentro da máquina: o link é o do Windows (o endereço da rota padrão dele, pelo PowerShell) e `dica` traz os
 *  comandos que encaminham a porta para o WSL. Sem conseguir perguntar ao Windows, ficam os endereços do Linux. */
export function linksDaRede(porta, exec) {
  const daqui = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  const url = (ip) => `http://${ip}:${porta}/`;
  let wsl = false;
  try { wsl = /microsoft/i.test(fs.readFileSync("/proc/sys/kernel/osrelease", "utf8")); } catch { /* fora do Linux */ }
  if (!wsl || !exec) return { urls: daqui.map(url), dica: null };
  const roda = (cmd, args) => { try { const r = exec(cmd, args, { timeout: 10000 }); return r?.status === 0 ? String(r.stdout ?? "") : ""; } catch { return ""; } };
  if (/mirrored/i.test(roda("wslinfo", ["--networking-mode"]))) return { urls: daqui.map(url), dica: null };
  const doWindows = roda("powershell.exe", ["-NoProfile", "-Command", "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway }).IPv4Address.IPAddress"])
    .split(/\r?\n/).map((l) => l.trim()).filter((l) => /^\d+\.\d+\.\d+\.\d+$/.test(l));
  if (!doWindows.length || !daqui.length) return { urls: daqui.map(url), dica: null };
  return { urls: doWindows.map(url), dica: `WSL em modo NAT: para o link acima abrir, encaminhe a porta no PowerShell do Windows (como administrador):\n`
    + `    netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=${porta} connectaddress=${daqui[0]} connectport=${porta}\n`
    + `    New-NetFirewallRule -DisplayName "Sabia ${porta}" -Direction Inbound -Protocol TCP -LocalPort ${porta} -Action Allow` };
}

/** A página: HTML único, sem rede, com o JSON da `sabia status` embutido em <script id="dados">. Com `documentos` no
 *  JSON (`documentos.mjs`), as abas levam às telas de documentação (`telas.mjs`); a sprint é filtro só do quadro. */
/** O tipo do projeto no topo: "Scrum · Escopo fechado · prazo 02/04/2027". */
const tipoNoTopo = ({ modo, escopo, prazo }) => (modo && escopo ? `<a class="tipo-p" href="#projeto" title="O que isso significa">${modo === "kanban" ? "Kanban" : "Scrum"} · Escopo ${esc(escopo)}${prazo ? `<span>· prazo ${prazo.split("-").reverse().join("/")}</span>` : ""}</a>` : "");

export function paginaHtml(status, token = "") {
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>Quadro · ${esc(status.projeto)}</title>
<script>(${tema})()</script>
<style>${CSS}${CSS_TELAS}${CSS_GANTT}${CSS_GRAFO}</style>
<style>.cartao a.id,.lista a.id{color:inherit;text-decoration:none}.cartao a.id:hover,.lista a.id:hover{text-decoration:underline}.cartao[data-card]{cursor:pointer}</style>
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(status.sabia)}</span>
  <span class="onde" id="onde">Quadro Kanban<span>${esc(status.projeto)}</span></span>
  ${status.painel?.equipes.length ? `<label class="campo">Equipe <select id="equipe-sel" autocomplete="off">${status.painel.equipes.map((e) => `<option value="${esc(e.base)}"${e.base === status.painel.base ? " selected" : ""}>${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}<option value="/acompanhamento">Todas as equipes</option></select></label>` : ""}
  ${tipoNoTopo(status)}
  <div class="tema">
    <button type="button" class="modo-sw" role="switch" aria-checked="false" aria-label="Modo escuro" title="Claro ou escuro"><span class="trilha">${SOL}${LUA}</span><span class="botao">${SOL}${LUA}</span></button>
    <button type="button" class="tema-btn" popovertarget="temas" aria-label="Paleta" title="Paleta">${PALETA}</button>
    <div id="temas" popover role="menu" aria-label="Paleta">
      <button type="button" role="menuitemradio" data-v="sobria-sabia"><i class="sobria-sabia"></i>Sóbria${CERTO}</button>
      <button type="button" role="menuitemradio" data-v="sabia"><i class="sabia"></i>Sabiá${CERTO}</button>
    </div>
  </div>
</header>
<nav class="abas" id="abas" aria-label="Telas" hidden></nav>
<div class="ciclo" id="ciclo"></div>
<div class="barra">
  <label class="campo">Sprint <select id="sprint"></select></label>
  <button type="button" class="btn" id="sprint-mais" popovertarget="sprint-menu" aria-label="Review e retrospectiva da sprint" title="Review e retrospectiva da sprint" hidden>⋯</button>
  <div id="sprint-menu" popover role="menu" aria-label="Cerimônias da sprint"></div>
  <div class="seg" id="vista" role="group" aria-label="Vista"><button type="button" data-v="quadro">Quadro</button><button type="button" data-v="epicos">Épicos</button><button type="button" data-v="lista">Lista</button></div>
  <div class="chips" id="tipos" role="group" aria-label="Tipos de item"></div>
  <label class="chk" title="Mostrar ou esconder as tags e a release nos cards (os filtros valem do mesmo jeito)"><input type="checkbox" id="ver-tags">Tags</label>
  <button type="button" class="btn" id="tags-btn" popovertarget="tags-menu" aria-label="Filtrar por tag">Tags ▾</button>
  <div id="tags-menu" popover aria-label="Filtrar por tag"></div>
  <button type="button" class="btn" id="rel-btn" popovertarget="rel-menu" aria-label="Filtrar por release">Release ▾</button>
  <div id="rel-menu" popover aria-label="Filtrar por release"></div>
  <input class="busca" id="busca" type="search" placeholder="Filtrar por id, título, responsável ou tag" aria-label="Filtrar por id, título, responsável ou tag">
  <div class="config">
    <p id="gravacao"></p>
    <p id="rascunho" role="status" hidden>Colunas alteradas só neste navegador: grave o JSON em <code>${esc(status.quadro.config.arquivo)}</code></p>
    <button type="button" class="btn" id="descartar" hidden>Descartar</button>
    <button type="button" class="btn" id="ocultas-btn" popovertarget="ocultas" hidden></button>
    <div id="ocultas" popover></div>
    <button type="button" class="btn pri" id="copiar" hidden title="Copia a configuração das colunas (ordem, nomes, ocultas e cores) para gravar em ${esc(status.quadro.config.arquivo)}">Copiar JSON</button>
    <button type="button" class="btn pri" id="novo" hidden>+ Novo item</button>
  </div>
</div>
<main class="mesa"><div class="quadro" id="quadro"></div><div class="lista" id="lista" hidden></div><div class="lista" id="telas"></div></main>
<footer class="rodape"><span id="gerado"></span><span>Sabiá ${esc(status.sabia)}</span></footer>
<div id="menu" popover></div>
<div id="cores-menu" popover role="menu" aria-label="Cor da raia"></div>
<dialog id="modal" aria-labelledby="modal-titulo"></dialog>
<div class="fora" id="fora" role="alert" hidden><h1>O quadro foi encerrado</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
<script id="dados" type="application/json">${JSON.stringify(status).replace(/</g, "\\u003c")}</script>
<script>${scriptDasTags()}</script>
<script>${scriptDoGantt()}</script>
<script>${scriptDoGrafo()}</script>
<script>(${clienteTransicoes})()</script>
<script>(${cliente})()</script>
<script>const ID_FONTE = ${JSON.stringify(ID_FONTE)};</script>
<script>${telasDe}
(${telasCliente})()</script>
</body>
</html>`;
}

/** Servidor local: GET / (a página), /dados.json (o JSON cru), /vivo (o sinal de que o servidor segue de pé) e
 *  POST /acao (uma mudança do quadro, com o token que só a página conhece). `gerar` roda a cada carga, para a página
 *  mostrar o projeto de agora. Sem porta pedida, usa a PORTA (na rede, a PORTA_REDE) e, com ela ocupada, uma livre. `fechou` resolve quando o
 *  servidor fecha de fato (conexões incluídas). Com várias equipes, `porEquipe(req)` diz de quem é o endereço: → { url (sem o
 *  prefixo da equipe), gerar, acao, rotas }, { ir } (para onde mandar) ou { corpo } (a página pronta). */
export function servirQuadro(gerar, { porta, host = "127.0.0.1", acao, item, rotas, porEquipe, parado = () => null, livre = false } = {}) {
  const token = randomUUID();
  const server = http.createServer((req, res) => {
    const fim = (codigo, corpo, tipo = "text/plain; charset=utf-8", cabecalhos = {}) => { res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store", ...cabecalhos }); res.end(corpo); };
    const json = (codigo, o) => fim(codigo, JSON.stringify(o), "application/json; charset=utf-8");
    // o projeto que saiu desta versão com o painel aberto (o git trouxe outra): nada se lê nem se grava
    const motivo = parado();
    if (motivo) return req.method === "GET" ? fim(409, `sabia painel: ${motivo}`) : json(409, { erro: motivo });
    const alvo = porEquipe?.(req);
    if (alvo?.ir) return fim(302, "", undefined, { location: alvo.ir });
    if (alvo?.corpo) return fim(200, alvo.corpo, "text/html; charset=utf-8");
    if (alvo) req.url = alvo.url;
    const { gerar: ler, acao: agir, rotas: outras } = alvo ?? { gerar, acao, rotas };
    // pela rede (--rede) o quadro só mostra: quem grava é quem o abriu, na máquina dela
    const local = LOCAIS.includes(req.socket.remoteAddress);
    const doPedido = () => { const st = ler(); if (!local && st.quadro?.gravacao) st.quadro.gravacao = { ...st.quadro.gravacao, ok: false, motivo: "pela rede, o quadro só mostra" }; return st; };
    // as outras páginas do painel (a review e a retrospectiva): quem atende devolve true
    if (outras?.(req, res, { local, token })) return;
    const doTerminal = req.method === "POST" && req.url.startsWith("/terminal/");
    if (req.method === "POST" && (req.url === "/acao" || doTerminal)) {
      // só a página deste servidor grava e abre terminal: o token está nela, e o pedido vem da própria origem e da própria máquina
      const origem = req.headers.origin;
      if (!(doTerminal ? item : agir) || !local || req.headers["x-sabia-token"] !== token || (origem && origem !== `http://${req.headers.host}`)) return json(403, { erro: "pedido recusado" });
      // abrir um processo pede mais: a Origem é obrigatória, e o Host tem de ser o deste servidor (contra DNS rebinding)
      const porta = server.address().port;
      if (doTerminal && (!origem || ![`127.0.0.1:${porta}`, `localhost:${porta}`, `[::1]:${porta}`].includes(req.headers.host))) return json(403, { erro: "pedido recusado" });
      let corpo = "";
      req.on("data", (d) => { corpo += d; if (corpo.length > 65536) req.destroy(); });
      req.on("end", () => {
        if (doTerminal) return Promise.resolve().then(() => item.post(req.url, JSON.parse(corpo))).then((r) => json(200, { ok: true, ...r }), (e) => json(e.codigo ?? 400, { erro: e.message }));
        try { json(200, { ok: true, ...agir(JSON.parse(corpo)) }); } catch (e) { json(400, { erro: e.message }); }
      });
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "use GET");
    // a página do item e o xterm.js dela
    if (item && /^\/(item|vendor)\//.test(req.url))
      return void item.get(req.url, { local, token }).then((r) => (r ? fim(r.codigo, r.corpo, r.tipo, r.cabecalhos) : fim(404, "não encontrado")), (e) => fim(500, `sabia painel: ${e.message}`));
    if (req.url === "/vivo") { res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" }); return res.write(": vivo\n\n"); }
    try {
      if (req.url === "/dados.json") return fim(200, JSON.stringify(doPedido(), null, 2), "application/json; charset=utf-8");
      if (req.url === "/" || req.url === "/index.html") return fim(200, paginaHtml(doPedido(), token), "text/html; charset=utf-8");
    } catch (e) { return fim(500, `sabia painel: ${e.message}`); }
    return fim(404, "não encontrado");
  });
  // o terminal do item chega por WebSocket; sem a página do item, nenhum Upgrade é aceito
  server.on("upgrade", (req, socket, head) => (item ? item.upgrade(req, socket, head, server.address().port) : socket.destroy()));
  return new Promise((resolve, reject) => {
    let fecharFechou;
    const fechou = new Promise((r) => { fecharFechou = r; });
    server.on("error", (e) => (e.code === "EADDRINUSE" && !porta ? server.listen(0, host) : reject(e)));
    server.on("listening", () => {
      const { port } = server.address();
      server.on("close", fecharFechou);
      resolve({
        url: `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}/`, porta: port, host, token,
        fechar: () => { item?.fechar(); if (server.listening) { server.close(); server.closeAllConnections?.(); } else fecharFechou(); },
        fechou,
      });
    });
    server.listen(livre ? 0 : porta || (host === "0.0.0.0" ? PORTA_REDE : PORTA), host);  // livre: uma porta qualquer (os testes)
  });
}
