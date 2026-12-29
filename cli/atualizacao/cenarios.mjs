// Os cenários da ficha vão para o `.feature` da pasta da fatia (decisão 18): o campo `cenarios` passa a ser o nome do arquivo, o
// CT-nn passa a CT-nnn e o `CT.csv` sai do formato de importação do ELM para uma coluna por informação.
import fs from "node:fs";
import path from "node:path";
import { escreverCt, escreverFeature, nomeCt } from "../projeto/cenarios.mjs";
import { idDoNome } from "../projeto/equipes.mjs";
import { fichaDaPasta, serializar } from "../projeto/ficha.mjs";
import { RAIZES_SPEC } from "../projeto/spec.mjs";
import { lerCsv, lerTexto } from "../projeto/texto.mjs";
import { asCopias, doOficial, oMesmo } from "../requisitos/requisitos.mjs";

const nomes = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const ehPasta = (f) => { try { return fs.statSync(f).isDirectory(); } catch { return false; } };
const PALAVRA = { dado: "Dado", "dado que": "Dado", quando: "Quando", "então": "Então", entao: "Então", e: "E", mas: "Mas" };

/** `HF-emprestimo-04 1.2` → `@HF-emprestimo-04:1.2`. */
const tagDoRequisito = (r) => { const [id, ...resto] = String(r).trim().split(/\s+/); return `@${id}${resto.length ? `:${resto.join("-")}` : ""}`; };

/** Os passos e os exemplos do critério `h.n` no corpo de uma história (template-hf.md), ou null quando ele não está lá. */
export function criterioDaHistoria(corpo, numero) {
  const linhas = String(corpo ?? "").split("\n"), esc = numero.replace(/\./g, "\\."), k = linhas.findIndex((l) => new RegExp(`^\\s*${esc}(?:\\s|$)`).test(l));
  if (k < 0) return null;
  const passos = [], tabela = [];
  for (const l of linhas.slice(k + 1)) {
    const t = l.trim();
    if (/^-{3,}$/.test(t) || /^\d+\.\d+(\s|$)/.test(t) || /^\*\*\d+\./.test(t)) break;
    const m = /^\*\*(Dado que|Dado|Quando|Então|Entao|E|Mas)\*\*\s*(.*?)\s*\\?$/.exec(t);
    if (m) passos.push({ palavra: PALAVRA[m[1].toLowerCase()], texto: `${m[1] === "Dado que" ? "que " : ""}${m[2].replace(/\*\*/g, "")}`.trim() });
    else if (t.startsWith("|") && !/^\|[\s|:-]+\|$/.test(t)) tabela.push(t.replace(/^\||\|$/g, "").split("|").map((c) => c.trim().replace(/\*\*/g, "")));
  }
  if (!passos.length) return null;
  // a tabela só é Exemplos quando os passos têm <coluna>; senão, é a tabela de dados do último passo
  if (tabela.length > 1 && passos.some((p) => /<[^>]+>/.test(p.texto))) return { passos, exemplos: { cab: tabela[0], linhas: tabela.slice(1) } };
  if (tabela.length) passos.at(-1).tabela = tabela;
  return { passos, exemplos: null };
}

/** Um cenário da ficha antiga no formato do `.feature`. O que só cita a história leva os passos dela; sem achá-los, uma nota. */
function doCenario(c, historias) {
  const tags = c.requisito ? [tagDoRequisito(c.requisito)] : [];
  if (c.dado || c.quando || c.entao) return { numero: c.numero, titulo: c.titulo, tags, passos: [["Dado", c.dado], ["Quando", c.quando], ["Então", c.entao]].filter(([, x]) => x).map(([palavra, texto]) => ({ palavra, texto: String(texto).replace(/\s*\n\s*/g, " ") })) };
  const [id, numero] = String(c.requisito ?? "").trim().split(/\s+/), h = id && historias.find((r) => oMesmo(r, id)), achado = h && numero && criterioDaHistoria(h.corpo, numero);
  if (achado) return { numero: c.numero, titulo: c.titulo, tags, ...achado };
  return { numero: c.numero, titulo: c.titulo, tags, nota: `copie os passos do cenário ${numero ?? "?"} da ${id ?? "história"}`, passos: [{ palavra: "Dado", texto: `o cenário ${numero ?? "?"} da ${id ?? "história"}` }], falta: true };
}

