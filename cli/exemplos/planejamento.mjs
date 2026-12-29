// Os arquivos do planejamento de um projeto de exemplo, a partir da simulação: backlog, acordos, equipe, roadmap, fichas, épicos, sprints e atas.
import { baseDe, escreverCronograma, planejar } from "../calculo/cronograma.mjs";
import { somarDias } from "../projeto/datas.mjs";
import { escreverFeature } from "../projeto/cenarios.mjs";
import { serializar } from "../projeto/ficha.mjs";
import { temRequisito } from "./spec.mjs";
import { grade, maiuscula, SCHEMAS, slug, uteis } from "./texto.mjs";

const CATEGORIAS = { AT: "atendimento", IM: "implantação", BD: "banco de dados", IN: "infra", OP: "operação", EX: "apoio a outros times" };

const FEEDBACK = ["aprovou como está", "aprovou e pediu para divulgar aos usuários", "gostou do resultado e vai testar com a equipe", "aprovou; pediu o texto do aviso mais curto", "conferiu com um caso real e aprovou"];

export const CAB_ITENS = ["Item", "Trabalho", "Responsável", "Tarefas", "iniciada_em", "concluida_em"];

export const linhaDeTarefa = (t, fim = t.fim) => [t.id, t.trabalho, t.quem ?? "—", "", t.ini, fim];

export function backlogMd(P) {
  const { po, esp } = P, obs = (...x) => x.filter(Boolean).join(" · ");
  const ideia = (u) => { const s = P.sprints.filter((x) => !x.aberta && x.inicio <= u.entrou).at(-1); return s ? `origem review ${s.chave}` : null; };
  const doItem = (u) => {
    const triado = u.status !== "nova", quem = u.urgente ? "urgente: o erro atinge quem usa hoje" : null;
    return [u.id, u.titulo, u.tipo, u.status, u.urgente ? "crítica" : "", u.tamanho, u.dev, u.ep?.id, u.rel, (u.deps ?? []).map((d) => d.id).join(", "), u.tipo === "bug" ? "externo: suporte" : po.usuario, "", u.ep?.tag ?? (u.tipo === "bug" ? "correcao" : ""), u.motivo,
      obs(quem, P.soltas[0] === u ? `falta: quem aprova o texto · para ${po.usuario}` : null, P.soltas.includes(u) ? ideia(u) : null, `cadastro por ${u.ep ? esp.usuario : po.usuario} em ${u.entrou}`, triado && `triagem por ${esp.usuario} em ${u.entrou}`,
        u.espFim && `refinamento por ${esp.usuario} em ${u.espFim}`, u.liberada), u.entrou, u.fim];
  };
  const doEpico = (e) => [e.id, e.titulo, "épico", e.status, "", "", e.espIni ? esp.usuario : "", "", e.rel, "", po.usuario, "", e.tag, e.motivo, obs(`cadastro por ${po.usuario} em ${e.entrou}`, e.investir && `refinamento por ${esp.usuario} em ${e.investir}`), e.entrou, e.fim];
  const doSust = (s) => [s.id, s.titulo, "sustentação", s.status, "", "", s.dev, "", "", "", "externo: atendimento", "", CATEGORIAS[s.cat].split(" ")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, ""), "", obs(`cadastro por ${po.usuario} em ${s.entrou}`), s.entrou, s.fim];
  // a ordem é a prioridade: o urgente, o que anda, o que vem depois; os terminados ficam no fim, do mais novo ao mais antigo
  const PESO = { "em-andamento": 1, impedida: 2, elegivel: 3, aceita: 4, nova: 6 }, abertas = P.unidades.filter((u) => !u.fim).sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0) || PESO[a.status] - PESO[b.status] || a.id.localeCompare(b.id));
  const cabeca = abertas.filter((u) => PESO[u.status] < 5), cauda = abertas.filter((u) => PESO[u.status] >= 5);
  const fechados = [...P.unidades.filter((u) => u.fim).map((u) => [u.fim, doItem(u)]), ...P.epicos.filter((e) => e.fim).map((e) => [e.fim, doEpico(e)]), ...P.sust.filter((s) => s.fim).map((s) => [s.fim, doSust(s)])].sort((a, b) => b[0].localeCompare(a[0])).map((x) => x[1]);
  return `# Backlog\n\n${grade(["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"], [
    ...cabeca.map(doItem), ...P.epicos.slice(3, 5).map(doEpico), ...P.sust.filter((s) => !s.fim).map(doSust), ...cauda.map(doItem), doEpico(P.epicos[5]), ...fechados, doEpico(P.epicos[6])])}\n`;
}

