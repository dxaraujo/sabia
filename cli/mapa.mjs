// mapa.mjs — o mapa de-para da migração e o batimento final: cada regra da extração com o lugar no legado, a decisão, o item, o
// lugar no sistema novo, a prova e o estado, calculado do que existe e nunca digitado. Aqui ficam também a foto da extração (o que
// mudou no Reversa depois do plano), o texto que volta para ele e o que a migração anterior ensina.
import fs from "node:fs";
import path from "node:path";
import { lerAlvo } from "./alvo.mjs";
import { equipeDoCli, mesmoId, planDe } from "./equipes.mjs";
import { classificar, lerMolde } from "./molde.mjs";
import { avisosDaCobertura, coberturaDoProjeto, compacta, errosDaCobertura, leitorDeIds } from "./reversa.mjs";
import { lerTexto, semValor, tabela } from "./status.mjs";

const limpo = (x) => (semValor(x) ? "" : String(x).replace(/[*`]/g, "").replace(/\s+/g, " ").trim()), cel = (x) => String(x ?? "").replace(/\s+/g, " ").replace(/(?<!\\)\|/g, "\\|"), plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const FEITO = new Set(["concluida", "concluido"]), ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? ""), corta = (x, n) => (x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x);
const palavras = (t) => new Set(String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []);
const parecido = (a, b) => { const c = [...a].filter((x) => b.has(x)).length; return c >= 3 ? 2 * c / (a.size + b.size) : 0; };
export const MAPA = "mapa-migracao.md", FOTO = "extracao.json", PROVAS = "provas";
const COLUNAS = ["Regra", "O que diz", "No legado", "Decisão", "Grupo e categoria", "Item", "No sistema novo", "Prova", "Estado"];

/** O resultado de uma conferência: igual ao legado, diferença que alguém aceitou, ou falhou. */
const resultadoDe = (x) => (/^(igual|passou|ok|✅)/i.test(limpo(x)) ? "igual" : /^diferen[çt][ae]?\w* aceita/i.test(limpo(x)) ? "aceita" : "falhou");
/** As provas gravadas em <planejamento>/provas/*.md, uma tabela por item: [{ de, regras, onde, prova, resultado, texto, em }]. */
export function lerProvas(raiz, plan) { return provasDe(fonteLocal(raiz, plan)); }
/** Quem lê o planejamento: o disco aqui; no painel de todas as equipes, o remoto (`remotoDe`). */
export const fonteLocal = (raiz, plan) => ({ ler: lerDe(raiz, plan), listar: (dir) => { try { return fs.readdirSync(path.join(raiz, plan, dir)).map((f) => `${dir}/${f}`); } catch { return []; } } });
function provasDe({ ler, listar }) {
  return listar(PROVAS).map((f) => path.posix.basename(f)).filter((f) => f.endsWith(".md")).sort().flatMap((f) => tabela(ler(`${PROVAS}/${f}`) ?? "", "Regra").filter((l) => limpo(l.Regra)).map((l, k) => ({ de: f.replace(/\.md$/, ""), linha: `${f.replace(/\.md$/, "")}:${k + 1}`, regras: limpo(l.Regra), onde: limpo(l.Onde), prova: limpo(l.Prova), resultado: resultadoDe(l.Resultado), texto: limpo(l.Resultado), em: limpo(l.Em) })));
}

/** A última prova de cada regra até `dia`. A de antes da última mudança da regra na extração (`foto.mudou`) não vale, nem a do
 *  mesmo dia que já estava lá quando ela mudou (`foto.vencidas`). */
function ultimas(provas, abre, { foto = null, dia = "9999" } = {}) {
  const mudou = foto?.mudou ?? {}, vencidas = foto?.vencidas ?? {};
  const out = new Map();
  for (const p of provas) if (ehData(p.em) && p.em <= dia && p.prova) for (const id of abre(p.regras)) if (!(mudou[id] > p.em) && !(mudou[id] === p.em && vencidas[id]?.includes(p.linha)) && !(out.get(id)?.em > p.em)) out.set(id, p);
  return out;
}

/** O estado de uma regra. `itens`, as linhas do backlog dos itens que a cobrem; `prova`, a última. */
const estadoDe = ({ fora, itens, existe, prova }) => {
  if (!itens.length && !existe) return fora ? "não vai" : "sem destino";
  if (itens.length && !itens.every((i) => FEITO.has(i.status))) return "planejada";
  return prova && prova.resultado !== "falhou" ? "provada" : "entregue";
};

const lerDe = (raiz, plan) => (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
const fotoGravada = (ler) => { try { return JSON.parse(ler(FOTO)); } catch { return null; } };
const planoDe = (raiz, equipe) => equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz);

/** O mapa inteiro, pela extração: { linhas, erros, avisos, contas, modulos, dados, arquivo, texto }. A regra 🟡 ou 🔴 que ninguém
 *  levou fica "a confirmar" e não entra na conta. */
export function mapaDoProjeto({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan);
  if (ler("cobertura.md") == null && ehDeCenarios(ler(MAPA))) throw new Error(`o ${plan}/${MAPA} é o da atualização de versão, escrito à mão: não há extração de onde refazê-lo. O que falta provar: sabia reversa batimento`);
  const c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), { extracao: ext, partes: p, linhas: backlog } = c;
  const conhecidos = new Set(ext.regras.map((r) => r.id)), abre = leitorDeIds(new Set([...conhecidos, ...ext.apelidos.keys()]), ext.apelidos), conj = (xs, f) => { const m = new Map(); for (const x of xs) for (const id of abre(f(x))) if (conhecidos.has(id) && !m.has(id)) m.set(id, x); return m; };
  const fora = conj(p.fora, (x) => x.regras), existe = conj(p.existe, (x) => x.regras), excecao = conj(p.excecoes, (x) => x.regras), foto = fotoGravada(ler), prova = ultimas(lerProvas(raiz, plan), abre, { foto });
  const moldeTxt = p.molde ? (() => { try { return lerTexto(path.resolve(raiz, p.molde)); } catch { return null; } })() : ler("molde-migracao.md"), casa = moldeTxt ? classificar(ext, lerMolde(moldeTxt)).de : new Map();
  const deQuem = new Map();
  for (const [item, ids] of Object.entries(c.porItem)) { const l = backlog.find((x) => mesmoId(x.id, item)); if (l) for (const id of ids) deQuem.set(id, [...(deQuem.get(id) ?? []), l]); }
  const linhas = ext.regras.filter((r) => !r.riscada).map((r) => {
    const itens = deQuem.get(r.id) ?? [], ja = !itens.length && existe.has(r.id), f = !itens.length && !ja ? fora.get(r.id) : null, pr = prova.get(r.id), g = casa.get(r.id);
    let estado = estadoDe({ fora: f, itens, existe: ja, prova: pr });
    if (estado === "sem destino" && (r.cor === "🟡" || r.cor === "🔴")) estado = "a confirmar";
    return { id: r.id, texto: r.texto, legado: r.evidencia || (r.unit ?? ""), decisao: itens.length ? "migra" : ja ? "já existe" : f ? `não vai: ${f.motivo}` : r.decisao?.aberta ? "decisão pendente" : r.decisao?.tipo === "descarta" ? "descarte proposto" : "", grupo: g?.grupo ?? "", categoria: g?.categoria ?? "", itens: itens.map((i) => i.id), destino: pr?.onde || (ja ? existe.get(r.id).onde : ["falta", "sem-par"].includes(r.destino?.situacao) ? "" : r.destino?.onde ?? ""), prova: pr ? `${pr.prova}${pr.resultado === "igual" ? "" : ` (${pr.texto})`}` : "", estado, falhou: pr?.resultado === "falhou", excecao: excecao.get(r.id) ?? null };
  });
  const alvo = lerAlvo(ext.pasta), arquivo = `${plan}/${MAPA}`, contas = contasDe(linhas);
  const tab = (cols, ls) => `| ${cols.join(" | ")} |\n${"|---".repeat(cols.length)}|\n${ls.map((l) => `| ${l.map(cel).join(" | ")} |\n`).join("")}`, par = (x) => [x.de, x.para || "sem par", x.tipo, x.obs];
  const texto = `# Mapa da migração\n\nGerado por \`npx sabia reversa mapa --gravar\` em ${hoje}. Não edite: cada coluna sai da fonte dela.\n\n**Regras:** ${textoDasContas(contas)}\n\n## Regras\n\n${tab(COLUNAS, linhas.map((l) => [l.id, corta(l.texto, 160), l.legado, l.decisao, [l.grupo, l.categoria].filter(Boolean).join(" · "), l.itens.join(", "), l.destino, l.prova, l.excecao && l.estado !== "provada" ? `${l.estado} · exceção` : l.falhou && l.estado === "entregue" ? "entregue · falhou" : l.estado]))}${alvo.modulos.length ? `\n## Módulos\n\n${tab(["Módulo antigo", "Módulo novo", "Como", "Notas"], alvo.modulos.map(par))}` : ""}${alvo.dados.length ? `\n## Dados\n\n${tab(["Dado antigo", "Dado novo", "Como", "Notas"], alvo.dados.map(par))}` : ""}`;
  if (gravar) fs.writeFileSync(path.join(raiz, arquivo), texto);
  return { arquivo, linhas, contas, erros: errosDaCobertura(c), avisos: [...c.avisos, ...ext.avisos], modulos: alvo.modulos, dados: alvo.dados, texto, gravou: gravar, extracao: ext, cobertura: c };
}

const contasDe = (linhas) => linhas.reduce((m, l) => ({ ...m, [l.estado]: (m[l.estado] ?? 0) + 1 }), {});
const ORDEM = ["provada", "entregue", "planejada", "não vai", "sem destino", "a confirmar"], VARIAS = { provada: "provadas", entregue: "entregues sem prova", planejada: "planejadas" };
const textoDasContas = (c) => ORDEM.filter((e) => c[e]).map((e) => `${c[e]} ${c[e] === 1 && e !== "entregue" ? e : e === "entregue" ? (c[e] === 1 ? "entregue sem prova" : VARIAS[e]) : VARIAS[e] ?? e}`).join(" · ");

/** O mapa já gravado, sem abrir a extração: é o que o painel, a virada e a migração seguinte leem. null sem o arquivo. */
export function lerMapa(texto) {
  if (texto == null) return null;
  return tabela(texto, "Regra").filter((l) => limpo(l.Regra) && "O que diz" in l).map((l) => ({ id: limpo(l.Regra), texto: limpo(l["O que diz"]), legado: limpo(l["No legado"]), decisao: limpo(l["Decisão"]), casa: limpo(l["Grupo e categoria"]), itens: limpo(l.Item).split(/,\s*/).filter(Boolean), destino: limpo(l["No sistema novo"]), prova: limpo(l.Prova), estado: limpo(l.Estado) }));
}

/** O mapa da atualização de versão, escrito à mão: conta cenários, e não regras de uma extração. */
export const ehDeCenarios = (texto) => /^\*\*Conta:\*\*[ \t]*cen[áa]rios/im.test(texto ?? "");

/** O mapa da atualização de versão no começo: a virada e a tabela vazia, que a fatia que retrata o antes preenche. */
export const mapaDaAtualizacao = (virada) => `# Mapa da atualização\n\n**Conta:** cenários\n**Virada:** ${virada}\n\n| ${COLUNAS.join(" | ")} |\n${"|---".repeat(COLUNAS.length)}|\n`;

/** A conferência de hoje pelo mapa gravado, com as provas e o backlog atuais: cada regra que precisa de prova (a que está num item
 *  vivo ou já existe) com o estado. null sem o mapa. */
export function conferenciaDe({ raiz, plan, fonte = fonteLocal(raiz, plan), backlog, periodos = null, hoje, releaseDe = {}, mapa: linhas = null }) {
  // `mapa`: as linhas calculadas agora; sem elas, as do arquivo gravado
  const { ler } = fonte, mapa = linhas ?? lerMapa(ler(MAPA));
  if (!mapa?.length) return null;
  const abre = leitorDeIds(new Set(mapa.map((l) => l.id))), provas = provasDe(fonte), foto = fotoGravada(ler), porId = new Map(backlog.map((l) => [l.id.toLowerCase(), l]));
  const texto = ler(MAPA), cenarios = ehDeCenarios(texto), excecoes = new Set(tabela(ler("cobertura.md") ?? texto, "Exceção").filter((l) => limpo(l["Aceita por"])).flatMap((l) => [...abre(limpo(l["Exceção"]))]));
  const precisam = mapa.map((l) => ({ ...l, linhas: l.itens.map((i) => porId.get(i.toLowerCase())).filter((x) => x && !/^cancelad/.test(x.status)) })).filter((l) => l.linhas.length || /^já existe/.test(l.decisao));
  const em = (dia) => { const u = ultimas(provas, abre, { foto, dia }); return new Set(precisam.filter((l) => { const p = u.get(l.id); return p && p.resultado !== "falhou" && l.linhas.every((i) => FEITO.has(i.status) && (!ehData(i.concluida_em) || i.concluida_em <= dia)); }).map((l) => l.id)); };
  const agora = em(hoje), u = ultimas(provas, abre, { foto }), pct = (n) => (precisam.length ? Math.round(1000 * n / precisam.length) / 10 : 0), porRelease = new Map();
  const faltam = precisam.filter((l) => !agora.has(l.id) && !excecoes.has(l.id)).map((l) => ({ id: l.id, texto: l.texto, casa: l.casa, itens: l.itens, porque: u.get(l.id)?.resultado === "falhou" ? "falhou" : l.linhas.some((i) => !FEITO.has(i.status)) ? "item aberto" : "sem prova" }));
  for (const l of precisam) { const r = l.linhas.map((i) => releaseDe[i.id] ?? releaseDe[i.id.toLowerCase()]).find(Boolean); if (r) { const x = porRelease.get(r) ?? { release: r, provadas: 0, total: 0 }; x.total++; if (agora.has(l.id)) x.provadas++; porRelease.set(r, x); } }
  const casas = new Map();
  for (const l of precisam) { const k = l.casa || "sem casa", x = casas.get(k) ?? { casa: k, provadas: 0, total: 0 }; x.total++; if (agora.has(l.id)) x.provadas++; casas.set(k, x); }
  // no mapa à mão, o cenário sem item vivo não é de ninguém: conta como sem destino, em vez de sumir da conta
  const orfao = (l) => cenarios && !precisam.some((p) => p.id === l.id) && !/^não vai/.test(l.decisao) && !excecoes.has(l.id);
  let antes = new Set();
  const pontos = (periodos ?? []).filter((p) => p.inicio <= hoje).map((p, k) => { const dia = p.fim < hoje ? p.fim : hoje, s = em(dia), x = { k, em: dia, provadas: s.size, pct: pct(s.size), caiu: [...antes].filter((id) => !s.has(id)).length }; antes = s; return x; });
  return { conta: cenarios ? "cenário" : "regra", total: precisam.length, provadas: agora.size, pct: pct(agora.size), excecoes: faltaCom(precisam, agora, excecoes), semDestino: mapa.filter((l) => l.estado === "sem destino" || orfao(l)).map((l) => l.id), casas: [...casas.values()], faltam, pontos, releases: [...porRelease.values()].sort((a, b) => a.release.localeCompare(b.release, "pt", { numeric: true })) };
}
const faltaCom = (precisam, agora, excecoes) => precisam.filter((l) => !agora.has(l.id) && excecoes.has(l.id)).length;

/** O batimento final: refaz o mapa e confere. → a conferência, com `casas`, `virada` e `pronto` (tudo provado, fora ou aceito). */
export function batimentoDoProjeto({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan);
  if (ler("cobertura.md") == null && ehDeCenarios(ler(MAPA))) {
    // o item da virada é a última conferência: é nele que se roda isto, com ele em andamento. Por começar, é um item aberto
    const virada = viradaDe(ler(MAPA)), linhas = tabela(ler("backlog.md") ?? "", "id"), emCurso = linhas.filter((l) => l.status === "em-andamento" && virada?.split(/,\s*/).some((x) => mesmoId(l.id, x))).map((l) => l.id).join(", ");
    const backlog = comViradaFeita(linhas, emCurso, hoje);
    const c = conferenciaDe({ raiz, plan, backlog, hoje }) ?? { conta: "cenário", total: 0, provadas: 0, excecoes: 0, casas: [], faltam: [], semDestino: [] };
    return { ...c, arquivo: `${plan}/${MAPA}`, virada, pronto: c.total > 0 && !c.faltam.length && !c.semDestino.length, avisos: [], plan };
  }
  const m = mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar }), precisam = m.linhas.filter((l) => l.itens.length || l.decisao === "já existe"), casas = new Map();
  for (const l of precisam) { const k = [l.grupo, l.categoria].filter(Boolean).join(" · ") || "sem casa", x = casas.get(k) ?? { casa: k, provadas: 0, total: 0 }; x.total++; if (l.estado === "provada") x.provadas++; casas.set(k, x); }
  const faltam = precisam.filter((l) => l.estado !== "provada" && !l.excecao).map((l) => ({ ...l, porque: l.falhou ? "falhou" : l.estado === "planejada" ? "item aberto" : "sem prova" })), semDestino = m.linhas.filter((l) => l.estado === "sem destino").map((l) => l.id);
  return { conta: "regra", arquivo: m.arquivo, contas: m.contas, total: precisam.length, provadas: precisam.filter((l) => l.estado === "provada").length, excecoes: precisam.filter((l) => l.estado !== "provada" && l.excecao).length, casas: [...casas.values()], faltam, semDestino, virada: m.cobertura.partes.virada, pronto: !faltam.length && !semDestino.length, avisos: m.avisos, plan };
}

