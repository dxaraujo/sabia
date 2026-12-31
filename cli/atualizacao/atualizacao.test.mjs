// node --test   (nesta pasta) — a atualização de projetos de verdade: os de `atualizacao/exemplos/` foram gerados pelo Sabiá da versão do
// nome e não se editam. Cada um vai direto à versão de hoje, sem perder nada, e a segunda rodada não muda mais nada.
import { blocosParaTabela } from "./epicos.mjs";
import { porLevar } from "./requisitos.mjs";
import { paraV2 } from "./opencode.mjs";
import { acertarPassos, copiasDePassoJuntado } from "./passos.mjs";
import { acertarToolkits, trazerToolkits } from "./toolkits.mjs";
import { branchesPorAtualizar, requisitosEmDocs } from "./projeto.mjs";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { promisify, stripVTControlCharacters } from "node:util";
import { gunzipSync } from "node:zlib";
import { IMPACTOS, acertarArquivos, impactosDesde, semModo } from "./index.mjs";
import { fichaDaPasta } from "../projeto/ficha.mjs";
import { pastasDasFatias } from "./pastas-das-fatias.mjs";
import { tabela } from "../projeto/tabela.mjs";

const AQUI = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), EXEMPLOS = path.join(AQUI, "atualizacao", "exemplos"), PLAN = ".sabia/planejamento";
const VERSAO = JSON.parse(fs.readFileSync(path.join(AQUI, "package.json"), "utf8")).version;
const roda = promisify(execFile), sabia = (raiz, ...a) => roda(process.execPath, [path.join(AQUI, "sabia.mjs"), ...a], { cwd: raiz, maxBuffer: 1 << 26 });
const git = (raiz, ...a) => execFileSync("git", ["-C", raiz, "-c", "user.name=Ana", "-c", "user.email=ana@exemplo.com", ...a], { encoding: "utf8" }).trim();

function montar(nome) {
  const { arquivos } = JSON.parse(gunzipSync(fs.readFileSync(path.join(EXEMPLOS, nome))).toString("utf8")), raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-atualizacao-"));
  for (const [f, t] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); }
  git(raiz, "init", "-q", "-b", "main"); git(raiz, "config", "gc.auto", "0"); git(raiz, "config", "maintenance.auto", "false"); git(raiz, "config", "user.name", "Ana"); git(raiz, "config", "user.email", "ana@exemplo.com"); git(raiz, "add", "-A"); git(raiz, "commit", "-q", "-m", "antes");
  return { raiz, arquivos };
}
/** As frases dos cenários de um texto antigo: o que não pode sumir. */
const frases = (t) => [...t.matchAll(/^\s*(?:Dado|Quando|Então) (.+)$/gm)].map((m) => m[1].trim());

