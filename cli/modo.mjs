// O modo e o escopo de cada equipe, no `acordos.json` da pasta de planejamento dela (D16 e D21 do plano):
// `modo` = `kanban` (sem sprint, review nem retrospectiva; o trabalho no `kanban.md`) ou `scrum` (com sprint);
// `escopo` = `aberto` ou `fechado`. São independentes: quatro tipos de projeto. Os nomes antigos, `scrumban` e
// `definido`, valem na leitura. O escopo fechado tem também a `meta` e o `prazo` (opcional). O burn-up só existe em
// `kanban` + `fechado`. É o único lugar que lê esses campos; quem precisa deles pergunta aqui.
import fs from "node:fs";
import path from "node:path";

export const MODOS = ["kanban", "scrum"];
export const ESCOPOS = ["aberto", "fechado"];
const SINONIMOS = { scrumban: "scrum", definido: "fechado" };

const lerAcordos = (raiz, plan) => {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, plan, "acordos.json"), "utf8").replace(/^\uFEFF/, "")) ?? {}; } catch { return {}; }
};
const temSprints = (raiz, plan) => {
  const dir = path.join(raiz, plan, "sprints");
  try { return fs.readdirSync(dir).some((a) => { try { return fs.readdirSync(path.join(dir, a)).some((f) => /^sprint-\d+\.md$/.test(f)); } catch { return false; } }); } catch { return false; }
};

const nome = (v, validos) => { const x = SINONIMOS[v] ?? v; return validos.includes(x) ? x : null; };
/** O modo gravado (`kanban` ou `scrum`), com o nome antigo resolvido, ou nulo se falta ou é outro valor. */
export const modoGravado = (acordos) => nome(acordos?.modo, MODOS);
/** O escopo gravado (`aberto` ou `fechado`), com o nome antigo resolvido, ou nulo se falta ou é outro valor. */
export const escopoGravado = (acordos) => nome(acordos?.escopo, ESCOPOS);

const DATA = /^\d{4}-\d{2}-\d{2}$/, texto = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
/** A meta e o prazo do projeto, só no escopo fechado: { meta, prazo }, nulos se faltam (o prazo é opcional) ou se a data
 *  não existe. */
export function metaDe(acordos) {
  if (escopoGravado(acordos) !== "fechado") return { meta: null, prazo: null };
  const p = texto(acordos.prazo), d = p && DATA.test(p) ? new Date(p + "T00:00:00Z") : null;
  return { meta: texto(acordos.meta), prazo: d && !Number.isNaN(+d) && d.toISOString().startsWith(p) ? p : null };
}

/** O ponto de partida da previsão (`previsao.a_partir_de`, D22) do texto do `acordos.json`, ou nulo. */
export const aPartirDe = (texto) => { try { const v = JSON.parse(texto ?? "null")?.previsao?.a_partir_de; return typeof v === "string" && v ? v : null; } catch { return null; } };

/** O modo da equipe. Sem o campo (o projeto que ainda não rodou o `sabia atualizar`), vale `scrum` se a equipe
 *  já tem sprint, e `kanban` se não tem. */
export function modoDe(raiz, plan) {
  return modoGravado(lerAcordos(raiz, plan)) ?? (temSprints(raiz, plan) ? "scrum" : "kanban");
}

/** O escopo da equipe; sem o campo, `aberto`. */
export function escopoDe(raiz, plan) {
  return escopoGravado(lerAcordos(raiz, plan)) ?? "aberto";
}

/** O tipo do projeto da equipe: { modo, escopo, meta, prazo, burnup }. `burnup` só em `kanban` + `fechado`. */
export function tipoDe(raiz, plan) {
  const modo = modoDe(raiz, plan), escopo = escopoDe(raiz, plan);
  return { modo, escopo, ...metaDe(lerAcordos(raiz, plan)), burnup: modo === "kanban" && escopo === "fechado" };
}

/** O que falta gravar no `acordos.json` de cada equipe, para o `sabia atualizar`:
 *  [{ sigla, arquivo, modo, escopo, pergunta }]. `modo` nulo com `pergunta` = a equipe sem o campo e sem sprint: quem
 *  chama pergunta (no `-y`, `kanban`). A equipe sem `acordos.json` fica de fora (o planejamento inicial grava). */
export function modoAMigrar(raiz, equipes) {
  const out = [];
  for (const e of equipes) {
    const arquivo = path.join(e.planejamento, "acordos.json");
    if (!fs.existsSync(path.join(raiz, arquivo))) continue;
    const a = lerAcordos(raiz, e.planejamento), modo = modoGravado(a), escopo = escopoGravado(a);
    if (modo && escopo) continue;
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
