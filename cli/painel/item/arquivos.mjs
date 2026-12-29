// Os arquivos do item: os requisitos que ele muda, os documentos da spec e os protótipos.
import fs from "node:fs";
import path from "node:path";
import { mesmoId, nomeDoId, planDe } from "../../projeto/equipes.mjs";
import { artefatosAfetados, docDe, statusEmTexto } from "../../projeto/ficha.mjs";
import { pastasDaFatia, pastasDaSpec } from "../../projeto/spec.mjs";
import { lerCsv, lerTexto, plural } from "../../projeto/texto.mjs";
import { oMesmo, requisitosDoItem } from "../../requisitos/requisitos.mjs";

// acima disto o arquivo não vai embutido na página: a linha aparece e o leitor manda abrir no editor
export const LIMITE_ARQUIVO = 200 * 1024;

// o nome de cada documento da spec (template `sa-plano/spec.md`), na ordem em que o fluxo os escreve
const DOCS_SPEC = [["research.md", "Pesquisa"], ["proposal.md", "Proposta"], ["requirements.md", "Requisitos"], ["bugfix.md", "Bugfix"], ["design.md", "Design"], ["tasks.md", "Tarefas"], ["status.json", "Status"]];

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

/** A leitura presa à pasta do projeto, pelo caminho real: o link que aponta para fora não vale. `dentro(rel)` é o caminho real, ou
 *  nulo; `listar(rel, recursive)` são os nomes da pasta, em ordem e com `/`. */
function noProjeto(raiz) {
  let real = raiz;
  try { real = fs.realpathSync(raiz); } catch { /* a raiz como veio */ }
  const dentro = (rel) => { try { const f = fs.realpathSync(path.join(real, rel)); return f.startsWith(real + path.sep) ? f : null; } catch { return null; } };
  const listar = (rel, recursive = false) => {
    const d = dentro(rel);
    try { return d && fs.statSync(d).isDirectory() ? fs.readdirSync(d, { recursive }).map((f) => String(f).split(path.sep).join("/")).sort() : []; } catch { return []; }
  };
  return { dentro, listar };
}

/** O leitor de arquivos do projeto. → `(rel)` { texto, bytes, grande, comeco } ou nulo. */
function leitorDe({ dentro }) {
  const limpo = (t) => t.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  // o arquivo grande não é lido inteiro: só o começo, que basta para o frontmatter
  return (rel) => {
    const f = dentro(rel);
    try {
      const st = f && fs.statSync(f);
      if (!st?.isFile()) return null;
      if (st.size <= LIMITE_ARQUIVO) return { texto: limpo(lerTexto(f)), bytes: st.size, grande: false, comeco: null };
      const fd = fs.openSync(f, "r"), b = Buffer.alloc(8192);
      try { return { texto: null, bytes: st.size, grande: true, comeco: limpo(b.subarray(0, fs.readSync(fd, b, 0, b.length, 0)).toString("utf8")) }; } finally { fs.closeSync(fd); }
    } catch { return null; }
  };
}

