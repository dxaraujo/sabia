// node --test   (nesta pasta) — os repositórios do projeto (F14), com git de verdade: um principal e dois remotos.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { ctx } from "../comandos/contexto.mjs";
import { main } from "../sabia.mjs";
import { conferirComandos, noRepositorio, tabelaDeRepositorios, errosDeRepositorios, lerRepositorios, mesmoRemoto } from "./repositorios.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { pastasDaSpec } from "./spec.mjs";
import { itemDoProjeto } from "../painel/item/dados.mjs";
import { paginaItem } from "../painel/item/pagina.mjs";

const antes = { ...ctx }, real = (c, a, o = {}) => spawnSync(c, a, { encoding: "utf8", ...o });
let raiz, p, saida, erros, erroAntes;
const em = (dir) => (...a) => { const r = spawnSync("git", ["-C", dir, ...a], { encoding: "utf8" }); assert.equal(r.status, 0, `${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
const escrever = (f, c) => { f = path.join(p, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof c === "string" ? c : JSON.stringify(c)); };
const sabia = async (...a) => { saida = []; erros = []; return main([...a, "--projeto", p]); };
const autor = (g) => { g("config", "user.email", "ana@x"); g("config", "user.name", "ana"); };
/** Um repositório publicado, com as branches: → a pasta de quem o edita (o remoto é `<nome>.git`). */
function publicado(nome, ...branches) {
  const bare = path.join(raiz, `${nome}.git`), dir = path.join(raiz, `dev-${nome}`);
  spawnSync("git", ["init", "-q", "--bare", "-b", branches[0], bare]);
  fs.mkdirSync(dir); const g = em(dir);
  g("init", "-q", "-b", branches[0]); autor(g); g("remote", "add", "origin", bare);
  // sem conversão de fim de linha: o Git for Windows usa core.autocrlf=true
  fs.writeFileSync(path.join(dir, ".gitattributes"), "* -text\n"); fs.writeFileSync(path.join(dir, "a.txt"), "1\n"); g("add", "-A"); g("commit", "-qm", "1");
  for (const b of branches) g("push", "-q", "origin", `${branches[0]}:${b}`);
  return { bare, publica: (b, t) => { g("fetch", "-q"); g("switch", "-q", "-C", b, `origin/${b}`); fs.writeFileSync(path.join(dir, "a.txt"), t); g("commit", "-qam", t); g("push", "-q", "origin", b); } };
}
const EQ = [["cor", { frontend: "dev-cor" }], ["pag", undefined]].map(([x, b]) => ({ sigla: x, nome: x, planejamento: `.sabia/planejamento/${x}`, branch_base: `develop-${x}`, ...(b ? { branches_base: b } : {}) }));
const REPOS = (f, m) => [{ nome: "frontend", caminho: "repos/frontend", remoto: f }, { nome: "backend", caminho: ".", remoto: "https://git.x/g/backend.git", principal: true }, { nome: "mobile", caminho: "repos/mobile/", remoto: m }];
const base = (repositorios, equipes = EQ) => ({ equipes, repositorios });
let front, mobile;

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-repos-")); p = path.join(raiz, "p"); fs.mkdirSync(p);
  saida = []; erros = []; erroAntes = console.error; console.error = (x) => erros.push(String(x));
  const diz = (t) => saida.push(String(t));
  Object.assign(ctx, { exec: real, interativo: false, log: diz, tela: { abrir: diz, fechar: diz, passo: diz, aviso: diz, cancelar: diz, nota: diz } });
  front = publicado("frontend", "main", "dev-cor", "develop-pag"); mobile = publicado("mobile", "main", "develop-pag");
  escrever(".sabia/config/agentes.json", base(REPOS(front.bare, mobile.bare)));
  escrever(".gitignore", ".sabia/local/\n/repos/frontend/\n");
  escrever(".sabia/local/perfil.json", { usuario: "ana", equipes: ["cor", "pag"], ativa: "cor", autonomia: "IA supervisionada" });
  const g = em(p); g("init", "-q", "-b", "develop-cor"); autor(g); g("add", "-A"); g("commit", "-qm", "x");
});
afterEach(() => { console.error = erroAntes; Object.assign(ctx, antes); fs.rmSync(raiz, { recursive: true, force: true }); });

test("F14 a validação: um principal só, caminho relativo e próprio, remoto sem senha, branches_base de repositório que existe", () => {
  const R = { nome: "backend", caminho: ".", remoto: "git@x:g/b.git", principal: true }, F = { nome: "frontend", caminho: "repos/frontend", remoto: "git@x:g/f.git" };
  const e = (repos, eq = []) => errosDeRepositorios({ repositorios: repos, equipes: eq }).join("; ");
  assert.equal(e([R, F, { ...F, nome: "app", caminho: "../app" }]), "");
  assert.equal(errosDeRepositorios({ equipes: [{ sigla: "cor" }] }).length, 0);
  for (const [x, erro] of [[[], /um repositório ou mais/], [[F], /exatamente um com "principal": true \(nenhum tem\)/], [[R, { ...R, nome: "b2" }], /são 2: backend, b2/], [[{ ...R, caminho: "b" }], /o caminho do principal é "\."/],
    [[R, { ...F, caminho: "/x/f" }], /relativo à raiz do principal/], [[R, { ...F, caminho: "~/f" }], /relativo/], [[R, { ...F, caminho: "C:\\f" }], /relativo/], [[R, { ...F, caminho: "." }], /não serve/], [[R, { ...F, caminho: ".." }], /não serve/], [[R, { ...F, caminho: "a/../.sabia/f" }], /não serve/],
    [[R, F, { ...F, nome: "x" }], /é o mesmo do frontend/], [[R, F, { ...F, nome: "x", caminho: "repos/frontend/x" }], /um dentro do outro/], [[R, F, F], /nome 'frontend' repetido/], [[R, { ...F, nome: "../x" }], /letras minúsculas/],
    [[R, { ...F, remoto: "https://ana:segredo@x/g/f.git" }], /usuário ou senha na url/], [[R, { ...F, remoto: "--upload-pack=x" }], /não é uma url/], [[R, { ...F, remoto: "" }], /falta 'remoto'/], [[R, { ...F, url: "x" }], /fora do esquema \['url'\]/]]) assert.match(e(x), erro);
  assert.ok(!e([R, { ...F, remoto: "https://ana:segredo@x/g/f.git" }]).includes("segredo"));
  assert.match(e([R, F], [{ sigla: "cor", branches_base: { fronted: "x" } }]), /cita 'fronted', que não está em repositorios \(backend, frontend\)/);
  assert.match(e([R, F], [{ sigla: "cor", branches_base: { backend: "x" } }]), /cita o principal/);
  assert.match(e(undefined, [{ sigla: "cor", branches_base: { frontend: "x" } }]), /não tem a chave repositorios/);
});

test("F14 o mesmo remoto por ssh e por https, e os que não são", () => {
  for (const b of ["https://git.x/g/f", "ssh://git@git.x:2222/g/f.git", "https://ana@GIT.x/g/f.git/"]) assert.ok(mesmoRemoto("git@git.x:g/f.git", b), b);
  for (const b of ["git@git.x:g/ff.git", "git@outro.x:g/f.git", "/g/f"]) assert.ok(!mesmoRemoto("git@git.x:g/f.git", b), b);
});

test("F14 a tabela do sabia.md: o principal primeiro, a base de cada equipe; com um repositório, nenhuma", () => {
  assert.deepEqual(tabelaDeRepositorios(base(REPOS("git@x:f.git", "git@x:m.git"))).slice(2), [
    "| backend (principal) | `.` | `https://git.x/g/backend.git` | cor `develop-cor` · pag `develop-pag` |",
    "| frontend | `repos/frontend` | `git@x:f.git` | cor `dev-cor` · pag `develop-pag` |",
    "| mobile | `repos/mobile` | `git@x:m.git` | cor `develop-cor` · pag `develop-pag` |"]);
  assert.deepEqual([tabelaDeRepositorios({ equipes: EQ }), tabelaDeRepositorios(base([REPOS()[1]], [{ ...EQ[1] }]))], [[], []]);
});

