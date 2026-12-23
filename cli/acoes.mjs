// O que o painel grava sem agente: as mudanças de situação da `sa-status.situacao` (impedir, liberar, cancelar,
// devolver ao backlog), a entrada na sprint, a ordem do backlog, o item novo (o cadastro comum) e as transições que
// são só a decisão de uma pessoa: a triagem do caso óbvio (aceitar, pedir informação, recusar, adiar), as aprovações
// (investir ou não no épico, o PRD, a ficha), assumir (o atendimento, a especificação do épico) e concluir (o
// atendimento, com a resposta; a fatia ou o bug com o MR mesclado). Cada uma grava o que o fluxo dono grava, no mesmo
// formato; o que produz conteúdo (pitch, PRD, ficha, plano, código) segue no agente. Do encerramento, o botão só
// registra a conclusão: o archive, a publicação e a worktree continuam na `sa-desenvolver.encerrar`.
// Cada ação altera os `.md` do projeto e vai num commit direto na branch base, com push, como o
// `fluxo/commit-na-branch-base.md`: só na branch base, com a árvore limpa, depois do pull.
// A página da review usa as mesmas regras em lote (`prepararLote`): a nova ordem do backlog e os cancelamentos entram
// no commit do Publicar dela.
import fs from "node:fs";
import { ID_FONTE, equipeDoCli, equipesDe, integracaoDe, mesmoId, nomeDoId, partesDoId, planDe, proximoId, siglaDe } from "./equipes.mjs";
import path from "node:path";
import { FORA_DA_EQUIPE, SEM_PERFIL, lerPerfil } from "./perfil.mjs";
import { conferente, porDe } from "./impedimentos.mjs";
import { remotoDoProjeto } from "./remoto.mjs";
import { celulas, semValor, lerMotivo, tabela, trabalhoDe, statusDoProjeto, lerTexto, comFimDeLinha, KANBAN_VAZIO, comTelas } from "./status.mjs";
import { celulaDeTags, conferirTags, normalizarTag, normalizarTags, tagsEmUso, textoDasPendentes, trocarTag } from "./tags.mjs";
import { itensDaRede, lerDepende, redeDe } from "./cronograma.mjs";
import { MAPA, viradaPresa } from "./mapa.mjs";
import { refazerMapa } from "./sincronia.mjs";
import { arquivosDosRequisitos, requisitosDaAcao } from "./requisitos.mjs";
import { lerRoadmap, releasesDosItens } from "./roadmap.mjs";

// as seis categorias da Sustentação (a série do id)
const CATEGORIAS = ["AT", "IM", "BD", "IN", "OP", "EX"];
const TERMINAIS = ["concluida", "concluido", "cancelada", "cancelado"], IMPEDIDOS = ["impedida", "impedido"];
const PRINCIPAL = { fatia: "desenvolvimento", bug: "desenvolvimento", "sustentação": "atendimento", "épico": "especificação" };
// o texto da pessoa vai para dentro de uma célula de tabela: sem barra vertical, sem quebra de linha e sem o
// separador das partes do motivo
const limpo = (x, max = 300) => String(x ?? "").replace(/[|\r\n]+/g, " ").replace(/ · /g, " - ").replace(/\s+/g, " ").trim().slice(0, max);
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const junta = (...partes) => partes.filter(Boolean).join(" · ");

// ---------- os documentos do item (ficha, pitch, PRD, registro): o pouco que as transições leem e gravam neles ----------

const achaDoc = (raiz, dir, id, PLAN) => { const d = path.join(raiz, PLAN, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => nomeDoId(f, id)).sort()[0] ?? null : null; };
/** Os caminhos dos documentos do item, pelo id: { ficha } (fatia e bug), { pitch, prd } (épico) ou { registro }
 *  (sustentação). O arquivo pode ainda não existir (o PRD, antes de investir). */
