// As telas de documentação do `sabia painel`: o que o projeto guarda em arquivo (equipe, acordos, histórico de entregas,
// roadmap, regras aprendidas, o índice dos documentos com as atas e o glossário, e a configuração) e o que se calcula
// dele (a capacidade da sprint atual e as métricas), lido e arrumado para a página desenhar ao lado do quadro. Só lê: quem muda cada arquivo é o fluxo dele. O arquivo que falta
// deixa a tela de fora (`null`).
import fs from "node:fs";
import { arquivoDoStatus, fichaDaPasta, lerDoc, pastaComFicha } from "../projeto/ficha.mjs";
import { ATA_NO_NOME, elmDe, equipeDoCli, nomeDoId, planDe, equipesDe } from "../projeto/equipes.mjs";
import { ID_ITEM, ID_NO_TEXTO } from "../projeto/ids.mjs";
import path from "node:path";
import { resumoDaSprint, historicoDe, entregasDaSprint, fluxoDe, semanaDe, previsaoDe, execucoesDe } from "../calculo/metricas.mjs";
import { burnupDoProjeto, crescimentoDe, releasesComPrazo } from "../calculo/burnup.mjs";
import { cfdDe } from "../calculo/cfd.mjs";
import { cenariosDoBurnup, conferenciaDe, semFatiaDosEpicos } from "../migracao/mapa.mjs";
import { fichasDaMigracao } from "../migracao/reversa.mjs";
import { situacao as situacaoDosRequisitos } from "../requisitos/requisitos.mjs";
import { migracaoDoProjeto } from "../migracao/sincronia.mjs";
import { cargaDeRevisao, conferirCronograma, duracoesDe, fimDoCritico, fimEmDias, lerCronograma, ultimoUtil } from "../calculo/cronograma.mjs";
import { tipoDe } from "../projeto/modo.mjs";
import { roadmapDaEquipe } from "../calculo/roadmap.mjs";
import { lerSecao, lerTexto } from "../projeto/texto.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { pastasDaFatia, pastasDaSpec } from "../projeto/spec.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { licoesDoCiclo } from "./licoes.mjs";
import { caminhoCritico, itensDaRede, redeDe } from "../calculo/rede.mjs";
import { periodosDoProjeto } from "../calculo/periodos.mjs";
import { lerRoadmap, releasesDosItens } from "../projeto/releases.mjs";
import { dataBr, ehData, somarDias } from "../projeto/datas.mjs";

/** Os arquivos que as telas leem, com a pasta de planejamento da equipe (`PLAN`). */
const arquivosDe = (PLAN) => ({ equipe: `${PLAN}/equipe.json`, acordos: `${PLAN}/acordos.json`, entregas: `${PLAN}/historico-de-entregas.md`, regras: `${PLAN}/regras-aprendidas.md`, sabia: ".sabia/sabia.md", roadmap: `${PLAN}/roadmap.md`,
  backlog: `${PLAN}/backlog.md`, atas: `${PLAN}/atas`, agentes: ".sabia/config/agentes.json", glossario: ".sabia/glossario.md" });
const ehId = (x) => ID_ITEM.test(x ?? "");
const TERMINAIS = ["concluida", "cancelada"];

/** Uma linha do histórico. Novidade e correção: `**<título>** — <frase> · <id> · <épico pai> · MR !<n>` (a frase e as
 *  referências podem faltar); atendimento e épico: `<id> · <título> (<fatias>)`. → { id, titulo, frase, refs, nota }. */
export function linhaDeEntrega(l) {
  const forte = l.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (forte) {
    const partes = forte[2].replace(/^·\s*/, "").split(" · ").map((x) => x.trim()).filter(Boolean), refs = [];
    while (partes.length && (ehId(partes.at(-1)) || /^MR !\d+$/.test(partes.at(-1)))) refs.unshift(partes.pop());
    return { id: refs.find(ehId) ?? null, titulo: forte[1].trim(), frase: partes.join(" · ").replace(/^—\s*/, "") || null, refs, nota: null };
  }
  const [id, ...resto] = l.split(" · ");
  if (!ehId(id) || !resto.length) return { id: null, titulo: l, frase: null, refs: [], nota: null };
  const t = resto.join(" · "), n = t.match(/^(.*?)\s*\(([^()]*)\)$/);
  return { id, titulo: n ? n[1] : t, frase: null, refs: [], nota: n ? n[2] : null };
}

/** O `historico-de-entregas.md` em seções: uma por sprint (`## <chave> · <início> → <fim>`), com a meta, o resultado
 *  dela (`— atingida` ou `— não atingida`, quando há) e os grupos (`### Novidades`…) com as linhas de cada um (`linhaDeEntrega`). */
