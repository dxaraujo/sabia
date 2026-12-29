// O código e o estilo que o navegador carrega: os arquivos de `navegador/` e de `estilo/`, e os de `projeto/` que valem nos dois
// lados. Tudo é lido na subida: o painel aberto segue com a versão que o abriu, mesmo que o Sabiá seja atualizado por baixo.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// o "_" não cabe em sigla de equipe: o endereço não se confunde com o de nenhuma. O resto do caminho é o da pasta do cli, e
// assim o import relativo de um módulo vale igual no navegador e no Node
const PREFIXO = "/_codigo/", CLI = new URL("../", import.meta.url);
// do projeto/, só os que não usam o Node: valem no servidor e na página
const PUROS = ["backlog", "datas", "ids", "tabela", "tags"].map((n) => `projeto/${n}.mjs`);
const TIPOS = { mjs: "text/javascript; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8" };
const daPasta = (pasta) => fs.readdirSync(new URL(pasta, CLI), { recursive: true }).map((f) => pasta + String(f).replaceAll("\\", "/")).filter((f) => /\.(mjs|js|css)$/.test(f) && !f.endsWith(".test.mjs"));
const ARQUIVOS = new Map([...daPasta("painel/navegador/"), ...daPasta("painel/estilo/"), ...PUROS]
  .map((f) => [PREFIXO + f, { corpo: fs.readFileSync(fileURLToPath(new URL(f, CLI)), "utf8"), tipo: TIPOS[f.split(".").at(-1)] }]));

/** O arquivo do endereço, `{ corpo, tipo }`, ou nulo quando não é um dos servidos. */
export const arquivoDoPainel = (url) => ARQUIVOS.get(url.split("?")[0]) ?? null;

/** As folhas de estilo da página, na ordem em que valem. */
export const estilos = (...nomes) => nomes.map((n) => `<link rel="stylesheet" href="${PREFIXO}painel/estilo/${n}.css">`).join("\n");
/** O módulo que faz a página funcionar; ele importa o resto. */
export const modulo = (nome, atributos = "") => `<script type="module" src="${PREFIXO}painel/navegador/${nome}.mjs"${atributos}></script>`;
/** O tema roda antes da primeira pintura, por isso não é módulo. */
export const TEMA = `<script src="${PREFIXO}painel/navegador/tema.js"></script>`;
/** Os dados da página, que o `comum.mjs` lê no navegador. */
export const dadosDaPagina = (dados) => `<script id="dados" type="application/json">${JSON.stringify(dados).replace(/</g, "\\u003c")}</script>`;
