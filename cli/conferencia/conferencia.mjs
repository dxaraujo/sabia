// A conferência do planejamento da equipe: as regras do backlog.md (skills/sa-triar/references/backlog.md) num lugar só,
// as mesmas que o aplicativo Sabiá usa na carga inicial. `sabia planejamento conferir` mostra tudo; o `sabia gravar commit`
// recusa o que o commit traria de novo. No item encerrado, o campo que falta é aviso: não se inventa dado de trabalho antigo.
import fs from "node:fs";
import path from "node:path";
import { errosDe, fichaDaPasta } from "../projeto/ficha.mjs";
import { pastasDaSpec } from "../projeto/spec.mjs";
import { doTextoParaFicha } from "../projeto/epico.mjs";
import { idDoNome, mesmoId, partesDoId } from "../projeto/equipes.mjs";
import { porDe } from "../projeto/impedimentos.mjs";
import { epicoNumerado, tituloDePrefixo } from "../migracao/fatias.mjs";
import { FOTO } from "../migracao/mapa.mjs";
import { escopoGravado, modoGravado } from "../projeto/modo.mjs";
import { comIdNasCasas, casasDoMolde } from "../migracao/molde.mjs";
import { compacta, descobertasDe, idsDasPerguntas, itensDaCobertura, leitorDeIds, lerPartes } from "../migracao/reversa.mjs";
import { MAX_TAGS, normalizarTags } from "../projeto/tags.mjs";
import { celulas, editarTabela, semValor, tabela } from "../projeto/tabela.mjs";
import { lerSprint } from "../projeto/ciclo.mjs";
import { lerDepende, lerMotivo, statusColuna } from "../projeto/backlog.mjs";
import { lerCsv, lerTexto, minusculas } from "../projeto/texto.mjs";
import { lerFeature, nomeCt } from "../projeto/cenarios.mjs";
import { itensDaRede, redeDe } from "../calculo/rede.mjs";
import { lerRoadmap } from "../projeto/releases.mjs";
import { ehObjeto } from "../projeto/json.mjs";
import { dataReal } from "../projeto/datas.mjs";

/** As colunas do backlog.md, na ordem (skills/sa-triar/references/backlog.md). */
export const COLUNAS_DO_BACKLOG = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"];
const TERMINAIS = ["concluida", "cancelada"];
const FATIA = ["nova", "aceita", "elegivel", "em-andamento", "impedida", ...TERMINAIS];
const STATUS = { "épico": ["a-moldar", "em-especificacao", "fatiado", "impedida", ...TERMINAIS], fatia: FATIA, bug: FATIA,
  "sustentação": ["nova", "em-andamento", "impedida", ...TERMINAIS] };
const SERIES = { "épico": ["ep"], fatia: ["ft"], bug: ["ft"], "sustentação": ["at", "im", "bd", "in", "op", "ex"] };
const COM_TAMANHO = ["aceita", "elegivel", "em-andamento", "concluida"];
const TRABALHOS = ["especificação", "prototipação", "desenvolvimento", "atendimento"];
const TITULO = 120, MOTIVO = 300, EXTERNO = 200;
const inteiro = (v, de = 1) => Number.isInteger(v) && v >= de;

/** Os tamanhos são números (P em horas, M e G em dias), e cada um vale mais que o anterior. */
export const tamanhosValidos = (t) => ehObjeto(t) && ["P", "M", "G"].every((k) => inteiro(t[k])) && t.P < t.M * 8 && t.M < t.G;
/** Os limites dos acordos; a chave que falta fica com o padrão. A sprint e a reserva só valem no scrum. */
function conferirAcordos(texto) {
  const diz = (campo, motivo) => ({ arquivo: "acordos.json", item: null, campo, motivo, trava: true });
  let a; try { a = JSON.parse(texto); } catch { a = null; }
  if (!a || typeof a !== "object") return [diz(null, "o arquivo não existe ou não pode ser lido")];
  const modo = modoGravado(a), fora = (v, de, ate, passo = 1) => v !== undefined && !(Number.isInteger(v) && v >= de && v <= ate && v % passo === 0);
  return [!modo && diz("modo", "o modo é kanban ou scrum"),
    modo === "scrum" && fora(a.timebox_semanas, 1, 5) && diz("timebox_semanas", "a sprint dura de 1 a 5 semanas"),
    modo === "scrum" && fora(a.reserva_capacidade_pct, 5, 30, 5) && diz("reserva_capacidade_pct", "a reserva de capacidade vai de 5% a 30%, de 5 em 5"),
    fora(a.alertas?.mr_parado_dias, 1, 5) && diz("alertas.mr_parado_dias", "o alerta de MR parado vai de 1 a 5 dias"),
    a.alertas?.impedimento_dias !== undefined && !inteiro(a.alertas.impedimento_dias) && diz("alertas.impedimento_dias", "o alerta de impedimento é de 1 dia ou mais"),
    a.alertas?.publicacao_pendente_dias !== undefined && !inteiro(a.alertas.publicacao_pendente_dias, 0) && diz("alertas.publicacao_pendente_dias", "o alerta de publicação pendente é um número de dias"),
    a.tamanhos !== undefined && !tamanhosValidos(a.tamanhos) && diz("tamanhos", "os tamanhos são números, P em horas, M e G em dias, cada um maior que o anterior: {\"P\": 4, \"M\": 1, \"G\": 3}"),
    a.dod !== undefined && !(Array.isArray(a.dod) && a.dod.length && a.dod.every((x) => typeof x === "string" && x.trim())) && diz("dod", "a DoD tem ao menos um item, e nenhum vazio"),
    a.sle !== undefined && !(inteiro(a.sle?.percentual) && a.sle.percentual <= 100 && inteiro(a.sle?.dias)) && diz("sle", "o SLE pede o percentual (1 a 100) e os dias (1 ou mais)"),
    ...Object.entries(ehObjeto(a.wip) ? a.wip : {}).map(([k, v]) => !inteiro(v) && diz(`wip.${k}`, `o limite de WIP de ${k} é 1 ou mais; sem limite, tire a chave`)),
    ...Object.entries(ehObjeto(a.disjuntor) ? a.disjuntor : {}).map(([k, v]) => ["tentativas", "horas", "reprovacoes", "paralelo"].includes(k) && !inteiro(v) && diz(`disjuntor.${k}`, `${k} do disjuntor é um número inteiro, de 1 em diante`)),
    a.previsao?.a_partir_de !== undefined && !(dataReal(a.previsao.a_partir_de) || (modo === "scrum" && /^\d{4}\/Sprint \d+$/.test(a.previsao.a_partir_de))) && diz("previsao.a_partir_de", modo === "scrum" ? "a previsão parte de uma sprint (AAAA/Sprint nn) ou de uma data (AAAA-MM-DD)" : "a previsão parte de uma data (AAAA-MM-DD)")].filter(Boolean);
}

