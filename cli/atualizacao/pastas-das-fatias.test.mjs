// A conversão que leva os arquivos de cada fatia à pasta dela.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { pastasDasFatias } from "./pastas-das-fatias.mjs";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-pastas-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const CAB = "| id | título | tipo | status |\n|---|---|---|---|\n";
function projeto(nome, linhas, arquivos) {
  const p = path.join(raiz, nome);
  for (const [f, t] of Object.entries({ [`${PLAN}/backlog.md`]: CAB + linhas.map((l) => `| ${l.join(" | ")} |\n`).join(""), ...arquivos })) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); }
  return p;
}
const todos = (p) => fs.readdirSync(p, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(p, path.join(e.parentPath, e.name)).split(path.sep).join("/")).filter((f) => !f.endsWith("backlog.md")).sort();
const le = (p, f) => fs.readFileSync(path.join(p, f), "utf8");

test("a ficha solta, a pasta dos requisitos e o que estava na spec vão à pasta da fatia; na spec fica o que a ferramenta exige", () => {
  const p = projeto("kiro", [["pab-ft-001", "Exportar", "fatia", "em-andamento"], ["pab-ep-01", "Épico", "épico", "fatiado"]], {
    [`${PLAN}/fatias/pab-ft-001-exportar.json`]: "{}\n", [`${PLAN}/fatias/pab-ft-001/requisitos/REG-1-a.md`]: "x\n",
    ".kiro/specs/pab-ft-001-exportar-csv/requirements.md": "x\n", ".kiro/specs/pab-ft-001-exportar-csv/.config.kiro": "{}", ".kiro/specs/pab-ft-001-exportar-csv/status.json": "{}\n",
    ".kiro/specs/pab-ft-001-exportar-csv/research.md": "x\n", ".kiro/specs/pab-ft-001-exportar-csv/CT.csv": "a\n", ".kiro/specs/pab-ft-001-exportar-csv/prototipos/v1/01-tela.png": "x",
  });
  assert.deepEqual(pastasDasFatias(p, PLAN), { itens: ["pab-ft-001"], avisos: [] });
  const F = `${PLAN}/fatias/pab-ft-001-exportar`, depois = [".kiro/specs/pab-ft-001-exportar-csv/.config.kiro", ".kiro/specs/pab-ft-001-exportar-csv/requirements.md",
    `${F}/CT.csv`, `${F}/pab-ft-001-exportar.json`, `${F}/prototipos/v1/01-tela.png`, `${F}/requisitos/REG-1-a.md`, `${F}/research.md`, `${F}/status.json`].sort();
  assert.deepEqual(todos(p), depois);
  assert.ok(!fs.existsSync(path.join(p, PLAN, "fatias/pab-ft-001")), "a pasta vazia sai");
  assert.deepEqual(pastasDasFatias(p, PLAN), { itens: [], avisos: [] });
  assert.deepEqual(todos(p), depois);
});

test("a spec arquivada do OpenSpec também; a que ficou vazia sai, e o status do item sem ficha ganha a pasta com o título", () => {
  const A = "openspec/changes/archive/2026-11-18-pab-bg-002-corrigir";
  const p = projeto("openspec", [["pab-bg-002", "Corrigir o Total", "bug", "concluida"]], { [`${A}/status.json`]: "{}\n", "openspec/changes/pab-bg-0020-outro/status.json": "{}\n" });
  assert.deepEqual(pastasDasFatias(p, PLAN).itens, ["pab-bg-002"]);
  assert.deepEqual(todos(p), [`${PLAN}/fatias/pab-bg-002-corrigir-o-total/status.json`, "openspec/changes/pab-bg-0020-outro/status.json"]);  // o que não está no backlog fica
  assert.ok(!fs.existsSync(path.join(p, A)));
});

