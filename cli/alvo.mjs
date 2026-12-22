// alvo.mjs — o que o time de migração do Reversa deixou além das regras: o escopo, os módulos e os dados do antigo para o novo,
// as telas, os riscos e a virada. Só lê. O arquivo que falta não trava: sai com o agente do Reversa que o faz.
import fs from "node:fs";
import path from "node:path";
import { campo, fichasDe, linhasDe } from "./reversa.mjs";
import { lerTexto } from "./status.mjs";

const limpo = (x) => String(x ?? "").replace(/[*`~]/g, "").replace(/\s+/g, " ").trim(), nada = (x) => !limpo(x) || /^(—|-|n\/a|<.*>|\{\{.*\}\}.*)$/i.test(limpo(x));
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/** Cada arquivo da pasta migration/ e o comando do Reversa que o faz. */
const AGENTES = { "migration_brief.md": "a entrevista do /reversa-migrate", "target_business_rules.md": "Curator", "discard_log.md": "Curator", "risk_register.md": "Strategist", "cutover_plan.md": "Strategist", "topology_decision.md": "Designer", "data_migration_plan.md": "Designer", "target_screens.md": "Screen Translator", "parity_specs.md": "Inspector" };

/** As linhas da tabela que está numa seção de título `secao` e tem as colunas pedidas: `cols` são { nome: regex }. A linha riscada
 *  não conta. */
function linhasDaTabela(texto, secao, cols) {
  const out = [];
  for (const l of linhasDe(texto)) {
    if (!l.cels || /^\W*~~/.test(l.cels[0]) || (secao && !l.titulos.some((t) => secao.test(limpo(t.texto))))) continue;
    const n = l.cab.map((c) => limpo(c).toLowerCase()), i = Object.fromEntries(Object.entries(cols).map(([k, re]) => [k, n.findIndex((c) => re.test(c))]));
    if (Object.values(i).slice(0, 2).some((x) => x < 0)) continue;
    out.push(Object.fromEntries(Object.entries(i).map(([k, x]) => [k, x < 0 || nada(l.cels[x]) ? "" : limpo(l.cels[x])])));
  }
  return out;
}

/** → { tem, faltam: [{ arquivo, agente }], escopo: { inclui, exclui }, restricoes: [], modulos: [{ de, para, tipo, obs }], dados:
 *  [{ de, para, tipo, obs }], telas: [{ nome, origem }], riscos: [{ id, texto, grau, dono }], virada: [{ passo, dono }], cenarios: [] } */
export function lerAlvo(pasta) {
  const mig = path.join(pasta, "migration"), ler = (f) => { try { return lerTexto(path.join(mig, f)); } catch { return null; } }, t = (f) => ler(f) ?? "";
  const itens = (texto, secao) => [...linhasDe(texto)].filter((l) => l.item && l.titulos.some((x) => secao.test(limpo(x.texto)))).map((l) => l.item), doCampo = (ls, re) => ls.map((x) => /^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/.exec(x)).filter((m) => m && re.test(m[1]) && !nada(m[2])).map((m) => limpo(m[2])).join("; ");
  const brief = t("migration_brief.md"), escopo = itens(brief, /^escopo/i);
  const par = { de: /^(origem|legado|m[óo]dulo|de$|tabela legada|campo legado)/, para: /^(destino|bounded|novo|para$|no alvo|alvo)/, tipo: /^(tipo|transforma)/, obs: /^(observa|notas?|justific)/ };
  // sem o cenário de cada tela, vale o título "## Tela: nome" e a Origem dela
  const telas = [];
  for (const l of linhasDe(t("target_screens.md"))) {
    const m = l.titulo != null && /^Tela:?\s*(.+)$/i.exec(limpo(l.titulo));
    if (m) telas.push({ nome: m[1], origem: "" }); else if (telas.length && !telas.at(-1).origem) { const o = /^\*\*Origem:?\*\*:?\s*(.+)$/i.exec(l.prosa ?? l.item ?? ""); if (o) telas.at(-1).origem = limpo(o[1]); }
  }
  const vivos = new Map();
  for (const f of fichasDe(t("risk_register.md"))) if (/^RISK-/.test(f.id) && !f.riscada && !vivos.has(f.id)) { const texto = campo(f, /^(descri|risco)/) || f.titulo; if (texto && !/^(encerrado|fechado)/i.test(campo(f, /^status/))) vivos.set(f.id, { id: f.id, texto, grau: campo(f, /^(severidade|impacto)/), dono: nada(campo(f, /^(owner|dono|respons)/)) ? "" : campo(f, /^(owner|dono|respons)/) }); }
  return { tem: fs.existsSync(mig), faltam: Object.entries(AGENTES).filter(([f]) => ler(f) == null).map(([arquivo, agente]) => ({ arquivo, agente })),
    escopo: { inclui: doCampo(escopo, /^inclu/i), exclui: doCampo(escopo, /^exclu/i) }, restricoes: itens(brief, /^restri/i).map((x) => /^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/.exec(x)).filter((m) => m && !nada(m[2])).map((m) => `${limpo(m[1])}: ${limpo(m[2])}`),
    modulos: linhasDaTabela(t("topology_decision.md"), /^mapeamento/i, par), dados: linhasDaTabela(t("data_migration_plan.md"), /^mapeamento/i, par), telas, riscos: [...vivos.values()],
    virada: linhasDaTabela(t("cutover_plan.md"), null, { passo: /^passo/, dono: /^(owner|dono|respons)/ }) };
}

/** O que a migração do Reversa diz além das regras, no terminal. */
export function textoDoAlvo(a) {
  const corta = (x, n = 170) => (x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x), bloco = (t, ls) => (ls.length ? ["", t, ...ls.map((l) => `  ${corta(l)}`)] : []), seta = (x) => `${x.de} → ${x.para || "(sem par no novo)"}${x.tipo ? ` · ${x.tipo}` : ""}${x.obs ? ` · ${x.obs}` : ""}`;
  if (!a.tem) return "a extração não tem a pasta migration/: o /reversa-migrate não rodou. As regras, as perguntas e o confronto bastam para o projeto; com ela, vêm também o descarte com motivo, os dados, as telas e a virada";
  const semPar = a.dados.filter((d) => !d.para);
  return ["O que a migração do Reversa já decidiu", ...bloco("Escopo", [a.escopo.inclui && `entra: ${a.escopo.inclui}`, a.escopo.exclui && `fica fora: ${a.escopo.exclui}`].filter(Boolean)), ...bloco("Restrições", a.restricoes),
    ...bloco(`Módulos, do antigo para o novo (${a.modulos.length})`, a.modulos.map(seta)), ...bloco(`Dados, do antigo para o novo (${a.dados.length})`, a.dados.map(seta)), ...(semPar.length ? [`! ${plural(semPar.length, "origem de dados", "origens de dados")} sem par no novo: ${semPar.map((d) => d.de).join(", ")}`] : []),
    ...bloco(`Telas com leiaute (${a.telas.length})`, a.telas.map((x) => `${x.nome}${x.origem ? ` · de ${x.origem}` : ""}`)), ...bloco(`Riscos abertos (${a.riscos.length})`, a.riscos.map((r) => `${r.id}${r.grau ? ` [${r.grau}]` : ""} ${r.texto}${r.dono ? ` · ${r.dono}` : " · sem dono"}`)),
    ...bloco("Passos da virada", a.virada.map((v, i) => `${i + 1}. ${v.passo}${v.dono ? ` · ${v.dono}` : ""}`)), ...bloco("Não há, e quem faz no Reversa", a.faltam.map((f) => `${f.arquivo}: ${f.agente}`))].join("\n");
}
