// O próximo passo do item, para a página do item do quadro: a tabela estática `PASSOS` diz, pelo estado do item, o
// fluxo dono, o agente, a frase que o chama e a quem cabe. É a `sa-status.item` (fluxo/sa-status/item/passos) em
// tabela; o `passo.test.mjs` confere uma contra a outra. Só lê: quem dispara é o `terminal.mjs`.

import { FORA_DA_EQUIPE } from "./perfil.mjs";

const TERMINAIS = ["concluida", "concluido", "cancelada", "cancelado"];
const CODIFICANDO = ["iniciada", "implementando", "revisando", "verificando", "retrabalho"];
const ESP = "sa-especificador", DEV = "sa-desenvolvedor";

/** O agente dono de cada fluxo que a página dispara (o `dono` do frontmatter do fluxo). */
export const AGENTES = {
  "sa-triar.triar": ESP, "sa-refinar.detalhar": ESP, "sa-refinar.moldar": ESP, "sa-refinar.fatiar": ESP, "sa-prd.prd": ESP, "sa-elm.publicar": ESP, "sa-especificar.prototipo": ESP,
  "sa-desenvolver.iniciar": DEV, "sa-desenvolver.codificar": DEV, "sa-desenvolver.encerrar": DEV, "sa-revisar.mr": DEV, "sa-atender.atender": DEV, "sa-status.item": DEV,
};

const fb = (i) => i.tipo === "fatia" || i.tipo === "bug";
const faltaSo = (i, re) => (i.falta ?? []).length > 0 && i.falta.every((f) => re.test(f));
const autopilot = (i) => /autopilot/i.test(i.autonomia ?? "");
/** A IA autopilot está com um passo aberto agora (o loop-<id>.json, pela `sabia status`). */
const rodando = (i) => i.loop?.rodando === true;

/** Os casos, na ordem em que valem: o primeiro `quando` que casa decide. `prompt` é uma frase do `quando` do fluxo,
 *  com `{id}` no lugar do id. `papel` é a booleana do `equipe.json` que a entrada do fluxo exige; `quem`, a regra de
 *  a quem o passo cabe. `troca_branch`: o fluxo troca a branch da pasta do projeto (a página avisa antes). */
