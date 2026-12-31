// mapa.mjs — o mapa de-para da migração e o batimento final: cada regra da extração com o lugar no legado, a decisão, o item, o
// lugar no sistema novo, a prova e o estado, calculado do que existe e nunca digitado. Aqui ficam também a foto da extração (o que
// mudou no Reversa depois do plano), o texto que volta para ele e o que a migração anterior ensina.
import fs from "node:fs";
import { featureDaFicha, lerFeature, nomeCt } from "../projeto/cenarios.mjs";
import { entradaDoCenario, pesoDosCenarios, tagDeOrigem } from "./fatias.mjs";
import { fichaDaPasta, lerDoc } from "../projeto/ficha.mjs";
import path from "node:path";
import { lerAlvo, palavra } from "./alvo.mjs";
import { equipeDoCli, mesmoId, pastaDoId, planDe } from "../projeto/equipes.mjs";
import { classificar, lerMolde } from "./molde.mjs";
import { arquivosDe, coberturaDoProjeto, compacta, errosDaCobertura, idsDoTexto, itensDaCobertura, leitorDeIds, lerPartes, SITUACOES } from "./reversa.mjs";
import { tabela, valorSemMarcas } from "../projeto/tabela.mjs";
import { lerTexto, plural } from "../projeto/texto.mjs";
import { pastasDaFatia, pastasDaSpec } from "../projeto/spec.mjs";
import { ehData } from "../projeto/datas.mjs";
import { CONCLUIDO, lerDepende } from "../projeto/backlog.mjs";

const cel = (x) => String(x ?? "").replace(/\s+/g, " ").replace(/(?<!\\)\|/g, "\\|");
const corta = (x, n) => (x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x);
const palavras = (t) => new Set(String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []);
const parecido = (a, b) => { const c = [...a].filter((x) => b.has(x)).length; return c >= 3 ? 2 * c / (a.size + b.size) : 0; };
export const MAPA = "mapa-migracao.md", CENARIOS = "cenarios.md", FOTO = "extracao.json", PROVAS = "provas";
const COLUNAS = ["Regra", "O que diz", "No legado", "Decisão", "Grupo e categoria", "Item", "No sistema novo", "Prova", "Estado"];
/** O mapa gerado traz também o que o confronto achou; o dos cenários, não. Com a `migration/`, o contexto no lugar da casa do molde,
 *  e os cenários e a release do item. */
const COLUNAS_DO_MAPA = [...COLUNAS.slice(0, 6), "Situação no confronto", ...COLUNAS.slice(6)];
const COLUNAS_DA_MIGRACAO = ["Regra", "O que diz", "No legado", "Decisão", "Contexto", "Item", "Cenário", "Release", "Situação no confronto", "No sistema novo", "Prova", "Estado"];

/** O resultado de uma conferência: igual ao legado, diferença que alguém aceitou, ou falhou. */
const resultadoDe = (x) => (/^(igual|passou|ok|✅)/i.test(valorSemMarcas(x)) ? "igual" : /^diferen[çt][ae]?\w* aceita/i.test(valorSemMarcas(x)) ? "aceita" : "falhou");
/** As provas gravadas em <planejamento>/provas/*.md, uma tabela por item: [{ de, regras, onde, prova, resultado, texto, em }]. */
export function lerProvas(raiz, plan) { return provasDe(fonteLocal(raiz, plan)); }
/** Quem lê o planejamento: o disco aqui; no painel de todas as equipes, o remoto (`remotoDe`). */
const fonteLocal = (raiz, plan) => ({ ler: lerDe(raiz, plan), cenarios: (id) => cenariosDoItem(raiz, plan, id), listar: (dir) => { try { return fs.readdirSync(path.join(raiz, plan, dir)).map((f) => `${dir}/${f}`); } catch { return []; } } });
/** Os cenários do `.feature` da ficha do item. → [{ numero, titulo, tags, … }] */
function cenariosDaFicha(raiz, plan, id) {
  const dir = path.join(raiz, plan, "fatias"); let pastas = []; try { pastas = fs.readdirSync(dir).filter((f) => pastaDoId(f, id)); } catch { /* sem fichas */ }
  return pastas.map((d) => fichaDaPasta(`${dir}/${d}`)).filter((f) => fs.existsSync(f)).flatMap((f) => featureDaFicha(raiz, f, lerDoc(f))?.feature?.cenarios ?? []);
}
/** Os cenários (CT-nnn) que existem num item: os do `.feature` da fatia, os do CT.csv e os da pasta da spec. → Set de números */
function cenariosDoItem(raiz, plan, id) {
  const out = new Set(), poe = (t) => { for (const m of String(t).matchAll(/(?<![\w-])CT-(\d+)(?!\w)/g)) out.add(Number(m[1])); };
  for (const c of cenariosDaFicha(raiz, plan, id)) if (c.numero != null) out.add(c.numero);
  for (const { pasta } of pastasDaFatia(raiz, id, plan)) { const f = path.join(raiz, pasta, "CT.csv"); if (fs.existsSync(f)) poe(lerTexto(f)); }
  for (const { pasta } of pastasDaSpec(raiz, id)) for (const f of arquivosDe(path.join(raiz, pasta), (n) => /^(requirements\.md|spec\.md)$/i.test(n))) poe(lerTexto(f));
  return out;
}
/** A prova que não é falha só conta se cita um cenário que existe no item (`semCenario` diz que não); a de fora da pasta desta
 *  máquina, sem como olhar a spec, basta citar. */
