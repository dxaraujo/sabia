// A ficha, o registro e o status que ainda estão em Markdown, passados ao JSON dos schemas.
import fs from "node:fs";
import path from "node:path";
import { idDoNome } from "../equipes.mjs";
import { schemaDe, serializar } from "../ficha.mjs";
import { comFimDeLinha, lerTexto, semValor, tabela } from "../status.mjs";

const uma = (x) => String(x ?? "").replace(/\s*\n\s*/g, " ").trim();

/** O Markdown em partes: o título, o que vem antes da primeira seção e as seções `##`, fora dos blocos de código. */
function partesDo(texto) {
  const topo = [], secoes = []; let titulo = null, codigo = false;
  for (const l of texto.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    if (/^\s*```/.test(l)) codigo = !codigo;
    if (!codigo && titulo === null && /^# /.test(l)) { titulo = l.slice(2).trim(); continue; }
    if (!codigo && /^## /.test(l)) secoes.push({ titulo: l.slice(3).trim(), linhas: [] });
    else (secoes.at(-1)?.linhas ?? topo).push(l);
  }
  return { titulo, topo: topo.join("\n").trim(), secoes: secoes.map((s) => ({ titulo: s.titulo, texto: s.linhas.join("\n").trim() })) };
}
export const valor = (x) => { const v = String(x ?? "").trim(); return semValor(v) || v === "-" ? undefined : v; };
export const dataEm = (x) => String(x ?? "").match(/\d{4}-\d{2}-\d{2}/)?.[0];
const numero = (x, k) => Number(String(x ?? "").match(/\d+/)?.[0] ?? k + 1);
/** Separa os `**Campo:** valor` conhecidos de um texto; o resto fica como está. → { campos, resto } */
function camposDo(texto, nomes) {
  const re = new RegExp(`(?:^|\\s*·\\s*|\\n|(?<=\\s))\\*\\*(${nomes.join("|")}):\\*\\*[ \\t]*`, "g"), marcas = [...texto.matchAll(re)], campos = {};
  const limpo = (x) => x.replace(/^\s*·\s*|\s*·\s*$|\n\s*[-*]\s*$/g, "").trim();
  marcas.forEach((m, k) => { const v = valor(limpo(texto.slice(m.index + m[0].length, marcas[k + 1]?.index))); if (v && !campos[m[1]]) campos[m[1]] = v; });
  return { campos, resto: limpo(marcas.length ? texto.slice(0, marcas[0].index) : texto) };
}
/** As linhas de uma tabela da seção e o texto solto em volta dela. */
export function linhasDa(texto, coluna) { return { linhas: tabela(texto, coluna).filter((l) => valor(l[coluna])), solto: texto.split("\n").filter((l) => l.trim() && !l.trim().startsWith("|")).join("\n").trim() }; }
export const doEmAberto = (texto, diz) => {
  const { linhas, solto } = linhasDa(texto, "Pergunta"), bloqueia = (x) => (/^nada\b/i.test(x ?? "") ? undefined : valor(x));
  const nada = /^[-*]?\s*(nada|nenhuma?)\b/i.test(solto);
  if (nada && solto.split(/\s+/).length > 4) diz(`o texto solto do Em aberto ficou de fora: "${uma(solto).slice(0, 80)}…"`);
  return [...linhas.map((l) => ({ pergunta: l.Pergunta, para_quem: valor(l["Para quem"]), bloqueia: bloqueia(l.Bloqueia) })), ...(solto && !nada ? [{ pergunta: solto }] : [])];
};
export const doComentarios = (texto) => texto.split(/^(?=### )/m).map((b) => b.match(/^###\s+(\d{4}-\d{2}-\d{2} \d{2}:\d{2})\s+·\s+(.+?)[ \t]*\n([\s\S]*)$/)).filter(Boolean).map((m) => ({ autor: m[2], quando: m[1], texto: m[3].trim() })).filter((c) => c.texto);
export function asDecisoes(texto) {
  const col = tabela(texto, "D-nn").length ? "D-nn" : "Id";
  return linhasDa(texto, col).linhas.map((l, k) => ({ numero: numero(l[col], k), decisao: valor(l["Decisão"]), por_que: valor(l["Por quê"]), quem: valor(l.Quem), quando: dataEm(l.Quando), fonte: valor(l.Fonte) }));
}
const doLicoes = (texto) => linhasDa(texto, "Lição").linhas.map((l) => ({ licao: l["Lição"], origem: valor(l.Origem), regra_proposta: valor(l["Regra proposta"]) }));

// o que o Sabiá antigo ou a equipe escreveu nos Desvios, no tipo da lista de hoje; o que não tem par vira plano, com o nome antigo no texto
const TIPO_DO_DESVIO = { aprovar: "aprovação", autopilot: "recomendação", pesquisa: "subagente" };
const FASE = { mr: "pr-aberto", "em-revisao": "pr-aberto", concluida: "pr-aberto", concluido: "pr-aberto" };
// da migração, saem da ficha: moram no confronto, na cobertura e no mapa. A DoR não é mais lida
const SAEM = ["DoR", "No sistema novo", "Não implementar"];

const CONVERTE = {
  ficha(p, { linha, diz }) {
    const sec = (t) => p.secoes.find((s) => s.titulo.toLowerCase() === t.toLowerCase())?.texto ?? "";
    const topo = camposDo(p.topo, ["Aprovado", "Tipo", "Pai", "Especificação"]).campos, [quem, quando, ...resto] = (topo.Aprovado ?? "").split(" · "), dia = dataEm(quando);
    if (dia && (resto.length || quando.trim() !== dia)) diz(`do Aprovado, ficou só ${quem} em ${dia}: "${topo.Aprovado}"`);
    const tipo = linha?.tipo ?? topo.Tipo, d = { tipo, pai: valor(linha ? linha.pai : topo.Pai)?.toLowerCase(), aprovado_por: dia && quem.trim(), aprovado_em: dia };
    d.especificacao = ["IA supervisionada", "IA autopilot", "manual"].find((x) => topo["Especificação"]?.startsWith(x));
    // a Entrada e o Objetivo são o Pedido
    const { campos: c, resto: texto } = camposDo([sec("Pedido"), sec("Entrada")].filter(Boolean).join("\n\n"), ["Pedido", "Passos", "Atual", "Esperado", "Reproduzido", "Quem pediu", "Requisito citado", "Requisito", "Fonte", "Conferência com o legado", "Quando discordam", "O sistema não faz"]);
    const pedido = [texto, c.Pedido, sec("Objetivo"), c.Fonte ? `Fonte: ${c.Fonte}` : ""].filter(valor).join("\n\n");
    if (tipo === "bug") {
      const ps = c.Passos ?? "", marcas = [...ps.matchAll(/(?:^|\s)(\d+)[.)]\s+/g)].reduce((out, m) => (Number(m[1]) === out.length + 1 ? [...out, m] : out), []);
      d.passos = (marcas.length && !marcas[0].index ? marcas.map((m, k) => ps.slice(m.index + m[0].length, marcas[k + 1]?.index)) : [ps]).map((x) => x.trim()).filter(valor);
      d.atual = [c.Atual, pedido].filter(Boolean).join("\n\n") || linha?.["título"]; d.esperado = c.Esperado;
      d.reproduzido = /^(sim|não|detalhe insuficiente)/i.exec(c.Reproduzido ?? "")?.[1].toLowerCase() ?? "detalhe insuficiente";
      if (c.Reproduzido && c.Reproduzido.toLowerCase() !== d.reproduzido) d.atual += `\n\nReproduzido: ${c.Reproduzido}`;
    } else d.pedido = pedido || linha?.["título"];
    const pediu = c["Quem pediu"];
    if (pediu && linha && pediu !== linha.relator) diz(`quem pediu fica no backlog (${semValor(linha.relator) ? "vazio lá" : linha.relator}); a ficha dizia "${pediu}"`);
    d.requisito_citado = c["Requisito citado"] ?? c.Requisito;
    d.regras = [];
    for (const l of sec("Regras").split("\n").filter((x) => x.trim())) {
      const m = l.match(/^\s*[-*]\s*R(\d+)\s*·\s*(.*?)(?:\s*·\s*fonte:\s*(.*))?$/);
      if (m) { if (!valor(m[3])) diz(`a R${m[1]} está sem a fonte`); d.regras.push({ numero: +m[1], texto: m[2].trim(), fonte: valor(m[3]) }); }
      else if (d.regras.length) d.regras.at(-1).texto += `\n${l.trim()}`;
      else d.regras.push({ numero: 1, texto: l.replace(/^\s*[-*]\s*/, "").trim() });
    }
    d.cenarios = []; const soltos = []; let ultimo = null;
    for (const l of sec("Cenários").split("\n").filter((x) => x.trim())) {
      const m = l.match(/^\*\*CT-(\d+)\s*·\s*(.*?)\*\*\s*(?:·\s*(.*\S))?\s*$/), p = l.match(/^\s*(?:[-*]\s+)?(?:\*\*)?(Dado|Quando|Então|E)(?:\*\*)?(?=[\s,])[\s,]*(.*)$/), atual = d.cenarios.at(-1);
      if (m) { d.cenarios.push({ numero: +m[1], titulo: m[2].trim(), requisito: m[3] }); ultimo = null; continue; }
      if (!atual) { soltos.push(l.trim()); continue; }
      const k = p ? { Dado: "dado", Quando: "quando", "Então": "entao" }[p[1]] ?? ultimo : ultimo, x = (p ? p[2] : l).trim();
      if (!k) { atual.titulo += ` ${x}`; continue; }
      atual[k] = atual[k] ? `${atual[k]}${p ? " e " : "\n"}${x}` : x; ultimo = k;
    }
    // o cenário é escrito ou citado; o que tinha os dois fica escrito, com a citação no título
    for (const c of d.cenarios) if (c.requisito && (c.dado || c.quando || c.entao)) { c.titulo += ` · ${c.requisito}`; delete c.requisito; }
    d.nao_muda = valor(sec("Não muda"));
    const afetados = sec("Artefatos afetados").split("\n").filter((x) => x.trim());
    d.artefatos_afetados = afetados.map((l) => l.match(/^\s*[-*]\s*([A-Z]{2,3}-[A-Za-z0-9-]+)\s*·\s*(inclui|altera|exclui)\b(?:.*versão de referência\s*(\S.*?))?\s*$/)).filter(Boolean).map((m) => ({ requisito: m[1], acao: m[2], versao: valor(m[3]) }));
    for (const l of afetados) if (!/^\s*[-*]\s*[A-Z]{2,3}-[A-Za-z0-9-]+\s*·\s*(inclui|altera|exclui)\b/.test(l) && !/^\s*[-*]?\s*(nenhum|—)/i.test(l)) diz(`não entendi o artefato afetado "${l.trim()}"`);
    d.em_aberto = [...doEmAberto(sec("Em aberto"), diz), ...(soltos.length ? [{ pergunta: `Cenários: ${soltos.join(" ")}` }] : [])];
    d.decisoes = asDecisoes(sec("Decisões"));
    d.comentarios = doComentarios(sec("Comentários"));
    const lidas = ["Pedido", "Entrada", "Objetivo", "Regras", "Cenários", "Não muda", "Artefatos afetados", "Em aberto", "Decisões", "Comentários", ...SAEM];
    for (const s of p.secoes) if (s.texto && !lidas.some((t) => t.toLowerCase() === s.titulo.toLowerCase())) diz(`a seção ${s.titulo} não existe mais, e ficou de fora`);
    return d;
  },
  status(p, { diz }) {
    const sec = (t) => p.secoes.find((s) => s.titulo.toLowerCase() === t.toLowerCase())?.texto ?? "", c = Object.fromEntries(tabela(p.topo, "Campo").map((l) => [l.Campo, valor(l.Valor?.replace(/`/g, ""))]));
    const mr = (x) => { const m = x?.match(/!(\d+)(?:\s+(\S+))?/); return m ? { iid: +m[1], url: m[2] } : undefined; };
    const d = { trilha: c.Trilha, autonomia: c.Autonomia, fase: FASE[c.Fase] ?? c.Fase, publicacao: c["Publicação"], mr: mr(c.MR) };
    if (d.fase === "iniciada") delete d.fase;
    d.repositorios = linhasDa(sec("Repositórios"), "Repositório").linhas.map((l) => ({ nome: l["Repositório"].replace(/`/g, "").replace(/\s*\(principal\)$/, "").trim(), principal: /\(principal\)/.test(l["Repositório"]) || undefined, branch: valor(l.Branch?.replace(/`/g, "")), ...mr(l.MR), estado: l.Estado?.match(/^(aberto|mesclado|fechado)/)?.[1], mesclado_em: /^mesclado/.test(l.Estado ?? "") ? dataEm(l.Estado) : undefined }));
    const x = c["Execução"], num = (re) => { const m = x?.match(re); return m ? (m[2] === undefined ? +m[1] : m[1] * 60 + +m[2]) : undefined; };
    if (x) d.execucao = { tentativas: num(/(\d+) tentativas?/) ?? 0, minutos: num(/(?:^|· )(\d+)h(\d{2})/) ?? 0, reprovacoes: num(/(\d+) reprovaç/) ?? 0, teto: valor(x.match(/teto: ([^·]+)/)?.[1]), voltas_de_revisao: num(/(\d+) voltas? de revisão/), minutos_em_revisao: num(/em revisão (\d+)h(\d{2})/) };
    const tipos = schemaDe("status").properties.desvios.items.properties.tipo.enum;
    d.desvios = linhasDa(sec("Desvios"), "Data").linhas.map((l) => { const t = l.Tipo?.trim().toLowerCase() ?? "", tipo = tipos.includes(t) ? t : TIPO_DO_DESVIO[t] ?? "plano"; return { data: dataEm(l.Data), tipo, o_que: `${tipo === "plano" && t && t !== "plano" ? `${t}: ` : ""}${valor(l["O quê"]) ?? "—"}`, decisao: valor(l["Decisão"]) }; });
    d.em_aberto = doEmAberto(sec("Em aberto"), diz); d.licoes_aprendidas = doLicoes(sec("Lições aprendidas")); d.retomar = valor(sec("Retomar"));
    for (const s of p.secoes) if (s.texto && !["repositórios", "desvios", "em aberto", "lições aprendidas", "retomar"].includes(s.titulo.toLowerCase())) diz(`a seção ${s.titulo} não existe mais, e ficou de fora`);
    return d;
  },
  registro(p, { linha, diz }) {
    const sec = (t) => p.secoes.find((s) => s.titulo.toLowerCase() === t.toLowerCase())?.texto ?? "", { campos: c, resto } = camposDo(p.topo, ["Categoria", "Origem", "Pedido por", "Prazo", "Responsável"]);
    if (resto) diz(`o texto antes da primeira seção ficou de fora: "${uma(resto).slice(0, 80)}"`);
    const prazo = dataEm(c.Prazo); if (c.Prazo && c.Prazo !== prazo) diz(`o prazo "${c.Prazo}" ficou ${prazo ?? "vazio"}`);
    const dono = valor(linha ? linha["responsável"] : c["Responsável"]);
    if (linha && c["Responsável"] && c["Responsável"] !== dono) diz(`o responsável é o do backlog (${dono ?? "vazio lá"}); o registro dizia "${c["Responsável"]}"`);
    const d = { origem: c.Origem, pedido_por: c["Pedido por"], prazo, responsavel: dono, pedido: valor(sec("Pedido")) ?? linha?.["título"], criterio_de_pronto: valor(sec("Critério de pronto")), atividade: [], resposta: valor(sec("Resposta")) };
    let solto = [];
    for (const l of sec("Atividade").split("\n")) {
      const m = l.match(/^[-*]\s*(\d{4}-\d{2}-\d{2})\s*·\s*(.*)$/);
      if (m) d.atividade.push({ data: m[1], feito: m[2] }); else if (d.atividade.length) d.atividade.at(-1).feito += `\n${l}`; else if (l.trim()) solto.push(l.trim());
    }
    if (solto.length) { if (d.atividade.length) d.atividade[0].feito = `${solto.join("\n")}\n${d.atividade[0].feito}`; else diz(`a Atividade não tem data, e ficou de fora: "${uma(solto.join(" ")).slice(0, 80)}"`); }
    for (const a of d.atividade) { const m = a.feito.match(/^([\s\S]*?)\s*·\s*próximo:\s*([\s\S]*)$/); if (m) { a.feito = m[1]; a.proximo = valor(m[2]); } a.feito = a.feito.trim(); }
    d.horas = linhasDa(sec("Horas"), "Data").linhas.map((l) => ({ data: dataEm(l.Data), horas: Number(l.Horas?.match(/\d+(?:[.,]\d+)?/)?.[0].replace(",", ".")) })).filter((h) => h.horas > 0);
    d.licoes_aprendidas = doLicoes(sec("Lições aprendidas")); d.comentarios = doComentarios(sec("Comentários"));
    for (const s of p.secoes) if (s.texto && !["pedido", "critério de pronto", "atividade", "resposta", "horas", "lições aprendidas", "comentários"].includes(s.titulo.toLowerCase())) diz(`a seção ${s.titulo} não existe mais, e ficou de fora`);
    return d;
  },
};
export const semVazios = (v) => (Array.isArray(v) ? v.map(semVazios) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== "" && x !== null && !(Array.isArray(x) && !x.length)).map(([k, x]) => [k, semVazios(x)])) : v);