export const acordosDe = (E, P) => ({
  $schema: `${SCHEMAS}/acordos.schema.json`, modo: E.modo, escopo: E.escopo, ...(E.meta ? { meta: E.meta, prazo: somarDias(P.hoje, E.prazoEm), vazao_inicial: E.vazaoInicial, dias_por_tamanho: { P: 1, M: 3, G: 5 } } : {}), ...(P.KB ? {} : { timebox_semanas: 2 }),
  wip: { aceita: 8, elegivel: 5, "em-andamento": 3, "em-revisao": 2 }, sle: { percentual: 85, dias: 10 },
  ...(E.aPartirDe ? { previsao: { a_partir_de: somarDias(P.inicio, 7 * E.aPartirDe) } } : {}),
  alertas: { mr_parado_dias: 1, impedimento_dias: 7 }, ...(P.KB ? {} : { reserva_capacidade_pct: 20 }),
  tamanhos: { P: 8, M: 3, G: 5 },
  dod: ["CI verde", "aprovação de desenvolvedor ≠ autor (recomendada, não obrigatória)", "Evidência no MR", "Artefatos afetados no MR", "Lições aprendidas no status.json"],
  classes_de_servico: { urgente: "erro que impede o uso ou causa prejuízo a quem usa", urgente_passa_wip: true },
  disjuntor: { tentativas: 3, horas: 4, reprovacoes: 2, paralelo: 1 }, id_no_commit: false, ct_no_teste: true });

/** A linha de base: o plano como a equipe o fez no primeiro dia, com a vazão estimada e nada concluído. */
export function planoInicial(P) {
  const itens = P.doPlano.map((u) => ({ id: u.id, titulo: u.titulo, tipo: "fatia", status: "aceita", tamanho: u.tamanho, pai: null, release: u.rel, depende: (u.deps ?? []).map((d) => d.id) }));
  const plano = planejar({ itens, ciclos: P.KB ? [{ kanban: true, itens: [] }] : [{ ...P.sprints[0], itens: [] }], hoje: P.inicio, releases: P.releases.filter((r) => r.itens).map((r) => r.nome), acordos: { vazao_inicial: P.E.vazaoInicial, dias_por_tamanho: { P: 1, M: 3, G: 5 } } });
  return escreverCronograma(plano.periodos, baseDe(plano, { hoje: P.inicio }));
}

export function equipeDe(P) {
  const m = (p, desenvolvedor, especificador, produto, horas_semana, ausencias = [], ativo = true) => ({ nome: p.nome, usuario: p.usuario, desenvolvedor, especificador, produto, horas_semana, ausencias, ativo });
  const [a, b, c] = P.devs, fora = uteis(P.hoje, 4), antes = somarDias(P.inicio, 7 * 5);
  return { $schema: `${SCHEMAS}/equipe.schema.json`, membros: [m(P.po, false, false, true, 20), m(P.esp, false, true, false, 30, [{ inicio: antes, fim: somarDias(antes, 4) }]), m(a, true, false, false, 40), m(b, true, false, false, 40, [{ inicio: fora, fim: uteis(fora, 4) }]), m(c, true, true, false, 40), m(P.saiu, true, false, false, 40, [], false)] };
}

export const roadmapMd = (P) => `# Roadmap\n\n${P.releases.map((r) => `## ${r.nome}\n\n${grade(["Campo", "Valor"], [...(r.dentro ? [["Dentro de", r.dentro]] : []), ["Objetivos", r.objetivos], ...(r.depende ? [["Depende de", r.depende]] : []), ...(r.inicio ? [["Início", r.inicio], ["Fim", r.fim]] : []), ["Concluída em", r.concluida]])}`).join("\n\n")}\n`;

const refinadaDe = (u) => Boolean(u.espFim) || (u.tipo === "bug" && u.status !== "nova");
/** O `.feature` do item refinado: o cenário do bug é o do erro relatado; o da fatia, o da unidade. null no que não foi refinado. */
export function featureDe(u) {
  if (!refinadaDe(u)) return null;
  const [titulo, dado, quando, entao] = u.tipo === "bug" ? [maiuscula(u.efeito), "o ambiente do erro relatado", `se faz: ${u.passos}`, u.esperado] : [u.titulo, u.dado, u.quando, u.entao];
  return escreverFeature({ id: u.id, titulo: u.titulo, cenarios: [{ numero: 1, titulo, passos: [{ palavra: "Dado", texto: dado }, { palavra: "Quando", texto: quando }, { palavra: "Então", texto: entao }] }] });
}