function comCenario(provas, { ler, cenarios }) {
  const de = new Map(), doItem = (id) => de.get(id) ?? de.set(id, cenarios(id)).get(id), virada = (viradaDe(ler("cobertura.md") ?? ler(CENARIOS) ?? ler(MAPA)) ?? "").split(/,\s*/).filter(Boolean);
  return provas.map((p) => {
    const cts = idsDoTexto(p.prova).filter((x) => /^CT-\d+$/.test(x)).map((x) => Number(x.slice(3))), donos = p.de === "ja-existe" ? virada : [p.de];
    return { ...p, semCenario: p.resultado !== "falhou" && !(cts.length && (!cenarios || cts.every((n) => donos.some((d) => doItem(d).has(n))))) };
  });
}
function provasDe(fonte) { return comCenario(linhasDasProvas(fonte), fonte); }
function linhasDasProvas({ ler, listar }) {
  return listar(PROVAS).map((f) => path.posix.basename(f)).filter((f) => f.endsWith(".md")).sort().flatMap((f) => tabela(ler(`${PROVAS}/${f}`) ?? "", "Regra").filter((l) => valorSemMarcas(l.Regra)).map((l, k) => ({ de: f.replace(/\.md$/, ""), linha: `${f.replace(/\.md$/, "")}:${k + 1}`, regras: valorSemMarcas(l.Regra), onde: valorSemMarcas(l.Onde), prova: valorSemMarcas(l.Prova), resultado: resultadoDe(l.Resultado), texto: valorSemMarcas(l.Resultado), em: valorSemMarcas(l.Em) })));
}

/** A última prova de cada regra até `dia`. A de antes da última mudança da regra na extração (`foto.mudou`) não vale, nem a do
 *  mesmo dia que já estava lá quando ela mudou (`foto.vencidas`). */
function ultimas(provas, abre, { foto = null, dia = "9999" } = {}) {
  const mudou = foto?.mudou ?? {}, vencidas = foto?.vencidas ?? {};
  const out = new Map();
  for (const p of provas) if (ehData(p.em) && p.em <= dia && p.prova && !p.semCenario) for (const id of abre(p.regras)) if (!(mudou[id] > p.em) && !(mudou[id] === p.em && vencidas[id]?.includes(p.linha)) && !(out.get(id)?.em > p.em)) out.set(id, p);
  return out;
}

/** O estado de uma regra. `itens`, as linhas do backlog dos itens que a cobrem; `prova`, a última. */
const estadoDe = ({ fora, itens, existe, prova }) => {
  if (!itens.length && !existe) return fora ? "não vai" : "sem destino";
  if (itens.length && !itens.every((i) => CONCLUIDO.has(i.status))) return "planejada";
  return prova && prova.resultado !== "falhou" ? "provada" : "entregue";
};

export const lerDe = (raiz, plan) => (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
const fotoGravada = (ler) => { try { return JSON.parse(ler(FOTO)); } catch { return null; } };
const planoDe = (raiz, equipe) => equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz);

/** O mapa inteiro, pela extração: { linhas, erros, avisos, contas, modulos, dados, arquivo, texto }. A regra 🟡 ou 🔴 que ninguém
 *  levou fica "a confirmar" e não entra na conta. */
