// O relatório para a direção: uma página só, que se imprime como PDF, com os dados do `relatorioDe` embutidos. Vale aberta do
// disco (file://): o estilo vai dentro dela, sem os dados crus (que têm ids e nomes), e o burn-up já desenhado, pelo mesmo `navegador/relatorio.mjs` da tela, rodado num
// worker com um documento de mentira. Sem ação nenhuma: só lê.
import fs from "node:fs";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { relatorioDe } from "../calculo/relatorio.mjs";
import { documentosDoProjeto } from "../conferencia/documentos.mjs";
import { lerAlvo } from "../migracao/alvo.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { planDe } from "../projeto/equipes.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { arquivoDoPainel } from "./codigo.mjs";
import { esc } from "./html.mjs";
import { dataBr } from "../projeto/datas.mjs";

const FAROL = { verde: "no prazo", amarelo: "pode passar do prazo", vermelho: "deve passar do prazo", cinza: "sem previsão ainda" };
const quando = (p) => (p?.p85 ? `até ${dataBr(p.p85)} (85% de chance)${p.p50 ? `; ${dataBr(p.p50)} com 50%` : ""}` : "—");
const secao = (titulo, corpo) => `<section><h2>${titulo}</h2>${corpo}</section>`;
const vazio = (t) => `<p class="vazio">${t}</p>`;

function tabelaDasReleases(rs, fechado) {
  if (!rs.length) return vazio("Nenhuma release no roadmap.");
  const prazo = (r) => (r.concluida_em ? `concluída em ${dataBr(r.concluida_em)}` : fechado ? (r.fim ? `fim estimado ${dataBr(r.fim)}` : "—") : r.prazo ? dataBr(r.prazo) : "—");
  return `<table><thead><tr><th>Release</th><th>O que entrega</th><th>${fechado ? "Fim" : "Prazo"}</th><th>Previsão</th><th>Feito</th></tr></thead><tbody>${rs.map((r) => `<tr><td>${esc(r.nome)}${r.marca && r.marca !== "concluída" ? `<small> · ${esc(r.marca)}</small>` : ""}</td><td>${esc(r.frase ?? "—")}</td><td>${prazo(r)}${r.alerta ? ` <b>${esc(r.alerta)}</b>` : ""}</td><td>${r.concluida_em ? "—" : quando(r.previsao)}</td><td>${r.pct}%</td></tr>`).join("")}</tbody></table>`;
}

const NO_WORKER = `import { workerData, parentPort } from "node:worker_threads";
  const el = (x = {}) => ({ innerHTML: "", textContent: "", clientWidth: 0, dataset: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, ...x });
  const nos = { "#dados": el({ textContent: workerData.dados }), "#grafico": el() };
  Object.assign(globalThis, { document: { documentElement: el(), querySelector: (s) => nos[s] ?? null } });
  await import(workerData.modulo);
  parentPort.postMessage(nos["#grafico"].innerHTML);`;
const dadosDe = (burnup, hoje) => ({ burnup, quadro: { itens: [], colunas: [] }, documentos: { hoje } });

