// Os requisitos do projeto, um arquivo por requisito. O oficial fica em `requisitos/<funcionalidade>/`, na
// raiz do planejamento, um só para todas as equipes: o aprovado que falta implementar e o implementado. O épico escreve em
// `epicos/<id>-<slug>/requisitos/` e leva ao oficial com o PRD aprovado; a fatia trabalha numa cópia, em
// `fatias/<id>-<slug>/requisitos/`, e a devolve com o MR mesclado. Um requisito fica com uma fatia por vez. Com os requisitos no
// ELM, o que subiu sai do projeto, e o `codigo.json` guarda o código e as fatias dele. Aqui fica o que é mecânico: o id, a
// cópia, a trava, a versão, a marca do texto aprovado e a situação. O texto quem escreve é o agente; aprovar é da pessoa.
import crypto from "node:crypto";
import { comCenarios, nomeCt } from "../projeto/cenarios.mjs";
import { artefatosAfetados, ehDocumento, fichaDaPasta, lerDoc, pastaComFicha, uma } from "../projeto/ficha.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AGENTES_JSON, PLANEJAMENTO, branchDoId, elmDe, equipeDoCli, equipesDe, idDoNome, mesmoId, partesDoId, pastaDoId } from "../projeto/equipes.mjs";
import { ID_ITEM } from "../projeto/ids.mjs";
import { baseEm, lerRepositorios } from "../projeto/repositorios.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { CANCELADO, CONCLUIDO, lerMotivo } from "../projeto/backlog.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { identidade } from "../projeto/quem.mjs";
import { pastasDaSpec } from "../projeto/spec.mjs";
import { diasEntre } from "../projeto/datas.mjs";

export const OFICIAL = `${PLANEJAMENTO}/requisitos`, CODIGO = `${OFICIAL}/codigo.json`;
const TIPOS_REQ = { HF: "História de Usuário", UC: "Caso de Uso", REG: "Regra", MSG: "Mensagem", EL: "Leiaute", GL: "Termo", RF: "Requisito", RNF: "Requisito" };
const SIGLAS = Object.keys(TIPOS_REQ).join("|");
/** O id de um requisito: `REG-2101` (veio do ELM), `HF-emprestimo-04` (nasceu aqui e não muda). */
const ID_REQ = new RegExp(`^(?:${SIGLAS})-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$`);
const CAMPOS = ["type", "title", "funcionalidade", "versao", "situacao", "em_alteracao", "status", "verified", "elm", "epico", "base", "desde", "codigo", "alterado_por", "sources"];
const TOCAM = ["inclui", "altera", "exclui"];

const barra = (p) => p.split(path.sep).join("/");
export const listar = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const slugDe = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 5).join("-");

/** O id e o slug do nome do arquivo: `REG-2101-validar-emprestimo.md`, `HF-emprestimo-04-renovar.md`. */
export function idDoArquivo(nome) {
  const m = String(nome).match(new RegExp(`^(${SIGLAS})-((?:[a-z][a-z0-9-]*?-)?\\d+)-(.+)\\.md$`));
  return m ? { id: `${m[1]}-${m[2]}`, slug: m[3] } : null;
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

/** O histórico no cabeçalho: `[bib-ft-004 1.0 2026-10-02, bib-ft-019 2.0 2026-11-12]`, em ordem. */
const historicoDe = (v) => lista(v).map((x) => { const [item, versao, em] = x.split(/\s+/); return { item, versao: versao ?? null, em: em ?? null }; });
const historicoEmTexto = (h) => (h.length ? `[${h.map((x) => [x.item, x.versao, x.em].filter(Boolean).join(" ")).join(", ")}]` : null);

/** Um requisito lido do disco. `onde`: oficial · epico · fatia (a cópia dos dois). `extra.nome`: o id e o slug, quando não estão no nome. */
function lerRequisito(raiz, rel, onde, extra = {}) {
  const texto = lerTexto(path.join(raiz, rel)), { fm, corpo, temCabecalho } = partes(texto), nome = extra.nome ?? idDoArquivo(path.basename(rel));
  if (!nome) return null;
  const titulo = semAspas(fm.title), m = marca(titulo, corpo), v = mapa(fm.verified), elm = mapa(fm.elm), base = mapa(fm.base), selo = v.hash ?? base.hash; // aprovado sem a marca (posto à mão): na cópia, vale a do oficial de onde ela saiu
  const dito = semAspas(fm.status) === "stable" && v.by, aprovado = dito && (!selo || selo === m) ? { por: v.by.replace(/^human:/, ""), em: v.at ?? null } : null;
  return { id: nome.id, slug: nome.slug, titulo: titulo ?? nome.slug.replace(/-/g, " "), tipo: semAspas(fm.type), status: semAspas(fm.status), fontes: [...(fm.sources ?? "").matchAll(/\{\s*id:\s*([^}]*?)\s*\}/g)].map((x) => x[1]).filter(Boolean), sigla: nome.id.split("-")[0], onde, item: extra.item ?? null, plan: extra.plan ?? null, caminho: barra(rel), temCabecalho,
    funcionalidade: semAspas(fm.funcionalidade) ?? extra.funcionalidade ?? null, versao: semAspas(fm.versao), situacao: onde === "oficial" ? semAspas(fm.situacao) ?? (aprovado ? "implementado" : "em-analise") : null, epico: semAspas(fm.epico), desde: semAspas(fm.desde),
    aprovado, mudouDepois: Boolean(dito && !aprovado), numero: elm.id ?? nome.id.match(/^[A-Z]+-(\d+)$/)?.[1] ?? null,
    elm: { ...elm }, igualAoElm: Boolean(elm.hash && elm.hash === m), base: base.hash ? base : null, codigo: lista(fm.codigo), historico: historicoDe(fm.alterado_por), marca: m, fm, corpo };
}

const ler = (raiz, rel, onde, extra) => { try { return lerRequisito(raiz, rel, onde, extra); } catch { return null; } };
const planos = (raiz) => [...new Set(equipesDe(raiz).map((e) => e.planejamento))];
const mds = (raiz, pasta, onde, extra) => listar(path.join(raiz, pasta)).filter((f) => f.endsWith(".md")).map((f) => ler(raiz, `${pasta}/${f}`, onde, extra)).filter(Boolean);
export const doOficial = (raiz) => listar(path.join(raiz, OFICIAL)).flatMap((d) => mds(raiz, `${OFICIAL}/${d}`, "oficial", { funcionalidade: d }));
/** As cópias dos épicos e das fatias. As duas pastas são `<id>-<slug>/`, com a ficha dentro. */
export const asCopias = (raiz, plans = planos(raiz)) => plans.flatMap((plan) => [["epicos", "epico"], ["fatias", "fatia"]].flatMap(([d, onde]) => listar(path.join(raiz, plan, d)).filter((p) => !ehDocumento(p)).flatMap((p) => { const item = idDoNome(`${p}-`); return item ? mds(raiz, `${plan}/${d}/${p}/requisitos`, onde, { item, plan }) : []; })));

const lerCodigo = (raiz) => { try { return JSON.parse(lerTexto(path.join(raiz, CODIGO))); } catch { return {}; } };
/** Os que subiram ao ELM e saíram do projeto: o que o `codigo.json` guarda deles. */
const noElm = (raiz) => Object.entries(lerCodigo(raiz)).map(([id, x]) => ({ id, sigla: id.split("-")[0], numero: x.elm ?? null, titulo: x.titulo ?? id, funcionalidade: x.funcionalidade ?? null, versao: x.versao ?? null, codigo: x.codigo ?? [], historico: x.alterado_por ?? [], onde: "elm", item: null, caminho: CODIGO, elm: {} }));

/** O requisito com aquele id, ou com aquele número do ELM (`HF-9001` acha a `HF-emprestimo-04` que subiu como 9001). */
export const oMesmo = (r, id) => mesmoId(r.id, id) || Boolean(r.numero && igual(`${r.sigla}-${r.numero}`, id));

function fichaDe(raiz, id, plans = planos(raiz)) {
  for (const plan of plans) { const d = pastaComFicha(listar(path.join(raiz, plan, "fatias")), id, (x) => fs.existsSync(path.join(raiz, plan, "fatias", x))), caminho = d && fichaDaPasta(`${plan}/fatias/${d}`); if (d) return { plan, caminho, doc: lerDoc(path.join(raiz, caminho)) }; }
  return null;
}

const ehItem = (x) => ID_ITEM.test(x) && !SIGLAS.split("|").includes(x.split("-")[0].toUpperCase());
const ehEpico = (id) => partesDoId(id)?.serie === "ep";
const tudo = (raiz) => ({ copias: asCopias(raiz), oficiais: doOficial(raiz) });

/** Os requisitos de um item: as cópias dele, o que a ficha cita e, no que já terminou, os que ele alterou.
 *  → [{ id, acao, versao, req }] (`req` nulo: sem arquivo no projeto). */
export function requisitosDoItem(raiz, id, { afetados = artefatosAfetados(fichaDe(raiz, id)?.doc), todos = tudo(raiz) } = {}) {
  const meus = todos.copias.filter((r) => mesmoId(r.item, id)), fora = [...todos.oficiais, ...noElm(raiz)], usados = new Set();
  const out = afetados.map((a) => { const req = meus.find((r) => oMesmo(r, a.id)) ?? fora.find((r) => oMesmo(r, a.id)) ?? null; if (req) usados.add(req.id); return { id: a.id, acao: a.acao, versao: a.versao, req }; });
  const alterou = fora.filter((r) => mesmoId(r.epico, id) || r.historico.some((h) => mesmoId(h.item, id)));
  for (const req of [...meus, ...alterou]) if (!usados.has(req.id)) { usados.add(req.id); out.push({ id: req.id, acao: null, versao: null, req }); }
  return out;
}

// ---------- a trava: um requisito fica com uma fatia por vez ----------
// Quem está com ele sai do que já é gravado: a fatia em andamento (ou impedida no meio) que tem a cópia, ou cuja ficha diz
// que o inclui, altera ou exclui. Por isso a trava se solta sozinha quando a fatia termina, é cancelada ou volta ao
// backlog. O `em_alteracao` do oficial é a mesma informação para quem abre o arquivo; os comandos o mantêm em dia.

