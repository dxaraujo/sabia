// node --test   (nesta pasta) — as tags dos itens: a normalização, as parecidas e a conferência antes de gravar.
import assert from "node:assert/strict";
import { test } from "node:test";
import { conferirTags, motivoDeParecida, normalizarTag, normalizarTags, paresParecidos, tagsEmUso, tagsParecidas, scriptDasTags, textoDasPendentes, trocarTag, usoDaTag, juntarNoRoadmap } from "./tags.mjs";

test("tags: a normalização tira acento, caixa e espaço, corta em 30 e não repete", () => {
  assert.equal(normalizarTag("  Integração SIAFI "), "integracao-siafi");
  assert.equal(normalizarTag("pagamento__PIX--"), "pagamento-pix");
  assert.equal(normalizarTag("a".repeat(29) + " b"), "a".repeat(29));
  assert.deepEqual(normalizarTags("Pagamento, pagamento , , Legado"), ["pagamento", "legado"]);
  assert.deepEqual(normalizarTags(["A b", "a-b"]), ["a-b"]);
});

test("tags: em uso, com a contagem, as mais usadas primeiro", () => {
  assert.deepEqual(tagsEmUso([{ tags: "pix, legado" }, { tags: "pix" }, { tags: "" }, {}]), [{ tag: "pix", itens: 2, releases: 0 }, { tag: "legado", itens: 1, releases: 0 }]);
  // com as releases: a contagem de cada lado, a ordem pelo uso somado, e o texto do uso
  const r = tagsEmUso([{ tags: "pix" }], [{ tags: ["mobile"] }, { tags: ["mobile", "pix"] }]);
  assert.deepEqual(r, [{ tag: "mobile", itens: 0, releases: 2 }, { tag: "pix", itens: 1, releases: 1 }]);
  assert.deepEqual(r.map(usoDaTag), ["2 releases", "1 item e 1 release"]);
  assert.deepEqual(juntarNoRoadmap("## 1\n| Tags | extratos, mobile |\n| Objetivos | a |\n## 2\n| Tags | pix |\n", "extratos", "extrato"), { texto: "## 1\n| Tags | extrato, mobile |\n| Objetivos | a |\n## 2\n| Tags | pix |\n", releases: 1 });
});

test("tags: parecidas pela digitação, pelo plural, pela ordem e pelo começo", () => {
  for (const [a, b, m] of [["pagamneto", "pagamento", "digitacao"], ["pagamento", "pagamentos", "singular-plural"], ["relatorios", "relatorio", "singular-plural"],
    ["notificacoes", "notificacao", "singular-plural"], ["pix-pagamento", "pagamento-pix", "ordem"], ["integ", "integracao", "comeco"], ["legado", "legado-batch", "comeco"], ["siafi", "siaf", "digitacao"]])
    assert.equal(motivoDeParecida(a, b), m, `${a} × ${b}`);
  // as que não são a mesma: curtas com duas letras diferentes, e o começo curto demais
  for (const [a, b] of [["api", "app"], ["ios", "ia"], ["bug", "bugs-ui"], ["web", "mobile"], ["pix", "pixel"]]) assert.equal(motivoDeParecida(a, b), null, `${a} × ${b}`);
});

test("tags: até 3 parecidas, pelo motivo e pelo uso; a tag que já existe não tem parecida", () => {
  const em = [{ tag: "pagamento", itens: 12 }, { tag: "pagamentos-pix", itens: 1 }, { tag: "pagamento-boleto", itens: 3 }, { tag: "legado", itens: 2 }];
  assert.deepEqual(tagsParecidas("Pagamentos", em).map((x) => [x.tag, x.motivo]), [["pagamento", "singular-plural"], ["pagamentos-pix", "comeco"]]);
  assert.deepEqual(tagsParecidas("pagam", em).map((x) => x.tag), ["pagamento", "pagamento-boleto", "pagamentos-pix"]);
  assert.deepEqual(tagsParecidas("pagamento", em), []);
  assert.deepEqual(tagsParecidas("novo", em), []);
});

test("tags: a conferência antes de gravar recusa a nova com parecida até ser confirmada, e o limite", () => {
  const em = [{ tag: "pagamento", itens: 12 }];
  const r = conferirTags("pagamneto, legado", em);
  assert.deepEqual([r.tags, r.novas, r.pendentes.map((p) => p.tag)], [["pagamneto", "legado"], ["pagamneto", "legado"], ["pagamneto"]]);
  assert.equal(textoDasPendentes(r.pendentes), '"pagamneto" parece "pagamento" (12 itens): use a que já existe ou confirme a nova');
  assert.deepEqual(conferirTags("pagamneto", em, ["pagamneto"]).pendentes, []);
  assert.throws(() => conferirTags("a, b, c, d, e, f", em), /até 5 tags/);
});

test("tags: os pares para juntar apontam para a mais usada; trocar não repete", () => {
  assert.deepEqual(paresParecidos([{ tag: "pagamento", itens: 12 }, { tag: "pagamneto", itens: 1 }, { tag: "web", itens: 4 }]), [{ de: "pagamneto", para: "pagamento", motivo: "digitacao" }]);
  assert.deepEqual(trocarTag("pagamneto, pagamento, web", "pagamneto", "pagamento"), ["pagamento", "web"]);
});

test("tags: o código do navegador dá o mesmo resultado", () => {
  const window = {};
  new Function("window", scriptDasTags())(window);
  const f = window.sabiaTags;
  assert.deepEqual(f.tagsParecidas("Pagamentos", [{ tag: "pagamento", itens: 2 }]), [{ tag: "pagamento", itens: 2, motivo: "singular-plural" }]);
  assert.deepEqual(f.normalizarTags("A b, a-b"), ["a-b"]);
});