/** Os documentos da aba Spec, da pasta da fatia (status, pesquisa, CT.csv) e da pasta da spec, e a publicação que o status guarda. */
function documentosDaSpec(raiz, card, PLAN, { dentro, listar }, ler) {
  // a worktree primeiro, nas duas pastas: a branch que ainda tem o status ou a pesquisa na pasta da spec ganha da base
  const ORIGEM = ["worktree", "projeto", "arquivada"], fatia = pastasDaFatia(raiz, card.id, PLAN, (d) => listar(d)), spec = pastasDaSpec(raiz, card.id, (d) => listar(d));
  const vistas = new Set(), pastas = ORIGEM.flatMap((o) => [...fatia, ...spec].filter((p) => p.origem === o)).filter((p) => { const f = dentro(p.pasta); return f && !vistas.has(f) && vistas.add(f); });
  // as linhas contam só no texto (no CSV, a linha do arquivo não é o registro)
  const linhasDe = (t) => (t ? t.replace(/\n$/, "").split("\n").length : null);

  // a spec: os .md da raiz da pasta, os deltas do OpenSpec (specs/**/spec.md) e o CT.csv
  const daSpec = new Map(); let publicacao = null;
  for (const p of pastas) {
    const raizDela = listar(p.pasta), nomes = [...raizDela.filter((f) => /\.md$/i.test(f) || f === "status.json"), ...listar(`${p.pasta}/specs`, true).filter((f) => /(^|\/)spec\.md$/.test(f)).map((f) => `specs/${f}`), ...raizDela.filter((f) => /^ct\.csv$/i.test(f))];
    for (const f of nomes) {
      if (daSpec.has(f)) continue;
      const a = ler(`${p.pasta}/${f}`), delta = f.match(/^specs\/(.+)\/spec\.md$/);
      if (!a) continue;
      if (f === "status.json" && a.texto != null) { const d = docDe(f, a.texto); publicacao = d.publicacao ?? null; a.texto = statusEmTexto(d); }
      daSpec.set(f, { nome: delta ? `Delta · ${delta[1]}` : /^ct\.csv$/i.test(f) ? "Casos de teste" : DOCS_SPEC.find(([n]) => n === f)?.[1] ?? f.replace(/\.md$/i, ""), arquivo: f, caminho: `${p.pasta}/${f}`, origem: p.origem,
        formato: /\.csv$/i.test(f) ? "csv" : "md", linhas: /\.csv$/i.test(f) ? null : linhasDe(a.texto), resumo: a.texto == null ? null : resumoDoArquivo(f, a.texto), bytes: a.bytes, grande: a.grande, texto: a.texto });
    }
  }
  // a ordem: a do fluxo, com os deltas depois dos requisitos, o que o projeto pôs a mais e, no fim, o CT.csv
  const ordem = (x) => { const k = DOCS_SPEC.findIndex(([n]) => n === x.arquivo); return x.formato === "csv" ? 99 : x.arquivo.startsWith("specs/") ? 3.5 : k < 0 ? 50 : k; };
  const arquivos = [...daSpec.values()].sort((a, b) => ordem(a) - ordem(b) || a.arquivo.localeCompare(b.arquivo));
  const usadas = (lista) => pastas.filter((p) => lista.some((x) => x.caminho.startsWith(`${p.pasta}/`))).map((p) => ({ caminho: p.pasta, origem: p.origem }));
  return { publicacao, spec: arquivos.length ? { pastas: usadas(arquivos), arquivos } : null };
}

/** Os requisitos do item, na ordem da ficha. */
function requisitosNaPagina(raiz, card, documentos, { ler, comElm, publicacao }) {
  // os requisitos: a cópia na pasta do item e, sem ela, o oficial, com a ação e a versão de referência que moram na ficha
  const afetados = artefatosAfetados(documentos.find((x) => x.tipo === "ficha")), soltos = [];
  for (const { req: r } of requisitosDoItem(raiz, card.id, { afetados }).filter(({ req }) => req && req.onde !== "elm")) {
    const a = ler(r.caminho); if (!a) continue;
    const af = afetados.find((x) => oMesmo(r, x.id));
    soltos.push({ id: af?.id ?? r.id, titulo: r.titulo, arquivo: path.basename(r.caminho), caminho: r.caminho, acao: af?.acao ?? null, versao: af?.versao ?? null, estado: r.onde === "oficial" ? "oficial" : r.aprovado ? "aprovado" : r.status === "stable" && !r.mudouDepois ? "vigente" : "rascunho",
      status: r.status, aprovado: r.aprovado, tipo: r.tipo, fontes: r.fontes, publicado: r.igualAoElm ? `ELM ${r.numero}${r.elm.visto_em ? ` · ${r.elm.visto_em}` : ""}` : null, versao_req: r.versao, bytes: a.bytes, grande: a.grande, texto: a.grande ? null : r.corpo });
  }
  // na ordem da ficha, com o "sem arquivo" no lugar dele; depois, os arquivos que a ficha não cita
  const tem = soltos.length > 0;
  const daFicha = afetados.map((af) => { const k = soltos.findIndex((x) => mesmoId(x.id, af.id)); return k >= 0 ? soltos.splice(k, 1)[0] : { id: af.id, titulo: null, arquivo: null, caminho: null, acao: af.acao, versao: af.versao, estado: "sem-arquivo" }; });
  const linhas = [...daFicha, ...soltos], conta = (e) => linhas.filter((x) => x.estado === e).length;
  // a Publicação é a do status.json da fatia (`pendente` até a sa-elm.publicar, depois do merge)
  return tem || (comElm && afetados.length) ? { pastas: [...new Set(linhas.filter((x) => x.arquivo).map((x) => path.posix.dirname(x.caminho)))].map((caminho) => ({ caminho, origem: "projeto" })), arquivos: linhas, publicacao,
    resumo: { arquivos: linhas.filter((x) => x.arquivo).length, aprovados: conta("aprovado") + conta("oficial"), vigentes: conta("vigente"), rascunho: conta("rascunho"), sem_arquivo: conta("sem-arquivo") } } : null;
}

