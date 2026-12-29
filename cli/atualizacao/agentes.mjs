// O agentes.json: as chaves que saíram e a versão do Sabiá.
import fs from "node:fs";
import path from "node:path";
import { unicos } from "../projeto/json.mjs";

const REMOVIDOS = ["sa-autopilot", "sa-pesquisador", "sa-revisor", "sa-verificador"];
const HERDA = "sa-desenvolvedor", DESCONTINUADAS_AGENTE = new Set(["permissao"]);
const tem = (o, k) => Object.hasOwn(o ?? {}, k);
/** O agentes.json no formato desta versão, sem perguntar: as chaves dos agentes que saíram passam ao sa-desenvolvedor
 *  (a do sa-autopilot sai), as chaves descontinuadas saem, o passos[].agente sai, a sigla da equipe vai a minúsculas e `sabia` vai à versão. → {cfg, linhas},
 *  com uma linha por mudança (vazia: nada muda). */
export function migrarCfg(cfg, versao) {
  const novo = structuredClone(cfg), linhas = [];
  if (novo.agentes && REMOVIDOS.some((n) => tem(novo.agentes, n))) {
    const saem = REMOVIDOS.filter((n) => tem(novo.agentes, n));
    novo.agentes = semRemovidos(novo.agentes);
    linhas.push(`agentes.${saem.join(", agentes.")}: ${saem.some((n) => n !== "sa-autopilot") ? `as skills e os MCPs passam ao agentes.${HERDA}` : "sai"} (o agente saiu na 3.0.2)`);
  }
  for (const [n, a] of Object.entries(novo.agentes ?? {}))
    for (const k of Object.keys(a ?? {}).filter((x) => DESCONTINUADAS_AGENTE.has(x))) { delete a[k]; linhas.push(`agentes.${n}.${k}: sai (descontinuada)`); }
  if (novo.elm && typeof novo.elm === "object" && tem(novo.elm, "regras")) { delete novo.elm.regras; linhas.push("elm.regras: sai (descontinuada)"); }
  const comAgente = (novo.passos ?? []).filter((p) => tem(p, "agente"));
  for (const p of comAgente) delete p.agente;
  if (comAgente.length) linhas.push(`passos: sai o agente de ${comAgente.map((p) => p.toolkit).join(", ")} (agente de toolkit saiu na 3.0.2)`);
  for (const e of Array.isArray(novo.equipes) ? novo.equipes : [])
    if (typeof e?.sigla === "string" && e.sigla !== e.sigla.toLowerCase()) { linhas.push(`equipes: sigla ${e.sigla} → ${e.sigla.toLowerCase()} (só em minúsculas)`); e.sigla = e.sigla.toLowerCase(); }
  if (tem(novo, "ids_com_sigla")) { delete novo.ids_com_sigla; linhas.push("ids_com_sigla: sai (todo id leva a sigla)"); }
  if (versao && novo.sabia !== undefined && novo.sabia !== versao) { linhas.push(`sabia: ${novo.sabia} → ${versao}`); novo.sabia = versao; }
  return { cfg: novo, linhas };
}

/** As skills e os MCPs das chaves dos agentes que saíram (sa-pesquisador, sa-revisor, sa-verificador) somam-se aos do
 *  sa-desenvolvedor; a do sa-autopilot é ignorada. */
function semRemovidos(agentes = {}) {
  const out = Object.fromEntries(Object.entries(agentes).filter(([n]) => !REMOVIDOS.includes(n)));
  for (const n of REMOVIDOS.filter((x) => x !== "sa-autopilot" && tem(agentes, x))) {
    const h = (out[HERDA] = { ...(out[HERDA] ?? {}) });
    for (const k of ["skills", "mcp"]) if ((agentes[n]?.[k] ?? []).length) h[k] = unicos([...(h[k] ?? []), ...agentes[n][k]]);
  }
  return out;
}

/** Os arquivos dos agentes que saíram, que o gerador não escreve mais. → [os apagados] */
export function apagarAgentes(raiz) {
  const arquivos = REMOVIDOS.flatMap((n) => [`.kiro/agents/${n}.json`, `.opencode/agents/${n}.md`]).filter((f) => fs.existsSync(path.join(raiz, f)));
  for (const f of arquivos) fs.rmSync(path.join(raiz, f));
  return arquivos;
}
