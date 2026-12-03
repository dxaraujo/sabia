// A página do item do quadro Kanban (`/item/<id>`): a ficha (ou os documentos do épico, ou o registro da sustentação),
// a timeline, a barra com as tarefas e o botão do próximo passo, que abre o agente num terminal na própria página.
// Só lê o projeto; o que grava segue pelo `/acao` do quadro (liberar), e o terminal fica no `terminal.mjs`.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { podeGravar, trabalhoNaSprint, transicoesDe } from "./acoes.mjs";
import { AVE, CERTO, CSS, LUA, PALETA, SOL, esc, tema } from "./kanban.mjs";
import { proximoPasso } from "./passo.mjs";
import { SITUACOES, celulas, semValor, sprintsDe, statusDoProjeto, tabela } from "./status.mjs";
import { clienteTransicoes } from "./transicoes.mjs";
import { COMANDOS, ESCOLHER_MODO, MODOS, MODO_PADRAO, comandoDe, ligarTerminal } from "./terminal.mjs";

const PLAN = ".sabia/planejamento";
export const ID_ITEM = /^[A-Za-z]{2,3}-\d{1,5}$/;
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const dataBr = (d) => (ehData(d) ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d ?? "—");
const dias = (a, b) => Math.floor((Date.parse(b) - Date.parse(a)) / 86400000);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- os documentos ----------

/** Texto de uma linha: escapa e desenha `código`, **forte** e os ids de item (com o link para a página deles). */
export function emLinha(texto, ids = null) {
  let h = esc(texto).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  if (ids) h = h.replace(/\b([A-Z]{2,3}-\d{1,5})\b(?![^<]*<\/code>)/g, (m) => (ids.has(m) ? `<a href="/item/${m}">${m}</a>` : m));
  return h;
}

/** Markdown do corpo de uma seção para HTML: parágrafos, listas (com caixa de marcar), tabelas, `###` e blocos de
 *  código. O que não reconhece vira parágrafo: nunca falha. */
