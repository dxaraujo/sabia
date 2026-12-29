// A conferência da fonte: todo fluxo, passo, regra, template e link que ela cita existe e segue o formato.
import fs from "node:fs";
import path from "node:path";
import { PLANEJAMENTO } from "../projeto/equipes.mjs";
import { errosDaDescricao } from "./descricao.mjs";
import { BRANCH, DESVIOS, FM, ID, ler, MARCADOR, mds, mdsDaArvore, modoChamada, ordemTipos, PAPEL, resolverId, skillsDe, SUBAGENTE } from "./fonte.mjs";

/** Os únicos arquivos da fonte com o caminho literal: os da setup, que criam e configuram a pasta da primeira equipe. O oficial dos
 * requisitos (`requisitos/`) é um só para todas as equipes e pode ser citado em qualquer lugar. */
const CRIAM_A_PASTA = new Set(["fluxo/sa-setup/configurar/passos/agentes.md", "fluxo/sa-setup/configurar/passos/pasta-produto.md",
  "fluxo/sa-setup/regras.md", "skills/sa-setup/references/agentes.md", "skills/sa-setup/references/wizard.md"]);

const padraoExiste = (m, ref) => { const [s, n] = ref.split("/"); return !!m.padroes[s]?.some((p) => p.nome === n); };

// Cada conferência recebe a fonte `m` e `e(arquivo, linha, mensagem)`, que anota o erro.

function conferirTravas(m, e) {
  // o curto vai em todo SKILL.md que usa a trava: uma linha, sem repetir a regra inteira (que fica em travas.md)
  for (const [t, v] of Object.entries(m.travas)) {
    if (!v.curto) e(path.join(m.fw, "fluxo/travas.json"), 1, `trava ${t} sem "curto"`);
    else if (v.curto.length > 160) e(path.join(m.fw, "fluxo/travas.json"), 1, `trava ${t}: o "curto" com ${v.curto.length} caracteres (até 160)`);
  }
}

/** A definição do fluxo: dono, quando, passos órfãos e travas. */
function conferirDefinicao(m, fl, daSkill, e) {
  const { d } = fl;
  if (!d.passos?.length || d.fluxo !== fl.fluxo || !d.dono) e(fl.arq, 2, "definição sem fluxo/dono/passos (ou fluxo ≠ nome da pasta)");
  else if (d.dono !== SUBAGENTE && Object.keys(m.subag).length && !m.subag[d.dono]) e(fl.arq, 2, `dono ${d.dono} não é agente do catalogo.json (${Object.keys(m.subag).join(", ")}) nem "${SUBAGENTE}"`);
  if (daSkill.length > 1 && !(Array.isArray(d.quando) ? d.quando.length : String(d.quando || "").trim()))
    e(fl.arq, 2, `falta "quando" (a skill ${fl.skill} tem ${daSkill.length} fluxos)`);
  const ids = fl.passos.map((x) => x.id);
  const orfaos = fs.existsSync(path.join(path.dirname(fl.arq), "passos"))
    ? mds(path.join(path.dirname(fl.arq), "passos")).map((f) => f.slice(0, -3)).filter((x) => !ids.includes(x)) : [];
  for (const o of orfaos) e(fl.arq, 2, `passo ${o} órfão (tem arquivo, não está na definição do fluxo)`);
  for (const t of d.travas_gerais || []) if (!m.travas[t]) e(fl.arq, 2, `trava ${t} fora do catálogo`);
  if (fl.passos.some((x) => x.de === "entrada") && !fl.desvios?.length)
    e(fl.arq, 2, `passo entrada sem a seção "${DESVIOS}" no corpo da definição do fluxo (uma linha "- <estado> → <dona>" por desvio)`);
}

