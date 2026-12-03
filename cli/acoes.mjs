// O que o quadro Kanban grava: as mudanças de situação da `sa-status.situacao` (impedir, liberar, cancelar, devolver
// ao backlog), a entrada na sprint, a ordem do backlog e o item novo (o cadastro comum). A conclusão não: é da `sa-desenvolver.encerrar`, que também
// faz o archive, a publicação e a worktree.
// Cada ação altera os `.md` do projeto e vai num commit direto na branch base, com push, como o
// `fluxo/commit-na-branch-base.md`: só na branch base, com a árvore limpa, depois do pull.
// A página da review usa as mesmas regras em lote (`prepararLote`): a nova ordem do backlog e os cancelamentos entram
// no commit do Publicar dela.
import fs from "node:fs";
import path from "node:path";
import { celulas, semValor, lerMotivo, tabela, sprintsDe, gitlab } from "./status.mjs";

const PLAN = ".sabia/planejamento", BACKLOG = `${PLAN}/backlog.md`;
// as seis categorias da Sustentação (a série do id)
const CATEGORIAS = ["AT", "IM", "BD", "IN", "OP", "EX"];
const TERMINAIS = ["concluida", "concluido", "cancelada", "cancelado"], IMPEDIDOS = ["impedida", "impedido"];
const PRINCIPAL = { fatia: "desenvolvimento", bug: "desenvolvimento", "sustentação": "atendimento", "épico": "especificação" };
// o texto da pessoa vai para dentro de uma célula de tabela: sem barra vertical, sem quebra de linha e sem o
// separador das partes do motivo
const limpo = (x, max = 300) => String(x ?? "").replace(/[|\r\n]+/g, " ").replace(/ · /g, " - ").replace(/\s+/g, " ").trim().slice(0, max);
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const junta = (...partes) => partes.filter(Boolean).join(" · ");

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
 *  coluna) e pode alterá-las ou devolver outra lista. Só a linha que mudou é reescrita; as outras ficam como estão. */
export function editarTabela(texto, coluna, fn) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) throw new Error(`tabela ${coluna} não encontrada`);
  const cab = celulas(ls[i]);
  let j = i + 2;
  while (j < ls.length && ls[j].trim().startsWith("|")) j++;
  const linhas = ls.slice(i + 2, j).map((l) => { const o = Object.fromEntries(celulas(l).map((v, k) => [cab[k], v])); return Object.defineProperties(o, { _texto: { value: l }, _antes: { value: JSON.stringify(o) } }); });
  const novas = fn(linhas, cab) ?? linhas;
  const escrita = novas.map((o) => (o._texto && JSON.stringify(o) === o._antes ? o._texto : `| ${cab.map((c) => o[c] ?? "").join(" | ")} |`));
  return [...ls.slice(0, i + 2), ...escrita, ...ls.slice(j)].join("\n");
}

/** Quem está no quadro: o usuário do GitLab (pelo token) ou, sem ele, o do git da máquina (a parte do e-mail antes
 *  do @, ou o nome), procurado no `equipe.json`. Nulo se não é da equipe: o quadro fica só leitura. */
export function usuarioDaMaquina(raiz, exec) {
  let membros = [];
  try { membros = JSON.parse(fs.readFileSync(path.join(raiz, ".sabia/planejamento/equipe.json"), "utf8")).membros.filter((m) => m.ativo !== false); } catch { return null; }
  const acha = (pred) => { const m = membros.find(pred); return m ? { usuario: m.usuario, nome: m.nome, produto: m.produto === true, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true } : null; };
  const g = gitlab(raiz, exec);
  if (!g.motivo) try { const u = g.ler("/user").username; const m = u && acha((x) => x.usuario === u); if (m) return m; } catch { /* sem o GitLab, vale o git */ }
  const cfg = (k) => { const r = exec("git", ["-C", raiz, "config", k]); return r.status === 0 ? r.stdout.trim() : ""; };
  const email = cfg("user.email").split("@")[0].toLowerCase(), nome = cfg("user.name").toLowerCase();
  return (email && acha((x) => x.usuario?.toLowerCase() === email)) || (nome && acha((x) => x.nome?.toLowerCase() === nome)) || null;
}

