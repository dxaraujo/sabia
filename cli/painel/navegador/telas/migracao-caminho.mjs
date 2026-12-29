// "Como os arquivos se ligam", na tela Migração: um passo por arquivo, com o que há nele e se combina com os outros.
import { DOC, elo, pl } from "./dados.mjs";
import { UM, UNS, ehAtualizacao, migracao, totais } from "./migracao-contas.mjs";
import { ponto } from "./pecas.mjs";
import { esc } from "../texto.mjs";

const passo = ({ nome, valor, nota, arquivo, estado }) => `<li><b>${nome}</b><span class="q">${valor}${nota ? ` <small>${nota}</small>` : ""}</span>${arquivo ? `<code>${esc(arquivo)}</code>` : ""}<p class="estado">${estado}</p></li>`;

/** O estado de um passo: o que falta para ele existir ou se há ponto a acertar com os outros arquivos. */
function sincronia(no, falta) {
  if (falta) return ponto("neutro") + falta;
  const pontos = migracao.pontos.filter((p) => p.entre.includes(no)).length;
  return pontos ? ponto("atencao") + pl(pontos, "ponto a acertar", "pontos a acertar") : `${ponto("ok")}em sincronia`;
}

function planoDaAtualizacao() {
  const { atualizacao: plano } = migracao;
  return { nome: "Plano", valor: plano ? plano.saltos.length : 0, nota: plano && plano.saltos.length === 1 ? "salto" : "saltos", arquivo: "atualizacao.md", estado: plano ? `${ponto("ok")}gravado` : `${ponto("neutro")}ainda não existe` };
}
function extracao() {
  const { extracao: x, semExtracao, arquivos } = migracao;
  return { nome: "Extração do Reversa", valor: x ? x.regras : "—", nota: "regras", arquivo: "extracao.json", estado: semExtracao ? `${ponto("atencao")}não está nesta máquina` : sincronia("foto", arquivos.foto ? "" : "sem a foto") };
}
function molde() {
  const { molde: x, arquivos } = migracao;
  return { nome: "Molde", valor: x ? x.grupos.length : "—", nota: x ? "grupos" : "", arquivo: "molde-migracao.md", estado: sincronia("molde", arquivos.molde ? "" : "sem molde") };
}
function confronto() {
  const { confronto: x, arquivos } = migracao;
  return { nome: "Confronto", valor: x ? x.situacoes["já existe"] || 0 : "—", nota: x ? "já existem" : "", arquivo: (x && x.arquivo) || "confronto.md", estado: sincronia("confronto", arquivos.confronto || x ? "" : "sem sistema novo a comparar") };
}
function cobertura() {
  const total = migracao.linhas.length;
  return { nome: "Cobertura", valor: total - totais().semDestino, nota: `de ${total} com destino`, arquivo: "cobertura.md", estado: sincronia("cobertura") };
}
const cenarios = () => ({ nome: "Cenários", valor: migracao.linhas.length, nota: "escritos", arquivo: "cenarios.md", estado: sincronia("mapa", migracao.arquivos.mapa ? "" : "nascem ao retratar o antes") });

function itens() {
  const ids = new Set(migracao.linhas.flatMap((l) => l.itens));
  return { nome: "Itens", valor: ids.size, nota: "no backlog", arquivo: DOC.escopo === "fechado" ? "backlog.md · cronograma.md" : "backlog.md", estado: sincronia("cronograma") };
}
function provas() {
  const { prontas, aMigrar } = totais();
  return { nome: "Provas", valor: prontas, nota: `de ${aMigrar}`, arquivo: "provas/", estado: sincronia("provas", migracao.arquivos.provas ? "" : "nenhuma ainda") };
}
function virada() {
  const { prontas, aMigrar, semDestino } = totais(), faltam = aMigrar - prontas, podeFechar = aMigrar && !faltam && !semDestino;
  const falta = faltam > 0 ? (faltam === 1 ? `falta 1 ${UM}` : `faltam ${faltam} ${UNS}`) : `sem ${UNS} ainda`;
  return { nome: "Virada", valor: migracao.virada ? elo(migracao.virada.id) : "—", arquivo: ehAtualizacao ? "" : "mapa-migracao.md", estado: podeFechar ? `${ponto("ok")}pode fechar` : ponto("neutro") + falta };
}

export function comoOsArquivosSeLigam() {
  const passos = ehAtualizacao ? [planoDaAtualizacao(), cenarios(), itens(), provas(), virada()] : [extracao(), molde(), confronto(), cobertura(), itens(), provas(), virada()];
  return `<section class="painel"><header><h2>Como os arquivos se ligam</h2><span>cada passo alimenta o seguinte${ehAtualizacao ? "" : "; o mapa é calculado de todos"}</span></header><ol class="caminho">${passos.map(passo).join("")}</ol></section>`;
}
