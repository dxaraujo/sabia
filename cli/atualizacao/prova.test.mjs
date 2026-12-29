// node --test   (nesta pasta) — prova do núcleo de ponta a ponta, só com fixtures sintéticas: o framework deste
// repositório (o que vem com o CLI) instalado e compilado num projeto, para os dois alvos, os toolkits instalados, os agentes gerados pelo gerador do CLI
// (o de verdade, sobre a instalação) e a rota e o grafo dos fluxos no projeto.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { gerarProjeto } from "../instalacao/agentes.mjs";
import { atualizar } from "../comandos/atualizar.mjs";
import { ctx } from "../comandos/contexto.mjs";
import { instalar } from "../comandos/instalar.mjs";
import { rota, rotaFluxo } from "../comandos/rota.mjs";
import { baixarToolkit } from "../comandos/toolkits/guardados.mjs";
import { main } from "../sabia.mjs";
import { AVISO_LINKS } from "../instalacao/links.mjs";
import { carregar, LINHA_MARCADOR, MARCADOR } from "../instalacao/fonte.mjs";
import { grafoAscii } from "../instalacao/grafo.mjs";
import { copiaDe } from "../instalacao/override.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const VERSAO_FW = JSON.parse(fs.readFileSync(path.join(REPO, "plugin.json"), "utf8")).version;  // o projeto configurado com o Sabiá deste repositório
let raiz, home, falhaInstalar = null;
const base = () => path.join(raiz, "base");  // o projeto onde o npx sabia instalar roda de verdade

const fm = (d) => `---\n${JSON.stringify(d)}\n---\n`;
const sha12 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);

function escrever(base, arquivos) {
  for (const [f, c] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true });
    fs.writeFileSync(path.join(base, f), typeof c === "string" ? c : JSON.stringify(c));
  }
  return base;
}

/** O toolkit sintético "casa": HF → a skill casa, com o fluxo e o template do tipo como arquivos da pasta, e um item de critério de revisão. */
const casa = () => escrever(path.join(raiz, "fontes/casa"), {
  "toolkit.json": { nome: "casa", versao: "1.0.0", descricao: "toolkit fictício de especificação", autor: { nome: "Ana Exemplo", area: "Equipe Alfa" },
    "tipos-de-projeto": ["backend", "frontend"], skills: [{ caminho: "skills/casa/SKILL.md", papeis: ["especificador"] }],
    tipos: { HF: { skill: "skills/casa/SKILL.md", fluxo: "fluxo/fluxo-hf.md", template: "template/template-hf.md" } },
    criterios_revisao: [{ id: "EX1", tipo: "HF", verificacao: "Toda HF cita a tela de origem", severidade: "IMPORTANTE" }], requer: { sabia: "2.1.0" } },
  "skills/casa/SKILL.md": "---\nname: casa\ndescription: HF da casa\n---\n# casa — histórias\n\nSiga o fluxo e o template do tipo.\n",
  "fluxo/fluxo-hf.md": "# Fluxo HF\n\nEscreva as HF e confira.\n",
  "template/template-hf.md": "# Padrão HF\n",
});

/** O toolkit sintético "batch-alfa": a tarefa de job no passo sa-desenvolver.codificar.tarefa. */
const batchAlfa = () => escrever(path.join(raiz, "fontes/batch-alfa"), {
  "toolkit.json": { nome: "batch-alfa", versao: "1.0.0", descricao: "toolkit fictício de jobs", autor: { nome: "Beto Exemplo", area: "Equipe Beta" },
    "tipos-de-projeto": ["batch"], skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"],
      passo: { passo: "sa-desenvolver.codificar.tarefa", para: "tarefa de job", arquivos: ["**/*JobConfig.java"] } }] },
  "skills/batch/SKILL.md": "---\nname: batch\ndescription: jobs\n---\n# batch\n",
});

