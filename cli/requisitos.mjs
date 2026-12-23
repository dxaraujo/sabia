// Os requisitos do projeto, um arquivo por requisito. Em `<planejamento>/requisitos/`, sem subpasta, o que falta aprovar
// ou codificar; em `docs/requisitos/<funcionalidade>/`, o que o sistema faz hoje, só para consulta. Aqui fica o que é
// mecânico: o id, a cópia de trabalho, a versão, o hash do texto aprovado, a situação e a ida para `docs/`. O texto quem
// escreve é o agente; aprovar é da pessoa. O item no formato antigo (`elm/` na pasta da spec) continua sendo lido.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { identidade } from "./acoes.mjs";
import { AGENTES_JSON, branchDoId, equipeDoCli, equipesDe, ID_ITEM, mesmoId, nomeDoId, RESERVADAS } from "./equipes.mjs";
import { artefatosAfetados, idDoArquivoElm, lerArquivoElm, secaoDoTexto } from "./especificacao.mjs";
import { baseEm, lerRepositorios } from "./repositorios.mjs";
import { comFimDeLinha, lerTexto, pastasDaSpec, semValor, tabela } from "./status.mjs";

export const DOCS = "docs/requisitos";
export const TIPOS_REQ = { HF: "História de Usuário", UC: "Caso de Uso", REG: "Regra", MSG: "Mensagem", EL: "Leiaute", GL: "Termo", RF: "Requisito", RNF: "Requisito" };
const SIGLAS = Object.keys(TIPOS_REQ).join("|");
/** O id de um requisito: `REG-2101` (veio do ELM), `HF-emprestimo-04` (nasceu aqui e não muda) ou o provisório antigo. */
export const ID_REQ = new RegExp(`^(?:${SIGLAS})-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$`);
const CAMPOS = ["type", "title", "funcionalidade", "versao", "status", "verified", "elm", "base", "itens", "codigo", "sources"];
const PRONTOS = ["concluida", "concluido"], FORA = ["cancelada", "cancelado"];

const barra = (p) => p.split(path.sep).join("/");
const listar = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
export const slugDe = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 5).join("-");

/** O id e o slug do nome do arquivo: `REG-2101-validar-emprestimo.md`, `HF-emprestimo-04-renovar.md` ou, no `elm/`
 *  antigo, `2101-REG-limite.md`. */
export function idDoArquivo(nome) {
  const m = String(nome).match(new RegExp(`^(${SIGLAS})-((?:[a-z][a-z0-9-]*?-)?\\d+)-(.+)\\.md$`));
  return m ? { id: `${m[1]}-${m[2]}`, slug: m[3] } : idDoArquivoElm(nome);
}

// ---------- o arquivo ----------

