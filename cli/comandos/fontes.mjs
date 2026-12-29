// De onde vêm o Sabiá e os toolkits: uma pasta, ou um repositório git baixado para uma pasta temporária.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Cancelado, ctx } from "./contexto.mjs";

export const REPO = "https://github.com/dxaraujo/sabia.git";

function git(args, cwd) {
  const r = ctx.exec("git", args, { cwd });
  if (r.signal === "SIGINT") throw new Cancelado();  // Ctrl+C no clone: o git morre antes de qualquer gravação
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${(r.stderr || r.error?.message || "").trim()}`);
  return (r.stdout || "").trim();
}

/** `<url ou pasta>[@ref]` — o `@` da ref vem depois do último `/` e do último `:` (não confunde com `git@host:`). */
export function separarRef(fonte) {
  const i = fonte.lastIndexOf("@");
  return i > fonte.lastIndexOf("/") && i > fonte.lastIndexOf(":") && i > 0 ? [fonte.slice(0, i), fonte.slice(i + 1)] : [fonte, null];
}

/**
 * Baixa `url` (ou copia a pasta local) na `ref`, confere o `sha` e devolve { pasta, sha }. Clona com o git da
 * pessoa (credencial, SSH, CA), sem submódulos; nunca guarda token nem executa nada do que baixou.
 */
// as cópias baixadas são lidas e copiadas para ~/.sabia durante o comando; somem quando o processo termina
/** As pastas temporárias desta execução: somem quando ela termina. */
export const temporarios = new Set();
process.on("exit", () => { for (const t of temporarios) fs.rmSync(t, { recursive: true, force: true }); });

export function baixar(url, { ref = null, sha = null, subpasta = null, pastas = null } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-"));
  temporarios.add(tmp);
  const repo = path.join(tmp, "repo");
  let atual = null;
  if (fs.existsSync(url) && fs.statSync(url).isDirectory()) {
    const topo = ctx.exec("git", ["rev-parse", "--show-toplevel"], { cwd: url });
    if (ref) {
      // com @ref, a pasta vem do commit (git archive), não da árvore de trabalho; ref inexistente é recusada
      if (topo.status !== 0) throw new Error(`${url}: @${ref} pede uma pasta dentro de um repositório git`);
      atual = git(["rev-parse", "--verify", `${ref}^{commit}`], url);
      const rel = path.relative(fs.realpathSync.native(topo.stdout.trim()), fs.realpathSync.native(url)).split(path.sep).join("/");
      const tar = path.join(tmp, "a.tar");
      git(["archive", "--format=tar", "-o", tar, rel ? `${atual}:${rel}` : atual], url);
      fs.mkdirSync(repo);
      const r = ctx.exec("tar", ["-xf", tar, "-C", repo]);
      if (r.status !== 0) throw new Error(`tar: ${(r.stderr || "").trim()}`);
    } else {
      if (topo.status === 0 && topo.stdout?.trim()) {
        // a árvore de trabalho como o git a vê: os versionados (com a alteração ainda sem commit) e os novos que o
        // .gitignore não exclui; o node_modules, as configurações locais e o resto do ignorado ficam de fora
        const r = ctx.exec("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: url, maxBuffer: 64 * 1024 * 1024 });
        if (r.status !== 0) throw new Error(`git ls-files: ${(r.stderr || "").trim()}`);
        fs.mkdirSync(repo);
        for (const rel of r.stdout.split("\0").filter(Boolean)) {
          const o = path.join(url, rel);
          if (!fs.existsSync(o) || !fs.lstatSync(o).isFile()) continue;  // apagado sem commit, ou link
          fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
          fs.copyFileSync(o, path.join(repo, rel));
        }
        atual = git(["rev-parse", "HEAD"], url);
      } else {
        fs.cpSync(url, repo, { recursive: true, filter: (f) => ![".git", "node_modules"].includes(path.basename(f)) });
        if (topo.status === 0) atual = git(["rev-parse", "HEAD"], url) || null;
      }
    }
  } else {
    // sem a conversão de fim de linha do Windows: a fonte e o toolkit ficam com LF, como no repositório
    // com `pastas` (as skills de uma receita), o clone parcial traz só elas; git antigo sem o filtro cai no clone raso
    const base = ["-c", "core.autocrlf=false", "clone", "--quiet", "--depth", "1", "--no-recurse-submodules", ...(ref ? ["--branch", ref] : [])];
    const parcial = pastas?.length && ctx.exec("git", [...base, "--filter=blob:none", "--sparse", url, repo]).status === 0
      && ctx.exec("git", ["-C", repo, "sparse-checkout", "set", "--", ...pastas]).status === 0;
    if (!parcial) { fs.rmSync(repo, { recursive: true, force: true }); git([...base, url, repo]); }
    atual = git(["rev-parse", "HEAD"], repo);
    fs.rmSync(path.join(repo, ".git"), { recursive: true, force: true });
  }
  if (sha && !(atual || "").startsWith(sha)) throw new Error(`${url}@${ref}: sha ${atual} ≠ ${sha} esperado no índice`);
  const pasta = subpasta ? path.join(repo, dentro(subpasta, url)) : repo;
  if (!fs.existsSync(pasta)) throw new Error(`${url}: não há a subpasta ${subpasta}`);
  return { pasta, sha: atual };
}

/** Caminho do manifesto preso à pasta: relativo, com `/`, sem `..`. */
export function dentro(caminho, de) {
  if (typeof caminho !== "string" || /^([/\\~]|[A-Za-z]:)/.test(caminho) || caminho.includes("\\") || caminho.split("/").includes(".."))
    throw new Error(`${de}: caminho fora da pasta: ${caminho}`);
  return caminho;
}
