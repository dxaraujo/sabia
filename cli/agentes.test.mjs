// node --test agentes.test.mjs   (nesta pasta) — o gerador de agentes (agentes.mjs), porte dos testes do gerar_agentes.py.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as g from "./agentes.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");  // a fonte do framework (fluxo/, template/, plugin.json)
const ASSETS = path.join(REPO, "skills/sa-setup/assets/agents");
const PERFIS = JSON.parse(fs.readFileSync(path.join(ASSETS, "catalogo.json"), "utf8"));
const NOMES = Object.keys(PERFIS.agentes);
const ELM = { pa: "alfa", bundle: "docs/elm/alfa" };
const SABIA_MD = "# Sabiá — teste\n\n## Verificação de aceite\n\n| Item | `api` | `web` |\n|---|---|---|\n"
  + "| Executar | `mvn spring-boot:run` | `npm start` |\n| URL de teste | `http://localhost:8080` | `<url — nunca a de produção | não se aplica>` |\n";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const subconjunto = (a, b) => [...a].every((x) => b.has(x));

/** O frontmatter que o _yaml grava (chaves e escalares em JSON, mapas por indentação) de volta em objeto. */
function frente(md) {
  const raiz = {}, pilha = [[-1, raiz]];
  let lista;
  for (const l of md.split("---\n")[1].split("\n")) {
    if (!l.trim()) continue;
    if (l.startsWith("  - ")) { lista.push(JSON.parse(l.slice(4))); continue; }
    const ind = l.length - l.trimStart().length;
    while (pilha.at(-1)[0] >= ind) pilha.pop();
    const [, k, resto] = l.trim().match(/^("(?:[^"\\]|\\.)*")\s*:?\s*(.*)$/s);
    const alvo = pilha.at(-1)[1], chave = JSON.parse(k);
    if (chave === "permissions") { lista = alvo[chave] = []; continue; }
    if (resto) alvo[chave] = JSON.parse(resto);
    else { alvo[chave] = {}; pilha.push([ind, alvo[chave]]); }
  }
  return raiz;
}

let tmp, home, projeto, velhoHome, cfg, ultimo;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agentes-"));
  home = path.join(tmp, "home");
  projeto = path.join(tmp, "projeto");
  for (const s of new Set(Object.values(PERFIS.agentes).flatMap((a) => a.skills))) {
    const f = path.join(projeto, ".agents/skills", s, "SKILL.md");
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, "x");
  }
  fs.mkdirSync(path.join(projeto, ".sabia"), { recursive: true });
  fs.writeFileSync(path.join(projeto, ".sabia/sabia.md"), SABIA_MD);
  velhoHome = process.env.HOME;
  process.env.HOME = home;
  cfg = { alvos: ["kiro", "opencode"], sabia: JSON.parse(fs.readFileSync(path.join(REPO, "plugin.json"), "utf8")).version, formato_spec: "kiro",
    equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], ids_com_sigla: false, prefixo_branch: { fatia: "feature/", bug: "bugfix/", urgente: "hotfix/" }, glossario: "docs/glossario.md", adr: "docs/adr",
    elm: ELM, toolkits: {}, passos: [], agentes: {} };
});

afterEach(() => {
  process.env.HOME = velhoHome;
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** Gera e confere que nenhum agente aponta para caminho que não existe; guarda o resultado (avisos, tabelaTipos). */
function gerar(mudar = {}) {
  ultimo = g.gerar(projeto, { ...cfg, ...mudar }, REPO);
  assert.deepEqual(Object.values(ultimo.agentes).flatMap((a) => g.problemas(a, projeto)), []);
  return ultimo.agentes;
}
/** As regras em {action: {resource: effect}}; a geral (`*`) vem antes das exceções, porque a última que casa vence. */
const perm = (a) => {
  const out = {};
  for (const { action, resource, effect } of frente(g.opencode(a)).permissions) {
    if (!out[action]) assert.equal(resource, "*", action);
    (out[action] ??= {})[resource] = effect;
  }
  return out;
};
const base = (rel) => crypto.createHash("sha256").update(fs.readFileSync(path.join(REPO, rel))).digest("hex").slice(0, 12);

function escrever(arquivos) {
  for (const [f, c] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(projeto, f)), { recursive: true });
    fs.writeFileSync(path.join(projeto, f), typeof c === "string" ? c : JSON.stringify(c));
  }
}

/** Toolkit fictício em ~/.sabia/toolkits/batch-alfa: passo do desenvolvedor, ainda com o agente job (que chama o step),
 *  descontinuado na 3.0.2: o gerador avisa e ignora. */
function toolkit({ passo = "sa-desenvolver.codificar.tarefa", papeis = ["desenvolvedor"], ...mudar } = {}) {
  const pasta = path.join(home, ".sabia/toolkits/batch-alfa");
  for (const f of ["skills/batch/SKILL.md", "skills/teste/SKILL.md", "agentes/job.md", "agentes/step.md"]) {
    fs.mkdirSync(path.dirname(path.join(pasta, f)), { recursive: true });
    fs.writeFileSync(path.join(pasta, f), f.startsWith("agentes") ? "x {{BASE}}" : "x");
  }
  const man = { nome: "batch-alfa", versao: "1.0.0",
    skills: [{ caminho: "skills/batch/SKILL.md", papeis: [...papeis], passo: { passo, para: "tarefa de job", arquivos: ["**/*JobConfig.java"], agente: "batch-job" } }],
    agentes: [{ nome: "batch-job", descricao: "job", prompt: "agentes/job.md", skills: ["skills/batch/SKILL.md"], subagentes: ["batch-step"] },
      { nome: "batch-step", descricao: "step", prompt: "agentes/step.md", skills: ["skills/teste/SKILL.md"] }],
    ...mudar };
  fs.writeFileSync(path.join(pasta, "toolkit.json"), JSON.stringify(man));
  return { toolkits: { "batch-alfa": { pasta: "~/.sabia/toolkits/batch-alfa", versao: "1.0.0", sha: "abc" } },
    passos: [{ toolkit: "batch-alfa", skill: "skills/batch/SKILL.md", agente: "batch-job" }] };
}

/** Toolkit sintético em ~/.sabia/toolkits/<nome>: a skill <nome> escreve o tipo pelo fluxo e o template dele, arquivos
 * da pasta (o Sabiá não compila conteúdo de toolkit), e uma rubrica. */
function casaTk(nome = "casa", { rubricas, papeis = ["especificador"], extra, tipos } = {}) {
  const pasta = path.join(home, ".sabia/toolkits", nome);
  for (const f of [`skills/${nome}/SKILL.md`, "fluxo/fluxo-hf.md", "template/template-hf.md", "fluxo/fluxo-reuniao.md", "steering/java.md"]) {
    fs.mkdirSync(path.dirname(path.join(pasta, f)), { recursive: true });
    fs.writeFileSync(path.join(pasta, f), "# x\n");
  }
  const sk = `skills/${nome}/SKILL.md`;
  const man = { nome, versao: "1.0.0", skills: [{ caminho: sk, papeis: [...papeis] }],
    tipos: tipos ?? { HF: { skill: sk, fluxo: "fluxo/fluxo-hf.md", template: "template/template-hf.md" }, ATA: { skill: sk, fluxo: "fluxo/fluxo-reuniao.md" } },
    criterios_revisao: rubricas === undefined ? [{ id: "EX1", tipo: "HF", verificacao: "Toda HF cita o campo de origem", severidade: "IMPORTANTE" }] : rubricas,
    ...(extra ?? {}) };
  fs.writeFileSync(path.join(pasta, "toolkit.json"), JSON.stringify(man));
  return { [nome]: { pasta: `~/.sabia/toolkits/${nome}`, versao: "1.0.0" } };
}