export function entregasDoHistorico(texto) {
  const sprints = [];
  let sp = null, grupo = null;
  for (const l of String(texto ?? "").split("\n")) {
    const s = l.match(/^## (.+?)(?: · (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2}))?\s*$/), g = l.match(/^### (.+?)\s*$/), meta = l.match(/^\*\*Meta:\*\* (.*?)(?: — (atingida|não atingida))?\s*$/), item = l.match(/^- (.+?)\s*$/);
    if (s) { sp = { chave: s[1], inicio: s[2] ?? null, fim: s[3] ?? null, meta: null, resultado: null, grupos: [] }; sprints.push(sp); grupo = null; }
    else if (!sp) continue;
    else if (g) { grupo = { titulo: g[1], itens: [] }; sp.grupos.push(grupo); }
    else if (meta && !grupo) { sp.meta = meta[1]; sp.resultado = meta[2] ?? null; }
    else if (item && grupo) grupo.itens.push(linhaDeEntrega(item[1]));
  }
  return sprints;
}

/** As Regras aprendidas, `- <regra> · origem <id> · AAAA-MM-DD` (a origem e a data podem faltar): as da equipe são o
 *  `regras-aprendidas.md` inteiro; as do `repositorio`, a seção do `.sabia/sabia.md`. */
export function regrasAprendidas(texto, { repositorio = false } = {}) {
  return (repositorio ? lerSecao(String(texto ?? ""), "Regras aprendidas") : String(texto ?? "").split("\n")).filter((l) => /^- /.test(l)).map((l) => {
    const [regra, ...partes] = l.slice(2).split(" · ");
    return { regra: regra.trim(), origem: partes.map((p) => p.match(/^origem (\S+)$/)?.[1]).find(Boolean) ?? null, desde: partes.map((p) => p.trim()).find(ehData) ?? null, repositorio };
  });
}

/** A seção `## Retro` de um `sprint-<nn>.md`: as lições do ciclo (com a origem), as melhorias (as mais votadas
 *  primeiro) e as ações (com o dono). Cada linha: `- <Tipo>: <texto> · origem <id> · sobre … · por <quem> · dono
 *  <usuario> · <n> votos (…)`; os pontos recuados de um grupo não contam. */
export function retroDaSprint(texto) {
  const ls = lerSecao(String(texto ?? ""), "Retro").filter((l) => /^- /.test(l));
  const linha = (l) => {
    const [t, ...partes] = l.replace(/^- [^:]+:\s*/, "").split(" · ").map((x) => x.trim()), pega = (re) => partes.map((x) => x.match(re)?.[1]).find(Boolean) ?? null;
    return { texto: t, origem: pega(/^origem (\S+)$/), dono: pega(/^dono (\S+)$/), votos: Number(pega(/^(\d+) votos?\b/) ?? 0) };
  };
  const de = (tipo) => ls.filter((l) => l.startsWith(`- ${tipo}:`)).map(linha).filter((x) => x.texto && x.texto !== "…");
  return { licoes: de("Lição").map(({ texto, origem }) => ({ texto, origem })), melhorias: de("Melhoria").sort((a, b) => b.votos - a.votos).map(({ texto, votos }) => ({ texto, votos })),
    acoes: de("Ação").map(({ texto, dono }) => ({ texto, dono })) };
}

/** O resultado da meta como a review o mede, na primeira linha da `## Métricas` do `sprint-<nn>.md`:
 *  `- Medida em: AAAA-MM-DD · meta atingida` ou `· meta não atingida — <por quê>`. Sem a linha, `null`. */
export function metaMedida(texto) {
  const l = lerSecao(String(texto ?? ""), "Métricas").map((x) => x.match(/^- Medida em: \S+ · meta (atingida|não atingida)(?: — (.+?))?\s*$/)).find(Boolean);
  return l ? { resultado: l[1], porque: l[2] ?? null } : null;
}

/** O valor de uma célula das tabelas do `.sabia/sabia.md`: os trechos entre crases, juntos por ` · ` (o que vem fora
 *  deles é a explicação da opção); sem crase, o texto como está. */
const celula = (x) => { const v = String(x ?? "").trim(), cod = [...v.matchAll(/`([^`]+)`/g)].map((m) => m[1]); return cod.length ? cod.join(" · ") : semValor(v) ? null : v; };

/** O que o `.sabia/sabia.md` diz do projeto além dos comandos: as Regras críticas (linhas `Regras críticas` da tabela
 *  `## Projeto`), a tabela `## Especificação` (item e valor) e as categorias da `## Sustentação` (código e o nome,
 *  antes dos dois-pontos da descrição). */
export function projetoDoSabia(texto) {
  const sec = (t) => lerSecao(String(texto ?? ""), t).join("\n");
  return { regras_criticas: tabela(sec("Projeto"), "Item").filter((l) => l.Item === "Regras críticas").map((l) => celula(l.Valor)).filter(Boolean),
    especificacao: tabela(sec("Especificação"), "Item").map((l) => ({ item: l.Item, valor: celula(l.Valor) })).filter((l) => l.item && l.valor),
    categorias: tabela(sec("Sustentação"), "Categoria").map((l) => ({ codigo: celula(l.Categoria), nome: String(l["Descrição"] ?? "").split(":")[0].trim() || null })).filter((l) => l.codigo) };
}

/** As métricas da tela, pelo mesmo cálculo da `sabia metricas`: o histórico (a vazão de cada sprint, a média e a
 *  duração por tamanho) e, de cada sprint, o resumo (com o SLE e o lead time dela) e as entregas. O previsto contra o
 *  feito soma a vazão prevista e a feita do desenvolvimento nas mesmas sprints da vazão média (as três últimas
 *  fechadas), só as que têm a prevista no cabeçalho. */
function metricasDe(sprints, backlog, { sle, reservaPct, ler = () => null }) {
  if (!sprints.length) return null;
  const h = historicoDe(sprints, backlog), base = h.sprints.filter((s) => h.vazao_media.sprints.includes(s.chave) && s.prevista != null);
  const prevista = base.reduce((q, s) => q + s.prevista, 0), feita = base.reduce((q, s) => q + s.vazao.planejavel, 0);
  return { vazao_media: h.vazao_media, capacidade_85: h.capacidade_85, duracao_por_tamanho: h.duracao_por_tamanho,
    previsto_feito: { sprints: base.map((s) => s.chave), prevista, feita, pct: prevista ? Math.round(100 * feita / prevista) : null },
    sprints: sprints.map((s, k) => ({ ...h.sprints[k], arquivo: s.arquivo.split(path.sep).join("/"), reserva: s.reserva, meta: s.meta, meta_medida: metaMedida(ler(s.arquivo)),
      resumo: resumoDaSprint(s, { sle, reservaPct, todas: sprints }), entregas: entregasDaSprint(s, backlog) })) };
}

/** As semanas do modo kanban (de segunda a domingo), no formato das sprints, da mais nova à primeira conclusão: as linhas
 *  do `kanban.md` pela semana da `concluida_em`; as abertas ficam na semana atual. Sem nada concluído até hoje, só a atual:
 *  a conclusão com data no futuro é engano de digitação ou relógio atrasado, e a semana atual existe mesmo assim. */
function semanasDoKanban(ciclo, hoje) {
  const atual = semanaDe(hoje), out = [];
  const primeira = ciclo.itens.map((x) => x.concluida_em).filter((d) => ehData(d) && d < atual).sort()[0];
  for (let w = primeira ? semanaDe(primeira) : atual; w <= atual; w = somarDias(w, 7)) {
    const fim = somarDias(w, 6), aberta = w === atual;
    out.unshift({ chave: w, inicio: w, fim, aberta, meta: null, reserva: null, capacidade: null, arquivo: ciclo.arquivo,
      itens: ciclo.itens.filter((x) => (ehData(x.concluida_em) ? x.concluida_em >= w && x.concluida_em <= fim : aberta)) });
  }
  return out;
}

/** As entregas do modo kanban, sem a review: derivadas do backlog, uma seção por semana (a mais nova primeiro) com os
 *  itens concluídos nela pela `concluida_em`, nos grupos da review (Novidades, Correções, Atendimentos, Épicos). No
 *  formato do `entregasDoHistorico`. */
function entregasDoBacklog(backlog) {
  const GRUPO = { fatia: "Novidades", bug: "Correções", "sustentação": "Atendimentos", "épico": "Épicos" }, ORDEM = Object.values(GRUPO), semanas = new Map();
  for (const l of backlog) {
    if (!ehId(l.id) || !ehData(l.concluida_em) || !GRUPO[l.tipo]) continue;
    const w = semanaDe(l.concluida_em);
    if (!semanas.has(w)) semanas.set(w, new Map());
    const g = semanas.get(w), titulo = GRUPO[l.tipo];
    if (!g.has(titulo)) g.set(titulo, []);
    g.get(titulo).push({ id: l.id, titulo: semValor(l["título"]) ? l.id : l["título"], frase: null, refs: [], nota: null, concluida_em: l.concluida_em });
  }
  const fim = (w) => somarDias(w, 6);
  return [...semanas.keys()].sort().reverse().map((w) => ({ chave: `Semana de ${dataBr(w)}`, inicio: w, fim: fim(w), meta: null, resultado: null, semana: true,
    grupos: [...semanas.get(w)].sort((a, b) => ORDEM.indexOf(a[0]) - ORDEM.indexOf(b[0])).map(([titulo, itens]) => ({ titulo, itens: itens.sort((a, b) => a.concluida_em.localeCompare(b.concluida_em)).map(({ concluida_em, ...i }) => i) })) }));
}

/** A capacidade da sprint atual pela equipe: quantos ativos e inativos, as horas por semana (o total e por papel), as
 *  ausências dos ativos que caem na sprint (recortadas ao período dela, em dias corridos) e quem tem `produto`. Sem
 *  sprint, só as pessoas e as horas. */
export function capacidadeDe(membros, sprint) {
  const ativos = membros.filter((m) => m.ativo), horas = (f) => ativos.filter(f).reduce((s, m) => s + (m.horas_semana ?? 0), 0), dia = 86400000;
  const ausencias = !sprint ? [] : ativos.flatMap((m) => m.ausencias.filter((a) => a.inicio <= sprint.fim && a.fim >= sprint.inicio).map((a) => {
    const inicio = a.inicio > sprint.inicio ? a.inicio : sprint.inicio, fim = a.fim < sprint.fim ? a.fim : sprint.fim;
    return { nome: m.nome, usuario: m.usuario, inicio, fim, dias: Math.round((Date.parse(fim) - Date.parse(inicio)) / dia) + 1 };
  })).sort((a, b) => a.inicio.localeCompare(b.inicio));
  return { ativos: ativos.length, inativos: membros.length - ativos.length,
    horas: { total: horas(() => true), desenvolvimento: horas((m) => m.desenvolvedor), "especificação": horas((m) => m.especificador), produto: horas((m) => m.produto) },
    ausencias, dias_ausentes: ausencias.reduce((s, a) => s + a.dias, 0), decide: ativos.filter((m) => m.produto).map((m) => m.nome) };
}

/** O índice dos documentos: de cada item, quais existem na pasta do projeto (o conteúdo é da página do item) e qual
 *  falta para a etapa dele; as atas e o glossário. O plano e o `status.json` vivem na branch do item até o merge: aqui
 *  só aparecem quando estão na pasta (ou na worktree do item), e a falta deles não é apontada. */
function indiceDe(raiz, itens, cfg, ler, PLAN) {
  const ARQUIVOS = arquivosDe(PLAN);
  const dirs = (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } }, tem = (...p) => fs.existsSync(path.join(raiz, ...p));
  const epicos = dirs(`${PLAN}/epicos`), fatias = dirs(`${PLAN}/fatias`), sust = dirs(`${PLAN}/sustentacao`);
  // as pastas da spec de cada item saem do `pastasDaSpec`; cada pasta é listada uma vez só
  const listadas = new Map(), dirsUmaVez = (d) => { if (!listadas.has(d)) listadas.set(d, dirs(d)); return listadas.get(d); };
  const PLANO = ["tasks.md", "design.md", "proposal.md", "requirements.md", "bugfix.md"];
  const doItem = (c) => {
    const acha = (l) => l.find((f) => nomeDoId(f, c.id)), docs = [], falta = [], aberto = !TERMINAIS.includes(c.status);
    const doc = (nome, existe, cobra = aberto) => { if (existe) docs.push(nome); else if (cobra) falta.push(nome); };
    if (c.tipo === "épico") {
      const d = acha(epicos), prd = Boolean(d && tem(PLAN, "epicos", d, "prd.md"));
      let ficha = {}; try { if (d) ficha = lerDoc(path.join(raiz, fichaDaPasta(`${PLAN}/epicos/${d}`))); } catch { /* sem a ficha */ }
      // o épico a moldar ainda não deve o PRD (impedido, vale a etapa de onde veio)
      doc("Pitch", Boolean(d && tem(PLAN, "epicos", d, "pitch.md")));
      doc("PRD", prd, aberto && (c.status === "impedida" ? c.motivo?.de ?? null : c.status) !== "a-moldar");
      return { id: c.id, docs, falta, fatias: itens.filter((x) => x.pai === c.id && x.status !== "cancelada").length, prd_aprovado: prd ? Boolean(ficha.prd) : null, decisao: ficha.investimento?.decisao ?? null };
    }
    if (c.tipo === "sustentação") doc("Registro", Boolean(acha(sust)));
    else if (c.tipo === "fatia" || c.tipo === "bug") {
      doc("Ficha", Boolean(pastaComFicha(fatias, c.id, (f) => tem(PLAN, "fatias", f))));
      const pastas = pastasDaSpec(raiz, c.id, dirsUmaVez).map((p) => p.pasta);
      doc("Plano", pastas.some((p) => PLANO.some((f) => tem(p, f))), false);
      doc("Status", pastasDaFatia(raiz, c.id, PLAN, dirsUmaVez).some((p) => arquivoDoStatus(path.join(raiz, p.pasta))), false);
    }
    return { id: c.id, docs, falta, fatias: null, prd_aprovado: null, decisao: null };
  };
  // a ata aprovada: `<sigla>-ata-<nn>-<AAAA-MM-DD>-<assunto>.md`, com o título e a aprovação de quem conduziu no frontmatter
  // (`status: stable` e `verified`), o item, os participantes (só o nome), as Decisões (a decisão é copiada, com o
  // mesmo D-nn, para o documento do item) e os Encaminhamentos
  const texto1 = (x) => (semValor(x) ? null : x);
  const atas = dirs(ARQUIVOS.atas).map((f) => [f, f.match(ATA_NO_NOME)]).filter(([, m]) => m).map(([f, m]) => {
    const t = ler(`${ARQUIVOS.atas}/${f}`) ?? "", fm = t.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "", v = fm.match(/^verified:\s*\{\s*by:\s*(?:human:)?([^,}\s]+)\s*,\s*at:\s*(\d{4}-\d{2}-\d{2})\s*\}/m);
    return { id: m[1].toLowerCase(), data: m[2], titulo: t.match(/^title:\s*(?:ata\s*-\s*)?(?:\d{4}-\d{2}-\d{2}\s+)?(.+?)\s*$/im)?.[1] ?? m[3].replace(/-/g, " "), ...(() => { const its = [...(t.match(/\*\*Item:\*\*([^*\n]*)/)?.[1] ?? "").matchAll(new RegExp(ID_NO_TEXTO.source, "g"))].map((x) => x[0]); return { item: its[0] ?? null, itens: its }; })(),
      aprovada: v && /^status:\s*stable\s*$/m.test(fm) ? { por: v[1], em: v[2] } : null,
      participantes: tabela(lerSecao(t, "Participantes").join("\n"), "Nome").map((l) => texto1(l.Nome)).filter(Boolean),
      decisoes: tabela(lerSecao(t, "Decisões").join("\n"), "D-nn").filter((l) => /^D-\d+$/.test(l["D-nn"] ?? "")).map((l) => ({ id: l["D-nn"], item: texto1(l.Item), decisao: l["Decisão"] ?? "", quem: texto1(l.Quem) })),
      encaminhamentos: tabela(lerSecao(t, "Encaminhamentos").join("\n"), "O quê").filter((l) => !semValor(l["O quê"])).map((l) => ({ oque: l["O quê"], quem: texto1(l.Quem), ate: ehData(l["Até"]) ? l["Até"] : null })),
      arquivo: `${ARQUIVOS.atas}/${f}` };
  }).sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id, "en", { numeric: true }));
  // o glossário é opcional: a chave `glossario` do agentes.json (null = o projeto não usa; "doors" = o GL do DOORS, sem
  // arquivo aqui); só vale dentro do projeto
  const arq = cfg && "glossario" in cfg ? cfg.glossario : ARQUIVOS.glossario, dentro = typeof arq === "string" && arq !== "doors" && !path.isAbsolute(arq) && !path.normalize(arq).startsWith(".."), texto = dentro ? ler(arq) : null;
  const glossario = texto == null ? null : { arquivo: arq, termos: tabela(texto, "Termo").filter((l) => !semValor(l.Termo)).map((l) => ({ termo: l.Termo, definicao: l["Definição"] ?? "", evitar: semValor(l.Evitar) ? null : l.Evitar, fonte: semValor(l.Fonte) ? null : l.Fonte })) };
  return itens.length || atas.length || glossario ? { itens: itens.map(doItem), atas, glossario } : null;
}

