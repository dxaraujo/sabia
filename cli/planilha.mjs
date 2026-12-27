// planilha.mjs — o projeto numa planilha (.xlsx), para enviar a quem não abre o painel, e a volta dela com as respostas. Os
// números são os do painel, sem fórmula. Volta só o que é de quem decide: resposta, dono e prazo da pergunta, prioridade e
// release do item e a confirmação do "não vai". O .xlsx é um zip de XML: escrito e lido aqui, sem dependência.
import fs from "node:fs";
import path from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { editarTabela, preparar } from "./acoes.mjs";
import { documentosDoProjeto } from "./documentos.mjs";
import { equipeDoCli, mesmoId, planDe } from "./equipes.mjs";
import { dosCenarios, lerMapa, MAPA } from "./mapa.mjs";
import { comFimDeLinha, lerTexto, semValor, statusColuna, statusDoProjeto, tabela } from "./status.mjs";

const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? ""), limpo = (x) => (semValor(x) ? "" : String(x).replace(/\s+/g, " ").trim()), br = (d) => (ehData(d) ? d.split("-").reverse().join("/") : d ?? "");
const DIA0 = Date.UTC(1899, 11, 30), paraSerial = (d) => Math.round((Date.parse(d) - DIA0) / 864e5), deSerial = (n) => new Date(DIA0 + Math.floor(n) * 864e5).toISOString().slice(0, 10);
const TERMINAL = new Set(["concluida", "cancelada"]);