export function textoDoBatimento(b) {
  const cen = b.conta === "cenário";
  if (cen && !b.total && !b.semDestino.length) return `Conferência com a versão anterior: o ${MAPA} ainda não tem cenário. A fatia que retrata o antes escreve um por linha\n\na virada não fecha sem cenário provado`;
  const larg = Math.max(...b.casas.map((c) => c.casa.length), 4), por = (q) => b.faltam.filter((f) => f.porque === q), bloco = (t, xs) => (xs.length ? ["", `✗ ${t} (${xs.length}): ${compacta(xs.map((x) => x.id))}`] : []);
  return [`${cen ? "Conferência com a versão anterior" : "Conferência com o legado"}: ${b.provadas} de ${cen ? plural(b.total, "cenário provado", "cenários provados") : plural(b.total, "regra provada", "regras provadas")}${b.excecoes ? ` · ${plural(b.excecoes, "exceção aceita", "exceções aceitas")}` : ""}`, "", ...b.casas.map((c) => `${c.casa.padEnd(larg)}  ${String(c.provadas).padStart(4)} de ${c.total}`),
    ...bloco("conferida e falhou", por("falhou")), ...bloco(cen ? "sem prova" : "entregue sem prova", por("sem prova")), ...bloco("em item ainda aberto", por("item aberto")), ...(b.semDestino.length ? ["", `✗ ${cen ? "sem item que o confira" : "sem destino"} (${b.semDestino.length}): ${compacta(b.semDestino)}`] : []),
    "", b.pronto ? `✓ a virada pode fechar: ${cen ? "todo cenário está provado" : "toda regra está provada"}, fora do projeto ou com exceção aceita` : `a virada não fecha enquanto houver ✗, salvo a exceção aceita por quem tem produto (tabela Exceções do ${cen ? MAPA : "cobertura.md"})`].join("\n");
}