/** A equipe: quem é cada um, sem repetir, as horas inteiras e as ausências com começo e fim. */
function conferirEquipe(membros) {
  const out = [], vistos = new Set();
  for (const m of membros) {
    const diz = (campo, motivo) => out.push({ arquivo: "equipe.json", item: m?.usuario || m?.nome || null, campo, motivo, trava: true });
    if (!/^[a-z0-9_.-]+$/.test(minusculas(m?.usuario))) { diz("usuario", "falta o usuario, com letras, números, ponto, hífen ou sublinhado"); continue; }
    if (vistos.has(minusculas(m.usuario))) diz("usuario", "o usuario está repetido");
    vistos.add(minusculas(m.usuario));
    if (!String(m.nome ?? "").trim()) diz("nome", "falta o nome");
    if (m.horas_semana != null && !inteiro(m.horas_semana, 0)) diz("horas_semana", "as horas por semana são um número inteiro");
    for (const a of Array.isArray(m.ausencias) ? m.ausencias : []) {
      if (!dataReal(a?.inicio) || !dataReal(a?.fim)) diz("ausencias", "a ausência pede o início e o fim, em AAAA-MM-DD");
      else if (a.fim < a.inicio) diz("ausencias", `a ausência termina (${a.fim}) antes de começar (${a.inicio})`);
    }
  }
  return out;
}

/** O roadmap: os nomes, as datas e as ligações entre as releases. No escopo fechado, as datas não se escrevem. */
function conferirRoadmap(texto, fechado) {
  const out = [], diz = (item, campo, motivo) => out.push({ arquivo: "roadmap.md", item, campo, motivo, trava: true });
  const rs = texto.split(/^## /m).slice(1).map((s) => {
    const [nome, ...ls] = s.split("\n"), v = {};
    for (const l of ls) { if (l.trim().startsWith("|")) { const [c, x] = celulas(l); v[minusculas(c)] = semValor(x) ? null : x; } }
    return { nome: nome.trim(), mae: v["dentro de"] ?? null, depende: lerDepende(v["depende de"]), inicio: v["início"] ?? null, fim: v.fim ?? null, concluida: v["concluída em"] ?? null };
  }), de = new Map();
  for (const r of rs) { if (de.has(minusculas(r.nome))) diz(r.nome, "release", "a release está repetida"); else de.set(minusculas(r.nome), r); }
  for (const r of rs) {
    const ruins = [["Início", r.inicio], ["Fim", r.fim], ["Concluída em", r.concluida]].filter(([c, x]) => x && !dataReal(x) && !(fechado && c !== "Concluída em"));
    for (const [c] of ruins) diz(r.nome, c, `o ${c} não é AAAA-MM-DD`);
    const mae = r.mae && de.get(minusculas(r.mae));
    if (r.mae && !mae) diz(r.nome, "Dentro de", `a release ${r.mae} não existe`);
    else if (mae === r) diz(r.nome, "Dentro de", "a release não fica dentro dela mesma");
    else if (mae?.mae) diz(r.nome, "Dentro de", `a ${mae.nome} já é uma sub-release (um nível só)`);
    for (const d of r.depende) { if (!de.has(minusculas(d))) diz(r.nome, "Depende de", `a release ${d} não existe`); else if (de.get(minusculas(d)) === r) diz(r.nome, "Depende de", "a release não depende dela mesma"); }
    if (fechado || ruins.length) continue;
    if (r.fim && !r.inicio) diz(r.nome, "Início", "a release com Fim pede o Início");
    else if (r.fim && r.fim < r.inicio) diz(r.nome, "Fim", `o Fim (${r.fim}) vem antes do Início (${r.inicio})`);
    else if (r.concluida && !r.fim) diz(r.nome, "Fim", "a release concluída pede o Início e o Fim");
    else if (mae && mae !== r && dataReal(mae.inicio) && dataReal(mae.fim) && ((r.inicio && r.inicio < mae.inicio) || (r.fim && r.fim > mae.fim))) diz(r.nome, "Dentro de", `as datas saem do período da ${mae.nome} (${mae.inicio} a ${mae.fim})`);
  }
  // o ciclo do Depende de, dito uma vez
  const cor = new Map(), pilha = [], visita = (r) => {
    cor.set(r, 1); pilha.push(r);
    for (const x of r.depende.map((d) => de.get(minusculas(d))).filter((x) => x && x !== r)) {
      if (cor.get(x) === 1) diz(x.nome, "Depende de", `ciclo: ${[...pilha.slice(pilha.indexOf(x)), x].map((y) => y.nome).join(" espera ")}`);
      else if (!cor.has(x)) visita(x);
    }
    pilha.pop(); cor.set(r, 2);
  };
  for (const r of rs) if (!cor.has(r)) visita(r);
  return out;
}