/** A ficha; `feature`: o nome do `.feature` da pasta, que o item refinado tem. */
export function fichaDe(P, u, feature) {
  const refinada = refinadaDe(u), bug = u.tipo === "bug", comReg = !bug && refinada && u.ep, grande = u.tamanho === "M" || u.tamanho === "G";
  // só os campos do tamanho do item, e nenhum vazio
  return serializar("ficha", { id: u.id, titulo: u.titulo, tipo: u.tipo, pai: u.ep?.id, ...(refinada ? { aprovado_por: P.po.usuario, aprovado_em: u.espFim ?? u.entrou } : {}),
    ...(bug ? { passos: [u.passos], atual: u.atual, esperado: u.esperado, reproduzido: u.status === "nova" ? "não" : "sim" } : { pedido: `${maiuscula(u.efeito)}.${u.ep ? ` Parte do épico ${u.ep.id} · ${u.ep.titulo}.` : ""}` }),
    regras: comReg && grande ? [{ numero: 1, texto: maiuscula(u.efeito), fonte: "D-01" }] : [],
    cenarios: refinada ? feature : "",
    nao_muda: refinada ? "- O que as outras telas já fazem com estes dados." : "",
    artefatos_afetados: comReg || temRequisito(P, u) ? [{ requisito: u.reg, acao: "inclui" }] : [],
    em_aberto: P.soltas[0] === u ? [{ pergunta: "Quem aprova o texto?", para_quem: P.po.usuario, bloqueia: "esta fatia" }] : [],
    decisoes: comReg && grande ? [{ numero: 1, decisao: maiuscula(u.efeito), por_que: "é o que o épico promete", quem: `${P.po.nome} (P.O.)`, quando: u.espFim, fonte: "conversa" }] : [] });
}

/** A ficha do épico: a decisão, a aprovação do PRD, os requisitos, as decisões, o Em aberto e as mudanças. */
export function fichaDoEpicoDe(P, e, ata) {
  const quando = e.investir ?? e.cancelado, temPrd = e.fatiado || e.status === "em-especificacao", comAta = ata.ep === e, po = P.po.usuario, quem = `${P.po.nome} (P.O.)`, risco = `Como tratar o risco: ${e.risco.toLowerCase()}?`;
  return serializar("epico", { id: e.id, titulo: e.titulo, pedido: `${e.titulo}. O que se espera: ${e.metrica}.`, limite_de_investimento: `${e.semanas} semanas`,
    investimento: e.cancelado ? { decisao: "cancelar", por: po, em: quando, motivo: "o custo passa do ganho neste ano" } : e.investir ? { decisao: "investir", por: po, em: quando } : null,
    prd: e.fatiado ? { aprovado_por: po, aprovado_em: e.fatiado } : null,
    requisitos: temPrd ? P.unidades.filter((u) => u.ep === e).map((u) => ({ requisito: u.reg, acao: "inclui", o_que_muda: `${maiuscula(u.efeito)}.`, fonte: comAta ? "D-02" : "D-01" })) : [],
    mudancas: temPrd ? [{ versao: 1, data: e.fatiado ?? e.investir, o_que_mudou: "primeira versão", origem: "pedido" }] : [],
    decisoes: [quando && { numero: 1, decisao: e.cancelado ? "Não investir neste ano" : `Investir até ${e.semanas} semanas`, por_que: e.cancelado ? "o custo passa do ganho" : e.metrica, quem, quando, fonte: "conversa" },
      temPrd && comAta && { numero: 2, decisao: ata.decisao, quem, quando: ata.data, fonte: "ata-01 [18:05]" }].filter(Boolean),
    em_aberto: e.status === "a-moldar" ? [{ pergunta: risco, para_quem: po, bloqueia: "investir" }] : e.status === "em-especificacao" ? [{ pergunta: risco, para_quem: po }] : [] });
}

export const pitchMd = (e) => `# ${e.id} · ${e.titulo}

## Problema
${e.problema}

## Esboço da solução
${(e.fatias ?? []).slice(0, 4).map((f) => `- ${maiuscula(f[1])}.`).join("\n") || `- A detalhar; o que se quer é: ${e.metrica}.`}

## Riscos
- ${e.risco}.

## Fora do escopo
- ${e.fora}.
`;