export function mapaDoProjeto({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan);
  if (dosCenarios(ler)) throw new Error(`o ${plan}/${CENARIOS} é o da atualização de versão, escrito à mão: não há extração de onde refazê-lo. O que falta provar: sabia reversa batimento`);
  const c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), { extracao: ext, partes: p, linhas: backlog } = c;
  const regras = [...ext.regras.filter((r) => !r.riscada), ...ext.descartadas.map((d) => ({ ...d, decisao: { tipo: "descarta", id: d.decisao, motivo: d.motivo } })), ...p.descobertas.map((d) => ({ id: d.id, texto: d.texto, cor: "🟢", evidencia: d.onde, item: d.item }))], conhecidos = new Set([...ext.regras.map((r) => r.id), ...ext.descartadas.map((d) => d.id), ...p.descobertas.map((d) => d.id)]), abre = leitorDeIds(new Set([...conhecidos, ...ext.apelidos.keys()]), ext.apelidos), conj = (xs, f) => { const m = new Map(); for (const x of xs) for (const id of abre(f(x))) if (conhecidos.has(id) && !m.has(id)) m.set(id, x); return m; };
  const fora = conj(p.fora, (x) => x.regras), existe = conj(p.existe, (x) => x.regras), excecao = conj(p.excecoes, (x) => x.regras), foto = fotoGravada(ler), prova = ultimas(lerProvas(raiz, plan), abre, { foto });
  const moldeTxt = p.molde ? (() => { try { return lerTexto(path.resolve(raiz, p.molde)); } catch { return null; } })() : ler("molde-migracao.md"), casa = moldeTxt && !ext.decidida ? classificar(ext, lerMolde(moldeTxt)).de : new Map(), alvo = lerAlvo(ext.pasta);
  // com a migration/, a casa é o contexto da unit da regra
  if (ext.decidida) for (const r of regras) { const k = alvo.contextos.find((x) => r.unit && x.units.includes(r.unit)); if (k) casa.set(r.id, { contexto: [k.id, k.nome].filter(Boolean).join(" ") }); }
  const deQuem = new Map();
  for (const [item, ids] of Object.entries(c.porItem)) { const l = backlog.find((x) => mesmoId(x.id, item)); if (l) for (const id of ids) deQuem.set(id, [...(deQuem.get(id) ?? []), l]); }
  // a descoberta fica na casa das outras regras do item dela
  for (const d of p.descobertas) { const irma = Object.entries(c.porItem).find(([k]) => mesmoId(k, d.item))?.[1].find((id) => casa.has(id)); if (irma) casa.set(d.id, casa.get(irma)); }
  const releaseDoItem = (l) => l.release || backlog.find((x) => l.pai && mesmoId(x.id, l.pai))?.release || "";
  // os CT do .feature do item que vieram dos cenários da regra em parity_tests/ (pela tag de origem)
  const cenariosDa = (r, itens) => { const tags = new Set((r.cenarios ?? []).map((c) => tagDeOrigem(c.arquivo.replace(/^migration\/parity_tests\//, ""), c.titulo))); return tags.size ? itens.flatMap((i) => cenariosDaFicha(raiz, plan, i.id)).filter((c) => c.numero != null && c.tags.some((t) => tags.has(t))).map((c) => nomeCt(c.numero)) : []; };
  const linhas = regras.map((r) => {
    const itens = deQuem.get(r.id) ?? [], ja = !itens.length && existe.has(r.id), f = !itens.length && !ja ? fora.get(r.id) : null, pr = prova.get(r.id), g = casa.get(r.id);
    let estado = estadoDe({ fora: f, itens, existe: ja, prova: pr });
    if (estado === "sem destino" && (r.cor === "🟡" || r.cor === "🔴")) estado = "a confirmar";
    return { id: r.id, texto: r.texto, legado: r.evidencia || (r.unit ?? ""), decisao: itens.length ? "migra" : ja ? "já existe" : f ? `não vai: ${f.motivo}` : r.decisao?.aberta ? "decisão pendente" : r.decisao?.tipo === "descarta" ? "descarte proposto" : "", grupo: g?.grupo ?? "", categoria: g?.categoria ?? "", casa: g?.contexto ?? [g?.grupo, g?.categoria].filter(Boolean).join(" · "), itens: itens.map((i) => i.id),
      ...(ext.decidida ? { cenarios: [...new Set(cenariosDa(r, itens))], release: [...new Set(itens.map(releaseDoItem).filter(Boolean))].join(", ") } : {}), situacao: r.destino ? SITUACOES[r.destino.situacao] : ext.destino && !r.id.startsWith("DES-") ? "sem confronto" : "", destino: pr?.onde || (ja ? existe.get(r.id).onde : ["falta", "sem-par"].includes(r.destino?.situacao) ? "" : r.destino?.onde ?? ""), prova: pr ? `${pr.prova}${pr.resultado === "igual" ? "" : ` (${pr.texto})`}` : "", estado, falhou: pr?.resultado === "falhou", excecao: excecao.get(r.id) ?? null };
  });
  const arquivo = `${plan}/${MAPA}`, contas = contasDe(linhas);
  const tab = (cols, ls) => `| ${cols.join(" | ")} |\n${"|---".repeat(cols.length)}|\n${ls.map((l) => `| ${l.map(cel).join(" | ")} |\n`).join("")}`, par = (x) => [x.de, x.para || "sem par", x.tipo, x.obs];
  const texto = `# Mapa da migração\n\nGerado por \`npx sabia reversa mapa --gravar\` em ${hoje}. Não edite: cada coluna sai da fonte dela.\n\n**Regras:** ${textoDasContas(contas)}\n\n## Regras\n\n${tab(ext.decidida ? COLUNAS_DA_MIGRACAO : COLUNAS_DO_MAPA, linhas.map((l) => [l.id, corta(l.texto, 160), l.legado, l.decisao, l.casa, l.itens.join(", "), ...(ext.decidida ? [l.cenarios.join(", "), l.release] : []), l.situacao, l.destino, l.prova, l.excecao && l.estado !== "provada" ? `${l.estado} · exceção` : l.falhou && l.estado === "entregue" ? "entregue · falhou" : l.estado]))}${alvo.modulos.length ? `\n## Módulos\n\n${tab(["Módulo antigo", "Módulo novo", "Como", "Notas"], alvo.modulos.map(par))}` : ""}${alvo.dados.length ? `\n## Dados\n\n${tab(["Dado antigo", "Dado novo", "Como", "Notas"], alvo.dados.map(par))}` : ""}`;
  if (gravar) fs.writeFileSync(path.join(raiz, arquivo), texto);
  return { arquivo, linhas, contas, erros: errosDaCobertura(c), avisos: [...c.avisos, ...ext.avisos], modulos: alvo.modulos, dados: alvo.dados, texto, gravou: gravar, extracao: ext, cobertura: c };
}

const contasDe = (linhas) => linhas.reduce((m, l) => ({ ...m, [l.estado]: (m[l.estado] ?? 0) + 1 }), {});
const ORDEM = ["provada", "entregue", "planejada", "não vai", "sem destino", "a confirmar"], VARIAS = { provada: "provadas", entregue: "entregues sem prova", planejada: "planejadas" };
const textoDasContas = (c) => ORDEM.filter((e) => c[e]).map((e) => `${c[e]} ${c[e] === 1 && e !== "entregue" ? e : e === "entregue" ? (c[e] === 1 ? "entregue sem prova" : VARIAS[e]) : VARIAS[e] ?? e}`).join(" · ");

/** O mapa já gravado, sem abrir a extração: é o que o painel, a virada e a migração seguinte leem. null sem o arquivo. */
export function lerMapa(texto) {
  if (texto == null) return null;
  return tabela(texto, "Regra").filter((l) => valorSemMarcas(l.Regra) && "O que diz" in l).map((l) => ({ id: valorSemMarcas(l.Regra), texto: valorSemMarcas(l["O que diz"]), legado: valorSemMarcas(l["No legado"]), decisao: valorSemMarcas(l["Decisão"]), casa: valorSemMarcas(l["Grupo e categoria"] ?? l.Contexto), itens: valorSemMarcas(l.Item).split(/,\s*/).filter(Boolean),
    ...("Contexto" in l ? { cenarios: valorSemMarcas(l["Cenário"]).split(/,\s*/).filter(Boolean), release: valorSemMarcas(l.Release) } : {}), situacao: valorSemMarcas(l["Situação no confronto"]), destino: valorSemMarcas(l["No sistema novo"]), prova: valorSemMarcas(l.Prova), estado: valorSemMarcas(l.Estado) }));
}

/** O mapa da atualização de versão, escrito à mão: conta cenários, e não regras de uma extração. */
export const ehDeCenarios = (texto) => /^\*\*Conta:\*\*[ \t]*cenários/im.test(texto ?? "");
/** O cenarios.md da atualização de versão (até a 3.9.1, o mapa-migracao.md); null na migração e nos outros projetos. */
export const dosCenarios = (ler) => (ler("cobertura.md") != null ? null : ler(CENARIOS) ?? (ehDeCenarios(ler(MAPA)) ? ler(MAPA) : null));

/** O mapa da atualização de versão no começo: a virada e a tabela vazia, que a fatia que retrata o antes preenche. */
export const mapaDaAtualizacao = (virada) => `# Cenários da atualização\n\n**Conta:** cenários\n**Virada:** ${virada}\n\n| ${COLUNAS.join(" | ")} |\n${"|---".repeat(COLUNAS.length)}|\n`;

/** A conferência de hoje pelo mapa gravado, com as provas e o backlog atuais: cada regra que precisa de prova (a que está num item
 *  vivo ou já existe) com o estado. null sem o mapa. */
export function conferenciaDe({ raiz, plan, fonte = fonteLocal(raiz, plan), backlog, periodos = null, hoje, releaseDe = {}, mapa: linhas = null }) {
  // `mapa`: as linhas calculadas agora; sem elas, as do arquivo gravado
  const { ler } = fonte, cen = dosCenarios(ler), mapa = linhas ?? lerMapa(cen ?? ler(MAPA));
  if (!mapa?.length) return null;
  const abre = leitorDeIds(new Set(mapa.map((l) => l.id))), provas = provasDe(fonte), foto = fotoGravada(ler), porId = new Map(backlog.map((l) => [l.id.toLowerCase(), l]));
  const cenarios = cen != null, excecoes = new Set(tabela(cen ?? ler("cobertura.md") ?? "", "Exceção").filter((l) => valorSemMarcas(l["Aceita por"])).flatMap((l) => [...abre(valorSemMarcas(l["Exceção"]))]));
  const precisam = mapa.map((l) => ({ ...l, linhas: l.itens.map((i) => porId.get(i.toLowerCase())).filter((x) => x && !/^cancelad/.test(x.status)) })).filter((l) => l.linhas.length || /^já existe/.test(l.decisao));
  const em = (dia) => { const u = ultimas(provas, abre, { foto, dia }); return new Set(precisam.filter((l) => { const p = u.get(l.id); return p && p.resultado !== "falhou" && l.linhas.every((i) => CONCLUIDO.has(i.status) && (!ehData(i.concluida_em) || i.concluida_em <= dia)); }).map((l) => l.id)); };
  const agora = em(hoje), u = ultimas(provas, abre, { foto }), pct = (n) => (precisam.length ? Math.round(1000 * n / precisam.length) / 10 : 0), porRelease = new Map();
  const faltam = precisam.filter((l) => !agora.has(l.id) && !excecoes.has(l.id)).map((l) => ({ id: l.id, texto: l.texto, casa: l.casa, itens: l.itens, porque: u.get(l.id)?.resultado === "falhou" ? "falhou" : l.linhas.some((i) => !CONCLUIDO.has(i.status)) ? "item aberto" : "sem prova" }));
  for (const l of precisam) { const r = l.linhas.map((i) => releaseDe[i.id] ?? releaseDe[i.id.toLowerCase()]).find(Boolean); if (r) { const x = porRelease.get(r) ?? { release: r, provadas: 0, total: 0 }; x.total++; if (agora.has(l.id)) x.provadas++; porRelease.set(r, x); } }
  const casas = new Map();
  for (const l of precisam) { const k = l.casa || "sem casa", x = casas.get(k) ?? { casa: k, provadas: 0, total: 0 }; x.total++; if (agora.has(l.id)) x.provadas++; casas.set(k, x); }
  // no mapa à mão, o cenário sem item vivo não é de ninguém: conta como sem destino, em vez de sumir da conta
  const orfao = (l) => cenarios && !precisam.some((p) => p.id === l.id) && !/^não vai/.test(l.decisao) && !excecoes.has(l.id);
  let antes = new Set();
  const pontos = (periodos ?? []).filter((p) => p.inicio <= hoje).map((p, k) => { const dia = p.fim < hoje ? p.fim : hoje, s = em(dia), x = { k, em: dia, provadas: s.size, pct: pct(s.size), caiu: [...antes].filter((id) => !s.has(id)).length }; antes = s; return x; });
  return { conta: cenarios ? "cenário" : "regra", total: precisam.length, provadas: agora.size, pct: pct(agora.size), excecoes: faltaCom(precisam, agora, excecoes), semCenario: provasSoltas(provas, faltam), semDestino: mapa.filter((l) => l.estado === "sem destino" || orfao(l)).map((l) => l.id), casas: [...casas.values()], faltam, pontos, releases: [...porRelease.values()].sort((a, b) => a.release.localeCompare(b.release, "pt", { numeric: true })) };
}
const faltaCom = (precisam, agora, excecoes) => precisam.filter((l) => !agora.has(l.id) && excecoes.has(l.id)).length;

/** O batimento final: refaz o mapa e confere. → a conferência, com `casas`, `virada` e `pronto` (tudo provado, fora ou aceito). */
export function batimentoDoProjeto({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan);
  const cen = dosCenarios(ler);
  if (cen) {
    // o item da virada é a última conferência: é nele que se roda isto, com ele em andamento. Por começar, é um item aberto
    const virada = viradaDe(cen), linhas = tabela(ler("backlog.md") ?? "", "id"), emCurso = linhas.filter((l) => l.status === "em-andamento" && virada?.split(/,\s*/).some((x) => mesmoId(l.id, x))).map((l) => l.id).join(", ");
    const backlog = comViradaFeita(linhas, emCurso, hoje);
    const c = conferenciaDe({ raiz, plan, backlog, hoje }) ?? { conta: "cenário", total: 0, provadas: 0, excecoes: 0, casas: [], faltam: [], semDestino: [] };
    return { ...c, arquivo: `${plan}/${CENARIOS}`, arquivoDoDesvio: ondeSeAnota(ler), virada, pronto: c.total > 0 && !c.faltam.length && !c.semDestino.length, avisos: [], avisosDaVirada: [], semCenario: provasSoltas(lerProvas(raiz, plan), c.faltam), plan };
  }
  const m = mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar }), precisam = m.linhas.filter((l) => l.itens.length || l.decisao === "já existe"), casas = new Map();
  for (const l of precisam) { const k = l.casa || "sem casa", x = casas.get(k) ?? { casa: k, provadas: 0, total: 0 }; x.total++; if (l.estado === "provada") x.provadas++; casas.set(k, x); }
  const faltam = precisam.filter((l) => l.estado !== "provada" && !l.excecao).map((l) => ({ ...l, porque: l.falhou ? "falhou" : l.estado === "planejada" ? "item aberto" : "sem prova" })), semDestino = m.linhas.filter((l) => l.estado === "sem destino").map((l) => l.id);
  return { conta: "regra", plan, arquivo: m.arquivo, arquivoDoDesvio: "cobertura.md", contas: m.contas, total: precisam.length, provadas: precisam.filter((l) => l.estado === "provada").length, excecoes: precisam.filter((l) => l.estado !== "provada" && l.excecao).length, casas: [...casas.values()], faltam, semDestino, virada: m.cobertura.partes.virada, pronto: !faltam.length && !semDestino.length, avisos: m.avisos, avisosDaVirada: avisosDe(m.cobertura.partes, m.linhas), semCenario: provasSoltas(lerProvas(raiz, plan), faltam), plan };
}

/** As provas que não contam por não citar um cenário do item, das regras que ainda faltam: ["bib-ft-001 (EMP-01)"]. */
const provasSoltas = (provas, faltam) => { const ids = new Set(faltam.map((f) => f.id)); return provas.filter((p) => p.semCenario && [...leitorDeIds(ids)(p.regras)].length).map((p) => `${p.de} (${p.regras})`); };
/** As dúvidas da virada: sozinhas, deixam o farol amarelo. */
const avisosDe = (partes, linhas) => {
  const abertas = partes.perguntas.filter((p) => !p.resposta), duvida = linhas.filter((l) => l.estado === "a confirmar").map((l) => l.id);
  return [...(abertas.length ? [`${plural(abertas.length, "pergunta sem resposta", "perguntas sem resposta")}: ${abertas.map((p) => `${p.pergunta}${p.dono ? ` (${p.dono})` : ""}`).join("; ")}`] : []), ...(duvida.length ? [`${plural(duvida.length, "regra a confirmar", "regras a confirmar")}, sem item: ${compacta(duvida)}`] : [])];
};
export function textoDoBatimento(b) {
  const cen = b.conta === "cenário";
  const v = farolDaVirada(b, b.avisosDaVirada), fim = v.farol === "verde" ? `🟢 ${v.titulo}: ${cen ? "todo cenário está provado" : "toda regra está provada"} ou fora do projeto` : `${v.farol === "amarelo" ? "🟡" : "🔴"} ${v.titulo}\n   nada impede a virada: quem decide aceita o desvio, e ele fica registrado no ${cen ? CENARIOS : "cobertura.md"}`;
  if (cen && !b.total && !b.semDestino.length) return `Conferência com a versão anterior: o ${CENARIOS} ainda não tem cenário. A fatia que retrata o antes escreve um por linha\n\n${fim}`;
  const larg = Math.max(...b.casas.map((c) => c.casa.length), 4), por = (q) => b.faltam.filter((f) => f.porque === q), bloco = (t, xs) => (xs.length ? ["", `✗ ${t} (${xs.length}): ${compacta(xs.map((x) => x.id))}`] : []);
  return [`${cen ? "Conferência com a versão anterior" : "Conferência com o legado"}: ${b.provadas} de ${cen ? plural(b.total, "cenário provado", "cenários provados") : plural(b.total, "regra provada", "regras provadas")}${b.excecoes ? ` · ${plural(b.excecoes, "exceção aceita", "exceções aceitas")}` : ""}`, "", ...b.casas.map((c) => `${c.casa.padEnd(larg)}  ${String(c.provadas).padStart(4)} de ${c.total}`),
    ...bloco("conferida e falhou", por("falhou")), ...bloco(cen ? "sem prova" : "entregue sem prova", por("sem prova")), ...bloco("em item ainda aberto", por("item aberto")), ...(b.semDestino.length ? ["", `✗ ${cen ? "sem item que o confira" : "sem destino"} (${b.semDestino.length}): ${compacta(b.semDestino)}`] : []),
    ...(b.semCenario.length ? ["", `✗ prova que não cita um cenário do item, e não conta: ${b.semCenario.join(", ")}`] : []), ...(b.avisosDaVirada.length ? ["", ...b.avisosDaVirada.map((a) => `! ${a}`)] : []),
    "", fim].join("\n");
}

const viradaDe = (texto) => valorSemMarcas(/^\*\*Virada:\*\*[ \t]*(.*)$/m.exec(texto ?? "")?.[1]) || null;

const comViradaFeita = (backlog, id, hoje) => backlog.map((l) => (id && String(id).split(/,\s*/).some((x) => mesmoId(l.id, x)) && !CONCLUIDO.has(l.status) ? { ...l, status: "concluida", concluida_em: hoje } : l));

/** O farol da virada, do mais grave para o menos: vermelho com regra que falhou, sem prova, em item aberto ou sem destino; amarelo só
 *  com dúvida ou exceção já aceita. Nunca impede: diz o que a pessoa aceita ao seguir. → { farol, titulo, linhas, botao } */
export function farolDaVirada(c, avisos = []) {
  const cen = c.conta === "cenário", nome = (n) => (cen ? plural(n, "cenário", "cenários") : plural(n, "regra", "regras")), por = (q) => c.faltam.filter((f) => f.porque === q), n = c.faltam.length + c.semDestino.length;
  const linha = (xs, t) => (xs.length ? [`${nome(xs.length)} ${t}: ${compacta(xs)}`] : []), ids = (q) => por(q).map((f) => f.id), falhou = por("falhou");
  const graves = [...(c.total || n ? [] : [c.vazio ?? (cen ? `o ${CENARIOS} ainda não tem cenário: nada foi conferido` : "nenhuma regra foi conferida")]),
    ...(falhou.length ? [`${nome(falhou.length)} com resultado diferente do esperado: ${falhou.map((f) => `${f.id}${f.texto ? ` (${corta(valorSemMarcas(f.texto), 90)})` : ""}`).join("; ")}`] : []),
    ...linha(ids("sem prova"), "sem prova"), ...linha(ids("item aberto"), "em item ainda aberto"), ...linha(c.semDestino, cen ? "sem item que confira" : "sem destino")];
  const duvidas = [...(c.excecoes ? [`${plural(c.excecoes, "exceção já aceita", "exceções já aceitas")}`] : []), ...avisos], farol = graves.length ? "vermelho" : duvidas.length ? "amarelo" : "verde";
  const titulo = farol === "vermelho" ? (n ? `Virada com ${nome(n)} sem garantia` : "Virada sem conferência") : farol === "amarelo" ? "Virada com dúvidas em aberto" : "Virada com tudo conferido";
  return { farol, titulo, linhas: [...graves, ...duvidas], botao: farol === "verde" ? null : farol === "amarelo" ? "Aceito virar com essas dúvidas" : n ? `Aceito virar com ${nome(n)} sem garantia` : "Aceito virar sem conferência" };
}

/** Este item é a virada? → o farol dela, com o `arquivo` onde o desvio se registra; null nos outros itens. Lê o mapa gravado. */
export function situacaoDaVirada(raiz, plan, id, backlog, hoje) {
  // na atualização de versão não há cobertura.md: a linha da virada está no próprio cenarios.md
  const ler = lerDe(raiz, plan), cen = dosCenarios(ler), cob = cen ?? ler("cobertura.md"), v = viradaDe(cob);
  if (!v || !v.split(/,\s*/).some((x) => mesmoId(x, id))) return null;
  // a própria virada não cobre regra; se cobrir, vale como entregue
  const vazio = cen ? null : `falta o ${MAPA}, e nada foi conferido: rode sabia reversa mapa --gravar`;
  const c = conferenciaDe({ raiz, plan, backlog: comViradaFeita(backlog, id, hoje), hoje }) ?? { conta: cen ? "cenário" : "regra", total: 0, excecoes: 0, faltam: [], semDestino: [], vazio };
  return { ...farolDaVirada(c, cen ? [] : avisosDe(lerPartes(cob), lerMapa(ler(MAPA)) ?? [])), arquivo: `${plan}/${ondeSeAnota(ler)}` };
}
const ondeSeAnota = (ler) => (dosCenarios(ler) == null ? "cobertura.md" : ler(CENARIOS) != null ? CENARIOS : MAPA);

/** O texto do arquivo com o desvio da virada anotado: quem aceitou, quando, com que farol, o que sabia que faltava e por quê. */
export function comDesvioDaVirada(texto, { id, em, por, farol, sabia, motivo }) {
  const linha = `| ${[id, em, por, farol, sabia, motivo || "não informado"].map(cel).join(" | ")} |`, t = texto.trimEnd(), cab = "| Desvio | Em | Aceito por | Farol | O que sabia | Motivo |";
  if (!t.includes(cab)) return `${t}\n\n## Desvios da virada\n\n${cab}\n|---|---|---|---|---|---|\n${linha}\n`;
  const ls = t.split("\n"); let k = ls.indexOf(cab) + 1; while (ls[k + 1]?.startsWith("|")) k++;
  return `${[...ls.slice(0, k + 1), linha, ...ls.slice(k + 1)].join("\n")}\n`;
}
export const sabiaNaVirada = (v) => [v.titulo, ...v.linhas].join("; ");

/** A foto da extração que o projeto usou: { em, regras: { id: { t, c, d } }, perguntas: { id: { t, r } }, mudou: { id: data },
 *  ultimos: { unit: maior número já dado a uma regra sem id }, vencidas: { id: [arquivo:linha] } }, as provas do dia da mudança que já estavam lá. */
export const fotoDaExtracao = (ext, { hoje, mudou = {}, vencidas = {}, cenarios = {} }) => ({ em: hoje, regras: Object.fromEntries(ext.regras.filter((r) => !r.riscada).map((r) => [r.id, { t: r.texto, c: r.cor ?? "", d: r.decisao ? `${r.decisao.tipo}${r.decisao.aberta ? " pendente" : ""}` : "", u: r.unit ?? "" }])), perguntas: Object.fromEntries(ext.perguntas.map((p) => [p.id, { t: p.texto ?? "", r: p.respondida ? p.resposta || "respondida" : "" }])), ultimos: ext.ultimos ?? {}, mudou, vencidas, ...(Object.keys(cenarios).length ? { cenarios } : {}) });
export const textoDaFoto = (f) => { const linhas = (o) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n"); return `{\n  "em": ${JSON.stringify(f.em)},\n  "regras": {\n${linhas(f.regras)}\n  },\n  "perguntas": {\n${linhas(f.perguntas)}\n  },\n  "ultimos": {\n${linhas(f.ultimos ?? {})}\n  },\n  "mudou": {\n${linhas(f.mudou)}\n  },\n  "vencidas": {\n${linhas(f.vencidas ?? {})}\n  }${f.cenarios ? `,\n  "cenarios": {\n${linhas(f.cenarios)}\n  }` : ""}\n}\n`; };
/** Os cenários de cada fatia, pelos `.feature` gravados: { <fatia>: ["CT-001", …] }, só as que têm. Só a foto da `migration/` os guarda. */
function cenariosDasFatias(raiz, plan) {
  const dir = path.join(raiz, plan, "fatias"); let nomes = []; try { nomes = fs.readdirSync(dir).sort(); } catch { /* sem fichas */ }
  return Object.fromEntries(nomes.map((n) => path.join(dir, fichaDaPasta(n))).filter((f) => fs.existsSync(f)).map((f) => { const d = lerDoc(f); return [d.id, (featureDaFicha(raiz, f, d)?.feature?.cenarios ?? []).filter((c) => c.numero != null).map((c) => nomeCt(c.numero))]; }).filter(([id, cts]) => id && cts.length));
}

/** Os cenários de cada fatia para o burn-up: null fora da migração decidida (a foto sem decisão) ou sem nenhum `.feature` nas fichas;
 *  senão Map(id → [{ em }]), o dia em que cada cenário que conta (sem `@meta`) entra (`entradaDoCenario`; `null`, ainda não entrou).
 *  A de especificação de que a fatia depende é a da coluna `depende de`. `fonte`: `ler` e `listar` do planejamento, o remoto ou, sem ele, o disco (`raiz`, `plan`). */
export function cenariosDoBurnup({ raiz, plan, fonte = fonteLocal(raiz, plan), backlog }) {
  if (!Object.values(fotoGravada(fonte.ler)?.regras ?? {}).some((r) => r.d)) return null;
  const pastas = [...new Set(fonte.listar("fatias").map((f) => f.split("/")[1]).filter(Boolean))].sort(), fichas = new Map();
  for (const n of pastas) {
    let d; try { d = JSON.parse(fonte.ler(fichaDaPasta(`fatias/${n}`)) ?? ""); } catch { continue; }
    if (!d?.id || fichas.has(d.id.toLowerCase())) continue;
    const t = typeof d.cenarios === "string" ? fonte.ler(path.posix.join("fatias", n, d.cenarios)) : null;
    fichas.set(d.id.toLowerCase(), { tipo_fatia: d.tipo_fatia, cenarios: t == null ? null : lerFeature(t).cenarios.filter((c) => pesoDosCenarios([c])) });
  }
  if (![...fichas.values()].some((f) => f.cenarios)) return null;
  const linha = (id) => backlog.find((l) => mesmoId(l.id, id));
  return new Map(backlog.filter((l) => l.tipo === "fatia").map((l) => {
    const f = fichas.get(l.id.toLowerCase()), e = lerDepende(l["depende de"]).find((x) => fichas.get(x.toLowerCase())?.tipo_fatia === "especificação"), el = e && linha(e);
    const especificacao = e ? { concluida_em: el && CONCLUIDO.has(el.status) && ehData(el.concluida_em) ? el.concluida_em : null } : null;
    return [l.id, (f?.cenarios ?? []).map((c) => ({ em: entradaDoCenario(c, { fatia: l, especificacao }) }))];
  }));
}

/** As regras "sem destino" do mapa gravado de cada épico do contexto delas: o épico cuja Fonte (no pedido da ficha) cita o BC-nn
 *  do contexto ou, sem contextos, o nome. → Map(id do épico → [id da regra]), ou null sem o mapa da migração. */
export function semFatiaDosEpicos({ raiz, plan, fonte = fonteLocal(raiz, plan) }) {
  const mapa = lerMapa(fonte.ler(MAPA));
  if (!mapa?.some((l) => "release" in l)) return null;
  const epicos = [...new Set(fonte.listar("epicos").map((f) => f.split("/")[1]).filter(Boolean))].sort().flatMap((n) => {
    try { const d = JSON.parse(fonte.ler(fichaDaPasta(`epicos/${n}`)) ?? ""); return d?.id ? [{ id: d.id, fonte: /Fonte: (.*)$/m.exec(String(d.pedido ?? ""))?.[1] ?? "" }] : []; } catch { return []; }
  }), out = new Map();
  for (const l of mapa.filter((x) => x.estado === "sem destino" && x.casa)) {
    const e = epicos.find((x) => palavra(/^BC-\d+\w*/.exec(l.casa)?.[0] ?? l.casa, x.fonte));
    if (e) out.set(e.id, [...(out.get(e.id) ?? []), l.id]);
  }
  return out;
}

/** O que mudou na extração desde a foto. O id é fixo: a regra que mudou de lugar continua a mesma. */
export function diferencaDe(foto, ext) {
  const nova = fotoDaExtracao(ext, { hoje: foto.em }), A = foto.regras, B = nova.regras, ids = Object.keys(B), comuns = ids.filter((id) => A[id]);
  return { novas: ids.filter((id) => !A[id]).map((id) => ({ id, texto: B[id].t, cor: B[id].c })), mudaram: comuns.filter((id) => A[id].t !== B[id].t || A[id].c !== B[id].c).map((id) => ({ id, antes: A[id], agora: B[id], texto: A[id].t !== B[id].t })), retiradas: Object.keys(A).filter((id) => !B[id]).map((id) => ({ id, texto: A[id].t })),
    decisoes: comuns.filter((id) => A[id].d !== B[id].d).map((id) => ({ id, antes: A[id].d || "sem decisão", agora: B[id].d || "sem decisão" })),
    respondidas: Object.entries(nova.perguntas).filter(([id, p]) => p.r && foto.perguntas[id] && !foto.perguntas[id].r).map(([id, p]) => ({ id, texto: p.t, resposta: p.r })), perguntas: Object.entries(nova.perguntas).filter(([id, p]) => !p.r && !foto.perguntas[id]).map(([id, p]) => ({ id, texto: p.t })) };
}

/** A ida: compara a extração de hoje com a foto, diz os itens de cada mudança e, com `gravar`, troca a foto e refaz o mapa. */
export function atualizarDaExtracao({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10), gravar = false }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), ler = lerDe(raiz, plan), c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), foto = fotoGravada(ler);
  if (!foto) {
    if (gravar) { fs.writeFileSync(path.join(raiz, plan, FOTO), textoDaFoto(fotoDaExtracao(c.extracao, { hoje, cenarios: c.extracao.decidida ? cenariosDasFatias(raiz, plan) : {} }))); mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar }); }
    return { primeira: true, gravou: gravar, arquivos: gravar ? [`${plan}/${FOTO}`, `${plan}/${MAPA}`] : [], itens: [] };
  }
  const d = diferencaDe(foto, c.extracao), abre = leitorDeIds(new Set([...Object.keys(foto.regras), ...c.extracao.regras.map((r) => r.id), ...c.extracao.perguntas.map((p) => p.id), ...Object.keys(foto.perguntas)]));
  const textos = itensDaCobertura(raiz, plan, ler("cobertura.md") ?? "").map((i) => ({ item: i.item, ids: abre(i.texto) })), linha = (id) => c.linhas.find((l) => mesmoId(l.id, id));
  const de = (id) => textos.filter((t) => t.ids.has(id) && linha(t.item) && !/^cancelad/.test(linha(t.item).status)).map((t) => ({ id: linha(t.item).id, feito: CONCLUIDO.has(linha(t.item).status), so: t.ids.size === 1 }));
  const out = { ...d, mudaram: d.mudaram.map((x) => ({ ...x, itens: de(x.id) })), retiradas: d.retiradas.map((x) => ({ ...x, itens: de(x.id) })), decisoes: d.decisoes.map((x) => ({ ...x, itens: de(x.id) })),
    respondidas: d.respondidas.map((x) => ({ ...x, seguram: c.partes.perguntas.filter((p) => abre(p.fonte).has(x.id)).flatMap((p) => p.segura) })), nada: ![d.novas, d.mudaram, d.retiradas, d.decisoes, d.respondidas, d.perguntas].some((x) => x.length), gravou: false, arquivos: [] };
  if (!gravar || out.nada) return out;
  const mudou = { ...foto.mudou, ...Object.fromEntries(d.mudaram.map((x) => [x.id, hoje])) }, doDia = lerProvas(raiz, plan).filter((p) => p.em === hoje), grava = (f, t) => { fs.writeFileSync(path.join(raiz, plan, f), t); out.arquivos.push(`${plan}/${f}`); };
  const vencidas = { ...foto.vencidas, ...Object.fromEntries(d.mudaram.map((x) => [x.id, doDia.filter((p) => abre(p.regras).has(x.id)).map((p) => p.linha)])) };
  for (const id of Object.keys(vencidas)) if (!vencidas[id].length) delete vencidas[id];
  grava(FOTO, textoDaFoto(fotoDaExtracao(c.extracao, { hoje, mudou, vencidas, cenarios: c.extracao.decidida ? cenariosDasFatias(raiz, plan) : {} })));
  mapaDoProjeto({ projeto, equipe, pasta, hoje, gravar: true });
  return { ...out, arquivos: [...out.arquivos, `${plan}/${MAPA}`], gravou: true };
}