/** As linhas de uma sprint ou do kanban.md. Na sprint que já passou, o item e a pessoa que faltam são aviso. */
function conferirTarefas(arquivo, tarefas, { linhas, membro, aberta }) {
  const out = [], abertas = new Set();
  for (const l of tarefas) {
    const diz = (campo, motivo, trava = true) => out.push({ arquivo, item: l.Item || null, campo, motivo, trava });
    if (!linhas.some((x) => mesmoId(x.id, l.Item))) diz("Item", "o item não está no backlog.md", aberta);
    if (!TRABALHOS.includes(l.Trabalho)) diz("Trabalho", `o trabalho "${l.Trabalho ?? ""}" não existe`);
    if (!semValor(l["Responsável"]) && !membro(l["Responsável"])) diz("Responsável", `o responsável (${l["Responsável"]}) não está no equipe.json`, aberta);
    for (const c of ["iniciada_em", "concluida_em"]) if (!semValor(l[c]) && !dataReal(l[c])) diz(c, `${c} não é AAAA-MM-DD`);
    if (!semValor(l.concluida_em)) continue;
    const k = `${minusculas(l.Item)}|${l.Trabalho}`;
    if (abertas.has(k)) diz("Trabalho", `a tarefa de ${l.Trabalho} está aberta em duas linhas`);
    abertas.add(k);
  }
  return out;
}
function conferirSprints(sprints, ctx) {
  const lidas = sprints.map((s) => ({ ...s, lida: lerSprint(s.texto, s.arquivo, "") })), ordem = (c) => { const [a, n] = c.split("/Sprint "); return a * 1000 + Number(n); };
  const ultima = Math.max(0, ...lidas.map((s) => (s.lida ? ordem(s.lida.chave) : 0))), vistas = new Set();
  return lidas.flatMap(({ arquivo, lida: s }) => {
    const diz = (campo, motivo) => ({ arquivo, item: null, campo, motivo, trava: true });
    if (!s || !dataReal(s.inicio) || !dataReal(s.fim)) return [diz(null, "falta o cabeçalho: # AAAA/Sprint nn · AAAA-MM-DD → AAAA-MM-DD")];
    const k = ordem(s.chave), repetida = vistas.has(k); vistas.add(k);
    return [repetida && diz(null, `a ${s.chave} está em dois arquivos`), s.fim < s.inicio && diz(null, `a sprint termina (${s.fim}) antes de começar (${s.inicio})`), ...conferirTarefas(arquivo, s.itens, { ...ctx, aberta: k === ultima })].filter(Boolean);
  });
}

const LISTA_DE_ERROS = 4;
const semPedido = (oQueFazer) => `o épico não tem o pedido: é de antes de a ficha nascer no cadastro. Se souber qual foi, ${oQueFazer}`;
/** As fichas, o registro e o status de um item: o schema e o que eles dizem de outro arquivo. No encerrado, só avisa. */
function conferirDocumento({ tipo, arquivo, texto, solta, irmao }, { linhas, membro, migracao, espera }) {
  const doTexto = tipo === "pitch" || tipo === "prd", item = idDoNome(tipo === "status" || doTexto ? `${arquivo.split("/").at(-2).replace(/^\d{4}-\d{2}-\d{2}-/, "")}-` : arquivo.split("/").at(-1)), linha = linhas.find((l) => mesmoId(l.id, item));
  if (!linha) return [];
  const diz = (campo, motivo, trava = true) => ({ arquivo, item: linha.id, campo, motivo, trava: trava && !TERMINAIS.includes(statusColuna(linha.status)) });
  if (doTexto) { const sobra = doTextoParaFicha(texto); return sobra.length ? [diz("secoes", `${sobra.join(", ")}: isso fica na ficha do épico, e aqui não é lido`, false)] : []; }
  if (texto === null) return [diz(null, `falta a ficha ${tipo === "epico" ? "do épico" : "na pasta da fatia"}. Rode npx sabia atualizar`)];
  if (solta && arquivo.endsWith(".json")) return [diz(null, "a ficha fica na pasta da fatia, e não solta em fatias/. Rode npx sabia atualizar")];
  if (arquivo.endsWith(".md")) return [diz(null, `não é lido: ${{ ficha: "a ficha", status: "o status", registro: "o registro" }[tipo]} é JSON. Rode npx sabia atualizar`, tipo !== "status")];
  let d; try { d = JSON.parse(texto); } catch { return [diz(null, "não é um JSON válido")]; }
  const erros = errosDe(tipo, d), out = erros.slice(0, LISTA_DE_ERROS).map((e) => diz(e.split(":")[0], e));
  if (erros.length > LISTA_DE_ERROS) out.push(diz("schema", `e mais ${erros.length - LISTA_DE_ERROS} campos fora do schema`));
  if (out.length) return out;
  if (!mesmoId(d.id, linha.id)) out.push(diz("id", `o id é ${d.id}, e o do nome do arquivo, ${linha.id}`));
  if (d.titulo !== linha["título"]) out.push(diz("titulo", "o título não é o do backlog", false));
  if (tipo === "ficha" && d.tipo !== linha.tipo) out.push(diz("tipo", `o tipo é ${d.tipo}, e o do backlog, ${linha.tipo}`));
  if (tipo === "ficha" && !mesmoId(d.pai ?? "", semValor(linha.pai) ? "" : linha.pai)) out.push(diz("pai", "o épico não é o do backlog", false));
  if (tipo === "registro" && (d.responsavel ?? "") !== (semValor(linha["responsável"]) ? "" : linha["responsável"])) out.push(diz("responsavel", "o responsável não é o do backlog", false));
  if (tipo === "epico" && !d.pedido && !TERMINAIS.includes(statusColuna(linha.status))) out.push(diz("pedido", semPedido("escreva-o na ficha"), false));
  for (const [campo, quem] of [["aprovado_por", d.aprovado_por], ["investimento", d.investimento?.por], ["prd", d.prd?.aprovado_por], ...(d.comentarios ?? []).map((c) => ["comentarios", c.autor])]) if (quem && !membro(quem)) out.push(diz(campo, `${quem} não está no equipe.json`));
  if (tipo === "ficha" && typeof d.cenarios === "string") conferirCenarios(d.cenarios, d.id, irmao, diz, out);
  if (tipo === "ficha" && migracao?.decidida && ["implementação", "paridade"].includes(d.tipo_fatia) && !TERMINAIS.includes(statusColuna(linha.status))) { const nome = typeof d.cenarios === "string" ? d.cenarios : null;
    for (const id of regrasSemCenario(d, nome && (irmao?.(nome) ?? null), { espera: espera?.(linha) })) out.push(diz("regras", `${id} está na fatia e nenhum cenário do ${nome ?? ".feature da fatia"} a cita (@${id})`, false)); }
  for (const [campo, xs] of [["regras", d.regras], ["decisoes", d.decisoes], ["mudancas", d.mudancas?.map((x) => ({ numero: x.versao }))]]) { const ns = (xs ?? []).map((x) => x.numero), dup = ns.find((n, k) => ns.indexOf(n) !== k); if (dup) out.push(diz(campo, `${campo}: o número ${dup} se repete`)); }
  return out;
}

