// A barra ao lado do item: quem está com ele, as tarefas, os dados, a release, as precedências e as tags.
import { TERMINAL, rastroDe } from "../../projeto/backlog.mjs";
import { queBloqueiam } from "../../projeto/ficha.mjs";
import { usoDaTag } from "../../projeto/tags.mjs";
import { plural } from "../../projeto/texto.mjs";
import { esc } from "../html.mjs";
import { dataBr } from "./markdown.mjs";
import { comValor } from "./pecas.mjs";

const diaMes = (d) => dataBr(d).slice(0, 5);
const emDias = (n) => (n != null ? plural(n, "dia", "dias") : null);
/** Um bloco de pares; a linha de "—" não diz nada a quem lê de longe, e fica de fora. */
function bloco(titulo, pares) {
  const linhas = comValor(pares).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  return linhas ? `<section class="bloco-b"><h2>${titulo}</h2><dl>${linhas}</dl></section>` : "";
}

/** O bloco que se edita no lugar: o formulário `campos` fica escondido até o botão de editar. */
const formulario = (id, campos) => `<form id="${id}" hidden>${campos}<p class="erro" role="alert" hidden></p><div class="tags-bt"><button type="button" class="btn" data-cancelar>Cancelar</button><button type="submit" class="btn pri">Gravar</button></div></form>`;
const botaoDeEditar = (id, rotulo) => `<button type="button" class="btn-l" id="${id}">${rotulo}</button>`;

/** Quem está com o item: o da tarefa em execução, o da próxima ou o do item. */
function comQuemEsta({ d, c, nome, av }) {
  const emCurso = d.em_curso, proxima = d.tarefas.find((t) => t.aberta && !t.concluida_em);
  const [quem, oQue, titulo] = emCurso ? [emCurso.responsavel, `${esc(emCurso.trabalho)} · desde ${dataBr(emCurso.iniciada_em)}`, "Responsável da tarefa em execução"]
    : proxima ? [proxima.responsavel, `${esc(proxima.trabalho)} planejado${proxima.responsavel ? "" : " · sem responsável"}`, "Responsável da próxima tarefa"]
      : [c.responsavel, c.responsavel ? "responsável do item" : "nenhuma tarefa em execução", "Responsável"];
  return `<section class="bloco-b"><h2>${titulo}</h2><div class="comanda">${quem ? av(quem) : '<i class="av" aria-hidden="true">–</i>'}<div><strong>${esc(quem ? nome(quem) : "sem responsável")}</strong><span>${oQue}</span></div></div></section>`;
}

function tarefas({ d, nome }) {
  const quando = (t) => (!t.iniciada_em ? "planejada, sem início" : `${diaMes(t.iniciada_em)} → ${t.concluida_em ? `${diaMes(t.concluida_em)} · ${emDias(t.lead_time_dias ?? 0)}` : "em curso"}`);
  const linhas = d.tarefas.map((t) => `<div class="tarefa${t === d.em_curso ? " curso" : ""}"><b>${esc(t.trabalho ?? "—")}</b><span>${esc(t.responsavel ? nome(t.responsavel) : "sem responsável")} · ${quando(t)}</span><span>${esc(t.sprint)}${t.tarefas ? ` · ${esc(t.tarefas)}` : ""}</span></div>`).join("");
  return linhas ? `<section class="bloco-b"><h2>Tarefas nas sprints</h2>${linhas}</section>` : "";
}

const dadosDoItem = ({ d, c, nome }) => bloco("Item", [
  ["Prioridade", esc(c.prioridade ?? "—")], ["Tamanho", esc(c.tamanho ?? "—")], ["Pai", d.pai ? `<a href="/item/${esc(d.pai.id)}">${esc(d.pai.id)}</a>` : "—"], ["Relator", esc(c.relator ? nome(c.relator) : "—")], ["IB", c.ib ? esc(c.ib) : null],
  ["Planejado para", d.planejado ? esc(d.planejado) : null], ["Entrou em", dataBr(c.entrou_em)], ["Idade", emDias(c.idade_dias)], ["Concluído em", c.concluida_em ? dataBr(c.concluida_em) : null], ["Lead time", emDias(c.lead_time_dias)],
]);

