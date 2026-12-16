// O Sabiá no projeto: a cópia do framework em .sabia/framework/ (fora do git), as skills compiladas em .agents/skills/
// e o registro da instalação em .sabia/instalacao.json (versão, alvos, o hash de cada skill e os MCPs criados).
// O framework vem com o CLI: rodando do repositório, a raiz dele; do npm, a pasta framework/ do pacote.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** O que do framework vai para .sabia/framework/: o CLI fica no pacote do npm. */
export const PARTES = ["plugin.json", "mcp.json", "README.md", "LICENSE", "fluxo", "skills", "template", "schemas"];
export const FW_NO_PROJETO = ".sabia/framework";
export const INSTALACAO = ".sabia/instalacao.json";

const CLI = path.dirname(fileURLToPath(import.meta.url));
const ehFramework = (p) => fs.existsSync(path.join(p, "plugin.json")) && fs.existsSync(path.join(p, "skills", "sa-setup", "SKILL.md"));
export const versaoDe = (fw) => JSON.parse(fs.readFileSync(path.join(fw, "plugin.json"), "utf8")).version;

/** O framework que vem com o CLI (null sem ele): a raiz do repositório antes da cópia empacotada, que pode estar velha. */
export function frameworkEmbutido() {
  return [path.join(CLI, ".."), path.join(CLI, "framework")].find(ehFramework) ?? null;
}

export function lerInstalacao(raiz) {
  const f = path.join(raiz, INSTALACAO);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

export function gravarInstalacao(raiz, inst) {
  fs.mkdirSync(path.join(raiz, ".sabia"), { recursive: true });
  const skills = Object.fromEntries(Object.entries(inst.skills ?? {}).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(path.join(raiz, INSTALACAO), JSON.stringify({ ...inst, skills }, null, 2) + "\n");
}

/** Copia as partes do framework para .sabia/framework/ (recriada do zero), com o .gitignore que a deixa fora do git. */
export function copiarFramework(origem, raiz) {
  const destino = path.join(raiz, FW_NO_PROJETO);
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(destino, { recursive: true });
  for (const p of PARTES) if (fs.existsSync(path.join(origem, p))) fs.cpSync(path.join(origem, p), path.join(destino, p), { recursive: true });
  fs.writeFileSync(path.join(destino, ".gitignore"), "# cópia do framework, refeita pelo npx sabia instalar e atualizar\n*\n");
  return destino;
}

/**
 * A pasta do framework do projeto. Quem clona não tem a cópia (fica fora do git): se o CLI traz a mesma versão do
 * .sabia/instalacao.json, ela é refeita aqui; com outra versão, o erro diz qual usar.
 */
export function frameworkDoProjeto(raiz) {
  const fw = path.join(raiz, FW_NO_PROJETO);
  if (ehFramework(fw)) return fw;
  const inst = lerInstalacao(raiz), embutido = frameworkEmbutido();
  if (!inst) throw new Error(`o Sabiá não está neste projeto (falta ${FW_NO_PROJETO}) — na raiz, rode: npx sabia instalar`);
  if (embutido && versaoDe(embutido) === inst.versao) return copiarFramework(embutido, raiz);
  throw new Error(`o projeto usa o Sabiá ${inst.versao} e falta a cópia em ${FW_NO_PROJETO} — na raiz, rode: npx sabia@${inst.versao} atualizar`);
}