/** Os desvios da entrada: o destino existe e, se é de outro agente, a linha diz qual. */
function conferirDesvios(m, fl, e) {
  const { d } = fl;
  for (const v of fl.desvios || []) {
    const alvos = v.destino ? [...v.destino.matchAll(ID)].map((r) => r[1]) : [];
    if (!alvos.length && !v.destino?.endsWith("■")) { e(fl.arq, v.n, 'desvio fora do formato "- <estado> → `sa-x.f[.p]`" ou "- <estado> → <frase> ■"'); continue; }
    for (const q2 of alvos) {
      const r = resolverId(m, q2);
      if (!r) continue;  // o id inexistente já sai na varredura do texto
      if (r.fl === fl) e(fl.arq, v.n, `desvio → ${q2}: é deste fluxo → declare como saída do passo entrada ("saidas" na definição do fluxo)`);
      else if (r.fl.d.dono === SUBAGENTE) continue;  // o fluxo de papel roda na cópia de quem chama: não há outro agente a citar
      else if (!m.subag[r.fl.d.dono]) e(fl.arq, v.n, `desvio → ${q2}: o dono ${r.fl.d.dono} não é agente do catalogo.json`);
      else if (r.passo && r.fl.d.dono !== d.dono) e(fl.arq, v.n, `desvio → ${q2}: passo de outro agente (${r.fl.d.dono}) → use o fluxo (${r.fl.skill}.${r.fl.fluxo})`);
      else if (r.fl.d.dono !== d.dono && !(v.estado + " → " + v.destino).includes("agente `" + r.fl.d.dono + "`")) e(fl.arq, v.n, `desvio → ${q2}: dono ${r.fl.d.dono} é outro agente → acrescente "(agente \`${r.fl.d.dono}\`)" na linha`);
    }
  }
}

/** Um passo: o arquivo, as seções, as travas, os fluxos que chama e as saídas. */
function conferirPasso(m, fl, x, e) {
  const { d } = fl, ids = fl.passos.map((p) => p.id);
  if (x.id === "grafo") e(fl.arq, 2, "passo grafo: id reservado (o compilador gera references/<fluxo>/grafo.md)");
  if (x.id === "entrada" && !x.de) e(fl.arq, 2, `passo entrada: id reservado ao passo compartilhado → {"id": "entrada", "de": "entrada", "papel": "${PAPEL.join("|")}", "branch": "fatia|nao"}`);
  if (x.de === "entrada") {
    if (!PAPEL.includes(x.papel)) e(fl.arq, 2, `passo ${x.id}: papel "${x.papel ?? ""}" (use ${PAPEL.join(", ")})`);
    if (!BRANCH.includes(x.branch)) e(fl.arq, 2, `passo ${x.id}: branch "${x.branch ?? ""}" (use ${BRANCH.join(" ou ")})`);
    if ("sprint" in x) e(fl.arq, 2, `passo ${x.id}: o campo sprint não existe (a sprint nunca é pré-condição)`);
  }
  if (x.de) {
    if (fs.existsSync(path.join(path.dirname(fl.arq), "passos", `${x.id}.md`))) e(fl.arq, 2, `passo ${x.id}: vem de fluxo/${x.de}.md; apague passos/${x.id}.md`);
    if (!fs.existsSync(x.arq)) { e(fl.arq, 2, `passo ${x.id}: de "${x.de}" sem fluxo/${x.de}.md`); return; }
  }
  if (!x.dados) { e(x.arq, 1, `passo ${x.id} sem arquivo ou sem front-matter`); return; }
  if (!x.dados.resumo) e(x.arq, 2, "passo sem resumo");
  // sem ## Saída, o compilador a gera do "saidas" e do próximo da lista
  for (const sec of ["## Entrada", "## Faça"]) if (!x.corpo.includes(sec)) e(x.arq, 1, `falta ${sec}`);
  // o Pare se é opcional: sem condição própria, a seção sai (o agente lê menos); se está, diz quando parar
  if (pareSeVazio(x.corpo)) e(x.arq, 1, "Pare se sem condição própria: apague a seção");
  for (const t of x.travas || []) if (!m.travas[t]) e(fl.arq, 2, `passo ${x.id}: trava ${t} fora do catálogo`);
  if ("subagente" in x && x.subagente !== true) e(fl.arq, 2, `passo ${x.id}: "subagente" só vale true (o passo roda num subagente de contexto novo)`);
  else if (x.subagente && d.dono === SUBAGENTE) e(fl.arq, 2, `passo ${x.id}: "subagente": true num fluxo de papel (o subagente nunca lança outro)`);
  for (const c of [].concat(x.chama || [])) {
    const r = resolverId(m, c);
    if (!r) e(fl.arq, 2, `passo ${x.id}: chama ${c} inexistente`);
    else if (!modoChamada(m, d.dono, r.fl)) e(fl.arq, 2, d.dono === SUBAGENTE && r.fl.d.dono === SUBAGENTE
      ? `passo ${x.id}: chama ${c}, outro fluxo de papel, de dentro de um fluxo de papel (o subagente nunca lança outro)`
      : `passo ${x.id}: chama ${c} (dono ${r.fl.d.dono}), mas ${d.dono} não tem a skill nem esse subagente → use passagem (→)`);
  }
  for (const [cond, dest] of Object.entries(x.saidas || {})) {
    const r = dest.startsWith("→ ") ? resolverId(m, dest.slice(2).trim()) : null;
    if (r?.passo && r.fl.d.dono !== d.dono && r.fl.d.dono !== SUBAGENTE)
      e(fl.arq, 2, `passo ${x.id}: saída "${cond}" passa ao passo ${dest.slice(2).trim()}, de outro agente (${r.fl.d.dono}) → use o fluxo (→ ${r.fl.skill}.${r.fl.fluxo})`);
    if (dest === "fim" || ids.includes(dest) || r) continue;
    e(fl.arq, 2, `passo ${x.id}: saída "${cond}" → "${dest}" (use id do fluxo, fim ou "→ skill.fluxo[.passo]" existente)`);
  }
}