/** As linhas do backlog que não são épico: id em minúsculas → a linha, com `ativo`. */
function itensDoBacklog(raiz) {
  const out = new Map();
  for (const plan of planos(raiz)) { try { for (const l of tabela(lerTexto(path.join(raiz, plan, "backlog.md")), "id")) if (l.tipo !== "épico") out.set(l.id.toLowerCase(), { ...l, status: l.status || "nova", plan, ativo: l.status === "em-andamento" || (l.status === "impedida" && lerMotivo(l.motivo)?.de === "em-andamento") }); } catch { /* equipe sem backlog */ } }
  return out;
}
/** → { de(r): os ids das fatias ativas com o requisito, espera(r): os das que ainda não começaram e também o mudam }. */
function trava(raiz, { copias, itens = itensDoBacklog(raiz) }) {
  const donos = [];
  for (const [id, l] of itens) {
    if (CONCLUIDO.has(l.status) || CANCELADO.has(l.status) || !["fatia", "bug"].includes(l.tipo)) continue;
    donos.push({ id: l.id, ativo: l.ativo, tem: copias.filter((c) => mesmoId(c.item, id)), ficha: artefatosAfetados(fichaDe(raiz, l.id, [l.plan])?.doc).filter((a) => TOCAM.includes(a.acao)) });
  }
  const quais = (r, ativo) => donos.filter((d) => d.ativo === ativo && (d.tem.some((c) => mesmoId(c.id, r.id)) || d.ficha.some((a) => oMesmo(r, a.id)))).map((d) => d.id);
  return { de: (r) => quais(r, true), espera: (r) => quais(r, false) };
}
/** O pedaço que mudou, quando é curto: `14 dias → 21 dias`. */
function oQueMudou(antes, depois) {
  const a = limpo(antes).split("\n"), b = limpo(depois).split("\n"), saiu = a.filter((l) => !b.includes(l)), entrou = b.filter((l) => !a.includes(l));
  if (saiu.length !== 1 || entrou.length !== 1) return null;
  const x = saiu[0].split(/\s+/), y = entrou[0].split(/\s+/); let i = 0, j = 0;
  while (i < Math.min(x.length, y.length) && x[i] === y[i]) i++;
  while (j < Math.min(x.length, y.length) - i && x.at(-1 - j) === y.at(-1 - j)) j++;
  const corta = (l) => l.slice(i, l.length - (j > 0 ? j - 1 : 0)).join(" ").replace(/[|.]+$/, "").trim(), de = corta(x), para = corta(y);
  return de && para && de.length + para.length < 70 ? `${de} → ${para}` : null;
}
const diaMes = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d ?? "") ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : null);
/** O aviso da trava, com quem está, desde quando e o que muda. */
function textoDaTrava(presos, { copias, oficiais, itens }) {
  return presos.map(({ r, com }) => {
    const c = copias.find((x) => mesmoId(x.item, com) && mesmoId(x.id, r.id)), o = oficiais.find((x) => mesmoId(x.id, r.id)), l = itens.get(com.toLowerCase()), muda = c && o && c.marca !== o.marca ? oQueMudou(o.corpo, c.corpo) : null;
    const quem = [semValor(l?.["responsável"]) ? null : l["responsável"], c?.desde ? `em andamento desde ${diaMes(c.desde)}` : "em andamento", muda && `muda ${muda}`].filter(Boolean).join(" · ");
    return `  ${r.id} ${r.titulo} está com a ${com}\n  ${quem}\n  Libera quando o MR da ${com} for mesclado`;
  }).join("\n\n");
}

/** Põe o `em_alteracao` dos oficiais em dia com quem está com cada um. → os caminhos que mudaram. Com várias equipes, só mexe
 *  na marca dos itens da equipe do `item` (um id dela): o backlog das outras, visto desta branch base, pode estar velho. */
