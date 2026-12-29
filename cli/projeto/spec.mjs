// Onde ficam os arquivos de uma fatia ou de um bug, no projeto ou nas worktrees dele. São duas pastas com o mesmo nome:
// a da fatia, no planejamento, com a ficha, o status, a pesquisa, o CT.csv, os requisitos e os protótipos; e a da spec, com o que
// o Kiro ou o OpenSpec exige.
import fs from "node:fs";
import path from "node:path";
import { arquivadaDoId, nomeDoId, pastaDoId, planDe } from "./equipes.mjs";

/** As worktrees do item no autopilot, relativas à raiz: `.sabia/local/wt/<id>` e, no item em mais de um repositório, uma
 *  pasta por repositório dentro dela (a de fora não é um git). */
function worktreesDe(id, dirs) {
  // pelo nome que está no disco: no macOS e no Windows, FT-001 e ft-001 abrem a mesma pasta
  const nomes = dirs(".sabia/local/wt").filter((n) => n === id || n === id.toLowerCase());
  return nomes.flatMap((n) => {
    const wt = `.sabia/local/wt/${n}`, dentro = dirs(wt);
    return [wt, ...(dentro.includes(".git") ? [] : dentro.filter((d) => !d.startsWith(".")).map((d) => `${wt}/${d}`))];
  });
}

const listar = (raiz) => (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } };

/** As pastas da spec de um item que estão em arquivo, na ordem: as da worktree `.sabia/local/wt/<id>`, as da pasta do
 *  projeto (`.kiro/specs` e `openspec/changes`) e a arquivada do OpenSpec (`archive/<data>-<id>-<slug>`). É a busca do
 *  índice dos documentos e das abas ELM e Spec da página do item. `dirs` lista uma pasta relativa à raiz (quem chama
 *  pode passar a sua, com memória). → [{ pasta, origem: "worktree" | "projeto" | "arquivada" }], a pasta com `/`. */
export const RAIZES_SPEC = [".kiro/specs", "openspec/changes"];

/** As pastas `<planejamento>/fatias/<id>-<slug>` de uma fatia ou de um bug: a da worktree primeiro, porque o status e a pesquisa vivem na
 *  branch do item até o merge. → [{ pasta, origem: "worktree" | "projeto" }] */
export function pastasDaFatia(raiz, id, plan = planDe(raiz, { id }), dirs = listar(raiz)) {
  const acha = (d, origem) => dirs(d).filter((f) => pastaDoId(f, id)).sort().map((f) => ({ pasta: `${d}/${f}`, origem }));
  return [...worktreesDe(id, dirs).flatMap((wt) => acha(`${wt}/${plan}/fatias`, "worktree")), ...acha(`${plan}/fatias`, "projeto")];
}

export function pastasDaSpec(raiz, id, dirs = listar(raiz)) {
  const acha = (d, origem, serve = (f) => nomeDoId(f, id)) => dirs(d).filter(serve).sort().map((f) => ({ pasta: `${d}/${f}`, origem }));
  return [...worktreesDe(id, dirs).flatMap((wt) => RAIZES_SPEC.flatMap((d) => acha(`${wt}/${d}`, "worktree"))),
    ...RAIZES_SPEC.flatMap((d) => acha(d, "projeto")), ...acha("openspec/changes/archive", "arquivada", (f) => arquivadaDoId(f, id))];
}
