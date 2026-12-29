// O commit do `sabia atualizar`: só do que ele mudou, sem nunca levar o que a pessoa já tinha alterado.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ctx, qt } from "./contexto.mjs";

/** O que o git vê mudado no projeto: caminho → o estado e o resumo do conteúdo. `indice`: já há algo preparado para commit;
 *  `meio`: há merge, rebase ou coisa parecida pela metade. Sem git, nulo. */
export function mudadosNoGit(raiz) {
  const g = (...a) => ctx.exec("git", ["-C", raiz, ...a], { maxBuffer: 64 * 1024 * 1024 });
  const s = g("status", "--porcelain", "-z", "-uall", "--no-renames"), pasta = g("rev-parse", "--absolute-git-dir");
  if (s.status !== 0 || pasta.status !== 0) return null;
  const mapa = new Map();
  let indice = false;
  for (const l of (s.stdout ?? "").split("\0").filter(Boolean)) {
    const estado = l.slice(0, 2), arq = l.slice(3), f = path.join(raiz, arq);
    if (estado !== "??" && estado !== " M" && estado !== " D" && estado !== " T") indice = true;
    let e; try { e = fs.lstatSync(f); } catch { /* apagado */ }
    mapa.set(arq, `${estado} ${!e ? "" : e.isSymbolicLink() ? fs.readlinkSync(f) : e.isFile() ? createHash("sha256").update(fs.readFileSync(f)).digest("hex") : "pasta"}`);
  }
  const dir = (pasta.stdout ?? "").trim();
  const meio = Boolean(dir) && ["MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"].some((x) => fs.existsSync(path.join(dir, x)));
  return { mapa, indice, meio };
}

/** O commit do que o atualizar mudou desde `antes`, e só disso: o que a pessoa já tinha alterado fica fora. Nunca faz push.
 *  → nulo sem git ou sem mudança; {sha, arquivos, fora} com o commit feito; {motivo, fora} quando não dá. */
export function commitDoAtualizar(raiz, antes, versao, recusou = false) {
  const depois = antes && mudadosNoGit(raiz);
  if (!depois) return null;
  const mudou = [...depois.mapa].filter(([f, e]) => antes.mapa.get(f) !== e).map(([f]) => f);
  const fora = mudou.filter((f) => antes.mapa.has(f)), arquivos = mudou.filter((f) => !antes.mapa.has(f));
  if (!mudou.length) return null;
  if (recusou) return { motivo: "os agentes não foram regenerados; corrija primeiro o que está abaixo", fora };
  if (antes.indice) return { motivo: "já havia mudança sua preparada para commit (git add)", fora };
  if (antes.meio) return { motivo: "há um merge ou rebase pela metade", fora };
  if (!arquivos.length) return { motivo: "tudo o que mudou já estava alterado por você", fora };
  const g = (args, o = {}) => ctx.exec("git", ["-C", raiz, ...args], o);
  const lista = ["--pathspec-from-file=-", "--pathspec-file-nul"], input = arquivos.join("\0");
  const passos = [() => g(["--literal-pathspecs", "add", "-A", ...lista], { input }), () => g(["commit", "-q", "-m", `sabia: atualizar para versão ${versao}`])];
  for (const passo of passos) {
    const r = passo();
    if (r.status === 0) continue;
    g(["reset", "-q"]);  // o índice estava vazio: volta a ficar
    const erro = `${r.stderr || r.stdout || r.error?.message || ""}`.trim().split("\n")[0];
    return { motivo: `o git recusou${erro ? ` (${erro})` : ""}`, fora };
  }
  return { sha: g(["rev-parse", "--short", "HEAD"]).stdout.trim(), arquivos, fora };
}

/** As linhas do fim sobre o commit; sem commit, `orientacao` é a de fazê-lo à mão. */
export function linhaDoCommit(c, versao, orientacao) {
  const fora = c?.fora?.length ? `\n   → fora do commit, porque você já os tinha alterado: ${c.fora.join(", ")}` : "";
  if (c?.sha) return `\n   → commit ${c.sha} (${qt(c.arquivos.length, "arquivo")}): sabia: atualizar para versão ${versao} — sem push${fora}`;
  return `${c?.motivo ? `\n   → sem commit: ${c.motivo}` : ""}${orientacao}`;
}
