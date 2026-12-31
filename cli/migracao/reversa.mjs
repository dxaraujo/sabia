// reversa.mjs — a extração do Reversa como origem do projeto de escopo fechado: lê as units, as regras pela confiança
// (🟢 confirmada, 🟡 inferida, 🔴 lacuna), as perguntas e as divergências, e confere se toda regra 🟢 está em algum item ou
// foi marcada pela pessoa como "não vai". Nunca escreve na extração.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { equipeDoCli, mesmoId, planDe } from "../projeto/equipes.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { lerFeature } from "../projeto/cenarios.mjs";
import { fichaDaPasta, lerDoc } from "../projeto/ficha.mjs";
import { lerTexto, plural } from "../projeto/texto.mjs";
import { dataBr } from "../projeto/datas.mjs";

const COR = ["🔴", "🟡", "🟢"];
const ID = /[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+[a-z]?(?![\w-])/, limpo = (x) => String(x ?? "").replace(/[*`]/g, "").replace(/\s+/g, " ").trim();
const riscado = (x) => /^\W*~~/.test(String(x ?? "").trim()), minus = (x) => String(x).toLowerCase();
const NAO_E_UNIT = new Set(["migration", "flowcharts", "sequences", "traceability", "adrs", "addenda", "user-stories", "openapi", "database", "ui", "brainstorms", "sdd", "_pricing"]);

/** A confiança escrita num texto: a única cor dele, ou a última depois da seta ("🟢→🟡"); null sem cor ou, no título, com
 *  mais de uma. */
function corDe(texto, unica = false) {
  const cores = String(texto ?? "").match(/🔴|🟡|🟢/gu) ?? [];
  if (!cores.length || (unica && new Set(cores).size > 1)) return null;
  return /(?:🔴|🟡|🟢)\s*(?:→|->)/u.test(texto) ? cores.at(-1) : cores[0];
}

/** Os ids de um texto, com os intervalos abertos: "RN-01..03", "RN-01 a RN-03", "RN-01/02", "emprestimo/Q-01..Q-04". */
export function idsDoTexto(texto) {
  const out = [], t = String(texto ?? "").replace(/[*`~]/g, "");
  const re = /(?<![\p{L}\d_-])(?:(?<unit>(?:(?![A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+\/)[\p{L}\d_.-]+\/)+))?(?<id>[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+[a-z]?)(?![\w-])(?<resto>(?:\s*(?:\.\.\.?|…|\/|–|\s+a\s+)\s*(?:[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-)?-?\d+(?![\w-]))*)/gu;
  for (const m of t.matchAll(re)) {
    const u = m.groups.unit ?? "", [, base, num] = /^(.*-)(\d+)[a-z]?$/.exec(m.groups.id);
    out.push(u + m.groups.id);
    let antes = Number(num);
    for (const s of m.groups.resto.matchAll(/(\.\.\.?|…|\/|–|\s+a\s+)\s*(?:([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)-)?-?(\d+)/gu)) {
      const ate = Number(s[3]);
      // outro prefixo não é intervalo: é outro id ("RN-01/BR-02")
      if (s[2] && `${s[2]}-` !== base) { out.push(`${u}${s[2]}-${s[3]}`); break; }
      for (let n = s[1] === "/" || ate - antes > 999 ? ate : antes + 1; n <= ate; n++) out.push(`${u}${base}${String(n).padStart(num.length, "0")}`);
      antes = ate;
    }
  }
  return [...new Set(out)];
}

/** Os ids de volta à forma curta: ["RN-01", "RN-02", "RN-03", "RN-07"] → "RN-01..03, RN-07". */
export function compacta(ids) {
  const partes = [];
  for (const id of ids) {
    const m = /^(.*-)(\d+)$/.exec(id), u = partes.at(-1);
    if (m && u?.base === m[1] && Number(m[2]) === u.ate + 1) { u.ate++; u.fim = m[2]; } else partes.push(m ? { base: m[1], de: m[2], ate: Number(m[2]), fim: null } : { id });
  }
  return partes.map((p) => p.id ?? `${p.base}${p.de}${p.fim ? `..${p.fim}` : ""}`).join(", ");
}

/** As linhas de tabela e os itens de lista de um Markdown, cada um com os títulos em que está:
 *  [{ titulos: [{ nivel, texto }], cab, cels, linha }] e, no item de lista, { titulos, item, linha }. */
export function* linhasDe(texto) {
  let titulos = [], cab = null, cerca = false;
  const ls = texto.split(/\r?\n/), celulas = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i], h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (/^\s*```/.test(l)) { cerca = !cerca; cab = null; continue; }
    if (cerca) continue;
    if (h) { titulos = [...titulos.filter((t) => t.nivel < h[1].length), { nivel: h[1].length, texto: h[2] }]; cab = null; yield { titulos, titulo: h[2], linha: i + 1 }; continue; }
    if (/^\s*\|/.test(l)) {
      if (/^\s*\|[\s:|-]+$/.test(l)) continue;
      if (/^\s*\|[\s:|-]+\|?\s*$/.test(ls[i + 1] ?? "") && (ls[i + 1] ?? "").includes("-")) { cab = celulas(l); continue; }
      if (cab) yield { titulos, cab, cels: celulas(l), linha: i + 1 };
      continue;
    }
    cab = null;
    const it = /^[-*]\s+(?!\[)(.*)$/.exec(l);
    // o item vai até a linha em branco ou a que não está recuada: a confiança costuma vir no fim dele
    if (it) { const linha = i + 1; let t = it[1]; while (/^\s{2,}\S/.test(ls[i + 1] ?? "") && !/^\s*(\||```)/.test(ls[i + 1])) t += ` ${ls[++i].trim()}`; yield { titulos, item: t, linha }; }
    else if (l.trim()) yield { titulos, prosa: l, linha: i + 1 };
  }
}

const INICIO_ID = new RegExp(`^~*(?:${ID.source})`);
// a regra acrescentada depois, numa seção própria: o item que abre com o id em negrito e traz a confiança
const acrescida = (l) => /^~*\*\*/.test(l.item) && INICIO_ID.test(limpo(l.item)) && !/^~*(RF|RNF|CA|Q|P|ADR|US|RISK)-/.test(limpo(l.item)) && corDe(l.item) && !l.titulos.some((t) => /pergunta|lacuna|pend[êe]nci|question|gap/i.test(t.texto));
const NAO_E_REGRA = /requisitos|crit[ée]rios|prioridade|rastreabilidade|diverg[êe]ncia|riscos|cobertura|resumo|conven[çc]/i;
const nomes = (cab) => cab.map((c) => minus(limpo(c)));

const CAMPO = /^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/, OUTROS_IDS = /^(RF|RNF|CA|Q|P|ADR|US|RISK|AMB|T|CT|UC)-/;
/** As fichas com id de um Markdown: a seção cujo título abre com o id, com os campos em "**Campo**: valor", e a linha de tabela
 *  com o id na primeira coluna, com os campos do cabeçalho. → [{ id, titulo, campos: { nome minúsculo: valor cru }, titulos, riscada, linha }] */
export function fichasDe(texto) {
  const out = [];
  let aberta = null;
  for (const l of linhasDe(texto)) {
    if (l.titulo != null) {
      const t = limpo(l.titulo).replace(/~/g, "").trim(), id = ID.exec(t)?.[0];
      aberta = id && t.startsWith(id) ? { id, titulo: t.slice(id.length).replace(/^[\s:·—–-]+/, ""), campos: {}, titulos: l.titulos, riscada: riscado(l.titulo), linha: l.linha } : null;
      if (aberta) out.push(aberta);
    } else if (l.cels) {
      const id = ID.exec(limpo(l.cels[0]).replace(/~/g, ""))?.[0];
      if (id) out.push({ id, titulo: "", campos: Object.fromEntries(nomes(l.cab).map((n, i) => [n, l.cels[i] ?? ""]).slice(1)), titulos: l.titulos, riscada: riscado(l.cels[0]), linha: l.linha, tabela: true });
    } else if (aberta) {
      const m = CAMPO.exec(l.item ?? l.prosa);
      if (m) aberta.campos[minus(limpo(m[1]))] ??= m[2];
    }
  }
  return out;
}
export const campo = (f, re) => limpo(Object.entries(f.campos).find(([k]) => re.test(k))?.[1] ?? "");
const EVIDENCIA = /^(evid[êe]ncia|evidence|origem no c[óo]digo|arquivo|fonte)/;
/** O lugar do código citado num texto ("emp.cob:10"), ou "". */
const lugarDe = (x) => /[\w./-]+\.\w+(?::\d+(?:[-–,]\d+)*)?|[\w./-]+:\d+(?:[-–,]\d+)*/.exec(limpo(x))?.[0] ?? "";

/** As regras de um arquivo: a tabela que tem a coluna da regra e ao menos a da evidência, da confiança ou do catálogo; na seção
 *  Regras de Negócio, o item de lista com a cor; e a seção com o id no título e o campo Confiança.
 *  → [{ id, texto, cor, citados, evidencia, riscada, linha }] */
