// A página do item do quadro Kanban (`/item/<id>`): a ficha (ou os documentos do épico, ou o registro da sustentação),
// os arquivos do `elm/` e os documentos da pasta da spec (fatia e bug, com um leitor para cada arquivo), a timeline,
// a barra com as tarefas e o botão do próximo passo, que abre o agente num terminal na própria página.
// Só lê o projeto; o que grava segue pelo `/acao` do quadro (liberar), e o terminal fica no `terminal.mjs`.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { DOC_DOS_COMENTARIOS, lerComentarios, podeGravar, preparar, trabalhoNaSprint, transicoesDe } from "./acoes.mjs";
import { AVE, CERTO, CSS, LUA, PALETA, SOL, esc, tema } from "./kanban.mjs";
import { ID_FONTE, ID_ITEM, branchDoId, equipeDoCli, mesmoId, nomeDoId, planDe } from "./equipes.mjs";
import { lerCronograma } from "./cronograma.mjs";
import { proximoPasso } from "./passo.mjs";
import { FORA_DA_EQUIPE } from "./perfil.mjs";
import { SITUACOES, celulas, pastasDaSpec, semValor, statusDoProjeto, tabela, lerTexto, trabalhoDe } from "./status.mjs";
import { modoDe } from "./modo.mjs";
import { scriptDasTags, usoDaTag } from "./tags.mjs";
import { clienteTransicoes } from "./transicoes.mjs";
import { COMANDOS, ESCOLHER_MODO, MODOS, MODO_PADRAO, comandoDe, ligarTerminal } from "./terminal.mjs";

export { ID_ITEM };
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const dataBr = (d) => (ehData(d) ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d ?? "—");
const dias = (a, b) => Math.floor((Date.parse(b) - Date.parse(a)) / 86400000);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- os documentos ----------

/** Texto de uma linha: escapa e desenha `código`, **forte** e os ids de item (com o link para a página deles). */
export function emLinha(texto, ids = null) {
  let h = esc(texto).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  if (ids) h = h.replace(new RegExp(`\\b${ID_FONTE}\\b(?![^<]*<\\/code>)`, "g"), (m) => (ids.has(m) ? `<a href="/item/${m}">${m}</a>` : m));
  return h;
}

/** Markdown do corpo de uma seção para HTML: parágrafos, listas (com caixa de marcar), tabelas, `###` e blocos de
 *  código. O que não reconhece vira parágrafo: nunca falha. Com `documento` (o leitor dos arquivos da spec e do
 *  `elm/`, que são arquivos inteiros): os títulos de `#` a `######`, a lista numerada, a linha `---` e o ` \` do fim
 *  da linha (a quebra que o `elm/` usa), que sai do texto. */
