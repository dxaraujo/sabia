// reversa.mjs — a extração do Reversa como origem do projeto de escopo fechado: lê as units, as regras pela confiança
// (🟢 confirmada, 🟡 inferida, 🔴 lacuna), as perguntas e as divergências, e confere se toda regra 🟢 está em algum item ou
// foi marcada pela pessoa como "não vai". Nunca escreve na extração.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { equipeDoCli, mesmoId, planDe } from "./equipes.mjs";
import { lerTexto, semValor, tabela } from "./status.mjs";

const COR = ["🔴", "🟡", "🟢"], plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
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
function* linhasDe(texto) {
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

/** As regras de um arquivo: a tabela que tem a coluna da regra e ao menos a da evidência, da confiança ou do catálogo; e, na
 *  seção Regras de Negócio, o item de lista com a cor. → [{ id, texto, cor, citados, riscada, linha }] */
function regrasDoArquivo(texto, { catalogo = false } = {}) {
  const out = [];
  for (const l of linhasDe(texto)) {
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
      out.push({ id, texto: limpo(l.cels[iTexto]).replace(/~~/g, ""), cor: corDe(l.cels[iCor]) ?? corDe(celId) ?? corDoTitulo, citados: idsDoTexto(cat || (/^[\w./-]+$/.test(limpo(l.cels[iTexto])) ? l.cels[iTexto] : "")), alcance: iAlc >= 0 ? limpo(l.cels[iAlc]).toLowerCase() || null : null, riscada: riscado(celId) || riscado(l.cels[iTexto]), linha: l.linha });
    } else if (l.item && !catalogo && !fora && (corDe(l.item) || INICIO_ID.test(limpo(l.item))) && (l.titulos.some((t) => /^regras de neg|^business rules/i.test(limpo(t.texto))) || acrescida(l))) {
      const t = limpo(l.item).replace(/[🔴🟡🟢]/gu, "").trim(), m = new RegExp(`^(${ID.source})\\s*[:·—-]?\\s*`).exec(t);
      out.push({ id: m?.[1] ?? null, texto: m ? t.slice(m[0].length) : t, cor: corDe(l.item), citados: [], riscada: riscado(l.item), linha: l.linha });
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
      if (r && r[1].replace(/<!--.*?-->/g, "").replace(/[_\s—-]/g, "")) aberta.respondida = true;
    } else if (l.cels && !soTitulos) {
      const n = nomes(l.cab), iP = n.findIndex((c) => /^(pergunta|question)$/.test(c)), iR = n.findIndex((c) => /^(resposta|situa[çc][ãa]o|answer)$/.test(c)), iO = n.findIndex((c) => /^(origem|rn|regra)$/.test(c));
      if (iP < 0) continue;
      const cru = l.cels[0], id = ID.exec(limpo(cru).replace(/~/g, ""))?.[0] ?? limpo(cru).replace(/~/g, "");
      if (!id || iP === 0) continue;
      const r = iR >= 0 ? limpo(l.cels[iR]) : "";
      out.push({ id, texto: limpo(l.cels[iP]), cor: corDe(l.cels.filter((_, i) => i !== iP).join(" ")), respondida: riscado(cru) || riscado(l.cels[iP]) || /✅|^(respondida|resolvida|fechada)/i.test(r) || (n[iR] === "resposta" && !semValor(r)), linha: l.linha, citados: iO >= 0 ? idsDoTexto(l.cels[iO]) : [] });
    }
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
 *  em `semLegenda`. → { arquivo, em, regras: Map(id → { situacao, onde }), semLegenda: [marca] } ou null, sem nenhuma. */
export function lerConfronto(arquivo) {
  const comEstado = new Map(), porSecao = new Map(), ordem = Object.keys(SITUACOES);
  const poe = (m, id, x) => { const v = m.get(id); if (!v || ordem.indexOf(x.situacao) < ordem.indexOf(v.situacao)) m.set(id, x); };
  const linhas = [...linhasDe(lerTexto(arquivo))].filter((l) => l.cels), legenda = new Map(), semLegenda = new Set();
  for (const l of linhas) { const m = limpo(l.cels[0]), s = MARCA.exec(m)?.[0] === m && situacaoDe(limpo(l.cels[1])); if (s) legenda.set(m, s); }
  const marcaDe = (x) => MARCA.exec(limpo(x))?.[0], valor = (x) => situacaoDe(limpo(x)) ?? legenda.get(marcaDe(x));
  for (const l of linhas) {
    const n = nomes(l.cab), iE = n.findIndex((c) => /^(estado|situa[çc][ãa]o)$/.test(c)), ids = idsDoTexto(l.cels[0]);
    if (!ids.length) continue;
    const iO = n.findIndex((c, i) => i > 0 && i !== iE && /^(onde|implementa|no destino|no alvo|destino|alvo)/.test(c)), onde = limpo(iO >= 0 ? l.cels[iO] : "").replace(/^[—-]$/, "");
    // a que perdeu o objeto (mudou o escopo, a norma ou a modelagem) não é trabalho, mesmo sem estar no código
    const semObjeto = l.cels.some((c, i) => i > 0 && marcaDe(c) === limpo(c) && legenda.get(limpo(c)) === "sem-par");
    if (iE > 0) { const lida = valor(l.cels[iE]), s = lida && lida !== "existe" && semObjeto ? "sem-par" : lida; if (!s && marcaDe(l.cels[iE])) semLegenda.add(marcaDe(l.cels[iE])); if (s) for (const id of ids) poe(comEstado, id, { situacao: s, onde }); }
    else { const s = DE_TITULO.find(([re]) => l.titulos.some((t) => t.nivel === 2 && re.test(t.texto)))?.[1]; if (s) for (const id of ids) poe(porSecao, id, { situacao: s, onde }); }
  }
  const regras = comEstado.size ? comEstado : porSecao;
  return regras.size ? { arquivo, em: dataDoGit(path.dirname(arquivo), path.basename(arquivo)), regras, semLegenda: [...semLegenda] } : null;
}

/** As regras sem id das units que parecem repetir outra com id: metade ou mais das palavras em comum. Só sugere: quem diz é a pessoa. */
export function repetidas(regras) {
  const palavras = (t) => new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []), comId = regras.filter((r) => !r.riscada && !/\/R\d+$/.test(r.id)).map((r) => [r.id, palavras(r.texto)]);
  return regras.filter((r) => !r.riscada && /\/R\d+$/.test(r.id)).flatMap((r) => {
    const p = palavras(r.texto); if (p.size < 3) return [];
    const [id, nota] = comId.map(([id, q]) => { const c = [...p].filter((x) => q.has(x)).length; return [id, c / Math.min(p.size, q.size || 1) * (c >= 3)]; }).sort((a, b) => b[1] - a[1])[0] ?? [];
    return nota >= 0.6 ? [{ id: r.id, de: id }] : [];
  });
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

const arquivosDe = (dir, filtro, fundo = 4) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((d) => (d.isDirectory() ? (fundo ? arquivosDe(path.join(dir, d.name), filtro, fundo - 1) : []) : filtro(d.name) ? [path.join(dir, d.name)] : []));

/** A extração lida: { pasta, em, units, regras, perguntas, divergencias, descartadas, apelidos, avisos }. A regra que está no
 *  catálogo (`business-rules.md`) e numa unit é uma só, com a confiança mais baixa das duas; a linha da unit sem id próprio que
 *  cita a do catálogo não conta outra vez, e a sem id nem citação ganha um (`<unit>/R1`). Com o confronto (o arquivo que veio,
 *  ou o confronto*.md e cruzamento*.md da raiz da extração), cada regra leva `destino`: a situação no sistema novo. */
export function lerExtracao(pasta, { confronto = null } = {}) {
  const ler = (...f) => { try { return lerTexto(path.join(pasta, ...f)); } catch { return null; } };
  const nomesDasUnits = arquivosDe(pasta, (n) => n === "requirements.md", 2).map((f) => path.relative(pasta, path.dirname(f)).split(path.sep).join("/")).filter((u) => u && !u.split("/").some((p) => NAO_E_UNIT.has(p)));
  if (!nomesDasUnits.length && ler("business-rules.md") == null) throw new Error(`${pasta} não tem units (pastas com requirements.md) nem business-rules.md: não é uma extração do Reversa completa`);
  const regras = new Map(), avisos = [], confiancas = [], apelidos = new Map();
  const poe = (id, r, unit, arquivo) => {
    const v = regras.get(id);
    if (!v) { regras.set(id, { id, texto: r.texto, cor: r.cor, alcance: r.alcance ?? null, riscada: r.riscada, unit, arquivo, linha: r.linha, paridade: [] }); return; }
    if (r.cor && v.cor && r.cor !== v.cor) { confiancas.push(`${id}: ${v.cor} em ${v.arquivo}, ${r.cor} em ${arquivo}`); if (COR.indexOf(r.cor) < COR.indexOf(v.cor)) v.cor = r.cor; }
    v.cor ??= r.cor; v.unit ??= unit; v.riscada ||= r.riscada;
  };
  for (const r of regrasDoArquivo(ler("business-rules.md") ?? "", { catalogo: true })) if (r.id) poe(r.id, r, null, "business-rules.md");
  const outros = arquivosDe(pasta, (n) => n === "business-rules.md", 3).map((f) => path.relative(pasta, f).split(path.sep).join("/")).filter((f) => f.includes("/") && !f.split("/").some((p) => NAO_E_UNIT.has(p)));
  for (const f of outros) { const n = regrasDoArquivo(ler(f) ?? "", { catalogo: true }).filter((r) => r.id && !r.riscada).length; if (n) avisos.push(`outro catálogo, fora da raiz, com ${plural(n, "regra", "regras")} que esta conta não soma: ${f} (leia à parte, com a pasta dele no lugar da extração, e pergunte qual das duas vale)`); }
  const catalogo = new Set(regras.keys()), daUnit = new Map(nomesDasUnits.map((u) => [u, regrasDoArquivo(ler(u, "requirements.md") ?? "")]));
  // o mesmo id em duas units com textos diferentes são duas regras (cada unit numerou as suas)
  const vistos = new Map();
  for (const [u, rs] of daUnit) for (const r of rs) if (r.id && !catalogo.has(r.id)) (vistos.get(r.id) ?? vistos.set(r.id, new Map()).get(r.id)).set(u, r.texto);
  const repetido = (id) => { const m = vistos.get(id); return m && m.size > 1 && new Set(m.values()).size > 1; };
  const units = [];
  for (const [u, rs] of daUnit) {
    const arq = `${u}/requirements.md`, texto = ler(u, "requirements.md") ?? "";
    let n = 0;
    for (const r of rs) {
      const citados = r.citados.filter((c) => catalogo.has(c));
      if (!r.id) { n++; if (citados.length) { for (const c of citados) regras.get(c).unit ??= u; continue; } }
      const id = !r.id ? `${u}/R${n}` : repetido(r.id) ? `${u}/${r.id}` : r.id;
      poe(id, r, u, arq);
      if (citados.length) apelidos.set(id, citados);
    }
    const unit = { nome: u, titulo: limpo(/^#\s+(.+)$/m.exec(texto)?.[1] ?? u), requisitos: [], divergencias: [], perguntas: [] };
    for (const l of linhasDe(texto)) if (l.cels) {
      const cab = nomes(l.cab), id = ID.exec(limpo(l.cels[0]).replace(/~/g, ""))?.[0], req = cab.findIndex((c) => /^(requisito|requirement)$/.test(c));
      if (id && req > 0 && /^RF-/.test(id)) {
        unit.requisitos.push({ id: `${u}/${id}`, texto: limpo(l.cels[req]), prioridade: limpo(l.cels[cab.findIndex((c) => /^prior/.test(c))]), criterio: limpo(l.cels[cab.findIndex((c) => /^crit/.test(c))]) });
        const origem = cab.indexOf("origem");
        if (origem >= 0) apelidos.set(`${u}/${id}`, idsDoTexto(l.cels[origem]));
      } else if (l.titulos.some((t) => /diverg[êe]ncia/i.test(t.texto)) && !riscado(l.cels[0]) && !l.cels.some((c) => /✅[^|]{0,6}(RETIRADA|DISSOLVIDA)/.test(limpo(c)))) unit.divergencias.push({ id: `${u}/${id ?? limpo(l.cels[0])}`, texto: limpo(l.cels.slice(1).sort((a, b) => b.length - a.length)[0]) });
    }
    unit.perguntas = perguntasDoArquivo(ler(u, "questions.md") ?? "").map((p) => ({ ...p, id: `${u}/${p.id}`, unit: u }));
    units.push(unit);
  }
  // a regra do catálogo que a unit só cita no texto é dela; sem unit nenhuma que a cite, fica em "sem unit"
  const textos = nomesDasUnits.map((u) => [u, new Map(["requirements.md", "design.md", "tasks.md", "questions.md"].flatMap((f) => idsDoTexto(ler(u, f) ?? "")).map((id) => [id, 1]))]);
  for (const r of regras.values()) r.unit ??= textos.find(([, t]) => t.has(r.id))?.[0] ?? null;
  const daRaiz = perguntasDoArquivo(ler("questions.md") ?? "", { soTitulos: units.some((u) => u.perguntas.length) }).map((p) => ({ ...p, id: ID.test(p.id) ? p.id : `questions/${p.id}`, unit: null }));
  const perguntas = [...units.flatMap((u) => u.perguntas), ...daRaiz];
  for (const p of perguntas) if (p.citados.length) apelidos.set(p.id, p.citados);
  // a fase de migração do Reversa: o id do alvo vale pelo do legado, o descarte já proposto e os testes de paridade
  const descartadas = [], alvo = ler("migration", "target_business_rules.md") ?? "";
  for (const l of linhasDe(alvo)) if (l.cels) {
    const iO = nomes(l.cab).indexOf("origem"), id = ID.exec(limpo(l.cels[0]).replace(/~/g, ""))?.[0];
    if (iO < 0 || !id || riscado(l.cels[0])) continue;
    const de = idsDoTexto(l.cels[iO]).filter((x) => regras.has(x));
    apelidos.set(id, [...new Set([...(apelidos.get(id) ?? []), ...de])]);
    if (l.titulos.some((t) => /DESCART|DISCARD/i.test(t.texto))) descartadas.push(...de);
  }
  const mig = path.join(pasta, "migration");
  for (const f of arquivosDe(path.join(mig, "parity_tests"), (n) => n.endsWith(".feature"))) {
    const nome = path.relative(pasta, f).split(path.sep).join("/");
    for (const id of new Set(idsDoTexto(lerTexto(f)).flatMap((x) => [x, ...(apelidos.get(x) ?? [])]))) regras.get(id)?.paridade.push(nome);
  }
  // o confronto com o destino: o id do alvo (BR-…) vale pelo da regra, e a linha da unit não herda a do catálogo
  if (confronto && !fs.existsSync(confronto)) throw new Error(`o confronto ${confronto} não existe`);
  const destino = confronto ? lerConfronto(confronto) : arquivosDe(pasta, (n) => /^(confronto|cruzamento).*\.md$/i.test(n), 0).map(lerConfronto).filter((c) => c && [...c.regras.keys()].some((id) => regras.has(id))).sort((a, b) => b.regras.size - a.regras.size)[0] ?? null;
  if (confronto && !destino) throw new Error(`${confronto} não tem a tabela do confronto (o id da regra na primeira coluna, a coluna Estado e, se as marcas forem próprias, a legenda delas)`);
  // a forma curta (EMP-01 por BIB-EMP-01), quando só uma regra a tem
  const curtas = new Map();
  for (const id of regras.keys()) { const c = /^[A-Z]\w*-([A-Z]+-\d+\w*)$/.exec(id)?.[1]; if (c) curtas.set(c, [...(curtas.get(c) ?? []), id]); }
  for (const [c, ids] of curtas) if (ids.length === 1 && !regras.has(c) && !apelidos.has(c)) apelidos.set(c, ids);
  for (const [id, x] of destino?.regras ?? []) for (const alvoDe of regras.has(id) ? [id] : apelidos.get(id) ?? []) if (regras.has(alvoDe)) regras.get(alvoDe).destino ??= x;
  if (destino?.semLegenda.length) avisos.push(`marcas do confronto sem legenda, e as regras delas ficam sem situação: ${destino.semLegenda.join(", ")} (diga no próprio arquivo o que valem: a tabela Marca | Significado)`);
  const sem = [...regras.values()].filter((r) => !r.cor && !r.riscada).map((r) => r.id);
  if (sem.length) avisos.push(`${plural(sem.length, "regra", "regras")} sem a confiança escrita, ${sem.length === 1 ? "cobrada" : "cobradas"} como 🟢: ${compacta(sem)}`);
  return { pasta, em: dataDoGit(pasta, "."), destino: destino && { arquivo: destino.arquivo, em: destino.em }, units, regras: [...regras.values()], perguntas, divergencias: { units: units.flatMap((u) => u.divergencias), confianca: confiancas }, descartadas: [...new Set(descartadas)], apelidos, avisos };
}

/** O que precisa de dono: a regra 🔴 e a pergunta sem resposta que não é só 🟡 ou 🟢. */
const lacunasDe = (ext) => [...ext.regras.filter((r) => r.cor === "🔴" && !r.riscada), ...ext.perguntas.filter((p) => !p.respondida && (p.cor ?? "🔴") === "🔴")];

/** A cobertura: `itens` são [{ item, texto }], com os ids que a Fonte cita; `fora`, os textos do "não vai"; `existe`, os do
 *  "já existe" no destino; `perguntas`, os das perguntas com dono. Citar a linha da unit cobre a do catálogo que ela detalha; o contrário não.
 *  → { total, cobertas, existem, fora, faltam, refaz, semProva, inferidas, lacunas, lacunasTotal, desconhecidos, porItem } */
export function coberturaDe(ext, { itens = [], fora = [], existe = [], perguntas = [] }) {
  const regras = new Map(ext.regras.map((r) => [r.id, r])), conhecidos = new Set([...regras.keys(), ...ext.perguntas.map((p) => p.id), ...ext.apelidos.keys(), ...ext.units.flatMap((u) => u.requisitos.map((r) => r.id)), ...ext.divergencias.units.map((d) => d.id)]);
  const desconhecidos = new Set(), abre = (texto) => {
    const s = new Set();
    // "emprestimo/R3", a regra sem id da unit, não tem a forma dos outros ids; o intervalo dela é "emprestimo/R3..5"
    const semId = [...String(texto).matchAll(/((?:[\p{L}\d_.-]+\/)+)R(\d+)(?:\s*\.\.\.?\s*R?(\d+))?(?![\w-])/gu)].flatMap((m) => Array.from({ length: Math.min(999, Math.max(0, Number(m[3] ?? m[2]) - Number(m[2]))) + 1 }, (_, i) => `${m[1]}R${Number(m[2]) + i}`));
    // o id sem número no fim ("questions/T6") se cita como está
    const soltos = (String(texto).match(/[\p{L}\d_.-]+(?:\/[\p{L}\d_.-]+)+/gu) ?? []).map((x) => x.replace(/[.-]+$/, "")).filter((x) => conhecidos.has(x));
    for (const cru of new Set([...idsDoTexto(texto), ...semId, ...soltos])) {
      // "emprestimo/BIB-EMP-01" é a BIB-EMP-01: a unit na frente só decide quando o id se repete
      const id = conhecidos.has(cru) ? cru : conhecidos.has(cru.split("/").at(-1)) ? cru.split("/").at(-1) : cru;
      if (!conhecidos.has(id)) { desconhecidos.add(cru); continue; }
      s.add(id); for (const a of ext.apelidos.get(id) ?? []) s.add(a);
    }
    return s;
  };
  const porItem = new Map(itens.map((i) => [i.item, [...abre(i.texto)].filter((x) => regras.has(x))])), nosItens = new Set([...porItem.values()].flat());
  const naoVai = new Set(fora.flatMap((t) => [...abre(t)])), pronta = new Set(existe.flatMap((t) => [...abre(t)])), comDono = new Set(perguntas.flatMap((t) => [...abre(t)]));
  const verdes = ext.regras.filter((r) => !r.riscada && (r.cor ?? "🟢") === "🟢"), aberta = (r) => !nosItens.has(r.id) && !naoVai.has(r.id) && !pronta.has(r.id), lac = lacunasDe(ext);
  return { total: verdes.length, cobertas: verdes.filter((r) => nosItens.has(r.id)).length, existem: verdes.filter((r) => !nosItens.has(r.id) && pronta.has(r.id)).length, fora: verdes.filter((r) => !nosItens.has(r.id) && !pronta.has(r.id) && naoVai.has(r.id)).length,
    // o item que refaz o que o destino já faz, e o "já existe" que o confronto não confirma
    refaz: [...porItem].map(([item, ids]) => ({ item, ids: ids.filter((id) => regras.get(id).destino?.situacao === "existe") })).filter((x) => x.ids.length), semProva: [...pronta].filter((id) => regras.get(id)?.destino && regras.get(id).destino.situacao !== "existe"), faltam: verdes.filter(aberta),
    inferidas: ext.regras.filter((r) => !r.riscada && r.cor === "🟡" && aberta(r)), lacunasTotal: lac.length, lacunas: lac.filter((l) => !comDono.has(l.id) && !naoVai.has(l.id)), desconhecidos: [...desconhecidos], porItem };
}

const porUnit = (rs) => { const m = new Map(); for (const r of rs) m.set(r.unit ?? "sem unit", [...(m.get(r.unit ?? "sem unit") ?? []), r.id]); return [...m].map(([u, ids]) => `${u}: ${compacta(ids)}`); };

/** Os erros e os avisos da cobertura, no texto que o `sabia projeto` e o `sabia reversa cobertura` mostram. */
export const errosDaCobertura = (c) => [
  ...c.faltam.length ? [`${plural(c.faltam.length, "regra 🟢 fora", "regras 🟢 fora")} dos itens, do "já existe" e do "não vai":\n${porUnit(c.faltam).map((l) => `    ${l}`).join("\n")}`] : [],
  ...c.lacunas.length ? [`${plural(c.lacunas.length, "lacuna 🔴", "lacunas 🔴")} sem pergunta com dono:\n${porUnit(c.lacunas).map((l) => `    ${l}`).join("\n")}`] : [],
];
export const avisosDaCobertura = (c) => [...(c.desconhecidos.length ? [`a Fonte cita o que a extração não tem: ${compacta(c.desconhecidos)}`] : []), ...(c.inferidas.length ? [`${plural(c.inferidas.length, "regra 🟡", "regras 🟡")} sem item (confira no código): ${compacta(c.inferidas.map((r) => r.id))}`] : []),
  ...c.refaz.map((x) => `${x.item} leva o que o confronto dá como pronto no destino: ${compacta(x.ids)}`), ...(c.semProva.length ? [`"já existe" que o confronto não confirma: ${compacta(c.semProva)}`] : [])];
export const resumoDaCobertura = (c) => `cobertura do legado: ${c.cobertas} de ${plural(c.total, "regra 🟢", "regras 🟢")} em itens${c.existem ? ` · ${c.existem} já ${c.existem === 1 ? "existe" : "existem"} no destino` : ""}${c.fora ? ` · ${c.fora} não ${c.fora === 1 ? "vai" : "vão"}` : ""} · ${c.lacunasTotal - c.lacunas.length} de ${plural(c.lacunasTotal, "lacuna 🔴", "lacunas 🔴")} com dono`;

/** O cobertura.md do planejamento: a extração, o que cada item cobre, as perguntas e o que não vai. */
export const textoDaCobertura = ({ extracao, em, confronto = null, itens, perguntas, existe = [], fora }) => {
  const cel = (x) => String(x ?? "").replace(/(?<!\\)\|/g, "\\|");
  return `# Cobertura do legado\n\n**Extração:** ${extracao}${em ? ` · de ${em}` : ""}\n${confronto ? `**Confronto:** ${confronto}\n` : ""}\n## Itens\n\n| Item | Fonte |\n|---|---|\n${itens.map((i) => `| ${i.item} | ${cel(i.texto)} |\n`).join("")}\n## Perguntas\n\n| Pergunta | Dono | Segura | Fonte |\n|---|---|---|---|\n${perguntas.map((p) => `| ${cel(p.pergunta)} | ${cel(p.dono)} | ${p.segura.join(", ")} | ${cel(p.fonte)} |\n`).join("")}\n## Já existe\n\n| Já existe | Onde |\n|---|---|\n${existe.map((f) => `| ${cel(f.regras)} | ${cel(f.onde)} |\n`).join("")}\n## Não vai\n\n| Não vai | Motivo |\n|---|---|\n${fora.map((f) => `| ${cel(f.regras)} | ${cel(f.motivo)} |\n`).join("")}`;
};

/** As partes que o rascunho e o cobertura.md têm em comum. */
export const lerPartes = (texto) => ({
  extracao: limpo(/^\*\*Extração:\*\*\s*(.+?)(?:\s+·.*)?$/m.exec(texto)?.[1]) || null,
  confronto: limpo(/^\*\*Confronto:\*\*\s*(.+?)(?:\s+·.*)?$/m.exec(texto)?.[1]) || null,
  existe: tabela(texto, "Já existe").filter((l) => limpo(l["Já existe"])).map((l) => ({ regras: limpo(l["Já existe"]), onde: limpo(l.Onde) })),
  perguntas: tabela(texto, "Pergunta").filter((l) => limpo(l.Pergunta)).map((l) => ({ pergunta: limpo(l.Pergunta), dono: limpo(l.Dono), segura: limpo(l.Segura).split(/[,;]\s*/).filter((x) => x && !semValor(x)), fonte: limpo(l.Fonte) })),
  fora: tabela(texto, "Não vai").filter((l) => limpo(l["Não vai"])).map((l) => ({ regras: limpo(l["Não vai"]), motivo: limpo(l.Motivo) })),
});

/** `sabia reversa cobertura`: o cobertura.md gravado contra a extração. O item cancelado não cobre nada. */
export function coberturaDoProjeto({ projeto = ".", equipe = null, pasta = null }) {
  const raiz = path.resolve(projeto), plan = equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz), arquivo = `${plan}/cobertura.md`;
  let texto, linhas = [];
  try { texto = lerTexto(path.join(raiz, arquivo)); } catch { throw new Error(`${arquivo} não existe: ele nasce com o projeto que saiu de uma extração (sa-planejamento.projeto)`); }
  try { linhas = tabela(lerTexto(path.join(raiz, plan, "backlog.md")), "id"); } catch { /* sem o backlog, nenhum item cobre */ }
  const p = lerPartes(texto), avisos = [], itens = tabela(texto, "Item").filter((l) => limpo(l.Item)).map((l) => ({ item: limpo(l.Item), texto: l.Fonte })).filter((i) => {
    const l = linhas.find((x) => mesmoId(x.id, i.item)), vale = l && !/^cancelad[ao]$/.test(l.status);
    if (!vale) avisos.push(`${i.item} ${l ? "foi cancelado" : "não está no backlog"}: o que ele cobria volta a faltar`);
    return vale;
  });
  const ext = lerExtracao(pastaDaExtracao(raiz, pasta ?? p.extracao), { confronto: p.confronto && path.resolve(raiz, p.confronto) }), c = coberturaDe(ext, { itens, existe: p.existe.map((x) => x.regras), fora: p.fora.map((f) => f.regras), perguntas: p.perguntas.map((x) => x.fonte) });
  return { arquivo, ...c, porItem: Object.fromEntries(c.porItem), erros: errosDaCobertura(c), avisos: [...avisos, ...avisosDaCobertura(c)], texto: resumoDaCobertura(c) };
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
      ...bloco("Regras", rs.map((r) => `${r.cor ?? "·"} ${r.id}  ${corta(r.texto)}${ext.descartadas.includes(r.id) ? "  [descarte proposto na migração]" : ""}${r.destino ? `  [${SITUACOES[r.destino.situacao]}${r.destino.onde ? `: ${corta(r.destino.onde, 90)}` : ""}]` : ""}`)),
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
  return [`Extração do Reversa${ext.em ? ` de ${ext.em.split("-").reverse().join("/")}` : ""}: ${plural(ext.units.length, "unit", "units")}, ${plural(vivas.length, "regra", "regras")}, ${plural(lac.size, "lacuna", "lacunas")} para perguntar`, "",
    ...linhas.map((l) => l.map((c, i) => (i ? String(c).padStart(larg[i]) : String(c).padEnd(larg[i]))).join("  ")), "",
    `De onde vêm: ${doCatalogo} do catálogo · ${vivas.length - doCatalogo - semId} só das units · ${semId} sem id próprio`,
    ...(alcances.length ? [`Alcance das 🟢: ${alcances.map(([a, n]) => `${n} ${a}`).join(" · ")}`] : []),
    ...(ext.destino ? [`No destino${ext.destino.em ? `, em ${ext.destino.em.split("-").reverse().join("/")}` : ""} (${path.basename(ext.destino.arquivo)}): ${noDestino.map(([nome, n]) => `${n} ${nome}`).join(" · ")}${semResposta ? ` · ${semResposta} sem confronto` : ""}`]
      : ["! sem o confronto com o destino, toda regra conta como a fazer: se o sistema novo já existe, confronte antes de montar os itens"]),
    ...(dobradas.length ? [`! ${dobradas.length === 1 ? "1 regra sem id parece repetir outra" : `${dobradas.length} regras sem id parecem repetir outras`} (na mesma fatia, contam uma vez): ${dobradas.map((d) => `${d.id} = ${d.de}`).join(", ")}`] : []),
    ...(sem.length ? [`! ${plural(sem.length, "regra", "regras")} do catálogo que nenhuma unit cita: ${compacta(sem.map((r) => r.id))}`] : []),
    ...(ext.descartadas.length ? [`! descarte proposto na migração, para a pessoa confirmar como "não vai": ${compacta(ext.descartadas)}`] : []),
    ...(ext.divergencias.confianca.length ? [`! confiança diferente entre o catálogo e a unit (vale a mais baixa): ${ext.divergencias.confianca.join("; ")}`] : []),
    ...ext.avisos.map((a) => `! ${a}`), ...(par ? [`${plural(par, "regra tem", "regras têm")} teste de paridade escrito em migration/parity_tests/`] : []),
    "uma unit por vez: sabia reversa inventario [pasta] --unit <nome>"].join("\n");
}