export function textoDaAtualizacao(r) {
  if (r.primeira) return r.gravou ? `✓ a foto da extração e o mapa foram gravados: ${r.arquivos.join(", ")}` : "este projeto ainda não tem a foto da extração: com --gravar, a de hoje passa a ser a referência";
  if (r.nada) return "a extração do Reversa não mudou desde o último mapa";
  const itens = (xs) => (xs.length ? ` → ${xs.map((i) => `${i.id}${i.feito ? " (entregue: refaça a prova)" : " (aberto: reveja a ficha)"}`).join(", ")}` : " → sem item"), bloco = (t, xs, f) => (xs.length ? ["", `${t} (${xs.length})`, ...xs.map((x) => `  ${f(x)}`)] : []);
  return ["O que mudou na extração do Reversa", ...bloco("Regras novas, sem destino ainda", r.novas, (x) => `${x.cor} ${x.id}  ${corta(x.texto, 130)}`), ...bloco("Regras que mudaram", r.mudaram, (x) => `${x.id}${itens(x.itens)}\n      antes: ${x.antes.c} ${corta(x.antes.t, 120)}\n      agora: ${x.agora.c} ${corta(x.agora.t, 120)}`),
    ...bloco("Regras retiradas", r.retiradas, (x) => `${x.id}  ${corta(x.texto, 90)}${x.itens.length ? ` → ${x.itens.map((i) => `${i.id}${i.so ? " (só cobria esta: sai?)" : ""}`).join(", ")}` : ""}`), ...bloco("Perguntas respondidas", r.respondidas, (x) => `${x.id}  ${corta(x.resposta, 120)}${x.seguram.length ? ` → libera ${x.seguram.join(", ")}` : ""}`),
    ...bloco("Perguntas novas", r.perguntas, (x) => `${x.id}  ${corta(x.texto, 130)}`), ...bloco("Decisões do Reversa que mudaram", r.decisoes, (x) => `${x.id}  ${x.antes} → ${x.agora}`),
    "", r.gravou ? `✓ gravado, sem commit: ${r.arquivos.join(", ")}` : "nada foi gravado: com --gravar, a foto e o mapa são refeitos, e a prova das regras que mudaram deixa de valer"].join("\n");
}