const viradaDe = (texto) => limpo(/^\*\*Virada:\*\*[ \t]*(.*)$/m.exec(texto ?? "")?.[1]) || null;

const comViradaFeita = (backlog, id, hoje) => backlog.map((l) => (id && String(id).split(/,\s*/).some((x) => mesmoId(l.id, x)) && !FEITO.has(l.status) ? { ...l, status: "concluida", concluida_em: hoje } : l));

/** Este item é a virada, e ainda falta prova? → o texto do que falta, ou null. Lê o mapa gravado. */
export function viradaPresa(raiz, plan, id, backlog, hoje) {
  // na atualização de versão não há cobertura.md: a linha da virada está no próprio mapa
  const ler = lerDe(raiz, plan), cob = ler("cobertura.md") ?? ler(MAPA), v = viradaDe(cob);
  if (!v || !v.split(/,\s*/).some((x) => mesmoId(x, id))) return null;
  // a própria virada não cobre regra; se cobrir, a prova dela vem antes de fechar
  const c = conferenciaDe({ raiz, plan, backlog: comViradaFeita(backlog, id, hoje), hoje });
  if (!c) return ehDeCenarios(cob) ? `o ${MAPA} ainda não tem cenário: a fatia que retrata o antes escreve um por linha` : `falta o ${MAPA}: rode sabia reversa mapa --gravar`;
  const n = c.faltam.length + c.semDestino.length;
  return n ? `${c.conta === "cenário" ? plural(n, "cenário sem prova", "cenários sem prova") : plural(n, "regra do legado sem prova", "regras do legado sem prova")} (${compacta([...c.faltam.map((f) => f.id), ...c.semDestino].slice(0, 6))}${n > 6 ? "…" : ""}): veja sabia reversa batimento` : null;
}