/** Na migração, os ids das regras da ficha (o que vem depois do `§` da fonte) que nenhum cenário do `.feature` cita pela tag `@<id>`.
 *  Nada na fatia que ainda espera a de especificação do épico (`espera`). → [id] */
function regrasSemCenario(d, feature, { espera = false } = {}) {
  if (espera) return [];
  const tags = new Set((feature == null ? [] : lerFeature(feature).cenarios.flatMap((c) => c.tags)).map(minusculas));
  return [...new Set((d.regras ?? []).map((r) => /§\s*(\S+)/.exec(r.fonte ?? "")?.[1]).filter(Boolean))].filter((id) => !tags.has(minusculas(`@${id}`)));
}

/** O `.feature` que a ficha cita, e o `CT.csv` da pasta contra ele: o arquivo que falta, o cenário sem `@CT-nnn` e o CT do CSV sem cenário.
 *  Também: a tag do CT fora do formato, o cenário com duas, o CT repetido e, só como aviso, a Funcionalidade sem a tag do item. */
function conferirCenarios(nome, id, irmao, diz, out) {
  const texto = irmao?.(nome) ?? null;
  if (texto === null) { out.push(diz("cenarios", `falta o ${nome} na pasta da fatia`)); return; }
  const { tags, cenarios } = lerFeature(texto);
  if (id && !tags.some((t) => mesmoId(t.slice(1), id))) out.push(diz("cenarios", `${nome}: a Funcionalidade está sem a tag @${minusculas(id)}`, false));
  for (const c of cenarios) {
    const fora = c.cts.filter((t) => !/^@CT-\d{3}$/.test(t));
    if (!c.cts.length) out.push(diz("cenarios", `${nome}: o cenário "${c.titulo}" está sem a tag @CT-nnn`));
    else if (fora.length) out.push(diz("cenarios", `${nome}: o cenário "${c.titulo}" tem ${fora.join(", ")}; o caso de teste tem três dígitos (@CT-001)`));
    if (c.cts.length > 1) out.push(diz("cenarios", `${nome}: o cenário "${c.titulo}" tem mais de uma tag de CT (${c.cts.join(" ")})`));
  }
  const ns = cenarios.map((c) => c.numero).filter((n) => n != null);
  for (const n of new Set(ns.filter((x, k) => ns.indexOf(x) !== k))) out.push(diz("cenarios", `${nome}: o ${nomeCt(n)} se repete`));
  const ct = irmao("CT.csv");
  if (ct !== null) { const { cab, linhas } = lerCsv(ct), k = cab.indexOf("ct"), tem = new Set(cenarios.map((c) => c.numero));
    for (const l of k < 0 ? [] : linhas) { const n = /^CT-(\d+)$/.exec(l[k] ?? ""); if (!n || !tem.has(Number(n[1]))) out.push(diz("cenarios", `CT.csv: ${l[k] || "uma linha"} não tem cenário no ${nome}`, false)); } }
}

/** A ficha do item migrado contra a cobertura: a regra que uma diz e a outra não, e o id que não existe. Nada disso trava. */
function conferirReferencias({ arquivo, texto }, { linhas, migracao: m }) {
  const linha = linhas.find((l) => mesmoId(l.id, idDoNome(arquivo.split("/").at(-1))));
  let d; try { d = JSON.parse(texto); } catch { return []; }
  if (!linha || TERMINAIS.includes(statusColuna(linha.status))) return [];
  const diz = (campo, motivo) => ({ arquivo, item: linha.id, campo, motivo, trava: false }), sabe = leitorDeIds(m.regras), pedido = String(d.pedido ?? d.atual ?? "");
  const fonte = /^Fonte: (.*)$/m.exec(pedido)?.[1] ?? "", dele = sabe([fonte, ...(d.regras ?? []).map((r) => r.fonte)].join(" · ")), cob = m.itens.find((i) => mesmoId(i.item, linha.id)), dela = sabe(cob?.fonte ?? "");
  const aMais = [...dele].filter((x) => !dela.has(x)), aMenos = fonte ? [...dela].filter((x) => !dele.has(x)) : [];
  const soltos = [...new Set([fonte, ...(d.regras ?? []).map((r) => r.fonte), ...(d.em_aberto ?? []).map((x) => x.pergunta)].join(" ").match(/\b(?:PER|CASA|DES)-\d+\b/g) ?? [])].filter((x) => !m.ids.has(x));
  return [aMais.length && diz("regras", `cita ${compacta(aMais)}, que a cobertura não dá a este item`), aMenos.length && diz("regras", `a cobertura dá ${compacta(aMenos)} a este item, e a ficha não cita`), soltos.length && diz("regras", `cita o que não existe: ${soltos.join(", ")}`)].filter(Boolean);
}
/** O que a ficha pode citar, pelos arquivos da migração. null fora dela. `decidida`: a foto tem a decisão da `migration/`. */
function migracaoDaPasta(raiz, plan) {
  const cob = ler(path.join(raiz, plan, "cobertura.md")); if (!cob) return null;
  let foto = {}; try { foto = JSON.parse(ler(path.join(raiz, plan, FOTO))); } catch { /* sem a foto, só os ids do Sabiá */ }
  const p = lerPartes(cob), des = p.descobertas.map((x) => x.id), itens = itensDaCobertura(raiz, plan, cob).map((i) => ({ item: i.item, fonte: String(i.texto ?? "") }));
  for (const d of p.descobertas) for (const x of d.item.split(/,\s*/).filter(Boolean)) { const i = itens.find((y) => mesmoId(y.item, x)); if (i) i.fonte += `, ${d.id}`; else itens.push({ item: x, fonte: d.id }); }
  return { itens, decidida: Object.values(foto.regras ?? {}).some((r) => r.d), regras: new Set([...Object.keys(foto.regras ?? {}), ...des]), ids: new Set([...des, ...p.perguntas.map((x) => x.id), ...casasDoMolde(ler(path.resolve(raiz, p.molde ?? `${plan}/molde-migracao.md`))).map((c) => c.id)]) };
}

