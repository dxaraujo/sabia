// O Acompanhamento: a página gerencial de todas as equipes, no `sabia roadmap` e na opção "Todas as equipes" do seletor
// do painel. Só lê: o backlog, o `roadmap.md`, os acordos e o trabalho de cada equipe na branch base dela, no remoto
// (`roadmapCompleto`). Um cartão por projeto, com o avanço no mês, na quinzena ou na semana, a previsão, as entregas e os
// avisos, e no fim o Gantt das releases (`sabiaGantt`), um grupo por equipe. O cálculo está no gerencial.mjs. O servidor
// do `sabia roadmap` não tem ação nenhuma: cada carga lê de novo (o fetch do remoto vale por um minuto).
import http from "node:http";
import path from "node:path";
import { CSS, tema, AVE, SOL, LUA, PALETA, CERTO, esc, linksDaRede } from "./kanban.mjs";
import { CSS_TELAS } from "./telas.mjs";
import { CSS_GANTT, scriptDoGantt } from "./gantt.mjs";
import { remotoDoProjeto, roadmapCompleto } from "./remoto.mjs";

// portas fixas, como as do painel (o tema fica guardado por origem), e outras que as dele, para os dois abrirem juntos
const PORTA = 4791, PORTA_REDE = 4781;

/** Os dados da página: o `roadmapCompleto` com o nome do projeto; a equipe sem nome (o projeto de uma equipe só)
 *  leva o do projeto. */
export function dadosDoAcompanhamento({ projeto = ".", exec, agora = new Date() } = {}) {
  const raiz = path.resolve(projeto), nome = path.basename(raiz), r = roadmapCompleto(raiz, remotoDoProjeto(raiz, exec), { hoje: agora.toISOString().slice(0, 10) });
  for (const e of r.equipes) e.nome ??= nome;
  return { versao: 1, projeto: nome, gerado_em: agora.toISOString(), ...r };
}

const CSS_PAGINA = `
body{overflow:auto}
main{padding:16px 20px 40px}
.a-barra{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;margin:0 0 14px}
.a-barra span{font-size:13px;color:var(--muted)}
.a-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:16px;margin-bottom:16px}
.a-pj{container-type:inline-size;padding:18px 20px;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.a-pj>header{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;margin-bottom:10px}
.a-pj h2{font-size:15px;line-height:20px}
.a-pj h2 a{color:var(--title)}
.a-pj>header p{margin-left:auto;font-size:13px;text-align:right;color:var(--muted)}
.a-selo{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;background:var(--suave);font:600 12px/20px var(--body);color:var(--title);white-space:nowrap}
.a-n{display:grid;gap:18px;margin:0 0 18px}
.a-n p{font-size:13px;line-height:18px;color:var(--muted)}
.a-n .gr{font:700 34px/40px var(--display);color:var(--title)}
.a-n .gr small{margin-left:8px;font:400 14px/20px var(--body);color:var(--muted)}
.a-bp{position:relative;display:block;height:10px;margin:8px 0;border-radius:5px;background:color-mix(in srgb,var(--brand) 20%,var(--card))}
.a-bp i{display:block;height:100%;border-radius:5px;background:var(--brand)}
.a-bp b{position:absolute;top:-4px;width:2px;height:18px;margin-left:-1px;background:var(--title)}
.a-n dl{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 20px;margin:0}
.a-n dt{margin-bottom:2px;font-size:12px;line-height:17px;color:var(--muted)}
.a-n dd{margin:0;font:600 15px/20px var(--display);color:var(--title)}
.a-n dd small{display:block;margin-top:2px;font:400 12px/17px var(--body);color:var(--muted)}
@container (max-width:540px){.a-n dl{grid-template-columns:1fr 1fr}}
.a-mini{display:block;width:100%;height:auto}
.a-mini text{font:400 11px var(--body);fill:var(--muted)}
.a-mini .grade{stroke:var(--suave-h);stroke-width:1}
.a-mini .plan{fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:2 5;stroke-linecap:round}
.a-mini .prazo{stroke:var(--critico);stroke-width:2}
.a-mini .p85{stroke:var(--brand);stroke-width:2;stroke-dasharray:6 5}
.a-mini .feito{fill:none;stroke:var(--brand);stroke-width:3;stroke-linejoin:round}
.a-mini .bola{fill:var(--brand);stroke:var(--card);stroke-width:2}
.a-leg{margin:-4px 2px 14px}
.a-rp{display:grid;grid-template-columns:1fr 1fr;gap:16px 20px;margin-top:18px;padding-top:16px;border-top:1px solid var(--suave)}
.a-n+.a-rp{margin-top:0}
.a-rp h3{margin-bottom:9px;font:400 12px/17px var(--body);color:var(--muted)}
.a-bs{display:flex;align-items:flex-end;gap:8px}
.a-bs span{flex:1;display:flex;flex-direction:column;align-items:center;min-width:0;max-width:44px}
.a-bs b{margin-bottom:2px;font:600 11.5px/16px var(--body);color:var(--title)}
.a-bs i{width:100%;border-radius:3px;background:var(--brand)}
.a-bs small{height:16px;margin-top:3px;font-size:11px;line-height:16px;color:var(--muted);white-space:nowrap}
.a-av{display:grid;gap:7px;margin:0;padding:0;list-style:none}
.a-av li{display:flex;align-items:baseline;gap:8px;font-size:13px;line-height:20px;color:var(--title)}
:is(.a-av,.a-selo) .ponto.neutro{background:var(--muted)}
`;

