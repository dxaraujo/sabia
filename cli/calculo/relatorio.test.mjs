// node --test   (nesta pasta) — o relatório para a direção: o exemplo da migração, sem id de regra, de fatia nem nome de pessoa.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { gerarMigracao } from "../exemplos/migracao.mjs";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { documentosDoProjeto } from "../conferencia/documentos.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { relatorioDe } from "./relatorio.mjs";

const base = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-rel-")), raiz = path.join(base, "migracao"), hoje = new Date().toISOString().slice(0, 10);
gerarMigracao(raiz, path.join(base, "remoto.git"), { hoje });
after(() => fs.rmSync(base, { recursive: true, force: true }));
const nomes = () => JSON.parse(fs.readFileSync(path.join(raiz, PLAN, "equipe.json"), "utf8")).membros.flatMap((m) => [m.nome, m.usuario]);

test("relatório: no exemplo da migração, o cabeçalho, quanto andou, as releases e as próximas", () => {
  const agora = new Date(), st = statusDoProjeto({ projeto: raiz, exec: () => ({ status: 1, stdout: "" }), agora }), r = relatorioDe(documentosDoProjeto(raiz, st.quadro.itens, { agora }), { nome: "migracao" });
  assert.deepEqual([r.cabecalho.projeto, r.cabecalho.data, r.cabecalho.farol, r.cabecalho.situacao], ["migracao", hoje, "verde", null]);
  assert.match(r.cabecalho.prazo, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(r.andou.unidade, "itens");
  assert.ok(r.andou.pct > 0 && r.andou.pct < 100 && r.andou.p50 <= r.andou.p85);
  // no escopo fechado, a release traz o fim estimado pelo conteúdo e o percentual; sem prazo nem alerta por release
  assert.deepEqual(r.releases.map((x) => x.nome), ["Empréstimo", "Renovação", "Reserva", "Virada"]);
  assert.ok(r.releases.every((x) => x.prazo === null && x.alerta === null && /^\d{4}-\d{2}-\d{2}$/.test(x.fim) && Number.isInteger(x.pct)));
  assert.equal(r.releases[0].frase, "o balcão empresta e cobra sem o sistema antigo");
  assert.deepEqual(r.proximas.map((x) => x.nome), ["Renovação", "Reserva", "Virada"]);
  const texto = JSON.stringify(r);
  assert.doesNotMatch(texto, /RN-|FT-|bib-|EMP-/i);
  for (const n of nomes()) assert.ok(!texto.includes(n), `o relatório cita ${n}`);
});

test("relatório: atrasado e em risco só no cabeçalho, pelo prazo do projeto; o entregue desde a data", () => {
  const rel = (o, b) => ({ concluida_em: null, objetivos: ["x"], subs: [], marca: null, total: 2, feitos: 1, previsao: null, fim: "2027-01-10", prazo: null, ...o, release: o.release ?? b });
  const doc = (prazo, farol, releases) => ({ hoje: "2027-01-05", escopo: "fechado", prazo, burnup: { farol, concluido_em: null, previsao: { p50: "2027-02-01", p85: "2027-03-01" }, pontos: [{ pct: 40 }], periodos: [{ inicio: "2026-12-21", fim: "2026-12-27" }, { inicio: "2026-12-28", fim: "2027-01-03" }, { inicio: "2027-01-04", fim: "2027-01-10" }] }, roadmap: { releases } });
  const rs = [rel({ release: "A", concluida_em: "2026-12-29" }), rel({ release: "B", concluida_em: "2026-12-20" }), rel({ release: "C", marca: "em curso" })];
  assert.equal(relatorioDe(doc("2027-01-04", "vermelho", rs)).cabecalho.situacao, "atrasado");
  assert.equal(relatorioDe(doc("2027-02-15", "amarelo", rs)).cabecalho.situacao, "em risco");
  assert.equal(relatorioDe(doc("2027-03-15", "verde", rs)).cabecalho.situacao, null);
  // sem --desde, o início do último período fechado; com ele, desde a data
  assert.deepEqual(relatorioDe(doc("2027-03-15", "verde", rs)).entregues.map((x) => x.nome), ["A"]);
  assert.deepEqual(relatorioDe(doc("2027-03-15", "verde", rs), { desde: "2026-12-01" }).entregues.map((x) => x.nome), ["B", "A"]);
  assert.equal(relatorioDe(doc("2027-03-15", "verde", rs)).releases[2].pct, 50);
  // no escopo aberto, a release traz o prazo declarado e o alerta dela; o cabeçalho não diz atrasado
  const aberto = relatorioDe({ ...doc(null, null, [rel({ release: "D", prazo: "em risco", fim: "2027-01-20" })]), escopo: "aberto", burnup: null });
  assert.deepEqual([aberto.cabecalho.situacao, aberto.andou, aberto.releases[0].prazo, aberto.releases[0].alerta, aberto.releases[0].fim], [null, null, "2027-01-20", "em risco", null]);
});