function regrasDoArquivo(texto, { catalogo = false } = {}) {
  const out = [], dosTitulos = new Map(fichasDe(texto).filter((f) => !f.tabela && !OUTROS_IDS.test(f.id) && !f.titulos.some((t) => t.nivel > 1 && NAO_E_REGRA.test(t.texto) && !limpo(t.texto).startsWith(f.id)) && corDe(campo(f, /^(confian[çc]a|confidence)/))).map((f) => [f.linha, f]));
  let ficha = null;
  for (const l of linhasDe(texto)) {
    if (l.titulo != null) {
      ficha = dosTitulos.get(l.linha) ?? null;
      if (ficha) out.push({ id: ficha.id, texto: campo(ficha, /^(regra|rule|descri[çc][ãa]o|description)/) || ficha.titulo.replace(/[🔴🟡🟢]/gu, "").trim(), cor: corDe(campo(ficha, /^(confian[çc]a|confidence)/)), citados: [], evidencia: campo(ficha, EVIDENCIA), riscada: ficha.riscada, linha: ficha.linha });
      continue;
    }
    if (ficha && !l.cels) continue;
    const fora = l.titulos.some((t) => t.nivel > 1 && NAO_E_REGRA.test(t.texto));
    const corDoTitulo = corDe(l.titulos.at(-1)?.texto, true);
    if (l.cels && !fora) {
      const n = nomes(l.cab), col = (re) => n.findIndex((c) => re.test(c));
      let iTexto = col(/n[ãa]o\s+(faz|fazem)\b/);
      if (iTexto < 0) iTexto = col(/^(regra|rule)(\s*\(.*)?$/);
      const iCor = col(/^(conf\.?|confian[çc]a|confidence)$/), iCat = col(/^(rn|br|cat[áa]logo|comp[õo]em)$/), iAlc = col(/^(gen\.?|generalidade|alcance)$/);
      if (iTexto < 0 || (iCor < 0 && iCat < 0 && col(/^evid[êe]ncia|^evidence/) < 0)) continue;
      // o id está na primeira coluna que não é a do texto; "RN" na frente é o próprio id, no fim é a do catálogo
      const iId = n.findIndex((c, i) => i !== iTexto && /^(id.*|rn|br|#|regra)$/.test(c) && i < 2), celId = iId >= 0 ? l.cels[iId] : "", id = ID.exec(limpo(celId).replace(/~/g, ""))?.[0] ?? null;
      const cat = iCat >= 0 && iCat !== iId ? l.cels[iCat] : "";
      out.push({ id, texto: limpo(l.cels[iTexto]).replace(/~~/g, ""), cor: corDe(l.cels[iCor]) ?? corDe(celId) ?? corDoTitulo, evidencia: limpo(l.cels[col(EVIDENCIA)]).replace(/^[—-]$/, ""), citados: idsDoTexto(cat || (/^[\w./-]+$/.test(limpo(l.cels[iTexto])) ? l.cels[iTexto] : "")), alcance: iAlc >= 0 ? limpo(l.cels[iAlc]).toLowerCase() || null : null, riscada: riscado(celId) || riscado(l.cels[iTexto]), linha: l.linha });
    } else if (l.item && !catalogo && !fora && (corDe(l.item) || INICIO_ID.test(limpo(l.item))) && (l.titulos.some((t) => /^regras de neg|^business rules/i.test(limpo(t.texto))) || acrescida(l))) {
      const t = limpo(l.item).replace(/[🔴🟡🟢]/gu, "").trim(), m = new RegExp(`^(${ID.source})\\s*[:·—-]?\\s*`).exec(t);
      out.push({ id: m?.[1] ?? null, texto: m ? t.slice(m[0].length) : t, cor: corDe(l.item), citados: [], evidencia: lugarDe((l.item.match(/`[^`]+`/g) ?? []).find((x) => lugarDe(x)) ?? ""), riscada: riscado(l.item), linha: l.linha });
    }
  }
  return out;
}

/** As perguntas de um questions.md: a tabela com a coluna Pergunta, ou o título "### Q-01 · …" com "**Pergunta:**". */
function perguntasDoArquivo(texto, { soTitulos = false } = {}) {
  const out = [];
  let aberta = null;
  for (const l of linhasDe(texto)) {
    if (l.titulo != null) {
      const id = ID.exec(limpo(l.titulo))?.[0];
      aberta = id && limpo(l.titulo).replace(/~/g, "").startsWith(id) ? { id, titulo: limpo(l.titulo).slice(id.length).replace(/^\W+/, ""), respondida: riscado(l.titulo) || /✅/.test(l.titulo), cor: corDe(l.titulo), linha: l.linha, citados: [] } : null;
    } else if (aberta && l.prosa) {
      const p = /^\*\*(?:Pergunta|Question):?\*\*:?\s*(.*)$/i.exec(l.prosa), r = /^\*\*(?:Resposta|Answer):?\*\*:?\s*(.*)$/i.exec(l.prosa);
      if (p) out.push(Object.assign(aberta, { texto: limpo(p[1]) || aberta.titulo }));
      if (r && r[1].replace(/<!--.*?-->/g, "").replace(/[_\s—-]/g, "")) { aberta.respondida = true; aberta.resposta = limpo(r[1].replace(/<!--.*?-->/g, "")); }
    } else if (l.cels && !soTitulos) {
      const n = nomes(l.cab), iP = n.findIndex((c) => /^(pergunta|question)$/.test(c)), iR = n.findIndex((c) => /^(resposta|situa[çc][ãa]o|answer)$/.test(c)), iO = n.findIndex((c) => /^(origem|rn|regra)$/.test(c));
      if (iP < 0) continue;
      const cru = l.cels[0], id = ID.exec(limpo(cru).replace(/~/g, ""))?.[0] ?? limpo(cru).replace(/~/g, "");
      if (!id || iP === 0) continue;
      const r = iR >= 0 ? limpo(l.cels[iR]) : "";
      out.push({ id, texto: limpo(l.cels[iP]), cor: corDe(l.cels.filter((_, i) => i !== iP).join(" ")), respondida: riscado(cru) || riscado(l.cels[iP]) || /✅|^(respondida|resolvida|fechada)/i.test(r) || (n[iR] === "resposta" && !semValor(r)), resposta: n[iR] === "resposta" && !semValor(r) ? r : "", linha: l.linha, citados: iO >= 0 ? idsDoTexto(l.cels[iO]) : [] });
    }
  }
  return out;
}

/** Os Riscos e Lacunas do requirements.md da unit que não estão no risk_register.md nem no ambiguity_log.md da migration/, como
 *  perguntas. Está lá o item que cita um id que um deles cita, ou, sem id, cujo texto normalizado é o da descrição ou o título de
 *  uma ficha deles. → [{ id, texto, cor, respondida, linha, citados, unit }] */
function lacunasDoRequisito(texto, u, { la, regras }) {
  const norma = (x) => limpo(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[🔴🟡🟢]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const fichas = fichasDe(la), idsLa = new Set([...fichas.map((f) => f.id), ...idsDoTexto(la)]), textosLa = new Set(fichas.flatMap((f) => [f.titulo, campo(f, /^(descri[çc][ãa]o|quest[ãa]o|pergunta|risco)/)]).map(norma).filter(Boolean));
  const out = [];
  let n = 0;
  for (const l of linhasDe(texto)) {
    if (!l.titulos.some((t) => /riscos\s+e\s+lacunas/i.test(t.texto)) || !(l.item ?? l.cels)) continue;
    // o número sem id é a posição na seção, para não mudar quando outro item passa a estar na migration/
    const cru = l.item ?? l.cels.join(" | "), item = l.item ?? [...l.cels].sort((a, b) => b.length - a.length)[0], k = ++n;
    if (riscado(cru.replace(/^[🔴🟡🟢]\s*/u, "")) || !norma(item)) continue;
    const inicio = limpo(l.item ?? l.cels[0]).replace(/^[🔴🟡🟢]\s*/u, "").replace(/~/g, ""), proprio = INICIO_ID.test(inicio) && !regras.has(ID.exec(inicio)[0]) ? ID.exec(inicio)[0] : null, ids = idsDoTexto(cru);
    if (ids.length ? ids.some((id) => idsLa.has(id)) : textosLa.has(norma(item))) continue;
    out.push({ id: `${u}/${proprio ?? `LAC-${String(k).padStart(2, "0")}`}`, texto: limpo(item).replace(/^[🔴🟡🟢]\s*/u, "").replace(proprio ? new RegExp(`^~*${proprio}[\\s:·—–-]*`) : /^$/, ""), cor: corDe(cru) ?? "🔴", respondida: false, linha: l.linha, citados: ids.filter((c) => regras.has(c)), unit: u });
  }
  return out;
}

/** O que o destino já faz de cada regra, do menos ao mais pronto, com o nome que a pessoa lê. */
export const SITUACOES = { falta: "não achada", indefinida: "a conferir", diverge: "faz diferente", parcial: "tem parte", existe: "já existe", "sem-par": "sem par" };
const DE_ESTADO = [[/^(implementad|já existe)/i, "existe"], [/^(parcial|tem parte)/i, "parcial"], [/^(diverg|faz diferente)/i, "diverge"], [/^n[ãa]o (localizad|achad|encontrad|implementad|existe|tem)/i, "falta"], [/^(indetermin|a conferir)/i, "indefinida"], [/^(sem (correspond|par\b)|deixou de existir|perdeu o (objeto|sentido)|dissolvid)/i, "sem-par"]];
const MARCA = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*(?![\w-])/, situacaoDe = (x) => DE_ESTADO.find(([re]) => re.test(x))?.[1];
const DE_TITULO = [[/n[ãa]o tem\b/i, "falta"], [/diverg/i, "diverge"], [/concorda/i, "parcial"]];
const dataDoGit = (dir, alvo) => { const g = spawnSync("git", ["-C", dir, "log", "-1", "--format=%cs", "--", alvo], { encoding: "utf8" }); return g.status === 0 ? g.stdout.trim() || null : null; };

/** O confronto da extração com o sistema de destino, regra a regra: a tabela com o id na primeira coluna e a coluna Estado; sem
 *  ela, a do cruzamento por seções (O que concorda · Divergências · O que não tem). O que "concorda" noutra parte do sistema
 *  é parte pronta, não a regra pronta. A regra em duas linhas fica com a situação menos pronta. Só a coluna Estado conta: a
 *  marca citada no meio do texto, não. A marca própria do documento vale pelo que a legenda dele diz (uma tabela com a marca na
 *  primeira coluna e o significado na segunda); a que diz que a regra perdeu o objeto vale em qualquer coluna. A sem legenda sai
 *  em `semLegenda`. A linha que compara um tema vale para as regras que cita em qualquer coluna (`conhece`, os ids da extração); a
 *  que não cita nenhuma sai em `temas`. A linha "**Sistema novo:** <repositório> · commit <hash>" diz de quando é a foto.
 *  → { arquivo, em, repo, commit, regras: Map(id → { situacao, onde }), semLegenda: [marca], temas: [id] } ou null, sem nenhuma. */
export function lerConfronto(arquivo, { conhece = null } = {}) {
  const comEstado = new Map(), porSecao = new Map(), ordem = Object.keys(SITUACOES);
  const poe = (m, id, x) => { const v = m.get(id); if (!v || ordem.indexOf(x.situacao) < ordem.indexOf(v.situacao)) m.set(id, x); };
  const cru = lerTexto(arquivo), foto = /^\*\*Sistema novo:\*\*\s*(.+)$/im.exec(cru)?.[1] ?? "", temas = [];
  const linhas = [...linhasDe(cru)].filter((l) => l.cels), legenda = new Map(), semLegenda = new Set();
  for (const l of linhas) { const m = limpo(l.cels[0]), s = MARCA.exec(m)?.[0] === m && situacaoDe(limpo(l.cels[1])); if (s) legenda.set(m, s); }
  const marcaDe = (x) => MARCA.exec(limpo(x))?.[0], valor = (x) => situacaoDe(limpo(x)) ?? legenda.get(marcaDe(x));
  for (const l of linhas) {
    const n = nomes(l.cab), iE = n.findIndex((c) => /^(estado|situa[çc][ãa]o)$/.test(c));
    let ids = idsDoTexto(l.cels[0]);
    if (conhece && iE > 0 && !ids.some(conhece)) {
      const tema = limpo(l.cels[0]), citadas = idsDoTexto(l.cels.filter((_, i) => i && i !== iE).join(" · ")).filter(conhece);
      if (!citadas.length && tema && !legenda.has(tema) && valor(l.cels[iE])) temas.push(ids[0] ?? tema);
      ids = citadas;
    }
    if (!ids.length) continue;
    const iO = n.findIndex((c, i) => i > 0 && i !== iE && /^(onde|implementa|no destino|no alvo|destino|alvo)/.test(c)), onde = limpo(iO >= 0 ? l.cels[iO] : "").replace(/^[—-]$/, "");
    // a que perdeu o objeto (mudou o escopo, a norma ou a modelagem) não é trabalho, mesmo sem estar no código
    const semObjeto = l.cels.some((c, i) => i > 0 && marcaDe(c) === limpo(c) && legenda.get(limpo(c)) === "sem-par");
    if (iE > 0) { const lida = valor(l.cels[iE]), s = lida && lida !== "existe" && semObjeto ? "sem-par" : lida; if (!s && marcaDe(l.cels[iE])) semLegenda.add(marcaDe(l.cels[iE])); if (s) for (const id of ids) poe(comEstado, id, { situacao: s, onde }); }
    else { const s = DE_TITULO.find(([re]) => l.titulos.some((t) => t.nivel === 2 && re.test(t.texto)))?.[1]; if (s) for (const id of ids) poe(porSecao, id, { situacao: s, onde }); }
  }
  const regras = comEstado.size ? comEstado : porSecao;
  return regras.size || temas.length ? { arquivo, em: dataDoGit(path.dirname(arquivo), path.basename(arquivo)), repo: limpo(foto.split(/\s+·\s+/)[0]) || null, commit: /\bcommit\s+`?([0-9a-f]{7,40})/i.exec(foto)?.[1] ?? null, regras, semLegenda: [...semLegenda], temas } : null;
}

/** Os arquivos do sistema novo que mudaram depois do commit do confronto; null quando não dá para saber. */
function mudaramDesde(raiz, { repo, commit }) {
  if (!repo || !commit) return null;
  const g = spawnSync("git", ["-C", path.resolve(raiz, repo), "diff", "--name-only", commit, "HEAD"], { encoding: "utf8", maxBuffer: 64 << 20 });
  return g.status === 0 ? g.stdout.split("\n").filter(Boolean) : null;
}
/** O lugar cita algum destes arquivos? Pelo caminho, pelo nome ou pelo nome sem a extensão ("LimiteService:18"). */
const cita = (onde, arquivos) => { const p = new Set(onde.match(/[\w.-]+/g) ?? []); return arquivos.some((f) => { const b = path.basename(f); return p.has(b) || p.has(b.replace(/\.\w+$/, "")); }); };

/** As regras sem id das units que parecem repetir outra com id: metade ou mais das palavras em comum. Só sugere: quem diz é a pessoa. */
export function repetidas(regras) {
  const palavras = (t) => new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []), comId = regras.filter((r) => !r.riscada && !/\/R\d+$/.test(r.id)).map((r) => [r.id, palavras(r.texto)]);
  return regras.filter((r) => !r.riscada && /\/R\d+$/.test(r.id)).flatMap((r) => {
    const p = palavras(r.texto); if (p.size < 3) return [];
    const [id, nota] = comId.map(([id, q]) => { const c = [...p].filter((x) => q.has(x)).length; return [id, c / Math.min(p.size, q.size || 1) * (c >= 3)]; }).sort((a, b) => b[1] - a[1])[0] ?? [];
    return nota >= 0.6 ? [{ id: r.id, de: id }] : [];
  });
}

/** O número das regras sem id de uma unit, fixo desde a foto: a de texto igual, ou quase igual, fica com o que tinha; a nova ganha o
 *  seguinte ao maior já usado, e o número da retirada não volta. → { de: Map(regra → número), ultimo } */
function numerosFixos(u, rs, foto) {
  const base = `${u}/R`, livres = new Map(Object.entries(foto.regras ?? {}).filter(([id]) => id.startsWith(base) && /^\d+$/.test(id.slice(base.length))).map(([id, r]) => [Number(id.slice(base.length)), r.t]));
  const palavras = (t) => new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []), de = new Map();
  let ultimo = Math.max(foto.ultimos?.[u] ?? 0, ...livres.keys());
  const pega = (r, n) => { de.set(r, n); livres.delete(n); };
  for (const r of rs) { const n = [...livres].find(([, t]) => t === r.texto)?.[0]; if (n) pega(r, n); }
  const pares = rs.filter((r) => !de.has(r)).flatMap((r) => { const p = palavras(r.texto); return [...livres].map(([n, t]) => { const q = palavras(t), c = [...p].filter((x) => q.has(x)).length; return [r, n, c >= 3 ? 2 * c / (p.size + q.size) : 0]; }); }).filter((x) => x[2] >= 0.8).sort((a, b) => b[2] - a[2]);
  for (const [r, n] of pares) if (!de.has(r) && livres.has(n)) pega(r, n);
  for (const r of rs) if (!de.has(r)) de.set(r, ++ultimo);
  return { de, ultimo };
}

/** A foto gravada (extracao.json) do projeto, se ela é a da extração em `pasta`; senão, null. */
export function fotoDaPasta(raiz, plan, pasta) {
  try { return path.resolve(pastaDaExtracao(raiz, lerPartes(lerTexto(path.join(raiz, plan, "cobertura.md"))).extracao)) === path.resolve(pasta) ? JSON.parse(lerTexto(path.join(raiz, plan, "extracao.json"))) : null; } catch { return null; }
}

/** A pasta da extração: a que veio, a da linha Documentação do legado do sabia.md ou a do `.reversa/state.json`. Aceita a
 *  pasta dos arquivos ou a que tem o `.reversa/`. */
export function pastaDaExtracao(raiz, pedida = null) {
  const de = (base) => { try { return path.join(base, JSON.parse(lerTexto(path.join(base, ".reversa", "state.json"))).output_folder || "_reversa_sdd"); } catch { return null; } };
  const vale = (p) => p && fs.existsSync(p) && fs.statSync(p).isDirectory();
  const varias = (base) => fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && vale(path.join(base, d.name, "_reversa_sdd"))).map((d) => d.name);
  if (pedida) {
    const p = path.resolve(raiz, pedida), dentro = [de(p), path.join(p, "_reversa_sdd")].find(vale);
    if (!vale(p)) throw new Error(`a pasta ${pedida} não existe`);
    if (dentro || !varias(p).length) return dentro ?? p;
    throw new Error(`${pedida} tem mais de uma extração: diga qual (${varias(p).map((n) => path.join(pedida, n)).join(", ")})`);
  }
  let linha = null;
  try { linha = /\|\s*Documentação do legado\s*\|\s*`?([^`|(]+?)`?\s*(?:\(|\|)/.exec(lerTexto(path.join(raiz, ".sabia", "sabia.md")))?.[1]?.trim(); } catch { /* sem o sabia.md */ }
  const achada = [linha && !/^(não há|<)/i.test(linha) ? path.resolve(raiz, linha) : null, de(raiz), path.join(raiz, "_reversa_sdd")].find(vale);
  if (achada) return achada;
  const nela = varias(raiz);
  throw new Error(nela.length ? `há extração em ${nela.join(", ")}: diga qual, sabia reversa inventario ${nela[0]}` : "não achei a extração do Reversa: diga a pasta, sabia reversa inventario <pasta>");
}

export const arquivosDe = (dir, filtro, fundo = 4) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((d) => (d.isDirectory() ? (fundo ? arquivosDe(path.join(dir, d.name), filtro, fundo - 1) : []) : filtro(d.name) ? [path.join(dir, d.name)] : []));

const DE_DECISAO = { MIGRAR: "migra", DESCARTAR: "descarta", HUMANA: "humana" }, RESOLVIDA = /✅|\b(RESOLVID|FECHAD|DECIDID|RESPONDID)/i;
/** O que o Curator do Reversa decidiu de cada regra, em título ou em tabela, com o motivo e o risco do discard_log.md. Põe a
 *  `decisao` ({ tipo: migra | descarta | humana, id, motivo, risco, recomendacao, resposta, aberta }) em cada regra e os apelidos
 *  do id do alvo. A decisão humana aberta e a ambiguidade pendente viram pergunta. → { perguntas, avisos } */
function decisoesDe({ alvo, descarte, ambiguas, regras, apelidos, soCatalogo = new Set(), origens = new Map() }) {
  const perguntas = [], avisos = [], soltas = [], conflito = [], porTexto = [], motivos = new Map(fichasDe(descarte).filter((f) => !f.riscada).map((f) => [f.id, f]));
  const palavras = (x) => new Set(x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []);
  // a Origem do modelo do Reversa cita o arquivo da unit, não o id da regra: vale a regra dela com o texto mais parecido
  const parecida = (origem, texto) => {
    const u = /(?:_reversa_sdd\/)?([\w./-]+?)\/(?:\{|requirements|design)/.exec(origem)?.[1], p = palavras(texto);
    if (p.size < 3) return [];
    const [id, nota] = [...regras.values()].filter((r) => !r.riscada && (!u || r.unit === u)).map((r) => { const q = palavras(r.texto), c = [...p].filter((x) => q.has(x)).length; return [r.id, c >= 3 ? c / Math.min(p.size, q.size) : 0]; }).sort((a, b) => b[1] - a[1])[0] ?? [];
    return nota >= 0.6 ? [id] : [];
  };
  for (const f of fichasDe(alvo)) {
    const doId = DE_DECISAO[/^BR-(MIGRAR|DESCARTAR|HUMANA)-/.exec(f.id)?.[1]], sec = f.titulos.map((t) => t.texto).join(" · ");
    const origem = campo(f, /^origem/), temOrigem = Object.keys(f.campos).some((k) => /^origem/.test(k));
    if (f.riscada || (!doId && !(f.tabela && temOrigem)) || (f.tabela && !temOrigem)) { if (doId === "humana" && f.riscada) for (const id of idsDoTexto(`${f.titulo} ${origem}`)) if (regras.has(id)) apelidos.set(f.id, [...new Set([...(apelidos.get(f.id) ?? []), id])]); continue; }
    const tipo = doId ?? (/HUMANA/i.test(sec) ? "humana" : /DESCART|DISCARD/i.test(sec) ? "descarta" : /MIGRA/i.test(sec) ? "migra" : null);
    if (!tipo) continue;
    const texto = campo(f, /^(descri[çc][ãa]o|regra|pergunta|motivo)/) || f.titulo;
    let de = idsDoTexto(`${f.titulo} · ${origem}`).flatMap((x) => (regras.has(x) ? [x] : regras.has(x.split("/").at(-1)) ? [x.split("/").at(-1)] : (apelidos.get(x) ?? []).filter((y) => regras.has(y))));
    if (!de.length && (de = parecida(origem, texto)).length) porTexto.push(f.id);
    de = [...new Set(de)];
    apelidos.set(f.id, [...new Set([...(apelidos.get(f.id) ?? []), ...de])]);
    const d = motivos.get(f.id) ?? f, status = campo(f, /^(status|situa)/), aberta = tipo === "humana" && !RESOLVIDA.test(`${status} ${f.titulo}`);
    const x = { tipo, id: f.id, motivo: tipo === "descarta" ? campo(d, /^(justificativa|motivo)/) || campo(f, /^motivo/) : campo(f, /^justificativa/), risco: campo(d, /^risco/), recomendacao: campo(f, /^recomenda/), resposta: tipo === "humana" && !aberta ? status || f.titulo : "", aberta };
    if (!de.length) soltas.push(f.id);
    if (aberta) perguntas.push({ id: f.id, texto: [texto, campo(f, /^op[çc][õo]es/) && `Opções: ${campo(f, /^op[çc][õo]es/)}`, x.recomendacao && `Recomendação: ${x.recomendacao}`].filter(Boolean).join(" · "), cor: "🔴", respondida: false, linha: f.linha, citados: de, unit: null, migracao: true });
    const daOrigem = /_reversa_sdd\/([\w./-]+?)\/(?:requirements|design)\.md/.exec(origem)?.[1];
    for (const id of de) {
      if (daOrigem && !origens.has(id)) origens.set(id, daOrigem);
      const r = regras.get(id), v = r.decisao, peso = (y) => (y.aberta ? 3 : y.tipo === "migra" ? 2 : y.tipo === "humana" ? 1 : 0);
      if (v && v.tipo !== tipo && [v.tipo, tipo].includes("descarta") && [v.tipo, tipo].includes("migra")) conflito.push(id);
      if (!v || peso(x) > peso(v)) r.decisao = { ...x, resposta: x.resposta || v?.resposta || "" }; else if (x.resposta) v.resposta ||= x.resposta;
    }
  }
  // a ambiguidade que já é uma decisão humana é a mesma dúvida; a que tem qualquer linha dizendo que fechou, está fechada
  const amb = new Map();
  for (const f of fichasDe(ambiguas).filter((x) => /^AMB-/.test(x.id))) amb.set(f.id, [...(amb.get(f.id) ?? []), f]);
  const jaEh = new Set(fichasDe(alvo).map((f) => f.id).filter((id) => /^BR-HUMANA-/.test(id)));
  for (const [id, fs_] of amb) {
    const tudo = fs_.map((f) => `${f.titulo} ${Object.values(f.campos).join(" ")}`).join(" "), f = fs_[0], citados = idsDoTexto(tudo);
    if (fs_.some((x) => x.riscada) || RESOLVIDA.test(tudo) || /REFERID/i.test(tudo) || !/PENDENTE|ABERT/i.test(tudo) || citados.some((c) => jaEh.has(c))) continue;
    perguntas.push({ id, texto: campo(f, /^(descri[çc][ãa]o|regra|quest[ãa]o|pergunta)/) || f.titulo, cor: "🔴", respondida: false, linha: f.linha, citados: citados.filter((c) => regras.has(c)), unit: null, migracao: true });
  }
  const sem = [...regras.values()].filter((r) => !r.riscada && !r.decisao && !soCatalogo.has(r.id)).map((r) => r.id);
  if (sem.length) avisos.push(`a migração do Reversa não decidiu ${plural(sem.length, "regra", "regras")} (foram escritas depois?): ${compacta(sem)}`);
  if (conflito.length) avisos.push(`a migração manda migrar e descartar a mesma regra (vale migrar até a pessoa dizer): ${compacta([...new Set(conflito)])}`);
  if (porTexto.length) avisos.push(`decisões ligadas à regra pelo texto, porque a Origem não traz o id (confira): ${compacta(porTexto)}`);
  if (soltas.length) avisos.push(`decisões da migração que não dizem de que regra são: ${compacta(soltas)}`);
  return { perguntas, avisos };
}

/** O que a extração tem e esta leitura não aproveitou, para a pessoa saber: [texto]. */
function naoLidoDe({ pasta, ler, regras, apelidos, units, daUnit, deFora, comparacoes, usado, perguntas, arquivosDaUnit }) {
  const out = [], conhecido = (x) => regras.has(x) || apelidos.has(x) || regras.has(x.split("/").at(-1)) || apelidos.has(x.split("/").at(-1)) || perguntas.some((p) => p.id === x);
  for (const [f, rs] of deFora) {
    const la = new Set(rs.map((r) => r.id)), aqui = [...regras.values()].filter((r) => !r.riscada), soLa = [...la].filter((id) => !conhecido(id));
    out.push(`outro catálogo, fora da raiz, ${f}: ${plural(la.size, "regra", "regras")}, ${soLa.length} só nele e ${aqui.filter((r) => !la.has(r.id)).length} só na extração lida; pergunte qual dos dois vale`);
  }
  // o arquivo com tabela de regras que ficou de fora
  for (const f of arquivosDe(pasta, (n) => n.endsWith(".md") && n !== "business-rules.md" && n !== "requirements.md", 2)) {
    const nome = path.relative(pasta, f).split(path.sep).join("/");
    if (comparacoes.includes(f) || f === usado || nome.split("/").some((p) => p === "migration" || p.startsWith("."))) continue;
    const novas = [...new Set(regrasDoArquivo(lerTexto(f), { catalogo: true }).filter((r) => r.id && !r.riscada && !OUTROS_IDS.test(r.id) && !conhecido(r.id)).map((r) => r.id))];
    if (novas.length) out.push(`${nome} tem ${plural(novas.length, "regra que não está", "regras que não estão")} no catálogo nem numa unit: ${compacta(novas.slice(0, 12))}${novas.length > 12 ? "…" : ""}`);
  }
  // a comparação que não diz a situação numa coluna Estado
  for (const f of comparacoes) if (f !== usado) { const c = lerConfronto(f, { conhece: conhecido }), n = [...linhasDe(lerTexto(f))].filter((l) => l.cels && ID.test(limpo(l.cels[0]))).length; if (n && !c?.regras.size) out.push(`${path.basename(f)} compara ${plural(n, "linha", "linhas")} sem a coluna Estado, ou por tema: passe para o confronto do projeto, com as regras e a situação de cada uma`); }
  const vazias = units.filter((u) => u.requisitos.length && !daUnit.get(u.nome)?.length).map((u) => u.nome);
  if (vazias.length) out.push(`${plural(vazias.length, "unit tem", "units têm")} requisitos e nenhuma regra lida: ${vazias.join(", ")}`);
  // o id com a forma dos ids das regras, citado e sem texto em lugar nenhum
  const base = (id) => id.split("/").at(-1).replace(/\d+[a-z]?$/, ""), formas = new Set([...regras.keys()].filter((id) => !/\/R\d+$/.test(id)).map(base)), soltos = new Map();
  for (const u of units) for (const a of arquivosDaUnit) for (const id of idsDoTexto(ler(u.nome, a) ?? "")) if (formas.has(base(id)) && !conhecido(id) && !conhecido(`${u.nome}/${id}`)) soltos.set(id, u.nome);
  if (soltos.size) out.push(`${plural(soltos.size, "id de regra citado", "ids de regra citados")} sem o texto da regra: ${compacta([...soltos.keys()].sort().slice(0, 30))}${soltos.size > 30 ? "…" : ""}`);
  return out;
}

/** A extração lida: { pasta, em, units, regras, perguntas, divergencias, descartadas, semDecisao, apelidos, avisos }. A regra que está no
 *  catálogo (`business-rules.md`) e numa unit é uma só, com a confiança mais baixa das duas; a linha da unit sem id próprio que
 *  cita a do catálogo não conta outra vez, e a sem id nem citação ganha um (`<unit>/R1`). Com o confronto (o arquivo que veio,
 *  ou o confronto*.md e cruzamento*.md da raiz da extração), cada regra leva `destino`: a situação no sistema novo. */
export function lerExtracao(pasta, { confronto = null, raiz = ".", foto = null } = {}) {
  const ler = (...f) => { try { return lerTexto(path.join(pasta, ...f)); } catch { return null; } };
  const nomesDasUnits = arquivosDe(pasta, (n) => n === "requirements.md", 2).map((f) => path.relative(pasta, path.dirname(f)).split(path.sep).join("/")).filter((u) => u && !u.split("/").some((p) => NAO_E_UNIT.has(p)));
  if (!nomesDasUnits.length && ler("business-rules.md") == null) throw new Error(`${pasta} não tem units (pastas com requirements.md) nem business-rules.md: não é uma extração do Reversa completa`);
  const regras = new Map(), avisos = [], confiancas = [], apelidos = new Map();
  const poe = (id, r, unit, arquivo) => {
    const v = regras.get(id);
    if (!v) { regras.set(id, { id, texto: r.texto, cor: r.cor, alcance: r.alcance ?? null, evidencia: r.evidencia || "", decisao: null, riscada: r.riscada, unit, arquivo, linha: r.linha, paridade: [], cenarios: [] }); return; }
    if (r.cor && v.cor && r.cor !== v.cor) { confiancas.push(`${id}: ${v.cor} em ${v.arquivo}, ${r.cor} em ${arquivo}`); if (COR.indexOf(r.cor) < COR.indexOf(v.cor)) v.cor = r.cor; }
    v.cor ??= r.cor; v.unit ??= unit; v.riscada ||= r.riscada; v.evidencia ||= r.evidencia || "";
  };
  for (const r of regrasDoArquivo(ler("business-rules.md") ?? "", { catalogo: true })) if (r.id) poe(r.id, r, null, "business-rules.md");
  const outros = arquivosDe(pasta, (n) => n === "business-rules.md", 3).map((f) => path.relative(pasta, f).split(path.sep).join("/")).filter((f) => f.includes("/") && !f.split("/").some((p) => NAO_E_UNIT.has(p)));
  // com a migration/, de fora dela só o requirements.md da unit é lido: o catálogo fora da raiz nem o design, tasks e questions dão unit ou id
  const temAlvo = ler("migration", "target_business_rules.md") != null, arquivosDaUnit = temAlvo ? ["requirements.md"] : ["requirements.md", "design.md", "tasks.md", "questions.md"];
  const deFora = new Map();
  if (!temAlvo) for (const f of outros) { const rs = regrasDoArquivo(ler(f) ?? "", { catalogo: true }).filter((r) => r.id && !r.riscada); if (rs.length) deFora.set(f, rs); }
  const catalogo = new Set(regras.keys()), daUnit = new Map(nomesDasUnits.map((u) => [u, regrasDoArquivo(ler(u, "requirements.md") ?? "")]));
  // o mesmo id em duas units com textos diferentes são duas regras (cada unit numerou as suas)
  const vistos = new Map();
  for (const [u, rs] of daUnit) for (const r of rs) if (r.id && !catalogo.has(r.id)) (vistos.get(r.id) ?? vistos.set(r.id, new Map()).get(r.id)).set(u, r.texto);
  const repetido = (id) => { const m = vistos.get(id); return m && m.size > 1 && new Set(m.values()).size > 1; };
  const units = [], ultimos = {}, naUnit = new Set();
  const la = temAlvo ? `${ler("migration", "risk_register.md") ?? ""}\n\n${ler("migration", "ambiguity_log.md") ?? ""}` : "";
  for (const [u, rs] of daUnit) {
    const arq = `${u}/requirements.md`, texto = ler(u, "requirements.md") ?? "";
    let n = 0;
    const semId = rs.filter((r) => !r.id && !r.citados.some((c) => catalogo.has(c))), fixos = foto && numerosFixos(u, semId, foto);
    for (const r of rs) {
      const citados = r.citados.filter((c) => catalogo.has(c));
      if (!r.id) { n++; if (citados.length) { for (const c of citados) { regras.get(c).unit ??= u; naUnit.add(c); } continue; } }
      const id = !r.id ? `${u}/R${fixos ? fixos.de.get(r) : n}` : repetido(r.id) ? `${u}/${r.id}` : r.id;
      poe(id, r, u, arq);
      naUnit.add(id);
      if (citados.length) apelidos.set(id, citados);
    }
    if (fixos?.ultimo || semId.length) ultimos[u] = fixos ? fixos.ultimo : n;
    const unit = { nome: u, titulo: limpo(/^#\s+(.+)$/m.exec(texto)?.[1] ?? u), requisitos: [], divergencias: [], perguntas: [], ...(temAlvo && { rnf: [], moscow: [] }) };
    for (const l of linhasDe(texto)) if (l.cels) {
      const cab = nomes(l.cab), id = ID.exec(limpo(l.cels[0]).replace(/~/g, ""))?.[0], req = cab.findIndex((c) => /^(requisito|requirement)$/.test(c));
      // com a migration/, os Requisitos Não Funcionais são candidatos, inferidos do código: quem aceita ou descarta é quem tem `produto`
      if (temAlvo && l.titulos.some((t) => /n[ãa]o[\s-]+funcionais/i.test(t.texto))) {
        const i = cab.findIndex((c) => /^requisito/.test(c)), col = (re) => limpo(l.cels[cab.findIndex((c) => re.test(c))]);
        if (i >= 0 && limpo(l.cels[i]) && !riscado(l.cels[0]) && !riscado(l.cels[i])) unit.rnf.push({ id: `${u}/${id && /^RNF-/.test(id) ? id : `RNF-${String(unit.rnf.length + 1).padStart(2, "0")}`}`, texto: limpo(l.cels[i]), tipo: i > 0 && !id ? limpo(l.cels[0]) : col(/^tipo/), evidencia: lugarDe(col(EVIDENCIA)) || col(EVIDENCIA), cor: corDe(l.cels.join(" ")), linha: l.linha });
        continue;
      }
      // a ordem de corte de escopo: | Requisito | MoSCoW | Justificativa |, o requisito em texto livre ou com o id
      if (temAlvo && l.titulos.some((t) => /moscow/i.test(t.texto))) {
        const i = cab.findIndex((c) => /^moscow/.test(c)), r = cab.findIndex((c) => /^requisito/.test(c)), j = cab.findIndex((c) => /^justific/.test(c));
        if (i >= 0 && r >= 0 && limpo(l.cels[r]) && !riscado(l.cels[r])) unit.moscow.push({ requisito: limpo(l.cels[r]), ids: idsDoTexto(l.cels[r]), moscow: limpo(l.cels[i]), justificativa: j >= 0 ? limpo(l.cels[j]) : "", linha: l.linha });
        continue;
      }
      // com a migration/, o RF só sai da seção Requisitos Funcionais; o "Só no cálculo antigo" descreve o legado
      const foraDosRf = temAlvo && (!l.titulos.some((t) => /requisitos\s+funcionais|functional\s+requirements/i.test(t.texto)) || l.titulos.some((t) => /c[áa]lculo\s+antigo/i.test(t.texto)));
      if (id && req > 0 && /^RF-/.test(id) && !foraDosRf) {
        unit.requisitos.push({ id: `${u}/${id}`, texto: limpo(l.cels[req]), prioridade: limpo(l.cels[cab.findIndex((c) => /^prior/.test(c))]), criterio: limpo(l.cels[cab.findIndex((c) => /^crit/.test(c))]) });
        const origem = cab.indexOf("origem");
        if (origem >= 0) apelidos.set(`${u}/${id}`, idsDoTexto(l.cels[origem]));
      } else if (l.titulos.some((t) => /diverg[êe]ncia/i.test(t.texto)) && !riscado(l.cels[0]) && !l.cels.some((c) => /✅[^|]{0,6}(RETIRADA|DISSOLVIDA)/.test(limpo(c)))) unit.divergencias.push({ id: `${u}/${id ?? limpo(l.cels[0])}`, texto: limpo(l.cels.slice(1).sort((a, b) => b.length - a.length)[0]) });
    }
    // com a migration/, as perguntas vêm dela (ambiguity_log) e dos Riscos e Lacunas do requirements.md, não do questions.md da unit
    unit.perguntas = temAlvo ? lacunasDoRequisito(texto, u, { la, regras }) : perguntasDoArquivo(ler(u, "questions.md") ?? "").map((p) => ({ ...p, id: `${u}/${p.id}`, unit: u }));
    units.push(unit);
  }
  // a regra do catálogo que a unit só cita no texto é dela; sem unit nenhuma que a cite, fica em "sem unit"
  const textos = nomesDasUnits.map((u) => [u, new Map(arquivosDaUnit.flatMap((f) => idsDoTexto(ler(u, f) ?? "")).map((id) => [id, 1]))]);
  for (const r of regras.values()) r.unit ??= textos.find(([, t]) => t.has(r.id))?.[0] ?? null;
  const daRaiz = perguntasDoArquivo(ler("questions.md") ?? "", { soTitulos: units.some((u) => u.perguntas.length) }).map((p) => ({ ...p, id: ID.test(p.id) ? p.id : `questions/${p.id}`, unit: null }));
  const perguntas = [...units.flatMap((u) => u.perguntas), ...daRaiz];
  // a fase de migração do Reversa: o que foi decidido de cada regra, e as decisões que ficaram para alguém
  // com a migration/, o catálogo da raiz não é fonte de regras: a regra só dele entra se a migration/ a cita pela Origem, com o texto,
  // a confiança e a evidência dele, e a unit da Origem
  const soCatalogo = new Set(temAlvo ? [...catalogo].filter((id) => !naUnit.has(id)) : []), origens = new Map();
  const dec = temAlvo ? decisoesDe({ alvo: ler("migration", "target_business_rules.md"), descarte: ler("migration", "discard_log.md") ?? "", ambiguas: ler("migration", "ambiguity_log.md") ?? "", regras, apelidos, soCatalogo, origens }) : null;
  for (const id of soCatalogo) { const r = regras.get(id); if (!r.decisao) regras.delete(id); else if (origens.has(id)) r.unit = origens.get(id); }
  if (dec) { perguntas.push(...dec.perguntas); avisos.push(...dec.avisos); }
  for (const p of perguntas) if (p.citados.length && !apelidos.has(p.id)) apelidos.set(p.id, p.citados);
  // com a migration/, só fica a regra que ela manda migrar ou que espera alguém; a descartada vai só a `descartadas`
  const descartadas = [...regras.values()].filter((r) => r.decisao?.tipo === "descarta").map((r) => ({ id: r.id, texto: r.texto, motivo: r.decisao.motivo, risco: r.decisao.risco, cor: r.cor, evidencia: r.evidencia, unit: r.unit, decisao: r.decisao.id }));
  const saem = new Set(dec ? [...regras.values()].filter((r) => !r.riscada && (!r.decisao || r.decisao.tipo === "descarta")).map((r) => r.id) : []);
  const mig = path.join(pasta, "migration");
  for (const f of arquivosDe(path.join(mig, "parity_tests"), (n) => n.endsWith(".feature"))) {
    const nome = path.relative(pasta, f).split(path.sep).join("/");
    const daRegra = (ids) => new Set(ids.flatMap((x) => [x, ...(apelidos.get(x) ?? [])]));
    if (!temAlvo) { for (const id of daRegra(idsDoTexto(lerTexto(f)))) regras.get(id)?.paridade.push(nome); continue; }
    // com a migration/, o cenário cobre a regra do título, do comentário logo acima ou da tag; a faixa do cabeçalho não prova nada
    for (const c of lerFeature(lerTexto(f)).cenarios) {
      for (const id of daRegra(idsDoTexto([c.titulo, ...c.comentarios, ...c.tags.map((t) => t.slice(1))].join(" ")))) {
        const r = regras.get(id);
        if (r && !r.cenarios.some((x) => x.arquivo === nome && x.titulo === c.titulo)) { r.cenarios.push({ arquivo: nome, titulo: c.titulo, tags: c.tags }); if (!r.paridade.includes(nome)) r.paridade.push(nome); }
      }
    }
  }
  // a forma curta (EMP-01 por BIB-EMP-01), quando só uma regra a tem
  const curtas = new Map();
  for (const id of regras.keys()) { const c = /^[A-Z]\w*-([A-Z]+-\d+\w*)$/.exec(id)?.[1]; if (c) curtas.set(c, [...(curtas.get(c) ?? []), id]); }
  for (const [c, ids] of curtas) if (ids.length === 1 && !regras.has(c) && !apelidos.has(c)) apelidos.set(c, ids);
  // o confronto com o destino: o id do alvo (BR-…) vale pelo da regra, e a linha da unit não herda a do catálogo
  if (confronto && !fs.existsSync(confronto)) throw new Error(`o confronto ${confronto} não existe`);
  const conhece = (x) => regras.has(x) || apelidos.has(x), comparacoes = arquivosDe(pasta, (n) => /^(confronto|cruzamento|compara[çc]).*\.md$/i.test(n), 0);
  const destino = confronto ? lerConfronto(confronto, { conhece }) : comparacoes.map((f) => lerConfronto(f, { conhece })).filter((c) => c && [...c.regras.keys()].some((id) => regras.has(id))).sort((a, b) => b.regras.size - a.regras.size)[0] ?? null;
  if (confronto && !destino) throw new Error(`${confronto} não tem a tabela do confronto (o id da regra na primeira coluna, a coluna Estado e, se as marcas forem próprias, a legenda delas)`);
  for (const [id, x] of destino?.regras ?? []) for (const alvoDe of regras.has(id) ? [id] : apelidos.get(id) ?? []) if (regras.has(alvoDe)) regras.get(alvoDe).destino ??= { ...x };
  // a foto envelhece: a regra cujo lugar mudou depois do commit do confronto volta a "a conferir"
  const mudaram = destino && mudaramDesde(raiz, destino);
  if (mudaram?.length) for (const r of regras.values()) if (r.destino?.onde && cita(r.destino.onde, mudaram)) Object.assign(r.destino, { situacao: "indefinida", mudou: true });
  const velhas = [...regras.values()].filter((r) => r.destino?.mudou).map((r) => r.id);
  if (velhas.length) avisos.push(`o sistema novo mudou depois do confronto (commit ${destino.commit}) no lugar destas regras, que voltam a "a conferir": ${compacta(velhas)}`);
  if (destino?.commit && !mudaram) avisos.push(`não deu para comparar o confronto com o sistema novo de hoje: confira o repositório ${destino.repo} e o commit ${destino.commit}`);
  if (destino?.temas.length) avisos.push(`comparação por tema sem as regras de cada um: ${compacta(destino.temas)} (escreva no confronto as regras que o tema resolve, com intervalo se couber)`);
  if (destino?.semLegenda.length) avisos.push(`marcas do confronto sem legenda, e as regras delas ficam sem situação: ${destino.semLegenda.join(", ")} (diga no próprio arquivo o que valem: a tabela Marca | Significado)`);
  const sem = [...regras.values()].filter((r) => !r.cor && !r.riscada && !saem.has(r.id)).map((r) => r.id);
  if (sem.length) avisos.push(`${plural(sem.length, "regra", "regras")} sem a confiança escrita, ${sem.length === 1 ? "cobrada" : "cobradas"} como 🟢: ${compacta(sem)}`);
  return { pasta, em: dataDoGit(pasta, "."), destino: destino && { arquivo: destino.arquivo, em: destino.em, repo: destino.repo, commit: destino.commit }, decidida: Boolean(dec), naoLido: naoLidoDe({ pasta, ler, regras, apelidos, units, daUnit, deFora, comparacoes, usado: destino?.arquivo, perguntas, arquivosDaUnit }), units, regras: [...regras.values()].filter((r) => !saem.has(r.id)), ultimos, perguntas, divergencias: { units: units.flatMap((u) => u.divergencias), confianca: confiancas }, descartadas, semDecisao: [...saem].filter((id) => !regras.get(id).decisao), apelidos, avisos };
}

/** O que precisa de dono: a regra 🔴 e a pergunta sem resposta que não é só 🟡 ou 🟢. */
const lacunasDe = (ext) => [...ext.regras.filter((r) => r.cor === "🔴" && !r.riscada), ...ext.perguntas.filter((p) => !p.respondida && (p.cor ?? "🔴") === "🔴")];

/** O leitor dos ids de regra de um texto livre: abre o intervalo ("BIB-EMP-01..07", "emprestimo/R3..5"), aceita a unit na frente e
 *  troca o apelido (o id do alvo, a linha da unit) pelas regras dele. O que não é da extração vai a `desconhecidos`. */
export function leitorDeIds(conhecidos, apelidos = new Map(), desconhecidos = new Set()) {
  return (texto) => {
    const s = new Set();
    // "emprestimo/R3", a regra sem id da unit, não tem a forma dos outros ids; o intervalo dela é "emprestimo/R3..5"
    const semId = [...String(texto).matchAll(/((?:[\p{L}\d_.-]+\/)+)R(\d+)(?:\s*\.\.\.?\s*R?(\d+))?(?![\w-])/gu)].flatMap((m) => Array.from({ length: Math.min(999, Math.max(0, Number(m[3] ?? m[2]) - Number(m[2]))) + 1 }, (_, i) => `${m[1]}R${Number(m[2]) + i}`));
    // o id sem número no fim ("questions/T6") se cita como está
    const soltos = (String(texto).match(/[\p{L}\d_.-]+(?:\/[\p{L}\d_.-]+)*/gu) ?? []).map((x) => x.replace(/[.-]+$/, "")).filter((x) => conhecidos.has(x));
    for (const cru of new Set([...idsDoTexto(texto), ...semId, ...soltos])) {
      // "emprestimo/BIB-EMP-01" é a BIB-EMP-01: a unit na frente só decide quando o id se repete
      const id = conhecidos.has(cru) ? cru : conhecidos.has(cru.split("/").at(-1)) ? cru.split("/").at(-1) : cru;
      if (!conhecidos.has(id)) { desconhecidos.add(cru); continue; }
      s.add(id); for (const a of apelidos.get(id) ?? []) s.add(a);
    }
    return s;
  };
}

/** A cobertura: `itens` são [{ item, texto }], com os ids que a Fonte cita; `fora`, os textos do "não vai"; `existe`, os do
 *  "já existe" no destino; `perguntas`, os das perguntas com dono. Citar a linha da unit cobre a do catálogo que ela detalha; o contrário não.
 *  → { total, cobertas, existem, fora, faltam, refaz, semProva, inferidas, lacunas, lacunasTotal, desconhecidos, porItem } */
export function coberturaDe(ext, { itens = [], fora = [], existe = [], perguntas = [] }) {
  const regras = new Map(ext.regras.map((r) => [r.id, r])), conhecidos = new Set([...regras.keys(), ...ext.descartadas.map((d) => d.id), ...ext.perguntas.map((p) => p.id), ...ext.apelidos.keys(), ...ext.units.flatMap((u) => u.requisitos.map((r) => r.id)), ...ext.divergencias.units.map((d) => d.id)]);
  const desconhecidos = new Set(), abre = leitorDeIds(conhecidos, ext.apelidos, desconhecidos);
  const porItem = new Map(itens.map((i) => [i.item, [...abre(i.texto)].filter((x) => regras.has(x))])), nosItens = new Set([...porItem.values()].flat());
  const naoVai = new Set(fora.flatMap((t) => [...abre(t)])), pronta = new Set(existe.flatMap((t) => [...abre(t)])), comDono = new Set(perguntas.flatMap((t) => [...abre(t)]));
  const verdes = ext.regras.filter((r) => !r.riscada && (r.cor ?? "🟢") === "🟢"), aberta = (r) => !nosItens.has(r.id) && !naoVai.has(r.id) && !pronta.has(r.id), lac = lacunasDe(ext);
  return { total: verdes.length, cobertas: verdes.filter((r) => nosItens.has(r.id)).length, existem: verdes.filter((r) => !nosItens.has(r.id) && pronta.has(r.id)).length, fora: verdes.filter((r) => !nosItens.has(r.id) && !pronta.has(r.id) && naoVai.has(r.id)).length,
    // o item que refaz o que o destino já faz, e o "já existe" que o confronto não confirma
    refaz: [...porItem].map(([item, ids]) => ({ item, ids: ids.filter((id) => regras.get(id).destino?.situacao === "existe") })).filter((x) => x.ids.length), semProva: [...pronta].filter((id) => regras.get(id)?.destino && regras.get(id).destino.situacao !== "existe"), faltam: verdes.filter(aberta),
    semConfronto: ext.destino ? ext.regras.filter((r) => !r.riscada && !r.destino && !naoVai.has(r.id)).map((r) => r.id) : [],
    inferidas: ext.regras.filter((r) => !r.riscada && r.cor === "🟡" && aberta(r)), lacunasTotal: lac.length, lacunas: lac.filter((l) => ![l.id, ...(l.migracao ? l.citados : [])].some((id) => comDono.has(id) || naoVai.has(id))), desconhecidos: [...desconhecidos], porItem };
}

const porUnit = (rs) => { const m = new Map(); for (const r of rs) m.set(r.unit ?? "sem unit", [...(m.get(r.unit ?? "sem unit") ?? []), r.id]); return [...m].map(([u, ids]) => `${u}: ${compacta(ids)}`); };

/** Os erros e os avisos da cobertura, no texto que o `sabia projeto` e o `sabia reversa cobertura` mostram. */
export const errosDaCobertura = (c) => [
  ...c.faltam.length ? [`${plural(c.faltam.length, "regra 🟢 fora", "regras 🟢 fora")} dos itens, do "já existe" e do "não vai":\n${porUnit(c.faltam).map((l) => `    ${l}`).join("\n")}`] : [],
  ...c.lacunas.length ? [`${plural(c.lacunas.length, "lacuna 🔴", "lacunas 🔴")} sem pergunta com dono:\n${porUnit(c.lacunas).map((l) => `    ${l}`).join("\n")}`] : [],
];
export const avisosDaCobertura = (c) => [...(c.desconhecidos.length ? [`a Fonte cita o que a extração não tem: ${compacta(c.desconhecidos)}`] : []), ...(c.inferidas.length ? [`${plural(c.inferidas.length, "regra 🟡", "regras 🟡")} sem item (confira no código): ${compacta(c.inferidas.map((r) => r.id))}`] : []),
  ...c.refaz.map((x) => `${x.item} leva o que o confronto dá como pronto no destino: ${compacta(x.ids)}`), ...(c.semProva.length ? [`"já existe" que o confronto não confirma: ${compacta(c.semProva)}`] : []),
  ...(c.semConfronto.length ? [`${plural(c.semConfronto.length, "regra ainda não comparada", "regras ainda não comparadas")} com o sistema novo: ${compacta(c.semConfronto)}`] : [])];
export const resumoDaCobertura = (c) => `cobertura do legado: ${c.cobertas} de ${plural(c.total, "regra 🟢", "regras 🟢")} em itens${c.existem ? ` · ${c.existem} já ${c.existem === 1 ? "existe" : "existem"} no destino` : ""}${c.fora ? ` · ${c.fora} não ${c.fora === 1 ? "vai" : "vão"}` : ""} · ${c.lacunasTotal - c.lacunas.length} de ${plural(c.lacunasTotal, "lacuna 🔴", "lacunas 🔴")} com dono`;

const COLUNAS_RNF = ["Candidato a RNF", "Unit", "Tipo", "Evidência", "Decisão", "Motivo", "Por", "Em"];
/** O cobertura.md do planejamento: a extração, o que vale quando os dois sistemas discordam, o item da virada, o que cada item
 *  cobre (sem `itens`, na migração, a tabela não vai: as fichas dizem), as perguntas com o prazo, o que já existe, o que não vai
 *  (com a coluna Código morto, quando alguma é), os candidatos a RNF (só a migração: `rnf`, os das units que migram) e, depois, as
 *  exceções e as descobertas. */
export const textoDaCobertura = ({ extracao, em, confronto = null, politica = null, virada = null, molde = null, itens = null, perguntas, existe = [], fora, rnf = [] }) => {
  const cel = (x) => String(x ?? "").replace(/(?<!\\)\|/g, "\\|"), tab = (cols, ls) => `| ${cols.join(" | ")} |\n${"|---".repeat(cols.length)}|\n${ls.map((l) => `| ${l.map(cel).join(" | ")} |\n`).join("")}`;
  return `# Cobertura do legado\n\n**Extração:** ${extracao}${em ? ` · de ${em}` : ""}\n${confronto ? `**Confronto:** ${confronto}\n` : ""}${politica ? `**Quando discordam:** ${politica}\n` : ""}${virada ? `**Virada:** ${virada}\n` : ""}${molde ? `**Molde:** ${molde}\n` : ""}\n${itens ? `## Itens\n\n${tab(["Item", "Fonte"], itens.map((i) => [i.item, i.texto]))}\n` : ""}## Perguntas\n\n${tab(["Pergunta", "Dono", "Até", "Segura", "Fonte", "Resposta", "Id"], perguntas.map((p, k) => [p.pergunta, p.dono, p.ate, p.segura.join(", "), p.fonte, p.resposta, idsDasPerguntas(perguntas.map((x) => ({ Id: x.id })))[k]]))}\n## Já existe\n\n${tab(["Já existe", "Onde", "Em", "Aprovado por"], existe.map((f) => [f.regras, f.onde, f.em, f.por]))}\n## Não vai\n\n${fora.some((f) => f.morto) ? tab(["Não vai", "Motivo", "Código morto", "Em", "Aprovado por"], fora.map((f) => [f.regras, f.motivo, f.morto ? "sim" : "", f.em, f.por])) : tab(["Não vai", "Motivo", "Em", "Aprovado por"], fora.map((f) => [f.regras, f.motivo, f.em, f.por]))}${rnf.length ? `\n## Candidato a RNF\n\n${tab(COLUNAS_RNF, rnf.map((x) => [x.texto, x.unit, x.tipo, x.evidencia, x.decisao, x.motivo, x.por, x.em]))}` : ""}`;
};

/** As Descobertas do cobertura.md, cada uma com o id dela (DES-01): o gravado, ou o próximo livre na linha que ainda não tem. */
export function descobertasDe(texto) {
  const ls = tabela(texto, "Descoberta").filter((l) => limpo(l["O que diz"])), temId = (l) => /^DES-\d+$/i.test(limpo(l.Descoberta));
  let n = Math.max(0, ...ls.filter(temId).map((l) => Number(limpo(l.Descoberta).slice(4))));
  return ls.map((l) => ({ id: temId(l) ? limpo(l.Descoberta).toUpperCase() : `DES-${String(++n).padStart(2, "0")}`, texto: limpo(l["O que diz"]), onde: limpo(l.Onde), item: limpo(l.Item) }));
}
/** Os ids das Perguntas do cobertura.md (PER-01), na ordem das linhas: o gravado, ou o próximo livre na linha que ainda não tem. */
export function idsDasPerguntas(ls) {
  let n = Math.max(0, ...ls.map((l) => Number(/^PER-(\d+)$/i.exec(limpo(l.Id))?.[1] ?? 0)));
  return ls.map((l) => (/^PER-\d+$/i.test(limpo(l.Id)) ? limpo(l.Id).toUpperCase() : `PER-${String(++n).padStart(2, "0")}`));
}
/** As partes que o rascunho e o cobertura.md têm em comum. */
export const lerPartes = (texto) => ({
  politica: limpo(/^\*\*Quando discordam:\*\*[ \t]*(.*)$/m.exec(texto)?.[1]) || null, virada: limpo(/^\*\*Virada:\*\*[ \t]*(.*)$/m.exec(texto)?.[1]) || null, molde: limpo(/^\*\*Molde:\*\*[ \t]*(.*)$/m.exec(texto)?.[1]) || null,
  excecoes: tabela(texto, "Exceção").filter((l) => limpo(l["Exceção"])).map((l) => ({ regras: limpo(l["Exceção"]), motivo: limpo(l.Motivo), por: limpo(l["Aceita por"]), em: limpo(l.Em) })),
  descobertas: descobertasDe(texto),
  extracao: limpo(/^\*\*Extração:\*\*\s*(.+?)(?:\s+·.*)?$/m.exec(texto)?.[1]) || null,
  confronto: limpo(/^\*\*Confronto:\*\*\s*(.+?)(?:\s+·.*)?$/m.exec(texto)?.[1]) || null,
  existe: tabela(texto, "Já existe").filter((l) => limpo(l["Já existe"])).map((l) => ({ regras: limpo(l["Já existe"]), onde: limpo(l.Onde), em: limpo(l.Em), por: limpo(l["Aprovado por"]) })),
  perguntas: tabela(texto, "Pergunta").filter((l) => limpo(l.Pergunta)).map((l, k, ls) => ({ id: idsDasPerguntas(ls)[k], pergunta: limpo(l.Pergunta), dono: limpo(l.Dono), segura: limpo(l.Segura).split(/[,;]\s*/).filter((x) => x && !semValor(x)), fonte: limpo(l.Fonte), ate: semValor(l["Até"]) ? "" : limpo(l["Até"]), resposta: semValor(l.Resposta) ? "" : limpo(l.Resposta) })),
  rnf: tabela(texto, "Candidato a RNF").filter((l) => limpo(l["Candidato a RNF"])).map((l) => ({ texto: limpo(l["Candidato a RNF"]), unit: limpo(l.Unit), tipo: limpo(l.Tipo), evidencia: limpo(l["Evidência"]), decisao: limpo(l["Decisão"]).toLowerCase(), motivo: limpo(l.Motivo), por: limpo(l.Por), em: limpo(l.Em) })),
  fora: tabela(texto, "Não vai").filter((l) => limpo(l["Não vai"])).map((l) => ({ regras: limpo(l["Não vai"]), motivo: limpo(l.Motivo), em: limpo(l.Em), por: limpo(l["Aprovado por"]), morto: /^sim$/i.test(limpo(l["Código morto"])) })),
});

/** A situação da pergunta, calculada e não gravada: respondida (com Resposta), vencida (sem ela e com o Até antes de hoje) ou aberta. */
export const situacaoDaPergunta = (p, hoje) => (p.resposta ? "respondida" : /^\d{4}-\d{2}-\d{2}$/.test(p.ate ?? "") && p.ate < hoje ? "vencida" : "aberta");

/** As fichas das fatias da migração (as que têm `tipo_fatia`), em `<plan>/fatias/<pasta>/<pasta>.json`. */
export function fichasDaMigracao(raiz, plan) {
  const dir = path.join(raiz, plan, "fatias"); let nomes = []; try { nomes = fs.readdirSync(dir); } catch { /* sem fichas */ }
  return nomes.map((n) => path.join(dir, fichaDaPasta(n))).filter((f) => fs.existsSync(f)).map(lerDoc).filter((d) => d.id && d.tipo_fatia);
}

/** `sabia reversa cobertura`: o cobertura.md gravado contra a extração. O item cancelado não cobre nada. */
/** O que cada item cobre: as `regras` das fichas da migração (a fonte `<unit>/requirements.md § <id>`) e, no item sem elas (o
 *  projeto antigo), a Fonte da tabela Itens do cobertura.md. → [{ item, texto }] */
export function itensDaCobertura(raiz, plan, texto) {
  const dasFichas = fichasDaMigracao(raiz, plan).filter((d) => d.regras?.length)
    .map((d) => ({ item: d.id, texto: d.regras.map((r) => String(r.fonte).split("§").at(-1).trim()).join(", ") }));
  return [...dasFichas, ...tabela(texto, "Item").filter((l) => limpo(l.Item) && !dasFichas.some((x) => mesmoId(x.item, limpo(l.Item)))).map((l) => ({ item: limpo(l.Item), texto: l.Fonte }))];
}

export function coberturaDoProjeto({ projeto = ".", equipe = null, pasta = null }) {
  const raiz = path.resolve(projeto), plan = equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz), arquivo = `${plan}/cobertura.md`;
  let texto, linhas = [];
  try { texto = lerTexto(path.join(raiz, arquivo)); } catch { throw new Error(`${arquivo} não existe: ele nasce com o projeto que saiu de uma extração (sa-planejamento.projeto)`); }
  try { linhas = tabela(lerTexto(path.join(raiz, plan, "backlog.md")), "id"); } catch { /* sem o backlog, nenhum item cobre */ }
  const p = lerPartes(texto), avisos = [], itens = itensDaCobertura(raiz, plan, texto).filter((i) => {
    const l = linhas.find((x) => mesmoId(x.id, i.item)), vale = l && !/^cancelad[ao]$/.test(l.status);
    if (!vale) avisos.push(`${i.item} ${l ? "foi cancelado" : "não está no backlog"}: o que ele cobria volta a faltar`);
    return vale;
  });
  const sdd = pastaDaExtracao(raiz, pasta ?? p.extracao), ext = lerExtracao(sdd, { confronto: p.confronto && path.resolve(raiz, p.confronto), raiz, foto: fotoDaPasta(raiz, plan, sdd) }), c = coberturaDe(ext, { itens, existe: p.existe.map((x) => x.regras), fora: p.fora.map((f) => f.regras), perguntas: p.perguntas.map((x) => x.fonte) });
  // a descoberta é regra como as outras: o item dela a cobre, e ela pede prova
  for (const d of p.descobertas) {
    const donos = d.item.split(/,\s*/).filter((x) => linhas.some((l) => mesmoId(l.id, x) && !/^cancelad[ao]$/.test(l.status)));
    if (!donos.length) avisos.push(`${d.id}, uma descoberta, está sem item que a leve`);
    for (const x of donos) { const k = [...c.porItem.keys()].find((y) => mesmoId(y, x)) ?? x; c.porItem.set(k, [...(c.porItem.get(k) ?? []), d.id]); }
  }
  const semDono = p.existe.filter((x) => !x.por).map((x) => x.regras);
  if (semDono.length) avisos.push(`"já existe" sem quem aprovou: ${semDono.join(", ")}`);
  const semMotivo = p.rnf.filter((x) => /^descartad[oa]$/.test(x.decisao) && !x.motivo).map((x) => x.texto);
  if (semMotivo.length) avisos.push(`candidato a RNF descartado sem o motivo: ${semMotivo.join(", ")}`);
  return { arquivo, extracao: ext, partes: p, linhas, ...c, porItem: Object.fromEntries(c.porItem), erros: errosDaCobertura(c), avisos: [...avisos, ...avisosDaCobertura(c)], texto: resumoDaCobertura(c) };
}

/** O inventário no terminal: a extração inteira, ou uma unit com cada regra, requisito, pergunta e divergência. */
export function textoDoInventario(ext, { unit = null } = {}) {
  const corta = (t, n = 150) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t), vivas = ext.regras.filter((r) => !r.riscada), lac = new Set(lacunasDe(ext).map((l) => l.id));
  const de = (rs, c) => rs.filter((r) => (r.cor ?? "🟢") === c).length;
  if (unit) {
    const u = ext.units.find((x) => minus(x.nome) === minus(unit)), semUnit = minus(unit) === "sem unit" || unit === "-";
    if (!u && !semUnit) throw new Error(`a extração não tem a unit ${unit}: ${ext.units.map((x) => x.nome).join(", ")}`);
    const rs = vivas.filter((r) => r.unit === (u?.nome ?? null)), bloco = (t, ls) => (ls.length ? ["", t, ...ls] : []);
    return [`${u ? `${u.titulo} (${u.nome})` : "Regras do catálogo que nenhuma unit cita"}`,
      ...bloco("Regras", rs.map((r) => `${r.cor ?? "·"} ${r.id}  ${corta(r.texto)}${r.decisao ? `  [${r.decisao.aberta ? "decisão pendente" : { migra: "migra", descarta: "descarte proposto na migração", humana: "decidida" }[r.decisao.tipo]}${r.decisao.tipo === "descarta" && r.decisao.motivo ? `: ${corta(r.decisao.motivo, 90)}` : ""}]` : ""}${r.destino ? `  [${SITUACOES[r.destino.situacao]}${r.destino.onde ? `: ${corta(r.destino.onde, 90)}` : ""}]` : ""}`)),
      ...bloco("Requisitos e critério de aceite", (u?.requisitos ?? []).map((r) => `${r.id}${r.prioridade ? ` [${r.prioridade}]` : ""}  ${corta(r.texto)}${r.criterio ? ` → ${corta(r.criterio, 90)}` : ""}`)),
      ...bloco("Perguntas abertas", (u?.perguntas ?? []).filter((p) => !p.respondida).map((p) => `${p.cor ?? "🔴"} ${p.id}  ${corta(p.texto)}`)),
      ...bloco("Divergências", (u?.divergencias ?? []).map((d) => `${d.id}  ${corta(d.texto)}`)),
      ...bloco("Testes de paridade", [...new Set(rs.flatMap((r) => r.paridade))])].join("\n");
  }
  const linhas = [["unit", "🟢", "🟡", "🔴", "requisitos", "perguntas", "divergências"]];
  for (const u of [...ext.units, { nome: "sem unit", requisitos: [], perguntas: ext.perguntas.filter((p) => !p.unit), divergencias: [] }]) {
    const rs = vivas.filter((r) => r.unit === (u.nome === "sem unit" ? null : u.nome));
    if (u.nome === "sem unit" && !rs.length && !u.perguntas.length) continue;
    linhas.push([u.nome, ...["🟢", "🟡", "🔴"].map((c) => de(rs, c)), u.requisitos.length, u.perguntas.filter((p) => lac.has(p.id)).length, u.divergencias.length]);
  }
  linhas.push(["total", ...["🟢", "🟡", "🔴"].map((c) => de(vivas, c)), ...[4, 5, 6].map((i) => linhas.slice(1).reduce((a, l) => a + l[i], 0))]);
  const larg = linhas[0].map((_, i) => Math.max(...linhas.map((l) => String(l[i]).length)));
  // o que falta fazer: das 🟢, as que o destino ainda não faz por inteiro
  const verdes = vivas.filter((r) => (r.cor ?? "🟢") === "🟢"), noDestino = Object.entries(SITUACOES).reverse().map(([s, nome]) => [nome, verdes.filter((r) => r.destino?.situacao === s).length]).filter(([, n]) => n), semResposta = verdes.filter((r) => !r.destino).length;
  const alcances = [...verdes.reduce((m, r) => (r.alcance ? m.set(r.alcance, (m.get(r.alcance) ?? 0) + 1) : m), new Map())].sort((a, b) => b[1] - a[1]);
  const semId = vivas.filter((r) => /\/R\d+$/.test(r.id)).length, doCatalogo = vivas.filter((r) => r.arquivo === "business-rules.md").length;
  const dobradas = repetidas(ext.regras);
  const sem = vivas.filter((r) => !r.unit), par = vivas.filter((r) => r.paridade.length).length;
  return [`Extração do Reversa${ext.em ? ` de ${dataBr(ext.em)}` : ""}: ${plural(ext.units.length, "unit", "units")}, ${plural(vivas.length, "regra", "regras")}, ${plural(lac.size, "lacuna", "lacunas")} para perguntar`, "",
    ...linhas.map((l) => l.map((c, i) => (i ? String(c).padStart(larg[i]) : String(c).padEnd(larg[i]))).join("  ")), "",
    `De onde vêm: ${doCatalogo} do catálogo · ${vivas.length - doCatalogo - semId} só das units · ${semId} sem id próprio`,
    ...(alcances.length ? [`Alcance das 🟢: ${alcances.map(([a, n]) => `${n} ${a}`).join(" · ")}`] : []),
    ...(ext.destino ? [`No destino${ext.destino.em ? `, em ${dataBr(ext.destino.em)}` : ""} (${path.basename(ext.destino.arquivo)}): ${noDestino.map(([nome, n]) => `${n} ${nome}`).join(" · ")}${semResposta ? ` · ${semResposta} sem confronto` : ""}`]
      : ["! sem o confronto com o destino, toda regra conta como a fazer: se o sistema novo já existe, confronte antes de montar os itens"]),
    ...(dobradas.length ? [`! ${dobradas.length === 1 ? "1 regra sem id parece repetir outra" : `${dobradas.length} regras sem id parecem repetir outras`} (na mesma fatia, contam uma vez): ${dobradas.map((d) => `${d.id} = ${d.de}`).join(", ")}`] : []),
    ...(sem.length ? [`! ${plural(sem.length, "regra", "regras")} do catálogo que nenhuma unit cita: ${compacta(sem.map((r) => r.id))}`] : []),
    ...(ext.decidida ? [`Decidido na migração do Reversa: ${[["migrar", (d) => d?.tipo === "migra" && !d.aberta], ["descartar", ext.descartadas.length], ["com decisão pendente", (d) => d?.aberta], ["decididas por alguém", (d) => d?.tipo === "humana" && !d.aberta], ["sem decisão", ext.semDecisao.length]].map(([n, f]) => [n, typeof f === "number" ? f : vivas.filter((r) => f(r.decisao)).length]).filter(([, n]) => n).map(([n, q]) => `${q} ${n}`).join(" · ")}`] : []),
    ...(ext.descartadas.length ? [`! descarte proposto na migração, para a pessoa confirmar como "não vai": ${compacta(ext.descartadas.map((d) => d.id))}`] : []),
    ...(ext.divergencias.confianca.length ? [`! confiança diferente entre o catálogo e a unit (vale a mais baixa): ${ext.divergencias.confianca.join("; ")}`] : []),
    ...ext.avisos.map((a) => `! ${a}`), ...(par ? [`${plural(par, "regra tem", "regras têm")} teste de paridade escrito em migration/parity_tests/`] : []),
    ...(ext.naoLido.length ? ["", "Não lido", ...ext.naoLido.map((x) => `? ${x}`), ""] : []),
    "uma unit por vez: sabia reversa inventario [pasta] --unit <nome>"].join("\n");
}