describe("Agentes", () => {
  test("os 2 agentes nos dois formatos, mode all, cada um lança só a própria cópia", () => {
    const agentes = gerar();
    assert.deepEqual(Object.keys(agentes), ["sa-desenvolvedor", "sa-especificador"]);
    assert.deepEqual(NOMES, ["sa-desenvolvedor", "sa-especificador"]);
    for (const [nome, a] of Object.entries(agentes)) {
      const k = g.kiro(a), md = g.opencode(a), o = frente(md);
      assert.equal(k.name, nome);
      assert.ok(!["toolsSettings", "allowedTools", "permissions"].some((x) => x in k), nome);
      assert.ok(k.tools.every((t) => ["read", "write", "shell", "subagent"].includes(t) || t.startsWith("@")), String(k.tools));
      assert.equal(o.mode, PERFIS.agentes[nome].mode);
      assert.equal(o.description, PERFIS.agentes[nome].descricao);
      assert.ok(md.endsWith(a.prompt));
      assert.ok(k.resources.includes("file://.kiro/steering/sabia.md"));
      for (const s of PERFIS.agentes[nome].skills) {
        assert.ok(k.resources.includes(`skill://.agents/skills/${s}/SKILL.md`));
        assert.equal(perm(a).skill[s], "allow");
      }
      assert.deepEqual(Object.keys(perm(a)), ["subagent", "skill", "external_directory"], nome);
      assert.equal(o.permission, undefined, nome);  // o formato da V1
      // os dois escrevem, rodam na sessão e como subagente de si mesmos (pesquisa, revisão, verificação, a tarefa)
      assert.equal(a.capacidade, "escrita");
      assert.equal(o.mode, "all");
      assert.deepEqual(g.kiro(a).tools.filter((t) => !t.startsWith("@")), ["read", "write", "shell", "subagent"], nome);
      assert.deepEqual(perm(a).subagent, { "*": "deny", [nome]: "allow" }, nome);
      assert.equal(perm(a).edit, undefined, nome);
    }
    // as skills de papel nos dois (a pesquisa) e no desenvolvedor (a revisão e a verificação)
    for (const s of ["sa-pesquisar", "sa-revisar", "sa-verificar"]) assert.ok(agentes["sa-desenvolvedor"].skills.includes(s), s);
    assert.ok(agentes["sa-especificador"].skills.includes("sa-pesquisar"));
  });

  test("os agentes que saíram na 3.0.2: a chave no agentes.json vira aviso, o que tinham passa ao sa-desenvolvedor, o sa-autopilot é ignorado", () => {
    fs.mkdirSync(path.join(projeto, ".kiro/skills/java"), { recursive: true });
    fs.writeFileSync(path.join(projeto, ".kiro/skills/java/SKILL.md"), "x");
    const r = g.gerar(projeto, { ...cfg, agentes: { "sa-revisor": { mcp: ["sqlcl/sql_run"], skills: ["skill://.kiro/skills/java/SKILL.md"] },
      "sa-verificador": { mcp: ["playwright"] }, "sa-pesquisador": { mcp: ["sqlcl/sql_run"] }, "sa-autopilot": { mcp: ["outro"] },
      "sa-desenvolvedor": { mcp: ["banco"] } } }, REPO);
    assert.deepEqual(Object.keys(r.agentes), ["sa-desenvolvedor", "sa-especificador"]);
    for (const n of ["sa-revisor", "sa-verificador", "sa-pesquisador"])
      assert.ok(r.avisos.includes(`agentes.${n}: descontinuada: o que ela tinha passou ao sa-desenvolvedor; mova para agentes.sa-desenvolvedor no agentes.json`), n);
    assert.ok(r.avisos.includes("agentes.sa-autopilot: descontinuada, ignorada (o agente saiu na 3.0.2); tire-a do agentes.json"));
    const d = r.agentes["sa-desenvolvedor"];
    assert.deepEqual(d.mcp, ["gitlabpr", "elm", "banco", "sqlcl/sql_run", "playwright"]);
    assert.deepEqual(d.skills_projeto, ["skill://.kiro/skills/java/SKILL.md"]);
    assert.ok(!r.agentes["sa-especificador"].mcp.includes("outro"));
    // a chave fora do esquema de um agente que saiu continua recusada
    assert.throws(() => g.gerar(projeto, { ...cfg, agentes: { "sa-revisor": { ler: [] } } }, REPO), /agentes\.sa-revisor: chave fora do esquema \['ler'\]/);
  });

  test("agente sem branch, prefixo, comando nem URL do projeto", () => {
    for (const a of Object.values(gerar(toolkit()))) {
      const tudo = JSON.stringify(g.kiro(a)) + g.opencode(a);
      assert.ok(!tudo.includes("{{"), a.name);
      assert.ok(!/\bdevelop\b/.test(tudo), a.name);
      for (const x of ["feature/", "bugfix/", "hotfix/", "mvn spring-boot:run", "npm start", "localhost:8080"])
        assert.ok(!tudo.includes(x), `${a.name} ${x}`);
    }
    assert.ok(gerar()["sa-especificador"].prompt.includes("glossário (`docs/glossario.md`)"));
    // ADR: a chave do projeto, o padrão .sabia/adr sem ela, e nada com null (F04)
    const adr = (x) => gerar(x)["sa-especificador"].prompt.match(/ADR \(`([^`]*)`\)/)?.[1] ?? null;
    assert.deepEqual([adr({}), adr({ adr: undefined }), adr({ adr: null })], ["docs/adr/<sigla>-NNNN-<titulo>.md", ".sabia/adr/<sigla>-NNNN-<titulo>.md", null]);
    assert.ok(!("batch-job" in g.gerar(projeto, { ...cfg, ...toolkit() }, REPO).agentes));
  });

  test("chaves descontinuadas viram aviso", () => {
    const r = g.gerar(projeto, { ...cfg, elm: { ...ELM, regras: { allow: ["elm/elm_ler_wi"] } }, agentes: { "sa-especificador": { permissao: "build" } } }, REPO);
    assert.ok(r.avisos.includes("elm.regras: chave descontinuada, ignorada (as tools do ELM ficam no padrão do harness); tire-a do agentes.json"), String(r.avisos));
    assert.ok(r.avisos.includes("agentes.sa-especificador.permissao: chave descontinuada, ignorada (a capacidade vem do catalogo.json); tire-a do agentes.json"));
    assert.equal(perm(r.agentes["sa-especificador"]).edit, undefined);
  });

  test("travas em texto no prompt do dono", () => {
    const agentes = gerar();
    const travas = [
      ["harness", NOMES, "Não edite o harness nem a configuração do Sabiá"],
      ["segredos", NOMES, "Não leia nem edite segredos: `.env`"],
      ["git destrutivo", NOMES, "No shell, nunca: `--force`"],
      ["push e rede com sim", NOMES, "Push, merge, rebase e rede (`curl`, `wget`) só com o \"sim\" da pessoa."],
      ["só a sessão principal lança", NOMES, "Só a sessão principal lança subagente"],
      ["o subagente não lança outro", NOMES, "**nunca lance outro subagente**"],
      ["o loop pelo CLI", NOMES, "`.sabia/local/loop-<id>.json`"],
      ["o loop pelo CLI", NOMES, "npx sabia loop iniciar <id> --fluxo"],
      ["IA autopilot nas regras da skill", ["sa-desenvolvedor"], "as regras do `references/ia-autopilot.md` da skill `sa-desenvolver`"],
      ["o revisor ignora a justificativa", ["sa-desenvolvedor"], "**ignore**\n  a justificativa de quem os fez"],
      ["o verificador só escreve o CT.csv", ["sa-desenvolvedor"], "Você só escreve o `CT.csv` da pasta da spec"],
      ["o fecho do verificador", ["sa-desenvolvedor"], "a última linha é `VERIFICACAO: ACEITO | REJEITADO | AMBIENTE`"],
      ["a pesquisa devolve e não grava", NOMES, "nas seções do template `sa-plano/research.md`"],
      ["shell de leitura do papel", NOMES, "só git em leitura"],
      ["curl só nas URLs de teste", ["sa-desenvolvedor"], "`curl` ou `wget`\n  nas URLs de teste"],
    ];
    for (const a of Object.values(agentes)) for (const x of ["sa-autopilot", "sa-revisor", "sa-verificador", "sa-pesquisador", "briefing-autopilot"]) assert.ok(!a.prompt.includes(x), `${a.name}: ${x}`);
    for (const [trava, donos, frase] of travas) for (const n of donos) assert.ok(agentes[n].prompt.includes(frase), `${trava}: ${n}`);
  });

  test("MCP: gitlabpr sempre, elm só com ELM, e os do projeto", () => {
    assert.ok(g.kiro(gerar()["sa-desenvolvedor"]).tools.includes("@elm"));
    for (const a of Object.values(gerar({ elm: false }))) {
      assert.ok(g.kiro(a).tools.includes("@gitlabpr"), a.name);
      assert.ok(!g.kiro(a).tools.includes("@elm"), a.name);
    }
  });

  test("esquema fechado do agentes.json", () => {
    for (const [mudar, erro] of [[{ bundle: null }, /chave fora do esquema \['bundle'\]/],
      [{ agentes: { desenvolvedor: {} } }, /agente desconhecido desenvolvedor/],
      [{ agentes: { "sa-desenvolvedor": { ler: [] } } }, /agentes.sa-desenvolvedor: chave fora do esquema \['ler'\]/],
      [{ elm: true }, /elm: false ou/], [{ elm: { pa: "x", outra: 1 } }, /elm: false ou/],
      [{ formato_spec: "markdown" }, /formato_spec/], [{ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "" }] }, /falta 'branch_base'/],
      [{ validar_spec: "sim" }, /validar_spec 'sim': use true ou false/],
      [{ formato_spec: "kiro", validar_spec: true }, /validar_spec: só com formato_spec openspec/]])
      assert.throws(() => g.gerar(projeto, { ...cfg, ...mudar }, REPO), { message: erro }, JSON.stringify(mudar));
    for (const mudar of [{ formato_spec: "openspec", validar_spec: true }, { formato_spec: "openspec", validar_spec: false }, { validar_spec: false }])
      assert.doesNotThrow(() => g.gerar(projeto, { ...cfg, ...mudar }, REPO), JSON.stringify(mudar));
  });

  test("extras do projeto", () => {
    fs.mkdirSync(path.join(projeto, ".kiro/skills/java"), { recursive: true });
    fs.writeFileSync(path.join(projeto, ".kiro/skills/java/SKILL.md"), "x");
    const e = gerar({ agentes: { "sa-especificador": { skills: ["skill://.kiro/skills/java/SKILL.md"], mcp: ["banco/consultar"],
      subagentes: [{ nome: "dba", para: "consultas" }], modelo: "m1" } } })["sa-especificador"];
    const k = g.kiro(e), o = frente(g.opencode(e));
    assert.equal(k.includeMcpJson, true);
    assert.ok(k.tools.includes("@banco/consultar"));
    assert.deepEqual(perm(e).subagent, { "*": "deny", "sa-especificador": "allow", dba: "allow" });
    assert.equal(perm(e).skill.java, "allow");
    assert.ok(e.prompt.includes("Skills do projeto ligadas a você: `java`"));
    assert.ok(e.prompt.includes("`dba` (consultas)"));
    assert.deepEqual([k.model, o.model], ["m1", "m1"]);
  });

  test("sem glossário", () => {
    const e = gerar({ glossario: null })["sa-especificador"].prompt;
    assert.ok(!e.includes("glossário (`"));
  });

  test("glossário como escolha do projeto (F05): o GL do DOORS só com ELM, o arquivo do repositório, ou nenhum", () => {
    assert.ok(gerar({ glossario: "doors" })["sa-especificador"].prompt.includes("glossário (`o GL do DOORS`)"));
    assert.ok(gerar({ glossario: ".sabia/glossario.md" })["sa-especificador"].prompt.includes("glossário (`.sabia/glossario.md`)"));
    assert.throws(() => g.gerar(projeto, { ...cfg, elm: false, glossario: "doors" }, REPO), /glossario "doors": só com os requisitos no ELM/);
    for (const ruim of ["/abs/glossario.md", "../fora.md", "glossario", 3]) assert.throws(() => g.gerar(projeto, { ...cfg, glossario: ruim }, REPO), /glossario '.*': use "doors"/, String(ruim));
    assert.doesNotThrow(() => g.gerar(projeto, { ...cfg, elm: false, glossario: ".sabia/glossario.md" }, REPO));
  });

  test("caminho ruim é apontado", () => {
    const { agentes: a } = g.gerar(projeto, { ...cfg, agentes: { "sa-desenvolvedor": { skills: ["skill://.kiro/skills/nao/SKILL.md", "skill:///abs/SKILL.md"] } } }, REPO);
    assert.equal(g.problemas(a["sa-desenvolvedor"], projeto).length, 2);
    assert.deepEqual(g.problemas(a["sa-desenvolvedor"], projeto, false), []);
  });

  test("resumo", () => {
    const linhas = Object.fromEntries(g.resumo(gerar(toolkit())).split("\n").slice(2).filter(Boolean).map((l) => [l.split("|")[1].trim(), l]));
    assert.deepEqual(Object.keys(linhas), ["**sa-desenvolvedor**", "**sa-especificador**"]);
    assert.ok(linhas["**sa-desenvolvedor**"].includes("| all | escrita |"));
    assert.ok(linhas["**sa-desenvolvedor**"].endsWith("| `sa-desenvolvedor` |"));
    assert.ok(linhas["**sa-desenvolvedor**"].includes("`batch`"));
  });
});

