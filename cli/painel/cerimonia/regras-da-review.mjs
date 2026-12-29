// A review, etapa a etapa: o feedback entra em cada entrega desde a primeira etapa e as novas ideias e necessidades a
// partir da segunda. Só o apresentador registra: inclui (dizendo de quem é, em `autor`), altera e remove; os demais
// acompanham. Não há votação. Na última etapa, o apresentador com `produto` reordena o backlog (`ordenar`) e marca ou
// desmarca itens a cancelar (`cancelar` com o motivo, `manter`): fica em `estado.backlog` até o Publicar.
import { randomUUID } from "node:crypto";
import { limpo } from "../../projeto/texto.mjs";
import { ETAPAS_REVIEW, IDEIA, nomeLimpo } from "./etapas.mjs";
import { acharItem, avancar, exige, LIMITE, remover } from "./regras-comuns.mjs";

// no arquivo da sprint, o `;` separa os feedbacks e o ` — ` separa o autor do texto
const textoDe = (x) => limpo(x, 280).replace(/;/g, ",").replace(/ — /g, " - ");
const repetido = (estado, grupo, texto, menos = null) => estado.itens.some((i) => i !== menos && i.grupo === grupo && i.texto === texto);

function incluir({ estado, acao, dados, n, nome, agora }) {
  const g = dados.grupos.find((x) => x.id === acao.grupo);
  exige(g, "grupo desconhecido");
  exige(g.id !== IDEIA || n >= 1, "as novas ideias e necessidades vêm depois do feedback");
  const texto = textoDe(acao.texto);
  exige(texto, "escreva o ponto");
  exige(!repetido(estado, g.id, texto), "esse ponto já está na lista");
  exige(estado.itens.length < LIMITE, "a cerimônia chegou a 500 pontos: remova algum antes de incluir");
  // quem apresenta registra o que ouviu: `autor` diz de quem é; sem ele, é do próprio apresentador
  estado.itens.push({ id: randomUUID().slice(0, 8), grupo: g.id, texto, autor: nomeLimpo(acao.autor) || nome, em: agora, votos: [] });
}

/** O item do backlog aberto que a ação muda, depois de conferir a etapa, o commit e o papel de quem apresenta. */
function doBacklog({ estado, acao, dados, etapa }) {
  exige(etapa === "backlog", "a repriorização do backlog é a última etapa da review");
  exige(dados.publicar.ok, `sem commit possível (${dados.publicar.motivo}): o backlog fica só para leitura`);
  exige(dados.publicar.usuario?.produto, "a ordem do backlog e o cancelamento são de quem tem produto no equipe.json");
  const item = estado.backlog.itens.find((i) => i.id === acao.id);
  exige(item, `${acao.id ?? "o item"} não está no backlog aberto`);
  return item;
}

function ordenar(r) {
  const { acao, estado: { backlog } } = r, item = doBacklog(r), original = backlog.itens.map((i) => i.id);
  const referencia = acao.antes ?? acao.depois, resto = (backlog.ordem ?? original).filter((id) => id !== item.id), k = resto.indexOf(referencia);
  exige(k >= 0, `${referencia ?? "sem referência"} não serve de referência para a ordem`);
  const nova = resto.toSpliced(acao.antes ? k : k + 1, 0, item.id);
  backlog.ordem = nova.join() === original.join() ? null : nova;
}

function cancelar(r) {
  const item = doBacklog(r);
  exige(item.cancelavel, `${item.id} não se cancela na review: em andamento, é pela sa-status.situacao; épico com fatia aberta, pela sa-refinar.ajustar`);
  const motivo = limpo(r.acao.motivo, 280).replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
  exige(motivo, "diga o motivo do cancelamento");
  r.estado.backlog.cancelar[item.id] = motivo;
}

function manter(r) { const item = doBacklog(r); delete r.estado.backlog.cancelar[item.id]; }

function editar({ estado, acao }, item) {
  const texto = textoDe(acao.texto);
  exige(texto, "escreva o ponto");
  exige(!repetido(estado, item.grupo, texto, item), "esse ponto já está na lista");
  item.texto = texto;
}

/** As ações da review. As de `SOBRE_ITEM` recebem também o ponto de `acao.id`. */
const ACOES = { avancar: (r) => avancar(r, ETAPAS_REVIEW, "a review"), incluir, ordenar, cancelar, manter };
const SOBRE_ITEM = { editar, remover: (r, item) => remover(r.estado, item) };

export function aplicarReview(pedido) {
  const n = Math.max(0, ETAPAS_REVIEW.findIndex((e) => e.id === pedido.estado.etapa)), r = { ...pedido, n, etapa: ETAPAS_REVIEW[n].id }, { tipo, id } = r.acao;
  exige(r.apresentador, "na review, só quem apresenta registra");
  if (Object.hasOwn(ACOES, tipo)) return ACOES[tipo](r);
  const item = acharItem(r.estado, id);
  exige(tipo !== "votar", "a review não tem votação");
  exige(Object.hasOwn(SOBRE_ITEM, tipo), "ação desconhecida");
  SOBRE_ITEM[tipo](r, item);
}
