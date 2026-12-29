// A retrospectiva, etapa a etapa (`estado.etapa`): o que cada pessoa pode fazer depende da etapa e de ser ou não o
// apresentador. Ponto e ação entram na etapa de cada um (pontos · ações) e só o autor altera ou remove, enquanto ela
// dura; depois, só o apresentador inclui, sem alterar. A lição não se inclui: é a dos itens concluídos do ciclo.
// Agrupar, liberar a próxima etapa e o Sim ou Não da lição são do apresentador. Vota-se só na etapa da votação, no
// ponto solto ou no grupo.
import { randomUUID } from "node:crypto";
import { limpo } from "../../projeto/texto.mjs";
import { chaveDe, ETAPA_DE, ETAPAS, PONTOS, votavel } from "./etapas.mjs";
import { acharItem, avancar, exige, LIMITE, remover } from "./regras-comuns.mjs";

/** A posição da etapa em que o grupo entra. */
export const etapaDoGrupo = (grupo) => ETAPAS.findIndex((e) => e.id === (ETAPA_DE[grupo] ?? "pontos"));
const ehMeu = (r, item) => !!item.autor && chaveDe(item.autor) === r.chave;
const soApresentador = (r) => exige(r.apresentador, "isso é de quem apresenta a retrospectiva");
const novoId = () => randomUUID().slice(0, 8);

/** O ponto repetido: enquanto os pontos estão ocultos, só entre os da própria pessoa (os dos outros, o agrupamento junta). */
const repetido = (r, grupo, texto, menos = null) => r.estado.itens.some((i) => i !== menos && i.grupo === grupo && i.texto === texto && !i.em_grupo
  && (r.etapa !== "pontos" || !PONTOS.includes(grupo) || ehMeu(r, i)));

/** O dono da ação, que precisa estar na equipe; nulo no que não é ação ou não tem dono. */
function donoDe(r, grupo) {
  const dono = grupo === "acao" && r.acao.dono ? String(r.acao.dono) : null;
  exige(!dono || dono in r.dados.pessoas, `${dono} não está no equipe.json`);
  return dono;
}

function incluir(r) {
  const { estado, acao, dados, n, apresentador } = r, g = dados.grupos.find((x) => x.id === acao.grupo);
  exige(g, "grupo desconhecido");
  // a lição não se cria na página: vem dos itens concluídos do ciclo, para não virar Regra aprendida sem origem
  exige(g.id !== "licao", "as lições aprendidas vêm dos itens concluídos do ciclo: na página, só o Sim ou Não");
  const daEtapa = etapaDoGrupo(g.id);
  exige(n >= daEtapa, "as ações entram depois da votação");
  exige(n === daEtapa || apresentador, `a etapa ${ETAPAS[daEtapa].nome} terminou: agora só quem apresenta inclui`);
  const texto = limpo(acao.texto, 280);
  exige(texto, "escreva o ponto");
  exige(!repetido(r, g.id, texto), "esse ponto já está na lista");
  exige(estado.itens.length < LIMITE, "a cerimônia chegou a 500 pontos: remova algum antes de incluir");
  const dono = donoDe(r, g.id), alvo = g.id === "acao" && acao.sobre ? acharItem(estado, acao.sobre) : null;
  exige(!alvo || votavel(alvo), "a ação é atrelada a um item ou a um grupo");
  estado.itens.push({ id: novoId(), grupo: g.id, texto, autor: r.nome, em: r.agora, votos: [], ...(dono ? { dono } : {}), ...(alvo ? { sobre: alvo.id } : {}) });
}

const soltar = (estado, grupo) => { for (const i of estado.itens) if (i.em_grupo === grupo.id) delete i.em_grupo; };