const lista = (v) => String(v ?? "").replace(/^\[|\]$/g, "").split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
const mapa = (v) => Object.fromEntries([...String(v ?? "").matchAll(/([a-z_]+):\s*([^,}]+)/gi)].map((m) => [m[1], m[2].trim()]));
const yaml = (t) => (/[:#]\s|^[[\]{}"'*&!|>%@`,?-]|\s$|:$/.test(t) ? JSON.stringify(t) : t);
const semAspas = (t) => { const v = String(t ?? "").trim(); if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch { /* aspas soltas */ } } return v.replace(/^'(.*)'$/, "$1") || null; };

/** O arquivo em partes: os campos do começo como estão escritos (`fm`), e o corpo. Campo com mapa aninhado fica de fora. */
export function partes(texto) {
  const t = String(texto ?? ""), m = t.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/), fm = {};
  for (const l of (m?.[1] ?? "").split("\n")) { const c = l.match(/^([A-Za-z_]+):\s*(.*?)\s*$/); if (c) fm[c[1]] = c[2].replace(/\s+#\s.*$/, ""); }
  return { fm, corpo: m ? t.slice(m[0].length) : t, temCabecalho: Boolean(m) };
}
export function montar(fm, corpo) {
  const chaves = [...CAMPOS, ...Object.keys(fm).filter((k) => !CAMPOS.includes(k))].filter((k) => fm[k] != null && fm[k] !== "" && fm[k] !== "[]");
  return `---\n${chaves.map((k) => `${k}: ${fm[k]}`).join("\n")}\n---\n${corpo.replace(/^\n+/, "").replace(/\s*$/, "\n")}`;
}

/** O texto sem o que não é conteúdo: o link vira só o id e o título, e o espaço de fim de linha sai. */
const limpo = (t) => String(t).replace(new RegExp(`\\[((?:${SIGLAS}|ET)-[^\\]]+)\\]\\([^)]*\\)`, "g"), "$1").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
/** A marca do texto (título e corpo): mudou o texto, muda a marca. É a que a aprovação e a última versão do ELM guardam. */
export const marca = (titulo, corpo) => crypto.createHash("sha256").update(`${titulo ?? ""}\n${limpo(corpo)}`).digest("hex").slice(0, 12);

/** Os números das condições de uma regra (`| R1 | …`), na tabela da REG por contexto. */
export const condicoesDe = (corpo) => [...new Set([...String(corpo).matchAll(/^\|\s*(R\d+)\s*\|/gm)].map((m) => m[1]))];

/** Um requisito lido do disco. `onde`: planejamento · docs · item (o `elm/` antigo). */
export function lerRequisito(raiz, rel, onde, extra = {}) {
  const texto = lerTexto(path.join(raiz, rel)), { fm, corpo, temCabecalho } = partes(texto), nome = idDoArquivo(path.basename(rel));
  if (!nome) return null;
  const titulo = semAspas(fm.title), m = marca(titulo, corpo), v = mapa(fm.verified), elm = mapa(fm.elm);
  const dito = semAspas(fm.status) === "stable" && v.by, aprovado = dito && (!v.hash || v.hash === m) ? { por: v.by.replace(/^human:/, ""), em: v.at ?? null } : null;
  const numero = elm.id ?? nome.id.match(/^[A-Z]+-(\d+)$/)?.[1] ?? null;
  return { id: nome.id, slug: nome.slug, titulo: titulo ?? nome.slug.replace(/-/g, " "), sigla: nome.id.split("-")[0], onde, caminho: barra(rel), temCabecalho,
    funcionalidade: semAspas(fm.funcionalidade) ?? extra.funcionalidade ?? null, versao: semAspas(fm.versao), aprovado, mudouDepois: Boolean(dito && !aprovado), numero,
    elm: { ...elm }, igualAoElm: Boolean(elm.hash && elm.hash === m), base: semAspas(fm.base), itens: [...new Set([...lista(fm.itens), ...(extra.itens ?? [])])], codigo: lista(fm.codigo), condicoes: condicoesDe(corpo), marca: m, fm, corpo, ...(extra.plan ? { plan: extra.plan } : {}) };
}

const ler = (raiz, rel, onde, extra) => { try { return lerRequisito(raiz, rel, onde, extra); } catch { return null; } };
const planos = (raiz) => [...new Set(equipesDe(raiz).map((e) => e.planejamento))];
export const doPlanejamento = (raiz, plans = planos(raiz)) => plans.flatMap((plan) => listar(path.join(raiz, plan, "requisitos")).filter((f) => f.endsWith(".md")).map((f) => ler(raiz, `${plan}/requisitos/${f}`, "planejamento", { plan })).filter(Boolean));
export const deDocs = (raiz) => listar(path.join(raiz, DOCS)).flatMap((d) => listar(path.join(raiz, DOCS, d)).filter((f) => f.endsWith(".md")).map((f) => ler(raiz, `${DOCS}/${d}/${f}`, "docs", { funcionalidade: d })).filter(Boolean));
/** Os arquivos do `elm/` da pasta da spec, o formato de antes: o item que já os tem termina neles. */
export const doItemAntigo = (raiz, id) => pastasDaSpec(raiz, id).filter((p) => p.origem !== "worktree").flatMap(({ pasta }) => listar(path.join(raiz, pasta, "elm")).filter((f) => f.endsWith(".md")).map((f) => ler(raiz, `${pasta}/elm/${f}`, "item", { itens: [id] })).filter(Boolean));

/** O requisito com aquele id, ou com aquele número do ELM (`HF-9001` acha a `HF-emprestimo-04` que subiu como 9001). */
export const oMesmo = (r, id) => mesmoId(r.id, id) || igual(r.id, id) || Boolean(r.numero && igual(`${r.sigla}-${r.numero}`, id));

function fichaDe(raiz, id, plans = planos(raiz)) {
  for (const plan of plans) { const f = listar(path.join(raiz, plan, "fatias")).find((x) => x.endsWith(".md") && nomeDoId(x, id)); if (f) return { plan, caminho: `${plan}/fatias/${f}`, texto: lerTexto(path.join(raiz, plan, "fatias", f)) }; }
  return null;
}
export const afetadosDaFicha = (texto) => artefatosAfetados({ secoes: [{ titulo: "Artefatos afetados", texto: secaoDoTexto(texto, "Artefatos afetados") }] });

const ehItem = (x) => ID_ITEM.test(x) && !RESERVADAS.slice(8).includes(x.split("-")[0].toUpperCase());
const semEpico = (itens) => itens.filter((i) => !/(^|-)ep-\d+$/i.test(i));

/** Os requisitos de um item: os que ele muda, no planejamento ou no `elm/` antigo, e os da ficha que já estão em `docs/`
 *  ou não têm arquivo. → [{ id, acao, req }] (`req` nulo: sem arquivo). */
export function requisitosDoItem(raiz, id, { afetados = afetadosDaFicha(fichaDe(raiz, id)?.texto), todos = null } = {}) {
  const t = todos ?? { plan: doPlanejamento(raiz), docs: deDocs(raiz) };
  const meus = [...t.plan.filter((r) => r.itens.some((x) => mesmoId(x, id)) || afetados.some((a) => oMesmo(r, a.id))), ...doItemAntigo(raiz, id)], usados = new Set();
  const out = afetados.map((a) => { const req = meus.find((r) => oMesmo(r, a.id)) ?? t.docs.find((r) => oMesmo(r, a.id)) ?? null; if (req) usados.add(req.caminho); return { id: a.id, acao: a.acao, versao: a.versao, req }; });
  return [...out, ...meus.filter((r) => !usados.has(r.caminho)).map((req) => ({ id: req.id, acao: null, versao: null, req }))];
}

// ---------- a ligação com o código ----------
// O campo `codigo` guarda os arquivos que cumprem o requisito, vistos da raiz do projeto; o de outro repositório leva na
// frente o caminho dele (`repos/tela/src/Emprestimo.tsx`), como no plano.

const SEM_CODIGO = ["GL", "MSG", "RNF"];
const doProjeto = (raiz, arq) => barra(path.normalize(path.isAbsolute(arq) ? path.relative(raiz, arq) : arq)).replace(/\/$/, "");
function repositoriosDe(raiz) { let cfg = {}; try { cfg = JSON.parse(lerTexto(path.join(raiz, AGENTES_JSON))); } catch { /* sem configuração */ } const l = lerRepositorios(cfg, raiz); return l.length ? l : [{ nome: null, caminho: "", principal: true, pasta: raiz }]; }
/** O arquivo existe? Nulo quando ele é de um repositório que esta máquina não tem. */
function existe(raiz, repos, arq) {
  const r = repos.find((x) => !x.principal && (arq === x.caminho || arq.startsWith(`${x.caminho}/`)));
  if (!r) return fs.existsSync(path.join(raiz, arq));
  return fs.existsSync(r.pasta) ? fs.existsSync(path.join(r.pasta, arq.slice(r.caminho.length + 1))) : null;
}
const dentro = (a, b) => a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
/** Todos os requisitos, uma vez cada: o que está em trabalho vale sobre o de `docs/`, e soma o código dos dois. */
function umaVez(raiz) {
  const docs = deDocs(raiz), plan = doPlanejamento(raiz);
  return [...plan.map((r) => ({ ...r, codigo: [...new Set([...r.codigo, ...(docs.find((d) => oMesmo(d, r.id))?.codigo ?? [])])] })), ...docs.filter((d) => !plan.some((r) => oMesmo(r, d.id)))];
}

/** `requisitos de src/emprestimo/Validador.java`: os requisitos que aquele código cumpre. */
export function deCodigo(raiz, arquivos) {
  if (!arquivos.length) throw new Error("diga os arquivos ou pastas: sabia requisitos de src/emprestimo/Validador.java");
  const todos = umaVez(raiz), alvos = arquivos.map((a) => doProjeto(raiz, a));
  const linhas = todos.map((r) => ({ id: r.id, titulo: r.titulo, onde: r.onde, itens: r.itens, caminho: r.caminho, arquivos: r.codigo.filter((c) => alvos.some((a) => dentro(c, a))) })).filter((l) => l.arquivos.length);
  const sem = alvos.filter((a) => !linhas.some((l) => l.arquivos.some((c) => dentro(c, a))));
  const texto = [...linhas.flatMap((l) => [`${l.id} ${l.titulo}${l.itens.length ? ` · em trabalho na ${l.itens.join(", ")}` : ""}`, `  ${l.caminho}`, ...l.arquivos.map((a) => `  código: ${a}`)]), ...(sem.length ? [`sem requisito ligado: ${sem.join(", ")}`] : [])];
  return { linhas, sem_requisito: sem, texto: texto.join("\n") };
}

/** `requisitos ligar REG-2101 src/A.java [--tirar src/B.java]`: anota o código que cumpre o requisito, na cópia de trabalho
 *  e em `docs/`. Só o campo `codigo` muda: o texto, a versão e a aprovação ficam como estão. */
export function ligar(raiz, [id, ...arquivos], o = {}) {
  const todos = [...doPlanejamento(raiz), ...deDocs(raiz)].filter((r) => oMesmo(r, id ?? "")), sair = lista(o.tirar).map((a) => doProjeto(raiz, a)), novos = arquivos.map((a) => doProjeto(raiz, a)), repos = repositoriosDe(raiz);
  if (!todos.length) throw new Error(`${id ?? "?"}: diga um requisito de ${DOCS}/ ou do planejamento`);
  if (!novos.length && !sair.length) throw new Error("diga os arquivos: sabia requisitos ligar REG-2101 src/emprestimo/Validador.java");
  for (const a of novos) if (a.startsWith("..") || a.includes(",")) throw new Error(`${a}: use um caminho de dentro do projeto, sem vírgula`); else if (existe(raiz, repos, a) === false) throw new Error(`${a} não existe`);
  const caminhos = [];
  for (const r of todos) {
    const codigo = [...new Set([...r.codigo.filter((c) => !sair.includes(c)), ...novos])];
    if (codigo.join() === r.codigo.join()) continue;
    gravar(raiz, r.caminho, montar({ ...r.fm, codigo: codigo.length ? `[${codigo.join(", ")}]` : null }, r.corpo)); caminhos.push(r.caminho);
  }
  return { caminhos, texto: caminhos.length ? [`${todos[0].id}: código ligado`, `arquivos do commit: ${caminhos.join(" ")}`].join("\n") : `${todos[0].id}: já estava ligado` };
}

const FORA_DO_CODIGO = /^(\.sabia|\.kiro|\.agents|\.opencode|openspec|docs\/(requisitos|elm))\/|\.md$/i;
const E_TESTE = /(^|\/)(tests?|__tests__|e2e|cypress)\/|[._-](test|spec)s?\.[a-z]+$|(Tests?|IT)\.(java|kt|cs)$/i;
/** `requisitos conferir bib-ft-031`: o que mudou no código do item contra os requisitos ligados e a ficha. Só junta os
 *  fatos: dizer se o comportamento mudou é de quem lê o diff. Nada aqui trava. */
export function conferir(raiz, [id], o = {}, { exec }) {
  if (!ID_ITEM.test(id ?? "")) throw new Error("diga o item: sabia requisitos conferir bib-ft-031");
  const eq = equipeDoCli(raiz, { equipe: o.equipe, id }), mudou = [], avisos = [];
  for (const rep of repositoriosDe(raiz)) {
    if (!fs.existsSync(rep.pasta)) continue;
    const git = (...a) => { const r = exec("git", ["-C", rep.pasta, "-c", "core.quotePath=false", ...a]); return r?.status === 0 ? String(r.stdout ?? "").replace(/\s+$/, "") : null; };
    const base = [`origin/${baseEm(eq, rep)}`, baseEm(eq, rep)].find((b) => git("rev-parse", "-q", "--verify", b) != null), atual = git("branch", "--show-current");
    const refs = (git("for-each-ref", "--format=%(refname:short)", "refs/heads", "refs/remotes/origin") ?? "").split("\n"), minha = branchDoId(atual ?? "", id) ? "" : refs.find((r) => branchDoId(r.replace(/^origin\//, ""), id));
    if (!base || minha === undefined) { if (rep.principal) avisos.push(`${id} não tem branch: nada a comparar`); continue; }
    // na branch do item, com o que ainda não foi gravado; de fora dela, o que ela já tem
    const de = git("merge-base", base, minha || "HEAD"), saida = [git("diff", "--name-status", "-M", de, ...(minha ? [minha] : [])), ...(minha ? [] : [(git("ls-files", "--others", "--exclude-standard") ?? "").split("\n").filter(Boolean).map((f) => `A\t${f}`).join("\n")])];
    for (const l of saida.filter(Boolean).join("\n").split("\n").filter(Boolean)) {
      const [tipo, a, b] = l.split("\t"), f = b ?? a; if (FORA_DO_CODIGO.test(f)) continue;
      const com = (x) => (rep.principal ? x : `${rep.caminho}/${x}`);
      mudou.push({ arquivo: com(f), antes: tipo[0] === "R" ? com(a) : null, apagado: tipo[0] === "D", teste: E_TESTE.test(f) });
    }
  }
  const codigo = mudou.filter((m) => !m.teste), todos = umaVez(raiz), daFicha = requisitosDoItem(raiz, id), naFicha = (r) => daFicha.some((x) => oMesmo(r, x.id));
  const ligados = todos.map((r) => ({ id: r.id, titulo: r.titulo, caminho: r.caminho, na_ficha: naFicha(r), arquivos: codigo.filter((m) => r.codigo.some((c) => dentro(c, m.antes ?? m.arquivo))) })).filter((l) => l.arquivos.length);
  const soltos = codigo.filter((m) => !m.apagado && !ligados.some((l) => l.arquivos.includes(m))).map((m) => m.arquivo);
  const semMudanca = daFicha.filter((x) => !ligados.some((l) => oMesmo({ ...l, sigla: l.id.split("-")[0] }, x.id) || (x.req && l.id === x.req.id))).map((x) => x.id);
  const religar = todos.flatMap((r) => codigo.filter((m) => (m.antes || m.apagado) && r.codigo.includes(m.antes ?? m.arquivo)).map((m) => `npx sabia requisitos ligar ${r.id}${m.antes ? ` ${m.arquivo}` : ""} --tirar ${m.antes ?? m.arquivo}`));
  const linha = (l) => `  ${l.id} ${l.titulo} · ${l.arquivos.map((m) => m.arquivo).join(", ")}`, bloco = (t, l) => (l.length ? [t, ...l] : []);
  const texto = [...avisos, `${id}: ${codigo.length} arquivo${codigo.length === 1 ? "" : "s"} de código mudaram${mudou.length > codigo.length ? ` (e ${mudou.length - codigo.length} de teste)` : ""}`,
    ...bloco("FORA da ficha, ligados ao que mudou (leia o texto e diga se o comportamento mudou):", ligados.filter((l) => !l.na_ficha).map((l) => `${linha(l)}\n    ${l.caminho}`)), ...bloco("na ficha:", ligados.filter((l) => l.na_ficha).map(linha)),
    ...bloco("na ficha, sem código ligado entre os que mudaram:", semMudanca.length ? [`  ${semMudanca.join(", ")}`] : []), ...bloco("sem requisito ligado:", soltos.map((f) => `  ${f}`)), ...bloco("vínculo a refazer depois do merge:", religar.map((c) => `  ${c}`))].join("\n");
  return { item: id, mudou, ligados: ligados.map((l) => ({ ...l, arquivos: l.arquivos.map((m) => m.arquivo) })), sem_requisito: soltos, na_ficha_sem_mudanca: semMudanca, religar, avisos, texto };
}

// ---------- os documentos antigos ----------

const NOME_ANTIGO = /^(?:\d+[-_ ]+)?(HF|UC|REG|RN|MSG|EL|RF|RNF|US|HU)(?:[-_ ]?\d+|[-_ ])/i, TITULO_ANTIGO = /^#{1,2}\s+(?:(HF|UC|REG|RN|MSG|RF|RNF|US|HU)[-_ ]?\d+|(hist[óo]rias? de usu[áa]rio|casos? de uso|regras? de neg[óo]cio|requisitos? (?:n[ãa]o[- ])?funciona(?:l|is))\b)/im;
const SIGLA_DE = { RN: "REG", US: "HF", HU: "HF" };
const pelaFrase = (f) => (/hist/i.test(f) ? "HF" : /caso/i.test(f) ? "UC" : /regra/i.test(f) ? "REG" : /n[ãa]o/i.test(f) ? "RNF" : "RF");
/** Os documentos de `docs/` que parecem requisito e estão fora de `docs/requisitos/`, ou lá dentro sem o id no nome. É
 *  palpite pelo nome e pelo título: quem diz o que cada um é, é a pessoa. → [{ caminho, tipo }] */
export function foraDoPadrao(raiz) {
  const out = [];
  const anda = (rel, nivel) => {
    for (const e of (() => { try { return fs.readdirSync(path.join(raiz, rel), { withFileTypes: true }); } catch { return []; } })()) {
      const f = `${rel}/${e.name}`; if (e.name.startsWith(".") || ["docs/elm", "docs/adr"].includes(f) || e.name === "node_modules") continue;
      if (e.isDirectory()) { if (nivel < 6) anda(f, nivel + 1); continue; }
      if (!e.name.endsWith(".md") || /^(readme|index|log)\.md$/i.test(e.name)) continue;
      const meu = f.startsWith(`${DOCS}/`); if (meu && idDoArquivo(e.name) && f.split("/").length === 4) continue;
      const t = (() => { try { return lerTexto(path.join(raiz, f)); } catch { return ""; } })(), { fm } = partes(t);
      const n = e.name.match(NOME_ANTIGO)?.[1]?.toUpperCase(), h = t.slice(0, 2000).match(TITULO_ANTIGO), peloTipo = Object.entries(TIPOS_REQ).find(([, v]) => igual(v, semAspas(fm.type) ?? ""))?.[0];
      const achado = peloTipo ?? n ?? h?.[1]?.toUpperCase() ?? (h?.[2] ? pelaFrase(h[2]) : null);
      if (achado || meu) out.push({ caminho: f, tipo: SIGLA_DE[achado] ?? achado ?? null });
    }
  };
  anda("docs", 0); return out;
}

// ---------- a comparação com o ELM ----------
// Três textos: o de `docs/`, o do ELM e o último que era igual nos dois. Do último igual o arquivo guarda a marca
// (`elm.hash`) e a data que o ELM dava (`elm.visto_em`). O lado do ELM se compara pela data, e não pelo texto: o DOORS
// devolve o mesmo conteúdo com outra forma, e a comparação do texto diria que tudo mudou. A cópia baixada basta: não fala com o ELM.

const minuto = (t) => { const s = String(t ?? "").trim(), d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : `${s}Z`); return Number.isNaN(d.getTime()) ? null : Math.floor(d.getTime() / 60000); };
/** A cópia do ELM em `docs/elm/<pa>/`: → { dias, de(sigla, numero) }. */
function copiaDoElm(raiz, hoje = null) {
  const porNumero = new Map(); let baixada = null;
  for (const pa of listar(path.join(raiz, "docs/elm"))) {
    const pasta = `docs/elm/${pa}`; let nomes = []; try { nomes = fs.readdirSync(path.join(raiz, pasta), { recursive: true }).map((f) => barra(String(f))); } catch { continue; }
    for (const f of nomes) { const n = path.basename(f).match(/^(\d+)(?:-[^/]*)?\.md$/)?.[1]; if (n) porNumero.set(n, [...(porNumero.get(n) ?? []), `${pasta}/${f}`]); }
    try { const m = lerTexto(path.join(raiz, pasta, "sync.md")).match(/\bat:\s*["']?(\d{4}-\d{2}-\d{2})/); if (m && (!baixada || m[1] < baixada)) baixada = m[1]; } catch { /* sem data */ }
  }
  return { dias: baixada && hoje ? Math.max(0, Math.round((Date.parse(hoje) - Date.parse(baixada)) / 864e5)) : null,
    de(sigla, numero) {
      const fs_ = porNumero.get(String(numero)) ?? [], f = fs_.find((x) => path.basename(x).toUpperCase().startsWith(`${numero}-${sigla}-`)) ?? fs_[0]; if (!f) return null;
      const t = lerTexto(path.join(raiz, f)), { fm, corpo } = partes(t);
      return { titulo: semAspas(fm.title), tipo: semAspas(fm.type), corpo, caminho: f, modificado: t.match(/last_modified:\s*["']?([^\s"',}]+)/)?.[1] ?? null };
    } };
}
/** O texto do ELM no jeito daqui: o link `[2101 Validar](…)` vira o id do requisito. */
function doElm(corpo, todos) {
  return `${limpo(String(corpo).replace(new RegExp(`\\[(?:(?:${SIGLAS})-)?(\\d+) ([^\\]]*)\\]\\([^)]*\\)(?: (R\\d+)\\b)?`, "g"), (_, n, t, c) => { const r = todos.find((x) => String(x.numero) === n); return `${r ? r.id : `${n} ${t}`}${c ? (r ? `/${c}` : ` ${c}`) : ""}`; }))}\n`;
}
/** igual · falta-subir (não está lá) · projeto (mais novo aqui) · elm (mais novo lá) · dois (mudou nos dois lados). */
function comparar(r, d, todos) {
  if (!r.numero) return "falta-subir";
  if (!d) return r.igualAoElm ? "igual" : "projeto";
  const la = marca(d.titulo, doElm(d.corpo, todos)); if (la === r.marca) return "igual";
  const visto = minuto(r.elm.visto_em), agora = minuto(d.modificado), elm = visto != null && agora != null ? agora > visto : la !== r.elm.hash, projeto = !r.igualAoElm;
  return projeto && elm ? "dois" : projeto ? "projeto" : elm ? "elm" : "igual";
}
export const CONTRA_O_ELM = { igual: "igual ao ELM", "falta-subir": "falta subir ao ELM", projeto: "mais novo no projeto, falta subir ao ELM", elm: "mais novo no ELM", dois: "mudou nos dois lados" };
const vigenteDe = (raiz, id) => { const docs = deDocs(raiz), r = docs.find((x) => oMesmo(x, id ?? "")); if (!r) throw new Error(`${id ?? "?"} não está em ${DOCS}/`); return { r, todos: [...docs, ...doPlanejamento(raiz)] }; };
/** O texto do ELM: o lido agora (`--arquivo`, com a data em `--visto`) ou o da cópia baixada. */
function textoDoElm(raiz, r, o) {
  if (o.arquivo) { const { fm, corpo } = partes(lerTexto(path.resolve(raiz, o.arquivo))); return { titulo: o.titulo ?? semAspas(fm.title) ?? semAspas(fm.titulo) ?? r.titulo, corpo, modificado: o.visto ?? semAspas(fm.modificado) }; }
  const d = r.numero ? copiaDoElm(raiz).de(r.sigla, r.numero) : null; if (!d) throw new Error(`${r.id} não está na cópia do ELM: baixe (sa-elm.baixar) ou passe --arquivo <texto.md> --visto <modificado_em>`);
  return { ...d, modificado: o.visto ?? d.modificado };
}

/** `requisitos diferenca REG-2101`: o que mudou aqui e o que mudou no ELM desde a última vez que eram iguais. */
export function diferenca(raiz, [id], o = {}, { exec }) {
  const { r, todos } = vigenteDe(raiz, id), d = textoDoElm(raiz, r, o), git = (...a) => { const x = exec("git", ["-C", raiz, "-c", "core.quotePath=false", ...a]); return [0, 1].includes(x?.status) ? String(x.stdout ?? "") : ""; };
  let base = null;
  if (r.elm.hash) for (const sha of git("log", "-n", "60", "--format=%H", "--", r.caminho).split("\n").filter(Boolean)) { const p = partes(git("show", `${sha}:./${r.caminho}`).replace(/\r\n/g, "\n")); if (marca(semAspas(p.fm.title), p.corpo) === r.elm.hash) { base = { titulo: semAspas(p.fm.title), corpo: p.corpo }; break; } }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-dif-"));
  try {
    const grava = (n, t) => { const f = path.join(tmp, n); fs.writeFileSync(f, `${t.titulo}\n\n${limpo(t.corpo)}\n`); return f; };
    const dif = (a, b) => git("diff", "--no-index", "--no-color", "-U1", a, b).split("\n").filter((l) => !/^(diff --git|index |--- |\+\+\+ |@@)/.test(l)).join("\n").trimEnd() || "(nada)";
    const P = grava("projeto.md", r), E = grava("elm.md", { titulo: d.titulo, corpo: doElm(d.corpo, todos) }), B = base && grava("igual.md", base);
    const texto = B ? [`${r.id} ${r.titulo}`, "", "mudou no projeto:", dif(B, P), "", "mudou no ELM:", dif(B, E)] : [`${r.id} ${r.titulo}`, "", "o último texto igual não está no git; do ELM (-) para o projeto (+):", dif(E, P)];
    return { id: r.id, comparacao: comparar(r, d, todos), com_base: Boolean(B), texto: texto.join("\n") };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/** `requisitos trazer REG-2101`: o texto do ELM passa a ser o de `docs/`. Com `--juntado <texto.md>`, o que a pessoa
 *  escolheu dos dois lados: fica mais novo aqui, para subir. Quem diz o sim é o especificador ou o produto. */
export function trazer(raiz, [id], o = {}, { hoje }) {
  const { r, todos } = vigenteDe(raiz, id), { usuario, motivo } = identidade(raiz, o.equipe);
  if (!usuario?.especificador && !usuario?.produto) throw new Error(`o texto do requisito é de quem tem especificador ou produto${motivo ? ` (${motivo})` : ""}`);
  const d = textoDoElm(raiz, r, o), la = doElm(d.corpo, todos), junto = o.juntado ? partes(lerTexto(path.resolve(raiz, o.juntado))) : null, titulo = junto ? semAspas(junto.fm.title) ?? d.titulo : d.titulo, corpo = junto ? `${limpo(junto.corpo)}\n` : la;
  if (!limpo(corpo)) throw new Error(`${r.id}: o texto veio vazio`);
  const [a, b] = String(r.versao ?? "1.0").split(".").map((x) => Number(x) || 0), nova = marca(titulo, corpo);
  const versao = nova === r.marca ? r.versao : o.soTexto ? `${a}.${b + 1}` : `${a + 1}.0`, visto = d.modificado ?? r.elm.visto_em;
  gravar(raiz, r.caminho, montar({ ...r.fm, title: yaml(titulo), funcionalidade: r.funcionalidade, versao, status: "stable", verified: `{by: ${usuario.usuario}, at: ${hoje}, hash: ${nova}}`, elm: `{id: ${r.numero}${visto ? `, visto_em: ${visto}` : ""}, hash: ${marca(d.titulo, la)}}` }, corpo));
  const emTrabalho = doPlanejamento(raiz).find((x) => oMesmo(x, r.id));
  return { caminhos: [r.caminho], texto: [`${r.id}: ${junto ? "o texto juntado" : "o texto do ELM"} está em docs, versão ${versao}${junto ? "; falta subir ao ELM" : ""}`, ...(emTrabalho ? [`! ${emTrabalho.itens.join(", ")} tem uma cópia em trabalho: leve a mudança a ela (${emTrabalho.caminho})`] : []), `arquivos do commit: ${r.caminho}`].join("\n") };
}

// ---------- a situação ----------

const temElm = (raiz) => { try { const c = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); return Boolean(c.elm && typeof c.elm === "object"); } catch { return false; } };
/** O status de cada fatia, bug e sustentação. O épico fica de fora: quem implementa o requisito é a fatia dele. */
function statusDosItens(raiz) {
  const out = new Map();
  for (const plan of planos(raiz)) { try { for (const l of tabela(lerTexto(path.join(raiz, plan, "backlog.md")), "id")) if (l.tipo !== "épico") out.set(l.id.toLowerCase(), l.status || "nova"); } catch { /* equipe sem backlog */ } }
  return out;
}
/** O texto de todos os CT.csv: o que a verificação aceitou, com o id do requisito que cada caso prova. */
function casosAceitos(raiz) {
  let t = "";
  for (const d of [".kiro/specs", "openspec/changes", "openspec/changes/archive"]) for (const p of listar(path.join(raiz, d))) { try { t += `\n${lerTexto(path.join(raiz, d, p, "CT.csv"))}`; } catch { /* sem CT.csv */ } }
  return t;
}
function cita(texto, r, condicao = null) {
  return [r.id, ...(r.numero ? [`${r.sigla}-${r.numero}`] : [])].some((id) => new RegExp(`(?<![\\w-])${id}${condicao ? `/${condicao}(?!\\d)` : "(?![\\w-])"}`, "i").test(texto));
}

/** Onde cada requisito está e o que falta. O estado:
 *  em-analise · aprovado · em-trabalho · implementado (falta provar) · provado. `falta_subir`: só com ELM e em `docs/`. */
export function situacao(raiz, { alvo = null, hoje = null } = {}) {
  const plan = doPlanejamento(raiz), docs = deDocs(raiz), st = statusDosItens(raiz), comElm = temElm(raiz), casos = casosAceitos(raiz), repos = repositoriosDe(raiz), copia = comElm ? copiaDoElm(raiz, hoje) : null, todos = [...docs, ...plan];
  const abertos = [...st].filter(([, s]) => !PRONTOS.includes(s) && !FORA.includes(s)).map(([id]) => id);
  const antigos = abertos.flatMap((id) => doItemAntigo(raiz, id));
  const linha = (r) => {
    const vigente = r.onde === "docs" ? null : docs.find((d) => oMesmo(d, r.id)), emCurso = r.itens.filter((i) => st.get(i.toLowerCase()) === "em-andamento"), avisos = [];
    if (r.mudouDepois) avisos.push("o texto mudou depois de aprovado");
    if (!r.temCabecalho) avisos.push("sem os dados no começo do arquivo");
    const sumiu = r.codigo.filter((c) => existe(raiz, repos, c) === false);
    if (sumiu.length) avisos.push(`o código ligado não existe mais: ${sumiu.join(", ")} (sabia requisitos ligar ${r.id} <novo> --tirar <antigo>)`);
    const provadas = r.condicoes.filter((c) => cita(casos, r, c)), provado = r.condicoes.length ? provadas.length === r.condicoes.length : cita(casos, r);
    const prontos = r.onde !== "docs" && semEpico(r.itens).length > 0 && semEpico(r.itens).every((i) => PRONTOS.includes(st.get(i.toLowerCase())));
    if (prontos) avisos.push("o item terminou: falta levar a docs (sabia requisitos mover)");
    const estado = r.onde === "docs" ? (provado ? "provado" : "implementado") : prontos ? "implementado" : emCurso.length ? "em-trabalho" : r.aprovado ? "aprovado" : "em-analise";
    const contra = comElm && r.onde === "docs" ? comparar(r, r.numero ? copia.de(r.sigla, r.numero) : null, todos) : null;
    return { id: r.id, titulo: r.titulo, funcionalidade: r.funcionalidade, onde: r.onde, caminho: r.caminho, versao: r.versao, versao_em_docs: vigente?.versao ?? null, estado, aprovado: r.aprovado, itens: r.itens, em_curso: emCurso,
      condicoes: r.condicoes.length, provadas: provadas.length, contra_o_elm: contra, falta_subir: contra && ["falta-subir", "projeto", "dois"].includes(contra), numero: r.numero, codigo: r.codigo, sem_codigo: r.onde === "docs" && !r.codigo.length && !SEM_CODIGO.includes(r.sigla), avisos };
  };
  const vistos = [...plan, ...antigos], linhas = [...vistos, ...docs.filter((d) => !vistos.some((r) => oMesmo(r, d.id)))].map(linha);
  const geral = { com_elm: comElm, copia_do_elm_dias: copia?.dias ?? null };
  if (!alvo) return { ...geral, linhas, fora_do_padrao: foraDoPadrao(raiz) };
  if (ehItem(alvo)) {
    const doItem = requisitosDoItem(raiz, alvo, { todos: { plan, docs } });
    return { ...geral, item: alvo, linhas: doItem.map(({ id, acao, req }) => (req ? { ...linha(req), acao } : { id, acao, estado: "sem-arquivo", avisos: [] })) };
  }
  if (ID_REQ.test(alvo)) return { ...geral, linhas: linhas.filter((l) => igual(l.id, alvo) || (l.numero && igual(`${l.id.split("-")[0]}-${l.numero}`, alvo))) };
  return { ...geral, linhas: linhas.filter((l) => igual(l.funcionalidade ?? "", alvo)) };
}

const NO_TEXTO = { "em-analise": "em análise", aprovado: "aprovado, falta implementar", implementado: "implementado, falta provar", provado: "provado", "sem-arquivo": "sem arquivo" };
export function estadoEmTexto(l) {
  if (l.estado === "em-trabalho") return `em trabalho na ${l.em_curso.join(", ")}${l.aprovado ? "" : ", sem aprovação"}`;
  return NO_TEXTO[l.estado] + (l.estado === "implementado" && l.provadas ? ` (${l.provadas} de ${l.condicoes} condições provadas)` : "");
}
export function textoDaSituacao(s, { alvo = null, caminhos = Boolean(alvo) } = {}) {
  const fora = s.fora_do_padrao ?? [], pastas = [...new Set(fora.map((f) => path.posix.dirname(f.caminho)))];
  const aviso = fora.length ? `fora do padrão: ${fora.length} documento${fora.length === 1 ? " parece requisito" : "s parecem requisitos"}, em ${pastas.slice(0, 3).join(", ")}${pastas.length > 3 ? ` e mais ${pastas.length - 3} pastas` : ""} (sabia requisitos antigos)` : null;
  if (!s.linhas.length) return [alvo ? `nenhum requisito para ${alvo}` : `nenhum requisito em ${DOCS}/ nem no planejamento`, aviso].filter(Boolean).join("\n");
  const tab = s.linhas.map((l) => [`${l.id} ${l.titulo ?? ""}`.trim(), l.versao ?? "—", [l.acao, estadoEmTexto(l), l.sem_codigo && "sem código ligado", CONTRA_O_ELM[l.contra_o_elm]].filter(Boolean).join(" · ")]);
  const larg = [0, 1].map((i) => Math.max(...tab.map((l) => l[i].length), ["Requisito", "Versão"][i].length));
  const out = [`Situação dos requisitos${alvo ? ` · ${alvo}` : ""}${s.copia_do_elm_dias != null ? `   (cópia do ELM de ${s.copia_do_elm_dias === 0 ? "hoje" : s.copia_do_elm_dias === 1 ? "ontem" : `${s.copia_do_elm_dias} dias atrás`})` : ""}`, "", `${"Requisito".padEnd(larg[0])}  ${"Versão".padEnd(larg[1])}  Situação`];
  s.linhas.forEach((l, i) => { out.push(`${tab[i][0].padEnd(larg[0])}  ${tab[i][1].padEnd(larg[1])}  ${tab[i][2]}`); if (caminhos && l.caminho) out.push(`  ${l.caminho}`); for (const a of l.avisos) out.push(`  ! ${a}`); });
  if (aviso) out.push("", aviso);
  return out.join("\n");
}

// ---------- o que grava (sem commit: o commit é do fluxo, pelo `sabia gravar`) ----------

function gravar(raiz, rel, texto) {
  const f = path.join(raiz, rel); let antes = null;
  try { antes = fs.readFileSync(f, "utf8"); } catch { /* arquivo novo */ }
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, comFimDeLinha(texto, antes));
}
const planDoItem = (raiz, o) => equipeDoCli(raiz, { equipe: o.equipe, id: o.item })?.planejamento ?? planos(raiz)[0];
const funcionalidadeValida = (f) => { if (!f) return null; if (f === "_comum") return f; const s = slugDe(f); if (!s) throw new Error(`--funcionalidade "${f}": use um nome curto, como emprestimo`); return s; };
const itemValido = (i) => { if (i && !ID_ITEM.test(i)) throw new Error(`--item "${i}": use o id do item, como bib-ft-031`); return i ?? null; };

/** `requisitos novo REG "Validar empréstimo" --funcionalidade emprestimo --item bib-ft-031`: reserva o id e cria o arquivo. */
export function novo(raiz, [tipo, titulo], o = {}) {
  const sigla = String(tipo ?? "").toUpperCase(), func = funcionalidadeValida(o.funcionalidade), item = itemValido(o.item);
  if (!TIPOS_REQ[sigla]) throw new Error(`diga o tipo: ${Object.keys(TIPOS_REQ).join(", ")}`);
  if (!titulo) throw new Error('diga o título: sabia requisitos novo REG "Validar empréstimo" --funcionalidade emprestimo');
  if (!func) throw new Error("diga a pasta de destino: --funcionalidade <nome> (ou _comum, para o que várias usam)");
  const meio = func.replace(/^_/, ""), re = new RegExp(`^${sigla}-${meio}-(\\d+)$`), antigos = [...doPlanejamento(raiz), ...deDocs(raiz)];
  const n = Math.max(0, ...antigos.map((r) => Number(r.id.match(re)?.[1] ?? 0))) + 1, id = `${sigla}-${meio}-${String(n).padStart(2, "0")}`;
  const rel = `${planDoItem(raiz, o)}/requisitos/${id}-${slugDe(titulo)}.md`, veio = o.arquivo ? doProjeto(raiz, o.arquivo) : null;
  gravar(raiz, rel, montar({ type: TIPOS_REQ[sigla], title: yaml(titulo), funcionalidade: func, versao: "1.0", status: "draft", itens: item && `[${item}]`, sources: veio && `[{id: ${yaml(veio)}}]` }, veio ? partes(lerTexto(path.resolve(raiz, o.arquivo))).corpo.replace(/^\s*#\s[^\n]*\n/, "") : "\n"));
  return { id, caminho: rel, texto: `${id}\n${rel}` };
}

const doBundle = (raiz, id) => { const [sigla, n] = id.split("-"); return /^\d+$/.test(n ?? "") ? copiaDoElm(raiz).de(sigla.toUpperCase(), n) : null; };

/** `requisitos abrir REG-2101 --item bib-ft-031`: a cópia de trabalho no planejamento, tirada de `docs/`; se o requisito
 *  ainda não está lá, do texto do ELM (`--arquivo`, com a versão em `--visto`) ou da cópia baixada. */
export function abrir(raiz, [id], o = {}) {
  if (!ID_REQ.test(id ?? "")) throw new Error("diga o requisito: sabia requisitos abrir REG-2101 --item <id do item>");
  const item = itemValido(o.item), plan = planDoItem(raiz, o), ja = doPlanejamento(raiz, [plan]).find((r) => oMesmo(r, id));
  if (ja) {
    const outros = ja.itens.filter((x) => !item || !mesmoId(x, item));
    if (item && outros.length === ja.itens.length) gravar(raiz, ja.caminho, montar({ ...ja.fm, itens: `[${[...ja.itens, item].join(", ")}]` }, ja.corpo));
    return { id: ja.id, caminho: ja.caminho, texto: `${ja.id} já está em trabalho${outros.length ? ` (também em ${outros.join(", ")})` : ""}\n${ja.caminho}` };
  }
  const itens = item ? `[${item}]` : null, d = deDocs(raiz).find((r) => oMesmo(r, id));
  if (d && !o.arquivo) {
    const rel = `${plan}/requisitos/${path.basename(d.caminho)}`;
    gravar(raiz, rel, montar({ ...d.fm, title: yaml(d.titulo), funcionalidade: d.funcionalidade, versao: d.versao ?? "1.0", base: d.marca, itens }, d.corpo));
    return { id: d.id, caminho: rel, texto: `${d.id}: cópia de ${d.caminho}\n${rel}` };
  }
  const b = doBundle(raiz, id), texto = o.arquivo ? partes(lerTexto(path.resolve(raiz, o.arquivo))) : null;
  if (!texto && !b) throw new Error(`${id} não está em ${DOCS}/ nem na cópia do ELM: baixe o texto (sa-elm.baixar) e passe --arquivo <texto.md> --visto <modificado_em>, ou crie com sabia requisitos novo`);
  const func = funcionalidadeValida(o.funcionalidade) ?? d?.funcionalidade;
  if (!func) throw new Error(`${id} ainda não tem pasta em ${DOCS}/: diga --funcionalidade <nome> (ou _comum)`);
  const titulo = o.titulo ?? semAspas(texto?.fm.title) ?? b?.titulo ?? d?.titulo; if (!titulo) throw new Error("diga o título do ELM: --titulo \"<título>\"");
  const sigla = id.split("-")[0].toUpperCase(), corpo = doElm(texto?.corpo ?? b.corpo, [...deDocs(raiz), ...doPlanejamento(raiz)]), visto = o.visto ?? (texto ? null : b.modificado), numero = d?.numero ?? id.match(/-(\d+)$/)[1], real = d?.id ?? `${sigla}-${numero}`, rel = `${plan}/requisitos/${real}-${slugDe(titulo)}.md`;
  gravar(raiz, rel, montar({ type: b?.tipo ?? TIPOS_REQ[sigla], title: yaml(titulo), funcionalidade: func, versao: d?.versao ?? "1.0", status: "stable", elm: `{id: ${numero}${visto ? `, visto_em: ${visto}` : ""}, hash: ${marca(titulo, corpo)}}`, base: d?.marca, itens, sources: d?.fm.sources ?? `[{id: ${real}}]` }, corpo));
  return { id: real, caminho: rel, texto: `${real}: cópia ${texto ? "do texto do ELM" : `de ${b.caminho} (confira no ELM se o texto ainda é esse)`}\n${rel}` };
}

/** `requisitos aprovar REG-2101 …`: grava quem aprovou e a marca do texto. A versão sobe da que está em `docs/`: 1.0 →
 *  2.0 quando o comportamento muda, 1.0 → 1.1 com `--so-texto`. Mudou depois, a aprovação deixa de valer sozinha. */
export function aprovar(raiz, ids, o = {}, { hoje }) {
  if (!ids.length) throw new Error("diga os requisitos: sabia requisitos aprovar REG-2101 HF-emprestimo-04");
  const { usuario, motivo } = identidade(raiz, o.equipe);
  if (!usuario?.especificador && !usuario?.produto) throw new Error(`requisito é aprovado por quem tem especificador ou produto${motivo ? ` (${motivo})` : ""}`);
  const plan = doPlanejamento(raiz), docs = deDocs(raiz), itens = [...statusDosItens(raiz).keys()], out = [];
  const achados = ids.map((id) => { const r = plan.find((x) => oMesmo(x, id)) ?? itens.flatMap((i) => doItemAntigo(raiz, i)).find((x) => oMesmo(x, id)); if (!r) throw new Error(`${id} não está em trabalho (${DOCS}/ só muda pelo item: sabia requisitos abrir ${id})`); return r; });
  for (const r of achados) {
    const vazio = !limpo(r.corpo); if (vazio) throw new Error(`${r.id} ainda não tem texto: ${r.caminho}`);
    const d = docs.find((x) => oMesmo(x, r.id)), [a, b] = String(d?.versao ?? "1.0").split(".").map((x) => Number(x) || 0);
    const versao = r.onde === "item" ? r.fm.versao : d ? (d.marca === r.marca ? d.versao : o.soTexto ? `${a}.${b + 1}` : `${a + 1}.0`) : r.elm.hash && !r.igualAoElm ? (o.soTexto ? "1.1" : "2.0") : "1.0";
    const verified = `{by: ${r.onde === "item" ? "human:" : ""}${usuario.usuario}, at: ${hoje}, ${r.onde === "item" ? "" : `hash: ${r.marca}`}${o.semConferir ? `${r.onde === "item" ? "" : ", "}doors: nao-conferido` : ""}}`.replace(/, \}$/, "}");
    gravar(raiz, r.caminho, montar({ ...r.fm, versao, status: "stable", verified }, r.corpo));
    out.push(`${r.id}: aprovado por ${usuario.usuario}${versao ? `, versão ${versao}` : ""}\n  ${r.caminho}`);
  }
  return { texto: out.join("\n"), caminhos: achados.map((r) => r.caminho) };
}

/** `requisitos mover bib-ft-031`: o item terminou, e o que ele aprovou passa a ser o que o sistema faz. O requisito que
 *  outro item ainda muda espera; o sem aprovação fica; o `exclui` sai de `docs/`. */
export function mover(raiz, ids, o = {}) {
  // o que documenta código que já existe não tem item: vai a docs pelo próprio id, assim que alguém aprova
  const soltos = ids.length > 0 && ids.every((x) => ID_REQ.test(x) && !ehItem(x)), id = soltos ? null : ids[0];
  if (!soltos && !ehItem(id ?? "")) throw new Error("diga o item que terminou (sabia requisitos mover bib-ft-031) ou os requisitos aprovados que documentam o que já existe");
  const doPlan = soltos ? doPlanejamento(raiz) : [], falta = soltos ? ids.filter((x) => !doPlan.some((r) => oMesmo(r, x))) : [];
  if (falta.length) throw new Error(`${falta.join(", ")} não está no planejamento`);
  const docs = deDocs(raiz), foram = [], ficaram = [], tocados = new Set(), padrao = funcionalidadeValida(o.funcionalidade), comElm = temElm(raiz), st = statusDosItens(raiz);
  const tira = (rel) => { fs.rmSync(path.join(raiz, rel), { force: true }); tocados.add(rel); };
  for (const { acao, req: r, versao } of soltos ? ids.map((x) => ({ acao: null, req: doPlan.find((r) => oMesmo(r, x)) })) : requisitosDoItem(raiz, id)) {
    if (!r || r.onde === "docs") { if (acao === "exclui" && r) { tira(r.caminho); foram.push(`${r.id}: saiu de docs${comElm ? "; no ELM, a exclusão é à mão" : ""}`); } continue; }
    const outros = r.onde === "item" ? [] : semEpico(r.itens).filter((x) => !mesmoId(x, id) && !FORA.includes(st.get(x.toLowerCase())) && !PRONTOS.includes(st.get(x.toLowerCase()))), d = docs.find((x) => oMesmo(x, r.id));
    if (outros.length) { ficaram.push(`${r.id}: ${outros.join(", ")} também muda este requisito; vai para docs quando terminar`); continue; }
    if (acao === "exclui") { if (r.onde !== "item") tira(r.caminho); if (d) tira(d.caminho); foram.push(`${r.id}: excluído${comElm ? "; no ELM, a exclusão é à mão" : ""}`); continue; }
    if (!r.aprovado) { ficaram.push(`${r.id}: ${r.mudouDepois ? "mudou depois de aprovado" : "sem aprovação"}; aprove e rode de novo`); continue; }
    if (r.onde === "planejamento" && d && d.marca !== r.base && d.marca !== r.marca && !o.mesclado) { ficaram.push(`${r.id}: o texto em docs mudou depois da cópia; junte os dois, aprove e rode com --mesclado`); continue; }
    const func = r.funcionalidade ?? d?.funcionalidade ?? padrao;
    if (!func) { ficaram.push(`${r.id}: sem a pasta de destino; rode com --funcionalidade <nome>`); continue; }
    const { base, itens, publicado, ...fm } = r.fm, rel = `${DOCS}/${func}/${r.id}-${r.slug}.md`;
    if (r.onde === "item") { fm.verified = `{by: ${r.aprovado.por}, at: ${r.aprovado.em}, hash: ${r.marca}}`; fm.versao = d ? `${Number(String(d.versao ?? "1.0").split(".")[0]) + 1}.0` : "1.0"; if (/^\d+$/.test(r.numero ?? "")) fm.elm = `{id: ${r.numero}${semValor(versao) ? "" : `, visto_em: ${versao}`}${publicado ? `, hash: ${r.marca}` : ""}}`; }
    gravar(raiz, rel, montar({ ...fm, title: yaml(r.titulo), funcionalidade: func }, r.corpo)); tocados.add(rel);
    if (d && d.caminho !== rel) tira(d.caminho);
    if (r.onde !== "item") tira(r.caminho);
    foram.push(`${r.id}: ${rel}`);
  }
  const texto = [...(foram.length ? ["foram para docs:", ...foram.map((x) => `  ${x}`)] : []), ...(ficaram.length ? ["ficaram no planejamento:", ...ficaram.map((x) => `  ! ${x}`)] : [])];
  return { foram, ficaram, caminhos: [...tocados], texto: texto.length ? [...texto, ...(tocados.size ? ["", `arquivos do commit: ${[...tocados].join(" ")}`] : [])].join("\n") : `${id} não muda requisito` };
}

/** `requisitos soltar bib-ft-031`: o item foi cancelado ou deixou o requisito. A cópia que ninguém mais usa sai. */
export function soltar(raiz, [id]) {
  if (!ID_ITEM.test(id ?? "")) throw new Error("diga o item: sabia requisitos soltar bib-ft-031");
  const caminhos = [], linhas = [];
  for (const r of doPlanejamento(raiz).filter((x) => x.itens.some((i) => mesmoId(i, id)))) {
    const itens = r.itens.filter((i) => !mesmoId(i, id)); caminhos.push(r.caminho);
    if (itens.length) { gravar(raiz, r.caminho, montar({ ...r.fm, itens: `[${itens.join(", ")}]` }, r.corpo)); linhas.push(`${r.id}: continua com ${itens.join(", ")}`); }
    else { fs.rmSync(path.join(raiz, r.caminho)); linhas.push(`${r.id}: a cópia saiu do planejamento (o texto fica no git)`); }
  }
  return { caminhos, texto: linhas.length ? [...linhas, "", `arquivos do commit: ${caminhos.join(" ")}`].join("\n") : `${id} não tem requisito em trabalho` };
}

/** `requisitos corpo REG-2101`: o texto que sobe ao ELM, sem o cabeçalho e com o link nos requisitos que já têm número. */
export function corpoParaElm(raiz, [id]) {
  const docs = deDocs(raiz), todos = [...docs, ...doPlanejamento(raiz)], r = todos.find((x) => oMesmo(x, id ?? ""));
  if (!r) throw new Error(`${id ?? "?"}: diga um requisito de ${DOCS}/ ou do planejamento`);
  const com = todos.filter((x, i) => x.numero && x !== r && todos.findIndex((y) => y.id === x.id) === i);
  let t = limpo(r.corpo);
  for (const x of com) for (const nome of new Set([x.id, `${x.sigla}-${x.numero}`]))
    t = t.replace(new RegExp(`(?<![\\w[-])${nome}(?:/(R\\d+))?(?![\\w-])(?: ${x.titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})?`, "g"), (_, c) => `[${x.sigla}-${x.numero} ${x.titulo}](${x.numero})${c ? ` ${c}` : ""}`);
  const semNumero = [...new Set(todos.filter((x) => !x.numero && x.id !== r.id && cita(t, x)).map((x) => x.id))];
  return { id: r.id, numero: r.numero, titulo: r.titulo, visto_em: r.elm.visto_em ?? null, sem_numero: semNumero, texto: t };
}

/** `requisitos publicado HF-emprestimo-04 --elm 9001 --visto <modificado_em>`: o texto daqui e o do ELM ficaram iguais. */
export function publicado(raiz, [id], o = {}) {
  const r = [...deDocs(raiz), ...doPlanejamento(raiz)].find((x) => oMesmo(x, id ?? ""));
  if (!r) throw new Error(`${id ?? "?"} não está em ${DOCS}/ nem no planejamento`);
  const n = o.elm ?? r.numero; if (!/^\d+$/.test(n ?? "")) throw new Error("diga o número do ELM: --elm <número>");
  gravar(raiz, r.caminho, montar({ ...r.fm, elm: `{id: ${n}${o.visto ? `, visto_em: ${o.visto}` : ""}, hash: ${r.marca}}` }, r.corpo));
  return { caminho: r.caminho, texto: `${r.id}: igual ao ELM (${n})\n${r.caminho}` };
}

/** Os cenários da ficha: [{ ct, titulo, passos }]. */
const cenariosDe = (texto) => secaoDoTexto(texto, "Cenários").split(/^(?=\*\*CT-\d+)/m).map((b) => { const m = b.match(/^\*\*(CT-\d+)\s*·\s*(.+?)\*\*[^\n]*\n?([\s\S]*)$/); return m && { ct: m[1], titulo: m[2], passos: m[3].trim().split("\n").map((l) => l.trim()).filter(Boolean), texto: b }; }).filter(Boolean);

/** `requisitos delta bib-ft-031`: só no OpenSpec, que exige o texto completo: monta `specs/<funcionalidade>/spec.md`. */
export function delta(raiz, [id]) {
  const ficha = fichaDe(raiz, id ?? ""); if (!ficha) throw new Error(`${id ?? "?"} não tem ficha`);
  const pasta = pastasDaSpec(raiz, id).find((p) => p.pasta.includes("openspec/changes/") && p.origem !== "arquivada")?.pasta;
  if (!pasta) throw new Error(`${id} não tem pasta em openspec/changes/: no Kiro, o requirements.md só cita o requisito`);
  const cts = cenariosDe(ficha.texto), porFunc = new Map(), falta = [];
  for (const { id: rid, acao, req: r } of requisitosDoItem(raiz, id, { afetados: afetadosDaFicha(ficha.texto) })) { if (!r) { falta.push(rid); continue; } const f = (r.funcionalidade ?? "geral").replace(/^_/, ""); porFunc.set(f, [...(porFunc.get(f) ?? []), { r, acao: acao ?? "altera" }]); }
  const cenario = (c) => { const q = c.passos.filter((l) => /^(Dado|Quando)\b/i.test(l)), e = c.passos.filter((l) => /^Então\b/i.test(l)); return `#### Scenario: ${c.ct} ${c.titulo}\n- **WHEN** ${q.join("; ") || c.titulo}\n- **THEN** ${e.map((l) => l.replace(/^Então\s*/i, "")).join("; ") || "conforme o requisito"}`; };
  const caminhos = [];
  for (const [f, rs] of porFunc) {
    const bloco = ({ r, acao }) => { const meus = cts.filter((c) => cita(c.texto, r)); return acao === "exclui" ? `### Requirement: ${r.id} ${r.titulo}\n**Reason**: ver a ficha ${id}\n**Migration**: ver a ficha ${id}` : `### Requirement: ${r.id} ${r.titulo}\n${limpo(r.corpo)}\n\n${(meus.length ? meus : cts).map(cenario).join("\n\n")}`; };
    const secoes = [["ADDED", "inclui"], ["MODIFIED", "altera"], ["REMOVED", "exclui"]].map(([t, a]) => [t, rs.filter((x) => x.acao === a)]).filter(([, l]) => l.length);
    const rel = `${pasta}/specs/${f}/spec.md`; gravar(raiz, rel, `${secoes.map(([t, l]) => `## ${t} Requirements\n\n${l.map(bloco).join("\n\n")}`).join("\n\n")}\n`); caminhos.push(rel);
  }
  return { caminhos, falta, texto: [...caminhos, ...falta.map((x) => `! ${x} sem arquivo: fora do delta`)].join("\n") || `${id} não muda requisito` };
}

/** `requisitos migrar`: passa ao formato novo os arquivos do `elm/` das pastas de spec. O item que ainda não começou vai
 *  ao planejamento; o concluído, a `docs/`; o em andamento termina no formato antigo. Sem `--gravar`, só mostra. */
export function migrar(raiz, _, o = {}) {
  const padrao = funcionalidadeValida(o.funcionalidade), docs = deDocs(raiz), plan = doPlanejamento(raiz), linhas = [], escrever = new Map();
  const ordem = planos(raiz).flatMap((p) => { try { return tabela(lerTexto(path.join(raiz, p, "backlog.md")), "id").map((l) => ({ ...l, plan: p })); } catch { return []; } }).sort((a, b) => String(a.concluida_em ?? "").localeCompare(String(b.concluida_em ?? "")));
  for (const it of ordem) for (const r of doItemAntigo(raiz, it.id)) {
    const pronto = PRONTOS.includes(it.status), nome = `${r.id}-${r.slug}.md`;
    if (FORA.includes(it.status)) continue;
    if (it.status === "em-andamento" || it.status === "impedida") { linhas.push(`${r.id}: fica em ${r.caminho} (${it.id} termina no formato antigo)`); continue; }
    if ([...plan, ...docs].some((x) => oMesmo(x, r.id))) { linhas.push(`${r.id}: já está no formato novo`); continue; }
    if (pronto && !r.aprovado) { linhas.push(`! ${r.id}: ${it.id} terminou sem a aprovação dele; fica em ${r.caminho}`); continue; }
    if (!r.funcionalidade && !padrao) { linhas.push(`! ${r.id} ${r.titulo}: diga a pasta com --funcionalidade <nome>`); continue; }
    const func = r.funcionalidade ?? padrao, rel = pronto ? `${DOCS}/${func}/${nome}` : `${it.plan}/requisitos/${nome}`, { publicado: pub, ...fm } = r.fm;
    if (r.aprovado) fm.verified = `{by: ${r.aprovado.por}, at: ${r.aprovado.em}, hash: ${r.marca}}`;
    if (/^\d+$/.test(r.numero ?? "")) fm.elm = `{id: ${r.numero}${pub ? `, hash: ${r.marca}` : ""}}`;
    escrever.set(rel, { texto: montar({ ...fm, title: yaml(r.titulo), funcionalidade: func, versao: "1.0", itens: pronto ? null : `[${it.id}]` }, r.corpo), sai: pronto ? null : r.caminho });
    linhas.push(`${r.id}: ${r.caminho} → ${rel}`);
  }
  if (o.gravar) for (const [rel, { texto, sai }] of escrever) { gravar(raiz, rel, texto); if (sai) fs.rmSync(path.join(raiz, sai), { force: true }); }
  return { caminhos: [...escrever.keys()], texto: linhas.length ? [...linhas, "", o.gravar ? `${escrever.size} arquivos gravados, sem commit` : `nada gravado: rode com --gravar para levar ${escrever.size}`].join("\n") : "nenhum arquivo em elm/ para passar ao formato novo" };
}

const raizDe = (o) => path.resolve(o.projeto || process.cwd());
/** Os comandos `sabia requisitos <cmd>`. */
export const COMANDOS_REQUISITOS = {
  situacao: ([alvo], o, x) => { const s = situacao(raizDe(o), { alvo: alvo ?? null, hoje: x?.hoje }); return { ...s, texto: textoDaSituacao(s, { alvo: alvo ?? null }) }; },
  novo: (p, o) => novo(raizDe(o), p, o), abrir: (p, o) => abrir(raizDe(o), p, o), aprovar: (p, o, x) => aprovar(raizDe(o), p, o, x), mover: (p, o) => mover(raizDe(o), p, o), soltar: (p, o) => soltar(raizDe(o), p),
  de: (p, o) => deCodigo(raizDe(o), p), ligar: (p, o) => ligar(raizDe(o), p, o), conferir: (p, o, x) => conferir(raizDe(o), p, o, x),
  diferenca: (p, o, x) => diferenca(raizDe(o), p, o, x), trazer: (p, o, x) => trazer(raizDe(o), p, o, x),
  antigos: (_, o) => { const l = foraDoPadrao(raizDe(o)); return { documentos: l, texto: l.map((d) => `${(d.tipo ?? "?").padEnd(4)} ${d.caminho}`).join("\n") || "nenhum documento fora do padrão em docs/" }; },
  corpo: (p, o) => corpoParaElm(raizDe(o), p), publicado: (p, o) => publicado(raizDe(o), p, o), delta: (p, o) => delta(raizDe(o), p), migrar: (p, o) => migrar(raizDe(o), p, o),
};