/** O quadro só grava na branch base (`branch_base` do agentes.json), com a árvore limpa. */
export function podeGravar(raiz, exec, usuario) {
  if (!usuario) return { ok: false, motivo: "seu usuário do git não está no equipe.json" };
  const git = (...a) => exec("git", ["-C", raiz, ...a]);
  const atual = git("rev-parse", "--abbrev-ref", "HEAD");
  if (atual.status !== 0) return { ok: false, motivo: "a pasta não é um repositório git" };
  let base = null;
  try { base = JSON.parse(fs.readFileSync(path.join(raiz, ".sabia/config/agentes.json"), "utf8")).branch_base ?? null; } catch { /* sem agentes.json, vale a branch atual */ }
  if (base && atual.stdout.trim() !== base) return { ok: false, motivo: `o projeto está na branch ${atual.stdout.trim()}; o quadro grava só na ${base}` };
  if (git("status", "--porcelain").stdout.trim()) return { ok: false, motivo: "há alteração pendente no projeto: faça o commit ou desfaça antes" };
  return { ok: true, motivo: null };
}

/** Prepara a mudança: lê o projeto, confere a regra e devolve { arquivos: {caminho: texto}, remover: [pastas],
 *  commit, avisos }. Não grava nada. `agora` é parâmetro para o teste. `textos` (caminho → texto) vale no lugar do
 *  arquivo do disco: é como o lote encadeia as ações, cada uma sobre o que a anterior deixou. */
