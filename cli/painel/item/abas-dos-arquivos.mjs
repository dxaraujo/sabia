// As abas dos requisitos, da spec e dos protótipos: de onde os arquivos vieram, o resumo e uma linha por arquivo. O conteúdo
// já vai formatado num <template> ao lado da linha, e o leitor só o mostra. Tudo o que vem de arquivo passa pelo `esc`.
import { lerCsv, plural } from "../../projeto/texto.mjs";
import { OFICIAL } from "../../requisitos/requisitos.mjs";
import { esc } from "../html.mjs";
import { dataBr, mdParaHtml } from "./markdown.mjs";
import { ponto } from "./pecas.mjs";

const kb = (n) => `${Math.round(n / 1024)} KB`;
const arquivoGrande = (a) => `<p class="l-aviso">Arquivo grande (${kb(a.bytes)}): abra no editor, em <code>${esc(a.caminho)}</code>.</p>`;

/** A linha que diz em que pastas os arquivos foram achados. */
function deOnde(pastas, { d }) {
  const origem = { worktree: "na worktree do item", projeto: `na pasta do projeto${d.pasta.branch ? `, na branch <code>${esc(d.pasta.branch)}</code>` : ""}`, arquivada: "spec arquivada" };
  return `<p class="arq-de">${pastas.map((x) => `<code>${esc(x.caminho)}/</code> · ${origem[x.origem]}`).join("<br>")}</p>`;
}

/** A linha que abre no leitor: as células à vista, e o corpo do documento no <template>. */
const linhaDoLeitor = (a, titulo, celulas, corpo) => `<button type="button" class="arq-l" data-ler data-titulo="${esc(titulo)}" data-arquivo="${esc(a.caminho)}">${celulas}<span class="arq-abre" aria-hidden="true">⤢</span></button><template>${corpo}</template>`;

// ---------- os requisitos ----------

const ESTADO = {
  aprovado: (a, nome) => `${ponto("ok")}Aprovado<small>${esc(nome(a.aprovado.por))} · ${dataBr(a.aprovado.em)}</small>`,
  vigente: () => `${ponto("neutro")}Vigente<small>o original do commit de referência</small>`,
  rascunho: () => `${ponto("atencao")}Rascunho<small>falta a aprovação do especificador</small>`,
  "sem-arquivo": () => `${ponto("critico")}Sem arquivo`,
  oficial: (a) => `${ponto("ok")}Oficial${a.versao_req ? `<small>versão ${esc(a.versao_req)}</small>` : ""}`,
};

/** A versão de referência é um número ou uma data com hora. */
function versaoBr(v) {
  const m = String(v ?? "").match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  return m ? `${dataBr(m[1])}${m[2] ? ` ${m[2]}` : ""}` : v ?? "—";
}

/** O frontmatter não entra no corpo: vira a linha de metadados. */
function metadados(a) {
  const pares = [["Tipo", a.tipo], ["Ação", a.acao], ["Versão", a.versao_req], ["Versão de referência", a.acao && !(a.versao_req && !a.versao) ? versaoBr(a.versao) : null], ["Fontes", a.fontes.join(" · ")], ["Publicado", a.publicado]];
  const meta = pares.filter(([, v]) => v).map(([k, v]) => `<span>${k} <b>${esc(v)}</b></span>`).join("");
  return meta ? `<p class="l-meta">${meta}</p>` : "";
}