export function mdParaHtml(texto, ids = null) {
  const ls = String(texto ?? "").replace(/<!--[\s\S]*?-->/g, "").split("\n"), out = [];
  let i = 0;
  while (i < ls.length) {
    const l = ls[i];
    if (!l.trim()) { i++; continue; }
    if (l.trim().startsWith("```")) {
      const b = [];
      for (i++; i < ls.length && !ls[i].trim().startsWith("```"); i++) b.push(ls[i]);
      i++; out.push(`<pre>${esc(b.join("\n"))}</pre>`); continue;
    }
    if (/^#{3,}\s/.test(l)) { out.push(`<h3>${emLinha(l.replace(/^#+\s*/, ""), ids)}</h3>`); i++; continue; }
    if (l.trim().startsWith("|") && /^\s*\|[\s:|-]+\|\s*$/.test(ls[i + 1] ?? "")) {
      const cab = celulas(l), linhas = [];
      for (i += 2; i < ls.length && ls[i].trim().startsWith("|"); i++) linhas.push(celulas(ls[i]));
      out.push(linhas.length ? `<table><thead><tr>${cab.map((c) => `<th>${emLinha(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map((r) => `<tr>${r.map((c) => `<td>${emLinha(c, ids)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : "");
      continue;
    }
    if (/^\s*[-*]\s/.test(l)) {
      const itens = [];
      for (; i < ls.length && (/^\s*[-*]\s/.test(ls[i]) || (/^\s{2,}\S/.test(ls[i]) && itens.length)); i++) {
        if (/^\s*[-*]\s/.test(ls[i])) itens.push(ls[i].replace(/^\s*[-*]\s+/, "")); else itens[itens.length - 1] += " " + ls[i].trim();
      }
      if (itens.every((x) => /^\[[ xX]\]\s/.test(x))) out.push(`<ul class="dor">${itens.map((x) => { const ok = /^\[[xX]\]/.test(x); return `<li class="${ok ? "ok" : ""}"><span class="cx">${ok ? CERTO : ""}</span><span>${emLinha(x.slice(4), ids)}</span></li>`; }).join("")}</ul>`);
      else out.push(`<ul>${itens.map((x) => `<li>${emLinha(x, ids)}</li>`).join("")}</ul>`);
      continue;
    }
    const p = [];
    for (; i < ls.length && ls[i].trim() && !/^\s*[-*]\s/.test(ls[i]) && !ls[i].trim().startsWith("|") && !/^#{3,}\s/.test(ls[i]) && !ls[i].trim().startsWith("```"); i++) p.push(ls[i].trim());
    out.push(`<p>${p.map((x) => emLinha(x, ids)).join("<br>")}</p>`);
  }
  return out.join("\n");
}

/** Um documento do Sabiá (ficha, pitch, PRD, registro): o título, os campos do cabeçalho (`**Campo:** valor`), o
 *  Aprovado e as seções `##`. → { titulo, campos, aprovado, secoes: [{ titulo, texto }] }. */
export function lerDocumento(texto) {
  const ls = String(texto ?? "").split("\n"), secoes = [], campos = {};
  let titulo = null, atual = null;
  for (const l of ls) {
    if (!titulo && !atual && /^#\s/.test(l)) { titulo = l.replace(/^#\s*/, "").trim(); continue; }
    if (/^##\s/.test(l)) { atual = { titulo: l.replace(/^##\s*/, "").trim(), linhas: [] }; secoes.push(atual); continue; }
    if (atual) atual.linhas.push(l);
    else for (const m of l.matchAll(/\*\*([^*:]+):\*\*\s*([^·]*?)(?=\s*·\s*\*\*|\s*·\s*$|$)/g)) campos[m[1].trim()] = m[2].trim();
  }
  // o Aprovado é `<usuario> · AAAA-MM-DD[ · anuência de <usuario>]`: o campo acima para no primeiro `·`
  let aprovado;
  const ap = ls.find((l) => /^\*\*Aprovado:\*\*/.test(l));
  if (ap !== undefined) {
    const [usuario, data, resto] = ap.replace(/^\*\*Aprovado:\*\*\s*/, "").split(" · ").map((x) => x.trim());
    aprovado = !semValor(usuario) && ehData(data) ? { usuario, data, anuencia: resto?.match(/anuência de (\S+)/)?.[1] ?? null } : null;
    delete campos.Aprovado;
  }
  return { titulo, campos, aprovado, secoes: secoes.map((s) => ({ titulo: s.titulo, texto: s.linhas.join("\n").replace(/<!--[\s\S]*?-->/g, "").trim() })) };
}

/** A ficha da fatia e do bug: o documento e, lidos das seções, as regras, os cenários, o Em aberto, as Decisões e a
 *  DoR. Seção fora do template fica só como texto. */
export function lerFicha(texto) {
  const doc = lerDocumento(texto), sec = (t) => doc.secoes.find((s) => s.titulo.toLowerCase() === t.toLowerCase())?.texto ?? "";
  const regras = sec("Regras").split("\n").map((l) => l.match(/^\s*[-*]\s*(R\d+)\s*·\s*(.*?)(?:\s*·\s*fonte:\s*(.*))?$/)).filter(Boolean).map((m) => ({ n: m[1], texto: m[2].trim(), fonte: m[3]?.trim() ?? null }));
  const cenarios = [];
  for (const l of sec("Cenários").split("\n")) {
    const c = l.match(/^\*\*(CT-\d+)\s*·\s*(.*?)\*\*\s*$/);
    if (c) { cenarios.push({ n: c[1], titulo: c[2].trim(), dado: null, quando: null, entao: null }); continue; }
    const atual = cenarios.at(-1), p = l.match(/^\s*(Dado|Quando|Então|E)\s+(.*)$/);
    if (!atual || !p) continue;
    const k = { Dado: "dado", Quando: "quando", "Então": "entao" }[p[1]] ?? atual._ultimo;
    if (!k) continue;
    atual[k] = atual[k] ? `${atual[k]} e ${p[2].trim()}` : p[2].trim();
    Object.defineProperty(atual, "_ultimo", { value: k, enumerable: false, writable: true });
  }
  const dor = sec("DoR").split("\n").map((l) => l.match(/^\s*[-*]\s*\[([ xX])\]\s*(.*)$/)).filter(Boolean).map((m) => ({ ok: m[1] !== " ", texto: m[2].trim() }));
  return { ...doc, regras, cenarios, em_aberto: tabelaDe(sec("Em aberto"), "Pergunta"), decisoes: tabelaDe(sec("Decisões"), "D-nn"), dor };
}

const tabelaDe = (texto, coluna) => tabela(texto, coluna).filter((l) => !semValor(l[coluna]));

/** Os documentos do item, lidos da pasta do projeto: a ficha (fatia e bug), o pitch e o PRD (épico) ou o registro
 *  (sustentação). → [{ tipo, nome, arquivo, ...lerFicha }]. */
export function documentosDe(raiz, card) {
  const pref = card.id.toLowerCase() + "-", acha = (dir) => { const d = path.join(raiz, PLAN, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.toLowerCase().startsWith(pref)).sort()[0] ?? null : null; };
  const ler = (tipo, nome, rel) => { const f = path.join(raiz, PLAN, rel); return fs.existsSync(f) ? [{ tipo, nome, arquivo: `${PLAN}/${rel}`, ...lerFicha(fs.readFileSync(f, "utf8")) }] : []; };
  if (card.tipo === "épico") { const d = acha("epicos"); return d ? [...ler("pitch", "Pitch", `epicos/${d}/pitch.md`), ...ler("prd", "PRD", `epicos/${d}/prd.md`)] : []; }
  if (card.tipo === "sustentação") { const f = acha("sustentacao"); return f ? ler("registro", "Registro", `sustentacao/${f}`) : []; }
  const f = acha("fatias");
  return f ? ler("ficha", "Ficha", `fatias/${f}`) : [];
}

// ---------- a timeline ----------

/** Quem fez cada etapa do item e quando, lido da `obs` (`cadastro | triagem | refinamento por <usuario> em
 *  AAAA-MM-DD`). → { cadastro, triagem, refinamento }, cada um { quem, data } ou nulo. */
export function rastroDe(obs) {
  const r = { cadastro: null, triagem: null, refinamento: null };
  for (const o of String(obs ?? "").split(" · ")) { const m = o.trim().match(/^(cadastro|triagem|refinamento) por (.+) em (\d{4}-\d{2}-\d{2})$/); if (m) r[m[1]] = { quem: m[2].trim(), data: m[3] }; }
  return r;
}

/** A história do item, só com o que o projeto guarda: o backlog (cadastro, impedimentos, conclusão, a `obs`), as
 *  linhas das sprints (início e fim de cada tarefa), a Review, o Aprovado e as Decisões dos documentos e a Atividade
 *  do registro. Só datas, sem hora. → [{ data, eventos: [{ quem, texto, nota, fonte }] }], do dia mais novo para o
 *  mais antigo; `quem` nulo é o sistema. */
export function timelineDe({ linha, card, sprints, documentos }) {
  const evs = [], ev = (data, quem, texto, fonte, nota = null) => { if (ehData(data)) evs.push({ data, quem: semValor(quem) ? null : quem, texto, fonte, nota, n: evs.length }); };
  const obs = (linha.obs ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
  const origem = obs.filter((o) => /^(origem|veio de)\s/.test(o)).join(" · ") || null;
  // o cadastro é de quem cadastrou (a `obs`); sem a anotação, vale o relator, que é quem pediu
  const rastro = rastroDe(linha.obs), pediu = rastro.cadastro && !semValor(linha.relator) && linha.relator !== rastro.cadastro.quem ? `pedido por ${linha.relator}` : null;
  ev(rastro.cadastro?.data ?? linha.entrou_em, rastro.cadastro?.quem ?? linha.relator, "cadastrou o item no backlog", "backlog.md", [pediu, origem].filter(Boolean).join(" · ") || null);
  if (rastro.triagem) ev(rastro.triagem.data, rastro.triagem.quem, "fez a **triagem** do item", "backlog.md");
  if (rastro.refinamento) ev(rastro.refinamento.data, rastro.refinamento.quem, "fez o **refinamento** do item", "backlog.md");
  for (const o of obs) {
    let m;
    if ((m = o.match(/^impedid[ao] (\d{4}-\d{2}-\d{2}|\?) a (\d{4}-\d{2}-\d{2})(?::\s*(.*))?$/))) {
      ev(m[1], null, "item **impedido**", "backlog.md", m[3] ?? null);
      ev(m[2], null, "item **liberado**", "backlog.md");
    } else if ((m = o.match(/^saiu da (.+?) em (\d{4}-\d{2}-\d{2})(?:\s*\((.*)\))?$/))) ev(m[2], null, `saiu da **${m[1]}**`, "backlog.md", m[3] ?? null);
  }
  const mv = card.motivo;
  if (mv?.desde) ev(mv.desde, null, card.status === "impedida" ? "item **impedido**" : "item **cancelado**", "backlog.md", [mv.texto, mv.por && `por ${mv.por}`, mv.ate && `até ${dataBr(mv.ate)}`].filter(Boolean).join(" · ") || null);
  for (const sp of [...sprints].reverse()) {
    const arq = path.basename(sp.arquivo ?? "sprint.md"), minhas = sp.itens.filter((x) => x.Item === card.id);
    for (const x of minhas) {
      const quem = semValor(x["Responsável"]) ? null : x["Responsável"], tarefa = semValor(x.Tarefas) ? null : x.Tarefas;
      ev(x.iniciada_em, quem, `iniciou a **${x.Trabalho}**`, arq, [sp.chave, tarefa].filter(Boolean).join(" · "));
      if (ehData(x.concluida_em)) ev(x.concluida_em, quem, `concluiu a **${x.Trabalho}**${ehData(x.iniciada_em) ? ` · ${plural(dias(x.iniciada_em, x.concluida_em), "dia", "dias")}` : ""}`, arq, sp.chave);
    }
    for (const r of sp.review ?? []) if (r.id === card.id) ev(sp.fim, null, `review da **${sp.chave}**: ${r.texto}`, arq);
  }
  for (const d of documentos) {
    const nome = { ficha: "a ficha", pitch: "o pitch", prd: "o PRD", registro: "o registro" }[d.tipo], arq = path.basename(d.arquivo);
    if (d.aprovado) ev(d.aprovado.data, d.aprovado.usuario, `aprovou ${nome}`, arq, d.aprovado.anuencia ? `anuência de ${d.aprovado.anuencia}` : null);
    for (const x of d.decisoes) ev(x.Quando, (x.Quem ?? "").replace(/\s*\(.*\)\s*$/, ""), `decidiu **${x["D-nn"]}**: ${x["Decisão"] ?? ""}`, arq, semValor(x["Por quê"]) ? null : x["Por quê"]);
    if (d.tipo === "registro") for (const l of (d.secoes.find((s) => s.titulo === "Atividade")?.texto ?? "").split("\n")) {
      const m = l.match(/^\s*[-*]\s*(\d{4}-\d{2}-\d{2})\s*·\s*(.*)$/);
      if (m) ev(m[1], null, m[2].replace(/\s*·\s*próximo:.*$/, ""), arq, m[2].match(/próximo:\s*(.*)$/)?.[1]?.replace(/^—$/, "") || null);
    }
  }
  if (ehData(linha.concluida_em)) ev(linha.concluida_em, null, `item **concluído**${card.lead_time_dias != null ? ` · lead time ${plural(card.lead_time_dias, "dia", "dias")}` : ""}`, "backlog.md");
  const porDia = new Map();
  for (const e of evs.sort((a, b) => b.data.localeCompare(a.data) || b.n - a.n)) { if (!porDia.has(e.data)) porDia.set(e.data, []); porDia.get(e.data).push({ quem: e.quem, texto: e.texto, nota: e.nota, fonte: e.fonte }); }
  return [...porDia].map(([data, eventos]) => ({ data, eventos }));
}

/** As linhas da Review de uma sprint que falam de um item: `- <id> · <feedback>` (o "sem feedback" não conta). */
function reviewDe(texto) {
  const i = texto.indexOf("\n## Review");
  if (i < 0) return [];
  const fim = texto.indexOf("\n## ", i + 4);
  return texto.slice(i, fim < 0 ? undefined : fim).split("\n").map((l) => l.match(/^-\s+([A-Z]{2,3}-\d+)\s+·\s+(.*)$/)).filter((m) => m && !/^sem feedback/i.test(m[2])).map((m) => ({ id: m[1], texto: m[2].trim() }));
}

// ---------- os dados da página ----------

/** Os dados da página do item. Nulo se o id não é de um item do backlog. `terminal` é o resultado do `detectarPty`,
 *  `clis` o do `clisDoProjeto`, `sessao` a sessão de terminal que o item já tem. */
export function itemDoProjeto({ projeto = ".", id, exec, agora = new Date(), usuario = null, local = true, terminal = null, clis = [], sessao = null, gravacao = null }) {
  if (!ID_ITEM.test(id ?? "")) return null;
  const raiz = path.resolve(projeto), st = statusDoProjeto({ projeto: raiz, exec, agora, usuario });
  const card = st.quadro.itens.find((c) => c.id === id);
  const linha = tabela(fs.readFileSync(path.join(raiz, PLAN, "backlog.md"), "utf8"), "id").find((l) => l.id === id);
  if (!card || !linha) return null;
  const hoje = agora.toISOString().slice(0, 10);
  let membros = [];
  try { membros = JSON.parse(fs.readFileSync(path.join(raiz, PLAN, "equipe.json"), "utf8")).membros.filter((m) => m.ativo !== false && m.usuario).map((m) => ({ usuario: m.usuario, nome: m.nome ?? m.usuario, produto: m.produto === true, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true })); } catch { /* sem equipe */ }
  const sprints = sprintsDe(raiz, hoje).map((sp) => ({ ...sp, review: reviewDe(fs.readFileSync(path.join(raiz, sp.arquivo), "utf8")) }));
  const tarefas = st.quadro.sprints.flatMap((sp) => sp.itens.filter((x) => x.id === id).map((x) => ({ ...x, sprint: sp.chave, aberta: sp.aberta })));
  const emCurso = tarefas.find((t) => t.iniciada_em && !t.concluida_em && t.responsavel) ?? null;
  const documentos = documentosDe(raiz, card);
  const prd = documentos.find((d) => d.tipo === "prd");
  const mrAberto = st.mrs_aguardando.itens.find((m) => (m.branch ?? "").toLowerCase() === id.toLowerCase());
  // a branch da pasta do projeto: fora da base, o quadro lê o estado dela e deixa de gravar
  const git = (...a) => { try { const r = exec("git", ["-C", raiz, ...a]); return r.status === 0 ? String(r.stdout ?? "").trim() : null; } catch { return null; } };
  let base = null;
  try { base = JSON.parse(fs.readFileSync(path.join(raiz, ".sabia/config/agentes.json"), "utf8")).branch_base ?? null; } catch { /* sem agentes.json */ }
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  const pasta = { branch, base, na_base: !base || !branch || branch === base };
  const term = local ? { disponivel: false, motivo: "nao-verificado", ...terminal } : { disponivel: false, motivo: "rede" };
  const ctx = { local, usuario, membros, tarefas, autor_mr: mrAberto?.autor ?? null, prd_aprovado: Boolean(prd?.aprovado), terminal: term, clis, gravacao };
  const passo = proximoPasso(card, ctx);
  // as ações sem agente que o item aceita agora (as do quadro), com o motivo das que estão desligadas
  const mesclados = Object.fromEntries(st.quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado]));
  const transicoes = local && usuario ? transicoesDe(raiz, card, { usuario, agora, mesclados }) : [];
  // o comando de cada CLI e modo, para a página mostrar antes de abrir e para copiar sem o terminal
  for (const p of [passo, ...passo.alternativas]) {
    p.comandos = {};
    if (p.fluxo) for (const c of clis) if (c.comando && c.agentes.includes(p.agente)) p.comandos[c.id] = Object.fromEntries(MODOS.map((m) => [m, comandoDe({ cli: c.id, modo: m, agente: p.agente, prompt: p.prompt }).mostra]));
  }
  return {
    versao: 1, sabia: st.sabia, projeto: st.projeto, gerado_em: st.gerado_em, usuario, local,
    item: { ...card, relator: semValor(linha.relator) ? null : linha.relator, obs: semValor(linha.obs) ? null : linha.obs },
    sprint: st.sprint, tarefas, em_curso: emCurso, pasta,
    filhas: st.quadro.itens.filter((c) => c.pai === id).map((c) => ({ id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, coluna: c.coluna, responsavel: c.responsavel })),
    pai: card.pai ? (({ id: i, titulo }) => ({ id: i, titulo }))(st.quadro.itens.find((c) => c.id === card.pai) ?? { id: card.pai, titulo: null }) : null,
    colunas: { ...Object.fromEntries(st.quadro.colunas.map((c) => [c.id, c.nome])), ...SITUACOES }, grupo: st.quadro.grupo,
    documentos, timeline: timelineDe({ linha, card, sprints, documentos }), passo, transicoes,
    epicos: st.quadro.itens.filter((c) => c.tipo === "épico" && !["concluido", "cancelado"].includes(c.status)).map((c) => ({ id: c.id, titulo: c.titulo })),
    trabalho: trabalhoNaSprint({ tipo: card.tipo, status: card.status }),
    clis: clis.map((c) => ({ id: c.id, nome: c.nome, comando: Boolean(c.comando), agentes: c.agentes })),
    modos: { lista: MODOS, padrao: MODO_PADRAO, escolher: ESCOLHER_MODO },
    terminal: { ...term, sessao }, gravacao, pessoas: st.quadro.pessoas, ids: st.quadro.itens.map((c) => c.id),
  };
}

// ---------- a página ----------

export const CSS_ITEM = `
/* a página do item: uma coluna de leitura (o documento numa folha só, ou a timeline) com a barra de fatos ao lado,
   o próximo passo no cabeçalho e o terminal embaixo; tudo alinhado a um contêiner centralizado */
:root{--item-max:1560px;--item-lado:max(20px,calc((100% - var(--item-max))/2));--fio:color-mix(in srgb,var(--muted) 20%,transparent)}
.top,.rodape,.faixa,.faixa-rede,.item-cab,.item-corpo,.term-cab{padding-left:var(--item-lado);padding-right:var(--item-lado)}
.top .onde a{color:inherit;text-decoration:none}
.top .onde a:hover{text-decoration:underline}
.cartao a.id,.lista a.id{color:inherit;text-decoration:none}
.cartao a.id:hover,.lista a.id:hover{text-decoration:underline}
.i{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.rot{font:600 12px/16px var(--body);letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}

/* o cabeçalho: à esquerda o que é o item (tipo, id, situação, título, o que pede atenção); à direita o próximo passo */
.item-cab{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);gap:8px 40px;align-items:start;padding-top:6px;padding-bottom:20px;border-bottom:1px solid var(--fio)}
.item-o-que{min-width:0;display:grid;gap:8px;justify-items:start}
.migalha{display:flex;align-items:center;gap:6px;font-size:13px}
.migalha a{display:inline-flex;align-items:center;gap:4px;color:var(--muted);text-decoration:none;font-weight:500}
.migalha a:hover{color:var(--title)}
.ident{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:13px;line-height:20px}
.ident .id{font:600 14px/20px var(--mono);color:var(--title)}
.selo{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;background:var(--suave);font:600 12px/1 var(--body);color:var(--title);white-space:nowrap}
.selo.tipo{background:color-mix(in srgb,var(--tipo) 20%,var(--pagina));color:color-mix(in srgb,var(--tipo) 62%,var(--title))}
.selo.tipo i{width:9px;height:9px;border-radius:3px;background:var(--tipo)}
.selo.situ-g{background:color-mix(in srgb,var(--brand) 18%,var(--pagina))}
.selo.situ-g.imp{background:color-mix(in srgb,var(--critico) 16%,var(--pagina));color:color-mix(in srgb,var(--critico) 70%,var(--title))}
.item-cab h1{font-size:clamp(22px,1.1vw + 14px,32px);line-height:1.2;letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere}
.impedimento{display:flex;align-items:baseline;gap:8px;font-size:15px;line-height:22px;color:var(--ink)}
.impedimento b{color:var(--title);font-weight:600}
.item-avisos{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;color:var(--title)}
.item-avisos li{display:inline-flex;align-items:baseline;gap:6px}
.acao{display:grid;justify-items:end;gap:8px;max-width:440px;padding-top:26px}
.acao .linha{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:8px}
.btn.grande{height:44px;padding:0 20px;font-size:15px;border-radius:8px;display:inline-flex;align-items:center;gap:8px}
.btn.grande .i{fill:currentColor;stroke:none}
.btn[disabled]{cursor:not-allowed;background:var(--suave);color:var(--muted);font-weight:500}
.btn.icone{width:44px;height:44px;padding:0;border-radius:8px;display:grid;place-items:center}
.btn.icone .i{fill:currentColor;stroke:none}
.passo{font-size:14px;line-height:20px;color:var(--ink);text-align:right;text-wrap:balance}
.sem-agente{display:grid;justify-items:end;gap:8px;width:100%;margin-top:6px;padding-top:12px;border-top:1px solid var(--fio)}
.sem-agente .passo{font-size:13px;line-height:18px;color:var(--muted)}
.sem-agente .passo b{font-weight:600;color:var(--ink)}
.habilitar{font-size:13px;font-weight:500;background:none;border:0;padding:0;color:var(--blue);cursor:pointer;text-decoration:underline}
#alternativas{padding:6px;border:0;border-radius:var(--r);background:var(--card);box-shadow:var(--overlay);min-width:260px}
#alternativas button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 10px;border-radius:var(--r-sm);font:500 14px/20px var(--body);color:var(--title)}
#alternativas button:hover:not([disabled]){background:var(--suave)}
#alternativas button[disabled]{color:var(--muted);cursor:not-allowed}
#alternativas button span{display:block;font-weight:400;font-size:13px;line-height:18px;color:var(--muted)}

.faixa{padding-top:6px;padding-bottom:6px;font-size:13px;color:var(--title);background:var(--suave)}
.faixa.branch{background:color-mix(in srgb,var(--atencao) 24%,var(--pagina))}

/* o corpo: a leitura à esquerda, os fatos à direita */
.item-corpo{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 360px;column-gap:40px;background:var(--mesa)}
.item-principal{min-width:0;overflow-y:auto;padding:16px 4px 28px 0}
.item-principal>.seg{margin-bottom:14px}
.item-principal>.seg button{padding:6px 16px;font-size:14px}
.painel{display:grid;gap:14px}
.painel>h2{font-size:17px;line-height:24px;margin-top:8px}
.painel>h2:first-child{margin-top:0}
.vazio{color:var(--muted);font-size:14px}

/* o documento é uma folha só: a faixa do Aprovado em cima, as seções separadas por um fio, com o nome da seção numa
   coluna à esquerda; as seções vazias viram uma linha no fim */
.doc{border-radius:var(--r);background:var(--card);box-shadow:var(--sombra);min-width:0}
.doc>.vazio{padding:16px 24px}
.doc-topo{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;padding:12px 24px;font-size:14px;line-height:20px;color:var(--ink);border-bottom:1px solid var(--fio)}
.doc-topo b{color:var(--title);font-weight:600}
.doc-topo .selo.ok{background:color-mix(in srgb,var(--brand) 18%,var(--card))}
.doc-topo .campos{display:flex;flex-wrap:wrap;gap:4px 16px}
.doc-topo .arq{margin-left:auto;font:500 12px/18px var(--mono);color:var(--muted);overflow-wrap:anywhere}
.sec{display:grid;grid-template-columns:168px minmax(0,1fr);gap:4px 24px;padding:16px 24px;border-top:1px solid var(--fio)}
.doc-topo+.sec,.sec:first-child{border-top:0}
.sec>h2{font-size:14px;line-height:23px;color:var(--title)}
.sec-c{min-width:0;max-width:86ch;font-size:15px;line-height:23px;color:var(--ink)}
.sec-c h3{font-size:15px;line-height:23px;margin:10px 0 2px}
.sec-c p+p{margin-top:8px}
.sec-c ul{margin:0;padding-left:18px}
.sec-c li+li{margin-top:2px}
.sec-c pre{margin:8px 0;padding:10px 12px;border-radius:var(--r-sm);background:var(--suave);font:400 13px/19px var(--mono);overflow-x:auto}
.sec-c:has(table){max-width:none;overflow-x:auto}
.sec-c table{font-size:14px;width:100%;border-collapse:collapse}
.sec-c th{padding:0 12px 6px 0;text-align:left;font:600 12px/18px var(--body);color:var(--muted)}
.sec-c td{padding:7px 12px 7px 0;border-top:1px solid var(--fio);vertical-align:top}
.doc-vazias{padding:12px 24px;border-top:1px solid var(--fio);font-size:13px;line-height:19px;color:var(--muted)}
.regra{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:baseline;padding:6px 0;border-top:1px solid var(--fio)}
.regra:first-child{border-top:0;padding-top:0}
.regra .n,.ct .n{font:600 12px/18px var(--mono);color:var(--muted)}
.regra .fonte{font-size:12px;color:var(--muted);white-space:nowrap}
.ct{padding:10px 0;border-top:1px solid var(--fio)}
.ct:first-child{border-top:0;padding-top:0}
.ct h3{margin:0 0 2px;display:flex;gap:10px;align-items:baseline}
.ct p{margin:0!important}
.ct p b{color:var(--title);font-weight:600}
.dor{list-style:none!important;padding:0!important;display:grid;gap:4px}
.dor li{display:flex;gap:8px;align-items:baseline;font-size:14px;line-height:20px}
.dor .cx{flex:none;width:14px;height:14px;border-radius:4px;background:var(--suave);transform:translateY(2px);display:grid;place-items:center;color:var(--card)}
.dor .ok .cx{background:var(--brand)}
.dor .cx svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.dor li:not(.ok){color:var(--muted)}
.filhas{list-style:none!important;margin:0;padding:4px 24px!important}
.filhas li{display:flex;gap:12px;align-items:baseline;padding:10px 0;border-top:1px solid var(--fio);font-size:15px;line-height:22px;color:var(--title)}
.filhas li:first-child{border-top:0}
.filhas a{flex:none;min-width:58px;font:600 13px/22px var(--mono)}
.filhas span{margin-left:auto;padding-left:12px;color:var(--muted);white-space:nowrap;font-size:14px}

/* a timeline: uma folha, o dia numa coluna à esquerda e os fatos dele num trilho; à direita, de onde o fato foi lido */
.tl{--tipo:var(--muted);border-radius:var(--r);background:var(--card);box-shadow:var(--sombra);padding:4px 24px}
.tl>.vazio{padding:12px 0}
.tl section{display:grid;grid-template-columns:128px minmax(0,1fr);gap:0 16px;padding:16px 0;border-top:1px solid var(--fio)}
.tl section:first-child{border-top:0}
.tl h2{font:600 15px/28px var(--display);color:var(--title);font-variant-numeric:tabular-nums}
.tl h2 span{display:block;font:400 13px/16px var(--body);color:var(--muted)}
.tl ol{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.tl li{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:12px;align-items:start;font-size:15px;line-height:22px;color:var(--ink)}
.tl li>div{padding-top:3px}
.tl li+li::before{content:"";position:absolute;left:13px;top:-14px;height:14px;width:2px;background:var(--fio)}
.av{flex:none;display:grid;place-items:center;width:28px;height:28px;min-width:28px;aspect-ratio:1;border-radius:50%;background:var(--suave);color:var(--title);font:600 11px/1 var(--display);font-style:normal}
.av.sis{background:none;box-shadow:inset 0 0 0 2px var(--fio);color:var(--muted)}
.av.sis::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--brand)}
.tl li b{color:var(--title);font-weight:600}
.tl .nota{display:block;color:var(--muted);font-size:14px;line-height:20px;margin-top:1px}
.tl .fonte{padding-top:5px;font:500 12px/18px var(--mono);color:var(--muted);white-space:nowrap}

/* a barra: fatos do item, sem caixas; cada grupo é um título e os pares rótulo → valor numa grade só */
.item-barra{--tipo:var(--muted);overflow-y:auto;padding:22px 0 28px;display:grid;align-content:start}
.bloco-b{padding:16px 0;border-top:1px solid var(--fio)}
.bloco-b:first-child{border-top:0;padding-top:0}
.bloco-b h2{font:600 12px/16px var(--body);letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:10px}
.bloco-b dl{margin:0;display:grid;grid-template-columns:132px minmax(0,1fr);gap:6px 12px;font-size:14px;line-height:20px;font-variant-numeric:tabular-nums}
.bloco-b dt{color:var(--muted)}
.bloco-b dd{margin:0;color:var(--title);font-weight:500;overflow-wrap:anywhere}
.comanda{display:flex;align-items:flex-start;gap:12px}
.comanda .av{width:40px;height:40px;min-width:40px;font-size:14px;background:var(--card);box-shadow:var(--sombra)}
.comanda>div{min-width:0}
.comanda strong{display:block;font:600 17px/22px var(--display);color:var(--title)}
.comanda span{display:block;font-size:14px;line-height:20px;color:var(--muted)}
.tarefa{display:grid;grid-template-columns:132px minmax(0,1fr);gap:0 12px;padding:8px 0;border-top:1px solid var(--fio);font-size:14px;line-height:20px}
.tarefa:first-of-type{border-top:0;padding-top:0}
.tarefa:last-child{padding-bottom:0}
.tarefa b{grid-row:span 2;color:var(--title);font-weight:600}
.tarefa span{color:var(--ink);font-variant-numeric:tabular-nums;min-width:0}
.tarefa span+span{color:var(--muted)}
.tarefa.curso b::after{content:"em curso";display:block;width:max-content;margin-top:3px;padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--brand) 18%,var(--mesa));font:500 11px/16px var(--body);color:var(--title)}

/* o terminal: sem sessão aberta é uma linha discreta da página; aberto, um painel escuro com a barra dos botões */
.term{flex:none;display:flex;flex-direction:column;height:36dvh;min-height:220px;background:#04202C;color:#D5E3E8}
[data-modo="escuro"] .term{background:#0D0E0F}
.term-cab{flex:none;display:flex;align-items:center;gap:10px;padding-top:7px;padding-bottom:7px;font-size:13px;line-height:18px;color:#A9C0C8;background:rgba(255,255,255,.06)}
.term-cab b{color:#fff;font-weight:600}
.term-cab .ponto{background:#4CD08A}
.term-cab .ponto.parado{background:#8A9BA1}
.term-cab .esp{margin-left:auto;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.term-cab button{height:28px;padding:0 12px;border:0;border-radius:var(--r-sm);background:rgba(255,255,255,.12);color:#fff;font:500 13px/1 var(--body)}
.term-cab button:hover{background:rgba(255,255,255,.2)}
.term-tela{flex:1;min-height:0;padding:10px var(--item-lado);overflow:hidden}
.term-tela .xterm{height:100%}
.term.recolhido{height:auto;min-height:0;background:var(--pagina);color:var(--muted)}
.term.recolhido .term-tela{display:none}
.term.recolhido .term-cab{background:none;color:var(--muted);border-top:1px solid var(--fio)}
.term.recolhido .term-cab b{color:var(--title)}
.term.recolhido .term-cab button{background:var(--suave);color:var(--title)}
.term.recolhido .term-cab button:hover{background:var(--suave-h)}
.term.expandido{position:fixed;inset:0;z-index:8;height:auto;min-height:0}
.term.expandido .term-cab,.term.expandido .term-tela{padding-left:16px;padding-right:12px}

/* os diálogos da página (disparo, como habilitar o terminal, liberar): largos e legíveis num monitor Full HD */
dialog{width:min(680px,calc(100vw - 48px));border-radius:16px}
dialog form{gap:20px;padding:28px 32px 24px}
dialog .cab-d{display:grid;gap:6px}
dialog .cab-d .rot{color:var(--muted)}
dialog h2{font:600 24px/30px var(--display);letter-spacing:-.01em;color:var(--title);text-wrap:balance}
dialog .sub{margin:0;font-size:15px;line-height:22px;color:var(--ink)}
dialog .sub .id{font:600 14px/22px var(--mono);color:var(--title)}
dialog .sub .cabe{display:block;color:var(--muted)}
dialog p{font-size:15px;line-height:22px}
dialog .nota{font-size:14px;line-height:21px;color:var(--muted)}
dialog .nota a{color:var(--blue);font-weight:500}
dialog .erro{font-size:14px;line-height:20px}
dialog .botoes{gap:10px;margin-top:0;padding-top:20px;border-top:1px solid var(--fio)}
dialog .botoes .btn{height:42px;padding:0 20px;font-size:15px;border-radius:8px;display:inline-flex;align-items:center;gap:8px}
dialog .botoes .btn.pri .i{width:16px;height:16px;fill:currentColor;stroke:none}
dialog fieldset{border:0;margin:0;padding:0;display:grid;gap:10px;min-width:0}
dialog legend{padding:0;margin-bottom:10px}
/* a escolha da CLI: um cartão por CLI, lado a lado */
dialog .cli{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
dialog .cli label{position:relative;display:grid;gap:2px;padding:16px 48px 16px 18px;border-radius:12px;background:var(--suave);box-shadow:inset 0 0 0 1px var(--fio);cursor:pointer;font-weight:400}
dialog .cli label:hover{background:var(--suave-h)}
dialog .cli input{position:absolute;opacity:0;pointer-events:none}
dialog .cli b{font:600 18px/24px var(--display);color:var(--title)}
dialog .cli span{font-size:14px;line-height:20px;color:var(--muted)}
dialog .cli i{position:absolute;top:18px;right:18px;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--muted) 60%,transparent)}
dialog .cli label:has(input:checked){background:color-mix(in srgb,var(--blue) 10%,var(--card));box-shadow:inset 0 0 0 2px var(--blue)}
dialog .cli label:has(input:checked) i{box-shadow:inset 0 0 0 6px var(--blue)}
dialog .cli label:has(input:focus-visible){outline:2px solid var(--blue);outline-offset:3px}
/* o comando: um bloco escuro de terminal, com o copiar na barra */
dialog .comando{border-radius:12px;background:#04202C;color:#D5E3E8;overflow:hidden}
[data-modo="escuro"] dialog .comando{background:#0D0E0F;box-shadow:inset 0 0 0 1px var(--fio)}
dialog .comando-cab{display:flex;align-items:center;gap:8px;padding:7px 8px 7px 16px;font:500 13px/18px var(--body);color:#A9C0C8;background:rgba(255,255,255,.06)}
dialog .comando-cab button{margin-left:auto;height:30px;padding:0 12px;border:0;border-radius:6px;background:rgba(255,255,255,.12);color:#fff;font:500 13px/1 var(--body);display:inline-flex;align-items:center;gap:6px}
dialog .comando-cab button:hover{background:rgba(255,255,255,.2)}
dialog .comando-cab .i{width:15px;height:15px}
dialog .comando pre{margin:0;padding:14px 16px 16px;font:500 15px/23px var(--mono);color:#fff;white-space:pre-wrap;overflow-wrap:anywhere}
dialog .comando pre::before{content:"$ ";color:#4CD08A}
/* o aviso: a troca de branch e o motivo de o terminal faltar */
dialog .alerta{display:grid;grid-template-columns:22px minmax(0,1fr);gap:2px 12px;padding:14px 18px;border-radius:12px;background:color-mix(in srgb,var(--atencao) 13%,var(--card));box-shadow:inset 4px 0 0 var(--atencao)}
dialog .alerta .i{grid-row:span 2;width:22px;height:22px;color:var(--atencao)}
dialog .alerta b{font:600 15px/22px var(--body);color:var(--title)}
dialog .alerta span{font-size:15px;line-height:22px;color:var(--ink);overflow-wrap:anywhere}
dialog .alerta code{font-size:14px}
/* os passos numerados do "como habilitar o terminal" */
dialog .passos{display:grid;margin:0;padding:0;list-style:none;counter-reset:passo}
dialog .passos li{counter-increment:passo;display:grid;grid-template-columns:34px minmax(0,1fr);gap:16px;padding:18px 0;border-top:1px solid var(--fio)}
dialog .passos li:first-child{padding-top:0;border-top:0}
dialog .passos li::before{content:counter(passo);display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--brand) 18%,var(--card));font:600 16px/1 var(--display);color:var(--title)}
dialog .passos li>div{display:grid;gap:8px;min-width:0;font-size:15px;line-height:22px;color:var(--ink)}
dialog .passos b{font:600 17px/24px var(--display);color:var(--title)}
dialog .passos .extra{font-size:14px;line-height:21px;color:var(--muted)}
dialog .passos .extra code{white-space:nowrap}

@media (max-width:1180px){.sec{grid-template-columns:minmax(0,1fr)}.tl section{grid-template-columns:minmax(0,1fr)}.tl h2{margin-bottom:8px}.tl h2 span{display:inline;margin-left:8px}}
@media (max-width:980px){
  .item-corpo{grid-template-columns:minmax(0,1fr);overflow-y:auto}
  .item-principal,.item-barra{overflow:visible}
  .item-principal{padding:14px 0 8px}
  .item-barra{padding:12px 0 24px}
  .item-cab{grid-template-columns:minmax(0,1fr)}
  .acao{justify-items:start;padding-top:4px}
  .acao .linha{justify-content:flex-start}
  .passo{text-align:left}
  .sem-agente{justify-items:start}
  .sec,.doc-topo,.doc-vazias{padding-left:16px;padding-right:16px}
  .tl{padding:4px 16px}
  .filhas{padding:4px 16px!important}
  .doc-topo .arq{margin-left:0}
  .tl .fonte{display:none}
  .term-cab{flex-wrap:wrap}
  .term-cab .esp{display:none}
}
`;

const svg = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const VOLTA = svg('<path d="m15 18-6-6 6-6"/>'), PONTOS = svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>');
const PLAY = svg('<path d="m7 5 12 7-12 7z"/>'), TERM = svg('<path d="m5 8 4 4-4 4M12 16h7"/>');
const MOTIVO_PTY = {
  "nao-encontrado": "O node-pty não foi achado nesta máquina (nem o @lydell/node-pty).", "falhou-ao-carregar": "O node-pty foi achado, mas não carregou.",
  "spawn-falhou": "O node-pty carregou, mas não conseguiu abrir um processo.", "sem-permissao": "O spawn-helper do node-pty não é executável, e o Sabiá não pôde corrigir.",
  "nao-verificado": "O terminal ainda não foi verificado.",
};

/** A página do item: HTML montado no servidor, com os dados em <script id="dados"> para o pouco que roda no navegador
 *  (abas, diálogos e o terminal). O xterm.js só entra quando o terminal está disponível. */
export function paginaItem(d, token = "") {
  const c = d.item, ids = new Set(d.ids), nome = (u) => d.pessoas[u] ?? u;
  const iniciais = (n) => String(n).split(/[.\s_-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "–";
  const av = (u) => (u ? `<i class="av" aria-hidden="true">${esc(iniciais(nome(u)))}</i>` : '<i class="av sis" aria-hidden="true"></i>');
  const ponto = (nv) => `<span class="ponto ${nv === "critico" ? "critico" : "atencao"}" role="img" aria-label="${nv === "critico" ? "Crítico" : "Atenção"}"></span>`;
  const situacao = c.status === "em-andamento" ? `${d.grupo} · ${d.colunas[c.coluna] ?? c.coluna}` : d.colunas[c.coluna] ?? c.coluna;
  const p = d.passo, temBotao = Boolean(p.fluxo || p.acao), term = d.terminal;
  const comTerminal = d.local && term.disponivel;

  // o cabeçalho: voltar, tipo, id, situação, título, avisos e, à direita, o botão do próximo passo com o dono
  const copiar = p.fluxo && p.dispara.motivo === "sem-terminal" && Object.keys(p.comandos).length;
  const quem = !temBotao ? "" : p.dispara.ok || !p.dispara.texto ? p.cabe.texto : /^Cabe a/.test(p.dispara.texto) ? p.dispara.texto : `${p.cabe.texto} ${p.dispara.texto}`;
  const m = c.status === "impedida" ? c.motivo : null;
  // as ações sem agente: as que valem como botão; as desligadas ficam à vista, com o motivo. Sem gravação, nenhuma vale
  const trs = d.transicoes.filter((t) => !(p.acao === "liberar" && t.tipo === "liberar")), grava = d.gravacao?.ok === true;
  const semAgente = !trs.length ? "" : `<div class="sem-agente"><span class="rot">Sem agente, pelo quadro</span><div class="linha">${trs.map((t) => `<button type="button" class="btn" data-transicao="${esc(t.tipo)}"${grava && t.ok ? "" : " disabled"}>${esc(t.rotulo)}</button>`).join("")}</div>${
    !grava ? `<p class="passo">O quadro não grava agora: ${esc(d.gravacao?.motivo ?? "sem permissão")}.</p>` : trs.filter((t) => !t.ok).map((t) => `<p class="passo"><b>${esc(t.rotulo)}:</b> ${esc(t.motivo)}.</p>`).join("")}</div>`;
  const impedimento = m ? `<p class="impedimento">${ponto("critico")}<span><b>Impedido${c.impedida_dias != null ? ` há ${plural(c.impedida_dias, "dia", "dias")}` : ""}:</b> ${esc(m.texto ?? "sem motivo registrado")}${m.por ? ` · por ${esc(m.por)}` : ""}${m.desde ? ` · desde ${dataBr(m.desde)}` : ""}${m.ate ? ` · previsão ${dataBr(m.ate)}` : ""}</span></p>` : "";
  const cab = `<section class="item-cab" data-tipo="${esc(c.tipo)}" aria-label="Item ${esc(c.id)}">
  <div class="item-o-que">
    <nav class="migalha" aria-label="Voltar"><a href="/">${VOLTA}Quadro</a></nav>
    <div class="ident"><span class="selo tipo"><i></i>${esc(c.tipo ?? "sem tipo")}</span><span class="id">${esc(c.id)}</span><span class="selo situ-g${m ? " imp" : ""}">${esc(situacao)}</span>${c.prioridade === "crítica" ? '<span class="selo">prioridade crítica</span>' : ""}</div>
    <h1>${c.titulo ? esc(c.titulo) : "sem título"}</h1>
    ${impedimento}
    ${c.avisos.length ? `<ul class="item-avisos" aria-label="Avisos">${c.avisos.map((a) => `<li>${ponto(a.nivel)}${esc(a.mensagem.replace(/\s*\((sa-[\w-]+\.[\w-]+)\)/g, ""))}</li>`).join("")}</ul>` : ""}
  </div>
  <div class="acao">
    <span class="rot">Próximo passo</span>
    ${temBotao ? `<div class="linha">${p.dispara.motivo === "sem-terminal" ? '<button type="button" class="habilitar" id="habilitar">Como habilitar o terminal</button>' : ""}${copiar ? '<button type="button" class="btn" id="copiar-cmd">Copiar o comando</button>' : ""}<button type="button" class="btn grande${p.dispara.ok ? " pri" : ""}" id="proximo" data-caso="${esc(p.caso)}"${p.fluxo ? ` data-fluxo="${esc(p.fluxo)}"` : ""}${p.dispara.ok ? "" : " disabled"}>${p.dispara.ok && p.fluxo ? PLAY : ""}${esc(p.rotulo)}</button>${p.alternativas.length ? `<button type="button" class="btn icone" id="outras" popovertarget="alternativas" aria-label="Outras ações">${PONTOS}</button>` : ""}</div>` : ""}
    <p class="passo">${temBotao ? `${esc(quem)}${p.acao ? " Grava pelo quadro, sem abrir o agente." : ""}` : esc(p.texto ?? "")}</p>
    ${semAgente}
  </div>
</section>
${p.alternativas.length ? `<div id="alternativas" popover role="menu" aria-label="Outras ações">${p.alternativas.map((a) => `<button type="button" role="menuitem" data-caso="${esc(a.caso)}" data-fluxo="${esc(a.fluxo ?? "")}"${a.dispara.ok ? "" : " disabled"}>${esc(a.rotulo)}<span>${esc(a.dispara.ok || !a.dispara.texto ? a.cabe?.texto ?? "" : /^Cabe a/.test(a.dispara.texto) ? a.dispara.texto : `${a.cabe?.texto ?? ""} ${a.dispara.texto}`)}</span></button>`).join("")}</div>` : ""}`;

  // os documentos
  // uma folha por documento: a faixa do Aprovado, as seções com conteúdo e, no fim, uma linha com as vazias
  const sec = (titulo, corpo) => `<section class="sec"><h2>${esc(titulo)}</h2><div class="sec-c">${corpo}</div></section>`;
  const secao = (doc, s) => {
    const t = s.titulo.toLowerCase();
    if (!s.texto) return null;
    if (t === "regras" && doc.regras.length) return sec(s.titulo, doc.regras.map((r) => `<div class="regra"><span class="n">${esc(r.n)}</span><span>${emLinha(r.texto, ids)}</span><span class="fonte">${r.fonte ? `fonte: ${esc(r.fonte)}` : ""}</span></div>`).join(""));
    if (t === "cenários" && doc.cenarios.length) return sec(s.titulo, doc.cenarios.map((x) => `<div class="ct"><h3><span class="n">${esc(x.n)}</span>${emLinha(x.titulo)}</h3>${[["Dado", x.dado], ["Quando", x.quando], ["Então", x.entao]].filter(([, v]) => v).map(([k, v]) => `<p><b>${k}</b> ${emLinha(v)}</p>`).join("")}</div>`).join(""));
    const h = mdParaHtml(s.texto, ids);
    return h ? sec(s.titulo, h) : null;
  };
  const documento = (doc) => {
    const ap = doc.aprovado, campos = Object.entries(doc.campos);
    const topo = `<span class="selo${ap ? " ok" : ""}">${ap ? "Aprovado" : ap === null ? "Sem aprovação" : esc(doc.nome)}</span>${ap ? `<span><b>${esc(nome(ap.usuario))}</b> · ${dataBr(ap.data)}${ap.anuencia ? ` · anuência de ${esc(nome(ap.anuencia))}` : ""}</span>` : ""}${campos.length ? `<span class="campos">${campos.filter(([, v]) => !semValor(v)).map(([k, v]) => `<span>${esc(k)} <b>${emLinha(v, ids)}</b></span>`).join("")}</span>` : ""}<span class="arq">${esc(doc.arquivo.replace(`${PLAN}/`, ""))}</span>`;
    const feitas = doc.secoes.map((s) => [s, secao(doc, s)]), vazias = feitas.filter(([, h]) => !h).map(([s]) => s.titulo);
    return `<article class="doc"><header class="doc-topo">${topo}</header>${feitas.filter(([, h]) => h).map(([, h]) => h).join("\n")}${vazias.length ? `<p class="doc-vazias">Sem conteúdo: ${esc(vazias.join(", "))}.</p>` : ""}</article>`;
  };
  const NOME_SITU = (f) => (f.status === "em-andamento" ? d.colunas[f.coluna] ?? f.coluna : d.colunas[f.status] ?? f.status);
  const fatias = c.tipo === "épico" ? `<h2>Fatias</h2><section class="doc">${d.filhas.length ? `<ul class="filhas">${d.filhas.map((f) => `<li><a href="/item/${esc(f.id)}">${esc(f.id)}</a>${esc(f.titulo ?? "sem título")}<span>${esc(NOME_SITU(f))}${f.responsavel ? ` · ${esc(nome(f.responsavel))}` : ""}</span></li>`).join("")}</ul>` : '<p class="vazio">Ainda sem fatias: nascem ao fatiar o épico.</p>'}</section>` : "";
  const abaDoc = c.tipo === "épico" ? "Documentos" : c.tipo === "sustentação" ? "Registro" : "Ficha";
  const semDoc = `<p class="vazio">${c.tipo === "épico" ? "O épico ainda não tem pitch nem PRD em .sabia/planejamento/epicos/." : c.tipo === "sustentação" ? "O item ainda não tem registro em .sabia/planejamento/sustentacao/." : "O item ainda não tem ficha em .sabia/planejamento/fatias/."}</p>`;
  // o épico que já tem fatias abre por elas: é nelas que o trabalho segue
  const docs = `<div class="painel" data-painel="doc">${d.filhas.length ? fatias : ""}${d.documentos.length ? d.documentos.map((doc) => (d.documentos.length > 1 ? `<h2>${esc(doc.nome)}</h2>` : "") + documento(doc)).join("\n") : `<section class="doc">${semDoc}</section>`}${d.filhas.length ? "" : fatias}</div>`;

  // a timeline
  const tl = `<div class="tl" data-painel="timeline" hidden>${d.timeline.length ? d.timeline.map((g) => `<section><h2>${dataBr(g.data)}<span>${plural(g.eventos.length, "fato", "fatos")}</span></h2><ol>${g.eventos.map((e) =>
    `<li>${av(e.quem)}<div>${e.quem ? `<b>${esc(nome(e.quem))}</b> ` : ""}${emLinha(e.texto, ids)}${e.nota ? `<span class="nota">${emLinha(e.nota, ids)}</span>` : ""}</div><span class="fonte">${esc(e.fonte)}</span></li>`).join("")}</ol></section>`).join("") : '<p class="vazio">Sem fatos com data para este item.</p>'}</div>`;

  // a barra
  // só os pares com valor: uma linha de "—" não diz nada a quem lê de longe
  const bloco = (titulo, ps) => { const com = ps.filter(([, v]) => v != null && v !== "" && v !== "—"); return com.length ? `<section class="bloco-b"><h2>${titulo}</h2><dl>${com.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></section>` : ""; };
  const ec = d.em_curso, proxima = d.tarefas.find((t) => t.aberta && !t.concluida_em);
  const comanda = ec ? [ec.responsavel, `${ec.trabalho} · desde ${dataBr(ec.iniciada_em)}`, "Responsável da tarefa em execução"]
    : proxima ? [proxima.responsavel, `${proxima.trabalho} planejado${proxima.responsavel ? "" : " · sem responsável"}`, "Responsável da próxima tarefa"]
      : [c.responsavel, c.responsavel ? "responsável do item" : "nenhuma tarefa em execução", "Responsável"];
  const datasDe = (t) => (t.iniciada_em ? `${dataBr(t.iniciada_em).slice(0, 5)} → ${t.concluida_em ? `${dataBr(t.concluida_em).slice(0, 5)} · ${plural(t.lead_time_dias ?? 0, "dia", "dias")}` : "em curso"}` : "planejada, sem início");
  const ficha = d.documentos.find((x) => x.tipo === "ficha");
  const mr = c.mr ? (/^https?:/.test(c.mr.url ?? "") ? `<a href="${esc(c.mr.url)}" target="_blank" rel="noopener">${c.mr.iid ? `!${c.mr.iid}` : "aberto"}</a>` : esc(c.mr.iid ? `!${c.mr.iid}` : c.mr.url)) : null;
  // quem cadastrou, quem triou e quem refinou, com a data
  const rastro = rastroDe(c.obs), feito = (x) => (x ? `${esc(nome(x.quem))} · ${dataBr(x.data)}` : null);
  const barra = `<aside class="item-barra" aria-label="Informações do item">
  <section class="bloco-b"><h2>${comanda[2]}</h2><div class="comanda">${comanda[0] ? av(comanda[0]) : '<i class="av" aria-hidden="true">–</i>'}<div><strong>${esc(comanda[0] ? nome(comanda[0]) : "sem responsável")}</strong><span>${esc(comanda[1])}</span></div></div></section>
  ${d.tarefas.length ? `<section class="bloco-b"><h2>Tarefas nas sprints</h2>${d.tarefas.map((t) => `<div class="tarefa${t === ec ? " curso" : ""}"><b>${esc(t.trabalho ?? "—")}</b><span>${esc(t.responsavel ? nome(t.responsavel) : "sem responsável")} · ${datasDe(t)}</span><span>${esc(t.sprint)}${t.tarefas ? ` · ${esc(t.tarefas)}` : ""}</span></div>`).join("")}</section>` : ""}
  ${bloco("Item", [["Prioridade", esc(c.prioridade ?? "—")], ["Tamanho", esc(c.tamanho ?? "—")], ["Pai", d.pai ? `<a href="/item/${esc(d.pai.id)}">${esc(d.pai.id)}</a>` : "—"], ["Relator", esc(c.relator ? nome(c.relator) : "—")], ["IB", c.ib ? esc(c.ib) : null],
    ["Entrou em", dataBr(c.entrou_em)], ["Idade", c.idade_dias != null ? plural(c.idade_dias, "dia", "dias") : null], ["Concluído em", c.concluida_em ? dataBr(c.concluida_em) : null], ["Lead time", c.lead_time_dias != null ? plural(c.lead_time_dias, "dia", "dias") : null]])}
  ${bloco("Quem fez", [["Cadastro", feito(rastro.cadastro)], ["Triagem", feito(rastro.triagem)], ["Refinamento", feito(rastro.refinamento)]])}
  ${c.status === "em-andamento" && (c.tipo === "fatia" || c.tipo === "bug") ? bloco("Desenvolvimento", [["Fase", esc(c.fase ?? "—")], ["Trilha", esc(c.trilha ?? "—")], ["Autonomia", esc(c.autonomia ?? "—")], ["MR", mr ?? "—"]]) : ""}
  ${ficha ? bloco("Ficha", [["Aprovado", ficha.aprovado ? `${esc(nome(ficha.aprovado.usuario))} · ${dataBr(ficha.aprovado.data).slice(0, 5)}` : "—"], ["DoR", ficha.dor.length ? `${ficha.dor.filter((x) => x.ok).length} de ${ficha.dor.length}` : null], ["Cenários", String(ficha.cenarios.length)],
    ["Em aberto que bloqueia", String(ficha.em_aberto.filter((x) => !semValor(x.Bloqueia) && x.Bloqueia !== "nada").length)]]) : ""}
  ${c.tipo === "épico" ? bloco("Documentos", ["pitch", "prd"].map((t) => { const x = d.documentos.find((y) => y.tipo === t); return [t === "prd" ? "PRD" : "Pitch", !x ? "não existe" : x.aprovado ? `aprovado · ${dataBr(x.aprovado.data).slice(0, 5)}` : "sem aprovação"]; })) : ""}
</aside>`;

  const sessao = term.sessao;
  const terminal = !d.local ? "" : `<section class="term recolhido" id="term" aria-label="Terminal"${comTerminal ? "" : " hidden"}>
  <div class="term-cab">${TERM}<span class="ponto parado" id="term-ponto"></span><b id="term-cli"></b><span id="term-info">Terminal · nenhuma sessão deste item. O botão do próximo passo abre uma.</span><span class="esp">roda na sua máquina · o Sabiá não registra a sessão</span><button type="button" id="term-expandir" hidden>Expandir</button><button type="button" id="term-recolher" hidden>Recolher</button><button type="button" id="term-encerrar" hidden>Encerrar</button></div>
  <div class="term-tela" id="term-tela"></div>
</section>`;
  const eu = d.usuario ? `No quadro como ${esc(d.usuario.nome ?? d.usuario.usuario)}${["produto", "especificador", "desenvolvedor"].filter((k) => d.usuario[k]).length ? ` (${["produto", "especificador", "desenvolvedor"].filter((k) => d.usuario[k]).join(", ")})` : ""}` : "Seu usuário do git não está no equipe.json";
  const gerado = new Date(d.gerado_em);
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>${esc(c.id)} · ${esc(c.titulo ?? "")}</title>
<script>(${tema})()</script>
<style>${CSS}</style>
<style>${CSS_ITEM}</style>
${comTerminal ? '<link rel="stylesheet" href="/vendor/xterm.css">' : ""}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(d.sabia)}</span>
  <span class="onde"><a href="/">Quadro Kanban</a><span>${esc(d.projeto)}</span></span>
  <div class="tema">
    <button type="button" class="modo-sw" role="switch" aria-checked="false" aria-label="Modo escuro" title="Claro ou escuro"><span class="trilha">${SOL}${LUA}</span><span class="botao">${SOL}${LUA}</span></button>
    <button type="button" class="tema-btn" popovertarget="temas" aria-label="Paleta" title="Paleta">${PALETA}</button>
    <div id="temas" popover role="menu" aria-label="Paleta">
      <button type="button" role="menuitemradio" data-v="sobria-sabia"><i class="sobria-sabia"></i>Sóbria${CERTO}</button>
      <button type="button" role="menuitemradio" data-v="sabia"><i class="sabia"></i>Sabiá${CERTO}</button>
    </div>
  </div>
</header>
${d.local ? "" : '<div class="faixa" role="status">Pela rede, a página só mostra. O terminal abre só para quem rodou <code>sabia painel</code>, na própria máquina.</div>'}
${d.pasta.na_base ? "" : `<div class="faixa branch" role="status" id="faixa-branch">A pasta do projeto está na branch <code>${esc(d.pasta.branch)}</code>: o quadro mostra o estado dela e só grava na <code>${esc(d.pasta.base)}</code>. Para voltar: <code>git switch ${esc(d.pasta.base)}</code>.</div>`}
${cab}
<main class="item-corpo">
  <div class="item-principal">
    <div class="seg" role="group" aria-label="Conteúdo do item"><button type="button" data-aba="doc" aria-pressed="true">${abaDoc}</button><button type="button" data-aba="timeline" aria-pressed="false">Timeline</button></div>
    ${docs}
    ${tl}
  </div>
  ${barra}
</main>
${terminal}
<footer class="rodape"><span>Gerado em ${gerado.toLocaleDateString("pt-BR")} ${gerado.toLocaleTimeString("pt-BR")}</span><span>Sabiá ${esc(d.sabia)}</span><span>${eu}</span>${comTerminal ? `<span>terminal: ${esc(term.pacote)} ${esc(term.versao ?? "")}</span>` : ""}</footer>
<dialog id="modal" aria-labelledby="modal-titulo"></dialog>
<div class="fora" id="fora" role="alert" hidden><h1>O quadro foi encerrado</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
<script id="dados" type="application/json">${JSON.stringify({ id: c.id, titulo: c.titulo, motivo: c.motivo, passo: p, clis: d.clis, modos: d.modos, transicoes: d.transicoes, epicos: d.epicos, trabalho: d.trabalho, pessoas: d.pessoas, colunas: d.colunas, grupo: d.grupo, usuario: d.usuario, hoje: d.gerado_em.slice(0, 10), sprint: d.sprint?.aberta ? d.sprint.chave : null,
  item: { id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, motivo: c.motivo, pai: c.pai, relator: c.relator, responsavel: c.responsavel, mesclado: c.mesclado }, terminal: { ...term, sessao }, pasta: d.pasta, local: d.local, motivos_pty: MOTIVO_PTY, plataforma: process.platform }).replace(/</g, "\\u003c")}</script>
${comTerminal ? '<script src="/vendor/xterm.js"></script><script src="/vendor/addon-fit.js"></script>' : ""}
<script>(${clienteTransicoes})()</script>
<script>(${clienteItem})()</script>
</body>
</html>`;
}

// O pouco que roda no navegador: as abas, o diálogo do disparo (CLI, modo, aviso da branch), o liberar pelo /acao, o
// "como habilitar o terminal" e o terminal (xterm.js ligado ao PTY por WebSocket).
function clienteItem() {
  const $ = (s) => document.querySelector(s), D = JSON.parse($("#dados").textContent), TOKEN = $('meta[name="sabia-token"]')?.content ?? "";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ler = (k) => { try { return localStorage.getItem("sabia-" + k); } catch { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem("sabia-" + k, v); } catch { /* sem armazenamento */ } };
  const modal = $("#modal");
  const post = async (rota, corpo) => {
    const r = await fetch(rota, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.erro) throw new Error(j.erro || "o pedido falhou (" + r.status + ")");
    return j;
  };

  // as abas, lembradas por navegador
  const mostra = (a) => {
    document.querySelectorAll("[data-painel]").forEach((p) => { p.hidden = p.dataset.painel !== a; });
    document.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aba === a)));
  };
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => { mostra(b.dataset.aba); guardar("aba-item", b.dataset.aba); }));
  mostra(ler("aba-item") === "timeline" ? "timeline" : "doc");

  const passoDe = (caso) => [D.passo, ...D.passo.alternativas].find((p) => p.caso === caso);
  const svg = (d) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  const ICONE = {
    play: svg('<path d="m7 5 12 7-12 7z"/>'),
    copiar: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
    alerta: svg('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>'),
    terminal: svg('<path d="m5 8 4 4-4 4M12 16h7"/>'),
  };
  // o bloco de comando: a barra com o rótulo e o copiar; o que se copia é o texto do <pre>, sem o "$ "
  const blocoComando = (rotulo, texto, id) => '<div class="comando"><div class="comando-cab">' + ICONE.terminal + "<span>" + esc(rotulo) + '</span><button type="button" data-copiar>' + ICONE.copiar + '<span>Copiar</span></button></div><pre' + (id ? ' id="' + id + '"' : "") + ">" + esc(texto) + "</pre></div>";
  const cabecalho = (sobre, titulo, sub) => '<div class="cab-d"><span class="rot">' + esc(sobre) + '</span><h2 id="modal-titulo">' + esc(titulo) + "</h2>" + (sub ?? "") + "</div>";
  const dataBr = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") ? d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : d ?? "");
  const fechar = () => modal.close();

  // liberar o item impedido: a mesma ação do quadro, pelo /acao
  function abrirLiberar() {
    const m = D.motivo;
    modal.innerHTML = '<form method="dialog">' + cabecalho("Liberar o item", "Liberar " + D.id, '<p class="sub">' + esc(D.titulo) + "</p>") + '<p class="nota">' + esc(m?.texto ?? "sem motivo registrado") + (m?.por ? " · por " + esc(m.por) : "") + (m?.desde ? " · desde " + dataBr(m.desde) : "") + (m?.ate ? " · até " + dataBr(m.ate) : "")
      + "</p><p>O item volta para <b>" + esc(m?.de ?? "o status anterior") + '</b>. O quadro grava o backlog.md na branch base, com commit e push.</p><p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="button" class="btn pri" id="gravar">Gravar e enviar</button></div></form>';
    modal.showModal();
    $("#gravar").addEventListener("click", async (e) => {
      e.target.disabled = true;
      try { await post("/acao", { tipo: "liberar", id: D.id }); location.reload(); }
      catch (err) { const p = modal.querySelector(".erro"); p.textContent = err.message; p.hidden = false; e.target.disabled = false; }
    });
  }

  // o disparo: a CLI, o modo, o comando que o servidor monta e, se o fluxo troca a branch da pasta, o aviso
  function abrirDisparo(p) {
    const clis = D.clis.filter((c) => p.clis.includes(c.id));
    let cli = clis.some((c) => c.id === ler("cli")) ? ler("cli") : clis[0].id;
    let modo = D.modos.escolher && D.modos.lista.includes(ler("modo-cli")) ? ler("modo-cli") : null;
    const modoDe = () => modo ?? D.modos.padrao[cli];
    const base = D.pasta.base ?? "branch base";
    const nomeModo = (m) => (m === "tui" ? "TUI" : "simples");
    modal.innerHTML = '<form method="dialog">'
      + cabecalho("Abrir o agente", p.rotulo, '<p class="sub" data-fluxo="' + esc(p.fluxo) + '"><span class="id">' + esc(D.id) + "</span> · " + esc(D.titulo) + (p.cabe && p.cabe.texto ? '<span class="cabe">' + esc(p.cabe.texto) + "</span>" : "") + "</p>")
      + (clis.length > 1 ? '<fieldset><legend class="rot">Abrir com</legend><div class="cli" role="radiogroup">' + clis.map((c) => '<label><input type="radio" name="cli" value="' + esc(c.id) + '"' + (c.id === cli ? " checked" : "") + "><b>" + esc(c.nome) + "</b><span>" + (c.id === ler("cli") ? "a última usada aqui" : "no terminal desta página") + '</span><i aria-hidden="true"></i></label>').join("") + "</div></fieldset>" : "")
      + (D.modos.escolher ? '<fieldset><legend class="rot">Modo</legend><div class="seg" role="group" aria-label="Modo da CLI">' + D.modos.lista.map((m) => '<button type="button" data-modo-cli="' + m + '">' + nomeModo(m) + "</button>").join("") + "</div></fieldset>" : "")
      + (p.troca_branch ? '<div class="alerta" role="note">' + ICONE.alerta + "<b>A pasta do projeto vai trocar de branch</b><span>O agente passa a pasta para a branch do item. Até ela voltar à <code>" + esc(base) + "</code>, o quadro deixa de gravar e mostra o estado daquela branch.</span></div>" : "")
      + '<p class="nota">Roda na sua máquina, na pasta do projeto, como se você tivesse aberto a CLI, e o agente já recebe o pedido deste item.</p><p class="erro" role="alert" hidden></p>'
      + '<div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="button" class="btn pri" id="abrir" autofocus>' + ICONE.play + "Abrir no terminal</button></div></form>";
    const desenha = () => {
      modal.querySelectorAll("[data-modo-cli]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modoCli === modoDe())));
    };
    modal.querySelectorAll('input[name="cli"]').forEach((i) => i.addEventListener("change", () => { cli = i.value; desenha(); }));
    modal.querySelectorAll("[data-modo-cli]").forEach((b) => b.addEventListener("click", () => { modo = b.dataset.modoCli; desenha(); }));
    $("#abrir").addEventListener("click", async (e) => {
      const botao = e.currentTarget;
      botao.disabled = true;
      try {
        guardar("cli", cli); if (D.modos.escolher) guardar("modo-cli", modoDe());
        const t = medida();
        const r = await post("/terminal/abrir", { id: D.id, caso: p.caso, cli, modo: modoDe(), cols: t.cols, rows: t.rows });
        fechar(); ligar(r, { cli, modo: modoDe() });
      } catch (err) { const el = modal.querySelector(".erro"); el.textContent = err.message; el.hidden = false; botao.disabled = false; }
    });
    desenha(); modal.showModal();
  }

  // sem o node-pty: o que falta e como habilitar (o Sabiá não instala)
  function abrirHabilitar() {
    const t = D.terminal, linux = D.plataforma === "linux";
    const passo = (titulo, corpo) => "<li><div><b>" + titulo + "</b>" + corpo + "</div></li>";
    modal.innerHTML = '<form method="dialog">' + cabecalho("Terminal da página", "Como habilitar o terminal", '<p class="sub">O botão do próximo passo abre o agente num terminal aqui na página. Para isso, a sua máquina precisa do <code>node-pty</code>, que o Sabiá não instala.</p>')
      + '<div class="alerta" role="note">' + ICONE.alerta + "<b>" + esc(D.motivos_pty[t.motivo] ?? "O terminal não está disponível.") + "</b><span>" + (t.detalhe && t.motivo !== "nao-encontrado" ? esc(t.detalhe.replace(/\.$/, "")) + ". " : "") + (t.de_onde ? "Em " + esc(t.de_onde) + "." : "Procurado no projeto, no npm global e na variável <code>SABIA_NODE_PTY</code>.") + "</span></div>"
      + '<ol class="passos">'
      + (t.comando_chmod ? passo("Dê a permissão de execução", "<span>O npm instalou o pacote sem o bit de execução do <code>spawn-helper</code>. Rode no seu terminal:</span>" + blocoComando("Terminal", t.comando_chmod)) : "")
      + passo("Instale o node-pty", "<span>Rode no seu terminal:</span>" + blocoComando("Terminal", "npm i -g node-pty")
        + (linux ? '<span class="extra">No Linux e no WSL ele é compilado na instalação (precisa de Python, make e g++; com os scripts bloqueados pelo npm: <code>npm i -g --allow-scripts=node-pty node-pty</code>). Sem compilar, serve o pacote com o binário pronto:</span>' + blocoComando("Terminal", "npm i -g @lydell/node-pty@1.1.0")
          : '<span class="extra">No Linux e no WSL ele é compilado na instalação; sem compilar, serve o <code>@lydell/node-pty</code>.</span>'))
      + passo("Volte aqui", "<span>Não precisa reiniciar o quadro: clique em Verificar de novo.</span>")
      + "</ol>"
      + '<p class="nota">Instalação e problemas: <a href="https://github.com/microsoft/node-pty" target="_blank" rel="noopener">github.com/microsoft/node-pty</a>. Para usar um node-pty de outra pasta, aponte a variável <code>SABIA_NODE_PTY</code> para ela.</p><p class="erro" role="alert" hidden></p>'
      + '<div class="botoes"><button type="button" class="btn" data-fechar>Fechar</button><button type="button" class="btn pri" id="verificar" autofocus>Verificar de novo</button></div></form>';
    modal.showModal();
    $("#verificar").addEventListener("click", async (e) => {
      e.target.disabled = true;
      const el = modal.querySelector(".erro");
      try {
        const j = await (await fetch("/item/" + encodeURIComponent(D.id) + "/dados.json?verificar=1")).json();
        if (j.terminal?.disponivel) return location.reload();
        el.textContent = "Ainda não: " + (D.motivos_pty[j.terminal?.motivo] ?? "o terminal não está disponível.") + (j.terminal?.detalhe ? " " + j.terminal.detalhe.replace(/\.$/, "") + "." : ""); el.hidden = false;
      } catch (err) { el.textContent = err.message; el.hidden = false; }
      e.target.disabled = false;
    });
  }

  modal.addEventListener("click", async (e) => {
    if (e.target.closest("[data-fechar]")) return fechar();
    const b = e.target.closest("[data-copiar]");
    if (!b) return;
    const texto = b.closest(".comando").querySelector("pre").textContent, rot = b.querySelector("span");
    try { await navigator.clipboard.writeText(texto); rot.textContent = "Copiado"; } catch { rot.textContent = "Selecione e copie"; }
    setTimeout(() => { rot.textContent = "Copiar"; }, 2000);
  });
  const disparar = (caso) => { const p = passoDe(caso); if (!p || !p.dispara.ok) return; if (p.acao === "liberar") abrirLiberar(); else abrirDisparo(p); };
  $("#proximo")?.addEventListener("click", (e) => disparar(e.currentTarget.dataset.caso));
  // as ações sem agente: o mesmo diálogo do quadro
  document.querySelectorAll("[data-transicao]").forEach((b) => b.addEventListener("click", () => {
    const t = D.transicoes.find((x) => x.tipo === b.dataset.transicao);
    window.sabiaTransicao(t.tipo, D.item, { token: TOKEN, hoje: D.hoje, rotulo: t.rotulo, pessoas: D.pessoas, epicos: D.epicos, sprint: D.sprint, trabalho: D.trabalho, usuario: D.usuario,
      nomeDe: (s) => (s === "em-andamento" ? D.grupo : D.colunas[s] ?? s) });
  }));
  $("#habilitar")?.addEventListener("click", abrirHabilitar);
  $("#copiar-cmd")?.addEventListener("click", async (e) => {
    const cmds = D.passo.comandos, cli = cmds[ler("cli")] ? ler("cli") : Object.keys(cmds)[0], texto = cmds[cli][D.modos.padrao[cli]];
    try { await navigator.clipboard.writeText(texto); e.target.textContent = "Copiado"; } catch { prompt("Copie o comando:", texto); }
  });
  const alt = $("#alternativas");
  if (alt) {
    alt.addEventListener("beforetoggle", (e) => { if (e.newState !== "open") return; const r = $("#outras").getBoundingClientRect(); alt.style.top = r.bottom + 6 + "px"; alt.style.left = "auto"; alt.style.right = document.documentElement.clientWidth - r.right + "px"; });
    alt.addEventListener("click", (e) => { const b = e.target.closest("[data-caso]"); if (b && !b.disabled) { alt.hidePopover(); disparar(b.dataset.caso); } });
  }

  // o terminal
  const caixa = $("#term"), tela = $("#term-tela");
  let term = null, fit = null, ws = null;
  const medida = () => { if (!fit) montar(); caixa.classList.remove("recolhido"); try { fit.fit(); } catch { /* sem medida ainda */ } return { cols: term.cols, rows: term.rows }; };
  function montar() {
    if (term || !window.Terminal) return;
    const escuro = document.documentElement.getAttribute("data-modo") === "escuro";
    term = new window.Terminal({ fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', fontSize: 13, cursorBlink: true, scrollback: 5000, allowProposedApi: false,
      theme: { background: escuro ? "#0D0E0F" : "#04202C", foreground: "#D5E3E8", cursor: "#D5E3E8" } });
    fit = new window.FitAddon.FitAddon();
    term.loadAddon(fit); term.open(tela);
    term.onData((d) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "e", d })); });
    term.onResize(({ cols, rows }) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "r", cols, rows })); });
    new ResizeObserver(() => { if (!caixa.classList.contains("recolhido")) try { fit.fit(); } catch { /* escondido */ } }).observe(tela);
  }
  const estado = (vivo, s) => {
    $("#term-ponto").classList.toggle("parado", !vivo);
    $("#term-cli").textContent = s ? (D.clis.find((c) => c.id === s.cli)?.nome ?? s.cli) : "";
    $("#term-info").textContent = s ? s.agente + " · " + D.id + (s.modo ? " · " + (s.modo === "tui" ? "TUI" : s.modo) : "") + (vivo ? "" : " · encerrado") : "";
    $("#term-recolher").hidden = !s; $("#term-expandir").hidden = !s; $("#term-encerrar").hidden = !vivo;
    caixa.dataset.estado = vivo ? "vivo" : s ? "encerrado" : "vazio";
  };
  function ligar(r, pedido) {
    montar(); caixa.hidden = false; caixa.classList.remove("recolhido"); $("#term-recolher").textContent = "Recolher";
    if (!r.reanexou) term.reset();
    // o item já tinha um terminal vivo: a escolha de agora (CLI, modo) não vale até ele ser encerrado
    const outro = r.reanexou && pedido && r.sessao.ativa && (r.sessao.cli !== pedido.cli || r.sessao.modo !== pedido.modo);
    try { fit.fit(); } catch { /* sem medida */ }
    ws?.close();
    ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/terminal/ws?b=" + encodeURIComponent(r.bilhete));
    ws.binaryType = "arraybuffer";
    let sessao = r.sessao;
    ws.onopen = () => { ws.send(JSON.stringify({ t: "r", cols: term.cols, rows: term.rows })); term.focus(); };
    ws.onmessage = (e) => {
      if (typeof e.data !== "string") return term.write(new Uint8Array(e.data));
      const m = JSON.parse(e.data);
      if (m.t === "inicio") { sessao = m; estado(!m.saiu, m); if (outro) setTimeout(() => term.write("\r\n\x1b[33m[este item já tem um terminal aberto: clique em Encerrar para abrir com outra CLI ou outro modo]\x1b[0m\r\n"), 300); }
      else if (m.t === "saiu") { estado(false, sessao); term.write("\r\n\x1b[2m[o processo terminou" + (m.codigo != null ? " com o código " + m.codigo : "") + ". Recarregue a página para ver o estado novo do item.]\x1b[0m\r\n"); }
      else if (m.t === "erro") term.write("\r\n\x1b[31m" + m.mensagem + "\x1b[0m\r\n");
    };
    ws.onclose = () => { if (caixa.dataset.estado === "vivo") { $("#term-ponto").classList.add("parado"); $("#term-info").textContent += " · desligado da página"; } };
    estado(true, sessao);
  }
  // expandir leva o terminal à tela cheia, com a própria barra; o fit refeito manda o tamanho novo ao PTY (onResize)
  const expandir = (sim) => {
    caixa.classList.toggle("expandido", sim); $("#term-expandir").textContent = sim ? "Restaurar" : "Expandir";
    if (sim) { caixa.classList.remove("recolhido"); $("#term-recolher").textContent = "Recolher"; }
    requestAnimationFrame(() => { try { fit.fit(); term.focus(); } catch { /* sem terminal */ } });
  };
  $("#term-expandir")?.addEventListener("click", () => expandir(!caixa.classList.contains("expandido")));
  // o Esc restaura quando o foco está fora da tela do terminal; dentro dela, o Esc é do agente (a TUI usa a tecla)
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && caixa?.classList.contains("expandido") && !modal.open && !tela.contains(document.activeElement)) { e.preventDefault(); expandir(false); } });
  $("#term-recolher")?.addEventListener("click", (e) => { if (caixa.classList.contains("expandido")) expandir(false); const r = caixa.classList.toggle("recolhido"); e.target.textContent = r ? "Mostrar" : "Recolher"; if (!r) try { fit.fit(); term.focus(); } catch { /* sem terminal */ } });
  $("#term-encerrar")?.addEventListener("click", () => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "fim" })); else post("/terminal/encerrar", { id: D.id }).catch(() => {}); });
  // a página recarregada volta ao terminal que o item já tem
  if (caixa && !caixa.hidden && D.terminal.sessao && window.Terminal) post("/terminal/abrir", { id: D.id, anexar: true }).then((r) => ligar(r)).catch(() => {});

  const vivo = new EventSource("/vivo");
  vivo.onerror = () => { $("#fora").hidden = false; };
  vivo.onopen = () => { if (!$("#fora").hidden) location.reload(); };
}

// ---------- as rotas ----------

const exigir = createRequire(import.meta.url);
/** Os arquivos do xterm.js que a página do item serve (sem CDN), achados pelo `main` de cada pacote. */
function arquivoDoXterm(nome) {
  const alvo = { "xterm.js": ["@xterm/xterm", "lib/xterm.js", "text/javascript; charset=utf-8"], "xterm.css": ["@xterm/xterm", "css/xterm.css", "text/css; charset=utf-8"], "addon-fit.js": ["@xterm/addon-fit", "lib/addon-fit.js", "text/javascript; charset=utf-8"] }[nome];
  if (!alvo) return null;
  const main = exigir.resolve(alvo[0]), raiz = main.slice(0, main.lastIndexOf(`${path.sep}lib${path.sep}`));
  return { corpo: fs.readFileSync(path.join(raiz, ...alvo[1].split("/"))), tipo: alvo[2] };
}

const erro = (codigo, mensagem) => Object.assign(new Error(mensagem), { codigo });

/** As rotas do item no servidor do quadro: GET /item/<id> (a página), /item/<id>/dados.json (com `?verificar=1` a
 *  detecção do node-pty é refeita), /vendor/* (o xterm.js), POST /terminal/abrir e /terminal/encerrar, e o Upgrade de
 *  /terminal/ws. Pela rede a página só mostra: sem terminal, e o POST é recusado por quem serve. `terminal` leva as
 *  opções do `ligarTerminal`. */
export function ligarItem({ projeto = ".", exec, agora, usuario = null, terminal = {} } = {}) {
  const term = ligarTerminal({ projeto, exec, ...terminal });
  const dados = async (id, { local = true, forcar = false } = {}) => {
    if (!ID_ITEM.test(id ?? "")) return null;
    const pty = local ? await term.detectar(forcar) : null;
    return itemDoProjeto({ projeto, id, exec, agora: agora ?? new Date(), usuario, local, terminal: pty && { ...pty }, clis: local ? term.clis() : [], sessao: local ? term.sessaoDe(id) : null,
      gravacao: { usuario, ...podeGravar(projeto, exec, usuario) } });
  };
  return {
    terminal: term, dados,
    /** Detecta o node-pty já na subida, sem segurar o servidor. */
    aquecer() { term.detectar().catch(() => {}); },
    /** GET: devolve { codigo, corpo, tipo } ou nulo (não é rota do item). */
    async get(url, { local, token }) {
      const u = new URL(url, "http://x"), partes = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
      if (partes[0] === "vendor" && partes.length === 2) { const a = arquivoDoXterm(partes[1]); return a ? { codigo: 200, ...a } : null; }
      if (partes[0] !== "item" || !partes[1] || partes.length > 3) return null;
      const d = await dados(partes[1], { local, forcar: local && u.searchParams.get("verificar") === "1" });
      if (!d) return { codigo: 404, corpo: "item não encontrado", tipo: "text/plain; charset=utf-8" };
      if (partes[2] === "dados.json") return { codigo: 200, corpo: JSON.stringify(d, null, 2), tipo: "application/json; charset=utf-8" };
      return partes.length === 2 ? { codigo: 200, corpo: paginaItem(d, token), tipo: "text/html; charset=utf-8" } : null;
    },
    /** POST do terminal (quem serve já conferiu o token, a origem e que o pedido é local). O comando sai do estado
     *  do item: o pedido só diz o item, o caso, a CLI e o modo, e a conta de quem pode é refeita aqui. */
    async post(caminho, corpo) {
      const id = corpo?.id;
      if (caminho === "/terminal/encerrar") { if (!ID_ITEM.test(id ?? "")) throw erro(400, "id inválido"); return term.encerrar(id); }
      if (caminho !== "/terminal/abrir") throw erro(404, "não encontrado");
      const d = await dados(id, { local: true });
      if (!d) throw erro(404, "item não encontrado");
      if (corpo.anexar === true) return term.anexar(id);
      const p = [d.passo, ...d.passo.alternativas].find((x) => x.caso === corpo.caso);
      if (!p || !p.fluxo) throw erro(400, "passo desconhecido para este item");
      if (!p.dispara.ok) throw erro(409, p.dispara.texto ?? "o passo não pode ser disparado");
      if (!p.clis.includes(corpo.cli)) throw erro(400, "CLI indisponível para este passo");
      if (corpo.modo != null && !MODOS.includes(corpo.modo)) throw erro(400, "modo desconhecido");
      const modo = ESCOLHER_MODO && corpo.modo ? corpo.modo : MODO_PADRAO[corpo.cli];
      if (!Object.hasOwn(COMANDOS[corpo.cli].modos, modo)) throw erro(400, "modo desconhecido");
      return term.abrir({ id, cli: corpo.cli, modo, agente: p.agente, prompt: p.prompt, fluxo: p.fluxo, cols: corpo.cols, rows: corpo.rows });
    },
    upgrade: (req, socket, head, porta) => term.upgrade(req, socket, head, porta),
    fechar: () => term.fechar(),
  };
}