/** Confere os textos do planejamento. `fontes`: { backlog, equipe, acordos, roadmap, kanban, fichas, registros, sprints, documentos }
 *  (os textos, os nomes dos arquivos das duas pastas, as sprints, [{ arquivo, texto }], e as fichas, os registros e os status, [{ tipo, arquivo, texto }]). → [{ arquivo, item, campo, motivo, trava }]. */
export function conferirFontes({ backlog, equipe, acordos, roadmap = "", kanban = "", fichas = [], registros = [], sprints = [], documentos = [], migracao = null }) {
  const out = conferirAcordos(acordos), linhas = tabela(backlog ?? "", "id");
  let membros = [], ac = null;
  try { ac = JSON.parse(acordos); } catch { /* o conferirAcordos já disse */ }
  try { const ms = JSON.parse(equipe).membros; membros = ms.map((m) => minusculas(m.usuario)); out.push(...conferirEquipe(ms)); }
  catch { out.push({ arquivo: "equipe.json", item: null, campo: null, motivo: "o arquivo não existe ou não pode ser lido", trava: true }); }
  const membro = (x) => membros.includes(minusculas(x)), lidas = lerRoadmap(roadmap).releases, releases = lidas.map((r) => r.release), rede = redeDe(itensDaRede(linhas));
  out.push(...conferirRoadmap(roadmap, escopoGravado(ac) === "fechado"));
  const comFicha = new Set(fichas.map(idDoNome)), comRegistro = new Set(registros.map(idDoNome)), comFichaDeEpico = new Set(documentos.filter((d) => d.tipo === "epico").map((d) => idDoNome(d.arquivo.split("/").at(-1)))), vistos = new Set();
  // a tabela vazia não diz as colunas pelas linhas: o cabeçalho é que conta
  const cab = (backlog ?? "").split("\n").filter((l) => l.trim().startsWith("|")).map(celulas).find((c) => c[0] === "id"), semColuna = cab ? COLUNAS_DO_BACKLOG.filter((c) => !cab.includes(c)) : [];
  if (semColuna.length) out.push({ arquivo: "backlog.md", item: null, campo: "colunas", motivo: `falta a coluna ${semColuna.join(", ")}: rode npx sabia atualizar`, trava: true });
  for (const l of linhas) {
    const id = l.id, status = statusColuna(l.status), encerrado = TERMINAIS.includes(status);
    const diz = (campo, motivo, trava = true) => out.push({ arquivo: "backlog.md", item: id, campo, motivo, trava });
    // o que falta no encerrado é aviso; o valor que não existe na regra trava em qualquer item
    const falta = (campo, motivo) => diz(campo, motivo, !encerrado);
    const partes = partesDoId(id);
    if (!partes) diz("id", "o id está fora do formato");
    if (vistos.has(minusculas(id))) diz("id", "o id está repetido");
    vistos.add(minusculas(id));
    if (semValor(l["título"])) diz("título", "falta o título");
    else if (l["título"].length > TITULO) diz("título", `o título passa de ${TITULO} caracteres`);
    // na migração com a migration/, o título que a montagem recusaria só avisa: o projeto já foi gravado
    else if (migracao?.decidida && !encerrado && l.tipo === "épico" && epicoNumerado(l["título"])) diz("título", "o título do épico tem número de sequência; diga só o contexto", false);
    else if (migracao?.decidida && !encerrado && l.tipo !== "épico" && tituloDePrefixo(l["título"], migracao.regras)) diz("título", "o título é o prefixo das regras; diga o comportamento", false);
    if (!STATUS[l.tipo]) { diz("tipo", `o tipo "${l.tipo ?? ""}" não existe`); continue; }
    if (partes && !SERIES[l.tipo].includes(partes.serie)) diz("tipo", `o tipo "${l.tipo}" não é da série ${partes.serie}`);
    if (!STATUS[l.tipo].includes(status)) diz("status", `o status "${l.status ?? ""}" não existe para ${l.tipo}`);
    if (!semValor(l.prioridade) && l.prioridade !== "crítica") diz("prioridade", "a prioridade é crítica ou vazia");
    if (["fatia", "bug"].includes(l.tipo)) {
      if (!semValor(l.tamanho) && !["P", "M", "G"].includes(l.tamanho)) diz("tamanho", "o tamanho é P, M ou G");
      else if (semValor(l.tamanho) && COM_TAMANHO.includes(status)) falta("tamanho", "falta o tamanho");
    } else if (!semValor(l.tamanho)) falta("tamanho", `${l.tipo} não tem tamanho`);
    if (semValor(l.relator)) falta("relator", "falta quem pediu");
    else if (/^externo:/.test(l.relator)) { if (!l.relator.slice(8).trim()) falta("relator", "diga a área ou o nome depois de externo:"); }
    else if (!membro(l.relator)) falta("relator", `quem pediu (${l.relator}) não está no equipe.json: use um usuario dele ou "externo: <área ou nome>"`);
    if (semValor(l["responsável"])) { if (["em-andamento", "concluida"].includes(status) && l.tipo !== "épico") falta("responsável", "falta o responsável"); }
    else if (!membro(l["responsável"])) falta("responsável", `o responsável (${l["responsável"]}) não está no equipe.json`);
    if (!semValor(l.pai) && !linhas.some((x) => mesmoId(x.id, l.pai) && x.tipo === "épico")) falta("pai", `o pai ${l.pai} não é um épico do backlog`);
    if (!semValor(l.release) && !releases.includes(l.release)) falta("release", `a release ${l.release} não está no roadmap.md`);
    else if (!semValor(l.release) && lidas.some((r) => r.dentro_de === l.release)) falta("release", `a ${l.release} tem sub-releases: o item vai numa delas`);
    if (!semValor(l.tags) && normalizarTags(l.tags).length > MAX_TAGS) diz("tags", `o item tem até ${MAX_TAGS} tags`);
    for (const e of rede.erros.filter((x) => mesmoId(x.id, id))) diz("depende de", e.texto, e.ciclo ? e.ciclo.some((c) => !TERMINAIS.includes(statusColuna(linhas.find((x) => mesmoId(x.id, c))?.status))) : !encerrado);
    if (!semValor(l.ib) && !/^\d{1,12}$/.test(l.ib)) diz("ib", "o ib é só o número");
    if (semValor(l.entrou_em)) falta("entrou_em", "falta o dia em que entrou no backlog");
    else if (!dataReal(l.entrou_em)) diz("entrou_em", "a data de entrada não é AAAA-MM-DD");
    if (!semValor(l.concluida_em) && !dataReal(l.concluida_em)) diz("concluida_em", "a data de conclusão não é AAAA-MM-DD");
    else if (status === "concluida" && semValor(l.concluida_em)) falta("concluida_em", "falta o dia da conclusão");
    const m = lerMotivo(l.motivo);
    if ((m?.texto?.length ?? 0) > MOTIVO) diz("motivo", `o motivo passa de ${MOTIVO} caracteres`);
    if (status === "cancelada" && !m?.texto) falta("motivo", "falta o motivo do cancelamento");
    if (status === "impedida") {
      if (!m?.texto) falta("motivo", "falta o motivo do impedimento");
      if (!dataReal(m?.desde)) falta("motivo", 'falta o "desde AAAA-MM-DD" do impedimento');
      if (!STATUS[l.tipo].includes(m?.de) || ["impedida", ...TERMINAIS].includes(m?.de)) falta("motivo", 'falta o "de <status anterior>" do impedimento');
      // o item de outra equipe se confere no backlog dela
      for (const p of porDe(m?.por)) {
        const s = p.id && partesDoId(p.id).sigla;
        if (p.id && mesmoId(p.id, id)) diz("motivo", "o item não impede a si mesmo");
        else if (p.id && (!s || s === partes?.sigla) && !linhas.some((x) => mesmoId(x.id, p.id))) diz("motivo", `quem impede (${p.id}) não está no backlog`);
        else if (p.texto.replace(/^externo:\s*/, "").length > EXTERNO) diz("motivo", `quem impede passa de ${EXTERNO} caracteres`);
      }
    }
    // a ficha sem o slug no nome (fatias/<id>.json) é do lugar de antes, e o atualizar a leva
    if (["fatia", "bug"].includes(l.tipo) && !comFicha.has(minusculas(id))) falta("ficha", `falta a ficha em fatias/<id>-<slug>/${fichas.some((n) => minusculas(n) === `${minusculas(id)}.json`) ? `: a fatias/${minusculas(id)}.json é do lugar de antes. Rode npx sabia atualizar` : ""}`);
    if (l.tipo === "sustentação" && !comRegistro.has(minusculas(id))) falta("registro", "falta o registro em sustentacao/");
    if (l.tipo === "épico" && !encerrado && !comFichaDeEpico.has(minusculas(id))) diz("pedido", semPedido("conte-o ao moldar"), false);
  }
  // a fatia que depende de uma de especificação ainda aberta espera os cenários dela
  const especificacao = new Set(migracao?.decidida ? documentos.filter((d) => d.tipo === "ficha").map((d) => { try { return JSON.parse(d.texto); } catch { return null; } }).filter((d) => d?.tipo_fatia === "especificação").map((d) => minusculas(d.id)) : []);
  const espera = (l) => lerDepende(l["depende de"]).some((x) => especificacao.has(minusculas(x)) && !TERMINAIS.includes(statusColuna(linhas.find((y) => mesmoId(y.id, x))?.status)));
  const ctx = { linhas, membro, migracao, espera };
  for (const d of documentos) out.push(...conferirDocumento(d, ctx), ...(migracao && d.tipo === "ficha" ? conferirReferencias(d, { linhas, migracao }) : []));
  out.push(...(modoGravado(ac) === "kanban" ? conferirTarefas("kanban.md", tabela(kanban, "Item"), { ...ctx, aberta: true }) : conferirSprints(sprints, ctx)));
  return out;
}

