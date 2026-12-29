// Gera os 2 agentes do Sabiá (sa-desenvolvedor e sa-especificador) a partir de skills/sa-setup/assets/agents (catalogo.json
// e prompts) do framework da versão instalada (o do pacote) e do .sabia/config/agentes.json do projeto, para cada alvo:
// kiro (.kiro/agents/<nome>.json, só nomes de capability em tools) e opencode (.opencode/agents/<nome>.md, com mode e a
// task só para a própria cópia). Pesquisa, revisão, verificação e a tarefa rodam numa cópia do agente, de contexto novo,
// com a skill do papel. Os limites finos são travas em texto no prompt; a proteção forte é a da branch base no GitLab.
// O agente dono de cada fluxo recebe no prompt só o que o projeto mudou (.sabia/fluxo/, .sabia/template/), e todo
// agente a regra de chamada entre fluxos. A skill do passo vai ao subagente da tarefa.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { elmDe, errosDeEquipes, lerEquipes } from "../projeto/equipes.mjs";
import { conferirComandos, errosDeRepositorios, tabelaDeRepositorios } from "../projeto/repositorios.mjs";
import { ehObjeto, unicos, vazio } from "../projeto/json.mjs";
import { AGENTES_DO_PAPEL, carregar, CATALOGO, ler } from "./fonte.mjs";
import { arquivoDe, assets, dentro, existe, nomeSkill, padraoFw, pastaDe } from "./pastas.mjs";
import { fonteToolkits, lerCatalogo, resolverPassos, textoFluxos, textoPassos } from "./passos-de-toolkit.mjs";
import { ALVOS, arquivos, kiro } from "./alvos.mjs";
import { override } from "./override.mjs";

export { AGENTES_DO_PAPEL };
const CHAVES = new Set(["alvos", "sabia", "formato_spec", "validar_spec", "produto", "branch_base", "equipes", "integracao", "repositorios", "prefixo_branch", "glossario", "adr", "elm", "toolkits", "passos", "agentes", "pasta_skills"]);
const CHAVES_AGENTE = new Set(["modelo", "mcp", "skills", "subagentes"]);
const PH = /\{\{([A-Z_]+)\}\}/g;
const CHAMADA = "Entre fluxos (colunas Chama e Saídas da tabela de cada fluxo no SKILL.md): chama **em linha** → rode você mesmo o"
  + " fluxo chamado e volte ao passo; chama **subagente** (e o passo ↳ subagente) → lance uma cópia de você com a skill do papel,"
  + " de contexto novo, com o pedido do passo, e continue com a resposta; o subagente nunca lança outro; sem a ferramenta de"
  + " subagente, siga o Pare se do passo: revisão e verificação do que você fez nunca são suas; **passa a** → este fluxo"
  + " termina: diga a próxima (o agente dono do outro fluxo) e pare.";
const pyLista = (xs) => `[${xs.map((x) => `'${x}'`).join(", ")}]`;
export const lista = (ps) => ps.map((x) => `\`${x}\``).join(", ");

