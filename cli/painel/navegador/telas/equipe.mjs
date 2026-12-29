// A tela Equipe.
import { DOC, ehKanban, metricas, Q, sprintAtual, curta, dia, elo, n, pl } from "./dados.mjs";
import { bloco, cab, g, nada, painel, tile } from "./pecas.mjs";
import { esc } from "../texto.mjs";
import { diasEntre, somarDias } from "../../../projeto/datas.mjs";

export function telaEquipe() {
  const E = DOC.equipe, C = DOC.capacidade, NO_GRUPO = new Set(Q.colunas.filter((c) => c.grupo === "andamento").map((c) => c.id));
  const de = [`<code>${esc(DOC.arquivos.equipe)}</code>`, "<code>sa-planejamento.inicial</code> (rever a equipe)"];
  if (!E.length) return cab("ninguém cadastrado", ...de) + nada(`O <code>${esc(DOC.arquivos.equipe)}</code> não tem ninguém em <code>membros</code>: a <code>sa-planejamento.inicial</code> cadastra a equipe.`);
  const iniciais = (x) => { const p = String(x).trim().split(/[\s.]+/).filter(Boolean); return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?").slice(0, 2)).toUpperCase(); };
  const periodo = (a) => (a.inicio === a.fim ? dia(a.inicio) : `${dia(a.inicio)} → ${dia(a.fim)}`), papeis = (m) => ["desenvolvedor", "especificador", "produto"].filter((p) => m[p]);
  const emCurso = (m) => Q.itens.filter((c) => c.responsavel && c.responsavel === m.usuario && NO_GRUPO.has(c.coluna)).length;
  // o que a pessoa tem na sprint atual: as linhas da tabela `## Itens` do sprint-<nn>.md com ela de responsável
  const naSprint = (m) => (sprintAtual && sprintAtual.linhas ? sprintAtual.linhas.filter((l) => m.usuario && l.responsavel === m.usuario) : null);
  const cap = sprintAtual && sprintAtual.capacidade;
  // a capacidade: as pessoas e as horas são do arquivo; o compromisso é do cabeçalho da sprint; as ausências, as que caem nela
  const J = C.janela, capacidade = painel(ehKanban ? "Capacidade das próximas 2 semanas" : "Capacidade da sprint atual", ehKanban ? `${dia(J.inicio)} → ${dia(J.fim)} · modo kanban, sem sprint` : sprintAtual ? `${esc(sprintAtual.chave)} · ${dia(sprintAtual.inicio)} → ${dia(sprintAtual.fim)}` : "sem sprint: a <code>sa-planejamento.sprint</code> planeja a primeira", [
    tile("Pessoas ativas", C.ativos, C.inativos ? `${pl(C.inativos, "inativa (não some", "inativas (não somem")} do histórico)` : "ninguém inativo"),
    tile("Horas por semana", `${n(C.horas.total)} <small>h</small>`, `desenvolvimento ${n(C.horas.desenvolvimento)} · especificação ${n(C.horas["especificação"])} · produto ${n(C.horas.produto)}`),
    cap ? tile("Compromisso da sprint", `${cap.prevista} <small>${cap.prevista === 1 ? "linha" : "linhas"} de vazão prevista</small>`,
      [sprintAtual.reserva != null ? `reserva de atendimento ${pl(sprintAtual.reserva, "item", "itens")}${DOC.acordos && DOC.acordos.valores.reserva_capacidade_pct != null ? ` (${esc(DOC.acordos.valores.reserva_capacidade_pct)}%)` : ""}` : "", cap.migrados ? pl(cap.migrados, "migrado", "migrados") : "", `sobra ${cap.sobra}`].filter(Boolean).join(" · ")) : "",
    tile(ehKanban ? "Ausências nas próximas 2 semanas" : "Ausências na sprint", sprintAtual || ehKanban ? `${C.dias_ausentes} <small>${C.dias_ausentes === 1 ? "dia" : "dias"}</small>` : "—",
      !sprintAtual && !ehKanban ? "sem sprint" : ehKanban && !C.ausencias.length ? "ninguém fora nas próximas 2 semanas" : C.ausencias.length ? C.ausencias.map((a) => esc(a.nome) + (a.inicio === a.fim ? ` em ${dia(a.inicio)}` : ` de ${dia(a.inicio)} a ${dia(a.fim)}`)).join(" · ") : "ninguém fora nesta sprint")].filter(Boolean));
  const ausencias = (m) => { const prox = m.ausencias.filter((a) => a.fim >= DOC.hoje).sort((a, b) => a.inicio.localeCompare(b.inicio));
    return prox.length ? prox.map((a) => periodo(a) + (a.inicio === a.fim ? " (1 dia)" : "")).join(" · ") : "—"; };
  const pessoa = (m) => {
    const q = m.ativo ? emCurso(m) : 0, ns = m.ativo ? naSprint(m) : null;
    const agora = ns ? ["Na sprint", ns.length ? ns.map((l) => elo(l.item, "item") + (l.trabalho ? ` · ${esc(l.trabalho)}` : "") + (l.concluida ? ' <span class="geral">(concluída)</span>' : "")).join("<br>") : "nada puxado"]
      : ["Em andamento agora", !m.ativo ? "—" : q ? `<a href="#quadro">${pl(q, "item", "itens")} no quadro</a>` : "nada puxado"];
    return `<article class="pessoa${m.ativo ? "" : " inativa"}"><header><i class="av">${esc(iniciais(m.nome))}</i><div><h3>${esc(m.nome)}</h3>${m.usuario ? `<code>${esc(m.usuario)}</code>` : ""}</div>`
      + `${m.ativo ? (m.produto ? '<span class="decide" title="produto: ordena o backlog, aprova pitch e PRD">decide</span>' : "") : '<span class="ja">inativa</span>'}</header><p class="papeis">`
      + `${papeis(m).map((p) => `<span class="selo" data-p="${p}">${p}</span>`).join("") || '<span class="geral">sem papel marcado</span>'}</p>`
      + `<dl><dt>Horas por semana</dt><dd>${m.horas_semana != null ? `${n(m.horas_semana)} h` : "—"}</dd><dt>Ausências</dt><dd>${ausencias(m)}</dd>${m.elm_login ? `<dt>Login do ELM</dt><dd><code>${esc(m.elm_login)}</code></dd>` : ""}`
      + `${m.ativo ? (ns && ns.length ? `<dt class="lin">${agora[0]}</dt><dd class="lin">` : `<dt>${agora[0]}</dt><dd>`) + agora[1] + "</dd>" : ""}</dl></article>`; };
  // a linha do tempo: seis semanas a partir do início da sprint em curso (sem ela, de hoje), com as sprints que o projeto já tem
  const de0 = sprintAtual && sprintAtual.fim >= DOC.hoje ? sprintAtual.inicio : DOC.hoje, JANELA = 42, ate = somarDias(de0, JANELA - 1), pos = (d) => Math.max(0, Math.min(100, 100 * diasEntre(de0, d) / JANELA)), larg = (a) => pos(somarDias(a.fim, 1)) - pos(a.inicio);
  const ativos = E.filter((m) => m.ativo), previstas = ativos.reduce((s, m) => s + m.ausencias.filter((a) => a.fim >= DOC.hoje).length, 0);
  const comAusencia = ativos.map((m) => ({ m, as: m.ausencias.filter((a) => a.fim >= de0 && a.inicio <= ate) })).filter((x) => x.as.length);
  const sprints = (metricas ? metricas.sprints : []).filter((s) => s.fim >= de0 && s.inicio <= ate).reverse();
  const tempo = comAusencia.length ? `<div class="tempo"><div class="tempo-l topo"><span></span><div class="semanas">${[0, 1, 2, 3, 4, 5].map((k) => `<i>${dia(somarDias(de0, 7 * k))}</i>`).join("")}</div></div>`
    + comAusencia.map(({ m, as }) => `<div class="tempo-l"><span>${esc(m.nome)}</span><div class="faixa-t">${as.map((a) => `<i style="left:${pos(a.inicio)}%;width:${larg(a)}%" title="${periodo(a)}"></i>`).join("")}</div></div>`).join("")
    + `${sprints.length ? `<div class="tempo-l sprints"><span>Sprints</span><div class="faixa-t">${sprints.map((s) => `<b style="left:${pos(s.inicio)}%;width:${larg(s)}%" title="${esc(s.chave)} · ${periodo(s)}">${esc(curta(s.chave))}</b>`).join("")}</div></div>` : ""}</div>`
    : nada("Nenhuma ausência nas próximas 6 semanas.");
  return cab(`<b>${pl(C.ativos, "pessoa ativa", "pessoas ativas")}</b> · ${n(C.horas.total)} h por semana${sprintAtual ? ` · ${esc(sprintAtual.chave)}, de ${dia(sprintAtual.inicio)} a ${dia(sprintAtual.fim)}` : ""}`, ...de)
    + g([12, capacidade], [12, `<div class="pessoas">${[...ativos, ...E.filter((m) => !m.ativo)].map(pessoa).join("")}</div>`],
      [12, bloco("Ausências", pl(previstas, "prevista", "previstas"), "linha do tempo das próximas 6 semanas", tempo)]);
}