test("F14 clonar traz cada um na base da equipe ativa, avisa o que falta e, de novo, não mexe", async () => {
  assert.equal(await sabia("repos", "clonar"), 0, erros.join());
  const f = em(path.join(p, "repos/frontend")), m = em(path.join(p, "repos/mobile"));
  assert.deepEqual([f("branch", "--show-current"), m("branch", "--show-current")], ["dev-cor", "main"]);
  const t = saida.join("\n");
  assert.match(t, /mobile: a branch base develop-cor não existe no remoto: ficou na main/);
  assert.match(t, /mobile: acrescente \/repos\/mobile\/ ao \.gitignore/);
  assert.ok(!t.includes("acrescente /repos/frontend/"));
  assert.equal(await sabia("repos", "clonar", "frontend"), 0);
  assert.match(saida.join("\n"), /frontend: já está em/);
  assert.ok(!saida.join("\n").includes("mobile"));
});

test("F14 sem saber a equipe, o clone fica na branch padrão e diz", async () => {
  fs.rmSync(path.join(p, ".sabia/local/perfil.json"));
  assert.equal(await sabia("repos", "clonar", "frontend"), 0, erros.join());
  assert.equal(em(path.join(p, "repos/frontend"))("branch", "--show-current"), "main");
  assert.match(saida.join("\n"), /não deu para saber a sua equipe/);
});