const ler = (f) => { try { return lerTexto(f); } catch { return ""; } };
const nomes = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const EH_SPRINT = /(^|\/)sprint-\d+\.md$/;
const sprintsDaPasta = (dir) => { try { return fs.readdirSync(dir, { recursive: true }).map((f) => String(f).split(path.sep).join("/")).filter((f) => EH_SPRINT.test(f)).sort().map((f) => ({ arquivo: `sprints/${f}`, texto: ler(path.join(dir, f)) })); } catch { return []; } };
const ehDoc = (f) => /\.(json|md)$/.test(f) && idDoNome(f);
/** Os documentos das fatias e da sustentação, pelos nomes da pasta: a ficha dentro da pasta da fatia, ou solta em fatias/, que é o lugar de antes.
 *  Outro arquivo solto (`<id>-notas.txt`) não é pasta de fatia. */
const fichasEm = (nomesDe) => nomesDe.filter((n) => idDoNome(n) && (ehDoc(n) || !/\.\w+$/.test(n))).map((n) => ({ tipo: "ficha", arquivo: ehDoc(n) ? `fatias/${n}` : fichaDaPasta(`fatias/${n}`), solta: Boolean(ehDoc(n)) }));
const registrosEm = (nomesDe) => nomesDe.filter(ehDoc).map((n) => ({ tipo: "registro", arquivo: `sustentacao/${n}` }));
/** Os status que estão nas pastas das fatias da equipe. */
const statusDaPasta = (raiz, plan) => nomes(path.join(raiz, plan, "fatias")).filter((n) => idDoNome(n)).map((n) => `fatias/${n}/status.json`).filter((f) => fs.existsSync(path.join(raiz, plan, f))).map((arquivo) => ({ tipo: "status", arquivo, texto: ler(path.join(raiz, plan, arquivo)) }));
/** O arquivo ao lado da ficha (o `.feature`, o `CT.csv`), pelo nome; null quando não existe. */
const aoLado = (arquivo, ler) => (nome) => ler(`${path.posix.dirname(arquivo)}/${nome}`);
const documentosDaPasta = (raiz, plan) => [...fichasEm(nomes(path.join(raiz, plan, "fatias"))), ...registrosEm(nomes(path.join(raiz, plan, "sustentacao")))].map((d) => { const f = path.join(raiz, plan, d.arquivo), daPasta = (a) => (fs.existsSync(path.join(raiz, plan, a)) ? ler(path.join(raiz, plan, a)) : null);
  return { ...d, texto: fs.existsSync(f) ? ler(f) : null, irmao: aoLado(d.arquivo, daPasta) }; });
