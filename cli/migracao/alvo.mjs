// alvo.mjs — o que o time de migração do Reversa deixou além das regras: o escopo, os módulos e os dados do antigo para o novo,
// as telas, os riscos e a virada. Só lê. O arquivo que falta não trava: sai com o agente do Reversa que o faz.
import fs from "node:fs";
import path from "node:path";
import { arquivosDe, campo, fichasDe, linhasDe } from "./reversa.mjs";
import { lerFeature } from "../projeto/cenarios.mjs";
import { lerTexto, plural } from "../projeto/texto.mjs";

const limpo = (x) => String(x ?? "").replace(/[*`~]/g, "").replace(/\s+/g, " ").trim(), nada = (x) => !limpo(x) || /^(—|-|n\/a|<.*>|\{\{.*\}\}.*)$/i.test(limpo(x));
/** Cada arquivo da pasta migration/ e o comando do Reversa que o faz. */
const AGENTES = { "migration_brief.md": "a entrevista do /reversa-migrate", "target_business_rules.md": "Curator", "discard_log.md": "Curator", "risk_register.md": "Strategist", "migration_strategy.md": "Strategist", "cutover_plan.md": "Strategist", "topology_decision.md": "Designer", "data_migration_plan.md": "Designer", "target_screens.md": "Screen Translator", "parity_specs.md": "Inspector" };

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

/** Os itens da lista da seção `secao` ("- [ ] x" ou "- x"); com `sub`, só os recuados sob o item "- **Go**:" cujo nome casa. O de modelo
 *  ("<...>") não conta. */
function listaDaSecao(texto, secao, sub = null) {
  const out = []; let dentro = false, pai = null;
  for (const l of texto.split(/\r?\n/)) {
    const h = /^#{1,6}\s+(.*)$/.exec(l); if (h) { dentro = secao.test(limpo(h[1])); pai = null; continue; }
    const it = /^(\s*)[-*]\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(l); if (!dentro || !it) continue;
    if (!sub) { if (!it[1] && !nada(it[2])) out.push(limpo(it[2])); continue; }
    if (!it[1]) pai = /^\*\*([^*]+?):?\*\*:?\s*$/.exec(it[2].trim())?.[1]?.trim() ?? null;
    else if (pai && sub.test(pai) && !nada(it[2])) out.push(limpo(it[2]));
  }
  return out;
}

/** A estratégia do migration_strategy.md: a da "Decisão humana" (a letra ou o nome da "Estratégia escolhida"); sem ela, a da
 *  "Recomendação do Strategist", com `escolhida: false`. Os Contras são o texto do "Contras:" (partido no ";") e os itens sob ele.
 *  → { nome, escolhida, contras: [] } | null */
function estrategiaDe(texto) {
  const opcoes = [], marcas = {}; let secao = "", sob = false;
  for (const l of texto.split(/\r?\n/)) {
    const h = /^#{1,6}\s+(.*)$/.exec(l); if (h) { secao = limpo(h[1]); sob = false; const e = /^Estrat[ée]gia\s+([A-Z])\s*[:—-]\s*(.+)$/i.exec(secao); if (e && !nada(e[2])) opcoes.push({ letra: e[1].toUpperCase(), nome: limpo(e[2]), contras: [] }); continue; }
    const it = /^(\s*)[-*]\s+(.*)$/.exec(l); if (!it) continue;
    const m = /^\*\*([^*]+?):?\*\*:?\s*(.*)$/.exec(it[2].trim()); if (m && /^estrat[ée]gia (escolhida|recomendada)/i.test(m[1]) && !nada(m[2])) marcas[/escolhida/i.test(m[1]) ? "escolhida" : "recomendada"] = limpo(m[2]);
    const o = opcoes.at(-1); if (!o || !/^Estrat[ée]gia\s+[A-Z]/i.test(secao)) continue;
    const c = /^(?:\*\*)?Contras:?(?:\*\*)?:?\s*(.*)$/i.exec(it[2].trim());
    if (c) { sob = it[1].length; o.contras.push(...c[1].split(/\s*;\s*/).map(limpo).filter((x) => !nada(x))); }
    else if (sob !== false && it[1].length > sob && !nada(it[2])) o.contras.push(limpo(it[2])); else sob = false;
  }
  const qual = (x) => x && opcoes.find((o) => o.letra === x.toUpperCase() || sem(o.nome) === sem(x) || palavra(o.nome, x)), escolhida = qual(marcas.escolhida), o = escolhida ?? qual(marcas.recomendada);
  return o ? { nome: o.nome, escolhida: !!escolhida, contras: o.contras } : null;
}

const sem = (x) => limpo(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** As units da extração (a pasta com requirements.md, fora da migration/), com o título do requirements.md. */
const unitsDe = (pasta) => arquivosDe(pasta, (n) => n === "requirements.md", 2).map((f) => path.relative(pasta, path.dirname(f)).split(path.sep).join("/"))
  .filter((u) => u && !u.split("/").includes("migration")).map((u) => ({ nome: u, titulo: limpo(/^#\s+(.+)$/m.exec(lerTexto(path.join(pasta, u, "requirements.md")))?.[1] ?? "") }));
/** O nome está no texto, sem acento nem caixa, como palavra inteira. */
export const palavra = (n, texto) => new RegExp(`(^|[^\\p{L}\\p{N}])${sem(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "u").test(sem(texto));
/** A unit é citada no texto pelo nome da pasta ou pelo título. */
const citaUnit = (texto, u) => [path.basename(u.nome), u.titulo].filter(Boolean).some((n) => palavra(n, texto));

/** Os bounded contexts do target_architecture.md ("### BC-01: nome" e o texto até o próximo título), com as units que o título ou o
 *  texto citam. O modelo não tem faixa de regras nem contagem: o contexto que não cita unit fica `aPerguntar`. Sem contextos, o
 *  contexto é a unit. */
function contextosDe(texto, units) {
  const cs = [];
  for (const l of linhasDe(texto)) {
    if (l.titulo != null) { const m = l.titulos.length > 1 && /^bounded/i.test(limpo(l.titulos.at(-2).texto)) && /^(BC-\d+\w*)\s*[:·—–-]?\s*(.*)$/.exec(limpo(l.titulo)); if (m) cs.push({ id: m[1], nome: m[2], texto: [] }); else if (cs.length && !l.titulos.some((t) => /^bounded/i.test(limpo(t.texto)))) cs.push(null); continue; }
    if (cs.at(-1) && (l.item ?? l.prosa)) cs.at(-1).texto.push(limpo(l.item ?? l.prosa));
  }
  const lidos = cs.filter(Boolean).map((c) => { const texto = c.texto.join(" "), us = units.filter((u) => citaUnit(`${c.nome} ${texto}`, u)).map((u) => u.nome); return { id: c.id, nome: c.nome, texto, units: us, aPerguntar: !us.length }; });
  return lidos.length ? lidos : units.map((u) => ({ id: null, nome: u.titulo || u.nome, texto: "", units: [u.nome], aPerguntar: false }));
}

/** A tabela "Fluxos cobertos" do parity_specs.md (o modelo do Reversa não a tem): a coluna de units e a do .feature. → [{ fluxo,
 *  arquivo, units }], ou null sem a tabela (aí a unit do .feature vem dos ids citados nos cenários, a `paridade` da regra). */
function fluxosDe(texto, units) {
  let achou = false;
  const out = [];
  for (const l of linhasDe(texto)) {
    if (!l.cels || !l.titulos.some((t) => /fluxos cobertos/i.test(limpo(t.texto)))) continue;
    const n = l.cab.map((c) => sem(c)), iu = n.findIndex((c) => /^units?$/.test(c)), ia = n.findIndex((c) => /feature|arquivo|cenario|teste/.test(c));
    if (iu < 0 || ia < 0) continue;
    achou = true;
    if (/^\W*~~/.test(l.cels[0])) continue;
    const arquivo = /[\w./-]*\.feature\b/.exec(limpo(l.cels[ia]))?.[0] ?? "", us = units.filter((u) => citaUnit(l.cels[iu] ?? "", u)).map((u) => u.nome);
    if (arquivo) out.push({ fluxo: iu && ia ? limpo(l.cels[0]) : "", arquivo, units: us });
  }
  return achou ? out : null;
}

/** → { tem, faltam: [{ arquivo, agente }], escopo: { inclui, exclui }, restricoes: [], modulos: [{ de, para, tipo, obs }], dados:
 *  [{ de, para, tipo, obs }], telas: [{ nome, origem, transicoes }], riscos: [{ id, texto, status, grau, dono }] (os abertos e em mitigação), virada: [{ passo, dono }], cutover:
 *  [{ passo, dono, n, duracao, reversivel }] (os "Passos do cutover"), estrategia (de estrategiaDe), prerequisitos: [] e gonogo: { go: [], nogo: [] } (do cutover_plan.md), processosSemExtracao: [processo do Incluído], contextos:
 *  [{ id, nome, texto, units, aPerguntar }] , fluxos (de fluxosDe), paridade: { metrica, janela, bloqueio } (os Critérios de
 *  "paridade aceita" do parity_specs.md), onde: [{ unit, onde: [], fonte }] e avisos só com a migration/ } */
export function lerAlvo(pasta) {
  const mig = path.join(pasta, "migration"), ler = (f) => { try { return lerTexto(path.join(mig, f)); } catch { return null; } }, t = (f) => ler(f) ?? "";
  const itens = (texto, secao) => [...linhasDe(texto)].filter((l) => l.item && l.titulos.some((x) => secao.test(limpo(x.texto)))).map((l) => l.item), doCampo = (ls, re) => ls.map((x) => /^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/.exec(x)).filter((m) => m && re.test(m[1]) && !nada(m[2])).map((m) => limpo(m[2])).join("; ");
  const brief = t("migration_brief.md"), escopo = itens(brief, /^escopo/i), aceita = itens(t("parity_specs.md"), /paridade aceita/i);
  const par = { de: /^(origem|legado|m[óo]dulo|de$|tabela legada|campo legado)/, para: /^(destino|bounded|novo|para$|no alvo|alvo)/, tipo: /^(tipo|transforma)/, obs: /^(observa|notas?|justific)/ };
  // sem o cenário de cada tela, vale o título "## Tela: nome", a Origem dela e as Transições de saída ("[A, B]")
  const telas = [];
  for (const l of linhasDe(t("target_screens.md"))) {
    const m = l.titulo != null && /^Tela:?\s*(.+)$/i.exec(limpo(l.titulo)), x = l.prosa ?? l.item ?? "";
    if (m) telas.push({ nome: m[1], origem: "", transicoes: [] }); else if (telas.length && !telas.at(-1).origem && /^\*\*Origem:?\*\*/i.test(x)) telas.at(-1).origem = limpo(/^\*\*Origem:?\*\*:?\s*(.+)$/i.exec(x)?.[1]);
    else if (telas.length && l.titulos.length && /^Tela:?/i.test(limpo(l.titulos.at(-1).texto))) { const s = /^\*\*Transi[çc][õo]es de sa[íi]da:?\*\*:?\s*(.+)$/i.exec(x); if (s) telas.at(-1).transicoes.push(...limpo(s[1]).replace(/^\[|\]$/g, "").split(/\s*[,;]\s*/).filter((y) => !nada(y))); }
  }
  const vivos = new Map();
  for (const f of fichasDe(t("risk_register.md"))) if (/^RISK-/.test(f.id) && !f.riscada && !vivos.has(f.id)) { const texto = campo(f, /^(descri|risco)/) || f.titulo; const status = campo(f, /^status/); if (texto && !/^(encerrado|fechado|aceito)/i.test(status)) vivos.set(f.id, { id: f.id, texto, status: nada(status) ? "" : status, grau: campo(f, /^(severidade|impacto)/), dono: nada(campo(f, /^(owner|dono|respons)/)) ? "" : campo(f, /^(owner|dono|respons)/) }); }
  const tem = fs.existsSync(mig), units = tem ? unitsDe(pasta) : [], contextos = tem ? contextosDe(t("target_architecture.md"), units) : [], modulos = linhasDaTabela(t("topology_decision.md"), /^mapeamento/i, par);
  // onde mexer: a coluna "Local no alvo" dos componentes (o modelo não a tem) ou a linha do Mapeamento que cita a unit ou o contexto dela
  const locais = linhasDaTabela(t("target_architecture.md"), /^componentes/i, { componente: /^componente/, local: /^local no alvo/, resp: /^responsab/ });
  const onde = units.map((u) => {
    const ctx = new Set(contextos.filter((c) => c.units.includes(u.nome)).map((c) => sem(c.nome))), l = locais.filter((x) => citaUnit(`${x.componente} ${x.resp}`, u)).map((x) => x.local);
    const m = modulos.filter((x) => citaUnit(`${x.de} ${x.para}`, u) || ctx.has(sem(x.para))).map((x) => [x.de, x.para].filter(Boolean).join(" → "));
    return { unit: u.nome, onde: l.length ? l : m.length ? m : ["a definir"], fonte: l.length ? "target_architecture.md" : m.length ? "topology_decision.md" : null };
  });
  const semOnde = onde.filter((o) => !o.fonte).map((o) => o.unit), fluxos = tem ? fluxosDe(t("parity_specs.md"), units) : null, inclui = doCampo(escopo, /^inclu/i);
  // o processo do escopo é a parte do Incluído entre vírgulas, ponto e vírgula ou "e"; tem extração quando uma unit, um contexto, uma
  // tela ou um .feature (o fluxo da tabela ou a Funcionalidade do cenário de paridade) o nomeia, ou ele os nomeia
  const features = arquivosDe(path.join(mig, "parity_tests"), (n) => n.endsWith(".feature")).map((f) => lerFeature(lerTexto(f)).funcionalidade);
  const nomes = [...units.flatMap((u) => [path.basename(u.nome), u.titulo]), ...contextos.filter((c) => c.id).map((c) => c.nome), ...telas.map((x) => x.nome), ...(fluxos ?? []).map((x) => x.fluxo), ...features].filter((x) => !nada(x));
  const processos = tem ? inclui.split(/\s*[,;]\s*|\s+e\s+/).map(limpo).filter((x) => !nada(x)) : [];
  const semExtracao = processos.filter((x) => !nomes.some((n) => palavra(n, x) || palavra(x, n)));
  return { tem, contextos, fluxos, onde, processosSemExtracao: semExtracao, avisos: semOnde.length ? [`onde mexer a definir (sem Local no alvo no target_architecture.md nem linha no Mapeamento do topology_decision.md): ${semOnde.join(", ")}`] : [], faltam: Object.entries(AGENTES).filter(([f]) => ler(f) == null).map(([arquivo, agente]) => ({ arquivo, agente })),
    escopo: { inclui, exclui: doCampo(escopo, /^exclu/i) }, restricoes: itens(brief, /^restri/i).map((x) => /^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/.exec(x)).filter((m) => m && !nada(m[2])).map((m) => `${limpo(m[1])}: ${limpo(m[2])}`),
    estrategia: estrategiaDe(t("migration_strategy.md")), modulos, dados: linhasDaTabela(t("data_migration_plan.md"), /^mapeamento/i, par), telas, riscos: [...vivos.values()],
    paridade: { metrica: doCampo(aceita, /^m[ée]trica/i), janela: doCampo(aceita, /^janela/i), bloqueio: doCampo(aceita, /^crit[ée]rio de bloqueio/i) },
    prerequisitos: listaDaSecao(t("cutover_plan.md"), /^pr[ée]-requisitos/i), gonogo: { go: listaDaSecao(t("cutover_plan.md"), /^crit[ée]rios de go/i, /^go$/i), nogo: listaDaSecao(t("cutover_plan.md"), /^crit[ée]rios de go/i, /^no-go$/i) },
    virada: linhasDaTabela(t("cutover_plan.md"), null, { passo: /^passo/, dono: /^(owner|dono|respons)/ }),
    cutover: linhasDaTabela(t("cutover_plan.md"), /^passos do cutover/i, { passo: /^passo/, dono: /^(owner|dono|respons)/, n: /^#$/, duracao: /^dura/, reversivel: /^revers/ }).filter((p) => p.passo) };
}

/** As seis fatias do plano para a troca, com a palavra que as reconhece no título; a última, a decisão de seguir, é a Virada. */
const SEIS = [["O comparador do legado com o novo", "paridade", /compar/], ["A decisão em paralelo", "fundação", /paralel/], ["O roteamento para o novo", "fundação", /rote[ai]/], ["O plano de volta", "fundação", /volta|rollback|revers/], ["A homologação com usuários", "paridade", /homolog/], ["A decisão de seguir ou não (a Virada)", "fundação", /seguir|go.?no.?go|virada/]];

/** As fatias do épico de troca: as seis do plano (a decisão de seguir é a Virada, a última) e, antes dela, uma por passo da tabela
 *  "Passos do cutover" do cutover_plan.md. → [{ titulo, tipo_fatia, fonte, virada }] */
const fatiasDaTroca = (cutover) => [
  ...SEIS.slice(0, -1).map(([titulo, tipo_fatia]) => ({ titulo, tipo_fatia, fonte: "troca", virada: false })),
  ...cutover.map((p, k) => ({ titulo: p.passo, tipo_fatia: "fundação", fonte: `cutover_plan.md · passo ${p.n || k + 1}`, virada: false })),
  { titulo: SEIS.at(-1)[0], tipo_fatia: SEIS.at(-1)[1], fonte: "troca", virada: true }];

/** As seis do plano que nenhum título das fatias do épico de troca diz (a Virada do rascunho conta como a decisão de seguir).
 *  → [título do plano] */
export const faltamNaTroca = (titulos, { virada = false } = {}) => SEIS.filter(([, , re], k) => !(virada && k === SEIS.length - 1) && !titulos.some((t) => re.test(sem(t)))).map(([t]) => t);

/** Os épicos da migração: um por contexto, com as units dele e a conta das regras delas (as que migram, as descartadas e as com
 *  decisão pendente), mais os de fundação, paridade e troca, sem units. Grande é o contexto com mais de 40 regras e mais que o dobro
 *  da média dos outros, como a casa do molde. A unit em dois contextos ou em nenhum e o contexto que não cita unit são avisos: o
 *  agente pergunta. O de troca traz as `fatias` (fatiasDaTroca). → { epicos: [{ contexto, tipo, nome, units, regras: { migram,
 *  descartadas, pendentes }, grande, fatias? }], avisos } */
export function epicosDoAlvo(ext, alvo) {
  if (!alvo.tem) return { epicos: [], avisos: [] };
  const vivas = ext.regras.filter((r) => !r.riscada), conta = (us) => ({ migram: vivas.filter((r) => us.includes(r.unit) && !r.decisao?.aberta).length, descartadas: ext.descartadas.filter((d) => us.includes(d.unit)).length, pendentes: vivas.filter((r) => us.includes(r.unit) && r.decisao?.aberta).length });
  const doContexto = alvo.contextos.map((c) => ({ contexto: c.id, tipo: "contexto", nome: c.nome, units: c.units, regras: conta(c.units), grande: false }));
  const total = (e) => e.regras.migram + e.regras.pendentes;
  for (const e of doContexto) { const outros = doContexto.filter((x) => x !== e); e.grande = total(e) > 40 && outros.length > 0 && total(e) > 2 * outros.reduce((a, x) => a + total(x), 0) / outros.length; }
  const nome = (c) => [c.id, c.nome].filter(Boolean).join(" "), avisos = [];
  for (const u of [...new Set(alvo.contextos.flatMap((c) => c.units))]) { const em = alvo.contextos.filter((c) => c.units.includes(u)); if (em.length > 1) avisos.push(`a unit ${u} está em ${em.map(nome).join(" e ")}: pergunte a qual contexto ela vai`); }
  const soltas = [...new Set(vivas.map((r) => r.unit).filter(Boolean))].filter((u) => !alvo.contextos.some((c) => c.units.includes(u)));
  if (soltas.length) avisos.push(`${plural(soltas.length, "unit", "units")} em nenhum contexto: ${soltas.join(", ")}; pergunte a qual vai`);
  for (const c of alvo.contextos.filter((x) => x.aPerguntar)) avisos.push(`o contexto ${nome(c)} não cita unit: pergunte quais units ele junta, ou se fica fora`);
  for (const e of doContexto.filter((x) => x.grande)) avisos.push(avisoDoContextoGrande(e));
  const sem = (tipo, n) => ({ contexto: null, tipo, nome: n, units: [], regras: { migram: 0, descartadas: 0, pendentes: 0 }, grande: false });
  return { epicos: [...doContexto, sem("fundação", "Fundação"), sem("paridade", "Paridade"), { ...sem("troca", "Troca"), fatias: fatiasDaTroca(alvo.cutover ?? []) }], avisos };
}

/** O aviso do contexto grande, que se divide pelas units. */
export const avisoDoContextoGrande = (e) => `o contexto ${[e.contexto, e.nome].filter(Boolean).join(" ")} tem ${e.regras.migram + e.regras.pendentes} regras: divida pelas units (${e.units.join(", ")})`;

/** O épico de `epicosDoAlvo` que a Fonte da linha do épico no rascunho diz: o do BC-nn citado; sem contextos no
 *  target_architecture.md, o da unit ou do nome citado; senão, fundação, paridade ou troca. → épico | undefined */
export const epicoDaFonte = (epicos, fonte) => epicos.find((e) => e.contexto && palavra(e.contexto, fonte))
  ?? epicos.find((e) => e.tipo === "contexto" && !e.contexto && [e.nome, ...e.units.map((u) => path.basename(u))].some((n) => palavra(n, fonte)))
  ?? epicos.find((e) => e.tipo !== "contexto" && palavra(e.tipo, fonte));

/** O que a migração do Reversa diz além das regras, no terminal. */
export function textoDoAlvo(a, epicos = null) {
  const corta = (x, n = 170) => (x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x), bloco = (t, ls) => (ls.length ? ["", t, ...ls.map((l) => `  ${corta(l)}`)] : []), seta = (x) => `${x.de} → ${x.para || "(sem par no novo)"}${x.tipo ? ` · ${x.tipo}` : ""}${x.obs ? ` · ${x.obs}` : ""}`;
  if (!a.tem) return "a extração não tem a pasta migration/: o /reversa-migrate não rodou. As regras, as perguntas e o confronto bastam para o projeto; com ela, vêm também o descarte com motivo, os dados, as telas e a virada";
  const semPar = a.dados.filter((d) => !d.para);
  return ["O que a migração do Reversa já decidiu", ...bloco("Escopo", [a.escopo.inclui && `entra: ${a.escopo.inclui}`, a.escopo.exclui && `fica fora: ${a.escopo.exclui}`].filter(Boolean)), ...bloco("Processos sem extração (pergunte a quem tem produto: nova extração ou fora desta migração?)", a.processosSemExtracao ?? []), ...bloco("Restrições", a.restricoes),
    ...(a.estrategia ? ["", `Estratégia: ${a.estrategia.nome} (${a.estrategia.escolhida ? "escolhida" : "recomendada, a confirmar com quem tem produto"})`, ...a.estrategia.contras.map((x) => `  contra: ${corta(x)}`)] : []),
    ...bloco(`Módulos, do antigo para o novo (${a.modulos.length})`, a.modulos.map(seta)), ...bloco(`Dados, do antigo para o novo (${a.dados.length})`, a.dados.map(seta)), ...(semPar.length ? [`! ${plural(semPar.length, "origem de dados", "origens de dados")} sem par no novo: ${semPar.map((d) => d.de).join(", ")}`] : []),
    ...bloco(`Telas com leiaute (${a.telas.length})`, a.telas.map((x) => `${x.nome}${x.origem ? ` · de ${x.origem}` : ""}${x.transicoes.length ? ` → ${x.transicoes.join(", ")}` : ""}`)), ...bloco(`Riscos abertos (${a.riscos.length})`, a.riscos.map((r) => `${r.id}${r.grau ? ` [${r.grau}]` : ""} ${r.texto}${r.dono ? ` · ${r.dono}` : " · sem dono"}`)),
    ...bloco("Passos da virada", a.virada.map((v, i) => `${i + 1}. ${v.passo}${v.dono ? ` · ${v.dono}` : ""}`)), ...bloco("Não há, e quem faz no Reversa", a.faltam.map((f) => `${f.arquivo}: ${f.agente}`)), ...a.avisos.map((x) => `! ${x}`),
    ...(epicos ? [...bloco(`Épicos por contexto (${epicos.epicos.length})`, epicos.epicos.map((e) => `${e.contexto ?? (e.tipo === "contexto" ? "unit" : e.tipo)} · ${e.nome}${e.units.length ? ` · ${e.units.join(", ")} · ${[[e.regras.migram, "migra", "migram"], [e.regras.descartadas, "descartada", "descartadas"], [e.regras.pendentes, "pendente", "pendentes"]].filter(([n]) => n).map(([n, um, varios]) => plural(n, um, varios)).join(" · ") || "sem regras"}` : ""}`)), ...bloco("Fatias da troca", (epicos.epicos.find((e) => e.tipo === "troca")?.fatias ?? []).map((f) => `${f.titulo} · ${f.tipo_fatia}${f.fonte === "troca" ? "" : ` · ${f.fonte}`}`)), ...epicos.avisos.map((x) => `! ${x}`)] : [])].join("\n");
}
