// O que é do projeto inteiro, e não de uma equipe: o sabia.md e os requisitos fora do lugar.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { branchDoId, nomeDoId } from "../projeto/equipes.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { pastasDaSpec, RAIZES_SPEC } from "../projeto/spec.mjs";
import { DA_FATIA } from "./pastas-das-fatias.mjs";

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

/** O arquivo está na pasta da spec do item. */
const pastaDaSpecDoId = (f, id) => RAIZES_SPEC.some((d) => f.startsWith(`${d}/`) && nomeDoId(f.slice(d.length + 1).split("/")[0], id));
const git = (raiz, ...a) => { try { return execFileSync("git", ["-C", raiz, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { return []; } };
/** As branches em curso, no remoto e nas worktrees, com arquivos no lugar de antes (o status, a pesquisa ou o CT.csv na pasta da spec): cada uma se atualiza dentro dela. `ids`: os itens em curso. → [texto] */
export function branchesPorAtualizar(raiz, ids) {
  const diz = (onde) => `${onde} tem arquivos no lugar ou no formato antigo (o status, a pesquisa, o CT.csv ou os protótipos na pasta da spec): dentro dela, traga a branch base e rode npx sabia atualizar`;
  const antigo = (f) => /\/(status\.(md|json)|research\.md|CT\.csv|prototipos\/.+)$/.test(f) && ids.some((id) => pastaDaSpecDoId(f, id));
  const remotas = git(raiz, "for-each-ref", "--format=%(refname:lstrip=3)", "refs/remotes/origin").filter((b) => ids.some((id) => branchDoId(b, id)))
    .filter((b) => git(raiz, "ls-tree", "-r", "--name-only", `origin/${b}`, "--", ...RAIZES_SPEC).some(antigo));
  const wts = ids.flatMap((id) => pastasDaSpec(raiz, id)).filter((p) => p.origem === "worktree" && ["status.md", ...DA_FATIA].some((n) => fs.existsSync(path.join(raiz, p.pasta, n)))).map((p) => p.pasta.split(/\/(?:\.kiro|openspec)\//)[0]);
  const semSigla = ids.map((id) => [id, id.replace(/^[a-z0-9]{3,10}-(?=[a-z]{2}-\d)/i, "")]).filter(([id, x]) => x !== id);
  const velhas = [...new Set(git(raiz, "for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes/origin").map((r) => r.replace(/^refs\/(?:heads|remotes\/origin)\//, "")))]
    .flatMap((b) => semSigla.filter(([, x]) => branchDoId(b, x)).map(([id, x]) => `a branch ${b} tem o id sem a sigla: renomeie para ${b.replace(new RegExp(`(^|/)${x}(?=-|$)`, "i"), `$1${id}`)}`));
  return [...velhas, ...remotas.map((b) => diz(`a branch ${b}`)), ...[...new Set(wts)].map((w) => diz(`a worktree ${w}`))];
}