/** Um projeto sintético: o sabia.md (as linhas que o fluxo lê; elm = as linhas da seção ELM), o agentes.json e os extras. */
function projeto(nome, { tipos, elm = {}, toolkits = {}, passos = [] }, extra = {}) {
  const linhas = Object.entries(elm).map(([k, v]) => `| ${k} | \`${v}\` |\n`).join("");
  // o Sabiá instalado como no projeto base: as skills compiladas e o registro (o framework vem com o CLI)
  for (const f of [".agents/skills", ".sabia/instalacao.json"]) fs.cpSync(path.join(base(), f), path.join(raiz, nome, f), { recursive: true });
  return escrever(path.join(raiz, nome), {
    ".sabia/sabia.md": `# Sabiá — ${nome}\n\n## Projeto\n\n| Item | Valor |\n|---|---|\n| Tipos · stack · módulos | \`${tipos}\` |\n\n## ELM\n\n| Item | Valor |\n|---|---|\n${linhas}`,
    ".sabia/config/agentes.json": { sabia: VERSAO_FW, alvos: ["kiro", "opencode"], formato_spec: "kiro",
      equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], prefixo_branch: { fatia: "", bug: "", urgente: "" }, glossario: ".sabia/glossario.md", adr: "docs/adr", elm: false, toolkits, passos, agentes: {} },
    ...extra,
  });
}

/** Põe no projeto o toolkit baixado, como o `sabia toolkits instalar`, com as skills na pasta dele. */
const porToolkit = (proj, nome) => fs.cpSync(path.join(home, ".sabia/toolkits", nome, "1.0.0"), path.join(proj, ".sabia/toolkits", nome), { recursive: true });

/** O gerador de verdade, sobre o framework que vem com o CLI; devolve a saída (o resumo e as tabelas). `avisos`: os que se espera. */
function gerar(proj, avisos = []) {
  const { texto } = gerarProjeto({ projeto: proj, gravar: true });
  assert.deepEqual(texto.split("\n").filter((l) => l.startsWith("aviso:")), avisos.map((a) => `aviso: ${a}`));
  return texto;
}

const agenteKiro = (proj, n) => JSON.parse(fs.readFileSync(path.join(proj, ".kiro/agents", `${n}.json`), "utf8"));
const agenteOpencode = (proj, n) => fs.readFileSync(path.join(proj, ".opencode/agents", `${n}.md`), "utf8");
const ordem = (rota) => [...rota.matchAll(/│ (\d+ [a-z0-9-]+)/g)].map((x) => x[1]);

before(async () => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-prova-"));
  home = path.join(raiz, "home");
  fs.mkdirSync(home);
  process.env.HOME = process.env.USERPROFILE = home;
  ctx.log = () => {};
  ctx.tela = { ...Object.fromEntries(["abrir", "fechar", "passo", "ok", "aviso", "marca", "nota", "cancelar"].map((k) => [k, () => {}])), esperar: (t, fn) => fn() };
  ctx.exec = () => ({ status: 0, stdout: "", stderr: "" });
  fs.mkdirSync(base());
  try {
    await instalar({ projeto: base(), alvo: "opencode,kiro", sim: true });  // sem --fonte: o framework que vem com o CLI
    await baixarToolkit(casa(), {});
    await baixarToolkit(batchAlfa(), {});
  } catch (e) { falhaInstalar = e; }
});

after(() => fs.rmSync(raiz, { recursive: true, force: true }));

