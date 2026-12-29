// O que o painel grava sem agente: as transições que são só a decisão de uma pessoa. Cada uma grava o que o fluxo dono
// grava, no mesmo formato; o que produz conteúdo (pitch, PRD, ficha, plano, código) segue no agente.
//
// Nesta pasta há também comandos inteiros, que não são ações: `gravar-na-base.mjs` (`sabia gravar`), `projeto-do-rascunho.mjs`
// (`sabia projeto`), `planilha.mjs` e `nova-equipe.mjs`.
//
// Uma ação é um objeto. O `p` que ela recebe é o `Preparo`, com o item, quem pede e o que a pessoa informou (`p.dados`):
//   conferir(p)          a regra: quem pode, a situação, os documentos. Lança o motivo da recusa. O que devolve vai ao mudar,
//                        e o `alerta` dela ({ farol, titulo, linhas, botao, motivo?, visto? }) é o que a pessoa precisa
//                        aceitar antes. Roda também na sonda, sem `p.dados`: só a ação `semItem`, que não tem sonda, pode
//                        conferir aqui o que veio neles
//   mudar(p, conferido)  confere o que a pessoa informou, muda o `Preparo` e devolve a mensagem do commit
//   semItem              a ação é do backlog, não de um item
//   oferece(item, …)     o card e a página do item a mostram; sem ela, a ação tem lugar próprio na tela
//   rotulo(item)         o texto do botão: obrigatório com `oferece`
//   soSeVale             some quando não vale, em vez de aparecer desligada com o motivo
//
// Para incluir uma ação:
//   1. o objeto, no arquivo do assunto dela, e a entrada em ACOES;
//   2. com `oferece`, o que o diálogo pede em `painel/navegador/campos-da-acao.mjs`, e o rótulo em `transicoes.mjs`;
//   3. se ela mexe em requisito, o `requisitosDaAcao` (`requisitos/requisitos.mjs`);
//   4. o teste, em `acoes.test.mjs`.
import { assumir } from "./assumir.mjs";
import { etiquetar, juntarTags, ordenar, reordenar, trocarPrecedencia, trocarRelease } from "./backlog.mjs";
import { comentar } from "./comentar.mjs";
import { concluir } from "./concluir.mjs";
import { criar } from "./criar.mjs";
import { aprovarPrd, investir, naoInvestir } from "./epico.mjs";
import { aprovarFicha, desaprovarFicha } from "./ficha.mjs";
import { NADA_MUDOU, Preparo } from "./preparo.mjs";
import { abrirPrototipo, encerrarPrototipo } from "./prototipo.mjs";
import { cancelar, impedir, liberar } from "./situacao.mjs";
import { devolverAoBacklog, levarParaSprint } from "./sprint.mjs";
import { aceitar, pedirInformacao } from "./triagem.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";

/** O nome da ação no pedido → a ação. As do item estão na ordem em que a tela as mostra. */
const ACOES = new Map(Object.entries({
  liberar, aceitar, "aprovar-prd": aprovarPrd, assumir, "pedir-informacao": pedirInformacao, investir, "nao-investir": naoInvestir,
  "aprovar-ficha": aprovarFicha, "desaprovar-ficha": desaprovarFicha, concluir, prototipar: abrirPrototipo, "encerrar-prototipo": encerrarPrototipo,
  "para-sprint": levarParaSprint, "para-backlog": devolverAoBacklog, impedir, cancelar,
  criar, reordenar, "juntar-tags": juntarTags, ordenar, etiquetar, release: trocarRelease, depende: trocarPrecedencia, comentar,
}));

/** Prepara a mudança sem gravar nada: → { arquivos: {caminho: texto}, remover: [pastas], commit, avisos }. Com `sonda` na
 *  ação, só confere se ela vale, antes de a pessoa informar algo: → { sonda: true, alerta }. O `contexto` está no `Preparo`. */
export function preparar(raiz, pedido, contexto) {
  const p = new Preparo(raiz, pedido, contexto), acao = ACOES.get(pedido.tipo);
  if (!acao?.semItem) p.escolherItem(pedido.id);
  if (!acao) throw new Error("ação desconhecida");
  const conferido = acao.conferir(p) ?? {};
  if (pedido.sonda === true && !acao.semItem) return { sonda: true, ...(conferido.alerta && { alerta: conferido.alerta }) };
  p.mudanca.commit = acao.mudar(p, conferido);
  return p.terminar();
}

/** As ações sem agente que o item aceita agora, para o card e a página do item: [{ tipo, rotulo, ok, motivo }]. Cada uma é
 *  sondada pelo `preparar`, a mesma regra de quem grava. `item` é a linha ou o card ({ id, tipo, status }); `mesclados`
 *  (id → { em }) são os itens com o MR já mesclado. */
export function transicoesDe(raiz, item, { usuario, agora = new Date(), mesclados = {}, memo = {}, equipe = null, exec } = {}) {
  if (TERMINAL.has(item.status)) return [];
  const out = [];
  for (const [tipo, acao] of ACOES) {
    if (!acao.oferece?.(item, { raiz, mesclados, memo })) continue;
    let motivo = null, alerta = null;
    try { ({ alerta } = preparar(raiz, { tipo, id: item.id, sonda: true }, { usuario, agora, mesclados, memo, equipe, exec })); } catch (e) { motivo = e.message; }
    if (motivo && acao.soSeVale) continue;
    out.push({ tipo, rotulo: acao.rotulo(item), ok: !motivo, motivo, ...(alerta && { alerta }) });
  }
  // o épico a moldar com o pitch por decidir: cancelar é o Não investir
  return out.some((t) => t.tipo === "nao-investir" && t.ok) ? out.filter((t) => t.tipo !== "cancelar") : out;
}

/** Prepara várias ações em sequência, cada uma sobre o resultado da anterior: → { arquivos, remover, avisos, commits } com o
 *  texto final de cada arquivo. É como a review publica a nova ordem do backlog e os cancelamentos num commit só. A ação que
 *  não muda nada é pulada; a que a regra recusa derruba o lote inteiro. */
export function prepararLote(raiz, pedidos, contexto) {
  const out = { arquivos: {}, remover: [], avisos: [], commits: [] };
  for (const pedido of pedidos) {
    let m;
    try { m = preparar(raiz, pedido, { ...contexto, textos: out.arquivos }); }
    catch (e) { if (e.message === NADA_MUDOU) continue; throw e; }
    Object.assign(out.arquivos, m.arquivos);
    out.remover.push(...m.remover.filter((d) => !out.remover.includes(d)));
    out.avisos.push(...m.avisos);
    out.commits.push(m.commit);
  }
  return out;
}
