// O quinto exemplo: quatro equipes no mesmo repositório, montado com o planejamento dos outros quatro. Parte do
// scrum-fechado (frn) e acrescenta as outras pelo próprio `sabia equipes adicionar`: o kanban-aberto (cob), o scrum-aberto
// (ouv) e o kanban-fechado (fol). Dois itens param por outra equipe: um ainda espera, o outro já pode ser retomado. Fora
// do pacote, como o `exemplos.mjs`, que o chama.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { OFICIAL } from "../requisitos/requisitos.mjs";
import { tabela } from "../projeto/tabela.mjs";
import { semSegundoPlano } from "./texto.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "sabia.mjs"), PASTA_DE = new RegExp(`${PLAN.replace(/[.]/g, "\\.")}/(fatias|epicos|sustentacao)/(frn|cob|ouv|fol)-`, "g");
const EQUIPES = [["cob", "Cobrança e Boletos", "kanban-aberto"], ["ouv", "Ouvidoria Digital", "scrum-aberto"], ["fol", "Nova Folha de Ponto", "kanban-fechado"]];

/** Monta o projeto em `raiz`, com o remoto em `remoto`, a partir dos quatro que estão em `base`. */
export function gerarVarias(base, raiz, remoto) {
  const rodar = (cmd, a) => execFileSync(cmd, a, { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }), git = (...a) => rodar("git", a);
  const sabia = (...a) => { const r = spawnSync(process.execPath, [CLI, ...a, "--projeto", raiz], { cwd: raiz, encoding: "utf8" }); if (r.status !== 0) throw new Error(`sabia ${a.join(" ")}: ${r.stderr || r.stdout}`); };
  const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8"), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  const copia = (de, para) => { if (fs.existsSync(de)) fs.cpSync(de, path.join(raiz, para), { recursive: true }); }, gravar = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  fs.mkdirSync(raiz, { recursive: true });
  for (const f of fs.readdirSync(path.join(base, "scrum-fechado"))) if (f !== ".git") copia(path.join(base, "scrum-fechado", f), f);
  git("init", "-q", "-b", "develop-frn"); semSegundoPlano(git);
  por(".sabia/config/agentes.json", ler(".sabia/config/agentes.json").replace('"branch_base": "main"', '"branch_base": "develop-frn"'));
  gravar("Portal de Serviços: a primeira equipe (frn)");
  // um projeto publicado, para o comando poder conferir
  fs.mkdirSync(path.dirname(remoto), { recursive: true });
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", remoto]); semSegundoPlano((...a) => execFileSync("git", ["-C", remoto, ...a]));
  git("remote", "add", "origin", remoto); git("push", "-q", "-u", "origin", "develop-frn");
  for (const [sigla, nome, de] of EQUIPES) {
    sabia("equipes", "adicionar", sigla, "--nome", nome, "--base", `develop-${sigla}`, ...(sigla === "cob" ? ["--integracao", "main"] : []), "-y");
    const o = path.join(base, de), dela = `${PLAN}/${sigla}`;
    fs.rmSync(path.join(raiz, dela), { recursive: true, force: true });
    copia(path.join(o, PLAN), dela);
    // os requisitos oficiais são um só para as quatro equipes
    copia(path.join(o, OFICIAL), OFICIAL); fs.rmSync(path.join(raiz, dela, "requisitos"), { recursive: true, force: true });
    copia(path.join(o, ".sabia/adr"), ".sabia/adr"); copia(path.join(o, "openspec"), "openspec");
    const termos = fs.readFileSync(path.join(o, ".sabia/glossario.md"), "utf8").split("\n").filter((l) => l.startsWith("|")).slice(2);
    por(".sabia/glossario.md", `${ler(".sabia/glossario.md").trimEnd()}\n${termos.join("\n")}\n`);
    gravar(`acrescenta a equipe ${nome}`);
  }
  // o endereço das fichas nas specs, com a pasta de cada equipe
  const naEquipe = (t) => t.replace(PASTA_DE, `${PLAN}/$2/$1/$2-`);
  if (fs.existsSync(path.join(raiz, "openspec"))) for (const f of fs.readdirSync(path.join(raiz, "openspec"), { recursive: true })) { const a = `openspec/${f}`; if (fs.statSync(path.join(raiz, a)).isFile()) por(a, naEquipe(ler(a))); }
  const cfg = JSON.parse(ler(".sabia/config/agentes.json")), md = ler(".sabia/sabia.md").replaceAll("Portal do Fornecedor", "Portal de Serviços");
  por(".sabia/sabia.md", md.replace(/^\| `frn` \|.*(\n\| `\w+` \|.*)*$/m, cfg.equipes.map((e) => `| \`${e.sigla}\` | ${e.nome} | \`${e.planejamento}\` | \`${e.branch_base}\` | \`${e.sigla}-ft-nnn\` |`).join("\n")));
  // quem espera quem: a parada da frn espera uma da cob em andamento; a da cob esperava uma da frn que já terminou
  const itens = (s) => tabela(ler(`${PLAN}/${s}/backlog.md`), "id"), um = (s, f) => { const x = itens(s).find((l) => l.tipo === "fatia" && f(l)); if (!x) throw new Error(`varias-equipes: a ${s} não tem o item esperado`); return x.id; };
  const [paraFrn, paraCob] = ["frn", "cob"].map((s) => um(s, (l) => l.status === "impedida")), espera = um("cob", (l) => l.status === "em-andamento"), pronta = um("frn", (l) => l.status === "concluida");
  for (const [s, id, motivo, quem] of [["frn", paraFrn, "usa o que a Cobrança está fazendo", espera], ["cob", paraCob, "usa o que o Portal do Fornecedor fez", pronta]]) {
    const f = `${PLAN}/${s}/backlog.md`;
    por(f, ler(f).split("\n").map((l) => (l.startsWith(`| ${id} |`) ? l.replace(/\| [^|]* · por externo: [^·|]*·/, `| ${motivo} · por ${quem} ·`) : l)).join("\n"));
    if (!ler(f).includes(`por ${quem} ·`)) throw new Error(`varias-equipes: o motivo de ${id} não mudou`);
  }
  por("README.md", `# Portal de Serviços

Projeto de exemplo do Sabiá com **quatro equipes no mesmo repositório**. Os dados são inventados. Gerado pelo \`cli/exemplos.mjs\`.

| Sigla | Equipe | Modo | Escopo | Branch base |
|---|---|---|---|---|
| \`frn\` | Portal do Fornecedor | Scrum | fechado | \`develop-frn\` |
| \`cob\` | Cobrança e Boletos | Kanban | aberto | \`develop-cob\` |
| \`ouv\` | Ouvidoria Digital | Scrum | aberto | \`develop-ouv\` |
| \`fol\` | Nova Folha de Ponto | Kanban | fechado | \`develop-fol\` |

\`${paraFrn}\` espera \`${espera}\`, da Cobrança. \`${paraCob}\` esperava \`${pronta}\`, que já foi concluído: pode ser liberado.

- O painel, com o seletor de equipe no topo e a opção Todas as equipes: \`npx sabia painel\`
- Só o Acompanhamento, a página de todas as equipes: \`npx sabia roadmap\`
- As métricas lado a lado: \`npx sabia metricas --todas\`
`);
  gravar("Portal de Serviços: quatro equipes, com itens de uma esperando os da outra");
  const bases = [...EQUIPES.map(([s]) => `develop-${s}`), "main"];
  for (const b of bases) git("branch", b);
  git("push", "-q", "-u", "origin", "develop-frn", ...bases); git("remote", "set-head", "origin", "main");
  // a branch de cada item em andamento, com a spec
  for (const [s, , de] of [["frn", null, "scrum-fechado"], ...EQUIPES]) {
    const g = (...a) => execFileSync("git", ["-C", path.join(base, de), ...a], { encoding: "utf8" });
    for (const b of g("branch", "--format=%(refname:short)").split("\n").filter((x) => /-ft-/.test(x))) {
      git("switch", "-q", "-c", b, `develop-${s}`);
      for (const f of g("diff", "--name-only", "main", b).split("\n").filter(Boolean)) por(naEquipe(f), naEquipe(g("show", `${b}:${f}`)));
      gravar(`${b} plano e tarefas`); git("push", "-q", "-u", "origin", b);
    }
  }
  git("switch", "-q", "develop-frn");
  por(".sabia/local/perfil.json", `${JSON.stringify({ usuario: "gustavo.alves", equipes: ["frn"], ativa: "frn", autonomia: "IA supervisionada" }, null, 2)}\n`);
  return raiz;
}
