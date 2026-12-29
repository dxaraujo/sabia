// A review e a retrospectiva com quem apresenta e quem participa em abas separadas.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { abrirPainelDe } from "./apoio.mjs";

let p;
before(async () => { p = await abrirPainelDe("scrum-aberto"); });
after(() => p?.fechar());

const entrar = async (aba, nome) => { if (await aba.locator("#nome").isVisible()) { await aba.locator("#nome").fill(nome); await aba.locator('#quem [type="submit"]').click(); await aba.locator("#sair").waitFor(); } };
const incluir = async (aba, grupo, texto) => { const b = aba.locator(`.bloco[data-grupo="${grupo}"]`); await b.locator('.novo [name="texto"]').fill(texto); await b.locator('.novo [type="submit"]').click(); await b.getByText(texto).waitFor(); };
/** Libera a próxima etapa: o botão, a confirmação e a faixa na etapa seguinte. */
const liberar = async (aba) => { const atual = aba.locator("#etapas [aria-current=step] b"), n = Number(await atual.textContent()); await aba.locator("#liberar").click(); await aba.locator("#etapa-ok").click(); await aba.locator(`#etapas [aria-current=step] b:text-is("${n + 1}")`).waitFor(); };
async function publicar(aba) { await aba.locator("#publicar").click(); await aba.locator('#form-publicar [type="submit"]').click(); await aba.locator("#modal").waitFor({ state: "hidden" }); }

test("a review: iniciar, registrar, reordenar o backlog e publicar num commit", async () => {
  const aba = await p.aba("/review/");
  await aba.locator("#iniciar").click(); await aba.locator("#etapas li").first().waitFor(); await entrar(aba, "Ana");
  const grupo = await aba.locator(".bloco[data-grupo]").first().getAttribute("data-grupo");
  await incluir(aba, grupo, "O cliente gostou");
  assert.ok(await aba.locator("#publicar").isDisabled(), "publica antes da última etapa");
  await liberar(aba); await incluir(aba, "ideia", "Uma ideia nova da review");
  await liberar(aba);
  const linhas = aba.locator("#bloco-backlog .bl-l"), segundo = await linhas.nth(1).getAttribute("data-item");
  await linhas.nth(1).locator(".sobe").click(); await aba.locator(`#bloco-backlog .bl-l[data-item="${segundo}"]:first-child`).waitFor();
  // descer desfaz: o item volta ao segundo lugar, e subir de novo é o que se publica
  const ordem = () => linhas.evaluateAll((xs) => xs.map((x) => x.dataset.item)), subiu = await ordem();
  await linhas.first().locator(".desce").click(); await aba.locator(`#bloco-backlog .bl-l[data-item="${segundo}"]:nth-child(2)`).waitFor();
  assert.deepEqual(await ordem(), [subiu[1], subiu[0], ...subiu.slice(2)]);
  await linhas.nth(1).locator(".sobe").click(); await aba.locator(`#bloco-backlog .bl-l[data-item="${segundo}"]:first-child`).waitFor();
  await publicar(aba);
  assert.equal(p.git("status", "--porcelain"), ""); assert.equal(p.git("rev-parse", "HEAD"), p.git("rev-parse", "origin/main"));
  assert.match(p.git("show", "HEAD"), /O cliente gostou/);
});

test("a retrospectiva: o ponto de cada um fica oculto até liberar, o voto conta e a ação é publicada", async () => {
  const ap = await p.aba("/retrospectiva/");
  await ap.locator("#iniciar").click(); await ap.locator("#etapas li").first().waitFor(); await entrar(ap, "Ana");
  const time = await p.aba("/retrospectiva/"); await entrar(time, "Bia");
  const grupos = await ap.locator(".bloco[data-grupo]").evaluateAll((xs) => xs.filter((x) => !x.hidden && x.querySelector(".novo:not([hidden])")).map((x) => x.dataset.grupo)), g = grupos[0];
  await incluir(ap, g, "Ponto da Ana"); await incluir(time, g, "Ponto da Bia");
  await liberar(ap); await time.getByText("Ponto da Ana").waitFor();
  await liberar(ap); await liberar(ap); await incluir(ap, "acao", "Automatizar o deploy"); await liberar(ap);
  await publicar(ap);
  assert.match(p.git("show", "HEAD"), /Automatizar o deploy/); assert.equal(p.git("status", "--porcelain"), "");
});

test("nenhuma página deu erro de script", () => assert.deepEqual(p.erros, []));
