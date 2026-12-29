// node --test   (nesta pasta) — a trava das versões: o Sabiá só conhece o formato da versão atual. O que lê ou explica formato antigo
// mora em atualizacao/, e toda versão diz o que muda para quem vem de outra.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { IMPACTOS } from "./index.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), RAIZ = path.join(CLI, "..");
const arquivos = (...p) => execFileSync("git", ["-C", RAIZ, "ls-files", "-co", "--exclude-standard", "--", ...p], { encoding: "utf8" }).split("\n").filter((f) => f && fs.existsSync(path.join(RAIZ, f)));
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), "utf8");
const codigo = arquivos("cli/*.mjs").filter((f) => !f.endsWith(".test.mjs"));

// da pasta que não conhece ninguém à que conhece todas: cada uma só importa dela mesma e das que vêm antes
const PASTAS = ["projeto", "calculo", "migracao", "instalacao", "requisitos", "situacao", "conferencia", "acoes", "painel", "atualizacao", "comandos"];
// o `from`, o import sem nome (`import "./x.mjs"`) e o que só se carrega na hora (`await import("./x.mjs")`)
const importa = (f) => [...ler(f).matchAll(/^(?:import|export)\s[^;]*?from\s+"(\.[^"]+)"|^import\s+"(\.[^"]+)"|\bimport\("(\.[^"]+)"\)/gm)].map((m) => path.posix.join(path.posix.dirname(f), m[1] ?? m[2] ?? m[3]));
const pastaDe = (f) => PASTAS.indexOf(f.split("/")[1]);

test("cada pasta só usa as de baixo", () => {
  const dentro = codigo.filter((f) => f.split("/").length > 2 && !f.startsWith("cli/exemplos/"));
  assert.deepEqual(dentro.filter((f) => pastaDe(f) < 0), [], "pasta nova: ponha-a em PASTAS, no lugar dela na ordem");
  assert.deepEqual(dentro.flatMap((f) => importa(f).filter((alvo) => pastaDe(alvo) > pastaDe(f)).map((alvo) => `${f} usa ${alvo}`)), []);
});

test("o código do navegador só usa ele mesmo e os módulos puros que o painel serve", () => {
  const PUROS = ["backlog", "datas", "ids", "tabela", "tags"].map((n) => `cli/projeto/${n}.mjs`), ehDele = (f) => f.startsWith("cli/painel/navegador/");
  const dele = [...codigo.filter(ehDele), ...PUROS];
  assert.ok(dele.length > PUROS.length);
  assert.deepEqual(dele.flatMap((f) => importa(f).filter((alvo) => !ehDele(alvo) && !PUROS.includes(alvo)).map((alvo) => `${f} usa ${alvo}`)), []);
  assert.deepEqual(dele.filter((f) => /from\s+["'](?!\.)/.test(ler(f))), [], "o navegador não acha pacote nem módulo do Node");
});

test("nenhum módulo depende dele mesmo, nem dando a volta", () => {
  const prontos = new Set(), voltas = [];
  const seguir = (f, caminho) => {
    if (caminho.includes(f)) return voltas.push([...caminho.slice(caminho.indexOf(f)), f].join(" → "));
    if (prontos.has(f)) return;
    for (const alvo of importa(f)) seguir(alvo, [...caminho, f]);
    prontos.add(f);
  };
  for (const f of codigo) seguir(f, []);
  assert.deepEqual(voltas, []);
});

test("só os comandos usam a pasta da atualização", () => {
  const usam = codigo.filter((f) => !/^cli\/(atualizacao|comandos)\//.test(f) && /from\s+["'][^"']*atualizacao\//.test(ler(f)));
  assert.deepEqual(usam, []);
});

// o que saiu do Sabiá: a versão que tira algo põe aqui o nome dele
const SAIRAM = ["ids_com_sigla", "migracao verificar", "migracao-v3", "Sabiá 2", "requisitos migrar", "agentesDeToolkit", "sa-pesquisador", "sa-verificador", "sa-revisor", "desinstalar --global"];
test("o que saiu do Sabiá não volta ao código, às skills, aos templates nem aos schemas", () => {
  const re = new RegExp(SAIRAM.join("|")), onde = [...codigo, ...arquivos("fluxo", "skills", "template", "schemas", "README.md")]
    .filter((f) => !/^cli\/(atualizacao|comandos)\//.test(f));
  assert.deepEqual(onde.flatMap((f) => ler(f).split("\n").flatMap((l, i) => (re.test(l) ? [`${f}:${i + 1}: ${l.trim().slice(0, 100)}`] : []))), []);
});

test("a versão do Sabiá diz o que muda para quem vem de outra", () => {
  const { version } = JSON.parse(ler("plugin.json")), dela = IMPACTOS.find((x) => x.versao === version);
  assert.ok(dela, `ponha a ${version} em cli/atualizacao/impactos.json, com a lista vazia se nada sai`);
  assert.ok(IMPACTOS.every((x) => Array.isArray(x.impactos) && x.impactos.every((i) => typeof i === "string" && i.trim())));
});

/** O que `f` importa, como `arquivo#nome`; com `* as x`, `arquivo#*`. */
const nomesImportados = (f) => {
  const daqui = (de) => path.posix.join(path.posix.dirname(f), de), t = ler(f);
  const entreChaves = [...t.matchAll(/^(?:import|export)\s*\{([^}]*)\}\s*from\s+"(\.[^"]+)"/gm), ...t.matchAll(/\{([^{}]*)\}\s*=\s*await import\("(\.[^"]+)"\)/g)];
  return [...entreChaves.flatMap(([, nomes, de]) => nomes.split(",").map((n) => `${daqui(de)}#${n.trim().split(/\s+as\s+|:/)[0]}`)),
    ...[...t.matchAll(/^import\s+\*\s+as\s+\w+\s+from\s+"(\.[^"]+)"/gm)].map(([, de]) => `${daqui(de)}#*`)];
};

test("todo export tem quem o importe", () => {
  const usados = new Set(arquivos("cli/*.mjs", "testes/*.mjs").flatMap(nomesImportados));
  assert.deepEqual(codigo.flatMap((f) => [...ler(f).matchAll(/^export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/gm)]
    .filter(([, nome]) => !usados.has(`${f}#${nome}`) && !usados.has(`${f}#*`)).map(([, nome]) => `${f}: ${nome}`)), []);
});