/** Uma tabela `Ação | <módulo>…` do `.sabia/sabia.md` (Comandos, Verificação de aceite) em linhas; o valor que é só
 *  o modelo (`<…>`) ou `—` conta como vazio, e a linha sem valor nenhum sai. */
function linhasDeComando(texto, coluna) {
  const limpo = (x) => { const v = String(x ?? "").replace(/^`(.*)`$/, "$1").trim(); return semValor(v) || /^<.*>$/.test(v) ? null : v; };
  return tabela(texto, coluna).map((l) => { const [acao, ...valores] = Object.values(l); return { acao: limpo(acao), valores: valores.map(limpo) }; }).filter((l) => l.acao && l.valores.some(Boolean));
}

/** A tela Projeto: os comandos (`## Comandos` e `## Verificação de aceite` do `.sabia/sabia.md`, os de teste e de
 *  execução primeiro), a configuração (`agentes.json`: o formato de spec e a pasta dele, a branch base, os alvos, o
 *  ELM e as tools de MCP que os agentes têm — a de banco, só de consulta, é a que a `sa-setup` põe ali) e o que o
 *  projeto mudou no fluxo (as cópias em `.sabia/fluxo/` e `.sabia/template/`: a cópia com `base` troca o original, a
 *  sem ela é passo novo, e o `<fluxo>.md` do projeto diz o que insere e o que remove). Nenhum segredo sai daqui. */
