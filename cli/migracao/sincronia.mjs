// sincronia.mjs — os arquivos da migração andam juntos. Cada fato tem um lugar só, e o que se calcula nunca se digita:
//   extração do Reversa → a foto (extracao.json) · molde + confronto + cobertura + backlog + provas → o mapa (mapa-migracao.md)
// `refazerMapa` é chamado por toda gravação na branch base (o `sabia gravar commit` e o painel); `sincroniaDoProjeto` confere os
// arquivos uns com os outros e diz o que acertar, sem barrar nada; `migracaoDoProjeto` é o que a tela Migração do painel desenha.
import fs from "node:fs";
import { docDe, fichaDaPasta, pastaComFicha } from "../projeto/ficha.mjs";
import path from "node:path";
import { conferirCronograma, lerCronograma } from "../calculo/cronograma.mjs";
import { equipeDoCli, mesmoId, planDe } from "../projeto/equipes.mjs";
import { conferenciaDe, diferencaDe, dosCenarios, FOTO, lerDe, lerMapa, lerProvas, MAPA, mapaDoProjeto } from "./mapa.mjs";
import { gradeDe, lerMolde } from "./molde.mjs";
import { compacta, itensDaCobertura, leitorDeIds, lerPartes, SITUACOES } from "./reversa.mjs";
import { tabela, valorSemMarcas } from "../projeto/tabela.mjs";
import { lerTexto, plural } from "../projeto/texto.mjs";
import { itensDaRede, redeDe } from "../calculo/rede.mjs";

const FEITO = /^conclu[ií]d[ao]$/, CANCELADO = /^cancelad[ao]$/, semDia = (t) => String(t ?? "").replace(/^(Gerado por .*?) em \d{4}-\d{2}-\d{2}\./m, "$1.");
const poucos = (xs, n = 6) => `${xs.slice(0, n).join(", ")}${xs.length > n ? ` e mais ${xs.length - n}` : ""}`, regras = (n) => plural(n, "regra", "regras");

/** O mapa pelos arquivos de agora, se mudou: { arquivo, texto }. null fora da migração, sem mudança ou sem a extração à mão. */
function mapaNovo(raiz, plan, { hoje, equipe = null } = {}) {
  const ler = lerDe(raiz, plan);
  if (ler("cobertura.md") == null) return null;
  try { const m = mapaDoProjeto({ projeto: raiz, equipe, hoje }); return semDia(m.texto) === semDia(ler(MAPA)) ? null : { arquivo: m.arquivo, texto: m.texto }; } catch { return null; }
}
/** Grava o mapa refeito, sem commit. → o caminho, ou null se ele já estava em dia. */
export function refazerMapa(raiz, plan, o = {}) {
  const m = mapaNovo(raiz, plan, o);
  if (m) fs.writeFileSync(path.join(raiz, m.arquivo), m.texto);
  return m?.arquivo ?? null;
}

/** O que a pessoa respondeu no cobertura.md e a ficha ainda traz em aberto: [{ pergunta, item }]. */
function respostasSemFicha(raiz, plan, partes, linhas) {
  let fichas = []; try { fichas = fs.readdirSync(path.join(raiz, plan, "fatias")); } catch { return []; }
  const ler = lerDe(raiz, plan);
  return partes.perguntas.filter((p) => p.resposta).flatMap((p) => p.segura.map((s) => linhas.find((l) => mesmoId(l.id, s))).filter((l) => l && !FEITO.test(l.status) && !CANCELADO.test(l.status)).filter((l) => {
    const f = pastaComFicha(fichas, l.id, (x) => fs.existsSync(path.join(raiz, plan, "fatias", x)));
    const ficha = f && fichaDaPasta(`fatias/${f}`);
    return f && (docDe(ficha, ler(ficha)).em_aberto ?? []).some((x) => valorSemMarcas(x.pergunta) === p.pergunta || new RegExp(`\\b${p.id}\\b`).test(x.pergunta));
  }).map((l) => ({ pergunta: p.pergunta, item: l.id })));
}

/** Confere os arquivos uns com os outros. → { tipo: "migração" | "atualização", semExtracao, pontos: [{ entre, texto, acertar }], mapa }
 *  ou null no projeto que não é nem uma coisa nem outra. `mapa` é o de agora, calculado (na atualização de versão, o gravado). */