// ---- o zip -----------------------------------------------------------------------------------------------------------
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** { caminho: texto } → o zip. A data dos arquivos é fixa: a mesma planilha dá os mesmos bytes. */
export function zipar(arquivos) {
  const corpo = [], indice = [];
  let pos = 0;
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = Buffer.from(nome), cru = Buffer.from(texto), z = deflateRawSync(cru), cab = Buffer.alloc(26);
    cab.writeUInt16LE(20, 0); cab.writeUInt16LE(0x800, 2); cab.writeUInt16LE(8, 4); cab.writeUInt16LE(0x21, 8);
    cab.writeUInt32LE(crc(cru), 10); cab.writeUInt32LE(z.length, 14); cab.writeUInt32LE(cru.length, 18); cab.writeUInt16LE(n.length, 22);
    const local = Buffer.concat([Buffer.from("PK\x03\x04"), cab, n, z]), fim = Buffer.alloc(14);
    fim.writeUInt32LE(pos, 10);
    corpo.push(local); indice.push(Buffer.concat([Buffer.from("PK\x01\x02"), Buffer.from([20, 0]), cab, fim, n])); pos += local.length;
  }
  const dir = Buffer.concat(indice), eocd = Buffer.alloc(22);
  eocd.write("PK\x05\x06", 0, "latin1"); eocd.writeUInt16LE(indice.length, 8); eocd.writeUInt16LE(indice.length, 10); eocd.writeUInt32LE(dir.length, 12); eocd.writeUInt32LE(pos, 16);
  return Buffer.concat([...corpo, dir, eocd]);
}
/** O zip → leitor (caminho) → texto ou null. Pelo índice do fim, que tem os tamanhos certos em qualquer programa. */
export function abrirZip(b) {
  const f = b.lastIndexOf("PK\x05\x06", undefined, "latin1"), onde = new Map();
  if (f < 0) throw new Error("não é um .xlsx");
  for (let k = 0, p = b.readUInt32LE(f + 16); k < b.readUInt16LE(f + 10); k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("o .xlsx está corrompido");
    const n = b.readUInt16LE(p + 28);
    onde.set(b.toString("utf8", p + 46, p + 46 + n), { modo: b.readUInt16LE(p + 10), tam: b.readUInt32LE(p + 20), local: b.readUInt32LE(p + 42) });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return (nome) => {
    const e = onde.get(nome);
    if (!e) return null;
    const ini = e.local + 30 + b.readUInt16LE(e.local + 26) + b.readUInt16LE(e.local + 28), z = b.subarray(ini, ini + e.tam);
    return (e.modo === 0 ? z : inflateRawSync(z, { maxOutputLength: 64 * 2 ** 20 })).toString("utf8");
  };
}

// ---- o xlsx ----------------------------------------------------------------------------------------------------------
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const esc = (x) => String(x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const letra = (k) => (k < 26 ? "" : letra(Math.floor(k / 26) - 1)) + String.fromCharCode(65 + (k % 26));
// os estilos, na ordem do cellXfs: 0 texto · 1 data · 2 cabeçalho · 3 texto que volta · 4 data que volta · 5 negrito · 6 percentual
const ESTILOS = `${XML}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B3B50"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6D6"/></patternFill></fill></fills><borders count="2"><border/><border><left/><right/><top/><bottom style="thin"><color rgb="FFD9E0E3"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7">${[[0, 0, 0], [164, 0, 0], [0, 1, 2], [0, 0, 3], [164, 0, 3], [0, 2, 0], [9, 0, 0]].map(([n, f, p]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${p}" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** As abas → os bytes do .xlsx. Aba: { nome, colunas: [{ nome, larg, volta?, data?, pct?, lista? }], linhas: [[valor]], oculta?,
 *  ficha? }. A coluna `volta` sai em amarelo; `lista`, com a escolha pronta; a `ficha` não tem cabeçalho nem filtro. */
export function escreverXlsx(abas) {
  const folha = (a) => {
    const cel = (v, k, l) => {
      const c = a.colunas[k], onde = `${letra(k)}${l}`, s = c.data ? (c.volta ? 4 : 1) : c.volta ? 3 : c.pct ? 6 : a.ficha && !k ? 5 : 0;
      if (v == null || v === "") return s ? `<c r="${onde}" s="${s}"/>` : "";
      if (c.data && ehData(v)) return `<c r="${onde}" s="${s}"><v>${paraSerial(v)}</v></c>`;
      return typeof v === "number" ? `<c r="${onde}" s="${s}"><v>${v}</v></c>` : `<c r="${onde}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    };
    const cab = a.ficha ? 0 : 1, fim = `${letra(a.colunas.length - 1)}${Math.max(1, a.linhas.length + cab)}`, listas = a.linhas.length ? a.colunas.map((c, k) => (c.lista?.length && c.lista.join().length < 250 ? `<dataValidation type="list" allowBlank="1" sqref="${letra(k)}2:${letra(k)}${a.linhas.length + 1}"><formula1>"${esc(c.lista.join(","))}"</formula1></dataValidation>` : "")).filter(Boolean) : [];
    return `${XML}<worksheet xmlns="${NS}">${cab ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ""}<cols>${a.colunas.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c.larg ?? 14}" customWidth="1"/>`).join("")}</cols><sheetData>${cab ? `<row r="1">${a.colunas.map((c, k) => `<c r="${letra(k)}1" s="2" t="inlineStr"><is><t>${esc(c.nome)}</t></is></c>`).join("")}</row>` : ""}${a.linhas.map((l, i) => `<row r="${i + 1 + cab}">${l.map((v, k) => cel(v, k, i + 1 + cab)).join("")}</row>`).join("")}</sheetData>${cab ? `<autoFilter ref="A1:${fim}"/>` : ""}${listas.length ? `<dataValidations count="${listas.length}">${listas.join("")}</dataValidations>` : ""}</worksheet>`;
  };
  return zipar({
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${abas.map((a, k) => `<sheet name="${esc(a.nome)}" sheetId="${k + 1}"${a.oculta ? ' state="hidden"' : ""} r:id="rId${k + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((_, k) => `<Relationship Id="rId${k + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join("")}<Relationship Id="rId${abas.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": ESTILOS,
    ...Object.fromEntries(abas.map((a, k) => [`xl/worksheets/sheet${k + 1}.xml`, folha(a)])),
  });
}