test("os links refeitos: os que apontam para o que mudou e os de dentro do que mudou; o endereço de fora e o que não mudou ficam", () => {
  const p = projeto("links", [["pab-ft-001", "A", "fatia", "em-andamento"]], {
    [`${PLAN}/fatias/pab-ft-001-a.json`]: "{}\n", [`${PLAN}/notas.md`]: "[f](fatias/pab-ft-001-a.json) [s](https://x.y/fatias/pab-ft-001-a.json) [b](backlog.md#x)\n",
    ".kiro/specs/pab-ft-001-a/design.md": "[p](research.md#achados) [f](../../../.sabia/planejamento/fatias/pab-ft-001-a.md)\n", ".kiro/specs/pab-ft-001-a/research.md": "[d](design.md) [s](status.json)\n", ".kiro/specs/pab-ft-001-a/status.json": "{}\n",
  });
  pastasDasFatias(p, PLAN);
  const F = "fatias/pab-ft-001-a";
  assert.equal(le(p, `${PLAN}/notas.md`), `[f](${F}/pab-ft-001-a.json) [s](https://x.y/fatias/pab-ft-001-a.json) [b](backlog.md#x)\n`);
  assert.equal(le(p, ".kiro/specs/pab-ft-001-a/design.md"), `[p](../../../${PLAN}/${F}/research.md#achados) [f](../../../${PLAN}/${F}/pab-ft-001-a.json)\n`);
  assert.equal(le(p, `${PLAN}/${F}/research.md`), "[d](../../../../.kiro/specs/pab-ft-001-a/design.md) [s](status.json)\n");
});

test("o que já existe no lugar novo não é trocado: fica nos dois, com o aviso", () => {
  const S = ".kiro/specs/pab-ft-001-a/status.json", N = `${PLAN}/fatias/pab-ft-001-a/status.json`;
  const p = projeto("existe", [["pab-ft-001", "A", "fatia", "em-andamento"]], { [S]: "antigo\n", [N]: "novo\n" });
  assert.deepEqual(pastasDasFatias(p, PLAN), { itens: [], avisos: [`${S}: já existe o ${N}; confira e apague o que sobra`] });
  assert.deepEqual([le(p, S), le(p, N)], ["antigo\n", "novo\n"]);
});

test("a ficha sem o slug no nome entra na pasta com o título; a de outro slug entra na pasta que já existe, com o aviso", () => {
  const p = projeto("sem-slug", [["pab-ft-001", "Exportar CSV", "fatia", "em-andamento"], ["pab-ft-002", "B", "fatia", "em-andamento"]], {
    [`${PLAN}/fatias/pab-ft-001.json`]: "um\n", ".kiro/specs/pab-ft-001-x/status.json": "{}\n",
    [`${PLAN}/fatias/pab-ft-002-b.json`]: "dois\n", [`${PLAN}/fatias/pab-ft-002-a/status.json`]: "{}\n",
  });
  assert.deepEqual(pastasDasFatias(p, PLAN), { itens: ["pab-ft-001", "pab-ft-002"], avisos: [`${PLAN}/fatias/pab-ft-002-b.json: entrou em ${PLAN}/fatias/pab-ft-002-a com o nome da pasta`] });
  assert.deepEqual(todos(p), [`${PLAN}/fatias/pab-ft-001-exportar-csv/pab-ft-001-exportar-csv.json`, `${PLAN}/fatias/pab-ft-001-exportar-csv/status.json`,
    `${PLAN}/fatias/pab-ft-002-a/pab-ft-002-a.json`, `${PLAN}/fatias/pab-ft-002-a/status.json`]);
  assert.equal(le(p, `${PLAN}/fatias/pab-ft-001-exportar-csv/pab-ft-001-exportar-csv.json`), "um\n");
});

