// As telas de documentação do `sabia painel`: o que o projeto guarda em arquivo (equipe, acordos, histórico de entregas,
// roadmap, regras aprendidas, o índice dos documentos e a configuração) e o que se calcula dele (as métricas), lido e
// arrumado para a página desenhar ao lado do quadro. Só lê: quem muda cada arquivo é o fluxo dele. O arquivo que falta
// deixa a tela de fora (`null`).
import fs from "node:fs";
import path from "node:path";
import { sprintsDe, tabela, semValor } from "./status.mjs";
import { resumoDaSprint, historicoDe, entregasDaSprint } from "./metricas.mjs";
import { licoesDoCiclo, lerSecao } from "./cerimonia.mjs";

const PLAN = ".sabia/planejamento";
export const ARQUIVOS = { equipe: `${PLAN}/equipe.json`, acordos: `${PLAN}/acordos.json`, entregas: `${PLAN}/historico-de-entregas.md`, regras: ".sabia/sabia.md", roadmap: `${PLAN}/roadmap.md`,
  backlog: `${PLAN}/backlog.md`, atas: `${PLAN}/atas`, agentes: ".sabia/config/agentes.json", glossario: ".sabia/glossario.md" };
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const ehId = (x) => /^[A-Z]{2,3}-\d{1,5}$/.test(x ?? "");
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

/** As Regras aprendidas do `.sabia/sabia.md`: `- <regra> · origem <id> · AAAA-MM-DD` (a origem e a data podem faltar). */
export function regrasAprendidas(texto) {
  return lerSecao(String(texto ?? ""), "Regras aprendidas").filter((l) => /^- /.test(l)).map((l) => {
    const [regra, ...partes] = l.slice(2).split(" · ");
    return { regra: regra.trim(), origem: partes.map((p) => p.match(/^origem (\S+)$/)?.[1]).find(Boolean) ?? null, desde: partes.map((p) => p.trim()).find(ehData) ?? null };
  });
}

/** O `roadmap.md` (`Release | Objetivo | Épicos | Previsão`) com o que o backlog sabe de cada épico: o título, o
 *  status e as fatias (as canceladas não contam). A primeira release com épico por concluir está `em curso`; a
 *  seguinte, `a seguir`. O que a coluna Épicos traz além de ids (`a moldar (sa-refinar.moldar)`) fica em `outros`. */
