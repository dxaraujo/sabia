// A linha do tempo do item, montada do que os arquivos já registram.
import path from "node:path";
import { rastroDe } from "../../projeto/backlog.mjs";
import { dataBr, diasEntre, ehData } from "../../projeto/datas.mjs";
import { uma } from "../../projeto/ficha.mjs";
import { ID_FONTE } from "../../projeto/ids.mjs";
import { semValor } from "../../projeto/tabela.mjs";
import { plural } from "../../projeto/texto.mjs";


/** A história do item, só com o que o projeto guarda: o backlog (cadastro, impedimentos, conclusão, a `obs`), as
 *  linhas das sprints (início e fim de cada tarefa), a Review, o Aprovado e as Decisões dos documentos e a Atividade
 *  do registro. Só datas, sem hora. → [{ data, eventos: [{ quem, texto, nota, fonte }] }], do dia mais novo para o
 *  mais antigo; `quem` nulo é o sistema. */
export function timelineDe({ linha, card, sprints, documentos }) {
  const evs = [], ev = (data, quem, texto, fonte, nota = null) => { if (ehData(data)) evs.push({ data, quem: semValor(quem) ? null : quem, texto, fonte, nota, n: evs.length }); };
  const obs = (linha.obs ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
  const origem = obs.filter((o) => /^(origem|veio de)\s/.test(o)).join(" · ") || null;
  // o cadastro é de quem cadastrou (a `obs`); sem a anotação, vale o relator, que é quem pediu
  const rastro = rastroDe(linha.obs), pediu = rastro.cadastro && !semValor(linha.relator) && linha.relator !== rastro.cadastro.quem ? `pedido por ${linha.relator}` : null;
  ev(rastro.cadastro?.data ?? linha.entrou_em, rastro.cadastro?.quem ?? linha.relator, "cadastrou o item no backlog", "backlog.md", [pediu, origem].filter(Boolean).join(" · ") || null);
  if (rastro.triagem) ev(rastro.triagem.data, rastro.triagem.quem, "fez a **triagem** do item", "backlog.md");
  if (rastro.refinamento) ev(rastro.refinamento.data, rastro.refinamento.quem, "fez o **refinamento** do item", "backlog.md");
  for (const o of obs) {
    let m;
    if ((m = o.match(/^impedid[ao] (\d{4}-\d{2}-\d{2}|\?) a (\d{4}-\d{2}-\d{2})(?::\s*(.*))?$/))) {
      ev(m[1], null, "item **impedido**", "backlog.md", m[3] ?? null);
      ev(m[2], null, "item **liberado**", "backlog.md");
    } else if ((m = o.match(/^saiu da (.+?) em (\d{4}-\d{2}-\d{2})(?:\s*\((.*)\))?$/))) ev(m[2], null, `saiu da **${m[1]}**`, "backlog.md", m[3] ?? null);
  }
  const mv = card.motivo;
  if (mv?.desde) ev(mv.desde, card.status === "impedida" ? null : rastro.cancelamento?.quem, card.status === "impedida" ? "item **impedido**" : "item **cancelado**", "backlog.md", [mv.texto, mv.por && `por ${mv.por}`, mv.ate && `até ${dataBr(mv.ate)}`].filter(Boolean).join(" · ") || null);
  for (const sp of [...sprints].reverse()) {
    const arq = path.basename(sp.arquivo ?? "sprint.md"), minhas = sp.itens.filter((x) => x.Item === card.id);
    for (const x of minhas) {
      const quem = semValor(x["Responsável"]) ? null : x["Responsável"], tarefa = semValor(x.Tarefas) ? null : x.Tarefas;
      ev(x.iniciada_em, quem, `iniciou a **${x.Trabalho}**`, arq, [sp.chave, tarefa].filter(Boolean).join(" · "));
      if (ehData(x.concluida_em)) ev(x.concluida_em, quem, `concluiu a **${x.Trabalho}**${ehData(x.iniciada_em) ? ` · ${plural(diasEntre(x.iniciada_em, x.concluida_em), "dia", "dias")}` : ""}`, arq, sp.chave);
    }
    for (const r of sp.review ?? []) if (r.id === card.id) ev(sp.fim, null, `review da **${sp.chave}**: ${r.texto}`, arq);
  }
  for (const d of documentos) {
    const nome = { ficha: "a ficha", pitch: "o pitch", prd: "o PRD", registro: "o registro" }[d.tipo], arq = path.basename(d.arquivo);
    if (d.aprovado) ev(d.aprovado.data, d.aprovado.usuario, `aprovou ${nome}`, arq, null);
    for (const x of d.decisoes ?? []) ev(x.quando, (x.quem ?? "").replace(/\s*\(.*\)\s*$/, ""), `decidiu **${x.nome}**: ${uma(x.decisao)}`, arq, semValor(x.por_que) ? null : uma(x.por_que));
    for (const c of d.comentarios ?? []) ev(c.data, c.usuario, "comentou", arq, c.texto.split("\n")[0].slice(0, 160));
    for (const a of d.atividade ?? []) ev(a.data, null, uma(a.feito), arq, uma(a.proximo) || null);
  }
  if (ehData(linha.concluida_em)) ev(linha.concluida_em, null, `item **concluído**${card.lead_time_dias != null ? ` · lead time ${plural(card.lead_time_dias, "dia", "dias")}` : ""}`, "backlog.md");
  const porDia = new Map();
  for (const e of evs.sort((a, b) => b.data.localeCompare(a.data) || b.n - a.n)) { if (!porDia.has(e.data)) porDia.set(e.data, []); porDia.get(e.data).push({ quem: e.quem, texto: e.texto, nota: e.nota, fonte: e.fonte }); }
  return [...porDia].map(([data, eventos]) => ({ data, eventos }));
}

/** As linhas da Review de uma sprint que falam de um item: `- <id> · <feedback>` (o "sem feedback" não conta). */
export function reviewDe(texto) {
  const i = texto.indexOf("\n## Review");
  if (i < 0) return [];
  const fim = texto.indexOf("\n## ", i + 4);
  return texto.slice(i, fim < 0 ? undefined : fim).split("\n").map((l) => l.match(new RegExp(`^-\\s+(${ID_FONTE})\\s+·\\s+(.*)$`))).filter((m) => m && !/^sem feedback/i.test(m[2])).map((m) => ({ id: m[1], texto: m[2].trim() }));
}
