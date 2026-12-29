// Os dados do ciclo, no alto da retrospectiva.
import { D } from "../comum.mjs";
import { dataBr, esc } from "../texto.mjs";

// os dados do ciclo (retro): sempre à vista — os números da equipe em cartões e, por trabalho, o que fechou até o fim
// da sprint, o que fechou depois e o que ficou em aberto
export const numeros = (() => {
  const R = D.resumo;
  if (!R || !R.linhas) return "";
  const v = (x) => (x == null ? "—" : String(x).replace(".", ",")), fim = dataBr(D.sprint.fim).slice(0, 5);
  const pl = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
  const tile = (rot, val, sub, mais) => `<div class="tile"><p class="rot">${rot}</p><p class="val">${val}</p>${mais || ""}<p class="sub">${sub}</p></div>`;
  const med = (p) => `<div class="med" role="img" aria-label="${p}%"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
  const estado = (nivel, texto) => `<p class="estado"><span class="ponto ${nivel}"></span>${texto}</p>`;
  const tiles = [
    tile("Conclusão", `${v(R.pct_conclusao)}%`, `${R.concluidas} de ${pl(R.linhas, "linha", "linhas")} · ${pl(R.itens, "item", "itens")}`, med(R.pct_conclusao)),
    tile("Concluído no prazo", `${v(R.pct_no_prazo)}%`, `${R.no_prazo} até ${fim} · ${R.depois} depois · ${pl(R.abertas, "em aberto", "em aberto")}`, med(R.pct_no_prazo)),
    tile("Vazão", `${R.vazao.planejavel} <small>desenvolvimento, especificação e protótipo</small>`, `desenvolvimento ${R.vazao.desenvolvimento} · especificação ${R.vazao["especificação"]}${R.vazao["prototipação"] ? ` · protótipo ${R.vazao["prototipação"]}` : ""} · atendimento ${R.vazao.atendimento} (fora da vazão)`),
    tile("Lead time médio", `${v(R.lead_medio.desenvolvimento)} <small>dias · desenvolvimento</small>`, `do primeiro início à conclusão do item · atendimento ${v(R.lead_medio.atendimento)}`),
    R.sle ? tile(`SLE · até ${pl(R.sle.dias, "dia", "dias")}`, `${v(R.sle.pct)}%`, `${R.sle.dentro} de ${R.sle.medidos} linhas · alvo ${R.sle.alvo}%`, estado(R.sle.pct >= R.sle.alvo ? "bom-s" : "atencao", R.sle.pct >= R.sle.alvo ? "dentro do alvo" : "abaixo do alvo")) : "",
    tile("Prazo da sprint", R.dias_alem ? `+${pl(R.dias_alem, "dia", "dias")}` : "no prazo", R.ultima_conclusao ? `última conclusão em ${dataBr(R.ultima_conclusao).slice(0, 5)} · fim em ${fim}` : "nada concluído ainda", estado(R.dias_alem ? "atencao" : "bom-s", R.dias_alem ? "passou do timebox" : "dentro do timebox")),
    tile("Atendimento", `${v(R.atendimento.pct)}%`, `${pl(R.atendimento.linhas, "linha", "linhas")} da sprint${R.atendimento.reserva_pct != null ? ` · reserva ${R.atendimento.reserva_pct}%` : ""}`, R.atendimento.reserva_pct != null ? estado(R.atendimento.pct > R.atendimento.reserva_pct ? "atencao" : "bom-s", R.atendimento.pct > R.atendimento.reserva_pct ? "acima da reserva" : "dentro da reserva") : ""),
  ].join("");
  const seg = (cls, n, total, rotulo) => (n ? `<i class="${cls}" style="flex:${n}" title="${n} ${rotulo}"></i>` : "");
  const linhas = D.numeros.map((n) => `<div class="trab-l"><b>${esc(n.trabalho)}</b><span class="pilha" role="img" aria-label="${n.no_prazo} no prazo, ${n.depois} depois, ${n.abertas} em aberto">${seg("p", n.no_prazo, n.linhas, `até ${fim}`)}${seg("d", n.depois, n.linhas, `depois de ${fim}`)}${seg("a", n.abertas, n.linhas, "em aberto")}`
    + `</span><span class="trab-n">${n.no_prazo} · ${n.depois} · ${n.abertas}</span><span class="trab-n">${n.lead_medio == null ? "—" : `${v(n.lead_medio)} dias`}</span></div>`).join("");
  return `<section class="painel" aria-label="Dados do ciclo"><header><h2>Dados do ciclo</h2><span>${esc(D.sprint.chave)} · ${dataBr(D.sprint.inicio).slice(0, 5)} → ${fim}</span></header><div class="tiles">${tiles}</div>`
    + `<div class="trab"><div class="trab-l cab-l"><span>Por trabalho</span><span class="leg"><i class="p"></i>até ${fim}<i class="d"></i>depois<i class="a"></i>em aberto</span><span class="trab-n">no prazo · depois · aberto</span><span class="trab-n">lead time médio</span></div>${linhas}</div></section>`;
})();
