// `sabia rota`: por que um arquivo, um fluxo ou o mapa resolve para onde resolve.
import fs from "node:fs";
import path from "node:path";
import { curto } from "../instalacao/copias.mjs";
import { frameworkDoProjeto } from "../projeto/framework.mjs";
import { lerRepositorios, noRepositorio } from "../projeto/repositorios.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { lerJsonOu } from "../projeto/json.mjs";
import { passosDoFluxo } from "../situacao/loop.mjs";
import { colunas, ctx } from "./contexto.mjs";
import { pastaNoProjeto } from "./toolkits/copias.mjs";
import { carregar } from "../instalacao/fonte.mjs";
import { grafoAscii, LEGENDA, temDesvio } from "../instalacao/grafo.mjs";
import { ganchoDe } from "../instalacao/passos-de-toolkit.mjs";
import { SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";
import { cfgDe } from "../projeto/equipes.mjs";

/** Glob do `passo.arquivos`: `**` atravessa `/`; `*` e `?` não. */
export function casaGlob(glob, arquivo) {
  const rx = glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*\*|\*|\?/g, (t) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*", "?": "[^/]" })[t]);
  return new RegExp(`^${rx}$`).test(arquivo);
}

/** Framework do projeto (ou --framework), projeto (ou --projeto) e os desvios ligados nele, como o gerador os resolve. */
function contextoRota(opcoes) {
  const projeto = path.resolve(opcoes.projeto || process.cwd());
  const fw = opcoes.framework ? path.resolve(opcoes.framework) : frameworkDoProjeto(projeto);
  if (!fs.existsSync(path.join(fw, "fluxo"))) throw new Error(`${curto(fw)} não tem fluxo/: rode \`npx sabia instalar\` na raiz do projeto ou passe --framework`);
  const cfg = lerJsonOu(path.join(projeto, ".sabia", "config", "agentes.json"), {});
  const m = carregar(fw);
  const dirTk = (nome) => path.resolve(projeto, cfg.toolkits?.[nome]?.pasta ?? pastaNoProjeto(nome));
  // os tipos dos toolkits do projeto viram o desvio por tipo: a skill do toolkit, com o fluxo do tipo, se o traz
  const tipos = [];
  for (const nome of Object.keys(cfg.toolkits || {})) {
    const man = lerJsonOu(path.join(dirTk(nome), "toolkit.json"), null);
    if (!man) continue;
    for (const [sigla, q] of Object.entries(man.tipos || {})) {
      if (typeof q?.skill !== "string") { tipos.push({ sigla, fluxo: "(inválido: o tipo no toolkit.json precisa de {\"skill\"}; o gerador recusa)", toolkit: nome, versao: man.versao }); continue; }
      const sk = path.basename(path.dirname(q.skill));
      tipos.push({ sigla, fluxo: q.fluxo ? `skill ${sk} (${q.fluxo})` : `skill ${sk}`, toolkit: nome, versao: man.versao });
    }
  }
  const desvios = (cfg.passos || []).flatMap((e) => {
    const dir = dirTk(e.toolkit);
    const man = lerJsonOu(path.join(dir, "toolkit.json"), null);
    const ext = man?.skills?.find((x) => x.caminho === e.skill && x.passo)?.passo;
    if (!ext) { ctx.log(`aviso: toolkit ${e.toolkit} sem passo em ${e.skill} (${curto(dir)})`); return []; }
    if (!ext.passo) {
      ctx.log(`aviso: toolkit ${e.toolkit}: o passo de ${e.skill} não tem o id: use o id do passo (passo.passo)`
        + ` e reinstale o toolkit (\`sabia toolkits atualizar ${e.toolkit}\`) — ignorado`);
      return [];
    }
    // como o gancho() do gerador: só passo do framework com "desvio": true (senão o gerador recusa e o prompt não o tem)
    const g = ganchoDe(m, ext), passo = g?.x.desvio ? g.id : null;
    if (!passo) {
      ctx.log(`aviso: toolkit ${e.toolkit}: o passo ${ext.passo} não aceita desvio de toolkit (o gerador recusa) — ignorado`);
      return [];
    }
    return [{ toolkit: e.toolkit, versao: man.versao, passo, para: ext.para, arquivos: ext.arquivos || [],
      agente: null, skill: path.basename(path.dirname(e.skill)), skills: [path.basename(path.dirname(e.skill))] }];
  });
  return { fw, projeto, m, versao: lerJsonOu(path.join(fw, "plugin.json"), {}).version || "?", desvios, tipos };
}

/** Os passos do fluxo `q` na ordem, com o que o projeto mudou: origem sabia | projeto (corpo trocado) | inserido | removido. */
function resolverFluxo(c, q) {
  const r = passosDoFluxo(c.m, c.projeto, q, (a) => ctx.log(`aviso: ${a}`));
  if (!r) throw new Error(`fluxo ${q} não existe em ${curto(c.fw)} (use skill.fluxo, ex.: sa-desenvolver.codificar)`);
  return r;
}

const travasDe = (fl, x) => [...new Set([...(fl.d.travas_gerais || []), ...(x?.travas || [])])].join(", ") || "—";

/** A tarefa `id` do tasks.md (`1`, `2.1`; `T-2` também): o texto do bloco dela (a linha e as de baixo, mais
 * recuadas) e o que ela cita entre crases, sem espaço (os arquivos, classes e métodos). */
export function lerTarefa(arquivo, id) {
  if (!fs.existsSync(arquivo)) throw new Error(`${arquivo} não existe`);
  const norm = (t) => t.replace(/^T-?/i, "").split(".").map(Number).join(".");
  const linhas = lerTexto(arquivo).split("\n");
  let achado;
  const i = linhas.findIndex((l) => (achado = l.match(/^\s*- \[.\]\*? (\d+(?:\.\d+)*)\.? /)) && norm(achado[1]) === norm(id));
  if (i < 0) throw new Error(`${arquivo}: não há a tarefa ${id} (use o número dela, ex.: #2 ou #2.1)`);
  let fim = i + 1;
  // linha em branco entre as subtarefas não fecha o bloco; fecha a primeira linha com recuo igual ou menor
  for (let k = i + 1; k < linhas.length; k++) {
    const r = linhas[k].search(/\S/);
    if (r < 0) continue;
    if (r <= linhas[i].search(/\S/)) break;
    fim = k + 1;
  }
  const texto = linhas.slice(i, fim).filter((l) => l.trim()).map((l) => l.trim().replace(/^- (?:\[.\]\*? )?/, "")).join(" · ");
  return { id: achado[1], texto, arquivos: [...new Set([...texto.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]))] };
}

