// node --test   (nesta pasta) — a trava das versões: o Sabiá só conhece o formato da versão atual. O que lê ou explica formato antigo
// mora em atualizacao/, e toda versão diz o que muda para quem vem de outra.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { IMPACTOS } from "./atualizacao/index.mjs";

const CLI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(CLI, "..");
const arquivos = (...p) => execFileSync("git", ["-C", RAIZ, "ls-files", "-co", "--exclude-standard", "--", ...p], { encoding: "utf8" }).split("\n").filter((f) => f && fs.existsSync(path.join(RAIZ, f)));
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), "utf8");
const codigo = arquivos("cli/*.mjs").filter((f) => !f.endsWith(".test.mjs"));

test("só o sabia.mjs usa a pasta da atualização", () => {
  const usam = codigo.filter((f) => !f.startsWith("cli/atualizacao/") && f !== "cli/sabia.mjs" && /from\s+["'][^"']*atualizacao\//.test(ler(f)));
  assert.deepEqual(usam, []);
});

// o que saiu do Sabiá: a versão que tira algo põe aqui o nome dele
const SAIRAM = ["ids_com_sigla", "migracao verificar", "migracao-v3", "Sabiá 2", "requisitos migrar", "agentesDeToolkit", "sa-pesquisador", "sa-verificador", "sa-revisor", "desinstalar --global"];
test("o que saiu do Sabiá não volta ao código, às skills, aos templates nem aos schemas", () => {
  const re = new RegExp(SAIRAM.join("|")), onde = [...codigo, ...arquivos("fluxo", "skills", "template", "schemas", "README.md")]
    .filter((f) => !f.startsWith("cli/atualizacao/") && f !== "cli/sabia.mjs");
  assert.deepEqual(onde.flatMap((f) => ler(f).split("\n").flatMap((l, i) => (re.test(l) ? [`${f}:${i + 1}: ${l.trim().slice(0, 100)}`] : []))), []);
});

test("a versão do Sabiá diz o que muda para quem vem de outra", () => {
  const { version } = JSON.parse(ler("plugin.json")), dela = IMPACTOS.find((x) => x.versao === version);
  assert.ok(dela, `ponha a ${version} em cli/atualizacao/impactos.json, com a lista vazia se nada sai`);
  assert.ok(IMPACTOS.every((x) => Array.isArray(x.impactos) && x.impactos.every((i) => typeof i === "string" && i.trim())));
});

test("todo export tem quem o importe", () => {
  const todos = arquivos("cli/*.mjs").map((f) => [f, ler(f)]), sobram = [];
  for (const [f, t] of todos) {
    if (f.endsWith(".test.mjs")) continue;
    for (const [, nome] of t.matchAll(/^export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/gm)) {
      const re = new RegExp(`(?<![\\w$])${nome.replace(/\$/g, "\\$")}(?![\\w$])`);
      if (!todos.some(([g, x]) => g !== f && re.test(x))) sobram.push(`${f}: ${nome}`);
    }
  }
  assert.deepEqual(sobram, []);
});
