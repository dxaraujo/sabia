// `sabia status`: o estado do fluxo em JSON estável, para bots e scripts. Só lê: o backlog e as sprints do repositório
// (com o início e o fim de cada tarefa), os acordos do time (WIP, SLE e alertas), o `status.md` da branch dos itens em
// andamento (worktree ou branch publicada) e, com as variáveis do GitLab, os MRs abertos. A seção `quadro` é o que a
// `sabia painel` exibe. O campo `versao` muda se o formato mudar.
import fs from "node:fs";
import { arquivadaDoId, branchDoId, elmDe, equipeDoCli, equipesDe, idDoNome, nomeDoId, planDe } from "./equipes.mjs";
import os from "node:os";
import path from "node:path";
import { avisosDoImpedimento, conferente, porDe } from "./impedimentos.mjs";
import { remotoDoProjeto } from "./remoto.mjs";
import { lerRepositorios } from "./repositorios.mjs";
import { doDesenvolvimento, lerLoop, paradaDoLoop, rodandoNoAutopilot } from "./loop.mjs";
import { carregar } from "./compilar.mjs";
import { frameworkDoProjeto } from "./framework.mjs";
import { normalizarTags, paresParecidos, tagsEmUso } from "./tags.mjs";
import { lerRoadmap, releasesDosItens } from "./roadmap.mjs";
import { itensDaRede, redeDe } from "./cronograma.mjs";
import { modoDe, tipoDe } from "./modo.mjs";
import { avisosDosArquivos } from "./especificacao.mjs";

/** Lê um texto do projeto sempre com LF e sem BOM: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e as
 *  tabelas, as seções e o front-matter contam com \n. */
export const lerTexto = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
/** O texto que vai para o disco com o fim de linha que o arquivo já tinha (CRLF fica CRLF): o commit só leva a linha que mudou. */
export const comFimDeLinha = (novo, antes) => (antes && antes.includes("\r\n") ? novo.replace(/\r?\n/g, "\r\n") : novo);