test("prova: o framework compilado no projeto tem o catálogo e o grafo de cada fluxo igual ao da definição do fluxo, e os MCPs dos dois alvos", () => {
  assert.ifError(falhaInstalar);
  const m = carregar(REPO);
  const mcp = JSON.parse(fs.readFileSync(path.join(REPO, "mcp.json"), "utf8")).mcpServers;
  const kiro = JSON.parse(fs.readFileSync(path.join(base(), ".kiro/settings/mcp.json"), "utf8")).mcpServers;
  const oc = JSON.parse(fs.readFileSync(path.join(base(), "opencode.json"), "utf8")).mcp.servers;
  for (const [n, sv] of Object.entries(mcp)) {
    assert.deepEqual(kiro[n].args, sv.args, n);
    assert.deepEqual(oc[n].command, [sv.command, ...sv.args], n);
  }
  // nada do Sabiá fora das skills (sem .sabia/framework), e todo link resolve a partir do arquivo que o tem, como em
  // Markdown (no SKILL.md, references/… e ../<skill>/…); o arquivo de references/ com link traz o aviso no topo
  assert.ok(!fs.existsSync(path.join(base(), ".sabia/framework")));
  const md = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? md(path.join(d, e.name)) : e.name.endsWith(".md") ? [path.join(d, e.name)] : []));
  const dirSkills = path.join(base(), ".agents/skills");
  let links = 0;
  for (const sk of fs.readdirSync(dirSkills)) {
    assert.ok(fs.existsSync(path.join(dirSkills, sk, "SKILL.md")), sk);
    for (const f of md(path.join(dirSkills, sk))) {
      const texto = fs.readFileSync(f, "utf8");
      assert.doesNotMatch(texto, /\]\(~\/|\]\(\.sabia\/framework|\]\(\.agents\/skills/, f);
      const semCodigo = texto.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");  // exemplos não são links
      for (const [, alvo] of semCodigo.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(https?:|mailto:|#)/.test(alvo) || alvo.includes("<")) continue;
        links++;
        assert.ok(fs.existsSync(path.resolve(path.dirname(f), decodeURI(alvo.split("#")[0]))), `${path.relative(dirSkills, f)}: ${alvo}`);
      }
      if (path.dirname(f) !== path.join(dirSkills, sk) && /\]\((\.\.\/|[\w-]+\.md)/.test(semCodigo))
        assert.ok(texto.split("\n").slice(0, 3).includes(AVISO_LINKS), `${path.relative(dirSkills, f)}: sem o aviso dos links`);
    }
  }
  assert.ok(links > 1000, `só ${links} links`);
  for (const [alvo, skills] of [["projeto", path.join(base(), ".agents/skills")]]) {
    for (const q of Object.keys(m.fluxos)) {
      const [sk, fl] = q.split(".");
      assert.ok(fs.readFileSync(path.join(skills, sk, "references", fl, "grafo.md"), "utf8").includes(grafoAscii(m.fluxos[q])), `${alvo} ${q}`);
    }
    const tipos = fs.readFileSync(path.join(skills, "sabia/references/tipos.md"), "utf8");
    for (const sg of ["HF", "UC", "REG", "MSG", "GL", "EL", "RF", "RNF", "ET", "CT", "ATA"]) assert.match(tipos, new RegExp(`^\\| \`${sg}\` \\|`, "m"), `${alvo} ${sg}`);
    assert.match(tipos, /`MSG` → `GL` → `REG` → `UC` → `EL` → `HF` → `RF` → `RNF` → `ET`/);
    assert.ok(!tipos.includes("(pendente)"), alvo);
  }
});

