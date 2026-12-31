// O relatório para a direção: uma página só, que se imprime como PDF, com os dados do `relatorioDe` embutidos e o burn-up
// desenhado no navegador (`navegador/relatorio.mjs`). Sem ação nenhuma: só lê.
import { TEMA, dadosDaPagina, estilos, modulo } from "./codigo.mjs";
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

/** A página do relatório. `dados`: { relatorio (o `relatorioDe`), burnup (o do `documentosDoProjeto`, ou nulo), escopo }. */
export function paginaDoRelatorio({ relatorio: r, burnup = null, escopo = null }) {
  const c = r.cabecalho, fechado = escopo === "fechado", a = r.andou;
  const andou = a ? `<p><b>${String(a.pct).replace(".", ",")}%</b> dos ${a.unidade} feitos${a.concluido_em ? `, concluído em ${dataBr(a.concluido_em)}` : `; término previsto ${a.p85 ? `até ${dataBr(a.p85)} com 85% de chance${a.p50 ? ` e ${dataBr(a.p50)} com 50%` : ""}` : "quando houver histórico"}`}.</p>` : vazio("Sem burn-up: o projeto não é de escopo fechado ou ainda não tem backlog.");
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relatório · ${esc(c.projeto)} · ${dataBr(c.data)}</title>
${TEMA}
${estilos("comum", "telas", "relatorio")}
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
${burnup ? `<section><div class="tela" id="grafico"></div></section>` : ""}
${secao("As releases", tabelaDasReleases(r.releases, fechado))}
${secao(`Entregue desde ${dataBr(r.desde)}`, r.entregues.length ? `<ul>${r.entregues.map((x) => `<li>${esc(x.nome)}, em ${dataBr(x.concluida_em)}${x.frase ? `<small>${esc(x.frase)}</small>` : ""}</li>`).join("")}</ul>` : vazio("Nenhuma release concluída no período."))}
${secao("O que está pegando", r.pegando.length ? `<ul>${r.pegando.map((x) => `<li>${esc(x.texto)}<small>${esc(x.efeito)}</small></li>`).join("")}</ul>` : vazio("Nada segurando o prazo agora."))}
${secao("As próximas releases", r.proximas.length ? `<ul>${r.proximas.map((x) => `<li>${esc(x.nome)}: ${fechado ? (x.fim ? `fim estimado ${dataBr(x.fim)}` : "sem fim estimado") : x.prazo ? `prazo ${dataBr(x.prazo)}` : "sem prazo"}${x.previsao ? ` · previsão ${quando(x.previsao)}` : ""}${x.frase ? `<small>${esc(x.frase)}</small>` : ""}</li>`).join("")}</ul>` : vazio("Nenhuma release depois da que está em curso."))}
</main>
${dadosDaPagina({ burnup, quadro: { itens: [], colunas: [] }, documentos: { hoje: c.data } })}
${modulo("relatorio")}
</body>
</html>`;
}
