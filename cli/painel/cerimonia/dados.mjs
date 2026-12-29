// O que a cerimônia mostra, lido do projeto: a sprint, os itens, os números e as lições; e a sprint passada, só para leitura.
import { randomUUID } from "node:crypto";
import path from "node:path";
import { numerosDaSprint, resumoDaSprint } from "../../calculo/metricas.mjs";
import { licoesDoCiclo } from "../../conferencia/licoes.mjs";
import { sprintsDe } from "../../projeto/ciclo.mjs";
import { ehData } from "../../projeto/datas.mjs";
import { equipeDoCli, planDe } from "../../projeto/equipes.mjs";
import { modoDe } from "../../projeto/modo.mjs";
import { FORA_DA_EQUIPE } from "../../projeto/perfil.mjs";
import { lerSecao, lerTexto } from "../../projeto/texto.mjs";
import { statusDoProjeto } from "../../situacao/status.mjs";
import { ETAPAS_DE, IDEIA, MODOS, RETRO } from "./etapas.mjs";
import { importarSecao } from "./secao.mjs";
import { CANCELADO, CONCLUIDO, TERMINAL } from "../../projeto/backlog.mjs";



const PRINCIPAL = { fatia: "desenvolvimento", bug: "desenvolvimento", "sustentação": "atendimento", "épico": "especificação" };

/** Junta as lições do ciclo aos pontos da cerimônia: a que já está na `## Retro` (marcada Sim) ganha o detalhe; a que
 *  não está entra sem resposta (`manter: null`), para o Sim ou Não do apresentador na página. */
export function juntarLicoes(estado, licoes) {
  for (const l of licoes) {
    const ja = estado.itens.find((i) => i.grupo === "licao" && i.texto === l.texto && (i.origem ?? l.origem) === l.origem);
    if (ja) Object.assign(ja, { origem: l.origem, detalhe: l.detalhe, ja_esta: l.ja_esta, do_ciclo: true });
    else estado.itens.push({ id: randomUUID().slice(0, 8), grupo: "licao", texto: l.texto, autor: null, em: estado.itens.length, votos: [], manter: null, origem: l.origem, detalhe: l.detalhe, ja_esta: l.ja_esta, do_ciclo: true });
  }
  return estado;
}

/** Se a máquina pode publicar (commit e push): quem está nela é da equipe e o projeto está na branch base. */
export function podePublicar(raiz, exec, usuario, equipe = null) {
  if (!usuario) return { ok: false, motivo: FORA_DA_EQUIPE };
  const atual = exec("git", ["-C", raiz, "rev-parse", "--abbrev-ref", "HEAD"]);
  if (atual.status !== 0) return { ok: false, motivo: "a pasta não é um repositório git" };
  const base = equipeDoCli(raiz, { equipe })?.branch_base ?? null;  // sem agentes.json, vale a branch atual
  if (base && atual.stdout.trim() !== base) return { ok: false, motivo: `o projeto está na branch ${atual.stdout.trim()}; a cerimônia publica só na ${base}` };
  return { ok: true, motivo: null };
}

/** O que a página desenha: a sprint da cerimônia (a aberta, a de maior chave), os grupos em que se inclui ponto e,
 *  na retro, os números do ciclo. Na review, um grupo por entrega (a fatia, o bug e o atendimento cujo trabalho principal
 *  foi concluído na sprint, e o épico concluído ou com entrega no ciclo) e o das novas ideias e necessidades. */
