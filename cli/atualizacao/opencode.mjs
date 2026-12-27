// O opencode.json da V1 do opencode no formato da V2: os MCPs em `mcp.servers` e as skills numa lista só.

const OAUTH = { clientId: "client_id", clientSecret: "client_secret", callbackPort: "callback_port", redirectUri: "redirect_uri" };
/** As skills dos toolkits, de quando moravam na pasta do usuário. */
const DO_USUARIO = "~/.sabia/toolkits/";

/** Um servidor MCP: `enabled` vira `disabled` (o ligado não precisa de nenhum), o `timeout` em número, os dois prazos dele, e o `oauth`, os
 *  nomes com `_`. O que já está na V2 vence. */
function servidor({ enabled, ...s }) {
  if (enabled === false && s.disabled === undefined) s.disabled = true;
  if (typeof s.timeout === "number") s.timeout = { catalog: s.timeout, execution: s.timeout };
  if (s.oauth && typeof s.oauth === "object") {
    const o = {};
    for (const [k, v] of Object.entries(s.oauth)) if (!(OAUTH[k] in s.oauth)) o[OAUTH[k] ?? k] = v;
    s.oauth = o;
  }
  return s;
}

/** Os servidores soltos em `mcp` vão para `mcp.servers`, onde o que já está vence. A entrada sem `type` (só o `enabled`) a V2 ignora: fica. */
function mcps(j) {
  const soltos = {};
  for (const [nome, x] of Object.entries(j.mcp ?? {})) if (typeof x?.type === "string") { soltos[nome] = x; delete j.mcp[nome]; }
  const juntos = { ...soltos, ...j.mcp?.servers };
  if (Object.keys(juntos).length) j.mcp.servers = Object.fromEntries(Object.entries(juntos).map(([n, x]) => [n, x && typeof x === "object" ? servidor(x) : x]));
}

function skills(j) {
  if (j.skills === undefined) return;
  const lista = (Array.isArray(j.skills) ? j.skills : [...(j.skills?.paths ?? []), ...(j.skills?.urls ?? [])]).filter((p) => typeof p !== "string" || !p.startsWith(DO_USUARIO));
  if (lista.length) j.skills = lista; else delete j.skills;
}

/** Converte o objeto do opencode.json, no lugar. → mudou */
export function paraV2(j) {
  const antes = JSON.stringify(j);
  mcps(j); skills(j);
  return JSON.stringify(j) !== antes;
}
