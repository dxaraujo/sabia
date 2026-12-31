// O burn-up (do projeto e da conferência): o desenho, a largura e a dica do período sob o ponteiro.
import { DOC, caixa, dia, n, pl } from "./dados.mjs";
import { dataBr, esc } from "../texto.mjs";
import { diasEntre } from "../../../projeto/datas.mjs";

// o planejado: a linha de base do cronograma ou, sem ela, a reta do início ao prazo; sem os dois, não existe
const planejado = (B, d) => {
  const L = B.plano, k = L ? L.findIndex(([x]) => x >= d) : 0;
  if (!L) return null;
  if (k <= 0) return k < 0 ? L[L.length - 1][1] : L[0][1];
  const [a, u] = L[k - 1], [b, v] = L[k];
  return u + (v - u) * diasEntre(a, d) / diasEntre(a, b);
};
// os gráficos saem na largura da tela e com a mesma altura: o texto não cresce na tela larga. A troca de largura redesenha
export const larguraG = () => Math.max(640, (caixa.clientWidth || 1252) - 72), ALTURA_G = 250, refazer = {};
export function burnup(B, { nome = "Burn-up do projeto", qual = "burnup", feito = "feito", larg = 0 } = {}) {
  refazer[qual] = (w) => burnup(B, { nome, qual, feito, larg: w });
  const W = larg || larguraG(), H = ALTURA_G, E = 48, D = 24, TP = 34, BX = 44, per = B.periodos, ini = per[0].inicio, fim = per.at(-1).fim, hoje = DOC.hoje, r1 = (x) => Math.round(x * 10) / 10;
  const X = (d) => r1(E + (W - E - D) * Math.max(0, Math.min(1, diasEntre(ini, d) / Math.max(1, diasEntre(ini, fim))))), Y = (v) => r1(TP + (H - TP - BX) * (1 - v / 100));
  const A = B.pontos.at(-1), xh = X(hoje), pts = B.pontos.map((p) => [X(p.em), Y(p.pct)]), V = B.previsao, xz = B.prazo ? X(B.prazo) : null, passo = Math.ceil(per.length / Math.max(6, Math.floor(W / 54))), txt = `${Math.floor(A.pct)}% ${feito}`;
  let s = [0, 25, 50, 75, 100].map((q) => `<line class="${q === 100 ? "cem" : "grade"}" x1="${E}" x2="${W - D}" y1="${Y(q)}" y2="${Y(q)}"/><text x="${E - 8}" y="${Y(q) + 4}" text-anchor="end">${q}%</text>`).join("");
  s += per.map((p, k) => (k % passo ? "" : `<text${k === B.atual ? ' class="f"' : ""} x="${r1((X(p.inicio) + X(p.fim)) / 2)}" y="${H - 22}" text-anchor="middle">${esc(p.nome)}${B.unidade === "sprint" && k && p.inicio.slice(0, 4) !== per[k - passo].inicio.slice(0, 4) ? `/${p.inicio.slice(2, 4)}` : ""}</text>`)).join("");
  s += `<text x="${W - D}" y="${H - 4}" text-anchor="end">${B.unidade === "semana" ? "semana de (segunda-feira)" : "sprint"}</text>`;
  if (V) s += `<polygon class="cone" points="${xh},${Y(A.pct)} ${X(V.p50)},${Y(100)} ${X(V.p95 || V.p85)},${Y(100)}"/><line class="p85" x1="${xh}" y1="${Y(A.pct)}" x2="${X(V.p85)}" y2="${Y(100)}"/>`;
  if (B.plano) s += `<polyline class="plan" points="${B.plano.map(([d, v]) => `${X(d)},${Y(v)}`).join(" ")}"/>`;
  // o rótulo do prazo vai para o lado de fora quando fica perto do "hoje" ou da borda
  const lado = xz == null ? "" : xz > W - D - 40 ? "end" : Math.abs(xz - xh) < 70 ? (xz < xh ? "end" : "start") : "middle";
  s += `<line class="hoje" x1="${xh}" x2="${xh}" y1="${TP}" y2="${Y(0)}"/><text x="${xh}" y="${TP - 10}" text-anchor="${xz != null && Math.abs(xz - xh) < 70 ? (xz < xh ? "start" : "end") : "middle"}">hoje</text>`;
  if (xz != null) s += `<line class="prazo" x1="${xz}" x2="${xz}" y1="${TP - 4}" y2="${Y(0)}"/><text class="f" x="${xz}" y="${TP - 10}" text-anchor="${lado}">prazo ${dia(B.prazo)}</text>`;
  s += `<polyline class="feito" points="${E},${Y(0)} ${pts.map((p) => p.join(",")).join(" ")}"/>${pts.map(([x, y]) => `<circle class="bola" cx="${x}" cy="${y}" r="${pts.length > 40 ? 3 : 5}"/>`).join("")}`;
  // os itens que entraram: uma marca por período; as duas últimas se juntam quando ficam coladas
  const ent = B.pontos.map((p, k) => (k ? Math.max(0, p.entraram) : 0)), u = pts.length - 1;
  if (u > 1 && ent[u] && ent[u - 1] && pts[u][0] - pts[u - 1][0] < 26) { ent[u] += ent[u - 1]; ent[u - 1] = 0; }
  s += ent.map((q, k) => (q ? `<path class="mais" d="M${r1(pts[k][0] - 5)} ${r1(pts[k][1] - 21)}h10l-5 8z"/><text x="${pts[k][0]}" y="${r1(pts[k][1] - 25)}" text-anchor="middle" class="fala">+${q}</text>` : "")).join("");
  // o período em que uma regra provada voltou a falhar
  s += B.pontos.map((p, k) => (p.caiu ? `<path class="caiu" d="M${r1(pts[k][0] - 5)} ${r1(pts[k][1] + 13)}h10l-5 8z"/><text x="${pts[k][0]}" y="${r1(pts[k][1] + 35)}" text-anchor="middle" class="fala">-${p.caiu}</text>` : "")).join("");
  s += `<text class="f fala" x="${xh > W - 120 ? xh - 12 : xh + 12}" y="${Math.min(Y(0) - 8, Y(A.pct) + 42)}"${xh > W - 120 ? ' text-anchor="end"' : ""}>${txt}</text>`;
  s += `<line class="mira" y1="${TP}" y2="${Y(0)}"/>${per.map((p, k) => `<rect class="alvo" data-k="${k}" x="${X(p.inicio)}" y="${TP}" width="${r1(Math.max(1, (k + 1 < per.length ? X(per[k + 1].inicio) : W - D) - X(p.inicio)))}" height="${H - TP - BX}"/>`).join("")}`;
  const tra = (cor, larg, tr) => `<svg width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" stroke-linecap="round" style="stroke:var(${cor});stroke-width:${larg}${tr ? `;stroke-dasharray:${tr}` : ""}"/></svg>`, forma = (x) => `<svg width="26" height="10" aria-hidden="true">${x}</svg>`;
  const leg = [[tra("--brand", 3), feito], B.plano && [tra("--muted", 2, "2 5"), "planejado no início"], V && [tra("--brand", 2, "6 5"), "previsão, 85% de chance"], V && [forma('<rect width="26" height="10" rx="2" style="fill:color-mix(in srgb,var(--brand) 18%,transparent)"/>'), "faixa provável"],
    ent.some(Boolean) && [forma('<path d="M8 1h10l-5 8z" style="fill:var(--orange)"/>'), `${B.unidade_de_conta === "cenário" ? "cenários" : "itens"} que entraram depois do início`],
    B.pontos.some((p) => p.caiu) && [forma('<path d="M8 1h10l-5 8z" style="fill:var(--critico)"/>'), "o que deixou de estar provado"]].filter(Boolean);
  // uma série só já tem o nome no título
  if (leg.length === 1) leg.pop();
  return `<div class="burnup" data-burnup="${qual}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${nome}: ${txt}${V ? `, término previsto até ${dataBr(V.p85)} com 85% de chance` : ""}">${s}</svg></div>${leg.length ? `<p class="burnup-l">${leg.map(([a, b]) => `<span>${a}${b}</span>`).join("")}</p>` : ""}`;
}
// a migração: as regras do legado já provadas no sistema novo. Não entra na previsão: a conferência costuma fechar em lote
export function conferencia(C) {
  // na atualização de versão, o que se prova são cenários
  const cen = C.conta === "cenário", itens = cen ? ["cenário", "cenários"] : ["regra", "regras"], nome = cen ? "Conferência com a versão anterior" : "Conferência com o legado";
  const k = Math.max(0, C.pontos.length - 1), falta = C.total - C.provadas - C.excecoes;
  const serie = { unidade: C.unidade, periodos: C.periodos, atual: k, pontos: C.pontos.map((p) => ({ ...p, entraram: 0 })) };
  const rel = C.releases.length ? `<p class="burnup-l">${C.releases.map((r) => `<span><b>${esc(r.release)}</b> ${r.provadas} de ${pl(r.total, ...itens)}</span>`).join("")}</p>` : "";
  const frase = [falta ? (falta === 1 ? `Falta provar <b>1 ${itens[0]}</b>` : `Faltam provar <b>${falta} ${itens[1]}</b>`) + (cen ? " antes de concluir a atualização." : " antes de desligar o legado.") : C.semDestino ? "" : cen ? "Tudo conferido na versão nova." : "Tudo conferido: o legado pode ser desligado.", C.excecoes ? `${pl(C.excecoes, "exceção aceita", "exceções aceitas")}.` : "", C.semDestino ? `${cen ? pl(C.semDestino, "cenário ainda sem item", "cenários ainda sem item") : pl(C.semDestino, "regra ainda sem destino", "regras ainda sem destino")}.` : ""].filter(Boolean).join(" ");
  return `<section class="grafico"><header><h2>${nome}</h2><span>${cen ? "cenários provados na versão nova, por " : "regras provadas no sistema novo, por "}${C.unidade}</span></header>${C.pontos.length ? burnup(serie, { nome, qual: "conferencia", feito: "conferido" }) : ""}${rel}${frase ? `<p class="frase">${frase}</p>` : ""}</section>`;
}
export const larguraDe = (gr) => gr.querySelector("svg").viewBox.baseVal.width;
export function dicaDo(gr, B, e) {
  if (!B) return;
  const alvo = gr.contains(e.target) && e.target.closest(".alvo"), mira = gr.querySelector(".mira");
  let d = gr.querySelector(".burnup-d");
  if (!alvo) { if (d) d.remove(); mira.style.opacity = 0; return; }
  const k = Number(alvo.dataset.k), p = B.pontos[k], conf = p && p.provadas != null, b = conf ? null : planejado(B, p ? p.em : B.periodos[k].fim), cx = Number(alvo.getAttribute("x")) + Number(alvo.getAttribute("width")) / 2;
  mira.setAttribute("x1", cx); mira.setAttribute("x2", cx); mira.style.opacity = 1;
  if (!d) { d = document.createElement("div"); d.className = "burnup-d"; gr.append(d); }
  const [um, varios] = B.unidade_de_conta === "cenário" ? ["cenário", "cenários"] : ["item", "itens"];
  d.innerHTML = `<b>${esc(B.periodos[k].longo)}</b>${[conf ? `Conferido: ${n(p.pct)}% (${p.provadas} de ${B.conta === "cenário" ? pl(B.total, "cenário", "cenários") : pl(B.total, "regra", "regras")})` : p ? `Feito: ${n(p.pct)}% (${p.feitos} de ${p.escopo})` : "", b != null ? `Planejado: ${Math.round(b)}%` : "", p && k && p.entraram > 0 ? (p.entraram === 1 ? `Entrou 1 ${um}` : `Entraram ${p.entraram} ${varios}`) : "", p && k && p.entraram < 0 ? (p.entraram === -1 ? `Saiu 1 ${um}` : `Saíram ${-p.entraram} ${varios}`) : ""].filter(Boolean).join("<br>")}`;
  const W = larguraDe(gr), x = cx * gr.querySelector("svg").getBoundingClientRect().width / W;
  d.style.left = `${cx > W * 0.68 ? x - d.offsetWidth - 14 : x + 14}px`;
}