/** A foto da extração que o projeto usou: { em, regras: { id: { t, c, d } }, perguntas: { id: { t, r } }, mudou: { id: data },
 *  vencidas: { id: [arquivo:linha] } }, as provas do dia da mudança que já estavam lá. */
export const fotoDaExtracao = (ext, { hoje, mudou = {}, vencidas = {} }) => ({ em: hoje, regras: Object.fromEntries(ext.regras.filter((r) => !r.riscada).map((r) => [r.id, { t: r.texto, c: r.cor ?? "", d: r.decisao ? `${r.decisao.tipo}${r.decisao.aberta ? " pendente" : ""}` : "", u: r.unit ?? "" }])), perguntas: Object.fromEntries(ext.perguntas.map((p) => [p.id, { t: p.texto ?? "", r: p.respondida ? p.resposta || "respondida" : "" }])), mudou, vencidas });
export const textoDaFoto = (f) => { const linhas = (o) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n"); return `{\n  "em": ${JSON.stringify(f.em)},\n  "regras": {\n${linhas(f.regras)}\n  },\n  "perguntas": {\n${linhas(f.perguntas)}\n  },\n  "mudou": {\n${linhas(f.mudou)}\n  },\n  "vencidas": {\n${linhas(f.vencidas ?? {})}\n  }\n}\n`; };

/** O que mudou na extração desde a foto. A regra sem id próprio muda de número quando outra entra antes dela: pelo texto igual, é
 *  a mesma, e sai em `renumeradas`. */
export function diferencaDe(foto, ext) {
  const nova = fotoDaExtracao(ext, { hoje: foto.em }), semId = (id) => /\/R\d+$/.test(id), A = foto.regras, B = nova.regras, renumeradas = new Map(), usados = new Set();
  for (const id of Object.keys(A)) if (semId(id) && B[id]?.t !== A[id].t) { const para = Object.keys(B).find((x) => semId(x) && B[x].u === A[id].u && B[x].t === A[id].t && !usados.has(x)); if (para) { renumeradas.set(id, para); usados.add(para); } }
  const velho = new Map([...renumeradas].map(([a, b]) => [b, a])), par = Object.keys(B).map((id) => [velho.get(id) ?? (A[id] && !renumeradas.has(id) ? id : null), id]), vistos = new Set(par.map(([a]) => a).filter(Boolean));
  const mudaram = par.filter(([a, b]) => a && (A[a].t !== B[b].t || A[a].c !== B[b].c)).map(([a, b]) => ({ id: b, antes: A[a], agora: B[b], texto: A[a].t !== B[b].t }));
  return { novas: par.filter(([a]) => !a).map(([, id]) => ({ id, texto: B[id].t, cor: B[id].c })), mudaram, retiradas: Object.keys(A).filter((id) => !vistos.has(id)).map((id) => ({ id, texto: A[id].t })), renumeradas,
    decisoes: par.filter(([a, b]) => a && A[a].d !== B[b].d).map(([a, b]) => ({ id: b, antes: A[a].d || "sem decisão", agora: B[b].d || "sem decisão" })),
    respondidas: Object.entries(nova.perguntas).filter(([id, p]) => p.r && foto.perguntas[id] && !foto.perguntas[id].r).map(([id, p]) => ({ id, texto: p.t, resposta: p.r })), perguntas: Object.entries(nova.perguntas).filter(([id, p]) => !p.r && !foto.perguntas[id]).map(([id, p]) => ({ id, texto: p.t })) };
}

/** A ida: compara a extração de hoje com a foto, diz os itens de cada mudança e, com `gravar`, troca a foto, acerta o número das
 *  regras sem id nos arquivos do planejamento e refaz o mapa. */
export function atualizarDaExtracao({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan), c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), foto = fotoGravada(ler);
  if (!foto) {
    if (gravar) { fs.writeFileSync(path.join(raiz, plan, FOTO), textoDaFoto(fotoDaExtracao(c.extracao, { hoje }))); mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar }); }
    return { primeira: true, gravou: gravar, arquivos: gravar ? [`${plan}/${FOTO}`, `${plan}/${MAPA}`] : [], itens: [] };
  }
  const d = diferencaDe(foto, c.extracao), abre = leitorDeIds(new Set([...Object.keys(foto.regras), ...c.extracao.regras.map((r) => r.id), ...c.extracao.perguntas.map((p) => p.id), ...Object.keys(foto.perguntas)]));
  const textos = tabela(ler("cobertura.md") ?? "", "Item").map((l) => ({ item: limpo(l.Item), ids: abre(l.Fonte) })), linha = (id) => c.linhas.find((l) => mesmoId(l.id, id)), velho = new Map([...d.renumeradas].map(([a, b]) => [b, a]));
  const de = (id) => textos.filter((t) => t.ids.has(velho.get(id) ?? id) && linha(t.item) && !/^cancelad/.test(linha(t.item).status)).map((t) => ({ id: linha(t.item).id, feito: FEITO.has(linha(t.item).status), so: t.ids.size === 1 }));
  const out = { ...d, renumeradas: [...d.renumeradas].map(([a, b]) => ({ de: a, para: b })), mudaram: d.mudaram.map((x) => ({ ...x, itens: de(x.id) })), retiradas: d.retiradas.map((x) => ({ ...x, itens: de(x.id) })), decisoes: d.decisoes.map((x) => ({ ...x, itens: de(x.id) })),
    respondidas: d.respondidas.map((x) => ({ ...x, seguram: c.partes.perguntas.filter((p) => abre(p.fonte).has(x.id)).flatMap((p) => p.segura) })), nada: ![d.novas, d.mudaram, d.retiradas, d.decisoes, d.respondidas, d.perguntas].some((x) => x.length) && !d.renumeradas.size, gravou: false, arquivos: [] };
  if (!gravar || out.nada) return out;
  const mudou = { ...Object.fromEntries(Object.entries(foto.mudou ?? {}).map(([id, em]) => [d.renumeradas.get(id) ?? id, em])), ...Object.fromEntries(d.mudaram.map((x) => [x.id, hoje])) }, doDia = lerProvas(raiz, plan).filter((p) => p.em === hoje), grava = (f, t) => { fs.writeFileSync(path.join(raiz, plan, f), t); out.arquivos.push(`${plan}/${f}`); };
  const vencidas = { ...Object.fromEntries(Object.entries(foto.vencidas ?? {}).map(([id, v]) => [d.renumeradas.get(id) ?? id, v])), ...Object.fromEntries(d.mudaram.map((x) => [x.id, doDia.filter((p) => abre(p.regras).has(velho.get(x.id) ?? x.id)).map((p) => p.linha)])) };
  for (const id of Object.keys(vencidas)) if (!vencidas[id].length) delete vencidas[id];
  if (d.renumeradas.size) {
    // troca de uma vez, para R3→R4 e R4→R5 não se pisarem; o intervalo se abre
    const troca = (t) => t.replace(/((?:[\p{L}\d_.-]+\/)+)R(\d+)(?:\s*\.\.\.?\s*R?(\d+))?(?![\w-])/gu, (m, u, a, b) => { const ids = Array.from({ length: Number(b ?? a) - Number(a) + 1 }, (_, i) => `${u}R${Number(a) + i}`); return ids.some((x) => d.renumeradas.has(x)) ? ids.map((x) => d.renumeradas.get(x) ?? x).join(", ") : m; });
    const md = (dir) => { try { return fs.readdirSync(path.join(raiz, plan, dir)).filter((f) => f.endsWith(".md")).map((f) => path.posix.join(dir, f)); } catch { return []; } };
    for (const f of ["cobertura.md", "molde-migracao.md", "confronto.md", ...md(PROVAS), ...md("fatias")]) { const t = ler(f); if (t != null && troca(t) !== t) grava(f, troca(t)); }
  }
  grava(FOTO, textoDaFoto(fotoDaExtracao(c.extracao, { hoje, mudou, vencidas })));
  mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar: true });
  return { ...out, arquivos: [...out.arquivos, `${plan}/${MAPA}`], gravou: true };
}

