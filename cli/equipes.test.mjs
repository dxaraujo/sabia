// node --test   (nesta pasta) — equipes, siglas e o formato do id (F01 do Sabiá 3).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { elmDe, ATA_NO_NOME, ID_ITEM, ID_NO_TEXTO, RESERVADAS, arquivadaDoId, branchDoId, idDoNome, equipeAtiva, equipeDoId, errosDeEquipes, lerEquipes, nomeDoId, partesDoId, proximoId, siglaDoCfg, branchBaseDe } from "./equipes.mjs";
import { spawnSync } from "node:child_process";
import { atualizarBase } from "./acoes.mjs";
import { migrarCfg, validarCfg } from "./agentes.mjs";
import * as s from "./sabia.mjs";
import { errosDoPerfil, gravarPerfil, lerPerfil } from "./perfil.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "equipes-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

const COR = { sigla: "cor", nome: "Core", planejamento: ".sabia/planejamento/cor", branch_base: "develop-cor", branches_base: { frontend: "dev-cor" } };
const PAG = { sigla: "pag", nome: "Pagamentos", planejamento: ".sabia/planejamento/pag", branch_base: "develop-pag" };
const UMA = { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], ids_com_sigla: true };
const DUAS = { equipes: [COR, PAG], integracao: "develop", ids_com_sigla: true };
const erros = (cfg) => errosDeEquipes(cfg).join("\n");

function projeto(nome, cfg, arquivos = {}) {
  const p = path.join(raiz, nome);
  for (const [f, c] of Object.entries({ ".sabia/config/agentes.json": cfg, ...arquivos })) {
    fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true });
    fs.writeFileSync(path.join(p, f), typeof c === "string" ? c : JSON.stringify(c));
  }
  return p;
}
/** O git de mentira: a branch atual e o usuário. */
const git = ({ branch = "main", email = "", nome = "" } = {}) => (cmd, a) => {
  const k = a.slice(2).join(" ");
  if (k === "rev-parse --abbrev-ref HEAD") return { status: 0, stdout: branch + "\n" };
  if (k === "config user.email") return { status: email ? 0 : 1, stdout: email + "\n" };
  if (k === "config user.name") return { status: nome ? 0 : 1, stdout: nome + "\n" };
  return { status: 1, stdout: "" };
};
const equipeJson = (...usuarios) => ({ membros: usuarios.map((u) => ({ nome: u, usuario: u, ativo: true })) });

test("F01 CT-01 sigla de 3 a 10 letras e números, só em minúsculas, única e fora das séries do Sabiá", () => {
  const com = (sigla, outra = PAG) => ({ ...DUAS, equipes: [{ ...COR, sigla }, outra] });
  for (const boa of ["cad", "cadas", "c0r", "cobranca", "cobranca20", "123"]) assert.equal(erros(com(boa)), "", boa);
  for (const ruim of ["co", "cobrancas20", "cór", "co-r", "co_r", "cor ", "COR", "Cor"]) assert.match(erros(com(ruim)), /de 3 a 10 letras e números, só em minúsculas/, ruim);
  assert.match(erros(com("COR")), /use 'cor' \(o npx sabia atualizar troca\)/);
  assert.match(erros(com("pag")), /sigla 'pag' repetida/);
  assert.match(erros(com("ata")), /sigla 'ata' é uma série do Sabiá/);
  for (const r of RESERVADAS.filter((x) => x.length >= 3).map((x) => x.toLowerCase())) assert.match(erros(com(r)), new RegExp(`sigla '${r}' é uma série do Sabiá`), r);
  assert.ok(["EP", "FT", "AT", "ATA", "ADR", "RNF", "DEV", "ESP", "ATD", "REV"].every((x) => RESERVADAS.includes(x)));
});

