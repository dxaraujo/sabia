// As abas da planilha: em cada uma, a coluna fica ao lado do valor dela.
import path from "node:path";
import { MAPA, dosCenarios, lerMapa } from "../../migracao/mapa.mjs";
import { situacaoDaPergunta } from "../../migracao/reversa.mjs";
import { PRONTO_QUANDO } from "../../migracao/fatias.mjs";
import { dataBr } from "../../projeto/datas.mjs";
import { tabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { chave, NOMES } from "./estado.mjs";

/** Uma aba com cabeçalho. Coluna: [nome, largura, (registro) → valor, { volta, data, pct, lista }]. */
const aba = (nome, registros, colunas) => ({ nome, colunas: colunas.map(([n, larg, , mais]) => ({ nome: n, larg, ...mais })), linhas: registros.map((r) => colunas.map(([, , valor]) => valor(r))) });
const celula = (campo) => (l) => valorDaCelula(l[campo]);

/** A primeira aba: o nome e o valor, sem cabeçalho; o que não tem valor não sai. */
function resumo({ raiz, nome, st, doc, backlog }, agora) {
  const { burnup: B, conferencia: C } = doc, conta = backlog.filter((l) => /^(fatia|bug)$/.test(l.tipo) && l.status !== "cancelada");
  const feito = B?.total ? `${B.falta ? Math.min(99, Math.round(100 * B.feitos / B.total)) : 100}%` : "";
  const linhas = [
    ["Projeto", st.projeto ?? path.basename(raiz)],
    ["Equipe", nome ?? ""],
    ["Modo", `${doc.modo === "kanban" ? "Kanban" : "Scrum"}, escopo ${doc.escopo}`],
    ["Meta", doc.meta],
    ["Prazo", dataBr(doc.prazo)],
    ...(B?.unidade_de_conta === "cenário" ? [["Cenários feitos", `${B.feitos} de ${B.total}`]] : [["Itens feitos", `${conta.filter((l) => l.status === "concluida").length} de ${conta.length}`]]),
    ["Feito", feito],
    ["Termina até", B?.previsao ? `${dataBr(B.previsao.p85)} (85% de chance)` : ""],
    ["Ritmo", B?.media != null ? `${String(B.media).replace(".", ",")} ${B.unidade_de_conta === "cenário" ? "cenários" : "itens"} por ${B.unidade}` : ""],
    [C?.conta === "cenário" ? "Conferência com a versão anterior" : "Conferência com o legado", C ? `${C.provadas} de ${C.total} ${C.conta === "cenário" ? "cenários provados" : "regras provadas"} (${Math.floor(C.pct)}%)` : ""],
    ["Gerada em", dataBr(agora.toISOString().slice(0, 10))],
    ["Como responder", "preencha só as colunas amarelas e devolva o arquivo: o resto não volta para o projeto"],
  ].filter(([, v]) => v);
  return { nome: "Resumo", ficha: true, colunas: [{ larg: 28 }, { larg: 80 }], linhas };
}

// na migração, o tipo da fatia, o que a faz pronta e a verificação, da ficha
const daFicha = (fichas) => (fichas.size ? [
  ["Tipo da fatia", 14, (l) => fichas.get(chave(l.id))?.tipo_fatia ?? ""],
  ["Pronto quando", 48, (l) => PRONTO_QUANDO[fichas.get(chave(l.id))?.tipo_fatia] ?? ""],
  ["Verificação", 12, (l) => fichas.get(chave(l.id))?.verificacao ?? ""],
] : []);

const itens = (backlog, releases, volta, fichas) => aba("Itens", backlog, [
  ["Item", 14, (l) => l.id],
  ["Tipo", 12, celula("tipo")],
  ["Título", 48, celula("título")],
  ["Situação", 14, (l) => NOMES[l.status] ?? l.status],
  ["Prioridade", 12, (l) => volta("item", l.id, "Prioridade"), { volta: true, lista: ["crítica"] }],
  ["Tamanho", 10, celula("tamanho")],
  ["Responsável", 18, celula("responsável")],
  ...daFicha(fichas),
  ["Épico", 14, celula("pai")],
  ["Release", 12, (l) => volta("item", l.id, "Release"), { volta: true, lista: releases.filter((r) => !r.subs?.length && !r.concluida_em).map((r) => r.release) }],
  ["Depende de", 24, celula("depende de")],
  ["Entrou em", 12, celula("entrou_em"), { data: true }],
  ["Concluído em", 13, celula("concluida_em"), { data: true }],
]);

/** Os itens com período planejado, na ordem do período. */
function cronograma(backlog, precedencias, volta) {
  const plano = new Map((precedencias?.itens ?? []).map((i) => [chave(i.id), i]));
  const planejados = backlog.map((l) => ({ l, p: plano.get(chave(l.id)) })).filter(({ p }) => p?.periodo).sort((a, b) => a.p.periodo.localeCompare(b.p.periodo, "pt", { numeric: true }));
  return aba("Cronograma", planejados, [
    ["Período", 18, ({ p }) => p.periodo],
    ["Item", 14, ({ l }) => l.id],
    ["Título", 48, ({ l }) => valorDaCelula(l["título"])],
    ["Release", 12, ({ l }) => volta("item", l.id, "Release")],
    ["Depende de", 24, ({ l }) => valorDaCelula(l["depende de"])],
    ["Folga (dias)", 12, ({ p }) => p.folga ?? ""],
    ["Caminho crítico", 15, ({ p }) => (p.critico ? "sim" : "")],
  ]);
}

const abaDasReleases = (releases) => aba("Releases", releases, [
  ["Release", 12, (r) => r.release],
  ["Dentro de", 12, (r) => r.dentro ?? ""],
  ["Objetivos", 60, (r) => (r.objetivos ?? []).join("; ")],
  ["Início", 12, (r) => r.inicio, { data: true }],
  ["Fim", 12, (r) => r.fim, { data: true }],
  // na migração com cenários, as fatias e os cenários de cada release, e as regras do épico dela que ainda não têm fatia
  ...(releases.some((r) => r.cenarios != null) ? [["Fatias", 9, (r) => r.fatias ?? ""], ["Prontas", 9, (r) => r.prontas ?? ""], ["Cenários", 10, (r) => r.cenarios ?? ""],
    ["Concluídos", 11, (r) => r.concluidos ?? ""], ["Regras sem fatia", 16, (r) => r.semFatia?.length ?? 0]] : [["Feitos", 9, (r) => r.feitos], ["Itens", 9, (r) => r.total]]),
  ["Concluída em", 13, (r) => r.concluida_em, { data: true }],
]);

const perguntas = (cobertura, volta, hoje) => aba("Perguntas", tabela(cobertura ?? "", "Pergunta").filter((p) => valorDaCelula(p.Pergunta)), [
  ["Pergunta", 60, celula("Pergunta")],
  ["Segura", 22, celula("Segura")],
  ["Dono", 18, (p) => volta("pergunta", p.Pergunta, "Dono"), { volta: true }],
  ["Até", 12, (p) => volta("pergunta", p.Pergunta, "Até"), { data: true, volta: true }],
  ["Situação", 12, (p) => situacaoDaPergunta({ resposta: valorDaCelula(p.Resposta), ate: valorDaCelula(p["Até"]) }, hoje)],
  ["Resposta", 60, (p) => volta("pergunta", p.Pergunta, "Resposta"), { volta: true }],
]);

const naoVai = (cobertura, volta) => aba("Não vai", tabela(cobertura ?? "", "Não vai").filter((p) => valorDaCelula(p["Não vai"])), [
  ["Não vai", 40, celula("Não vai")],
  ["Motivo", 60, celula("Motivo")],
  ["Em", 12, celula("Em"), { data: true }],
  ["Aprovado por", 20, (p) => volta("nao", p["Não vai"], "Aprovado por"), { volta: true }],
  ["Confirma", 11, () => "", { volta: true, lista: ["sim", "não"] }],
]);

const mapa = (ler) => aba("Mapa de-para", lerMapa(dosCenarios(ler) ?? ler(MAPA)) ?? [], [
  ["Regra", 18, (l) => l.id],
  ["O que diz", 60, (l) => l.texto],
  ["No legado", 28, (l) => l.legado],
  ["Decisão", 24, (l) => l.decisao],
  ["Grupo e categoria", 24, (l) => l.casa],
  ["Item", 16, (l) => l.itens.join(", ")],
  ["No sistema novo", 32, (l) => l.destino],
  ["Prova", 24, (l) => l.prova],
  ["Estado", 16, (l) => l.estado],
]);

const conferencia = (C) => aba("Conferência", C?.pontos ?? [], [
  [C?.unidade === "semana" ? "Semana" : "Sprint", 24, (p) => C.periodos[p.k].longo],
  ["Até", 12, (p) => p.em, { data: true }],
  ["Provadas", 11, (p) => p.provadas],
  [C?.conta === "cenário" ? "Cenários" : "Regras", 11, () => C.total],
  ["Conferido", 11, (p) => p.pct / 100, { pct: true }],
  ["Deixaram de estar provadas", 26, (p) => p.caiu || ""],
]);

// a carga de revisão de cada período contra a capacidade da equipe (a reforçada pesa 2); sem ninguém com revisoes_semana, não sai
const revisao = (R) => aba("Revisão", R?.periodos ?? [], [
  ["Período", 24, (p) => p.periodo],
  ["Carga", 9, (p) => p.carga],
  ["Capacidade", 12, (p) => p.capacidade],
  ["Acima", 9, (p) => (p.acima ? "sim" : "não")],
]);

/** As abas da planilha do projeto; a que não tem dado não sai. A última, oculta, guarda o que foi: na volta, é ela que diz
 *  quem mudou o quê. */
export function abasDoProjeto(estado, { agora }) {
  const { doc, backlog, cobertura, valores, ler } = estado, volta = (tipo, id, campo) => valores.get(`${tipo}|${chave(id)}|${campo}`) ?? "";
  const releases = (doc.roadmap?.releases ?? []).flatMap((r) => [r, ...(r.subs ?? []).map((s) => ({ ...s, dentro: r.release }))]);
  const abas = [
    resumo(estado, agora), itens(backlog, releases, volta, estado.fichas ?? new Map()), cronograma(backlog, doc.precedencias, volta), abaDasReleases(releases),
    perguntas(cobertura, volta, agora.toISOString().slice(0, 10)), naoVai(cobertura, volta), revisao(doc.revisao), mapa(ler), conferencia(doc.conferencia),
  ].filter((a) => a.linhas.length);
  return [...abas, { ...aba("Base", [["equipe", estado.sigla ?? ""], ...valores], [["Chave", 40, ([k]) => k], ["Valor", 40, ([, v]) => v]]), oculta: true }];
}