/** Junta pontos num grupo novo ou, com `grupo`, troca o título e os membros dele. */
function juntar(r, grupo = null) {
  const { estado, acao } = r, membros = [...new Set(Array.isArray(acao.ids) ? acao.ids : [])].map((id) => acharItem(estado, id));
  exige(membros.length >= 2, "o grupo junta pelo menos dois pontos");
  exige(membros.every((m) => PONTOS.includes(m.grupo) && !m.agrupa && (!m.em_grupo || m.em_grupo === grupo?.id)), "só entra em grupo o ponto que está solto");
  const categoria = membros[0].grupo;
  exige(membros.every((m) => m.grupo === categoria) && (!grupo || grupo.grupo === categoria), "o grupo junta pontos da mesma categoria");
  const titulo = limpo(acao.titulo, 280);
  exige(titulo, "escolha o título do grupo");
  exige(!estado.itens.some((i) => i !== grupo && !membros.includes(i) && i.grupo === categoria && !i.em_grupo && i.texto === titulo), "já existe um item com esse título");
  const g = grupo ?? { id: novoId(), grupo: categoria, texto: titulo, agrupa: true, autor: null, em: Math.min(...membros.map((m) => m.em ?? 0)), votos: [] };
  g.texto = titulo;
  if (!grupo) estado.itens.push(g);
  soltar(estado, g);
  for (const m of membros) m.em_grupo = g.id;
}
const naEtapaDoAgrupamento = (r) => { soApresentador(r); exige(r.etapa === "agrupar", "os grupos são da etapa Agrupamento"); };

function agrupar(r) { naEtapaDoAgrupamento(r); juntar(r); }

function editarGrupo(r) {
  naEtapaDoAgrupamento(r);
  const grupo = acharItem(r.estado, r.acao.id);
  exige(grupo.agrupa, "esse item não é um grupo");
  juntar(r, grupo);
}

function desagrupar(r, item) {
  naEtapaDoAgrupamento(r);
  exige(item.agrupa, "esse item não é um grupo");
  soltar(r.estado, item);
  remover(r.estado, item);
}

/** Vota no item ou, se a pessoa já votou nele, tira o voto. */
function votar({ n, etapa, chave, nome }, item) {
  exige(etapa === "votar", n < ETAPAS.findIndex((e) => e.id === "votar") ? "a votação ainda não foi liberada" : "a votação terminou");
  exige(votavel(item), "vota-se no ponto ou no grupo");
  const k = item.votos.findIndex((v) => v.chave === chave);
  if (k >= 0) item.votos.splice(k, 1); else item.votos.push({ chave, nome });
}

function manter(r, item) {
  soApresentador(r);
  exige(r.etapa === "licoes" && item.grupo === "licao", "o Sim ou Não é das lições aprendidas, na última etapa");
  exige(!item.ja_esta, "essa lição já é Regra aprendida");
  item.manter = typeof r.acao.valor === "boolean" ? r.acao.valor : null;
}

function podeAlterar(r, item) {
  exige(!item.do_ciclo, "a lição do ciclo não se altera nem se remove: marque Não para não mantê-la");
  exige(!item.agrupa, "o grupo se altera pelo agrupamento");
  const daEtapa = etapaDoGrupo(item.grupo);
  exige(r.n === daEtapa, `a etapa ${ETAPAS[daEtapa].nome} terminou: nada mais se altera`);
  exige(ehMeu(r, item), "só quem criou altera ou remove");
}

function editar(r, item) {
  podeAlterar(r, item);
  const texto = limpo(r.acao.texto, 280);
  exige(texto, "escreva o ponto");
  exige(!repetido(r, item.grupo, texto, item), "esse ponto já está na lista");
  const dono = donoDe(r, item.grupo);
  item.texto = texto;
  if (item.grupo === "acao") { if (dono) item.dono = dono; else delete item.dono; }
}

/** As ações da retrospectiva. As de `SOBRE_ITEM` recebem também o item de `acao.id`. */
const ACOES = {
  avancar: (r) => { soApresentador(r); avancar(r, ETAPAS, "a retrospectiva"); },
  incluir, agrupar, "editar-grupo": editarGrupo,
};
const SOBRE_ITEM = { desagrupar, votar, manter, editar, remover: (r, item) => { podeAlterar(r, item); remover(r.estado, item); } };

export function aplicarRetro(pedido) {
  const n = Math.max(0, ETAPAS.findIndex((e) => e.id === pedido.estado.etapa)), r = { ...pedido, n, etapa: ETAPAS[n].id }, { tipo, id } = r.acao;
  if (Object.hasOwn(ACOES, tipo)) return ACOES[tipo](r);
  const item = acharItem(r.estado, id);
  exige(Object.hasOwn(SOBRE_ITEM, tipo), "ação desconhecida");
  SOBRE_ITEM[tipo](r, item);
}
