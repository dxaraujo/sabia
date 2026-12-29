// O agente no formato de cada ferramenta: o JSON do Kiro e o Markdown do opencode.
import path from "node:path";
import { ehObjeto, unicos } from "../projeto/json.mjs";
import { nomeSkill, SKILLS_DO_PROJETO } from "./pastas.mjs";

export const ALVOS = ["kiro", "opencode"];

/** .kiro/agents/<nome>.json: só nomes de capability em tools (os limites finos vão no prompt); subagent quando o agente
 *  lança a própria cópia. */
export function kiro(a) {
  const k = { name: a.name, description: a.description, prompt: a.prompt,
    tools: ["read", "write", "shell", ...(a.subagentes.length ? ["subagent"] : []), ...a.mcp.map((m) => `@${m.replace(/\/\*$/, "")}`)],
    resources: ["file://.kiro/steering/sabia.md", ...a.skills.map((s) => `skill://${SKILLS_DO_PROJETO}/${s}/SKILL.md`), ...a.skills_projeto],
    // os MCPs do Sabiá (gitlabpr, elm) ficam no .kiro/settings/mcp.json do projeto, gravado pelo npx sabia instalar
    includeMcpJson: true, includePowers: true };
  if (a.modelo) k.model = a.modelo;
  return k;
}

/** YAML do frontmatter: strings em JSON (escalar entre aspas válido em YAML), mapas aninhados. */
function yaml(d, ind = 0) {
  return Object.entries(d).flatMap(([k, v]) => {
    const chave = " ".repeat(ind) + JSON.stringify(k);
    if (ehObjeto(v)) return [`${chave}:`, ...yaml(v, ind + 2)];
    if (Array.isArray(v) && v.some(ehObjeto)) return [`${chave}:`, ...v.map((x) => `${" ".repeat(ind + 2)}- { ${Object.entries(x).map(([c, y]) => `${JSON.stringify(c)}: ${JSON.stringify(y)}`).join(", ")} }`)];
    if (Array.isArray(v)) return [`${chave}: [${v.map((x) => JSON.stringify(x)).join(", ")}]`];
    return [`${chave}: ${JSON.stringify(v)}`];
  });
}

/** .opencode/agents/<nome>.md: mode e o mínimo de permissions (subagent só para a própria cópia e os subagentes do
 *  projeto, e skill), com o prompt no corpo. No formato da V2, a última regra que casa vence: o `*` vem antes da exceção. */
export function opencode(a) {
  const regras = (action, geral, liberados) => [["*", geral], ...unicos(liberados).map((r) => [r, "allow"])].map(([resource, effect]) => ({ action, resource, effect }));
  const permissions = [...regras("subagent", "deny", a.subagentes),
    ...regras("skill", "deny", [...a.skills, ...a.skills_projeto.map(nomeSkill)]),
    ...regras("external_directory", "ask", ["~/.sabia/*"])];
  const fr = { description: a.description, mode: a.mode, ...(a.modelo ? { model: a.modelo } : {}), permissions };
  return `---\n${yaml(fr).join("\n")}\n---\n\n${a.prompt}`;
}

/** {caminho: conteúdo} de cada alvo. */
export function arquivos(agentes, projeto, alvos) {
  const out = {};
  for (const [nome, a] of Object.entries(agentes)) {
    if (alvos.includes("kiro")) out[path.join(projeto, ".kiro/agents", `${nome}.json`)] = `${JSON.stringify(kiro(a), null, 2)}\n`;
    if (alvos.includes("opencode")) out[path.join(projeto, ".opencode/agents", `${nome}.md`)] = opencode(a);
  }
  return out;
}
