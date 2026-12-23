// projeto.mjs — o projeto de escopo fechado nasce inteiro: o rascunho (as releases e todos os épicos e fatias, com o
// tamanho, a release e quem espera quem) vira o backlog, o roadmap, as fichas curtas, o cronograma e a linha de base.
// O rascunho é do agente com a pessoa; aqui ele é conferido, planejado e, só com `gravar`, escrito. Nunca faz commit.
import fs from "node:fs";
import path from "node:path";
import { COLUNAS_NOVAS, comRastro, editarTabela } from "./acoes.mjs";
import { cronogramaDoProjeto, dependeDasReleases, itensDaRede, lerDepende, redeDe, textoDoCronograma } from "./cronograma.mjs";
import { equipeDoCli, mesmoId, planDe, proximoId, siglaDe } from "./equipes.mjs";
import { fotoDaExtracao, FOTO, mapaDoProjeto, MAPA, textoDaFoto, mapaDaAtualizacao } from "./mapa.mjs";
import { tipoDe } from "./modo.mjs";
import { gradeDe, lerMolde } from "./molde.mjs";
import { avisosDaCobertura, coberturaDe, errosDaCobertura, lerExtracao, lerPartes, pastaDaExtracao, resumoDaCobertura, SITUACOES, textoDaCobertura } from "./reversa.mjs";
import { lerRoadmap } from "./roadmap.mjs";
import { situacao as situacaoDosRequisitos } from "./requisitos.mjs";
import { lerTexto, semValor, tabela } from "./status.mjs";

const k_ = (x) => String(x).toLowerCase(), limpo = (x) => (semValor(x) ? "" : String(x).replace(/\s+/g, " ").trim());
const TIPOS = new Set(["épico", "fatia", "bug"]), TERMINAL = new Set(["concluida", "concluido", "cancelada", "cancelado"]);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const slugDe = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-") || "item";
const CABECALHO = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |";

/** Os requisitos já escritos que ainda não estão prontos nem em nenhuma fatia. */
function requisitosAbertos(raiz, hoje) {
  try { return situacaoDosRequisitos(raiz, { hoje }).linhas.filter((l) => l.estado !== "implementado" && !l.com.length && !l.historico.length).map((l) => l.id); } catch { return []; }
}

/** O rascunho lido: { releases: [{ release, dentro_de, objetivos }], itens: [{ ref, tipo, titulo, tamanho, pai, release,
 *  depende, fonte }], extracao, confronto, existe: [{ regras, onde }],
 *  perguntas: [{ pergunta, dono, segura, fonte }], fora: [{ regras, motivo }], politica, virada, molde }. A `Ref` é
 *  provisória (E1, F1) ou o id de um item que já está no backlog; as últimas são da origem Reversa. */
export function lerRascunho(texto) {
  return {
    ...lerPartes(texto),
    releases: tabela(texto, "Release").filter((l) => limpo(l.Release)).map((l) => ({ release: limpo(l.Release), dentro_de: limpo(l["Dentro de"]) || null, objetivos: limpo(l.Objetivos) })),
    itens: tabela(texto, "Ref").filter((l) => limpo(l.Ref)).map((l) => ({ ref: limpo(l.Ref), tipo: k_(limpo(l.Tipo)), titulo: limpo(l["Título"]), tamanho: limpo(l["Tam."]).toUpperCase(), pai: limpo(l.Pai) || null, release: limpo(l.Release) || null, depende: lerDepende(l["Depende de"]), fonte: limpo(l.Fonte) })),
  };
}