export function sincroniaDoProjeto({ projeto = ".", equipe = null, hoje = new Date().toISOString().slice(0, 10) } = {}) {
  const raiz = path.resolve(projeto), plan = equipeDoCli(raiz, { equipe })?.planejamento ?? planDe(raiz), ler = lerDe(raiz, plan), gravado = ler(MAPA), pontos = [];
  const diz = (entre, texto, acertar) => pontos.push({ entre, texto, acertar }), linhas = tabela(ler("backlog.md") ?? "", "id"), provas = lerProvas(raiz, plan), vivo = (id) => { const l = linhas.find((x) => mesmoId(x.id, id)); return l && !CANCELADO.test(l.status) ? l : null; };
  if (ler("cobertura.md") == null) {
    const doc = dosCenarios(ler);
    if (doc == null && ler("atualizacao.md") == null) return null;
    const cen = lerMapa(doc) ?? [], ids = new Set(cen.map((l) => l.id)), fora = new Set(), abre = leitorDeIds(ids, new Map(), fora);
    oCronograma(ler, linhas, hoje, diz);
    const soltos = cen.filter((l) => !/^não vai/.test(l.decisao) && !l.itens.some(vivo)).map((l) => l.id);
    if (soltos.length) diz(["mapa", "backlog"], `cenário sem item que o confira: ${poucos(soltos)}`, "diga em que fatia de conferência ele entra");
    provas.forEach((p) => abre(p.regras));
    if (fora.size) diz(["provas", "mapa"], `prova de cenário que o mapa não tem: ${poucos([...fora])}`, "peça ao agente para acertar o mapa ou a prova");
    semProva(conferenciaDe({ raiz, plan, backlog: linhas, hoje }), diz, "cenário");
    return { tipo: "atualização", semExtracao: false, pontos, mapa: null, plan, cobertura: null };
  }
  oCronograma(ler, linhas, hoje, diz);
  let m;
  try { m = mapaDoProjeto({ projeto: raiz, equipe, hoje }); } catch (e) {
    diz(["extração", "mapa"], `a extração não foi lida nesta máquina (${e.message.split("\n")[0]}): vale o mapa gravado`, "traga a pasta da extração para conferir o resto");
    semProva(conferenciaDe({ raiz, plan, backlog: linhas, hoje }), diz, "regra");
    return { tipo: "migração", semExtracao: true, pontos, mapa: null, plan, cobertura: null };
  }
  const c = m.cobertura, ext = m.extracao, p = c.partes, todas = new Set([...ext.regras, ...ext.descartadas, ...p.descobertas].map((r) => r.id));
  // 1. a extração e a foto dela
  let foto = null; try { foto = JSON.parse(ler(FOTO)); } catch { /* ainda sem a foto */ }
  if (!foto) diz(["extração", "foto"], "falta a foto da extração", "peça \"atualize a migração com a extração nova\"");
  else {
    const d = diferencaDe(foto, ext), n = [[d.novas, "nova", "novas"], [d.mudaram, "mudada", "mudadas"], [d.retiradas, "retirada", "retiradas"]].filter(([xs]) => xs.length).map(([xs, um, varios]) => `${regras(xs.length)} ${xs.length === 1 ? um : varios}`);
    if (d.respondidas.length) n.push(plural(d.respondidas.length, "pergunta respondida", "perguntas respondidas"));
    if (d.perguntas.length) n.push(plural(d.perguntas.length, "pergunta nova", "perguntas novas"));
    if (d.decisoes.length) n.push(plural(d.decisoes.length, "decisão mudada", "decisões mudadas"));
    if (n.length) diz(["extração", "foto"], `o Reversa mudou depois do plano: ${n.join(", ")}`, "peça \"atualize a migração com a extração nova\"");
  }
  // 2. cada regra num destino, e cada item da cobertura vivo no backlog
  if (c.faltam.length) diz(["cobertura", "backlog"], `${regras(c.faltam.length)} sem destino: ${compacta(c.faltam.map((r) => r.id))}`, "diga em que item cada uma entra, ou que não vai");
  if (c.lacunas.length) diz(["extração", "cobertura"], `${plural(c.lacunas.length, "lacuna da extração", "lacunas da extração")} sem pergunta com dono: ${compacta(c.lacunas.map((r) => r.id))}`, "diga quem responde cada uma");
  const mortos = itensDaCobertura(raiz, plan, ler("cobertura.md")).map((i) => i.item).filter((id) => id && !vivo(id));
  if (mortos.length) diz(["cobertura", "backlog"], `item cancelado ou fora do backlog ainda cobre regra: ${poucos(mortos)}`, "diga para que item as regras dele vão");
  if (c.desconhecidos.length) diz(["cobertura", "extração"], `a cobertura cita o que a extração não tem: ${compacta(c.desconhecidos)}`, "peça ao agente para acertar os ids");
  // 3. o molde e o confronto
  const moldeTxt = p.molde ? (() => { try { return lerTexto(path.resolve(raiz, p.molde)); } catch { return null; } })() : ler("molde-migracao.md"), grade = moldeTxt ? gradeDe(ext, lerMolde(moldeTxt)) : null;
  if (p.molde && !moldeTxt) diz(["molde", "cobertura"], `o molde citado na cobertura não existe: ${p.molde}`, "peça ao agente para refazer o molde");
  if (grade?.sem.length) diz(["molde", "extração"], `${regras(grade.sem.length)} sem grupo no molde: ${compacta(grade.sem.map((r) => r.id))}`, "diga em que grupo e etapa elas entram");
  const velhas = ext.regras.filter((r) => r.destino?.mudou).map((r) => r.id);
  if (velhas.length) diz(["confronto", "sistema novo"], `o sistema novo mudou depois do confronto, no lugar de ${regras(velhas.length)}: ${compacta(velhas)}`, "peça \"refaça o confronto\" dessas regras");
  if (c.semProva.length) diz(["cobertura", "confronto"], `"já existe" que o confronto não confirma: ${compacta(c.semProva)}`, "confira no código ou dê um item a elas");
  if (c.refaz.length) diz(["cobertura", "confronto"], `item que refaz o que já existe: ${poucos(c.refaz.map((x) => `${x.item} (${compacta(x.ids)})`), 3)}`, "confirme se o item ainda precisa delas");
  if (c.semConfronto.length) diz(["confronto", "extração"], `${regras(c.semConfronto.length)} ainda não ${c.semConfronto.length === 1 ? "comparada" : "comparadas"} com o sistema novo: ${compacta(c.semConfronto)}`, "peça \"refaça o confronto\" dessas regras");
  const soltas = p.existe.filter((x) => !x.por).map((x) => x.regras);
  if (soltas.length) diz(["cobertura", "confronto"], `"já existe" sem quem aprovou: ${poucos(soltas)}`, "diga quem aprovou e quando");
  // 4. as provas
  const fora = new Set(), abre = leitorDeIds(todas, ext.apelidos, fora), doItem = (id) => Object.entries(c.porItem).find(([k]) => mesmoId(k, id))?.[1] ?? null;
  const alheias = provas.flatMap((x) => { const ids = [...abre(x.regras)].filter((id) => todas.has(id)), dele = doItem(x.de); return dele && ids.some((id) => !dele.includes(id)) ? [x.de] : []; });
  if (fora.size) diz(["provas", "extração"], `prova de regra que a extração não tem: ${poucos([...fora])}`, "peça ao agente para acertar o id na prova");
  if (alheias.length) diz(["provas", "cobertura"], `prova de regra que não é do item: ${poucos([...new Set(alheias)])}`, "peça ao agente para levar a regra ao item certo na cobertura");
  semProva(conferenciaDe({ raiz, plan, backlog: linhas, hoje, mapa: m.linhas.map((l) => ({ ...l, casa: [l.grupo, l.categoria].filter(Boolean).join(" · ") })) }), diz, "regra");
  // 5. as respostas e as fichas
  const resp = respostasSemFicha(raiz, plan, p, linhas);
  if (resp.length) diz(["cobertura", "fichas"], `pergunta respondida que ainda está em aberto na ficha: ${poucos([...new Set(resp.map((x) => x.item))])}`, "peça ao agente para levar a resposta à ficha");
  const vencidas = p.perguntas.filter((x) => !x.resposta && /^\d{4}-\d{2}-\d{2}$/.test(x.ate ?? "") && x.ate < hoje);
  if (vencidas.length) diz(["cobertura", "fichas"], `${plural(vencidas.length, "pergunta passou", "perguntas passaram")} do prazo sem resposta: ${poucos([...new Set(vencidas.map((x) => x.dono || "sem dono"))])}`, "cobre a resposta ou mude o prazo");
  // 6. o que se calcula
  if (semDia(m.texto) !== semDia(gravado)) diz(["mapa", "todos"], "o mapa gravado ficou para trás", "ele se refaz sozinho na próxima gravação, ou com npx sabia reversa mapa --gravar");
  return { tipo: "migração", semExtracao: false, pontos, mapa: m, plan, cobertura: c, grade };
}