/** Os documentos de um épico, entre os nomes da pasta dele: o pitch, o PRD e a ficha, que não pode faltar se há um dos dois. → [{ tipo, arquivo }] */
const doEpico = (pasta, tem) => {
  const textos = ["pitch", "prd"].map((tipo) => ({ tipo, arquivo: `${pasta}/${tipo}.md` })).filter((x) => tem(x.arquivo)), ficha = fichaDaPasta(pasta);
  return textos.length || tem(ficha) ? [...textos, { tipo: "epico", arquivo: ficha }] : [];
};
const epicosDaPasta = (raiz, plan) => { const tem = (f) => fs.existsSync(path.join(raiz, plan, f)); return nomes(path.join(raiz, plan, "epicos")).filter((d) => idDoNome(d)).flatMap((d) => doEpico(`epicos/${d}`, tem)).map((x) => ({ ...x, texto: tem(x.arquivo) ? ler(path.join(raiz, plan, x.arquivo)) : null })); };
/** As fontes como estão na pasta. */
export const fontesDaPasta = (raiz, plan) => ({ backlog: ler(path.join(raiz, plan, "backlog.md")), equipe: ler(path.join(raiz, plan, "equipe.json")),
  acordos: ler(path.join(raiz, plan, "acordos.json")), roadmap: ler(path.join(raiz, plan, "roadmap.md")), kanban: ler(path.join(raiz, plan, "kanban.md")), sprints: sprintsDaPasta(path.join(raiz, plan, "sprints")), fichas: nomes(path.join(raiz, plan, "fatias")), registros: nomes(path.join(raiz, plan, "sustentacao")), documentos: [...documentosDaPasta(raiz, plan), ...epicosDaPasta(raiz, plan)], migracao: migracaoDaPasta(raiz, plan) });
/** As fontes como estão no último commit; `git(...args)` → { ok, texto }. Das fichas e dos registros, só o que mudou desde o
 *  commit se lê do git: o resto é igual ao da pasta (`raiz`). */
export function fontesDoGit(git, plan, ref = "HEAD", raiz = null) {
  const texto = (f) => { const r = git("show", `${ref}:${plan}/${f}`); return r.ok ? r.texto.replace(/\r\n?/g, "\n") : ""; };
  const pasta = (d) => { const r = git("ls-tree", "--name-only", ref, `${plan}/${d}/`); return r.ok ? r.texto.split("\n").filter(Boolean).map((f) => path.posix.basename(f)) : []; };
  const lista = git("ls-tree", "-r", "--name-only", ref, `${plan}/sprints/`), sprints = (lista.ok ? lista.texto.split("\n") : []).filter((f) => EH_SPRINT.test(f)).map((f) => f.slice(plan.length + 1)).map((f) => ({ arquivo: f, texto: texto(f) }));
  const fichas = pasta("fatias"), registros = pasta("sustentacao"), mudou = raiz && git("diff", "--name-only", "--no-renames", ref, "--", `${plan}/fatias`, `${plan}/sustentacao`, `${plan}/epicos`), mudados = mudou?.ok ? new Set(mudou.texto.split("\n")) : null;
  const doc = (arquivo) => (mudados && !mudados.has(`${plan}/${arquivo}`) ? ler(path.join(raiz, plan, arquivo)) : texto(arquivo));
  const nasFatias = git("ls-tree", "-r", "--name-only", ref, `${plan}/fatias/`), noGitDasFatias = new Set((nasFatias.ok ? nasFatias.texto.split("\n") : []).map((x) => x.slice(plan.length + 1)));
  const doGit = (a) => (noGitDasFatias.has(a) ? doc(a) : null);
  const documentos = [...fichasEm(fichas).map((d) => ({ ...d, texto: doGit(d.arquivo), irmao: aoLado(d.arquivo, doGit) })), ...registrosEm(registros).map((d) => ({ ...d, texto: doc(d.arquivo) }))];
  const epicos = git("ls-tree", "-r", "--name-only", ref, `${plan}/epicos/`);
  const nosEpicos = (epicos.ok ? epicos.texto.split("\n") : []).filter(Boolean).map((x) => x.slice(plan.length + 1)), noGit = new Set(nosEpicos);
  for (const d of new Set(nosEpicos.map((f) => f.split("/").slice(0, 2).join("/")))) if (idDoNome(d.split("/")[1])) for (const x of doEpico(d, (f) => noGit.has(f))) documentos.push({ ...x, texto: noGit.has(x.arquivo) ? doc(x.arquivo) : null });
  return { backlog: texto("backlog.md"), equipe: texto("equipe.json"), acordos: texto("acordos.json"), roadmap: texto("roadmap.md"), kanban: texto("kanban.md"), sprints, fichas, registros, documentos };
}

