// O Sabiá no projeto: as skills compiladas em .agents/skills/ (cada uma com tudo o que usa) e o registro da instalação em .sabia/instalacao.json (versão, alvos, o hash de cada skill e os MCPs criados).
// O framework vem com o CLI: rodando do repositório, a raiz dele; do npm, a pasta framework/ do pacote.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** O que do framework vai no pacote do npm (cli/framework/), ao lado do CLI. */
export const PARTES = ["plugin.json", "mcp.json", "README.md", "LICENSE", "fluxo", "skills", "template", "schemas"];
export const INSTALACAO = ".sabia/instalacao.json";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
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

/** Por que este CLI não serve a um projeto na versão `versao`, ou nulo quando serve: o Sabiá só conhece o formato dele. */
export function motivoDaVersao(versao, onde = "o projeto está") {
  const fw = frameworkEmbutido(), minha = fw && versaoDe(fw);
  if (!minha || !versao || versao === minha) return null;
  return versaoMenor(versao, minha) ? `${onde} no formato do Sabiá ${versao}, e este é o ${minha}: rode npx sabia atualizar, que mostra o que muda antes de mudar`
    : `${onde} no formato do Sabiá ${versao}, mais novo que este (${minha}): rode com npx sabia@${versao}`;
}
/** O mesmo, para o projeto de uma pasta; sem o Sabiá nela, nulo. */
export const foraDaVersao = (raiz) => motivoDaVersao(lerInstalacao(raiz)?.versao);

/** O framework de um projeto com o Sabiá, para o gerador de agentes, a rota e a validação: o que vem com o CLI. Nada dele fica no projeto
 *  (as skills compiladas em .agents/skills/ levam tudo o que usam). */
export function frameworkDoProjeto(raiz) {
  if (!lerInstalacao(raiz)) throw new Error("o Sabiá não está neste projeto — na raiz, rode: npx sabia instalar");
  const fora = foraDaVersao(raiz), fw = frameworkEmbutido();
  if (fora || !fw) throw new Error(fora ?? "este CLI está sem o framework: rode com npx sabia");
  return fw;
}

/** a < b em versão semântica (os três números). */
export function versaoMenor(a, b) {
  // até quatro números: a receita leva a versão da origem (2.2.3) e a curadoria mudada sem ela, o quarto (2.2.3.1)
  const [x, y] = [a, b].map((v) => { const p = String(v).split(/[.-]/).slice(0, 4).map(Number); while (p.length < 4) p.push(0); return p; });
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] < y[i];
}

export const ordemVersao = (a, b) => (versaoMenor(a, b) ? -1 : versaoMenor(b, a) ? 1 : 0);