function oCronograma(ler, linhas, hoje, diz) {
  const c = lerCronograma(ler("cronograma.md")), xs = c && itensDaRede(linhas);
  if (c) for (const a of conferirCronograma(c, xs, redeDe(xs), hoje)) diz(["cronograma", "backlog"], a, "peça \"refaça o cronograma\"");
}

function semProva(conf, diz, um) {
  if (!conf) return;
  if (conf.semCenario.length) diz(["provas", "fichas"], `prova que não cita um cenário do item, e não conta: ${poucos(conf.semCenario)}`, "peça \"verifique\" com o id do item");
  const de = (q) => conf.faltam.filter((f) => f.porque === q), falhou = de("falhou"), sem = de("sem prova"), itens = (xs) => poucos([...new Set(xs.flatMap((x) => x.itens))]) || "já existe no sistema novo";
  if (falhou.length) diz(["provas", "backlog"], `${plural(falhou.length, `${um} conferida e reprovada`.replace(/cenário conferida e reprovada/, "cenário conferido e reprovado"), um === "regra" ? "regras conferidas e reprovadas" : "cenários conferidos e reprovados")}: ${itens(falhou)}`, "abra um bug para cada diferença, ou aceite-a com o motivo");
  const entregues = sem.filter((x) => x.itens.length);
  if (entregues.length) diz(["provas", "backlog"], `${plural(entregues.length, um, `${um}s`)} de item entregue sem prova: ${itens(entregues)}`, "peça \"verifique\" com o id do item");
}