/** O arquivo que o agente lê para o passo do Sabiá: o compilado em .agents/skills/ do projeto; sem ele, o da fonte. */
const arqDoPasso = (c, fl, x) => {
  const rel = `${SKILLS_DO_PROJETO}/${fl.skill}/references/${fl.fluxo}/${x.id}.md`;
  return fs.existsSync(path.join(c.projeto, rel)) ? rel : curto(x.arq);
};

/** `sabia rota <arquivo>` (ou `<tasks.md>#<tarefa>`, pelos arquivos que ela cita): o passo com gancho cujo desvio
 * casa, o dono, o toolkit, o motivo e as travas. */
export function rota(arquivo, opcoes = {}) {
  const c = contextoRota(opcoes);
  const t = arquivo.match(/^(.+\.md)#(.+)$/), tarefa = t && lerTarefa(t[1], t[2]);
  const relativo = (a, base) => {
    const r = path.relative(c.projeto, path.resolve(base, a));
    return (r.startsWith("..") ? a : r).split(path.sep).join("/");  // fora do projeto: o caminho como veio
  };
  // a tarefa cita os arquivos como no repositório: relativos à raiz do projeto
  const alvos = tarefa ? tarefa.arquivos.map((a) => relativo(a, c.projeto)) : [relativo(arquivo, process.cwd())];
  const ganchos = Object.entries(c.m.fluxos).flatMap(([q, fl]) => fl.passos.filter((x) => x.desvio).map((x) => `${q}.${x.id}`));
  // o arquivo de outro repositório casa também visto da raiz dele: o glob do toolkit é escrito para ela
  let repos = [];
  try { repos = lerRepositorios(cfgDe(c.projeto) ?? {}, c.projeto); } catch { /* sem repositórios legíveis, vale o caminho do projeto */ }
  alvos.push(...alvos.flatMap((a) => noRepositorio(repos, path.resolve(c.projeto, a))?.caminho ?? []));
  let casou = null;
  achar: for (const d of c.desvios) for (const a of alvos) { const g = d.arquivos.find((x) => casaGlob(x, a)); if (g) { casou = { d, g, a }; break achar; } }
  // sem casar: o passo dos desvios por arquivo do projeto (o de código), senão o primeiro gancho do framework
  const pid = casou?.d.passo || c.desvios.find((d) => d.arquivos.length)?.passo || ganchos[0];
  if (!pid) throw new Error(`${curto(c.fw)} não tem passo com desvio de toolkit`);
  const { fl, passos } = resolverFluxo(c, pid.split(".").slice(0, 2).join("."));
  const x = passos.find((y) => y.id === pid.split(".")[2]);
  if (!x) throw new Error(`o desvio aponta para ${pid}, que não é passo do Sabiá instalado`);
  const agentes = [`.opencode/agents/${fl.d.dono}.md`, `.kiro/agents/${fl.d.dono}.json`].filter((f) => fs.existsSync(path.join(c.projeto, f)));
  const linhas = [
    ...(tarefa ? [["tarefa", tarefa.id, tarefa.texto]] : []),
    ["passo", pid, x.origem === "projeto" ? `${path.relative(c.projeto, x.arq).split(path.sep).join("/")} (projeto)` : `${arqDoPasso(c, fl, x)} (Sabiá ${c.versao})`],
    ["dono", fl.d.dono, agentes.join(", ") || "agente não gerado neste projeto"],
  ];
  if (casou) linhas.push(["desvio", casou.d.agente || `skill ${casou.d.skill}`, `toolkit ${casou.d.toolkit} ${casou.d.versao}`],
    ["motivo", `casou ${casou.g}${tarefa ? ` em ${casou.a}` : ""}`], ["skills", [fl.skill, ...casou.d.skills].join(", ")]);
  else {
    linhas.push(["desvio", "— fluxo padrão", "nenhum padrão casou"]);
    for (const d of c.desvios.filter((y) => y.passo === pid)) linhas.push(["pelo texto", `"${d.para}" → ${d.agente || `skill ${d.skill}`}`, "o modelo decide pela tarefa"]);
  }
  linhas.push(["travas", travasDe(fl, x)]);
  return colunas(linhas);
}

const sid = (t) => t.replace(/[^A-Za-z0-9_]/g, "_");

const rotulo = (t) => t.replace(/[;:]/g, ",").replace(/[`"#]/g, "");

/** `sabia rota --fluxo <skill.fluxo>`: a tabela resolvida (com o que o projeto mudou), o grafo ASCII e o diagrama de estados. */
export function rotaFluxo(q, opcoes = {}) {
  const c = contextoRota(opcoes);
  const r = resolverFluxo(c, q), { fl } = r;
  const desvios = c.desvios.filter((d) => d.passo?.startsWith(`${r.q}.`));
  // desvio por tipo: o tipo que o passo cria tem skill de toolkit no projeto
  const porTipo = (x) => c.tipos.filter((t) => x.tipos?.includes(t.sigla));
  const origem = (x) => ({ sabia: "Sabiá", projeto: `projeto${x.base ? ` (base ${x.base})` : ""}`,
    inserido: `projeto, inserido depois de ${x.depois}`, removido: "removido no projeto" })[x.origem];
  let n = 0;
  const tabela = [["#", "passo", "origem", "chama", "travas", "saídas"], ...r.passos.map((x) => [
    x.origem === "removido" ? "-" : String(++n), x.id + (temDesvio(x) ? " ⇢" : ""), origem(x), [].concat(x.chama || []).join(", ") || "—",
    (x.travas || []).join(", ") || "—", Object.entries(x.saidas || {}).map(([k, v]) => `${k} → ${v.replace(/^→ /, "passa a ")}`).join("; ") || "—"])];
  const cab = [["fluxo", r.q, `dono ${fl.d.dono}`, `Sabiá ${c.versao}`], ["travas", (fl.d.travas_gerais || []).join(", ") || "—"],
    ...desvios.map((d) => ["desvio ⇢", `${d.passo.split(".")[2]}: ${d.arquivos.join(", ") || `"${d.para}"`}`, `→ ${d.agente || `skill ${d.skill}`}`, `toolkit ${d.toolkit} ${d.versao}`]),
    ...r.passos.flatMap((x) => porTipo(x).map((t) => ["tipo ⇢", `${x.id}: ${t.sigla}`, `→ ${t.fluxo}`, `toolkit ${t.toolkit} ${t.versao}`]))];

  const out = ["stateDiagram-v2"], declarados = new Set();
  const estado = (id, nome = id) => {
    const s = sid(id);
    if (s !== nome && !declarados.has(s)) { declarados.add(s); out.push(`  state "${nome}" as ${s}`); }
    return s;
  };
  const ativos = r.passos.filter((x) => x.origem !== "removido");
  ativos.forEach((x, i) => {
    const a = estado(x.id), prox = ativos[i + 1];
    if (!i) out.push(`  [*] --> ${a}`);
    for (const [cond, dest] of Object.entries(x.saidas || {})) {
      if (dest === "fim") out.push(`  ${a} --> [*]: ${rotulo(cond)}`);
      else if (dest.startsWith("→ ")) { const q2 = dest.slice(2).trim(); out.push(`  ${a} --> ${estado(`x_${q2}`, q2)}: ${rotulo(cond)} (passagem)`); }
      else if (ativos.some((y) => y.id === dest)) out.push(`  ${a} --> ${estado(dest)}: ${rotulo(cond)}`);
    }
    out.push(prox ? `  ${a} --> ${estado(prox.id)}${prox.origem === "inserido" ? ": projeto (inserido)" : ""}` : `  ${a} --> [*]`);
    const nota = [x.chama && `chama ${[].concat(x.chama).join(", ")}`, x.origem === "projeto" && `corpo do projeto${x.base ? ` (base ${x.base})` : ""}`,
      x.desvio && desvios.length && `desvio ⇢ ${desvios.filter((d) => d.passo === `${r.q}.${x.id}`).map((d) => d.agente || d.skill).join(", ")}`,
      ...porTipo(x).map((t) => `tipo ${t.sigla} ⇢ ${t.fluxo}`)].filter(Boolean);
    if (nota.length) out.push(`  note right of ${a}: ${rotulo(nota.join(" · "))}`);
  });
  const notas = (x) => [x.origem !== "sabia" && `origem: ${origem(x)}`,
    ...desvios.filter((d) => d.passo === `${r.q}.${x.id}`).map((d) => `⇢ desvio → ${d.agente || `skill ${d.skill}`} (toolkit ${d.toolkit} ${d.versao})`),
    ...porTipo(x).map((t) => `⇢ tipo ${t.sigla} → ${t.fluxo} (toolkit ${t.toolkit} ${t.versao})`)].filter(Boolean);
  return [colunas(cab), "", colunas(tabela), "", grafoAscii(fl, ativos, { notas }), "", LEGENDA, "", "```mermaid", ...out, "```"].join("\n");
}

/** `sabia rota --mapa`: as arestas entre fluxos de todo o framework (chama e passagens), em Mermaid. */
export function rotaMapa(opcoes = {}) {
  const c = contextoRota(opcoes);
  const out = ["flowchart LR"], nos = new Set(), vistas = new Set();
  const no = (q) => { const s = sid(q); if (!nos.has(s)) { nos.add(s); out.push(`  ${s}["${q}"]`); } return s; };
  for (const [q, fl] of Object.entries(c.m.fluxos))
    for (const x of fl.passos) {
      const arestas = [...[].concat(x.chama || []).map((d) => [d, "-->"]),
        ...Object.values(x.saidas || {}).filter((d) => d.startsWith("→ ")).map((d) => [d.slice(2).trim(), "-.->"])];
      for (const [d, seta] of arestas) {
        const q2 = d.split(".").slice(0, 2).join(".");
        if (vistas.has(`${q} ${seta} ${q2} ${x.id}`)) continue;
        vistas.add(`${q} ${seta} ${q2} ${x.id}`);
        out.push(`  ${no(q)} ${seta}|${x.id}| ${no(q2)}`);
      }
    }
  return [`Fluxos do Sabiá ${c.versao}: --> chama (volta ao passo) · -.-> passagem (o fluxo termina e segue no outro); rótulo = passo de origem`,
    "", "```mermaid", ...out, "```"].join("\n");
}