/** Os tipos de requisito do tipos.json. */
function conferirTipos(m, e) {
  const arqTipos = path.join(m.fw, "fluxo", "tipos.json");
  let forma = true;
  for (const [sg, t] of Object.entries(m.tipos)) {
    const naoLista = ["cria", "desviavel", "depois", "embute"].filter((k) => t[k] != null && !Array.isArray(t[k]));
    for (const k of naoLista) e(arqTipos, 1, `tipo ${sg}: ${k} tem de ser lista`);
    if (naoLista.length) { forma = false; continue; }
    if (!/^[A-Z]{2,4}$/.test(sg) || !t.nome) e(arqTipos, 1, `tipo ${sg}: sigla de 2 a 4 maiúsculas e nome`);
    // sigla única: o JSON.parse junta chaves repetidas; a conferência é no texto
    else if ((ler(arqTipos).match(new RegExp(`"${sg}"\\s*:\\s*\\{`, "g")) || []).length > 1) e(arqTipos, 1, `tipo ${sg}: sigla repetida`);
    if (!["DOORS", null].includes(t.elm)) e(arqTipos, 1, `tipo ${sg}: elm "${t.elm ?? ""}" (use DOORS ou null)`);
    if (!t.cria?.length) e(arqTipos, 1, `tipo ${sg}: sem cria`);
    for (const c of t.desviavel || []) if (!t.cria?.includes(c)) e(arqTipos, 1, `tipo ${sg}: desviavel ${c} fora de cria`);
    // tipo pendente: declarado antes do template e do fluxo que o escrevem
    for (const c of t.pendente ? [] : t.cria || []) if (!resolverId(m, c)?.passo) e(arqTipos, 1, `tipo ${sg}: cria ${c} não é passo de fluxo`);
    if (t.template && !t.pendente && !padraoExiste(m, t.template)) e(arqTipos, 1, `tipo ${sg}: template ${t.template} inexistente`);
    for (const d of [...(t.depois || []), ...(t.embute || [])]) if (!m.tipos[d]) e(arqTipos, 1, `tipo ${sg}: ${d} fora do catálogo`);
    if (t.pendente && t.cria?.length && t.cria.every((c) => resolverId(m, c)?.passo) && (!t.template || padraoExiste(m, t.template)))
      e(arqTipos, 1, `tipo ${sg}: cria e template já existem; tire o "pendente"`);
  }
  if (forma && !ordemTipos(m.tipos)) e(arqTipos, 1, `ciclo no "depois" dos tipos`);
}