test("prova front+back: o toolkit casa (HF ⇢ skill casa) com o override do projeto num passo do Sabiá, gerado e na rota", () => {
  assert.ifError(falhaInstalar);
  const fonte = path.join(REPO, "fluxo/sa-prd/prd/passos/entender.md");
  const sha = sha12(fonte);
  const proj = projeto("loja", { tipos: "backend, frontend", toolkits: { casa: { pasta: ".sabia/toolkits/casa", versao: "1.0.0" } },
    elm: { "ET as-built": "sim", "REG com dados técnicos": "sim", Telas: "sim" } },
  { ".sabia/fluxo/sa-prd/prd/passos/entender.md": fm({ base: sha }) + "## Entrada\n\nO pedido, com as telas do protótipo aprovado.\n" });
  porToolkit(proj, "casa");
  gerar(proj);
  // o especificador: a linha do tipo, a skill do toolkit como veio (nada compilado) e o passo do projeto
  const tk = ".sabia/toolkits/casa";
  const e = agenteOpencode(proj, "sa-especificador");
  assert.ok(e.includes(`no passo \`sa-prd.prd.escrever\`, HF → carregue a skill \`casa\` e siga \`${tk}/fluxo/fluxo-hf.md\` com o template \`${tk}/template/template-hf.md\``));
  assert.ok(e.includes("Fluxo `sa-prd.prd`:\n- passo `entender`: leia `.sabia/fluxo/sa-prd/prd/passos/entender.md`"));
  assert.ok(agenteKiro(proj, "sa-especificador").prompt.includes(`${tk}/fluxo/fluxo-hf.md`));
  assert.ok(!fs.existsSync(path.join(home, ".sabia/compilado-toolkits")));
  assert.equal(fs.readFileSync(path.join(home, ".sabia/toolkits/casa/1.0.0/skills/casa/SKILL.md"), "utf8"), fs.readFileSync(path.join(raiz, "fontes/casa/skills/casa/SKILL.md"), "utf8"));
  assert.ok(agenteKiro(proj, "sa-desenvolvedor").prompt.includes("Na revisão (`sa-revisar.revisar`), os itens de critério de revisão dos toolkits"));
  assert.ok(agenteKiro(proj, "sa-desenvolvedor").prompt.includes("`EX1` (HF) IMPORTANTE — Toda HF cita a tela de origem (toolkit `casa`)"));
  // a rota: o passo do projeto (com a base do Sabiá) e o desvio por tipo no sa-prd.prd e em requisitos/
  const o = { projeto: proj };
  const prd = rotaFluxo("sa-prd.prd", o);
  assert.match(prd, /^tipo ⇢ +escrever: HF +→ skill casa \(fluxo\/fluxo-hf\.md\) +toolkit casa 1\.0\.0$/m);
  assert.match(prd, /│ \d+ escrever ⇢ +│──▶ ⇢ tipo HF → skill casa \(fluxo\/fluxo-hf\.md\) \(toolkit casa 1\.0\.0\)\n.*┘ {4}⇢ por tipo: HF, UC, REG, MSG, EL, RF, RNF\n/);
  assert.match(prd, new RegExp(`│ \\d+ entender +│──▶ origem: projeto \\(base ${sha}\\)`));
  assert.match(rotaFluxo("sa-especificar.elm", o), /│ \d+ editar ⇢ +│──▶ ⇢ tipo HF → skill casa/);
  assert.match(rotaFluxo("sa-especificar.reuniao", o), /│ \d+ escrever ⇢ +│──▶ ⇢ por tipo: ATA\n/);
});