/** O burn-up em SVG, pelo módulo do navegador. → Promise<string> */
const desenhar = (burnup, hoje) => new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(NO_WORKER)}`), {
  workerData: { dados: JSON.stringify(dadosDe(burnup, hoje)), modulo: new URL("./navegador/relatorio.mjs", import.meta.url).href } }).once("message", ok).once("error", falha));
const CSS = ["comum", "telas", "relatorio"].map((n) => arquivoDoPainel(`/_codigo/painel/estilo/${n}.css`).corpo).join("\n");

/** A página do relatório. `dados`: { relatorio (o `relatorioDe`), burnup (o do `documentosDoProjeto`, ou nulo), escopo }. → Promise<string> */
export async function paginaDoRelatorio({ relatorio: r, burnup = null, escopo = null }) {
  const grafico = burnup ? await desenhar(burnup, r.cabecalho.data) : "";
  const c = r.cabecalho, fechado = escopo === "fechado", a = r.andou;
  const andou = a ? `<p><b>${String(a.pct).replace(".", ",")}%</b> dos ${a.unidade} feitos${a.concluido_em ? `, concluído em ${dataBr(a.concluido_em)}` : `; término previsto ${a.p85 ? `até ${dataBr(a.p85)} com 85% de chance${a.p50 ? ` e ${dataBr(a.p50)} com 50%` : ""}` : "quando houver histórico"}`}.</p>` : vazio("Sem burn-up: o projeto não é de escopo fechado ou ainda não tem backlog.");
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relatório · ${esc(c.projeto)} · ${dataBr(c.data)}</title>
<style>${CSS}</style>
</head>
<body>
<main class="rel">
<header>
  <h1>${esc(c.projeto)}</h1>
  <span class="dados">Relatório de ${dataBr(c.data)}${c.prazo ? ` · prazo ${dataBr(c.prazo)}` : ""}</span>
  ${c.farol ? `<span class="selo ${c.farol}">${FAROL[c.farol] ?? esc(c.farol)}</span>` : ""}
  ${c.situacao ? `<span class="selo ${c.situacao.replace(" ", "-")}">${esc(c.situacao)}</span>` : ""}
  <button type="button" class="btn imprimir" onclick="print()">Imprimir ou salvar em PDF</button>
</header>
${secao("Quanto andou", andou)}
${grafico ? `<section><div class="tela" id="grafico">${grafico}</div></section>` : ""}
${secao("As releases", tabelaDasReleases(r.releases, fechado))}
${secao(`Entregue desde ${dataBr(r.desde)}`, r.entregues.length ? `<ul>${r.entregues.map((x) => `<li>${esc(x.nome)}, em ${dataBr(x.concluida_em)}${x.frase ? `<small>${esc(x.frase)}</small>` : ""}</li>`).join("")}</ul>` : vazio("Nenhuma release concluída no período."))}
${secao("O que está pegando", r.pegando.length ? `<ul>${r.pegando.map((x) => `<li>${esc(x.texto)}<small>${esc(x.efeito)}</small></li>`).join("")}</ul>` : vazio("Nada segurando o prazo agora."))}
${secao("As próximas releases", r.proximas.length ? `<ul>${r.proximas.map((x) => `<li>${esc(x.nome)}: ${fechado ? (x.fim ? `fim estimado ${dataBr(x.fim)}` : "sem fim estimado") : x.prazo ? `prazo ${dataBr(x.prazo)}` : "sem prazo"}${x.previsao ? ` · previsão ${quando(x.previsao)}` : ""}${x.frase ? `<small>${esc(x.frase)}</small>` : ""}</li>`).join("")}</ul>` : vazio("Nenhuma release depois da que está em curso."))}
</main>
</body>
</html>`;
}

/** O relatório do projeto, lido como o painel lê (o `statusDoProjeto` e o `documentosDoProjeto`), com as linhas do trabalho e,
 *  na migração, os riscos abertos da `migration/`. → { relatorio, burnup, escopo } */
export function relatorioDoProjeto({ projeto = ".", equipe = null, agora = new Date(), desde = null, exec = () => ({ status: 1, stdout: "" }) } = {}) {
  const raiz = path.resolve(projeto), hoje = agora.toISOString().slice(0, 10), st = statusDoProjeto({ projeto: raiz, exec, agora, equipe }), doc = documentosDoProjeto(raiz, st.quadro.itens, { agora, equipe });
  const linhas = trabalhoDe(raiz, hoje, planDe(raiz, { equipe })).flatMap((c) => c.itens ?? []), pasta = doc.migracao?.extracao?.pasta;
  const riscos = pasta && fs.existsSync(path.join(raiz, pasta, "migration")) ? lerAlvo(path.join(raiz, pasta)).riscos : [];
  return { relatorio: relatorioDe(doc, { hoje, desde, nome: path.basename(raiz), linhas, riscos }), burnup: doc.burnup, escopo: doc.escopo };
}

/** Grava a página em `.sabia/local/relatorio-<data>.html`. → { arquivo, relatorio } */
export async function gravarRelatorio(opcoes = {}) {
  const r = relatorioDoProjeto(opcoes), arquivo = path.join(path.resolve(opcoes.projeto ?? "."), ".sabia", "local", `relatorio-${r.relatorio.cabecalho.data}.html`);
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, await paginaDoRelatorio(r));
  return { arquivo, relatorio: r.relatorio };
}