// A página no navegador: os indicadores, desenhados de novo quando muda o período, e o Gantt de todas, desenhado uma vez.
function cliente() {
  const D = JSON.parse(document.getElementById("dados").textContent), $ = (s) => document.querySelector(s), hoje = D.hoje;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const n = (x) => (x == null ? "—" : String(x).replace(".", ",")), pl = (q, um, muitos) => n(q) + " " + (q === 1 ? um : muitos);
  const br = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), dia = (d) => br(d).slice(0, 5), dif = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"], ponto = (c) => '<span class="ponto ' + c + '"></span>';
  const JAN = { mes: ["Mês", 30, "mês"], quinzena: ["Quinzena", 15, "quinzena"], semana: ["Semana", 7, "semana"] };
  const FAROL = { verde: ["ok", "no prazo"], amarelo: ["atencao", "no limite"], vermelho: ["critico", "atrasado"] };
  let jan = "mes"; try { const x = localStorage.getItem("sabia-acompanhamento"); if (JAN[x]) jan = x; } catch {}
  const EQ = D.equipes, COM = EQ.filter((e) => e.acompanhamento), folhas = (e) => (e.roadmap ? e.roadmap.releases.flatMap((r) => (r.subs && r.subs.length ? r.subs : [r])) : []);
  const titulo = (e, aba) => (e.href ? '<a href="' + esc(e.href) + "#" + aba + '">' + esc(e.nome) + "</a>" : esc(e.nome));
  const tile = (rot, val, sub, est) => '<div class="tile"><p class="rot">' + rot + '</p><p class="val">' + val + "</p>" + (est ? '<p class="estado">' + ponto(est[0]) + est[1] + "</p>" : "") + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>";
  // a distância em dias; de duas semanas em diante, em semanas
  const tempo = (d) => { const s = Math.round(Math.abs(d) / 7); return Math.abs(d) < 14 ? pl(Math.abs(d), "dia", "dias") : pl(s, "semana", "semanas"); };
  const folgaTx = (d) => (d === 0 ? "termina no dia" : tempo(d) + (d > 0 ? " de folga" : " de atraso"));
  const pontos = (v) => { const x = Math.round(v * 10) / 10; return (x > 0 ? "+" : x < 0 ? "−" : "") + n(Math.abs(x)) + (Math.abs(x) === 1 ? " ponto" : " pontos"); };
  // a situação do projeto no período: a janela, a folga, o quanto a previsão andou e, no escopo aberto, a release atual
  const situacao = (e) => {
    const a = e.acompanhamento, j = a.janelas[jan], o = { a, j };
    if (e.escopo === "fechado") {
      const p = a.previsao && a.previsao.p85;
      Object.assign(o, { farol: a.farol, p85: p, folga: p && e.prazo ? dif(p, e.prazo) : null, moveu: p && j.p85 ? dif(j.p85, p) : null, pronto: !!a.total && a.feitos === a.total });
    } else {
      const r = folhas(e).find((x) => !x.concluida_em), p = r && r.previsao;
      Object.assign(o, { rel: r, farol: p && p.farol, folga: p && r.fim ? dif(p.p85, r.fim) : null, passou: !!(r && r.fim && r.fim < hoje) });
    }
    return o;
  };
  const selo = (e, s) => { const f = s.pronto ? ["ok", "concluído"] : FAROL[s.farol] || (s.passou ? ["critico", "atrasado"] : (e.escopo === "fechado" ? e.prazo : s.rel && s.rel.fim) ? ["neutro", "sem previsão"] : ["neutro", "sem prazo"]); return '<span class="a-selo">' + ponto(f[0]) + f[1] + "</span>"; };
  const barra = (pct, plan) => '<span class="a-bp" role="img" aria-label="' + n(pct) + "% feito" + (plan != null ? ", " + n(plan) + "% planejado para hoje" : "") + '"><i style="width:' + pct + '%"></i>' + (plan != null ? '<b style="left:' + plan + '%" title="planejado para hoje: ' + n(plan) + '%"></b>' : "") + "</span>";
  function avisos(e, s) {
    const L = [], q = e.parados || {};
    if (e.escopo === "fechado" && s.folga < 0) L.push(["critico", "Passa do prazo em " + tempo(s.folga)]);
    if (e.escopo !== "fechado" && s.passou) L.push(["critico", s.rel.release + " passou do fim há " + tempo(dif(s.rel.fim, hoje))]);
    if (q.por_outra) L.push(["critico", pl(q.por_outra, "item parado", "itens parados") + " por outra equipe"]);
    if (e.escopo === "fechado" && s.moveu > 6) L.push(["atencao", "Previsão piorou " + tempo(s.moveu)]);
    if (e.escopo !== "fechado" && s.rel && !s.rel.fim) L.push(["neutro", s.rel.release + " sem data de fim"]);
    if (q.liberados) L.push(["ok", pl(q.liberados, "item já pode ser retomado", "itens já podem ser retomados")]);
    return L.length ? '<ul class="a-av">' + L.map(([c, x]) => "<li>" + ponto(c) + "<span>" + esc(x) + "</span></li>").join("") + "</ul>" : '<p class="geral">Nada a destacar</p>';
  }
  function entregas(a) {
    const d = a.entregas[jan], mx = Math.max(1, ...d.map((x) => x.n)), rot = (x) => (jan === "mes" ? MES[+x.inicio.slice(5, 7) - 1] : dia(x.inicio)), longo = (x) => (jan === "mes" ? rot(x) + (x.fim === hoje ? ", até hoje" : "") : "de " + dia(x.inicio) + " a " + dia(x.fim));
    return '<div class="a-bs" role="img" aria-label="Itens entregues por ' + JAN[jan][2] + ": " + d.map((x) => rot(x) + " " + x.n).join(", ") + '">' + d.map((x, k) => '<span title="' + longo(x) + ": " + pl(x.n, "item", "itens") + '"><b>' + x.n + '</b><i style="height:' + Math.max(2, 40 * x.n / mx) + 'px"></i><small>' + (jan !== "semana" || k === 0 || k === d.length - 1 ? rot(x) : "") + "</small></span>").join("") + "</div>";
  }
  const rodape = (e, s) => '<div class="a-rp"><div><h3>Entregas por ' + JAN[jan][2] + "</h3>" + entregas(s.a) + "</div><div><h3>Atenção</h3>" + avisos(e, s) + "</div></div>";
  // o feito mês a mês, o planejado, o prazo e a previsão
  function grafico(e, s) {
    const a = s.a, W = 640, H = 190, L = 40, B = 20, T = 8, fim = [e.prazo, s.p85, hoje, a.plano && a.plano[a.plano.length - 1][0]].filter(Boolean).sort().at(-1), X = (d) => L + (W - L - 10) * Math.min(1, dif(a.inicio, d) / Math.max(1, dif(a.inicio, fim))), Y = (v) => T + (H - T - B) * (1 - v / 100), ms = [];
    for (let m = a.inicio.slice(0, 7); m <= fim.slice(0, 7);) { const [y, k] = m.split("-").map(Number); m = k === 12 ? y + 1 + "-01" : y + "-" + String(k + 1).padStart(2, "0"); if (m <= fim.slice(0, 7)) ms.push(m); }
    const passo = Math.ceil(ms.length / 12);
    return '<svg class="a-mini" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Feito' + (e.prazo ? " e planejado" : "") + " de " + esc(e.nome) + ', mês a mês">' + [0, 50, 100].map((v) => '<line class="grade" x1="' + L + '" x2="' + (W - 10) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + "%</text>").join("")
      + ms.map((m, k) => (k % passo || X(m + "-01") > W - 20 ? "" : '<text x="' + X(m + "-01") + '" y="' + (H - 4) + '" text-anchor="middle">' + MES[+m.slice(5) - 1] + "</text>")).join("")
      + (a.plano ? '<polyline class="plan" points="' + a.plano.map(([d, v]) => X(d) + "," + Y(v)).join(" ") + '"/>' : "")
      + (e.prazo ? '<line class="prazo" x1="' + X(e.prazo) + '" x2="' + X(e.prazo) + '" y1="' + T + '" y2="' + Y(0) + '"><title>prazo ' + br(e.prazo) + "</title></line>" : "")
      + (s.p85 ? '<line class="p85" x1="' + X(hoje) + '" y1="' + Y(a.pct) + '" x2="' + X(s.p85) + '" y2="' + Y(100) + '"/>' : "")
      + '<polyline class="feito" points="' + X(a.inicio) + "," + Y(0) + " " + a.curva.map((m) => X(m.em) + "," + Y(m.pct)).join(" ") + '"/>' + a.curva.map((m) => '<circle class="bola" cx="' + X(m.em) + '" cy="' + Y(m.pct) + '" r="4"><title>' + br(m.em) + ": " + n(m.pct) + "% feito" + (m.plan != null ? ", " + n(m.plan) + "% planejado" : "") + "</title></circle>").join("") + "</svg>";
  }
  const dado = (t, v, sub) => "<div><dt>" + t + "</dt><dd>" + v + (sub ? "<small>" + sub + "</small>" : "") + "</dd></div>";
  // só na migração: entregue não é conferido
  const legado = (e) => (e.conferencia ? dado(e.conferencia.conta === "cenário" ? "Versão conferida" : "Legado conferido", Math.floor(e.conferencia.pct) + "%", e.conferencia.provadas + " de " + (e.conferencia.conta === "cenário" ? pl(e.conferencia.total, "cenário", "cenários") : pl(e.conferencia.total, "regra", "regras"))) : "");
  function fechado(e) {
    const s = situacao(e), a = s.a, j = s.j;
    return '<section class="a-pj" data-equipe="' + esc(e.sigla) + '"><header><h2>' + titulo(e, "entregas") + "</h2>" + selo(e, s) + (e.meta ? "<p>" + esc(e.meta) + "</p>" : "") + '</header><div class="a-n"><div><p class="gr">' + Math.floor(a.pct) + "%<small>concluído</small></p>" + barra(a.pct, a.plan) + "<p>" + a.feitos + " de " + pl(a.total, "item", "itens") + (a.plan != null ? " · planejado para hoje: " + Math.round(a.plan) + "%" : "") + "</p></div><dl>"
      + dado("No período", pontos(a.pct - j.pct), pl(j.feitos, "entregue", "entregues") + ", " + pl(j.entraram, "novo", "novos"))
      + dado("Prazo", e.prazo ? br(e.prazo) : "sem prazo", s.folga != null ? folgaTx(s.folga) : "")
      + (s.pronto ? dado("Terminou em", a.concluido_em ? br(a.concluido_em) : "—") : dado("Previsão", s.p85 ? br(s.p85) : "—", s.p85 ? (s.moveu == null ? "com 85% de chance" : s.moveu ? tempo(s.moveu) + (s.moveu > 0 ? " mais tarde" : " mais cedo") : "sem mudança") : "ainda há pouco histórico"))
      + dado("Ritmo", a.media == null ? "—" : n(a.media) + " por " + a.unidade, a.precisa != null ? "o prazo pede " + n(a.precisa) : "") + legado(e) + "</dl></div>" + grafico(e, s) + rodape(e, s) + "</section>";
  }
  function aberto(e) {
    const s = situacao(e), a = s.a, r = s.rel, pct = r && r.total ? 100 * r.feitos / r.total : 0;
    return '<section class="a-pj" data-equipe="' + esc(e.sigla) + '"><header><h2>' + titulo(e, "entregas") + "</h2>" + selo(e, s) + '<p>escopo aberto: sem percentual do projeto</p></header><div class="a-n">' + (r ? '<div><p class="gr">' + Math.floor(pct) + "%<small>da " + esc(r.release) + "</small></p>" + barra(pct) + "<p>" + r.feitos + " de " + pl(r.total, "item", "itens") + " · " + esc(r.objetivos.join(" · ")) + "</p></div>" : "") + "<dl>"
      + dado("No período", pl(s.j.feitos, "item", "itens"), "antes, " + s.j.anterior) + dado("Desde o início", pl(a.feitos, "item", "itens"), a.media == null ? "" : n(a.media) + " por " + a.unidade)
      + (r ? dado("Fim da " + esc(r.release), r.fim ? br(r.fim) : "sem data", !r.fim ? "não há previsão" : s.folga != null ? folgaTx(s.folga) : "ainda sem previsão") : dado("Release", "nenhuma aberta")) + legado(e) + "</dl></div>" + rodape(e, s) + "</section>";
  }
  const amostra = (x) => '<svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true">' + x + "</svg>", traco = (cor, w, d) => amostra('<line x1="1" x2="25" y1="5" y2="5" stroke="' + cor + '" stroke-width="' + w + '"' + (d ? ' stroke-dasharray="' + d + '"' : "") + "/>");
  function desenhar() {
    const F = COM.filter((e) => e.escopo === "fechado"), A = COM.filter((e) => e.escopo !== "fechado"), S = new Map(COM.map((e) => [e, situacao(e)])), soma = (f) => COM.reduce((q, e) => q + f(e, S.get(e)), 0);
    const tot = soma((e, s) => s.j.feitos), ant = soma((e, s) => s.j.anterior), comPrazo = F.filter((e) => e.prazo), ok = comPrazo.filter((e) => S.get(e).pronto || S.get(e).farol === "verde").length, fora = comPrazo.length - ok, parados = soma((e) => (e.parados ? e.parados.total : 0)), outra = soma((e) => (e.parados ? e.parados.por_outra : 0));
    const marcos = COM.flatMap((e) => [...folhas(e).filter((r) => !r.concluida_em && r.fim).map((r) => ({ d: r.fim, e, t: "fim da " + r.release, f: r.previsao && r.previsao.farol })), ...(e.prazo && !S.get(e).pronto ? [{ d: e.prazo, e, t: "prazo do projeto", f: S.get(e).farol }] : [])]).filter((m) => m.d >= hoje).sort((a, b) => a.d.localeCompare(b.d)), mc = marcos[0];
    $("#periodo").textContent = COM.length ? dia(COM[0].acompanhamento.janelas[jan].de) + " a " + br(hoje) + ", comparado com os " + JAN[jan][1] + " dias anteriores" : "";
    for (const b of document.querySelectorAll("[data-jan]")) b.setAttribute("aria-pressed", String(b.dataset.jan === jan));
    $("#indicadores").innerHTML = !COM.length ? '<p class="nada">Nenhuma equipe com item no backlog ainda.</p>' : '<section class="painel"><div class="tiles">'
      + (comPrazo.length ? tile("Projetos no prazo", ok + " <small>de " + comPrazo.length + "</small>", "projetos de escopo fechado com prazo", fora ? ["critico", fora + " fora do prazo ou no limite"] : ["ok", "todos no prazo"]) : "")
      + tile("Itens entregues", tot, "nos " + JAN[jan][1] + " dias · antes, " + ant, [tot >= ant ? "ok" : "atencao", tot === ant ? "igual ao período anterior" : pl(Math.abs(tot - ant), "item", "itens") + (tot > ant ? " a mais" : " a menos")])
      + tile("Itens novos", soma((e, s) => s.j.entraram), "entraram no período, em todos os projetos") + tile("Itens parados", parados, outra ? outra + " por outra equipe" : "nenhum por outra equipe") + (mc ? tile("Próximo marco", dia(mc.d), esc(mc.t + " · " + mc.e.nome), FAROL[mc.f] || null) : "") + "</div></section>"
      + (F.length ? '<div class="a-g2">' + F.map(fechado).join("") + '</div><p class="g-leg a-leg"><span>' + traco("var(--brand)", 3) + "feito</span>" + (F.some((e) => e.acompanhamento.plano) ? "<span>" + traco("var(--muted)", 2, "2 4") + "planejado</span>" : "") + "<span>" + traco("var(--brand)", 2, "6 4") + "previsão, 85% de chance</span>" + (comPrazo.length ? "<span>" + traco("var(--critico)", 3) + "prazo</span>" : "") + "</p>" : "")
      + (A.length ? '<div class="a-g2">' + A.map(aberto).join("") + "</div>" : "");
  }
  const velhas = EQ.filter((e) => !e.atualizada), avs = EQ.flatMap((e) => (e.roadmap ? e.roadmap.avisos.filter((a) => /release|roadmap/i.test(a)).map((a) => [e, a]) : []));
  $("#avisos").innerHTML = velhas.length || avs.length ? '<ul class="velhas">' + [...velhas.map((e) => [e, "não atualizada: " + e.motivo]), ...avs].map(([e, a]) => "<li>" + ponto("atencao") + "<span><b>" + esc(e.nome) + "</b>: " + esc(a) + "</span></li>").join("") + "</ul>" : "";
  const grupos = EQ.map((e) => ({ titulo: titulo(e, "roadmap"), href: e.href ? e.href + "#roadmap" : null, prazo: e.prazo, releases: e.roadmap ? e.roadmap.releases : [], setas: e.roadmap ? e.roadmap.setas : [],
    nota: (e.modo === "kanban" ? "Kanban" : "Scrum") + " · escopo " + e.escopo + (!e.roadmap ? " · sem roadmap.md" : !e.roadmap.releases.length ? " · nenhuma release ainda" : "") }));
  const g = $("#gantt");
  if (grupos.some((x) => x.releases.length)) { g.innerHTML = '<section class="grafico"><header><h2>Roadmap de todas</h2><span>as releases de cada equipe no mesmo calendário</span><div class="dir">' + window.sabiaGantt.legenda(grupos) + "</div></header>" + window.sabiaGantt.html(grupos, { hoje }) + "</section>"; window.sabiaGantt.ligar(g); }
  document.querySelector(".a-barra").addEventListener("click", (e) => { const b = e.target.closest("[data-jan]"); if (b) { jan = b.dataset.jan; try { localStorage.setItem("sabia-acompanhamento", jan); } catch {} desenhar(); } });
  const sel = $("#equipe-sel");
  if (sel) sel.addEventListener("change", () => { location.href = sel.value + "/"; });
  desenhar();
}

