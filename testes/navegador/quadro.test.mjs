// O quadro, a página do item e as telas do projeto, como uma pessoa os usa.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import { abrirPainelDe } from "./apoio.mjs";

let p;
before(async () => { p = await abrirPainelDe("kanban-aberto"); });
after(() => p?.fechar());
const itemDe = async (tipo, status) => (await p.dados()).quadro.itens.find((c) => c.tipo === tipo && c.status === status);
const noPopup = (aba) => aba.locator("#modal");

test("o quadro mostra os cards, filtra pela busca e troca de vista", async () => {
  const aba = await p.aba(), cards = aba.locator(".cartao[data-card]:visible"), total = await cards.count(), alvo = await itemDe("fatia", "em-andamento");
  assert.ok(total > 3, `só ${total} cards`);
  await aba.locator("#busca").fill(alvo.id);
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.getAttribute("data-card"), alvo.id);
  await aba.locator("#busca").fill("");
  await aba.locator('#vista [data-v="lista"]').click();
  assert.ok(await aba.locator("#lista").isVisible() && !(await aba.locator("#quadro").isVisible()));
  await aba.reload();
  assert.ok(await aba.locator("#lista").isVisible(), "a vista escolhida não ficou guardada");
});

test("criar um item: o popup muda com o tipo, o commit vai ao remoto e o card aparece", async () => {
  const aba = await p.aba(), modal = noPopup(aba);
  await aba.locator("#novo").click();
  await modal.locator('.tipos [data-tipo="bug"]').click();
  assert.ok(await modal.locator('[name="esperado"]').isVisible());
  await modal.locator('.tipos [data-tipo="fatia"]').click();
  assert.ok(!(await modal.locator('[name="esperado"]').isVisible()));
  await modal.locator('[name="titulo"]').fill("Criada no navegador"); await modal.locator('[name="pedido"]').fill("o que a pessoa pediu");
  await modal.locator('[type="submit"]').click();
  const id = (await modal.locator("h2", { hasText: "criado" }).textContent()).split(" ")[0];
  assert.deepEqual([p.git("log", "-1", "--format=%s"), p.git("status", "--porcelain"), p.git("rev-parse", "HEAD")], [`backlog: cadastro ${id}`, "", p.git("rev-parse", "origin/main")]);
  await Promise.all([aba.waitForEvent("load"), modal.locator("button").click()]);
  await aba.locator(`.cartao[data-card="${id}"]`).waitFor();
});

test("criar um épico: pede o pedido e quem pediu, não tem urgência, e o próximo parecido com o pedido dele aparece", async () => {
  const aba = await p.aba(), modal = noPopup(aba), campo = (n) => modal.locator(`[name="${n}"]`);
  await aba.locator("#novo").click(); await modal.locator('.tipos [data-tipo="épico"]').click();
  assert.deepEqual([await campo("pedido").isVisible(), await modal.locator('[data-q="externo"]').isVisible(), await modal.locator(".urgente").isVisible()], [true, true, false]);
  await campo("titulo").fill("Balcão digital"); await modal.locator('[data-q="externo"]').click(); await campo("externo").fill("ouvidoria");
  const antes = p.git("rev-parse", "HEAD"); await modal.locator('[type="submit"]').click();
  assert.ok(await campo("pedido").evaluate((x) => x.matches(":invalid")), "o épico sem pedido não pode ser enviado"); assert.equal(p.git("rev-parse", "HEAD"), antes);
  await campo("pedido").fill("Agendar visita guiada ao museu"); await modal.locator('[type="submit"]').click();
  const id = (await modal.locator("h2", { hasText: "criado" }).textContent()).split(" ")[0], item = (await p.dados()).quadro.itens.find((c) => c.id === id);
  assert.deepEqual([item.status, (await p.dados(`/item/${id}/dados.json`)).item.relator, item.pedido], ["a-moldar", "externo: ouvidoria", "Agendar visita guiada ao museu"]);
  await aba.goto(`${p.url}/item/${id}`);
  assert.deepEqual(await aba.locator("[data-aba]").allInnerTexts().then((xs) => xs.filter((x) => ["Ficha", "Pitch", "PRD"].includes(x))), ["Ficha"]);
  assert.match(await aba.locator('[data-painel="doc"]').innerText(), /^(?:Ficha[^]*)?Pedido\s+Agendar visita guiada ao museu\s+Pedido por externo: ouvidoria em \d\d\/\d\d\/\d{4}/);
  await aba.goto(p.url); await aba.locator("#novo").click(); await campo("titulo").fill("Visita guiada"); await modal.locator(".parecidos", { hasText: id }).waitFor();
});

