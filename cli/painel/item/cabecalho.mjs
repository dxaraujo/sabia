// O cabeçalho da página do item: o que ele é, a situação, os avisos e, à direita, o próximo passo com o dono.
import { plural } from "../../projeto/texto.mjs";
import { esc } from "../html.mjs";
import { dataBr } from "./markdown.mjs";
import { pontoDoAviso, svg } from "./pecas.mjs";

const VOLTA = svg('<path d="m15 18-6-6 6-6"/>'), PLAY = svg('<path d="m7 5 12 7-12 7z"/>');
const PONTOS = svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>');

/** A quem cabe o passo e, quando o botão não vale, por quê. O motivo que já diz a quem cabe fica sozinho. */
function aQuemCabe({ cabe, dispara }) {
  if (dispara.ok || !dispara.texto) return cabe?.texto ?? "";
  return /^Cabe a/.test(dispara.texto) ? dispara.texto : `${cabe?.texto ?? ""} ${dispara.texto}`;
}

/** As ações sem agente: as que valem como botão; as desligadas ficam à vista, com o motivo. Sem gravação, nenhuma vale. */
function acoesSemAgente({ d, passo, grava }) {
  const acoes = d.transicoes.filter((t) => !(passo.acao === "liberar" && t.tipo === "liberar"));
  if (!acoes.length) return "";
  const botoes = acoes.map((t) => `<button type="button" class="btn" data-transicao="${esc(t.tipo)}"${grava && t.ok ? "" : " disabled"}>${esc(t.rotulo)}</button>`).join("");
  const porque = grava ? acoes.filter((t) => !t.ok).map((t) => `<p class="passo"><b>${esc(t.rotulo)}:</b> ${esc(t.motivo)}.</p>`).join("") : `<p class="passo">O quadro não grava agora: ${esc(d.gravacao?.motivo ?? "sem permissão")}.</p>`;
  return `<div class="sem-agente"><span class="rot">Sem agente, pelo quadro</span><div class="linha">${botoes}</div>${porque}</div>`;
}

/** O impedimento: o motivo, quem impede, desde quando e os itens que ele espera. */
function impedimento({ d, c }) {
  if (c.status !== "impedida" || !c.motivo) return "";
  const m = c.motivo, dias = c.impedida_dias != null ? ` há ${plural(c.impedida_dias, "dia", "dias")}` : "";
  const texto = `${esc(m.texto ?? "sem motivo registrado")}${m.por ? ` · por ${esc(m.por)}` : ""}${m.desde ? ` · desde ${dataBr(m.desde)}` : ""}${m.ate ? ` · previsão ${dataBr(m.ate)}` : ""}`;
  const situacao = (r) => (r.status === "em-andamento" ? d.grupo : d.colunas[r.status] ?? r.status ?? "não achado");
  const itens = (c.impedida_por ?? []).map((r) => `<li>${esc(r.id)}${r.titulo ? ` · ${esc(r.titulo)}` : ""}: ${esc(situacao(r))}${r.situacao === "sem-conferir" ? " (sem conferir)" : ""}</li>`);
  return `<p class="impedimento">${pontoDoAviso("critico")}<span><b>Impedido${dias}:</b> ${texto}</span></p>${itens.length ? `<ul class="item-avisos" aria-label="Itens que impedem">${itens.join("")}</ul>` : ""}`;
}

/** Os botões do próximo passo: o dele, o das outras ações e, sem terminal, como habilitá-lo ou copiar o comando. */
function botoesDoPasso({ passo }) {
  const semTerminal = passo.dispara.motivo === "sem-terminal", copiar = passo.fluxo && semTerminal && Object.keys(passo.comandos).length, ok = passo.dispara.ok;
  return `<div class="linha">${semTerminal ? '<button type="button" class="habilitar" id="habilitar">Como habilitar o terminal</button>' : ""}${copiar ? '<button type="button" class="btn" id="copiar-cmd">Copiar o comando</button>' : ""}`
    + `<button type="button" class="btn grande${ok ? " pri" : ""}" id="proximo" data-caso="${esc(passo.caso)}"${passo.fluxo ? ` data-fluxo="${esc(passo.fluxo)}"` : ""}${ok ? "" : " disabled"}>${ok && passo.fluxo ? PLAY : ""}${esc(passo.rotulo)}</button>`
    + `${passo.alternativas.length ? `<button type="button" class="btn icone" id="outras" popovertarget="alternativas" aria-label="Outras ações">${PONTOS}</button>` : ""}</div>`;
}

const alternativas = (lista) => (!lista.length ? "" : `<div id="alternativas" popover role="menu" aria-label="Outras ações">${lista.map((a) =>
  `<button type="button" role="menuitem" data-caso="${esc(a.caso)}" data-fluxo="${esc(a.fluxo ?? "")}"${a.dispara.ok ? "" : " disabled"}>${esc(a.rotulo)}<span>${esc(aQuemCabe(a))}</span></button>`).join("")}</div>`);

export function cabecalhoDoItem(x) {
  const { d, c, passo, temBotao } = x, impedido = c.status === "impedida" && c.motivo;
  const situacao = c.status === "em-andamento" ? `${d.grupo} · ${d.colunas[c.coluna] ?? c.coluna}` : d.colunas[c.coluna] ?? c.coluna;
  // o nome do fluxo no fim do aviso é para o agente: aqui o botão do próximo passo já o traz
  const avisos = c.avisos.map((a) => `<li>${pontoDoAviso(a.nivel)}${esc(a.mensagem.replace(/\s*\((sa-[\w-]+\.[\w-]+)\)/g, ""))}</li>`).join("");
  return `<section class="item-cab" data-tipo="${esc(c.tipo)}" aria-label="Item ${esc(c.id)}">
  <div class="item-o-que">
    <nav class="migalha" aria-label="Voltar"><a href="${esc(d.base ?? "")}/">${VOLTA}Quadro</a></nav>
    <div class="ident"><span class="selo tipo"><i></i>${esc(c.tipo ?? "sem tipo")}</span><span class="id">${esc(c.id)}</span><span class="selo situ-g${impedido ? " imp" : ""}">${esc(situacao)}</span>${c.prioridade === "crítica" ? '<span class="selo">prioridade crítica</span>' : ""}</div>
    <h1>${c.titulo ? esc(c.titulo) : "sem título"}</h1>
    ${impedimento(x)}
    ${avisos ? `<ul class="item-avisos" aria-label="Avisos">${avisos}</ul>` : ""}
  </div>
  <div class="acao">
    <span class="rot">Próximo passo</span>
    ${temBotao ? botoesDoPasso(x) : ""}
    <p class="passo">${temBotao ? `${esc(aQuemCabe(passo))}${passo.acao ? " Grava pelo quadro, sem abrir o agente." : ""}` : esc(passo.texto ?? "")}</p>
    ${acoesSemAgente(x)}
  </div>
</section>
${alternativas(passo.alternativas)}`;
}