export function textoDaAtualizacao(r) {
  if (r.primeira) return r.gravou ? `✓ a foto da extração e o mapa foram gravados: ${r.arquivos.join(", ")}` : "este projeto ainda não tem a foto da extração: com --gravar, a de hoje passa a ser a referência";
  if (r.nada) return "a extração do Reversa não mudou desde o último mapa";
  const itens = (xs) => (xs.length ? ` → ${xs.map((i) => `${i.id}${i.feito ? " (entregue: refaça a prova)" : " (aberto: reveja a ficha)"}`).join(", ")}` : " → sem item"), bloco = (t, xs, f) => (xs.length ? ["", `${t} (${xs.length})`, ...xs.map((x) => `  ${f(x)}`)] : []);
  return ["O que mudou na extração do Reversa", ...bloco("Regras novas, sem destino ainda", r.novas, (x) => `${x.cor} ${x.id}  ${corta(x.texto, 130)}`), ...bloco("Regras que mudaram", r.mudaram, (x) => `${x.id}${itens(x.itens)}\n      antes: ${x.antes.c} ${corta(x.antes.t, 120)}\n      agora: ${x.agora.c} ${corta(x.agora.t, 120)}`),
    ...bloco("Regras retiradas", r.retiradas, (x) => `${x.id}  ${corta(x.texto, 90)}${x.itens.length ? ` → ${x.itens.map((i) => `${i.id}${i.so ? " (só cobria esta: sai?)" : ""}`).join(", ")}` : ""}`), ...bloco("Perguntas respondidas", r.respondidas, (x) => `${x.id}  ${corta(x.resposta, 120)}${x.seguram.length ? ` → libera ${x.seguram.join(", ")}` : ""}`),
    ...bloco("Perguntas novas", r.perguntas, (x) => `${x.id}  ${corta(x.texto, 130)}`), ...bloco("Decisões do Reversa que mudaram", r.decisoes, (x) => `${x.id}  ${x.antes} → ${x.agora}`), ...bloco("Só mudaram de número", r.renumeradas, (x) => `${x.de} → ${x.para}`),
    "", r.gravou ? `✓ gravado, sem commit: ${r.arquivos.join(", ")}` : "nada foi gravado: com --gravar, a foto e o mapa são refeitos, e a prova das regras que mudaram deixa de valer"].join("\n");
}