test("F14 o gerador imprime a tabela e avisa a seção que falta ou sobra no sabia.md", async () => {
  const { gerarProjeto } = await import("../instalacao/agentes.mjs"), gera = () => gerarProjeto({ projeto: p, framework: path.resolve(import.meta.dirname, "../.."), gravar: true });
  const cfg = { alvos: ["opencode"], formato_spec: "kiro", elm: false, ...base(REPOS("git@x:g/f.git", "git@x:g/m.git")) };
  escrever(".sabia/config/agentes.json", cfg); escrever(".sabia/sabia.md", "# P\n\n## Equipes\n\nx\n");
  let r = gera();
  assert.match(r.texto, /Repositórios \(seção do sabia\.md\):\n\| Repositório \| Caminho/);
  assert.ok(r.avisos.some((a) => /sem a seção Repositórios/.test(a)));
  escrever(".sabia/sabia.md", "# P\n\n## Repositórios\n\nx\n");
  r = gera();
  assert.ok(!r.avisos.some((a) => /seção Repositórios/.test(a)));
  escrever(".sabia/config/agentes.json", { ...cfg, repositorios: undefined, equipes: [{ ...EQ[1], planejamento: ".sabia/planejamento" }] });
  r = gera();
  assert.ok(r.avisos.some((a) => /um repositório só: tire-a/.test(a)) && !r.texto.includes("Repositórios (seção"));
});

test("F14 o que falha não para os outros, e a pasta de outra coisa não é tocada", async () => {
  escrever("repos/frontend/meu.txt", "x");
  assert.equal(await sabia("repos", "clonar", "--equipe", "pag"), 1);
  assert.match(saida.join("\n"), /frontend: a pasta .* existe e não é um repositório git/);
  assert.match(erros.join(), /não deu em frontend/);
  assert.deepEqual(fs.readdirSync(path.join(p, "repos/frontend")), ["meu.txt"]);
  assert.equal(em(path.join(p, "repos/mobile"))("branch", "--show-current"), "develop-pag");
  // a pasta é de outro repositório: nem clonar nem atualizar
  em(path.join(p, "repos/mobile"))("remote", "set-url", "origin", front.bare);
  assert.equal(await sabia("repos", "atualizar", "mobile"), 1);
  assert.match(saida.join("\n"), /é de outro repositório/);
  for (const [a, e] of [[["clonar", "xyz"], /xyz: não é repositório do projeto \(backend, frontend, mobile\)/], [["atualizar", "backend"], /backend é o principal/]]) { assert.equal(await sabia("repos", ...a), 1); assert.match(erros.join(), e); }
});