/** Os requisitos que uma fatia ou um bug muda e os documentos da aba Spec, só do que está em arquivo dentro da pasta do projeto (o caminho
 *  real de cada arquivo é conferido; o link para fora não é lido). Os documentos vêm da pasta da fatia (`pastasDaFatia`, no planejamento `plan`
 *  da equipe) e da pasta da spec (`pastasDaSpec`), a worktree do item primeiro (o plano vive na branch dele); o mesmo arquivo em duas pastas
 *  entra uma vez. `comElm`: o projeto tem a chave `elm` no `agentes.json`; sem ela e sem
 *  arquivo, os Artefatos afetados não viram "sem arquivo". → { elm, spec }, cada um nulo quando não há o que mostrar. */
export function especificacaoDe(raiz, card, documentos = [], { comElm = false, plan } = {}) {
  if (card.tipo !== "fatia" && card.tipo !== "bug") return { elm: null, spec: null };
  const projeto = noProjeto(raiz), ler = leitorDe(projeto), { publicacao, spec } = documentosDaSpec(raiz, card, plan, projeto, ler);
  return { elm: requisitosNaPagina(raiz, card, documentos, { ler, comElm, publicacao }), spec };
}

// o que o painel mostra de um protótipo: a imagem no leitor; o HTML e o PDF abrem numa aba, isolados (sandbox)
const TIPO_PROTOTIPO = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", html: "text/html; charset=utf-8", htm: "text/html; charset=utf-8", pdf: "application/pdf" };

const EH_IMAGEM = /\.(png|jpe?g|gif|webp)$/i;

/** As versões do protótipo de um item, só do que está em arquivo dentro do projeto: na fatia e no bug, `prototipos/` da
 *  pasta da fatia (as do `pastasDaFatia`, o projeto antes da worktree, porque o protótipo vai à branch base; a primeira que tem cada
 *  arquivo); no épico, `prototipos/<id>-*` da pasta de
 *  planejamento da equipe.
 *  Os arquivos soltos (fora de `v<N>/`) são a versão em preparo. → { pastas, versoes: [{ versao, arquivos }] } ou nulo. */
export function prototiposDe(raiz, card, PLAN = planDe(raiz, { id: card.id })) {
  const { dentro, listar } = noProjeto(raiz);
  const pastas = card.tipo === "fatia" || card.tipo === "bug" ? pastasDaFatia(raiz, card.id, PLAN, (d) => listar(d)).sort((a, b) => (a.origem === "projeto" ? 0 : 1) - (b.origem === "projeto" ? 0 : 1)).map((p) => ({ caminho: `${p.pasta}/prototipos`, origem: p.origem }))
    : card.tipo === "épico" ? listar(`${PLAN}/prototipos`).filter((x) => nomeDoId(x, card.id)).map((x) => ({ caminho: `${PLAN}/prototipos/${x}`, origem: "projeto" })) : [];
  const vistos = new Map();
  for (const p of pastas) for (const rel of listar(p.caminho, true)) {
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
  try {
    const f = noProjeto(raiz).dentro(a.caminho);
    if (!f || !fs.statSync(f).isFile()) return null;
    // o HTML e o PDF do protótipo nunca rodam na origem do painel, que grava e abre terminal: sandbox sem allow-same-origin
    const cabecalhos = { "x-content-type-options": "nosniff", ...(a.imagem ? {} : { "content-security-policy": "sandbox allow-scripts; default-src 'self' 'unsafe-inline' data:" }) };
    return { corpo: fs.readFileSync(f), tipo: TIPO_PROTOTIPO[a.formato], cabecalhos };
  } catch { return null; }
}
