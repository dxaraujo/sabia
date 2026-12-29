// A descrição de uma skill: o que os agentes leem para decidir se a usam, e o limite de tamanho dela.
import fs from "node:fs";
import path from "node:path";
import { FM } from "./fonte.mjs";

/** Limite do formato de skills (agentskills.io): acima disso o Kiro e o opencode pulam a skill. */
export const LIMITE_DESCRICAO = 1024;

/** A description do front-matter YAML de um SKILL.md, como o YAML a lê: escalar simples (de uma ou mais linhas), entre
 *  aspas duplas ou simples, ou em bloco (`>` dobra as linhas, `|` as mantém). null sem front-matter ou sem description. */
export function descricaoDaSkill(texto) {
  const fm = texto.replace(/\r\n/g, "\n").match(FM);
  if (!fm) return null;
  const linhas = fm[1].split("\n"), i = linhas.findIndex((l) => /^description:/.test(l));
  if (i < 0) return null;
  const valor = linhas[i].replace(/^description:\s*/, "");
  // as linhas seguintes que pertencem ao valor: as indentadas (e as vazias entre elas)
  const seguintes = [];
  for (const l of linhas.slice(i + 1)) { if (l.trim() && !/^\s/.test(l)) break; seguintes.push(l); }
  while (seguintes.length && !seguintes.at(-1).trim()) seguintes.pop();
  const bloco = valor.match(/^([>|])([+-]?)\d*\s*(?:#.*)?$/);
  if (bloco) {
    const ind = Math.min(...seguintes.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
    const ls = seguintes.map((l) => l.slice(ind));
    if (bloco[1] === "|") return ls.join("\n");
    // dobrado: linha seguida de linha vira espaço; a linha vazia vira quebra
    let dobrado = "", depoisDeVazia = true;
    for (const l of ls) {
      if (!l) { dobrado += "\n"; depoisDeVazia = true; } else { dobrado += (depoisDeVazia ? "" : " ") + l; depoisDeVazia = false; }
    }
    return dobrado;
  }
  const junto = [valor, ...seguintes.map((l) => l.trim())].join(" ").trim();
  if (junto.startsWith('"')) { try { return JSON.parse(junto.replace(/\\\n/g, "")); } catch { return junto.slice(1, -1); } }
  if (junto.startsWith("'")) return junto.slice(1, junto.lastIndexOf("'")).replace(/''/g, "'");
  return junto.replace(/\s+#.*$/, "");
}

/** Os erros da description de um SKILL.md: só o limite de caracteres (contados em code points, como o formato). */
export function errosDaDescricao(texto) {
  const d = descricaoDaSkill(texto);
  if (d === null) return [];
  const n = [...d].length;
  if (n <= LIMITE_DESCRICAO) return [];
  const linha = texto.replace(/\r\n/g, "\n").split("\n").findIndex((l) => /^description:/.test(l)) + 1;
  return [{ linha, caracteres: n, mensagem: `description com ${n} caracteres: o limite é ${LIMITE_DESCRICAO} (o Kiro e o opencode pulam a skill)` }];
}

/** Os SKILL.md de uma pasta de skills (`<pasta>/<skill>/SKILL.md`), com o erro de cada um. */
export function validarSkillsDaPasta(pasta) {
  if (!fs.existsSync(pasta)) return [];
  return fs.readdirSync(pasta, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink()).sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => path.join(pasta, d.name, "SKILL.md")).filter((f) => fs.existsSync(f))
    .flatMap((f) => errosDaDescricao(fs.readFileSync(f, "utf8")).map((x) => ({ arquivo: f, ...x })));
}
