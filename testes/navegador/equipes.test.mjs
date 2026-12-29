// O painel de um projeto com várias equipes: cada equipe tem o seu endereço, e o que se grava numa não toca a outra. E o que a página
// diz quando o servidor é encerrado.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { abrirPainelDe } from "./apoio.mjs";

let p;
const sigla = "frn";
before(async () => { p = await abrirPainelDe("varias-equipes"); });
after(() => p?.fechar());

test("gravar no quadro de uma equipe muda só o planejamento dela", async () => {
  const { quadro } = await p.dados(`/${sigla}/dados.json`), { id } = quadro.itens.find((c) => c.tipo === "fatia" && c.status === "em-andamento"), aba = await p.aba(`/${sigla}/`), modal = aba.locator("#modal");
  await aba.locator(`[data-card-menu="${id}"]`).first().click(); await aba.locator('#menu [data-cacao="impedir"]').click();
  await modal.locator('[name="motivo"]').fill("falta o ambiente"); await modal.locator('[name="por"]').fill("externo: infraestrutura");
  await modal.locator('[type="submit"]').click(); await modal.locator("h2", { hasText: "Gravado" }).waitFor();
  assert.equal((await p.dados(`/${sigla}/dados.json`)).quadro.itens.find((c) => c.id === id).status, "impedida");
  // os requisitos são uma base só do projeto: nela, só os REG desta equipe
  const mudou = p.git("show", "--name-only", "--format=", "HEAD").split("\n"); assert.ok(mudou.includes(`.sabia/planejamento/${sigla}/backlog.md`));
  assert.deepEqual(mudou.filter((f) => !f.startsWith(`.sabia/planejamento/${sigla}/`) && !new RegExp(`^\\.sabia/planejamento/requisitos/.*/REG-${sigla}-`).test(f)), []);
});

test("com o servidor encerrado, a página avisa", async () => {
  const aba = await p.aba(`/${sigla}/`), aviso = aba.locator("#fora");
  await aba.waitForTimeout(300); assert.ok(!(await aviso.isVisible()), "o aviso aparece com o servidor de pé");
  await p.encerrar(); await aviso.waitFor();
});

test("nenhuma página deu erro de script", () => assert.deepEqual(p.erros, []));
