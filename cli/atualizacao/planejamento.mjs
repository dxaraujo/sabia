// O planejamento de cada equipe: as colunas do backlog, quem pediu, e os cenários da atualização de versão no arquivo deles.
import fs from "node:fs";
import path from "node:path";
import { COLUNAS_DO_BACKLOG } from "../conferencia/conferencia.mjs";
import { CENARIOS, ehDeCenarios, MAPA } from "../migracao/mapa.mjs";
import { celulas, editarTabela, semValor } from "../projeto/tabela.mjs";
import { rastroDe } from "../projeto/backlog.mjs";
import { lerTexto } from "../projeto/texto.mjs";

/** O backlog com todas as colunas: a que falta entra vazia, depois da que vem antes dela no formato. → { texto, faltavam } */
export function completarColunas(texto) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === "id"), cab = i < 0 ? [] : celulas(ls[i]), faltavam = COLUNAS_DO_BACKLOG.filter((c) => !cab.includes(c));
  if (i < 0 || !faltavam.length) return { texto, faltavam: [] };
  const nova = [...cab];
  for (const c of faltavam) nova.splice(nova.indexOf(COLUNAS_DO_BACKLOG[COLUNAS_DO_BACKLOG.indexOf(c) - 1]) + 1, 0, c);
  let j = i + 2; while (j < ls.length && ls[j].trim().startsWith("|")) j++;
  const linhas = ls.slice(i + 2, j).map((l) => { const v = celulas(l); return `| ${nova.map((c) => (cab.includes(c) ? v[cab.indexOf(c)] ?? "" : "")).join(" | ")} |`; });
  return { texto: [...ls.slice(0, i), `| ${nova.join(" | ")} |`, `|${nova.map(() => "---").join("|")}|`, ...linhas, ...ls.slice(j)].join("\n"), faltavam };
}

/** O único acerto que não pede decisão: o relator vazio de quem tem `cadastro por <usuario>` na obs é quem cadastrou, a
 *  mesma regra do painel. → { texto, acertos: [{ id, relator }] }. */
export function acertarRelator(backlog) {
  const acertos = [];
  const texto = editarTabela(backlog, "id", (ls, cab) => {
    if (!cab.includes("relator")) return;
    for (const l of ls) {
      const quem = semValor(l.relator) && rastroDe(l.obs).cadastro?.quem;
      if (quem) { l.relator = quem; acertos.push({ id: l.id, relator: quem }); }
    }
  });
  return { texto, acertos };
}

/** O mapa-migracao.md preenchido à mão, da atualização de versão, com o nome de hoje. → acertou */
export function renomearCenarios(raiz, plan) {
  const arq = (f) => path.join(raiz, plan, f), le = (f) => { try { return lerTexto(arq(f)); } catch { return ""; } };
  if (le("cobertura.md") || !ehDeCenarios(le(MAPA)) || fs.existsSync(arq(CENARIOS))) return false;
  fs.renameSync(arq(MAPA), arq(CENARIOS));
  return true;
}

/** O cobertura.md com o lugar do id nas perguntas e nas descobertas. → o texto, ou nulo se já tem */
export function colunasDeId(texto) {
  const ls = texto.split("\n"), da = (nome) => { const i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === nome); let f = i; while (i >= 0 && ls[f]?.trim().startsWith("|")) f++; return { i, f, cab: i < 0 ? [] : celulas(ls[i]) }; };
  const per = da("Pergunta"), des = da("Descoberta"), mudaPer = per.i >= 0 && !per.cab.includes("Id"), mudaDes = des.i >= 0 && !des.cab.includes("O que diz");
  const cada = ({ i, f }, fn) => { for (let k = i; k < f; k++) { const v = fn(celulas(ls[k]), k - i); ls[k] = k === i + 1 ? `|${v.join("|")}|` : `| ${v.join(" | ")} |`; } };
  if (mudaPer) cada(per, (v, k) => [...v, ["Id", "---"][k] ?? ""]);
  if (mudaDes) cada(des, (v, k) => (k === 0 ? ["Descoberta", "O que diz", ...v.slice(1)] : [k === 1 ? "---" : "", ...v]));
  return mudaPer || mudaDes ? ls.join("\n") : null;
}