/** A página: HTML único com o JSON embutido. `seletor`, no painel: [{ sigla, nome, base }], para trocar de equipe e para
 *  o nome de cada uma levar ao painel dela. */
export function paginaDoAcompanhamento(dados, { seletor = [] } = {}) {
  const base = new Map(seletor.map((e) => [e.sigla, e.base])), qual = { ...dados, equipes: dados.equipes.map((e) => (base.has(e.sigla) ? { ...e, href: `${base.get(e.sigla)}/` } : e)) };
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Acompanhamento · ${esc(dados.projeto)}</title>
<script>(${tema})()</script>
<style>${CSS}${CSS_TELAS}${CSS_GANTT}${CSS_PAGINA}</style>
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="onde">Acompanhamento<span>${esc(dados.projeto)}</span></span>
  ${seletor.length ? `<label class="campo">Equipe <select id="equipe-sel" autocomplete="off">${seletor.map((e) => `<option value="${esc(e.base)}">${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}<option value="${ROTA}" selected>Todas as equipes</option></select></label>` : ""}
  <div class="tema">
    <button type="button" class="modo-sw" role="switch" aria-checked="false" aria-label="Modo escuro" title="Claro ou escuro"><span class="trilha">${SOL}${LUA}</span><span class="botao">${SOL}${LUA}</span></button>
    <button type="button" class="tema-btn" popovertarget="temas" aria-label="Paleta" title="Paleta">${PALETA}</button>
    <div id="temas" popover role="menu" aria-label="Paleta">
      <button type="button" role="menuitemradio" data-v="sobria-sabia"><i class="sobria-sabia"></i>Sóbria${CERTO}</button>
      <button type="button" role="menuitemradio" data-v="sabia"><i class="sabia"></i>Sabiá${CERTO}</button>
    </div>
  </div>
</header>
<main><section class="tela" aria-label="Acompanhamento">
  <header class="cab-tela"><h1>Acompanhamento</h1><p class="resumo"><b>${dados.equipes.length} ${dados.equipes.length === 1 ? "projeto" : "projetos"}</b> · situação em ${esc(dados.hoje.split("-").reverse().join("/"))}</p><details class="fonte-btn"><summary>De onde vem · só leitura</summary><dl><dt>Fonte</dt><dd>o <code>backlog.md</code>, o <code>roadmap.md</code>, os acordos e o trabalho de cada equipe, na branch base dela no remoto</dd><dt>Quem altera</dt><dd>cada equipe, no painel e nos fluxos dela</dd><dt>Nota</dt><dd>A previsão do período anterior é recalculada com o que havia naquela data.</dd></dl></details></header>
  <div class="a-barra"><div class="seg" role="group" aria-label="Período"><button type="button" data-jan="mes" aria-pressed="true">Mês</button><button type="button" data-jan="quinzena" aria-pressed="false">Quinzena</button><button type="button" data-jan="semana" aria-pressed="false">Semana</button></div><span id="periodo"></span></div>
  <div id="avisos"></div>
  <div id="indicadores"></div>
  <div id="gantt"></div>
</section></main>
<script type="application/json" id="dados">${JSON.stringify(qual).replace(/</g, "\\u003c")}</script>
<script>${scriptDoGantt()}</script>
<script>(${cliente})()</script>
</body>
</html>`;
}

/** O endereço da página no painel (o do seletor, na opção "Todas as equipes"). */
export const ROTA = "/acompanhamento";

/** O comando: sobe o servidor (só GET: `/` e `/dados.json`), escreve o link no log e devolve { url, urls, porta,
 *  host, fechar, fechou }. Sem porta pedida, a PORTA (na rede, a PORTA_REDE) e, ocupada, uma livre. */
export function abrirAcompanhamento({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora } = {}) {
  host ??= rede ? "0.0.0.0" : "127.0.0.1";
  const ler = () => dadosDoAcompanhamento({ projeto, exec, agora: agora ?? new Date() });
  const server = http.createServer((req, res) => {
    const fim = (codigo, corpo, tipo = "text/plain; charset=utf-8") => { res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store" }); res.end(corpo); };
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "só leitura: use GET");
    const url = new URL(req.url, "http://sabia").pathname;
    try {
      if (url === "/dados.json") return fim(200, JSON.stringify(ler(), null, 2), "application/json; charset=utf-8");
      if (url === "/" || url === "/index.html") return fim(200, paginaDoAcompanhamento(ler()), "text/html; charset=utf-8");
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
      log(`Acompanhamento do projeto ${path.basename(path.resolve(projeto))}, só leitura (Ctrl+C encerra):\n\n  ${link(url)}\n${daRede.urls.map((u) => `  ${link(u)}  (na rede)\n`).join("")}${daRede.dica ? `\n  ${daRede.dica}\n` : ""}`);
      resolve({ url, urls: daRede.urls, porta: port, host, fechou, fechar: () => { if (server.listening) { server.close(); server.closeAllConnections?.(); } else fecharFechou(); } });
    });
    // porta 0: uma livre (os testes)
    server.listen(porta === 0 ? 0 : pedida || (host === "0.0.0.0" ? PORTA_REDE : PORTA), host);
  });
}