test("F14 atualizar avança a base parada e não toca no trabalho de ninguém", async () => {
  await sabia("repos", "clonar");
  const dir = path.join(p, "repos/frontend"), f = em(dir), a = () => fs.readFileSync(path.join(dir, "a.txt"), "utf8"); autor(f);
  const atual = async () => { assert.equal(await sabia("repos", "atualizar", "frontend"), 0, saida.join() + erros); return saida.find((x) => x.startsWith("frontend:")); };
  assert.match(await atual(), /dev-cor em dia/);
  front.publica("dev-cor", "2\n");
  assert.match(await atual(), /dev-cor avançou 1 commit/);
  assert.equal(a(), "2\n");
  front.publica("dev-cor", "3\n"); fs.writeFileSync(path.join(dir, "a.txt"), "meu\n");
  assert.match(await atual(), /fica como está \(há alteração sem commit\)/);
  assert.equal(a(), "meu\n");
  f("commit", "-qam", "meu");
  assert.match(await atual(), /1 commit\(s\) por publicar e 1 novo\(s\) no remoto/);
  f("switch", "-qc", "feature/cor-ft-001");
  assert.match(await atual(), /feature\/cor-ft-001 fica como está \(não é a branch base\)/);
  assert.equal(f("show", "origin/dev-cor:a.txt"), "3");  // mas buscou
  fs.rmSync(dir, { recursive: true });
  assert.equal(await sabia("repos", "atualizar", "frontend"), 1);
  assert.match(saida.join("\n"), /rode sabia repos clonar/);
});

test("F14 o caminho desta máquina: vale no listar, no clonar e na sabia equipe, e o errado é recusado", async () => {
  const meu = path.join(raiz, "meu front");
  escrever(".sabia/local/repositorios.json", { frontend: meu });
  assert.equal(await sabia("repos", "clonar", "frontend"), 0, erros.join());
  assert.ok(fs.existsSync(path.join(meu, ".git")) && !fs.existsSync(path.join(p, "repos")));
  assert.ok(!saida.join().includes(".gitignore"));
  assert.equal(await sabia("repos", "--json"), 0);
  const r = JSON.parse(saida[0]).repositorios;
  assert.deepEqual(r.map((x) => [x.nome, x.situacao, x.local]), [["backend", "outro-remoto", false], ["frontend", "ok", true], ["mobile", "sem-pasta", false]]);
  assert.deepEqual([r[1].pasta, r[1].branch, r[1].bases], [meu, "dev-cor", { cor: "dev-cor", pag: "develop-pag" }]);
  assert.equal(await sabia("repos"), 0);
  assert.match(saida[0], /mobile\s+repos\/mobile\s+cor develop-cor · pag develop-pag\s+não está nesta máquina/);
  assert.equal(await sabia("equipe", "--json"), 0);
  const e = JSON.parse(saida[0]);
  assert.deepEqual([e.bases, e.repositorios[0]], [{ ".": "develop-cor", frontend: "dev-cor", mobile: "develop-cor" }, { nome: "frontend", caminho: "repos/frontend", pasta: meu, remoto: front.bare, branch_base: "dev-cor" }]);
  for (const [d, erro] of [[{ xyz: "/x" }, /'xyz' não está em repositorios/], [{ backend: "/x" }, /'backend' é o principal/], ["{", /repositorios\.json/]]) { escrever(".sabia/local/repositorios.json", d); assert.equal(await sabia("repos"), 1); assert.match(erros.join(), erro); }
});

