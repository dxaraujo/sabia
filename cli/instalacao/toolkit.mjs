// O toolkit.json conferido contra a fonte do Sabiá: o que ele pede, os tipos, os desvios e as skills.
import fs from "node:fs";
import path from "node:path";
import { versaoMenor } from "../projeto/framework.mjs";
import { carregar, json, papeisDoFluxo, resolverId } from "./fonte.mjs";

/** O arquivo `f` está dentro da pasta `raiz` (caminhos relativos ou absolutos)? */
// como o dentro() do gerador: relativo, com /, sem ~, \\, unidade nem ..
const relativo = (c) => typeof c === "string" && !/^[/~]|\\|^[A-Za-z]:/.test(c) && !c.split("/").includes("..");

const sob = (raiz, f) => path.resolve(f).startsWith(path.resolve(raiz) + path.sep);

/** Os comandos do campo `atualizacao` do toolkit.json, e o que há de errado nele. */
export const COMANDOS_DA_ATUALIZACAO = ["ensaiar", "aplicar", "converter", "seguranca"];

export function errosDaAtualizacao(man) {
  const a = man.atualizacao;
  if (a == null) return [];
  if (typeof a !== "object" || Array.isArray(a)) return ["atualizacao: use {skill, ensaiar, aplicar, converter, seguranca} (só a skill é obrigatória)"];
  const sk = (man.skills || []).find((s) => s.caminho === a.skill), fora = Object.keys(a).filter((k) => k !== "skill" && !(COMANDOS_DA_ATUALIZACAO.includes(k) && typeof a[k] === "string" && a[k].trim()));
  return [...(!sk ? [`atualizacao: a skill ${a.skill ?? "?"} não está em skills`] : ["especificador", "desenvolvedor"].filter((p) => !(sk.papeis || []).includes(p)).map((p) => `atualizacao: a skill ${a.skill} não traz o papel ${p} em papeis`)), ...fora.map((k) => `atualizacao: ${k} não vale (os comandos são ${COMANDOS_DA_ATUALIZACAO.join(", ")}, em texto)`)];
}

/**
 * Erros do toolkit na pasta `tk` contra o Sabiá `fw`: requer, tipos (o tipo vai para uma skill do toolkit, com o fluxo e
 * o template do tipo, arquivos da pasta lidos pelo caminho) e critérios de revisão. O Sabiá não compila conteúdo de toolkit.
 */
export function validarToolkitFonte(fw, tk) {
  const m = carregar(fw), man = json(path.join(tk, "toolkit.json")), erros = [];
  const versaoSabia = fs.existsSync(path.join(fw, "plugin.json")) ? json(path.join(fw, "plugin.json")).version : null;
  if (man.requer?.sabia && versaoSabia && versaoMenor(versaoSabia, man.requer.sabia))
    erros.push(`requer o Sabiá ${man.requer.sabia}; o instalado é o ${versaoSabia}`);
  for (const [sg, q] of Object.entries(man.tipos || {})) {
    const t = m.tipos[sg];
    if (!t) erros.push(`tipo ${sg}: fora do catálogo do Sabiá (o toolkit não cria tipo)`);
    else if (!t.desviavel?.length) erros.push(`tipo ${sg}: não é desviável no catálogo`);
    else if (t.pendente) erros.push(`tipo ${sg}: pendente no Sabiá instalado (ainda sem o passo que o cria)`);
    if (!q || typeof q !== "object") { erros.push(`tipo ${sg}: use {"skill", "fluxo", "template"} (a skill do toolkit; o fluxo e o template do tipo, opcionais)`); continue; }
    const sk = (man.skills || []).find((s) => s.caminho === q.skill);
    if (!sk) erros.push(`tipo ${sg}: a skill ${q.skill} não está em skills`);
    // o gerador liga a skill ao dono de cada passo de desvio: sem o papel em "papeis", o toolkit não declara esse uso
    else if (t?.desviavel) for (const c of t.desviavel) {
      const aceitos = papeisDoFluxo(resolverId(m, c)?.fl);
      if (aceitos && !aceitos.some((p) => (sk.papeis || []).includes(p))) erros.push(`tipo ${sg}: a skill ${q.skill} não traz o papel ${aceitos.join(" ou ")} em papeis (dono do passo de desvio ${c})`);
    }
    for (const k of ["fluxo", "template"].filter((k) => k in q))
      if (!relativo(q[k]) || !sob(tk, path.join(tk, q[k])) || !fs.statSync(path.join(tk, q[k]), { throwIfNoEntry: false })?.isFile()) erros.push(`tipo ${sg}: falta o ${k} ${q[k]} na pasta do toolkit`);
  }
  erros.push(...errosDaAtualizacao(man));
  const doSabia = new Set([...(m.padroes["sa-revisar"]?.find((p) => p.nome === "criterios-revisao.md")?.corpo || "").matchAll(/^\| ([A-Z]\d+) \|/gm)].map((r) => r[1]));
  const ids = (man.criterios_revisao || []).map((r) => r.id);
  for (const r of man.criterios_revisao || []) {
    if (!/^[A-Z]+\d+$/.test(r.id ?? "")) erros.push(`critério de revisão ${r.id ?? "?"}: id como EX1 (maiúsculas e número)`);
    else if (doSabia.has(r.id) || ids.filter((x) => x === r.id).length > 1) erros.push(`critério de revisão ${r.id}: repetida ou já do Sabiá (o toolkit só acrescenta itens)`);
    if (!String(r.verificacao ?? "").trim()) erros.push(`critério de revisão ${r.id ?? "?"}: sem verificacao`);
    if (!["BLOQUEANTE", "IMPORTANTE", "SUGESTÃO"].includes(r.severidade)) erros.push(`critério de revisão ${r.id ?? "?"}: severidade "${r.severidade ?? ""}" (use BLOQUEANTE, IMPORTANTE ou SUGESTÃO)`);
  }
  return erros;
}