/** A release: quem tem produto troca, na lista das que podem receber item (a que tem sub-releases não pode). */
function release({ d, c, edita }) {
  const comSubs = new Set(d.releases.map((r) => r.dentro_de).filter(Boolean)), folhas = d.releases.filter((r) => !comSubs.has(r.release)), atual = d.releases.find((r) => r.release === c.release);
  const troca = edita && d.usuario?.produto && folhas.length > 0;
  if (!c.release && !troca) return "";
  const opcoes = folhas.map((r) => `<option value="${esc(r.release)}"${r.release === c.release ? " selected" : ""}>${esc([r.release, ...r.objetivos].join(" · "))}</option>`).join("");
  return `<section class="bloco-b" id="release-b"><h2>Release</h2><p class="tags-l">${c.release ? `<b>${esc(c.release)}</b> ${esc((atual?.objetivos ?? []).join(" · "))}` : '<span class="sem">sem release</span>'}${troca ? ` ${botaoDeEditar("release-editar", "Trocar")}` : ""}</p>
    ${troca ? formulario("release-f", `<select name="release" aria-label="Release"><option value="">sem release</option>${opcoes}</select>`) : ""}</section>`;
}

/** As precedências: quem tem produto ou especifica edita a lista; o ciclo e o id que não existe são recusados. */
function precedencias({ d, c, edita }) {
  const { depende, segura, candidatos } = d.precedencia, muda = edita && c.tipo !== "sustentação" && Boolean(d.usuario?.produto || d.usuario?.especificador);
  if (!depende.length && !segura.length && !muda) return "";
  const lista = (xs) => `<ul class="dep-l">${xs.map((x) => `<li${x.feito ? ' class="ok"' : ""}><a href="/item/${encodeURIComponent(x.id)}">${esc(x.id)}</a>${x.feito ? ' <span title="terminado">✓</span>' : ""} ${esc(x.titulo ?? "")}</li>`).join("")}</ul>`;
  const campos = () => `<input type="text" name="depende" value="${esc((c.depende ?? []).join(", "))}" maxlength="400" list="depende-todos" placeholder="ids separados por vírgula" autocomplete="off" aria-label="Itens que precisam terminar antes, separados por vírgula"><datalist id="depende-todos">${candidatos.map((x) => `<option value="${esc(x.id)}">${esc(x.titulo ?? "")}</option>`).join("")}</datalist>`;
  return `<section class="bloco-b" id="depende-b"><h2>Depende de</h2>${depende.length ? lista(depende) : '<p class="tags-l"><span class="sem">nenhum item</span></p>'}${muda ? `<p class="tags-l">${botaoDeEditar("depende-editar", "Editar")}</p>` : ""}
    ${muda ? formulario("depende-f", campos()) : ""}${segura.length ? `<h2 class="dep-s">Segura</h2>${lista(segura)}` : ""}</section>`;
}

/** As tags: qualquer pessoa da equipe edita (a lista inteira, num commit), com a conferência das parecidas. */
function tags({ d, c, edita }) {
  const doItem = c.tags ?? [];
  if (!doItem.length && !edita) return "";
  const links = doItem.map((x) => `<a class="tag" href="${esc(d.base ?? "")}/#tag=${encodeURIComponent(x)}">${esc(x)}</a>`).join("");
  const campos = () => `<input type="text" name="tags" value="${esc(doItem.join(", "))}" maxlength="160" list="tags-todas" placeholder="pagamento, legado" autocomplete="off" aria-label="Tags, separadas por vírgula"><datalist id="tags-todas">${d.tags.map((x) => `<option value="${esc(x.tag)}">${usoDaTag(x)}</option>`).join("")}</datalist><ul class="parece-tag" hidden></ul>`;
  return `<section class="bloco-b" id="tags-b"><h2>Tags</h2><p class="tags-l">${links || '<span class="sem">sem tags</span>'}${edita ? ` ${botaoDeEditar("tags-editar", "Editar")}` : ""}</p>
    ${edita ? formulario("tags-f", campos()) : ""}</section>`;
}