const CABECALHO_ANTIGO = ["tipo", "resumo", "responsável", "descrição"];
const blocoDe = (desc, titulo) => { const m = new RegExp(`^${titulo}[^:\\n]*:\\s*\\n?([\\s\\S]*?)(?=\\n[A-ZÀ-Ý -]{5,}(?:\\([^)]*\\))?:|(?![\\s\\S]))`, "m").exec(desc); return m ? m[1].split("\n").map((l) => l.replace(/^-\s*/, "").trim()).filter(Boolean) : []; };
/** O `CT.csv` do formato do ELM (`Tipo;Resumo;Responsável;Descrição`) no de hoje; null se já está no de hoje. */
export function ctDeHoje(texto) {
  const { cab, linhas } = lerCsv(texto);
  if (cab.map((c) => c.toLowerCase()).join(";") !== CABECALHO_ANTIGO.join(";")) return null;
  return escreverCt(linhas.map(([, resumo = "", responsavel = "", desc = ""]) => {
    const m = /(CT-\d+)\s*-\s*(.*)$/.exec(resumo), objetivo = blocoDe(desc, "OBJETIVO").join(" "), evid = blocoDe(desc, "EVIDÊNCIA"), mr = evid.find((l) => /^MR:/.test(l));
    const data = /EVIDÊNCIA[^\n]*?(\d{4}-\d{2}-\d{2})/.exec(desc)?.[1] ?? "", massa = blocoDe(desc, "MASSA DE TESTE").filter((l) => l !== "—");
    return { ct: m ? nomeCt(Number(m[1].slice(3))) : "", cenario: m?.[2].trim() ?? resumo, requisito: (/Conforme cenário\s+(.*?)\s*(?:\(CT-\d+\))?\s*$/.exec(objetivo)?.[1] ?? "").replace(/^(\d+\.\d+) da (\S+)/, "$2 $1"), resultado: "aceito",
      obtido: evid.filter((l) => l !== mr).join("; "), massa: massa.join("; "), mr: mr ? mr.replace(/^MR:\s*/, "").replace(/^—$/, "") : "", responsavel, data };
  }));
}

/** Numa equipe: o `.feature` de cada ficha com os cenários dentro, e o `CT.csv` no formato de hoje. → { fichas, cts, avisos } */
export function cenariosEmGherkin(raiz, plan) {
  const dir = `${plan}/fatias`, out = { fichas: [], cts: [], avisos: [] };
  let historias = null;
  for (const p of nomes(path.join(raiz, dir)).filter((n) => idDoNome(`${n}-`) && ehPasta(path.join(raiz, dir, n)))) {
    const pasta = `${dir}/${p}`, ficha = fichaDaPasta(pasta), abs = path.join(raiz, ficha);
    const ct = path.join(raiz, pasta, "CT.csv"), novo = fs.existsSync(ct) ? ctDeHoje(lerTexto(ct)) : null;
    if (novo) { fs.writeFileSync(ct, novo); out.cts.push(`${pasta}/CT.csv`); }
    if (!fs.existsSync(abs)) continue;
    let d; try { d = JSON.parse(lerTexto(abs)); } catch { continue; }
    if (!Array.isArray(d.cenarios)) continue;
    const nome = `${p}.feature`, feature = path.join(raiz, pasta, nome);
    if (d.cenarios.length) {
      if (fs.existsSync(feature)) { out.avisos.push(`${pasta}/${nome} já existe: os cenários da ficha ficaram nela; junte os dois e tire o campo cenarios`); continue; }
      historias ??= [...asCopias(raiz, [plan]), ...doOficial(raiz)];
      const daFatia = (r) => r.item === d.id, cenarios = d.cenarios.map((c) => doCenario(c, [...historias.filter(daFatia), ...historias.filter((r) => !daFatia(r))]));
      fs.writeFileSync(feature, escreverFeature({ id: d.id, titulo: d.titulo, cenarios }));
      const faltam = cenarios.filter((c) => c.falta).map((c) => nomeCt(c.numero));
      if (faltam.length) out.avisos.push(`${pasta}/${nome}: ${faltam.join(", ")} só citavam a história, que não foi achada; copie os passos dela`);
    }
    const { cenarios, ...resto } = d;
    fs.writeFileSync(abs, serializar("ficha", cenarios.length ? { ...resto, cenarios: nome } : resto));
    out.fichas.push(d.id);
  }
  return out;
}

const DO_SABIA = /\.(md|json|csv|feature)$/;
// da .sabia/ ficam de fora o que é da máquina, a configuração e os toolkits, que são cópias de fora do projeto
const FORA = new Set(["local", "config", "toolkits"]);
const arquivos = (raiz, rel) => (ehPasta(path.join(raiz, rel)) ? nomes(path.join(raiz, rel)).filter((n) => !(rel === ".sabia" && FORA.has(n))).flatMap((n) => arquivos(raiz, `${rel}/${n}`)) : DO_SABIA.test(rel) ? [rel] : []);
/** CT-01 → CT-001 nos arquivos do Sabiá (o planejamento e as specs); o código do projeto, a configuração e os toolkits ficam. → os arquivos mudados */
export function ctComTresDigitos(raiz) {
  const mudados = [];
  for (const rel of [".sabia", ...RAIZES_SPEC, "openspec/specs"].filter((r) => fs.existsSync(path.join(raiz, r))).flatMap((r) => arquivos(raiz, r))) {
    const f = path.join(raiz, rel), t = fs.readFileSync(f, "utf8"), n = t.replace(/(?<![\w-])CT-(\d{1,2})(?!\d)/g, (_, d) => nomeCt(Number(d)));
    if (n !== t) { fs.writeFileSync(f, n); mudados.push(rel); }
  }
  return mudados;
}
