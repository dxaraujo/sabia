// Os documentos do item: a ficha, o registro da sustentação e, no épico, a ficha, o pitch e o PRD.
import fs from "node:fs";
import path from "node:path";
import { lerPartes } from "../../migracao/reversa.mjs";
import { comCenarios } from "../../projeto/cenarios.mjs";
import { nomeDoId, pastaDoId, planDe } from "../../projeto/equipes.mjs";
import { comentariosDe, ehDocumento, fichaDaPasta, lerDoc, nomeDecisao, pastaComFicha, TELA } from "../../projeto/ficha.mjs";
import { lerTexto } from "../../projeto/texto.mjs";
import { lerDocumento } from "./markdown.mjs";

/** A pergunta que a ficha só cita (PER-01), com o texto dela no cobertura.md, para a tela. */
function comPerguntas(raiz, PLAN, doc) {
  const f = path.join(raiz, PLAN, "cobertura.md");
  if (!doc.em_aberto?.some((x) => /^PER-\d+$/.test(x.pergunta)) || !fs.existsSync(f)) return doc;
  const de = new Map(lerPartes(lerTexto(f)).perguntas.map((p) => [p.id, p.pergunta]));
  return { ...doc, em_aberto: doc.em_aberto.map((x) => (de.has(x.pergunta) ? { ...x, pergunta: `${x.pergunta} · ${de.get(x.pergunta)}` } : x)) };
}

/** As fichas e o registro, em JSON: o que a página mostra e os campos que ela usa em separado. */
function lerDoItem(tipo, doc) {
  return { ...TELA[tipo](doc), comentarios: comentariosDe(doc), decisoes: (doc.decisoes ?? []).map((x) => ({ ...x, nome: nomeDecisao(x.numero) })),
    ...(tipo === "ficha" ? { regras: doc.regras ?? [], cenarios: doc.cenarios ?? [], em_aberto: doc.em_aberto ?? [], artefatos_afetados: doc.artefatos_afetados ?? [] } : tipo === "registro" ? { atividade: doc.atividade ?? [] } : {}) };
}

/** Os documentos do épico, da pasta dele: o pitch, o PRD e a ficha. A aprovação dos dois é a que está na ficha. */
function documentosDoEpico(raiz, pasta) {
  const tem = (f) => fs.existsSync(path.join(raiz, f)), ficha = fichaDaPasta(pasta), d = tem(ficha) ? lerDoc(path.join(raiz, ficha)) : {}, i = d.investimento;
  const texto = (tipo, nome, por, em) => { const arquivo = `${pasta}/${tipo}.md`; return tem(arquivo) ? [{ tipo, nome, arquivo, aprovado: por ? { usuario: por, data: em } : null, ...lerDocumento(lerTexto(path.join(raiz, arquivo))) }] : []; };
  return [...texto("pitch", "Pitch", i?.por, i?.em), ...texto("prd", "PRD", d.prd?.aprovado_por, d.prd?.aprovado_em), ...(tem(ficha) ? [{ tipo: "epico", nome: "Ficha", arquivo: ficha, ilegivel: !Object.keys(d).length, ...lerDoItem("epico", d) }] : [])];
}

/** Os documentos do item, lidos da pasta do projeto: a ficha (fatia e bug), o pitch, o PRD e a ficha (épico) ou o registro
 *  (sustentação). → [{ tipo, nome, arquivo, titulo, campos, aprovado, secoes, comentarios, decisoes, … }]. */
export function documentosDe(raiz, card, PLAN = planDe(raiz, { id: card.id })) {
  const acha = (dir) => { const d = path.join(raiz, PLAN, dir); const ns = fs.existsSync(d) ? fs.readdirSync(d) : [], f = dir === "fatias" ? pastaComFicha(ns, card.id, (x) => fs.existsSync(path.join(d, x)))
    : ns.filter((x) => (dir === "sustentacao" ? nomeDoId(x, card.id) && ehDocumento(x) : pastaDoId(x, card.id))).sort()[0]; return f ? `${PLAN}/${dir}/${f}` : null; };
  if (card.tipo === "épico") { const d = acha("epicos"); return d ? documentosDoEpico(raiz, d) : []; }
  const [tipo, nome, dir] = card.tipo === "sustentação" ? ["registro", "Registro", "sustentacao"] : ["ficha", "Ficha", "fatias"], achado = acha(dir), arquivo = achado && dir === "fatias" ? fichaDaPasta(achado) : achado;
  if (!arquivo || !fs.existsSync(path.join(raiz, arquivo))) return [];
  const doc = lerDoc(path.join(raiz, arquivo));
  return [{ tipo, nome, arquivo, ...lerDoItem(tipo, tipo === "ficha" ? comCenarios(raiz, arquivo, comPerguntas(raiz, PLAN, doc)) : doc) }];
}