const VERSAO_SABIA = JSON.parse(lerTexto(new URL("./package.json", import.meta.url))).version;
const TERMINAIS = ["concluida", "concluido", "cancelada", "cancelado"];
const NAO_INICIADO = ["aceita", "elegivel"];
// As colunas padrão do quadro, na ordem do fluxo: [id, nome]. Os ids são do framework: os status do `backlog.md`
// (concluido e cancelado, do épico, caem em concluida e cancelada) e, no lugar do `em-andamento`, as fases do
// `status.md` da branch (FASES; `iniciada` é o em-andamento sem Fase). `backlog` é da página: o item fora da sprint
// escolhida nela, que ainda não começou. O projeto troca só a ordem, o nome e `oculta`, no CONFIG_KANBAN.
export const CONFIG_KANBAN = ".sabia/config/kanban.json";
const FASES = ["iniciada", "implementando", "revisando", "verificando", "pr-aberto", "retrabalho"];
// As raias do grupo Em andamento: as fases e a derivada `encerramento`, do item que espera a `sa-desenvolver.encerrar`
// terminar: o MR já entrou na branch base e falta concluir, ou está concluído com algo por fechar (archive,
// publicação, worktree). O card diz o que falta.
const GRUPO = [...FASES, "encerramento"];
// As raias do grupo Épico: os status que só o épico tem.
const EPICO = ["a-moldar", "em-especificacao", "fatiado"];
const grupoDe = (id) => (GRUPO.includes(id) ? "andamento" : EPICO.includes(id) ? "epico" : GRUPO_ESPEC.includes(id) ? "especificacao" : false);
// O nome da situação do item que ainda não começou, como o card do Product Backlog e a página do item a mostram (a
// raia de `nova` chama-se Sprint Backlog).
export const SITUACOES = { nova: "Nova", aceita: "Aceita", elegivel: "Elegível" };
// As cores que uma raia pode ter (`cores` do CONFIG_KANBAN: id da coluna, `epico` ou `em-andamento` → cor). Só os
// dois grupos vêm com cor; as outras raias começam sem.
export const CORES = ["violeta", "verde", "azul", "marinho", "ceu", "amarelo", "laranja", "rosa", "cinza", "turquesa", "indigo", "vinho", "oliva", "areia", "nenhuma"];
export const CORES_PADRAO = { epico: "azul", especificacao: "azul", "em-andamento": "azul" };
// As duas raias da especificação da fatia e do bug, derivadas da tarefa do ciclo em curso (iniciada e sem fim): o item
// continua `aceita`, e quem o leva a elegivel é a aprovação da ficha, com os requisitos e o protótipo. Com as duas tarefas
// em curso, vale a do protótipo. A do protótipo só aparece no projeto com `Telas: sim` no sabia.md, ou com item nela.
const ESPEC = "especificando", PROTO = "em-prototipacao", GRUPO_ESPEC = ["aceita", ESPEC, PROTO];
export const comTelas = (raiz) => { try { return /^\|\s*Telas\s*\|\s*`?sim/m.test(lerTexto(path.join(raiz, ".sabia/sabia.md"))); } catch { return false; } };
const COLUNAS = [["backlog", "Product Backlog"], ["nova", "Sprint Backlog"], ["a-moldar", "A moldar"], ["em-especificacao", "Em especificação"], ["fatiado", "Fatiado"],
  ["aceita", "Aceita"], [ESPEC, "Em especificação"], [PROTO, "Em prototipação"], ["elegivel", "Elegível"],
  ["iniciada", "Iniciada"], ["implementando", "Em desenvolvimento"], ["revisando", "Revisão do agente"], ["verificando", "Verificação do agente"],
  ["pr-aberto", "Aguardando aprovação do MR"], ["retrabalho", "Retrabalho"], ["encerramento", "Aguardando encerramento"],
  ["concluida", "Concluída"], ["impedida", "Impedido"], ["cancelada", "Cancelada"]];
// As colunas que cada status do WIP do `acordos.json` conta. `em-revisao` é derivado (MR aberto) e nunca se grava.
const WIP = { aceita: ["Especificação", GRUPO_ESPEC], "em-andamento": ["Em andamento", ["iniciada", "implementando", "revisando", "verificando"]], "em-revisao": ["MR em revisão", ["pr-aberto", "retrabalho"]] };
export const celulas = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
export const semValor = (x) => !x || x === "—";
/** O status no feminino dos três que o épico grava no masculino; o resto fica como está no backlog. */
export const statusColuna = (s) => ({ impedido: "impedida", concluido: "concluida", cancelado: "cancelada" }[s] ?? s);
/** A coluna `motivo` do backlog: `<texto> · por <quem> · desde <data> · até <data> · de <status anterior>`. */
export function lerMotivo(celula) {
  if (semValor(celula)) return null;
  const m = { texto: null, por: null, desde: null, ate: null, de: null }, texto = [];
  for (const parte of celula.split(" · ")) {
    const c = parte.match(/^(por|desde|até|de) (.+)$/);
    if (c) m[c[1] === "até" ? "ate" : c[1]] = c[2].trim(); else texto.push(parte.trim());
  }
  return { ...m, texto: texto.join(" · ") || null };
}

/** As linhas da primeira tabela cujo cabeçalho começa com `coluna`, como objetos pelo nome da coluna. */
export function tabela(texto, coluna) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) return [];
  const cab = celulas(ls[i]), out = [];
  for (let j = i + 2; j < ls.length && ls[j].trim().startsWith("|"); j++) out.push(Object.fromEntries(celulas(ls[j]).map((v, k) => [cab[k], v])));
  return out;
}

/** As sprints da equipe (`plan`, a pasta de planejamento dela), da mais nova para a mais antiga; a primeira é a aberta
 *  (a de maior chave). */
export function sprintsDe(raiz, hoje, plan = planDe(raiz)) {
  const dir = path.join(raiz, plan, "sprints");
  if (!fs.existsSync(dir)) return [];
  const chave = (f) => f.split("/").slice(-2).join("/");
  // o caminho sempre com `/`: no Windows a leitura recursiva devolve `2026\sprint-01.md`
  return fs.readdirSync(dir, { recursive: true }).map((f) => String(f).split(path.sep).join("/")).filter((f) => /(^|\/)sprint-\d+\.md$/.test(f)).sort((a, b) => chave(b).localeCompare(chave(a), "en", { numeric: true }))
    .map((f) => lerSprint(lerTexto(path.join(dir, f)), `${plan}/sprints/${f}`, hoje)).filter(Boolean);
}

/** Um `sprint-<nn>.md`: o cabeçalho (chave, datas, meta, reserva, capacidade) e as linhas; sem o cabeçalho, nulo. */
export function lerSprint(texto, arquivo, hoje) {
  const c = texto.match(/^# (\d{4}\/Sprint \d+) · (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})/m);
  if (!c) return null;
  const reserva = texto.match(/^\*\*Reserva de capacidade:\*\* (\d+)/m);
  // o previsto no planejamento: `**Capacidade:** vazão prevista <n> · migrados <n> · sobra <n>`
  const cap = texto.match(/^\*\*Capacidade:\*\* vazão prevista (\d+) · migrados (\d+) · sobra (\d+)/m);
  return { chave: c[1], inicio: c[2], fim: c[3], meta: texto.match(/^\*\*Meta:\*\* (.*)$/m)?.[1] ?? null, reserva: reserva ? +reserva[1] : null, capacidade: cap ? { prevista: +cap[1], migrados: +cap[2], sobra: +cap[3] } : null, aberta: hoje <= c[3], itens: tabela(texto, "Item"),
    arquivo };
}

/** O `kanban.md` vazio, como o template sa-planejamento/kanban.md o cria: quem grava a primeira tarefa o cria assim. */
export const KANBAN_VAZIO = "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n";

/** O `<planejamento>/kanban.md` da equipe no modo kanban, como um ciclo sempre aberto e sem datas (o mesmo formato
 *  de linha da sprint): { chave: "Kanban", kanban: true, aberta: true, itens, arquivo }. Sem o arquivo, sem itens. */
export function lerKanban(texto, arquivo) {
  return { chave: "Kanban", kanban: true, inicio: null, fim: null, meta: null, reserva: null, capacidade: null, aberta: true, itens: texto == null ? [] : tabela(texto, "Item"), arquivo };
}

/** O trabalho da equipe, pelo modo dela: no `scrum`, as sprints (`sprintsDe`); no `kanban`, um ciclo só, o
 *  `kanban.md` (`lerKanban`). O primeiro é sempre onde se grava a tarefa. */
export function trabalhoDe(raiz, hoje, plan = planDe(raiz)) {
  if (modoDe(raiz, plan) === "scrum") return sprintsDe(raiz, hoje, plan);
  const arquivo = `${plan}/kanban.md`;
  let texto = null; try { texto = lerTexto(path.join(raiz, arquivo)); } catch { /* sem o arquivo: nasce na primeira tarefa */ }
  return [lerKanban(texto, arquivo)];
}

/** Os nomes das pessoas pelo `usuario` do equipe.json; vazio sem o arquivo. */
function pessoasDe(raiz, plan = planDe(raiz)) {
  try {
    return Object.fromEntries(JSON.parse(lerTexto(path.join(raiz, plan, "equipe.json"))).membros.filter((m) => m.usuario && m.nome).map((m) => [m.usuario, m.nome]));
  } catch { return {}; }
}

/** Os `usuario` dos membros ativos do equipe.json (quem pode ser o relator de um item novo); vazio sem o arquivo. */
function ativosDe(raiz, plan = planDe(raiz)) {
  try {
    return JSON.parse(lerTexto(path.join(raiz, plan, "equipe.json"))).membros.filter((m) => m.usuario && m.ativo !== false).map((m) => m.usuario);
  } catch { return []; }
}

/** O acesso ao GitLab do projeto, pelas variáveis GITLAB_API_URL e GITLAB_API_TOKEN: `ler(rota)` devolve o JSON da
 *  rota (relativa à API) ou lança. O token vai pela entrada do curl, para não aparecer na lista de processos. */
export function gitlab(raiz, exec, endereco = null) {
  const base = process.env.GITLAB_API_URL?.replace(/\/+$/, ""), token = process.env.GITLAB_API_TOKEN;
  if (!base || !token) return { motivo: "defina GITLAB_API_URL e GITLAB_API_TOKEN" };
  const remoto = endereco ? { status: 0, stdout: endereco } : exec("git", ["remote", "get-url", "origin"], { cwd: raiz });
  if (remoto.status !== 0) return { motivo: "o repositório não tem o remoto origin" };
  const caminho = remoto.stdout.trim().replace(/\.git$/, "").replace(/^[a-z+]+:\/\/[^/]+\//, "").replace(/^[^@/]+@[^:]+:/, "");
  const api = /\/api\/v\d+$/.test(base) ? base : `${base}/api/v4`, ca = process.env.GITLAB_CA_BUNDLE;
  return {
    motivo: null, projeto: `/projects/${encodeURIComponent(caminho)}`,
    ler(rota) {
      const r = exec("curl", ["-sS", "--fail", "--max-time", "20", ...(ca ? ["--cacert", ca] : []), "-K", "-", api + rota], { input: `header = "PRIVATE-TOKEN: ${token}"\n` });
      if (r.status !== 0) throw new Error((r.stderr || r.error?.message || "falhou").trim());
      try { return JSON.parse(r.stdout); } catch (e) { throw new Error(`resposta inválida (${e.message})`); }
    },
  };
}

/** Os MRs abertos do projeto e, à parte, os mesclados há pouco (para avisar do item que falta concluir). Com
 *  `endereco`, os do outro repositório com aquele remoto; `um(iid)` lê um MR só (null se não deu). */
function mrsDoGitlab(raiz, exec, endereco = null) {
  const g = gitlab(raiz, exec, endereco), mr = (m) => ({ iid: m.iid, titulo: m.title, autor: m.author?.username ?? null, branch: m.source_branch,
    url: m.web_url, criado_em: m.created_at, atualizado_em: m.updated_at ?? null, rascunho: Boolean(m.draft) });
  if (g.motivo) return { abertos: { disponivel: false, motivo: g.motivo, itens: [] }, mesclados: [], um: () => null };
  let abertos;
  try { abertos = { disponivel: true, motivo: null, itens: g.ler(`${g.projeto}/merge_requests?state=opened&per_page=100`).map(mr) }; }
  catch (e) { return { abertos: { disponivel: false, motivo: `GitLab: ${e.message}`, itens: [] }, mesclados: [], um: () => null }; }
  let mesclados = [];
  // shortcut: só os 50 MRs mesclados mais recentes; item mesclado há mais tempo que isso não ganha o aviso
  try { mesclados = g.ler(`${g.projeto}/merge_requests?state=merged&order_by=updated_at&per_page=50`).filter((m) => m.state === "merged").map((m) => ({ ...mr(m), mesclado_em: m.merged_at ?? null })); } catch { /* sem os mesclados, só falta o aviso */ }
  const um = (iid) => { try { const m = g.ler(`${g.projeto}/merge_requests/${iid}`); return { ...mr(m), estado: m.state, mesclado_em: m.merged_at ?? null }; } catch { return null; } };
  return { abertos, mesclados, um };
}

/** Os acordos do time (`acordos.json`): WIP por status, SLE e os limites de alerta, com o padrão no que falta.
 *  Sem o arquivo, sem WIP nem SLE; JSON inválido devolve `erro`, e o quadro avisa. */
function acordosDe(raiz, plan = planDe(raiz)) {
  const f = path.join(raiz, plan, "acordos.json"), num = (x, padrao) => (Number.isFinite(x) && x > 0 ? x : padrao);
  let a = {}, erro = null;
  if (fs.existsSync(f)) try { a = JSON.parse(lerTexto(f)) ?? {}; } catch (e) { erro = e.message; a = {}; }
  const wip = Object.fromEntries(Object.entries(a.wip ?? {}).filter(([, n]) => Number.isFinite(n)));
  return {
    wip: Object.keys(wip).length ? wip : null,
    sle: Number.isFinite(a.sle?.dias) ? { percentual: a.sle.percentual ?? null, dias: a.sle.dias } : null,
    alertas: { mr_parado_dias: num(a.alertas?.mr_parado_dias, 1), impedimento_dias: num(a.alertas?.impedimento_dias, 7), publicacao_pendente_dias: num(a.alertas?.publicacao_pendente_dias, 3) },
    erro,
  };
}

/** Os campos do status.md da fatia (a pasta da spec, na branch): Fase, MR, Trilha e Autonomia, e as linhas do
 *  Em aberto que bloqueiam (Bloqueia diferente de `nada`). */
function lerStatusMd(texto) {
  const l = Object.fromEntries(tabela(texto, "Campo").map((x) => [x.Campo, x.Valor]));
  const v = (k) => semValor(l[k]) ? null : l[k];
  let mr = null;
  if (v("MR")) {
    const m = l.MR.match(/!(\d+)\s+(\S+)/);
    mr = m ? { iid: +m[1], url: m[2] } : { iid: null, url: l.MR };
  }
  // o item em mais de um repositório: uma linha por repositório tocado, o principal entre eles
  const repositorios = tabela(texto, "Repositório").filter((x) => !semValor(x["Repositório"]) && !x["Repositório"].startsWith("<")).map((x) => {
    const m = x.MR?.match(/!(\d+)(?:\s+(\S+))?/), e = x.Estado?.match(/^(aberto|mesclado|fechado)(?:\s+(\d{4}-\d{2}-\d{2}))?/);
    return { nome: x["Repositório"].replace(/`/g, "").replace(/\s*\(principal\)$/, "").trim(), mr: m ? { iid: +m[1], url: m[2] ?? null } : null, estado: e?.[1] ?? null, em: e?.[2] ?? null };
  });
  const bloqueios = tabela(texto, "Pergunta").filter((x) => !semValor(x.Pergunta) && !semValor(x.Bloqueia) && x.Bloqueia !== "nada")
    .map((x) => ({ pergunta: x.Pergunta, para: x["Para quem"] || null, bloqueia: x.Bloqueia }));
  return { fase: v("Fase"), trilha: v("Trilha"), autonomia: v("Autonomia"), publicacao: v("Publicação"), mr, bloqueios, ...(repositorios.length ? { repositorios } : {}) };
}