const tira = (x) => x.replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
// o texto de um <si> ou <is>: os pedaços formatados se juntam, e a leitura fonética fica de fora
const textoDe = (x) => [...x.replace(/<rPh\b[^]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^]*?)<\/t>/g)].map((m) => tira(m[1])).join("");
/** Os bytes do .xlsx → Map(aba → [{ coluna: valor }]), com a primeira linha como cabeçalho; o número fica número. */
export function lerXlsx(bytes) {
  const le = abrirZip(bytes), wb = le("xl/workbook.xml"), rels = le("xl/_rels/workbook.xml.rels");
  if (!wb || !rels) throw new Error("não é um .xlsx");
  const at = (t, n) => new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(t)?.[1], alvo = new Map([...rels.matchAll(/<Relationship\s([^>]*)>/g)].map((m) => [at(m[1], "Id"), at(m[1], "Target")]));
  const ss = [...(le("xl/sharedStrings.xml") ?? "").matchAll(/<si>([^]*?)<\/si>|<si\/>/g)].map((m) => textoDe(m[1] ?? ""));
  return new Map([...wb.matchAll(/<sheet\s([^>]*)>/g)].map((m) => {
    const t = alvo.get(at(m[1], "r:id")) ?? "", xml = le(t.startsWith("/") ? t.slice(1) : `xl/${t}`) ?? "";
    const linhas = [...xml.matchAll(/<row\b[^>]*>([^]*?)<\/row>/g)].map((r) => {
      const l = [];
      for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([^]*?)<\/c>)/g)) {
        const col = [.../^[A-Z]+/.exec(at(c[1], "r") ?? "A")[0]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1, tipo = at(c[1], "t"), v = /<v>([^]*?)<\/v>/.exec(c[2] ?? "")?.[1];
        l[col] = tipo === "inlineStr" ? textoDe(c[2] ?? "") : v == null ? "" : tipo === "s" ? ss[Number(v)] ?? "" : tipo === "str" || tipo === "e" || tipo === "b" ? tira(v) : Number(v);
      }
      return l;
    }), cab = (linhas[0] ?? []).map((x) => String(x ?? "").trim());
    return [tira(at(m[1], "name") ?? ""), linhas.slice(1).filter((l) => l.some((x) => x !== "" && x != null)).map((l) => Object.fromEntries(cab.map((c, k) => [c, l[k] ?? ""]).filter(([c]) => c)))];
  }));
}

// ---- o projeto na planilha -------------------------------------------------------------------------------------------
const NOMES = { nova: "nova", aceita: "aceita", elegivel: "elegível", "em-andamento": "em andamento", impedida: "impedida", concluida: "concluída", cancelada: "cancelada", "a-moldar": "a moldar" };
const chave = (x) => limpo(x).toLowerCase();

/** O que a planilha leva e pode voltar, como o projeto está agora: Map(chave → { rotulo, valor }). */
function valoresDe({ backlog, releaseDe, cobertura }) {
  const v = new Map();
  for (const l of backlog) { v.set(`item|${chave(l.id)}|Prioridade`, limpo(l.prioridade)); v.set(`item|${chave(l.id)}|Release`, releaseDe[l.id] ?? releaseDe[l.id.toLowerCase()] ?? ""); }
  for (const p of tabela(cobertura ?? "", "Pergunta")) if (limpo(p.Pergunta)) for (const c of ["Dono", "Até", "Resposta"]) v.set(`pergunta|${chave(p.Pergunta)}|${c}`, limpo(p[c]));
  for (const p of tabela(cobertura ?? "", "Não vai")) if (limpo(p["Não vai"])) v.set(`nao|${chave(p["Não vai"])}|Aprovado por`, limpo(p["Aprovado por"]));
  return v;
}

function estadoDo({ projeto, equipe, agora, exec }) {
  const raiz = path.resolve(projeto ?? "."), plan = equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz), ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const st = statusDoProjeto({ projeto: raiz, equipe, agora, exec }), doc = documentosDoProjeto(raiz, st.quadro.itens, { agora, equipe }), backlog = tabela(ler("backlog.md"), "id").map((l) => ({ ...l, status: statusColuna(l.status) })), cobertura = ler("cobertura.md");
  return { raiz, plan, ler, st, doc, backlog, cobertura, valores: valoresDe({ backlog, releaseDe: doc.release_de, cobertura }) };
}

