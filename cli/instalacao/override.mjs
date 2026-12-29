// O override do projeto: os passos, os templates e as regras que o projeto troca, conferidos contra a fonte.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ehObjeto, vazio } from "../projeto/json.mjs";
import { FM, carregar, ler } from "./fonte.mjs";
import { realocarLinks } from "./links.mjs";
import { arqPasso, ehDir, existe, padraoFw, SKILLS_DO_PROJETO } from "./pastas.mjs";

function frente(texto, arquivo = "") {
  const m = texto.match(FM);
  try {
    return m ? JSON.parse(m[1]) : {};
  } catch (e) {
    throw new Error(`${arquivo}: front-matter inválido (${e.message})`);
  }
}

/** A `base` de uma cópia: o sha256 (12) do arquivo-fonte no framework, com o front-matter. */
export const sha12 = (arquivo) => createHash("sha256").update(fs.readFileSync(arquivo)).digest("hex").slice(0, 12);

const porPartes = (a, b) => {
  const x = a.split(path.sep), y = b.split(path.sep);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length - y.length;
};

const arquivosEm = (d) => fs.readdirSync(d, { recursive: true }).map((r) => path.join(d, r)).filter(existe);

/** O que o projeto mudou: {delta, padroes, avisos}. Recusa o override que o compilador e o agente não entenderiam: arquivo
 * órfão, operação desconhecida, trava liberada. `originais`: {nome do template em requisitos/: o template do toolkit}. */