function linhaDoRequisito(a, { ids, nome }) {
  const acao = a.acao ? `<span class="arq-acao ${esc(a.acao)}">${esc(a.acao)}</span>` : '<span class="arq-acao sem" title="Fora dos Artefatos afetados da ficha">—</span>';
  const celulas = `<span class="arq-id">${esc(a.id ?? "—")}</span><span class="arq-tit"><b>${a.arquivo ? esc(a.titulo) : "Está nos Artefatos afetados da ficha, ainda sem arquivo"}</b><small>${a.arquivo ? esc(a.arquivo) : "nasce pela sa-especificar.elm"}</small></span>${acao}<span class="arq-est">${ESTADO[a.estado](a, nome)}</span>`;
  if (!a.arquivo) return `<div class="arq-l falta">${celulas}<span></span></div>`;
  const texto = a.grande ? arquivoGrande(a) : mdParaHtml(a.texto, ids, { documento: true }) || '<p class="l-aviso">O arquivo não tem corpo.</p>';
  return linhaDoLeitor(a, `${a.id ? `${a.id} · ` : ""}${a.titulo}`, celulas, metadados(a) + texto);
}

function resumoDosRequisitos({ resumo: r, publicacao }) {
  const conta = (n, um, varios, cor = "") => `<span>${cor && ponto(cor)}<b>${n}</b> ${n === 1 ? um : varios}</span>`;
  return `<p class="arq-resumo">${conta(r.arquivos, "arquivo", "arquivos")}${conta(r.aprovados, "aprovado", "aprovados", "ok")}${r.vigentes ? conta(r.vigentes, "vigente", "vigentes", "neutro") : ""}${conta(r.rascunho, "em rascunho", "em rascunho", "atencao")}${conta(r.sem_arquivo, "sem arquivo", "sem arquivo", "critico")}${publicacao ? `<span>Publicação: <b>${esc(publicacao)}</b></span>` : ""}</p>`;
}

function abaDosRequisitos(x) {
  const { elm } = x.d;
  if (!elm) return "";
  return `<div class="painel" data-painel="elm" hidden><section class="arqs elm" aria-label="Requisitos que o item muda">
    ${elm.pastas.length ? deOnde(elm.pastas, x) : '<p class="arq-de">Nenhum dos requisitos da ficha tem arquivo ainda.</p>'}
    ${resumoDosRequisitos(elm)}
    <div class="arq-lista">${elm.arquivos.map((a) => linhaDoRequisito(a, x)).join("")}</div>
    <p class="arq-pe">Só leitura · o texto oficial que o item muda: a ação e a versão de referência vêm dos Artefatos afetados da ficha; muda pela <code>sa-especificar.elm</code>, volta ao oficial, <code>${OFICIAL}/</code>, com o MR mesclado e, com os requisitos no ELM, sobe pela <code>sa-elm.publicar</code></p>
  </section></div>`;
}

// ---------- a spec ----------