export function releasesDoRoadmap(texto, itens = []) {
  const rs = tabela(String(texto ?? ""), "Release").filter((l) => !semValor(l.Release)).map((l) => {
    const partes = (l["Épicos"] ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
    const epicos = partes.filter(ehId).map((id) => {
      const c = itens.find((x) => x.id === id), fatias = itens.filter((x) => x.pai === id && x.status !== "cancelada");
      return { id, titulo: c?.titulo ?? null, status: c?.status ?? null, fatias: fatias.length, concluidas: fatias.filter((x) => x.status === "concluida").length };
    });
    return { release: l.Release, objetivo: semValor(l.Objetivo) ? null : l.Objetivo, previsao: semValor(l["Previsão"]) ? null : l["Previsão"], epicos, outros: partes.filter((x) => !ehId(x)),
      fatias: epicos.reduce((s, e) => s + e.fatias, 0), concluidas: epicos.reduce((s, e) => s + e.concluidas, 0), concluida: epicos.length > 0 && partes.length === epicos.length && epicos.every((e) => e.status === "concluida") };
  });
  const atual = rs.findIndex((r) => !r.concluida);
  return rs.map(({ concluida, ...r }, k) => ({ ...r, marca: concluida ? "concluída" : k === atual ? "em curso" : k === atual + 1 ? "a seguir" : null }));
}

/** As métricas da tela, pelo mesmo cálculo da `sabia metricas`: o histórico (a vazão de cada sprint, a média e a
 *  duração por tamanho), o SLE e o lead time medidos na `base` (as três últimas sprints fechadas; sem nenhuma, a
 *  aberta) e, de cada sprint, o resumo e as entregas. */
function metricasDe(sprints, backlog, { sle, reservaPct }) {
  if (!sprints.length) return null;
  const h = historicoDe(sprints, backlog), fechadas = sprints.filter((s) => !s.aberta).slice(0, 3), base = fechadas.length ? fechadas : sprints.slice(0, 1);
  // as linhas da base numa sprint só, sem fim: só o SLE e o lead time dela interessam
  const r = resumoDaSprint({ itens: base.flatMap((s) => s.itens), fim: "9999-12-31" }, { sle });
  return { base: base.map((s) => s.chave), base_fechada: fechadas.length > 0, vazao_media: h.vazao_media, sle: r.sle, lead_medio: r.lead_medio, duracao_por_tamanho: h.duracao_por_tamanho,
    sprints: sprints.map((s, k) => ({ ...h.sprints[k], resumo: resumoDaSprint(s, { sle, reservaPct }), entregas: entregasDaSprint(s, backlog) })) };
}

/** O índice dos documentos: de cada item, quais existem na pasta do projeto (o conteúdo é da página do item) e qual
 *  falta para a etapa dele; as atas e o glossário. O plano e o `status.md` vivem na branch do item até o merge: aqui
 *  só aparecem quando estão na pasta (ou na worktree do item), e a falta deles não é apontada. */
function indiceDe(raiz, itens, cfg, ler) {
  const dirs = (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } }, tem = (...p) => fs.existsSync(path.join(raiz, ...p));
  const epicos = dirs(`${PLAN}/epicos`), fatias = dirs(`${PLAN}/fatias`), sust = dirs(`${PLAN}/sustentacao`);
  const SPECS = [".kiro/specs", "openspec/changes"], specs = [...SPECS.map((d) => [d, dirs(d), false]), ["openspec/changes/archive", dirs("openspec/changes/archive"), true]];
  const PLANO = ["tasks.md", "design.md", "proposal.md", "requirements.md", "bugfix.md"];
  const doItem = (c) => {
    const pre = c.id.toLowerCase() + "-", acha = (l) => l.find((f) => f.toLowerCase().startsWith(pre)), docs = [], falta = [], aberto = !TERMINAIS.includes(c.status);
    const doc = (nome, existe, cobra = aberto) => { if (existe) docs.push(nome); else if (cobra) falta.push(nome); };
    if (c.tipo === "épico") {
      const d = acha(epicos), prd = d ? ler(`${PLAN}/epicos/${d}/prd.md`) : null, [quem, quando] = (prd?.match(/^\*\*Aprovado:\*\*\s*(.*)$/m)?.[1] ?? "").split(" · ").map((x) => x.trim());
      // o épico a moldar ainda não deve o PRD (impedido, vale a etapa de onde veio)
      doc("Pitch", Boolean(d && tem(PLAN, "epicos", d, "pitch.md")));
      doc("PRD", prd != null, aberto && (c.status === "impedida" ? c.motivo?.de ?? null : c.status) !== "a-moldar");
      return { id: c.id, docs, falta, fatias: itens.filter((x) => x.pai === c.id && x.status !== "cancelada").length, prd_aprovado: prd == null ? null : !semValor(quem) && ehData(quando) };
    }
    if (c.tipo === "sustentação") doc("Registro", Boolean(acha(sust)));
    else if (c.tipo === "fatia" || c.tipo === "bug") {
      doc("Ficha", Boolean(acha(fatias)));
      const pastas = [...specs.flatMap(([d, l, arquivada]) => l.filter((f) => (arquivada ? f.toLowerCase().includes("-" + pre) : f.toLowerCase().startsWith(pre))).map((f) => path.join(d, f))),
        ...[...new Set([c.id, c.id.toLowerCase()])].flatMap((n) => SPECS.flatMap((d) => { const wt = path.join(".sabia/local/wt", n, d); return dirs(wt).filter((f) => f.toLowerCase().startsWith(pre)).map((f) => path.join(wt, f)); }))];
      doc("Plano", pastas.some((p) => PLANO.some((f) => tem(p, f))), false);
      doc("Status", pastas.some((p) => tem(p, "status.md")), false);
    }
    return { id: c.id, docs, falta, fatias: null, prd_aprovado: null };
  };
  // a ata aprovada: `ATA-<nn>-<AAAA-MM-DD>-<assunto>.md`, com o título no frontmatter, o item e a tabela das Decisões
  const atas = dirs(ARQUIVOS.atas).map((f) => [f, f.match(/^(ATA-\d+)-(\d{4}-\d{2}-\d{2})-(.+)\.md$/i)]).filter(([, m]) => m).map(([f, m]) => {
    const t = ler(`${ARQUIVOS.atas}/${f}`) ?? "";
    return { id: m[1].toUpperCase(), data: m[2], titulo: t.match(/^title:\s*(?:ATA\s*-\s*)?(?:\d{4}-\d{2}-\d{2}\s+)?(.+?)\s*$/m)?.[1] ?? m[3].replace(/-/g, " "), item: t.match(/\*\*Item:\*\*\s*([A-Z]{2,3}-\d{1,5})/)?.[1] ?? null,
      decisoes: tabela(t, "D-nn").filter((l) => /^D-\d+$/.test(l["D-nn"] ?? "")).length, arquivo: `${ARQUIVOS.atas}/${f}` };
  }).sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id, "en", { numeric: true }));
  // o glossário é opcional: a chave `glossario` do agentes.json (null = o projeto não usa); só vale dentro do projeto
  const arq = cfg && "glossario" in cfg ? cfg.glossario : ARQUIVOS.glossario, dentro = typeof arq === "string" && !path.isAbsolute(arq) && !path.normalize(arq).startsWith(".."), texto = dentro ? ler(arq) : null;
  const glossario = texto == null ? null : { arquivo: arq, termos: tabela(texto, "Termo").filter((l) => !semValor(l.Termo)).map((l) => ({ termo: l.Termo, definicao: l["Definição"] ?? "", evitar: semValor(l.Evitar) ? null : l.Evitar })) };
  return itens.length || atas.length || glossario ? { itens: itens.map(doItem), atas, glossario } : null;
}