/** A volta: o que o projeto descobriu, em Markdown, para a pessoa levar ao Reversa. */
export function textoParaOReversa({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10) }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), p = c.partes, provas = lerProvas(raiz, plan), respostas = p.perguntas.filter((x) => x.resposta);
  const dif = provas.filter((x) => x.resultado !== "igual"), bloco = (t, xs, f) => (xs.length ? `\n## ${t}\n\n${xs.map((x) => `- ${f(x)}`).join("\n")}\n` : "");
  const corpo = bloco("Perguntas respondidas", respostas, (x) => `**${x.fonte || "sem id"}** · ${x.pergunta} → ${x.resposta}${x.dono ? ` (${x.dono})` : ""}`) + bloco("Regras conferidas com diferença", dif, (x) => `**${x.regras}** · ${x.texto}${x.prova ? ` · ${x.prova}` : ""}${x.em ? ` · ${x.em}` : ""}`)
    + bloco("Regras que a extração não tinha", p.descobertas, (x) => `${x.texto}${x.onde ? ` · \`${x.onde}\`` : ""}${x.item ? ` · ${x.item}` : ""}`) + bloco("Regras que não vão para o sistema novo", p.fora, (x) => `**${x.regras}** · ${x.motivo}`) + bloco("Citadas no projeto e sem texto na extração", c.desconhecidos.length ? [compacta(c.desconhecidos)] : [], (x) => x);
  return corpo ? `# O que o projeto descobriu sobre a extração\n\nDo Sabiá para o Reversa, em ${hoje}. Extração: ${p.extracao}. O Sabiá não escreve nela: leve este texto ao Reversa e, depois que ele a atualizar, rode \`npx sabia reversa atualizar\`.\n${corpo}` : null;
}