export function mdParaHtml(texto, ids = null, { documento = false } = {}) {
  const ls = String(texto ?? "").replace(/<!--[\s\S]*?-->/g, "").split("\n"), out = [];
  const ehTitulo = (l) => (documento ? /^#{1,6}\s/ : /^#{3,}\s/).test(l), ehLista = (l) => /^\s*[-*]\s/.test(l), ehNumerada = (l) => documento && /^\s*\d{1,3}[.)]\s+\S/.test(l);
  const ehFio = (l) => documento && /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l), limpa = (l) => (documento ? l.replace(/\s*\\$/, "") : l).trim();
  let i = 0;
  while (i < ls.length) {
    const l = ls[i];
    if (!l.trim()) { i++; continue; }
    if (l.trim().startsWith("```")) {
      const b = [];
      for (i++; i < ls.length && !ls[i].trim().startsWith("```"); i++) b.push(ls[i]);
      i++; out.push(`<pre>${esc(b.join("\n"))}</pre>`); continue;
    }
    // no documento, o `#` do arquivo é o título da folha: os níveis descem um (h2 a h5)
    if (ehTitulo(l)) { const n = documento ? Math.min(l.match(/^#+/)[0].length + 1, 5) : 3; out.push(`<h${n}>${emLinha(l.replace(/^#+\s*/, ""), ids)}</h${n}>`); i++; continue; }
    if (ehFio(l)) { out.push("<hr>"); i++; continue; }
    if (l.trim().startsWith("|") && /^\s*\|[\s:|-]+\|\s*$/.test(ls[i + 1] ?? "")) {
      const cab = celulas(l), linhas = [];
      for (i += 2; i < ls.length && ls[i].trim().startsWith("|"); i++) linhas.push(celulas(ls[i]));
      out.push(linhas.length ? `<table><thead><tr>${cab.map((c) => `<th>${emLinha(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map((r) => `<tr>${r.map((c) => `<td>${emLinha(c, ids)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : "");
      continue;
    }
    if (ehLista(l)) {
      const itens = [];
      for (; i < ls.length && (ehLista(ls[i]) || (/^\s{2,}\S/.test(ls[i]) && itens.length && !ehNumerada(ls[i]))); i++) {
        if (ehLista(ls[i])) itens.push(limpa(ls[i].replace(/^\s*[-*]\s+/, ""))); else itens[itens.length - 1] += " " + limpa(ls[i]);
      }
      const caixa = (x) => /^\[[ xX]\]\s/.test(x);
      if (itens.every(caixa)) out.push(`<ul class="dor">${itens.map((x) => { const ok = /^\[[xX]\]/.test(x); return `<li class="${ok ? "ok" : ""}"><span class="cx">${ok ? CERTO : ""}</span><span>${emLinha(x.slice(4), ids)}</span></li>`; }).join("")}</ul>`);
      // no documento, a lista que mistura caixa e item comum (as tarefas com o detalhe embaixo) mostra a caixa no texto
      else out.push(`<ul>${itens.map((x) => `<li>${documento && caixa(x) ? `${/^\[[xX]\]/.test(x) ? "☑" : "☐"} ${emLinha(x.slice(4), ids)}` : emLinha(x, ids)}</li>`).join("")}</ul>`);
      continue;
    }
    if (ehNumerada(l)) {
      const itens = [], n = +l.match(/\d+/)[0];
      for (; i < ls.length && (ehNumerada(ls[i]) || (/^\s{2,}\S/.test(ls[i]) && itens.length && !ehLista(ls[i]))); i++) {
        if (ehNumerada(ls[i])) itens.push(limpa(ls[i].replace(/^\s*\d+[.)]\s+/, ""))); else itens[itens.length - 1] += " " + limpa(ls[i]);
      }
      out.push(`<ol${n === 1 ? "" : ` start="${n}"`}>${itens.map((x) => `<li>${emLinha(x, ids)}</li>`).join("")}</ol>`);
      continue;
    }
    // a primeira linha entra sempre: a que parece tabela e não tem a linha `|---|` embaixo é texto, e o laço anda
    const p = [limpa(ls[i++])];
    for (; i < ls.length && ls[i].trim() && !ehLista(ls[i]) && !ehNumerada(ls[i]) && !ehFio(ls[i]) && !ls[i].trim().startsWith("|") && !ehTitulo(ls[i]) && !ls[i].trim().startsWith("```"); i++) p.push(limpa(ls[i]));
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
export function documentosDe(raiz, card, PLAN = planDe(raiz, { id: card.id })) {
  const acha = (dir) => { const d = path.join(raiz, PLAN, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => nomeDoId(f, card.id)).sort()[0] ?? null : null; };
  const ler = (tipo, nome, rel) => { const f = path.join(raiz, PLAN, rel); return fs.existsSync(f) ? [{ tipo, nome, arquivo: `${PLAN}/${rel}`, ...lerFicha(lerTexto(f)) }] : []; };
  if (card.tipo === "épico") { const d = acha("epicos"); return d ? [...ler("pitch", "Pitch", `epicos/${d}/pitch.md`), ...ler("prd", "PRD", `epicos/${d}/prd.md`)] : []; }
  if (card.tipo === "sustentação") { const f = acha("sustentacao"); return f ? ler("registro", "Registro", `sustentacao/${f}`) : []; }
  const f = acha("fatias");
  return f ? ler("ficha", "Ficha", `fatias/${f}`) : [];
}

// ---------- os arquivos do elm/ e da spec ----------

// acima disto o arquivo não vai embutido na página: a linha aparece e o leitor manda abrir no editor
export const LIMITE_ARQUIVO = 200 * 1024;

/** Os Artefatos afetados da ficha que tocam requisito: `- <sigla>-<id> · inclui | altera | exclui · versão de
 *  referência <modificado_em | —>`. → [{ id, acao, versao }] (a versão `—` vira nulo); o `nenhum requisito` não entra. */
export function artefatosAfetados(ficha) {
  const texto = ficha?.secoes?.find((x) => x.titulo.toLowerCase() === "artefatos afetados")?.texto ?? "";
  return texto.split("\n").map((l) => l.match(/^\s*[-*]\s*([A-Z]{2,3}-(?:[A-Za-z0-9]{3,10}-)?[A-Za-z0-9]+(?:-\d+)*)\s*·\s*(inclui|altera|exclui)\b(.*)$/)).filter(Boolean).map((m) => {
    const v = m[3].match(/versão de referência\s*(\S.*?)\s*$/)?.[1] ?? null;
    return { id: m[1], acao: m[2], versao: semValor(v) ? null : v };
  });
}

/** O id que mora no nome do arquivo do `elm/`: `2101-REG-limite-saque.md` → `REG-2101`; o provisório
 *  `ep03-01-REG-limite-saque.md` → `REG-ep03-01` (o tipo em maiúsculas; o item, em minúsculas), e com a sigla da equipe
 *  `cor-ft031-01-HF-x.md` → `HF-cor-ft031-01`.
 *  Nulo no nome fora do padrão. → { id, slug }. */
export function idDoArquivoElm(nome) {
  const m = String(nome ?? "").match(/^(\d+|(?:[A-Z0-9]{3,10}-)?(?:EP|FT)\d+-\d+)-([A-Za-z]{2,3})-(.+)\.md$/i);
  return m ? { id: `${m[2].toUpperCase()}-${m[1].toLowerCase()}`, slug: m[3] } : null;
}

/** Um arquivo do `elm/` (template `sa-elm/elm-arquivo.md`): o frontmatter (`type`, `title`, `status`, `verified`,
 *  `sources`, `publicado`) e o corpo, que é o que sobe ao DOORS. O estado: `aprovado` (`stable` com `verified`),
 *  `vigente` (`stable` sem ele: o original do commit de referência), `rascunho` (`draft`) ou `sem-status`. */
export function lerArquivoElm(texto) {
  const t = String(texto ?? ""), m = t.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/), fm = {};
  for (const l of (m?.[1] ?? "").split("\n")) { const c = l.match(/^([A-Za-z_]+):\s*(.*?)\s*$/); if (c) fm[c[1]] = c[2].replace(/\s+#\s.*$/, "").trim(); }
  const valor = (x) => { const v = (x ?? "").replace(/^(["'])(.*)\1$/, "$2").trim(); return v || null; };
  const v = (fm.verified ?? "").match(/\{\s*by:\s*(?:human:)?([^,}\s]+)\s*,\s*at:\s*(\d{4}-\d{2}-\d{2})\s*(?:,[^}]*)?\}/), status = valor(fm.status);
  return { tipo: valor(fm.type), titulo: valor(fm.title), status, aprovado: status === "stable" && v ? { por: v[1], em: v[2] } : null,
    estado: status === "stable" ? (v ? "aprovado" : "vigente") : status === "draft" ? "rascunho" : "sem-status",
    fontes: [...(fm.sources ?? "").matchAll(/\{\s*id:\s*([^}]*?)\s*\}/g)].map((x) => x[1]).filter(Boolean), publicado: valor(fm.publicado), corpo: m ? t.slice(m[0].length) : t };
}

/** Um CSV (o `CT.csv`: separador `;`, campo entre aspas com quebra de linha e `""`) em cabeçalho e linhas; a linha
 *  vazia não conta. Sem `;` no cabeçalho, o separador é a vírgula. */
export function lerCsv(texto) {
  const t = String(texto ?? "").replace(/^﻿/, "").replace(/\r\n?/g, "\n"), sep = (t.split("\n")[0] ?? "").includes(";") ? ";" : ",", linhas = [];
  let campo = "", linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) { if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; }
    else if (c === '"' && !campo) aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); linhas.push(linha); campo = ""; linha = []; }
    else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const cheias = linhas.map((l) => l.map((x) => x.trim())).filter((l) => l.some(Boolean));
  return { cab: cheias[0] ?? [], linhas: cheias.slice(1) };
}

// o nome de cada documento da spec (template `sa-plano/spec.md`), na ordem em que o fluxo os escreve
const DOCS_SPEC = [["research.md", "Pesquisa"], ["proposal.md", "Proposta"], ["requirements.md", "Requisitos"], ["bugfix.md", "Bugfix"], ["design.md", "Design"], ["tasks.md", "Tarefas"], ["status.md", "Status"]];

/** O que só o próprio arquivo diz, sem interpretar: no `tasks.md`, as caixas marcadas de um total; no `CT.csv`, os
 *  casos (e, havendo a coluna Resultado, quantos de cada). Nos outros, nada. */
function resumoDoArquivo(arquivo, texto) {
  if (arquivo === "tasks.md") { const cx = [...texto.matchAll(/^\s*[-*]\s*\[([ xX])\]/gm)]; return cx.length ? `${cx.filter((m) => m[1] !== " ").length} de ${plural(cx.length, "marcada", "marcadas")}` : null; }
  if (/\.csv$/i.test(arquivo)) {
    const { cab, linhas } = lerCsv(texto), k = cab.findIndex((c) => c.toLowerCase() === "resultado"), por = new Map();
    if (k >= 0) for (const l of linhas) por.set(l[k] || "—", (por.get(l[k] || "—") ?? 0) + 1);
    return k >= 0 && por.size ? [...por].map(([r, n]) => `${n} ${r}`).join(" · ") : plural(linhas.length, "caso", "casos");
  }
  return null;
}

/** O `elm/` e os documentos da pasta da spec de uma fatia ou de um bug, só do que está em arquivo dentro da pasta do
 *  projeto (o caminho real de cada arquivo é conferido; o link para fora não é lido). As pastas são as do
 *  `pastasDaSpec`. No `elm/` vale primeiro a pasta do projeto (ele é gravado na branch base) e, na spec, a worktree
 *  do item (o plano vive na branch dele); o mesmo arquivo em duas pastas entra uma vez. `comElm`: o projeto tem a
 *  chave `elm` no `agentes.json`; sem ela e sem arquivo em `elm/`, os Artefatos afetados não viram "sem arquivo".
 *  → { elm, spec }, cada um nulo quando não há o que mostrar. */
export function especificacaoDe(raiz, card, documentos = [], { comElm = false } = {}) {
  if (card.tipo !== "fatia" && card.tipo !== "bug") return { elm: null, spec: null };
  let real = raiz;
  try { real = fs.realpathSync(raiz); } catch { /* a raiz como veio */ }
  const dentro = (rel) => { try { const f = fs.realpathSync(path.join(real, rel)); return f.startsWith(real + path.sep) ? f : null; } catch { return null; } };
  const listar = (rel, recursive = false) => { const d = dentro(rel); try { return d && fs.statSync(d).isDirectory() ? fs.readdirSync(d, { recursive }).map((f) => String(f).split(path.sep).join("/")).sort() : []; } catch { return []; } };
  const limpo = (t) => t.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  // o arquivo grande não é lido inteiro: só o começo, que basta para o frontmatter
  const ler = (rel) => {
    const f = dentro(rel);
    try {
      const st = f && fs.statSync(f);
      if (!st?.isFile()) return null;
      if (st.size <= LIMITE_ARQUIVO) return { texto: limpo(lerTexto(f)), bytes: st.size, grande: false, comeco: null };
      const fd = fs.openSync(f, "r"), b = Buffer.alloc(8192);
      try { return { texto: null, bytes: st.size, grande: true, comeco: limpo(b.subarray(0, fs.readSync(fd, b, 0, b.length, 0)).toString("utf8")) }; } finally { fs.closeSync(fd); }
    } catch { return null; }
  };
  const vistas = new Set(), pastas = pastasDaSpec(raiz, card.id, (d) => listar(d)).filter((p) => { const f = dentro(p.pasta); return f && !vistas.has(f) && vistas.add(f); });
  // as linhas contam só no texto (no CSV, a linha do arquivo não é o registro)
  const linhasDe = (t) => (t ? t.replace(/\n$/, "").split("\n").length : null);

  // a spec: os .md da raiz da pasta, os deltas do OpenSpec (specs/**/spec.md) e o CT.csv
  const daSpec = new Map();
  for (const p of pastas) {
    const raizDela = listar(p.pasta), nomes = [...raizDela.filter((f) => /\.md$/i.test(f)), ...listar(`${p.pasta}/specs`, true).filter((f) => /(^|\/)spec\.md$/.test(f)).map((f) => `specs/${f}`), ...raizDela.filter((f) => /^ct\.csv$/i.test(f))];
    for (const f of nomes) {
      if (daSpec.has(f)) continue;
      const a = ler(`${p.pasta}/${f}`), delta = f.match(/^specs\/(.+)\/spec\.md$/);
      if (!a) continue;
      daSpec.set(f, { nome: delta ? `Delta · ${delta[1]}` : /^ct\.csv$/i.test(f) ? "Casos de teste" : DOCS_SPEC.find(([n]) => n === f)?.[1] ?? f.replace(/\.md$/i, ""), arquivo: f, caminho: `${p.pasta}/${f}`, origem: p.origem,
        formato: /\.csv$/i.test(f) ? "csv" : "md", linhas: /\.csv$/i.test(f) ? null : linhasDe(a.texto), resumo: a.texto == null ? null : resumoDoArquivo(f, a.texto), bytes: a.bytes, grande: a.grande, texto: a.texto });
    }
  }
  // a ordem: a do fluxo, com os deltas depois dos requisitos, o que o projeto pôs a mais e, no fim, o CT.csv
  const ordem = (x) => { const k = DOCS_SPEC.findIndex(([n]) => n === x.arquivo); return x.formato === "csv" ? 99 : x.arquivo.startsWith("specs/") ? 3.5 : k < 0 ? 50 : k; };
  const arquivos = [...daSpec.values()].sort((a, b) => ordem(a) - ordem(b) || a.arquivo.localeCompare(b.arquivo));
  const usadas = (lista, sufixo = "") => pastas.filter((p) => lista.some((x) => x.caminho.startsWith(`${p.pasta}/`))).map((p) => ({ caminho: p.pasta + sufixo, origem: p.origem }));
  const spec = arquivos.length ? { pastas: usadas(arquivos), arquivos } : null;

  // o elm/: um arquivo por artefato, com a ação e a versão de referência que moram nos Artefatos afetados da ficha
  const afetados = artefatosAfetados(documentos.find((x) => x.tipo === "ficha")), doElm = new Map(), peso = { projeto: 0, arquivada: 1, worktree: 2 };
  for (const p of [...pastas].sort((a, b) => peso[a.origem] - peso[b.origem])) for (const f of listar(`${p.pasta}/elm`).filter((x) => /\.md$/i.test(x))) {
    if (doElm.has(f)) continue;
    const a = ler(`${p.pasta}/elm/${f}`);
    if (!a) continue;
    const { corpo, ...fm } = lerArquivoElm(a.texto ?? a.comeco), nome = idDoArquivoElm(f), af = nome && afetados.find((x) => mesmoId(x.id, nome.id));
    doElm.set(f, { id: nome?.id ?? null, titulo: fm.titulo ?? nome?.slug.replace(/-/g, " ") ?? f, arquivo: f, caminho: `${p.pasta}/elm/${f}`, origem: p.origem, acao: af?.acao ?? null, versao: af?.versao ?? null,
      estado: fm.estado, status: fm.status, aprovado: fm.aprovado, tipo: fm.tipo, fontes: fm.fontes, publicado: fm.publicado, bytes: a.bytes, grande: a.grande, texto: a.grande ? null : corpo });
  }
  // na ordem da ficha, com o "sem arquivo" no lugar dele; depois, os arquivos que a ficha não cita
  const soltos = [...doElm.values()], tem = soltos.length > 0;
  const daFicha = afetados.map((af) => { const k = soltos.findIndex((x) => mesmoId(x.id, af.id)); return k >= 0 ? soltos.splice(k, 1)[0] : { id: af.id, titulo: null, arquivo: null, caminho: null, origem: null, acao: af.acao, versao: af.versao, estado: "sem-arquivo" }; });
  const linhas = [...daFicha, ...soltos], conta = (e) => linhas.filter((x) => x.estado === e).length;
  // a Publicação é a do status.md da spec (`pendente` até a sa-elm.publicar, depois do merge)
  const publicacao = tabela(daSpec.get("status.md")?.texto ?? "", "Campo").find((x) => x.Campo === "Publicação")?.Valor;
  const elm = tem || (comElm && afetados.length) ? { pastas: usadas(linhas.filter((x) => x.arquivo), "/elm"), arquivos: linhas, publicacao: semValor(publicacao) ? null : publicacao,
    resumo: { arquivos: linhas.filter((x) => x.arquivo).length, aprovados: conta("aprovado"), vigentes: conta("vigente"), rascunho: conta("rascunho"), sem_arquivo: conta("sem-arquivo") } } : null;
  return { elm, spec };
}

// ---------- os protótipos ----------

// o que o painel mostra de um protótipo: a imagem no leitor; o HTML e o PDF abrem numa aba, isolados (sandbox)
export const TIPO_PROTOTIPO = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", html: "text/html; charset=utf-8", htm: "text/html; charset=utf-8", pdf: "application/pdf" };
const EH_IMAGEM = /\.(png|jpe?g|gif|webp)$/i;

/** As versões do protótipo de um item, só do que está em arquivo dentro do projeto: na fatia e no bug, `prototipos/` da
 *  pasta da spec (as do `pastasDaSpec`, a primeira que tem cada arquivo); no épico, `prototipos/<id>-*` da pasta de
 *  planejamento da equipe.
 *  Os arquivos soltos (fora de `v<N>/`) são a versão em preparo. → { pastas, versoes: [{ versao, arquivos }] } ou nulo. */
export function prototiposDe(raiz, card, PLAN = planDe(raiz, { id: card.id })) {
  let real = raiz;
  try { real = fs.realpathSync(raiz); } catch { /* a raiz como veio */ }
  const dentro = (rel) => { try { const f = fs.realpathSync(path.join(real, rel)); return f.startsWith(real + path.sep) ? f : null; } catch { return null; } };
  const listar = (rel) => { const d = dentro(rel); try { return d && fs.statSync(d).isDirectory() ? fs.readdirSync(d, { recursive: true }).map((x) => String(x).split(path.sep).join("/")).sort() : []; } catch { return []; } };
  const pastas = card.tipo === "fatia" || card.tipo === "bug" ? pastasDaSpec(raiz, card.id, (d) => { const x = dentro(d); try { return x ? fs.readdirSync(x) : []; } catch { return []; } }).map((p) => ({ caminho: `${p.pasta}/prototipos`, origem: p.origem }))
    : card.tipo === "épico" ? listar(`${PLAN}/prototipos`).filter((x) => !x.includes("/") && nomeDoId(x, card.id)).map((x) => ({ caminho: `${PLAN}/prototipos/${x}`, origem: "projeto" })) : [];
  const vistos = new Map();
  for (const p of pastas) for (const rel of listar(p.caminho)) {
    const ext = rel.split(".").pop().toLowerCase(), f = dentro(`${p.caminho}/${rel}`);
    if (!TIPO_PROTOTIPO[ext] || !f || vistos.has(rel)) continue;
    let bytes = 0;
    try { const st = fs.statSync(f); if (!st.isFile()) continue; bytes = st.size; } catch { continue; }
    const versao = rel.match(/^(v\d+)\//)?.[1] ?? null;
    vistos.set(rel, { arquivo: versao ? rel.slice(versao.length + 1) : rel, versao, caminho: `${p.caminho}/${rel}`, origem: p.origem, imagem: EH_IMAGEM.test(rel), formato: ext, bytes });
  }
  if (!vistos.size) return null;
  const num = (v) => (v ? Number(v.slice(1)) : Infinity), porVersao = new Map();
  for (const a of vistos.values()) porVersao.set(a.versao, [...(porVersao.get(a.versao) ?? []), a]);
  const versoes = [...porVersao.entries()].sort((a, b) => num(b[0]) - num(a[0])).map(([versao, arquivos]) => ({ versao, arquivos: arquivos.sort((a, b) => a.arquivo.localeCompare(b.arquivo)) }));
  return { pastas: pastas.filter((p) => [...vistos.values()].some((a) => a.caminho.startsWith(`${p.caminho}/`))), versoes };
}

/** O arquivo de protótipo que a página pede (`/item/<id>/arquivo?c=<caminho>`): só um da lista do item, conferido de novo
 *  pelo caminho real dentro do projeto. → { corpo: Buffer, tipo, cabecalhos } ou nulo. */
export function arquivoDoPrototipo(raiz, prototipos, caminho) {
  const a = prototipos?.versoes.flatMap((v) => v.arquivos).find((x) => x.caminho === caminho);
  if (!a) return null;
  let real = raiz;
  try { real = fs.realpathSync(raiz); } catch { /* a raiz como veio */ }
  try {
    const f = fs.realpathSync(path.join(real, a.caminho));
    if (!f.startsWith(real + path.sep) || !fs.statSync(f).isFile()) return null;
    // o HTML e o PDF do protótipo nunca rodam na origem do painel, que grava e abre terminal: sandbox sem allow-same-origin
    const cabecalhos = { "x-content-type-options": "nosniff", ...(a.imagem ? {} : { "content-security-policy": "sandbox allow-scripts; default-src 'self' 'unsafe-inline' data:" }) };
    return { corpo: fs.readFileSync(f), tipo: TIPO_PROTOTIPO[a.formato], cabecalhos };
  } catch { return null; }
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
    for (const c of lerComentarios(`## Comentários\n${d.secoes.find((s) => s.titulo === "Comentários")?.texto ?? ""}`)) ev(c.data, c.usuario, "comentou", arq, c.texto.split("\n")[0].slice(0, 160));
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
  return texto.slice(i, fim < 0 ? undefined : fim).split("\n").map((l) => l.match(new RegExp(`^-\\s+(${ID_FONTE})\\s+·\\s+(.*)$`))).filter((m) => m && !/^sem feedback/i.test(m[2])).map((m) => ({ id: m[1], texto: m[2].trim() }));
}

// ---------- os dados da página ----------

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
  try { const cfg = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); base = eq?.branch_base ?? null; comElm = Boolean(cfg.elm && typeof cfg.elm === "object"); } catch { /* sem agentes.json */ }
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  const pasta = { branch, base, na_base: !base || !branch || branch === base };
  const term = local ? { disponivel: false, motivo: "nao-verificado", ...terminal } : { disponivel: false, motivo: "rede" };
  const ctx = { local, usuario, membros, tarefas, autor_mr: mrAberto?.autor ?? null, prd_aprovado: Boolean(prd?.aprovado), terminal: term, clis, gravacao };
  const passo = proximoPasso(card, ctx);
  // as ações sem agente que o item aceita agora (as do quadro), com o motivo das que estão desligadas
  const mesclados = Object.fromEntries(st.quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado]));
  const transicoes = local && usuario ? transicoesDe(raiz, card, { usuario, agora, mesclados, equipe: eq?.sigla ?? null }) : [];
  // os comentários do item (a seção Comentários do documento dele) e se quem abriu a página pode comentar agora
  const docCom = documentos.find((x) => x.tipo === DOC_DOS_COMENTARIOS[card.tipo]);
  const comentarios = docCom ? lerComentarios(lerTexto(path.join(raiz, docCom.arquivo))) : [];
  let comenta = { ok: false, motivo: local ? FORA_DA_EQUIPE : "pela rede, a página só mostra" };
  if (local && usuario) try { preparar(raiz, { tipo: "comentar", id, sonda: true }, { usuario, agora, equipe: eq?.sigla ?? null }); comenta = { ok: true, motivo: null }; } catch (e) { comenta = { ok: false, motivo: e.message }; }
  // o comando de cada CLI e modo, para a página mostrar antes de abrir e para copiar sem o terminal
  for (const p of [passo, ...passo.alternativas]) {
    p.comandos = {};
    if (p.fluxo) for (const c of clis) if (c.comando && c.agentes.includes(p.agente)) p.comandos[c.id] = Object.fromEntries(MODOS.map((m) => [m, comandoDe({ cli: c.id, modo: m, agente: p.agente, prompt: p.prompt }).mostra]));
  }
  const TERMINAIS_ = new Set(["concluida", "concluido", "cancelada", "cancelado"]), arqCron = path.join(raiz, PLAN, "cronograma.md"), cronTexto = !TERMINAIS_.has(card.status) && fs.existsSync(arqCron) ? lerTexto(arqCron) : null;
  const resumoDe = (x) => { const c = st.quadro.itens.find((y) => y.id.toLowerCase() === x.toLowerCase()); return { id: c?.id ?? x, titulo: c?.titulo ?? null, feito: Boolean(c && TERMINAIS_.has(c.status)) }; };
  return {
    versao: 1, sabia: st.sabia, projeto: st.projeto, equipe: st.equipe, planejamento: PLAN, gerado_em: st.gerado_em, usuario, local,
    item: { ...card, relator: semValor(linha.relator) ? null : linha.relator, obs: semValor(linha.obs) ? null : linha.obs },
    sprint: st.sprint, tarefas, em_curso: emCurso, pasta,
    filhas: st.quadro.itens.filter((c) => c.pai === id).map((c) => ({ id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, coluna: c.coluna, responsavel: c.responsavel })),
    pai: card.pai ? (({ id: i, titulo }) => ({ id: i, titulo }))(st.quadro.itens.find((c) => c.id === card.pai) ?? { id: card.pai, titulo: null }) : null,
    colunas: { ...Object.fromEntries(st.quadro.colunas.map((c) => [c.id, c.nome])), ...SITUACOES }, grupo: st.quadro.grupo,
    documentos, ...especificacaoDe(raiz, card, documentos, { comElm }), prototipos: prototiposDe(raiz, card, PLAN), comentarios, comenta, timeline: timelineDe({ linha, card, sprints, documentos }), passo, transicoes,
    epicos: st.quadro.itens.filter((c) => c.tipo === "épico" && !["concluido", "cancelado"].includes(c.status)).map((c) => ({ id: c.id, titulo: c.titulo })),
    trabalho: trabalhoNaSprint({ tipo: card.tipo, status: card.status }),
    clis: clis.map((c) => ({ id: c.id, nome: c.nome, comando: Boolean(c.comando), agentes: c.agentes })),
    modos: { lista: MODOS, padrao: MODO_PADRAO, escolher: ESCOLHER_MODO },
    terminal: { ...term, sessao }, gravacao, pessoas: st.quadro.pessoas, ids: st.quadro.itens.map((c) => c.id), tags: st.quadro.tags ?? [], releases: st.quadro.releases ?? [],
    // as precedências: quem este item espera e quem espera por ele, com o status; e o período do cronograma
    precedencia: { depende: (card.depende ?? []).map((x) => resumoDe(x)), segura: st.quadro.itens.filter((c) => (c.depende ?? []).some((x) => x.toLowerCase() === id.toLowerCase())).map((c) => resumoDe(c.id)), candidatos: st.quadro.itens.filter((c) => c.id !== id && c.id !== card.pai && c.tipo !== "sustentação" && !TERMINAIS_.has(c.status)).map((c) => ({ id: c.id, titulo: c.titulo })) },
    planejado: lerCronograma(cronTexto)?.onde.get(id.toLowerCase())?.nome ?? null,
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
/* a página rola inteira: o cabeçalho do item sobe com a rolagem e a leitura fica com a janela toda; o terminal,
   aberto, fica preso ao pé */
body{height:auto;min-height:100dvh;overflow:visible}
.item-corpo{flex:1 0 auto;display:grid;grid-template-columns:minmax(0,1fr) 360px;column-gap:40px;background:var(--mesa)}
.item-principal{min-width:0;padding:16px 4px 28px 0}
.term{position:sticky;bottom:0;z-index:5}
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

/* as abas ELM e Spec: uma folha com de onde os arquivos vieram, o resumo e uma linha por arquivo, que abre o leitor */
.item-principal>.seg button b{margin-left:6px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
.arqs{border-radius:var(--r);background:var(--card);box-shadow:var(--sombra);padding:14px 24px 12px;min-width:0}
.arqs .ponto{margin-right:6px}
.ponto.ok{--cor:var(--brand)}
.ponto.neutro{--cor:var(--muted)}
.arq-de{margin:0;font-size:13px;line-height:20px;color:var(--muted);overflow-wrap:anywhere}
.arq-resumo{display:flex;flex-wrap:wrap;gap:4px 18px;margin:10px 0 0;font-size:14px;line-height:20px;color:var(--ink)}
.arq-resumo b{color:var(--title);font-weight:600}
.arq-lista{margin-top:10px}
.arq-l{display:grid;grid-template-columns:120px minmax(0,1fr) 76px 220px 16px;gap:12px;align-items:center;width:100%;margin:0;padding:10px 6px;border:0;border-top:1px solid var(--fio);border-radius:0;background:none;text-align:left;font:400 14px/20px var(--body);color:var(--ink)}
.arqs.spec .arq-l{grid-template-columns:minmax(0,1fr) minmax(0,auto) 16px}
button.arq-l{cursor:pointer}
button.arq-l:hover{background:var(--suave)}
.arq-id{font:600 13px/18px var(--mono);color:var(--title);overflow-wrap:anywhere}
.arq-tit{min-width:0}
.arq-tit b{display:block;font-weight:500;color:var(--title);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arq-tit small{display:block;font:400 12px/16px var(--mono);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arq-acao{justify-self:start;padding:2px 8px;border-radius:999px;background:var(--suave);font-size:12px;line-height:16px;color:var(--title)}
.arq-acao.inclui{background:color-mix(in srgb,var(--brand) 20%,var(--card))}
.arq-acao.exclui{background:color-mix(in srgb,var(--critico) 18%,var(--card))}
.arq-acao.sem{padding:2px 0;background:none;color:var(--muted)}
.arq-est{font-size:13px;line-height:18px;color:var(--ink)}
.arq-est small{display:block;font-size:12px;line-height:16px;color:var(--muted)}
.arq-abre{color:var(--muted);justify-self:end}
.arq-l.falta .arq-tit b{font-weight:400;color:var(--muted)}
.arq-pe{margin:0;padding-top:10px;border-top:1px solid var(--fio);font-size:12px;line-height:18px;color:var(--muted)}

/* a aba Protótipos: as capturas em grade, o HTML e o PDF numa linha que abre numa aba */
.proto-v{display:flex;align-items:baseline;gap:10px;margin:16px 0 8px;font:600 15px/22px var(--display);color:var(--title)}
.proto-v small{font:400 12px/16px var(--body);color:var(--muted)}
.proto-arqs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.proto-arq{display:block;padding:8px 12px;border:1px solid var(--fio);border-radius:var(--r-sm);text-decoration:none;color:var(--title)}
.proto-arq:hover{background:var(--suave)}
.proto-arq b{display:block;font-weight:500}
.proto-arq small{display:block;font-size:12px;line-height:16px;color:var(--muted)}
.proto-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-bottom:6px}
.proto-img{display:flex;flex-direction:column;gap:6px;margin:0;padding:8px;border:1px solid var(--fio);border-radius:var(--r-sm);background:none;cursor:pointer;text-align:left;font:400 12px/16px var(--mono);color:var(--muted)}
.proto-img:hover{background:var(--suave)}
.proto-img img{width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top;border-radius:4px;background:var(--suave)}
.proto-img span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.l-img{margin:0;text-align:center}
.l-img img{max-width:100%;height:auto;border:1px solid var(--fio);border-radius:var(--r-sm)}

/* o leitor: o documento abre num diálogo grande, com a coluna de leitura e a rolagem dele */
#leitor{width:min(1100px,92vw);height:92dvh;max-width:none;max-height:none;overflow:hidden;border-radius:var(--r)}
.l-caixa{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100%}
.l-topo{display:flex;align-items:flex-start;gap:14px;padding:14px 20px;border-bottom:1px solid var(--fio)}
.l-topo>div{min-width:0;margin-right:auto}
#leitor .l-topo h2{font:600 17px/24px var(--display);letter-spacing:0;overflow-wrap:anywhere}
.l-topo small{display:block;font:400 12px/16px var(--mono);color:var(--muted);overflow-wrap:anywhere}
.l-est{font-size:13px;line-height:18px;color:var(--ink);white-space:nowrap}
.l-est small{display:block;font-size:12px;line-height:16px;color:var(--muted)}
.l-est .ponto{margin-right:6px}
.l-corpo{min-width:0;overflow:auto;padding:22px max(20px,calc((100% - 780px)/2));font-size:15px;line-height:24px;color:var(--ink)}
#leitor .l-corpo :is(h2,h3,h4,h5){margin:22px 0 6px;letter-spacing:0;color:var(--title)}
#leitor .l-corpo h2{font:600 20px/28px var(--display)}
#leitor .l-corpo h3{font:600 17px/24px var(--display)}
#leitor .l-corpo h4{font:600 15px/22px var(--body)}
#leitor .l-corpo h5{font:600 14px/20px var(--body);color:var(--muted)}
#leitor .l-corpo>:first-child{margin-top:0}
#leitor .l-corpo p{margin:0 0 12px;font-size:15px;line-height:24px}
#leitor .l-corpo :is(ul,ol){margin:0 0 12px;padding-left:22px;font-size:15px}
#leitor .l-corpo li+li{margin-top:2px}
#leitor .l-corpo .dor li{font-size:15px;line-height:22px}
.l-corpo table{width:100%;margin:0 0 14px;border-collapse:collapse;font-size:14px;line-height:20px}
.l-corpo :is(th,td){padding:6px 12px 6px 0;text-align:left;vertical-align:top;border-bottom:1px solid var(--fio)}
.l-corpo th{font:600 12px/18px var(--body);color:var(--muted);white-space:nowrap}
.l-corpo pre{margin:0 0 12px;padding:10px 12px;border-radius:var(--r-sm);background:var(--suave);font:400 13px/19px var(--mono);overflow-x:auto}
.l-corpo hr{margin:18px 0;border:0;border-top:1px solid var(--fio)}
#leitor .l-corpo .l-meta{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0 0 16px;padding-bottom:12px;border-bottom:1px solid var(--fio);font-size:13px;line-height:18px;color:var(--muted)}
.l-meta b{font-weight:500;color:var(--title)}
#leitor .l-corpo .l-aviso{color:var(--muted)}
.l-pe{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:10px 20px;border-top:1px solid var(--fio);font-size:12px;line-height:18px;color:var(--muted)}
.l-pe .l-dica{margin-left:auto}

/* a timeline: uma folha, o dia numa coluna à esquerda e os fatos dele num trilho; à direita, de onde o fato foi lido */
.coms{border-radius:var(--r);background:var(--card);box-shadow:var(--sombra);padding:20px 24px}
.coms form{display:grid;gap:8px}
.coms label{font:600 13px/18px var(--body);color:var(--title)}
.coms textarea{width:100%;min-height:76px;resize:vertical;padding:10px 12px;border:0;border-radius:var(--r-sm);background:var(--suave);color:var(--title);font:400 15px/22px var(--body)}
.coms textarea:disabled{opacity:.6}
.coms-pe{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.coms-pe span{flex:1;min-width:180px;font-size:13px;color:var(--muted)}
.coms-pe .erro{flex-basis:100%;order:3;margin:0;color:var(--critico,#b42318);font-size:13px}
.coms ol{list-style:none;margin:20px 0 0;padding:0;display:grid}
.coms li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;padding:16px 0;border-top:1px solid var(--fio)}
.coms .quem{display:flex;gap:10px;align-items:baseline;margin:3px 0 4px;font-size:14px}
.coms .quem b{color:var(--title);font-weight:600}
.coms time{color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
.coms>.vazio{margin:20px 0 0;padding-top:16px;border-top:1px solid var(--fio)}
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
.item-barra{--tipo:var(--muted);padding:22px 0 28px;display:grid;align-content:start}
.bloco-b{padding:16px 0;border-top:1px solid var(--fio)}
.tags-l{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.tags-l .tag{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:11px;background:var(--suave);font:500 12px/1 var(--body);color:var(--title);text-decoration:none}
.tags-l .tag:hover{background:var(--suave-h)}
.tags-l .sem{color:var(--muted);font-size:13px}
.btn-l{border:0;background:none;padding:0 4px;font:500 13px/22px var(--body);color:var(--brand);cursor:pointer}
.dep-l{display:grid;gap:4px;margin:0;padding:0;list-style:none;font-size:13px;line-height:18px}
.dep-l .ok{color:var(--muted)}
.dep-s{margin-top:12px}
:is(#tags-f,#release-f,#depende-f){display:grid;gap:8px;margin-top:8px}
:is(#tags-f input,#release-f select,#depende-f input){height:32px;padding:0 8px;border:1px solid var(--fio);border-radius:var(--r-sm);background:var(--card);color:var(--title);font:inherit}
.tags-bt{display:flex;justify-content:flex-end;gap:6px}
.parece-tag{margin:0;padding:0;list-style:none;font-size:13px;color:var(--title)}
.parece-tag li{margin:4px 0}
.parece-tag button{border:0;border-radius:var(--r-sm);background:var(--suave);padding:2px 8px;font:500 13px/18px var(--body);color:var(--title);cursor:pointer}
.parece-tag small{color:var(--muted)}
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
  .item-corpo{grid-template-columns:minmax(0,1fr)}
  .item-principal{padding:14px 0 8px}
  .item-barra{padding:12px 0 24px}
  .item-cab{grid-template-columns:minmax(0,1fr)}
  .acao{justify-items:start;padding-top:4px}
  .acao .linha{justify-content:flex-start}
  .passo{text-align:left}
  .sem-agente{justify-items:start}
  .sec,.doc-topo,.doc-vazias{padding-left:16px;padding-right:16px}
  .tl{padding:4px 16px}
  .arqs{padding:12px 16px 10px}
  .arq-l,.arqs.spec .arq-l{display:flex;flex-wrap:wrap;gap:4px 12px}
  .arq-tit{flex-basis:100%;order:9}
  .arq-abre{margin-left:auto}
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
 *  (abas, o leitor, diálogos e o terminal). O conteúdo dos arquivos do `elm/` e da spec vai formatado aqui, num
 *  <template> por arquivo. O xterm.js só entra quando o terminal está disponível. */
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
  const impedimento = m ? `<p class="impedimento">${ponto("critico")}<span><b>Impedido${c.impedida_dias != null ? ` há ${plural(c.impedida_dias, "dia", "dias")}` : ""}:</b> ${esc(m.texto ?? "sem motivo registrado")}${m.por ? ` · por ${esc(m.por)}` : ""}${m.desde ? ` · desde ${dataBr(m.desde)}` : ""}${m.ate ? ` · previsão ${dataBr(m.ate)}` : ""}</span></p>${(c.impedida_por ?? []).length ? `<ul class="item-avisos" aria-label="Itens que impedem">${c.impedida_por.map((r) => `<li>${esc(r.id)}${r.titulo ? ` · ${esc(r.titulo)}` : ""}: ${esc(r.status === "em-andamento" ? d.grupo : d.colunas[r.status] ?? r.status ?? "não achado")}${r.situacao === "sem-conferir" ? " (sem conferir)" : ""}</li>`).join("")}</ul>` : ""}` : "";
  const cab = `<section class="item-cab" data-tipo="${esc(c.tipo)}" aria-label="Item ${esc(c.id)}">
  <div class="item-o-que">
    <nav class="migalha" aria-label="Voltar"><a href="${esc(d.base ?? "")}/">${VOLTA}Quadro</a></nav>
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
    const topo = `<span class="selo${ap ? " ok" : ""}">${ap ? "Aprovado" : ap === null ? "Sem aprovação" : esc(doc.nome)}</span>${ap ? `<span><b>${esc(nome(ap.usuario))}</b> · ${dataBr(ap.data)}${ap.anuencia ? ` · anuência de ${esc(nome(ap.anuencia))}` : ""}</span>` : ""}${campos.length ? `<span class="campos">${campos.filter(([, v]) => !semValor(v)).map(([k, v]) => `<span>${esc(k)} <b>${emLinha(v, ids)}</b></span>`).join("")}</span>` : ""}<span class="arq">${esc(doc.arquivo.replace(`${d.planejamento}/`, ""))}</span>`;
    const feitas = doc.secoes.filter((s) => s.titulo !== "Comentários").map((s) => [s, secao(doc, s)]), vazias = feitas.filter(([, h]) => !h).map(([s]) => s.titulo);
    return `<article class="doc"><header class="doc-topo">${topo}</header>${feitas.filter(([, h]) => h).map(([, h]) => h).join("\n")}${vazias.length ? `<p class="doc-vazias">Sem conteúdo: ${esc(vazias.join(", "))}.</p>` : ""}</article>`;
  };
  const NOME_SITU = (f) => (f.status === "em-andamento" ? d.colunas[f.coluna] ?? f.coluna : d.colunas[f.status] ?? f.status);
  const fatias = c.tipo === "épico" ? `<h2>Fatias</h2><section class="doc">${d.filhas.length ? `<ul class="filhas">${d.filhas.map((f) => `<li><a href="/item/${esc(f.id)}">${esc(f.id)}</a>${esc(f.titulo ?? "sem título")}<span>${esc(NOME_SITU(f))}${f.responsavel ? ` · ${esc(nome(f.responsavel))}` : ""}</span></li>`).join("")}</ul>` : '<p class="vazio">Ainda sem fatias: nascem ao fatiar o épico.</p>'}</section>` : "";
  const abaDoc = c.tipo === "épico" ? "Documentos" : c.tipo === "sustentação" ? "Registro" : "Ficha";
  const semDoc = `<p class="vazio">${c.tipo === "épico" ? `O épico ainda não tem pitch nem PRD em ${esc(d.planejamento)}/epicos/.` : c.tipo === "sustentação" ? `O item ainda não tem registro em ${esc(d.planejamento)}/sustentacao/.` : `O item ainda não tem ficha em ${esc(d.planejamento)}/fatias/.`}</p>`;
  // o épico que já tem fatias abre por elas: é nelas que o trabalho segue
  const docs = `<div class="painel" data-painel="doc">${d.filhas.length ? fatias : ""}${d.documentos.length ? d.documentos.map((doc) => (d.documentos.length > 1 ? `<h2>${esc(doc.nome)}</h2>` : "") + documento(doc)).join("\n") : `<section class="doc">${semDoc}</section>`}${d.filhas.length ? "" : fatias}</div>`;

  // as abas ELM e Spec: de onde os arquivos vieram, o resumo e uma linha por arquivo; o conteúdo já vai formatado num
  // <template> ao lado da linha, e o leitor só o mostra. Tudo o que vem de arquivo passa pelo `esc`
  const pt = (k) => `<span class="ponto ${k}" aria-hidden="true"></span>`, kb = (n) => `${Math.round(n / 1024)} KB`;
  const ORIGEM = { worktree: "na worktree do item", projeto: `na pasta do projeto${d.pasta.branch ? `, na branch <code>${esc(d.pasta.branch)}</code>` : ""}`, arquivada: "spec arquivada" };
  const deOnde = (ps) => `<p class="arq-de">${ps.map((x) => `<code>${esc(x.caminho)}/</code> · ${ORIGEM[x.origem]}`).join("<br>")}</p>`;
  const variasPastas = (ps) => new Set(ps.map((x) => x.origem)).size > 1;
  const grande = (a) => `<p class="l-aviso">Arquivo grande (${kb(a.bytes)}): abra no editor, em <code>${esc(a.caminho)}</code>.</p>`;
  const versaoBr = (v) => { const m = String(v ?? "").match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/); return m ? `${dataBr(m[1])}${m[2] ? ` ${m[2]}` : ""}` : v ?? "—"; };
  const linhaArq = (a, celulas, tituloLeitor, corpo) => `<button type="button" class="arq-l" data-ler data-titulo="${esc(tituloLeitor)}" data-arquivo="${esc(a.caminho)}">${celulas}<span class="arq-abre" aria-hidden="true">⤢</span></button><template>${corpo}</template>`;
  const ESTADO = {
    aprovado: (a) => `${pt("ok")}Aprovado<small>${esc(nome(a.aprovado.por))} · ${dataBr(a.aprovado.em)}</small>`, vigente: () => `${pt("neutro")}Vigente<small>o original do commit de referência</small>`,
    rascunho: () => `${pt("atencao")}Rascunho<small>falta a aprovação do especificador</small>`, "sem-status": (a) => `${pt("neutro")}Sem status${a.status ? `<small>status: ${esc(a.status)}</small>` : ""}`, "sem-arquivo": () => `${pt("critico")}Sem arquivo`,
  };
  const acaoDe = (a) => (a.acao ? `<span class="arq-acao ${esc(a.acao)}">${esc(a.acao)}</span>` : '<span class="arq-acao sem" title="Fora dos Artefatos afetados da ficha">—</span>');
  const linhaElm = (a) => {
    const cels = `<span class="arq-id">${esc(a.id ?? "—")}</span><span class="arq-tit"><b>${a.arquivo ? esc(a.titulo) : "Está nos Artefatos afetados da ficha, sem arquivo em elm/"}</b><small>${a.arquivo ? esc(a.arquivo) + (variasPastas(d.elm.pastas) ? ` · ${a.origem === "worktree" ? "worktree" : a.origem === "arquivada" ? "arquivada" : "pasta do projeto"}` : "") : "baixe pela sa-especificar.elm"}</small></span>${acaoDe(a)}<span class="arq-est">${ESTADO[a.estado](a)}</span>`;
    if (!a.arquivo) return `<div class="arq-l falta">${cels}<span></span></div>`;
    // o frontmatter não entra no corpo: vira a linha de metadados
    const meta = [["Tipo", a.tipo], ["Ação", a.acao], ["Versão de referência", a.acao ? versaoBr(a.versao) : null], ["Fontes", a.fontes.join(" · ")], ["Publicado", a.publicado]].filter(([, v]) => v).map(([k, v]) => `<span>${k} <b>${esc(v)}</b></span>`).join("");
    const texto = a.grande ? grande(a) : mdParaHtml(a.texto, ids, { documento: true }) || '<p class="l-aviso">O arquivo não tem corpo.</p>';
    return linhaArq(a, cels, `${a.id ? `${a.id} · ` : ""}${a.titulo}`, `${meta ? `<p class="l-meta">${meta}</p>` : ""}${texto}`);
  };
  const re = d.elm?.resumo;
  const abaElm = !d.elm ? "" : `<div class="painel" data-painel="elm" hidden><section class="arqs elm" aria-label="Arquivos do elm/">
    ${d.elm.pastas.length ? deOnde(d.elm.pastas) : '<p class="arq-de">A pasta <code>elm/</code> da spec ainda não existe na pasta do projeto.</p>'}
    <p class="arq-resumo"><span><b>${re.arquivos}</b> ${re.arquivos === 1 ? "arquivo" : "arquivos"}</span><span>${pt("ok")}<b>${re.aprovados}</b> ${re.aprovados === 1 ? "aprovado" : "aprovados"}</span>${re.vigentes ? `<span>${pt("neutro")}<b>${re.vigentes}</b> ${re.vigentes === 1 ? "vigente" : "vigentes"}</span>` : ""}<span>${pt("atencao")}<b>${re.rascunho}</b> em rascunho</span><span>${pt("critico")}<b>${re.sem_arquivo}</b> sem arquivo</span>${d.elm.publicacao ? `<span>Publicação: <b>${esc(d.elm.publicacao)}</b></span>` : ""}</p>
    <div class="arq-lista">${d.elm.arquivos.map(linhaElm).join("")}</div>
    <p class="arq-pe">Só leitura · o texto oficial que o item muda: a ação e a versão de referência vêm dos Artefatos afetados da ficha; muda pela <code>sa-especificar.elm</code> e sobe ao DOORS pela <code>sa-elm.publicar</code>, depois do merge</p>
  </section></div>`;
  const tabelaCsv = (texto) => { const { cab, linhas } = lerCsv(texto), cel = (x) => esc(x).replace(/\n/g, "<br>"); return cab.length ? `<table><thead><tr>${cab.map((x) => `<th>${cel(x)}</th>`).join("")}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((x) => `<td>${cel(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""; };
  const linhaSpec = (a) => linhaArq(a, `<span class="arq-tit"><b>${esc(a.nome)}</b><small>${esc(a.arquivo)}${a.linhas != null ? ` · ${plural(a.linhas, "linha", "linhas")}` : a.grande ? ` · ${kb(a.bytes)}` : ""}${variasPastas(d.spec.pastas) ? ` · ${a.origem === "worktree" ? "worktree" : a.origem === "arquivada" ? "arquivada" : "pasta do projeto"}` : ""}</small></span><span class="arq-est">${a.resumo ? esc(a.resumo) : ""}</span>`,
    a.nome, a.grande ? grande(a) : (a.formato === "csv" ? tabelaCsv(a.texto) : mdParaHtml(a.texto, ids, { documento: true })) || '<p class="l-aviso">O arquivo está vazio.</p>');
  const abaSpec = !d.spec ? "" : `<div class="painel" data-painel="spec" hidden><section class="arqs spec" aria-label="Documentos da spec">
    ${deOnde(d.spec.pastas)}
    <div class="arq-lista">${d.spec.arquivos.map(linhaSpec).join("")}</div>
    <p class="arq-pe">Só leitura · o que existe na pasta da spec; a trilha trivial não tem pasta, e o plano vive na branch do item até o merge</p>
  </section></div>`;
  // a aba Protótipos: uma folha por versão (a mais nova primeiro, os soltos em preparo no topo); a imagem abre no
  // leitor, o HTML e o PDF numa aba nova, isolados pelo sandbox de quem serve
  const urlArq = (a) => `/item/${encodeURIComponent(c.id)}/arquivo?c=${encodeURIComponent(a.caminho)}`;
  const linhaProto = (a) => a.imagem
    ? `<button type="button" class="proto-img" data-ler data-titulo="${esc(a.arquivo)}" data-arquivo="${esc(a.caminho)}"><img src="${esc(urlArq(a))}" alt="${esc(a.arquivo)}" loading="lazy"><span>${esc(a.arquivo)}</span><span class="arq-est" hidden>${kb(a.bytes)}</span></button><template><figure class="l-img"><img src="${esc(urlArq(a))}" alt="${esc(a.arquivo)}"></figure></template>`
    : `<a class="proto-arq" href="${esc(urlArq(a))}" target="_blank" rel="noopener"><b>${esc(a.arquivo)}</b><small>${esc(a.formato.toUpperCase())} · ${kb(a.bytes)} · abre numa aba</small></a>`;
  const abaProto = !d.prototipos ? "" : `<div class="painel" data-painel="prototipos" hidden><section class="arqs proto" aria-label="Protótipos">
    ${deOnde(d.prototipos.pastas)}
    ${d.prototipos.versoes.map((v) => `<h3 class="proto-v">${v.versao ? esc(v.versao) : "Em preparo"}<small>${plural(v.arquivos.length, "arquivo", "arquivos")}${v.versao ? "" : " · soltos, ainda sem versão"}</small></h3>
    ${v.arquivos.some((a) => !a.imagem) ? `<div class="proto-arqs">${v.arquivos.filter((a) => !a.imagem).map(linhaProto).join("")}</div>` : ""}
    ${v.arquivos.some((a) => a.imagem) ? `<div class="proto-grade">${v.arquivos.filter((a) => a.imagem).map(linhaProto).join("")}</div>` : ""}`).join("")}
    <p class="arq-pe">Só leitura · as versões que o cliente vê, com as capturas das telas; registra e aprova pela <code>sa-especificar.prototipo</code></p>
  </section></div>`;
  const leitor = d.elm || d.spec || d.prototipos ? `<dialog id="leitor" aria-labelledby="l-tit"><div class="l-caixa"><header class="l-topo"><div><h2 id="l-tit"></h2><small id="l-arq"></small></div><span class="l-est" id="l-est"></span><button type="button" class="btn" id="l-fechar" aria-label="Fechar o leitor">Fechar ✕</button></header><div class="l-corpo" id="l-corpo"></div><footer class="l-pe"><button type="button" class="btn" id="l-ant">← Anterior</button><button type="button" class="btn" id="l-prox">Próximo →</button><span id="l-pos"></span><span class="l-dica">Esc fecha · ← → trocam de documento</span></footer></div></dialog>` : "";

  // a timeline
  const tl = `<div class="tl" data-painel="timeline" hidden>${d.timeline.length ? d.timeline.map((g) => `<section><h2>${dataBr(g.data)}<span>${plural(g.eventos.length, "fato", "fatos")}</span></h2><ol>${g.eventos.map((e) =>
    `<li>${av(e.quem)}<div>${e.quem ? `<b>${esc(nome(e.quem))}</b> ` : ""}${emLinha(e.texto, ids)}${e.nota ? `<span class="nota">${emLinha(e.nota, ids)}</span>` : ""}</div><span class="fonte">${esc(e.fonte)}</span></li>`).join("")}</ol></section>`).join("") : '<p class="vazio">Sem fatos com data para este item.</p>'}</div>`;

  // os comentários: do mais novo para o mais antigo, com a caixa de escrever em cima; grava pelo /acao, como o quadro
  const podeComentar = grava && d.comenta.ok, porque = !grava ? `O quadro não grava agora: ${d.gravacao?.motivo ?? "sem permissão"}.` : d.comenta.motivo;
  const coms = `<div class="coms" data-painel="comentarios" hidden>
    <form id="comentar"><label for="comentario">Comentar em ${esc(c.id)}</label><textarea id="comentario" name="texto" rows="3" maxlength="2000" placeholder="O comentário fica ${c.tipo === "épico" ? "no pitch do épico" : c.tipo === "sustentação" ? "no registro do atendimento" : "na ficha do item"}, com o seu usuário, a data e a hora."${podeComentar ? " required" : " disabled"}></textarea>
    <div class="coms-pe">${podeComentar ? `<span>Vai num commit na branch base, com push.</span>` : `<span>${esc(porque)}</span>`}<p class="erro" role="alert" hidden></p><button type="submit" class="btn pri"${podeComentar ? "" : " disabled"}>Comentar</button></div></form>
    ${d.comentarios.length ? `<ol>${[...d.comentarios].reverse().map((x) => `<li>${av(x.usuario)}<div><p class="quem"><b>${esc(nome(x.usuario))}</b><time datetime="${esc(x.data)}T${esc(x.hora)}">${dataBr(x.data)} às ${esc(x.hora)}</time></p><div class="sec-c">${mdParaHtml(x.texto, ids)}</div></div></li>`).join("")}</ol>` : '<p class="vazio">Sem comentários neste item.</p>'}</div>`;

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
  // um MR por repositório: uma linha para cada, com o estado dele
  const mrs = (c.mrs?.length ?? 0) < 2 ? null : c.mrs.map((x) => {
    const t = x.iid ? `!${x.iid}` : null, estado = x.estado === "mesclado" ? `mesclado${x.em ? ` em ${dataBr(x.em).slice(0, 5)}` : ""}` : x.estado === "aberto" && x.rascunho ? "rascunho" : x.estado ?? (t ? "não conferido" : "sem MR");
    return [`MR ${esc(x.repositorio)}`, [t && (/^https?:/.test(x.url ?? "") ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${t}</a>` : t), esc(estado)].filter(Boolean).join(" · ")];
  });
  // quem cadastrou, quem triou e quem refinou, com a data
  const rastro = rastroDe(c.obs), feito = (x) => (x ? `${esc(nome(x.quem))} · ${dataBr(x.data)}` : null);
  // as tags: qualquer pessoa da equipe edita (a lista inteira, num commit), com a conferência das parecidas
  const tags = c.tags ?? [], editaTags = grava && !["concluida", "concluido", "cancelada", "cancelado"].includes(c.status);
  const blocoTags = !tags.length && !editaTags ? "" : `<section class="bloco-b" id="tags-b"><h2>Tags</h2><p class="tags-l">${tags.length ? tags.map((x) => `<a class="tag" href="${esc(d.base ?? "")}/#tag=${encodeURIComponent(x)}">${esc(x)}</a>`).join("") : '<span class="sem">sem tags</span>'}${editaTags ? ' <button type="button" class="btn-l" id="tags-editar">Editar</button>' : ""}</p>
    ${editaTags ? `<form id="tags-f" hidden><input type="text" name="tags" value="${esc(tags.join(", "))}" maxlength="160" list="tags-todas" placeholder="pagamento, legado" autocomplete="off" aria-label="Tags, separadas por vírgula"><datalist id="tags-todas">${d.tags.map((x) => `<option value="${esc(x.tag)}">${usoDaTag(x)}</option>`).join("")}</datalist><ul class="parece-tag" hidden></ul><p class="erro" role="alert" hidden></p><div class="tags-bt"><button type="button" class="btn" data-cancelar>Cancelar</button><button type="submit" class="btn pri">Gravar</button></div></form>` : ""}</section>`;
  // a release: quem tem produto troca, na lista das que podem receber item (a que tem sub-releases não pode)
  const comSubs = new Set(d.releases.map((r) => r.dentro_de).filter(Boolean)), folhas = d.releases.filter((r) => !comSubs.has(r.release)), rel = d.releases.find((r) => r.release === c.release);
  const editaRel = editaTags && d.usuario?.produto && folhas.length > 0;
  const blocoRel = !c.release && !editaRel ? "" : `<section class="bloco-b" id="release-b"><h2>Release</h2><p class="tags-l">${c.release ? `<b>${esc(c.release)}</b> ${esc((rel?.objetivos ?? []).join(" · "))}` : '<span class="sem">sem release</span>'}${editaRel ? ' <button type="button" class="btn-l" id="release-editar">Trocar</button>' : ""}</p>
    ${editaRel ? `<form id="release-f" hidden><select name="release" aria-label="Release"><option value="">sem release</option>${folhas.map((r) => `<option value="${esc(r.release)}"${r.release === c.release ? " selected" : ""}>${esc([r.release, ...r.objetivos].join(" · "))}</option>`).join("")}</select><p class="erro" role="alert" hidden></p><div class="tags-bt"><button type="button" class="btn" data-cancelar>Cancelar</button><button type="submit" class="btn pri">Gravar</button></div></form>` : ""}</section>`;
  // as precedências: quem tem produto ou especifica edita a lista; o ciclo e o id que não existe são recusados
  const pz = d.precedencia, editaDep = editaTags && c.tipo !== "sustentação" && Boolean(d.usuario?.produto || d.usuario?.especificador);
  const listaDep = (xs) => `<ul class="dep-l">${xs.map((x) => `<li${x.feito ? ' class="ok"' : ""}><a href="/item/${encodeURIComponent(x.id)}">${esc(x.id)}</a>${x.feito ? ' <span title="terminado">✓</span>' : ""} ${esc(x.titulo ?? "")}</li>`).join("")}</ul>`;
  const blocoDep = !pz.depende.length && !pz.segura.length && !editaDep ? "" : `<section class="bloco-b" id="depende-b"><h2>Depende de</h2>${pz.depende.length ? listaDep(pz.depende) : '<p class="tags-l"><span class="sem">nenhum item</span></p>'}${editaDep ? '<p class="tags-l"><button type="button" class="btn-l" id="depende-editar">Editar</button></p>' : ""}
    ${editaDep ? `<form id="depende-f" hidden><input type="text" name="depende" value="${esc((c.depende ?? []).join(", "))}" maxlength="400" list="depende-todos" placeholder="ids separados por vírgula" autocomplete="off" aria-label="Itens que precisam terminar antes, separados por vírgula"><datalist id="depende-todos">${pz.candidatos.map((x) => `<option value="${esc(x.id)}">${esc(x.titulo ?? "")}</option>`).join("")}</datalist><p class="erro" role="alert" hidden></p><div class="tags-bt"><button type="button" class="btn" data-cancelar>Cancelar</button><button type="submit" class="btn pri">Gravar</button></div></form>` : ""}${pz.segura.length ? `<h2 class="dep-s">Segura</h2>${listaDep(pz.segura)}` : ""}</section>`;
  const barra = `<aside class="item-barra" aria-label="Informações do item">
  <section class="bloco-b"><h2>${comanda[2]}</h2><div class="comanda">${comanda[0] ? av(comanda[0]) : '<i class="av" aria-hidden="true">–</i>'}<div><strong>${esc(comanda[0] ? nome(comanda[0]) : "sem responsável")}</strong><span>${esc(comanda[1])}</span></div></div></section>
  ${d.tarefas.length ? `<section class="bloco-b"><h2>Tarefas nas sprints</h2>${d.tarefas.map((t) => `<div class="tarefa${t === ec ? " curso" : ""}"><b>${esc(t.trabalho ?? "—")}</b><span>${esc(t.responsavel ? nome(t.responsavel) : "sem responsável")} · ${datasDe(t)}</span><span>${esc(t.sprint)}${t.tarefas ? ` · ${esc(t.tarefas)}` : ""}</span></div>`).join("")}</section>` : ""}
  ${bloco("Item", [["Prioridade", esc(c.prioridade ?? "—")], ["Tamanho", esc(c.tamanho ?? "—")], ["Pai", d.pai ? `<a href="/item/${esc(d.pai.id)}">${esc(d.pai.id)}</a>` : "—"], ["Relator", esc(c.relator ? nome(c.relator) : "—")], ["IB", c.ib ? esc(c.ib) : null],
    ["Planejado para", d.planejado ? esc(d.planejado) : null], ["Entrou em", dataBr(c.entrou_em)], ["Idade", c.idade_dias != null ? plural(c.idade_dias, "dia", "dias") : null], ["Concluído em", c.concluida_em ? dataBr(c.concluida_em) : null], ["Lead time", c.lead_time_dias != null ? plural(c.lead_time_dias, "dia", "dias") : null]])}
  ${blocoRel}
  ${blocoDep}
  ${blocoTags}
  ${bloco("Quem fez", [["Cadastro", feito(rastro.cadastro)], ["Triagem", feito(rastro.triagem)], ["Refinamento", feito(rastro.refinamento)]])}
  ${c.status === "em-andamento" && (c.tipo === "fatia" || c.tipo === "bug") ? bloco("Desenvolvimento", [["Fase", esc(c.fase ?? "—")], ["Trilha", esc(c.trilha ?? "—")], ["Autonomia", esc(c.autonomia ?? "—")], ...(mrs ? [["MRs", `${c.mrs.filter((x) => x.estado === "mesclado").length} de ${mrs.length} mesclados`], ...mrs] : [[c.mrs?.length ? `MR ${esc(c.mrs[0].repositorio)}` : "MR", mr ?? "—"]])]) : ""}
  ${ficha ? bloco("Ficha", [["Aprovado", ficha.aprovado ? `${esc(nome(ficha.aprovado.usuario))} · ${dataBr(ficha.aprovado.data).slice(0, 5)}` : "—"], ["DoR", ficha.dor.length ? `${ficha.dor.filter((x) => x.ok).length} de ${ficha.dor.length}` : null], ["Cenários", String(ficha.cenarios.length)],
    ["Em aberto que bloqueia", String(ficha.em_aberto.filter((x) => !semValor(x.Bloqueia) && x.Bloqueia !== "nada").length)]]) : ""}
  ${c.tipo === "épico" ? bloco("Documentos", ["pitch", "prd"].map((t) => { const x = d.documentos.find((y) => y.tipo === t); return [t === "prd" ? "PRD" : "Pitch", !x ? "não existe" : x.aprovado ? `aprovado · ${dataBr(x.aprovado.data).slice(0, 5)}` : "sem aprovação"]; })) : ""}
</aside>`;

  const sessao = term.sessao;
  const terminal = !d.local ? "" : `<section class="term recolhido" id="term" aria-label="Terminal"${comTerminal ? "" : " hidden"}>
  <div class="term-cab">${TERM}<span class="ponto parado" id="term-ponto"></span><b id="term-cli"></b><span id="term-info">Terminal · nenhuma sessão deste item. O botão do próximo passo abre uma.</span><span class="esp">roda na sua máquina · o Sabiá não registra a sessão</span><button type="button" id="term-expandir" hidden>Expandir</button><button type="button" id="term-recolher" hidden>Recolher</button><button type="button" id="term-encerrar" hidden>Encerrar</button></div>
  <div class="term-tela" id="term-tela"></div>
</section>`;
  const eu = d.usuario ? `No quadro como ${esc(d.usuario.nome ?? d.usuario.usuario)}${["produto", "especificador", "desenvolvedor"].filter((k) => d.usuario[k]).length ? ` (${["produto", "especificador", "desenvolvedor"].filter((k) => d.usuario[k]).join(", ")})` : ""}` : esc(FORA_DA_EQUIPE.charAt(0).toUpperCase() + FORA_DA_EQUIPE.slice(1));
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
  <span class="onde"><a href="${esc(d.base ?? "")}/">Quadro Kanban</a><span>${esc(d.projeto)}${d.base ? ` · ${esc(d.equipe.nome)}` : ""}</span></span>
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
    <div class="seg" role="group" aria-label="Conteúdo do item"><button type="button" data-aba="doc" aria-pressed="true">${abaDoc}</button>${d.elm ? `<button type="button" data-aba="elm" aria-pressed="false">ELM<b>${d.elm.resumo.arquivos}</b></button>` : ""}${d.spec ? `<button type="button" data-aba="spec" aria-pressed="false">Spec<b>${d.spec.arquivos.length}</b></button>` : ""}${d.prototipos ? `<button type="button" data-aba="prototipos" aria-pressed="false">Protótipos<b>${d.prototipos.versoes.filter((v) => v.versao).length || "—"}</b></button>` : ""}<button type="button" data-aba="comentarios" aria-pressed="false">Comentários<b>${d.comentarios.length || "—"}</b></button><button type="button" data-aba="timeline" aria-pressed="false">Timeline</button></div>
    ${docs}
    ${abaElm}
    ${abaSpec}
    ${abaProto}
    ${coms}
    ${tl}
  </div>
  ${barra}
</main>
${terminal}
<footer class="rodape"><span>Gerado em ${gerado.toLocaleDateString("pt-BR")} ${gerado.toLocaleTimeString("pt-BR")}</span><span>Sabiá ${esc(d.sabia)}</span><span>${eu}</span>${comTerminal ? `<span>terminal: ${esc(term.pacote)} ${esc(term.versao ?? "")}</span>` : ""}</footer>
<dialog id="modal" aria-labelledby="modal-titulo"></dialog>
${leitor}
<div class="fora" id="fora" role="alert" hidden><h1>O quadro foi encerrado</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
<script id="dados" type="application/json">${JSON.stringify({ id: c.id, base: d.base ?? "", tags: d.tags, titulo: c.titulo, motivo: c.motivo, passo: p, clis: d.clis, modos: d.modos, transicoes: d.transicoes, epicos: d.epicos, trabalho: d.trabalho, pessoas: d.pessoas, colunas: d.colunas, grupo: d.grupo, usuario: d.usuario, hoje: d.gerado_em.slice(0, 10), sprint: d.sprint?.aberta ? d.sprint.chave : null,
  item: { id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, motivo: c.motivo, pai: c.pai, relator: c.relator, responsavel: c.responsavel, mesclado: c.mesclado }, terminal: { ...term, sessao }, pasta: d.pasta, local: d.local, motivos_pty: MOTIVO_PTY, plataforma: process.platform }).replace(/</g, "\\u003c")}</script>
${comTerminal ? '<script src="/vendor/xterm.js"></script><script src="/vendor/addon-fit.js"></script>' : ""}
<script>${scriptDasTags()}</script>
<script>(${clienteTransicoes})()</script>
<script>(${clienteItem})()</script>
</body>
</html>`;
}

// O pouco que roda no navegador: as abas, o leitor dos arquivos do elm/ e da spec, o diálogo do disparo (CLI, modo, aviso da branch), o liberar pelo /acao, o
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
  // a aba lembrada só vale se este item a tem (ELM e Spec não aparecem em todo item)
  mostra(document.querySelector('[data-aba="' + (ler("aba-item") ?? "").replace(/[^a-z]/g, "") + '"]')?.dataset.aba ?? "doc");

  // o leitor: a linha da aba ELM ou Spec abre o documento, já formatado no <template> ao lado dela; Anterior e
  // Próximo (e as setas) andam pela lista da aba aberta; o Esc e o clique fora fecham
  const leitor = $("#leitor");
  if (leitor) {
    let linhas = [], atual = 0;
    const abrir = (k) => {
      atual = (k + linhas.length) % linhas.length;
      const b = linhas[atual];
      $("#l-tit").textContent = b.dataset.titulo; $("#l-arq").textContent = b.dataset.arquivo;
      $("#l-est").innerHTML = b.querySelector(".arq-est").innerHTML;
      $("#l-corpo").innerHTML = b.nextElementSibling.innerHTML;
      $("#l-pos").textContent = atual + 1 + " de " + linhas.length;
      $("#l-ant").disabled = $("#l-prox").disabled = linhas.length < 2;
      $("#l-corpo").scrollTop = 0;
      if (!leitor.open) leitor.showModal();
    };
    document.querySelectorAll("[data-ler]").forEach((b) => b.addEventListener("click", () => { linhas = [...b.closest("[data-painel]").querySelectorAll("[data-ler]")]; abrir(linhas.indexOf(b)); }));
    $("#l-ant").addEventListener("click", () => abrir(atual - 1));
    $("#l-prox").addEventListener("click", () => abrir(atual + 1));
    $("#l-fechar").addEventListener("click", () => leitor.close());
    leitor.addEventListener("keydown", (e) => { if (linhas.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); abrir(atual + (e.key === "ArrowLeft" ? -1 : 1)); } });
    leitor.addEventListener("click", (e) => { if (e.target === leitor) leitor.close(); });
  }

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

  // comentar: o texto vai para a seção Comentários do documento do item, pelo /acao
  $("#comentar")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, b = f.querySelector('button[type="submit"]'), erro = f.querySelector(".erro"), texto = f.elements.texto.value.trim();
    if (!texto) return;
    b.disabled = true; erro.hidden = true;
    try { await post(D.base + "/acao", { tipo: "comentar", id: D.id, texto }); location.reload(); }
    catch (err) { erro.textContent = err.message; erro.hidden = false; b.disabled = false; }
  });

  // as tags: a lista inteira vai pelo /acao (etiquetar); a nova parecida com uma que já existe pede a escolha antes
  const tf = $("#tags-f");
  if (tf) {
    const campo = window.sabiaTags.ligarCampoDeTags(tf.elements.tags, tf.querySelector(".parece-tag"), D.tags ?? []), erroT = tf.querySelector(".erro");
    $("#tags-editar").addEventListener("click", () => { tf.hidden = false; $("#tags-editar").hidden = true; tf.elements.tags.focus(); });
    tf.querySelector("[data-cancelar]").addEventListener("click", () => { tf.hidden = true; $("#tags-editar").hidden = false; });
    tf.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (campo.pendentes().length) { erroT.textContent = "Escolha, para cada tag nova parecida com uma que já existe, a que já existe ou criar a nova."; erroT.hidden = false; return; }
      const b = tf.querySelector('button[type="submit"]');
      b.disabled = true; erroT.hidden = true;
      try { await post(D.base + "/acao", { tipo: "etiquetar", id: D.id, tags: campo.tags(), confirmadas: campo.confirmadas() }); location.reload(); }
      catch (err) { erroT.textContent = err.message; erroT.hidden = false; b.disabled = false; }
    });
  }

  // a release: a escolha vai pelo /acao; no épico, as fatias abertas da mesma release vão junto
  const rf = $("#release-f");
  if (rf) {
    const erroR = rf.querySelector(".erro"), abre = (sim) => { rf.hidden = !sim; $("#release-editar").hidden = sim; };
    $("#release-editar").addEventListener("click", () => { abre(true); rf.elements.release.focus(); });
    rf.querySelector("[data-cancelar]").addEventListener("click", () => abre(false));
    rf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const b = rf.querySelector('button[type="submit"]');
      b.disabled = true; erroR.hidden = true;
      try { await post(D.base + "/acao", { tipo: "release", id: D.id, release: rf.elements.release.value }); location.reload(); }
      catch (err) { erroR.textContent = err.message; erroR.hidden = false; b.disabled = false; }
    });
  }

  // as precedências: a lista inteira vai pelo /acao, que recusa o ciclo e o id que não existe
  const pf = $("#depende-f");
  if (pf) {
    const erroP = pf.querySelector(".erro"), abre = (sim) => { pf.hidden = !sim; $("#depende-editar").hidden = sim; };
    $("#depende-editar").addEventListener("click", () => { abre(true); pf.elements.depende.focus(); });
    pf.querySelector("[data-cancelar]").addEventListener("click", () => abre(false));
    pf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const b = pf.querySelector('button[type="submit"]');
      b.disabled = true; erroP.hidden = true;
      try { await post(D.base + "/acao", { tipo: "depende", id: D.id, depende: pf.elements.depende.value }); location.reload(); }
      catch (err) { erroP.textContent = err.message; erroP.hidden = false; b.disabled = false; }
    });
  }

  // liberar o item impedido: a mesma ação do quadro, pelo /acao
  function abrirLiberar() {
    const m = D.motivo;
    modal.innerHTML = '<form method="dialog">' + cabecalho("Liberar o item", "Liberar " + D.id, '<p class="sub">' + esc(D.titulo) + "</p>") + '<p class="nota">' + esc(m?.texto ?? "sem motivo registrado") + (m?.por ? " · por " + esc(m.por) : "") + (m?.desde ? " · desde " + dataBr(m.desde) : "") + (m?.ate ? " · até " + dataBr(m.ate) : "")
      + "</p><p>O item volta para <b>" + esc(m?.de ?? "o status anterior") + '</b>. O quadro grava o backlog.md na branch base, com commit e push.</p><p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="button" class="btn pri" id="gravar">Gravar e enviar</button></div></form>';
    modal.showModal();
    $("#gravar").addEventListener("click", async (e) => {
      e.target.disabled = true;
      try { await post(D.base + "/acao", { tipo: "liberar", id: D.id }); location.reload(); }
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
    window.sabiaTransicao(t.tipo, D.item, { token: TOKEN, base: D.base, hoje: D.hoje, rotulo: t.rotulo, pessoas: D.pessoas, epicos: D.epicos, sprint: D.sprint, trabalho: D.trabalho, usuario: D.usuario,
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
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && caixa?.classList.contains("expandido") && !modal.open && !leitor?.open && !tela.contains(document.activeElement)) { e.preventDefault(); expandir(false); } });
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
 *  opções do `ligarTerminal`. Com várias equipes, `usuarioDe(sigla)` e `baseDe(sigla)` dão quem está na equipe do item e o
 *  prefixo dos endereços dela. */
export function ligarItem({ projeto = ".", exec, agora, usuario = null, usuarioDe = () => usuario, baseDe = () => "", terminal = {} } = {}) {
  const term = ligarTerminal({ projeto, exec, ...terminal });
  const dados = async (id, { local = true, forcar = false } = {}) => {
    if (!ID_ITEM.test(id ?? "")) return null;
    const pty = local ? await term.detectar(forcar) : null;
    const sigla = equipeDoCli(path.resolve(projeto), { id, ...(exec ? { exec } : {}) })?.sigla ?? null, quem = usuarioDe(sigla);
    const d = itemDoProjeto({ projeto, id, exec, agora: agora ?? new Date(), usuario: quem, local, terminal: pty && { ...pty }, clis: local ? term.clis() : [], sessao: local ? term.sessaoDe(id) : null,
      gravacao: { usuario: quem, ...podeGravar(projeto, exec, quem, sigla) } });
    return d && { ...d, base: baseDe(sigla) };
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
      if (partes[2] === "arquivo") { const a = arquivoDoPrototipo(projeto, d.prototipos, u.searchParams.get("c") ?? ""); return a ? { codigo: 200, ...a } : { codigo: 404, corpo: "arquivo não encontrado", tipo: "text/plain; charset=utf-8" }; }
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
