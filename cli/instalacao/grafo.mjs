// O desenho do fluxo em texto, que vai em cada arquivo de fluxo compilado.
import { ID } from "./fonte.mjs";

export const LEGENDA = "↓ segue · ↑ volta · ↺ repete · ⇄ chama · ⇒ passa a (o fluxo termina) · ↪ desvios do fluxo na entrada (diga a dona, ou a frase da linha ■, e pare) · ■ fim · 🔒 trava · ⇢ passo com desvio de toolkit (pelo para e arquivos, ou pelo tipo que o passo cria) · ↳ subagente (o passo roda numa cópia do agente, de contexto novo)";

/** O passo aceita desvio de toolkit: pelo para e arquivos ("desvio": true) ou pelo tipo do catálogo que ele cria. */
export const temDesvio = (x) => !!(x.desvio || x.tipos?.length);

/**
 * O grafo ASCII do fluxo `fl` (de carregar): uma caixa por passo de `passos` (o rota passa os resolvidos no projeto) e, à
 * direita, chama, travas e saídas. `notas(x)` acrescenta linhas no topo das anotações (origem, desvio ligado).
 */
export function grafoAscii(fl, passos = fl.passos, { notas = () => [] } = {}) {
  const ids = passos.map((x) => x.id), out = [];
  const rot = (x, i) => `${i + 1} ${x.id}${x.de === "entrada" && x.papel ? ` [${x.papel}]` : ""}${temDesvio(x) ? " ⇢" : ""}`;
  // 26 colunas cabem os ids do Sabiá; um id longo inserido pelo projeto alarga a caixa (par, por causa do ┬ central)
  const W = 2 * Math.ceil(Math.max(26, ...passos.map((x, i) => rot(x, i).length + 4)) / 2);
  const cond = (c) => (c.length > 60 ? c.slice(0, 57) + "…" : c);
  out.push(`${fl.skill}.${fl.fluxo}   dono ${fl.d.dono}   travas ${(fl.d.travas_gerais || []).join(", ") || "—"}`, "");
  passos.forEach((x, i) => {
    const lado = [...notas(x)];
    // os desvios do fluxo numa linha só: a entrada diz a dona e para, não é passagem de trabalho (⇒)
    const viz = x.de === "entrada" ? (fl.desvios || []).filter((v) => v.destino).map((v) => [...v.destino.matchAll(ID)][0]?.[1] || `■ ${cond(v.estado.replace(/`/g, ""))}`) : [];
    if (viz.length) lado.push(`↪ desvios do fluxo (diga e pare): ${[...new Set(viz)].join(" · ")}`);
    if (x.tipos?.length) lado.push(`⇢ por tipo: ${x.tipos.join(", ")}`);
    if (x.subagente) lado.push("↳ subagente (contexto novo)");
    if (x.chama) lado.push(`⇄ chama ${[].concat(x.chama).join(", ")}`);
    if (x.travas?.length) lado.push(`🔒 ${x.travas.join(", ")}`);
    for (const [c, dest] of Object.entries(x.saidas || {})) {
      const j = ids.indexOf(dest);
      const seta = dest.startsWith("→ ") ? `⇒ passa a ${dest.slice(2).trim()}` : dest === "fim" ? "■ fim" : dest === x.id ? `↺ ${dest}` : j >= 0 && j < i ? `↑ volta a ${dest}` : `↓ ${dest}`;
      lado.push(`${seta}  (${cond(c)})`);
    }
    const ultimo = i === passos.length - 1;
    out.push(`  ┌${"─".repeat(W - 2)}┐`);
    out.push(`  │ ${rot(x, i).padEnd(W - 4)} │${lado[0] ? `──▶ ${lado[0]}` : ""}`);
    out.push((ultimo ? `  └${"─".repeat(W - 2)}┘` : `  └${"─".repeat(W / 2 - 2)}┬${"─".repeat(W / 2 - 1)}┘`) + (lado[1] ? `    ${lado[1]}` : ""));
    for (const l of lado.slice(2)) out.push(`${" ".repeat(W + 6)}${l}`);
    if (!ultimo) out.push(`  ${" ".repeat(W / 2 - 1)}▼`);
  });
  return out.join("\n");
}

export const grafoMd = (fl) => [`# Grafo de ${fl.skill}.${fl.fluxo}`, "", "```", grafoAscii(fl), "```", "", LEGENDA, ""].join("\n");