export const PASSOS = [
  { caso: "publicar", quando: (i) => i.status === "concluida" && faltaSo(i, /publicar no ELM/), fluxo: "sa-elm.publicar", rotulo: "Publicar no ELM", prompt: "publicar a {id}", papel: null, quem: "publicar" },
  { caso: "encerrar", quando: (i) => i.coluna === "encerramento", fluxo: "sa-desenvolver.encerrar", rotulo: "Encerrar o item", prompt: "fecha a {id}", papel: "desenvolvedor", quem: "em-curso" },
  { caso: "terminal", quando: (i) => TERMINAIS.includes(i.status), fluxo: null, rotulo: null, texto: "Item encerrado: não há próximo passo." },
  { caso: "impedida", quando: (i) => i.status === "impedida", fluxo: null, acao: "liberar", rotulo: "Liberar o item", quem: "situacao" },
  { caso: "triar", quando: (i) => fb(i) && i.status === "nova", fluxo: "sa-triar.triar", rotulo: "Triar", prompt: "triar a {id}", papel: null, quem: "equipe" },
  { caso: "prototipo", quando: (i) => fb(i) && i.coluna === "em-prototipacao", fluxo: "sa-especificar.prototipo", rotulo: "Seguir no protótipo", prompt: "gerar o protótipo da {id}", papel: null, quem: "prototipo" },
  { caso: "refinar", quando: (i) => fb(i) && i.status === "aceita", fluxo: "sa-refinar.detalhar", rotulo: "Refinar a ficha", prompt: "refinar a {id}", papel: null, quem: "especificacao" },
  { caso: "puxar", quando: (i) => fb(i) && i.status === "elegivel", fluxo: "sa-desenvolver.iniciar", rotulo: "Puxar para desenvolvimento", prompt: "pegar a {id}", papel: "desenvolvedor", quem: "desenvolvimento", troca_branch: true },
  { caso: "autopilot", quando: (i) => fb(i) && i.status === "em-andamento" && CODIFICANDO.includes(i.coluna) && autopilot(i) && rodando(i), fluxo: "sa-desenvolver.codificar", rotulo: "Na IA autopilot: o agente está num passo", prompt: "autopilot {id}", papel: "desenvolvedor", quem: "em-curso", espera: true },
  // parada (ou sem passo aberto), a IA autopilot só volta pelo pedido da pessoa, na worktree: a autonomia não troca
  { caso: "retomar-autopilot", quando: (i) => fb(i) && i.status === "em-andamento" && CODIFICANDO.includes(i.coluna) && autopilot(i), fluxo: "sa-desenvolver.codificar", rotulo: "Retomar na IA autopilot", prompt: "autopilot {id}", papel: "desenvolvedor", quem: "em-curso" },
  { caso: "codificar", quando: (i) => fb(i) && i.status === "em-andamento" && CODIFICANDO.includes(i.coluna), fluxo: "sa-desenvolver.codificar", rotulo: "Retomar a codificação", prompt: "retoma a {id}", papel: "desenvolvedor", quem: "em-curso", troca_branch: true },
  { caso: "revisar-mr", quando: (i) => fb(i) && i.status === "em-andamento" && i.coluna === "pr-aberto", fluxo: "sa-revisar.mr", rotulo: "Revisar o MR", prompt: "revisa o MR da {id}", papel: "desenvolvedor", quem: "nao-autor" },
  { caso: "moldar", quando: (i) => i.tipo === "épico" && i.status === "a-moldar", fluxo: "sa-refinar.moldar", rotulo: "Moldar o épico", prompt: "moldar o {id}", papel: null, quem: "especificacao" },
  { caso: "prd", quando: (i, c) => i.tipo === "épico" && i.status === "em-especificacao" && !c.prd_aprovado, fluxo: "sa-prd.prd", rotulo: "Escrever o PRD", prompt: "escrever o PRD do {id}", papel: null, quem: "especificacao" },
  { caso: "fatiar", quando: (i) => i.tipo === "épico" && i.status === "em-especificacao", fluxo: "sa-refinar.fatiar", rotulo: "Fatiar o épico", prompt: "fatiar o {id}", papel: null, quem: "especificacao" },
  { caso: "fatiado", quando: (i) => i.tipo === "épico" && i.status === "fatiado", fluxo: null, rotulo: null, texto: "Épico fatiado: o trabalho segue nas fatias." },
  { caso: "atender", quando: (i) => i.tipo === "sustentação" && ["nova", "em-andamento"].includes(i.status), fluxo: "sa-atender.atender", rotulo: "Atender", prompt: "atender o {id}", papel: null, quem: "atendimento" },
  { caso: "consultar", quando: () => true, fluxo: "sa-status.item", rotulo: "Consultar o item", prompt: "{id}", papel: null, quem: "equipe" },
];

/** As alternativas de um caso: outros caminhos que só a pessoa sabe se valem. */
export const ALTERNATIVAS = [
  // o protótipo e o refinamento andam juntos: com um em curso, o outro continua a um clique
  { caso: "refinar-junto", quando: (i) => fb(i) && i.coluna === "em-prototipacao", fluxo: "sa-refinar.detalhar", rotulo: "Refinar a ficha", prompt: "refinar a {id}", papel: null, quem: "especificacao" },
  { caso: "mr-aprovado", quando: (i) => fb(i) && i.status === "em-andamento" && i.coluna === "pr-aberto", fluxo: "sa-desenvolver.encerrar", rotulo: "O MR foi aprovado: encerrar", prompt: "o MR da {id} foi aprovado", papel: "desenvolvedor", quem: "autor" },
  { caso: "consultar", quando: (i, c, principal) => !TERMINAIS.includes(i.status) && principal?.caso !== "consultar", fluxo: "sa-status.item", rotulo: "Consultar o item", prompt: "{id}", papel: null, quem: "equipe" },
];