/** O que está errado no rascunho, antes de planejar: [texto]. O ciclo quem acha é o cronograma. */
function errosDoRascunho({ releases, itens, perguntas, existe, fora, extracao, politica, virada }, linhas, road) {
  const erros = [], refs = new Map(), noBacklog = (x) => linhas.find((l) => mesmoId(l.id, x));
  for (const i of itens) {
    if (refs.has(k_(i.ref))) erros.push(`${i.ref} aparece duas vezes`);
    refs.set(k_(i.ref), i);
  }
  const nomes = new Map(road.map((r) => [k_(r.release), r.dentro_de]));
  for (const r of releases) {
    if (nomes.has(k_(r.release))) erros.push(`a release ${r.release} ${road.some((x) => k_(x.release) === k_(r.release)) ? "já está no roadmap.md" : "aparece duas vezes"}`);
    nomes.set(k_(r.release), r.dentro_de);
    if (!r.objetivos) erros.push(`${r.release}: faltam os Objetivos`);
  }
  for (const r of releases) if (r.dentro_de) {
    if (!nomes.has(k_(r.dentro_de))) erros.push(`${r.release}: a release ${r.dentro_de} não existe`);
    else if (nomes.get(k_(r.dentro_de))) erros.push(`${r.release}: ${r.dentro_de} já é uma sub-release (há um nível só)`);
  }
  const comSubs = new Set([...nomes.values()].filter(Boolean).map(k_));
  for (const i of itens) {
    const antigo = noBacklog(i.ref), tipo = antigo?.tipo ?? i.tipo;
    if (antigo && TERMINAL.has(antigo.status)) erros.push(`${i.ref} está ${antigo.status}`);
    if (!antigo && !/^[A-Z]{1,2}\d+$/i.test(i.ref)) erros.push(`${i.ref} não está no backlog; para o item novo, use E1, E2… e F1, F2…`);
    if (!TIPOS.has(tipo)) erros.push(`${i.ref}: o tipo é épico, fatia ou bug`);
    if (!antigo && !i.titulo) erros.push(`${i.ref}: falta o título`);
    if (tipo !== "épico" && !["P", "M", "G"].includes(i.tamanho || antigo?.tamanho)) erros.push(`${i.ref}: o tamanho é P, M ou G (maior que G é épico)`);
    if (i.pai) {
      const ep = refs.get(k_(i.pai)), t = noBacklog(i.pai)?.tipo ?? ep?.tipo;
      if (tipo === "épico") erros.push(`${i.ref}: o épico não tem pai`);
      else if (t !== "épico") erros.push(`${i.ref}: o pai ${i.pai} ${t ? "não é um épico" : "não existe"}`);
    }
    if (i.release && !nomes.has(k_(i.release))) erros.push(`${i.ref}: a release ${i.release} não existe`);
    else if (i.release && comSubs.has(k_(i.release))) erros.push(`${i.ref}: a ${i.release} tem sub-releases, escolha uma delas`);
    for (const d of i.depende) if (!refs.has(k_(d)) && !noBacklog(d)) erros.push(`${i.ref} depende de ${d}, que não existe`);
  }
  for (const p of perguntas) {
    const nome = `a pergunta "${p.pergunta.slice(0, 60)}"`;
    if (!p.dono) erros.push(`${nome}: falta o dono`);
    if (!p.segura.length) erros.push(`${nome}: falta o item que ela segura`);
    for (const s of p.segura) {
      const i = refs.get(k_(s));
      if (!i) erros.push(`${nome}: segura ${s}, que não está no rascunho`);
      else if ((noBacklog(s)?.tipo ?? i.tipo) === "épico") erros.push(`${nome}: segura o épico ${s}; diga as fatias`);
    }
  }
  if (extracao && !politica) erros.push("falta a linha **Quando discordam:** (o legado e o sistema novo, ou a norma, dizem coisas diferentes: vale o legado, vale o novo, ou o legado com exceções?)");
  if (virada && !refs.has(k_(virada))) erros.push(`a virada ${virada} não está no rascunho`);
  for (const x of existe) if (!x.onde) erros.push(`já existe ${x.regras}: falta onde (a classe, a tabela ou a tela do destino)`);
  for (const f of fora) if (!f.motivo) erros.push(`não vai ${f.regras}: falta o motivo`);
  return erros;
}

/** O `sabia projeto`: confere o rascunho, troca as referências pelos ids e monta o cronograma. Com `gravar`, escreve tudo,
 *  sem commit. → { erros, avisos, ids: { ref: id }, arquivos: [caminhos], cronograma, resumo, gravou }. */