function projetoDe(raiz, sabia, cfg, ler, base = null) {
  if (sabia == null && !cfg) return null;
  const sec = (t) => lerSecao(sabia ?? "", t).join("\n"), cabecalho = (t, coluna) => tabela(t, coluna).length ? Object.keys(tabela(t, coluna)[0]).slice(1).map((x) => x.replace(/^`(.*)`$/, "$1")) : [];
  const PRIMEIRO = [/^testes?$/i, /^teste do trecho/i, /^executar$/i, /^url de teste$/i], ordem = (l) => { const k = PRIMEIRO.findIndex((r) => r.test(l.acao)); return k < 0 ? PRIMEIRO.length : k; };
  const com = sec("Comandos"), ver = sec("Verificação de aceite"), modulos = cabecalho(com, "Ação").length ? cabecalho(com, "Ação") : cabecalho(ver, "Item");
  const linhas = [...linhasDeComando(com, "Ação"), ...linhasDeComando(ver, "Item")].map((l, k) => ({ ...l, k })).sort((a, b) => ordem(a) - ordem(b) || a.k - b.k).map(({ k, ...l }) => l);
  const ci = com.match(/^\*\*CI:\*\*\s*(.+?)\s*$/m)?.[1]?.replace(/^`(.*)`$/, "$1") ?? null;
  const texto = (x) => (typeof x === "string" && x.trim() ? x.trim() : null), openspec = cfg?.formato_spec === "openspec";
  const config = !cfg ? null : { formato_spec: openspec ? "OpenSpec" : "Kiro", pasta_spec: openspec ? "openspec/changes" : ".kiro/specs", validar_spec: cfg.validar_spec === true, branch_base: base, prefixo_branch: cfg.prefixo_branch && typeof cfg.prefixo_branch === "object" ? { fatia: texto(cfg.prefixo_branch.fatia), bug: texto(cfg.prefixo_branch.bug), urgente: texto(cfg.prefixo_branch.urgente) } : null,
    alvos: Array.isArray(cfg.alvos) ? cfg.alvos.map(String) : [], sabia: texto(cfg.sabia), elm: elmDe(cfg) };
  const arquivos = (d) => { try { return fs.readdirSync(path.join(raiz, d), { recursive: true }).map(String).filter((f) => f.endsWith(".md")).sort().map((f) => f.split(path.sep)); } catch { return []; } };
  const frente = (f) => { try { const o = JSON.parse((ler(f) ?? "").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } };
  const ids = (x) => (Array.isArray(x) ? x.map((i) => (typeof i === "string" ? i : i?.id)).filter((i) => typeof i === "string") : []);
  const mudancas = [...arquivos(".sabia/fluxo").filter((p) => p.length >= 3).map((p) => ({ nome: `${p[0]}.${p[1]} · ${p[2] === "passos" && p[3] ? `passo ${p[3].replace(/\.md$/, "")}` : "o fluxo"}`, arquivo: `.sabia/fluxo/${p.join("/")}`, passo: p[2] === "passos" })),
    ...arquivos(".sabia/template").map((p) => ({ nome: `template ${p.join("/")}`, arquivo: `.sabia/template/${p.join("/")}`, passo: true }))].map(({ passo, ...m }) => {
    const fm = frente(m.arquivo), ins = ids(fm.inserir), rem = ids(fm.remover);
    // o passo e o template: trocado (tem a `base` do original) ou novo; o `<fluxo>.md`: o que insere e o que remove
    return { ...m, forma: passo ? (fm.base ? "trocado" : "novo") : [ins.length && `insere ${ins.join(", ")}`, rem.length && `remove ${rem.join(", ")}`].filter(Boolean).join(" · ") || null, resumo: typeof fm.resumo === "string" ? fm.resumo : null };
  });
  return { modulos, comandos: linhas, ci, config, mudancas };
}

/** O grafo da tela Entregas: as fatias e os bugs com quem cada um espera, a folga e o período planejado; o caminho crítico;
 *  e os avisos do cronograma. Nulo sem precedência gravada (e, no escopo fechado, sem cronograma). Com ciclo, só os erros. */
function precedenciasDe({ backlog, itens, hoje, cron, fechado, dias }) {
  const xs = itensDaRede(backlog), rede = redeDe(xs), card = new Map(itens.map((c) => [c.id, c]));
  if (!xs.some((x) => x.depende.length) && !cron) return null;
  const c = caminhoCritico(xs, rede, (x) => dias[x.tamanho] ?? dias.M), avisos = [...rede.erros.map((e) => e.texto), ...rede.avisos, ...conferirCronograma(cron, xs, rede, hoje)];
  return { avisos, velho: conferirCronograma(cron, xs, rede, hoje).length > 0, ciclo: !c, cronograma: cron ? { fim: cron.periodos.length ? ultimoUtil(cron.periodos.at(-1).fim) : null } : null, fechado, critico: c?.caminho.length ? { itens: c.caminho.length, dias: c.total, fim: fimEmDias(hoje, c.total) } : null,
    itens: xs.filter((x) => rede.deps.has(x.id)).map((x) => { const q = c?.itens.get(x.id); return { id: x.id, titulo: x.titulo, status: x.status, tamanho: x.tamanho, release: card.get(x.id)?.release ?? null, concluida: x.status === "concluida", deps: rede.deps.get(x.id), folga: q?.folga ?? null, critico: q?.critico ?? false, periodo: cron?.onde.get(x.id.toLowerCase())?.nome ?? null }; }) };
}

/** A carga de revisão dos períodos do cronograma gravado contra o `revisoes_semana` da equipe (a reforçada pesa 2); só avisa.
 *  Nulo sem cronograma ou sem ninguém com o campo. */
function revisaoDe({ raiz, plan, cron, membros, semanas }) {
  if (!cron?.periodos.length || !Array.isArray(membros)) return null;
  const reforcada = new Set(fichasDaMigracao(raiz, plan).filter((d) => d.verificacao === "reforçada").map((d) => String(d.id).toLowerCase()));
  const periodos = cargaDeRevisao({ periodos: cron.periodos, pesoDe: (id) => (reforcada.has(String(id).toLowerCase()) ? 2 : 1), membros, semanas });
  return periodos && { periodos, acima: periodos.filter((p) => p.acima).map((p) => p.periodo) };
}

/** Os requisitos com a situação e as fatias de cada um (o `sabia requisitos situacao`), para a subaba do Backlog. */
function requisitosDe(raiz, hoje) {
  try {
    const s = situacaoDosRequisitos(raiz, { hoje });
    return { com_elm: s.com_elm, copia_do_elm_dias: s.copia_do_elm_dias, no_elm: s.no_elm, equipes: equipesDe(raiz).length, fora: s.fora_do_padrao.length, fatias_sem: s.fatias_sem,
      linhas: s.linhas.map((l) => ({ id: l.id, titulo: l.titulo, funcionalidade: l.funcionalidade, versao: l.versao, estado: l.estado, aprovado: Boolean(l.aprovado), subir: l.falta_subir, com: l.com, espera: l.espera, historico: l.historico, avisos: l.avisos })) };
  } catch { return null; }
}

/** O que as telas desenham. `itens` são os cards do quadro (`statusDoProjeto().quadro.itens`): as lições que esperam a
 *  próxima retrospectiva saem dos concluídos da sprint atual, como na página da retrospectiva; o roadmap e o índice
 *  dos documentos tiram deles o título e o status de cada item. */
export function documentosDoProjeto(raiz, itens = [], { agora = new Date(), equipe: sigla = null, exec = null } = {}) {
  const ler = (f) => { try { return lerTexto(path.join(raiz, f)); } catch { return null; } };
  const json = (f) => { try { return JSON.parse(ler(f)); } catch { return null; } };
  const eqCli = equipeDoCli(path.resolve(raiz), { equipe: sigla }), PLAN = eqCli?.planejamento ?? planDe(raiz), ARQUIVOS = arquivosDe(PLAN);
  const hoje = agora.toISOString().slice(0, 10), tipo = tipoDe(raiz, PLAN), modo = tipo.modo, KB = modo === "kanban", sprints = trabalhoDe(raiz, hoje, PLAN), sprint = KB ? null : sprints[0] ?? null;
  // sem sprint (kanban), a janela das ausências é a das próximas 2 semanas
  const janela = KB ? { inicio: hoje, fim: somarDias(hoje, 13) } : sprint;
  const eq = json(ARQUIVOS.equipe), ac = json(ARQUIVOS.acordos), hist = ler(ARQUIVOS.entregas), sabia = ler(ARQUIVOS.sabia), road = ler(ARQUIVOS.roadmap), cfgLido = json(ARQUIVOS.agentes), cfg = cfgLido && typeof cfgLido === "object" ? cfgLido : null;
  const sle = Number.isFinite(ac?.sle?.dias) ? { dias: ac.sle.dias, percentual: ac.sle.percentual ?? null } : null, reservaPct = ac?.reserva_capacidade_pct ?? null, backlog = tabela(ler(ARQUIVOS.backlog) ?? "", "id");
  // no kanban, as lições viram regra no fim do item (no .sabia/sabia.md): não há retro nem lição à espera
  const regras = [...(KB ? [] : regrasAprendidas(ler(ARQUIVOS.regras))), ...regrasAprendidas(sabia, { repositorio: true })], licoes = sprint ? licoesDoCiclo(raiz, sprint, itens, PLAN).filter((l) => !l.ja_esta) : [];
  const fluxo = fluxoDe(sprints, backlog, hoje, { aPartirDe: ac?.previsao?.a_partir_de ?? null, execucoes: execucoesDe(raiz, backlog, PLAN) }), ms = KB ? null : metricasDe(sprints, backlog, { sle, reservaPct, ler });
  const temBacklog = ler(ARQUIVOS.backlog) != null, metricas = KB ? (temBacklog ? { modo, fluxo, ...metricasDe(semanasDoKanban(sprints[0], hoje), backlog, { sle, reservaPct: null }), duracao_por_tamanho: fluxo.duracao_por_tamanho } : null) : ms && { modo, fluxo, ...ms }, comElm = Boolean(elmDe(cfg)?.itens);
  if (metricas) metricas.cfd = cfdDe(raiz, { plan: PLAN, base: eqCli?.branch_base ?? null, atual: ler(ARQUIVOS.backlog), hoje, exec });
  // o roadmap com a previsão (o Monte Carlo); e, para a tela Roadmap, o burn-up do projeto (escopo fechado) ou as
  // releases com o Fim declarado (escopo aberto)
  const aPartirDe = ac?.previsao?.a_partir_de ?? null, fechado = tipo.escopo === "fechado";
  // na migração com `.feature`, o burn-up e a previsão dele contam cenários; o roadmap e o cronograma, itens (a release mostra os cenários à parte)
  const cenarios = fechado && temBacklog ? cenariosDoBurnup({ raiz, plan: PLAN, backlog }) : null, peso = cenarios ? (x) => cenarios.get(x.id)?.length ?? 0 : undefined;
  // o card traz a release já resolvida; aqui vale a gravada na coluna, para os avisos dizerem a que não existe
  const gravada = new Map(backlog.map((l) => [l.id, semValor(l.release) ? null : l.release])), naRelease = itens.map((c) => ({ ...c, release: gravada.get(c.id) ?? null })), cron = fechado ? lerCronograma(ler(`${PLAN}/cronograma.md`)) : null, roadmap = road == null ? null : roadmapDaEquipe(road, { itens: naRelease, sprints, hoje, aPartirDe, fechado, prazo: tipo.prazo, planejado: cron?.onde, cenarios, semFatia: cenarios && semFatiaDosEpicos({ raiz, plan: PLAN }), crescimento: fechado ? crescimentoDe(backlog, cron?.base, hoje) : 0 });
  const prev = temBacklog ? previsaoDe(sprints, backlog, hoje, { aPartirDe }) : null, burnup = fechado && temBacklog ? burnupDoProjeto({ itens: backlog, ciclos: sprints, hoje, prazo: tipo.prazo, prev: cenarios ? previsaoDe(sprints, backlog, hoje, { aPartirDe, peso }) : prev, cenarios, base: cron?.base, piso: (xs) => fimDoCritico(xs, sprints, hoje, { acordos: ac, pouco: prev?.pouco ?? true, medidas: fluxo.duracao_por_tamanho }) }) : null;
  // na migração, as regras do legado já provadas, nos mesmos períodos do burn-up
  const releaseDe = Object.fromEntries(road == null ? [] : releasesDosItens(lerRoadmap(road), naRelease).de), periodos = burnup?.periodos ?? periodosDoProjeto(sprints, backlog, hoje, hoje);
  const conf = temBacklog ? conferenciaDe({ raiz, plan: PLAN, backlog, periodos, hoje, releaseDe }) : null;
  // o `elm_login` só aparece em projeto com ELM
  const equipe = Array.isArray(eq?.membros) ? eq.membros.filter((m) => m && typeof m === "object").map((m) => ({ nome: m.nome ?? m.usuario ?? "?", usuario: m.usuario ?? null, elm_login: comElm && typeof m.elm_login === "string" && m.elm_login ? m.elm_login : null,
    desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true, produto: m.produto === true, horas_semana: Number.isFinite(m.horas_semana) ? m.horas_semana : null, ativo: m.ativo !== false,
    ausencias: (Array.isArray(m.ausencias) ? m.ausencias : []).filter((a) => ehData(a?.inicio) && ehData(a?.fim)).map((a) => ({ inicio: a.inicio, fim: a.fim })) })) : null;
  return {
    // a sprint atual: o compromisso do cabeçalho (a vazão prevista, a sobra e a reserva) e as linhas dela, com o responsável
    hoje, modo, escopo: tipo.escopo, meta: tipo.meta, prazo: tipo.prazo, arquivos: ARQUIVOS, sprint: sprint && { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim, capacidade: sprint.capacidade, reserva: sprint.reserva,
      linhas: sprint.itens.filter((x) => ehId(x.Item)).map((x) => ({ item: x.Item, trabalho: x.Trabalho || null, responsavel: semValor(x["Responsável"]) ? null : x["Responsável"], concluida: ehData(x.concluida_em) })) },
    equipe, capacidade: equipe && { ...capacidadeDe(equipe, janela), ...(KB ? { janela } : {}) },
    // os acordos como estão no arquivo e, ao lado, o que a sprint atual mede (a parte do atendimento); o SLE medido e a duração real por tamanho vêm das métricas
    acordos: ac && typeof ac === "object" ? { valores: ac, medido: sprint ? resumoDaSprint(sprint, { sle, reservaPct, todas: sprints }) : null, duracao_por_tamanho: metricas?.duracao_por_tamanho ?? {} } : null,
    entregas: KB ? (temBacklog ? entregasDoBacklog(backlog) : null) : hist == null ? null : entregasDoHistorico(hist),
    roadmap,
    metricas,
    precedencias: precedenciasDe({ backlog, itens, hoje, cron, fechado, dias: duracoesDe({ acordos: ac, pouco: prev?.pouco ?? true, medidas: fluxo.duracao_por_tamanho }) }),
    revisao: revisaoDe({ raiz, plan: PLAN, cron, membros: eq?.membros, semanas: KB ? 1 : ac?.timebox_semanas || 2 }),
    burnup, conferencia: conf && { ...conf, faltam: conf.faltam.length, semDestino: conf.semDestino.length, periodos, unidade: KB ? "semana" : "sprint" }, migracao: temBacklog ? migracaoDoProjeto({ raiz, equipe: sigla, hoje, backlog, releaseDe }) : null, requisitos: requisitosDe(raiz, hoje), com_prazo: fechado ? [] : releasesComPrazo(roadmap, prev),
    // a release de cada fatia e bug (a do item ou a do épico pai), para o filtro das entregas
    release_de: releaseDe,
    regras: regras.length || licoes.length ? { regras, licoes: licoes.map((l) => ({ origem: l.origem, texto: l.texto, detalhe: l.detalhe })) } : null,
    // a retrospectiva mais nova que tem linha (as lições, as melhorias e as ações) e o que o sabia.md diz além dos comandos
    retro: KB ? null : sprints.map((s) => ({ chave: s.chave, ...retroDaSprint(ler(s.arquivo)) })).find((r) => r.licoes.length || r.melhorias.length || r.acoes.length) ?? null,
    sabia: sabia == null ? null : projetoDoSabia(sabia),
    indice: indiceDe(raiz, itens, cfg, ler, PLAN),
    projeto: projetoDe(raiz, sabia, cfg, ler, eqCli?.branch_base ?? null),
  };
}