test("F01 CT-02 integracao só com duas equipes ou mais", () => {
  assert.match(erros({ ...UMA, integracao: "develop" }), /integracao: só com duas equipes ou mais/);
  assert.equal(erros(DUAS), "");
  assert.equal(erros({ ...DUAS, integracao: undefined }), "");
  assert.match(erros({ produto: ".sabia/planejamento", branch_base: "main", integracao: "develop" }), /Sabiá 2/);
});

test("F01 CT-03 cada equipe tem a sua pasta de planejamento, uma fora da outra", () => {
  assert.match(erros({ ...DUAS, equipes: [COR, { ...PAG, planejamento: ".sabia/planejamento/cor/" }] }), /a mesma pasta de planejamento/);
  assert.match(erros({ ...DUAS, equipes: [COR, { ...PAG, planejamento: ".sabia/planejamento/cor/pag" }] }), /pasta de planejamento dentro da outra/);
  assert.match(erros({ ...DUAS, equipes: [COR, { ...PAG, planejamento: ".sabia/planejamento" }] }), /pasta de planejamento dentro da outra/);
  assert.match(erros({ ...DUAS, equipes: [COR, { ...PAG, planejamento: "docs/pag" }] }), /fica em \.sabia\/planejamento\//);
  assert.match(erros({ ...UMA, equipes: [{ ...UMA.equipes[0], planejamento: ".sabia/planejamento/pab" }] }), /com uma equipe só, o planejamento é \.sabia\/planejamento/);
});

test("F01 CT-04 um regex de id só: com a sigla, e sem ela só na leitura do id antigo", () => {
  for (const ok of ["cor-ft-031", "COR-FT-031", "cadas-ep-04", "FT-031", "pag-at-012", "cor-ata-07", "cobranca20-ft-031", "c0r-ep-04", "123-ft-001"]) assert.ok(ID_ITEM.test(ok), ok);
  for (const ruim of ["co-ft-031", "cor-ft-", "cobrancas20-ft-031", "cor-ft-123456", "cor ft-031"]) assert.ok(!ID_ITEM.test(ruim), ruim);
  assert.deepEqual(partesDoId("cor-ft-031"), { sigla: "cor", serie: "ft", numero: 31 });
  assert.deepEqual(partesDoId("COR-FT-031"), { sigla: "cor", serie: "ft", numero: 31 });  // o Sabiá 2 gravou em maiúsculas
  assert.deepEqual(partesDoId("EP-04"), { sigla: null, serie: "ep", numero: 4 });
  assert.deepEqual(["COR-FT-031-exportar.md", "ft-031-exportar.md", "cor-ep-04-cadastro", "EP-04-cadastro", "notas.md"].map(idDoNome), ["cor-ft-031", "ft-031", "cor-ep-04", "ep-04", null]);
  assert.deepEqual("a cor-ft-031 depende da FT-030 e da cadas-ep-04".match(new RegExp(ID_NO_TEXTO.source, "g")), ["cor-ft-031", "FT-030", "cadas-ep-04"]);
});

const PERFIL = ".sabia/local/perfil.json";
const perfil = (ativa, equipes = ["cor", "pag"], extra = {}) => ({ [PERFIL]: { usuario: "ana", equipes, ativa, autonomia: "IA supervisionada", ...extra } });

test("F01 CT-05 a equipe ativa pela ordem (opção, sigla do id, única, perfil), sempre dizendo por onde", () => {
  const p = projeto("ct05", DUAS, perfil("pag"));
  const ativa = (o, raiz = p) => { const r = equipeAtiva({ raiz, ...o }); return [r.equipe?.sigla ?? null, r.por]; };
  assert.deepEqual(ativa({ equipe: "cor", id: "PAG-FT-031" }), ["cor", "opcao"]);
  assert.deepEqual(ativa({ id: "COR-FT-002" }), ["cor", "id"]);
  assert.deepEqual(ativa({}), ["pag", "perfil"]);
  // dentro da worktree do autopilot, vale o perfil da raiz do projeto
  assert.deepEqual(ativa({ cfg: DUAS }, path.join(p, ".sabia/local/wt/pag-ft-001/frontend")), ["pag", "perfil"]);
  const sem = equipeAtiva({ raiz: projeto("ct05-sem", DUAS) });
  assert.deepEqual([sem.equipe, sem.por, sem.candidatas, sem.perfil], [null, "pergunte", ["cor", "pag"], false]);
  assert.throws(() => ativa({ equipe: "XYZ" }), /--equipe XYZ: não é equipe do projeto \(cor, pag\)/);
  assert.throws(() => ativa({ id: "XYZ-FT-001" }), /a sigla xyz não é de nenhuma equipe/);
  assert.throws(() => ativa({}, projeto("ct05-ruim", DUAS, perfil("xyz", ["cor", "xyz"]))), /perfil\.json: equipes: xyz não é equipe do projeto \(cor, pag\)/);
  const u = projeto("ct05-uma", UMA);
  assert.deepEqual(ativa({}, u), ["pab", "unica"]);
});

test("F01 CT-05 o perfil: valida, grava juntando ao que existe e a --ativa entra nas equipes", () => {
  const p = projeto("ct05-perfil", DUAS), siglas = ["cor", "pag"];
  assert.equal(lerPerfil(p, siglas), null);
  assert.throws(() => gravarPerfil(p, { usuario: "ana", equipes: ["cor", "pag"], autonomia: "manual" }, siglas), /ativa: uma das suas equipes \(cor, pag\)/);
  assert.deepEqual(gravarPerfil(p, { usuario: "ana", equipes: ["COR"], autonomia: "manual" }, siglas), { usuario: "ana", equipes: ["cor"], ativa: "cor", autonomia: "manual" });
  assert.deepEqual(gravarPerfil(p, { ativa: "pag" }, siglas), { usuario: "ana", equipes: ["cor", "pag"], ativa: "pag", autonomia: "manual" });
  assert.equal(JSON.parse(fs.readFileSync(path.join(p, PERFIL), "utf8")).$schema, "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/perfil.schema.json");
  assert.throws(() => gravarPerfil(p, { autonomia: "autopilot" }, siglas), /autonomia: "IA supervisionada", "IA autopilot", "manual"/);
  assert.throws(() => gravarPerfil(p, { usuario: "ana souza" }, siglas), /usuario: o seu usuário do GitLab/);
  assert.deepEqual(gravarPerfil(projeto("ct05-uma-perfil", UMA), { usuario: "bia", autonomia: "IA autopilot" }, ["pab"]), { usuario: "bia", equipes: ["pab"], ativa: "pab", autonomia: "IA autopilot" });
  assert.deepEqual(errosDoPerfil({ usuario: "ana", equipes: ["cor"], ativa: "cor", autonomia: "manual", tema: "x" }), ["chave desconhecida: tema"]);
});

test("F01 CT-05 sabia equipe e sabia perfil: --json, e o código 2 sem o perfil", async () => {
  const p = projeto("ct05-cli", DUAS, { ".sabia/planejamento/cor/equipe.json": equipeJson("bia"), ".sabia/planejamento/pag/equipe.json": equipeJson("ana", "bia") });
  const logs = [], log = s.ctx.log, exec = s.ctx.exec;
  s.ctx.log = (x) => logs.push(String(x));
  s.ctx.exec = () => ({ status: 0, stdout: "" });
  try {
    assert.equal(await s.main(["equipe", "--projeto", p]), 2);
    assert.match(logs.pop(), /esta máquina não tem o \.sabia\/local\/perfil\.json: preencha com npx sabia perfil[^\n]*— cor, pag/);
    assert.equal(await s.main(["perfil", "--json", "--projeto", p]), 2);
    assert.deepEqual(JSON.parse(logs.pop()), { arquivo: PERFIL, existe: false, equipes_do_projeto: ["cor", "pag"], sugestao: { usuario: null, equipes: [], de: "o git não tem user.email nem user.name" } });
    // a sugestão sai do e-mail do git, procurado nos equipe.json
    s.ctx.exec = (cmd, a) => (a.at(-1) === "user.email" ? { status: 0, stdout: "Ana@empresa.gov.br\n" } : { status: 1, stdout: "" });
    assert.equal(await s.main(["perfil", "--json", "--projeto", p]), 2);
    assert.deepEqual(JSON.parse(logs.pop()).sugestao, { usuario: "ana", equipes: ["pag"], de: "user.email Ana@empresa.gov.br" });
    s.ctx.exec = () => ({ status: 0, stdout: "" });
    assert.equal(await s.main(["perfil", "--usuario", "ana", "--equipes", "cor,pag", "--ativa", "cor", "--autonomia", "IA supervisionada", "--projeto", p]), 0);
    assert.match(logs.pop(), /^usuário\s+ana\nequipes\s+cor, pag\nativa\s+cor\nautonomia\s+IA supervisionada\narquivo\s+\.sabia\/local\/perfil\.json\s+gravado/);
    assert.equal(await s.main(["equipe", "--json", "--projeto", p]), 0);
    assert.deepEqual(JSON.parse(logs.pop()), { sigla: "cor", nome: "Core", planejamento: ".sabia/planejamento/cor", branch_base: "develop-cor",
      bases: { ".": "develop-cor", frontend: "dev-cor" }, integracao: "develop", padrao_id: "cor-<série>-<n>", ids_com_sigla: true, por: "perfil", modo: "kanban", escopo: "aberto", meta: null, prazo: null, trabalho: ".sabia/planejamento/cor/kanban.md" });
    assert.equal(await s.main(["equipe", "--id", "PAG-FT-001", "--projeto", p]), 0);
    assert.match(logs.pop(), /^equipe\s+pag\s+Pagamentos[\s\S]*por\s+id/);
    s.ctx.exec = () => ({ status: 1, stdout: "" });  // o .sabia/local/ fora do .gitignore
    assert.equal(await s.main(["perfil", "--ativa", "pag", "--json", "--projeto", p]), 0);
    const r = JSON.parse(logs.pop());
    assert.deepEqual([r.ativa, r.aviso], ["pag", "o .sabia/local/ não está no .gitignore: acrescente-o, senão o perfil vai para o git"]);
    assert.equal(await s.main(["perfil", "--ativa", "xyz", "--projeto", p]), 1);
  } finally { s.ctx.log = log; s.ctx.exec = exec; }
});

test("F01 CT-06 ids_com_sigla: obrigatória com equipes; false aceita o id antigo, true o recusa", () => {
  assert.match(erros({ equipes: UMA.equipes }), /ids_com_sigla: true \(projeto novo\) ou false/);
  assert.match(erros({ ...UMA, ids_com_sigla: "sim" }), /ids_com_sigla/);
  const legado = lerEquipes({ ...UMA, ids_com_sigla: false }), novo = lerEquipes(UMA);
  assert.equal(equipeDoId("FT-031", legado).sigla, "pab");
  assert.equal(equipeDoId("pab-ft-031", legado).sigla, "pab");
  assert.equal(equipeDoId("PAB-FT-031", novo).sigla, "pab");
  assert.throws(() => equipeDoId("FT-031", novo), /id 'FT-031' sem a sigla da equipe: use pab-ft-031/);
  const p = projeto("ct06", { ...UMA, ids_com_sigla: false });
  assert.deepEqual([equipeAtiva({ raiz: p, exec: git(), id: "FT-031" }).equipe.sigla, equipeAtiva({ raiz: p, exec: git(), id: "FT-031" }).por], ["pab", "id"]);
});

test("F01 CT-08 ids_com_sigla false só com uma equipe", () => {
  assert.match(erros({ ...DUAS, ids_com_sigla: false }), /ids_com_sigla: false só com uma equipe/);
  assert.equal(erros({ ...UMA, ids_com_sigla: false }), "");
});

test("F06 D1 projeto do Sabiá 2 (sem equipes): recusado, com o comando da migração", () => {
  const cfg = { produto: ".sabia/planejamento", branch_base: "develop" };
  assert.match(erros(cfg), /o projeto é do Sabiá 2 \(sem a chave equipes\): rode npx sabia atualizar/);
  assert.throws(() => lerEquipes(cfg), /Sabiá 2/);
  const p = projeto("ct07", cfg);
  assert.throws(() => equipeAtiva({ raiz: p, exec: git({ branch: "feature/FT-031" }) }), /Sabiá 2/);
  assert.equal(branchBaseDe(p), null);
  assert.equal(branchBaseDe(projeto("ct07-uma", UMA)), "develop");
  assert.equal(branchBaseDe(projeto("ct07-duas", DUAS)), null);
});

test("F01 o esquema do agentes.json aceita as chaves novas e recusa o que a parte de equipes recusa", () => {
  const perfis = { agentes: {} };
  const repositorios = [{ nome: "backend", caminho: ".", remoto: "git@x:g/b.git", principal: true }, { nome: "frontend", caminho: "repos/frontend", remoto: "git@x:g/f.git" }];
  assert.doesNotThrow(() => validarCfg({ ...DUAS, repositorios }, perfis));
  assert.throws(() => validarCfg(DUAS, perfis), /equipes \(cor\): branches_base cita 'frontend', e o projeto não tem a chave repositorios/);
  assert.doesNotThrow(() => validarCfg(UMA, perfis));
  assert.throws(() => validarCfg({ produto: ".sabia/planejamento", branch_base: "main" }, perfis), /o projeto é do Sabiá 2 \(sem a chave equipes\): rode npx sabia atualizar/);
  assert.throws(() => validarCfg({ ...DUAS, ids_com_sigla: false }, perfis), /agentes\.json: .*ids_com_sigla: false só com uma equipe/);
  assert.throws(() => validarCfg({ ...UMA, equipes: [{ ...UMA.equipes[0], cor: "azul" }] }, perfis), /equipes\[0\] \(pab\): chave fora do esquema \['cor'\]/);
});

test("nomes derivados do id (F03): a pasta, a arquivada, a branch e a ata casam a sigla", () => {
  assert.ok(nomeDoId("cor-ft-031-exportar", "COR-FT-031"));
  assert.ok(nomeDoId("COR-FT-031-exportar.md", "COR-FT-031"));
  assert.ok(!nomeDoId("pag-ft-031-exportar", "COR-FT-031"));
  assert.ok(!nomeDoId("ft-031-exportar", "COR-FT-031"));
  assert.ok(!nomeDoId("cor-ft-031-exportar", "FT-031"));
  assert.ok(!nomeDoId("cor-ft-0310-x", "COR-FT-031"));
  assert.ok(arquivadaDoId("2026-12-01-cor-ft-031-exportar", "COR-FT-031"));
  assert.ok(!arquivadaDoId("2026-12-01-cor-ft-031-exportar", "FT-031"));  // o includes antigo achava
  assert.ok(arquivadaDoId("2026-12-01-ft-031-exportar", "FT-031"));
  assert.ok(branchDoId("feature/COR-FT-031", "COR-FT-031"));
  assert.ok(branchDoId("feature/cor-ft-031-exportar-extrato", "COR-FT-031"));
  assert.ok(branchDoId("ft-031-exportar", "FT-031"));
  assert.ok(!branchDoId("feature/cor-ft-0310-x", "COR-FT-031"));
  assert.ok(!branchDoId("feature/pab-ft-031-x", "FT-031"));
  assert.ok(branchDoId("COR-FT-031", "cor-ft-031"));
  assert.ok(!branchDoId("feature/PAG-FT-031", "COR-FT-031"));
  assert.ok(!branchDoId("feature/PAG-FT-031", "FT-031"));
  assert.ok(!branchDoId(null, "FT-031"));
  assert.deepEqual("COR-ATA-07-2026-12-01-kickoff.md".match(ATA_NO_NOME).slice(1), ["COR-ATA-07", "2026-12-01", "kickoff"]);
  assert.deepEqual("ATA-02-2026-11-11-x.md".match(ATA_NO_NOME).slice(1), ["ATA-02", "2026-11-11", "x"]);
});

test("próximo id (F03): a sigla da única equipe, a numeração pela chave ids_com_sigla", () => {
  const ids = ["FT-031", "PAB-FT-010", "EP-03", "COR-FT-050"];
  assert.equal(proximoId(ids, "FT", { sigla: "PAB", ids_com_sigla: false }), "pab-ft-032");
  assert.equal(proximoId(ids, "FT", { sigla: "PAB", ids_com_sigla: true }), "pab-ft-011");
  assert.equal(proximoId(ids, "EP", { sigla: "PAB", ids_com_sigla: true }), "pab-ep-01");
  assert.equal(proximoId(ids, "FT"), "ft-032");  // Sabiá 2: só os sem sigla
  assert.deepEqual(siglaDoCfg(UMA), { sigla: "pab", ids_com_sigla: true });
  assert.deepEqual(siglaDoCfg({ branch_base: "main", produto: "docs" }), { sigla: null, ids_com_sigla: false });
});

test("pastas da spec com a sigla (F03): COR-FT-031 não acha a da PAG nem a antiga", async () => {
  const { pastasDaSpec } = await import("./status.mjs");
  const d = { ".kiro/specs": ["cor-ft-031-exportar", "pag-ft-031-outra", "ft-031-antiga"], "openspec/changes": [], "openspec/changes/archive": ["2026-12-01-cor-ft-031-x", "2026-12-01-pag-ft-031-y"] };
  assert.deepEqual(pastasDaSpec("/x", "COR-FT-031", (k) => d[k] ?? []).map((p) => p.pasta), [".kiro/specs/cor-ft-031-exportar", "openspec/changes/archive/2026-12-01-cor-ft-031-x"]);
  assert.deepEqual(pastasDaSpec("/x", "FT-031", (k) => d[k] ?? []).map((p) => p.pasta), [".kiro/specs/ft-031-antiga"]);
});

test("F07 duas equipes: o CLI lê e grava na pasta da equipe, com a base e o equipe.json dela", async () => {
  const { statusDoProjeto } = await import("./status.mjs");
  const { preparar, podeGravar } = await import("./acoes.mjs");
  const { metricasDoProjeto } = await import("./metricas.mjs");
  const CAB = "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
  const sprint = (id) => `# 2026/Sprint 01 · 2026-12-01 → 2026-12-31\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| ${id} | desenvolvimento | ana | | 2026-12-02 | |\n`;
  const p = projeto("f07", DUAS, {
    ".sabia/planejamento/cor/backlog.md": CAB + "| cor-ft-001 | Da COR | fatia | em-andamento | | | ana | | ana | | | | 2026-12-01 | |\n",
    ".sabia/planejamento/pag/backlog.md": CAB + "| pag-ft-007 | Da PAG | fatia | nova | | | | | caio | | | | 2026-12-01 | |\n",
    ".sabia/planejamento/cor/equipe.json": equipeJson("ana"), ".sabia/planejamento/pag/equipe.json": equipeJson("caio"),
    ".sabia/planejamento/cor/sprints/2026/sprint-01.md": sprint("cor-ft-001"), ".sabia/planejamento/pag/sprints/2026/sprint-01.md": sprint("pag-ft-007"),
    ...perfil("pag", ["cor", "pag"], { usuario: "caio" }),
  });
  const agora = new Date("2026-12-10T12:00:00Z"), ex = git({ branch: "develop-pag" });
  // a leitura: a pedida, ou a ativa do perfil
  assert.deepEqual(statusDoProjeto({ projeto: p, exec: ex, agora, equipe: "cor" }).quadro.itens.map((c) => c.id), ["cor-ft-001"]);
  const st = statusDoProjeto({ projeto: p, exec: ex, agora });
  assert.deepEqual([st.equipe.sigla, st.quadro.itens.map((c) => c.id), st.quadro.ativos], ["pag", ["pag-ft-007"], ["caio"]]);
  fs.rmSync(path.join(p, PERFIL));
  assert.throws(() => statusDoProjeto({ projeto: p, exec: git({ branch: "main" }), agora }), /várias equipes \(cor, pag\) e esta máquina não tem o \.sabia\/local\/perfil\.json[^]*; ou diga qual com --equipe/);
  // as métricas: por equipe, lado a lado, sem somar
  assert.deepEqual(metricasDoProjeto({ projeto: p, agora, todas: true }).equipes.map((m) => [m.sigla, m.equipe, m.sprint.arquivo]), [["cor", "cor", ".sabia/planejamento/cor/sprints/2026/sprint-01.md"], ["pag", "pag", ".sabia/planejamento/pag/sprints/2026/sprint-01.md"]]);
  // a escrita: o item novo nasce na pasta e com a sigla da equipe; a base é a dela
  const c = preparar(p, { tipo: "criar", item: "fatia", titulo: "Novo", pedido: "x" }, { usuario: { usuario: "ana", produto: true }, agora, equipe: "cor" });
  assert.deepEqual([c.id, Object.keys(c.arquivos)], ["cor-ft-002", [".sabia/planejamento/cor/backlog.md", ".sabia/planejamento/cor/fatias/cor-ft-002-novo.md"]]);
  const gitStatus = (branch) => (cmd, a) => (a.includes("rev-parse") ? { status: 0, stdout: branch + "\n" } : { status: 0, stdout: "" });
  assert.deepEqual(podeGravar(p, gitStatus("develop-pag"), { usuario: "ana" }, "cor"), { ok: false, motivo: "o projeto está na branch develop-pag; o quadro da equipe cor grava só na develop-cor" });
  assert.equal(podeGravar(p, gitStatus("develop-cor"), { usuario: "ana" }, "cor").ok, true);
});

test("F08 a gravação não desfaz o merge da integração ainda não publicado: segue sem nada novo no remoto e recusa com ele à frente", () => {
  const monta = (nome, { remoto = true, merge = true } = {}) => {
    const dir = path.join(raiz, nome), g = (p) => (...a) => {
      return spawnSync("git", ["-C", p, "-c", "user.name=Ana", "-c", "user.email=ana@x", "-c", "commit.gpgsign=false", ...a], { encoding: "utf8" });
    };
    const ok = (git, ...a) => { const r = git(...a); assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
    const grava = (p, git, f) => { fs.writeFileSync(path.join(p, f), f); ok(git, "add", f); ok(git, "commit", "-qm", f); };
    fs.mkdirSync(dir, { recursive: true });
    const origem = path.join(dir, "origem.git"), a = path.join(dir, "a"), b = path.join(dir, "b"), ga = g(a), gb = g(b);
    ok(g(dir), "init", "-q", "--bare", "-b", "develop", origem);
    ok(g(dir), "clone", "-q", origem, a);
    ok(ga, "checkout", "-qB", "develop"); grava(a, ga, "inicio"); ok(ga, "push", "-q", "-u", "origin", "develop");
    ok(ga, "checkout", "-qb", "develop-cor"); ok(ga, "push", "-q", "-u", "origin", "develop-cor");
    ok(g(dir), "clone", "-q", origem, b);
    // a integração recebe o trabalho da outra equipe; a base da cor anda no remoto
    ok(gb, "checkout", "-q", "develop"); grava(b, gb, "da-pag"); ok(gb, "push", "-q");
    ok(gb, "checkout", "-q", "develop-cor"); if (remoto) { grava(b, gb, "remoto-cor"); ok(gb, "push", "-q"); }
    // na máquina: o merge da integração e um commit de planejamento, ainda sem publicar
    ok(ga, "fetch", "-q"); grava(a, ga, "local-cor"); if (merge) ok(ga, "merge", "-q", "--no-edit", "origin/develop"); grava(a, ga, "triagem");
    return { ga, ok: (...x) => ok(ga, ...x) };
  };
  const falha = (r) => r.stderr;
  const parado = monta("f08-parado", { remoto: false }), antes = parado.ok("rev-parse", "HEAD");
  atualizarBase(parado.ga, falha, "develop");
  assert.equal(parado.ok("rev-parse", "HEAD"), antes);
  parado.ok("push", "-q");  // o merge da integração vai para a base sem --force
  const andou = monta("f08-andou"), local = andou.ok("rev-parse", "HEAD");
  assert.throws(() => atualizarBase(andou.ga, falha, "develop"), /merge ainda não publicado.*refaça o merge da develop/);
  assert.equal(andou.ok("rev-parse", "HEAD"), local);
  const comum = monta("f08-comum", { merge: false });  // sem merge local, o rebase de sempre, com ou sem integração
  atualizarBase(comum.ga, falha, "develop");
  assert.equal(comum.ok("log", "--format=%s", "-3"), "triagem\nlocal-cor\nremoto-cor");
  const uma = monta("f08-uma");  // uma equipe, sem integração: a regra de antes
  atualizarBase(uma.ga, falha);
  assert.equal(uma.ok("rev-list", "--merges", "origin/develop-cor..HEAD"), "");
});

test("F12 a chave elm não é da equipe no agentes.json: a recusa aponta o pa", () => {
  const e = { sigla: "cor", nome: "Core", planejamento: ".sabia/planejamento", branch_base: "develop" };
  assert.deepEqual(errosDeEquipes({ equipes: [e], ids_com_sigla: true }), []);
  assert.match(errosDeEquipes({ equipes: [{ ...e, elm: { time: "x" } }], ids_com_sigla: true }).join(), /elm: o time, a categoria e o backlog da equipe ficam no pa do ELM, em ccm\.equipes\.cor/);
});

test("sigla com número e até 10 caracteres: o id no texto, no nome do arquivo e na ata; o atualizar leva a maiúscula a minúscula", () => {
  assert.deepEqual("a cobranca20-ft-031 depende da FT-030".match(new RegExp(ID_NO_TEXTO.source, "g")), ["cobranca20-ft-031", "FT-030"]);
  assert.equal(idDoNome("cobranca20-ft-031-exportar.md"), "cobranca20-ft-031");
  assert.equal("cobranca20-ata-07-2026-12-01-kickoff.md".match(ATA_NO_NOME)[1], "cobranca20-ata-07");
  assert.equal(proximoId(["cobranca20-ft-031"], "ft", { sigla: "cobranca20", ids_com_sigla: true }), "cobranca20-ft-032");
  const m = migrarCfg({ equipes: [{ ...UMA.equipes[0], sigla: "PAB" }], ids_com_sigla: true }, null);
  assert.deepEqual([m.cfg.equipes[0].sigla, m.linhas], ["pab", ["equipes: sigla PAB → pab (só em minúsculas)"]]);
});

test("elmDe: sem a chave não há ELM; sem itens nem requisitos, as duas partes; false desliga só a sua", () => {
  assert.equal(elmDe({ elm: false }), null); assert.equal(elmDe({}), null);
  assert.deepEqual(elmDe({ elm: { pa: "bib", bundle: "x" } }), { pa: "bib", bundle: "x", itens: true, requisitos: true });
  assert.deepEqual(elmDe({ elm: { pa: "bib", itens: true, requisitos: false } }), { pa: "bib", bundle: null, itens: true, requisitos: false });
  assert.deepEqual(elmDe({ elm: { pa: "bib", itens: false } }), { pa: "bib", bundle: null, itens: false, requisitos: true });
});