/** O que a migração anterior ensina a esta: pelo id ou pelo texto parecido, o que não foi levado (vira pergunta), o que já foi
 *  construído (candidato a "já existe") e o que as duas têm em comum. `mapa` é o mapa-migracao.md da anterior, lido. */
export function licoesDaAnterior(ext, mapa) {
  const la = mapa.map((l) => ({ ...l, p: palavras(l.texto) })), out = { naoForam: [], feitas: [], comuns: 0 };
  for (const r of ext.regras.filter((x) => !x.riscada)) {
    const p = palavras(r.texto), [l, nota] = la.map((x) => [x, x.id === r.id && parecido(p, x.p) >= 0.4 ? 1 : p.size < 3 ? 0 : parecido(p, x.p)]).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!l || nota < 0.6) continue;
    out.comuns++;
    const x = { id: r.id, unit: r.unit, texto: r.texto, la: l.id, onde: l.destino, motivo: l.decisao.replace(/^não vai:\s*/, ""), estado: l.estado };
    if (l.estado.startsWith("não vai")) out.naoForam.push(x); else if (l.destino && /^(provada|entregue)/.test(l.estado)) out.feitas.push(x);
  }
  return out;
}
export function textoDasLicoes(x, nome) {
  const grupos = [...x.naoForam.reduce((m, r) => m.set(r.motivo, [...(m.get(r.motivo) ?? []), r]), new Map())];
  return [`${plural(x.comuns, "regra parecida", "regras parecidas")} com as de ${nome}. É sugestão: a decisão da outra migração vira pergunta, nunca resposta`, ...(grupos.length ? ["", "Não foram levadas lá; aqui também não?", ...grupos.map(([motivo, rs]) => `? ${motivo}: ${compacta(rs.map((r) => r.id))}`)] : []),
    ...(x.feitas.length ? ["", "Já construídas lá: confira no código e, cobrindo a regra inteira, marque \"já existe\"", ...x.feitas.map((r) => `  ${r.id} = ${r.la}${r.estado.startsWith("provada") ? "" : " (sem prova)"}  ${r.onde}`)] : [])].join("\n");
}