/** A volta: o que o projeto descobriu, em Markdown, para a pessoa levar ao Reversa. */
export function textoParaOReversa({ projeto = ".", equipe = null, pasta = null, hoje = new Date().toISOString().slice(0, 10) }) {
  const raiz = path.resolve(projeto), plan = planoDe(raiz, equipe), c = coberturaDoProjeto({ projeto: raiz, equipe, pasta }), p = c.partes, provas = lerProvas(raiz, plan), respostas = p.perguntas.filter((x) => x.resposta);
  const dif = provas.filter((x) => x.resultado !== "igual"), bloco = (t, xs, f) => (xs.length ? `\n## ${t}\n\n${xs.map((x) => `- ${f(x)}`).join("\n")}\n` : "");
  const corpo = bloco("Perguntas respondidas", respostas, (x) => `**${x.fonte || "sem id"}** · ${x.pergunta} → ${x.resposta}${x.dono ? ` (${x.dono})` : ""}`) + bloco("Regras conferidas com diferença", dif, (x) => `**${x.regras}** · ${x.texto}${x.prova ? ` · ${x.prova}` : ""}${x.em ? ` · ${x.em}` : ""}`)
    + bloco("Regras que a extração não tinha", p.descobertas, (x) => `**${x.id}** · ${x.texto}${x.onde ? ` · \`${x.onde}\`` : ""}${x.item ? ` · ${x.item}` : ""}`) + bloco("Regras que não vão para o sistema novo", p.fora, (x) => `**${x.regras}** · ${x.motivo}`) + bloco("Citadas no projeto e sem texto na extração", c.desconhecidos.length ? [compacta(c.desconhecidos)] : [], (x) => x);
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