/** Uma tabela `Ação | <módulo>…` do `.sabia/sabia.md` (Comandos, Verificação de aceite) em linhas; o valor que é só
 *  o modelo (`<…>`) ou `—` conta como vazio, e a linha sem valor nenhum sai. */
function linhasDeComando(texto, coluna) {
  const limpo = (x) => { const v = String(x ?? "").replace(/^`(.*)`$/, "$1").trim(); return semValor(v) || /^<.*>$/.test(v) ? null : v; };
  return tabela(texto, coluna).map((l) => { const [acao, ...valores] = Object.values(l); return { acao: limpo(acao), valores: valores.map(limpo) }; }).filter((l) => l.acao && l.valores.some(Boolean));
}

/** A tela Projeto: os comandos (`## Comandos` e `## Verificação de aceite` do `.sabia/sabia.md`, os de teste e de
 *  execução primeiro), o `## Projeto`, a configuração (`agentes.json`) e o que o projeto mudou no fluxo (as cópias em
 *  `.sabia/fluxo/` e `.sabia/template/`, com o `resumo` do front-matter de cada uma). */
function projetoDe(raiz, sabia, cfg, ler) {
  if (sabia == null && !cfg) return null;
  const sec = (t) => lerSecao(sabia ?? "", t).join("\n"), cabecalho = (t, coluna) => tabela(t, coluna).length ? Object.keys(tabela(t, coluna)[0]).slice(1).map((x) => x.replace(/^`(.*)`$/, "$1")) : [];
  const PRIMEIRO = [/^testes?$/i, /^teste do trecho/i, /^executar$/i, /^url de teste$/i], ordem = (l) => { const k = PRIMEIRO.findIndex((r) => r.test(l.acao)); return k < 0 ? PRIMEIRO.length : k; };
  const com = sec("Comandos"), ver = sec("Verificação de aceite"), modulos = cabecalho(com, "Ação").length ? cabecalho(com, "Ação") : cabecalho(ver, "Item");
  const linhas = [...linhasDeComando(com, "Ação"), ...linhasDeComando(ver, "Item")].map((l, k) => ({ ...l, k })).sort((a, b) => ordem(a) - ordem(b) || a.k - b.k).map(({ k, ...l }) => l);
  const ci = com.match(/^\*\*CI:\*\*\s*(.+?)\s*$/m)?.[1]?.replace(/^`(.*)`$/, "$1") ?? null;
  const lista = (x) => (Array.isArray(x) && x.length ? x.join(" · ") : null), mcps = [...new Set(Object.values(cfg?.agentes ?? {}).flatMap((a) => (Array.isArray(a?.mcp) ? a.mcp : [])))];
  const config = !cfg ? [] : [["Formato de spec", { kiro: "Kiro", openspec: "OpenSpec" }[cfg.formato_spec ?? "kiro"] + (cfg.validar_spec === true ? " · com validação" : "")], ["Branch base", cfg.branch_base ?? null], ["Prefixo de branch", cfg.prefixo_branch || null],
    ["Agentes", lista(cfg.alvos)], ["ELM", cfg.elm && typeof cfg.elm === "object" ? `ligado${cfg.elm.pa ? ` (pa_${cfg.elm.pa})` : ""}` : "desligado"], ["Glossário", cfg.glossario ?? null], ["ADRs", cfg.adr ?? null],
    ["Toolkits", lista(Object.entries(cfg.toolkits ?? {}).map(([n, t]) => (t?.versao ? `${n} ${t.versao}` : n)))], ["MCPs do projeto", lista(mcps)], ["Configurado com o Sabiá", cfg.sabia ?? null]]
    .filter(([, v]) => v != null).map(([item, valor]) => ({ item, valor: String(valor) }));
  const arquivos = (d) => { try { return fs.readdirSync(path.join(raiz, d), { recursive: true }).map(String).filter((f) => f.endsWith(".md")).sort().map((f) => f.split(path.sep)); } catch { return []; } };
  const resumo = (f) => { try { return JSON.parse((ler(f) ?? "").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "{}").resumo ?? null; } catch { return null; } };
  const mudancas = [...arquivos(".sabia/fluxo").filter((p) => p.length >= 3).map((p) => ({ nome: `${p[0]}.${p[1]} · ${p[2] === "passos" && p[3] ? `passo ${p[3].replace(/\.md$/, "")}` : "o fluxo"}`, arquivo: `.sabia/fluxo/${p.join("/")}` })),
    ...arquivos(".sabia/template").map((p) => ({ nome: `template ${p.join("/")}`, arquivo: `.sabia/template/${p.join("/")}` }))].map((m) => ({ ...m, resumo: resumo(m.arquivo) }));
  return { modulos, comandos: linhas, ci, projeto: tabela(sec("Projeto"), "Item").map((l) => ({ item: l.Item, valor: l.Valor ?? "" })).filter((l) => !semValor(l.item) && !semValor(l.valor) && !/^`?<.*>`?$/.test(l.valor)), config, mudancas };
}