test("prova customizar: o sabia skills copiar grava passo e templates com a base do framework e os links da cópia resolvendo", () => {
  assert.ifError(falhaInstalar);
  const proj = projeto("custom", { tipos: "backend" });
  const copias = [
    ["sa-elm.item.ib", ".sabia/fluxo/sa-elm/item/passos/ib.md", "fluxo/sa-elm/item/passos/ib.md"],
    ["sa-refinar/ficha.md", ".sabia/template/sa-refinar/ficha.md", "template/sa-refinar/ficha.md"],
    ["requisitos/template-hf.md", ".sabia/template/requisitos/template-hf.md", "template/requisitos/template-hf.md"],
  ];
  for (const [id, rel, fonte] of copias) {
    assert.equal(copiaDe(id, { projeto: proj }), rel);
    const f = path.join(proj, rel), texto = fs.readFileSync(f, "utf8");
    assert.ok(texto.startsWith(fm({ base: sha12(path.join(REPO, fonte)) })), rel);
    assert.ok(texto.includes(AVISO_LINKS), rel);
    const semCodigo = texto.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    let links = 0;
    for (const [, alvo] of semCodigo.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(alvo) || alvo.includes("<")) continue;
      links++;
      assert.ok(fs.existsSync(path.resolve(path.dirname(f), alvo.split("#")[0])), `${rel}: ${alvo}`);
    }
    assert.ok(links > 0, `${rel} sem link`);
    assert.throws(() => copiaDe(id, { projeto: proj }), /já existe/);  // a cópia que existe fica
  }
  assert.match(fs.readFileSync(path.join(proj, ".sabia/fluxo/sa-elm/item/passos/ib.md"), "utf8"), /\]\(\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.agents\/skills\/sa-elm\/references\/pontos\.md\)/);
  gerar(proj);  // o gerador aceita as cópias: a base é a do framework
  const dono = fs.readdirSync(path.join(proj, ".opencode/agents")).filter((n) => fs.readFileSync(path.join(proj, ".opencode/agents", n), "utf8").includes("- passo `ib`: leia `.sabia/fluxo/sa-elm/item/passos/ib.md`"));
  assert.equal(dono.length, 1, "o agente dono do sa-elm.item lê a cópia");
});

test("prova batch: o desvio do batch-alfa na tarefa de job, gerado nos dois alvos, sem tipo de toolkit", () => {
  assert.ifError(falhaInstalar);
  const proj = projeto("lote", { tipos: "batch",
    toolkits: { "batch-alfa": { pasta: ".sabia/toolkits/batch-alfa", versao: "1.0.0" } },
    passos: [{ passo: "sa-desenvolver.codificar.tarefa", toolkit: "batch-alfa", skill: "skills/batch/SKILL.md" }] });
  porToolkit(proj, "batch-alfa");
  const saida = gerar(proj);
  const d = agenteOpencode(proj, "sa-desenvolvedor");
  assert.ok(d.includes("`tarefa de job` (arquivos `**/*JobConfig.java`) → carregue a skill `batch` e faça o passo por ela"));
  assert.ok(agenteKiro(proj, "sa-desenvolvedor").resources.includes("skill://.sabia/toolkits/batch-alfa/skills/batch/SKILL.md"));
  assert.deepEqual(fs.readdirSync(path.join(proj, ".kiro/agents")).sort(), ["sa-desenvolvedor.json", "sa-especificador.json"]);
  assert.ok(!agenteKiro(proj, "sa-especificador").prompt.includes("Tipos com skill de toolkit"));
  assert.doesNotMatch(saida, /Tipos com skill de toolkit/);
  // a rota de um arquivo de job: o desvio, o dono com os agentes gerados e o motivo
  const r = rota(path.join(proj, "src/main/java/x/ImportarPedidosJobConfig.java"), { projeto: proj });
  assert.match(r, /^dono +sa-desenvolvedor +\.opencode\/agents\/sa-desenvolvedor\.md, \.kiro\/agents\/sa-desenvolvedor\.json$/m);
  assert.match(r, /^desvio +skill batch +toolkit batch-alfa 1\.0\.0$/m);
  assert.match(r, /^motivo +casou \*\*\/\*JobConfig\.java$/m);
  assert.match(rota(path.join(proj, "src/main/java/x/PedidoDto.java"), { projeto: proj }), /^desvio +— fluxo padrão/m);
  // sem toolkit de tipo, o sa-prd.prd fica todo do Sabiá (o ⇢ é só o gancho)
  const prd = rotaFluxo("sa-prd.prd", { projeto: proj });
  assert.doesNotMatch(prd, /^tipo ⇢/m);
  assert.doesNotMatch(prd, /⇢ tipo HF/);
});

