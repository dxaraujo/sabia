// A tela Migração (a do legado) ou Atualização (a da linguagem ou do framework): os arquivos dela, a relação entre eles, onde está cada
// regra ou cenário e o que falta decidir.
import { conferencia } from "./burnup.mjs";
import { DOC, elo, md, pl } from "./dados.mjs";
import { UM, UNS, contaDe, ehAtualizacao, migracao, totais } from "./migracao-contas.mjs";
import { comoOsArquivosSeLigam } from "./migracao-caminho.mjs";
import { bloco, cab, g, lista, med, nada, ponto } from "./pecas.mjs";
import { dataBr, esc } from "../texto.mjs";

const comoData = (x) => (/^\d{4}-/.test(x) ? dataBr(x) : esc(x));

function pontosAAcertar() {
  const { pontos } = migracao;
  if (!pontos.length) return "";
  return `<section class="grafico"><header><h2>A acertar</h2><span>${pl(pontos.length, "arquivo diz uma coisa e outro diz outra", "pontos em que os arquivos não combinam")}</span></header>`
    + `<ul class="acertar">${pontos.map((p) => `<li>${ponto("atencao")}<span>${md(p.texto)}</span><small>${md(p.acertar)}</small></li>`).join("")}</ul></section>`;
}

// ---------- onde está cada regra ou cenário ----------

/** As situações, do que terminou ao que falta: [a situação, o nome no singular, no plural]. O cenário é masculino. */
const SITUACOES = [["provada", "provada", "provadas"], ["exceção", "aceita sem prova", "aceitas sem prova"], ["sem prova", "pronta, sem prova", "prontas, sem prova"], ["reprovada", "reprovada", "reprovadas"],
  ["planejada", "em item aberto", "em itens abertos"], ["sem destino", "sem destino", "sem destino"], ["a confirmar", "a confirmar", "a confirmar"], ["não vai", "não vai", "não vão"]];
const noMasculino = (x) => x.replace(/ada(s?)$/, "ado$1").replace(/^pronta/, "pronto").replace(/aceita/, "aceito");
const noGenero = (x) => (ehAtualizacao ? noMasculino(x) : x);
const situacoesPresentes = () => SITUACOES.filter(([id]) => contaDe(id)).map(([id, uma, varias]) => ({ id, conta: contaDe(id), nome: noGenero(uma), nomeDaConta: noGenero(contaDe(id) === 1 ? uma : varias) }));

function ondeEstao() {
  const { linhas } = migracao, situacoes = situacoesPresentes();
  if (!linhas.length) return nada(ehAtualizacao ? "Ainda não há cenário: a fatia que retrata o antes escreve um por linha." : "O mapa ainda não tem regra.");
  return `<section class="grafico"><header><h2>Onde estão as ${ehAtualizacao ? "conferências" : "regras do legado"}</h2><span>${pl(linhas.length, UM, UNS)}</span></header>`
    + `<div class="barra-r" role="img" aria-label="${esc(situacoes.map((s) => `${s.conta} ${s.nomeDaConta}`).join(", "))}">${situacoes.map((s) => `<i data-e="${s.id}" style="flex:${s.conta}"></i>`).join("")}</div>`
    + `<p class="leg-r">${situacoes.map((s) => `<span><i data-e="${s.id}"></i><b>${s.conta}</b> ${s.nomeDaConta}</span>`).join("")}</p></section>`;
}

const RESPOSTAS_DO_CONFRONTO = ["já existe", "tem parte", "faz diferente", "não achada", "sem par", "a conferir", "sem confronto"];
function oQueOSistemaNovoFaz() {
  const { confronto } = migracao;
  if (!confronto) return "";
  const pares = RESPOSTAS_DO_CONFRONTO.filter((k) => confronto.situacoes[k]).map((k) => [k[0].toUpperCase() + k.slice(1), pl(confronto.situacoes[k], "regra", "regras")]);
  return bloco("O que o sistema novo já faz", "", `o confronto${confronto.em ? ` de ${dataBr(confronto.em)}` : ""}`, lista(pares));
}

// ---------- a grade do molde ----------

