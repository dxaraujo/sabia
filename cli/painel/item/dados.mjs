// Tudo o que a página do item mostra, lido do projeto a cada carga.
import fs from "node:fs";
import path from "node:path";
import { preparar, transicoesDe } from "../../acoes/catalogo.mjs";
import { DOC_DOS_COMENTARIOS } from "../../acoes/comentar.mjs";
import { lerCronograma } from "../../calculo/cronograma.mjs";
import { SITUACOES, TERMINAL, trabalhoNaSprint } from "../../projeto/backlog.mjs";
import { trabalhoDe } from "../../projeto/ciclo.mjs";
import { branchDoId, elmDe, equipeDoCli, mesmoId, planDe } from "../../projeto/equipes.mjs";
import { ID_ITEM } from "../../projeto/ids.mjs";
import { modoDe } from "../../projeto/modo.mjs";
import { FORA_DA_EQUIPE } from "../../projeto/perfil.mjs";
import { semValor, tabela } from "../../projeto/tabela.mjs";
import { lerTexto } from "../../projeto/texto.mjs";
import { statusDoProjeto } from "../../situacao/status.mjs";
import { proximoPasso } from "../passo.mjs";
import { comandoDe, ESCOLHER_MODO, MODO_PADRAO, MODOS } from "../terminal.mjs";
import { especificacaoDe, prototiposDe } from "./arquivos.mjs";
import { documentosDe } from "./documentos.mjs";
import { reviewDe, timelineDe } from "./timeline.mjs";

/** Os dados da página do item. Nulo se o id não é de um item do backlog. `terminal` é o resultado do `detectarPty`,
 *  `clis` o do `clisDoProjeto`, `sessao` a sessão de terminal que o item já tem. */