describe("Toolkits", () => {
  test("agente de toolkit (descontinuado na 3.0.2): o aviso, e a skill do passo vai ao dono, para o subagente da tarefa", () => {
    const agentes = gerar(toolkit());
    assert.deepEqual(Object.keys(agentes), NOMES);
    assert.ok(ultimo.avisos.includes("toolkit batch-alfa: `agentes` e `passo.agente` descontinuados na 3.0.2, ignorados: a skill do passo vai ao subagente da tarefa"), String(ultimo.avisos));
    const d = agentes["sa-desenvolvedor"];
    assert.ok(g.kiro(d).resources.includes("skill://~/.sabia/toolkits/batch-alfa/skills/batch/SKILL.md"));
    assert.deepEqual(d.subagentes, ["sa-desenvolvedor"]);
    assert.ok(d.prompt.includes("Desvios de toolkit no passo `sa-desenvolver.codificar.tarefa`"));
    assert.ok(d.prompt.includes("`tarefa de job` (arquivos `**/*JobConfig.java`) → carregue a skill `batch` e faça o passo por ela"));
    assert.ok(!d.prompt.includes("batch-job"));
    assert.ok(!agentes["sa-especificador"].prompt.includes("Desvios de toolkit"));
    // sem `agentes` nem `passo.agente` (o spring-batch 1.4.0), sem aviso
    const { toolkits } = toolkit(), pasta = path.join(home, ".sabia/toolkits/batch-alfa"), man = JSON.parse(fs.readFileSync(path.join(pasta, "toolkit.json"), "utf8"));
    delete man.agentes; delete man.skills[0].passo.agente;
    fs.writeFileSync(path.join(pasta, "toolkit.json"), JSON.stringify(man));
    gerar({ toolkits, passos: [{ toolkit: "batch-alfa", skill: "skills/batch/SKILL.md" }] });
    assert.deepEqual(ultimo.avisos.filter((a) => a.includes("descontinuados")), []);
  });

  test("desvio aceita o id antigo", () => {
    const d = gerar(toolkit({ passo: "sa-codificar.codificar.tarefa" }))["sa-desenvolvedor"];
    assert.ok(d.prompt.includes("Desvios de toolkit no passo `sa-desenvolver.codificar.tarefa`"));
  });

  test("papel do toolkit tem de ser do dono", () => {
    assert.throws(() => g.gerar(projeto, { ...cfg, ...toolkit({ papeis: ["especificador", "orquestrador"] }) }, REPO),
      { message: /não traz o papel desenvolvedor em papeis/ });
  });

  test("passo de toolkit com as skills e os mcps do projeto no dono", () => {
    const c = { ...toolkit(), agentes: { "sa-desenvolvedor": { skills: ["skill://~/.sabia/toolkits/batch-alfa/skills/teste/SKILL.md"],
      mcp: ["sqlcl/sql_run"], subagentes: [{ nome: "outro", para: "x" }] } } };
    const d = gerar(c)["sa-desenvolvedor"];
    assert.deepEqual(d.skills_projeto, ["skill://~/.sabia/toolkits/batch-alfa/skills/teste/SKILL.md", "skill://~/.sabia/toolkits/batch-alfa/skills/batch/SKILL.md"]);
    assert.ok(g.kiro(d).tools.includes("@sqlcl/sql_run"));
    assert.deepEqual(d.subagentes, ["sa-desenvolvedor", "outro"]);
  });

  test("toolkit inválido é recusado", () => {
    const skill = (caminho, passo = {}) => ({ caminho, papeis: ["desenvolvedor"], passo: { passo: "sa-desenvolver.codificar.tarefa", para: "p", ...passo } });
    const ruins = [{ skills: [skill("../fora/SKILL.md")] },
      { skills: [skill("skills/batch/SKILL.md", { passo: "sa-desenvolver.codificar.nada" })] },
      { skills: [skill("skills/batch/SKILL.md", { passo: "sa-desenvolver.codificar.validar" })] },  // sem desvio
      { skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"], passo: { para: "p" } }] },  // sem id
      { skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"] }] }];  // skill sem `passo`
    for (const mudar of ruins) {
      const c = toolkit(mudar);
      c.passos[0].skill = mudar.skills[0].caminho;
      assert.throws(() => g.gerar(projeto, { ...cfg, ...c }, REPO), Error, JSON.stringify(mudar));
    }
  });

  test("cópia do projeto vale sobre o padrão do toolkit", () => {
    const tk = casaTk();
    const orig = path.join(home, ".sabia/toolkits/casa/template/template-hf.md");
    escrever({ ".sabia/template/requisitos/template-hf.md": `---\n{"base": "${g.sha12(orig)}"}\n---\nHF do projeto\n` });
    const agentes = gerar({ toolkits: tk });
    assert.ok(agentes["sa-especificador"].prompt.includes("com o template `.sabia/template/requisitos/template-hf.md` (cópia do projeto sobre `~/.sabia/toolkits/casa/template/template-hf.md`)"));
    assert.deepEqual(ultimo.avisos.filter((a) => a.includes("template-hf")), []);
    fs.writeFileSync(orig, "# x mudou\n");  // o toolkit mudou o padrão: a base da cópia ficou velha
    gerar({ toolkits: tk });
    assert.ok(ultimo.avisos.some((a) => a.includes("template-hf.md: a base mudou")));
  });

  test("cópia do projeto sem toolkit vale sobre o padrão do Sabiá", () => {
    const rel = "template/requisitos/template-hf.md";
    escrever({ [`.sabia/${rel}`]: `---\n{"base": "${base(rel)}"}\n---\nHF do projeto\n` });
    assert.ok(gerar()["sa-especificador"].prompt.includes("`.sabia/template/requisitos/template-hf.md` (no lugar do da skill)"));
  });

  test("toolkit não instalado é recusado", () => {
    const c = { ...cfg, toolkits: { fantasma: { pasta: "~/.sabia/toolkits/fantasma", versao: "1.0.0" } } };
    assert.throws(() => g.gerar(projeto, c, REPO), { message: /toolkit fantasma: ~\/\.sabia\/toolkits\/fantasma\/toolkit\.json não encontrado/ });
    assert.throws(() => g.gerar(projeto, { ...cfg, passos: [{ toolkit: "fantasma", skill: "skills/x/SKILL.md" }] }, REPO), { message: /sem entrada em `toolkits`/ });
  });

  test("tipo com skill de toolkit", () => {
    const agentes = gerar({ toolkits: casaTk() });
    const e = agentes["sa-especificador"], pasta = "~/.sabia/toolkits/casa";
    const hf = `HF → carregue a skill \`casa\` e siga \`${pasta}/fluxo/fluxo-hf.md\` com o template \`${pasta}/template/template-hf.md\``;
    assert.ok(e.prompt.includes(`Tipos com skill de toolkit (⇢ no passo de desvio do tipo): no passo \`sa-prd.prd.escrever\`, ${hf}; no passo`
      + ` \`sa-especificar.elm.editar\`, ${hf}; no passo \`sa-especificar.reuniao.escrever\`, ATA → carregue a skill \`casa\` e siga`
      + ` \`${pasta}/fluxo/fluxo-reuniao.md\`.`));
    assert.deepEqual(g.kiro(e).resources.filter((r) => r.includes("casa")), [`skill://${pasta}/skills/casa/SKILL.md`]);
    assert.ok(g.opencode(e).includes(`${pasta}/fluxo/fluxo-hf.md`));
    assert.ok(!agentes["sa-desenvolvedor"].prompt.includes("Tipos com skill de toolkit"));
    assert.ok(agentes["sa-desenvolvedor"].prompt.includes("Na revisão (`sa-revisar.revisar`), os itens de critério de revisão dos toolkits (acrescentam aos dos critérios de revisão do artefato; nenhum troca um item do Sabiá): `EX1` (HF) IMPORTANTE — Toda HF cita o campo de origem (toolkit `casa`)."));
    assert.ok(!agentes["sa-especificador"].prompt.includes("`EX1`"));
    assert.deepEqual(ultimo.tabelaTipos, [
      "| Tipo | Skill | Fluxo e template | Toolkit | Passo de desvio |", "|---|---|---|---|---|",
      `| \`HF\` | \`${pasta}/skills/casa/SKILL.md\` | \`${pasta}/fluxo/fluxo-hf.md\` com o template \`${pasta}/template/template-hf.md\` | \`casa\` 1.0.0 | \`sa-prd.prd.escrever\`, \`sa-especificar.elm.editar\` |`,
      `| \`ATA\` | \`${pasta}/skills/casa/SKILL.md\` | \`${pasta}/fluxo/fluxo-reuniao.md\` | \`casa\` 1.0.0 | \`sa-especificar.reuniao.escrever\` |`, "",
      "| Item de critério de revisão | Tipo | Severidade | Verificação | Toolkit |", "|---|---|---|---|---|",
      "| `EX1` | HF | IMPORTANTE | Toda HF cita o campo de origem | `casa` 1.0.0 |"]);
    // só a skill, com as references dentro
    let e2 = gerar({ toolkits: casaTk("casa", { tipos: { HF: { skill: "skills/casa/SKILL.md" } } }) })["sa-especificador"];
    assert.ok(e2.prompt.includes("no passo `sa-prd.prd.escrever`, HF → carregue a skill `casa` e siga as references dela"));
    // a skill do tipo também no agentes.json: uma vez só
    const fonte = `skill://${pasta}/skills/casa/SKILL.md`;
    e2 = gerar({ toolkits: casaTk(), agentes: { "sa-especificador": { skills: [fonte] } } })["sa-especificador"];
    assert.deepEqual(g.kiro(e2).resources.filter((x) => x.endsWith("/casa/SKILL.md")), [fonte]);
  });

  test("papéis: desenvolvedor, revisor e verificador → sa-desenvolvedor; especificador e produto → sa-especificador; pesquisador → os dois", () => {
    // produto → sa-especificador
    assert.ok(gerar({ toolkits: casaTk("casa", { papeis: ["produto"] }) })["sa-especificador"].prompt.includes("HF → carregue a skill `casa`"));
    assert.throws(() => g.gerar(projeto, { ...cfg, toolkits: casaTk("casa", { papeis: ["desenvolvedor", "orquestrador"] }) }, REPO),
      { message: /não traz o papel especificador ou produto em papeis/ });
    // steering pelos papeis; a verificacao vai ao sa-desenvolvedor, dita como a da verificação
    const agentes = gerar({ toolkits: casaTk("casa", { extra: { verificacao: "Suba com docker compose e chame a API.",
      steering: [{ caminho: "steering/java.md", papeis: ["revisor", "produto", "orquestrador"] }] } }) });
    const linha = "Steering do toolkit `casa`: leia `~/.sabia/toolkits/casa/steering/java.md` antes de começar.";
    assert.deepEqual(Object.entries(agentes).filter(([, a]) => a.prompt.includes(linha)).map(([n]) => n).sort(), ["sa-desenvolvedor", "sa-especificador"]);
    assert.ok(agentes["sa-desenvolvedor"].prompt.includes("Na verificação (`sa-verificar.verificar`), a verificação de aceite do toolkit `casa`: Suba com docker compose e chame a API."));
    assert.ok(!agentes["sa-especificador"].prompt.includes("verificação de aceite do toolkit"));
    // a receita da troca de versão vai a quem planeja e a quem aplica; sem a skill ou o papel, é recusada
    const at = (atualizacao, papeis) => ({ toolkits: casaTk("casa", { papeis, extra: { atualizacao } }) }), sk = "skills/casa/SKILL.md", dois = ["especificador", "desenvolvedor"];
    for (const a of Object.values(gerar(at({ skill: sk, ensaiar: "mvn ensaio" }, dois)))) assert.ok(a.prompt.includes("a receita do toolkit `casa`: a skill `casa`; ensaiar: `mvn ensaio`"));
    for (const [a, re, ps] of [[{ skill: "skills/x/SKILL.md" }, /não está em skills/], [{ skill: sk, rodar: "x" }, /rodar não vale/], [{ skill: sk }, /papel desenvolvedor/, ["especificador"]]])
      assert.throws(() => g.gerar(projeto, { ...cfg, ...at(a, ps ?? dois) }, REPO), { message: re });
    // o pesquisador vai aos dois
    const p = gerar({ toolkits: casaTk("casa", { tipos: {}, rubricas: [], extra: { steering: [{ caminho: "steering/java.md", papeis: ["pesquisador"] }] } }) });
    assert.deepEqual(Object.entries(p).filter(([, a]) => a.prompt.includes(linha)).map(([n]) => n).sort(), ["sa-desenvolvedor", "sa-especificador"]);
    // a skill do tipo CT (o passo de desvio é do fluxo de papel sa-verificar.verificar) vai a quem tem a skill sa-verificar
    const ct = gerar({ toolkits: casaTk("casa", { papeis: ["verificador"], rubricas: [], tipos: { CT: { skill: "skills/casa/SKILL.md" } } }) });
    assert.ok(ct["sa-desenvolvedor"].prompt.includes("no passo `sa-verificar.verificar.casos`, CT → carregue a skill `casa`"));
    assert.ok(!ct["sa-especificador"].prompt.includes("sa-verificar.verificar.casos"));
  });

  test("toolkits em colisão ou tipo que não desvia são recusados", () => {
    const sk = { skill: "skills/casa/SKILL.md", fluxo: "fluxo/fluxo-hf.md" };
    const casos = [[() => ({ ...casaTk(), ...casaTk("outro", { rubricas: [], tipos: { HF: { ...sk, skill: "skills/outro/SKILL.md" } } }) }), "tipo HF já é de toolkit casa"],
      [() => casaTk("casa", { rubricas: [{ id: "EX1", verificacao: "a", severidade: "BLOQUEANTE" }, { id: "EX1", verificacao: "b", severidade: "BLOQUEANTE" }] }),
        "critério de revisão EX1 já é de toolkit casa"],
      [() => casaTk("casa", { tipos: { GL: sk } }), "tipo GL → skills/casa/SKILL.md: use {skill, fluxo, template} (fluxo e template opcionais); o tipo tem de ser desviável e não pendente"],
      [() => casaTk("casa", { tipos: { CT: sk } }), "tipo CT: a skill skills/casa/SKILL.md não traz o papel verificador em papeis (dono do passo de desvio sa-verificar.verificar.casos)"],
      [() => casaTk("casa", { tipos: { HF: "casa.hf" } }), "tipo HF → casa.hf: use {skill, fluxo, template}"],
      [() => casaTk("casa", { tipos: { HF: { ...sk, fluxo: "fluxo/nao.md" } } }), "o fluxo arquivos da pasta do toolkit"],
      [() => casaTk("casa", { tipos: { HF: { ...sk, template: "template/nao.md" } } }), "o fluxo e o template arquivos da pasta do toolkit"],
      [() => casaTk("casa", { tipos: { HF: { ...sk, skill: "skills/outra/SKILL.md" } } }), "a skill uma das skills do toolkit"],
      [() => casaTk("casa", { tipos: { HF: { ...sk, fluxo: "../fora.md" } } }), "caminho fora da pasta do toolkit"],
      [() => casaTk("casa", { rubricas: [{ id: "EX1", tipo: "HF" }] }), "critério de revisão EX1: precisa de id, verificacao e severidade"],
      [() => casaTk("casa", { extra: { steering: [{ caminho: "steering/nao.md", papeis: ["revisor"] }] } }), "steering steering/nao.md não existe"]];
    for (const [toolkits, erro] of casos) {
      assert.throws(() => g.gerar(projeto, { ...cfg, toolkits: toolkits() }, REPO), { message: new RegExp(esc(erro)) }, erro);
      fs.rmSync(path.join(home, ".sabia"), { recursive: true, force: true });
    }
  });

  test("tipo pendente no catálogo é recusado", () => {
    const fw = path.join(tmp, "fw");
    fs.mkdirSync(path.join(fw, "fluxo"), { recursive: true });
    fs.writeFileSync(path.join(fw, "fluxo/tipos.json"), JSON.stringify({ tipos: { HF: { desviavel: ["sa-prd.prd.escrever"], pendente: true } } }));
    assert.throws(() => g.fonteToolkits(projeto, { toolkits: casaTk("casa", { tipos: { HF: { skill: "skills/casa/SKILL.md" } } }) }, fw, {}),
      { message: new RegExp(esc("o tipo tem de ser desviável e não pendente")) });
  });

  test("toolkit copiado para o projeto: manifesto em .sabia/toolkits/<nome>/ e skills em .agents/skills/, sem nada na pasta do usuário", () => {
    const tk = path.join(projeto, ".sabia/toolkits/batch-alfa");
    escrever({ ".sabia/toolkits/batch-alfa/toolkit.json": { nome: "batch-alfa", versao: "1.0.0",
      skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"], passo: { passo: "sa-desenvolver.codificar.tarefa", para: "job" } },
        { caminho: "skills/hf/SKILL.md", papeis: ["especificador"] }],
      tipos: { HF: { skill: "skills/hf/SKILL.md", fluxo: "skills/hf/references/fluxo-hf.md", template: "skills/hf/assets/template-hf.md" } },
      steering: [{ caminho: "skills/hf/references/regras.md", papeis: ["especificador"] }] },
      ".agents/skills/batch/SKILL.md": "x", ".agents/skills/batch/agents/job.md": "o job {{BASE}}",
      ".agents/skills/hf/SKILL.md": "x", ".agents/skills/hf/references/fluxo-hf.md": "x", ".agents/skills/hf/assets/template-hf.md": "x", ".agents/skills/hf/references/regras.md": "x" });
    assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits")) && fs.existsSync(tk));
    const c = { toolkits: { "batch-alfa": { pasta: ".sabia/toolkits/batch-alfa", versao: "1.0.0", sha: "abc", fonte: { indice: true, url: "https://x/y" } } },
      passos: [{ toolkit: "batch-alfa", skill: "skills/batch/SKILL.md" }],
      agentes: { "sa-desenvolvedor": { skills: ["skill://.agents/skills/batch/SKILL.md"] } } };
    const agentes = gerar(c);  // gerar confere que todo caminho existe
    assert.ok(g.kiro(agentes["sa-desenvolvedor"]).resources.includes("skill://.agents/skills/batch/SKILL.md"));
    assert.deepEqual(agentes["sa-desenvolvedor"].skills_projeto, ["skill://.agents/skills/batch/SKILL.md"]);
    const e = agentes["sa-especificador"];
    assert.ok(g.kiro(e).resources.includes("skill://.agents/skills/hf/SKILL.md"));
    assert.ok(e.prompt.includes("siga `.agents/skills/hf/references/fluxo-hf.md` com o template `.agents/skills/hf/assets/template-hf.md`"));
    assert.ok(e.prompt.includes("Steering do toolkit `batch-alfa`: leia `.agents/skills/hf/references/regras.md` antes de começar."));
    // o opencode lê .agents/skills/ sozinho: nada na chave skills
    assert.deepEqual(g.pastasDeSkills(projeto, c), []);
  });

  test("receita: os agentes das skills de outro repositório ignoram as citações do framework de origem", () => {
    const tk = casaTk("rec", { papeis: ["desenvolvedor", "revisor"], tipos: {}, rubricas: [], extra: { skills_de: { url: "https://x/y", ref: "v1", sha: "abcdef1" } } });
    const { porAgente } = g.fonteToolkits(projeto, { toolkits: tk }, REPO, g.carregarFluxos ? g.carregarFluxos(REPO) : {});
    assert.equal(porAgente["sa-desenvolvedor"].linhas.filter((l) => l.startsWith("Skills de receita")).length, 1);
    assert.ok(!porAgente["sa-especificador"]);
  });

  test("opencode: a pasta de cada toolkit vai à chave skills do opencode.json, sem cópia no projeto", () => {
    const toolkits = { ...casaTk("casa"), ...casaTk("outro") }, cfg = { toolkits };
    assert.deepEqual(g.pastasDeSkills(projeto, cfg), ["~/.sabia/toolkits/casa/skills", "~/.sabia/toolkits/outro/skills"]);
    // a entrada de fora do Sabiá fica; a do toolkit que saiu, não; a cópia antiga em .opencode/skills/ sai
    fs.writeFileSync(path.join(projeto, "opencode.json"), JSON.stringify({ instructions: [".sabia/sabia.md"], skills: ["./time", "~/.sabia/toolkits/velho/1.0.0/skills"] }));
    fs.mkdirSync(path.join(projeto, ".opencode/skills/casa"), { recursive: true });
    fs.writeFileSync(path.join(projeto, ".opencode/skills/casa/SKILL.md"), "x");
    const { arquivos } = g.skillsDoOpencode(projeto, cfg);
    assert.deepEqual(JSON.parse(arquivos[path.join(projeto, "opencode.json")]),
      { instructions: [".sabia/sabia.md"], skills: ["./time", "~/.sabia/toolkits/casa/skills", "~/.sabia/toolkits/outro/skills"] });
    assert.equal(arquivos[path.join(projeto, ".opencode/skills/casa")], null);
    // sem toolkit, a chave sai; sem opencode.json e sem toolkit, nada a escrever
    assert.deepEqual(JSON.parse(g.skillsDoOpencode(projeto, {}).arquivos[path.join(projeto, "opencode.json")]), { instructions: [".sabia/sabia.md"], skills: ["./time"] });
    fs.rmSync(path.join(projeto, "opencode.json"));
    assert.deepEqual(g.skillsDoOpencode(projeto, {}).arquivos, {});
    // o skills da V1 (paths e urls) vira a lista da V2
    fs.writeFileSync(path.join(projeto, "opencode.json"), JSON.stringify({ skills: { paths: ["./time"], urls: ["https://x/skills/"] } }));
    assert.deepEqual(JSON.parse(g.skillsDoOpencode(projeto, {}).arquivos[path.join(projeto, "opencode.json")]), { skills: ["./time", "https://x/skills/"] });
    fs.rmSync(path.join(projeto, "opencode.json"));
    // JSONC: o Sabiá não reescreve, avisa
    fs.writeFileSync(path.join(projeto, "opencode.jsonc"), "{}");
    assert.match(g.skillsDoOpencode(projeto, cfg).avisos[0], /opencode\.jsonc: acrescente/);
    fs.rmSync(path.join(projeto, "opencode.jsonc"));
    fs.rmSync(path.join(projeto, ".opencode"), { recursive: true });
  });
});

describe("Fluxos", () => {
  const PF = "fluxo/sa-desenvolver/codificar/passos/validar.md";

  test("sem override não há delta e todo agente tem a chamada", () => {
    for (const [nome, a] of Object.entries(gerar())) {
      assert.ok(!a.prompt.includes("O que este projeto mudou"), nome);
      assert.ok(a.prompt.includes("chama **em linha**"), nome);
    }
  });

  test("delta vai só para o dono do fluxo", () => {
    escrever({
      [`.sabia/${PF}`]: `---\n{"base": "${base(PF)}"}\n---\n## Entrada\n`,
      ".sabia/fluxo/sa-desenvolver/codificar/codificar.md": '---\n{"inserir": [{"id": "lint-extra", "depois": "validar"}]}\n---\n',
      ".sabia/fluxo/sa-desenvolver/codificar/passos/lint-extra.md": "---\n{}\n---\n## Entrada\n",
      ".sabia/template/sa-desenvolver/pr.md": `---\n{"base": "${base("template/sa-desenvolver/pr.md")}"}\n---\nMR\n` });
    const agentes = gerar();
    const d = agentes["sa-desenvolvedor"].prompt;
    assert.ok(d.includes("Fluxo `sa-desenvolver.codificar`:"));
    assert.ok(d.includes("- passo `validar`: leia `.sabia/fluxo/sa-desenvolver/codificar/passos/validar.md` (no lugar do da skill)"));
    assert.ok(d.includes("- passo `lint-extra` (inserido depois de `validar`)"));
    for (const nome of NOMES.slice(1)) {  // só o dono leva o delta do fluxo; o padrão vai a todos
      assert.ok(!agentes[nome].prompt.includes("Fluxo `sa-desenvolver.codificar`"), nome);
      assert.ok(agentes[nome].prompt.includes("- template `sa-desenvolver/pr.md`"), nome);
    }
  });

  test("inserir encadeado", () => {
    const r = "fluxo/sa-planejamento/review";
    escrever({ [`.sabia/${r}/review.md`]: '---\n{"inserir": [{"id": "b", "depois": "a"}, {"id": "a", "depois": "rito"}]}\n---\n',
      [`.sabia/${r}/passos/a.md`]: "x", [`.sabia/${r}/passos/b.md`]: "x" });
    const e = gerar()["sa-especificador"].prompt;
    for (const t of ["- passo `a` (inserido depois de `rito`)", "- passo `b` (inserido depois de `a`)"]) assert.ok(e.includes(t), t);
  });

  test("override inválido é recusado", () => {
    const c = ".sabia/fluxo/sa-desenvolver/codificar", rv = ".sabia/fluxo/sa-planejamento/review";
    const ruins = [
      { [`${c}/passos/nao-existe.md`]: "x" },                                          // órfão
      { ".sabia/fluxo/sa-nada/x/passos/y.md": "x" },                                   // fluxo que não existe
      { [`.sabia/${PF}`]: "---\n{}\n---\n## Entrada\n" },                              // cópia sem base
      { [`${c}/codificar.md`]: '---\n{"passos": []}\n---\n' },                         // chave proibida
      { [`${c}/codificar.md`]: '---\n{"remover": ["verificar"]}\n---\n' },             // trava
      { [`${c}/codificar.md`]: '---\n{"liberar": ["backpressure"]}\n---\n' },
      { [`${c}/codificar.md`]: '---\n{"inserir": [{"id": "z", "depois": "validar"}]}\n---\n' },  // sem arquivo
      { ".sabia/template/sa-desenvolver/nao-existe.md": "x" },
      { ".sabia/template/sa-desenvolver/pr.md": "MR sem base" },
      { [`${c}/passos/validar.txt`]: "x" },                                            // não é .md
      { [`${rv}/review.md`]: '---\n{"inserir": [{"id": "a", "depois": "rito"}, {"id": "a", "depois": "rito"}]}\n---\n', [`${rv}/passos/a.md`]: "x" },
      { [`${rv}/review.md`]: '---\n{"inserir": [{"id": "a", "depois": "b"}, {"id": "b", "depois": "a"}]}\n---\n',
        [`${rv}/passos/a.md`]: "x", [`${rv}/passos/b.md`]: "x" },                      // ciclo
      { [`${rv}/review.md`]: '---\n{"inserir": [{"id": "../x", "depois": "rito"}]}\n---\n' },
      { [`${rv}/review.md`]: '---\n{"inserir": [{"id": "grafo", "depois": "rito"}]}\n---\n', [`${rv}/passos/grafo.md`]: "x" },
      { [`${c}/codificar.md`]: '---\n{"inserir": [1,]}\n---\n' },                     // JSON inválido
      { [`.sabia/${PF}`]: `---\n{"base": "${base(PF)}"}\n---\n## Travas\n\n- nenhuma\n` },
    ];
    for (const arquivos of ruins) {
      for (const d of [".sabia/fluxo", ".sabia/template"]) fs.rmSync(path.join(projeto, d), { recursive: true, force: true });
      escrever(arquivos);
      assert.throws(() => g.gerar(projeto, cfg, REPO), Error, JSON.stringify(arquivos));
    }
  });

  test("base velha só avisa", () => {
    escrever({ [`.sabia/${PF}`]: '---\n{"base": "000000000000"}\n---\n## Entrada\n' });
    gerar({ sabia: "0.0.1" });
    const avisos = ultimo.avisos.join("\n");
    assert.ok(avisos.includes("a base mudou desde a cópia"));
    assert.ok(avisos.includes("configurado com o Sabiá 0.0.1"));
  });

  test("cópia de um passo que foi juntado a outro: avisa para onde levar, não recusa; o inserir depois dele continua valendo", () => {
    const c = ".sabia/fluxo/sa-desenvolver/codificar";
    escrever({ [`${c}/passos/as-built.md`]: '---\n{"base": "000000000000"}\n---\n## Entrada\n', [`${c}/codificar.md`]: '---\n{"inserir": [{"id": "z", "depois": "licoes-aprendidas"}]}\n---\n', [`${c}/passos/z.md`]: "x" });
    const e = gerar()["sa-desenvolvedor"].prompt;
    assert.match(ultimo.avisos.join("\n"), /as-built\.md: este passo agora faz parte de sa-desenvolver\.codificar\.mr/);
    assert.ok(e.includes("- passo `z` (inserido depois de"), "o inserido"); assert.ok(!e.includes("passo `as-built`: leia"));
  });

  test("padrão do projeto só sobre o do Sabiá", () => {
    escrever({ ".sabia/template/casa/template-hf.md": '---\n{"base": "000000000000"}\n---\nHF\n' });
    assert.throws(() => g.gerar(projeto, { ...cfg, toolkits: casaTk() }, REPO), { message: new RegExp(esc(".sabia/template/casa/template-hf.md: não é template do Sabiá")) });
  });

  test("framework sem fluxo recusa", () => {
    assert.throws(() => g.gerar(projeto, cfg, path.join(home, ".sabia/framework")), { message: /não tem o Sabiá: na raiz do projeto, rode `npx sabia instalar`|não tem os fluxos/ });
  });
});

describe("Main", () => {
  const config = (mudar = {}) => {
    const conf = path.join(projeto, ".sabia/config/agentes.json");
    fs.mkdirSync(path.dirname(conf), { recursive: true });
    fs.writeFileSync(conf, JSON.stringify({ ...cfg, ...mudar }));
  };
  const main = (extra = {}) => g.gerarProjeto({ projeto, framework: REPO, ...extra });
  const lista = (d, ext) => fs.readdirSync(d).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));

  test("grava nos dois alvos; sem --gravar não grava", () => {
    config(toolkit());
    const seco = main();
    assert.ok(seco.tocados.length && seco.tocados.every((l) => l.startsWith("novo ")), String(seco.tocados));
    assert.ok(!fs.existsSync(path.join(projeto, ".kiro/agents")));
    const r = main({ gravar: true });
    assert.deepEqual(r.texto.split("\n").filter((l) => l.startsWith("aviso:")), ["aviso: toolkit batch-alfa: `agentes` e `passo.agente` descontinuados na 3.0.2, ignorados: a skill do passo vai ao subagente da tarefa"]);
    const kiro = new Set(lista(path.join(projeto, ".kiro/agents"), ".json"));
    assert.deepEqual(kiro, new Set(lista(path.join(projeto, ".opencode/agents"), ".md")));
    assert.deepEqual(kiro, new Set(NOMES));
    assert.ok(r.texto.includes("| **sa-desenvolvedor** |"));
    assert.deepEqual(main().tocados, []);  // nada a mudar
    fs.appendFileSync(path.join(projeto, ".opencode/agents/sa-especificador.md"), "x");
    assert.deepEqual(main().tocados.map((l) => l.split(" ")[0]), ["alterado"]);
  });

  test("os arquivos gerados dos agentes que saíram (os 4 da 3.0.2 e os de toolkit) saem nos dois alvos", () => {
    config({ ...toolkit(), alvos: ["opencode"] });
    const velhos = [".kiro/agents/sa-revisor.json", ".kiro/agents/sa-autopilot.json", ".opencode/agents/sa-verificador.md", ".opencode/agents/sa-pesquisador.md",
      ".opencode/agents/batch-job.md", ".kiro/agents/batch-step.json"];
    escrever(Object.fromEntries([...velhos, ".opencode/agents/meu-agente.md"].map((f) => [f, "velho"])));
    const seco = main();
    for (const f of velhos) assert.ok(seco.tocados.some((l) => l.startsWith(`sai ${path.join(projeto, f)} (`)), f);
    assert.ok(fs.existsSync(path.join(projeto, velhos[0])));
    const r = main({ gravar: true });
    assert.ok(r.tocados.includes(`removido ${path.join(projeto, ".kiro/agents/sa-revisor.json")} (o agente saiu na 3.0.2)`), String(r.tocados));
    assert.ok(r.tocados.includes(`removido ${path.join(projeto, ".opencode/agents/batch-job.md")} (agente de toolkit: saiu na 3.0.2)`));
    for (const f of velhos) assert.ok(!fs.existsSync(path.join(projeto, f)), f);
    assert.ok(fs.existsSync(path.join(projeto, ".opencode/agents/meu-agente.md")));  // o do projeto fica
  });

  test("só opencode sem kiro instalado", () => {
    fs.rmSync(path.join(home, ".kiro"), { recursive: true, force: true });
    config({ alvos: ["opencode"] });
    main({ gravar: true });
    assert.equal(lista(path.join(projeto, ".opencode/agents"), ".md").filter((f) => f.startsWith("sa-")).length, 2);
    assert.ok(!fs.existsSync(path.join(projeto, ".kiro/agents")));
    assert.throws(() => main({ alvo: "cursor" }), { message: /alvo desconhecido \['cursor'\]/ });
  });

  test("agentes.json inválido sai sem traceback", () => {
    fs.mkdirSync(path.join(projeto, ".sabia/config"), { recursive: true });
    fs.writeFileSync(path.join(projeto, ".sabia/config/agentes.json"), "{ruim");
    assert.throws(() => main(), { message: /agentes\.json/ });
    config({ papeis: {} });
    assert.throws(() => main(), { message: /agentes\.json/ });
  });

  test("gerador fora do repo acha o mestre pelo framework", async () => {
    // o módulo copiado para fora do repositório só enxerga o framework passado: fluxo/, template/ e os assets da setup
    const copia = path.join(tmp, "instalado/cli");
    fs.mkdirSync(copia, { recursive: true });
    for (const f of ["agentes.mjs", "compilar.mjs", "equipes.mjs", "framework.mjs", "perfil.mjs", "repositorios.mjs", "package.json"]) fs.copyFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), f), path.join(copia, f));
    const fw = path.join(tmp, "fw");
    for (const d of ["fluxo", "template", "skills/sa-setup/assets"]) fs.cpSync(path.join(REPO, d), path.join(fw, d), { recursive: true });
    fs.copyFileSync(path.join(REPO, "plugin.json"), path.join(fw, "plugin.json"));
    const pf = "fluxo/sa-desenvolver/codificar/passos/validar.md";
    escrever({ [`.sabia/${pf}`]: `---\n{"base": "${base(pf)}"}\n---\n## Entrada\n` });
    config({ alvos: ["opencode"] });
    const m = await import(pathToFileURL(path.join(copia, "agentes.mjs")).href);
    m.gerarProjeto({ projeto, framework: fw, gravar: true });
    assert.ok(fs.readFileSync(path.join(projeto, ".opencode/agents/sa-desenvolvedor.md"), "utf8").includes("- passo `validar`: leia"));
  });

  test("base pela linha de comando", () => {
    for (const [arg, rel] of [["sa-desenvolver.codificar.validar", "fluxo/sa-desenvolver/codificar/passos/validar.md"],
      ["sa-desenvolver/pr.md", "template/sa-desenvolver/pr.md"],
      ["sa-desenvolver.codificar.entrada", "fluxo/entrada.md"]])  // passo compartilhado: a base é a de fluxo/entrada.md
      assert.equal(g.baseDe(arg, REPO), base(rel), arg);
    assert.throws(() => g.baseDe("sa-desenvolver.codificar.nada", REPO), Error);
    assert.equal(g.baseDe("requisitos/template-hf.md", REPO), base("template/requisitos/template-hf.md"));
    // o template de tipo de um toolkit, citado como no sabia.md: relativo à raiz do projeto, absoluto ou com ~
    const tk = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-tk-"));
    fs.mkdirSync(path.join(tk, ".agents/skills/casa/template"), { recursive: true });
    fs.writeFileSync(path.join(tk, ".agents/skills/casa/template/template-hf.md"), "# HF da casa\n");
    const sha = g.sha12(path.join(tk, ".agents/skills/casa/template/template-hf.md"));
    assert.equal(g.baseDe(".agents/skills/casa/template/template-hf.md", REPO, tk), sha);
    assert.equal(g.baseDe(path.join(tk, ".agents/skills/casa/template/template-hf.md"), REPO), sha);
    fs.rmSync(tk, { recursive: true, force: true });
  });
});

