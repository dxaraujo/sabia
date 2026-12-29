// As abas da linha do tempo e dos comentários.
import { plural } from "../../projeto/texto.mjs";
import { esc } from "../html.mjs";
import { dataBr, emLinha, mdParaHtml } from "./markdown.mjs";

/** A linha do tempo: os fatos com data, por dia. */
export function abaDaTimeline({ d, ids, nome, av }) {
  const fato = (e) => `<li>${av(e.quem)}<div>${e.quem ? `<b>${esc(nome(e.quem))}</b> ` : ""}${emLinha(e.texto, ids)}${e.nota ? `<span class="nota">${emLinha(e.nota, ids)}</span>` : ""}</div><span class="fonte">${esc(e.fonte)}</span></li>`;
  const dias = d.timeline.map((g) => `<section><h2>${dataBr(g.data)}<span>${plural(g.eventos.length, "fato", "fatos")}</span></h2><ol>${g.eventos.map(fato).join("")}</ol></section>`).join("");
  return `<div class="tl" data-painel="timeline" hidden>${dias || '<p class="vazio">Sem fatos com data para este item.</p>'}</div>`;
}

const ONDE_FICA = { "épico": "na ficha do épico", "sustentação": "no registro do atendimento" };

/** Os comentários, do mais novo para o mais antigo, com a caixa de escrever em cima; grava pelo /acao, como o quadro. */
export function abaDosComentarios({ d, c, ids, nome, av, grava }) {
  const pode = grava && d.comenta.ok, rodape = pode ? "Vai num commit na branch base, com push." : esc(grava ? d.comenta.motivo : `O quadro não grava agora: ${d.gravacao?.motivo ?? "sem permissão"}.`);
  const comentario = (x) => `<li>${av(x.usuario)}<div><p class="quem"><b>${esc(nome(x.usuario))}</b><time datetime="${esc(x.data)}T${esc(x.hora)}">${dataBr(x.data)} às ${esc(x.hora)}</time></p><div class="sec-c">${mdParaHtml(x.texto, ids)}</div></div></li>`;
  return `<div class="coms" data-painel="comentarios" hidden>
    <form id="comentar"><label for="comentario">Comentar em ${esc(c.id)}</label><textarea id="comentario" name="texto" rows="3" maxlength="2000" placeholder="O comentário fica ${ONDE_FICA[c.tipo] ?? "na ficha do item"}, com o seu usuário, a data e a hora."${pode ? " required" : " disabled"}></textarea>
    <div class="coms-pe"><span>${rodape}</span><p class="erro" role="alert" hidden></p><button type="submit" class="btn pri"${pode ? "" : " disabled"}>Comentar</button></div></form>
    ${d.comentarios.length ? `<ol>${d.comentarios.toReversed().map(comentario).join("")}</ol>` : '<p class="vazio">Sem comentários neste item.</p>'}</div>`;
}