export const prdMd = (e) => `# ${e.id} · ${e.titulo}

## Problema

${e.problema}

## Objetivos e métricas

- ${e.titulo} em uso · ${e.metrica}

## Atores

${grade(["Ator", "Quem é", "Como interage"], [["Quem usa", "a pessoa atendida pelo sistema", "tela"], ["Equipe interna", "quem trata o que chega", "tela"], ["Rotina diária", "o próprio sistema", "agendamento"]])}

## Fora do escopo

- ${e.fora}.
`;

export function registroDe(P, s) {
  return serializar("registro", { id: s.id, titulo: s.titulo, origem: "pedido", pedido_por: "atendimento", prazo: uteis(s.entrou, 8), responsavel: s.dev, pedido: `${maiuscula(s.pedido)}.`,
    criterio_de_pronto: s.fim || s.ini ? "Quem pediu confirma que recebeu o que precisava." : "", atividade: s.ini ? [{ data: s.ini, feito: s.feito, ...(s.fim ? {} : { proximo: "terminar a conferência" }) }] : [],
    resposta: s.fim ? `${maiuscula(s.feito)}.` : "", horas: s.fim ? [{ data: s.fim, horas: 3 }] : [] });
}

/** Um `sprint-<nn>.md` sem a seção Métricas, que entra depois, calculada. */
export function sprintMd(P, i, tarefas, fechadas) {
  const { E, po, sprints } = P, s = sprints[i], E_ = (id) => P.unidades.find((u) => u.id === id) ?? P.sust.find((x) => x.id === id) ?? P.epicos.find((e) => e.id === id);
  // a linha está em toda sprint por onde a tarefa passou; a conclusão só na última
  const nela = tarefas.filter((t) => (t.ini ? t.ini <= s.fim && (t.fim ?? P.hoje) >= s.inicio : s.aberta)), fim = (t) => (t.fim && t.fim <= s.fim ? t.fim : null);
  const plan = (t) => t.trabalho !== "atendimento", vazao = (k) => fechadas[k] ?? 0, ult = [i - 1, i - 2, i - 3].filter((k) => k >= 0);
  const prevista = ult.length ? Math.round(ult.reduce((q, k) => q + vazao(k), 0) / ult.length) : 8, veio = nela.filter((t) => t.ini && t.ini < s.inicio), migrados = veio.filter(plan).length, reserva = Math.max(1, Math.round(prevista * 20 / 80));
  fechadas[i] = nela.filter((t) => plan(t) && fim(t)).length;
  const epico = P.epicos.filter((e) => e.fatias).findLast((e) => P.unidades.some((u) => u.ep === e && u.ini && u.ini <= somarDias(s.inicio, 7))) ?? P.epicos[0];
  s.meta = `${epico.titulo.toLowerCase()}: ${epico.metrica}`; s.atingida = fechadas[i] >= prevista * 0.75;
  const topo = `# ${s.chave} · ${s.inicio} → ${s.fim}\n\n**Meta:** ${s.meta}.\n\n**Reserva de capacidade:** ${reserva} ${reserva === 1 ? "item" : "itens"} (20%)${veio.some((t) => !plan(t)) ? ` · migrados ${veio.filter((t) => !plan(t)).length}` : ""}\n\n**Capacidade:** vazão prevista ${prevista} · migrados ${migrados} · sobra ${Math.max(0, prevista - migrados)}\n\n## Itens\n\n${grade(CAB_ITENS, nela.map((t) => linhaDeTarefa(t, fim(t))))}\n`;
  const entregues = [...new Set(nela.filter((t) => fim(t) && (t.trabalho !== "especificação")).map((t) => t.id))].map(E_), epicosFeitos = P.epicos.filter((e) => e.fim && e.fim >= s.inicio && e.fim <= s.fim);
  Object.assign(s, { entregues, epicosFeitos });
  if (s.aberta) return `${topo}\n## Review\n\n## Retro\n\n## Métricas\n`;
  const ideias = P.soltas.filter((u) => u.entrou >= s.inicio && u.entrou <= s.fim), corte = P.epicos[6], cancelou = corte.cancelado >= s.inicio && corte.cancelado <= s.fim;
  const review = [...entregues, ...epicosFeitos].map((x, k) => `- ${x.id} · ${x.tipo === "sustentação" || k % 4 === 3 ? "sem feedback" : `${FEEDBACK[(k + i) % FEEDBACK.length]} — por ${E.cliente}`}`);
  review.push(...ideias.map((u) => `- ideia ou necessidade · ${u.titulo.toLowerCase()} — por ${E.cliente} (${u.id})`));
  if (cancelou) review.push(`- Backlog: ordem ${P.epicos[2].id}, ${P.epicos[3].id} · cancelada ${corte.id} (o custo passa do ganho neste ano) — por ${po.usuario}`);
  const [bom, ruim, melhoria, acao] = E.retro[i], [d1, d2, d3] = P.devs, votos = (...q) => `${q.length} ${q.length === 1 ? "voto" : "votos"} (${q.map((p) => p.nome).join(", ")})`;
  s.licoes = entregues.filter((u) => u.licao);
  const retro = [`- Positivo: ${bom} · por ${d1.nome} · ${votos(P.esp, d2)}`, `- Negativo: ${ruim} · por ${d2.nome} · ${votos(d1, P.esp, d3)}`, `- Melhoria: ${melhoria} · por ${P.esp.nome} · ${votos(d1)}`,
    ...s.licoes.map((u) => `- Lição: ${u.licao} · origem ${u.id}`), `- Ação: ${acao} · sobre Negativo: ${ruim} · por ${d3.nome} · dono ${[d1, P.esp, d2][i % 3].usuario}`];
  return `${topo}\n## Review\n\n${review.join("\n")}\n\n## Retro\n\n${retro.join("\n")}\n\n## Métricas\n`;
}