const naoVao = (q) => `${q} não ${q === 1 ? "vai" : "vão"}`;
/** Uma casa da grade: quantas das regras dela já estão provadas ou por que ela está vazia. */
function casa(chave) {
  const x = migracao.casas[chave];
  if (x && x.total) return `${med(Math.round(100 * x.provadas / x.total), x.provadas === x.total ? "ok" : "")}<small>${x.provadas} de ${x.total}${x.fora ? ` · ${naoVao(x.fora)}` : ""}</small>`;
  if (x && x.fora) return `<small>${naoVao(x.fora)}</small>`;
  return `<small>${migracao.molde.vazias.includes(chave) ? `${ponto("atencao")} vazia, sem resposta` : "sem regra"}</small>`;
}
function gradeDoMolde() {
  const { molde } = migracao;
  if (!molde || !molde.grupos.length) return "";
  const linha = (grupo) => `<tr><td class="tit">${esc(grupo)}</td>${molde.categorias.map((etapa) => `<td class="casa">${casa(`${grupo} · ${etapa}`)}</td>`).join("")}</tr>`;
  return bloco("Andamento por grupo e etapa", pl(molde.grupos.length, "grupo", "grupos"), "as regras provadas em cada casa do molde",
    `<table class="grade-m"><thead><tr><th>Grupo</th>${molde.categorias.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${molde.grupos.map(linha).join("")}</tbody></table>`);
}

// ---------- as decisões ----------

/** As perguntas, as abertas primeiro; a vencida leva o ponto vermelho e a palavra. */
function perguntas() {
  const { perguntas: todas } = migracao, abertas = todas.filter((p) => !p.resposta);
  if (!todas.length) return "";
  const ate = (p) => (!p.ate ? "—" : `${p.situacao === "vencida" ? `${ponto("critico")} ` : ""}${comoData(p.ate)}${p.situacao === "vencida" ? " · vencida" : ""}`);
  const linha = (p) => `<tr><td class="tit">${md(p.pergunta)}</td><td>${esc(p.dono) || "—"}</td><td class="id">${p.segura.map((x) => elo(x)).join(", ") || "—"}</td><td class="nw">${ate(p)}</td><td>${p.resposta ? md(p.resposta) : "—"}</td></tr>`;
  return bloco("Perguntas", `${pl(abertas.length, "aberta", "abertas")} de ${todas.length}`, "o que falta decidir, com quem responde e o que cada uma segura",
    `<table><thead><tr><th>Pergunta</th><th>Dono</th><th>Segura</th><th>Até</th><th>Resposta</th></tr></thead><tbody>${[...abertas, ...todas.filter((p) => p.resposta)].map(linha).join("")}</tbody></table>`);
}

/** Uma tabela recolhida, com a primeira coluna em destaque; vazia, não aparece. `celulas(x)` já vêm em HTML. */
function tabelaRecolhida(titulo, linhas, nota, colunas, celulas) {
  if (!linhas.length) return "";
  const linha = (x) => `<tr>${celulas(x).map((v, k) => `<td${k ? "" : ' class="tit"'}>${v || "—"}</td>`).join("")}</tr>`;
  return bloco(titulo, linhas.length, nota, `<table><thead><tr>${colunas.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.map(linha).join("")}</tbody></table>`, false);
}
function decididas() {
  const motivo = (x) => [esc(x.regras), md(x.motivo), esc(x.por)];
  return tabelaRecolhida("Não vão para o sistema novo", migracao.fora, "decidido pela pessoa", ["Regras", "Motivo", "Quem"], motivo)
    + tabelaRecolhida("Aceitas sem prova", migracao.excecoes, "exceções da virada", [ehAtualizacao ? "Cenários" : "Regras", "Motivo", "Quem"], motivo)
    + tabelaRecolhida("Descobertas", migracao.descobertas, "regras do legado que a extração não tinha", ["Id", "O que é", "Onde", "Item"], (x) => [esc(x.id), md(x.texto), esc(x.onde), x.item ? elo(x.item) : ""]);
}

