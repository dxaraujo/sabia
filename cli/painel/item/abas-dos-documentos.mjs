// A ficha (ou o registro da sustentação) e, no épico, o pitch, o PRD e as fatias.
import { nomeCt } from "../../projeto/cenarios.mjs";
import { uma } from "../../projeto/ficha.mjs";
import { esc } from "../html.mjs";
import { dataBr, emLinha, mdParaHtml } from "./markdown.mjs";

const secao = (titulo, corpo) => `<section class="sec">${titulo ? `<h2>${esc(titulo)}</h2>` : ""}<div class="sec-c">${corpo}</div></section>`;
const regra = (r, ids) => `<div class="regra"><span class="n">R${r.numero}</span><span>${emLinha(uma(r.texto), ids)}</span><span class="fonte">${r.fonte ? `fonte: ${esc(uma(r.fonte))}` : ""}</span></div>`;
function cenario(x, ids) {
  const partes = [...(x.passos ?? []).map((p) => [p.palavra, p.texto]), ["Veio de", x.requisito]].filter(([, v]) => v);
  const linha = (l) => `| ${l.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`;
  const exemplos = x.exemplos ? mdParaHtml([linha(x.exemplos.cab), `|${x.exemplos.cab.map(() => "---").join("|")}|`, ...x.exemplos.linhas.map(linha)].join("\n"), ids) : "";
  return `<div class="ct"><h3><span class="n">${x.numero == null ? "sem CT" : nomeCt(x.numero)}</span>${emLinha(uma(x.titulo))}</h3>${partes.map(([k, v]) => `<p><b>${k}</b> ${emLinha(uma(v), ids)}</p>`).join("")}${exemplos}</div>`;
}

/** Uma seção do documento, ou vazio na que não tem conteúdo. As regras e os cenários têm desenho próprio. */
function secaoDoDocumento(doc, { titulo, texto }, ids) {
  if (!texto) return "";
  const t = titulo.toLowerCase();
  if (t === "regras" && doc.regras?.length) return secao(titulo, doc.regras.map((r) => regra(r, ids)).join(""));
  if (t === "cenários" && doc.cenarios?.length) return secao(titulo, doc.cenarios.map((x) => cenario(x, ids)).join(""));
  const html = mdParaHtml(texto, ids);
  return html ? secao(titulo, html) : "";
}

/** Uma folha por documento: a faixa do Aprovado e as seções com conteúdo. */
function documento(doc, { d, ids, nome }, antes = "") {
  const ap = doc.aprovado, campos = Object.entries(doc.campos ?? {}).map(([k, v]) => `<span>${esc(k)} <b>${emLinha(v, ids)}</b></span>`).join("");
  const selo = ap ? "Aprovado" : ap === null ? "Sem aprovação" : esc(doc.nome);
  const topo = `<span class="selo${ap ? " ok" : ""}">${selo}</span>${ap ? `<span><b>${esc(nome(ap.usuario))}</b> · ${dataBr(ap.data)}</span>` : ""}${campos ? `<span class="campos">${campos}</span>` : ""}<span class="arq">${esc(doc.arquivo.replace(`${d.planejamento}/`, ""))}</span>`;
  return `<article class="doc"><header class="doc-topo">${topo}</header>${antes}${doc.secoes.map((s) => secaoDoDocumento(doc, s, ids)).filter(Boolean).join("\n")}</article>`;
}

/** O pedido do épico abre a ficha dele, com quem pediu e quando. O épico antigo não o tem, ou nem ficha tem: a folha diz isso. */
function folhaDoEpico(doc, x) {
  const { c, ids, nome } = x, texto = doc?.secoes.find((s) => s.titulo === "Pedido")?.texto;
  const semTexto = doc?.ilegivel ? "A ficha não é um JSON válido, e por isso o pedido não aparece: corrija o arquivo." : "O pedido não foi gravado: o épico é de antes de a ficha nascer no cadastro.";
  const quem = `<p class="quem-pediu">Pedido por <b>${esc(c.relator ? nome(c.relator) : "—")}</b>${c.entrou_em ? ` em ${dataBr(c.entrou_em)}` : ""}</p>`;
  const pedido = secao("Pedido", `${texto ? mdParaHtml(texto, ids) || `<p>${esc(texto)}</p>` : `<p class="vazio">${semTexto}</p>`}${quem}`);
  if (!doc) return `<article class="doc"><header class="doc-topo"><span class="selo">Ficha</span></header>${pedido}</article>`;
  return documento({ ...doc, secoes: doc.secoes.filter((s) => s.titulo !== "Pedido") }, x, pedido);
}

function fatiasDoEpico({ d, nome }) {
  const situacao = (f) => (f.status === "em-andamento" ? d.colunas[f.coluna] ?? f.coluna : d.colunas[f.status] ?? f.status);
  const linhas = d.filhas.map((f) => `<li><a href="/item/${esc(f.id)}">${esc(f.id)}</a>${esc(f.titulo ?? "sem título")}<span>${esc(situacao(f))}${f.responsavel ? ` · ${esc(nome(f.responsavel))}` : ""}</span></li>`).join("");
  return `<h2>Fatias</h2><section class="doc">${linhas ? `<ul class="filhas">${linhas}</ul>` : '<p class="vazio">Ainda sem fatias: nascem ao fatiar o épico.</p>'}</section>`;
}

const SEM_DOCUMENTO = {
  "sustentação": (plan) => `O item ainda não tem registro em ${plan}/sustentacao/.`,
  outro: (plan) => `O item ainda não tem ficha em ${plan}/fatias/.`,
};

/** No épico, a ficha, o pitch e o PRD têm cada um a sua aba; a Ficha é a primeira e existe sempre, as outras só com o
 *  documento. → { docs (o HTML das abas), textos (os documentos com aba própria), abaDoc (o nome da primeira aba) }. */
export function abasDosDocumentos(x) {
  const { d, c } = x, epico = c.tipo === "épico", textos = epico ? d.documentos.filter((doc) => ["pitch", "prd"].includes(doc.tipo)) : [];
  const daPrimeira = epico ? folhaDoEpico(d.documentos.find((doc) => doc.tipo === "epico"), x) : d.documentos.map((doc) => documento(doc, x)).join("\n");
  const ficha = daPrimeira || `<section class="doc"><p class="vazio">${(SEM_DOCUMENTO[c.tipo] ?? SEM_DOCUMENTO.outro)(esc(d.planejamento))}</p></section>`, fatias = epico ? fatiasDoEpico(x) : "";
  // o épico que já tem fatias abre por elas: é nelas que o trabalho segue
  const docs = `<div class="painel" data-painel="doc">${d.filhas.length ? fatias + ficha : ficha + fatias}</div>
    ${textos.map((doc) => `<div class="painel" data-painel="${doc.tipo}" hidden>${documento(doc, x)}</div>`).join("\n    ")}`;
  return { docs, textos, abaDoc: c.tipo === "sustentação" ? "Registro" : "Ficha" };
}
