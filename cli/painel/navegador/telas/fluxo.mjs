// O gráfico Onde o trabalho está parando: o que está pronto, em andamento e impedido, dia a dia.
import { ALTURA_G, larguraDe, larguraG } from "./burnup.mjs";
import { metricas, caixa, dia, pl } from "./dados.mjs";
import { dataBr, esc } from "../texto.mjs";
import { somarDias } from "../../../projeto/datas.mjs";

// onde o trabalho está parando: o que está pronto para começar, em andamento e impedido, dia a dia. A fila (nova e aceita) e a
// concluída ficam fora: no escopo aberto a fila só cresce, e quanto falta não é pergunta deste gráfico. A janela e as faixas
// escondidas ficam nesta máquina
export const CFD = metricas && metricas.cfd, JANELAS = [["30", "30 dias"], ["90", "3 meses"], ["0", "Tudo"]];
const janela = { dias: "90", fora: [] };
try { const v = JSON.parse(localStorage.getItem("sabia-cfd") || "{}"); if (JANELAS.some(([k]) => k === v.j)) janela.dias = v.j; if (Array.isArray(v.fora)) janela.fora = v.fora; } catch {}
// os dias da janela, com a data; e as faixas à vista, de baixo para cima
const cfdDias = () => { const q = Number(janela.dias), corte = q ? Math.max(0, CFD.dias.length - q) : 0; return CFD.dias.slice(corte).map((v, k) => ({ em: somarDias(CFD.inicio, corte + k), v })); };
const PARANDO = CFD ? CFD.etapas.map((e, k) => ({ ...e, k })).filter((e) => ["impedida", "em-andamento", "elegivel"].includes(e.chave)) : [];
if (PARANDO.every((e) => janela.fora.includes(e.chave))) janela.fora = [];
const cfdFaixas = () => PARANDO.filter((e) => !janela.fora.includes(e.chave));
// a leitura de hoje e há quantos dias seguidos há impedimento (não diz de qual item: o histórico só tem a contagem)
function falaDoCurso() {
  const de = (c) => PARANDO.find((e) => e.chave === c).k, u = CFD.dias.at(-1), imp = u[de("impedida")];
  let d = 0;
  while (d < CFD.dias.length && CFD.dias.at(-1 - d)[de("impedida")]) d++;
  return `<b>Hoje: ${u[de("em-andamento")]} em andamento, ${pl(imp, "impedido", "impedidos")} e ${pl(u[de("elegivel")], "pronto", "prontos")} para começar.</b>${d > 1 ? ` Há ${d} dias seguidos existe item impedido.` : ""}`;
}
export function cfd() {
  const P = cfdDias(), F = cfdFaixas(), W = larguraG(), H = ALTURA_G, E = 48, D = 24, TP = 14, BX = 30, r1 = (x) => Math.round(x * 10) / 10, soma = (v) => F.reduce((s, f) => s + v[f.k], 0);
  const topo = Math.max(1, ...P.map((p) => soma(p.v))), passoY = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((x) => topo / x <= 5) || 2000, max = Math.ceil(topo / passoY) * passoY;
  const X = (k) => r1(E + (W - E - D) * k / (P.length - 1)), Y = (v) => r1(TP + (H - TP - BX) * (1 - v / max));
  let s = "";
  for (let v = 0; v <= max; v += passoY) s += `<line class="grade" x1="${E}" x2="${W - D}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${E - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  let base = P.map(() => 0);
  for (const f of F) {
    const alto = P.map((p, k) => base[k] + p.v[f.k]);
    // o degrau de cada dia vira reta até o dia seguinte; a faixa vazia no período todo não se desenha
    if (P.some((p) => p.v[f.k])) s += `<path style="fill:var(--cfd${f.k})" d="M${alto.map((v, k) => `${X(k)} ${Y(v)}`).join("L")}L${base.map((v, k) => `${X(k)} ${Y(v)}`).reverse().join("L")}z"/>`;
    base = alto;
  }
  const passoX = Math.max(1, Math.ceil(P.length / 9));
  for (let k = P.length - 1; k >= 0; k -= passoX) s += `<text x="${X(k)}" y="${H - 8}" text-anchor="${k === P.length - 1 ? "end" : X(k) < E + 24 ? "start" : "middle"}"${k === P.length - 1 ? ' class="f"' : ""}>${k === P.length - 1 ? "hoje" : dia(P[k].em)}</text>`;
  const meia = (W - E - D) / (P.length - 1) / 2;
  s += `<line class="mira" y1="${TP}" y2="${Y(0)}"/>${P.map((p, k) => { const a = Math.max(E, X(k) - meia), b = Math.min(W - D, X(k) + meia); return `<rect class="alvo" data-k="${k}" data-cx="${X(k)}" x="${r1(a)}" y="${TP}" width="${r1(b - a)}" height="${H - TP - BX}"/>`; }).join("")}`;
  const u = P.at(-1), semanas = P.filter((p, k) => k === P.length - 1 || new Date(`${p.em}T00:00:00Z`).getUTCDay() === 1).reverse(), alto = [...F].reverse();
  return '<section class="grafico"><header><h2>Onde o trabalho está parando</h2><span>fatias e bugs prontos para começar, em andamento e impedidos, dia a dia</span><div class="dir"><div class="seg" role="group" aria-label="Período do gráfico">'
    + `${JANELAS.map(([k, nome]) => `<button type="button" data-cfd-j="${k}" aria-pressed="${k === janela.dias}">${nome}</button>`).join("")}</div></div></header>`
    + (P.length < 2 ? "" : `<div class="burnup cfd" data-cfd><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trabalho em curso de ${dataBr(P[0].em)} a hoje. Hoje: ${PARANDO.map((e) => `${esc(e.nome)} ${u.v[e.k]}`).join(", ")}">${s}</svg></div>`
      + `<div class="cfd-l" role="group" aria-label="Etapas: o clique esconde ou mostra">${PARANDO.map((e) => `<button type="button" data-cfd-e="${e.chave}" aria-pressed="${!janela.fora.includes(e.chave)}"><i style="background:var(--cfd${e.k})"></i>${esc(e.nome)}</button>`).reverse().join("")}</div>`)
    + `<p class="frase">${falaDoCurso()}</p>${CFD.aviso ? `<p class="frase">${esc(CFD.aviso)}</p>` : ""}`
    + `${P.length < 2 ? "" : `<details class="cfd-t"><summary>Ver os números, por semana</summary><table><thead><tr><th>Dia</th>${alto.map((f) => `<th>${esc(f.nome)}</th>`).join("")}</tr></thead><tbody>${semanas.map((p) => `<tr><td>${dataBr(p.em)}</td>${alto.map((f) => `<td>${p.v[f.k]}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`}</section>`;
}
/** A dica do dia sob o ponteiro, a troca da janela e o esconder das faixas. */
export function ligarFluxo() {
  // a dica do fluxo acumulado: o dia debaixo do ponteiro, com as etapas na ordem em que aparecem
  caixa.addEventListener("pointermove", (e) => {
    const gr = caixa.querySelector("[data-cfd]");
    if (!gr) return;
    const alvo = gr.contains(e.target) && e.target.closest(".alvo"), mira = gr.querySelector(".mira");
    let d = gr.querySelector(".burnup-d");
    if (!alvo) { if (d) d.remove(); mira.style.opacity = 0; return; }
    const p = cfdDias()[Number(alvo.dataset.k)], cx = Number(alvo.dataset.cx), W = larguraDe(gr), x = cx * gr.querySelector("svg").getBoundingClientRect().width / W;
    mira.setAttribute("x1", cx); mira.setAttribute("x2", cx); mira.style.opacity = 1;
    if (!d) { d = document.createElement("div"); d.className = "burnup-d"; gr.append(d); }
    d.innerHTML = `<b>${dataBr(p.em)}</b>${cfdFaixas().reverse().map((f) => `<i style="background:var(--cfd${f.k})"></i>${esc(f.nome)}: ${p.v[f.k]}`).join("<br>")}`;
    d.style.left = `${Math.max(0, Math.min(gr.clientWidth - d.offsetWidth, cx > W * 0.68 ? x - d.offsetWidth - 14 : x + 14))}px`;
  });
  caixa.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cfd-j],[data-cfd-e]");
    if (!b) return;
    const q = b.dataset.cfdE;
    // a última faixa à vista não se esconde: sobraria um gráfico vazio
    if (!q) janela.dias = b.dataset.cfdJ;
    else if (janela.fora.includes(q)) janela.fora = janela.fora.filter((x) => x !== q);
    else if (cfdFaixas().length > 1) janela.fora = [...janela.fora, q];
    try { localStorage.setItem("sabia-cfd", JSON.stringify({ j: janela.dias, fora: janela.fora })); } catch {}
    const velho = b.closest(".grafico"), novo = document.createElement("div"), aberto = velho.querySelector(".cfd-t")?.open;
    novo.innerHTML = cfd();
    const sec = novo.firstElementChild;
    velho.replaceWith(sec);
    if (aberto) sec.querySelector(".cfd-t").open = true;
    const foco = sec.querySelector(q ? `[data-cfd-e="${q}"]` : `[data-cfd-j="${janela.dias}"]`);
    if (foco) foco.focus();
  });
}