/** O que as telas desenham. `itens` são os cards do quadro (`statusDoProjeto().quadro.itens`): as lições que esperam a
 *  próxima retrospectiva saem dos concluídos da sprint atual, como na página da retrospectiva; o roadmap e o índice
 *  dos documentos tiram deles o título e o status de cada item. */
export function documentosDoProjeto(raiz, itens = [], { agora = new Date() } = {}) {
  const ler = (f) => { try { return fs.readFileSync(path.join(raiz, f), "utf8"); } catch { return null; } };
  const json = (f) => { try { return JSON.parse(ler(f)); } catch { return null; } };
  const hoje = agora.toISOString().slice(0, 10), sprints = sprintsDe(raiz, hoje), sprint = sprints[0] ?? null;
  const eq = json(ARQUIVOS.equipe), ac = json(ARQUIVOS.acordos), hist = ler(ARQUIVOS.entregas), sabia = ler(ARQUIVOS.regras), road = ler(ARQUIVOS.roadmap), cfgLido = json(ARQUIVOS.agentes), cfg = cfgLido && typeof cfgLido === "object" ? cfgLido : null;
  const sle = Number.isFinite(ac?.sle?.dias) ? { dias: ac.sle.dias, percentual: ac.sle.percentual ?? null } : null, reservaPct = ac?.reserva_capacidade_pct ?? null, backlog = tabela(ler(ARQUIVOS.backlog) ?? "", "id");
  const regras = sabia == null ? [] : regrasAprendidas(sabia), licoes = sprint ? licoesDoCiclo(raiz, sprint, itens).filter((l) => !l.ja_esta) : [];
  const metricas = metricasDe(sprints, backlog, { sle, reservaPct });
  return {
    hoje, arquivos: ARQUIVOS, sprint: sprint && { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim },
    equipe: Array.isArray(eq?.membros) ? eq.membros.map((m) => ({ nome: m.nome ?? m.usuario ?? "?", usuario: m.usuario ?? null, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true,
      produto: m.produto === true, horas_semana: Number.isFinite(m.horas_semana) ? m.horas_semana : null, ativo: m.ativo !== false,
      ausencias: (Array.isArray(m.ausencias) ? m.ausencias : []).filter((a) => ehData(a?.inicio) && ehData(a?.fim)).map((a) => ({ inicio: a.inicio, fim: a.fim })) })) : null,
    // os acordos como estão no arquivo e, ao lado, o que a sprint atual mede (a parte do atendimento); o SLE medido e a duração real por tamanho vêm das métricas
    acordos: ac && typeof ac === "object" ? { valores: ac, medido: sprint ? resumoDaSprint(sprint, { sle, reservaPct }) : null, duracao_por_tamanho: metricas?.duracao_por_tamanho ?? {} } : null,
    entregas: hist == null ? null : entregasDoHistorico(hist),
    roadmap: road == null ? null : releasesDoRoadmap(road, itens),
    metricas,
    regras: regras.length || licoes.length ? { regras, licoes: licoes.map((l) => ({ origem: l.origem, texto: l.texto, detalhe: l.detalhe })) } : null,
    indice: indiceDe(raiz, itens, cfg, ler),
    projeto: projetoDe(raiz, sabia, cfg, ler),
  };
}