test("com duas specs do mesmo id, a pasta da fatia leva só a de uma: a do projeto, ou a arquivada mais nova; a outra fica, com o aviso", () => {
  const A = "openspec/changes/archive";
  const p = projeto("duas", [["pab-ft-001", "A", "fatia", "em-andamento"], ["pab-bg-002", "C", "bug", "concluida"]], {
    ".kiro/specs/pab-ft-001-a/status.json": "kiro\n", "openspec/changes/pab-ft-001-a/research.md": "os\n", "openspec/changes/pab-ft-001-a/proposal.md": "p\n",
    [`${A}/2026-11-18-pab-bg-002-c/status.json`]: "velho\n", [`${A}/2026-12-01-pab-bg-002-c/status.json`]: "novo\n",
  });
  assert.deepEqual(pastasDasFatias(p, PLAN).avisos, [
    `openspec/changes/pab-ft-001-a: há outra spec do pab-ft-001, .kiro/specs/pab-ft-001-a, e a pasta da fatia levou a dela; confira e apague o que sobra`,
    `${A}/2026-11-18-pab-bg-002-c: há outra spec do pab-bg-002, ${A}/2026-12-01-pab-bg-002-c, e a pasta da fatia levou a dela; confira e apague o que sobra`,
  ]);
  assert.deepEqual(todos(p), [`${PLAN}/fatias/pab-bg-002-c/status.json`, `${PLAN}/fatias/pab-ft-001-a/status.json`, `${A}/2026-11-18-pab-bg-002-c/status.json`,
    "openspec/changes/pab-ft-001-a/proposal.md", "openspec/changes/pab-ft-001-a/research.md"]);
  assert.equal(le(p, `${PLAN}/fatias/pab-bg-002-c/status.json`), "novo\n");
});

test("o id sem a sigla da equipe não leva nada: a spec, achada pelo prefixo, podia ser da outra equipe", () => {
  const p = projeto("sem-sigla", [["FT-001", "A", "fatia", "em-andamento"]], { ".kiro/specs/ft-001-cor/status.json": "cor\n", [`${PLAN}/fatias/ft-001-a.json`]: "{}\n" });
  assert.deepEqual(pastasDasFatias(p, PLAN), { itens: [], avisos: [`${PLAN}/backlog.md: FT-001 está sem a sigla da equipe; ponha a sigla e rode npx sabia atualizar de novo (os arquivos dele ficaram onde estavam)`] });
  assert.deepEqual(todos(p), [".kiro/specs/ft-001-cor/status.json", `${PLAN}/fatias/ft-001-a.json`]);
});

test("os links do projeto todo, nas outras formas, a partir da raiz e para a pasta que mudou; o caminho citado no texto fica, com o aviso", () => {
  const K = ".kiro/specs/pab-ft-001-a", F = `${PLAN}/fatias/pab-ft-001-a`;
  const p = projeto("links-todos", [["pab-ft-001", "A", "fatia", "em-andamento"]], {
    [`${K}/design.md`]: "d\n", [`${K}/research.md`]: "r\n", [`${K}/prototipos/v1/01.png`]: "png", [`${PLAN}/fatias/pab-ft-001/requisitos/REG-1.md`]: "req\n",
    "docs/a.md": `[t](../${K}/research.md "título") [e](<../${K}/research.md>) <img src="../${K}/prototipos/v1/01.png"> <a href="../${K}/research.md#x">r</a>\n[ref]: ../${K}/research.md\n`,
    "README.md": `[abs](/${K}/research.md) [p](${K}/prototipos/) [v](${K}/prototipos/v1) [r](${PLAN}/fatias/pab-ft-001/requisitos/) [d](${K}/design.md)\n`,
    [`${PLAN}/notas.md`]: `veja \`${K}/research.md\` e fatias/pab-ft-001-a/x\n`,
    "node_modules/x/README.md": `[t](../../${K}/research.md)\n`,
  });
  const { avisos } = pastasDasFatias(p, PLAN);
  assert.equal(le(p, "docs/a.md"), `[t](../${F}/research.md "título") [e](<../${F}/research.md>) <img src="../${F}/prototipos/v1/01.png"> <a href="../${F}/research.md#x">r</a>\n[ref]: ../${F}/research.md\n`);
  assert.equal(le(p, "README.md"), `[abs](/${F}/research.md) [p](${F}/prototipos/) [v](${F}/prototipos/v1) [r](${F}/requisitos/) [d](${K}/design.md)\n`);
  assert.equal(le(p, "node_modules/x/README.md"), `[t](../../${K}/research.md)\n`);
  assert.deepEqual(avisos, [`${PLAN}/notas.md: o texto ainda cita ${K}/research.md, que agora é ${F}/research.md; só os links foram refeitos`]);
});