export function preparar(raiz, acao, { usuario, agora = new Date(), textos = {} }) {
  const hoje = agora.toISOString().slice(0, 10), ler = (rel) => textos[rel] ?? fs.readFileSync(path.join(raiz, rel), "utf8");
  if (!fs.existsSync(path.join(raiz, BACKLOG))) throw new Error(`${BACKLOG} não existe`);
  let backlog = ler(BACKLOG);
  const itens = tabela(backlog, "id");
  // reordenar: os itens citados trocam de lugar entre as posições que já ocupam; o que não foi citado fica onde está
  if (acao.tipo === "reordenar") {
    if (!usuario) throw new Error("seu usuário do git não está no equipe.json");
    if (!usuario.produto) throw new Error("isso é de quem tem produto");
    const ids = Array.isArray(acao.ids) ? acao.ids : [], fora = ids.find((id) => !itens.some((l) => l.id === id));
    if (fora) throw new Error(`${fora} não está no backlog`);
    if (new Set(ids).size !== ids.length) throw new Error("a nova ordem repete item");
    const nova = editarTabela(backlog, "id", (ls) => { const out = [...ls], pos = ls.flatMap((l, k) => (ids.includes(l.id) ? [k] : [])); pos.forEach((k, n) => { out[k] = ls.find((l) => l.id === ids[n]); }); return out; });
    if (nova === backlog) throw new Error("nada mudou");
    return { arquivos: { [BACKLOG]: nova }, remover: [], commit: "backlog: ordem", avisos: [] };
  }
  // criar: o cadastro comum (fluxo/cadastro.md) sem agente — o próximo id da série, a linha no fim do backlog e o corpo
  // mínimo (a ficha curta da fatia e do bug, o registro da sustentação; o épico é só a linha). Quem é da equipe cria
  if (acao.tipo === "criar") {
    if (!usuario) throw new Error("seu usuário do git não está no equipe.json");
    const tipo = acao.item, titulo = limpo(acao.titulo, 120), pedido = limpo(acao.pedido, 600), quem = limpo(acao.quem, 80);
    if (!["fatia", "bug", "épico", "sustentação"].includes(tipo)) throw new Error("escolha o tipo: fatia, bug, épico ou sustentação");
    if (!titulo) throw new Error("dê um título ao item");
    if (tipo !== "épico" && !pedido) throw new Error("descreva o pedido");
    const serie = tipo === "épico" ? "EP" : tipo === "sustentação" ? String(acao.categoria ?? "") : "FT";
    if (tipo === "sustentação" && !CATEGORIAS.includes(serie)) throw new Error(`a categoria da sustentação é uma de ${CATEGORIAS.join(", ")}`);
    // o próximo id da série, contando os cancelados
    const n = Math.max(0, ...itens.map((l) => l.id.match(/^([A-Z]{2,3})-(\d+)$/)).filter((m) => m?.[1] === serie).map((m) => Number(m[2]))) + 1;
    const id = `${serie}-${String(n).padStart(serie === "EP" ? 2 : 3, "0")}`;
    const slug = titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-") || "item";
    const nova = editarTabela(backlog, "id", (ls) => [...ls, { id, "título": titulo, tipo, status: tipo === "épico" ? "a-moldar" : "nova", relator: usuario.usuario, entrou_em: hoje }]);
    const arquivos = { [BACKLOG]: nova }, pediu = quem || usuario.usuario;
    if (tipo === "fatia") arquivos[`${PLAN}/fatias/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n**Tipo:** fatia\n\n## Entrada\n**Pedido:** ${pedido} · **Quem pediu:** ${pediu}\n`;
    else if (tipo === "bug") arquivos[`${PLAN}/fatias/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n**Tipo:** bug\n\n## Entrada\n**Passos:** — · **Atual:** ${pedido} · **Esperado:** — · **Reproduzido:** detalhe insuficiente · **Quem pediu:** ${pediu}\n`;
    else if (tipo === "sustentação") arquivos[`${PLAN}/sustentacao/${id}-${slug}.md`] = `# ${id} · ${titulo}\n\n**Categoria:** ${serie} · **Origem:** — · **Pedido por:** ${pediu} · **Prazo:** — · **Responsável:** —\n\n## Pedido\n${pedido}\n\n## Critério de pronto\n\n## Atividade\n\n## Resposta\n\n## Horas\n| Data | Horas |\n|---|---|\n`;
    for (const f of Object.keys(arquivos)) if (f !== BACKLOG && fs.existsSync(path.join(raiz, f))) throw new Error(`${f} já existe`);
    return { arquivos, remover: [], commit: `backlog: cadastro ${id}`, avisos: [tipo === "sustentação" ? `${id} já está na fila da sa-atender` : tipo === "épico" ? `${id} entra a moldar: o pitch é da sa-refinar.moldar` : `${id} entra como nova: a triagem é da sa-triar`], id };
  }
  const item = itens.find((l) => l.id === acao.id);
  if (!item) throw new Error(`${acao.id ?? "o item"} não está no backlog`);
  const sprint = sprintsDe(raiz, hoje)[0] ?? null, linhas = (sprint?.itens ?? []).filter((x) => x.Item === item.id), abertas = linhas.filter((x) => !ehData(x.concluida_em));
  const terminal = TERMINAIS.includes(item.status), impedido = IMPEDIDOS.includes(item.status), epico = item.tipo === "épico";
  // quem pode: produto, ou o responsável da tarefa em curso (sem tarefa em curso, o do item)
  const emCurso = linhas.find((x) => ehData(x.iniciada_em) && !ehData(x.concluida_em) && !semValor(x["Responsável"]))?.["Responsável"] ?? (semValor(item["responsável"]) ? null : item["responsável"]);
  const exige = (soProduto) => {
    if (!usuario) throw new Error("seu usuário do git não está no equipe.json");
    if (usuario.produto || (!soProduto && emCurso === usuario.usuario)) return;
    throw new Error(soProduto ? "isso é de quem tem produto" : `isso é de quem tem produto${emCurso ? ` ou de ${emCurso}` : ""}`);
  };
  const naLinha = (fn) => { backlog = editarTabela(backlog, "id", (ls) => { fn(ls.find((l) => l.id === item.id), ls); }); };
  const comObs = (l, texto) => { l.obs = junta(semValor(l.obs) ? "" : l.obs, texto); };
  const out = { arquivos: {}, remover: [], commit: "", avisos: [] };
  // a última fatia aberta do épico fecha o épico, como a sa-desenvolver.encerrar e a sa-refinar.ajustar
  const fecharEpico = (ls) => {
    const pai = item.pai && ls.find((l) => l.id === item.pai);
    if (!pai || pai.status !== "fatiado") return;
    const irmas = ls.filter((l) => l.pai === pai.id);
    if (irmas.some((l) => !TERMINAIS.includes(l.status))) return;
    if (irmas.some((l) => l.status === "concluida")) { pai.status = "concluido"; pai.concluida_em = hoje; }
    else { pai.status = "cancelado"; pai.motivo = junta("fatias canceladas", `desde ${hoje}`); }
    out.avisos.push(`o épico ${pai.id} ficou ${pai.status}`);
  };

  if (acao.tipo === "impedir") {
    exige(false);
    if (terminal || impedido) throw new Error(`${item.id} está ${item.status}`);
    const motivo = limpo(acao.motivo), por = limpo(acao.por, 80), ate = acao.ate || null;
    if (!motivo) throw new Error("diga o motivo do impedimento");
    if (ate && (!ehData(ate) || ate < hoje)) throw new Error("a data \"até\" precisa ser de hoje em diante");
    naLinha((l) => { l.motivo = junta(motivo, por && `por ${por}`, `desde ${hoje}`, ate && `até ${ate}`, `de ${l.status}`); l.status = epico ? "impedido" : "impedida"; });
    out.commit = `${item.id} impedir`;
    if (item.status === "em-andamento") out.avisos.push(item.tipo === "sustentação" ? "anote o impedimento na Atividade do registro" : "branch, MR e tarefa do EWM ficam como estão; anote o impedimento no Retomar do status.md");
  } else if (acao.tipo === "liberar") {
    exige(false);
    if (!impedido) throw new Error(`${item.id} não está impedido`);
    const m = lerMotivo(item.motivo);
    if (!m?.de) throw new Error(`o motivo de ${item.id} não diz o status anterior ("de <status>"): libere pela sa-status.situacao`);
    naLinha((l) => { l.status = m.de; l.motivo = ""; comObs(l, `impedida ${m.desde ?? "?"} a ${hoje}${m.texto ? `: ${m.texto}` : ""}`); });
    out.commit = `${item.id} liberar`;
  } else if (acao.tipo === "cancelar") {
    exige(false);
    if (terminal) throw new Error(`${item.id} está ${item.status}`);
    const motivo = limpo(acao.motivo);
    if (!motivo) throw new Error("diga o motivo do cancelamento");
    if (epico && itens.some((l) => l.pai === item.id && !TERMINAIS.includes(l.status))) throw new Error(`${item.id} tem fatias abertas: cancele o épico pela sa-refinar.ajustar`);
    naLinha((l, ls) => { l.status = epico ? "cancelado" : "cancelada"; l.motivo = junta(motivo, `desde ${hoje}`); fecharEpico(ls); });
    // a pasta da spec sai da branch base, para não valer como vigente nem prender artefato
    for (const base of [".kiro/specs", "openspec/changes"]) {
      const dir = path.join(raiz, base);
      if (!epico && fs.existsSync(dir)) for (const d of fs.readdirSync(dir)) if (d.toLowerCase().startsWith(item.id.toLowerCase() + "-")) out.remover.push(path.join(base, d));
    }
    out.commit = `${item.id} cancelar`;
    if (item.status === "em-andamento" || lerMotivo(item.motivo)?.de === "em-andamento") out.avisos.push("feche o MR, apague a branch remota e remova a worktree; com ELM, cancele a tarefa pela sa-elm.finalizar");
  } else if (acao.tipo === "para-sprint") {
    exige(true);
    if (!sprint?.aberta) throw new Error("não há sprint aberta: planeje pela sa-planejamento.sprint");
    // o que entra na sprint é o que a sa-planejamento.sprint aceita: o trabalho sai do tipo e do status do item
    const trabalho = trabalhoNaSprint(item);
    if (!trabalho) throw new Error(`${item.id} (${item.tipo || "sem tipo"} ${item.status || "sem status"}) não entra na sprint: entram fatia ou bug elegivel (desenvolvimento) ou aceita (especificação), épico a-moldar ou em-especificacao (especificação) e sustentação nova ou em-andamento (atendimento)`);
    if (abertas.some((x) => x.Trabalho === trabalho)) throw new Error(`${item.id} já tem a tarefa de ${trabalho} na sprint`);
    const resp = limpo(acao.responsavel, 60) || "—";
    out.arquivos[sprint.arquivo] = editarTabela(ler(sprint.arquivo), "Item", (ls) => [...ls, { Item: item.id, Trabalho: trabalho, "Responsável": resp, Tarefas: "", iniciada_em: "", concluida_em: "" }]);
    out.commit = `${sprint.chave}: reabastecimento`;
  } else if (acao.tipo === "para-backlog") {
    exige(false);
    if (!sprint?.aberta || !abertas.length) throw new Error(`${item.id} não tem tarefa aberta na sprint`);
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
    for (const ref of [acao.antes, acao.depois]) if (ref && (ref === item.id || !itens.some((l) => l.id === ref))) throw new Error(`${ref} não serve de referência para a ordem`);
    backlog = editarTabela(backlog, "id", (ls) => {
      const resto = ls.filter((l) => l.id !== item.id);
      const k = acao.antes ? resto.findIndex((l) => l.id === acao.antes) : acao.depois ? resto.findIndex((l) => l.id === acao.depois) + 1 : resto.length;
      return [...resto.slice(0, k), ls.find((l) => l.id === item.id), ...resto.slice(k)];
    });
    out.commit = "backlog: ordem";
  } else throw new Error("ação desconhecida");

  if (backlog !== ler(BACKLOG)) out.arquivos[BACKLOG] = backlog;
  if (!Object.keys(out.arquivos).length) throw new Error("nada mudou");
  return out;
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

/** Faz a mudança: confere a branch e a árvore, `git pull --ff-only`, grava, commit e push. Se o commit falha, os
 *  arquivos voltam ao que eram; se só o push falha, o commit fica local e o erro diz isso. */
export function executar(raiz, acao, { exec, usuario, agora }) {
  const pode = podeGravar(raiz, exec, usuario);
  if (!pode.ok) throw new Error(pode.motivo);
  const git = (...a) => exec("git", ["-C", raiz, ...a]), falha = (r) => (r.stderr || r.stdout || r.error?.message || "falhou").trim().split("\n").at(-1);
  const pull = git("pull", "--ff-only");
  if (pull.status !== 0) throw new Error(`git pull --ff-only: ${falha(pull)}`);
  const m = preparar(raiz, acao, { usuario, agora }), caminhos = Object.keys(m.arquivos);
  // o arquivo que a ação cria (a ficha ou o registro do item novo) não existia: desfazer é apagá-lo
  const antes = Object.fromEntries(caminhos.map((c) => [c, fs.existsSync(path.join(raiz, c)) ? fs.readFileSync(path.join(raiz, c), "utf8") : null]));
  const desfaz = () => { for (const c of caminhos) if (antes[c] == null) fs.rmSync(path.join(raiz, c), { force: true }); else fs.writeFileSync(path.join(raiz, c), antes[c]); git("reset", "--quiet"); for (const d of m.remover) git("checkout", "--", d); };
  for (const c of caminhos) { fs.mkdirSync(path.dirname(path.join(raiz, c)), { recursive: true }); fs.writeFileSync(path.join(raiz, c), m.arquivos[c]); }
  for (const d of m.remover) { const r = git("rm", "-r", "--quiet", d); if (r.status !== 0) { desfaz(); throw new Error(`git rm ${d}: ${falha(r)}`); } }
  const add = git("add", "--", ...caminhos), commit = add.status === 0 ? git("commit", "--quiet", "-m", m.commit) : add;
  if (commit.status !== 0) { desfaz(); throw new Error(`git commit: ${falha(commit)}`); }
  const push = git("push", "--quiet");
  if (push.status !== 0) throw new Error(`o commit "${m.commit}" ficou só nesta máquina; o push falhou: ${falha(push)}`);
  return { commit: m.commit, avisos: m.avisos, ...(m.id ? { id: m.id } : {}) };
}
