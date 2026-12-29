// Os MCPs no arquivo de cada ferramenta: pôr, atualizar e tirar só os do Sabiá, sem mexer no que a pessoa escreveu.
import fs from "node:fs";
import path from "node:path";
import { paraV2 } from "../atualizacao/opencode.mjs";
import { comFimDeLinha } from "../projeto/texto.mjs";

export function servidoresMcp(fw) {
  const f = path.join(fw, "mcp.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).mcpServers ?? {} : {};
}

/** JSONC → JSON: sem os comentários e as vírgulas finais (as strings ficam como estão). */
const semComentarios = (t) => t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s || "").replace(/,(\s*[}\]])/g, "$1");

const temComentario = (t) => t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s || "") !== t;

/** Onde cada ferramenta lê os MCPs do projeto e como fica nela um servidor do mcp.json do framework. */
const MCP_DO_ALVO = {
  kiro: { arquivos: [".kiro/settings/mcp.json"], env: "env",
    secao: (j) => (j.mcpServers ??= {}),
    lugares: (j) => [j.mcpServers],
    formato: (s) => ({ command: s.command, args: s.args ?? [], ...(s.env ? { env: s.env } : {}) }),
    comando: (x) => [x.command, ...(x.args ?? [])] },
  opencode: { arquivos: ["opencode.json", "opencode.jsonc"], env: "environment", novo: { $schema: "https://opencode.ai/config.json" },
    converter: paraV2,
    secao: (j) => ((j.mcp ??= {}).servers ??= {}),
    lugares: (j) => [j.mcp?.servers, j.mcp],  // para tirar: o arquivo pode ainda estar na V1
    formato: (s) => ({ type: "local", command: [s.command, ...(s.args ?? [])], ...(s.env ? { environment: s.env } : {}) }),
    comando: (x) => (Array.isArray(x.command) ? x.command : [x.command, ...(x.args ?? [])]) },
};

export const relativo = (raiz, f) => path.relative(raiz, f).split(path.sep).join("/");

/**
 * Os MCPs do framework no arquivo que o alvo lê no projeto. O que falta entra; o que já está recebe o comando e o env
 * do framework (o que a pessoa acrescentou fica: outras chaves e variáveis); com `tirarTudo`, ou quando saiu do
 * framework, o que o Sabiá criou (`criados`) sai. Arquivo com comentários (JSONC) não é reescrito: só a troca de
 * versão, texto a texto; o resto vira aviso. O opencode.json da V1 passa ao formato da V2 (com comentários, só a `dica`).
 * Devolve { alvo, arq, texto (null: nada a gravar), linhas, criados, aviso, dica }.
 */
export function planoMcp(raiz, alvo, servidores, { criados = [], tirarTudo = false } = {}) {
  const d = MCP_DO_ALVO[alvo];
  const existente = d.arquivos.map((f) => path.join(raiz, f)).find((f) => fs.existsSync(f));
  const arq = existente ?? path.join(raiz, d.arquivos[0]);
  const original = existente ? fs.readFileSync(arq, "utf8") : null;
  let j;
  try { j = original === null ? { ...d.novo } : JSON.parse(semComentarios(original)); } catch (e) { throw new Error(`${relativo(raiz, arq)}: ${e.message}`); }
  const comentado = original !== null && temComentario(original);
  const convertido = !tirarTudo && !!d.converter?.(j);
  const lugares = (tirarTudo ? d.lugares(j) : [d.secao(j)]).filter((x) => x && typeof x === "object");
  const sec = lugares[0] ?? {}, linhas = convertido && !comentado ? ["no formato da V2 do opencode"] : [], fica = [], trocas = [];
  let estrutural = false;
  for (const [nome, s] of Object.entries(tirarTudo ? {} : servidores)) {
    const novo = d.formato(s), atual = sec[nome];
    if (!atual) {
      sec[nome] = novo;
      fica.push(nome);
      estrutural = true;
      linhas.push(`MCP ${nome} (${d.comando(novo).slice(1).join(" ")})`);
      continue;
    }
    if (criados.includes(nome)) fica.push(nome);
    const env = novo[d.env] || atual[d.env] ? { [d.env]: { ...atual[d.env], ...novo[d.env] } } : {};
    const junto = { ...atual, ...novo, ...env };
    if (JSON.stringify(junto) === JSON.stringify(atual)) continue;
    const v = d.comando(atual), n = d.comando(novo);
    const sai = v.filter((x) => !n.includes(x)), entra = n.filter((x) => !v.includes(x));
    linhas.push(`MCP ${nome}: ${sai.length || entra.length ? `${sai.join(" ") || "—"} → ${entra.join(" ") || "—"}` : "variáveis de ambiente"}`);
    // a troca de versão (um argumento por outro, o resto igual) dá para fazer no texto, sem perder os comentários
    if (sai.length === 1 && entra.length === 1 && v.length === n.length && JSON.stringify({ ...junto, command: 0, args: 0 }) === JSON.stringify({ ...atual, command: 0, args: 0 }))
      trocas.push([sai[0], entra[0]]);
    else estrutural = true;
    sec[nome] = junto;
  }
  for (const nome of criados.filter((n) => tirarTudo || !(n in servidores)))
    for (const x of lugares) if (nome in x) { delete x[nome]; estrutural = true; linhas.push(`✗ MCP ${nome}`); break; }
  const r = { alvo, arq, texto: null, linhas, criados: fica, aviso: null,
    dica: convertido && comentado ? `${relativo(raiz, arq)} está no formato da V1 do opencode e tem comentários: passe-o para o da V2 à mão (https://opencode.ai/docs/migrate-v1)` : null };
  if (!linhas.length) return r;
  if (comentado) {
    let t = original;
    const unica = ([a]) => t.split(JSON.stringify(a)).length === 2;
    if (!estrutural && trocas.every(unica)) {
      for (const [a, b] of trocas) t = t.replace(JSON.stringify(a), JSON.stringify(b));
      return { ...r, texto: t };
    }
    return { ...r, linhas: [], criados: criados.filter((n) => n in sec && !tirarTudo),
      aviso: `${relativo(raiz, arq)} tem comentários e o Sabiá não o reescreve — acerte à mão: ${linhas.join("; ")}` };
  }
  return { ...r, texto: comFimDeLinha(manterCompactas(JSON.stringify(j, null, 2) + "\n", original), original) };
}

/** A lista de valores simples que a pessoa escreveu numa linha (`["-mcp"]`) volta a uma linha: o diff mostra só o que
 * o Sabiá mudou. */
function manterCompactas(texto, original) {
  if (!original) return texto;
  const plano = original.replace(/\r\n/g, "\n");
  return texto.replace(/\[\n(\s*(?:"(?:[^"\\\n]|\\.)*"|-?\d[\d.eE+-]*|true|false|null)(?:,\n\s*(?:"(?:[^"\\\n]|\\.)*"|-?\d[\d.eE+-]*|true|false|null))*)\n\s*\]/g, (todo, corpo) => {
    const itens = corpo.split(/,\n\s*/).map((x) => x.trim());
    return [`[${itens.join(", ")}]`, `[${itens.join(",")}]`, `[ ${itens.join(", ")} ]`].find((c) => plano.includes(c)) ?? todo;
  });
}