test("prova F01: um regex de id de item só, o do equipes.mjs (regra 2 do plano do Sabiá 3)", () => {
  const dir = path.join(REPO, "cli"), modulos = fs.readdirSync(dir, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && !/^(node_modules|framework|atualizacao)\//.test(f) && f !== "projeto/equipes.mjs");
  // o padrão de id de item que cada módulo escrevia à mão; o de artefato de requisito (`<sigla>-<id>` da ficha) fica
  const ID_A_MAO = /\[A-Z(?:a-z)?\]\{2,3\}\)?-\(?\\d/;
  const fora = modulos
    .flatMap((f) => fs.readFileSync(path.join(dir, f), "utf8").split("\n").map((l, i) => [f, i + 1, l]).filter(([, , l]) => ID_A_MAO.test(l)).map(([f, n]) => `${f}:${n}`));
  assert.deepEqual(fora, []);
});

test("prova M1: o projeto do Sabiá 2 → sabia atualizar --sigla pab → a equipe, os ids trocados, o próximo id e os agentes sem regras finas", async () => {
  const { preparar } = await import("../acoes/catalogo.mjs");
  const real = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  const p = escrever(path.join(raiz, "m1"), {
    ".sabia/config/agentes.json": { produto: ".sabia/planejamento", branch_base: "develop", alvos: ["kiro", "opencode"], formato_spec: "kiro", adr: "docs/adr", elm: false },
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| FT-031 | Bloquear | fatia | nova | | | | | ana | | | | 2026-10-02 | |\n",
    ".sabia/planejamento/equipe.json": { membros: [{ usuario: "ana", nome: "Ana", desenvolvedor: true, produto: true }] },
    ".sabia/planejamento/fatias/FT-031-bloquear.json": JSON.stringify({ id: "FT-031", titulo: "Bloquear", pedido: "x", tipo: "fatia" }),
    "docs/adr/0001-filas.md": "# 0001\n",
  });
  const git = (...a) => { const r = real("git", ["-C", p, ...a]); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git("init", "-q", "-b", "develop"); git("-c", "user.email=a@x", "-c", "user.name=A", "add", "."); git("-c", "user.email=a@x", "-c", "user.name=A", "commit", "-qm", "feat(FT-031): bloquear");
  const antes = ctx.exec;
  ctx.exec = real;
  try {
    // o Sabiá 2 é recusado pelos comandos do projeto, menos pelo que instala e atualiza
    assert.equal(await main(["status", "--projeto", p]), 1);
    await instalar({ projeto: p, alvo: "opencode,kiro", sim: true, semMcp: true });
    await atualizar({ projeto: p, sim: true, sigla: "pab", semMcp: true });
  } finally { ctx.exec = antes; }
  const cfg = JSON.parse(fs.readFileSync(path.join(p, ".sabia/config/agentes.json"), "utf8"));
  assert.deepEqual([cfg.equipes[0].sigla, cfg.ids_com_sigla, cfg.adr], ["pab", undefined, ".sabia/adr"]);
  // os ids ganham a sigla nos arquivos; o histórico fica, e o atualizar não roda push nem reescrita
  assert.deepEqual([fs.readdirSync(path.join(p, ".sabia/adr")), git("log", "--format=%s").trim().split("\n").at(-1)], [["pab-0001-filas.md"], "feat(FT-031): bloquear"]);
  assert.deepEqual(fs.readdirSync(path.join(p, ".sabia/planejamento/fatias")), ["pab-ft-031-bloquear"]);
  const codigo = ["sabia.mjs", "atualizacao/sabia2.mjs", "atualizacao/ids.mjs"].map((f) => fs.readFileSync(path.join(REPO, "cli", f), "utf8")).join("\n");
  assert.ok(!/exec\([^)]*"(?:push|filter-repo|filter-branch|rebase)"/.test(codigo));
  // o id novo nasce com a sigla, continuando a série; os agentes saem sem regras finas
  assert.equal(preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { usuario: { usuario: "ana", produto: true }, agora: new Date("2026-12-17") }).id, "pab-ft-032");
  gerarProjeto({ projeto: p, gravar: true });
  const dev = fs.readFileSync(path.join(p, ".opencode/agents/sa-desenvolvedor.md"), "utf8");
  assert.ok(!/"bash"|"webfetch"|"doom_loop"/.test(dev));
  assert.equal(await main(["rota", "--mapa", "--projeto", p]), 0);
  // o projeto inteiro no formato de hoje: o status o lê, e atualizar de novo não muda nada
  assert.equal(await main(["status", "--projeto", p]), 0);
  git("add", "-A"); git("-c", "user.email=a@x", "-c", "user.name=A", "commit", "-qm", "sabia 3");
  ctx.exec = real;
  try { await atualizar({ projeto: p, sim: true, semMcp: true }); } finally { ctx.exec = antes; }
  assert.equal(git("status", "--porcelain"), "");
});

test("prova F07: nenhum `.sabia/planejamento` literal fora do equipes.mjs (regra 1 do plano do Sabiá 3)", () => {
  const dir = path.join(REPO, "cli"), modulos = fs.readdirSync(dir, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && !/^(node_modules|framework|atualizacao)\//.test(f) && f !== "projeto/equipes.mjs");
  const fora = modulos
    .flatMap((f) => fs.readFileSync(path.join(dir, f), "utf8").split("\n").map((l, i) => [f, i + 1, l]).filter(([, , l]) => l.includes(".sabia/planejamento")).map(([f, n]) => `${f}:${n}`));
  assert.deepEqual(fora, []);
});

test("prova F08: nas skills instaladas, quem cita <planejamento> diz uma vez como achar a pasta, e o passo do commit confere a equipe", () => {
  assert.ifError(falhaInstalar);
  const dir = path.join(base(), ".agents/skills");
  const citam = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".md") && !f.split(path.sep).includes("assets")).map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]).filter(([, t]) => t.includes(MARCADOR));
  assert.ok(citam.length > 50, String(citam.length));
  for (const [f, t] of citam) assert.equal(t.split(LINHA_MARCADOR).length, 2, f);
  const commit = fs.readFileSync(path.join(dir, "sa-refinar/references/detalhar/commit-na-branch-base.md"), "utf8");
  for (const x of ["npx sabia equipe", "npx sabia gravar preparar", "npx sabia gravar commit", "npx sabia gravar publicar", "npx sabia gravar voltar"]) assert.ok(commit.replace(/\s+/g, " ").includes(x), x);  // a equipe, a integração e o rebase: gravar.test.mjs
});

