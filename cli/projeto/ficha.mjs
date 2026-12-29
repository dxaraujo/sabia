// A ficha da fatia e a do épico, o status e o registro da sustentação em JSON, cada um com o seu schema (schemas/). Aqui
// ficam a conferência pelo schema, a leitura em objeto e o que as telas mostram deles. O pitch e o PRD são em Markdown.
import fs from "node:fs";
import path from "node:path";
import { nomeCt } from "./cenarios.mjs";
import { partesDoId, pastaDoId } from "./equipes.mjs";
import { frameworkEmbutido } from "./framework.mjs";
import { lerTexto, plural } from "./texto.mjs";
import { semValor } from "./tabela.mjs";
import { dataReal } from "./datas.mjs";

const URL_SCHEMAS = "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas";
/** O texto em uma linha só. */
export const uma = (x) => String(x ?? "").replace(/\s*\n\s*/g, " ").trim();
const n2 = (n) => String(n).padStart(2, "0");

// ---------- o schema ----------

const schemas = {};
export const schemaDe = (tipo) => (schemas[tipo] ??= JSON.parse(lerTexto(path.join(frameworkEmbutido(), "schemas", `${tipo}.schema.json`))));

const TIPOS = { object: ["um objeto", (v) => v !== null && typeof v === "object" && !Array.isArray(v)], array: ["uma lista", Array.isArray], string: ["um texto", (v) => typeof v === "string"],
  integer: ["um número inteiro", Number.isInteger], number: ["um número", (v) => typeof v === "number"], boolean: ["true ou false", (v) => typeof v === "boolean"] };
/** O que o valor tem fora do schema, só com as palavras que os nossos usam. → ["regras[1].texto: falta"] */
function foraDo(s, v, onde = "") {
  const diz = (m, k) => `${[onde, k].filter((x) => x !== undefined && x !== "").join(".") || "o arquivo"}: ${m}`;
  if (s === false) return [diz("não cabe aqui")];
  if (s.type && !TIPOS[s.type][1](v)) return [diz(`precisa ser ${TIPOS[s.type][0]}`)];
  const out = [];
  if ("const" in s && v !== s.const) out.push(diz(`precisa ser ${s.const}`));
  if (s.enum && !s.enum.includes(v)) out.push(diz(`"${v}" não existe: use ${s.enum.join(", ")}`));
  if (typeof v === "string") {
    if (v.trim().length < (s.minLength ?? 0)) out.push(diz("está vazio: sem conteúdo, tire o campo"));
    else if (s.pattern && !new RegExp(s.pattern, "u").test(v)) out.push(diz(`"${v}" está fora do formato`));
    else if (s.pattern?.startsWith("^\\d{4}-\\d{2}-\\d{2}") && !dataReal(v.slice(0, 10))) out.push(diz(`"${v}" não existe no calendário`));
    if (v.length > (s.maxLength ?? Infinity)) out.push(diz(`passa de ${s.maxLength} caracteres`));
  }
  if (typeof v === "number" && (v < (s.minimum ?? -Infinity) || v <= (s.exclusiveMinimum ?? -Infinity))) out.push(diz(`${v} é pouco`));
  if (Array.isArray(v)) {
    if (v.length < (s.minItems ?? 0)) out.push(diz("está vazia: sem conteúdo, tire o campo"));
    if (s.items) v.forEach((x, k) => out.push(...foraDo(s.items, x, `${onde}[${k + 1}]`)));
  } else if (v !== null && typeof v === "object") {
    for (const k of s.required ?? []) if (!(k in v)) out.push(diz("falta", k));
    for (const [k, outros] of Object.entries(s.dependentRequired ?? {})) if (k in v) for (const o of outros) if (!(o in v)) out.push(diz("falta", o));
    for (const [k, x] of Object.entries(v)) {
      if (s.properties && k in s.properties) out.push(...foraDo(s.properties[k], x, onde ? `${onde}.${k}` : k));
      else if (s.additionalProperties === false) out.push(diz("o campo não existe", k));
    }
  }
  if (s.if) { const ramo = foraDo(s.if, v, onde).length ? s.else : s.then; if (ramo) out.push(...foraDo(ramo, v, onde)); }
  for (const x of s.allOf ?? []) out.push(...foraDo(x, v, onde));
  if (s.oneOf) { const ramos = s.oneOf.map((x) => foraDo(x, v, onde)); if (ramos.filter((r) => !r.length).length !== 1) out.push(...(ramos.sort((a, b) => a.length - b.length)[0] ?? [])); }
  return [...new Set(out)];
}
/** Os erros do documento contra o schema dele. */
export const errosDe = (tipo, doc) => foraDo(schemaDe(tipo), doc);