function tabelaDoCsv(texto) {
  const { cab, linhas } = lerCsv(texto), celula = (x) => esc(x).replace(/\n/g, "<br>");
  if (!cab.length) return "";
  return `<table><thead><tr>${cab.map((x) => `<th>${celula(x)}</th>`).join("")}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((x) => `<td>${celula(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

const ORIGEM_CURTA = { worktree: "worktree", arquivada: "arquivada", projeto: "pasta do projeto" };
function linhaDaSpec(a, { ids }, variasPastas) {
  const tamanho = a.linhas != null ? ` · ${plural(a.linhas, "linha", "linhas")}` : a.grande ? ` · ${kb(a.bytes)}` : "", origem = variasPastas ? ` · ${ORIGEM_CURTA[a.origem]}` : "";
  const celulas = `<span class="arq-tit"><b>${esc(a.nome)}</b><small>${esc(a.arquivo)}${tamanho}${origem}</small></span><span class="arq-est">${a.resumo ? esc(a.resumo) : ""}</span>`;
  const corpo = () => (a.formato === "csv" ? tabelaDoCsv(a.texto) : mdParaHtml(a.texto, ids, { documento: true })) || '<p class="l-aviso">O arquivo está vazio.</p>';
  return linhaDoLeitor(a, a.nome, celulas, a.grande ? arquivoGrande(a) : corpo());
}

function abaDaSpec(x) {
  const { spec } = x.d;
  if (!spec) return "";
  const varias = new Set(spec.pastas.map((p) => p.origem)).size > 1;
  return `<div class="painel" data-painel="spec" hidden><section class="arqs spec" aria-label="Documentos da spec">
    ${deOnde(spec.pastas, x)}
    <div class="arq-lista">${spec.arquivos.map((a) => linhaDaSpec(a, x, varias)).join("")}</div>
    <p class="arq-pe">Só leitura · o que existe nas pastas da fatia e da spec; a trilha trivial não tem spec, e o plano vive na branch do item até o merge</p>
  </section></div>`;
}

// ---------- os protótipos ----------

/** A imagem abre no leitor; o HTML e o PDF, numa aba nova, isolados pelo sandbox de quem serve. */
function arquivoDoPrototipo(a, { c }) {
  const url = esc(`/item/${encodeURIComponent(c.id)}/arquivo?c=${encodeURIComponent(a.caminho)}`), nome = esc(a.arquivo);
  if (!a.imagem) return `<a class="proto-arq" href="${url}" target="_blank" rel="noopener"><b>${nome}</b><small>${esc(a.formato.toUpperCase())} · ${kb(a.bytes)} · abre numa aba</small></a>`;
  return `<button type="button" class="proto-img" data-ler data-titulo="${nome}" data-arquivo="${esc(a.caminho)}"><img src="${url}" alt="${nome}" loading="lazy"><span>${nome}</span><span class="arq-est" hidden>${kb(a.bytes)}</span></button><template><figure class="l-img"><img src="${url}" alt="${nome}"></figure></template>`;
}

/** Uma folha por versão: a mais nova primeiro, e os soltos, em preparo, no topo. */
function versaoDoPrototipo({ versao, arquivos }, x) {
  const grupo = (classe, lista) => (lista.length ? `<div class="${classe}">${lista.map((a) => arquivoDoPrototipo(a, x)).join("")}</div>` : "");
  return `<h3 class="proto-v">${versao ? esc(versao) : "Em preparo"}<small>${plural(arquivos.length, "arquivo", "arquivos")}${versao ? "" : " · soltos, ainda sem versão"}</small></h3>
    ${grupo("proto-arqs", arquivos.filter((a) => !a.imagem))}
    ${grupo("proto-grade", arquivos.filter((a) => a.imagem))}`;
}

function abaDosPrototipos(x) {
  const { prototipos } = x.d;
  if (!prototipos) return "";
  return `<div class="painel" data-painel="prototipos" hidden><section class="arqs proto" aria-label="Protótipos">
    ${deOnde(prototipos.pastas, x)}
    ${prototipos.versoes.map((v) => versaoDoPrototipo(v, x)).join("")}
    <p class="arq-pe">Só leitura · as versões que o cliente vê, com as capturas das telas; registra e aprova pela <code>sa-especificar.prototipo</code></p>
  </section></div>`;
}

const LEITOR = `<dialog id="leitor" aria-labelledby="l-tit"><div class="l-caixa"><header class="l-topo"><div><h2 id="l-tit"></h2><small id="l-arq"></small></div><span class="l-est" id="l-est"></span><button type="button" class="btn" id="l-fechar" aria-label="Fechar o leitor">Fechar ✕</button></header><div class="l-corpo" id="l-corpo"></div>`
  + `<footer class="l-pe"><button type="button" class="btn" id="l-ant">← Anterior</button><button type="button" class="btn" id="l-prox">Próximo →</button><span id="l-pos"></span><span class="l-dica">Esc fecha · ← → trocam de documento</span></footer></div></dialog>`;

/** → { abaElm, abaSpec, abaProto, leitor }: vazio no que o item não tem. */
export function abasDosArquivos(x) {
  const { elm, spec, prototipos } = x.d;
  return { abaElm: abaDosRequisitos(x), abaSpec: abaDaSpec(x), abaProto: abaDosPrototipos(x), leitor: elm || spec || prototipos ? LEITOR : "" };
}