/** As abas da planilha do projeto; a que não tem dado não sai. */
function abasDoProjeto(E, { agora }) {
  const { st, doc, backlog, cobertura, valores, ler } = E, B = doc.burnup, C = doc.conferencia, R = (doc.roadmap?.releases ?? []).flatMap((r) => [r, ...(r.subs ?? []).map((s) => ({ ...s, dentro: r.release }))]), folhas = R.filter((r) => !r.subs?.length), prec = new Map((doc.precedencias?.itens ?? []).map((i) => [chave(i.id), i]));
  const val = (t, id, c) => valores.get(`${t}|${chave(id)}|${c}`) ?? "", conta = backlog.filter((l) => /^(fatia|bug)$/.test(l.tipo) && l.status !== "cancelada");
  const resumo = [["Projeto", st.projeto ?? path.basename(E.raiz)], ["Equipe", E.nome ?? ""], ["Modo", `${doc.modo === "kanban" ? "Kanban" : "Scrum"}, escopo ${doc.escopo}`], ["Meta", doc.meta], ["Prazo", br(doc.prazo)],
    ["Itens feitos", `${conta.filter((l) => l.status === "concluida").length} de ${conta.length}`], ["Feito", B?.total ? `${B.falta ? Math.min(99, Math.round(100 * B.feitos / B.total)) : 100}%` : ""], ["Termina até", B?.previsao ? `${br(B.previsao.p85)} (85% de chance)` : ""], ["Ritmo", B?.media != null ? `${String(B.media).replace(".", ",")} itens por ${B.unidade}` : ""],
    [C?.conta === "cenário" ? "Conferência com a versão anterior" : "Conferência com o legado", C ? `${C.provadas} de ${C.total} ${C.conta === "cenário" ? "cenários provados" : "regras provadas"} (${Math.floor(C.pct)}%)` : ""], ["Gerada em", br(agora.toISOString().slice(0, 10))], ["Como responder", "preencha só as colunas amarelas e devolva o arquivo: o resto não volta para o projeto"]].filter(([, v]) => v);
  const crono = backlog.map((l) => [l, prec.get(chave(l.id))]).filter(([, p]) => p?.periodo).map(([l, p]) => [p.periodo, l.id, limpo(l["título"]), val("item", l.id, "Release"), limpo(l["depende de"]), p.folga ?? "", p.critico ? "sim" : ""]).sort((a, b) => a[0].localeCompare(b[0], "pt", { numeric: true }));
  const perguntas = tabela(cobertura ?? "", "Pergunta").filter((p) => limpo(p.Pergunta)), fora = tabela(cobertura ?? "", "Não vai").filter((p) => limpo(p["Não vai"])), mapa = lerMapa(dosCenarios(ler) ?? ler(MAPA)) ?? [];
  const abas = [
    { nome: "Resumo", ficha: true, colunas: [{ larg: 28 }, { larg: 80 }], linhas: resumo },
    { nome: "Itens", colunas: [{ nome: "Item", larg: 14 }, { nome: "Tipo", larg: 12 }, { nome: "Título", larg: 48 }, { nome: "Situação", larg: 14 }, { nome: "Prioridade", larg: 12, volta: true, lista: ["crítica"] }, { nome: "Tamanho", larg: 10 }, { nome: "Responsável", larg: 18 }, { nome: "Épico", larg: 14 }, { nome: "Release", larg: 12, volta: true, lista: folhas.filter((r) => !r.concluida_em).map((r) => r.release) }, { nome: "Depende de", larg: 24 }, { nome: "Entrou em", larg: 12, data: true }, { nome: "Concluído em", larg: 13, data: true }],
      linhas: backlog.map((l) => [l.id, limpo(l.tipo), limpo(l["título"]), NOMES[l.status] ?? l.status, val("item", l.id, "Prioridade"), limpo(l.tamanho), limpo(l["responsável"]), limpo(l.pai), val("item", l.id, "Release"), limpo(l["depende de"]), limpo(l.entrou_em), limpo(l.concluida_em)]) },
    { nome: "Cronograma", colunas: [{ nome: "Período", larg: 18 }, { nome: "Item", larg: 14 }, { nome: "Título", larg: 48 }, { nome: "Release", larg: 12 }, { nome: "Depende de", larg: 24 }, { nome: "Folga (dias)", larg: 12 }, { nome: "Caminho crítico", larg: 15 }], linhas: crono },
    { nome: "Releases", colunas: [{ nome: "Release", larg: 12 }, { nome: "Dentro de", larg: 12 }, { nome: "Objetivos", larg: 60 }, { nome: "Início", larg: 12, data: true }, { nome: "Fim", larg: 12, data: true }, { nome: "Feitos", larg: 9 }, { nome: "Itens", larg: 9 }, { nome: "Concluída em", larg: 13, data: true }], linhas: R.map((r) => [r.release, r.dentro ?? "", (r.objetivos ?? []).join("; "), r.inicio, r.fim, r.feitos, r.total, r.concluida_em]) },
    { nome: "Perguntas", colunas: [{ nome: "Pergunta", larg: 60 }, { nome: "Segura", larg: 22 }, { nome: "Dono", larg: 18, volta: true }, { nome: "Até", larg: 12, data: true, volta: true }, { nome: "Resposta", larg: 60, volta: true }], linhas: perguntas.map((p) => [limpo(p.Pergunta), limpo(p.Segura), ...["Dono", "Até", "Resposta"].map((c) => val("pergunta", p.Pergunta, c))]) },
    { nome: "Não vai", colunas: [{ nome: "Não vai", larg: 40 }, { nome: "Motivo", larg: 60 }, { nome: "Em", larg: 12, data: true }, { nome: "Aprovado por", larg: 20, volta: true }, { nome: "Confirma", larg: 11, volta: true, lista: ["sim", "não"] }], linhas: fora.map((p) => [limpo(p["Não vai"]), limpo(p.Motivo), limpo(p.Em), val("nao", p["Não vai"], "Aprovado por"), ""]) },
    { nome: "Mapa de-para", colunas: [{ nome: "Regra", larg: 18 }, { nome: "O que diz", larg: 60 }, { nome: "No legado", larg: 28 }, { nome: "Decisão", larg: 24 }, { nome: "Grupo e categoria", larg: 24 }, { nome: "Item", larg: 16 }, { nome: "No sistema novo", larg: 32 }, { nome: "Prova", larg: 24 }, { nome: "Estado", larg: 16 }], linhas: mapa.map((l) => [l.id, l.texto, l.legado, l.decisao, l.casa, l.itens.join(", "), l.destino, l.prova, l.estado]) },
    { nome: "Conferência", colunas: [{ nome: C?.unidade === "semana" ? "Semana" : "Sprint", larg: 24 }, { nome: "Até", larg: 12, data: true }, { nome: "Provadas", larg: 11 }, { nome: C?.conta === "cenário" ? "Cenários" : "Regras", larg: 11 }, { nome: "Conferido", larg: 11, pct: true }, { nome: "Deixaram de estar provadas", larg: 26 }], linhas: (C?.pontos ?? []).map((p) => [C.periodos[p.k].longo, p.em, p.provadas, C.total, p.pct / 100, p.caiu || ""]) },
  ].filter((a) => a.linhas.length);
  // o que foi, para saber na volta quem mudou o quê
  return [...abas, { nome: "Base", oculta: true, colunas: [{ nome: "Chave", larg: 40 }, { nome: "Valor", larg: 40 }], linhas: [["equipe", E.sigla ?? ""], ...[...valores].map(([k, v]) => [k, v])] }];
}

