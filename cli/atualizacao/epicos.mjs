// O épico de antes da ficha: o que o pitch e o PRD tinham de estruturado vai ao JSON, e neles fica o texto.
import fs from "node:fs";
import path from "node:path";
import { doTextoParaFicha, partir } from "../projeto/epico.mjs";
import { idDoNome, partesDoId } from "../projeto/equipes.mjs";
import { fichaDaPasta, serializar } from "../projeto/ficha.mjs";
import { asCopias, doOficial } from "../requisitos/requisitos.mjs";
import { asDecisoes, dataEm, doComentarios, doEmAberto, linhasDa, semVazios, valor } from "./documentos.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { tabela } from "../projeto/tabela.mjs";

const cel = (x) => x.replace(/\s+/g, " ").replace(/(?<!\\)\|/g, "\\|").trim();
/** Os requisitos em bloco (`### REG-x · Título`, a linha dos dados e o texto) viram a tabela, só quando todos já têm arquivo: sem ele, o texto
 *  do bloco é o único, e quem o leva ao arquivo é a pessoa, com o agente. null quando não há o que acertar. */
export function blocosParaTabela(texto, temArquivo) {
  const m = /^## Requisitos[ \t]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(texto); if (!m) return null;
  const blocos = m[1].split(/^(?=### )/m).filter((b) => b.trim()).map((b) => /^### ([A-Z]{2,3}-\S+)\s+[·—–-]\s+(.+)\n([\s\S]*)$/.exec(b));
  if (!blocos.length || blocos.some((b) => !b || !temArquivo(b[1]))) return null;
  const linhas = blocos.map(([, id, titulo, resto]) => {
    const campo = (n) => new RegExp(`\\*\\*${n}:\\*\\*\\s*([^·\\n]*)`).exec(resto)?.[1].trim() || "—", corpo = resto.split("\n").filter((l) => !/^\*\*(Tipo|Ação|Fonte):/.test(l)).join(" ").trim();
    return `| ${[`${id} ${titulo}`, campo("Ação"), /^.*?[.!?](?=\s|$)/.exec(corpo)?.[0] ?? (corpo || "—"), campo("Fonte")].map(cel).join(" | ")} |`;
  });
  return texto.replace(m[0], () => `## Requisitos\n\n| Requisito | Ação | O que muda | Fonte |\n|---|---|---|---|\n${linhas.join("\n")}\n\n`);
}

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), junta = (a = [], b = []) => [...a, ...b.filter((x) => !a.some((y) => igual(x, y)))];
const ACOES = ["inclui", "altera", "exclui"], vazia = (linhas) => { const ls = linhas.filter((l) => l.trim()); return !ls.length || (ls.length === 2 && ls.every((l) => /^\s*\|/.test(l)) && /^[\s|:-]+$/.test(ls[1])); };
/** O que cada seção estruturada leva à ficha (o título do requisito, só o do que não tem arquivo): → os campos, ou null quando o texto não está na forma que se lê (e a seção fica onde está). */
const LEVA = {
  "Limite de investimento": (t) => (t.includes("\n") ? null : { limite_de_investimento: t.replace(/^[-*]\s*/, "") }),
  "Requisitos"(t, diz, temArquivo) {
    const { linhas, solto } = linhasDa(t, "Requisito"), rs = linhas.map((l) => { const [requisito, ...titulo] = l.Requisito.split(/\s+(?:·\s+)?/); const nome = temArquivo(requisito) ? null : valor(titulo.join(" ")); return { requisito, acao: l["Ação"]?.trim(), o_que_muda: [nome, valor(l["O que muda"])].filter(Boolean).join(": "), fonte: valor(l.Fonte) }; });
    return linhas.length && !solto && rs.every((r) => ACOES.includes(r.acao)) ? { requisitos: rs } : null;
  },
  "Decisões"(t) { const ds = asDecisoes(t), { solto } = linhasDa(t, "D-nn"); return ds.length && !solto && ds.every((d) => d.decisao) ? { decisoes: ds } : null; },
  "Em aberto"(t, diz) { return { em_aberto: doEmAberto(t, diz) }; },
  "Mudanças"(t) { const { linhas, solto } = linhasDa(t, "Versão"); return linhas.length && !solto ? { mudancas: linhas.map((l, k) => ({ versao: Number(/\d+/.exec(l["Versão"])?.[0] ?? k + 1), data: dataEm(l.Data), o_que_mudou: valor(l["O que mudou"]) ?? "—", origem: valor(l.Origem) })) } : null; },
  "Comentários"(t) { const cs = doComentarios(t); return cs.length ? { comentarios: cs } : null; },
};
/** Separa o texto do épico do que é da ficha. `tipo`: pitch ou prd; `linha`, a do backlog. → { texto, ficha, avisos } */
export function separar(tipo, texto, { linha = null, temArquivo = () => false } = {}) {
  const { topo, secoes } = partir(texto), avisos = [], ficha = {}, ficam = [], diz = (x) => avisos.push(x);
  const a = topo.findIndex((l) => /^\*\*Aprovado:\*\*/.test(l)), [quem, quando, ...resto] = a >= 0 ? topo.splice(a, 1)[0].replace(/^\*\*Aprovado:\*\*\s*/, "").split(" · ").map((x) => x.trim()) : [];
  const em = dataEm(quando), por = em && valor(quem); let decisao = null;
  if (resto.length) diz(`do Aprovado, ficou só ${quem} em ${em}: "${[quem, quando, ...resto].join(" · ")}"`);
  const i = topo.findIndex((l) => /^#\s/.test(l)), m = /^#\s+(?:(?:PRD|Pitch)\s*[—–:-]\s*)?(\S+)(?:\s+[·—–-])?\s+(\S.*?)\s*$/i.exec(topo[i] ?? "");
  if (m && partesDoId(m[1])) topo[i] = `# ${m[1]} · ${m[2]}`;
  for (const s of secoes) {
    const t = s.linhas.join("\n").replace(/<!--[\s\S]*?-->/g, "").trim();
    if (vazia(s.linhas)) continue;
    if (tipo === "pitch" && s.titulo === "Decisão") { decisao = /^Decisão:\s*(investir|cancelar)\b(?:\s*·\s*([\s\S]+))?/.exec(t); if (decisao) continue; }
    const leva = LEVA[s.titulo]?.(t, diz, temArquivo);
    if (leva) for (const [k, v] of Object.entries(leva)) ficha[k] = Array.isArray(v) ? junta(ficha[k], v) : v;
    else { if (LEVA[s.titulo] || s.titulo === "Decisão") diz(`a seção ${s.titulo} não está na forma que se lê: leve o conteúdo à ficha`); ficam.push(s); }
  }
  const quemEm = por ? { por, em } : {};
  if (tipo === "prd") { if (por) ficha.prd = { aprovado_por: por, aprovado_em: em }; }
  else if (decisao) ficha.investimento = { decisao: decisao[1], ...quemEm, ...(decisao[1] === "cancelar" ? { motivo: valor(decisao[2]) ?? valor(linha?.motivo?.replace(/^não investir:\s*/, "").replace(/\s*·\s*desde [\d-]+$/, "")) } : {}) };
  // o pitch aprovado de quando a decisão não tinha seção: o épico que já saiu do a-moldar foi investido
  else if (por && linha && !["a-moldar", "cancelado", "impedida"].includes(linha.status)) ficha.investimento = { decisao: "investir", ...quemEm };
  else if (por) diz("o pitch está aprovado, mas não diz se é para investir: ponha a decisão na ficha");
  const novo = `${[topo.join("\n").replace(/\n{3,}/g, "\n\n").trim(), ...ficam.map((s) => `## ${s.titulo}\n${s.linhas.join("\n").trimEnd()}`)].filter(Boolean).join("\n\n")}\n`;
  return { texto: novo, ficha: semVazios(ficha), avisos };
}

/** Os épicos de uma equipe: o que é estruturado sai do pitch e do PRD e vai à ficha. → { fichas: [arquivo], avisos } */
export function acertarEpicos(raiz, plan, backlog) {
  const dir = `${plan}/epicos`, linhas = new Map(tabela(backlog ?? "", "id").map((l) => [l.id.toLowerCase(), l])); let pastas = []; try { pastas = fs.readdirSync(path.join(raiz, dir)).filter((d) => idDoNome(d)).sort(); } catch { /* sem épicos */ }
  const ids = new Set([...asCopias(raiz, [plan]), ...doOficial(raiz)].map((r) => r.id.toLowerCase())), temArquivo = (id) => ids.has(id.toLowerCase()), fichas = [], avisos = [];
  for (const d of pastas) {
    const arquivo = fichaDaPasta(`${dir}/${d}`), id = idDoNome(d), linha = linhas.get(id) ?? null, f = path.join(raiz, arquivo), existe = fs.existsSync(f);
    const textos = ["pitch", "prd"].map((tipo) => ({ tipo, f: path.join(raiz, dir, d, `${tipo}.md`) })).filter((x) => fs.existsSync(x.f));
    if (!textos.length && !existe) continue;
    const ficha = existe ? JSON.parse(lerTexto(f)) : { id, titulo: valor(linha?.["título"]) }, antes = JSON.stringify(ficha);
    for (const { tipo, f: md } of textos) {
      const atual = lerTexto(md), tabelado = tipo === "prd" ? blocosParaTabela(atual, temArquivo) ?? atual : atual;
      if (existe && !doTextoParaFicha(tabelado).length) continue;
      ficha.titulo ??= /^#\s+(?:PRD\s*[—–:-]\s*)?\S+(?:\s+[·—–-])?\s+(\S.*)$/m.exec(atual)?.[1].trim();
      const s = separar(tipo, tabelado, { linha, temArquivo });
      for (const [k, v] of Object.entries(s.ficha)) {
        if (Array.isArray(v)) ficha[k] = junta(ficha[k], v);
        else if (ficha[k] === undefined) ficha[k] = v;
        else if (!igual(ficha[k], v)) s.avisos.push(`${k}: vale o da ficha, e saiu daqui "${typeof v === "string" ? v : Object.values(v).join(" · ")}"`);
      }
      if (s.texto !== atual) fs.writeFileSync(md, comFimDeLinha(s.texto, fs.readFileSync(md, "utf8")));
      avisos.push(...s.avisos.map((x) => `${dir}/${d}/${tipo}.md: ${x}`));
    }
    ficha.comentarios?.sort((a, b) => a.quando.localeCompare(b.quando));
    if (existe && JSON.stringify(ficha) === antes) continue;
    fs.writeFileSync(f, serializar("epico", ficha)); fichas.push(arquivo);
  }
  return { fichas, avisos };
}

/** Os PRDs que ainda têm requisito em bloco, porque o texto dele só existe ali. → [texto] */
export function requisitosSoNoPrd(raiz, plan) {
  const dir = path.join(raiz, plan, "epicos"); let pastas = []; try { pastas = fs.readdirSync(dir).sort(); } catch { return []; }
  return pastas.map((d) => path.join(dir, d, "prd.md")).filter((f) => fs.existsSync(f)).flatMap((f) => {
    const s = partir(lerTexto(f)).secoes.find((x) => x.titulo === "Requisitos"), n = s?.linhas.filter((l) => /^### /.test(l)).length;
    return n ? [`${path.relative(raiz, f).split(path.sep).join("/")}: ${n === 1 ? "1 requisito só existe" : `${n} requisitos só existem`} ali. Cada um precisa do arquivo dele, em requisitos/, e a ficha do épico o cita`] : [];
  });
}