// ---------- a leitura e a gravação ----------

/** O tipo do documento pelo caminho: status (`status.json`), registro (a pasta sustentacao/), epico (a pasta epicos/) ou ficha. */
const tipoDoCaminho = (f) => { const p = String(f).split(path.sep).join("/"); return /(^|\/)status\.json$/.test(p) ? "status" : /(^|\/)sustentacao\//.test(p) ? "registro" : /(^|\/)epicos\//.test(p) ? "epico" : "ficha"; };
/** A ficha do épico, da fatia ou do bug, na pasta dele e com o mesmo nome. */
export const fichaDaPasta = (pasta) => `${pasta}/${pasta.split("/").at(-1)}.json`;
/** A pasta da fatia do id, entre os nomes de `fatias/`: a primeira que tem a ficha dentro (`tem(<nome>/<nome>.json)`), e não um
 *  arquivo solto nem a pasta de outro slug sem ficha. → o nome, ou nulo */
export const pastaComFicha = (nomes, id, tem) => [...nomes].sort().find((n) => pastaDoId(n, id) && tem(fichaDaPasta(n))) ?? null;
/** O nome é de um documento em JSON. */
export const ehDocumento = (nome) => nome.endsWith(".json");
/** O valor só com o que tem o tipo do schema: quem lê não precisa conferir de novo, e quem aponta o erro é a conferência. */
function comTipo(s, v) {
  if (s?.type && !TIPOS[s.type][1](v)) return undefined;
  if (Array.isArray(v)) return v.map((x) => comTipo(s.items, x)).filter((x) => x !== undefined);
  if (v === null || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, comTipo(s?.properties?.[k], x)]).filter(([, x]) => x !== undefined));
}
/** O documento em objeto; o JSON que não se lê vira um objeto vazio. */
export function docDe(caminho, texto) {
  try { return comTipo(schemaDe(tipoDoCaminho(caminho)), JSON.parse(String(texto).replace(/^\uFEFF/, ""))) ?? {}; } catch { return {}; }
}
/** O mesmo, de um arquivo do disco. */
export const lerDoc = (f) => docDe(f, lerTexto(f));
/** O status de uma pasta da fatia; sem ele, nulo. */
export const arquivoDoStatus = (pasta) => { const f = path.join(pasta, "status.json"); return fs.existsSync(f) ? f : null; };
/** Na lista de nomes de uma árvore do git, o status da pasta que serve. */
export const statusNaLista = (nomes, serve) => nomes.find((l) => /\/fatias\/[^/]+\/status\.json$/.test(l) && serve(l.split("/").at(-2))) ?? null;

/** O documento como vai para o disco: o `$schema`, os campos na ordem do schema, sem os vazios e com os ids em minúsculas. */
export function serializar(tipo, original) {
  const doc = { ...original, id: original.id?.toLowerCase(), pai: original.pai?.toLowerCase() };
  const { properties } = schemaDe(tipo), vazio = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
  const ordenado = Object.fromEntries([...Object.keys(properties), ...Object.keys(doc).filter((k) => !(k in properties))].filter((k) => k !== "$schema" && !vazio(doc[k])).map((k) => [k, doc[k]]));
  return `${JSON.stringify({ $schema: `${URL_SCHEMAS}/${tipo}.schema.json`, ...ordenado }, null, 2)}\n`;
}
/** O documento em objeto, para mudar e gravar. */
export function abrir(caminho, texto) {
  try { return JSON.parse(texto); } catch (e) { throw new Error(`${caminho} não é JSON válido (${e.message})`); }
}

// ---------- o que se tira deles ----------