describe("SabiaMd", () => {
  test("F09 a tabela da seção Equipes sai do agentes.json, uma linha por equipe, e o gerador a imprime", () => {
    const eq = (sigla, nome, sub) => ({ sigla, nome, planejamento: `.sabia/planejamento${sub}`, branch_base: `develop-${sigla}` });
    assert.deepEqual(g.tabelaDeEquipes({ equipes: [eq("cor", "Core | base", "/cor"), eq("pag", "Pagamentos", "/pag")], ids_com_sigla: true }), [
      "| Sigla | Equipe | Pasta (`<planejamento>`) | Branch base | Id |", "|---|---|---|---|---|",
      "| `cor` | Core \\| base | `.sabia/planejamento/cor` | `develop-cor` | `cor-ft-nnn` |",
      "| `pag` | Pagamentos | `.sabia/planejamento/pag` | `develop-pag` | `pag-ft-nnn` |"]);
    const modelo = fs.readFileSync(path.join(ASSETS, "../steering/sabia.md"), "utf8");  // o modelo tem o mesmo cabeçalho
    assert.ok(modelo.includes(g.tabelaDeEquipes({ equipes: [eq("cor", "Core", "")], ids_com_sigla: true })[0]));
  });
  test("sabia.md montado do arquivo antigo é apontado", () => {
    const modelo = fs.readFileSync(path.join(ASSETS, "../steering/sabia.md"), "utf8");
    const p = fs.mkdtempSync(path.join(tmp, "sm-"));
    fs.mkdirSync(path.join(p, ".sabia"));
    const f = path.join(p, ".sabia/sabia.md");
    fs.writeFileSync(f, modelo);
    assert.deepEqual(g.conferirSabiaMd(p, REPO), []);
    fs.writeFileSync(f, modelo.replace(/^\| Telas \|.*\n/m, "| Protótipo | x |\n"));
    const [falta, sobra] = g.conferirSabiaMd(p, REPO);
    assert.ok(falta.includes("sem estas linhas do modelo (assets/steering/sabia.md): Especificação › Telas;"));
    assert.ok(sobra.includes("com linhas que não estão no modelo (assets/steering/sabia.md): Especificação › Protótipo;"));
    fs.writeFileSync(f, "# notas da pessoa\n\n## Projeto\n");
    assert.deepEqual(g.conferirSabiaMd(p, REPO), []);
  });
});

test("agentes.json: o prefixo da branch é um por tipo, nunca um texto só", () => {
  const base = { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], ids_com_sigla: false };
  const valida = (p) => g.validarCfg({ ...base, prefixo_branch: p }, { agentes: {} });
  valida({ fatia: "feature/", bug: "bugfix/", urgente: "hotfix/" });
  valida({ fatia: "", bug: "", urgente: "" });
  for (const ruim of ["feature/", { fatia: "feature/", bug: "bugfix/" }, { fatia: "feature/", bug: "bugfix/", urgente: "hotfix/", outro: "x/" }, { fatia: 1, bug: "bugfix/", urgente: "hotfix/" }]) assert.throws(() => valida(ruim), /prefixo_branch/);
});