/** O esquema fechado do agentes.json: chave fora dele nunca é ignorada em silêncio. Lança com todos os erros. */
export function validarCfg(cfg, catalogo) {
  const erros = [];
  const fora = Object.keys(cfg).filter((k) => !CHAVES.has(k)).sort();
  if (fora.length) erros.push(`chave fora do esquema ${pyLista(fora)}`);
  erros.push(...errosDeEquipes(cfg), ...errosDeRepositorios(cfg));
  if (!["kiro", "openspec"].includes(cfg.formato_spec ?? "kiro")) erros.push(`formato_spec '${cfg.formato_spec}': use kiro ou openspec`);
  if (cfg.pasta_skills !== undefined && cfg.pasta_skills !== "por-alvo") erros.push(`pasta_skills '${cfg.pasta_skills}': use "por-alvo" ou tire a chave (.agents/skills)`);
  const pb = cfg.prefixo_branch;
  if (pb !== undefined && pb !== null && !(typeof pb === "object" && !Array.isArray(pb) && Object.keys(pb).sort().join() === "bug,fatia,urgente" && Object.values(pb).every((v) => typeof v === "string")))
    erros.push('prefixo_branch: use {"fatia": "<prefixo>", "bug": "<prefixo>", "urgente": "<prefixo>"}, um prefixo por tipo (ex.: feature/, bugfix/ e hotfix/)');
  const validar = cfg.validar_spec ?? false;
  if (typeof validar !== "boolean") erros.push(`validar_spec '${validar}': use true ou false`);
  else if (validar && cfg.formato_spec !== "openspec") erros.push("validar_spec: só com formato_spec openspec (o Kiro não tem validador de spec em linha de comando)");
  const elm = cfg.elm ?? false;
  if (elm !== false && !(ehObjeto(elm) && Object.keys(elm).every((k) => ["pa", "bundle", "itens", "requisitos"].includes(k)) && ["itens", "requisitos"].every((k) => elm[k] === undefined || typeof elm[k] === "boolean")))
    erros.push('elm: false ou {"pa", "itens": true | false, "requisitos": true | false, "bundle"}');
  else if (ehObjeto(elm) && elm.itens === false && elm.requisitos === false) erros.push("elm: sem os itens de trabalho e sem os requisitos, use false");
  // o glossário é escolha do projeto: o GL do DOORS (só com ELM), um arquivo do repositório, ou nenhum
  const gl = cfg.glossario;
  if (gl === "doors") { if (!elmDe(cfg)?.requisitos) erros.push('glossario "doors": só com os requisitos no ELM (a chave elm); sem eles, use ".sabia/glossario.md" ou null'); }
  else if (gl !== undefined && gl !== null && !(typeof gl === "string" && gl.endsWith(".md") && !path.isAbsolute(gl) && !gl.split(/[\\/]/).includes("..")))
    erros.push(`glossario '${gl}': use "doors" (o GL do DOORS, com ELM), o arquivo do repositório (ex.: ".sabia/glossario.md") ou null`);
  for (const [n, a] of Object.entries(cfg.agentes ?? {})) {
    if (!Object.hasOwn(catalogo.agentes, n)) { erros.push(`agente desconhecido ${n}; use ${pyLista(Object.keys(catalogo.agentes))}`); continue; }
    const f = Object.keys(a ?? {}).filter((k) => !CHAVES_AGENTE.has(k)).sort();
    if (f.length) erros.push(`agentes.${n}: chave fora do esquema ${pyLista(f)}; use ${pyLista([...CHAVES_AGENTE].sort())}`);
  }
  if (erros.length) throw new Error(`agentes.json: ${erros.join("; ")}`);
}

/** O agente `nome` (sa-*), com as skills dos toolkits ligadas a ele e o que o projeto mudou nos fluxos dele. */
function agente(nome, catalogo, cfg, fw, { ext, fluxo = "" } = {}) {
  const mcpSabia = ["gitlabpr", ...(vazio(cfg.elm) ? [] : ["elm"])];
  const p = catalogo.agentes[nome], extra = cfg.agentes?.[nome] ?? {};
  ext ??= { skills: [], subagentes: [], passos: [] };
  const subsProjeto = [...(extra.subagentes ?? []), ...ext.subagentes];
  const subagentes = unicos([...p.subagentes, ...subsProjeto.map((s) => s.nome)]);
  const skillsProjeto = unicos([...(extra.skills ?? []), ...ext.skills]);
  const nomes = skillsProjeto.map(nomeSkill);
  let prompt = ler(path.join(assets(fw), "agents", `${nome}.md`));
  const trocar = (de, por) => { prompt = prompt.split(de).join(por); };
  trocar("{{SKILLS_EXTRAS}}", nomes.length ? `Skills do projeto ligadas a você: ${lista(nomes)} — carregue a do artefato antes de escrevê-lo.` : "");
  trocar("{{PASSOS}}", textoPassos(ext.passos));
  trocar("{{SUBAGENTES}}", subsProjeto.length ? `Subagentes do projeto: ${subsProjeto.map((s) => `\`${s.nome}\` (${s.para})`).join(", ")}` : "");
  prompt = [prompt.trimEnd(), ...[fluxo, CHAMADA].filter(Boolean)].join("\n\n");
  // glossário ou ADR "não há" (null): a linha do prompt que cita o caminho sai
  // o ADR sem a chave vai a .sabia/adr (o padrão); null = o projeto não usa
  const caminhos = { GLOSSARIO: cfg.glossario === "doors" ? "o GL do DOORS" : cfg.glossario, ADR: cfg.adr === undefined ? ".sabia/adr" : cfg.adr };
  prompt = prompt.split("\n").filter((l) => ![...l.matchAll(PH)].some((m) => Object.hasOwn(caminhos, m[1]) && vazio(caminhos[m[1]]))).join("\n");
  prompt = prompt.replace(PH, (t, n) => (Object.hasOwn(caminhos, n) ? caminhos[n] : t));
  prompt = `${prompt.replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
  return { name: nome, description: p.descricao, mode: p.mode, capacidade: p.capacidade, prompt,
    mcp: unicos([...mcpSabia, ...(extra.mcp ?? [])]), skills: p.skills, skills_projeto: skillsProjeto, subagentes, modelo: extra.modelo };
}