/** O plano da atualização: os saltos de versão, o que ela encontra no código e o que foi decidido. */
function planoDaAtualizacao() {
  const { atualizacao: plano } = migracao;
  if (!plano) return "";
  const semResposta = plano.decisoes.filter((d) => !d.resposta).length;
  return bloco("Saltos", plano.saltos.length, `${md(plano.de)} → ${md(plano.para)}`,
    `<table><thead><tr><th>Salto</th><th>Termina com</th><th>Fatias</th></tr></thead><tbody>${plano.saltos.map((x) => `<tr><td class="tit">${md(x.salto)}</td><td>${md(x.termina)}</td><td>${md(x.fatias)}</td></tr>`).join("")}</tbody></table>`)
    + tabelaRecolhida("Diagnóstico", plano.diagnostico, "o que a troca de versão encontra no código", ["Achado", "Onde", "Situação"], (x) => [md(x.achado), md(x.onde), md(x.situacao)])
    + tabelaRecolhida("Decisões", plano.decisoes, pl(semResposta, "sem resposta", "sem resposta"), ["Pergunta", "Resposta", "Dono", "Até"], (x) => [md(x.pergunta), x.resposta && md(x.resposta), esc(x.dono), x.ate && comoData(x.ate)]);
}

// ---------- a lista inteira ----------

/** Todas as regras (ou cenários), do começo à prova, com a busca. */
function todas() {
  const { linhas } = migracao;
  if (!linhas.length) return "";
  const nomes = Object.fromEntries(situacoesPresentes().map((s) => [s.id, s.nome]));
  const itens = (l) => l.itens.map((x) => elo(x)).join(", ") || (/^já existe/.test(l.decisao) ? "já existe" : "—");
  const linha = (l) => `<tr><td class="id nw">${esc(l.id)}</td><td class="tit">${md(l.texto)}${l.casa ? `<small>${esc(l.casa)}</small>` : ""}</td><td><span class="est"><i data-e="${l.estado}"></i>${nomes[l.estado] || l.estado}</span></td>`
    + `<td class="id">${itens(l)}</td><td>${esc(l.legado) || "—"}</td><td>${esc(l.destino) || "—"}</td><td>${md(l.prova) || "—"}</td></tr>`;
  const colunas = ehAtualizacao ? ["Cenário", "O que diz", "Situação", "Item", "Antes", "Depois", "Prova"] : ["Regra", "O que diz", "Situação", "Item", "No legado", "No sistema novo", "Prova"];
  return `<div class="barra-i"><input class="busca" type="search" data-filtra=".regras-m tbody tr" placeholder="Buscar por ${UM}, item, lugar ou situação" aria-label="Buscar ${UNS}"><span class="conta" data-conta></span></div>`
    + bloco(ehAtualizacao ? "Todos os cenários" : "Todas as regras", linhas.length, ehAtualizacao ? "do cenário à prova" : "da regra ao lugar novo e à prova",
      `<table class="regras-m"><thead><tr>${colunas.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.map(linha).join("")}</tbody></table>`);
}

function cabecalho() {
  const { prontas, aMigrar } = totais(), { pontos } = migracao, provadas = ehAtualizacao ? ["cenário provado", "cenários provados"] : ["regra provada", "regras provadas"];
  const arquivos = ehAtualizacao ? "<code>atualizacao.md</code>, <code>cenarios.md</code> e <code>provas/</code>"
    : "<code>extracao.json</code>, <code>molde-migracao.md</code>, <code>confronto.md</code>, <code>cobertura.md</code>, <code>provas/</code> e <code>mapa-migracao.md</code>";
  return cab(`<b>${prontas} de ${pl(aMigrar, ...provadas)}</b>${pontos.length ? ` · ${pl(pontos.length, "ponto a acertar", "pontos a acertar")}` : " · arquivos em sincronia"}`,
    `<code>${esc(migracao.plan)}/</code>: ${arquivos}, com o <code>backlog.md</code>`,
    ehAtualizacao ? "<code>sa-planejamento.atualizacao</code> · <code>sa-verificar.verificar</code>" : "<code>sa-planejamento.projeto</code> · <code>sa-verificar.verificar</code> · <code>sa-desenvolver.encerrar</code>",
    `A situação de cada ${UM} é calculada agora, com o backlog e as provas de hoje.`);
}

export function telaMigracao() {
  const daConferencia = DOC.conferencia ? conferencia(DOC.conferencia) : "";
  return cabecalho() + comoOsArquivosSeLigam() + pontosAAcertar() + g([daConferencia ? 5 : 12, ondeEstao() + oQueOSistemaNovoFaz()], [7, daConferencia])
    + planoDaAtualizacao() + gradeDoMolde() + perguntas() + decididas() + todas();
}