test("F14 sem a chave, um repositório só: os comandos dizem, e nada mais muda", async () => {
  escrever(".sabia/config/agentes.json", { equipes: [{ ...EQ[1], planejamento: ".sabia/planejamento" }] });
  for (const c of [[], ["clonar"], ["atualizar"]]) { assert.equal(await sabia("repos", ...c), 0, erros.join()); assert.match(saida.join(), /um repositório só/); }
  assert.equal(await sabia("equipe", "--json"), 0);
  assert.ok(!("repositorios" in JSON.parse(saida[0])));
  assert.deepEqual(lerRepositorios({}), []);
});

test("F16 as colunas de Comandos: cada uma diz o repositório e o comando leva o caminho dele; com um só, nada a conferir", () => {
  const cfg = base(REPOS("git@x:g/f.git", "git@x:g/m.git"));
  const md = (cab, ...ls) => `# P\n\n## Comandos\n\nx\n\n| Ação | ${cab} |\n|---|---|---|\n${ls.map((l) => `| ${l} |\n`).join("")}\n## Verificação de aceite\n\n| Item | \`frontend\` |\n|---|---|\n| Executar | \`npm start\` |\n| URL de teste | \`http://localhost:4200\` |\n\n## Sustentação\n`;
  const ok = md("`backend` | `frontend/web` | `mobile`", "Testes | `mvn test` | `npm --prefix repos/frontend/web test` | `make -C repos/mobile test`", "Lint | — | — | —");
  assert.deepEqual(conferirComandos(ok, cfg), [".sabia/sabia.md, Verificação de aceite: Executar de frontend não leva o caminho repos/frontend: todo comando roda da raiz do principal"]);
  const ruim = conferirComandos(md("`api` | `frontend`", "Testes | `mvn test` | `npm test`"), cfg).join("\n");
  assert.match(ruim, /a coluna api não diz o repositório: use <repositório> ou <repositório>\/<módulo> \(backend, frontend, mobile\)/);
  assert.match(ruim, /sem a coluna de mobile/);
  assert.match(ruim, /Testes de frontend não leva o caminho repos\/frontend/);
  assert.deepEqual(conferirComandos(ruim, { equipes: EQ }), []);
});

test("F16 o arquivo visto da raiz do repositório dele; no principal, nada", () => {
  const repos = lerRepositorios(base(REPOS("git@x:g/f.git", "git@x:g/m.git")), p), de = (a) => noRepositorio(repos, path.resolve(p, a));
  assert.deepEqual([de("repos/frontend/src/a.ts")?.repositorio.nome, de("repos/frontend/src/a.ts")?.caminho], ["frontend", "src/a.ts"]);
  assert.deepEqual([de("src/a.java"), de("repos/frontend-x/a"), de("repos")], [null, null, null]);
});

test("F16 a detecção do toolkit é em cada repositório, e a do principal não entra nos outros", async () => {
  escrever("package.json", "{}");
  escrever("repos/frontend/package.json", '{"dependencies":{"react":"19"}}');
  escrever("repos/mobile/app/pom.xml", "<project/>");
  const indice = path.join(raiz, "indice"); fs.mkdirSync(indice);
  const tk = (nome, arquivo, contem) => ({ nome, versao: "1.0.0", descricao: nome, deteccao: { arquivos: [arquivo], ...(contem ? { contem } : {}) }, fonte: { caminho: `./${nome}` } });
  fs.writeFileSync(path.join(indice, "index.json"), JSON.stringify({ nome: "idx", toolkits: [tk("x-web", "package.json", ["react"]), tk("x-java", "pom.xml"), tk("x-go", "go.mod"), tk("x-node", "package.json")] }));
  const cwd = process.cwd();
  try {
    process.chdir(p); saida = []; erros = [];
    assert.equal(await main(["toolkits", "listar", "--json", "--indice", indice]), 0, erros.join());
  } finally { process.chdir(cwd); }
  const r = Object.fromEntries(JSON.parse(saida.at(-1)).map((x) => [x.nome, [x.detectado, x.detectado_em]]));
  assert.deepEqual([r["x-web"], r["x-java"], r["x-go"], r["x-node"]], [[true, ["frontend"]], [true, ["mobile"]], [false, undefined], [true, ["backend", "frontend"]]]);
});