describe("atualizar um projeto de versão anterior", { concurrency: true }, () => {
  for (const nome of fs.readdirSync(EXEMPLOS).sort()) test(nome, async () => {
    const { raiz, arquivos } = montar(nome);
    try {
      await sabia(raiz, "atualizar", "-y");
      assert.equal(JSON.parse(fs.readFileSync(path.join(raiz, ".sabia/config/agentes.json"), "utf8")).sabia, VERSAO);
      assert.match((await sabia(raiz, "planejamento", "conferir")).stdout, /o planejamento está pronto/);
      const agora = git(raiz, "ls-files").split("\n"), le = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
      assert.deepEqual(agora.filter((f) => new RegExp(`^${PLAN}/(fatias|sustentacao)/[^/]+\\.md$|/status\\.md$`).test(f) && !f.startsWith(".agents/")), []);
      // na pasta da spec (a arquivada também) só o que a ferramenta exige, e todo link relativo dos Markdown resolve
      assert.deepEqual(agora.filter((f) => /^(\.kiro\/specs|openspec\/changes)\/.*\/(status\.json|research\.md|CT\.csv|prototipos\/.+)$/.test(f)), []);
      const quebrados = agora.filter((f) => f.endsWith(".md") && !f.startsWith(".agents/") && !f.startsWith(".kiro/skills/") && fs.existsSync(path.join(raiz, f))).flatMap((f) => [...le(f).matchAll(/\]\(([^)\s#]+)(?:#[^)\s]*)?\)/g)]
        .map((m) => m[1]).filter((a) => !/^([a-z][a-z+.-]*:|\/)/i.test(a) && !fs.existsSync(path.join(raiz, path.dirname(f), decodeURIComponent(a)))).map((a) => `${f} → ${a}`));
      assert.deepEqual(quebrados, []);
      const ids = (t) => tabela(t, "id").map((l) => [l.id, l.status, l["título"]]);
      assert.deepEqual(ids(le(`${PLAN}/backlog.md`)), ids(arquivos[`${PLAN}/backlog.md`]));
      for (const [f, t] of Object.entries(arquivos)) if (/^\.sabia\/planejamento\/fatias\/[^/]+\.md$/.test(f)) {
        // os cenários foram para o .feature da pasta, que a ficha cita pelo nome
        const ficha = fichaDaPasta(f.replace(/\.md$/, "")), nome = JSON.parse(le(ficha)).cenarios, novo = nome ? le(`${path.posix.dirname(ficha)}/${nome}`) : "";
        for (const x of frases(t)) assert.ok(novo.includes(x), `${f}: sumiu "${x}"`);
      }
      const antes = git(raiz, "rev-parse", "HEAD");
      await sabia(raiz, "atualizar", "-y");
      assert.deepEqual([git(raiz, "rev-parse", "HEAD"), git(raiz, "status", "--porcelain")], [antes, ""]);
    } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
  });
});

const algum = (parte) => fs.readdirSync(EXEMPLOS).find((n) => n.includes(parte)), CFG = ".sabia/config/agentes.json";

test("antes do sim, o atualizar diz o que muda nos arquivos e no uso, sem tocar em nada", async () => {
  const { raiz } = montar(algum("3.1.0-scrum"));
  try {
    const { stdout, stderr } = await sabia(raiz, "atualizar").then(() => assert.fail("sem terminal e sem -y, recusa"), (e) => e), tudo = stripVTControlCharacters(stdout + stderr).replace(/[\s│]+/g, " ");
    assert.match(tudo, new RegExp(`O que muda da 3\\.1\\.0 para a ${VERSAO.replaceAll(".", "\\.")}`));
    assert.match(tudo, /passam de Markdown para JSON\. .* \(\d+ mudanças?\)/); assert.match(tudo, /O painel e os comandos param no projeto/);
    assert.equal(git(raiz, "status", "--porcelain"), "");
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("a sigla ainda em maiúsculas no agentes.json não deixa os arquivos da equipe para trás; o agentes.json com erro para, sem pular calado", () => {
  const { raiz } = montar(algum("3.8.4")), f = path.join(raiz, CFG), cfg = JSON.parse(fs.readFileSync(f, "utf8"));
  try {
    cfg.equipes[0].sigla = cfg.equipes[0].sigla.toUpperCase(); fs.writeFileSync(f, JSON.stringify(cfg));
    assert.ok(acertarArquivos(raiz).some((a) => a.linhas.some((l) => /documentos? em JSON/.test(l))));
    cfg.equipes[0].planejamento = "outra"; fs.writeFileSync(f, JSON.stringify(cfg));
    assert.throws(() => acertarArquivos(raiz), /agentes\.json: .*planejamento 'outra'/);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("o modo que só a pessoa sabe é perguntado, também com a equipe que ainda não foi gravada (Sabiá 2)", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-atualizacao-")), cfg = { equipes: [{ sigla: "bib", nome: "Biblioteca", planejamento: PLAN, branch_base: "main" }] };
  try {
    for (const [f, t] of [[CFG, JSON.stringify({ produto: PLAN, branch_base: "main" })], [`${PLAN}/acordos.json`, "{}\n"]]) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); }
    assert.deepEqual(semModo(raiz, cfg), ["bib"]);
    acertarArquivos(raiz, { cfg, modos: { bib: "scrum" } });
    assert.deepEqual([JSON.parse(fs.readFileSync(path.join(raiz, PLAN, "acordos.json"), "utf8")).modo, semModo(raiz, cfg)], ["scrum", []]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("os impactos declarados: só os das versões depois da do projeto", () => {
  assert.deepEqual(impactosDesde(VERSAO), []);
  assert.deepEqual(impactosDesde("3.9.1"), IMPACTOS.filter((x) => ["3.9.2", "3.9.3", "3.9.4"].includes(x.versao)).flatMap((x) => x.impactos));
  assert.equal(impactosDesde("3.1.0").length, IMPACTOS.flatMap((x) => x.impactos).length);
});

test("o que ficou em docs/requisitos/ não é movido: vai para as pendências", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "docs-requisitos-"));
  assert.deepEqual(requisitosEmDocs(raiz), []);
  fs.mkdirSync(path.join(raiz, "docs/requisitos/multa"), { recursive: true });
  fs.writeFileSync(path.join(raiz, "docs/requisitos/multa/REG-multa-01.md"), "# Multa\n");
  assert.deepEqual(requisitosEmDocs(raiz), ["docs/requisitos/ tem 1 documento: o Sabiá só lê .sabia/planejamento/requisitos/"]);
});

test("a branch em curso com o status da spec em Markdown vai para as pendências, no remoto e na worktree", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "branch-antiga-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  git(raiz, "init", "-q", "-b", "main"); por("a.txt", "a"); git(raiz, "add", "-A"); git(raiz, "commit", "-q", "-m", "a");
  for (const [b, f] of [["feature/bib-ft-001-x", "status.md"], ["feature/bib-ft-002-y", "tasks.md"]]) {
    git(raiz, "switch", "-q", "-c", b, "main"); por(`.kiro/specs/${b.split("/")[1]}/${f}`, "{}"); git(raiz, "add", "-A"); git(raiz, "commit", "-q", "-m", b); git(raiz, "update-ref", `refs/remotes/origin/${b}`, "HEAD");
  }
  git(raiz, "switch", "-q", "main"); por(".sabia/local/wt/bib-ft-003/.kiro/specs/bib-ft-003-z/status.md", "# z\n");
  const diz = (onde) => `${onde} tem arquivos no lugar ou no formato antigo (o status, a pesquisa, o CT.csv ou os protótipos na pasta da spec): dentro dela, traga a branch base e rode npx sabia atualizar`;
  assert.deepEqual(branchesPorAtualizar(raiz, ["bib-ft-001", "bib-ft-002", "bib-ft-003"]), [diz("a branch feature/bib-ft-001-x"), diz("a worktree .sabia/local/wt/bib-ft-003")]);
  assert.deepEqual(branchesPorAtualizar(raiz, []), []);
});

test("os requisitos em bloco do PRD viram a tabela, só quando todos têm arquivo", () => {
  const prd = "# bib-ep-01 · A\n\n## Requisitos\n\n### REG-2101 · Limite\n**Tipo:** REG · **Ação:** altera · **Fonte:** D-02\n\nPassa de 5 a 8 livros. Vale | para todos.\n\n### HF-x-01 · Renovar\n\n## Em aberto\n\nx\n";
  assert.equal(blocosParaTabela(prd, () => true), "# bib-ep-01 · A\n\n## Requisitos\n\n| Requisito | Ação | O que muda | Fonte |\n|---|---|---|---|\n| REG-2101 Limite | altera | Passa de 5 a 8 livros. | D-02 |\n| HF-x-01 Renovar | — | — | — |\n\n## Em aberto\n\nx\n");
  assert.equal(blocosParaTabela(prd, (id) => id === "REG-2101"), null);
  assert.equal(blocosParaTabela(blocosParaTabela(prd, () => true), () => true), null);  // de novo, nada muda
});

/** Uma pasta temporária com os arquivos dados (objeto → JSON). */
function pasta(arquivos) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-acerto-"));
  for (const [f, t] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), typeof t === "string" ? t : JSON.stringify(t)); }
  return raiz;
}
const lerDe = (raiz, f) => fs.readFileSync(path.join(raiz, f), "utf8");

test("o passo que foi juntado a outro: o inserido e o loop aberto passam ao de hoje; a cópia vai para as pendências", () => {
  const C = ".sabia/fluxo/sa-desenvolver/codificar", loop = (passo) => ({ fluxos: [{ fluxo: "sa-desenvolver.codificar", tentativas: [{ passos: [{ passo }, { passo: "tarefa" }] }] }] });
  const raiz = pasta({ [`${C}/codificar.md`]: '---\n{"inserir": [{"id": "z", "depois": "licoes-aprendidas"}, {"id": "y", "depois": "tarefa"}]}\n---\n', [`${C}/passos/as-built.md`]: "x",
    ".sabia/local/loop-bib-ft-001.json": loop("as-built"), ".sabia/local/loop-bib-ft-002.json": loop("mr") });
  assert.equal(acertarPassos(raiz).length, 2);
  assert.match(lerDe(raiz, `${C}/codificar.md`), /"depois": "mr"\}, \{"id": "y", "depois": "tarefa"/);
  assert.deepEqual(JSON.parse(lerDe(raiz, ".sabia/local/loop-bib-ft-001.json")), loop("mr"));
  assert.deepEqual(acertarPassos(raiz), []);
  const falta = copiasDePassoJuntado(raiz);
  assert.equal(falta.length, 1); assert.match(falta[0], /passos\/as-built\.md: este passo agora faz parte de sa-desenvolver\.codificar\.mr/);
});

test("o toolkit do projeto: saem os agentes dele e o id antigo do passo; o agente do projeto fica", () => {
  const TK = ".sabia/toolkits/batch-alfa/toolkit.json", passo = { para: "job" };
  const raiz = pasta({ [TK]: { nome: "batch-alfa", skills: [{ caminho: "a", passo: { ...passo, passo: "sa-codificar.codificar.tarefa", agente: "batch-job" } }], agentes: [{ nome: "batch-job" }, { nome: "../fora" }, { nome: "sa-desenvolvedor" }] },
    ".kiro/agents/batch-job.json": "{}", ".opencode/agents/batch-job.md": "x", ".kiro/agents/sa-desenvolvedor.json": "{}", ".kiro/agents/meu.json": "{}" });
  assert.deepEqual(acertarToolkits(raiz), ["toolkit batch-alfa: sai o agente batch-job", "toolkit batch-alfa: o passo sa-codificar.codificar.tarefa agora é sa-desenvolver.codificar.tarefa"]);
  assert.deepEqual(JSON.parse(lerDe(raiz, TK)), { nome: "batch-alfa", skills: [{ caminho: "a", passo: { ...passo, passo: "sa-desenvolver.codificar.tarefa" } }] });
  assert.deepEqual([fs.readdirSync(path.join(raiz, ".kiro/agents")).sort(), fs.readdirSync(path.join(raiz, ".opencode/agents"))], [["meu.json", "sa-desenvolvedor.json"], []]);
  assert.deepEqual(acertarToolkits(raiz), []);
});

test("o toolkit da pasta do usuário vem para o projeto, com e sem a versão na pasta; o que falta na máquina fica para instalar", () => {
  const casa = pasta({ ".sabia/toolkits/um/toolkit.json": { nome: "um", skills: [{ caminho: "skills/a/SKILL.md" }] }, ".sabia/toolkits/um/skills/a/SKILL.md": "a", ".sabia/toolkits/um/fluxo/f.md": "f",
    ".sabia/toolkits/dois/2.0.0/toolkit.json": { nome: "dois", skills: [{ caminho: "skills/b/SKILL.md" }] }, ".sabia/toolkits/dois/2.0.0/skills/b/SKILL.md": "do toolkit", ".sabia/toolkits/dois/2.0.0/.origem.json": { indice: "x", url: "https://x/y", ref: "v2", sha: "abc" } });
  const raiz = pasta({ ".sabia/config/agentes.json": { toolkits: { um: { pasta: "~/.sabia/toolkits/um", versao: "1.0.0" }, dois: { versao: "2.0.0" }, tres: { pasta: "~/.sabia/toolkits/tres/3.0.0", versao: "3.0.0" }, meu: { pasta: "tk/meu" } },
    agentes: { "sa-desenvolvedor": { skills: ["skill://~/.sabia/toolkits/um/skills/a/SKILL.md", "skill://~/.sabia/toolkits/dois/2.0.0/skills/b/SKILL.md", "skill://.kiro/skills/java/SKILL.md"] } } },
    ".agents/skills/b/SKILL.md": "do projeto", ".opencode/skills/a/SKILL.md": "cópia", ".opencode/skills/outra/SKILL.md": "x" });
  const antes = [process.env.HOME, process.env.USERPROFILE];
  process.env.HOME = process.env.USERPROFILE = casa;
  try {
    assert.deepEqual(trazerToolkits(raiz), ["toolkit um: copiado para o projeto", "toolkit dois: copiado para o projeto", "toolkit tres: não está nesta máquina; traga-o com npx sabia toolkits instalar"]);
    assert.deepEqual(trazerToolkits(raiz), []);
  } finally { [process.env.HOME, process.env.USERPROFILE] = antes; if (antes[1] === undefined) delete process.env.USERPROFILE; }
  const c = JSON.parse(lerDe(raiz, ".sabia/config/agentes.json"));
  assert.deepEqual(c.toolkits, { um: { pasta: ".sabia/toolkits/um", versao: "1.0.0", fonte: { indice: true } }, dois: { versao: "2.0.0", pasta: ".sabia/toolkits/dois", fonte: { indice: true, url: "https://x/y", ref: "v2" } },
    tres: { pasta: ".sabia/toolkits/tres", versao: "3.0.0", fonte: { indice: true } }, meu: { pasta: "tk/meu" } });
  assert.deepEqual(c.agentes["sa-desenvolvedor"].skills, ["skill://.agents/skills/a/SKILL.md", "skill://.agents/skills/b/SKILL.md", "skill://.kiro/skills/java/SKILL.md"]);
  assert.deepEqual([".agents/skills/a/SKILL.md", ".agents/skills/b/SKILL.md", ".sabia/toolkits/um/fluxo/f.md"].map((f) => lerDe(raiz, f)), ["a", "do projeto", "f"]);
  assert.ok(!fs.existsSync(path.join(raiz, ".sabia/toolkits/um/skills")));
  // a cópia em .opencode/skills/ sairia em dobro; a que não é de toolkit fica
  assert.deepEqual(acertarToolkits(raiz), ["toolkit um: sai a cópia em .opencode/skills/ de a"]);
  assert.deepEqual(fs.readdirSync(path.join(raiz, ".opencode/skills")), ["outra"]);
});

test("o opencode.json da V1: as skills numa lista só, sem as pastas dos toolkits do usuário", () => {
  const j = { skills: { paths: ["./time", "~/.sabia/toolkits/um/skills"], urls: ["https://x/skills/"] } };
  assert.deepEqual([paraV2(j), j, paraV2(j)], [true, { skills: ["./time", "https://x/skills/"] }, false]);
});

test("a branch em curso com o status.json, a pesquisa, o CT.csv ou o protótipo na pasta da spec vai para as pendências", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "branch-antiga-json-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  git(raiz, "init", "-q", "-b", "main"); por("a.txt", "a"); git(raiz, "add", "-A"); git(raiz, "commit", "-q", "-m", "a");
  const casos = [["feature/bib-ft-001-a", ".kiro/specs", "status.json"], ["feature/bib-ft-002-b", "openspec/changes", "research.md"], ["feature/bib-ft-003-c", ".kiro/specs", "CT.csv"],
    ["feature/bib-ft-004-d", "openspec/changes", "prototipos/v1/index.html"], ["feature/bib-ft-005-e", ".sabia/planejamento/fatias", "status.json"]];
  for (const [b, raizDaSpec, f] of casos) {
    git(raiz, "switch", "-q", "-c", b, "main"); por(`${raizDaSpec}/${b.split("/")[1]}/${f}`, "{}"); git(raiz, "add", "-A"); git(raiz, "commit", "-q", "-m", b); git(raiz, "update-ref", `refs/remotes/origin/${b}`, "HEAD");
  }
  git(raiz, "switch", "-q", "main");
  const diz = (onde) => `${onde} tem arquivos no lugar ou no formato antigo (o status, a pesquisa, o CT.csv ou os protótipos na pasta da spec): dentro dela, traga a branch base e rode npx sabia atualizar`;
  // a da pasta da fatia já está no lugar de hoje
  assert.deepEqual(branchesPorAtualizar(raiz, casos.map(([b]) => b.split("/")[1].slice(0, 10))), casos.slice(0, 4).map(([b]) => diz(`a branch ${b}`)));
});

test("duas equipes, o Kiro ativo, a pesquisa com o protótipo e o CT.csv: cada equipe leva só o que é dela, e os links resolvem", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-duas-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); }, le = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
  const P = `${PLAN}/pab`, C = `${PLAN}/cor`, K = (id) => `.kiro/specs/${id}-a`, CAB = "| id | título | tipo | status |\n|---|---|---|---|\n";
  try {
    por(CFG, JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: P, branch_base: "main" }, { sigla: "cor", nome: "COR", planejamento: C, branch_base: "main" }] }));
    for (const [d, s] of [[P, "pab"], [C, "cor"]]) {
      por(`${d}/backlog.md`, `${CAB}| ${s}-ft-001 | A | fatia | em-andamento |\n`); por(`${d}/fatias/${s}-ft-001-a.json`, "{}\n");
      por(`${K(`${s}-ft-001`)}/design.md`, "d\n"); por(`${K(`${s}-ft-001`)}/status.json`, `{"de":"${s}"}\n`); por(`${K(`${s}-ft-001`)}/CT.csv`, `${s}\n`);
      por(`${K(`${s}-ft-001`)}/prototipos/v1/01.png`, s); por(`${K(`${s}-ft-001`)}/research.md`, `<img src="prototipos/v1/01.png"> [d](design.md)\n`);
    }
    acertarArquivos(raiz);
    for (const [d, s] of [[P, "pab"], [C, "cor"]]) {
      const F = `${d}/fatias/${s}-ft-001-a`;
      assert.deepEqual([le(`${F}/status.json`), le(`${F}/CT.csv`), le(`${F}/prototipos/v1/01.png`)], [`{"de":"${s}"}\n`, `${s}\n`, s]);
      assert.equal(le(`${F}/research.md`), `<img src="prototipos/v1/01.png"> [d](${path.posix.relative(F, K(`${s}-ft-001`))}/design.md)\n`);
      assert.deepEqual(fs.readdirSync(path.join(raiz, K(`${s}-ft-001`))), ["design.md"]);
    }
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("a fatia que terminou com requisito na pasta dela pede o levar, com a funcionalidade", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-levar-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  try {
    por(`${PLAN}/backlog.md`, "| id | título | tipo | status |\n|---|---|---|---|\n| bib-ft-001 | A | fatia | em-andamento |\n| bib-ft-002 | B | fatia | concluida |\n");
    for (const id of ["bib-ft-001", "bib-ft-002"]) por(`${PLAN}/fatias/${id}-x/requisitos/REG-${id}-01-novo.md`, "---\ntype: Regra\n---\nx\n");
    assert.deepEqual(porLevar(raiz, PLAN), ["bib-ft-002 terminou com requisito na pasta dela: rode npx sabia requisitos levar bib-ft-002 --funcionalidade <nome>"]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});