export function historicoMd(P) {
  const secao = (s) => {
    const nov = (tipo) => s.entregues.filter((u) => u.tipo === tipo).map((u) => `- **${u.titulo}** — ${u.efeito} · ${u.id}${u.ep ? ` · ${u.ep.id}` : ""} · MR !${u.mr}`);
    const grupos = [["Novidades", nov("fatia")], ["Correções", nov("bug")], ["Atendimentos", s.entregues.filter((u) => u.tipo === "sustentação").map((u) => `- ${u.id} · ${u.titulo}`)],
      ["Épicos concluídos", s.epicosFeitos.map((e) => `- ${e.id} · ${e.titulo} (${P.unidades.filter((u) => u.ep === e).map((u) => u.id).join(", ")})`)]];
    return `## ${s.chave} · ${s.inicio} → ${s.fim}\n\n**Meta:** ${s.meta} — ${s.atingida ? "atingida" : "não atingida"}\n\n${grupos.filter(([, l]) => l.length).map(([t, l]) => `### ${t}\n\n${l.join("\n")}`).join("\n\n")}`;
  };
  return `# Histórico de entregas\n\n${P.sprints.filter((s) => !s.aberta).reverse().map(secao).join("\n\n")}\n`;
}

export function ataMd(P, ata) {
  const { po, esp, E } = P;
  return `---
type: Ata de Reunião
title: ATA - ${ata.data} ${ata.assunto}
status: stable
verified: {by: human:${esp.usuario}, at: ${uteis(ata.data, 1)}}
sources: [{id: reunioes/${ata.data}-${slug(ata.assunto)}.txt, local: sim}]
---
**Reunião:** ${ata.data} · duração 0h48 · ${ata.assunto} · **Item:** ${ata.ep.id}
**Tipo:** Refinamento · **Funcionalidades:** ${ata.ep.titulo}

## Participantes

${grade(["Nome", "Papel"], [[po.nome, "P.O."], [esp.nome, "especificador"], [E.cliente, "representante do cliente"]])}

## Pauta

1. ${ata.assunto}

## Discussão

### Regras

${grade(["R-nn", "Regra", "Confiança", "Funcionalidade", "Responsável", "Fala"], [["R-01", `**${ata.assunto}:** ${ata.regra}`, "Alta", ata.ep.titulo, esp.usuario, "[14:20]"]])}

### Requisitos novos

### Complementos

### Contexto

- **Situação de hoje** — ${ata.ep.problema} ([04:10])

## Decisões

${grade(["D-nn", "Item", "Decisão", "Por quê", "Quem", "Quando", "Fonte"], [["D-02", ata.ep.id, ata.decisao, "—", `${po.nome} (P.O.)`, ata.data, "ata-01 [18:05]"]])}

## Em aberto

## Encaminhamentos

${grade(["O quê", "Quem", "Até"], [[`Levar a decisão ao PRD do ${ata.ep.id}`, `${esp.nome} (especificador)`, uteis(ata.data, 3)]])}
`;
}
