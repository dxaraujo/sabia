#!/usr/bin/env node
// O pacote como a pessoa o recebe: empacota, instala numa pasta vazia e usa os comandos, sem nada do repositório por perto.
//   node testes/pacote.mjs [<sabia-x.y.z.tgz>]     com o arquivo, só instala e usa: é como o CI o testa em outras versões do Node
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../cli"), raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-pacote-")), casa = path.join(raiz, "casa"), projeto = path.join(raiz, "projeto");
const versao = JSON.parse(fs.readFileSync(path.join(CLI, "package.json"), "utf8")).version, noWindows = process.platform === "win32";
function rodar(cmd, args, cwd, opcoes = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", ...opcoes });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} saiu com ${r.status}\n${r.error ?? ""}${r.stdout}${r.stderr}`);
  return r.stdout.trim();
}
const npm = (args, cwd) => rodar(noWindows ? "npm.cmd" : "npm", args, cwd, { shell: noWindows });

try {
  for (const d of [casa, projeto]) fs.mkdirSync(d);
  const tgz = process.argv[2] ? path.resolve(process.argv[2]) : path.join(raiz, npm(["pack", "--silent", "--pack-destination", raiz], CLI).split("\n").at(-1));
  fs.writeFileSync(path.join(projeto, "package.json"), '{"name":"projeto","private":true}\n');
  npm(["install", "--silent", "--no-audit", "--no-fund", tgz], projeto);
  const pacote = path.join(projeto, "node_modules/sabia"), env = { ...process.env, HOME: casa, USERPROFILE: casa };
  const sabia = (...a) => rodar(process.execPath, [path.join(pacote, "sabia.mjs"), ...a], projeto, { env });
  // todo módulo do pacote carrega: a falta de um arquivo na lista `files` do package.json aparece aqui
  for (const f of fs.readdirSync(pacote, { recursive: true }).map(String).filter((x) => x.endsWith(".mjs") && !/node_modules|framework|navegador/.test(x))) rodar(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(new URL(`file:///${path.join(pacote, f).replace(/\\/g, "/").replace(/^\//, "")}`).href)})`], projeto, { env });
  // o código do navegador não carrega no Node: o painel instalado é que precisa ter cada arquivo dele para servir
  const { arquivoDoPainel } = await import(pathToFileURL(path.join(pacote, "painel/codigo.mjs")).href);
  const doNavegador = ["painel/navegador", "painel/estilo"].flatMap((d) => fs.readdirSync(path.join(CLI, d), { recursive: true }).map((f) => `${d}/${String(f).replaceAll("\\", "/")}`)).filter((f) => /\.(mjs|js|css)$/.test(f));
  assert.ok(doNavegador.length); assert.deepEqual(doNavegador.filter((f) => !arquivoDoPainel(`/_codigo/${f}`)), [], "falta no pacote");
  assert.equal(sabia("-v"), versao);
  rodar("git", ["init", "-q"], projeto);
  sabia("instalar", "-a", "kiro,opencode", "-y");
  for (const f of [".agents/skills/sabia/SKILL.md", ".sabia/instalacao.json", ".kiro/settings/mcp.json", "opencode.json"]) assert.ok(fs.existsSync(path.join(projeto, f)), `falta ${f}`);
  sabia("skills", "validar"); sabia("rota", "--fluxo", "sa-desenvolver.codificar"); sabia("desinstalar", "-y");
  assert.ok(!fs.existsSync(path.join(projeto, ".agents/skills/sabia")), "o desinstalar deixou a skill");
  console.log(`✓ sabia ${versao}: instalado do pacote e usado com o Node ${process.version} em ${process.platform}`);
} finally { fs.rmSync(raiz, { recursive: true, force: true }); }
