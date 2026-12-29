// Os toolkits que combinam com o projeto, pelos arquivos que ele tem.
import fs from "node:fs";
import path from "node:path";
import { lerRepositorios } from "../../projeto/repositorios.mjs";
import { cfgDe } from "../../projeto/equipes.mjs";

// na raiz ou num módulo até dois níveis abaixo (backend/pom.xml, apps/web/package.json), fora das pastas de dependência e de build
const PULAR_NA_DETECCAO = new Set(["node_modules", "target", "build", "dist", "vendor", "venv", ".venv"]);

const pastasDeModulo = (raiz, fora = [], nivel = 2) => [raiz, ...(nivel ? (() => { try { return fs.readdirSync(raiz, { withFileTypes: true }); } catch { return []; } })()
  .filter((d) => d.isDirectory() && !d.name.startsWith(".") && !PULAR_NA_DETECCAO.has(d.name)).filter((d) => !fora.includes(path.join(raiz, d.name))).flatMap((d) => pastasDeModulo(path.join(raiz, d.name), fora, nivel - 1)) : [])];

const detectadoNa = (raiz, { arquivos = [], contem = [] } = {}, fora = []) => !arquivos.length || pastasDeModulo(raiz, fora).some((p) => arquivos.some((a) => {
  const f = path.join(p, a);
  try { return fs.statSync(f).isFile() && (!contem.length || contem.some((c) => fs.readFileSync(f, "utf8").includes(c))); } catch { return false; }
}));

/** Os repositórios do projeto em que a detecção do toolkit casa; com um repositório só, `["."]`. A busca do principal
 *  não entra nos outros: cada um responde por si. */
export function detectadoEm(deteccao) {
  let repos = [];
  try { repos = lerRepositorios(cfgDe(process.cwd()) ?? {}, process.cwd()); } catch { /* o agentes.json com erro: quem valida é o gerador */ }
  if (!repos.length) return detectadoNa(process.cwd(), deteccao) ? ["."] : [];
  const outros = repos.filter((r) => !r.principal).map((r) => r.pasta);
  return repos.filter((r) => fs.existsSync(r.pasta) && detectadoNa(r.pasta, deteccao, r.principal ? outros : [])).map((r) => r.nome);
}
