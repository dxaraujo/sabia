// O que é do projeto inteiro, e não de uma equipe: o sabia.md e os requisitos fora do lugar.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { branchDoId } from "../equipes.mjs";
import { RAIZES_SPEC, comFimDeLinha, lerTexto, pastasDaSpec } from "../status.mjs";

/** A coluna dos exemplos na tabela Sustentação do sabia.md, com o nome de hoje: sem isso, a regeração perderia os exemplos da equipe. → acertou */
export function acertarExemplos(raiz) {
  const f = path.join(raiz, ".sabia", "sabia.md"); if (!fs.existsSync(f)) return false;
  const texto = lerTexto(f), novo = texto.replace(/^(## Sustentação\n(?:(?!## )[^\n]*\n)*?\| Categoria \| Descrição \| )Exemplos?( \|)/m, "$1Exemplos do projeto$2");
  if (novo === texto) return false;
  fs.writeFileSync(f, comFimDeLinha(novo, fs.readFileSync(f, "utf8")));
  return true;
}

const mds = (dir) => { try { return fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".md")); } catch { return []; } };
/** Os requisitos que ficaram em docs/requisitos/, de quando era o lugar oficial: quem os leva é a pessoa, com o agente. → [texto] */
export function requisitosEmDocs(raiz) {
  const n = mds(path.join(raiz, "docs", "requisitos")).length;
  return n ? [`docs/requisitos/ tem ${n} ${n === 1 ? "documento" : "documentos"}: o Sabiá só lê .sabia/planejamento/requisitos/`] : [];
}

const git = (raiz, ...a) => { try { return execFileSync("git", ["-C", raiz, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { return []; } };
/** As branches em curso, no remoto e nas worktrees, com o status da spec em Markdown: cada uma se atualiza dentro dela. `ids`: os itens em curso. → [texto] */
export function branchesPorAtualizar(raiz, ids) {
  const diz = (onde) => `${onde} tem a spec no formato antigo: dentro dela, traga a branch base e rode npx sabia atualizar`;
  const remotas = git(raiz, "for-each-ref", "--format=%(refname:lstrip=3)", "refs/remotes/origin").filter((b) => ids.some((id) => branchDoId(b, id)))
    .filter((b) => git(raiz, "ls-tree", "-r", "--name-only", `origin/${b}`, "--", ...RAIZES_SPEC).some((f) => f.endsWith("/status.md")));
  const wts = ids.flatMap((id) => pastasDaSpec(raiz, id)).filter((p) => p.origem === "worktree" && fs.existsSync(path.join(raiz, p.pasta, "status.md"))).map((p) => p.pasta.split(/\/(?:\.kiro|openspec)\//)[0]);
  const semSigla = ids.map((id) => [id, id.replace(/^[a-z0-9]{3,10}-(?=[a-z]{2}-\d)/i, "")]).filter(([id, x]) => x !== id);
  const velhas = [...new Set(git(raiz, "for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes/origin").map((r) => r.replace(/^refs\/(?:heads|remotes\/origin)\//, "")))]
    .flatMap((b) => semSigla.filter(([, x]) => branchDoId(b, x)).map(([id, x]) => `a branch ${b} tem o id sem a sigla: renomeie para ${b.replace(new RegExp(`(^|/)${x}(?=-|$)`, "i"), `$1${id}`)}`));
  return [...velhas, ...remotas.map((b) => diz(`a branch ${b}`)), ...[...new Set(wts)].map((w) => diz(`a worktree ${w}`))];
}
