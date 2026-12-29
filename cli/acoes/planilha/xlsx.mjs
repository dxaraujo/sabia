// O formato .xlsx: as abas viram o XML que o Excel e o LibreOffice abrem, e o arquivo que volta vira linhas.
import { ehData } from "../../projeto/datas.mjs";
import { abrirZip, zipar } from "./zip.mjs";

const DIA0 = Date.UTC(1899, 11, 30);
/** A data do Excel: os dias desde 30/12/1899. */
const paraSerial = (d) => Math.round((Date.parse(d) - DIA0) / 864e5);
export const deSerial = (n) => new Date(DIA0 + Math.floor(n) * 864e5).toISOString().slice(0, 10);

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const esc = (x) => String(x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const letra = (k) => (k < 26 ? "" : letra(Math.floor(k / 26) - 1)) + String.fromCharCode(65 + (k % 26));
// os estilos, na ordem do cellXfs: 0 texto · 1 data · 2 cabeçalho · 3 texto que volta · 4 data que volta · 5 negrito · 6 percentual
const ESTILOS = `${XML}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>`
  + `<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>`
  + `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B3B50"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6D6"/></patternFill></fill></fills>`
  + `<borders count="2"><border/><border><left/><right/><top/><bottom style="thin"><color rgb="FFD9E0E3"/></bottom></border></borders>`
  + `<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7">${[[0, 0, 0], [164, 0, 0], [0, 1, 2], [0, 0, 3], [164, 0, 3], [0, 2, 0], [9, 0, 0]].map(([n, f, p]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${p}" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`).join("")}</cellXfs>`
  + `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const estiloDa = (coluna, titulo) => {
  if (coluna.data) return coluna.volta ? 4 : 1;
  if (coluna.volta) return 3;
  return coluna.pct ? 6 : titulo ? 5 : 0;
};

/** Uma célula: a vazia só sai se tem estilo; a data vira o número do Excel. */
function celula(valor, onde, coluna, titulo) {
  const s = estiloDa(coluna, titulo);
  if (valor == null || valor === "") return s ? `<c r="${onde}" s="${s}"/>` : "";
  if (coluna.data && ehData(valor)) return `<c r="${onde}" s="${s}"><v>${paraSerial(valor)}</v></c>`;
  if (typeof valor === "number") return `<c r="${onde}" s="${s}"><v>${valor}</v></c>`;
  return `<c r="${onde}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`;
}

/** A escolha pronta de cada coluna com `lista`; o Excel aceita até 255 letras nela. */
function escolhas({ colunas, linhas }) {
  if (!linhas.length) return "";
  const regras = colunas.flatMap((c, k) => (c.lista?.length && c.lista.join().length < 250
    ? [`<dataValidation type="list" allowBlank="1" sqref="${letra(k)}2:${letra(k)}${linhas.length + 1}"><formula1>"${esc(c.lista.join(","))}"</formula1></dataValidation>`] : []));
  return regras.length ? `<dataValidations count="${regras.length}">${regras.join("")}</dataValidations>` : "";
}

/** O XML de uma aba. */
function folha(aba) {
  const { colunas, linhas, ficha } = aba, cab = ficha ? 0 : 1, fim = `${letra(colunas.length - 1)}${Math.max(1, linhas.length + cab)}`;
  const congelada = '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
  const larguras = colunas.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c.larg ?? 14}" customWidth="1"/>`).join("");
  const cabecalho = `<row r="1">${colunas.map((c, k) => `<c r="${letra(k)}1" s="2" t="inlineStr"><is><t>${esc(c.nome)}</t></is></c>`).join("")}</row>`;
  const corpo = linhas.map((l, i) => { const n = i + 1 + cab; return `<row r="${n}">${l.map((v, k) => celula(v, `${letra(k)}${n}`, colunas[k], ficha && !k)).join("")}</row>`; }).join("");
  return `${XML}<worksheet xmlns="${NS}">${cab ? congelada : ""}<cols>${larguras}</cols><sheetData>${cab ? cabecalho : ""}${corpo}</sheetData>${cab ? `<autoFilter ref="A1:${fim}"/>` : ""}${escolhas(aba)}</worksheet>`;
}

/** As abas → os bytes do .xlsx. Aba: { nome, colunas: [{ nome, larg, volta?, data?, pct?, lista? }], linhas: [[valor]], oculta?,
 *  ficha? }. A coluna `volta` sai em amarelo; `lista`, com a escolha pronta; a `ficha` não tem cabeçalho nem filtro. */
export function escreverXlsx(abas) {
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
const atributo = (t, nome) => new RegExp(`(?:^|\\s)${nome}="([^"]*)"`).exec(t)?.[1];
/** "AB12" → 27: a posição da coluna, a partir do zero. */
const colunaDe = (onde) => [.../^[A-Z]+/.exec(onde)[0]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;

/** O valor de uma célula. `t` diz como ele veio: no próprio lugar, na tabela de textos do arquivo (`s`) ou como número. */
function valorDe(atributos, dentro = "", textos) {
  const tipo = atributo(atributos, "t"), v = /<v>([^]*?)<\/v>/.exec(dentro)?.[1];
  if (tipo === "inlineStr") return textoDe(dentro);
  if (v == null) return "";
  if (tipo === "s") return textos[Number(v)] ?? "";
  return ["str", "e", "b"].includes(tipo) ? tira(v) : Number(v);
}

/** As linhas de uma aba: [{ coluna: valor }], com a primeira como cabeçalho; a linha toda vazia não vem. */
function linhasDaFolha(xml, textos) {
  const linhas = [...xml.matchAll(/<row\b[^>]*>([^]*?)<\/row>/g)].map(([, row]) => {
    const l = [];
    for (const [, atributos, dentro] of row.matchAll(/<c\s([^>]*?)(?:\/>|>([^]*?)<\/c>)/g)) l[colunaDe(atributo(atributos, "r") ?? "A")] = valorDe(atributos, dentro, textos);
    return l;
  });
  const cab = (linhas[0] ?? []).map((x) => String(x ?? "").trim());
  return linhas.slice(1).filter((l) => l.some((x) => x !== "" && x != null)).map((l) => Object.fromEntries(cab.map((c, k) => [c, l[k] ?? ""]).filter(([c]) => c)));
}

/** Os bytes do .xlsx → Map(aba → [{ coluna: valor }]), com a primeira linha como cabeçalho; o número fica número. */
export function lerXlsx(bytes) {
  const le = abrirZip(bytes), wb = le("xl/workbook.xml"), rels = le("xl/_rels/workbook.xml.rels");
  if (!wb || !rels) throw new Error("não é um .xlsx");
  const alvos = new Map([...rels.matchAll(/<Relationship\s([^>]*)>/g)].map(([, a]) => [atributo(a, "Id"), atributo(a, "Target")]));
  const textos = [...(le("xl/sharedStrings.xml") ?? "").matchAll(/<si>([^]*?)<\/si>|<si\/>/g)].map((m) => textoDe(m[1] ?? ""));
  return new Map([...wb.matchAll(/<sheet\s([^>]*)>/g)].map(([, a]) => {
    const alvo = alvos.get(atributo(a, "r:id")) ?? "", xml = le(alvo.startsWith("/") ? alvo.slice(1) : `xl/${alvo}`) ?? "";
    return [tira(atributo(a, "name") ?? ""), linhasDaFolha(xml, textos)];
  }));
}
