// Compilador as-built do Sabiá: fluxo/ + template/ + skills/ (a fonte, no framework) → skills comuns (SKILL.md +
// references/) numa pasta de staging, uma por alvo.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ancoras, carregar, ler, LINHA_MARCADOR, LINK, MARCADOR, mdsDaArvore, resolverId, skillsDe } from "./fonte.mjs";
import { pareSeVazio, validar } from "./validar.mjs";
import { escreverSkill, tiposMd, travasMd } from "./escrever.mjs";
import { relativizar } from "./links.mjs";

/** Põe a LINHA_MARCADOR em todo arquivo compilado que cita o marcador: depois do resumo em itálico ou, sem ele, do H1. Os
 *  assets/ ficam de fora: são modelos que vão para o projeto. */
function explicarMarcador(staging) {
  const raiz = path.join(staging, "skills");
  for (const f of mdsDaArvore(raiz)) {
    if (path.relative(raiz, f).split(path.sep)[1] === "assets") continue;
    const t = ler(f);
    if (!t.includes(MARCADOR)) continue;
    const topo = t.match(/^_[^\n]*_\n\n/) ?? t.match(/^(?:---\n[\s\S]*?\n---\n)?\s*# [^\n]*\n+/);
    const n = topo?.[0].length ?? 0;
    fs.writeFileSync(f, `${t.slice(0, n)}${LINHA_MARCADOR}\n\n${t.slice(n)}`);
  }
}

/** Confere a saída: todo link para `base` resolve num arquivo do staging (e a âncora existe); nada do layout da fonte sobra. */
function conferirSaida(staging, base) {
  const erros = [];
  const raiz = path.join(staging, "skills");
  const cache = {};
  const andar = (dir) => fs.readdirSync(dir).flatMap((n) => (fs.statSync(path.join(dir, n)).isDirectory() ? andar(path.join(dir, n)) : n.endsWith(".md") ? [path.join(dir, n)] : []));
  for (const f of andar(raiz)) {
    const t = ler(f);
    const rel = path.relative(staging, f);
    t.split("\n").forEach((l, i) => {
      if (/~\/\.sabia\/(framework\/(skills|fluxo|template)|fluxo|template)\//.test(l)) erros.push(`${rel}:${i + 1}: caminho da fonte na saída`);
      for (const [, alvo] of l.matchAll(LINK)) {
        if (!alvo.startsWith(base + "/")) continue;
        const [cam, anc] = alvo.slice(base.length + 1).split("#");
        const arq = path.join(raiz, cam);
        if (!fs.existsSync(arq)) { erros.push(`${rel}:${i + 1}: link para ${cam} inexistente`); continue; }
        if (anc && !(cache[arq] ||= ancoras(ler(arq))).has(anc)) erros.push(`${rel}:${i + 1}: âncora #${anc} não existe em ${cam}`);
      }
    });
  }
  return erros;
}

/**
 * O texto que o agente lê, por fluxo, contado na saída compilada: o SKILL.md da skill dona, os passos do fluxo e, na
 * trilha, os mesmos dos fluxos chamados (`chama`), cada um uma vez. Também o "Pare se" que não diz nada na fonte. É a
 * régua da simplificação: só informa, nunca falha.
 */
export function medir(fw) {
  const m = carregar(fw), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-medir-")), base = ".agents/skills";
  try {
    compilar(fw, tmp, { base });
    const palavras = (f) => (fs.existsSync(f) ? (ler(f).match(/\S+/g) || []).length : 0);
    const skill = {}, proprio = {};
    for (const [id, fl] of Object.entries(m.fluxos)) {
      skill[fl.skill] ??= palavras(path.join(tmp, "skills", fl.skill, "SKILL.md"));
      proprio[id] = fl.passos.reduce((n, x) => n + palavras(path.join(tmp, "skills", fl.skill, "references", fl.fluxo, `${x.id}.md`)), 0);
    }
    const chamados = (id, vistos = new Set()) => {
      if (vistos.has(id) || !m.fluxos[id]) return vistos;
      vistos.add(id);
      for (const x of m.fluxos[id].passos) for (const c of [].concat(x.chama || [])) { const r = resolverId(m, c); if (r?.fl) chamados(`${r.fl.skill}.${r.fl.fluxo}`, vistos); }
      return vistos;
    };
    return Object.entries(m.fluxos).map(([id, fl]) => {
      const trilha = [...chamados(id)];
      return { fluxo: id, passos: fl.passos.length, palavras: skill[fl.skill] + proprio[id],
        trilha: trilha.length, palavras_trilha: [...new Set(trilha.map((t) => m.fluxos[t].skill))].reduce((n, s) => n + skill[s], 0) + trilha.reduce((n, t) => n + proprio[t], 0),
        pare_se_vazio: fl.passos.filter((x) => !x.de && pareSeVazio(x.corpo)).length };
    }).sort((a, b) => b.palavras_trilha - a.palavras_trilha);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/**
 * Compila o framework `fw` no `staging` (recriado do zero): staging/skills/<s>/… e, com `raiz`, plugin.json, mcp.json,
 * README.md e LICENSE. `base` é onde as skills ficam, como o agente o lê: no projeto, `.agents/skills` (relativo à raiz).
 */
export function compilar(fw, staging, { base, raiz = false, versao = null, relativo = false } = {}) {
  const m = carregar(fw);
  const erros = validar(m);
  if (erros.length) throw new Error(`a fonte do Sabiá tem ${erros.length} erro(s):\n${erros.slice(0, 40).join("\n")}`);
  fs.rmSync(staging, { recursive: true, force: true });
  const ctx = { fw, base, m, anexos: new Set() };
  for (const s of skillsDe(fw)) escreverSkill(m, s, path.join(staging, "skills", s), ctx, versao);
  for (const a of ctx.anexos) {
    const [dono, src] = a.split("\0");
    fs.mkdirSync(path.join(staging, "skills", dono, "assets"), { recursive: true });
    fs.copyFileSync(src, path.join(staging, "skills", dono, "assets", path.basename(src)));
  }
  if (Object.keys(m.tipos).length && fs.existsSync(path.join(staging, "skills/sabia"))) {
    fs.mkdirSync(path.join(staging, "skills/sabia/references"), { recursive: true });
    fs.writeFileSync(path.join(staging, "skills/sabia/references/tipos.md"), tiposMd(m, ctx));
  }
  if (Object.keys(m.travas).length && fs.existsSync(path.join(staging, "skills/sabia"))) {
    fs.mkdirSync(path.join(staging, "skills/sabia/references"), { recursive: true });
    fs.writeFileSync(path.join(staging, "skills/sabia/references/travas.md"), travasMd(m));
  }
  if (raiz) for (const f of ["plugin.json", "mcp.json", "README.md", "LICENSE"]) if (fs.existsSync(path.join(fw, f))) fs.copyFileSync(path.join(fw, f), path.join(staging, f));
  const ruins = conferirSaida(staging, base);
  if (ruins.length) throw new Error(`a skill compilada tem ${ruins.length} erro(s):\n${ruins.slice(0, 40).join("\n")}`);
  explicarMarcador(staging);
  if (relativo) relativizar(staging, base);
  return staging;
}
