// node --test   (nesta pasta) — a linha de comando por fora: o que cada comando chama e o código com que ele sai, que é o que o agente
// e a CI leem. O projeto é o exemplo da migração, com git de verdade.
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import { escreverXlsx, lerXlsx } from "../acoes/planilha/xlsx.mjs";
import { gerarMigracao } from "../exemplos/migracao.mjs";

const base = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-comandos-")), casa = path.join(base, "casa"), projeto = path.join(base, "p"), remoto = path.join(base, "remoto.git"), PLAN = ".sabia/planejamento";
const SABIA = fileURLToPath(new URL("../sabia.mjs", import.meta.url));
/** Roda o `sabia` no projeto. → { codigo, texto } */
const sabia = (...args) => new Promise((ok) => execFile(process.execPath, [SABIA, ...args], { cwd: projeto, env: { ...process.env, HOME: casa, USERPROFILE: casa, SABIA_INDICE_PADRAO: "" } },
  (e, stdout, stderr) => ok({ codigo: e ? e.code : 0, texto: stripVTControlCharacters(stdout + stderr) })));
const git = (...a) => execFileSync("git", ["-C", projeto, ...a], { encoding: "utf8" });
const noPlano = (f) => path.join(projeto, PLAN, f), trocar = (f, de, para) => { const antes = fs.readFileSync(noPlano(f), "utf8"); assert.ok(antes.includes(de), `${f} não tem ${de}`); fs.writeFileSync(noPlano(f), antes.replace(de, para)); return antes; };
before(() => { fs.mkdirSync(casa); gerarMigracao(projeto, remoto, { hoje: new Date().toISOString().slice(0, 10) }); });
after(() => fs.rmSync(base, { recursive: true, force: true }));

test("o grupo sem o segundo nome faz o que só prepara ou mostra: o gravar não publica", async () => {
  const r = await sabia("gravar");
  assert.equal(r.codigo, 0, r.texto); assert.match(r.texto, /^pronto: na main, em dia/);
});

test("gravar: o que não se resolve sozinho sai com 3", async () => {
  git("commit", "-q", "--allow-empty", "-m", "por publicar"); fs.renameSync(remoto, `${remoto}.fora`);
  try { const r = await sabia("gravar", "publicar"); assert.equal(r.codigo, 3); assert.match(r.texto, /parou: o push falhou/); } finally { fs.renameSync(`${remoto}.fora`, remoto); git("reset", "-q", "--hard", "HEAD~1"); }
});

test("reversa mapa: sai com 1 quando o mapa tem erro, e com 0 sem ele", async () => {
  assert.equal((await sabia("reversa", "mapa")).codigo, 0);
  const antes = fs.readFileSync(noPlano("cobertura.md"), "utf8");
  fs.writeFileSync(noPlano("cobertura.md"), antes.replaceAll("bib-ft-007", "bib-ft-999"));
  try { const r = await sabia("reversa", "mapa"); assert.match(r.texto, /✗ /); assert.equal(r.codigo, 1); } finally { fs.writeFileSync(noPlano("cobertura.md"), antes); }
});

test("relatorio: grava a página em .sabia/local, o --json traz os dados e a data errada no --desde é recusada", async () => {
  const hoje = new Date().toISOString().slice(0, 10), arquivo = path.join(projeto, ".sabia", "local", `relatorio-${hoje}.html`);
  const r = await sabia("relatorio");
  assert.equal(r.codigo, 0, r.texto); assert.ok(r.texto.includes(arquivo), r.texto);
  const html = fs.readFileSync(arquivo, "utf8");
  assert.match(html, /O que está pegando/); assert.match(html, /<svg viewBox="0 0 900 250"/); assert.doesNotMatch(html, /bib-ft-|bib-ep-|Bia Lima|bia\.lima|Rui Prado|rui\.prado/);
  const j = JSON.parse((await sabia("relatorio", "--json", "--desde", "2020-01-01")).texto);
  assert.deepEqual([j.cabecalho.projeto, j.desde, j.releases.length], ["p", "2020-01-01", 4]);
  const e = await sabia("relatorio", "--desde", "30/12/2026");
  assert.equal(e.codigo, 1); assert.match(e.texto, /--desde é uma data: AAAA-MM-DD/);
});

test("planilha: o conflito sem a escolha da pessoa sai com 1; só quem tem produto grava", async () => {
  const arquivo = path.join(base, "p.xlsx"), ler = (...o) => sabia("planilha", "ler", arquivo, ...o);
  assert.equal((await sabia("planilha", arquivo)).codigo, 0);
  assert.equal((await ler()).codigo, 0);
  // a mesma célula muda na planilha e no projeto
  const abas = [...lerXlsx(fs.readFileSync(arquivo))], pergunta = abas.find(([nome]) => nome === "Perguntas")[1].find((l) => l.Dono), dono = pergunta.Dono;
  pergunta.Dono = "da.planilha";
  fs.writeFileSync(arquivo, escreverXlsx(abas.map(([nome, linhas]) => ({ nome, colunas: Object.keys(linhas[0] ?? { a: 1 }).map((n) => ({ nome: n })), linhas: linhas.map((l) => Object.values(l)) }))));
  const cobertura = trocar("cobertura.md", `| ${pergunta.Pergunta} | ${dono} |`, `| ${pergunta.Pergunta} | do.projeto |`), equipe = fs.readFileSync(noPlano("equipe.json"), "utf8");
  try {
    const r = await ler(); assert.match(r.texto, /da\.planilha/); assert.equal(r.codigo, 1, r.texto);
    assert.equal((await ler("--conflito", "planilha")).codigo, 0);
    fs.writeFileSync(noPlano("equipe.json"), equipe.replace(/"produto": true/g, '"produto": false'));
    const recusa = await ler("--conflito", "planilha", "--gravar");
    assert.equal(recusa.codigo, 1); assert.match(recusa.texto, /a planilha é gravada por quem tem produto/);
    assert.match(fs.readFileSync(noPlano("cobertura.md"), "utf8"), /do\.projeto/);
  } finally { fs.writeFileSync(noPlano("cobertura.md"), cobertura); fs.writeFileSync(noPlano("equipe.json"), equipe); }
});

test("toolkits atualizar e instalar são comandos diferentes", async () => {
  assert.match((await sabia("toolkits", "atualizar")).texto, /sabia toolkits atualizar/);
  assert.match((await sabia("toolkits", "instalar")).texto, /sabia toolkits instalar/);
});
