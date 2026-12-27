// O modo e o escopo de cada equipe, no `acordos.json` da pasta de planejamento dela (D16 e D21 do plano):
// `modo` = `kanban` (sem sprint, review nem retrospectiva; o trabalho no `kanban.md`) ou `scrum` (com sprint);
// `escopo` = `aberto` ou `fechado`. São independentes: quatro tipos de projeto. O escopo fechado tem também a `meta` e o `prazo` (opcional). O burn-up do
// projeto só existe no `fechado`. É o único lugar que lê esses campos; quem precisa deles pergunta aqui.
import fs from "node:fs";
import path from "node:path";

export const MODOS = ["kanban", "scrum"];
const ESCOPOS = ["aberto", "fechado"];

export const lerAcordos = (raiz, plan) => {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, plan, "acordos.json"), "utf8").replace(/^\uFEFF/, "")) ?? {}; } catch { return {}; }
};
/** O modo gravado (`kanban` ou `scrum`), ou nulo se falta ou é outro valor. */
export const modoGravado = (acordos) => (MODOS.includes(acordos?.modo) ? acordos.modo : null);
/** O escopo gravado (`aberto` ou `fechado`), ou nulo se falta ou é outro valor. */
export const escopoGravado = (acordos) => (ESCOPOS.includes(acordos?.escopo) ? acordos.escopo : null);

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

/** O modo da equipe; sem o acordos.json (antes do planejamento inicial), `kanban`. */
export function modoDe(raiz, plan) {
  return modoGravado(lerAcordos(raiz, plan)) ?? "kanban";
}

/** O escopo da equipe; sem o campo, `aberto`. */
export function escopoDe(raiz, plan) {
  return escopoGravado(lerAcordos(raiz, plan)) ?? "aberto";
}

/** O tipo do projeto da equipe: { modo, escopo, meta, prazo }. */
export function tipoDe(raiz, plan) {
  const modo = modoDe(raiz, plan), escopo = escopoDe(raiz, plan);
  return { modo, escopo, ...metaDe(lerAcordos(raiz, plan)) };
}