export function override(projeto, fw, fluxos, originais = {}) {
  const delta = {}, padroes = [], avisos = [], erros = [];
  const rel = (f) => path.relative(projeto, f).split(path.sep).join("/");
  const lerFm = (f) => frente(ler(f), rel(f));
  const comBase = (f, original, rotulo) => {
    const b = lerFm(f).base;
    if (!b) erros.push(`${rel(f)}: sem \`base\` (crie a cópia pela setup: "customizar ${rotulo}")`);
    else if (b !== sha12(original)) avisos.push(`${rel(f)}: a base mudou desde a cópia (${b} → ${sha12(original)}): compare e funda à mão`);
  };
  const achados = [".sabia/fluxo", ".sabia/template"].filter((d) => ehDir(path.join(projeto, d))).flatMap((d) => arquivosEm(path.join(projeto, d)));
  const porFluxo = new Map();
  for (const f of achados.sort(porPartes)) {
    const r = path.relative(projeto, f).split(path.sep).slice(1);  // ["fluxo"|"template", ...]
    if (path.extname(f) !== ".md") erros.push(`${rel(f)}: só arquivos .md`);
    else if (r[0] === "template") {
      // requisitos/template-<tipo>.md vale sobre o template em vigor do tipo: o do toolkit que o desvia, ou o do Sabiá
      const doTk = r[1] === "requisitos" && r.length === 3 && Object.hasOwn(originais, r[2]);
      const original = doTk ? originais[r[2]] : path.join(fw, "template", ...r.slice(1));
      if (r.length !== 3 || !fs.existsSync(original)) erros.push(`${rel(f)}: não é template do Sabiá`);
      else {
        comBase(f, original, `template ${r[1]}/${r[2]}`);
        if (!doTk) padroes.push(`- template \`${r[1]}/${r[2]}\`: \`.sabia/template/${r[1]}/${r[2]}\` (no lugar do da skill)`);
      }
    } else {
      const q = r.length >= 4 ? r.slice(1, 3).join(".") : null;
      if (q === null || !Object.hasOwn(fluxos, q)) erros.push(`${rel(f)}: não é de um fluxo do Sabiá`);
      else porFluxo.set(q, [...(porFluxo.get(q) || []), [r.slice(3), f]]);
    }
  }
  for (const [q, arqs] of porFluxo) {
    const fl = fluxos[q], linhas = [], ids = fl.passos.map((x) => x.id), nomeMestre = `${fl.fluxo}.md`;
    const mestre = arqs.find(([r]) => r.length === 1 && r[0] === nomeMestre)?.[1];
    const ops = mestre ? lerFm(mestre) : {};
    const fora = Object.keys(ops).filter((k) => !["inserir", "remover", "liberar"].includes(k)).sort();
    if (fora.length) erros.push(`${q}: no ${nomeMestre} do projeto só valem inserir, remover e liberar (não ${fora.join(", ")})`);
    if (!vazio(ops.liberar)) erros.push(`${q}: nenhuma trava pode ser liberada (${ops.liberar})`);
    let ins = ops.inserir === undefined ? [] : ops.inserir, rem = ops.remover === undefined ? [] : ops.remover;
    if (!Array.isArray(ins) || !ins.every(ehObjeto) || !Array.isArray(rem)) {
      erros.push(`${q}: inserir é uma lista de {id, depois} e remover uma lista de ids`);
      ins = []; rem = [];
    }
    const removidos = new Set(rem);
    for (const r of rem) {
      const x = fl.passos.find((y) => y.id === r);
      if (!x || !x.removivel || !vazio(x.travas)) erros.push(`${q}: o passo ${r} não pode ser removido (só passo removivel e sem trava)`);
      else linhas.push(`- passo \`${r}\`: removido neste projeto`);
    }
    const novos = ins.map((o) => o.id), inseridos = new Map();
    for (const o of ins) {
      const i = o.id, depois = o.depois;
      if (typeof i !== "string" || !ID.test(i) || ids.includes(i) || novos.filter((n) => n === i).length > 1) erros.push(`${q}: inserir ${i}: id inválido, repetido ou que já existe no fluxo`);
      else if (i === "grafo") erros.push(`${q}: inserir ${i}: id reservado (o grafo gerado do fluxo)`);  // o compilador gera references/<fluxo>/grafo.md
      else if (!ids.includes(depois) && !novos.includes(depois) || removidos.has(depois) || depois === i) erros.push(`${q}: inserir ${i} depois de ${depois}: o 'depois' não existe (ou foi removido)`);
      else inseridos.set(i, depois);
    }
    const visto = new Set();
    for (const i of inseridos.keys()) {  // sem ciclo: seguindo os 'depois', chega-se a um passo do fluxo
      const cadeia = new Set();
      let k = i;
      while (inseridos.has(k) && !cadeia.has(k)) { cadeia.add(k); k = inseridos.get(k); }
      if (inseridos.has(k) && !visto.has(i)) {
        erros.push(`${q}: inserir em ciclo (${[...cadeia].sort().join(", ")})`);
        for (const c of cadeia) visto.add(c);
      }
    }
    for (const [r, f] of arqs) {
      if (r.length === 1 && r[0] === nomeMestre) continue;
      const pid = r.length === 2 && r[0] === "passos" ? r[1].replace(/\.md$/, "") : null;
      const caminho = `.sabia/fluxo/${fl.skill}/${fl.fluxo}/passos/${pid}.md`;
      if (pid === null) erros.push(`${rel(f)}: fora de passos/`);
      else if (removidos.has(pid)) erros.push(`${caminho}: o passo foi removido no ${nomeMestre} (apague a cópia ou não o remova)`);
      else if (/^## (Travas|Desvios)\b/m.test(ler(f))) erros.push(`${caminho}: \`## Travas\` e \`## Desvios\` são gerados (catálogo e prompt); tire do arquivo`);
      else if (ids.includes(pid)) {
        comBase(f, arqPasso(fl, pid), `${q}.${pid}`);
        linhas.push(`- passo \`${pid}\`: leia \`${caminho}\` (no lugar do da skill)`);
      } else if (inseridos.has(pid)) linhas.push(`- passo \`${pid}\` (inserido depois de \`${inseridos.get(pid)}\`): \`${caminho}\``);
      else erros.push(`${caminho}: não é passo de ${q} (passo novo → declare em \`inserir\` no ${nomeMestre})`);
    }
    const falta = [...inseridos.keys()].filter((i) => !existe(path.join(projeto, `.sabia/fluxo/${fl.skill}/${fl.fluxo}/passos/${i}.md`)));
    if (falta.length) erros.push(`${q}: inserido sem arquivo: ${falta.join(", ")}`);
    if (linhas.length) delta[q] = linhas;
  }
  if (erros.length) throw new Error(`override do projeto recusado (nada foi gravado):\n${erros.join("\n")}`);
  return { delta, padroes, avisos };
}

/** O template do Sabiá é citado como `<skill>/<nome>.md` ou `requisitos/template-<tipo>.md`; o resto é o caminho de um arquivo de toolkit. */
const ehTemplateDoSabia = (id) => /^[^/~.][^/]*\/[^/]+\.md$/.test(id) && !path.isAbsolute(id);

/** `sabia skills base <id>`: o id do passo (sa-x.f.p), o template (sa-x/nome.md, requisitos/template-<tipo>.md) ou o caminho do template de um toolkit. */
export function baseDe(id, framework, projeto) {
  const fw = framework ?? padraoFw(projeto), p = id.split(".");
  const fl = p.length === 3 && !id.includes("/") ? carregar(fw).fluxos[p.slice(0, 2).join(".")] : undefined;
  const f = fl ? arqPasso(fl, p[2]) : ehTemplateDoSabia(id) ? path.join(fw, "template", id) : path.resolve(projeto ?? ".", id);
  if (!existe(f)) throw new Error(`não existe no framework: ${id} (${f})`);
  return sha12(f);
}

/**
 * `sabia skills copiar <id>`: a cópia de um passo ou template para customizar, em .sabia/fluxo/<skill>/<fluxo>/passos/ ou
 * .sabia/template/: a `base` (o sha do original no framework) e o corpo compilado de .agents/skills/, com os links
 * realocados para a pasta da cópia (continuam relativos ao arquivo, como diz o aviso no topo). A cópia que já existe fica.
 * Devolve o caminho da cópia, relativo ao projeto.
 */
export function copiaDe(id, { projeto = ".", framework } = {}) {
  const raiz = path.resolve(projeto), base = baseDe(id, framework ?? padraoFw(raiz), raiz), p = id.split(".");
  const skills = path.join(raiz, SKILLS_DO_PROJETO);
  let origem, destino;
  if (p.length === 3 && !id.includes("/")) {
    origem = path.join(skills, p[0], "references", p[1], `${p[2]}.md`);
    destino = path.join(raiz, ".sabia/fluxo", p[0], p[1], "passos", `${p[2]}.md`);
  } else if (ehTemplateDoSabia(id)) {
    const [s, nome] = id.split("/");
    origem = s === "requisitos" ? path.join(skills, "sabia/references/template", id) : path.join(skills, s, "references/template", nome);
    destino = path.join(raiz, ".sabia/template", s, nome);
  } else {  // o template de um tipo, de um toolkit: vale sobre ele a cópia de requisitos/ com o mesmo nome
    origem = path.resolve(raiz, id);
    destino = path.join(raiz, ".sabia/template/requisitos", path.basename(origem));
  }
  const rel = path.relative(raiz, destino).split(path.sep).join("/");
  if (existe(destino)) throw new Error(`${rel} já existe: edite essa cópia (ou apague-a para copiar de novo)`);
  if (!existe(origem)) throw new Error(`falta ${path.relative(raiz, origem)} (rode na raiz: npx sabia atualizar)`);
  const corpo = realocarLinks(ler(origem), path.dirname(origem), path.dirname(destino)).replace(/^---\n[\s\S]*?\n---\n/, "");
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, `---\n${JSON.stringify({ base })}\n---\n${corpo}`);
  return rel;
}

export const ID = /^[a-z][a-z0-9-]*$/;