test("a recusa do servidor aparece no popup, e ele continua aberto com o que foi digitado", async () => {
  const aba = await p.aba(), modal = noPopup(aba), antes = p.git("rev-parse", "HEAD");
  await aba.locator("#novo").click(); await modal.locator('[name="titulo"]').fill("Quem pediu vazio"); await modal.locator('[name="pedido"]').fill("x");
  await aba.route("**/acao", (r) => r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ erro: "motivo do servidor" }) }));
  await modal.locator('[type="submit"]').click();
  await modal.locator(".erro", { hasText: "motivo do servidor" }).waitFor();
  assert.deepEqual([await modal.locator('[name="titulo"]').inputValue(), await modal.locator('[type="submit"]').isEnabled(), p.git("rev-parse", "HEAD")], ["Quem pediu vazio", true, antes]);
});

test("o commit que falha: o popup avisa que os arquivos mudaram e que o erro foi no commit, e nada se desfaz", async () => {
  const aba = await p.aba(), modal = noPopup(aba), antes = p.git("rev-parse", "HEAD"), gancho = path.join(p.projeto, ".git/hooks/pre-commit");
  fs.mkdirSync(path.dirname(gancho), { recursive: true }); fs.writeFileSync(gancho, "#!/bin/sh\necho 'recusado pelo gancho' >&2\nexit 1\n", { mode: 0o755 });
  try {
    await aba.locator("#novo").click(); await modal.locator('[name="titulo"]').fill("Fica no disco"); await modal.locator('[name="pedido"]').fill("x"); await modal.locator('[type="submit"]').click();
    await modal.locator(".erro", { hasText: /os arquivos foram alterados, mas deu erro na hora do commit \(git commit: recusado pelo gancho\).*backlog\.md/ }).waitFor();
    assert.equal(p.git("rev-parse", "HEAD"), antes); assert.match(p.git("diff", "HEAD"), /Fica no disco/);
  } finally { fs.rmSync(gancho); p.git("reset", "--hard", "--quiet"); }
});

test("impedir e liberar pelo menu do card", async () => {
  const { id } = await itemDe("fatia", "elegivel");
  for (const [acao, campo, depois] of [["impedir", "falta o ambiente", "impedida"], ["liberar", null, "elegivel"]]) {
    const aba = await p.aba(), modal = noPopup(aba);
    await aba.locator(`[data-card-menu="${id}"]`).first().click(); await aba.locator(`#menu [data-cacao="${acao}"]`).click();
    if (campo) { await modal.locator('[name="motivo"]').fill(campo); await modal.locator('[name="por"]').fill("externo: infraestrutura"); }
    await modal.locator('[type="submit"]').click(); await modal.locator("h2", { hasText: "Gravado" }).waitFor();
    assert.equal((await p.dados()).quadro.itens.find((c) => c.id === id).status, depois);
  }
});

test("a página do item: o card leva a ela, as abas trocam e o comentário fica gravado", async () => {
  const { id } = await itemDe("fatia", "em-andamento"), aba = await p.aba();
  await Promise.all([aba.waitForURL(`**/item/${id}`), aba.locator(`.cartao[data-card="${id}"]`).click({ position: { x: 4, y: 4 } })]);
  const abas = aba.locator("[data-aba]");
  for (let k = 0; k < await abas.count(); k++) { const nome = await abas.nth(k).getAttribute("data-aba"); await abas.nth(k).click(); assert.ok(await aba.locator(`[data-painel="${nome}"]`).isVisible(), nome); }
  await aba.locator('[data-aba="comentarios"]').click();
  await aba.locator("#comentario").fill("Comentário do navegador");
  await Promise.all([aba.waitForEvent("load"), aba.locator('#comentar [type="submit"]').click()]);
  await aba.getByText("Comentário do navegador").first().waitFor();
  assert.equal(p.git("log", "-1", "--format=%s"), `${id} comentário`);
});

