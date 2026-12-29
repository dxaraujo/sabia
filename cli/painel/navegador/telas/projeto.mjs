// A tela Projeto.
import { D } from "../comum.mjs";
import { DOC, ehKanban, md, pl } from "./dados.mjs";
import { bloco, cab, g, lista, nada, painel, tile } from "./pecas.mjs";
import { esc } from "../texto.mjs";

export function telaProjeto() {
  const P = DOC.projeto, K = P.config, S = DOC.sabia || { especificacao: [], categorias: [] }, varios = P.modulos.length > 1, cod = (v) => (v ? `<code>${esc(v)}</code>` : '<span class="geral">—</span>'), alvo = (a) => (a === "kiro" ? "Kiro" : a);
  // o que o modo e o escopo da equipe significam, e a meta e o prazo do escopo fechado
  const T = DOC.acordos?.valores.timebox_semanas, F = DOC.escopo === "fechado", expl = (t, x) => `<section class="painel expl"><header><h2>${t}</h2></header><p>${x}</p></section>`, tipo = [
    ehKanban ? expl("Kanban", "Sem sprint. A equipe puxa o próximo item quando há vaga, na ordem do backlog. Tudo é medido por semana.")
      : expl("Scrum", `O trabalho anda em sprints${T ? ` de ${pl(T, "semana", "semanas")}` : ""}, com planejamento, review e retrospectiva. Tudo é medido por sprint.`),
    F ? expl("Escopo fechado", "O projeto começou com o trabalho conhecido e uma meta. Item novo, bug e retrabalho podem entrar: a conta do que falta acompanha.")
      : expl("Escopo aberto", "O projeto começou com poucos itens. Os novos são cadastrados com o tempo e puxados aos poucos. Não há 100% a atingir."),
    F ? expl("Meta e prazo", `${DOC.meta ? esc(DOC.meta[0].toUpperCase() + DOC.meta.slice(1)) : `Sem meta gravada no <code>${esc(DOC.arquivos.acordos)}</code>`}.<br>${DOC.prazo ? `Prazo: <b>${esc(DOC.prazo.split("-").reverse().join("/"))}</b>` : "Sem prazo: a pergunta é quando termina"}`) : null];
  // a ficha técnica: o que a sa-setup gravou no agentes.json
  const ficha = K ? painel("Projeto", esc(D.projeto || ""), [
    tile("Formato de spec", esc(K.formato_spec), `<code>${esc(K.pasta_spec)}/&lt;id&gt;-…</code>${K.validar_spec ? " · com validação" : ""}`, { texto: true }),
    tile("Branch base", K.branch_base ? esc(K.branch_base) : "—", `o planejamento vai direto nela${K.prefixo_branch ? ` · branch da fatia <code>${esc(K.prefixo_branch.fatia || "sem prefixo")}</code> · do bug <code>${esc(K.prefixo_branch.bug || "sem prefixo")}</code> · da correção urgente <code>${esc(K.prefixo_branch.urgente || "sem prefixo")}</code>` : ""}`, { texto: true }),
    tile("Agentes", K.alvos.length ? K.alvos.map((a) => esc(alvo(a))).join(" · ") : "—", `os 2 agentes fixos${K.sabia ? ` · gerados com o Sabiá ${esc(K.sabia)}` : ""}`, { texto: true }),
    tile("ELM", K.elm ? "ligado" : "desligado", K.elm ? (K.elm.pa ? `pa_${esc(K.elm.pa)} · ` : "") + [K.elm.requisitos && "requisitos", K.elm.itens && "itens de trabalho"].filter(Boolean).join(" e ") : "requisitos e tarefas só no repositório", { texto: true })])
    : nada(`Sem o <code>${esc(DOC.arquivos.agentes)}</code>: a <code>sa-setup</code> grava as escolhas do projeto.`);
  const comandos = P.comandos.length || P.ci ? `<table>${varios ? `<thead><tr><th></th>${P.modulos.map((m) => `<th>${esc(m)}</th>`).join("")}</tr></thead>` : ""}<tbody>`
    + P.comandos.map((l) => `<tr><td class="tit">${md(l.acao)}</td>${varios ? P.modulos.map((_, k) => `<td>${cod(l.valores[k])}</td>`).join("") : `<td>${cod(l.valores.find(Boolean))}</td>`}</tr>`).join("")
    + `${P.ci ? `<tr><td class="tit">CI</td><td${varios ? ` colspan="${P.modulos.length}"` : ""}>${md(P.ci)}</td></tr>` : ""}</tbody></table>`
    : nada(`O <code>${esc(DOC.arquivos.sabia)}</code> não tem a tabela <code>## Comandos</code> preenchida: a <code>sa-setup</code> detecta e grava os comandos.`);
  // a especificação e a sustentação, como o sabia.md as descreve (cada parte só com a tabela dela)
  const espec = S.especificacao.length || S.categorias.length ? bloco("Especificação e sustentação", "", "<code>.sabia/sabia.md</code>", lista([...S.especificacao.map((l) => [esc(l.item), esc(l.valor)]),
    S.categorias.length ? ["Categorias de sustentação", S.categorias.map((c) => `<span title="${esc(c.nome || "")}">${esc(c.codigo)}</span>`).join(" · ")] : null])) : "";
  // as personalizações do fluxo só aparecem quando o projeto tem alguma: abaixo, na largura toda
  const mudancas = P.mudancas.length ? bloco("Personalizações do fluxo", P.mudancas.length, ".sabia/fluxo e .sabia/template", `<table><tbody>${P.mudancas.map((m) => `<tr><td class="tit">${esc(m.nome)}${m.forma || m.resumo ? `<small>${[m.forma && esc(m.forma), m.resumo && md(m.resumo)].filter(Boolean).join(": ")}</small>` : ""}</td></tr>`).join("")}</tbody></table>`) : "";
  return cab(K ? `Spec no <b>${esc(K.formato_spec)}</b>${K.branch_base ? ` · branch base <b>${esc(K.branch_base)}</b>` : ""} · ELM ${K.elm ? "ligado" : "desligado"}` : "sem a configuração da <code>sa-setup</code>",
    "<code>.sabia/sabia.md</code> · <code>.sabia/config/*.json</code>", "<code>sa-setup</code>")
    + g(...tipo.map((x) => [F ? 4 : 6, x]), [12, ficha], [espec ? 7 : 12, bloco("Comandos", P.comandos.length + (P.ci ? 1 : 0), "o que os agentes rodam", comandos)], [5, espec], [12, mudancas]);
}