/** O que a tela Migração (ou Atualização) do painel desenha. null no projeto que não é nem uma coisa nem outra. */
export function migracaoDoProjeto({ raiz, equipe = null, hoje, backlog = [], releaseDe = {} }) {
  let s; try { s = sincroniaDoProjeto({ projeto: raiz, equipe, hoje }); } catch { return null; }
  if (!s) return null;
  const { plan } = s, ler = lerDe(raiz, plan), existe = (f) => ler(f) != null, provas = lerProvas(raiz, plan), porId = new Map(backlog.map((l) => [l.id.toLowerCase(), l]));
  const cruas = (s.mapa ? s.mapa.linhas.map((l) => ({ ...l, casa: [l.grupo, l.categoria].filter(Boolean).join(" · ") })) : lerMapa(dosCenarios(ler) ?? ler(MAPA)) ?? []);
  const conf = conferenciaDe({ raiz, plan, backlog, hoje, releaseDe, mapa: cruas }), aberta = new Map((conf?.faltam ?? []).map((f) => [f.id, f.porque])), sem = new Set(conf?.semDestino ?? []);
  // o estado de agora, e não o do dia em que o mapa foi gravado
  const estado = (l) => (/^não vai/.test(l.decisao) && !l.itens.length ? "não vai" : sem.has(l.id) ? "sem destino" : aberta.get(l.id) === "falhou" ? "reprovada" : aberta.get(l.id) === "item aberto" ? "planejada" : aberta.get(l.id) === "sem prova" ? "sem prova" : l.estado === "a confirmar" ? "a confirmar" : /exceção/.test(l.estado) || l.excecao ? "exceção" : l.itens.length || /^já existe/.test(l.decisao) ? "provada" : "sem destino");
  const linhas = cruas.map((l) => ({ id: l.id, texto: l.texto, legado: l.legado, decisao: l.decisao, casa: l.casa ?? "", itens: l.itens, destino: l.destino, prova: l.prova, estado: estado(l) }));
  // na atualização de versão, o mapa não traz a prova: ela vem do arquivo do item
  if (s.tipo === "atualização") { const abre = leitorDeIds(new Set(linhas.map((l) => l.id))); for (const x of [...provas].sort((a, b) => a.em.localeCompare(b.em))) for (const id of abre(x.regras)) { const l = linhas.find((y) => y.id === id); if (l && x.prova) { l.destino = x.onde || l.destino; l.prova = `${x.prova}${x.resultado === "igual" ? "" : ` (${x.texto})`}`; } } }
  const contas = {}; for (const l of linhas) contas[l.estado] = (contas[l.estado] ?? 0) + 1;
  const casas = {}; for (const l of linhas) if (l.casa) { const x = casas[l.casa] ??= { total: 0, provadas: 0, fora: 0 }; if (l.estado === "não vai") x.fora++; else { x.total++; if (["provada", "exceção"].includes(l.estado)) x.provadas++; } }
  const molde = s.grade ? { modo: s.grade.modo, grupos: s.grade.linhas.map((l) => l.grupo), categorias: s.grade.categorias, vazias: s.grade.vazias } : null;
  const p = s.cobertura?.partes ?? null, ext = s.mapa?.extracao ?? null, situ = {}; if (ext?.destino) for (const r of ext.regras.filter((x) => !x.riscada)) { const k = r.destino ? SITUACOES[r.destino.situacao] : "sem confronto"; situ[k] = (situ[k] ?? 0) + 1; }
  let foto = null; try { foto = JSON.parse(ler(FOTO)); } catch { /* sem a foto */ }
  const virada = valorSemMarcas(/^\*\*Virada:\*\*[ \t]*(.*)$/m.exec(ler("cobertura.md") ?? dosCenarios(ler) ?? "")?.[1]) || null, tab = (t, col) => tabela(t ?? "", col).filter((l) => valorSemMarcas(l[col]));
  const atu = ler("atualizacao.md"), cob = ler("cobertura.md");
  return { tipo: s.tipo, plan, pontos: s.pontos, semExtracao: s.semExtracao, contas, linhas, casas, molde, virada: virada && { id: virada, titulo: porId.get(virada.toLowerCase())?.["título"] ?? null },
    arquivos: { cobertura: cob != null, molde: Boolean(molde) || existe("molde-migracao.md"), confronto: Boolean(p?.confronto) || existe("confronto.md"), foto: foto != null, mapa: s.tipo === "atualização" ? dosCenarios(ler) != null : existe(MAPA), provas: new Set(provas.map((x) => x.de)).size, atualizacao: atu != null },
    extracao: ext ? { pasta: p.extracao, em: ext.em ?? null, regras: ext.regras.filter((r) => !r.riscada).length } : cob != null ? { pasta: valorSemMarcas(/^\*\*Extração:\*\*\s*(.+?)(?:\s+·.*)?$/m.exec(cob)?.[1]), em: null, regras: linhas.length } : null, foto: foto?.em ?? null,
    confronto: ext?.destino ? { em: ext.destino.em, arquivo: ext.destino.arquivo ? path.basename(ext.destino.arquivo) : null, situacoes: situ } : null, politica: p?.politica ?? null,
    perguntas: tab(cob, "Pergunta").map((l) => ({ pergunta: valorSemMarcas(l.Pergunta), dono: valorSemMarcas(l.Dono), segura: valorSemMarcas(l.Segura).split(/,\s*/).filter(Boolean), ate: valorSemMarcas(l["Até"]) || null, resposta: valorSemMarcas(l.Resposta) || null })),
    fora: tab(cob, "Não vai").map((l) => ({ regras: valorSemMarcas(l["Não vai"]), motivo: valorSemMarcas(l.Motivo), por: valorSemMarcas(l["Aprovado por"]) })), excecoes: tab(cob ?? dosCenarios(ler), "Exceção").map((l) => ({ regras: valorSemMarcas(l["Exceção"]), motivo: valorSemMarcas(l.Motivo), por: valorSemMarcas(l["Aceita por"]) })), descobertas: lerPartes(cob ?? "").descobertas,
    atualizacao: atu == null ? null : { de: valorSemMarcas(/\*\*De:\*\*\s*(.+?)\s*(?:·\s*\*\*Para|$)/m.exec(atu)?.[1]), para: valorSemMarcas(/\*\*Para:\*\*\s*(.+)$/m.exec(atu)?.[1]), diagnostico: tab(atu, "Achado").map((l) => ({ achado: valorSemMarcas(l.Achado), onde: valorSemMarcas(l.Onde), situacao: valorSemMarcas(l["Situação"]) })), decisoes: tab(atu, "Pergunta").map((l) => ({ pergunta: valorSemMarcas(l.Pergunta), resposta: valorSemMarcas(l.Resposta) || null, dono: valorSemMarcas(l.Dono), ate: valorSemMarcas(l["Até"]) || null })), saltos: tab(atu, "Salto").map((l) => ({ salto: valorSemMarcas(l.Salto), termina: valorSemMarcas(l["Termina com"]), fatias: valorSemMarcas(l.Fatias) })) } };
}

export function textoDaSincronia(s) {
  if (!s) return "este projeto não é de migração nem de atualização de versão: não há o que conferir";
  if (!s.pontos.length) return `✓ os arquivos da ${s.tipo} estão em sincronia`;
  return [`${plural(s.pontos.length, "ponto fora de sincronia", "pontos fora de sincronia")} na ${s.tipo}`, ...s.pontos.flatMap((p) => ["", `! ${p.entre.join(" × ")}: ${p.texto}`, `  ${p.acertar}`])].join("\n");
}
