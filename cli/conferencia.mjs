// A conferência do planejamento da equipe: as regras do backlog.md (skills/sa-triar/references/backlog.md) num lugar só,
// as mesmas que o aplicativo Sabiá usa na carga inicial. `sabia planejamento conferir` mostra tudo; o `sabia gravar commit`
// recusa o que o commit traria de novo. No item encerrado, o campo que falta é aviso: não se inventa dado de trabalho antigo.
import fs from "node:fs";
import path from "node:path";
import { editarTabela } from "./acoes.mjs";
import { itensDaRede, lerDepende, redeDe } from "./cronograma.mjs";
import { idDoNome, mesmoId, partesDoId } from "./equipes.mjs";
import { porDe } from "./impedimentos.mjs";
import { rastroDe } from "./item.mjs";
import { escopoGravado, modoGravado } from "./modo.mjs";
import { lerRoadmap } from "./roadmap.mjs";
import { celulas, lerMotivo, lerSprint, lerTexto, semValor, statusColuna, tabela } from "./status.mjs";
import { MAX_TAGS, normalizarTags } from "./tags.mjs";

const TERMINAIS = ["concluida", "cancelada"];
const FATIA = ["nova", "aceita", "elegivel", "em-andamento", "impedida", ...TERMINAIS];
const STATUS = { "épico": ["a-moldar", "em-especificacao", "fatiado", "impedida", ...TERMINAIS], fatia: FATIA, bug: FATIA,
  "sustentação": ["nova", "em-andamento", "impedida", ...TERMINAIS] };
const SERIES = { "épico": ["ep"], fatia: ["ft"], bug: ["ft"], "sustentação": ["at", "im", "bd", "in", "op", "ex"] };
const COM_TAMANHO = ["aceita", "elegivel", "em-andamento", "concluida"];
const TRABALHOS = ["especificação", "prototipação", "desenvolvimento", "atendimento"];
const TITULO = 120, MOTIVO = 300, EXTERNO = 200;
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x);
const min = (x) => String(x ?? "").toLowerCase();
const inteiro = (v, de = 1) => Number.isInteger(v) && v >= de;
const ehObjeto = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** Os tamanhos são números (P em horas, M e G em dias), e cada um vale mais que o anterior. */
const tamanhosValidos = (t) => ehObjeto(t) && ["P", "M", "G"].every((k) => inteiro(t[k])) && t.P < t.M * 8 && t.M < t.G;
/** O tamanho escrito em texto, até a 3.9.0: o maior número dele ("2–3 dias" → 3), na unidade do tamanho; "horas", sem número, é o P
 *  padrão. Nulo quando não dá para ler. */
function tamanhoDoTexto(k, v) {
  if (typeof v === "number") return v;
  const t = min(v), ns = (t.match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => Number(x.replace(",", "."))), dias = /\bdias?\b|\dd\b/.test(t), horas = /\bhoras?\b|\dh\b|\d h\b/.test(t);
  if (dias === horas) return null;
  if (!ns.length) return k === "P" && t.trim() === "horas" ? 4 : null;
  const n = Math.max(...ns), x = k === "P" ? (dias ? n * 8 : n) : dias ? n : n / 8;
  return inteiro(x) ? x : null;
}
/** O `acordos.json` com os tamanhos em número, sem mexer no resto do arquivo. → { texto, tamanhos }; nulos quando já estão certos ou
 *  quando o texto não diz o número. */
export function acertarTamanhos(texto) {
  const nada = { texto, tamanhos: null };
  try {
    const a = JSON.parse(texto);
    if (!ehObjeto(a?.tamanhos) || tamanhosValidos(a.tamanhos)) return nada;
    const tamanhos = Object.fromEntries(["P", "M", "G"].map((k) => [k, tamanhoDoTexto(k, a.tamanhos[k])]));
    if (!tamanhosValidos(tamanhos)) return nada;
    const novo = texto.replace(/("tamanhos"\s*:\s*)\{[^{}]*\}/, (_, c) => `${c}{"P": ${tamanhos.P}, "M": ${tamanhos.M}, "G": ${tamanhos.G}}`);
    return JSON.stringify(JSON.parse(novo)) === JSON.stringify({ ...a, tamanhos }) ? { texto: novo, tamanhos } : nada;
  } catch { return nada; }
}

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
    a.previsao?.a_partir_de !== undefined && !(ehData(a.previsao.a_partir_de) || (modo === "scrum" && /^\d{4}\/Sprint \d+$/.test(a.previsao.a_partir_de))) && diz("previsao.a_partir_de", modo === "scrum" ? "a previsão parte de uma sprint (AAAA/Sprint nn) ou de uma data (AAAA-MM-DD)" : "a previsão parte de uma data (AAAA-MM-DD)")].filter(Boolean);
}

