// A tela Lições aprendidas.
import { DOC, ehKanban, elo, md, pl } from "./dados.mjs";
import { CERTO, bloco, cab, g, lista, nada } from "./pecas.mjs";
import { dataBr, esc } from "../texto.mjs";

export function telaRegras() {
  const R = DOC.regras, RT = DOC.retro, CR = (DOC.sabia && DOC.sabia.regras_criticas) || [], ultima = R.regras.map((r) => r.desde).filter(Boolean).sort().at(-1), todas = !ultima || R.regras.every((r) => r.desde === ultima), novas = todas ? 0 : R.regras.filter((r) => r.desde === ultima).length;
  // as mais novas primeiro; a sem data fica no fim, na ordem do arquivo
  const ordem = R.regras.map((r, k) => ({ r, k })).sort((a, b) => (b.r.desde || "").localeCompare(a.r.desde || "") || a.k - b.k).map((x) => x.r);
  const regras = bloco("Regras aprendidas", R.regras.length, "as da equipe e as do repositório, que valem para todas", ordem.length ? '<table class="regras-t"><thead><tr><th>Regra</th><th>Origem</th><th>Desde</th></tr></thead><tbody>'
    + `${ordem.map((r) => `<tr><td class="tit">${md(r.regra)}${novas && r.desde === ultima ? '<span class="ja">nova</span>' : ""}${r.repositorio ? ' <span class="geral">· do repositório</span>' : ""}</td><td class="id">${r.origem ? elo(r.origem) : "—"}</td><td class="nw">${r.desde ? dataBr(r.desde) : "—"}</td></tr>`).join("")}</tbody></table>`
    : nada("Nenhuma regra ainda: elas nascem das lições que a retrospectiva mantém."));
  // da retrospectiva mais nova com linha: as lições, as três melhorias mais votadas e as ações com o dono
  const retro = RT ? bloco("Da última retrospectiva", RT.chave, "a seção <code>## Retro</code>", lista([
    ["Lições", RT.licoes.map((l) => md(l.texto) + (l.origem ? ` <span class="geral">· ${elo(l.origem)}</span>` : "")).join("<br>")],
    ["Melhorias", RT.melhorias.slice(0, 3).map((m) => md(m.texto) + (m.votos ? ` <span class="geral">· ${pl(m.votos, "voto", "votos")}</span>` : "")).join("<br>")],
    ["Ações", RT.acoes.map((a) => md(a.texto) + (a.dono ? ` <span class="geral">· dono ${esc(a.dono)}</span>` : "")).join("<br>")]])) : "";
  const criticas = CR.length ? bloco("Regras críticas do projeto", CR.length, "<code>.sabia/sabia.md</code>, <code>## Projeto</code>", `<ul class="check">${CR.map((x) => `<li>${CERTO}<span>${md(x)}</span></li>`).join("")}</ul>`) : "";
  const espera = ehKanban ? "" : bloco("Lições à espera da próxima retrospectiva", R.licoes.length, "dos itens concluídos nesta sprint: ainda não são regra", R.licoes.length ? "<table><tbody>"
      + `${R.licoes.map((l) => `<tr><td class="tit">${md(l.texto)}${l.detalhe ? `<small>${md(l.detalhe)}</small>` : ""}</td><td class="id">${l.origem ? elo(l.origem) : "—"}</td></tr>`).join("")}</tbody></table>`
      : nada("Nenhuma lição à espera: as dos itens concluídos nesta sprint aparecem aqui."), false);
  return cab(`<b>${pl(R.regras.length, "regra", "regras")}</b> que o plano e a revisão cobram${R.licoes.length ? ` · ${pl(R.licoes.length, "lição esperando", "lições esperando")} a retrospectiva` : ""}`, `<code>${esc(DOC.arquivos.regras)}</code> · <code>${esc(DOC.arquivos.sabia)}</code>, <code>## Regras aprendidas</code>`, ehKanban ? "o fim do item, com o sim de quem o concluiu (modo kanban)" : "só a <code>sa-planejamento.retrospectiva</code>")
    + `<div class="barra-i"><input class="busca" type="search" data-filtra=".regras-t tbody tr" placeholder="Filtrar por regra ou origem" aria-label="Filtrar regras"><span class="conta">${pl(R.regras.length, "regra", "regras")}`
    + `${novas ? ` · ${novas} da última retrospectiva` : ""}<span data-conta></span></span></div>`
    + g([retro ? 8 : 12, regras], [4, retro], [12, criticas], [12, espera]);
}