/** As worktrees do item no autopilot, relativas à raiz: `.sabia/local/wt/<id>` e, no item em mais de um repositório, uma
 *  pasta por repositório dentro dela (a de fora não é um git). */
function worktreesDe(id, dirs) {
  // pelo nome que está no disco: no macOS e no Windows, FT-001 e ft-001 abrem a mesma pasta
  const nomes = dirs(".sabia/local/wt").filter((n) => n === id || n === id.toLowerCase());
  return nomes.flatMap((n) => {
    const wt = `.sabia/local/wt/${n}`, dentro = dirs(wt);
    return [wt, ...(dentro.includes(".git") ? [] : dentro.filter((d) => !d.startsWith(".")).map((d) => `${wt}/${d}`))];
  });
}
const listar = (raiz) => (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } };

/** O status.md do item: a worktree `.sabia/local/wt/<id>` (a branch pode não estar publicada), a branch
 *  `origin/<id>` (ou `origin/<prefixo>/<id>`) ou a pasta da spec na branch base (o projeto pode manter as specs nela até o merge). */
export function statusDaBranch(raiz, exec, id) {
  const nomes = [...new Set([id, id.toLowerCase()])];
  for (const rel of worktreesDe(id, listar(raiz))) {
    const wt = path.join(raiz, rel);
    for (const raizSpec of [".kiro/specs", "openspec/changes"]) {
      const dir = path.join(wt, ...raizSpec.split("/"));
      if (!fs.existsSync(dir)) continue;
      for (const d of fs.readdirSync(dir)) {
        if (!nomeDoId(d, id)) continue;
        const f = path.join(dir, d, "status.md");
        if (fs.existsSync(f)) return { ...lerStatusMd(lerTexto(f)), origem: "worktree" };
      }
    }
  }
  // a branch do item no remoto: `<id>` ou `<prefixo>/<id>` (feature/cor-ft-031-<slug>), nunca a de outra sigla
  const refs = exec("git", ["-C", raiz, "for-each-ref", "--format=%(refname:short)", "refs/remotes/origin"]);
  const comPrefixo = refs.status === 0 ? String(refs.stdout ?? "").split("\n").map((r) => r.trim().replace(/^origin\//, "")).filter((r) => r && !nomes.includes(r) && branchDoId(r, id)) : [];
  for (const nome of [...nomes, ...comPrefixo]) {
    const arq = exec("git", ["-C", raiz, "ls-tree", "-r", "--name-only", `origin/${nome}`]);
    if (arq.status !== 0) continue;
    const f = (arq.stdout ?? "").trim().split("\n").find((l) => l.endsWith("/status.md") && nomeDoId(l.split("/").at(-2), id));
    if (!f) continue;
    const s = exec("git", ["-C", raiz, "show", `origin/${nome}:${f}`]);
    if (s.status === 0) return { ...lerStatusMd(s.stdout), origem: "branch", ref: `origin/${nome}` };
  }
  // sem branch do item: a pasta da spec na branch base, quando a spec é a do id (o projeto pode gravá-la
  // nela até o merge — a fase só vale se o item está em andamento, o que quem chama garante)
  const cabecas = ["origin/HEAD", "HEAD"].filter((r) => exec("git", ["-C", raiz, "rev-parse", "--verify", "--quiet", r]).status === 0);
  if (!cabecas.length) return null;
  for (const cabeca of cabecas) {
    const arq = exec("git", ["-C", raiz, "ls-tree", "-r", "--name-only", cabeca]);
    if (arq.status !== 0) continue;
    const f = (arq.stdout ?? "").trim().split("\n").find((l) => l.endsWith("/status.md") && nomeDoId(l.split("/").at(-2), id));
    if (!f) continue;
    const s = exec("git", ["-C", raiz, "show", `${cabeca}:${f}`]);
    if (s.status === 0) return { ...lerStatusMd(s.stdout), origem: "base" };
  }
  return null;
}

/** As pastas da spec de um item que estão em arquivo, na ordem: as da worktree `.sabia/local/wt/<id>`, as da pasta do
 *  projeto (`.kiro/specs` e `openspec/changes`) e a arquivada do OpenSpec (`archive/<data>-<id>-<slug>`). É a busca do
 *  índice dos documentos e das abas ELM e Spec da página do item. `dirs` lista uma pasta relativa à raiz (quem chama
 *  pode passar a sua, com memória). → [{ pasta, origem: "worktree" | "projeto" | "arquivada" }], a pasta com `/`. */
export const RAIZES_SPEC = [".kiro/specs", "openspec/changes"];
export function pastasDaSpec(raiz, id, dirs = listar(raiz)) {
  const acha = (d, origem, serve = (f) => nomeDoId(f, id)) => dirs(d).filter(serve).sort().map((f) => ({ pasta: `${d}/${f}`, origem }));
  return [...worktreesDe(id, dirs).flatMap((wt) => RAIZES_SPEC.flatMap((d) => acha(`${wt}/${d}`, "worktree"))),
    ...RAIZES_SPEC.flatMap((d) => acha(d, "projeto")), ...acha("openspec/changes/archive", "arquivada", (f) => arquivadaDoId(f, id))];
}

/** O que falta fechar num item concluído, pelos arquivos da branch base: a spec do OpenSpec fora de `archive/`, a
 *  linha `Publicação: pendente` do status.md (com ELM) e a worktree do autopilot que ficou. */
function fechamentoDe(raiz, id) {
  const falta = [], ler = (f) => { try { return lerStatusMd(lerTexto(f)); } catch { return null; } };
  const dirs = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
  const os = path.join(raiz, "openspec/changes");
  if (dirs(os).some((d) => nomeDoId(d, id))) falta.push("arquivar a spec (sa-desenvolver.encerrar)");
  const status = [...dirs(path.join(os, "archive")).filter((d) => arquivadaDoId(d, id)).map((d) => path.join(os, "archive", d)),
    ...dirs(path.join(raiz, ".kiro/specs")).filter((d) => nomeDoId(d, id)).map((d) => path.join(raiz, ".kiro/specs", d))].map((d) => ler(path.join(d, "status.md")));
  if (status.some((m) => m?.publicacao?.startsWith("pendente"))) falta.push("publicar no ELM (sa-elm.publicar)");
  if ([id, id.toLowerCase()].some((n) => fs.existsSync(path.join(raiz, ".sabia/local/wt", n)))) falta.push("remover a worktree (sa-desenvolver.encerrar)");
  return falta;
}

/** As colunas do quadro: as padrão do framework com a ordem, o nome e `oculta` do CONFIG_KANBAN do projeto. Id que o
 *  framework não conhece é ignorado, a coluna que falta entra depois da que a antecede no padrão (sem ela, no fim) e as de cada grupo (o épico e o em andamento)
 *  ficam sempre juntas. `cores` são as do projeto que a lista aceita e que saem do padrão. */
function colunasDoProjeto(raiz, kanban = false, comProto = false) {
  // no kanban não há sprint: sai o Product Backlog, e a raia de `nova` volta a ser Nova
  const BASE = COLUNAS.filter(([id]) => (id !== PROTO || comProto) && !(kanban && id === "backlog")).map(([id, nome]) => [id, kanban && id === "nova" ? "Nova" : nome]);
  const f = path.join(raiz, CONFIG_KANBAN), padrao = new Map(BASE);
  let cfg = null, erro = null;
  if (fs.existsSync(f)) try { cfg = JSON.parse(lerTexto(f)); } catch (e) { erro = e.message; }
  const vistos = new Set();
  const doProjeto = (Array.isArray(cfg?.colunas) ? cfg.colunas : []).filter((c) => padrao.has(c?.id) && !vistos.has(c.id) && vistos.add(c.id));
  // a coluna que o arquivo não tem entra logo depois da que vem antes dela no padrão; sem nenhuma dessas, no fim
  BASE.forEach(([id], k) => {
    if (vistos.has(id)) return;
    const antes = BASE.slice(0, k).map(([x]) => x).reverse().find((x) => vistos.has(x));
    doProjeto.splice(antes ? doProjeto.findIndex((c) => c.id === antes) + 1 : doProjeto.length, 0, { id });
    vistos.add(id);
  });
  const lista = doProjeto
    .map((c) => ({ id: c.id, nome: typeof c.nome === "string" && c.nome.trim() && !(kanban && c.id === "nova" && c.nome.trim() === "Sprint Backlog") ? c.nome.trim() : padrao.get(c.id), oculta: c.oculta === true, grupo: grupoDe(c.id) }));
  // cada grupo fica junto, no lugar da primeira coluna dele
  const juntas = [];
  for (const c of lista) if (!c.grupo) juntas.push(c); else if (!juntas.some((x) => x.grupo === c.grupo)) juntas.push(...lista.filter((x) => x.grupo === c.grupo));
  const nomeDe = (v, padrao) => (typeof v === "string" && v.trim() ? v.trim() : padrao), chaves = [...BASE.map(([id]) => id), "epico", "especificacao", "em-andamento"];
  const cores = Object.fromEntries(Object.entries(cfg?.cores && typeof cfg.cores === "object" ? cfg.cores : {}).filter(([k, v]) => chaves.includes(k) && CORES.includes(v) && v !== (CORES_PADRAO[k] ?? "nenhuma")));
  return {
    colunas: juntas,
    grupo: nomeDe(cfg?.grupo, "Em andamento"), grupo_epico: nomeDe(cfg?.grupo_epico, "Épico"), grupo_especificacao: nomeDe(cfg?.grupo_especificacao, "Especificação"), cores,
    config: { arquivo: CONFIG_KANBAN, do_projeto: Boolean(cfg), erro },
  };
}

/** O estado do fluxo. `agora` e `exec` são parâmetros para o teste. `usuario` ({ usuario, produto }) é quem está
 *  no quadro Kanban: com ele, cada card diz se a pessoa pode mudar a situação do item. */
/** Quantos comentários cada item tem: os `### AAAA-MM-DD HH:MM · <usuario>` da seção `## Comentários` do documento
 *  dele (ficha, registro ou pitch do épico). → { <id em minúsculas>: n }, só dos itens com comentário. */
export function comentariosPorItem(raiz, rel = planDe(raiz)) {
  const plan = path.join(raiz, rel), out = {};
  const conta = (id, arq) => {
    let t; try { t = lerTexto(arq); } catch { return; }
    const i = t.split("\n"), de = i.findIndex((l) => l.trim() === "## Comentários");
    if (de < 0) return;
    let n = 0;
    for (const l of i.slice(de + 1)) { if (/^## /.test(l)) break; if (/^###\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s+·\s+\S/.test(l)) n++; }
    if (n) out[id] = (out[id] ?? 0) + n;
  };
  for (const [dir, arquivo] of [["fatias", null], ["sustentacao", null], ["epicos", "pitch.md"]]) {
    let nomes = []; try { nomes = fs.readdirSync(path.join(plan, dir)).sort(); } catch { continue; }
    for (const f of nomes) {
      const id = idDoNome(f);
      if (id && !(id in out) && (arquivo || f.endsWith(".md"))) conta(id, arquivo ? path.join(plan, dir, f, arquivo) : path.join(plan, dir, f));
    }
  }
  return out;
}

/** O estado da equipe `equipe` (sigla; sem ela, a do `equipeDoCli`: a única, ou a ativa). */
export function statusDoProjeto({ projeto = ".", exec, agora = new Date(), usuario = null, equipe = null }) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe, ...(exec ? { exec } : {}) }), plan = eq?.planejamento ?? planDe(raiz);
  const f = path.join(raiz, plan, "backlog.md");
  if (!fs.existsSync(f)) throw new Error(`${f} não existe: rode na raiz de um projeto com o Sabiá configurado`);
  const backlog = tabela(lerTexto(f), "id"), porId = Object.fromEntries(backlog.map((l) => [l.id, l])), comentarios = comentariosPorItem(raiz, plan);
  // a release de cada item, pela coluna `release` do backlog (a fatia sem ela vale a do épico pai)
  const roadmap = fs.existsSync(path.join(raiz, plan, "roadmap.md")) ? lerRoadmap(lerTexto(path.join(raiz, plan, "roadmap.md"))) : null;
  const releaseDe = releasesDosItens(roadmap, backlog.map((l) => ({ id: l.id, pai: l.pai || null, release: semValor(l.release) ? null : l.release }))).de;
  // as precedências (a coluna `depende de`): quem cada item ainda espera, e o que está errado na coluna
  const naRede = itensDaRede(backlog), rede = redeDe(naRede), dependeDe = new Map(naRede.map((x) => [x.id, x.depende]));
  const hoje = agora.toISOString().slice(0, 10), tipo = tipoDe(raiz, plan), sprints = trabalhoDe(raiz, hoje, plan), sprint = sprints[0] ?? null, kanban = tipo.modo === "kanban";
  const onde = kanban ? "no kanban.md" : "na sprint";
  const dias = (d, ate = hoje) => Math.floor((Date.parse(ate) - Date.parse(d)) / 86400000);
  // as datas são da tarefa (a linha da sprint). O início do item é o primeiro `iniciada_em` das linhas do trabalho
  // principal dele, em qualquer sprint; a idade e o lead time do item partem daí
  const PRINCIPAL = { fatia: "desenvolvimento", bug: "desenvolvimento", "sustentação": "atendimento", "épico": "especificação" };
  const data = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x ?? "") ? x : null);
  const inicioDe = (l) => sprints.flatMap((sp) => sp.itens).filter((x) => x.Item === l.id && x.Trabalho === PRINCIPAL[l.tipo]).map((x) => data(x.iniciada_em)).filter(Boolean).sort()[0] ?? null;
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const porStatus = {};
  for (const l of backlog) porStatus[l.status] = (porStatus[l.status] ?? 0) + 1;
  const itens = sprint?.aberta ? sprint.itens.map((x) => ({ ...x, linha: porId[x.Item] })).filter((x) => x.linha && !TERMINAIS.includes(x.linha.status)) : [];

  // a tarefa de protótipo e a de especificação em curso do item, no ciclo aberto
  const emCurso = (id, trabalho) => (sprint?.itens ?? []).find((x) => x.Item === id && x.Trabalho === trabalho && data(x.iniciada_em) && !data(x.concluida_em)) ?? null;
  const protoDe = (id) => emCurso(id, "prototipação");
  // o quadro: os MRs abertos (o GitLab, quando disponível), os acordos e o status.md dos itens em andamento
  const doPrincipal = mrsDoGitlab(raiz, exec), { abertos: mrs, mesclados } = doPrincipal, acordos = acordosDe(raiz, plan), { colunas, grupo, grupo_epico, grupo_especificacao, cores, config } = colunasDoProjeto(raiz, kanban, comTelas(raiz) || backlog.some((l) => l.status === "aceita" && protoDe(l.id)));
  const mdCache = {};
  const mdDe = (id) => (id in mdCache ? mdCache[id] : (mdCache[id] = statusDaBranch(raiz, exec, id)));
  // com mais de um repositório, o item tem um MR em cada um que toca: os do status.md ou, sem ele (trivial), onde houver
  // MR da branch. O GitLab manda; sem ele, vale o Estado gravado. O GitLab dos outros só é lido se algum item pede
  let repos = [];
  try { repos = lerRepositorios(JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))), raiz); } catch { /* sem agentes.json legível: um repositório só */ }
  if (repos.length < 2) repos = [];
  const doRepo = {}, gitlabDe = (r) => (doRepo[r.nome] ??= r.principal ? doPrincipal : mrsDoGitlab(raiz, exec, r.remoto));
  const mrsCache = {};
  const mrsDe = (id) => (mrsCache[id] ??= (() => {
    const md = repos.length ? mdDe(id) : null, gravados = md?.repositorios ?? [];
    return (gravados.length ? gravados : repos.map((r) => ({ nome: r.nome, mr: r.principal ? md?.mr ?? null : null, estado: null, em: null, procurado: true }))).map((x) => {
      const r = repos.find((y) => y.nome === x.nome), g = r && gitlabDe(r);
      const aberto = g?.abertos.itens.find((y) => branchDoId(y.branch, id)), feito = aberto ? null : g?.mesclados.find((y) => branchDoId(y.branch, id));
      const lido = aberto || feito || !x.mr?.iid || !g?.abertos.disponivel ? null : g.um(x.mr.iid);
      const m = aberto ?? feito ?? lido, estado = aberto ? "aberto" : feito ? "mesclado" : lido ? ({ opened: "aberto", merged: "mesclado" }[lido.estado] ?? "fechado") : x.estado;
      return { repositorio: x.nome, principal: r?.principal ?? false, iid: m?.iid ?? x.mr?.iid ?? null, url: m?.url ?? x.mr?.url ?? null, estado,
        em: estado === "mesclado" ? (m?.mesclado_em?.slice(0, 10) ?? x.em) : null, autor: m?.autor ?? null, rascunho: m?.rascunho ?? false, atualizado_em: aberto?.atualizado_em ?? null, procurado: x.procurado };
    }).filter((x) => !x.procurado || x.iid).map(({ procurado, ...x }) => x);
  })());
  const mrGitlabDe = (id) => repos.length ? (mrsDe(id).find((x) => x.estado === "aberto" && x.atualizado_em && !x.rascunho) ?? null) : mrs.disponivel ? (mrs.itens.find((x) => branchDoId(x.branch, id) && !x.rascunho) ?? null) : null;
  // a coluna do item: o status do backlog; no em-andamento, a Fase do status.md da branch (ela manda), e sem
  // Fase o MR aberto no GitLab (pr-aberto) ou `iniciada`
  // o MR do item já entrou na branch base e a sa-desenvolver.encerrar não rodou: pelo GitLab (MR merged) ou, sem
  // ele, pelo git, quando a Fase é pr-aberto e a branch do item está contida na base ou já não existe (o status.md
  // só chega à base pelo merge)
  let baseRef;
  const refBase = () => {
    if (baseRef !== undefined) return baseRef;
    const nome = eq?.branch_base ?? null;  // sem agentes.json, vale o origin/HEAD
    return (baseRef = [nome && `origin/${nome}`, "origin/HEAD"].filter(Boolean).find((r) => exec("git", ["-C", raiz, "rev-parse", "--verify", "--quiet", r]).status === 0) ?? null);
  };
  const mescladoDe = (l) => {
    const todos = mrsDe(l.id);
    if (repos.length) {  // só com todos: o item é um, e o que falta diz qual
      if (!todos.length || todos.some((x) => x.estado !== "mesclado")) return null;
      const p = todos.find((x) => x.principal) ?? todos[0];
      return { iid: p.iid, url: p.url, em: todos.map((x) => x.em).filter(Boolean).sort().at(-1) ?? null, origem: gitlabDe(repos[0]).abertos.disponivel ? "gitlab" : "status" };
    }
    const g = mesclados.find((x) => branchDoId(x.branch, l.id));
    if (g) return { iid: g.iid, url: g.url, em: g.mesclado_em?.slice(0, 10) ?? null, origem: "gitlab" };
    const md = mdDe(l.id);
    if (md?.fase !== "pr-aberto" || mrGitlabDe(l.id)) return null;
    if (md.origem === "base") return { iid: md.mr?.iid ?? null, url: md.mr?.url ?? null, em: null, origem: "git" };
    return md.origem === "branch" && refBase() && exec("git", ["-C", raiz, "merge-base", "--is-ancestor", md.ref, refBase()]).status === 0
      ? { iid: md.mr?.iid ?? null, url: md.mr?.url ?? null, em: null, origem: "git" } : null;
  };
  const colunaDe = (l) => {
    const st = statusColuna(l.status) || (l.id in porId ? "nova" : "sem-dados");
    if (st === "concluida" && (l.tipo === "fatia" || l.tipo === "bug") && fechamentoDe(raiz, l.id).length) return "encerramento";
    if (st === "aceita") return protoDe(l.id) ? PROTO : emCurso(l.id, "especificação") ? ESPEC : st;
    if (st !== "em-andamento") return st;
    if (mescladoDe(l)) return "encerramento";
    const fase = mdDe(l.id)?.fase;
    return FASES.includes(fase) ? fase : mrGitlabDe(l.id) ? "pr-aberto" : "iniciada";
  };
  // o loop do item (.sabia/local/loop-<id>.json): onde a IA autopilot parou, e se ela está rodando agora. O destino da
  // saída vem do framework instalado; sem ele, toda saída do último passo conta como parada
  let fluxosFw;
  const destino = (q, passo, saida) => {
    if (fluxosFw === undefined) try { fluxosFw = carregar(frameworkDoProjeto(raiz)).fluxos; } catch { fluxosFw = null; }
    return fluxosFw ? fluxosFw[q]?.passos.find((x) => x.id === passo)?.saidas?.[saida] : "fim";
  };
  const loopDe = (id) => { try { return lerLoop(raiz, id); } catch { return null; } };

  // os avisos que saem da ficha e da pasta da spec
  let comElm = false; try { const c = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); comElm = Boolean(elmDe(c)?.requisitos); } catch { /* sem agentes.json legível */ }
  const doArquivo = avisosDosArquivos(raiz, plan, backlog.map((l) => { const status = statusColuna(l.status); return { id: l.id, tipo: l.tipo, status, trilha: status === "em-andamento" ? mdDe(l.id)?.trilha ?? null : null }; }), { comElm });

  // os cards: o backlog inteiro, mais as linhas da sprint que não estão nele; `na_sprint` separa a sprint
  const linhas = sprint?.itens ?? [];
  // o que impede cada item, conferido no backlog da equipe dele; com várias equipes, o das outras vem do remoto
  const equipes = equipesDe(raiz), impedimentos = conferente({ backlog, equipe: eq, equipes, remoto: equipes.length > 1 ? remotoDoProjeto(raiz, exec) : null });
  const cards = [...backlog, ...[...new Set(linhas.map((x) => x.Item))].filter((id) => !porId[id]).map((id) => ({ id, status: "sem-dados" }))].map((l) => {
    const daSprint = linhas.filter((x) => x.Item === l.id);
    const semStatus = l.id in porId && semValor(l.status);
    const st = statusColuna(l.status) || (semStatus ? "nova" : "sem-dados"), terminal = TERMINAIS.includes(st), andando = st === "em-andamento";
    const md = andando ? mdDe(l.id) : null, mrG = andando ? mrGitlabDe(l.id) : null;
    const inicio = inicioDe(l), idade = !terminal && inicio ? dias(inicio) : null;
    const motivo = st === "impedida" || st === "cancelada" ? lerMotivo(l.motivo) : null, desde = data(motivo?.desde);
    // os avisos: o que o acordos.json e o fluxo do sa-status pedem para olhar; `critico` pede ação já, `atencao` acompanha
    const avisos = [], aviso = (tipo, nivel, mensagem) => avisos.push({ tipo, nivel, mensagem });
    if (semStatus) aviso("sem-status", "atencao", "sem status no backlog: vale como nova");
    if (l.prioridade === "crítica" && !terminal) aviso("urgente", "critico", "urgente: prioridade crítica, vai ao topo");
    if (acordos.sle && andando && idade > acordos.sle.dias) aviso("sle", "critico", `idade ${idade} dias, acima do SLE de ${acordos.sle.dias} dias`);
    const loop = andando ? loopDe(l.id) : null, parada = paradaDoLoop(loop, destino);
    if (parada) aviso("parado", "critico", `parado em ${parada.fluxo}.${parada.passo}: ${parada.motivo}`);
    for (const b of md?.bloqueios ?? []) aviso("bloqueio", "critico", `em aberto bloqueia ${b.bloqueia}: ${b.pergunta}${b.para ? ` (para ${b.para})` : ""}`);
    const mrsDoItem = andando ? mrsDe(l.id) : [], nomeDoMr = (x) => `${x.repositorio}${x.iid ? ` !${x.iid}` : ""}`;
    for (const x of repos.length ? mrsDoItem.filter((y) => !y.rascunho) : [mrG]) if (x?.atualizado_em) {
      const d = Math.floor((agora - new Date(x.atualizado_em)) / 86400000);
      if (d >= acordos.alertas.mr_parado_dias) aviso("mr-parado", "atencao", `MR ${x.repositorio ? `${x.repositorio} ` : ""}!${x.iid} parado: sem atualização há ${plural(d, "dia", "dias")}`);
    }
    const mesclado = andando ? mescladoDe(l) : null, entraram = mrsDoItem.filter((x) => x.estado === "mesclado");
    if (entraram.length && !mesclado) aviso("mr-parcial", "atencao", `${entraram.length} de ${mrsDoItem.length} MRs mesclados: falta ${mrsDoItem.filter((x) => x.estado !== "mesclado").map((x) => `${nomeDoMr(x)} (${x.estado ?? "sem MR"})`).join(", ")}`);
    // o que falta para encerrar, dito no card: concluir (o MR já foi mesclado) ou, já concluído, o que sobrou do fechamento
    const fechamento = st === "concluida" && (l.tipo === "fatia" || l.tipo === "bug") ? fechamentoDe(raiz, l.id) : [];
    const faltaEncerrar = mesclado ? [`concluir o item: ${mrsDoItem.length > 1 ? `${mrsDoItem.length} MRs mesclados` : `${mesclado.iid ? `MR !${mesclado.iid}` : "MR"} mesclado`} (sa-desenvolver.encerrar)`] : fechamento;
    for (const f of faltaEncerrar) aviso("encerramento", "atencao", `falta ${f}`);
    // a publicação devida: o DOORS diz uma regra e o sistema faz outra enquanto ela não sai
    const publicacaoHa = fechamento.some((f) => f.startsWith("publicar no ELM")) && data(l.concluida_em) ? dias(data(l.concluida_em)) : null;
    if (publicacaoHa !== null && publicacaoHa > acordos.alertas.publicacao_pendente_dias) aviso("publicacao-pendente", "critico", `publicação no DOORS pendente há ${plural(publicacaoHa, "dia", "dias")}`);
    // quem pode mudar a situação: quem tem produto, ou o responsável da tarefa em curso (sem tarefa em curso, o do item)
    const emCurso = daSprint.find((x) => data(x.iniciada_em) && !data(x.concluida_em) && !semValor(x["Responsável"]))?.["Responsável"] ?? (semValor(l["responsável"]) ? null : l["responsável"]);
    if (md?.fase === "retrabalho") aviso("retrabalho", "atencao", "retrabalho: o dono retoma no mesmo MR");
    if (st === "impedida") {
      if (!motivo) aviso("impedimento", "atencao", "impedida sem a coluna motivo");
      // com a data "até" ainda no futuro, o impedimento é um adiamento combinado: não alarma
      else if (desde && dias(desde) > acordos.alertas.impedimento_dias && !(data(motivo.ate) && motivo.ate >= hoje)) aviso("impedimento", "critico", `impedida há ${dias(desde)} dias${motivo.texto ? `: ${motivo.texto}` : ""}`);
      if (data(motivo?.ate) && motivo.ate < hoje) aviso("impedimento-vencido", "atencao", `impedimento com a data vencida em ${motivo.ate}: pode ser liberado`);
    }
    const por = st === "impedida" ? porDe(motivo?.por) : [], impedidaPor = por.filter((x) => x.id).map((x) => impedimentos.situacao(x.id));
    for (const a of avisosDoImpedimento(impedidaPor, por.filter((x) => !x.id).map((x) => x.texto))) aviso(a.tipo, "atencao", a.mensagem);
    const citada = terminal ? [] : impedimentos.citada(l.id);
    if (citada.length) aviso("citada-como-impedimento", "atencao", `${l.id} foi citado como impedimento de ${citada.map((x) => `${x.id} (${x.equipe})`).join(", ")}`);
    if (!terminal) for (const e of rede.erros.filter((x) => x.id === l.id)) aviso("precedencia", "atencao", e.texto);
    if (andando && rede.espera.get(l.id)?.length) aviso("precedencia", "atencao", `começou antes de ${rede.espera.get(l.id).join(", ")} terminar`);
    const proto = terminal ? null : protoDe(l.id);
    if (proto && st !== "aceita") aviso("prototipo", "atencao", `protótipo em aberto${semValor(proto["Responsável"]) ? "" : ` com ${proto["Responsável"]}`} desde ${proto.iniciada_em}`);
    const falta = st === "nova" ? l.obs?.match(/falta: ([^·]+)/)?.[1].trim() : null;
    for (const a of doArquivo.get(l.id) ?? []) aviso(a.tipo, "atencao", a.mensagem);
    if (falta) aviso("falta-informacao", "atencao", `falta: ${falta}`);
    if (sprint?.aberta && !terminal) {
      for (const x of daSprint) if (semValor(x["Responsável"])) aviso("sem-responsavel", "atencao", `sem responsável ${onde} (${x.Trabalho})`);
      if (andando && !daSprint.length) aviso("fora-da-sprint", "atencao", kanban ? "em andamento sem linha no kanban.md" : "em andamento sem linha na sprint aberta");
    }
    return {
      id: l.id,
      titulo: l["título"] || null,
      tipo: l.tipo || null,
      status: st,
      coluna: colunaDe(l),
      fase: md?.fase ?? null,
      na_sprint: daSprint.length > 0,
      responsavel: (proto && st === "aceita" && !semValor(proto["Responsável"]) ? proto["Responsável"] : semValor(l["responsável"]) ? daSprint.map((x) => x["Responsável"]).find((r) => !semValor(r)) : l["responsável"]) ?? null,
      prioridade: l.prioridade || null,
      tamanho: l.tamanho || null,
      pai: l.pai || null,
      ib: l.ib || null,
      tags: normalizarTags(l.tags),
      release: releaseDe.get(String(l.id).toLowerCase()) ?? null,
      ...(dependeDe.get(l.id)?.length ? { depende: dependeDe.get(l.id) } : {}),
      ...(rede.espera.get(l.id)?.length ? { espera: rede.espera.get(l.id) } : {}),
      entrou_em: data(l.entrou_em),
      iniciada_em: inicio,
      concluida_em: data(l.concluida_em),
      idade_dias: idade,
      lead_time_dias: inicio && data(l.concluida_em) ? dias(inicio, l.concluida_em) : null,
      trilha: md?.trilha ?? null,
      autonomia: md?.autonomia ?? loop?.fluxos.find((f) => doDesenvolvimento(f.fluxo))?.autonomia ?? null,
      mr: mrG ? { iid: mrG.iid, url: mrG.url } : (md?.mr ?? null),
      ...(mrsDoItem.length ? { mrs: mrsDoItem } : {}),
      motivo,
      mesclado,
      comentarios: comentarios[l.id.toLowerCase()] ?? 0,
      falta: faltaEncerrar,
      pode: Boolean(usuario && (usuario.produto || (emCurso && emCurso === usuario.usuario))),
      ...(impedidaPor.length ? { impedida_por: impedidaPor } : {}),
      ...(citada.length ? { impede: citada } : {}),
      impedida_dias: st === "impedida" && desde ? dias(desde) : null,
      ...(loop ? { loop: { rodando: rodandoNoAutopilot(loop), parado: Boolean(parada) } } : {}),
      avisos,
    };
  });
  // status fora dos do framework (erro de digitação, linha da sprint fora do backlog): a coluna entra no fim
  for (const c of cards) if (!colunas.some((x) => x.id === c.coluna)) colunas.push({ id: c.coluna, nome: c.coluna === "sem-dados" ? "Fora do backlog" : c.coluna, oculta: false, grupo: false });

  // o WIP conta só fatia e bug (os status do `acordos.json` são os deles). No scrum, o que ainda não começou só conta dentro da sprint:
  // o Product Backlog é estoque, não trabalho em curso
  const conta = (c, status) => tipo.modo !== "scrum" || !sprint || c.na_sprint || !["aceita", "elegivel"].includes(status);
  const wip = Object.entries(acordos.wip ?? {}).map(([status, limite]) => {
    const [nome, cols] = WIP[status] ?? [colunas.find((c) => c.id === status)?.nome ?? status, [status]];
    return { status, nome, colunas: cols, // o impedido segue contando no WIP do status de onde veio
      atual: cards.filter((c) => (c.tipo === "fatia" || c.tipo === "bug") && conta(c, status) && (cols.includes(c.coluna) || (c.status === "impedida" && c.motivo?.de === status))).length, limite };
  });
  // os alertas do quadro: a configuração inválida, o WIP estourado, a reserva de capacidade e o fim do ciclo
  const alertas = [];
  // toolkit sem a cópia no projeto (ou de um Sabiá anterior, na pasta do usuário, que esta máquina não tem): os agentes ficam sem as skills dele
  let toolkits = {}, migrando = false;
  try { const c = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); toolkits = c.toolkits ?? {}; migrando = c.ids_com_sigla === false; } catch { /* sem agentes.json, sem toolkit */ }
  // a migração do Sabiá 2 pendente: os ids antigos ainda sem a sigla (F06)
  if (migrando) alertas.push({ tipo: "migracao", nivel: "atencao", mensagem: "migração para o Sabiá 3 pendente: os ids antigos ainda estão sem a sigla — siga a .sabia/migracao-v3.md e, no fim, rode sabia migracao verificar --gravar" });
  const faltam = Object.entries(toolkits).filter(([n, t]) => {
    const p = (t?.pasta ?? `~/.sabia/toolkits/${n}/${t?.versao}`).replace(/\/+$/, "");
    return !fs.existsSync(path.join(p.startsWith("~/") ? path.join(os.homedir(), p.slice(2)) : path.join(raiz, p), "toolkit.json"));
  }).map(([n, t]) => `${n} ${t?.versao ?? ""}`.trim());
  if (faltam.length) alertas.push({ tipo: "toolkit", nivel: "critico", mensagem: `${faltam.length === 1 ? "toolkit" : "toolkits"} ${faltam.join(", ")} sem a cópia no projeto: os agentes ficam sem as skills — peça ao agente "trazer os toolkits para o projeto" (ou rode sabia toolkits instalar no projeto)` });
  if (acordos.erro) alertas.push({ tipo: "acordos", nivel: "critico", mensagem: `${plan}/acordos.json inválido (${acordos.erro}): o quadro segue sem WIP nem SLE` });
  if (config.erro) alertas.push({ tipo: "config", nivel: "critico", mensagem: `${CONFIG_KANBAN} inválido (${config.erro}): o quadro usa o padrão` });
  // com várias equipes, cada branch base tem o planejamento da sua: lido de outra, o número pode ser velho
  const naBranch = equipesDe(raiz).length > 1 && eq?.branch_base ? (exec("git", ["-C", raiz, "branch", "--show-current"]).stdout ?? "").trim() : "";
  if (naBranch && equipesDe(raiz).some((e) => e.sigla !== eq.sigla && e.branch_base === naBranch && naBranch !== eq.branch_base)) alertas.push({ tipo: "outra-base", nivel: "atencao", mensagem: `os números são da branch ${naBranch}; os de hoje desta equipe estão na ${eq.branch_base}` });
  for (const w of wip) if (w.atual > w.limite) alertas.push({ tipo: "wip", nivel: "critico", mensagem: `WIP estourado em ${w.nome}: ${w.atual} de ${w.limite}` });
  const atendimentos = linhas.filter((x) => x.Trabalho === "atendimento").length;
  if (sprint?.reserva != null && atendimentos > sprint.reserva) alertas.push({ tipo: "reserva", nivel: "atencao", mensagem: `reserva de capacidade estourada: ${atendimentos} de ${plural(sprint.reserva, "item", "itens")} de atendimento` });
  if (sprint?.fim && hoje >= sprint.fim) {
    const abertos = plural(cards.filter((c) => c.na_sprint && !TERMINAIS.includes(c.status)).length, "item em aberto", "itens em aberto");
    alertas.push({ tipo: "fim-do-ciclo", nivel: "atencao", mensagem: hoje === sprint.fim ? `último dia da sprint: ${abertos}` : `sprint encerrada em ${sprint.fim}: ${abertos} para a virada` });
  }

  return {
    versao: 4,
    sabia: VERSAO_SABIA,
    projeto: path.basename(raiz),
    equipe: eq ? { sigla: eq.sigla, nome: eq.nome, planejamento: plan, branch_base: eq.branch_base } : null,
    gerado_em: agora.toISOString(),
    modo: tipo.modo,
    escopo: tipo.escopo,
    meta: tipo.meta,
    prazo: tipo.prazo,
    sprint: sprint && !kanban ? { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim, meta: sprint.meta, reserva: sprint.reserva, aberta: sprint.aberta } : null,
    por_status: porStatus,
    sem_responsavel: itens.filter((x) => semValor(x["Responsável"])).map((x) => ({ id: x.Item, titulo: x.linha["título"], trabalho: x.Trabalho, status: x.linha.status })),
    nao_iniciados: itens.filter((x) => x.Trabalho === "desenvolvimento" && NAO_INICIADO.includes(x.linha.status)).map((x) => ({ id: x.Item, titulo: x.linha["título"], status: x.linha.status })),
    em_andamento: backlog.filter((l) => l.status === "em-andamento").map((l) => ({ id: l.id, titulo: l["título"], responsavel: semValor(l["responsável"]) ? null : l["responsável"],
      iniciada_em: inicioDe(l), idade_dias: inicioDe(l) ? dias(inicioDe(l)) : null })),
    mrs_aguardando: mrs,
    quadro: {
      modo: tipo.modo, escopo: tipo.escopo, config, grupo, grupo_epico, grupo_especificacao, cores, cores_padrao: CORES_PADRAO, situacoes: SITUACOES, colunas, itens: cards, wip, sle: acordos.sle, limites: acordos.alertas, alertas, pessoas: pessoasDe(raiz, plan), ativos: ativosDe(raiz, plan),
      // as tags do backlog (todas as linhas), as mais usadas primeiro, e os pares que parecem a mesma, para juntar
      tags: tagsEmUso(backlog), tags_parecidas: paresParecidos(tagsEmUso(backlog)),
      releases: roadmap ? roadmap.releases.map((r) => ({ release: r.release, dentro_de: r.dentro_de, objetivos: r.objetivos, inicio: r.inicio, fim: r.fim, concluida_em: r.concluida_em })) : [],
      // as sprints, da aberta para a primeira, com as linhas de cada uma (a página escolhe qual mostra); no kanban, o
      // ciclo único do kanban.md, sem datas
      sprints: sprints.map((x) => ({ ...(x.kanban ? { kanban: true } : {}), chave: x.chave, inicio: x.inicio, fim: x.fim, meta: x.meta, reserva: x.reserva, aberta: x.aberta,
        itens: x.itens.map((l) => ({ id: l.Item, trabalho: l.Trabalho ?? null, responsavel: semValor(l["Responsável"]) ? null : l["Responsável"], tarefas: semValor(l.Tarefas) ? null : l.Tarefas,
          // a tarefa: início e fim daquele trabalho, e o lead time dele
          iniciada_em: data(l.iniciada_em), concluida_em: data(l.concluida_em),
          lead_time_dias: data(l.iniciada_em) && data(l.concluida_em) ? dias(l.iniciada_em, l.concluida_em) : null })) })),
    },
  };
}
