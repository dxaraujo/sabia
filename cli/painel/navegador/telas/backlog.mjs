// A tela Backlog: as subabas dos itens, das atas, dos requisitos e do glossário.
import { subabaDasAtas } from "./backlog-atas.mjs";
import { subabaDosItens } from "./backlog-itens.mjs";
import { subabaDosRequisitos } from "./backlog-requisitos.mjs";
import { DOC, Q, aberta, md, naFila, pl } from "./dados.mjs";
import { cab, nada } from "./pecas.mjs";
import { TERMINAL } from "../../../projeto/backlog.mjs";
import { esc } from "../texto.mjs";

function glossario(g) {
  const linha = (t) => `<tr><td class="tit">${md(t.termo)}</td><td>${md(t.definicao)}</td><td>${t.evitar ? md(t.evitar) : "—"}</td><td class="nw">${t.fonte ? md(t.fonte) : "—"}</td></tr>`;
  const termos = g.termos.length ? `<table><thead><tr><th>Termo</th><th>Definição</th><th>Evitar</th><th>Fonte</th></tr></thead><tbody>${g.termos.map(linha).join("")}</tbody></table>`
    : "<p>O glossário ainda não tem termo: a <code>sa-entrevistar</code> acrescenta.</p>";
  return `<article class="doc"><header><code>${esc(g.arquivo)}</code></header><h1>Glossário</h1>${termos}</article>`;
}

/** Sem o arquivo, o glossário pode estar no DOORS, quando o sabia.md diz que ele fica lá. */
const glossarioNoDoors = () => !DOC.indice.glossario && ((DOC.sabia && DOC.sabia.especificacao) || []).some((l) => /^gloss/i.test(l.item) && /doors/i.test(l.valor));
function subabaDoGlossario() {
  if (DOC.indice.glossario) return glossario(DOC.indice.glossario);
  return nada(glossarioNoDoors() ? "O glossário do projeto fica no DOORS (GL), como diz o <code>.sabia/sabia.md</code>: aqui só aparece o glossário em arquivo." : "Sem glossário em arquivo: a <code>sa-entrevistar</code> cria e acrescenta os termos.");
}

const contaDoGlossario = () => (DOC.indice.glossario ? String(DOC.indice.glossario.termos.length) : glossarioNoDoors() ? "no DOORS" : "0");
const SUBABAS = {
  itens: { nome: "Itens", conta: () => String(Q.itens.length), corpo: subabaDosItens },
  atas: { nome: "Atas", conta: () => String(DOC.indice.atas.length), corpo: subabaDasAtas },
  requisitos: { nome: "Requisitos", conta: () => (DOC.requisitos ? String(DOC.requisitos.linhas.length) : "0"), corpo: subabaDosRequisitos },
  glossario: { nome: "Glossário", conta: contaDoGlossario, corpo: subabaDoGlossario },
};

function resumo() {
  const abertos = Q.itens.filter((c) => !TERMINAL.has(c.status)), urgentes = abertos.filter((c) => c.prioridade === "crítica"), velhos = abertos.filter((c) => (naFila(c) ?? 0) > 30);
  return `<b>${pl(Q.itens.length, "item", "itens")}</b> · ${pl(abertos.length, "aberto", "abertos")}${urgentes.length ? ` · ${pl(urgentes.length, "urgente", "urgentes")}` : ""}${velhos.length ? ` · ${pl(velhos.length, "aberto há mais de 30 dias", "abertos há mais de 30 dias")}` : ""}`;
}

export function telaBacklog() {
  const escolhida = Object.hasOwn(SUBABAS, aberta.subaba) ? aberta.subaba : "itens";
  const botoes = Object.entries(SUBABAS).map(([id, { nome, conta }]) => `<button type="button" role="tab" data-sub="${id}" aria-selected="${id === escolhida}">${nome} <small>${esc(conta())}</small></button>`).join("");
  return cab(resumo(), "<code>backlog.md</code> · pasta de produto · specs · atas · glossário", "<code>sa-triar</code> · <code>sa-refinar</code> · <code>sa-prd</code> · <code>sa-plano</code> · <code>sa-especificar.reuniao</code> · <code>sa-entrevistar</code>",
    "Os documentos de um item abrem na página dele: a subaba Itens é o índice deles. As atas, os requisitos e o glossário, que não são de um item, ficam nas outras subabas.")
    + `<div class="sub-abas" role="tablist" aria-label="Partes do backlog">${botoes}</div>${SUBABAS[escolhida].corpo()}`;
}
