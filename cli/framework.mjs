// O Sabiá no projeto: as skills compiladas em .agents/skills/ (cada uma com tudo o que usa) e o registro da instalação em .sabia/instalacao.json (versão, alvos, o hash de cada skill e os MCPs criados).
// O framework vem com o CLI: rodando do repositório, a raiz dele; do npm, a pasta framework/ do pacote.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** O que do framework vai no pacote do npm (cli/framework/), ao lado do CLI. */
export const PARTES = ["plugin.json", "mcp.json", "README.md", "LICENSE", "fluxo", "skills", "template", "schemas"];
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

/**
 * O framework de um projeto com o Sabiá, para o gerador de agentes, a rota e a validação: nada dele fica no projeto
 * (as skills compiladas em .agents/skills/ levam tudo o que usam). É o que vem com o CLI, se for a versão do
 * .sabia/instalacao.json, ou a pasta de onde o projeto foi instalado (desenvolvimento do Sabiá); senão, o erro diz qual CLI usar.
 */
export function frameworkDoProjeto(raiz) {
  const inst = lerInstalacao(raiz), embutido = frameworkEmbutido();
  if (!inst) throw new Error("o Sabiá não está neste projeto — na raiz, rode: npx sabia instalar");
  if (embutido && versaoDe(embutido) === inst.versao) return embutido;
  if (inst.fonte && path.isAbsolute(inst.fonte) && ehFramework(inst.fonte) && versaoDe(inst.fonte) === inst.versao) return inst.fonte;
  throw new Error(`o projeto usa o Sabiá ${inst.versao} e este CLI é o ${embutido ? versaoDe(embutido) : "sem framework"} — rode com: npx sabia@${inst.versao}`);
}
