// O chão dos testes de navegador: um projeto de exemplo recém-gerado, o `sabia painel` de verdade servindo e uma aba aberta nele.
import { execFile, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { chromium } from "playwright";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../cli"), rodar = promisify(execFile);

/** Gera o projeto `nome` (um dos exemplos), sobe o painel e abre o navegador. Quem chama usa `aba()` e, no fim, `fechar()`. */
export async function abrirPainelDe(nome) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-navegador-")), casa = path.join(raiz, "casa"), projeto = path.join(raiz, nome);
  fs.mkdirSync(casa); fs.writeFileSync(path.join(casa, ".gitconfig"), "[user]\n\tname = Ana\n\temail = ana@exemplo.com\n");
  const env = { ...process.env, HOME: casa, USERPROFILE: casa };
  // o de várias equipes nasce dos outros: sem o --so, saem todos
  await rodar(process.execPath, [path.join(CLI, "exemplos.mjs"), raiz, ...(nome === "varias-equipes" ? [] : ["--so", nome])], { env });
  const painel = spawn(process.execPath, [path.join(CLI, "sabia.mjs"), "painel"], { cwd: projeto, env });
  const url = await new Promise((ok, falha) => {
    let texto = "";
    const ve = (d) => { texto += d; const m = texto.match(/http:\/\/127\.0\.0\.1:\d+/); if (m) ok(m[0]); };
    painel.stdout.on("data", ve); painel.stderr.on("data", ve); painel.once("exit", () => falha(new Error(`o painel fechou: ${texto}`)));
  });
  const navegador = await chromium.launch(), erros = [];
  const encerrar = async () => { if (painel.exitCode !== null || painel.signalCode !== null) return; const saiu = new Promise((ok) => painel.once("exit", ok)); painel.kill(); await saiu; };
  return {
    projeto, url, erros,
    git: (...a) => spawnSync("git", ["-C", projeto, ...a], { env, encoding: "utf8" }).stdout.trim(),
    dados: async (rota = "/dados.json") => (await fetch(url + rota)).json(),
    /** Uma aba nova, sem nada guardado de outra. O erro de script de qualquer aba vai para `erros`. */
    async aba(rota = "/") {
      const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: "pt-BR", reducedMotion: "reduce" }), pagina = await contexto.newPage();
      pagina.setDefaultTimeout(10000); pagina.on("pageerror", (e) => erros.push(`${rota}: ${e.message}`));
      await pagina.goto(url + rota); return pagina;
    },
    /** Encerra o servidor, como o Ctrl+C. */
    encerrar,
    async fechar() { await navegador.close(); await encerrar(); fs.rmSync(raiz, { recursive: true, force: true }); },
  };
}