/** Escreve a planilha. → { arquivo, abas: [{ nome, linhas }] } */
export function gerarPlanilha({ projeto = ".", equipe = null, arquivo = null, agora = new Date(), exec }) {
  const E = estadoDo({ projeto, equipe, agora, exec }), eq = equipeDoCli(E.raiz, { equipe }), abas = abasDoProjeto({ ...E, sigla: eq?.sigla, nome: eq?.nome }, { agora });
  const destino = path.resolve(E.raiz, arquivo ?? `.sabia/local/planilha-${agora.toISOString().slice(0, 10)}.xlsx`);
  if (!destino.endsWith(".xlsx")) throw new Error("o arquivo termina em .xlsx");
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, escreverXlsx(abas));
  return { arquivo: destino, abas: abas.filter((a) => !a.oculta).map((a) => ({ nome: a.nome, linhas: a.linhas.length })) };
}

/** A data que a pessoa digitou: a célula de data (número), DD/MM/AAAA ou AAAA-MM-DD. null = não é data. */
const dataDe = (x) => { if (typeof x === "number") return deSerial(x); const t = limpo(x), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t), d = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : t; return !d ? "" : ehData(d) && !Number.isNaN(Date.parse(d)) ? d : null; };

/** A planilha que voltou contra o projeto de agora. Mudança: a pessoa mexeu e o projeto não. Conflito: os dois mudaram, para
 *  valores diferentes; só entra com `conflito: "planilha"`. Com `gravar`, escreve, sem commit.
 *  → { mudancas, conflitos: [{ onde, campo, antes, projeto, planilha }], erros, avisos, arquivos, gravou } */