export function arquivosDoItem(raiz, item, PLAN = planDe(raiz)) {
  if (item.tipo === "épico") { const d = achaDoc(raiz, "epicos", item.id, PLAN); return d ? { pitch: `${PLAN}/epicos/${d}/pitch.md`, prd: `${PLAN}/epicos/${d}/prd.md` } : {}; }
  if (item.tipo === "sustentação") { const f = achaDoc(raiz, "sustentacao", item.id, PLAN); return f ? { registro: `${PLAN}/sustentacao/${f}` } : {}; }
  const f = achaDoc(raiz, "fatias", item.id, PLAN);
  return f ? { ficha: `${PLAN}/fatias/${f}` } : {};
}
const aprovadoDe = (t) => { const v = t.match(/^\*\*Aprovado:\*\*[ \t]*(.*)$/m)?.[1].trim(); return v && !semValor(v) ? v : null; };
// a linha Aprovado fica logo abaixo do título; nasce ali se o documento não a tem
const comAprovado = (t, valor) => (/^\*\*Aprovado:\*\*.*$/m.test(t) ? t.replace(/^\*\*Aprovado:\*\*.*$/m, () => `**Aprovado:** ${valor}`) : /^# .*$/m.test(t) ? t.replace(/^# .*$/m, (l) => `${l}\n\n**Aprovado:** ${valor}`) : `**Aprovado:** ${valor}\n\n${t}`);
/** O documento que guarda os comentários do item: a ficha (fatia e bug), o registro (sustentação) ou o pitch (épico). */
export const DOC_DOS_COMENTARIOS = { fatia: "ficha", bug: "ficha", "sustentação": "registro", "épico": "pitch" };
/** Os comentários do item, lidos da seção `## Comentários` do documento dele: um `### AAAA-MM-DD HH:MM · <usuario>`
 *  por comentário, com o texto embaixo. → [{ data, hora, usuario, texto }], na ordem do arquivo (o mais antigo primeiro). */
export function lerComentarios(texto) {
  const s = secaoDe(String(texto ?? ""), "Comentários"), out = [];
  if (!s) return out;
  for (const l of s.ls.slice(s.i + 1, s.j)) {
    const m = l.match(/^###\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+·\s+(.+?)\s*$/);
    if (m) out.push({ data: m[1], hora: m[2], usuario: m[3], linhas: [] });
    else out.at(-1)?.linhas.push(l);
  }
  return out.map(({ linhas, ...c }) => ({ ...c, texto: linhas.join("\n").trim() }));
}
// a data e a hora do comentário, no relógio da máquina de quem comenta
const dataHora = (d) => { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

const secaoDe = (t, titulo) => {
  const ls = t.split("\n"), i = ls.findIndex((l) => l.trim() === `## ${titulo}`);
  if (i < 0) return null;
  let j = i + 1;
  while (j < ls.length && !/^## /.test(ls[j])) j++;
  return { ls, i, j, texto: ls.slice(i + 1, j).join("\n").trim() };
};
// troca o corpo da seção (ela nasce no fim se falta)
const comSecao = (t, titulo, corpo) => {
  const s = secaoDe(t, titulo);
  if (!s) return `${t.replace(/\n*$/, "")}\n\n## ${titulo}\n${corpo}\n`;
  return [...s.ls.slice(0, s.i + 1), corpo, "", ...s.ls.slice(s.j)].join("\n");
};
// o Pai no cabeçalho da ficha (`**Tipo:** fatia · **Pai:** pab-ep-03`)
const comPai = (t, pai) => t.replace(/^\*\*Tipo:\*\*.*$/m, (l) => (/\*\*Pai:\*\*/.test(l) ? l.replace(/(\*\*Pai:\*\*\s*)[^·]*?(\s*·|$)/, (_, a, b) => `${a}${pai || "—"}${b}`)
  : pai ? l.replace(/^(\*\*Tipo:\*\*\s*[^·]*?)(\s*·.*)?$/, (_, a, b) => `${a} · **Pai:** ${pai}${b ?? ""}`) : l));
// quem fez cada etapa do item e quando, na `obs`: `cadastro | triagem | refinamento por <usuario> em AAAA-MM-DD`. A
// etapa refeita troca a anotação anterior: fica a última
export const comRastro = (obs, etapa, usuario, hoje) => junta(...(semValor(obs) ? [] : obs.split(" · ").filter((x) => !x.startsWith(`${etapa} por `))), `${etapa} por ${usuario} em ${hoje}`);
// a `obs` sem o `falta: <pergunta> · para <quem>` da triagem
const semFalta = (obs) => { const ps = semValor(obs) ? [] : obs.split(" · "), k = ps.findIndex((x) => /^falta:/.test(x)); if (k >= 0) ps.splice(k, /^para /.test(ps[k + 1] ?? "") ? 2 : 1); return ps.join(" · "); };

/** O trabalho com que o item entra na sprint, pela regra da `sa-planejamento.sprint` (passos `especificacao` e
 *  `previsao`); nulo se o item não entra. */
export function trabalhoNaSprint(item) {
  const fb = item.tipo === "fatia" || item.tipo === "bug";
  if (fb && item.status === "elegivel") return "desenvolvimento";
  if (fb && item.status === "aceita") return "especificação";
  if (item.tipo === "épico" && ["a-moldar", "em-especificacao"].includes(item.status)) return "especificação";
  if (item.tipo === "sustentação" && ["nova", "em-andamento"].includes(item.status)) return "atendimento";
  return null;
}

/** Edita a primeira tabela cujo cabeçalho começa com `coluna`: `fn` recebe as linhas como objetos (pelo nome da
 *  coluna) e pode alterá-las ou devolver outra lista. Só a linha que mudou é reescrita; as outras ficam como estão.
 *  `novas` ({ coluna: [depois de qual, na ordem de preferência] }) acrescenta a coluna que a tabela antiga não tem, só quando alguma linha a preenche:
 *  aí o cabeçalho, o separador e todas as linhas ganham a célula. */
// as colunas que o backlog antigo não tem entram na primeira gravação que as usa, cada uma depois da dela
export const COLUNAS_NOVAS = { novas: { release: ["pai"], "depende de": ["release", "pai"], tags: ["ib"] } };

export function editarTabela(texto, coluna, fn, { novas: colunasNovas = {} } = {}) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) throw new Error(`tabela ${coluna} não encontrada`);
  const cab = celulas(ls[i]);
  let j = i + 2;
  while (j < ls.length && ls[j].trim().startsWith("|")) j++;
  const linhas = ls.slice(i + 2, j).map((l) => { const o = Object.fromEntries(celulas(l).map((v, k) => [cab[k], v])); return Object.defineProperties(o, { _texto: { value: l }, _antes: { value: JSON.stringify(o) } }); });
  const novas = fn(linhas, cab) ?? linhas;
  const faltam = Object.keys(colunasNovas).filter((c) => !cab.includes(c) && novas.some((o) => o[c]));
  if (faltam.length) {
    const nova = [...cab];
    for (const c of faltam) { const k = nova.indexOf(colunasNovas[c].find((x) => nova.includes(x))); nova.splice(k < 0 ? nova.length : k + 1, 0, c); }
    return [...ls.slice(0, i), `| ${nova.join(" | ")} |`, `|${nova.map(() => "---").join("|")}|`, ...novas.map((o) => `| ${nova.map((c) => o[c] ?? "").join(" | ")} |`), ...ls.slice(j)].join("\n");
  }
  const escrita = novas.map((o) => (o._texto && JSON.stringify(o) === o._antes ? o._texto : `| ${cab.map((c) => o[c] ?? "").join(" | ")} |`));
  return [...ls.slice(0, i + 2), ...escrita, ...ls.slice(j)].join("\n");
}

/** Os itens das releases passam das listas `### Itens` do roadmap.md para a coluna `release` do backlog.md (a fatia sem
 *  release própria recebe a do épico), e as listas e o campo Tags saem do roadmap. O que a lista cita e o backlog não tem
 *  fica nela. Puro, para o `sabia atualizar`. → { roadmap, backlog, por: [{ release, ids }], tags: [{ release, tags }],
 *  ficou: [ids e textos] } ou nulo quando não há o que passar. */
export function releasesParaColuna(roadmap, backlog) {
  const lido = lerRoadmap(roadmap), tags = lido.releases.filter((r) => r.tags.length).map((r) => ({ release: r.release, tags: r.tags }));
  // as listas como estão escritas: a da release com sub-releases o `lerRoadmap` esvazia, e ela não pode sumir daqui
  const temLista = /^### itens\s*$/im.test(roadmap), temTags = /^\|\s*tags\s*\|/im.test(roadmap);
  if (lido.formato !== "novo" || (!temLista && !temTags)) return null;
  const linhas = tabela(backlog, "id"), { de } = releasesDosItens(lido, linhas.map((l) => ({ id: l.id, pai: semValor(l.pai) ? null : l.pai, release: semValor(l.release) ? null : l.release })));
  const mudam = new Map(linhas.filter((l) => semValor(l.release) && de.has(l.id.toLowerCase())).map((l) => [l.id, de.get(l.id.toLowerCase())]));
  const novo = mudam.size ? editarTabela(backlog, "id", (ls) => { for (const l of ls) if (mudam.has(l.id)) l.release = mudam.get(l.id); }, COLUNAS_NOVAS) : backlog;
  const passou = new Set(tabela(novo, "id").filter((l) => !semValor(l.release)).map((l) => l.id.toLowerCase())), ficou = [], out = [];
  let lista = null;
  const fecha = () => { if (lista?.resto.length) out.push(lista.titulo, ...lista.resto, ""); lista = null; };
  for (const l of roadmap.split("\n")) {
    if (/^### itens\s*$/i.test(l)) { fecha(); lista = { titulo: l, resto: [] }; continue; }
    if (lista && /^#{1,3} /.test(l)) fecha();
    if (lista) { if (l.trim()) { const id = l.replace(/^\s*[-*]\s+/, "").split(/\s/)[0].replace(/[`*]/g, ""); if (!passou.has(id.toLowerCase())) { lista.resto.push(l); ficou.push(l.replace(/^\s*[-*]\s+/, "").trim()); } } continue; }
    if (/^\|\s*tags\s*\|/i.test(l)) continue;
    out.push(l);
  }
  fecha();
  const por = lido.releases.map((r) => ({ release: r.release, ids: [...mudam].filter(([, x]) => x === r.release).map(([id]) => id) })).filter((x) => x.ids.length);
  return { roadmap: out.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\n*$/, "\n"), backlog: novo, por, tags, ficou };
}

/** Quem está no quadro: o `usuario` do perfil desta máquina (`.sabia/local/perfil.json`), procurado no `equipe.json`.
 *  Nulo sem o perfil ou fora da equipe: o quadro fica só leitura. */
export function usuarioDaMaquina(raiz, exec, equipe = null) { return identidade(raiz, equipe).usuario; }

/** A busca de quem está no quadro, com o que ela leu: → { usuario, motivo }. O `motivo` diz por que ninguém foi
 *  achado (sem o perfil, o perfil inválido, o equipe.json ilegível ou sem o usuário), para a pessoa corrigir. */
export function identidade(raiz, equipe = null) {
  let perfil;
  try { perfil = lerPerfil(raiz); } catch (e) { return { usuario: null, motivo: e.message }; }
  if (!perfil) return { usuario: null, motivo: SEM_PERFIL };
  const f = path.join(raiz, planDe(raiz, { equipe }), "equipe.json");
  let todos = [];
  try { todos = JSON.parse(lerTexto(f).replace(/^\uFEFF/, "")).membros; if (!Array.isArray(todos)) throw new Error("sem a lista membros"); }
  catch (e) { return { usuario: null, motivo: fs.existsSync(f) ? `${FORA_DA_EQUIPE}: o arquivo não pôde ser lido (${e.message})` : FORA_DA_EQUIPE }; }
  const m = todos.find((x) => x.usuario === perfil.usuario);
  if (m && m.ativo !== false) return { usuario: { usuario: m.usuario, nome: m.nome, produto: m.produto === true, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true }, motivo: null };
  return { usuario: null, motivo: `${FORA_DA_EQUIPE}: ${perfil.usuario} ${m ? "está nele com ativo: false" : "não está nele"}` };
}

/** O quadro só grava na branch base da equipe (`equipes[].branch_base` do agentes.json), com a árvore limpa. */
export function podeGravar(raiz, exec, usuario, equipe = null) {
  if (!usuario) return { ok: false, motivo: identidade(raiz, equipe).motivo ?? FORA_DA_EQUIPE };
  const git = (...a) => exec("git", ["-C", raiz, ...a]);
  const atual = git("rev-parse", "--abbrev-ref", "HEAD");
  if (atual.status !== 0) return { ok: false, motivo: "a pasta não é um repositório git" };
  const eq = equipeDoCli(raiz, { equipe }), base = eq?.branch_base ?? null;  // sem agentes.json, vale a branch atual
  if (base && atual.stdout.trim() !== base) return { ok: false, motivo: `o projeto está na branch ${atual.stdout.trim()}; o quadro ${eq.sigla ? `da equipe ${eq.sigla} ` : ""}grava só na ${base}` };
  if (git("status", "--porcelain").stdout.trim()) return { ok: false, motivo: "há alteração pendente no projeto: faça o commit ou desfaça antes" };
  return { ok: true, motivo: null };
}

/** Traz a branch base do remoto antes de gravar, como o Atualizar do `fluxo/commit-na-branch-base.md`: `git pull
 *  --rebase` avança a base e põe em cima do remoto o commit local que ficou sem publicar, sem commit de merge. O que
 *  não fecha sozinho (conflito) é desfeito com `git rebase --abort`, e a branch base fica como estava. Com a branch de
 *  `integracao`, o merge dela que ainda não foi publicado nunca passa pelo rebase, que o desfaria com cópias dos commits
 *  das outras equipes: sem nada novo no remoto, a base fica como está; com o remoto à frente, recusa. */
export function atualizarBase(git, falha, integracao = null) {
  if (integracao) {
    const fetch = git("fetch", "--quiet");
    if (fetch.status !== 0) throw new Error(`git fetch: ${falha(fetch)}`);
    if (git("rev-list", "--merges", "@{upstream}..HEAD").stdout.trim()) {
      if (git("rev-list", "--count", "HEAD..@{upstream}").stdout.trim() === "0") return;
      throw new Error(`há um merge ainda não publicado na branch base, e o remoto andou: refaça o merge da ${integracao} sobre o remoto e publique antes de gravar`);
    }
  }
  const pull = git("pull", "--rebase");
  if (pull.status === 0) return;
  git("rebase", "--abort");
  throw new Error(`git pull --rebase: ${falha(pull)}`);
}

/** Prepara a mudança: lê o projeto, confere a regra e devolve { arquivos: {caminho: texto}, remover: [pastas],
 *  commit, avisos }. Não grava nada. `agora` é parâmetro para o teste. `textos` (caminho → texto) vale no lugar do
 *  arquivo do disco: é como o lote encadeia as ações, cada uma sobre o que a anterior deixou. */
export function preparar(raiz, acao, { usuario, agora = new Date(), textos = {}, mesclados = null, memo = null, equipe = null, exec }) {
  // a pasta da equipe: tudo o que a ação lê e grava fica nela
  const PLAN = memo ? (memo["#plan"] ??= planDe(raiz, { equipe })) : planDe(raiz, { equipe }), BACKLOG = `${PLAN}/backlog.md`;
  // `memo` guarda o que já foi lido, para a sonda de muitos itens seguidos (`transicoesDe`) não reler o projeto
  const hoje = agora.toISOString().slice(0, 10), doDisco = (rel) => (memo ? (memo[rel] ??= lerTexto(path.join(raiz, rel))) : lerTexto(path.join(raiz, rel)));
  const ler = (rel) => textos[rel] ?? doDisco(rel);
  if (!fs.existsSync(path.join(raiz, BACKLOG))) throw new Error(`${BACKLOG} não existe`);
  let backlog = ler(BACKLOG);
  const itens = memo && textos[BACKLOG] === undefined ? (memo["#itens"] ??= tabela(backlog, "id")) : tabela(backlog, "id");
  const ROADMAP = `${PLAN}/roadmap.md`, roadmapTexto = () => (fs.existsSync(path.join(raiz, ROADMAP)) ? ler(ROADMAP) : null);
  const emUso = () => tagsEmUso(itens);
  // a release que um item pode levar: a que existe no roadmap.md e não tem sub-releases (nela, o item vai numa sub)
  const releaseValida = (nome) => {
    const rs = roadmapTexto() == null ? [] : lerRoadmap(roadmapTexto()).releases, r = rs.find((x) => x.release.toLowerCase() === nome.toLowerCase()), subs = r ? rs.filter((x) => x.dentro_de === r.release) : [];
    if (!r) throw new Error(`a release ${nome} não existe no roadmap.md`);
    if (subs.length) throw new Error(`a ${r.release} tem sub-releases: escolha ${subs.map((x) => x.release).join(" ou ")}`);
    return r.release;
  };
  const releaseDe = (id) => (roadmapTexto() == null ? null : releasesDosItens(lerRoadmap(roadmapTexto()), itens.map((l) => ({ id: l.id, pai: l.pai || null, release: semValor(l.release) ? null : l.release }))).de.get(id.toLowerCase()) ?? null);
  // a sonda: confere só o que vale antes de a pessoa informar algo (quem pode, o status, os documentos) e não prepara nada
  const sonda = acao.sonda === true, SONDA = { sonda: true };
  // reordenar: os itens citados trocam de lugar entre as posições que já ocupam; o que não foi citado fica onde está
  if (acao.tipo === "reordenar") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    if (!usuario.produto) throw new Error("isso é de quem tem produto");
    const ids = (Array.isArray(acao.ids) ? acao.ids : []).map((id) => itens.find((l) => mesmoId(l.id, id))?.id ?? id), fora = ids.find((id) => !itens.some((l) => l.id === id));
    if (fora) throw new Error(`${fora} não está no backlog`);
    if (new Set(ids).size !== ids.length) throw new Error("a nova ordem repete item");
    const nova = editarTabela(backlog, "id", (ls) => { const out = [...ls], pos = ls.flatMap((l, k) => (ids.includes(l.id) ? [k] : [])); pos.forEach((k, n) => { out[k] = ls.find((l) => l.id === ids[n]); }); return out; });
    if (nova === backlog) throw new Error("nada mudou");
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: "backlog: ordem", avisos: [] };
  }
  // criar: o cadastro comum (fluxo/cadastro.md) sem agente — o próximo id da série, a linha no fim do backlog e o corpo
  // mínimo (a ficha curta da fatia e do bug, o registro da sustentação; o épico é só a linha). Quem é da equipe cria
  if (acao.tipo === "criar") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    const tipo = acao.item, titulo = limpo(acao.titulo, 120), pedido = limpo(acao.pedido, 600);
    if (!["fatia", "bug", "épico", "sustentação"].includes(tipo)) throw new Error("escolha o tipo: fatia, bug, épico ou sustentação");
    if (!titulo) throw new Error("dê um título ao item");
    if (tipo !== "épico" && !pedido) throw new Error("descreva o pedido");
    const serie = tipo === "épico" ? "EP" : tipo === "sustentação" ? String(acao.categoria ?? "") : "FT";
    if (tipo === "sustentação" && !CATEGORIAS.includes(serie)) throw new Error(`a categoria da sustentação é uma de ${CATEGORIAS.join(", ")}`);
    // quem pediu vira o relator (fluxo/cadastro.md): vazio é quem cadastra; senão um usuario do equipe.json ou `externo: <área ou nome>`
    const quem = limpo(acao.quem, 80), ext = quem.match(/^externo\s*:\s*(.*)$/i);
    let relator = usuario.usuario;
    if (ext) { if (!ext[1].trim()) throw new Error("diga de onde vem o pedido externo: externo: <área ou nome>"); relator = `externo: ${ext[1].trim()}`; }
    else if (quem && quem !== usuario.usuario) {
      let membros = [];
      try { membros = JSON.parse(lerTexto(path.join(raiz, PLAN, "equipe.json"))).membros.filter((m) => m.ativo !== false).map((m) => m.usuario); } catch { /* sem equipe.json, ninguém mais é da equipe */ }
      if (!membros.includes(quem)) throw new Error(`${quem} não é da equipe: quem pediu é um usuario do equipe.json ou externo: <área ou nome>`);
      relator = quem;
    }
    // os campos opcionais: o nº no EWM, o épico pai (fatia e bug, só épico aberto), o item de origem, o prazo da sustentação
    // o id digitado vale sem contar maiúscula: vira o id como está no backlog
    const doBacklog = (x) => (x ? itens.find((l) => mesmoId(l.id, x))?.id ?? x : x);
    const ib = limpo(acao.ib, 20), pai = doBacklog(limpo(acao.pai, 20)), origem = doBacklog(limpo(acao.origem, 20)), prazo = limpo(acao.prazo, 10);
    if (ib && !/^\d{1,12}$/.test(ib)) throw new Error("o nº no EWM (IB) é só o número");
    const mesmoIb = ib && itens.find((l) => l.ib === ib && !TERMINAIS.includes(l.status));
    if (mesmoIb) throw new Error(`o IB ${ib} já está no ${mesmoIb.id}, aberto: é o mesmo item?`);
    if (pai) {
      if (tipo !== "fatia" && tipo !== "bug") throw new Error("só fatia e bug têm épico pai");
      const ep = itens.find((l) => l.id === pai);
      if (!ep || ep.tipo !== "épico") throw new Error(`${pai} não é um épico do backlog`);
      if (TERMINAIS.includes(ep.status)) throw new Error(`o épico ${pai} está ${ep.status}: o pai é um épico aberto`);
    }
    if (origem && !itens.some((l) => l.id === origem)) throw new Error(`${origem} não está no backlog`);
    if (prazo && (tipo !== "sustentação" || !ehData(prazo))) throw new Error(tipo !== "sustentação" ? "só a sustentação tem prazo" : "o prazo é uma data (AAAA-MM-DD)");
    // urgente: prioridade `crítica`, com o porquê na obs. Quem tem produto grava direto; quem não tem deixa o pedido
    // marcado na obs e a triagem decide (a crítica só se grava com o sim de quem tem produto)
    const urgente = acao.urgente === true, porque = limpo(acao.porque, 200);
    if (urgente && tipo === "épico") throw new Error("o épico não é urgente: a urgência é de fatia, bug ou sustentação");
    if (urgente && !porque) throw new Error("diga por que é urgente");
    const marca = !urgente ? "" : usuario.produto ? `urgente: ${porque}` : `pedido como urgente por ${usuario.usuario}: ${porque}`;
    // o próximo id da série, contando os cancelados, com a sigla da equipe
    const eqId = equipeDoCli(raiz, { equipe });
    const id = proximoId(itens.map((l) => l.id), serie, eqId ? { sigla: eqId.sigla, ids_com_sigla: siglaDe(raiz).ids_com_sigla } : siglaDe(raiz));
    const slug = titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-") || "item";
    const obs = comRastro(junta(origem && `origem ${origem}`, marca), "cadastro", usuario.usuario, hoje);
    // as tags: a nova parecida com uma já gravada só entra confirmada (tags_novas_confirmadas)
    const conf = conferirTags(acao.tags, emUso(), acao.tags_novas_confirmadas);
    if (conf.pendentes.length) throw new Error(textoDasPendentes(conf.pendentes));
    // a fatia e o bug com pai nascem na release do épico
    const nova = editarTabela(backlog, "id", (ls) => [...ls, { id, "título": titulo, tipo, status: tipo === "épico" ? "a-moldar" : "nova", prioridade: urgente && usuario.produto ? "crítica" : "", pai, release: (pai && releaseDe(pai)) || "", relator, ib, tags: celulaDeTags(conf.tags), obs, entrou_em: hoje }], COLUNAS_NOVAS);
    const arquivos = { [BACKLOG]: nova }, esperado = limpo(acao.esperado, 300), passos = limpo(acao.passos, 300), deOnde = limpo(acao.origem_pedido, 120);
    if (tipo !== "bug" && (esperado || passos)) throw new Error("esperado e passos são do bug");
    if (tipo !== "sustentação" && deOnde) throw new Error("a origem do pedido é da sustentação");
    const cabFicha = (t) => `**Tipo:** ${t}${pai ? ` · **Pai:** ${pai}` : ""}`;
    if (tipo === "fatia") arquivos[`${PLAN}/fatias/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n${cabFicha("fatia")}\n\n## Pedido\n${pedido}\n**Quem pediu:** ${relator}\n`;
    else if (tipo === "bug") arquivos[`${PLAN}/fatias/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n${cabFicha("bug")}\n\n## Pedido\n**Passos:** ${passos || "—"} · **Atual:** ${pedido} · **Esperado:** ${esperado || "—"} · **Reproduzido:** detalhe insuficiente · **Quem pediu:** ${relator}\n`;
    else if (tipo === "sustentação") arquivos[`${PLAN}/sustentacao/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n**Categoria:** ${serie} · **Origem:** ${deOnde || "—"} · **Pedido por:** ${relator} · **Prazo:** ${prazo || "—"} · **Responsável:** —\n\n## Pedido\n${pedido}\n\n## Critério de pronto\n\n## Atividade\n\n## Resposta\n\n## Horas\n| Data | Horas |\n|---|---|\n`;
    for (const f of Object.keys(arquivos)) if (f !== BACKLOG && fs.existsSync(path.join(raiz, f))) throw new Error(`${f} já existe`);
    const aviso = tipo === "sustentação" ? `${id} já está na fila da sa-atender` : tipo === "épico" ? `${id} entra a moldar: o pitch é da sa-refinar.moldar` : `${id} entra como nova: a triagem é da sa-triar`;
    const avisoUrg = !urgente ? [] : usuario.produto ? [`${id} entra urgente (prioridade crítica): a política do acordos.json deixa puxar acima do WIP`] : [`${id} entra pedido como urgente: quem tem produto confirma na triagem`];
    return { arquivos, remover: [], commit: `backlog: cadastro ${id}`, avisos: [aviso, ...avisoUrg], id };
  }
  // juntar tags: a tag `de` vira `para` em todos os itens, num commit só. Qualquer pessoa da equipe
  if (acao.tipo === "juntar-tags") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    const de = normalizarTag(acao.de), para = normalizarTag(acao.para);
    if (!de || !para) throw new Error("diga a tag que sai e a que fica");
    if (de === para) throw new Error("as duas tags são a mesma");
    if (!emUso().some((x) => x.tag === de)) throw new Error(`nenhum item usa a tag ${de}`);
    if (sonda) return SONDA;
    const n = itens.filter((l) => normalizarTags(l.tags).includes(de)).length;
    const nova = editarTabela(backlog, "id", (ls) => { for (const l of ls) if (normalizarTags(l.tags).includes(de)) l.tags = celulaDeTags(trocarTag(l.tags, de, para)); }, COLUNAS_NOVAS);
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: `backlog: tags ${de} → ${para}`, avisos: [`${n} ${n === 1 ? "item trocou" : "itens trocaram"} ${de} por ${para}`] };
  }
  const item = itens.find((l) => mesmoId(l.id, acao.id));
  if (!item) throw new Error(`${acao.id ?? "o item"} não está no backlog`);
  // etiquetar: as tags do item (a lista inteira, no lugar da que havia). Qualquer pessoa da equipe, item não terminal
  if (acao.tipo === "etiquetar") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    if (TERMINAIS.includes(item.status)) throw new Error(`${item.id} está ${item.status}`);
    if (sonda) return SONDA;
    const conf = conferirTags(acao.tags, emUso(), acao.confirmadas);
    if (conf.pendentes.length) throw new Error(textoDasPendentes(conf.pendentes));
    const nova = editarTabela(backlog, "id", (ls) => { ls.find((l) => l.id === item.id).tags = celulaDeTags(conf.tags); }, COLUNAS_NOVAS);
    if (nova === backlog || celulaDeTags(conf.tags) === celulaDeTags(item.tags)) throw new Error("nada mudou");
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: `backlog: tags ${item.id}`, avisos: [] };
  }
  // release: a entrega em que o item vai sair (vazia = sem release). De quem tem produto. As fatias e os bugs abertos do
  // épico que estavam na mesma release vão junto
  if (acao.tipo === "release") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    if (!usuario.produto) throw new Error("isso é de quem tem produto");
    if (TERMINAIS.includes(item.status)) throw new Error(`${item.id} está ${item.status}`);
    if (roadmapTexto() == null) throw new Error("o roadmap.md não existe: a sa-planejamento.inicial cria as releases");
    if (sonda) return SONDA;
    const antes = releaseDe(item.id), para = limpo(acao.release, 60) ? releaseValida(limpo(acao.release, 60)) : "";
    if ((antes ?? "") === para) throw new Error("nada mudou");
    if (!para && !semValor(item.pai) && releaseDe(item.pai)) throw new Error(`a release vem do épico ${item.pai}: escolha outra, ou tire a do épico`);
    const juntos = item.tipo === "épico" ? itens.filter((l) => l.pai && mesmoId(l.pai, item.id) && !TERMINAIS.includes(l.status) && releaseDe(l.id) === antes).map((l) => l.id) : [];
    // a fatia concluída do épico fica onde foi entregue: grava a release dela antes de a do épico mudar
    const ficam = item.tipo === "épico" && antes ? itens.filter((l) => l.pai && mesmoId(l.pai, item.id) && semValor(l.release) && !juntos.includes(l.id) && releaseDe(l.id) === antes).map((l) => l.id) : [];
    const nova = editarTabela(backlog, "id", (ls) => { for (const l of ls) if (l.id === item.id || juntos.includes(l.id)) l.release = para; else if (ficam.includes(l.id)) l.release = antes; }, COLUNAS_NOVAS);
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: `backlog: ${item.id} ${para ? `na release ${para}` : "sem release"}`, avisos: juntos.length ? [`${juntos.join(", ")} ${juntos.length === 1 ? "foi" : "foram"} junto`] : [] };
  }
  // depende: quem precisa terminar antes deste item (a lista inteira, no lugar da que havia). De quem tem produto ou
  // especifica; o ciclo e o id que não existe são recusados
  if (acao.tipo === "depende") {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    if (!usuario.produto && !usuario.especificador) throw new Error("isso é de quem tem produto ou especifica");
    if (TERMINAIS.includes(item.status)) throw new Error(`${item.id} está ${item.status}`);
    if (item.tipo === "sustentação") throw new Error("a sustentação não tem precedência");
    if (sonda) return SONDA;
    const antes = redeDe(itensDaRede(itens)).erros.map((e) => e.texto), ids = [...new Set(lerDepende(limpo(acao.depende, 400)).map((x) => itens.find((l) => mesmoId(l.id, x))?.id ?? x))];
    if (ids.join() === lerDepende(item["depende de"]).join()) throw new Error("nada mudou");
    const erro = redeDe(itensDaRede(itens.map((l) => (l.id === item.id ? { ...l, "depende de": ids.join(", ") } : l)))).erros.find((e) => (e.ciclo ? !antes.some((x) => x.startsWith("ciclo")) || e.ciclo.includes(item.id) : e.id === item.id));
    if (erro) throw new Error(erro.texto);
    const nova = editarTabela(backlog, "id", (ls) => { ls.find((l) => l.id === item.id)["depende de"] = ids.join(", "); }, COLUNAS_NOVAS);
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: `backlog: ${item.id} ${ids.length ? `depende de ${ids.join(", ")}` : "sem precedência"}`, avisos: fs.existsSync(path.join(raiz, PLAN, "cronograma.md")) ? ["confira o cronograma: npx sabia cronograma --refazer"] : [] };
  }
  // o ciclo onde a tarefa grava: a sprint aberta (scrum) ou o kanban.md (kanban)
  const sprint = (memo ? (memo["#sprints"] ??= trabalhoDe(raiz, hoje, PLAN)) : trabalhoDe(raiz, hoje, PLAN))[0] ?? null, linhas = (sprint?.itens ?? []).filter((x) => x.Item === item.id), abertas = linhas.filter((x) => !ehData(x.concluida_em));
  const terminal = TERMINAIS.includes(item.status), impedido = IMPEDIDOS.includes(item.status), epico = item.tipo === "épico";
  const fb = item.tipo === "fatia" || item.tipo === "bug", sustentacao = item.tipo === "sustentação";
  // quem pode: produto, ou o responsável da tarefa em curso (sem tarefa em curso, o do item)
  const emCurso = linhas.find((x) => ehData(x.iniciada_em) && !ehData(x.concluida_em) && !semValor(x["Responsável"]))?.["Responsável"] ?? (semValor(item["responsável"]) ? null : item["responsável"]);
  const exige = (soProduto) => {
    if (!usuario) throw new Error(FORA_DA_EQUIPE);
    if (usuario.produto || (!soProduto && emCurso === usuario.usuario)) return;
    throw new Error(soProduto ? "isso é de quem tem produto" : `isso é de quem tem produto${emCurso ? ` ou de ${emCurso}` : ""}`);
  };
  const daEquipe = () => { if (!usuario) throw new Error(FORA_DA_EQUIPE); };
  const soCom = (papel, nome = papel) => { daEquipe(); if (usuario[papel] !== true && !(papel === "especificador" && usuario.produto === true)) throw new Error(`isso é de quem ${nome}`); };
  // a triagem (o item ainda `nova`) é de qualquer pessoa da equipe, como na sa-triar
  const triagem = item.status === "nova";
  const naLinha = (fn) => { backlog = editarTabela(backlog, "id", (ls) => { fn(ls.find((l) => l.id === item.id), ls); }); };
  const comObs = (l, texto) => { l.obs = junta(semValor(l.obs) ? "" : l.obs, texto); };
  const out = { arquivos: {}, remover: [], commit: "", avisos: [] };
  // a última fatia aberta do épico fecha o épico, como a sa-desenvolver.encerrar e a sa-refinar.ajustar
  const fecharEpico = (ls, data = hoje) => {
    const pai = item.pai && ls.find((l) => l.id === item.pai);
    if (!pai || pai.status !== "fatiado") return;
    const irmas = ls.filter((l) => l.pai === pai.id);
    if (irmas.some((l) => !TERMINAIS.includes(l.status))) return;
    if (irmas.some((l) => l.status === "concluida")) { pai.status = "concluido"; pai.concluida_em = data; }
    else { pai.status = "cancelado"; pai.motivo = junta("fatias canceladas", `desde ${hoje}`); }
    out.avisos.push(`o épico ${pai.id} ficou ${pai.status}`);
  };
  // os documentos do item: o texto (nulo se o arquivo não existe) e a gravação
  const docs = arquivosDoItem(raiz, item, PLAN);
  const doc = (k) => (docs[k] && (textos[docs[k]] !== undefined || fs.existsSync(path.join(raiz, docs[k]))) ? ler(docs[k]) : null);
  const gravaDoc = (k, texto) => { out.arquivos[docs[k]] = texto; };
  // a tarefa do item na sprint aberta ou no kanban.md, pela regra do template sa-planejamento/sprint.md: a linha aberta
  // do trabalho (nasce se falta) passa por `fn`; sem sprint aberta, a tarefa segue sem datas. O kanban.md nasce vazio
  const lerCiclo = () => out.arquivos[sprint.arquivo] ?? (sprint.kanban && !fs.existsSync(path.join(raiz, sprint.arquivo)) && textos[sprint.arquivo] === undefined ? KANBAN_VAZIO : ler(sprint.arquivo));
  const naTarefa = (trabalho, fn, nasce = true) => {
    if (!sprint?.aberta) return;
    const antes = lerCiclo(), original = antes;
    const nova = editarTabela(antes, "Item", (ls) => {
      let l = ls.find((x) => x.Item === item.id && x.Trabalho === trabalho && !ehData(x.concluida_em));
      if (!l && !nasce) return ls;
      if (!l) { l = { Item: item.id, Trabalho: trabalho, "Responsável": "—", Tarefas: "", iniciada_em: "", concluida_em: "" }; ls = [...ls, l]; }
      fn(l);
      return ls;
    });
    if (nova !== original) out.arquivos[sprint.arquivo] = nova;
  };
  const pitchSemDecisao = () => { const p = epico && item.status === "a-moldar" ? doc("pitch") : null; return p !== null && !secaoDe(p, "Decisão")?.texto ? p : null; };
  // não investir: a decisão de investimento negativa, no pitch e na linha do épico (sa-refinar.moldar, passo decisao)
  const naoInvestir = (pitch, motivo) => {
    gravaDoc("pitch", comSecao(comAprovado(pitch, `${usuario.usuario} · ${hoje}`), "Decisão", `Decisão: cancelar · ${motivo}`));
    naLinha((l) => { l.status = "cancelado"; l.motivo = junta(`não investir: ${motivo}`, `desde ${hoje}`); });
    out.commit = `${item.id} cancelar`;
  };

  if (acao.tipo === "impedir") {
    if (triagem) daEquipe(); else exige(false);
    if (terminal || impedido) throw new Error(`${item.id} está ${item.status}`);
    if (sonda) return SONDA;
    const motivo = limpo(acao.motivo), partes = porDe(limpo(acao.por, 1000)), ate = acao.ate || null;
    if (!motivo) throw new Error("diga o motivo do impedimento");
    if (ate && (!ehData(ate) || ate < hoje)) throw new Error("a data \"até\" precisa ser de hoje em diante");
    // o item que impede existe, na equipe da sigla dele (a outra equipe, no remoto): o id entra como está no backlog
    if (partes.some((x) => x.id)) {
      const equipes = equipesDe(raiz), c = conferente({ backlog: itens, equipe: equipeDoCli(raiz, { equipe, ...(exec ? { exec } : {}) }), equipes, remoto: equipes.length > 1 ? remotoDoProjeto(raiz, exec) : null });
      for (const x of partes.filter((y) => y.id)) {
        const r = c.situacao(x.id);
        if (mesmoId(r.id, item.id)) throw new Error(`${item.id} não impede a si mesmo`);
        if (r.situacao === "nao-achado") throw new Error(`${r.id}: ${r.motivo}`);
        if (r.situacao === "resolvido" || r.situacao === "cancelado") throw new Error(`${r.id} está ${r.status}: não impede mais`);
        if (r.situacao === "sem-conferir") out.avisos.push(`não deu para conferir ${r.id} (${r.motivo.split(":")[0]}): confira com a equipe ${r.equipe}`);
        x.texto = r.id;
      }
    }
    const por = [...new Set(partes.map((x) => x.texto))].join(", ");
    if (por.length > 200) throw new Error("quem impede passa de 200 caracteres: deixe só os itens e as áreas");
    // quem impede é obrigatório, como na sa-status.situacao; só o "agora não" da triagem (o adiamento, com a data) o dispensa
    if (!por && !(triagem && ate)) throw new Error(triagem ? "diga quem impede ou, para adiar, até quando" : "diga quem impede (área, pessoa ou item)");
    naLinha((l) => { l.motivo = junta(motivo, por && `por ${por}`, `desde ${hoje}`, ate && `até ${ate}`, `de ${l.status}`); l.status = epico ? "impedido" : "impedida"; if (triagem && !por) l.obs = comRastro(l.obs, "triagem", usuario.usuario, hoje); });
    out.commit = triagem && !por ? `backlog: triagem ${item.id}` : `${item.id} impedir`;
    if (item.status === "em-andamento") out.avisos.push(item.tipo === "sustentação" ? "anote o impedimento na Atividade do registro" : "branch, MR e tarefa do EWM ficam como estão; anote o impedimento no Retomar do status.md");
  } else if (acao.tipo === "liberar") {
    exige(false);
    if (!impedido) throw new Error(`${item.id} não está impedido`);
    if (sonda) return SONDA;
    const m = lerMotivo(item.motivo);
    if (!m?.de) throw new Error(`o motivo de ${item.id} não diz o status anterior ("de <status>"): libere pela sa-status.situacao`);
    naLinha((l) => { l.status = m.de; l.motivo = ""; comObs(l, `impedida ${m.desde ?? "?"} a ${hoje}${m.texto ? `: ${m.texto}` : ""}`); });
    out.commit = `${item.id} liberar`;
  } else if (acao.tipo === "cancelar") {
    if (triagem) daEquipe(); else exige(false);
    if (terminal) throw new Error(`${item.id} está ${item.status}`);
    if (sonda) return SONDA;
    // na triagem, o duplicado diz de quem (`duplicada de <id>`)
    const dup0 = String(acao.duplicada ?? "").trim(), dup = itens.find((l) => mesmoId(l.id, dup0))?.id ?? dup0;
    if (dup && (dup === item.id || !itens.some((l) => l.id === dup))) throw new Error(`${dup} não serve de original: não está no backlog`);
    const motivo = dup ? `duplicada de ${dup}` : limpo(acao.motivo);
    if (!motivo) throw new Error("diga o motivo do cancelamento");
    if (epico && itens.some((l) => l.pai === item.id && !TERMINAIS.includes(l.status))) throw new Error(`${item.id} tem fatias abertas: cancele o épico pela sa-refinar.ajustar`);
    // o épico a moldar com o pitch sem decisão: cancelar é não investir, e a decisão vai também ao pitch
    const pitch = usuario.produto ? pitchSemDecisao() : null;
    if (pitch !== null) naoInvestir(pitch, motivo);
    else naLinha((l, ls) => { l.status = epico ? "cancelado" : "cancelada"; l.motivo = junta(motivo, `desde ${hoje}`); fecharEpico(ls); });
    if (triagem) naLinha((l) => { l.obs = comRastro(l.obs, "triagem", usuario.usuario, hoje); });
    // a sustentação cancelada diz o porquê na Resposta do registro
    if (sustentacao && doc("registro") !== null) gravaDoc("registro", comSecao(doc("registro"), "Resposta", `cancelado: ${motivo}`));
    // a pasta da spec sai da branch base, para não valer como vigente nem prender artefato
    for (const base of [".kiro/specs", "openspec/changes"]) {
      const dir = path.join(raiz, base);
      if (!epico && fs.existsSync(dir)) for (const d of fs.readdirSync(dir)) if (nomeDoId(d, item.id)) out.remover.push(path.join(base, d));
    }
    out.commit = triagem ? `backlog: triagem ${item.id}` : `${item.id} cancelar`;
    if (item.status === "em-andamento" || lerMotivo(item.motivo)?.de === "em-andamento") out.avisos.push("feche o MR, apague a branch remota e remova a worktree; com ELM, cancele a tarefa pela sa-elm.finalizar");
  } else if (acao.tipo === "para-sprint") {
    if (sprint?.kanban) throw new Error("a equipe está no modo kanban: não há sprint");
    exige(true);
    if (!sprint?.aberta) throw new Error("não há sprint aberta: planeje pela sa-planejamento.sprint");
    // o que entra na sprint é o que a sa-planejamento.sprint aceita: o trabalho sai do tipo e do status do item
    const trabalho = trabalhoNaSprint(item);
    if (!trabalho) throw new Error(`${item.id} (${item.tipo || "sem tipo"} ${item.status || "sem status"}) não entra na sprint: entram fatia ou bug elegivel (desenvolvimento) ou aceita (especificação), épico a-moldar ou em-especificacao (especificação) e sustentação nova ou em-andamento (atendimento)`);
    if (abertas.some((x) => x.Trabalho === trabalho)) throw new Error(`${item.id} já tem a tarefa de ${trabalho} na sprint`);
    if (sonda) return SONDA;
    const resp = limpo(acao.responsavel, 60) || "—";
    out.arquivos[sprint.arquivo] = editarTabela(ler(sprint.arquivo), "Item", (ls) => [...ls, { Item: item.id, Trabalho: trabalho, "Responsável": resp, Tarefas: "", iniciada_em: "", concluida_em: "" }]);
    out.commit = `${sprint.chave}: reabastecimento`;
  } else if (acao.tipo === "para-backlog") {
    if (sprint?.kanban) throw new Error("a equipe está no modo kanban: não há sprint");
    exige(false);
    if (!sprint?.aberta || !abertas.length) throw new Error(`${item.id} não tem tarefa aberta na sprint`);
    if (sonda) return SONDA;
    // as tarefas abertas saem da sprint; o que elas guardavam (início, tarefa do EWM) vai para a obs do item
    const rastro = abertas.map((x) => junta(x.Trabalho, ehData(x.iniciada_em) && `iniciada em ${x.iniciada_em}`, !semValor(x.Tarefas) && x.Tarefas)).join("; ");
    out.arquivos[sprint.arquivo] = editarTabela(ler(sprint.arquivo), "Item", (ls) => ls.filter((x) => !(x.Item === item.id && !ehData(x.concluida_em))));
    const volta = item.tipo === "sustentação" ? "nova" : "elegivel";
    naLinha((l) => {
      if (l.status === "em-andamento") l.status = volta;
      else if (impedido) { const m = lerMotivo(l.motivo); if (m?.de === "em-andamento") l.motivo = l.motivo.replace(/de em-andamento$/, `de ${volta}`); }
      comObs(l, `saiu da ${sprint.chave} em ${hoje} (${rastro})`);
    });
    out.commit = `${item.id} devolver ao backlog`;
    if (abertas.some((x) => !semValor(x.Tarefas))) out.avisos.push("com ELM, cancele a tarefa do item pela sa-elm.finalizar");
  } else if (acao.tipo === "ordenar") {
    exige(true);
    if (sonda) return SONDA;
    for (const ref of [acao.antes, acao.depois]) if (ref && (ref === item.id || !itens.some((l) => l.id === ref))) throw new Error(`${ref} não serve de referência para a ordem`);
    backlog = editarTabela(backlog, "id", (ls) => {
      const resto = ls.filter((l) => l.id !== item.id);
      const k = acao.antes ? resto.findIndex((l) => l.id === acao.antes) : acao.depois ? resto.findIndex((l) => l.id === acao.depois) + 1 : resto.length;
      return [...resto.slice(0, k), ls.find((l) => l.id === item.id), ...resto.slice(k)];
    });
    out.commit = "backlog: ordem";
  } else if (acao.tipo === "aceitar") {
    // a triagem do caso óbvio (sa-triar.triar): a fatia ou o bug nova fica aceita, com o tamanho, a prioridade e o pai
    daEquipe();
    if (!fb || !triagem) throw new Error(`${item.id} não está na triagem: aceita-se a fatia ou o bug que está nova`);
    if (sonda) return SONDA;
    const tamanho = String(acao.tamanho ?? "").trim().toUpperCase(), pai0 = String(acao.pai ?? "").trim(), pai = itens.find((l) => mesmoId(l.id, pai0))?.id ?? pai0;
    if (!["P", "M", "G"].includes(tamanho)) throw new Error("escolha o tamanho: P, M ou G (maior que G é épico)");
    if (pai && !itens.some((l) => l.id === pai && l.tipo === "épico" && !TERMINAIS.includes(l.status))) throw new Error(`${pai} não é um épico aberto`);
    naLinha((l) => { l.status = "aceita"; l.tamanho = tamanho; l.prioridade = acao.prioridade === "crítica" ? "crítica" : ""; l.pai = pai; l.obs = comRastro(semFalta(l.obs), "triagem", usuario.usuario, hoje); });
    if (doc("ficha") !== null && comPai(doc("ficha"), pai) !== doc("ficha")) gravaDoc("ficha", comPai(doc("ficha"), pai));
    out.commit = `backlog: triagem ${item.id}`;
    out.avisos.push("a ficha (regras e cenários) é da sa-refinar.detalhar");
  } else if (acao.tipo === "pedir-informacao") {
    // falta informação: o item fica nova, com a pergunta na obs (`falta: <pergunta> · para <quem responde>`)
    daEquipe();
    if (!triagem) throw new Error(`${item.id} não está na triagem`);
    if (sonda) return SONDA;
    const pergunta = limpo(acao.pergunta, 200), para = limpo(acao.para, 80) || (semValor(item.relator) ? "" : item.relator);
    if (!pergunta) throw new Error("escreva a pergunta");
    naLinha((l) => { l.obs = junta(semFalta(l.obs), `falta: ${pergunta}`, para && `para ${para}`); });
    out.commit = `backlog: triagem ${item.id}`;
  } else if (acao.tipo === "investir" || acao.tipo === "nao-investir") {
    // a decisão de investimento (sa-refinar.moldar, passo decisao): de quem tem produto, com o pitch escrito
    soCom("produto", "tem produto");
    if (!epico || item.status !== "a-moldar") throw new Error(`${item.id} não é um épico a moldar`);
    const pitch = doc("pitch");
    if (pitch === null) throw new Error("o épico ainda não tem pitch.md: o pitch é da sa-refinar.moldar");
    const ja = secaoDe(pitch, "Decisão")?.texto;
    if (ja) throw new Error(`o pitch já tem a decisão (${ja.split("\n")[0]})`);
    if (sonda) return SONDA;
    if (acao.tipo === "investir") {
      gravaDoc("pitch", comSecao(comAprovado(pitch, `${usuario.usuario} · ${hoje}`), "Decisão", "Decisão: investir"));
      naLinha((l) => { l.status = "em-especificacao"; });
      naTarefa("especificação", (l) => { if (!ehData(l.iniciada_em)) l.iniciada_em = hoje; });
      out.commit = `${item.id} investir`;
      out.avisos.push("o PRD é da sa-prd.prd");
    } else {
      const motivo = limpo(acao.motivo);
      if (!motivo) throw new Error("diga por que não investir");
      if (itens.some((l) => l.pai === item.id && !TERMINAIS.includes(l.status))) throw new Error(`${item.id} tem fatias abertas: cancele o épico pela sa-refinar.ajustar`);
      naoInvestir(pitch, motivo);
    }
  } else if (acao.tipo === "aprovar-prd") {
    // a aprovação do PRD (sa-prd.prd, passo aprovar): o Aprovado no topo; o status não muda, destrava o fatiamento
    soCom("produto", "tem produto");
    if (!epico || item.status !== "em-especificacao") throw new Error(`${item.id} não é um épico em especificação`);
    const prd = doc("prd");
    if (prd === null) throw new Error("o épico ainda não tem prd.md: o PRD é da sa-prd.prd");
    if (aprovadoDe(prd)) throw new Error(`o PRD já está aprovado (${aprovadoDe(prd)})`);
    if (doc("pitch") !== null && !/^Decisão: investir/.test(secaoDe(doc("pitch"), "Decisão")?.texto ?? "")) throw new Error("o pitch não diz \"Decisão: investir\"");
    if (sonda) return SONDA;
    gravaDoc("prd", comAprovado(prd, `${usuario.usuario} · ${hoje}`));
    out.commit = `${item.id} aprovar PRD`;
    out.avisos.push("o fatiamento é da sa-refinar.fatiar");
  } else if (acao.tipo === "aprovar-ficha") {
    // a aprovação da ficha (sa-refinar.detalhar, passo ficha): a ficha aprovada deixa o item elegível.
    // O conteúdo é de quem aprova, qualquer pessoa da equipe
    daEquipe();
    if (!fb || item.status !== "aceita") throw new Error(`${item.id} não é uma fatia ou um bug aceita`);
    const ficha = doc("ficha");
    if (ficha === null) throw new Error("o item ainda não tem ficha");
    if (sonda) return SONDA;
    gravaDoc("ficha", comAprovado(ficha, `${usuario.usuario} · ${hoje}`));
    naLinha((l) => { l.status = "elegivel"; });
    naTarefa("especificação", (l) => { if (!ehData(l.iniciada_em)) l.iniciada_em = hoje; l.concluida_em = hoje; }, false);
    out.commit = `backlog: refinamento ${item.id}`;
    out.avisos.push("puxar o item é da sa-desenvolver.iniciar");
  } else if (acao.tipo === "desaprovar-ficha") {
    // o caminho de volta: a ficha perde o Aprovado e o item volta a aceita
    daEquipe();
    if (!fb || item.status !== "elegivel") throw new Error(`${item.id} não é uma fatia ou um bug elegível`);
    if (sonda) return SONDA;
    const motivo = limpo(acao.motivo);
    if (!motivo) throw new Error("diga por que a aprovação sai");
    if (doc("ficha") !== null) gravaDoc("ficha", comAprovado(doc("ficha"), "—"));
    naLinha((l) => { l.status = "aceita"; comObs(l, `aprovação retirada em ${hoje}: ${motivo}`); });
    out.commit = `backlog: refinamento ${item.id}`;
    if (abertas.some((x) => x.Trabalho === "desenvolvimento")) if (!sprint.kanban) out.avisos.push("a tarefa de desenvolvimento segue na sprint: devolva o item ao backlog se ele não entra mais");
  } else if (acao.tipo === "prototipar") {
    // a tarefa de protótipo: uma linha própria no ciclo, com responsável e datas. O status não muda: quem leva o item de
    // aceita a elegivel é a especificação (sa-refinar.detalhar)
    daEquipe();
    if (!(fb && ["aceita", "elegivel"].includes(item.status)) && !(epico && ["a-moldar", "em-especificacao"].includes(item.status))) throw new Error(`${item.id} (${item.tipo || "sem tipo"} ${item.status || "sem status"}) não abre tarefa de protótipo: abrem a fatia ou o bug aceita ou elegivel e o épico antes de fatiado`);
    if (!sprint?.aberta) throw new Error("não há sprint aberta: planeje pela sa-planejamento.sprint");
    if (abertas.some((x) => x.Trabalho === "prototipação" && ehData(x.iniciada_em))) throw new Error(`${item.id} já tem protótipo em curso`);
    if (sonda) return SONDA;
    const resp = limpo(acao.responsavel, 60);
    naTarefa("prototipação", (l) => { if (resp) l["Responsável"] = resp; if (acao.quando !== "planejar") l.iniciada_em = hoje; });
    out.commit = `backlog: protótipo ${item.id}`;
    out.avisos.push("o protótipo se gera e se registra pela sa-especificar.prototipo; com ELM, as horas vão na tarefa ESP");
  } else if (acao.tipo === "encerrar-prototipo") {
    daEquipe();
    if (!abertas.some((x) => x.Trabalho === "prototipação" && ehData(x.iniciada_em))) throw new Error(`${item.id} não tem protótipo em curso`);
    if (sonda) return SONDA;
    naTarefa("prototipação", (l) => { l.concluida_em = hoje; }, false);
    out.commit = `backlog: protótipo ${item.id}`;
    out.avisos.push("a resposta do cliente se registra pela sa-especificar.prototipo");
  } else if (acao.tipo === "assumir") {
    daEquipe();
    if (sustentacao && triagem) {
      // assumir o atendimento (sa-atender.atender, passos puxar e assumir): dentro da reserva de capacidade, ou urgente;
      // estourada, quem tem produto decide
      const consumida = (sprint?.itens ?? []).filter((x) => x.Trabalho === "atendimento").length;
      const cabe = !sprint?.aberta || sprint.reserva == null || linhas.some((x) => x.Trabalho === "atendimento") || item.prioridade === "crítica" || consumida < sprint.reserva;
      if (!cabe && !usuario.produto) throw new Error(`a reserva de capacidade da ${sprint.chave} estourou (${consumida} de ${sprint.reserva}): quem tem produto decide`);
      if (sonda) return SONDA;
      naLinha((l) => { l.status = "em-andamento"; l["responsável"] = usuario.usuario; if (!cabe) comObs(l, `reserva de capacidade estourada: puxar assim mesmo (${usuario.usuario}, ${hoje})`); });
      if (doc("registro") !== null) gravaDoc("registro", doc("registro").replace(/(\*\*Responsável:\*\*[ \t]*)[^·\n]*/, (_, a) => `${a}${usuario.usuario}`));
      naTarefa("atendimento", (l) => { l["Responsável"] = usuario.usuario; if (!ehData(l.iniciada_em)) l.iniciada_em = hoje; });
      out.commit = `${item.id} iniciar`;
      out.avisos.push("com ELM, a tarefa ATD é pela sa-elm.item");
    } else if (epico && item.status === "em-especificacao") {
      // assumir a especificação do épico (sa-prd.prd, passo assumir): o responsável e a tarefa de especificação
      if (item["responsável"] === usuario.usuario && abertas.some((x) => x.Trabalho === "especificação" && x["Responsável"] === usuario.usuario)) throw new Error("a especificação do épico já está com você");
      if (sonda) return SONDA;
      naLinha((l) => { l["responsável"] = usuario.usuario; });
      naTarefa("especificação", (l) => { l["Responsável"] = usuario.usuario; if (!ehData(l.iniciada_em)) l.iniciada_em = hoje; });
      out.commit = `backlog: especificação ${item.id}`;
      out.avisos.push("com ELM, a tarefa ESP é pela sa-elm.item");
    } else throw new Error(fb ? "puxar a fatia ou o bug é da sa-desenvolver.iniciar: escolhe trilha e autonomia e cria a branch" : `${item.id} (${item.tipo || "sem tipo"} ${item.status || "sem status"}) não se assume pelo quadro`);
  } else if (acao.tipo === "concluir") {
    if (item.status !== "em-andamento") throw new Error(`${item.id} não está em andamento`);
    if (sustentacao) {
      // concluir o atendimento (sa-atender.atender, passo finalizar): quem atende declara resolvido e escreve a resposta
      daEquipe();
      const dono = semValor(item["responsável"]) ? emCurso : item["responsável"];
      if (dono !== usuario.usuario) throw new Error(dono ? `o atendimento é de ${dono}: conclui quem atende` : "o atendimento está sem responsável");
      if (doc("registro") === null) throw new Error(`o item não tem registro em ${PLAN}/sustentacao/`);
      if (sonda) return SONDA;
      // a resposta vai para o corpo do registro: sem título de seção no meio
      const resposta = String(acao.resposta ?? "").replace(/\r/g, "").replace(/^#+[ \t]*/gm, "").trim().slice(0, 4000);
      if (!resposta) throw new Error("escreva a resposta enviada, sem dado que identifique pessoas");
      gravaDoc("registro", comSecao(doc("registro"), "Resposta", resposta));
      naLinha((l) => { l.status = "concluida"; l.concluida_em = hoje; });
      naTarefa("atendimento", (l) => { l.concluida_em = hoje; }, false);
      const origem = [item.obs?.match(new RegExp(`origem (${ID_FONTE})`))?.[1]].find((x) => partesDoId(x)?.serie === "ft");
      if (origem) out.avisos.push(`a ${origem} pode seguir: quem desenvolve tira o ${item.id} do Em aberto do status.md dela`);
      out.avisos.push("com ELM, finalize a tarefa pela sa-elm.finalizar");
    } else if (fb) {
      // concluir com o MR mesclado (sa-desenvolver.encerrar, passo concluir): só o registro da conclusão
      soCom("desenvolvedor", "é desenvolvedor");
      const mr = mesclados?.[item.id];
      if (!mr) throw new Error(mesclados ? "o MR do item ainda não foi mesclado: a conclusão vem depois do merge" : "não deu para conferir o MR do item");
      const presa = viradaPresa(raiz, PLAN, item.id, tabela(ler(`${PLAN}/backlog.md`) ?? "", "id"), hoje);
      if (presa) throw new Error(`a virada não fecha ainda: ${presa}`);
      if (sonda) return SONDA;
      const data = ehData(mr.em) ? mr.em : hoje;
      naLinha((l, ls) => { l.status = "concluida"; l.concluida_em = data; fecharEpico(ls, data); });
      naTarefa("desenvolvimento", (l) => { l.concluida_em = data; }, false);
      out.avisos.push("o archive da spec, a publicação no ELM e a worktree seguem pela sa-desenvolver.encerrar");
    } else throw new Error("o épico se conclui com a última fatia");
    out.commit = `${item.id} concluir`;
  } else if (acao.tipo === "comentar") {
    // o comentário é do item, não da tarefa: vai para o fim da seção Comentários do documento dele, em qualquer status
    daEquipe();
    const k = DOC_DOS_COMENTARIOS[item.tipo], atual = k ? doc(k) : null;
    if (atual === null) throw new Error(epico ? "o épico ainda não tem pitch: o comentário entra depois do moldar" : `${item.id} não tem ${k ?? "documento"} em ${PLAN}/`);
    if (sonda) return SONDA;
    // sem título no meio (o `###` é a marca do comentário) e sem comentário HTML, que a página não mostra
    const texto = String(acao.texto ?? "").replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "").replace(/^[ \t]*#+[ \t]*/gm, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2000);
    if (!texto) throw new Error("escreva o comentário");
    const s = secaoDe(atual, "Comentários");
    gravaDoc(k, comSecao(atual, "Comentários", [s?.texto, `### ${dataHora(agora)} · ${usuario.usuario}\n${texto}`].filter(Boolean).join("\n\n")));
    out.commit = `${item.id} comentário`;
  } else throw new Error("ação desconhecida");

  if (backlog !== ler(BACKLOG)) out.arquivos[BACKLOG] = backlog;
  if (!Object.keys(out.arquivos).length) throw new Error("nada mudou");
  return out;
}

// O rótulo de cada ação do item, e as que só aparecem quando valem (as outras aparecem desligadas, com o motivo)
export const ROTULOS = {
  aceitar: "Aceitar na triagem", "pedir-informacao": "Pedir informação", investir: "Investir no épico", "nao-investir": "Não investir", "aprovar-prd": "Aprovar o PRD",
  "aprovar-ficha": "Aprovar a ficha", "desaprovar-ficha": "Tirar a aprovação da ficha", assumir: "Assumir", concluir: "Concluir",
  prototipar: "Abrir a tarefa de protótipo", "encerrar-prototipo": "Encerrar o protótipo",
  "para-sprint": "Levar para a sprint", "para-backlog": "Devolver ao backlog", impedir: "Impedir", liberar: "Liberar", cancelar: "Cancelar",
};
const SO_SE_VALE = ["prototipar", "encerrar-prototipo", "para-sprint", "para-backlog", "impedir", "liberar", "cancelar"];

/** As ações sem agente que o item aceita agora, para o card e a página do item: [{ tipo, rotulo, ok, motivo }], na
 *  ordem em que aparecem. Cada uma é sondada pelo `preparar`, a mesma regra de quem grava. `item` é a linha ou o card
 *  ({ id, tipo, status }); `mesclados` (id → { em }) são os itens com o MR já mesclado. */
export function transicoesDe(raiz, item, { usuario, agora = new Date(), mesclados = {}, memo = {}, equipe = null } = {}) {
  const st = item.status, fb = item.tipo === "fatia" || item.tipo === "bug", sust = item.tipo === "sustentação", epico = item.tipo === "épico";
  if (TERMINAIS.includes(st)) return [];
  const tipos = [];
  if (IMPEDIDOS.includes(st)) tipos.push("liberar");
  if (fb && st === "nova") tipos.push("aceitar", "pedir-informacao");
  if (sust && st === "nova") tipos.push("assumir", "pedir-informacao");
  if (epico && st === "a-moldar") tipos.push("investir", "nao-investir");
  if (epico && st === "em-especificacao") tipos.push("aprovar-prd", "assumir");
  if (fb && st === "aceita") tipos.push("aprovar-ficha");
  if (fb && st === "elegivel") tipos.push("desaprovar-ficha");
  if ((fb && st === "em-andamento" && mesclados[item.id]) || (sust && st === "em-andamento")) tipos.push("concluir");
  if ((fb && ["aceita", "elegivel"].includes(st)) || (epico && ["a-moldar", "em-especificacao"].includes(st))) tipos.push(...((memo["#telas"] ??= comTelas(raiz)) ? ["prototipar"] : []), "encerrar-prototipo");
  tipos.push("para-sprint", "para-backlog", "impedir", "cancelar");
  const nova = st === "nova";
  const rotulo = (t) => (t === "assumir" ? (sust ? "Assumir o atendimento" : "Assumir a especificação") : t === "concluir" ? (sust ? "Concluir o atendimento" : "Concluir (MR mesclado)")
    : nova && t === "impedir" ? "Adiar ou impedir" : nova && t === "cancelar" ? "Recusar ou marcar duplicado" : ROTULOS[t]);
  const out = [];
  for (const tipo of tipos) {
    let motivo = null;
    try { preparar(raiz, { tipo, id: item.id, sonda: true }, { usuario, agora, mesclados, memo, equipe }); } catch (e) { motivo = e.message; }
    if (motivo && SO_SE_VALE.includes(tipo)) continue;
    out.push({ tipo, rotulo: rotulo(tipo), ok: !motivo, motivo });
  }
  // o épico a moldar com o pitch por decidir: cancelar é o Não investir
  return out.some((t) => t.tipo === "nao-investir" && t.ok) ? out.filter((t) => t.tipo !== "cancelar") : out;
}

/** Prepara várias ações em sequência, cada uma sobre o resultado da anterior, sem gravar nada: devolve { arquivos,
 *  remover, avisos, commits } com o texto final de cada arquivo. A ação que não muda nada é pulada; a que a regra
 *  recusa derruba o lote inteiro. */
export function prepararLote(raiz, acoes, ctx) {
  const out = { arquivos: {}, remover: [], avisos: [], commits: [] };
  for (const acao of acoes) {
    let m;
    try { m = preparar(raiz, acao, { ...ctx, textos: out.arquivos }); } catch (e) { if (e.message === "nada mudou") continue; throw e; }
    Object.assign(out.arquivos, m.arquivos);
    out.remover.push(...m.remover.filter((d) => !out.remover.includes(d)));
    out.avisos.push(...m.avisos);
    out.commits.push(m.commit);
  }
  return out;
}

/** Faz a mudança: confere a branch e a árvore, `git pull --rebase` (`atualizarBase`), grava, commit e push. Se o commit falha, os
 *  arquivos voltam ao que eram; se só o push falha, o commit fica local e o erro diz isso. */
export function executar(raiz, acao, { exec, usuario, agora, equipe = null }) {
  const pode = podeGravar(raiz, exec, usuario, equipe);
  if (!pode.ok) throw new Error(pode.motivo);
  const git = (...a) => exec("git", ["-C", raiz, ...a]), falha = (r) => (r.stderr || r.stdout || r.error?.message || "falhou").trim().split("\n").at(-1);
  atualizarBase(git, falha, integracaoDe(raiz));
  // concluir a fatia ou o bug depende do MR mesclado: é o quadro (o GitLab ou, sem ele, o git) quem diz
  const mesclados = acao.tipo === "concluir" ? Object.fromEntries(statusDoProjeto({ projeto: raiz, exec, agora, usuario, equipe }).quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado])) : null;
  const m = preparar(raiz, { ...acao, sonda: false }, { usuario, agora, mesclados, equipe, exec }), caminhos = Object.keys(m.arquivos);
  // o arquivo que a ação cria (a ficha ou o registro do item novo) não existia: desfazer é apagá-lo
  const antes = Object.fromEntries(caminhos.map((c) => [c, fs.existsSync(path.join(raiz, c)) ? fs.readFileSync(path.join(raiz, c), "utf8") : null]));
  const desfaz = () => { for (const c of caminhos) if (antes[c] == null) fs.rmSync(path.join(raiz, c), { force: true }); else fs.writeFileSync(path.join(raiz, c), antes[c]); git("reset", "--quiet"); for (const d of m.remover) git("checkout", "--", d); };
  for (const c of caminhos) { fs.mkdirSync(path.dirname(path.join(raiz, c)), { recursive: true }); fs.writeFileSync(path.join(raiz, c), comFimDeLinha(m.arquivos[c], antes[c])); }
  for (const d of m.remover) { const r = git("rm", "-r", "--quiet", d); if (r.status !== 0) { desfaz(); throw new Error(`git rm ${d}: ${falha(r)}`); } }
  // na migração, o mapa acompanha a mudança no mesmo commit
  const eq = equipeDoCli(raiz, { equipe }), plano = eq?.planejamento ?? planDe(raiz), arqMapa = `${plano}/${MAPA}`;
  if (!caminhos.includes(arqMapa) && caminhos.some((c) => c.startsWith(`${plano}/`))) {
    let velho = null; try { velho = fs.readFileSync(path.join(raiz, arqMapa), "utf8"); } catch { /* ainda sem o mapa */ }
    if (refazerMapa(raiz, plano, { hoje: agora.toISOString().slice(0, 10), equipe: eq?.sigla })) { antes[arqMapa] = velho; caminhos.push(arqMapa); }
  }
  // os requisitos acompanham a mudança no mesmo commit: o PRD aprovado e o MR mesclado os levam ao oficial, o cancelamento solta
  const guarda = (f) => { if (!(f in antes)) try { antes[f] = fs.readFileSync(path.join(raiz, f), "utf8"); } catch { antes[f] = null; } };
  for (const f of arquivosDosRequisitos(raiz)) guarda(f);
  let dosReq = { caminhos: [], avisos: [] }; try { dosReq = requisitosDaAcao(raiz, acao, { hoje: agora.toISOString().slice(0, 10), equipe }); } catch (e) { desfaz(); throw e; }
  m.avisos.push(...dosReq.avisos);
  for (const f of dosReq.caminhos) { if (!(f in antes)) antes[f] = null; if (!caminhos.includes(f)) caminhos.push(f); }
  const add = git("add", "--", ...caminhos), commit = add.status === 0 ? git("commit", "--quiet", "-m", m.commit) : add;
  if (commit.status !== 0) { desfaz(); throw new Error(`git commit: ${falha(commit)}`); }
  const push = git("push", "--quiet");
  if (push.status !== 0) throw new Error(`o commit "${m.commit}" ficou só nesta máquina; o push falhou: ${falha(push)}`);
  return { commit: m.commit, avisos: m.avisos, ...(m.id ? { id: m.id } : {}) };
}