/** A equipe: quem é cada um, sem repetir, as horas inteiras e as ausências com começo e fim. */
function conferirEquipe(membros) {
  const out = [], vistos = new Set();
  for (const m of membros) {
    const diz = (campo, motivo) => out.push({ arquivo: "equipe.json", item: m?.usuario || m?.nome || null, campo, motivo, trava: true });
    if (!/^[a-z0-9_.-]+$/.test(min(m?.usuario))) { diz("usuario", "falta o usuario, com letras, números, ponto, hífen ou sublinhado"); continue; }
    if (vistos.has(min(m.usuario))) diz("usuario", "o usuario está repetido");
    vistos.add(min(m.usuario));
    if (!String(m.nome ?? "").trim()) diz("nome", "falta o nome");
    if (m.horas_semana != null && !inteiro(m.horas_semana, 0)) diz("horas_semana", "as horas por semana são um número inteiro");
    for (const a of Array.isArray(m.ausencias) ? m.ausencias : []) {
      if (!ehData(a?.inicio) || !ehData(a?.fim)) diz("ausencias", "a ausência pede o início e o fim, em AAAA-MM-DD");
      else if (a.fim < a.inicio) diz("ausencias", `a ausência termina (${a.fim}) antes de começar (${a.inicio})`);
    }
  }
  return out;
}