/** Marcador que sobrou no prompt e, no Kiro, caminho dos resources que não existe ou é absoluto. */
export function problemas(a, projeto, caminhos = true) {
  const out = unicos(a.prompt.match(/\{\{[A-Z_]+\}\}/g) ?? []).sort().map((m) => `${a.name}: sobrou ${m}`);
  for (const r of caminhos ? kiro(a).resources : []) {
    const caminho = r.split("://").slice(1).join("://");
    if (caminho.startsWith("/") || caminho.startsWith("\\") || /^[A-Za-z]:/.test(caminho) || caminho.includes("\\") || caminho.includes("$")) {
      out.push(`${a.name}: caminho absoluto ou com variável: ${r}`);
      continue;
    }
    const alvo = caminho.startsWith("~/") ? path.join(os.homedir(), caminho.slice(2)) : path.join(projeto, caminho);
    // o steering é gravado pela setup no mesmo passo, depois do "ok" ao resumo
    if (!caminho.includes("*") && r !== "file://.kiro/steering/sabia.md" && !existe(alvo)) out.push(`${a.name}: não existe: ${r}`);
  }
  return out;
}

/** Tabela markdown do que cada agente recebeu. */
export function resumo(agentes) {
  const cel = (xs) => lista(xs) || "➖";
  const linhas = ["| Agente | Mode | Capacidade | Skills do Sabiá | Skills do projeto | MCP | Subagentes |", "|---|---|---|---|---|---|---|"];
  for (const a of Object.values(agentes)) {
    linhas.push(`| **${a.name}** | ${a.mode} | ${a.capacidade} | ${cel(a.skills)} | ${cel(a.skills_projeto.map(nomeSkill))} | ${cel(a.mcp)} | ${cel(a.subagentes)} |`);
  }
  return `${linhas.join("\n")}\n`;
}

/** A tabela da seção Equipes do sabia.md, do `equipes` do agentes.json. */
export function tabelaDeEquipes(cfg) {
  const linha = (cs) => `| ${cs.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`;
  return [linha(["Sigla", "Equipe", "Pasta (`<planejamento>`)", "Branch base", "Id"]), "|---|---|---|---|---|",
    ...lerEquipes(cfg).equipes.map((e) => linha([`\`${e.sigla}\``, e.nome, `\`${e.planejamento}\``, `\`${e.branch_base}\``, `\`${e.sigla}-ft-nnn\``]))];
}

/** Seções e linhas de tabela do modelo que faltam (ou sobram) no .sabia/sabia.md do projeto. */
export function conferirSabiaMd(projeto, fw) {
  const f = path.join(projeto, ".sabia", "sabia.md");
  if (!existe(f) || !ler(f).startsWith("---\ninclusion: always")) return [];  // sem o front-matter do modelo: não foi montado pela setup
  const livres = new Set(["Equipes", "Repositórios", "ELM", "Desvios de toolkit", "Tipos com skill de toolkit", "Regras aprendidas"]);
  const rotulos = (texto) => {
    let sec = null;
    const out = new Set();
    for (const linha of texto.split(/\r\n|\n|\r/)) {
      if (linha.startsWith("## ")) { sec = linha.slice(3).trim(); out.add(`## ${sec}`); continue; }
      const m = linha.match(/^\|\s*([^|]+?)\s*\|/);
      if (!livres.has(sec) && m && ![...m[1]].every((c) => "-: ".includes(c)) && !m[1].includes("<")) out.add(`${sec} › ${m[1]}`);
    }
    return out;
  };
  // a Situação só existe no projeto do zero, até o esqueleto chegar, a Toolkits só com um tipo sem toolkit e a Repositórios
  // só com mais de um: a falta delas não é desvio do modelo
  const opcionais = new Set(["Projeto › Situação", "Projeto › Toolkits", "## Repositórios"]);
  const modelo = new Set([...rotulos(ler(path.join(assets(fw), "steering", "sabia.md")))].filter((x) => !opcionais.has(x))), atual = rotulos(ler(f));
  for (const x of opcionais) atual.delete(x);
  const dif = (a, b) => [...a].filter((x) => !b.has(x)).sort();
  return [["sem estas linhas do", dif(modelo, atual)], ["com linhas que não estão no", dif(atual, modelo)]].filter(([, x]) => x.length)
    .map(([o, x]) => `.sabia/sabia.md ${o} modelo (assets/steering/sabia.md): ${x.join(", ")}; monte o arquivo pelo modelo`);
}