/** Todo texto da fonte, com a skill e o fluxo de que faz parte; confere, no caminho, a descrição e o corpo de cada SKILL.md. */
function textosDaFonte(m, porSkill, e) {
  const textos = [];
  for (const fl of Object.values(m.fluxos)) {
    textos.push({ arq: fl.arq, corpo: fl.corpo, pulo: fl.pulo, skill: fl.skill, fl });
    for (const x of fl.passos) textos.push({ arq: x.arq, corpo: x.corpo, pulo: x.pulo, skill: fl.skill, fl });
  }
  for (const [s, r] of Object.entries(m.regras)) textos.push({ arq: r.arq, corpo: r.corpo, pulo: r.pulo, skill: s });
  for (const [s, ps] of Object.entries(m.padroes)) for (const p of ps) textos.push({ arq: p.arq, corpo: p.corpo, pulo: p.pulo, skill: s });
  for (const s of skillsDe(m.fw)) {
    const dir = path.join(m.fw, "skills", s);
    for (const f of [path.join(dir, "SKILL.md"), ...mds(path.join(dir, "references")).map((n) => path.join(dir, "references", n))]) {
      if (!fs.existsSync(f)) continue;
      const t = ler(f);
      const fmYaml = t.match(FM);
      const corpo = fmYaml ? t.slice(fmYaml[0].length) : t;
      const pulo = fmYaml ? fmYaml[0].split("\n").length - 1 : 0;
      if (path.basename(f) === "SKILL.md") for (const x of errosDaDescricao(t)) e(f, x.linha, x.mensagem);
      if (path.basename(f) === "SKILL.md" && porSkill[s]) {
        const resto = corpo.split("\n").filter((l) => l.trim() && !l.startsWith("# "));
        if (resto.length) e(f, pulo + 1, `skill de fluxo com corpo além do H1 (${resto.length} linhas): vai para "quando" ou regras.md`);
      }
      textos.push({ arq: f, corpo, pulo, skill: s });
    }
  }
  return textos;
}

/** A pasta do planejamento só aparece pelo marcador. */
function conferirPastaDoPlanejamento(m, rel, e) {
  for (const f of ["fluxo", "template", "skills"].flatMap((d) => mdsDaArvore(path.join(m.fw, d)))) {
    if (CRIAM_A_PASTA.has(rel(f).split(path.sep).join("/"))) continue;
    ler(f).split("\n").forEach((l, i) => { if (l.replaceAll(`${PLANEJAMENTO}/requisitos`, "").includes(PLANEJAMENTO)) e(f, i + 1, `caminho literal ${PLANEJAMENTO} → ${MARCADOR} (a pasta é a da equipe ativa)`); });
  }
}

