// Abre o diálogo da ação de um item, o mesmo da página dele (`transicoes.mjs`): mostra o que vai mudar, pede o que falta e só
// grava com a confirmação.
import { $, D } from "../comum.mjs";
import { nomeDe } from "./colunas.mjs";
import { BASE, gravacao, Q, sprints } from "./estado.mjs";
import { transDe } from "./raias.mjs";
import { abrirTransicao } from "../transicoes.mjs";
import { TERMINAL, trabalhoNaSprint } from "../../../projeto/backlog.mjs";

export const modal = $("#modal");
/** Os épicos que ainda recebem fatia: a escolha do pai. */
export const EPICOS = Q.itens.filter((c) => c.tipo === "épico" && !TERMINAL.has(c.status)).map((c) => ({ id: c.id, titulo: c.titulo }));

export function abrir(tipo, c, extra = {}) {
  // a ação sondada no servidor traz o rótulo e o desvio que a pessoa precisa aceitar
  const sondada = transDe(c).find((t) => t.tipo === tipo);
  abrirTransicao(tipo, c, { base: BASE, hoje: D.gerado_em.slice(0, 10), rotulo: sondada?.rotulo, pessoas: Q.pessoas, epicos: EPICOS,
    sprint: sprints[0]?.chave, trabalho: trabalhoNaSprint(c), nomeDe, usuario: gravacao?.usuario, extra, alerta: sondada?.alerta });
}