export function cerimoniaDoProjeto({ projeto = ".", modo, exec, agora = new Date(), usuario = null, chave = null, equipe = null }) {
  if (!MODOS[modo]) throw new Error(`cerimônia desconhecida: ${modo}`);
  const st = statusDoProjeto({ projeto, exec, agora, usuario, equipe }), plan = st.equipe?.planejamento ?? planDe(projeto);
  if (modoDe(projeto, plan) === "kanban") throw new Error(`a equipe está no modo kanban: sem ${modo === "review" ? "review" : "retrospectiva"}`);
  const sprints = sprintsDe(projeto, agora.toISOString().slice(0, 10), plan), sprint = chave ? sprints.find((s) => s.chave === chave) : sprints[0];
  if (!sprints.length) throw new Error("não há sprint: planeje pela sa-planejamento.sprint");
  if (!sprint) throw new Error(`não há a sprint ${chave}`);
  // a sprint passada (qualquer uma que não a da cerimônia) abre só para leitura: o que a seção dela guarda
  const leitura = sprint !== sprints[0], gravado = leitura ? lerSecao(lerTexto(path.join(projeto, sprint.arquivo)), MODOS[modo].secao) : [];
  const pessoas = st.quadro.pessoas, nome = (u) => pessoas[u] ?? u;
  let reservaPct = null;
  try { reservaPct = JSON.parse(lerTexto(path.join(projeto, plan, "acordos.json"))).reserva_capacidade_pct ?? null; } catch { /* sem acordos, sem a reserva */ }
  let grupos;
  if (modo === "retrospective") grupos = RETRO.map((g) => ({ id: g.id, nome: g.nome, tag: g.tag, cor: g.id, dono: g.id === "acao" }));
  else {
    const itens = st.quadro.itens, vistos = new Set(), dia = (d) => `${d.slice(8)}/${d.slice(5, 7)}`, porId = (a, b) => a.id.localeCompare(b.id, "en", { numeric: true });
    const grupo = (item, sub, mais = {}) => { const mr = item.mesclado ?? item.mr; return { id: item.id, nome: `${item.id} · ${item.titulo ?? ""}`, tag: "Feedback", cor: "feedback", sub, mr: mr?.url ? { iid: mr.iid, url: mr.url } : null, ...mais }; };
    // a fatia, o bug e o atendimento entregues: o trabalho principal concluído na sprint
    const entregas = sprint.itens.flatMap((l) => {
      const item = itens.find((c) => c.id === l.Item);
      if (!item || item.tipo === "épico" || vistos.has(l.Item) || !CONCLUIDO.has(item.status) || l.Trabalho !== PRINCIPAL[item.tipo] || !ehData(l.concluida_em)) return [];
      vistos.add(l.Item);
      return [grupo(item, [item.tipo, item.responsavel && nome(item.responsavel), `concluída em ${dia(l.concluida_em)}`].filter(Boolean).join(" · "), { pai: item.pai })];
    });
    // o épico é entrega quando foi concluído no ciclo, quando a especificação dele fechou na sprint ou quando teve fatia entregue nela
    const epicos = itens.filter((c) => c.tipo === "épico").flatMap((ep) => {
      const filhas = itens.filter((c) => c.pai === ep.id && !CANCELADO.has(c.status)), feitas = filhas.filter((c) => CONCLUIDO.has(c.status)).length;
      const concluido = CONCLUIDO.has(ep.status) && ehData(ep.concluida_em) && ep.concluida_em >= sprint.inicio;
      const especificado = sprint.itens.some((l) => l.Item === ep.id && l.Trabalho === "especificação" && ehData(l.concluida_em));
      if (!concluido && !especificado && !entregas.some((g) => g.pai === ep.id)) return [];
      return [grupo(ep, concluido ? `épico · concluído em ${dia(ep.concluida_em)}` : `épico · em andamento · ${feitas} de ${filhas.length} ${filhas.length === 1 ? "fatia" : "fatias"}`)];
    });
    // o épico vem antes das entregas dele
    const doEpico = (g) => !!g.pai && epicos.some((e) => e.id === g.pai);
    grupos = [...epicos, ...entregas.filter((g) => !doEpico(g))].sort(porId).flatMap((g) => [g, ...entregas.filter((f) => f.pai === g.id).sort(porId).map((f) => ({ ...f, filho: true, sub: `${f.sub} · do ${g.id}` }))]);
    // na sprint passada, a entrega com feedback gravado aparece mesmo que a regra de hoje não a liste
    for (const l of gravado) {
      const id = l.match(/^- (.+?) · /)?.[1], item = id && itens.find((c) => c.id === id);
      if (item && !grupos.some((g) => g.id === id)) grupos.push(grupo(item, item.tipo));
    }
    grupos.push({ id: IDEIA, nome: "Novas ideias e necessidades", tag: "Novo", cor: "ideia", sub: "cada uma entra no backlog como item novo, para a triagem" });
  }
  return { versao: 1, sabia: st.sabia, projeto: st.projeto, gerado_em: st.gerado_em, modo, titulo: MODOS[modo].titulo, secao: MODOS[modo].secao, votos: modo === "retrospective", etapas: ETAPAS_DE[modo],
    sprint: { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim, meta: sprint.meta, arquivo: sprint.arquivo }, pessoas, grupos,
    // as sprints do projeto, da mais nova para a primeira: a página troca entre elas; só a primeira (a da cerimônia) muda
    sprints: sprints.map((s) => ({ chave: s.chave, inicio: s.inicio, fim: s.fim })), atual: sprints[0].chave, leitura, equipe: st.equipe?.sigla ?? null,
    ...(leitura ? { publicada: gravado.length > 0, backlog_gravado: gravado.filter((l) => /^- Backlog:/.test(l)).map((l) => l.replace(/^- Backlog:\s*/, "")) } : {}),
    numeros: modo === "retrospective" ? numerosDaSprint(sprint) : [], sle: st.quadro.sle ?? null,
    // o backlog da repriorização (review): os itens abertos, na ordem do backlog.md; cancela-se aqui só o que ainda não
    // está em andamento (o resto é da sa-status.situacao e, o épico com fatia aberta, da sa-refinar.ajustar)
    backlog: modo !== "review" || leitura ? [] : st.quadro.itens.filter((c) => !TERMINAL.has(c.status) && c.status !== "sem-dados").map((c) => ({ id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, na_sprint: c.na_sprint,
      cancelavel: c.status !== "em-andamento" && c.motivo?.de !== "em-andamento" && !(c.tipo === "épico" && st.quadro.itens.some((f) => f.pai === c.id && !TERMINAL.has(f.status))) })),
    licoes: modo === "retrospective" ? licoesDoCiclo(projeto, sprint, st.quadro.itens, plan) : [],
    resumo: modo === "retrospective" ? resumoDaSprint(sprint, { sle: st.quadro.sle ?? null, reservaPct, todas: sprints }) : null,
    publicar: leitura ? { usuario, ok: false, motivo: "sprint passada: só leitura" } : { usuario, ...podePublicar(projeto, exec, usuario, equipe) } };
}

/** A cerimônia de uma sprint passada, só para leitura: os dados dela e o estado como a seção do `sprint-<nn>.md`
 *  guarda, na última etapa (tudo à vista). Das lições do ciclo, só as gravadas (as marcadas Sim). Nada aqui grava. */
export function cerimoniaPassada({ projeto = ".", modo, chave, ...resto }) {
  const dados = cerimoniaDoProjeto({ projeto, modo, chave, ...resto });
  if (!dados.leitura) throw new Error(`${chave} é a sprint da cerimônia, não uma passada`);
  const estado = juntarLicoes({ versao: 1, modo, sprint: dados.sprint.chave, etapa: ETAPAS_DE[modo].at(-1).id, itens: importarSecao(dados, lerTexto(path.join(projeto, dados.sprint.arquivo))) }, dados.licoes);
  estado.itens = estado.itens.filter((i) => i.grupo !== "licao" || i.manter === true);
  return { dados, estado };
}