export function itemDoProjeto({ projeto = ".", id, exec, agora = new Date(), usuario = null, local = true, terminal = null, clis = [], sessao = null, gravacao = null, equipe = null }) {
  if (!ID_ITEM.test(id ?? "")) return null;
  const raiz = path.resolve(projeto);
  // a equipe do item: a pedida, a da sigla do id, ou a do CLI
  const eq = equipeDoCli(raiz, { equipe, id, ...(exec ? { exec } : {}) }), PLAN = eq?.planejamento ?? planDe(raiz);
  const st = statusDoProjeto({ projeto: raiz, exec, agora, usuario, equipe: eq?.sigla ?? null });
  const card = st.quadro.itens.find((c) => mesmoId(c.id, id));
  const linha = card && tabela(lerTexto(path.join(raiz, PLAN, "backlog.md")), "id").find((l) => l.id === card.id);
  if (!card || !linha) return null;
  id = card.id;  // o id como está no backlog
  const hoje = agora.toISOString().slice(0, 10);
  let membros = [];
  try { membros = JSON.parse(lerTexto(path.join(raiz, PLAN, "equipe.json"))).membros.filter((m) => m.ativo !== false && m.usuario).map((m) => ({ usuario: m.usuario, nome: m.nome ?? m.usuario, produto: m.produto === true, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true })); } catch { /* sem equipe */ }
  // no kanban, o kanban.md no lugar das sprints, sem review
  const KB = modoDe(raiz, PLAN) === "kanban", sprints = trabalhoDe(raiz, hoje, PLAN).map((sp) => ({ ...sp, review: KB ? null : reviewDe(lerTexto(path.join(raiz, sp.arquivo))) }));
  const tarefas = st.quadro.sprints.flatMap((sp) => sp.itens.filter((x) => x.id === id).map((x) => ({ ...x, sprint: sp.chave, aberta: sp.aberta })));
  const emCurso = tarefas.find((t) => t.iniciada_em && !t.concluida_em && t.responsavel) ?? null;
  const documentos = documentosDe(raiz, card, PLAN);
  const prd = documentos.find((d) => d.tipo === "prd");
  const mrAberto = card?.mrs?.find((m) => m.estado === "aberto" && m.autor) ?? st.mrs_aguardando.itens.find((m) => branchDoId(m.branch, id));
  // a branch da pasta do projeto: fora da base, o quadro lê o estado dela e deixa de gravar
  const git = (...a) => { try { const r = exec("git", ["-C", raiz, ...a]); return r.status === 0 ? String(r.stdout ?? "").trim() : null; } catch { return null; } };
  let base = null, comElm = false;
  try { const cfg = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); base = eq?.branch_base ?? null; comElm = Boolean(elmDe(cfg)?.requisitos); } catch { /* sem agentes.json */ }
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  const pasta = { branch, base, na_base: !base || !branch || branch === base };
  const term = local ? { disponivel: false, motivo: "nao-verificado", ...terminal } : { disponivel: false, motivo: "rede" };
  const ctx = { local, usuario, membros, tarefas, autor_mr: mrAberto?.autor ?? null, prd_aprovado: Boolean(prd?.aprovado), terminal: term, clis, gravacao };
  const passo = proximoPasso(card, ctx);
  // as ações sem agente que o item aceita agora (as do quadro), com o motivo das que estão desligadas
  const mesclados = Object.fromEntries(st.quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado]));
  const transicoes = local && usuario ? transicoesDe(raiz, card, { usuario, agora, mesclados, equipe: eq?.sigla ?? null, exec }) : [];
  // os comentários do item (os do documento dele) e se quem abriu a página pode comentar agora
  const docCom = documentos.find((x) => x.tipo === DOC_DOS_COMENTARIOS[card.tipo]);
  const comentarios = docCom?.comentarios ?? [];
  let comenta = { ok: false, motivo: local ? FORA_DA_EQUIPE : "pela rede, a página só mostra" };
  if (local && usuario) try { preparar(raiz, { tipo: "comentar", id, sonda: true }, { usuario, agora, equipe: eq?.sigla ?? null }); comenta = { ok: true, motivo: null }; } catch (e) { comenta = { ok: false, motivo: e.message }; }
  // o comando de cada CLI e modo, para a página mostrar antes de abrir e para copiar sem o terminal
  for (const p of [passo, ...passo.alternativas]) {
    p.comandos = {};
    if (p.fluxo) for (const c of clis) if (c.comando && c.agentes.includes(p.agente)) p.comandos[c.id] = Object.fromEntries(MODOS.map((m) => [m, comandoDe({ cli: c.id, modo: m, agente: p.agente, prompt: p.prompt }).mostra]));
  }
  const arqCron = path.join(raiz, PLAN, "cronograma.md"), cronTexto = !TERMINAL.has(card.status) && fs.existsSync(arqCron) ? lerTexto(arqCron) : null;
  const resumoDe = (x) => { const c = st.quadro.itens.find((y) => y.id.toLowerCase() === x.toLowerCase()); return { id: c?.id ?? x, titulo: c?.titulo ?? null, feito: Boolean(c && TERMINAL.has(c.status)) }; };
  return {
    versao: 1, sabia: st.sabia, projeto: st.projeto, equipe: st.equipe, planejamento: PLAN, gerado_em: st.gerado_em, usuario, local,
    item: { ...card, relator: semValor(linha.relator) ? null : linha.relator, obs: semValor(linha.obs) ? null : linha.obs },
    sprint: st.sprint, tarefas, em_curso: emCurso, pasta,
    filhas: st.quadro.itens.filter((c) => c.pai === id).map((c) => ({ id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, coluna: c.coluna, responsavel: c.responsavel })),
    pai: card.pai ? (({ id: i, titulo }) => ({ id: i, titulo }))(st.quadro.itens.find((c) => c.id === card.pai) ?? { id: card.pai, titulo: null }) : null,
    colunas: { ...Object.fromEntries(st.quadro.colunas.map((c) => [c.id, c.nome])), ...SITUACOES }, grupo: st.quadro.grupo,
    documentos, ...especificacaoDe(raiz, card, documentos, { comElm, plan: PLAN }), prototipos: prototiposDe(raiz, card, PLAN), comentarios, comenta, timeline: timelineDe({ linha, card, sprints, documentos }), passo, transicoes,
    epicos: st.quadro.itens.filter((c) => c.tipo === "épico" && !["concluido", "cancelado"].includes(c.status)).map((c) => ({ id: c.id, titulo: c.titulo })),
    trabalho: trabalhoNaSprint({ tipo: card.tipo, status: card.status }),
    clis: clis.map((c) => ({ id: c.id, nome: c.nome, comando: Boolean(c.comando), agentes: c.agentes })),
    modos: { lista: MODOS, padrao: MODO_PADRAO, escolher: ESCOLHER_MODO },
    terminal: { ...term, sessao }, gravacao, pessoas: st.quadro.pessoas, ids: st.quadro.itens.map((c) => c.id), tags: st.quadro.tags ?? [], releases: st.quadro.releases ?? [],
    // as precedências: quem este item espera e quem espera por ele, com o status; e o período do cronograma
    precedencia: { depende: (card.depende ?? []).map((x) => resumoDe(x)), segura: st.quadro.itens.filter((c) => (c.depende ?? []).some((x) => x.toLowerCase() === id.toLowerCase())).map((c) => resumoDe(c.id)), candidatos: st.quadro.itens.filter((c) => c.id !== id && c.id !== card.pai && c.tipo !== "sustentação" && !TERMINAL.has(c.status)).map((c) => ({ id: c.id, titulo: c.titulo })) },
    planejado: lerCronograma(cronTexto)?.onde.get(id.toLowerCase())?.nome ?? null,
  };
}