/** O que um texto cita: ids, templates, passos e fluxos que existem, e nenhuma referência em prosa. */
function conferirReferencias(m, textos, porSkill, e) {
  const passoRx = /\bpassos? ((?:`[a-z][a-z-]*`(?:, | e | ou )?)+)/g;
  const fluxoRx = /\bfluxos? ((?:`[a-z][a-z-]*`(?:, | e | ou )?)+)/g;
  const legado = [/`?\bsa-[a-z]+`?\*{0,2},? \(?(?:fluxo|passo)s? `/, /\b(?:fluxo|passo)s? `[a-z-]+`(?: \([^)]*\))? d[ao] \*{0,2}`?sa-[a-z]+/];
  for (const t of textos) {
    let cerca = false;
    t.corpo.split("\n").forEach((linha, i) => {
      const n = t.pulo + i + 1;
      if (linha.trimStart().startsWith("```")) { cerca = !cerca; return; }
      if (/~\/\.sabia\/(fluxo|template)\//.test(linha)) e(t.arq, n, "prefixo ~/.sabia/fluxo|template/ → ~/.sabia/framework/fluxo|template/");
      if (cerca) return;
      for (const [, q] of linha.matchAll(ID)) if (!/\.(md|json|sh|py)$/.test(q) && !resolverId(m, q)) e(t.arq, n, `id inexistente \`${q}\``);
      for (const [, s, nome] of linha.matchAll(/`((?:sa-[a-z]+|requisitos))\/([a-z0-9.-]+\.md)`/g))
        if (!m.padroes[s]?.some((p) => p.nome === nome)) e(t.arq, n, `template \`${s}/${nome}\` inexistente em template/`);
      const semId = linha.replace(ID, "ID");
      for (const rx of legado) if (rx.test(semId)) e(t.arq, n, `referência em prosa → use o id: …${semId.match(rx)[0]}…`);
      for (const [, grupo] of semId.matchAll(passoRx))
        for (const [, x] of grupo.matchAll(/`([a-z][a-z-]*)`/g)) {
          if (t.fl) { if (!t.fl.passos.some((p) => p.id === x)) e(t.arq, n, `passo \`${x}\` não é do fluxo ${t.skill}.${t.fl.fluxo} → use o id`); }
          else if (porSkill[t.skill]) { if (porSkill[t.skill].filter((f) => f.passos.some((p) => p.id === x)).length !== 1) e(t.arq, n, `passo \`${x}\` sem fluxo → use o id`); }
          else e(t.arq, n, `passo \`${x}\` fora de fluxo → use o id`);
        }
      for (const [, grupo] of semId.matchAll(fluxoRx))
        for (const [, x] of grupo.matchAll(/`([a-z][a-z-]*)`/g)) if (!m.fluxos[`${t.skill}.${x}`]) e(t.arq, n, `fluxo \`${x}\` não é da skill ${t.skill} → use o id`);
      for (const mi of semId.matchAll(/\bitens? \d+/g))
        if (/^[^.;]*?(\bd[ao] `?sa-|ID|\bd[ao] passo `)/.test(semId.slice(mi.index + mi[0].length, mi.index + mi[0].length + 70)))
          e(t.arq, n, `"${mi[0]}" de outro arquivo → use id ou âncora`);
      for (const f of ["em `fluxo/`", "abra-os pelo caminho", "abra pelo caminho", "ficam fora do projeto"]) if (linha.includes(f)) e(t.arq, n, `frase de localização "${f}"`);
      if (/`sa-[a-z]+\/[a-z-]+\/passos\/|`sa-[a-z]+\/regras\.md`/.test(linha)) e(t.arq, n, "caminho de fluxo/ em code-span → id do passo");
    });
  }
}

/** Erros "arquivo:linha: mensagem" da fonte. Lista vazia = pronta para compilar. */
export function validar(m) {
  const erros = [], rel = (f) => path.relative(m.fw, f).split(path.sep).join("/"), e = (f, n, msg) => erros.push(`${rel(f)}:${n}: ${msg}`);
  const porSkill = {};
  for (const fl of Object.values(m.fluxos)) (porSkill[fl.skill] ||= []).push(fl);
  conferirTravas(m, e);
  for (const fl of Object.values(m.fluxos)) {
    conferirDefinicao(m, fl, porSkill[fl.skill], e);
    conferirDesvios(m, fl, e);
    for (const x of fl.passos) conferirPasso(m, fl, x, e);
  }
  conferirTipos(m, e);
  const textos = textosDaFonte(m, porSkill, e);
  conferirPastaDoPlanejamento(m, rel, e);
  conferirReferencias(m, textos, porSkill, e);
  return [...new Set(erros)];  // o passo compartilhado repete os mesmos erros em cada fluxo
}

/** O "Pare se" que não diz nada: ausente não conta; vazio, "Nunca", "Sem condição própria" e afins, sim. */
export function pareSeVazio(corpo) {
  const sec = corpo.match(/^## Pare se\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  if (!sec) return false;
  const t = sec[1].replace(/^[-*]\s*/gm, "").trim().replace(/\s+/g, " ");
  return !t || /^(—|-|nada|nunca|sem condição própria|nenhuma condição própria|nenhum caso próprio( deste passo)?)\.?$/i.test(t) ||
    /^(nunca|sem condição própria|nenhuma condição própria|nenhum caso próprio)[:.,]/i.test(t) && !/\n/.test(sec[1].trim());
}