export function lerPlanilha({ projeto = ".", equipe = null, arquivo, agora = new Date(), exec, usuario = null, gravar = false, conflito = null }) {
  if (conflito && !["planilha", "projeto"].includes(conflito)) throw new Error("--conflito é planilha ou projeto");
  const E = estadoDo({ projeto, equipe, agora, exec }), X = lerXlsx(fs.readFileSync(path.resolve(arquivo))), hoje = agora.toISOString().slice(0, 10), sigla = equipeDoCli(E.raiz, { equipe })?.sigla ?? "", out = { mudancas: [], conflitos: [], erros: [], avisos: [], arquivos: [], gravou: false };
  const base = new Map((X.get("Base") ?? []).map((l) => [String(l.Chave), String(l.Valor ?? "")]));
  if (!base.size) out.avisos.push("a planilha voltou sem a aba Base: não dá para saber o que mudou no projeto depois da exportação");
  else if (base.get("equipe") !== sigla) throw new Error(`a planilha é da equipe ${base.get("equipe") || "?"}, e não da ${sigla || "?"}`);
  const compara = (tipo, id, campo, novo, extra = {}) => {
    const k = `${tipo}|${chave(id)}|${campo}`, agoraV = E.valores.get(k);
    if (agoraV == null) return void (out.erros.some((e) => e.includes(id)) || out.erros.push(`${id}: não está mais no projeto`));
    const antes = base.get(k) ?? agoraV;
    if (novo === antes || novo === agoraV) return;
    const x = { tipo, id, onde: tipo === "item" ? id : `"${limpo(id).slice(0, 70)}"`, campo, antes, projeto: agoraV, planilha: novo, ...extra };
    if (agoraV !== antes) { out.conflitos.push(x); if (conflito === "planilha") out.mudancas.push(x); } else out.mudancas.push(x);
  };
  for (const l of X.get("Itens") ?? []) {
    const item = E.backlog.find((b) => mesmoId(b.id, String(l.Item))), pr = chave(l.Prioridade).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (pr && pr !== "critica") out.erros.push(`${l.Item}: a prioridade é crítica ou vazia, e não "${l.Prioridade}"`); else if ("Prioridade" in l) compara("item", String(l.Item), "Prioridade", pr ? "crítica" : "", { status: item?.status });
    if ("Release" in l) compara("item", String(l.Item), "Release", limpo(l.Release), { status: item?.status, epico: item?.tipo === "épico" });
  }
  for (const l of X.get("Perguntas") ?? []) {
    const p = String(l.Pergunta ?? ""), ate = dataDe(l["Até"]);
    if (!limpo(p)) continue;
    compara("pergunta", p, "Resposta", limpo(l.Resposta)); compara("pergunta", p, "Dono", limpo(l.Dono));
    if (ate == null) out.erros.push(`"${p.slice(0, 70)}": "${l["Até"]}" não é uma data`); else compara("pergunta", p, "Até", ate);
  }
  for (const l of X.get("Não vai") ?? []) {
    const id = String(l["Não vai"] ?? ""), c = chave(l.Confirma);
    if (/^n/.test(c)) { out.avisos.push(`"não vai" recusado: ${id}. As regras voltam a precisar de destino; decida antes de mexer no cobertura.md`); continue; }
    if (limpo(id)) compara("nao", id, "Aprovado por", limpo(l["Aprovado por"]));
  }
  // o que grava: o backlog pelas ações do quadro, com as mesmas regras; o cobertura.md, na linha
  const quem = usuario ?? { usuario: "?", produto: true }, textos = {}, BACK = `${E.plan}/backlog.md`, COB = `${E.plan}/cobertura.md`, valem = [];
  for (const m of [...out.mudancas].sort((a, b) => Boolean(b.epico) - Boolean(a.epico))) try {
    if (m.tipo === "item" && m.campo === "Release") { const r = preparar(E.raiz, { tipo: "release", id: m.id, release: m.planilha }, { usuario: quem, agora, textos, equipe, exec }); Object.assign(textos, r.arquivos); out.avisos.push(...r.avisos); }
    else if (m.tipo === "item") { if (TERMINAL.has(m.status)) throw new Error(`está ${NOMES[m.status]}`); textos[BACK] = editarTabela(textos[BACK] ?? E.ler("backlog.md"), "id", (ls) => { ls.find((l) => mesmoId(l.id, m.id)).prioridade = m.planilha; }); }
    else { const col = m.tipo === "nao" ? "Não vai" : "Pergunta"; textos[COB] = editarTabela(textos[COB] ?? E.cobertura, col, (ls, cab) => { if (!cab.includes(m.campo)) throw new Error(`o cobertura.md não tem a coluna ${m.campo}`); for (const l of ls) if (chave(l[col]) === chave(m.id)) { l[m.campo] = m.planilha.replace(/\|/g, "/"); if (m.tipo === "nao" && cab.includes("Em")) l.Em = hoje; } }); }
    valem.push(m);
  } catch (e) { if (e.message !== "nada mudou") out.erros.push(`${m.onde}: ${e.message}`); }
  out.mudancas = valem;
  const respondidas = valem.filter((m) => m.campo === "Resposta" && m.planilha).flatMap((m) => limpo(tabela(E.cobertura, "Pergunta").find((l) => chave(l.Pergunta) === chave(m.id))?.Segura).split(/,\s*/)).filter(Boolean);
  if (respondidas.length) out.avisos.push(`leve a resposta à ficha de ${[...new Set(respondidas)].join(", ")} (sa-refinar.detalhar)`);
  if (gravar && valem.length) {
    for (const [f, t] of Object.entries(textos)) { const c = path.join(E.raiz, f); fs.writeFileSync(c, comFimDeLinha(t, fs.readFileSync(c, "utf8"))); }
    out.arquivos = Object.keys(textos); out.gravou = true;
  }
  return out;
}

export function textoDaVolta(r, { conflito = null } = {}) {
  const v = (x) => (x === "" ? "(vazio)" : ehData(x) ? br(x) : x), linha = (m) => `  ${m.onde} · ${m.campo}: ${v(m.projeto)} → ${v(m.planilha)}`, pend = conflito ? [] : r.conflitos;
  return [r.mudancas.length ? `O que muda (${r.mudancas.length})` : "nada para mudar no projeto", ...r.mudancas.map(linha), ...(pend.length ? ["", `Conflito: mudou nos dois lados (${pend.length})`, ...pend.map((m) => `  ${m.onde} · ${m.campo}: era ${v(m.antes)}; no projeto, ${v(m.projeto)}; na planilha, ${v(m.planilha)}`), "  com --conflito planilha, vale a planilha; com --conflito projeto, fica como está"] : []),
    ...(r.erros.length ? ["", ...r.erros.map((e) => `✗ ${e}`)] : []), ...(r.avisos.length ? ["", ...r.avisos.map((e) => `! ${e}`)] : []), "", r.gravou ? `✓ gravado, sem commit: ${r.arquivos.join(", ")}` : r.mudancas.length ? "nada foi gravado: confira e rode de novo com --gravar" : ""].join("\n").trimEnd();
}