export function projetoDoRascunho({ projeto = ".", equipe = null, agora = new Date(), arquivo, inicio = null, usuario = null, gravar = false }) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz), hoje = agora.toISOString().slice(0, 10), tipo = tipoDe(raiz, plan);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  if (tipo.escopo !== "fechado") throw new Error("o projeto planejado até o fim é o de escopo fechado: grave antes escopo e meta no acordos.json (sa-planejamento.inicial)");
  if (ler("cronograma.md") != null) throw new Error(`${plan}/cronograma.md já existe: o projeto já foi planejado; o item novo entra pela triagem, e o plano se refaz com sabia cronograma --refazer`);
  const r = lerRascunho(lerTexto(path.resolve(raiz, arquivo)));
  if (!r.itens.length) throw new Error(`${arquivo} não tem a tabela de itens (Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte)`);
  const antes = ler("backlog.md") ?? `# Backlog\n\n${CABECALHO}\n${"|---".repeat(17)}|\n`, linhas = tabela(antes, "id"), roadAntes = ler("roadmap.md"), road = lerRoadmap(roadAntes ?? "").releases;
  const erros = errosDoRascunho(r, linhas, road);
  // a origem Reversa: nenhuma regra 🟢 fica de fora sem a pessoa dizer, e toda lacuna 🔴 tem dono
  const ext = r.extracao ? lerExtracao(pastaDaExtracao(raiz, r.extracao), { confronto: r.confronto && path.resolve(raiz, r.confronto), raiz }) : null;
  // o molde: o da linha do rascunho, o que está sendo montado ou o que já está no planejamento
  const arqMolde = ext && (r.molde ?? [".sabia/local/molde-migracao.md", `${plan}/molde-migracao.md`].find((f) => fs.existsSync(path.join(raiz, f)))), grade = arqMolde ? gradeDe(ext, lerMolde(lerTexto(path.resolve(raiz, arqMolde)))) : null;
  if (grade) erros.push(...grade.erros.map((e) => `molde: ${e}`), ...(grade.erros.length ? [] : [...(grade.sem.length ? [`molde: ${plural(grade.sem.length, "regra sem casa", "regras sem casa")} (sabia reversa grade)`] : []), ...grade.vazias.map((v) => `molde: a casa ${v} está vazia e sem resposta (tabela Casa vazia)`)]));
  const cob = ext && coberturaDe(ext, { itens: r.itens.filter((i) => i.tipo !== "épico" && linhas.find((l) => mesmoId(l.id, i.ref))?.tipo !== "épico").map((i) => ({ item: i.ref, texto: i.fonte })), existe: r.existe.map((x) => x.regras), fora: r.fora.map((f) => f.regras), perguntas: r.perguntas.map((p) => p.fonte) });
  if (cob) erros.push(...errosDaCobertura(cob));
  if (erros.length) return { erros, avisos: [], ids: {}, arquivos: [], cronograma: null, gravou: false };
  // os ids definitivos, na ordem do rascunho
  const sigla = eq ? { sigla: eq.sigla, ids_com_sigla: siglaDe(raiz).ids_com_sigla } : siglaDe(raiz), usados = linhas.map((l) => l.id), ids = new Map();
  for (const i of r.itens) {
    const velho = linhas.find((l) => mesmoId(l.id, i.ref));
    const id = velho?.id ?? proximoId(usados, i.tipo === "épico" ? "EP" : "FT", sigla);
    if (!velho) usados.push(id);
    ids.set(k_(i.ref), id);
  }
  const idDe = (x) => ids.get(k_(x)) ?? linhas.find((l) => mesmoId(l.id, x))?.id ?? x, nomeR = new Map([...road, ...r.releases].map((x) => [k_(x.release), x.release])), quem = usuario?.usuario ?? "", rastro = quem ? comRastro(comRastro("", "cadastro", quem, hoje), "triagem", quem, hoje) : "";
  const pais = new Set(r.itens.filter((i) => i.pai).map((i) => idDe(i.pai)));
  const backlog = editarTabela(antes, "id", (ls) => {
    const novas = [];
    for (const i of r.itens) {
      const id = idDe(i.ref), velho = ls.find((l) => l.id === id), dep = i.depende.map(idDe).join(", ");
      // no item que já existia, a célula vazia do rascunho não apaga nada
      if (velho) Object.assign(velho, Object.fromEntries(Object.entries({ "título": i.titulo, tamanho: velho.tipo === "épico" ? "" : i.tamanho, pai: i.pai && idDe(i.pai), release: i.release && nomeR.get(k_(i.release)), "depende de": dep }).filter(([, v]) => v)), velho.status === "nova" ? { status: "aceita" } : {});
      else novas.push({ id, "título": i.titulo.replace(/\|/g, "/"), tipo: i.tipo, status: i.tipo !== "épico" ? "aceita" : pais.has(id) ? "fatiado" : "a-moldar", tamanho: i.tipo === "épico" ? "" : i.tamanho, pai: i.pai ? idDe(i.pai) : "", release: i.release ? nomeR.get(k_(i.release)) : "", "depende de": dep, relator: quem, obs: rastro, entrou_em: hoje });
    }
    for (const l of ls) if (l.tipo === "épico" && pais.has(l.id) && !TERMINAL.has(l.status)) l.status = "fatiado";
    return [...ls, ...novas];
  }, COLUNAS_NOVAS);
  // a precedência entre as releases novas sai da dos itens: a release do item é a dele ou a do épico pai
  const doBack = tabela(backlog, "id"), relDe = new Map(doBack.map((l) => [l.id, limpo(l.release) || limpo(doBack.find((e) => !semValor(l.pai) && mesmoId(e.id, l.pai))?.release)]));
  const pares = [...redeDe(itensDaRede(doBack)).deps].flatMap(([id, ds]) => ds.map((d) => [relDe.get(d), relDe.get(id)])).filter(([a, b]) => a && b && a !== b), esperas = dependeDasReleases([...nomeR.values()], pares);
  const secao = (x) => `## ${x.release}\n\n| Campo | Valor |\n|---|---|\n${x.dentro_de ? `| Dentro de | ${nomeR.get(k_(x.dentro_de))} |\n` : ""}| Objetivos | ${x.objetivos} |\n${esperas.get(x.release)?.length ? `| Depende de | ${esperas.get(x.release).join(", ")} |\n` : ""}| Concluída em | |\n`;
  const roadmap = r.releases.length ? `${(roadAntes ?? "# Roadmap\n").trimEnd()}\n\n${r.releases.map(secao).join("\n")}` : roadAntes;
  const cron = cronogramaDoProjeto({ projeto: raiz, equipe, agora, inicio, textos: { "backlog.md": backlog, "roadmap.md": roadmap } });
  const novos = r.itens.filter((i) => !linhas.some((l) => mesmoId(l.id, i.ref))), semFonte = novos.filter((i) => i.tipo !== "épico" && !i.fonte).map((i) => i.ref), semRelease = r.itens.filter((i) => i.tipo !== "épico" && !i.release && !r.itens.find((e) => i.pai && k_(e.ref) === k_(i.pai))?.release && semValor(linhas.find((l) => mesmoId(l.id, i.ref))?.release)).map((i) => i.ref);
  // a ficha do item que já existia é da equipe: as perguntas dele vão à mão
  const revistasComPergunta = r.itens.filter((i) => !novos.includes(i) && r.perguntas.some((p) => p.segura.some((s) => k_(s) === k_(i.ref)))).map((i) => `leve ao Em aberto da ficha de ${i.ref} as perguntas que o seguram`);
  // na atualização de versão não há extração: a virada fica no mapa dos cenários, que nasce aqui, vazio
  const atualiza = !ext && ler("atualizacao.md") != null;
  const daVirada = ext ? !r.virada && "sem a linha **Virada:** (o item que desliga o legado): nada impede fechar o projeto com regra sem prova"
    : atualiza ? !r.virada && "sem a linha **Virada:** (a última conferência): nada impede fechar a atualização com cenário sem prova"
    : r.virada && "a linha **Virada:** foi ignorada: ela só vale na migração pelo Reversa ou na atualização de versão (com o atualizacao.md no planejamento)";
  // o requisito já escrito que nenhum item leva: a Fonte cita o id dele, ou uma fatia já mexeu nele
  const textoDe = (i) => ` ${i.fonte} ${i.titulo} `.toLowerCase(), cita = (id, i) => new RegExp(`(^|[^a-z0-9-])${k_(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9-])`).test(textoDe(i));
  const abertos = ext ? [] : requisitosAbertos(raiz, hoje), reqFora = abertos.filter((id) => !r.itens.some((i) => cita(id, i)));
  // a ficha já nasce ligada ao requisito que a Fonte cita: a primeira fatia o inclui, a seguinte o altera
  const afetados = (i) => { if (i.tipo !== "fatia") return ""; const ids = abertos.filter((id) => cita(id, i)), primeira = (id) => r.itens.find((x) => x.tipo === "fatia" && cita(id, x)) === i; return ids.length ? `\n## Artefatos afetados\n${ids.map((id) => `- ${id} · ${primeira(id) ? "inclui" : "altera"} · versão de referência —\n`).join("")}` : ""; };
  const avisos = [reqFora.length && `${plural(reqFora.length, "requisito já escrito", "requisitos já escritos")} sem item, e por isso sem release: ${reqFora.slice(0, 12).join(", ")}${reqFora.length > 12 ? ` e mais ${reqFora.length - 12}` : ""}`, semFonte.length && `sem a Fonte (de onde saiu): ${semFonte.join(", ")}`, ...revistasComPergunta, daVirada, ...(grade?.grandes ?? []).map((g) => `a casa ${g.casa} tem ${g.regras} regras: divida-a em mais de um épico`), semRelease.length && `sem release: ${semRelease.join(", ")}`, ...(cob ? avisosDaCobertura(cob) : [])].filter(Boolean);
  const conta = (t) => novos.filter((i) => i.tipo === t).length;
  const out = { erros: cron.erros, avisos, ids: Object.fromEntries(r.itens.map((i) => [i.ref, idDe(i.ref)])), cronograma: cron, resumo: { epicos: conta("épico"), fatias: conta("fatia"), bugs: conta("bug"), revistos: r.itens.length - novos.length, releases: r.releases.length }, ...(cob ? { cobertura: resumoDaCobertura(cob) } : {}), arquivos: [], gravou: false };
  if (cron.erros.length || !gravar) return out;
  if (!quem) throw new Error("para gravar, esta máquina precisa do perfil de quem tem produto");
  if (!cron.plano.periodos.length) throw new Error("não há item aberto para planejar");
  const arquivos = { "backlog.md": backlog, ...(r.releases.length ? { "roadmap.md": roadmap } : {}), "cronograma.md": cron.texto };
  const cel = (x) => x.replace(/\|/g, "\\|"), daFonte = (p) => (p.fonte ? ` (${p.fonte})` : "");
  const regraDe = new Map(ext?.regras.map((x) => [x.id, x])), vespera = (d) => new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  // a pergunta vence na véspera do período do primeiro item que ela segura
  const ateDe = (p) => { const d = p.segura.map((s) => cron.plano.onde.get(idDe(s))?.inicio).filter(Boolean).sort()[0]; return d ? [vespera(d), hoje].sort()[1] : ""; };
  const perguntas = r.perguntas.map((p) => ({ ...p, ate: p.ate || ateDe(p) }));
  // o que não vai e mora ao lado do que o item faz (a mesma parte da extração): é o que alguém recriaria sem querer
  const foraDe = new Map(r.fora.flatMap((f) => [...coberturaDe(ext, { itens: [{ item: "x", texto: f.regras }] }).porItem.get("x")].map((id) => [id, f.motivo])));
  for (const i of novos) if (i.tipo !== "épico") {
    const id = idDe(i.ref), duvidas = perguntas.filter((p) => p.segura.some((s) => k_(s) === k_(i.ref))), doLegado = cob?.porItem.get(i.ref) ?? [];
    const testes = [...new Set(ext?.regras.filter((x) => doLegado.includes(x.id)).flatMap((x) => x.paridade) ?? [])];
    const paridade = doLegado.length ? `**Conferência com o legado:** para a mesma entrada, o mesmo resultado do sistema antigo nas regras da Fonte${testes.length ? ` · testes já escritos na extração: ${testes.join(", ")}` : ""}\n` : "";
    const negativas = doLegado.filter((x) => /(^|-)NEG-/.test(x) || /^n[ãa]o /i.test(regraDe.get(x)?.texto ?? "")), politica = doLegado.length ? `**Quando discordam:** ${r.politica}\n${negativas.length ? `**O sistema não faz:** ${negativas.join(", ")}. Um cenário falha se o comportamento aparecer\n` : ""}` : "";
    const partes = new Set(doLegado.map((x) => regraDe.get(x)?.unit)), vizinhas = doLegado.length ? [...foraDe].filter(([x]) => partes.has(regraDe.get(x)?.unit)) : [];
    const naoFazer = vizinhas.length ? `\n## Não implementar\n\n| Regra | O que era | Por que não vai |\n|---|---|---|\n${vizinhas.map(([x, m]) => `| ${x} | ${cel(regraDe.get(x).texto)} | ${cel(m)} |\n`).join("")}` : "";
    // o que o sistema novo já faz de cada regra: só na ficha, nunca no backlog nem no quadro
    const destino = ext?.destino && doLegado.length ? `\n## No sistema novo\n${ext.destino.em ? `Pelo confronto de ${ext.destino.em}; confira no código antes de detalhar.` : "Confira no código antes de detalhar."}\n\n| Regra | Situação | Onde |\n|---|---|---|\n${doLegado.map((id) => { const d = regraDe.get(id)?.destino; return `| ${id} | ${d ? SITUACOES[d.situacao] : "sem confronto"} | ${cel(d?.onde || "—")} |\n`; }).join("")}` : "";
    const aberto = duvidas.length ? `\n## Em aberto\n| Pergunta | Para quem | Bloqueia |\n|---|---|---|\n${duvidas.map((p) => `| ${cel(p.pergunta + daFonte(p))} | ${cel(p.dono)} | esta fatia${p.ate ? `, até ${p.ate.split("-").reverse().join("/")}` : ""} |\n`).join("")}` : "";
    arquivos[`fatias/${id}-${slugDe(i.titulo)}.md`] = `# ${id} · ${i.titulo}\n\n**Tipo:** ${i.tipo}${i.pai ? ` · **Pai:** ${idDe(i.pai)}` : ""}\n\n## Pedido\n${i.tipo === "bug" ? `**Passos:** — · **Atual:** ${i.titulo} · **Esperado:** — · **Reproduzido:** detalhe insuficiente` : i.titulo}${i.tipo === "bug" ? " · " : "\n"}**Quem pediu:** ${quem}${i.fonte ? ` · **Fonte:** ${i.fonte}` : ""}\n${paridade}${politica}${destino}${naoFazer}${afetados(i)}${aberto}`;
  }
  // o confronto e o molde feitos nesta conversa passam a ser do projeto
  const guarda = (f, nome) => { if (!f || !f.replace(/^\.\//, "").startsWith(".sabia/local/")) return f; arquivos[nome] = lerTexto(path.resolve(raiz, f)); return `${plan}/${nome}`; };
  if (cob) arquivos["cobertura.md"] = textoDaCobertura({ extracao: r.extracao, em: ext.em, confronto: guarda(r.confronto, "confronto.md"), molde: guarda(arqMolde, "molde-migracao.md"), politica: r.politica, virada: r.virada && idDe(r.virada), existe: r.existe, itens: r.itens.filter((i) => i.fonte && cob.porItem.has(i.ref)).map((i) => ({ item: idDe(i.ref), texto: i.fonte })), perguntas: perguntas.map((p) => ({ ...p, segura: p.segura.map(idDe) })), fora: r.fora.map((f) => ({ ...f, em: f.em || hoje, por: f.por || quem })) });
  if (atualiza && r.virada && ler(MAPA) == null) arquivos[MAPA] = mapaDaAtualizacao(idDe(r.virada));
  if (cob) arquivos[FOTO] = textoDaFoto(fotoDaExtracao(ext, { hoje }));
  for (const f of Object.keys(arquivos)) if (f.startsWith("fatias/") && fs.existsSync(path.join(raiz, plan, f))) throw new Error(`${plan}/${f} já existe`);
  for (const [f, t] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(raiz, plan, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, plan, f), t); }
  if (cob) mapaDoProjeto({ projeto: raiz, equipe, hoje, gravar: true });
  return { ...out, arquivos: [...Object.keys(arquivos), ...(cob ? [MAPA] : [])].map((f) => `${plan}/${f}`), gravou: true };
}

/** O que o `sabia projeto` diz no terminal. */
export function textoDoProjeto(r) {
  if (!r.cronograma || r.erros.length) return [...r.erros.map((e) => `✗ ${e}`), `${plural(r.erros.length, "erro", "erros")}: corrija o rascunho`].join("\n");
  const s = r.resumo, troca = new Map(Object.entries(r.ids).filter(([a, b]) => a !== b).map(([a, b]) => [b, a]));
  const partes = [s.epicos && plural(s.epicos, "épico", "épicos"), s.fatias && plural(s.fatias, "fatia", "fatias"), s.bugs && plural(s.bugs, "bug", "bugs"), s.revistos && plural(s.revistos, "item que já existia", "itens que já existiam"), s.releases && plural(s.releases, "release", "releases")].filter(Boolean);
  // antes de gravar, o plano fala as referências do rascunho, que a pessoa conhece
  const plano = textoDoCronograma({ ...r.cronograma, gravou: r.gravou, arquivo: r.cronograma.arquivo }), nome = r.gravou ? plano : plano.replace(/[\wÀ-ÿ]+(?:-[\wÀ-ÿ]+)+/g, (id) => troca.get(id) ?? id);
  return [partes.join(" · "), ...(r.cobertura ? [r.cobertura] : []), ...r.avisos.map((a) => `! ${a}`), "", nome, ...(r.gravou ? [`✓ ${plural(r.arquivos.length, "arquivo gravado", "arquivos gravados")}, sem commit`] : [])].join("\n");
}