test("o épico: a Ficha, o Pitch e o PRD têm cada um a sua aba, e só uma aparece por vez", async () => {
  const comPrd = (await p.dados()).quadro.itens.filter((c) => c.tipo === "épico" && c.status === "fatiado")[0], aba = await p.aba(`/item/${comPrd.id}`);
  assert.deepEqual((await aba.locator("[data-aba]").allInnerTexts()).slice(0, 3), ["Ficha", "Pitch", "PRD"]);
  for (const nome of ["pitch", "prd", "doc"]) {
    await aba.locator(`[data-aba="${nome}"]`).click();
    assert.deepEqual(await aba.locator("[data-painel]:visible").evaluateAll((xs) => xs.map((x) => x.dataset.painel)), [nome]);
    if (process.env.CAPTURAS) await aba.screenshot({ path: path.join(process.env.CAPTURAS, `epico-${nome}.png`) });
  }
});

test("as telas do projeto abrem pelas abas, sem campo quebrado", async () => {
  const aba = await p.aba(), abas = aba.locator("#abas a, #abas button"), total = await abas.count();
  assert.ok(total >= 7, `só ${total} abas`);
  for (let k = 1; k < total; k++) {
    const antes = await aba.locator("#telas").innerHTML();
    await abas.nth(k).click(); await aba.waitForFunction((x) => document.querySelector("#telas").innerHTML !== x, antes);
    const texto = await aba.locator("#telas").innerText();
    assert.ok(texto.length > 80, `aba ${k} vazia`); assert.doesNotMatch(texto, /undefined|NaN|\[object Object\]/);
  }
});

test("o filtro por tipo esconde os cards do tipo desligado e só eles, e volta a mostrá-los", async () => {
  const aba = await p.aba(), cards = aba.locator(".cartao[data-card]:visible"), tipoDe = new Map((await p.dados()).quadro.itens.map((c) => [c.id, c.tipo]));
  const porTipo = async () => { const n = {}; for (const id of await cards.evaluateAll((xs) => xs.map((x) => x.dataset.card))) n[tipoDe.get(id)] = (n[tipoDe.get(id)] ?? 0) + 1; return n; };
  const antes = await porTipo(), { fatia, ...outros } = antes;
  assert.ok(fatia && Object.keys(outros).length, "o exemplo precisa de fatias e de outro tipo à vista");
  const botao = aba.locator('#tipos [data-tipo="fatia"]');
  await botao.click(); assert.deepEqual(await porTipo(), outros);
  await botao.click(); assert.deepEqual(await porTipo(), antes);
});

test("arrastar o card para Impedida abre o pedido do motivo; sem confirmar, nada muda", async () => {
  const { id } = await itemDe("fatia", "em-andamento"), aba = await p.aba(), antes = p.git("rev-parse", "HEAD");
  await aba.setViewportSize({ width: 2100, height: 900 });  // a origem e o destino à vista: rolar no meio do arraste o cancela
  await aba.locator(`.cartao[data-card="${id}"]`).dragTo(aba.locator('#quadro [data-id="impedida"]').first());
  const modal = noPopup(aba); await modal.locator('[name="motivo"]').waitFor();
  assert.match(await modal.innerText(), new RegExp(id)); assert.match(await modal.locator("h2").innerText(), /Imped/i);
  assert.equal(p.git("rev-parse", "HEAD"), antes);
});

test("o tema escolhido vale nas outras páginas", async () => {
  const aba = await p.aba(), modo = () => aba.locator(".modo-sw").getAttribute("aria-checked"), antes = await modo();
  await aba.locator(".modo-sw").click(); const depois = await modo(); assert.notEqual(depois, antes);
  await aba.goto(`${p.url}/item/${(await itemDe("fatia", "em-andamento")).id}`); assert.equal(await modo(), depois);
});

test("nenhuma página deu erro de script", () => assert.deepEqual(p.erros, []));
