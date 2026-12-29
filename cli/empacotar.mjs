// prepack do npm: copia o framework (as PARTES do framework.mjs, da raiz do repositório) para cli/framework/, que vai no
// pacote. Assim o `npx sabia@<versão>` traz o Sabiá da mesma versão, sem depender do GitHub.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PARTES, versaoDe } from "./projeto/framework.mjs";

const cli = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(cli, ".."), destino = path.join(cli, "framework");
const doCli = JSON.parse(fs.readFileSync(path.join(cli, "package.json"), "utf8")).version;
if (versaoDe(repo) !== doCli) throw new Error(`plugin.json ${versaoDe(repo)} ≠ package.json ${doCli}: suba as duas versões juntas`);
fs.rmSync(destino, { recursive: true, force: true });
for (const p of PARTES) fs.cpSync(path.join(repo, p), path.join(destino, p), { recursive: true, filter: (f) => !/(^|[\\/])(__pycache__|test_[^\\/]*\.py)$|\.pyc$/.test(f) });
console.log(`framework ${doCli} em cli/framework/`);