/** {agentes, avisos, tabelaTipos}: os 2 agentes, no formato interno que kiro() e opencode() traduzem. */
export function gerar(projeto, cfg, framework) {
  const fw = framework ?? padraoFw(projeto);
  if (!existe(path.join(fw, CATALOGO))) throw new Error(`${fw} não tem o Sabiá: na raiz do projeto, rode \`npx sabia instalar\`, ou passe --framework`);
  const catalogo = lerCatalogo(fw);
  validarCfg(cfg, catalogo);
  const { fluxos } = carregar(fw);
  if (!Object.keys(fluxos).length) throw new Error(`${fw} não tem os fluxos (fluxo/ ausente ou sem definições de fluxo): na raiz do projeto, rode \`npx sabia instalar\`, ou passe --framework`);
  const tk = fonteToolkits(projeto, cfg, fw, fluxos);
  const { delta, padroes, avisos } = override(projeto, fw, fluxos, tk.originais);
  avisos.push(...tk.avisos);
  const plugin = path.join(fw, "plugin.json");
  if (cfg.sabia && fs.existsSync(plugin)) {
    const instalado = JSON.parse(ler(plugin)).version;
    if (instalado !== cfg.sabia) avisos.push(`o projeto foi configurado com o Sabiá ${cfg.sabia} e o seu é o ${instalado}: atualize um dos dois`);
  }
  const { porAgente } = resolverPassos(projeto, cfg, fluxos, catalogo);
  for (const [n, t] of Object.entries(tk.porAgente)) (porAgente[n] ??= { skills: [], subagentes: [], passos: [] }).skills.push(...t.skills);  // a skill do tipo vai ao dono do passo de desvio do tipo
  const agentes = {};
  for (const n of Object.keys(catalogo.agentes))
    agentes[n] = agente(n, catalogo, cfg, fw, { ext: porAgente[n], fluxo: [textoFluxos(n, fluxos, delta, padroes, catalogo), ...(tk.porAgente[n]?.linhas ?? [])].filter(Boolean).join("\n\n") });
  return { agentes, avisos, tabelaTipos: tk.tabela };
}

const PREFIXO_TK = ".sabia/toolkits/";

/** As pastas que o opencode varre atrás das skills de cada toolkit (a chave `skills` do opencode.json): só as que não
 * estão em .agents/skills/, que ele lê sozinho (o toolkit escrito no projeto, com a skill na própria pasta). */
export function pastasDeSkills(projeto, cfg) {
  const out = [];
  for (const [nome, t] of Object.entries(cfg.toolkits ?? {})) {
    const [pasta, real] = pastaDe(projeto, nome, t), f = path.join(real, "toolkit.json");
    if (!existe(f)) continue;
    for (const s of JSON.parse(ler(f)).skills ?? []) {
      if (arquivoDe(projeto, pasta, real, dentro(s.caminho, nome))[0].startsWith(".agents/")) continue;  // na pasta do projeto: o opencode já a lê
      const pai = path.posix.dirname(path.posix.dirname(dentro(s.caminho, nome)));
      const p = pai === "." ? pasta : `${pasta}/${pai}`;
      if (!out.includes(p)) out.push(p);
    }
  }
  return out;
}

