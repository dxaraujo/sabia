// O acordos.json das equipes: o modo e o escopo que faltam e os tamanhos em número.
import fs from "node:fs";
import path from "node:path";
import { tamanhosValidos } from "../conferencia/conferencia.mjs";
import { escopoGravado, lerAcordos, modoGravado } from "../projeto/modo.mjs";
import { minusculas } from "../projeto/texto.mjs";
import { ehObjeto } from "../projeto/json.mjs";

const inteiro = (v) => Number.isInteger(v) && v >= 1;
/** O tamanho escrito em texto, até a 3.9.0: o maior número dele ("2–3 dias" → 3), na unidade do tamanho; "horas", sem número, é o P
 *  padrão. Nulo quando não dá para ler. */
function tamanhoDoTexto(k, v) {
  if (typeof v === "number") return v;
  const t = minusculas(v), ns = (t.match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => Number(x.replace(",", "."))), dias = /\bdias?\b|\dd\b/.test(t), horas = /\bhoras?\b|\dh\b|\d h\b/.test(t);
  if (dias === horas) return null;
  if (!ns.length) return k === "P" && t.trim() === "horas" ? 4 : null;
  const n = Math.max(...ns), x = k === "P" ? (dias ? n * 8 : n) : dias ? n : n / 8;
  return inteiro(x) ? x : null;
}
/** O `acordos.json` com os tamanhos em número, sem mexer no resto do arquivo. → { texto, tamanhos }; nulos quando já estão certos ou
 *  quando o texto não diz o número. */
export function acertarTamanhos(texto) {
  const nada = { texto, tamanhos: null };
  try {
    const a = JSON.parse(texto);
    if (!ehObjeto(a?.tamanhos) || tamanhosValidos(a.tamanhos)) return nada;
    const tamanhos = Object.fromEntries(["P", "M", "G"].map((k) => [k, tamanhoDoTexto(k, a.tamanhos[k])]));
    if (!tamanhosValidos(tamanhos)) return nada;
    const novo = texto.replace(/("tamanhos"\s*:\s*)\{[^{}]*\}/, (_, c) => `${c}{"P": ${tamanhos.P}, "M": ${tamanhos.M}, "G": ${tamanhos.G}}`);
    return JSON.stringify(JSON.parse(novo)) === JSON.stringify({ ...a, tamanhos }) ? { texto: novo, tamanhos } : nada;
  } catch { return nada; }
}

const SINONIMOS = { scrumban: "scrum", definido: "fechado" }, hoje = (a) => ({ modo: SINONIMOS[a.modo] ?? a.modo, escopo: SINONIMOS[a.escopo] ?? a.escopo });
const temSprints = (raiz, plan) => {
  const dir = path.join(raiz, plan, "sprints");
  try { return fs.readdirSync(dir).some((a) => { try { return fs.readdirSync(path.join(dir, a)).some((f) => /^sprint-\d+\.md$/.test(f)); } catch { return false; } }); } catch { return false; }
};

/** O que falta gravar no `acordos.json` de cada equipe, para o `sabia atualizar`:
 *  [{ sigla, arquivo, modo, escopo, pergunta }]. `modo` nulo com `pergunta` = a equipe sem o campo e sem sprint: quem
 *  chama pergunta (no `-y`, `kanban`). A equipe sem `acordos.json` fica de fora (o planejamento inicial grava). */
export function modoAMigrar(raiz, equipes) {
  const out = [];
  for (const e of equipes) {
    const arquivo = path.join(e.planejamento, "acordos.json");
    if (!fs.existsSync(path.join(raiz, arquivo))) continue;
    const a = lerAcordos(raiz, e.planejamento), modo = modoGravado(hoje(a)), escopo = escopoGravado(hoje(a));
    if (modo && escopo && modo === a.modo && escopo === a.escopo) continue;
    const sprints = temSprints(raiz, e.planejamento);
    out.push({ sigla: e.sigla, arquivo, modo: modo ?? (sprints ? "scrum" : null), escopo: escopo ?? "aberto", pergunta: !modo && !sprints, sprints });
  }
  return out;
}

/** Grava `modo` e `escopo` no `acordos.json` (logo depois do `$schema`, mantendo o resto e o fim de linha). */
export function gravarModo(raiz, arquivo, { modo, escopo }) {
  const f = path.join(raiz, arquivo), antes = fs.readFileSync(f, "utf8"), a = JSON.parse(antes.replace(/^\uFEFF/, ""));
  const { $schema, modo: _m, escopo: _e, ...resto } = a;
  const novo = { ...($schema ? { $schema } : {}), modo, escopo, ...resto };
  const texto = JSON.stringify(novo, null, 2) + "\n";
  fs.writeFileSync(f, antes.includes("\r\n") ? texto.replace(/\n/g, "\r\n") : texto);
}