/** O roadmap: os nomes, as datas e as ligações entre as releases. No escopo fechado, as datas não se escrevem. */
function conferirRoadmap(texto, fechado) {
  const out = [], diz = (item, campo, motivo) => out.push({ arquivo: "roadmap.md", item, campo, motivo, trava: true });
  if (lerRoadmap(texto).formato === "antigo") return diz(null, null, "o arquivo está no formato antigo: a sa-planejamento.inicial converte"), out;
  const rs = texto.split(/^## /m).slice(1).map((s) => {
    const [nome, ...ls] = s.split("\n"), v = {};
    for (const l of ls) { if (/^### /.test(l)) break; if (l.trim().startsWith("|")) { const [c, x] = celulas(l); v[min(c)] = semValor(x) ? null : x; } }
    return { nome: nome.trim(), mae: v["dentro de"] ?? null, depende: lerDepende(v["depende de"]), inicio: v["início"] ?? v.inicio ?? null, fim: v.fim ?? null, concluida: v["concluída em"] ?? v["concluida em"] ?? null };
  }), de = new Map();
  for (const r of rs) { if (de.has(min(r.nome))) diz(r.nome, "release", "a release está repetida"); else de.set(min(r.nome), r); }
  for (const r of rs) {
    const ruins = [["Início", r.inicio], ["Fim", r.fim], ["Concluída em", r.concluida]].filter(([c, x]) => x && !ehData(x) && !(fechado && c !== "Concluída em"));
    for (const [c] of ruins) diz(r.nome, c, `o ${c} não é AAAA-MM-DD`);
    const mae = r.mae && de.get(min(r.mae));
    if (r.mae && !mae) diz(r.nome, "Dentro de", `a release ${r.mae} não existe`);
    else if (mae === r) diz(r.nome, "Dentro de", "a release não fica dentro dela mesma");
    else if (mae?.mae) diz(r.nome, "Dentro de", `a ${mae.nome} já é uma sub-release (um nível só)`);
    for (const d of r.depende) { if (!de.has(min(d))) diz(r.nome, "Depende de", `a release ${d} não existe`); else if (de.get(min(d)) === r) diz(r.nome, "Depende de", "a release não depende dela mesma"); }
    if (fechado || ruins.length) continue;
    if (r.fim && !r.inicio) diz(r.nome, "Início", "a release com Fim pede o Início");
    else if (r.fim && r.fim < r.inicio) diz(r.nome, "Fim", `o Fim (${r.fim}) vem antes do Início (${r.inicio})`);
    else if (r.concluida && !r.fim) diz(r.nome, "Fim", "a release concluída pede o Início e o Fim");
    else if (mae && mae !== r && ehData(mae.inicio) && ehData(mae.fim) && ((r.inicio && r.inicio < mae.inicio) || (r.fim && r.fim > mae.fim))) diz(r.nome, "Dentro de", `as datas saem do período da ${mae.nome} (${mae.inicio} a ${mae.fim})`);
  }
  // o ciclo do Depende de, dito uma vez
  const cor = new Map(), pilha = [], visita = (r) => {
    cor.set(r, 1); pilha.push(r);
    for (const x of r.depende.map((d) => de.get(min(d))).filter((x) => x && x !== r)) {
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
    for (const c of ["iniciada_em", "concluida_em"]) if (!semValor(l[c]) && !ehData(l[c])) diz(c, `${c} não é AAAA-MM-DD`);
    if (!semValor(l.concluida_em)) continue;
    const k = `${min(l.Item)}|${l.Trabalho}`;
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
    if (!s || !ehData(s.inicio) || !ehData(s.fim)) return [diz(null, "falta o cabeçalho: # AAAA/Sprint nn · AAAA-MM-DD → AAAA-MM-DD")];
    const k = ordem(s.chave), repetida = vistas.has(k); vistas.add(k);
    return [repetida && diz(null, `a ${s.chave} está em dois arquivos`), s.fim < s.inicio && diz(null, `a sprint termina (${s.fim}) antes de começar (${s.inicio})`), ...conferirTarefas(arquivo, s.itens, { ...ctx, aberta: k === ultima })].filter(Boolean);
  });
}

/** Confere os textos do planejamento. `fontes`: { backlog, equipe, acordos, roadmap, kanban, fichas, registros, sprints } (os textos,
 *  os nomes dos arquivos das duas pastas e as sprints, [{ arquivo, texto }]). → [{ arquivo, item, campo, motivo, trava }]. */
export function conferirFontes({ backlog, equipe, acordos, roadmap = "", kanban = "", fichas = [], registros = [], sprints = [] }) {
  const out = conferirAcordos(acordos), linhas = tabela(backlog ?? "", "id");
  let membros = [], ac = null;
  try { ac = JSON.parse(acordos); } catch { /* o conferirAcordos já disse */ }
  try { const ms = JSON.parse(equipe).membros; membros = ms.map((m) => min(m.usuario)); out.push(...conferirEquipe(ms)); }
  catch { out.push({ arquivo: "equipe.json", item: null, campo: null, motivo: "o arquivo não existe ou não pode ser lido", trava: true }); }
  const membro = (x) => membros.includes(min(x)), lidas = lerRoadmap(roadmap).releases, releases = lidas.map((r) => r.release), rede = redeDe(itensDaRede(linhas));
  out.push(...conferirRoadmap(roadmap, escopoGravado(ac) === "fechado"));
  const comFicha = new Set(fichas.map(idDoNome)), comRegistro = new Set(registros.map(idDoNome)), vistos = new Set();
  for (const l of linhas) {
    const id = l.id, status = statusColuna(l.status), encerrado = TERMINAIS.includes(status);
    const diz = (campo, motivo, trava = true) => out.push({ arquivo: "backlog.md", item: id, campo, motivo, trava });
    // o que falta no encerrado é aviso; o valor que não existe na regra trava em qualquer item
    const falta = (campo, motivo) => diz(campo, motivo, !encerrado);
    const partes = partesDoId(id);
    if (!partes) diz("id", "o id está fora do formato");
    if (vistos.has(min(id))) diz("id", "o id está repetido");
    vistos.add(min(id));
    if (semValor(l["título"])) diz("título", "falta o título");
    else if (l["título"].length > TITULO) diz("título", `o título passa de ${TITULO} caracteres`);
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
    else if (!ehData(l.entrou_em)) diz("entrou_em", "a data de entrada não é AAAA-MM-DD");
    if (!semValor(l.concluida_em) && !ehData(l.concluida_em)) diz("concluida_em", "a data de conclusão não é AAAA-MM-DD");
    else if (status === "concluida" && semValor(l.concluida_em)) falta("concluida_em", "falta o dia da conclusão");
    const m = lerMotivo(l.motivo);
    if ((m?.texto?.length ?? 0) > MOTIVO) diz("motivo", `o motivo passa de ${MOTIVO} caracteres`);
    if (status === "cancelada" && !m?.texto) falta("motivo", "falta o motivo do cancelamento");
    if (status === "impedida") {
      if (!m?.texto) falta("motivo", "falta o motivo do impedimento");
      if (!ehData(m?.desde)) falta("motivo", 'falta o "desde AAAA-MM-DD" do impedimento');
      if (!STATUS[l.tipo].includes(m?.de) || ["impedida", ...TERMINAIS].includes(m?.de)) falta("motivo", 'falta o "de <status anterior>" do impedimento');
      // o item de outra equipe se confere no backlog dela
      for (const p of porDe(m?.por)) {
        const s = p.id && partesDoId(p.id).sigla;
        if (p.id && mesmoId(p.id, id)) diz("motivo", "o item não impede a si mesmo");
        else if (p.id && (!s || s === partes?.sigla) && !linhas.some((x) => mesmoId(x.id, p.id))) diz("motivo", `quem impede (${p.id}) não está no backlog`);
        else if (p.texto.replace(/^externo:\s*/, "").length > EXTERNO) diz("motivo", `quem impede passa de ${EXTERNO} caracteres`);
      }
    }
    if (["fatia", "bug"].includes(l.tipo) && !comFicha.has(min(id))) falta("ficha", "falta a ficha em fatias/");
    if (l.tipo === "sustentação" && !comRegistro.has(min(id))) falta("registro", "falta o registro em sustentacao/");
  }
  const ctx = { linhas, membro };
  out.push(...(modoGravado(ac) === "kanban" ? conferirTarefas("kanban.md", tabela(kanban, "Item"), { ...ctx, aberta: true }) : conferirSprints(sprints, ctx)));
  return out;
}

const ler = (f) => { try { return lerTexto(f); } catch { return ""; } };
const nomes = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const EH_SPRINT = /(^|\/)sprint-\d+\.md$/;
const sprintsDaPasta = (dir) => { try { return fs.readdirSync(dir, { recursive: true }).map((f) => String(f).split(path.sep).join("/")).filter((f) => EH_SPRINT.test(f)).sort().map((f) => ({ arquivo: `sprints/${f}`, texto: ler(path.join(dir, f)) })); } catch { return []; } };
/** As fontes como estão na pasta. */
export const fontesDaPasta = (raiz, plan) => ({ backlog: ler(path.join(raiz, plan, "backlog.md")), equipe: ler(path.join(raiz, plan, "equipe.json")),
  acordos: ler(path.join(raiz, plan, "acordos.json")), roadmap: ler(path.join(raiz, plan, "roadmap.md")), kanban: ler(path.join(raiz, plan, "kanban.md")), sprints: sprintsDaPasta(path.join(raiz, plan, "sprints")), fichas: nomes(path.join(raiz, plan, "fatias")), registros: nomes(path.join(raiz, plan, "sustentacao")) });
/** As fontes como estão no último commit; `git(...args)` → { ok, texto }. */
export function fontesDoGit(git, plan, ref = "HEAD") {
  const texto = (f) => { const r = git("show", `${ref}:${plan}/${f}`); return r.ok ? r.texto.replace(/\r\n?/g, "\n") : ""; };
  const pasta = (d) => { const r = git("ls-tree", "--name-only", ref, `${plan}/${d}/`); return r.ok ? r.texto.split("\n").filter(Boolean).map((f) => path.posix.basename(f)) : []; };
  const lista = git("ls-tree", "-r", "--name-only", ref, `${plan}/sprints/`), sprints = (lista.ok ? lista.texto.split("\n") : []).filter((f) => EH_SPRINT.test(f)).map((f) => f.slice(plan.length + 1)).map((f) => ({ arquivo: f, texto: texto(f) }));
  return { backlog: texto("backlog.md"), equipe: texto("equipe.json"), acordos: texto("acordos.json"), roadmap: texto("roadmap.md"), kanban: texto("kanban.md"), sprints, fichas: pasta("fatias"), registros: pasta("sustentacao") };
}

export const linhaDoProblema = (p) => `${p.arquivo}${p.item ? ` · ${p.item}` : ""}: ${p.motivo}`;
const chave = (p) => [p.arquivo, min(p.item), p.campo, p.motivo].join("|");
/** O que trava em `agora` e não estava em `antes`. */
export function problemasNovos(antes, agora) {
  const velhos = new Set(conferirFontes(antes).filter((p) => p.trava).map(chave));
  return conferirFontes(agora).filter((p) => p.trava && !velhos.has(chave(p)));
}

/** O único acerto que não pede decisão: o relator vazio de quem tem `cadastro por <usuario>` na obs é quem cadastrou, a
 *  mesma regra do painel. → { texto, acertos: [{ id, relator }] }. */
export function acertarRelator(backlog) {
  const acertos = [];
  const texto = editarTabela(backlog, "id", (ls, cab) => {
    if (!cab.includes("relator")) return;
    for (const l of ls) {
      const quem = semValor(l.relator) && rastroDe(l.obs).cadastro?.quem;
      if (quem) { l.relator = quem; acertos.push({ id: l.id, relator: quem }); }
    }
  });
  return { texto, acertos };
}

/** `sabia planejamento conferir`, de uma equipe. Com `gravar`, acerta o que não pede decisão, sem commit. */
export function conferirPlanejamento(raiz, eq, { gravar = false } = {}) {
  const plan = eq.planejamento, arquivo = path.join(raiz, plan, "backlog.md");
  const antes = ler(arquivo), { texto, acertos } = antes ? acertarRelator(antes) : { texto: antes, acertos: [] };
  const arqAcordos = path.join(raiz, plan, "acordos.json"), { texto: novosAcordos, tamanhos } = acertarTamanhos((() => { try { return fs.readFileSync(arqAcordos, "utf8").replace(/^\uFEFF/, ""); } catch { return ""; } })());
  if (gravar && tamanhos) fs.writeFileSync(arqAcordos, novosAcordos);
  if (gravar && acertos.length) fs.writeFileSync(arquivo, fs.readFileSync(arquivo, "utf8").includes("\r\n") ? texto.replace(/\n/g, "\r\n") : texto);
  const todos = conferirFontes(fontesDaPasta(raiz, plan));
  return { equipe: eq.sigla, certo: !todos.some((p) => p.trava), pendencias: todos.filter((p) => p.trava), avisos: todos.filter((p) => !p.trava), acertos, tamanhos, gravado: gravar && (acertos.length > 0 || tamanhos !== null) };
}
export const textoDosTamanhos = (t) => `tamanhos: P ${t.P} h · M ${t.M} ${t.M === 1 ? "dia" : "dias"} · G ${t.G} dias`;
export function textoDaConferencia(r) {
  const n = r.acertos.length;
  return [...r.pendencias.map((p) => `✗ ${linhaDoProblema(p)}`), ...r.avisos.map((p) => `! ${linhaDoProblema(p)}`),
    ...(n ? [r.gravado ? `✓ quem pediu preenchido com quem cadastrou, sem commit: ${r.acertos.map((a) => a.id).join(", ")}`
      : `→ dá para preencher quem pediu com quem cadastrou (${r.acertos.map((a) => a.id).join(", ")}): sabia planejamento conferir --gravar`] : []),
    ...(r.tamanhos ? [r.gravado ? `✓ ${textoDosTamanhos(r.tamanhos)}, sem commit: confira com a equipe` : `→ dá para passar os tamanhos a números (${textoDosTamanhos(r.tamanhos)}): sabia planejamento conferir --gravar`] : []),
    r.certo ? `✓ ${r.equipe}: o planejamento está pronto` : `${r.equipe}: ${r.pendencias.length === 1 ? "1 pendência" : `${r.pendencias.length} pendências`} no planejamento`].join("\n");
}