const PAPEL = { desenvolvedor: "desenvolvedor", especificador: "especificador", produto: "produto" };
const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ou ${xs.at(-1)}`);

/** A quem o passo cabe e se cabe a quem está na página. `ctx`: { usuario, membros, tarefas (as linhas do item nas
 *  sprints, da mais nova para a mais antiga), autor_mr }. Devolve { ok, regra, texto, usuarios, motivo }. */
export function quemPode(passo, item, ctx) {
  const u = ctx.usuario ?? null, membros = ctx.membros ?? [];
  const nome = (x) => membros.find((m) => m.usuario === x)?.nome ?? x;
  const com = (papel) => membros.filter((m) => m[papel] === true).map((m) => m.usuario);
  const aberta = (trabalho) => (ctx.tarefas ?? []).find((t) => t.trabalho === trabalho && !t.concluida_em && t.responsavel)?.responsavel ?? null;
  const emCurso = (ctx.tarefas ?? []).find((t) => t.iniciada_em && !t.concluida_em && t.responsavel)?.responsavel ?? item.responsavel ?? null;
  const papel = passo.papel ?? null, temPapel = !papel || u?.[papel] === true || (papel === "especificador" && u?.produto === true);  // produto é dono da especificação: passa onde o papel é especificador
  const resp = (regra, quem, senao, textoSenao, produto = false) => {
    if (!quem) return { regra, usuarios: senao, texto: textoSenao, ok: Boolean(u) && temPapel && (senao === null || senao.includes(u.usuario)) };
    const usuarios = [...new Set([quem, ...(produto ? com("produto") : [])])];
    return { regra, usuarios, texto: `Cabe a ${nome(quem)}${produto ? ", ou a quem tem produto" : ""}.`, ok: Boolean(u) && usuarios.includes(u.usuario) && (temPapel || (produto && u.produto === true)) };
  };
  let r;
  if (passo.quem === "situacao") r = { regra: "situacao", usuarios: [...new Set([...com("produto"), ...(emCurso ? [emCurso] : [])])], texto: "Cabe a quem tem produto ou ao responsável da tarefa em curso.", ok: item.pode === true };
  else if (passo.quem === "publicar") {  // o texto já foi aprovado: publica quem encerra (desenvolvedor) ou o especificador
    const usuarios = [...new Set([...com("desenvolvedor"), ...com("especificador"), ...com("produto")])];
    r = { regra: "publicar", usuarios, texto: "Cabe a quem é desenvolvedor ou especificador, ou a quem tem produto.", ok: Boolean(u) && usuarios.includes(u.usuario) };
  } else if (passo.quem === "papel") r = { regra: "papel", usuarios: com(papel), texto: `Cabe a quem é ${PAPEL[papel]}.`, ok: Boolean(u) && temPapel };
  else if (passo.quem === "prototipo") r = resp("prototipo", aberta("prototipação"), null, "Cabe a qualquer pessoa da equipe.", true);
  else if (passo.quem === "especificacao") r = resp("especificacao", aberta("especificação"), null, "Cabe a qualquer pessoa da equipe.", true);
  else if (passo.quem === "desenvolvimento") r = resp("desenvolvimento", aberta("desenvolvimento"), com("desenvolvedor"), "A tarefa de desenvolvimento está sem responsável: cabe a qualquer desenvolvedor.");
  else if (passo.quem === "atendimento") r = resp("atendimento", aberta("atendimento"), null, "O atendimento está sem responsável: cabe a qualquer pessoa da equipe.");
  else if (passo.quem === "em-curso") r = resp("em-curso", emCurso, com("desenvolvedor"), "Sem responsável em curso: cabe a qualquer desenvolvedor.");
  else if (passo.quem === "autor") r = resp("autor", ctx.autor_mr ?? item.responsavel ?? null, com("desenvolvedor"), "Sem autor conhecido: cabe a qualquer desenvolvedor.");
  else if (passo.quem === "nao-autor") {
    // a revisão de outro desenvolvedor é a recomendada, não a obrigatória: o autor também pode revisar (a sa-revisar.mr avisa)
    const autor = ctx.autor_mr ?? item.responsavel ?? null, usuarios = [...com("desenvolvedor").filter((x) => x !== autor), ...com("desenvolvedor").filter((x) => x === autor)];
    const doAutor = Boolean(u) && u.usuario === autor;
    r = { regra: "nao-autor", usuarios, texto: doAutor ? "Você é o autor do MR: o recomendado é a revisão de outro desenvolvedor, mas você também pode revisar."
      : `Cabe a um desenvolvedor; o recomendado é quem não é o autor do MR${autor ? ` (${nome(autor)})` : ""}.`, ok: Boolean(u) && temPapel };
  } else r = { regra: "equipe", usuarios: null, texto: "Cabe a qualquer pessoa da equipe.", ok: Boolean(u) };
  if (!r.ok && !r.motivo) {
    r.motivo = !u ? `${FORA_DA_EQUIPE.charAt(0).toUpperCase() + FORA_DA_EQUIPE.slice(1)}.` : !temPapel && !(r.usuarios ?? []).includes(u.usuario) ? `Você não é ${PAPEL[papel]}.`
      : r.usuarios?.length ? `Cabe a ${lista(r.usuarios.map(nome))}.` : !temPapel ? `Você não é ${PAPEL[papel]}.` : "Não cabe a você.";
  }
  return { ...r, motivo: r.ok ? null : r.motivo };
}

const TEXTO = {
  rede: "Pela rede, a página só mostra: o agente abre só para quem rodou o sabia painel, na própria máquina.",
  "fora-da-equipe": `${FORA_DA_EQUIPE.charAt(0).toUpperCase() + FORA_DA_EQUIPE.slice(1)}.`,
  "sem-cli": "Nenhuma CLI de agente pronta neste projeto.",
  "sem-terminal": "O terminal desta página não está disponível.",
  autopilot: "O item está na IA autopilot, num passo agora: o agente para com \"precisa da pessoa\" quando precisar de você.",
  gravacao: "O quadro não grava agora.",
};

/** Monta um passo para a página: o fluxo, o agente, a frase, a quem cabe e se o botão dispara. `ctx` traz também
 *  { local, terminal: { disponivel }, clis (as do `clisDoProjeto`), gravacao: { ok, motivo } }. O primeiro motivo que
 *  impede, nesta ordem: rede, fora da equipe, papel, sem CLI, sem terminal. */
function montar(passo, item, ctx) {
  const cabe = passo.fluxo || passo.acao ? quemPode(passo, item, ctx) : null;
  const agente = passo.fluxo ? AGENTES[passo.fluxo] : null;
  const clis = passo.fluxo ? (ctx.clis ?? []).map((c) => ({ id: c.id, nome: c.nome, ok: Boolean(c.comando) && c.agentes.includes(agente),
    falta: !c.comando ? `o comando ${c.binario} não foi achado` : `falta o agente ${agente} no projeto: rode sabia agentes gerar --gravar` })) : [];
  let motivo = null, texto = null;
  const nega = (m, t) => { if (!motivo) { motivo = m; texto = t ?? TEXTO[m]; } };
  if (passo.fluxo || passo.acao) {
    if (!ctx.local) nega("rede");
    if (!ctx.usuario) nega("fora-da-equipe");
    if (!cabe.ok) nega("papel", cabe.motivo);
    if (passo.espera) nega("autopilot");
    if (passo.acao) { if (!ctx.gravacao?.ok) nega("gravacao", `O quadro não grava agora: ${ctx.gravacao?.motivo ?? "sem permissão"}.`); }
    else {
      if (!clis.some((c) => c.ok)) nega("sem-cli", `Nenhuma CLI de agente pronta neste projeto${clis.length ? `: ${clis.map((c) => `${c.nome} (${c.falta})`).join("; ")}` : ""}.`);
      if (!ctx.terminal?.disponivel) nega("sem-terminal");
    }
  }
  return {
    caso: passo.caso, fluxo: passo.fluxo ?? null, agente, clis: clis.filter((c) => c.ok).map((c) => c.id), acao: passo.acao ?? null, rotulo: passo.rotulo ?? null,
    prompt: passo.prompt ? passo.prompt.replace("{id}", item.id) : null, troca_branch: passo.troca_branch === true, texto: passo.texto ?? null,
    cabe: cabe && { ok: cabe.ok, regra: cabe.regra, texto: cabe.texto, usuarios: cabe.usuarios },
    dispara: { ok: Boolean(passo.fluxo || passo.acao) && !motivo, motivo, texto },
  };
}

/** O próximo passo do item e as alternativas. O prompt só leva letras, números, espaço, `!` e `-`. */
export function proximoPasso(item, ctx = {}) {
  const p = PASSOS.find((x) => x.quando(item, ctx));
  const passo = montar(p, item, ctx);
  passo.alternativas = p.fluxo || p.acao ? ALTERNATIVAS.filter((a) => a.quando(item, ctx, p)).map((a) => montar(a, item, ctx)) : [];
  for (const x of [passo, ...passo.alternativas]) if (x.prompt && !/^[\p{L}\p{N} !-]+$/u.test(x.prompt)) throw new Error(`prompt inválido para ${item.id}`);
  return passo;
}

/** O passo (principal ou alternativa) pelo `caso`: é assim que o servidor refaz a conta no disparo. */
export function passoPorCaso(item, ctx, caso) {
  const p = proximoPasso(item, ctx);
  return [p, ...p.alternativas].find((x) => x.caso === caso) ?? null;
}
