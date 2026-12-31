// node --test   (nesta pasta) — nenhum arquivo do planejamento fica solto, e o mapa da migração acompanha toda gravação.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { executar } from "../acoes/executar.mjs";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { gerarMigracao } from "../exemplos/migracao.mjs";
import { commit } from "../acoes/gravar-na-base.mjs";
import { migracaoDoProjeto } from "./sincronia.mjs";
import { situacaoDaPergunta } from "./reversa.mjs";
import { tabela } from "../projeto/tabela.mjs";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "../.."), base = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-sinc-")), exec = (c, a, o) => spawnSync(c, a, { encoding: "utf8", ...o });
after(() => fs.rmSync(base, { recursive: true, force: true }));

test("todo arquivo do planejamento tem fluxo que o usa e lugar no painel", () => {
  const textos = (d) => fs.readdirSync(path.join(RAIZ, d), { recursive: true }).map(String).filter((f) => f.endsWith(".md")).map((f) => fs.readFileSync(path.join(RAIZ, d, f), "utf8")).join("\n");
  const fluxos = textos("fluxo"), doNavegador = fs.readdirSync(path.join(RAIZ, "cli/painel/navegador"), { recursive: true }).map(String).filter((f) => f.endsWith(".mjs")).map((f) => `painel/navegador/${f.slice(0, -4)}`);
  const painel = [...doNavegador, "painel/quadro", "painel/item", "painel/cerimonia", "conferencia/documentos", "migracao/sincronia", "situacao/status", "calculo/roadmap", "calculo/cronograma"].map((f) => fs.readFileSync(path.join(RAIZ, "cli", `${f}.mjs`), "utf8")).join("\n");
  for (const f of ["backlog.md", "acordos.json", "equipe.json", "roadmap.md", "cronograma.md", "cobertura.md", "molde-migracao.md", "confronto.md", "mapa-migracao.md", "cenarios.md", "extracao.json", "provas/", "atualizacao.md", "kanban.md", "sprint-<nn>.md", "historico-de-entregas.md", "regras-aprendidas.md", "requisitos/"]) {
    assert.ok(fluxos.includes(f), `nenhum fluxo usa o ${f}`); assert.ok(painel.includes(f.replace("sprint-<nn>.md", "sprint-")), `o painel não mostra o ${f}`);
  }
});

test("a gravação do agente e a do painel refazem o mapa no mesmo commit e dizem o que ficou fora de sincronia", () => {
  const raiz = path.join(base, "migracao"), hoje = new Date().toISOString().slice(0, 10), git = (...a) => execFileSync("git", ["-C", raiz, ...a], { encoding: "utf8" }).trim();
  gerarMigracao(raiz, path.join(base, "remoto.git"), { hoje });
  const back = path.join(raiz, PLAN, "backlog.md"), itens = () => tabela(fs.readFileSync(back, "utf8"), "id"), doMapa = () => git("show", "--name-only", "--format=", "HEAD").split("\n");
  // o agente cancela o item das reservas
  fs.writeFileSync(back, fs.readFileSync(back, "utf8").split("\n").map((l) => (l.startsWith("| bib-ft-009 |") ? l.replace("| aceita |", "| cancelada |") : l)).join("\n"));
  const r = commit("backlog: cancela", [`${PLAN}/backlog.md`], { projeto: raiz }, { exec });
  assert.match(r.texto, /o mapa da migração foi refeito e entrou neste commit[^]*fora de sincronia na migração[^]*sem destino: RES-02\.\.03, RES-05/);
  assert.deepEqual(doMapa().sort(), [`${PLAN}/backlog.md`, `${PLAN}/mapa-migracao.md`]); assert.equal(git("status", "--porcelain"), "");
  assert.match(fs.readFileSync(path.join(raiz, PLAN, "mapa-migracao.md"), "utf8"), /\| RES-02 \|.*\| sem destino \|/);
  git("push", "-q", "origin", "main");
  // a pessoa cancela outro pelo painel
  executar(raiz, { tipo: "cancelar", id: "bib-ft-007", motivo: "ninguém mais telefona" }, { exec, usuario: { usuario: "ana.souza", nome: "Ana Souza", produto: true }, agora: new Date() });
  assert.ok(doMapa().includes(`${PLAN}/mapa-migracao.md`)); assert.equal(git("status", "--porcelain"), "");
  const m = migracaoDoProjeto({ raiz, hoje, backlog: itens() });
  assert.equal(m.contas["sem destino"], 4); assert.ok(m.pontos.some((p) => /REN-05/.test(p.texto)));
});

test("a situação da pergunta: respondida, vencida (sem resposta e o Até antes de hoje) ou aberta", () => {
  const de = (p) => situacaoDaPergunta(p, "2027-01-10");
  assert.deepEqual([de({ resposta: "sim", ate: "2027-01-01" }), de({ resposta: null, ate: "2027-01-09" }), de({ resposta: null, ate: "2027-01-10" }), de({ resposta: null, ate: null }), de({ ate: "logo" })],
    ["respondida", "vencida", "aberta", "aberta", "aberta"]);
});