/** O nome da decisão (D-01) pelo número. */
export const nomeDecisao = (n) => `D-${n2(n)}`;
/** As perguntas do Em aberto que seguram alguma coisa. */
export const queBloqueiam = (doc) => (doc.em_aberto ?? []).filter((x) => !semValor(x.pergunta) && !semValor(x.bloqueia) && x.bloqueia !== "nada");
/** Os comentários do documento: [{ data, hora, usuario, texto }], do mais antigo ao mais novo. */
export const comentariosDe = (doc) => (doc.comentarios ?? []).map((c) => { const [data, hora] = String(c.quando).split(" "); return { data, hora, usuario: c.autor, texto: c.texto }; });

// ---------- o que as telas mostram ----------

const cel = (x) => (semValor(x) ? "—" : uma(x).replace(/(?<!\\)\|/g, "\\|"));
const grade = (cab, linhas) => [`| ${cab.join(" | ")} |`, `|${cab.map(() => "---").join("|")}|`, ...linhas.map((l) => `| ${l.map(cel).join(" | ")} |`)].join("\n");
const emAberto = (d) => d.em_aberto?.length && grade(["Pergunta", "Para quem", "Bloqueia"], d.em_aberto.map((x) => [x.pergunta, x.para_quem, x.bloqueia ?? "nada"]));
const decisoes = (d) => d.decisoes?.length && grade(["D-nn", "Decisão", "Por quê", "Quem", "Quando", "Fonte"], d.decisoes.map((x) => [nomeDecisao(x.numero), x.decisao, x.por_que, x.quem, x.quando, x.fonte]));
const licoes = (d) => d.licoes_aprendidas?.length && grade(["Lição", "Origem", "Regra proposta"], d.licoes_aprendidas.map((x) => [x.licao, x.origem, x.regra_proposta]));
const hhmm = (min) => `${Math.floor(min / 60)}h${n2(min % 60)}`;
/** A Execução em uma linha de texto: a do quadro e a da mensagem do squash, na trivial. */
export const textoDaExecucao = (x) => `${plural(x.tentativas, "tentativa", "tentativas")} · ${hhmm(x.minutos)} · ${plural(x.reprovacoes, "reprovação", "reprovações")} · teto: ${x.teto ?? "—"}${x.voltas_de_revisao === undefined ? "" : ` · ${plural(x.voltas_de_revisao, "volta", "voltas")} de revisão${x.minutos_em_revisao === undefined ? "" : ` · em revisão ${hhmm(x.minutos_em_revisao)}`}`}`;

const comSecoes = (d, campos, secoes) => ({ titulo: `${d.id} · ${d.titulo}`, campos: Object.fromEntries(campos.filter(([, x]) => !semValor(x))),
  secoes: secoes.filter(([, t]) => t?.trim()).map(([titulo, texto]) => ({ titulo, texto: texto.trim() })) });
/** As fichas e o registro como a página do item os mostra: { titulo, campos, aprovado, secoes: [{ titulo, texto }] }, o texto de
 *  cada seção em Markdown. Os comentários têm aba própria. */
