// O alto do Roadmap: a release com prazo, no escopo aberto, e o projeto inteiro, no fechado.
import { burnup } from "./burnup.mjs";
import { DOC, dia, elo, md, n, pl } from "./dados.mjs";
import { bloco, nada, numeros, peq, ponto, tile } from "./pecas.mjs";
import { dataBr, esc } from "../texto.mjs";

// o farol do prazo nos cartões do Roadmap
const PRAZO = { verde: ["ok", "no prazo"], amarelo: ["atencao", "no limite do prazo"], vermelho: ["critico", "depois do prazo"] };
// a release do escopo aberto com o Fim declarado. O que cabe vem primeiro: só depende do ritmo que a equipe já teve; o
// "termina até" conta com os itens de hoje, e no escopo aberto eles mudam
export const releaseComPrazo = (r) => numeros([
  tile(`Cabem na ${esc(r.release)} até ${dia(r.fim)}`, peq(r.cabem, "item ou mais", "itens ou mais"), `com 85% de chance · ${pl(r.periodos, r.unidade, `${r.unidade}s`)}`),
  tile(`Na ${esc(r.release)} hoje`, peq(r.falta, "item a fazer", "itens a fazer"), `${r.feitos} de ${r.total} feitos`),
  tile("Termina até", dataBr(r.p85), "com 85% de chance, se nada mais entrar", { estado: [PRAZO[r.farol][0], `${PRAZO[r.farol][1]} (${dia(r.fim)})`] })]);
// o projeto de escopo fechado: quanto está feito, quando termina, o ritmo contra o que o prazo pede e o burn-up até 100%
export function projetoFechado(B) {
  if (!B.total) return nada("O backlog ainda não tem fatia nem bug: o burn-up aparece quando o projeto for dividido em itens.");
  const U = B.unidade, [um, muitos] = B.unidade_de_conta === "cenário" ? ["cenário", "cenários"] : ["item", "itens"], cresceu = Math.round(100 * B.crescimento), V = B.previsao, Z = B.prazo, venceu = Z && Z < DOC.hoje;
  const tiles = [tile("Feito", B.falta ? `${Math.min(99, Math.round(100 * B.feitos / B.total))}%` : "100%", `${B.feitos} de ${pl(B.total, um, muitos)}${B.falta ? ` · ${B.falta === 1 ? "falta 1" : `faltam ${B.falta}`}` : ""}`)];
  if (!B.falta) tiles.push(tile("Terminou em", B.concluido_em ? dataBr(B.concluido_em) : "—", Z ? `prazo: ${dataBr(Z)}` : "", Z && B.concluido_em ? { estado: B.concluido_em <= Z ? PRAZO.verde : PRAZO.vermelho } : null));
  else {
    tiles.push(V ? tile("Termina até", dataBr(V.p85), `com 85% de chance, ${cresceu ? "já com o escopo crescendo como até aqui" : "se nada mais entrar"}`, Z ? { estado: [PRAZO[B.farol][0], `${PRAZO[B.farol][1]} (${dia(Z)})`] } : null) : tile("Termina até", "—", `ainda há poucas ${U}s fechadas para prever`));
    const pede = V && B.precisa != null && !venceu;
    tiles.push(tile("Ritmo", B.media == null ? "—" : `${n(B.media)} <small>${B.media === 1 ? um : muitos} por ${U}</small>`,
      B.media == null ? `sem ${U} fechada ainda` : !pede ? "média desde o início" : B.farol === "vermelho" ? "mantido o ritmo, termina depois do prazo" : B.farol === "verde" ? "mantido o ritmo, termina antes do prazo" : "mantido o ritmo, termina perto do prazo, sem folga",
      pede ? { estado: [PRAZO[B.farol][0], `o prazo pede ${n(B.precisa)}`] } : null));
  }
  const frase = B.falta && venceu ? `<p class="frase"><b>O prazo venceu em ${dataBr(Z)} e ${B.falta === 1 ? `falta 1 ${um}` : `faltam ${B.falta} ${muitos}`}.</b></p>` : "";
  const sem = B.sem_fatias.length ? `<p class="frase">${ponto("atencao")} ${B.sem_fatias.length === 1 ? "O épico " : "Os épicos "}${B.sem_fatias.map((x) => elo(x)).join(", ")}${B.sem_fatias.length === 1 ? " ainda não tem fatias e não entra" : " ainda não têm fatias e não entram"} na conta.</p>` : "";
  const C = B.corte, corte = !C ? "" : `<p class="frase">${ponto("atencao")} ${C.basta ? `Para caber no prazo, ${C.itens.length === 1 ? "sairia do escopo o último item do backlog que pode sair: " : `sairiam do escopo os ${C.itens.length} últimos itens do backlog que podem sair: `}${C.itens.map((x) => elo(x.id)).join(", ")}.`
    : "Tirar itens do escopo não basta para caber no prazo."}</p>`;
  return `${numeros(tiles)}<section class="grafico"><header><h2>Burn-up do projeto</h2><span>quanto está pronto e quando chega a 100%</span></header>${burnup(B)}${frase}${corte}${sem}</section>${mudancasDoEscopo(B.escopo, cresceu)}`;
}
// o que entrou e saiu depois do plano: quem fez e por quê
function mudancasDoEscopo(E, cresceu) {
  const L = E.mudancas, ent = L.filter((x) => x.entrou).length, sai = L.length - ent, vazio = '<span class="geral">—</span>';
  if (!L.length) return "";
  const nota = [ent && pl(ent, "entrou", "entraram"), sai && pl(sai, "saiu", "saíram"), cresceu && `o escopo cresceu ${cresceu}%`].filter(Boolean).join(" · ");
  const porque = (x) => (x.motivo ? md(x.motivo) : x.origem ? `nasceu de ${md(x.origem)}` : x.entrou && x.tipo === "bug" ? "correção de um defeito" : x.pai ? `faz parte do ${elo(x.pai)}` : vazio);
  return bloco(`O que mudou no escopo desde ${dataBr(E.desde)}`, "", nota, `<table><thead><tr><th>Dia</th><th>Mudança</th><th>Item</th><th>Título</th><th>Quem</th><th>Por quê</th></tr></thead><tbody>${L.map((x) => `<tr><td class="nw">${dataBr(x.em)}</td><td class="nw">${x.entrou ? "entrou" : "saiu"}</td><td class="id">${elo(x.id)}</td><td class="tit">${x.titulo ? esc(x.titulo) : "—"}</td><td class="nw">${x.quem ? esc(x.quem) : vazio}</td><td>${porque(x)}</td></tr>`).join("")}</tbody></table>`, false);
}