test("prova F09: quem lê as Regras aprendidas lê as da equipe e as do repositório, e a retrospectiva grava só as da equipe", () => {
  assert.ifError(falhaInstalar);
  const ler = (f) => fs.readFileSync(path.join(base(), ".agents/skills", f), "utf8").replace(/\s+/g, " ");
  for (const f of ["sa-plano/references/plano/ler.md", "sa-revisar/references/revisar/escopo.md", "sa-desenvolver/references/codificar/ler.md", "sa-status/references/licoes-aprendidas/cruzar.md"])
    for (const x of ["<planejamento>/regras-aprendidas.md", "do repositório", "sabia.md"]) assert.ok(ler(f).includes(x), `${f}: ${x}`);
  assert.match(ler("sa-planejamento/references/retrospectiva/gravar.md"), /`<planejamento>\/regras-aprendidas\.md` \(o `\.sabia\/sabia\.md` não muda\)/);
  const r = gerarProjeto({ projeto: escrever(path.join(raiz, "f09"), { ".sabia/config/agentes.json": { alvos: ["opencode"], formato_spec: "kiro", elm: false, equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }] } }), framework: REPO });
  assert.match(r.texto, /Equipes \(seção do sabia\.md\):\n\| Sigla [^\n]*\n[^\n]*\n\| `pab` \| PAB \|/);
});