export function acertarMarcas(raiz, item = null) {
  if (!fs.existsSync(path.join(raiz, OFICIAL))) return [];
  const t = tudo(raiz), tr = trava(raiz, t), out = [], minha = item && equipesDe(raiz).length > 1 ? partesDoId(item)?.sigla?.toLowerCase() ?? null : null;
  const daMinha = (id) => !minha || id.toLowerCase().startsWith(`${minha}-`);
  for (const r of t.oficiais) { const com = [...(minha ? (semAspas(r.fm.em_alteracao) ?? "").split(" ").filter((id) => id && !daMinha(id)) : []), ...tr.de(r).filter(daMinha)].join(" ") || null; if (com !== (semAspas(r.fm.em_alteracao) ?? null)) { gravar(raiz, r.caminho, montar({ ...r.fm, em_alteracao: com }, r.corpo)); out.push(r.caminho); } }
  return out;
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
/** Todos os requisitos, uma vez cada: o oficial vale primeiro, depois a cópia do que ainda não está nele e o que está no
 *  ELM. O código de todos os lugares se soma. */
function umaVez(raiz) {
  const t = tudo(raiz), todos = [...t.oficiais, ...t.copias, ...noElm(raiz)], vistos = new Map();
  for (const r of todos) { const k = r.id.toLowerCase(), ja = vistos.get(k); if (!ja) vistos.set(k, { ...r, codigo: [...r.codigo] }); else ja.codigo = [...new Set([...ja.codigo, ...r.codigo])]; }
  const tr = trava(raiz, t);
  return [...vistos.values()].map((r) => ({ ...r, com: tr.de(r) }));
}

/** `requisitos de src/emprestimo/Validador.java`: os requisitos que aquele código cumpre. */
function deCodigo(raiz, arquivos) {
  if (!arquivos.length) throw new Error("diga os arquivos ou pastas: sabia requisitos de src/emprestimo/Validador.java");
  const todos = umaVez(raiz), alvos = arquivos.map((a) => doProjeto(raiz, a));
  const linhas = todos.map((r) => ({ id: r.id, titulo: r.titulo, onde: r.onde, itens: r.com, caminho: r.caminho, arquivos: r.codigo.filter((c) => alvos.some((a) => dentro(c, a))) })).filter((l) => l.arquivos.length);
  const sem = alvos.filter((a) => !linhas.some((l) => l.arquivos.some((c) => dentro(c, a))));
  const texto = [...linhas.flatMap((l) => [`${l.id} ${l.titulo}${l.itens.length ? ` · em desenvolvimento na ${l.itens.join(", ")}` : ""}`, `  ${l.caminho}`, ...l.arquivos.map((a) => `  código: ${a}`)]), ...(sem.length ? [`sem requisito ligado: ${sem.join(", ")}`] : [])];
  return { linhas, sem_requisito: sem, texto: texto.join("\n") };
}

/** `requisitos ligar REG-2101 src/A.java [--tirar src/B.java]`: anota o código que cumpre o requisito, no oficial, nas cópias
 *  e no `codigo.json`. Só o campo `codigo` muda: o texto, a versão e a aprovação ficam como estão. O que só está no ELM
 *  ganha a linha no `codigo.json`. */
function ligar(raiz, [id, ...arquivos], o = {}) {
  const { copias, oficiais } = tudo(raiz), todos = [...copias, ...oficiais, ...noElm(raiz)].filter((r) => oMesmo(r, id ?? "")), sair = lista(o.tirar).map((a) => doProjeto(raiz, a)), novos = arquivos.map((a) => doProjeto(raiz, a)), repos = repositoriosDe(raiz);
  const soLa = !todos.length && temElm(raiz) ? /^([A-Za-z]+)-(\d+)$/.exec(id ?? "") : null, la = soLa && ID_REQ.test(id.toUpperCase()) ? copiaDoElm(raiz).de(soLa[1].toUpperCase(), soLa[2]) : null;
  if (!todos.length && !la && !(soLa && o.titulo)) throw new Error(`${id ?? "?"}: diga um requisito do projeto${soLa ? ", ou o título do que só está no ELM: --titulo \"<título>\"" : ""}`);
  if (!novos.length && !sair.length) throw new Error("diga os arquivos: sabia requisitos ligar REG-2101 src/emprestimo/Validador.java");
  for (const a of novos) if (a.startsWith("..") || a.includes(",")) throw new Error(`${a}: use um caminho de dentro do projeto, sem vírgula`); else if (existe(raiz, repos, a) === false) throw new Error(`${a} não existe`);
  const caminhos = [];
  if (!todos.length) { const rid = id.toUpperCase(); gravarCodigo(raiz, (c) => { c[rid] = { elm: soLa[2], titulo: o.titulo ?? la.titulo, funcionalidade: funcionalidadeValida(o.funcionalidade), versao: null, codigo: novos, alterado_por: [] }; }); return { caminhos: [CODIGO], texto: `${rid}: código ligado; o texto fica no ELM\narquivos do commit: ${CODIGO}` }; }
  for (const r of todos) {
    const codigo = [...new Set([...r.codigo.filter((c) => !sair.includes(c)), ...novos])];
    if (codigo.join() === r.codigo.join()) continue;
    if (r.onde === "elm") gravarCodigo(raiz, (c) => { c[r.id].codigo = codigo; });
    else gravar(raiz, r.caminho, montar({ ...r.fm, codigo: codigo.length ? `[${codigo.join(", ")}]` : null }, r.corpo));
    caminhos.push(r.caminho);
  }
  return { caminhos, texto: caminhos.length ? [`${todos[0].id}: código ligado`, `arquivos do commit: ${caminhos.join(" ")}`].join("\n") : `${todos[0].id}: já estava ligado` };
}

const FORA_DO_CODIGO = /^(\.sabia|\.kiro|\.agents|\.opencode|openspec|docs\/elm)\/|\.md$/i;
const E_TESTE = /(^|\/)(tests?|__tests__|e2e|cypress)\/|[._-](test|spec)s?\.[a-z]+$|(Tests?|IT)\.(java|kt|cs)$/i;
/** `requisitos conferir bib-ft-031`: o que mudou no código do item contra os requisitos ligados e a ficha. Só junta os
 *  fatos: dizer se o comportamento mudou é de quem lê o diff. Nada aqui trava. */
function conferir(raiz, [id], o = {}, { exec }) {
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
  const texto = [...avisos, `${id}: ${codigo.length} arquivo${codigo.length === 1 ? "" : "s"} de código ${codigo.length === 1 ? "mudou" : "mudaram"}${mudou.length > codigo.length ? ` (e ${mudou.length - codigo.length} de teste)` : ""}`,
    ...bloco("FORA da ficha, ligados ao que mudou (leia o texto e diga se o comportamento mudou):", ligados.filter((l) => !l.na_ficha).map((l) => `${linha(l)}\n    ${l.caminho}`)), ...bloco("na ficha:", ligados.filter((l) => l.na_ficha).map(linha)),
    ...bloco("na ficha, sem código ligado entre os que mudaram:", semMudanca.length ? [`  ${semMudanca.join(", ")}`] : []), ...bloco("sem requisito ligado:", soltos.map((f) => `  ${f}`)), ...bloco("vínculo a refazer depois do merge:", religar.map((c) => `  ${c}`))].join("\n");
  return { item: id, mudou, ligados: ligados.map((l) => ({ ...l, arquivos: l.arquivos.map((m) => m.arquivo) })), sem_requisito: soltos, na_ficha_sem_mudanca: semMudanca, religar, avisos, texto };
}

// ---------- os documentos antigos ----------

const NOME_ANTIGO = /^(?:\d+[-_ ]+)?(HF|UC|REG|RN|MSG|EL|RF|RNF|US|HU)(?:[-_ ]?\d+|[-_ ])/i, TITULO_ANTIGO = /^#{1,2}\s+(?:(HF|UC|REG|RN|MSG|RF|RNF|US|HU)[-_ ]?\d+|(hist[óo]rias? de usu[áa]rio|casos? de uso|regras? de neg[óo]cio|requisitos? (?:n[ãa]o[- ])?funciona(?:l|is))\b)/im;
const SIGLA_DE = { RN: "REG", US: "HF", HU: "HF" };
const pelaFrase = (f) => (/hist/i.test(f) ? "HF" : /caso/i.test(f) ? "UC" : /regra/i.test(f) ? "REG" : /n[ãa]o/i.test(f) ? "RNF" : "RF");
/** Os documentos de `docs/` que parecem requisito: o oficial fica no planejamento. É
 *  palpite pelo nome e pelo título: quem diz o que cada um é, é a pessoa. → [{ caminho, tipo }] */
function foraDoPadrao(raiz) {
  const out = [], bundle = pastaDoBundle(raiz), { adr } = cfgDe(raiz), fora = [bundle, typeof adr === "string" ? barra(path.normalize(adr)).replace(/\/$/, "") : null];
  const anda = (rel, nivel) => {
    for (const e of (() => { try { return fs.readdirSync(path.join(raiz, rel), { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : x.name > y.name ? 1 : 0)); } catch { return []; } })()) {
      const f = `${rel}/${e.name}`; if (e.name.startsWith(".") || fora.includes(f) || e.name === "node_modules") continue;
      if (e.isDirectory()) { if (nivel < 6) anda(f, nivel + 1); continue; }
      if (!e.name.endsWith(".md") || /^(readme|index|log)\.md$/i.test(e.name)) continue;
      const t = (() => { try { return lerTexto(path.join(raiz, f)); } catch { return ""; } })(), { fm } = partes(t);
      const n = e.name.match(NOME_ANTIGO)?.[1]?.toUpperCase(), h = t.slice(0, 2000).match(TITULO_ANTIGO), peloTipo = Object.entries(TIPOS_REQ).find(([, v]) => igual(v, semAspas(fm.type) ?? ""))?.[0];
      const achado = peloTipo ?? n ?? h?.[1]?.toUpperCase() ?? (h?.[2] ? pelaFrase(h[2]) : null);
      if (achado) out.push({ caminho: f, tipo: SIGLA_DE[achado] ?? achado });
    }
  };
  anda("docs", 0); return out;
}

// ---------- a comparação com o ELM ----------
// Três textos: o oficial, o do ELM e o último que era igual nos dois. Do último igual o arquivo guarda a marca
// (`elm.hash`) e a data que o ELM dava (`elm.visto_em`). O lado do ELM se compara pela data, e não pelo texto: o DOORS
// devolve o mesmo conteúdo com outra forma, e a comparação do texto diria que tudo mudou. A cópia baixada basta: não fala com o ELM.

const minuto = (t) => { const s = String(t ?? "").trim(), d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : `${s}Z`); return Number.isNaN(d.getTime()) ? null : Math.floor(d.getTime() / 60000); };
const cfgDe = (raiz) => { try { return JSON.parse(lerTexto(path.join(raiz, AGENTES_JSON))); } catch { return {}; } };
/** A pasta local dos requisitos do ELM: a que a equipe escolheu na configuração (`elm.bundle`, a do `rm.download` da PA). */
const pastaDoBundle = (raiz) => { const b = elmDe(cfgDe(raiz))?.bundle; return b ? barra(path.normalize(b)).replace(/\/$/, "") : null; };
const temElm = (raiz) => Boolean(elmDe(cfgDe(raiz))?.requisitos);
/** A pasta local, se há uma: → { dias, de(sigla, numero) }. */
function copiaDoElm(raiz, hoje = null) {
  const porNumero = new Map(), pasta = pastaDoBundle(raiz); let baixada = null, nomes = [];
  if (pasta) try { nomes = fs.readdirSync(path.join(raiz, pasta), { recursive: true }).map((f) => barra(String(f))); } catch { /* ainda não baixada */ }
  for (const f of nomes) { const n = path.basename(f).match(/^(\d+)(?:-[^/]*)?\.md$/)?.[1]; if (n) porNumero.set(n, [...(porNumero.get(n) ?? []), `${pasta}/${f}`]); }
  try { baixada = lerTexto(path.join(raiz, pasta ?? "", "sync.md")).match(/\bat:\s*["']?(\d{4}-\d{2}-\d{2})/)?.[1] ?? null; } catch { /* sem data */ }
  return { dias: baixada && hoje ? Math.max(0, diasEntre(baixada, hoje)) : null,
    de(sigla, numero) {
      const fs_ = porNumero.get(String(numero)) ?? [], f = fs_.find((x) => path.basename(x).toUpperCase().startsWith(`${numero}-${sigla}-`)) ?? fs_[0]; if (!f) return null;
      const t = lerTexto(path.join(raiz, f)), { fm, corpo } = partes(t);
      return { titulo: semAspas(fm.title), tipo: semAspas(fm.type), corpo, caminho: f, modificado: t.match(/last_modified:\s*["']?([^\s"',}]+)/)?.[1] ?? null };
    } };
}
/** O texto do ELM no jeito daqui: o link `[2101 Validar](…)` vira o id do requisito. */
function doElm(corpo, todos) {
  return `${limpo(String(corpo).replace(new RegExp(`\\[(?:(?:${SIGLAS})-)?(\\d+) ([^\\]]*)\\]\\([^)]*\\)`, "g"), (_, n, t) => todos.find((x) => String(x.numero) === n)?.id ?? `${n} ${t}`))}\n`;
}
/** igual · falta-subir (não está lá) · projeto (mais novo aqui) · elm (mais novo lá) · dois (mudou nos dois lados). */
function comparar(r, d, todos) {
  if (!r.numero) return "falta-subir";
  if (!d) return r.igualAoElm ? "igual" : "projeto";
  const la = marca(d.titulo, doElm(d.corpo, todos)); if (la === r.marca) return "igual";
  const visto = minuto(r.elm.visto_em), agora = minuto(d.modificado), elm = visto != null && agora != null ? agora > visto : la !== r.elm.hash, projeto = !r.igualAoElm;
  return projeto && elm ? "dois" : projeto ? "projeto" : elm ? "elm" : "igual";
}
const CONTRA_O_ELM = { igual: "igual ao ELM", "falta-subir": "falta subir ao ELM", projeto: "mais novo no projeto, falta subir ao ELM", elm: "mais novo no ELM", dois: "mudou nos dois lados" };
const deTodos = (t, raiz) => [...t.oficiais, ...t.copias, ...noElm(raiz)];
/** Todos os requisitos do projeto (o oficial, as cópias e o ELM): a numeração da montagem conta com eles. */
export const todosOsRequisitos = (raiz) => deTodos(tudo(raiz), raiz);
const oficialDe = (raiz, id) => { const t = tudo(raiz), r = t.oficiais.find((x) => oMesmo(x, id ?? "")); if (!r) throw new Error(`${id ?? "?"} não está em ${OFICIAL}/`); return { r, t, todos: deTodos(t, raiz) }; };
/** O texto do ELM: o lido agora (`--arquivo`, com a data em `--visto`) ou o da cópia baixada. */
function textoDoElm(raiz, r, o) {
  if (o.arquivo) { const { fm, corpo } = partes(lerTexto(path.resolve(raiz, o.arquivo))); return { titulo: o.titulo ?? semAspas(fm.title) ?? semAspas(fm.titulo) ?? r.titulo, corpo, modificado: o.visto ?? semAspas(fm.modificado) }; }
  const d = r.numero ? copiaDoElm(raiz).de(r.sigla, r.numero) : null; if (!d) throw new Error(`${r.id} não está na cópia do ELM: baixe (sa-elm.baixar) ou passe --arquivo <texto.md> --visto <modificado_em>`);
  return { ...d, modificado: o.visto ?? d.modificado };
}

/** `requisitos diferenca REG-2101`: o que mudou aqui e o que mudou no ELM desde a última vez que eram iguais. */
function diferenca(raiz, [id], o = {}, { exec }) {
  const { r, todos } = oficialDe(raiz, id), d = textoDoElm(raiz, r, o), git = (...a) => { const x = exec("git", ["-C", raiz, "-c", "core.quotePath=false", ...a]); return [0, 1].includes(x?.status) ? String(x.stdout ?? "") : ""; };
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

/** `requisitos trazer REG-2101`: o texto do ELM passa a ser o oficial. Com `--juntado <texto.md>`, o que a pessoa
 *  escolheu dos dois lados: fica mais novo aqui, para subir. Quem diz o sim é o especificador ou o produto. */
function trazer(raiz, [id], o = {}, { hoje }) {
  const { r, t, todos } = oficialDe(raiz, id), usuario = quemAprova(raiz, o), com = trava(raiz, t).de(r);
  const d = textoDoElm(raiz, r, o), la = doElm(d.corpo, todos), junto = o.juntado ? partes(lerTexto(path.resolve(raiz, o.juntado))) : null, titulo = junto ? semAspas(junto.fm.title) ?? d.titulo : d.titulo, corpo = junto ? `${limpo(junto.corpo)}\n` : la;
  if (!limpo(corpo)) throw new Error(`${r.id}: o texto veio vazio`);
  const nova = marca(titulo, corpo), versao = nova === r.marca ? r.versao : proxima(r.versao, o), visto = d.modificado ?? r.elm.visto_em;
  gravar(raiz, r.caminho, montar({ ...r.fm, title: yaml(titulo), funcionalidade: r.funcionalidade, versao, status: "stable", verified: `{by: ${usuario.usuario}, at: ${hoje}, hash: ${nova}}`, elm: `{id: ${r.numero}${visto ? `, visto_em: ${visto}` : ""}, hash: ${marca(d.titulo, la)}}` }, corpo));
  const sai = !junto && r.situacao === "implementado" && !com.length ? sairDoProjeto(raiz, r.id) : null;
  return { caminhos: sai ?? [r.caminho], texto: [`${r.id}: ${junto ? "o texto juntado" : "o texto do ELM"} vale agora, versão ${versao}${junto ? "; falta subir ao ELM" : sai ? "; igual ao ELM, saiu do projeto" : ""}`, ...(com.length ? [`! a ${com.join(", ")} está com ele: leve a mudança à cópia dela`] : []), `arquivos do commit: ${(sai ?? [r.caminho]).join(" ")}`].join("\n") };
}

// ---------- a situação ----------

/** As fatias em aberto sem nenhum requisito ligado. A ficha já aprovada sem Artefatos afetados respondeu: não toca nenhum. */
function fatiasSemRequisito(raiz, itens, { copias, oficiais }) {
  return [...itens.values()].filter((l) => l.tipo === "fatia" && !CONCLUIDO.has(l.status) && !CANCELADO.has(l.status)).filter((l) => {
    const doc = fichaDe(raiz, l.id, [l.plan])?.doc;
    return !doc?.aprovado_por && !requisitosDoItem(raiz, l.id, { afetados: artefatosAfetados(doc), todos: { copias, oficiais } }).length;
  }).map((l) => ({ id: l.id, titulo: l["título"] ?? null, status: l.status }));
}

/** Onde cada requisito está e o que falta. A situação de cada um:
 *  em-desenvolvimento (com uma fatia) · aprovado (falta implementar) · em-analise (falta aprovar) · implementado ·
 *  no-elm (subiu e saiu do projeto; só aparece quando perguntam por ele). */
export function situacao(raiz, { alvo = null, hoje = null } = {}) {
  const t = tudo(raiz), itens = itensDoBacklog(raiz), tr = trava(raiz, { ...t, itens }), comElm = temElm(raiz), repos = repositoriosDe(raiz), copia = comElm ? copiaDoElm(raiz, hoje) : null, fora = noElm(raiz), todos = [...t.oficiais, ...t.copias, ...fora];
  const linha = (lista_) => {
    // o oficial manda; a cópia só aparece como a linha quando o requisito ainda não está nele
    const of = lista_.find((r) => r.onde === "oficial"), cs = lista_.filter((r) => ["epico", "fatia"].includes(r.onde)), r = of ?? cs[0] ?? lista_[0], com = tr.de(r), avisos = [];
    const minha = cs.find((c) => com.some((x) => mesmoId(x, c.item))), rascunho = cs.find((c) => !c.aprovado);
    const estado = com.length ? "em-desenvolvimento" : of?.situacao === "aprovado" ? "aprovado" : r.onde === "elm" ? "no-elm" : rascunho || of?.situacao === "em-analise" ? "em-analise" : of ? "implementado" : "aprovado";
    // a cópia de quem está com ele ou, com o oficial já aprovado e ninguém em desenvolvimento, a de quem o está editando
    const porAprovar = (minha ? [minha] : of ? cs : []).filter((c) => !c.aprovado);
    for (const c of porAprovar) avisos.push(`o texto da ${c.item} ${c.mudouDepois ? "mudou depois de aprovado" : "falta aprovar"}`);
    if (!porAprovar.length && r.mudouDepois) avisos.push("o texto mudou depois de aprovado");
    if (!r.temCabecalho && r.onde !== "elm") avisos.push("sem os dados no começo do arquivo");
    const pronta = cs.find((c) => c.onde === "fatia" && CONCLUIDO.has(itens.get(c.item)?.status));
    if (pronta) avisos.push(`a ${pronta.item} terminou: falta levar ao oficial (sabia requisitos levar ${pronta.item})`);
    const codigo = [...new Set(lista_.flatMap((x) => x.codigo))], sumiu = codigo.filter((c) => existe(raiz, repos, c) === false);
    if (sumiu.length) avisos.push(`o código ligado não existe mais: ${sumiu.join(", ")} (sabia requisitos ligar ${r.id} <novo> --tirar <antigo>)`);
    const contra = comElm && of && estado === "implementado" ? comparar(of, of.numero ? copia.de(of.sigla, of.numero) : null, todos) : null;
    return { id: r.id, titulo: r.titulo, funcionalidade: r.funcionalidade, onde: r.onde, caminho: r.caminho, copias: cs.filter((c) => c !== r).map((c) => ({ item: c.item, caminho: c.caminho })), versao: r.versao, estado, aprovado: r.aprovado ?? null, com, em: estado === "em-analise" ? rascunho?.item ?? null : null, espera: com.length ? tr.espera(r) : [], historico: r.historico,
      contra_o_elm: contra, falta_subir: Boolean(contra && contra !== "igual" && contra !== "elm"), numero: r.numero, codigo, sem_codigo: estado === "implementado" && !codigo.length && !SEM_CODIGO.includes(r.sigla), avisos };
  };
  const grupos = new Map();
  for (const r of [...t.oficiais, ...t.copias, ...fora]) { const k = r.id.toLowerCase(); grupos.set(k, [...(grupos.get(k) ?? []), r]); }
  const linhas = [...grupos.values()].map(linha), geral = { com_elm: comElm, copia_do_elm_dias: copia?.dias ?? null }, noProjeto = linhas.filter((l) => l.estado !== "no-elm");
  if (!alvo) return { ...geral, linhas: noProjeto, no_elm: linhas.length - noProjeto.length, fatias_sem: fatiasSemRequisito(raiz, itens, t), fora_do_padrao: foraDoPadrao(raiz) };
  if (ehItem(alvo)) return { ...geral, item: alvo, linhas: requisitosDoItem(raiz, alvo, { todos: t }).map(({ id, acao, req }) => { const l = req && linhas.find((x) => mesmoId(x.id, req.id)); return l ? { ...l, acao, versao: req.versao ?? l.versao, caminho: req.caminho, copias: (l.copias ?? []).filter((c) => c.caminho !== req.caminho) } : req ? { ...linha([req]), acao } : { id, acao, estado: "sem-arquivo", com: [], historico: [], avisos: [] }; }) };
  if (ID_REQ.test(alvo)) return { ...geral, linhas: linhas.filter((l) => igual(l.id, alvo) || (l.numero && igual(`${l.id.split("-")[0]}-${l.numero}`, alvo))) };
  return { ...geral, linhas: linhas.filter((l) => igual(l.funcionalidade ?? "", alvo)) };
}

const NO_TEXTO = { "em-analise": "falta aprovar", aprovado: "aprovado, falta implementar", implementado: "implementado", "no-elm": "no ELM", "sem-arquivo": "sem arquivo no projeto" };
export function estadoEmTexto(l) {
  if (l.estado === "em-desenvolvimento") return `em desenvolvimento na ${l.com.join(", ")}`;
  return NO_TEXTO[l.estado] + (l.em ? ` (${l.em})` : "") + (l.falta_subir ? ", falta subir ao ELM" : "");
}
function textoDaSituacao(s, { alvo = null, caminhos = Boolean(alvo) } = {}) {
  const fora = s.fora_do_padrao ?? [], pastas = [...new Set(fora.map((f) => path.posix.dirname(f.caminho)))];
  const fim = [s.no_elm ? `${s.no_elm} no ELM, fora do projeto` : null, s.fatias_sem?.length ? `fatias sem requisito: ${s.fatias_sem.map((f) => f.id).join(", ")}` : null,
    fora.length ? `fora do padrão: ${fora.length} documento${fora.length === 1 ? " parece requisito" : "s parecem requisitos"}, em ${pastas.slice(0, 3).join(", ")}${pastas.length > 3 ? ` e mais ${pastas.length - 3} pastas` : ""} (sabia requisitos antigos)` : null].filter(Boolean);
  if (!s.linhas.length) return [alvo ? `nenhum requisito para ${alvo}` : "nenhum requisito no projeto", ...fim].join("\n");
  const tab = s.linhas.map((l) => [`${l.id} ${l.titulo ?? ""}`.trim(), l.versao ?? "—", [l.acao, estadoEmTexto(l), l.sem_codigo && "sem código ligado", l.contra_o_elm === "elm" || l.contra_o_elm === "dois" ? CONTRA_O_ELM[l.contra_o_elm] : null].filter(Boolean).join(" · ")]);
  const larg = [0, 1].map((i) => Math.max(...tab.map((l) => l[i].length), ["Requisito", "Versão"][i].length));
  const out = [`Situação dos requisitos${alvo ? ` · ${alvo}` : ""}${s.copia_do_elm_dias != null ? `   (pasta local do ELM de ${s.copia_do_elm_dias === 0 ? "hoje" : s.copia_do_elm_dias === 1 ? "ontem" : `${s.copia_do_elm_dias} dias atrás`})` : ""}`, "", `${"Requisito".padEnd(larg[0])}  ${"Versão".padEnd(larg[1])}  Situação`];
  s.linhas.forEach((l, i) => {
    out.push(`${tab[i][0].padEnd(larg[0])}  ${tab[i][1].padEnd(larg[1])}  ${tab[i][2]}`);
    if (caminhos && l.caminho) out.push(`  ${l.caminho}`, ...(l.copias ?? []).filter((c) => c.caminho !== l.caminho).map((c) => `  ${c.caminho}`));
    if (caminhos && l.historico.length) out.push(`  alterado por: ${l.historico.map((h) => `${h.item}${h.em ? ` ${diaMes(h.em)}` : ""}`).join(" → ")}`);
    for (const e of l.espera ?? []) out.push(`  ${e} espera para começar`);
    for (const a of l.avisos) out.push(`  ! ${a}`);
  });
  if (fim.length) out.push("", ...fim);
  return out.join("\n");
}

// ---------- o que grava (sem commit: o commit é do fluxo, pelo `sabia gravar`) ----------

const lerCru = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };

// o que a ação em curso já alterou: arquivo → o texto de antes, nulo no que ela criou
let alterados = null;
const anotar = (f) => { const antes = lerCru(f); if (alterados && !alterados.has(f)) alterados.set(f, antes); return antes; };

/** Roda `fazer` por inteiro ou de modo nenhum: se ela falha no meio, os arquivos já alterados voltam ao que eram. */
function tudoOuNada(fazer) {
  alterados = new Map();
  try { return fazer(); } catch (e) {
    for (const [f, antes] of alterados) {
      if (antes === null) { if (fs.existsSync(f)) fs.rmSync(f); }
      else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, antes); }
    }
    throw e;
  } finally { alterados = null; }
}

function gravar(raiz, rel, texto) {
  const f = path.join(raiz, rel), antes = anotar(f);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, comFimDeLinha(texto, antes));
}
/** Apaga o arquivo e as pastas que ficaram vazias, sem passar do planejamento. */
function apagar(raiz, rel) {
  anotar(path.join(raiz, rel));
  fs.rmSync(path.join(raiz, rel), { force: true });
  for (let d = path.posix.dirname(rel); d.startsWith(`${PLANEJAMENTO}/`) && !/\/(fatias|epicos)$/.test(d); d = path.posix.dirname(d)) { try { fs.rmdirSync(path.join(raiz, d)); } catch { break; } }
}
function gravarCodigo(raiz, muda) {
  const c = lerCodigo(raiz); muda(c);
  gravar(raiz, CODIGO, `${JSON.stringify(Object.fromEntries(Object.entries(c).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
}
const planDoItem = (raiz, o) => equipeDoCli(raiz, { equipe: o.equipe, id: o.item })?.planejamento ?? planos(raiz)[0];
const funcionalidadeValida = (f) => { if (!f) return null; if (f === "_comum") return f; const s = slugDe(f); if (!s) throw new Error(`--funcionalidade "${f}": use um nome curto, como emprestimo`); return s; };
const itemValido = (i) => { if (i && !ehItem(i)) throw new Error(`--item "${i}": use o id do item, como bib-ft-031`); return i ? i.toLowerCase() : null; };
function quemAprova(raiz, o) {
  const { usuario, motivo } = identidade(raiz, o.equipe);
  if (!usuario?.especificador && !usuario?.produto) throw new Error(`requisito é aprovado por quem tem especificador ou produto${motivo ? ` (${motivo})` : ""}`);
  return usuario;
}
const proxima = (versao, o) => { const [a, b] = String(versao ?? "1.0").split(".").map((x) => Number(x) || 0); return o.soTexto ? `${a}.${b + 1}` : `${a + 1}.0`; };
const doCommit = (cs) => `arquivos do commit: ${[...new Set(cs)].join(" ")}`;

/** A pasta dos requisitos do item: a do épico, junto do pitch e do PRD, ou a da fatia. */
function pastaDoItem(raiz, item, o = {}) {
  const plan = planDoItem(raiz, { ...o, item }), sub = ehEpico(item) ? "epicos" : "fatias", d = listar(path.join(raiz, plan, sub)).find((x) => pastaDoId(x, item));
  if (!d) throw new Error(`${item} ainda não tem pasta em ${plan}/${sub}/: ela nasce no cadastro${ehEpico(item) ? ", e a do épico antigo, ao moldar" : ""}`);
  return `${plan}/${sub}/${d}/requisitos`;
}

/** O próximo id da sigla na funcionalidade (`REG-emprestimo-03`), contando o oficial e as cópias: o do `novo` e o da montagem. */
export function proximoId(raiz, sigla, func, todos = deTodos(tudo(raiz), raiz)) {
  const meio = func.replace(/^_/, ""), re = new RegExp(`^${sigla}-${meio}-(\\d+)$`);
  return `${sigla}-${meio}-${String(Math.max(0, ...todos.map((r) => Number(r.id.match(re)?.[1] ?? 0))) + 1).padStart(2, "0")}`;
}

const fontesEmYaml = (fontes) => (fontes.length ? `[${fontes.map((f) => `{id: ${yaml(f)}}`).join(", ")}]` : null);

/** Na montagem da migração, o requisito no oficial, como o `novo` sem `--item` o grava, com a situação e a aprovação da lista.
 *  → [caminho, texto] */
export function arquivoNoOficial({ id, tipo, titulo, funcionalidade, corpo, sources, situacao, status, verified }) {
  return [`${OFICIAL}/${funcionalidade}/${id}-${slugDe(titulo)}.md`, montar({ type: TIPOS_REQ[tipo], title: yaml(titulo), funcionalidade, versao: "1.0", situacao, status,
    verified: verified && `{by: ${verified.by}, at: ${verified.at}, hash: ${verified.hash}}`, sources: fontesEmYaml(sources) }, `\n${corpo}`)];
}

/** `requisitos novo REG "Validar empréstimo" --funcionalidade emprestimo --item bib-ft-031`: reserva o id e cria o arquivo
 *  na pasta do item. Sem `--item`, direto no oficial, a aprovar: o que veio pronto num documento ou documenta o sistema. */
function novo(raiz, [tipo, titulo], o = {}) {
  const sigla = String(tipo ?? "").toUpperCase(), func = funcionalidadeValida(o.funcionalidade), item = itemValido(o.item);
  if (!TIPOS_REQ[sigla]) throw new Error(`diga o tipo: ${Object.keys(TIPOS_REQ).join(", ")}`);
  if (!titulo) throw new Error('diga o título: sabia requisitos novo REG "Validar empréstimo" --funcionalidade emprestimo');
  if (!func) throw new Error("diga a funcionalidade: --funcionalidade <nome> (ou _comum, para o que várias usam)");
  const id = proximoId(raiz, sigla, func);
  const rel = `${item ? pastaDoItem(raiz, item, o) : `${OFICIAL}/${func}`}/${id}-${slugDe(titulo)}.md`, veio = o.arquivo ? doProjeto(raiz, o.arquivo) : null;
  const fontes = [veio, ...[].concat(o.fontes ?? o.fonte ?? []).map((f) => String(f).trim())].filter(Boolean);
  gravar(raiz, rel, montar({ type: TIPOS_REQ[sigla], title: yaml(titulo), funcionalidade: func, versao: "1.0", situacao: item ? null : "em-analise", status: "draft", sources: fontesEmYaml(fontes) }, veio ? partes(lerTexto(path.resolve(raiz, o.arquivo))).corpo.replace(/^\s*#\s[^\n]*\n/, "") : "\n"));
  return { id, caminho: rel, texto: `${id}\n${rel}` };
}

const daCopia = (r, extra) => ({ ...r.fm, title: yaml(r.titulo), funcionalidade: r.funcionalidade, versao: r.versao ?? "1.0", situacao: null, em_alteracao: null, epico: null, base: `{hash: ${r.marca}, versao: ${r.versao ?? "1.0"}}`, ...extra });
const recusa = (item, presos, x, verbo = "ainda não pode começar") => new Error(`✗ A ${item} ${verbo}\n\n${textoDaTrava(presos, x)}`);
const TRAVADA = "não pode mudar este requisito agora";

/** `requisitos abrir REG-2101 --item bib-ft-031`: a cópia que o item vai mudar, tirada do oficial; se não está nele, do
 *  texto do ELM (`--arquivo`, com a versão em `--visto`) ou da pasta local. Na fatia em andamento, já reserva. */
function abrir(raiz, [id], o = {}, { hoje } = {}) {
  if (!ID_REQ.test(id ?? "")) throw new Error("diga o requisito: sabia requisitos abrir REG-2101 --item <id do item>");
  const item = itemValido(o.item); if (!item) throw new Error("diga o item que muda o requisito: --item bib-ft-031");
  const t = tudo(raiz), itens = itensDoBacklog(raiz), x = { ...t, itens }, tr = trava(raiz, x), ativo = Boolean(itens.get(item)?.ativo), ja = t.copias.find((r) => mesmoId(r.item, item) && oMesmo(r, id));
  if (ja) return { id: ja.id, caminho: ja.caminho, caminhos: [], texto: `${ja.id} já está na ${item}\n${ja.caminho}` };
  const d = t.oficiais.find((r) => oMesmo(r, id)), c = noElm(raiz).find((r) => oMesmo(r, id)), outros = tr.de(d ?? c ?? { id, sigla: id.split("-")[0].toUpperCase(), numero: id.match(/-(\d+)$/)?.[1] }).filter((i) => !mesmoId(i, item));
  if (ativo && outros.length) throw recusa(item, outros.map((com) => ({ r: d ?? c ?? { id, titulo: "" }, com })), x, TRAVADA);
  const pasta = pastaDoItem(raiz, item, o), desde = ativo ? hoje : null, aviso = outros.length ? [`! está com a ${outros.join(", ")}: ${ehEpico(item) ? "este vai ao oficial depois do MR dela" : `a ${item} só começa depois do MR dela`}`] : [];
  const fim = (r, rel, de) => { const cs = [rel, ...acertarMarcas(raiz, item)]; return { id: r, caminho: rel, caminhos: cs, texto: [`${r}: cópia ${de}`, rel, ...aviso].join("\n") }; };
  if (d && !o.arquivo) { const rel = `${pasta}/${path.basename(d.caminho)}`; gravar(raiz, rel, montar(daCopia(d, { desde }), d.corpo)); return fim(d.id, rel, `de ${d.caminho}`); }
  const sigla = id.split("-")[0].toUpperCase(), numero = d?.numero ?? c?.numero ?? id.match(/^[A-Za-z]+-(\d+)$/)?.[1] ?? null, b = numero && !o.arquivo ? copiaDoElm(raiz).de(sigla, numero) : null, texto = o.arquivo ? partes(lerTexto(path.resolve(raiz, o.arquivo))) : null;
  if (!texto && !b) throw new Error(`${id} não está em ${OFICIAL}/${temElm(raiz) ? " nem na pasta local do ELM: baixe o texto (sa-elm.baixar) e passe --arquivo <texto.md> --visto <modificado_em>" : ""}, ou crie com sabia requisitos novo`);
  const func = funcionalidadeValida(o.funcionalidade) ?? d?.funcionalidade ?? c?.funcionalidade;
  if (!func) throw new Error(`${id} vem do ELM pela primeira vez: diga --funcionalidade <nome> (ou _comum)`);
  const titulo = o.titulo ?? semAspas(texto?.fm.title) ?? b?.titulo ?? d?.titulo ?? c?.titulo; if (!titulo) throw new Error("diga o título do ELM: --titulo \"<título>\"");
  const real = d?.id ?? c?.id ?? `${sigla}-${numero}`, corpo = doElm(texto?.corpo ?? b.corpo, deTodos(t, raiz)), visto = o.visto ?? (texto ? null : b.modificado), m = marca(titulo, corpo), versao = d?.versao ?? c?.versao ?? "1.0", rel = `${pasta}/${real}-${slugDe(titulo)}.md`, codigo = d?.codigo ?? c?.codigo ?? [];
  gravar(raiz, rel, montar({ type: b?.tipo ?? TIPOS_REQ[sigla], title: yaml(titulo), funcionalidade: func, versao, status: "stable", elm: `{id: ${numero}${visto ? `, visto_em: ${visto}` : ""}, hash: ${m}}`, base: `{hash: ${d?.marca ?? m}, versao: ${versao}}`, desde, codigo: codigo.length ? `[${codigo.join(", ")}]` : null, alterado_por: historicoEmTexto(d?.historico ?? c?.historico ?? []), sources: d?.fm.sources ?? `[{id: ${real}}]` }, corpo));
  return fim(real, rel, texto ? "do texto do ELM" : `de ${b.caminho} (confira no ELM se o texto ainda é esse)`);
}

/** `requisitos reservar bib-ft-031`: a fatia vai começar. Requisito com outra fatia: não começa, e nada é gravado. Livre:
 *  a cópia dos que a ficha inclui, altera ou exclui vai para a pasta dela, e o oficial diz com quem está. */
function reservar(raiz, [id], o = {}, { hoje }) {
  const item = itemValido(id); if (!item || ehEpico(item)) throw new Error("diga a fatia que vai começar: sabia requisitos reservar bib-ft-031");
  const t = tudo(raiz), itens = itensDoBacklog(raiz), x = { ...t, itens }, tr = trava(raiz, x), meus = requisitosDoItem(raiz, item, { todos: t }).filter((m) => (m.acao ? TOCAM.includes(m.acao) : m.req.onde === "fatia"));
  const presos = meus.flatMap(({ id: rid, req }) => { const r = req ?? { id: rid, sigla: rid.split("-")[0], numero: null, titulo: "" }; return tr.de(r).filter((i) => !mesmoId(i, item)).map((com) => ({ r, com })); });
  if (presos.length) throw recusa(item, presos, x);
  const caminhos = [], linhas = [];
  for (const { id: rid, acao, req: r } of meus) {
    const d = t.oficiais.find((y) => oMesmo(y, rid));
    if (r?.onde === "fatia") {
      if (d && r.base && d.marca !== r.base.hash && d.marca !== r.marca) linhas.push(`! ${r.id}: o oficial mudou depois desta cópia; junte os dois e aprove com --mesclado\n  ${r.caminho}\n  ${d.caminho}`);
      if (!r.desde) { gravar(raiz, r.caminho, montar({ ...r.fm, desde: hoje }, r.corpo)); caminhos.push(r.caminho); }
      linhas.push(`${r.id} ${r.titulo}: na pasta da fatia`);
    } else if (r?.onde === "oficial") {
      if (acao !== "exclui") { const rel = `${pastaDoItem(raiz, item, o)}/${path.basename(r.caminho)}`; gravar(raiz, rel, montar(daCopia(r, { desde: hoje }), r.corpo)); caminhos.push(rel); }
      linhas.push(`${r.id} ${r.titulo}: ${acao === "exclui" ? "sai do oficial com o MR" : "copiado do oficial"}`);
    } else if (!r || r.onde === "elm") linhas.push(`! ${rid}: sem arquivo no projeto; ${temElm(raiz) ? "traga do ELM (sa-elm.baixar e sabia requisitos abrir)" : `crie com sabia requisitos novo --item ${item}`}`);
  }
  // a linha do backlog muda no mesmo commit: aqui a marca já sai com a fatia que vai começar
  for (const { req: r, acao } of meus) { const d = r && t.oficiais.find((y) => mesmoId(y.id, r.id)); if (d && (acao || r.onde === "fatia") && semAspas(d.fm.em_alteracao) !== item) { gravar(raiz, d.caminho, montar({ ...d.fm, em_alteracao: item }, d.corpo)); caminhos.push(d.caminho); } }
  return { livre: true, caminhos, texto: meus.length ? [`${item} pode começar`, ...linhas.map((l) => `  ${l}`), ...(caminhos.length ? [doCommit(caminhos)] : [])].join("\n") : `${item} pode começar: não muda requisito` };
}

/** `requisitos aprovar REG-2101 …` ou `requisitos aprovar bib-ep-02` (todos os da pasta do item): grava quem aprovou e a
 *  marca do texto. A versão sobe da que a cópia trouxe: 1.0 → 2.0 quando o comportamento muda, 1.0 → 1.1 com `--so-texto`.
 *  Mudou depois, a aprovação deixa de valer sozinha. No oficial, o aprovado falta implementar; com `--implementado`,
 *  documenta o que o sistema já faz. */
function aprovar(raiz, ids, o = {}, { hoje }) {
  if (!ids.length) throw new Error("diga os requisitos ou o item: sabia requisitos aprovar REG-2101 HF-emprestimo-04");
  const usuario = quemAprova(raiz, o), t = tudo(raiz), item = itemValido(o.item), out = [];
  const achados = [...new Set(ids.flatMap((id) => {
    if (ehItem(id)) { const rs = t.copias.filter((r) => mesmoId(r.item, id)); if (!rs.length) throw new Error(`${id} não tem requisito na pasta dele`); return rs; }
    const cs = t.copias.filter((r) => oMesmo(r, id) && (!item || mesmoId(r.item, item)));
    if (cs.length > 1) throw new Error(`${id} está em ${cs.map((r) => r.item).join(" e ")}: diga qual com --item <id>`);
    const of = item ? null : t.oficiais.find((r) => oMesmo(r, id)), r = cs[0] ?? (of && (of.situacao === "em-analise" || !of.aprovado) ? of : null);
    if (!r) throw new Error(`${id}: nada a aprovar${of ? "; o oficial só muda por um item (sabia requisitos abrir)" : ""}`);
    return [r];
  }))];
  for (const r of achados) {
    if (!limpo(r.corpo)) throw new Error(`${r.id} ainda não tem texto: ${r.caminho}`);
    const d = t.oficiais.find((x) => oMesmo(x, r.id)), of = r.onde === "oficial";
    // a cópia reescrita por inteiro perde a linha `base`: sem ela, o levar só acusaria a diferença depois do merge
    const semBase = !of && d && !r.base, base = (o.mesclado || semBase) && d ? { hash: d.marca, versao: d.versao ?? "1.0" } : r.base;
    const versao = of ? r.versao : !base ? "1.0" : base.hash === r.marca ? base.versao : proxima(base.versao, o);
    const verified = `{by: ${usuario.usuario}, at: ${hoje}, hash: ${r.marca}${o.semConferir ? ", doors: nao-conferido" : ""}}`;
    gravar(raiz, r.caminho, montar({ ...r.fm, versao, status: "stable", verified, ...(base ? { base: `{hash: ${base.hash}, versao: ${base.versao}}` } : {}), ...(of && r.situacao === "em-analise" ? { situacao: o.implementado ? "implementado" : "aprovado" } : {}) }, r.corpo));
    out.push(`${r.id}: aprovado por ${usuario.usuario}${versao ? `, versão ${versao}` : ""}${semBase ? ` (a cópia estava sem a base: vale o oficial de hoje, ${d.versao ?? "1.0"})` : ""}\n  ${r.caminho}`);
  }
  return { texto: out.join("\n"), caminhos: achados.map((r) => r.caminho) };
}

const prdAprovado = (raiz, pasta) => { try { return Boolean(lerDoc(path.join(raiz, fichaDaPasta(path.posix.dirname(pasta)))).prd); } catch { return false; } };

/** `requisitos levar bib-ep-02` (com o PRD aprovado: aprovados, falta implementar) ou `requisitos levar bib-ft-031` (com o
 *  MR mesclado: implementados). A cópia passa a ser o oficial e sai da pasta do item; o `exclui` sai do projeto. */
function levar(raiz, [id], o = {}, { hoje }) {
  const item = itemValido(id); if (!item) throw new Error("diga o item: sabia requisitos levar bib-ft-031");
  const epico = ehEpico(item), t = tudo(raiz), itens = itensDoBacklog(raiz), tr = trava(raiz, { ...t, itens }), linha = itens.get(item), foram = [], ficaram = [], tocados = new Set(), padrao = funcionalidadeValida(o.funcionalidade), comElm = temElm(raiz);
  if (epico && !prdAprovado(raiz, pastaDoItem(raiz, item, o))) throw new Error(`o PRD do ${item} ainda não foi aprovado: os requisitos vão ao oficial com ele`);
  if (!epico && !CONCLUIDO.has(linha?.status)) throw new Error(`${item} está ${linha?.status ?? "fora do backlog"}: os requisitos voltam ao oficial com o MR mesclado e o item concluída no backlog`);
  const em = linha?.concluida_em && !semValor(linha.concluida_em) ? linha.concluida_em : hoje, tira = (rel) => { apagar(raiz, rel); tocados.add(rel); };
  const comigo = (h, versao) => (h.some((x) => mesmoId(x.item, item)) ? h : [...h, { item, versao, em }]);
  for (const { acao, req: r } of requisitosDoItem(raiz, item, { todos: t })) {
    if (!r) continue;
    const d = t.oficiais.find((x) => oMesmo(x, r.id));
    if (acao === "exclui") { for (const x of new Set([r, d].filter((y) => y && y.onde !== "elm"))) tira(x.caminho); if (lerCodigo(raiz)[r.id]) { gravarCodigo(raiz, (c) => { delete c[r.id]; }); tocados.add(CODIGO); } foram.push(`${r.id}: excluído${comElm ? "; no ELM, a exclusão é à mão" : ""}`); continue; }
    if (r.onde === "oficial" || r.onde === "elm") {
      // a fatia implementou o texto como está, sem cópia
      if (!epico && acao && r.onde === "oficial" && (r.situacao === "aprovado" || !r.historico.some((h) => mesmoId(h.item, item)))) { gravar(raiz, r.caminho, montar({ ...r.fm, situacao: "implementado", em_alteracao: null, epico: null, alterado_por: historicoEmTexto(comigo(r.historico, r.versao)) }, r.corpo)); tocados.add(r.caminho); foram.push(`${r.id}: ${r.caminho}`); }
      continue;
    }
    if (!r.aprovado) { ficaram.push(`${r.id}: ${r.mudouDepois ? "mudou depois de aprovado" : "sem aprovação"}; aprove e rode de novo`); continue; }
    const com = epico ? tr.de(r) : []; if (com.length) { ficaram.push(`${r.id}: está com a ${com.join(", ")}; vai ao oficial depois do MR dela`); continue; }
    if (d && d.marca !== r.base?.hash && d.marca !== r.marca) { ficaram.push(`${r.id}: o oficial mudou depois da cópia; junte os dois, aprove com --mesclado e rode de novo`); continue; }
    const func = r.funcionalidade ?? d?.funcionalidade ?? padrao; if (!func) { ficaram.push(`${r.id}: sem a funcionalidade; rode com --funcionalidade <nome>`); continue; }
    const { base, desde, ...fm } = r.fm, rel = `${OFICIAL}/${func}/${r.id}-${r.slug}.md`;
    fm.versao = r.versao ?? "1.0";
    const codigo = [...new Set([...r.codigo, ...(d?.codigo ?? [])])], antes = d?.historico.length ? d.historico : r.historico;
    gravar(raiz, rel, montar({ ...fm, title: yaml(r.titulo), funcionalidade: func, situacao: epico ? "aprovado" : "implementado", em_alteracao: null, epico: epico ? item : null, codigo: codigo.length ? `[${codigo.join(", ")}]` : null, alterado_por: historicoEmTexto(epico ? antes : comigo(antes, fm.versao)) }, r.corpo)); tocados.add(rel);
    if (d && d.caminho !== rel) tira(d.caminho);
    tira(r.caminho);
    foram.push(`${r.id}: ${rel}`);
  }
  // o épico aprovado que esperava esta fatia
  const espera = epico ? [] : [...new Set(t.copias.filter((c) => c.onde === "epico" && c.aprovado && prdAprovado(raiz, path.posix.dirname(c.caminho)) && foram.some((f) => f.startsWith(`${c.id}:`))).map((c) => c.item))];
  const seguiram = espera.map((e) => { const r = levar(raiz, [e], {}, { hoje }); r.caminhos.forEach((c) => tocados.add(c)); return `do ${e}, que esperava:\n${[...r.foram, ...r.ficaram.map((x) => `! ${x}`)].map((x) => `  ${x}`).join("\n")}`; });
  for (const c of acertarMarcas(raiz, id)) tocados.add(c);
  const texto = [...(foram.length ? [`foram ao oficial${epico ? ", aprovados, falta implementar" : ", implementados"}:`, ...foram.map((x) => `  ${x}`)] : []), ...(ficaram.length ? ["ficaram:", ...ficaram.map((x) => `  ! ${x}`)] : []), ...seguiram];
  return { foram, ficaram, caminhos: [...tocados], texto: texto.length ? [...texto, ...(tocados.size ? ["", doCommit([...tocados])] : [])].join("\n") : `${item} não muda requisito` };
}

/** `requisitos soltar bib-ft-031 [REG-2101 …]`: o item foi cancelado ou deixou o requisito. A cópia sai, o oficial fica. */
function soltar(raiz, [id, ...quais]) {
  const item = itemValido(id); if (!item) throw new Error("diga o item: sabia requisitos soltar bib-ft-031");
  const t = tudo(raiz), sai = t.copias.filter((r) => mesmoId(r.item, item) && (!quais.length || quais.some((q) => oMesmo(r, q)))), citados = artefatosAfetados(fichaDe(raiz, item)?.doc);
  for (const r of sai) apagar(raiz, r.caminho);
  const sobra = t.oficiais.filter((r) => r.situacao === "aprovado" && (ehEpico(item) ? mesmoId(r.epico, item) : citados.some((a) => oMesmo(r, a.id)) || sai.some((s) => mesmoId(s.id, r.id)))).map((r) => r.id), caminhos = [...sai.map((r) => r.caminho), ...acertarMarcas(raiz, id)];
  const linhas = [...sai.map((r) => `${r.id}: a cópia saiu (o texto fica no git)`), ...(sobra.length ? [`continuam no oficial, aprovados e sem implementar: ${sobra.join(", ")}`, `se ninguém mais vai implementar, com o "sim": npx sabia requisitos desfazer ${sobra.join(" ")}`] : [])];
  return { caminhos, sobra, texto: linhas.length ? [...linhas, ...(caminhos.length ? ["", doCommit(caminhos)] : [])].join("\n") : `${item} não tem requisito` };
}

/** O texto que o sistema cumpre hoje, quando o oficial já é o aprovado que falta implementar: o último implementado no
 *  histórico do git. Nulo quando o requisito é novo ou, com ELM, quando o texto de hoje é o de lá. */
function emProducao(raiz, r, exec) {
  const git = (...a) => { const x = exec("git", ["-C", raiz, "-c", "core.quotePath=false", ...a]); return x?.status === 0 ? String(x.stdout ?? "") : null; };
  const spec = `:(glob)${OFICIAL}/*/${r.id}-*.md`;
  for (const sha of (git("log", "-n", "200", "--format=%H", "--", spec) ?? "").split("\n").filter(Boolean)) {
    const f = (git("ls-tree", "-r", "--name-only", sha, "--", `${OFICIAL}/`) ?? "").split("\n").find((x) => path.posix.basename(x).startsWith(`${r.id}-`)); if (!f) return null;
    const texto = git("show", `${sha}:./${f}`)?.replace(/\r\n/g, "\n"); if (texto && semAspas(partes(texto).fm.situacao) === "implementado") return { caminho: f, texto };
  }
  return null;
}
/** `requisitos vigente REG-2101`: o texto que vale hoje no sistema, para quem corrige um bug numa regra que já tem outro
 *  texto aprovado, ainda sem implementar. */
function vigente(raiz, [id], o = {}, { exec }) {
  const { r } = oficialDe(raiz, id); if (r.situacao === "implementado") return { id: r.id, versao: r.versao, texto: `${r.id} ${r.titulo} · versão ${r.versao}\n\n${limpo(r.corpo)}` };
  const v = emProducao(raiz, r, exec); if (!v) return { id: r.id, versao: null, texto: `${r.id} ainda não foi implementado${temElm(raiz) && r.numero ? `: o texto que vale hoje é o do ELM (${r.numero})` : ": não há texto anterior"}` };
  const p = partes(v.texto); return { id: r.id, versao: semAspas(p.fm.versao), texto: `${r.id} ${semAspas(p.fm.title)} · versão ${semAspas(p.fm.versao)}\n\n${limpo(p.corpo)}` };
}

/** `requisitos desfazer bib-ep-02` ou `desfazer REG-2101 …`: ninguém vai implementar o que foi aprovado. O novo sai do
 *  oficial, e o alterado volta ao texto que o sistema cumpre hoje. */
function desfazer(raiz, ids, o = {}, { exec }) {
  if (!ids.length) throw new Error("diga o épico ou os requisitos: sabia requisitos desfazer bib-ep-02");
  const t = tudo(raiz), itens = itensDoBacklog(raiz), tr = trava(raiz, { ...t, itens }), caminhos = [], linhas = [];
  const rs = [...new Set(ids.flatMap((id) => { const l = t.oficiais.filter((r) => (ehItem(id) ? mesmoId(r.epico, id) && r.situacao === "aprovado" : oMesmo(r, id))); if (!l.length) throw new Error(`${id}: nenhum requisito aprovado esperando ser implementado`); return l; }))];
  for (const r of rs) if (r.situacao !== "aprovado") throw new Error(`${r.id} está ${NO_TEXTO[r.situacao]}: só se desfaz o aprovado que falta implementar`);
  const presos = rs.flatMap((r) => tr.de(r).map((com) => ({ r, com }))); if (presos.length) throw new Error(`✗ Está em desenvolvimento\n\n${textoDaTrava(presos, { ...t, itens })}`);
  for (const r of rs) {
    const v = emProducao(raiz, r, exec); apagar(raiz, r.caminho); caminhos.push(r.caminho);
    if (v) { const p = partes(v.texto); gravar(raiz, v.caminho, montar({ ...p.fm, em_alteracao: null }, p.corpo)); caminhos.push(v.caminho); linhas.push(`${r.id}: voltou à versão ${semAspas(p.fm.versao)}`); } else linhas.push(`${r.id}: saiu do projeto (o texto fica no git)`);
  }
  return { caminhos, texto: [...linhas, "", doCommit(caminhos)].join("\n") };
}

/** `requisitos corpo REG-2101`: o texto que sobe ao ELM, sem o cabeçalho e com o link nos requisitos que já têm número. */
function corpoParaElm(raiz, [id]) {
  const todos = deTodos(tudo(raiz), raiz), r = todos.find((x) => x.onde !== "elm" && oMesmo(x, id ?? ""));
  if (!r) throw new Error(`${id ?? "?"}: diga um requisito do projeto`);
  const com = todos.filter((x, i) => x.numero && !mesmoId(x.id, r.id) && todos.findIndex((y) => y.id === x.id) === i);
  let t = limpo(r.corpo);
  for (const x of com) for (const nome of new Set([x.id, `${x.sigla}-${x.numero}`]))
    t = t.replace(new RegExp(`(?<![\\w[-])${nome}(?![\\w-])(?: ${x.titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})?`, "g"), `[${x.sigla}-${x.numero} ${x.titulo}](${x.numero})`);
  const semNumero = [...new Set(todos.filter((x) => !x.numero && x.id !== r.id && cita(t, x)).map((x) => x.id))];
  return { id: r.id, numero: r.numero, titulo: r.titulo, visto_em: r.elm.visto_em ?? null, sem_numero: semNumero, texto: t };
}
const cita = (texto, r) => [r.id, ...(r.numero ? [`${r.sigla}-${r.numero}`] : [])].some((id) => new RegExp(`(?<![\\w-])${id}(?![\\w-])`, "i").test(texto));

/** O oficial implementado e igual ao ELM sai do projeto: o `codigo.json` guarda o código, a versão e as fatias dele. */
function sairDoProjeto(raiz, id) {
  const r = doOficial(raiz).find((x) => mesmoId(x.id, id));
  gravarCodigo(raiz, (c) => { c[r.id] = { elm: r.numero, titulo: r.titulo, funcionalidade: r.funcionalidade, versao: r.versao, codigo: r.codigo, alterado_por: r.historico }; });
  apagar(raiz, r.caminho); return [r.caminho, CODIGO];
}
/** `requisitos publicado HF-emprestimo-04 --elm 9001 --visto <modificado_em>`: o texto daqui e o do ELM ficaram iguais. O
 *  implementado sai do projeto. */
function publicado(raiz, [id], o = {}) {
  const t = tudo(raiz), item = itemValido(o.item), r = (item ? t.copias.filter((x) => mesmoId(x.item, item)) : [...t.oficiais, ...t.copias]).find((x) => oMesmo(x, id ?? ""));
  if (!r) throw new Error(`${id ?? "?"} não está ${item ? `na pasta da ${item}` : "no projeto"}`);
  const n = o.elm ?? r.numero; if (!/^\d+$/.test(n ?? "")) throw new Error("diga o número do ELM: --elm <número>");
  gravar(raiz, r.caminho, montar({ ...r.fm, elm: `{id: ${n}${o.visto ? `, visto_em: ${o.visto}` : ""}, hash: ${r.marca}}` }, r.corpo));
  const com = trava(raiz, t).de(r), sai = r.situacao === "implementado" && !com.length, caminhos = sai ? sairDoProjeto(raiz, r.id) : [r.caminho];
  return { caminho: r.caminho, caminhos, texto: `${r.id}: igual ao ELM (${n})${sai ? ", saiu do projeto; o código ligado fica no codigo.json" : com.length ? `; fica no projeto até a ${com.join(", ")} terminar` : ""}\n${doCommit(caminhos)}` };
}

// no delta, um título (`#`) dentro do requisito fecha o bloco, e o OpenSpec diz que falta o texto: o que repete o título
// do requisito sai, e os outros viram negrito
const semTitulos = (t, titulo) => t.split("\n").filter((l) => l.replace(/^#+\s*/, "").trim() !== titulo || !l.startsWith("#")).map((l) => l.replace(/^#{1,6}\s+(.+)$/, "**$1**")).join("\n").trim();

/** `requisitos delta bib-ft-031`: só no OpenSpec, que exige o texto completo: monta `specs/<funcionalidade>/spec.md`. */
// o `--strict` cobra um SHALL ou MUST, que o texto em português não tem: a primeira linha o traz
const OPENSPEC = { Dado: "GIVEN", Dada: "GIVEN", Dados: "GIVEN", Dadas: "GIVEN", Quando: "WHEN", "Então": "THEN", Entao: "THEN", E: "AND", Mas: "AND" };
/** Os passos do cenário com as palavras que o `openspec validate --strict` pede (GIVEN, WHEN, THEN), o texto em português. Sem passos, o título. */
const passosDoOpenSpec = (c) => (c.passos?.length ? c.passos : [{ palavra: "Quando", texto: c.titulo }, { palavra: "Então", texto: "conforme o requisito" }]).map((p) => `- **${OPENSPEC[p.palavra] ?? "AND"}** ${uma(p.texto)}`).join("\n");
const doDelta = (t, titulo) => { const x = semTitulos(t, titulo); return /\b(SHALL|MUST)\b/.test(x) ? x : `O sistema cumpre (MUST) o texto abaixo.\n\n${x}`; };
const cenarioDoOpenSpec = (c, nome) => `#### Scenario: ${nome}${uma(c.titulo)}\n${passosDoOpenSpec(c)}${c.exemplos ? `\n\n${[c.exemplos.cab, ...c.exemplos.linhas].map((l, k) => `| ${l.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |${k === 0 ? `\n|${l.map(() => "---").join("|")}|` : ""}`).join("\n")}` : ""}`;

/** Os cenários (`#### Scenario:` com os passos) do requisito `titulo` na spec base, como estão lá. */
const cenariosDaBase = (texto, titulo) => {
  const bloco = String(texto).split(/^(?=### Requirement: )/m).find((b) => b.split("\n")[0].trim() === `### Requirement: ${titulo}`) ?? "";
  return bloco.split(/^(?=#### Scenario: )/m).slice(1).map((c) => c.split(/^(?=##)/m)[0].trim());
};

/** Na migração, a spec base do OpenSpec da funcionalidade (`openspec/specs/<funcionalidade>/spec.md`): o `archive` só aceita o
 *  MODIFIED de requisito que já está nela, e recusa a base com requisito sem cenário. Cada requisito leva os cenários dele
 *  (`cenarios`, os de `lerFeature`, com o `nome` que vai antes do título) ou, sem nenhum, o marcador; com a spec já escrita
 *  (`antes`), eles entram no fim. `rs`: [{ id, titulo, corpo, cenarios }] → [caminho, texto] */
export function specBaseDaMigracao(funcionalidade, rs, antes = null) {
  const func = funcionalidade.replace(/^_/, ""), blocos = rs.map((r) => `### Requirement: ${r.id} ${r.titulo}\n${doDelta(limpo(r.corpo), r.titulo)}\n\n${(r.cenarios.length ? r.cenarios : [{ titulo: r.titulo }]).map((c) => cenarioDoOpenSpec(c, c.nome ?? "")).join("\n\n")}`).join("\n\n");
  return [`openspec/specs/${func}/spec.md`, antes ? `${antes.replace(/\s*$/, "")}\n\n${blocos}\n` : `# ${func} Specification\n\n## Purpose\nOs requisitos de ${func} que a migração trouxe do sistema antigo.\n\n## Requirements\n\n${blocos}\n`];
}
function delta(raiz, [id]) {
  const ficha = fichaDe(raiz, id ?? ""); if (!ficha) throw new Error(`${id ?? "?"} não tem ficha`);
  const pasta = pastasDaSpec(raiz, id).find((p) => p.pasta.includes("openspec/changes/") && p.origem !== "arquivada")?.pasta;
  if (!pasta) throw new Error(`${id} não tem pasta em openspec/changes/: no Kiro, o requirements.md só cita o requisito`);
  const comFeature = comCenarios(raiz, ficha.caminho, ficha.doc), cts = Array.isArray(comFeature.cenarios) ? comFeature.cenarios : [], porFunc = new Map(), falta = [];
  for (const { id: rid, acao, req: r } of requisitosDoItem(raiz, id, { afetados: artefatosAfetados(ficha.doc) })) { if (!r) { falta.push(rid); continue; } const f = (r.funcionalidade ?? "geral").replace(/^_/, ""); porFunc.set(f, [...(porFunc.get(f) ?? []), { r, acao: acao ?? "altera" }]); }
  const cenario = (c) => cenarioDoOpenSpec(c, `${nomeCt(c.numero)} `);
  const doCenario = (c) => [c.titulo, c.requisito, ...(c.tags ?? []), ...(c.passos ?? []).map((p) => p.texto)].filter(Boolean).join(" ");
  // na migração, o cenário é também do requisito cuja fonte (`<unit>/requirements.md § <id>`) é a regra da tag dele (R10); o que não
  // tem nenhum fica sem os da fatia, com os da base
  const regrasDe = (r) => (ficha.doc.tipo_fatia ? r.fontes.map((f) => f.split("§").at(-1).trim().toLowerCase()) : []);
  const dele = (c, r) => cita(doCenario(c), r) || (c.tags ?? []).some((tg) => regrasDe(r).includes(tg.replace(/^@/, "").toLowerCase()));
  const ligados = Boolean(ficha.doc.tipo_fatia) && [...porFunc.values()].flat().some(({ r }) => cts.some((c) => dele(c, r)));
  const caminhos = [];
  // o caminho a partir da raiz, e não um link: o `openspec archive` leva o requisito para openspec/specs/, e o link relativo quebraria
  const link = () => (comFeature.feature ? `\n\nCenários: \`${comFeature.feature}\`` : "");
  for (const [f, rs] of porFunc) {
    const rel = `${pasta}/specs/${f}/spec.md`;
    // na migração, o MODIFIED repete os cenários que a spec base já tem e a fatia não traz: o `archive` recusa o que os deixa de fora (E3-F)
    const daBase = ficha.doc.tipo_fatia ? lerCru(path.join(raiz, `openspec/specs/${f}/spec.md`)) : null;
    const faltam = (r, feitos) => (daBase ? cenariosDaBase(daBase, `${r.id} ${r.titulo}`).filter((c) => !feitos.some((x) => x.startsWith(`${c.split("\n")[0]}\n`))) : []);
    const bloco = ({ r, acao }) => { const meus = cts.filter((c) => dele(c, r)), feitos = (meus.length || ligados ? meus : cts).map(cenario); return acao === "exclui" ? `### Requirement: ${r.id} ${r.titulo}\n**Reason**: ver a ficha ${id}\n**Migration**: ver a ficha ${id}` : `### Requirement: ${r.id} ${r.titulo}\n${doDelta(limpo(r.corpo), r.titulo)}${link()}\n\n${[...feitos, ...(acao === "altera" ? faltam(r, feitos) : [])].join("\n\n")}`; };
    const secoes = [["ADDED", "inclui"], ["MODIFIED", "altera"], ["REMOVED", "exclui"]].map(([t, a]) => [t, rs.filter((x) => x.acao === a)]).filter(([, l]) => l.length); gravar(raiz, rel, `${secoes.map(([t, l]) => `## ${t} Requirements\n\n${l.map(bloco).join("\n\n")}`).join("\n\n")}\n`); caminhos.push(rel);
  }
  return { caminhos, falta, texto: [...caminhos, ...falta.map((x) => `! ${x} sem arquivo: fora do delta`)].join("\n") || `${id} não muda requisito` };
}

// ---------- o que acompanha uma ação do painel ----------

/** Aprovar o PRD aprova e leva os requisitos do épico; concluir leva os da fatia; cancelar solta. As outras só acertam a
 *  marca de quem está com cada um. → { caminhos, avisos } */
export const requisitosDaAcao = (raiz, acao, opcoes) => tudoOuNada(() => mudarRequisitos(raiz, acao, opcoes));

function mudarRequisitos(raiz, acao, { hoje, equipe = null }) {
  const id = String(acao.item ?? acao.id ?? "").toLowerCase(), t = tudo(raiz), meus = ehItem(id) ? t.copias.filter((r) => mesmoId(r.item, id)) : [], caminhos = [], avisos = [], soma = (r) => { caminhos.push(...r.caminhos); return r; };
  if (acao.tipo === "aprovar-prd" && meus.length) { const comTexto = meus.filter((r) => !r.aprovado && limpo(r.corpo)); if (comTexto.length) soma(aprovar(raiz, comTexto.map((r) => r.id), { item: id, equipe }, { hoje })); avisos.push(...soma(levar(raiz, [id], { equipe }, { hoje })).ficaram); }
  else if (acao.tipo === "concluir" && !ehEpico(id) && itensDoBacklog(raiz).get(id)?.tipo !== "sustentação") avisos.push(...soma(levar(raiz, [id], { equipe }, { hoje })).ficaram);
  else if (acao.tipo === "cancelar" || acao.tipo === "nao-investir") { const r = soma(soltar(raiz, [id])); if (r.sobra.length) avisos.push(`${r.sobra.join(", ")}: aprovado e sem fatia; se ninguém vai implementar, peça "desfazer os requisitos do ${id}"`); }
  caminhos.push(...acertarMarcas(raiz, equipe && `${equipe}-ft-0`));
  return { caminhos: [...new Set(caminhos)], avisos };
}

const raizDe = (o) => path.resolve(o.projeto || process.cwd());
/** Os comandos `sabia requisitos <cmd>`. */
export const COMANDOS_REQUISITOS = {
  situacao: ([alvo], o, x) => { const s = situacao(raizDe(o), { alvo: alvo ?? null, hoje: x?.hoje }); return { ...s, texto: textoDaSituacao(s, { alvo: alvo ?? null }) }; },
  novo: (p, o) => novo(raizDe(o), p, o),
  ...Object.fromEntries(Object.entries({ abrir, reservar, aprovar, levar, soltar, desfazer, vigente, diferenca, trazer, conferir, ligar, publicado }).map(([n, fn]) => [n, (p, o, x) => fn(raizDe(o), p, o, x ?? {})])),
  de: (p, o) => deCodigo(raizDe(o), p),
  antigos: (_, o) => { const l = foraDoPadrao(raizDe(o)); return { documentos: l, texto: l.map((d) => `${(d.tipo ?? "?").padEnd(4)} ${d.caminho}`).join("\n") || "nenhum documento fora do padrão em docs/" }; },
  corpo: (p, o) => corpoParaElm(raizDe(o), p), delta: (p, o) => delta(raizDe(o), p),
};
