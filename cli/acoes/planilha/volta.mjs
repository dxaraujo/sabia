// A planilha que voltou: o que a pessoa mudou, o que mudou nos dois lados e os textos que o projeto passa a ter.
import { ehData } from "../../projeto/datas.mjs";
import { mesmoId } from "../../projeto/equipes.mjs";
import { editarTabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { preparar } from "../catalogo.mjs";
import { NADA_MUDOU } from "../preparo.mjs";
import { chave, NOMES } from "./estado.mjs";
import { deSerial } from "./xlsx.mjs";

// a situação já vem com o nome da coluna do quadro, na forma feminina
const TERMINAL = new Set(["concluida", "cancelada"]);

/** A data que a pessoa digitou: a célula de data (número), DD/MM/AAAA ou AAAA-MM-DD. null = não é data. */
function dataDe(x) {
  if (typeof x === "number") return deSerial(x);
  const t = valorDaCelula(x), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t), d = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : t;
  if (!d) return "";
  return ehData(d) && !Number.isNaN(Date.parse(d)) ? d : null;
}

/** Compara a planilha com o projeto e com a aba Base (o que foi). Mudança: a pessoa mexeu e o projeto não. Conflito: os dois
 *  mudaram, para valores diferentes; só vira mudança com `conflito: "planilha"`. → { mudancas, conflitos, erros, avisos }. */
export function compararPlanilha(abas, estado, { conflito }) {
  const saida = { mudancas: [], conflitos: [], erros: [], avisos: [] }, base = new Map((abas.get("Base") ?? []).map((l) => [String(l.Chave), String(l.Valor ?? "")])), sigla = estado.sigla ?? "";
  if (!base.size) saida.avisos.push("a planilha voltou sem a aba Base: não dá para saber o que mudou no projeto depois da exportação");
  else if (base.get("equipe") !== sigla) throw new Error(`a planilha é da equipe ${base.get("equipe") || "?"}, e não da ${sigla || "?"}`);

  const comparar = (tipo, id, campo, novo, extra = {}) => {
    const k = `${tipo}|${chave(id)}|${campo}`, noProjeto = estado.valores.get(k);
    if (noProjeto == null) { if (!saida.erros.some((e) => e.includes(id))) saida.erros.push(`${id}: não está mais no projeto`); return; }
    const antes = base.get(k) ?? noProjeto;
    if (novo === antes || novo === noProjeto) return;
    const x = { tipo, id, onde: tipo === "item" ? id : `"${valorDaCelula(id).slice(0, 70)}"`, campo, antes, projeto: noProjeto, planilha: novo, ...extra };
    if (noProjeto !== antes) saida.conflitos.push(x);
    if (noProjeto === antes || conflito === "planilha") saida.mudancas.push(x);
  };
  for (const l of abas.get("Itens") ?? []) compararItem(l, estado, comparar, saida);
  for (const l of abas.get("Perguntas") ?? []) compararPergunta(l, comparar, saida);
  for (const l of abas.get("Não vai") ?? []) compararNaoVai(l, comparar, saida);
  return saida;
}

function compararItem(l, { backlog }, comparar, { erros }) {
  const id = String(l.Item), item = backlog.find((b) => mesmoId(b.id, id)), prioridade = chave(l.Prioridade).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (prioridade && prioridade !== "critica") erros.push(`${l.Item}: a prioridade é crítica ou vazia, e não "${l.Prioridade}"`);
  else if ("Prioridade" in l) comparar("item", id, "Prioridade", prioridade ? "crítica" : "", { status: item?.status });
  if ("Release" in l) comparar("item", id, "Release", valorDaCelula(l.Release), { status: item?.status, epico: item?.tipo === "épico" });
}

function compararPergunta(l, comparar, { erros }) {
  const p = String(l.Pergunta ?? ""), ate = dataDe(l["Até"]);
  if (!valorDaCelula(p)) return;
  comparar("pergunta", p, "Resposta", valorDaCelula(l.Resposta));
  comparar("pergunta", p, "Dono", valorDaCelula(l.Dono));
  if (ate == null) erros.push(`"${p.slice(0, 70)}": "${l["Até"]}" não é uma data`);
  else comparar("pergunta", p, "Até", ate);
}

function compararNaoVai(l, comparar, { avisos }) {
  const id = String(l["Não vai"] ?? "");
  if (/^n/.test(chave(l.Confirma))) avisos.push(`"não vai" recusado: ${id}. As regras voltam a precisar de destino; decida antes de mexer no cobertura.md`);
  else if (valorDaCelula(id)) comparar("nao", id, "Aprovado por", valorDaCelula(l["Aprovado por"]));
}

/** Os textos novos do planejamento, com as mudanças: o backlog pelas ações do quadro, com as mesmas regras, e o cobertura.md
 *  na linha. O que a regra recusa vira erro. → { textos: { caminho: texto }, valem: [mudança], erros, avisos }. */
export function aplicarMudancas(mudancas, estado, { usuario, agora, equipe, exec }) {
  const quem = usuario ?? { usuario: "?", produto: true }, hoje = agora.toISOString().slice(0, 10), backlog = `${estado.plan}/backlog.md`, cobertura = `${estado.plan}/cobertura.md`;
  const textos = {}, valem = [], erros = [], avisos = [];
  const mudarRelease = (m) => {
    const r = preparar(estado.raiz, { tipo: "release", id: m.id, release: m.planilha }, { usuario: quem, agora, textos, equipe, exec });
    Object.assign(textos, r.arquivos); avisos.push(...r.avisos);
  };
  const mudarPrioridade = (m) => {
    if (TERMINAL.has(m.status)) throw new Error(`está ${NOMES[m.status]}`);
    textos[backlog] = editarTabela(textos[backlog] ?? estado.ler("backlog.md"), "id", (ls) => { ls.find((l) => mesmoId(l.id, m.id)).prioridade = m.planilha; });
  };
  const mudarCobertura = (m) => {
    const coluna = m.tipo === "nao" ? "Não vai" : "Pergunta";
    textos[cobertura] = editarTabela(textos[cobertura] ?? estado.cobertura, coluna, (ls, cab) => {
      if (!cab.includes(m.campo)) throw new Error(`o cobertura.md não tem a coluna ${m.campo}`);
      for (const l of ls) if (chave(l[coluna]) === chave(m.id)) { l[m.campo] = m.planilha.replace(/\|/g, "/"); if (m.tipo === "nao" && cab.includes("Em")) l.Em = hoje; }
    });
  };
  // o épico primeiro: a release dele vale para as fatias
  for (const m of [...mudancas].sort((a, b) => Boolean(b.epico) - Boolean(a.epico))) try {
    if (m.tipo !== "item") mudarCobertura(m); else if (m.campo === "Release") mudarRelease(m); else mudarPrioridade(m);
    valem.push(m);
  } catch (e) { if (e.message !== NADA_MUDOU) erros.push(`${m.onde}: ${e.message}`); }
  return { textos, valem, erros, avisos };
}
