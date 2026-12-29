// Onde ficam, no projeto, as skills e os arquivos de cada toolkit, e como os agentes os citam.
import fs from "node:fs";
import path from "node:path";
import { frameworkDoProjeto } from "../projeto/framework.mjs";

// sempre com LF: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e o front-matter e as linhas contam com \n
export const existe = (f) => fs.existsSync(f) && fs.statSync(f).isFile();

export const ehDir = (f) => fs.existsSync(f) && fs.statSync(f).isDirectory();

export const padraoFw = (projeto = process.cwd()) => frameworkDoProjeto(path.resolve(projeto));

export const assets = (fw) => path.join(fw, "skills/sa-setup/assets");

/** Caminho do manifesto preso à pasta do toolkit: relativo, com `/`, sem `..`. */
export function dentro(caminho, toolkit) {
  if (caminho.startsWith("/") || caminho.startsWith("~") || caminho.includes("\\") || /^[A-Za-z]:/.test(caminho) || caminho.split("/").includes(".."))
    throw new Error(`toolkit ${toolkit}: caminho fora da pasta do toolkit: ${caminho}`);
  return caminho;
}

/** O arquivo-fonte do passo no framework: passos/<id>.md, ou fluxo/<de>.md no passo compartilhado. */
export const arqPasso = (fl, pid) => fl.passos.find((x) => x.id === pid)?.arq ?? path.join(path.dirname(fl.arq), "passos", `${pid}.md`);

/** [pasta como o agentes.json a cita, pasta real] de um toolkit. */
export function pastaDe(projeto, nome, t) {
  const pasta = (t.pasta ?? `.sabia/toolkits/${nome}`).replace(/\/+$/, "");
  return [pasta, path.join(projeto, pasta)];
}

export const SKILLS_DO_PROJETO = ".agents/skills";

export const PASTAS_DE_SKILLS = [SKILLS_DO_PROJETO, ".kiro/skills", ".opencode/skills"];

/** Para onde as skills dos toolkits são copiadas no projeto (`pasta_skills` do agentes.json, decidido na setup):
 * `.agents/skills` (padrão: o Kiro IDE e o opencode leem sozinhos, o Kiro CLI pelo skill:// relativo) ou `por-alvo`,
 * uma cópia na pasta de cada ferramenta (`.kiro/skills`, `.opencode/skills`). A primeira é a que os agentes citam. */
export function pastasDasSkills(cfg) {
  if (cfg.pasta_skills !== "por-alvo") return [SKILLS_DO_PROJETO];
  const alvos = [...(cfg.alvos ?? ["kiro"])].sort((a, b) => (a === "kiro" ? -1 : b === "kiro" ? 1 : 0));
  return alvos.map((a) => (a === "kiro" ? ".kiro/skills" : ".opencode/skills"));
}

/** [como o agente cita, caminho real] de um arquivo do toolkit. No projeto, o manifesto fica na pasta do toolkit
 * (.sabia/toolkits/<nome>/) e as skills, copiadas para a pasta de skills do projeto: `skills/<x>/…` vai para lá.
 * A skill que mora na própria pasta (toolkit escrito no projeto) fica como está. */
export function arquivoDe(projeto, pasta, real, rel, base = SKILLS_DO_PROJETO) {
  if (rel.startsWith("skills/") && !existe(path.join(real, rel))) {
    const c = `${base}/${rel.slice("skills/".length)}`;
    return [c, path.join(projeto, c)];
  }
  return [`${pasta}/${rel}`, path.join(real, rel)];
}

export const nomeSkill = (s) => path.basename(path.dirname(s.replace(/^skill:\/\//, "")));