export const TELA = {
  ficha(d) {
    const pedido = [d.pedido, d.passos?.length && `**Passos:**\n${d.passos.map((p, k) => `${k + 1}. ${uma(p)}`).join("\n")}\n`, d.atual && `**Atual:** ${d.atual}\n`, d.esperado && `**Esperado:** ${d.esperado}\n`, d.reproduzido && `**Reproduzido:** ${d.reproduzido}`, d.requisito_citado && `${d.pedido ? "\n" : ""}**Requisito citado:** ${d.requisito_citado}`].filter(Boolean).join("\n");
    return { aprovado: d.aprovado_por ? { usuario: d.aprovado_por, data: d.aprovado_em } : null, ...comSecoes(d, [["Tipo", d.tipo], ["Pai", d.pai], ["Especificação", d.especificacao]], [
      ["Pedido", pedido],
      ["Regras", d.regras?.map((r) => `- R${r.numero} · ${uma(r.texto)} · fonte: ${uma(r.fonte)}`).join("\n")],
      ["Cenários", d.semFeature ? `falta o \`${d.semFeature}\` na pasta da fatia` : !Array.isArray(d.cenarios) ? "" : d.cenarios.map((c) => `**${c.numero == null ? "sem CT" : nomeCt(c.numero)} · ${uma(c.titulo)}**${c.requisito ? ` · ${uma(c.requisito)}` : ""}${(c.passos ?? []).map((p) => `\n${p.palavra} ${uma(p.texto)}`).join("")}${c.exemplos ? `\n\n${grade(c.exemplos.cab.map((x) => x.replace(/\|/g, "\\|")), c.exemplos.linhas)}` : ""}`).join("\n\n")],
      ["Não muda", d.nao_muda],
      ["Artefatos afetados", d.artefatos_afetados?.map((a) => `- ${a.requisito} · ${a.acao} · versão de referência ${a.versao ?? "—"}`).join("\n")],
      ["Em aberto", emAberto(d)], ["Decisões", decisoes(d)]]) };
  },
  epico(d) {
    const i = d.investimento;
    return comSecoes(d, [["Limite de investimento", d.limite_de_investimento], ["Decisão", i && `${i.decisao}${i.motivo ? ` (${uma(i.motivo)})` : ""}`]], [
      ["Pedido", d.pedido],
      ["Requisitos", d.requisitos?.length && grade(["Requisito", "Ação", "O que muda", "Fonte"], d.requisitos.map((r) => [r.requisito, r.acao, r.o_que_muda, r.fonte]))],
      ["Em aberto", emAberto(d)], ["Decisões", decisoes(d)],
      ["Mudanças do PRD", d.mudancas?.length && grade(["Versão", "Data", "O que mudou", "Origem"], d.mudancas.map((m) => [`v${m.versao}`, m.data, m.o_que_mudou, m.origem]))]]);
  },
  registro(d) {
    return comSecoes(d, [["Categoria", partesDoId(d.id)?.serie.toUpperCase()], ["Origem", d.origem], ["Pedido por", d.pedido_por], ["Prazo", d.prazo], ["Responsável", d.responsavel]], [
      ["Pedido", d.pedido], ["Critério de pronto", d.criterio_de_pronto],
      ["Atividade", d.atividade?.map((a) => `- ${a.data} · ${a.feito}${a.proximo ? ` · próximo: ${uma(a.proximo)}` : ""}`).join("\n")],
      ["Resposta", d.resposta], ["Horas", d.horas?.length && grade(["Data", "Horas"], d.horas.map((h) => [h.data, String(h.horas).replace(".", ",")]))],
      ["Lições aprendidas", licoes(d)]]);
  },
};
/** O status em Markdown, para o leitor da aba Spec. */
export function statusEmTexto(d) {
  if (!d.id) return "";
  const mr = (x) => (x?.iid ? `!${x.iid}${x.url ? ` ${x.url}` : ""}` : "—");
  const campos = [["Trilha", d.trilha], ["Autonomia", d.autonomia], ["Fase", d.fase], ["MR", mr(d.mr)], d.publicacao && ["Publicação", d.publicacao], d.execucao && ["Execução", textoDaExecucao(d.execucao)]].filter(Boolean);
  const secoes = [
    ["Repositórios", d.repositorios?.length && grade(["Repositório", "Branch", "MR", "Estado"], d.repositorios.map((r) => [`${r.nome}${r.principal ? " (principal)" : ""}`, r.branch, mr(r), [r.estado, r.mesclado_em].filter(Boolean).join(" ")]))],
    ["Desvios", d.desvios?.length && grade(["Data", "Tipo", "O quê", "Decisão"], d.desvios.map((x) => [x.data, x.tipo, x.o_que, x.decisao]))],
    ["Em aberto", emAberto(d)], ["Lições aprendidas", licoes(d)], ["Retomar", d.retomar]].filter(([, t]) => t);
  return `# ${d.id} — ${d.titulo}\n\n${grade(["Campo", "Valor"], campos)}\n${secoes.map(([t, x]) => `\n## ${t}\n${x}\n`).join("")}`;
}

/** Os Artefatos afetados da ficha que tocam requisito. → [{ id, acao, versao }] (sem a versão de referência, nula). */
export const artefatosAfetados = (ficha) => (ficha?.artefatos_afetados ?? []).map((a) => ({ id: a.requisito, acao: a.acao, versao: a.versao ?? null }));