export const linhaDoProblema = (p) => `${p.arquivo}${p.item ? ` · ${p.item}` : ""}: ${p.motivo}`;
const chave = (p) => [p.arquivo, minusculas(p.item), p.campo, p.motivo].join("|");
/** O que trava em `agora` e não estava em `antes`. */
export function problemasNovos(antes, agora) {
  const velhos = new Set(conferirFontes(antes).filter((p) => p.trava).map(chave));
  return conferirFontes(agora).filter((p) => p.trava && !velhos.has(chave(p)));
}

/** O cobertura.md com o id nas linhas que ainda não têm; null se todas têm. */
function comIds(texto, { chave: da, coluna, oque, re, ids }) {
  const linhas = tabela(texto, da).filter((l) => !semValor(l[oque]));
  if (linhas.every((l) => re.test(l[coluna] ?? ""))) return null;
  return editarTabela(texto, da, (ls) => { let k = 0; for (const l of ls) if (!semValor(l[oque])) l[coluna] = ids[k++]; });
}
const comIdNasPerguntas = (texto) => comIds(texto, { chave: "Pergunta", coluna: "Id", oque: "Pergunta", re: /^PER-\d+$/i, ids: idsDasPerguntas(tabela(texto, "Pergunta").filter((l) => !semValor(l.Pergunta))) });
const comIdNasDescobertas = (texto) => comIds(texto, { chave: "Descoberta", coluna: "Descoberta", oque: "O que diz", re: /^DES-\d+$/i, ids: descobertasDe(texto).map((d) => d.id) });
/** O id em cada descoberta, pergunta e casa do molde que ainda não tem. → [o que mudou] */
export function numerarMigracao(dir, { gravar = false } = {}) {
  const out = [], arq = (f) => path.join(dir, f), cob = ler(arq("cobertura.md")), molde = cob && ler(arq("molde-migracao.md"));
  const doc = (f, texto, o_que) => { out.push(o_que); if (gravar) fs.writeFileSync(arq(f), texto); };
  const des = cob && comIdNasDescobertas(cob), per = cob && comIdNasPerguntas(des ?? cob), casas = molde && comIdNasCasas(molde);
  if (des) doc("cobertura.md", des, "as descobertas do cobertura.md com id");
  if (per) doc("cobertura.md", per, "as perguntas do cobertura.md com id");
  if (casas) doc("molde-migracao.md", casas, "as casas do molde com id");
  return out;
}

/** O que ainda está na pasta da spec (a arquivada também) e é da pasta da fatia: o projeto que não rodou o atualizar. Só avisa. */
const DA_FATIA = ["status.json", "status.md", "research.md", "CT.csv", "prototipos"];
function noLugarAntigo(raiz, backlog) {
  return tabela(backlog ?? "", "id").filter((l) => ["fatia", "bug"].includes(l.tipo) && partesDoId(l.id)).flatMap((l) => pastasDaSpec(raiz, minusculas(l.id)).filter((p) => p.origem !== "worktree")
    .flatMap((p) => DA_FATIA.filter((n) => fs.existsSync(path.join(raiz, p.pasta, n))).map((n) => ({ arquivo: `${p.pasta}/${n}`, item: l.id, campo: null, motivo: "fica na pasta da fatia. Rode npx sabia atualizar", trava: false }))));
}

/** `sabia planejamento conferir`, de uma equipe. Com `gravar`, põe o id nas perguntas, descobertas e casas novas, sem commit. */
export function conferirPlanejamento(raiz, eq, { gravar = false } = {}) {
  const plan = eq.planejamento, numerados = numerarMigracao(path.join(raiz, plan), { gravar }), fontes = fontesDaPasta(raiz, plan);
  const todos = [...conferirFontes({ ...fontes, documentos: [...fontes.documentos, ...statusDaPasta(raiz, eq.planejamento)] }), ...noLugarAntigo(raiz, fontes.backlog)];
  return { equipe: eq.sigla, certo: !todos.some((p) => p.trava), pendencias: todos.filter((p) => p.trava), avisos: todos.filter((p) => !p.trava), numerados, gravado: gravar && numerados.length > 0 };
}
export function textoDaConferencia(r) {
  return [...r.pendencias.map((p) => `✗ ${linhaDoProblema(p)}`), ...r.avisos.map((p) => `! ${linhaDoProblema(p)}`),
    ...(r.numerados.length ? [r.gravado ? `✓ ${r.numerados.join("; ")}, sem commit` : `→ dá para acertar ${r.numerados.join("; ")}: sabia planejamento conferir --gravar`] : []),
    r.certo ? `✓ ${r.equipe}: o planejamento está pronto` : `${r.equipe}: ${r.pendencias.length === 1 ? "1 pendência" : `${r.pendencias.length} pendências`} no planejamento`].join("\n");
}