test("F17 um MR por repositório: o item só conta como mesclado com todos, e o aviso diz qual falta", () => {
  const antes = [process.env.GITLAB_API_URL, process.env.GITLAB_API_TOKEN];
  const cfg = base([{ nome: "backend", caminho: ".", remoto: "git@gl.exemplo:time/backend.git", principal: true }, { nome: "frontend", caminho: "repos/frontend", remoto: "git@gl.exemplo:time/frontend.git" }, { nome: "mobile", caminho: "repos/mobile", remoto: "git@gl.exemplo:time/mobile.git" }], [{ sigla: "cor", nome: "Cor", planejamento: ".sabia/planejamento", branch_base: "develop-cor" }]);
  escrever(".sabia/config/agentes.json", cfg);
  const linha = (id, st = "em-andamento") => `| ${id} | T | fatia | ${st} | — | P | — | — | ana |`;
  escrever(".sabia/planejamento/backlog.md", ["# B", "", "| id | título | tipo | status | prioridade | tamanho | pai | obs | responsável |", "|---|---|---|---|---|---|---|---|---|", linha("COR-FT-001"), linha("COR-FT-002"), linha("COR-FT-003", "concluida"), ""].join("\n"));
  // a worktree do principal fica dentro da pasta do item, ao lado da do frontend
  const status = (mais = { estado: "aberto" }) => JSON.stringify({ id: "cor-ft-001", titulo: "x", fase: "pr-aberto", mr: { iid: 5, url: "https://gl/b/5" }, repositorios: [
    { nome: "backend", principal: true, branch: "feature/cor-ft-001-x", iid: 5, url: "https://gl/b/5", ...mais }, { nome: "frontend", branch: "feature/cor-ft-001-x", iid: 9, url: "https://gl/f/9", ...mais }] });
  escrever(".sabia/local/wt/cor-ft-001/backend/.sabia/planejamento/fatias/cor-ft-001-x/status.json", status());
  escrever(".sabia/local/wt/cor-ft-001/backend/.kiro/specs/cor-ft-001-x/tasks.md", "");
  escrever(".sabia/local/wt/cor-ft-001/frontend/a.ts", "");
  const mr = (iid, id, mais = {}) => ({ iid, title: "T", source_branch: `feature/${id}-x`, web_url: `https://gl/${iid}`, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-09T12:00:00Z", ...mais });
  let gl = {}, pedidos = [];
  const exec = (c, a, o = {}) => {
    if (c !== "curl") return real(c, a, o);
    const rota = decodeURIComponent(a.at(-1)).replace("https://gl.exemplo/api/v4/projects/", ""), [, proj, resto] = rota.match(/^time\/(\w+)\/merge_requests(.*)$/) ?? [];
    pedidos.push(proj);
    const d = gl[proj] ?? {}, r = /state=opened/.test(resto) ? d.abertos ?? [] : /state=merged/.test(resto) ? d.mesclados ?? [] : d.um?.[resto.slice(1)];
    return r ? { status: 0, stdout: JSON.stringify(r) } : { status: 22, stderr: "404" };
  };
  em(p)("remote", "add", "origin", "git@gl.exemplo:time/backend.git");
  const ver = () => { pedidos = []; return Object.fromEntries(statusDoProjeto({ projeto: p, exec, agora: new Date("2026-11-10T12:00:00Z") }).quadro.itens.map((c) => [c.id, c])); };
  const feito = (dia) => ({ state: "merged", merged_at: `${dia}T10:00:00Z` });
  try {
    process.env.GITLAB_API_URL = "https://gl.exemplo"; process.env.GITLAB_API_TOKEN = "t";
    gl = { backend: { mesclados: [mr(5, "cor-ft-001", feito("2026-11-08"))] }, frontend: { abertos: [mr(9, "cor-ft-001")] }, mobile: {} };
    let c = ver()["COR-FT-001"];
    assert.deepEqual(c.mrs.map((x) => [x.repositorio, x.principal, x.iid, x.estado, x.em]), [["backend", true, 5, "mesclado", "2026-11-08"], ["frontend", false, 9, "aberto", null]]);
    assert.deepEqual([c.mesclado, c.coluna], [null, "pr-aberto"]);
    assert.ok(c.avisos.some((a) => a.tipo === "mr-parcial" && a.mensagem === "1 de 2 MRs mesclados: falta frontend !9 (aberto)"), JSON.stringify(c.avisos));
    assert.ok(c.avisos.some((a) => a.mensagem.startsWith("MR frontend !9 parado: sem atualização há 1 dia")));
    // F18 a página do item: uma linha por MR com o estado, e o autor é o do MR aberto, em qualquer repositório
    gl.frontend.abertos[0].author = { username: "bia" };
    const d = itemDoProjeto({ projeto: p, id: "COR-FT-001", exec, agora: new Date("2026-11-10T12:00:00Z"), usuario: null }), html = paginaItem(d);
    assert.match(html, /<dt>MRs<\/dt><dd>1 de 2 mesclados<\/dd><dt>MR backend<\/dt><dd><a href="https:\/\/gl\/5"[^>]*>!5<\/a> · mesclado em 08\/11<\/dd><dt>MR frontend<\/dt><dd><a href="https:\/\/gl\/9"[^>]*>!9<\/a> · aberto<\/dd>/);
    assert.equal(d.item.mrs[1].autor, "bia");
    // o último entrou há tempo, fora da lista dos recentes: lido pelo número; a data é a do último merge
    gl.frontend = { um: { 9: mr(9, "cor-ft-001", feito("2026-11-09")) } };
    c = ver()["COR-FT-001"];
    assert.deepEqual([c.mesclado, c.coluna, c.falta], [{ iid: 5, url: "https://gl/5", em: "2026-11-09", origem: "gitlab" }, "encerramento", ["concluir o item: 2 MRs mesclados (sa-desenvolver.encerrar)"]]);
    // fechado sem merge não conta
    gl.frontend = { um: { 9: mr(9, "cor-ft-001", { state: "closed" }) } };
    assert.match(ver()["COR-FT-001"].avisos.map((a) => a.mensagem).join(), /falta frontend !9 \(fechado\)/);
    // o trivial não tem status.json: o MR da branch em qualquer repositório; o dos outros itens não entra
    gl.mobile = { mesclados: [mr(3, "cor-ft-002", feito("2026-11-07")), mr(4, "pag-ft-002", feito("2026-11-07"))] };
    c = ver()["COR-FT-002"];
    assert.deepEqual([c.mrs.map((x) => [x.repositorio, x.iid]), c.mesclado.em], [[["mobile", 3]], "2026-11-07"]);
    assert.ok(pedidos.length <= 8, `cada projeto é lido uma vez: ${pedidos}`);
    // sem o GitLab, vale o Estado gravado
    delete process.env.GITLAB_API_TOKEN;
    assert.equal(ver()["COR-FT-001"].mesclado, null);
    escrever(".sabia/local/wt/cor-ft-001/backend/.sabia/planejamento/fatias/cor-ft-001-x/status.json", status({ estado: "mesclado", mesclado_em: "2026-11-09" }));
    assert.deepEqual(ver()["COR-FT-001"].mesclado, { iid: 5, url: "https://gl/b/5", em: "2026-11-09", origem: "status" });
    assert.deepEqual(pastasDaSpec(p, "COR-FT-001"), [{ pasta: ".sabia/local/wt/cor-ft-001/backend/.kiro/specs/cor-ft-001-x", origem: "worktree" }]);
  } finally { ["GITLAB_API_URL", "GITLAB_API_TOKEN"].forEach((k, i) => { if (antes[i] === undefined) delete process.env[k]; else process.env[k] = antes[i]; }); }
});
