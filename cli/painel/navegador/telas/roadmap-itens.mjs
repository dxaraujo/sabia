// Os itens de cada release na tela Roadmap: a tabela que o calendário abre e as colunas do quadro.
import { DOC, dia, elo, pl, situacao } from "./dados.mjs";
import { VAZIO, med, ponto } from "./pecas.mjs";
import { CONCLUIDO } from "../../../projeto/backlog.mjs";
import { esc } from "../texto.mjs";

const feito = (x) => CONCLUIDO.has(x.status);
const situacaoDe = (x) => (feito(x) ? `concluído${x.concluida_em ? ` em ${dia(x.concluida_em)}` : ""}` : situacao(x));
/** Os abertos primeiro, na ordem do backlog; depois os concluídos, do mais novo para o mais antigo. */
const emOrdem = (itens) => [...itens.filter((x) => !feito(x)), ...itens.filter(feito).sort((a, b) => String(b.concluida_em || "").localeCompare(String(a.concluida_em || "")))];
const porDividir = (r) => r.epicos.filter((e) => e.por_dividir);

/** Com o cronograma, a tabela ganha a coluna do período planejado. */
const temPlano = () => ((DOC.roadmap && DOC.roadmap.releases) || []).some((r) => [r, ...(r.subs || [])].some((q) => q.itens.some((x) => x.periodo)));

export function tabelaDosItens(itens) {
  const comPlano = temPlano(), colunas = ["Item", "Título", "Situação", ...(comPlano ? ["Planejado para"] : []), "Responsável", "Tags"];
  const linha = (x) => `<tr data-tipo="${esc(x.tipo)}"><td class="id"><span class="t"></span>${elo(x.id)}</td><td class="tit">${x.titulo ? esc(x.titulo) : "—"}</td><td class="nw">${esc(situacaoDe(x))}</td>`
    + `${comPlano ? `<td class="nw">${x.periodo ? esc(x.periodo) : VAZIO}</td>` : ""}<td class="nw">${x.responsavel ? esc(x.responsavel) : VAZIO}</td>`
    + `<td>${(x.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("") || VAZIO}</td></tr>`;
  return `<table><thead><tr>${colunas.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${itens.map(linha).join("")}</tbody></table>`;
}

/** O que o calendário abre ao clicar numa release: os itens dela e os épicos que ainda não viraram item. */
export function detalheDaRelease(r) {
  const itens = r.itens.length ? `<div class="rola">${tabelaDosItens(emOrdem(r.itens))}</div>` : "";
  const epicos = porDividir(r).map((e) => `<p>${elo(e.id)} · ${esc(e.titulo)} ainda não foi dividido em itens. Os que nascerem dele já vêm com a release dele.</p>`).join("");
  return itens + epicos || '<p class="geral">Nenhum item nesta release: preencha a coluna <code>release</code> do item no backlog.</p>';
}

const cartao = (x) => `<li data-tipo="${esc(x.tipo)}"><small>${elo(x.id)}</small>${esc(x.titulo || "sem título")}<em>${esc([situacaoDe(x), feito(x) ? "" : x.responsavel].filter(Boolean).join(" · "))}</em></li>`;
const cartaoDoEpico = (e) => `<li data-tipo="épico"><small>${elo(e.id)}</small>${esc(e.titulo)}<em>épico ainda sem itens divididos</em></li>`;

const COR_DO_FAROL = { verde: "ok", amarelo: "atencao", vermelho: "critico" };
/** O farol da release: o da previsão ou, sem ela, o do prazo vencido; a concluída não tem. */
function farol(r) {
  if (r.concluida_em) return "";
  const cor = (r.previsao && COR_DO_FAROL[r.previsao.farol]) || (r.prazo === "atrasada" ? "critico" : "");
  return cor ? ponto(cor) : "";
}

// na migração com cenários: os cenários e as fatias da release, e as regras do épico dela que ainda não têm fatia
const emCenarios = (r) => `${med(r.cenarios ? Math.round(100 * r.concluidos / r.cenarios) : 0)}<p>${r.concluidos} de ${pl(r.cenarios, "cenário", "cenários")} · ${r.prontas} de ${pl(r.fatias, "fatia pronta", "fatias prontas")}</p>`
  + (r.semFatia?.length ? `<p>${pl(r.semFatia.length, "regra sem fatia", "regras sem fatia")}</p>` : "");

function coluna({ nome, datas, objetivo = "", itens, epicos = [], marca = "", comMedida, release = null }) {
  const feitos = itens.filter(feito), abertos = itens.filter((x) => !feito(x));
  const medida = comMedida && release?.cenarios != null ? emCenarios(release) : comMedida && itens.length ? `${med(Math.round(100 * feitos.length / itens.length))}<p>${feitos.length} de ${pl(itens.length, "item", "itens")}</p>` : "";
  return `<section class="q-c"><header><h3>${esc(nome)}${marca}</h3><p>${datas}</p><p class="o">${esc(objetivo)}</p>${medida}</header><ul>${abertos.map(cartao).join("")}${epicos.map(cartaoDoEpico).join("")}</ul>`
    + `${feitos.length ? `<details><summary>${pl(feitos.length, "concluído", "concluídos")}</summary><ul>${emOrdem(feitos).map(cartao).join("")}</ul></details>` : ""}</section>`;
}

const datasDa = (r) => (r.concluida_em ? `concluída em ${dia(r.concluida_em)}` : r.inicio && r.fim ? `${dia(r.inicio)} → ${dia(r.fim)}` : "sem datas");
const colunaDaRelease = (r) => coluna({ nome: r.release, datas: datasDa(r), objetivo: r.objetivos.join(" · "), itens: r.itens, epicos: porDividir(r), marca: farol(r), comMedida: true, release: r });

/** Uma coluna por release e, no fim, a dos itens sem release. */
export const quadroDasReleases = (releases, semRelease) => `<div class="q-rel" tabindex="0" role="region" aria-label="Itens por release">${releases.map(colunaDaRelease).join("")}${semRelease.length ? coluna({ nome: "Sem release", datas: "coluna release vazia", itens: semRelease }) : ""}</div>`;