/** O opencode.json com as pastas dos toolkits na chave `skills` (as de fora do Sabiá ficam). {arquivos: {caminho: conteúdo}, avisos}. */
export function skillsDoOpencode(projeto, cfg) {
  const f = path.join(projeto, "opencode.json"), avisos = [], arquivos = {};
  const pastas = pastasDeSkills(projeto, cfg);
  if (!existe(f) && existe(path.join(projeto, "opencode.jsonc"))) {
    if (pastas.length) avisos.push(`opencode.jsonc: acrescente à chave "skills" ${pastas.map((p) => `"${p}"`).join(", ")} (o Sabiá não reescreve JSONC)`);
  } else {
    let j = {};
    if (existe(f)) try { j = JSON.parse(ler(f)); } catch (e) { throw new Error(`opencode.json: ${e.message}`); }
    const atuais = j.skills ?? [];
    if (!Array.isArray(atuais)) throw new Error("opencode.json: a chave skills tem de ser uma lista (rode npx sabia atualizar)");
    const fora = atuais.filter((p) => typeof p !== "string" || !p.startsWith(PREFIXO_TK));
    const lista = [...fora.filter((p) => !pastas.includes(p)), ...pastas];
    const novo = { ...(existe(f) ? {} : { $schema: "https://opencode.ai/config.json" }), ...j };
    if (lista.length) novo.skills = lista; else delete novo.skills;
    if (JSON.stringify(novo) !== JSON.stringify(j) && (existe(f) || lista.length)) arquivos[f] = `${JSON.stringify(novo, null, 2)}\n`;
  }
  return { arquivos, avisos };
}

/** Gera (e, com `gravar`, escreve) os agentes do projeto; devolve o texto do relatório, o resultado e os arquivos tocados. */
export function gerarProjeto({ projeto = ".", config, alvo, framework, gravar = false } = {}) {
  const raiz = path.resolve(projeto);
  let cfg;
  try {
    cfg = JSON.parse(ler(config ?? path.join(raiz, ".sabia/config/agentes.json")));
  } catch (e) {
    throw new Error(`agentes.json: ${e.message}`);
  }
  const alvos = alvo ? alvo.split(",") : cfg.alvos ?? ["kiro"];
  const fora = alvos.filter((a) => !ALVOS.includes(a)).sort();
  if (fora.length) throw new Error(`alvo desconhecido ${pyLista(fora)}; use ${ALVOS.join(", ")}`);
  const r = gerar(raiz, cfg, framework);
  const erros = Object.values(r.agentes).flatMap((a) => problemas(a, raiz, alvos.includes("kiro")));
  if (erros.length) throw new Error(erros.join("\n"));
  const linhas = [];
  for (const [f, novo] of Object.entries(arquivos(r.agentes, raiz, alvos))) {
    const antigo = existe(f) ? ler(f) : null;
    if (novo === antigo) continue;
    if (!gravar) { linhas.push(`${antigo === null ? "novo" : "alterado"} ${f}`); continue; }
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, novo);
    linhas.push(`gravado ${f}`);
  }
  if (alvos.includes("opencode")) {
    const oc = skillsDoOpencode(raiz, cfg);
    r.avisos.push(...oc.avisos);
    for (const [f, novo] of Object.entries(oc.arquivos)) {
      if (!gravar) { linhas.push(`${existe(f) ? "alterado" : "novo"} ${f}`); continue; }
      fs.writeFileSync(f, novo);
      linhas.push(`gravado ${f}`);
    }
  }
  if (gravar) r.avisos.push(...conferirSabiaMd(raiz, framework ?? padraoFw(raiz)));  // o sabia.md já foi gravado: a conferência é contra o do disco
  const repos = tabelaDeRepositorios(cfg), md = path.join(raiz, ".sabia", "sabia.md");
  if (gravar && existe(md) && (repos.length > 0) !== /^## Repositórios\s*$/m.test(ler(md))) r.avisos.push(repos.length ? ".sabia/sabia.md sem a seção Repositórios: monte-a pelo modelo, com a tabela abaixo" : ".sabia/sabia.md com a seção Repositórios, e o projeto tem um repositório só: tire-a");
  if (gravar && existe(md)) r.avisos.push(...conferirComandos(ler(md), cfg));
  const texto = [...linhas, "", resumo(r.agentes).trimEnd(),
    "", "Equipes (seção do sabia.md):", ...tabelaDeEquipes(cfg),
    ...(repos.length ? ["", "Repositórios (seção do sabia.md):", ...repos] : []),
    ...(r.tabelaTipos.length ? ["", "Tipos com skill de toolkit (seção do sabia.md):", ...r.tabelaTipos] : []),
    ...r.avisos.map((a) => `aviso: ${a}`)].join("\n");
  return { ...r, texto, tocados: linhas };
}