/** Quem cadastrou, quem triou e quem refinou, com a data. */
function quemFez({ c, nome }) {
  const rastro = rastroDe(c.obs), feito = (x) => (x ? `${esc(nome(x.quem))} · ${dataBr(x.data)}` : null);
  return bloco("Quem fez", [["Cadastro", feito(rastro.cadastro)], ["Triagem", feito(rastro.triagem)], ["Refinamento", feito(rastro.refinamento)]]);
}

const linkDoMr = (url, texto) => (/^https?:/.test(url ?? "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${texto}</a>` : null);
function estadoDoMr(x) {
  if (x.estado === "mesclado") return `mesclado${x.em ? ` em ${diaMes(x.em)}` : ""}`;
  if (x.estado === "aberto" && x.rascunho) return "rascunho";
  return x.estado ?? (x.iid ? "não conferido" : "sem MR");
}
/** Os MRs do item. Com mais de um repositório, uma linha para cada, com o estado dele. */
function linhasDosMrs({ mr, mrs = [] }) {
  if (mrs.length > 1) return [["MRs", `${mrs.filter((x) => x.estado === "mesclado").length} de ${mrs.length} mesclados`],
    ...mrs.map((x) => { const t = x.iid && `!${x.iid}`; return [`MR ${esc(x.repositorio)}`, [t && (linkDoMr(x.url, t) ?? t), esc(estadoDoMr(x))].filter(Boolean).join(" · ")]; })];
  const texto = mr?.iid ? `!${mr.iid}` : null;
  return [[mrs.length ? `MR ${esc(mrs[0].repositorio)}` : "MR", mr ? linkDoMr(mr.url, texto ?? "aberto") ?? esc(texto ?? mr.url) : "—"]];
}
function desenvolvimento({ c }) {
  if (c.status !== "em-andamento" || !["fatia", "bug"].includes(c.tipo)) return "";
  return bloco("Desenvolvimento", [["Fase", esc(c.fase ?? "—")], ["Trilha", esc(c.trilha ?? "—")], ["Autonomia", esc(c.autonomia ?? "—")], ...linhasDosMrs({ mr: c.mr, mrs: c.mrs ?? [] })]);
}

function daFicha({ d, nome }) {
  const ficha = d.documentos.find((x) => x.tipo === "ficha");
  return !ficha ? "" : bloco("Ficha", [["Aprovado", ficha.aprovado ? `${esc(nome(ficha.aprovado.usuario))} · ${diaMes(ficha.aprovado.data)}` : "—"], ["Cenários", String(ficha.cenarios.length)], ["Em aberto que bloqueia", String(queBloqueiam(ficha).length)]]);
}

function documentosDoEpico({ d, c }) {
  const situacao = (doc) => (!doc ? "não existe" : doc.aprovado ? `aprovado · ${diaMes(doc.aprovado.data)}` : "sem aprovação");
  return c.tipo !== "épico" ? "" : bloco("Documentos", [["Pitch", "pitch"], ["PRD", "prd"]].map(([rotulo, tipo]) => [rotulo, situacao(d.documentos.find((x) => x.tipo === tipo))]));
}

export function barraDoItem(contexto) {
  const x = { ...contexto, edita: contexto.grava && !TERMINAL.has(contexto.c.status) };
  return `<aside class="item-barra" aria-label="Informações do item">
  ${[comQuemEsta, tarefas, dadosDoItem, release, precedencias, tags, quemFez, desenvolvimento, daFicha, documentosDoEpico].map((parte) => parte(x)).join("\n  ")}
</aside>`;
}