/** O documento do formato antigo em objeto. `linha`, a do backlog: o título, o tipo, o pai e o responsável são os dela.
 *  → { doc, avisos } (os avisos dizem o que não coube). */
export function converter(tipo, texto, { id, linha = null } = {}) {
  const p = partesDo(texto), avisos = [], doc = CONVERTE[tipo](p, { linha, diz: (x) => avisos.push(x) });
  const doTitulo = p.titulo?.replace(/^\S+\s+(?:·|—|-)\s+/, "").trim();
  return { doc: semVazios({ id: (linha?.id ?? id).toLowerCase(), titulo: valor(linha?.["título"]) ?? doTitulo, ...doc }), avisos };
}

/** Os documentos em Markdown de uma equipe: as fichas, os registros e os status das specs que estão na pasta (as worktrees ficam
 *  fora: cada branch termina no formato em que começou). → [{ tipo, arquivo, id }] */
function antigosDe(raiz, plan, ids) {
  const listar = (d) => { try { return fs.readdirSync(path.join(raiz, d)); } catch { return []; } };
  const docs = [["ficha", "fatias"], ["registro", "sustentacao"]].flatMap(([tipo, d]) => listar(`${plan}/${d}`).filter((f) => f.endsWith(".md") && idDoNome(f)).map((f) => ({ tipo, arquivo: `${plan}/${d}/${f}`, id: idDoNome(f) })));
  const specs = [".kiro/specs", "openspec/changes", "openspec/changes/archive"].flatMap((d) => listar(d).map((n) => ({ tipo: "status", arquivo: `${d}/${n}/status.md`, id: idDoNome(`${n.replace(/^\d{4}-\d{2}-\d{2}-/, "")}-`) })))
    .filter((x) => x.id && ids.has(x.id) && fs.existsSync(path.join(raiz, x.arquivo)));
  return [...docs, ...specs];
}

/** Passa a JSON os documentos antigos de uma equipe. O `.md` sai; o git guarda o que ele dizia. → { convertidos: [arquivo novo], avisos } */
export function converterDocumentos(raiz, plan, backlog) {
  const linhas = new Map(tabela(backlog ?? "", "id").map((l) => [l.id.toLowerCase(), l])), convertidos = [], avisos = [];
  for (const { tipo, arquivo, id } of antigosDe(raiz, plan, linhas)) {
    const f = path.join(raiz, arquivo), novo = arquivo.replace(/\.md$/, ".json");
    if (fs.existsSync(path.join(raiz, novo))) { avisos.push(`${arquivo}: já existe o ${path.basename(novo)}; confira e apague o .md`); continue; }
    const r = converter(tipo, lerTexto(f), { id, linha: linhas.get(id) ?? null });
    fs.writeFileSync(path.join(raiz, novo), comFimDeLinha(serializar(tipo, r.doc), fs.readFileSync(f, "utf8"))); fs.rmSync(f);
    convertidos.push(novo); avisos.push(...r.avisos.map((x) => `${novo}: ${x}`));
  }
  return { convertidos, avisos };
}
