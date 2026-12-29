// A subaba Atas da tela Backlog: a árvore das atas e, ao lado, a escolhida (a mais nova, de saída).
import { DOC, aberta, dia, elo, md, pl } from "./dados.mjs";
import { CERTO, nada } from "./pecas.mjs";
import { dataBr, esc } from "../texto.mjs";

function arvore(atas, escolhida) {
  const itensDa = (a) => (a.itens && a.itens.length ? a.itens : [a.item]).filter(Boolean).join(", ");
  const botao = (a) => `<button type="button" data-doc="${esc(a.id)}"${a.id === escolhida ? ' aria-current="true"' : ""}>${dia(a.data)} · ${esc(a.titulo)}<small>${[pl(a.decisoes.length, "decisão", "decisões"), itensDa(a)].filter(Boolean).map(esc).join(" · ")}</small></button>`;
  return `<nav class="arvore" aria-label="Atas"><h3>Atas</h3>${atas.map(botao).join("")}</nav>`;
}

function decisoes(a) {
  if (!a.decisoes.length) return "";
  const destino = (d) => { const item = d.item || a.item; return item ? elo(item, "", `${item} · ${d.id}`) : esc(d.id); };
  return `<h2>Decisões</h2><table><thead><tr><th>Decisão</th><th>Quem</th><th>Foi para</th></tr></thead><tbody>${a.decisoes.map((d) => `<tr><td class="tit">${md(d.decisao)}</td><td>${d.quem ? esc(d.quem) : "—"}</td><td class="id">${destino(d)}</td></tr>`).join("")}</tbody></table>`;
}

const encaminhamentos = (lista) => (!lista.length ? "" : `<h2>Encaminhamentos</h2><ul>${lista.map((e) =>
  `<li>${md(e.oque)}${e.quem ? ` — ${esc(e.quem)}` : ""}${e.ate ? ` <small>até ${dia(e.ate)}</small>` : ""}</li>`).join("")}</ul>`);

function ata(a) {
  const aprovada = a.aprovada ? `<span class="aprov">${CERTO} Aprovada: ${esc(a.aprovada.por)} · ${dataBr(a.aprovada.em)}</span>` : "";
  return `<article class="doc"><header>${aprovada}<code>${esc(a.arquivo)}</code></header><h1>${esc(a.titulo)}</h1>`
    + `<p><small>${[dataBr(a.data), a.participantes.map(esc).join(", ")].filter(Boolean).join(" · ")}</small></p>`
    + (decisoes(a) + encaminhamentos(a.encaminhamentos) || "<p>A ata não tem decisão nem encaminhamento.</p>") + "</article>";
}

export function subabaDasAtas() {
  const { atas } = DOC.indice, escolhida = atas.find((a) => a.id === aberta.ata) || atas[0];
  if (!escolhida) return nada(`Nenhuma ata ainda: a <code>sa-especificar.reuniao</code> grava a ata de cada reunião em <code>${esc(DOC.arquivos.atas)}</code>.`);
  return `<div class="leitor">${arvore(atas, escolhida.id)}${ata(escolhida)}</div>`;
}
