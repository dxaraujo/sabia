// O próximo passo do item, para a página do item do quadro: a tabela estática `PASSOS` diz, pelo estado do item, o
// fluxo dono, o agente, a frase que o chama e a quem cabe. É a `sa-status.item` (fluxo/sa-status/item/passos) em
// tabela; o `passo.test.mjs` confere uma contra a outra. Só lê: quem dispara é o `terminal.mjs`.

import { FORA_DA_EQUIPE } from "../projeto/perfil.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";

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
  { caso: "terminal", quando: (i) => TERMINAL.has(i.status), fluxo: null, rotulo: null, texto: "Item encerrado: não há próximo passo." },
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
  { caso: "consultar", quando: (i, c, principal) => !TERMINAL.has(i.status) && principal?.caso !== "consultar", fluxo: "sa-status.item", rotulo: "Consultar o item", prompt: "{id}", papel: null, quem: "equipe" },
];

const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ou ${xs.at(-1)}`);
const DA_EQUIPE = "Cabe a qualquer pessoa da equipe.";

/** O que as regras consultam: quem está na página, quem tem cada papel e quem está com cada tarefa do item. */
function consultas(passo, item, ctx) {
  const usuario = ctx.usuario ?? null, membros = ctx.membros ?? [], tarefas = ctx.tarefas ?? [], papel = passo.papel ?? null;
  return {
    usuario, papel, item, autor: ctx.autor_mr ?? item.responsavel ?? null,
    nome: (x) => membros.find((m) => m.usuario === x)?.nome ?? x,
    com: (p) => membros.filter((m) => m[p] === true).map((m) => m.usuario),
    // produto é dono da especificação: passa onde o papel é especificador
    temPapel: !papel || usuario?.[papel] === true || (papel === "especificador" && usuario?.produto === true),
    aberta: (trabalho) => tarefas.find((t) => t.trabalho === trabalho && !t.concluida_em && t.responsavel)?.responsavel ?? null,
    emCurso: tarefas.find((t) => t.iniciada_em && !t.concluida_em && t.responsavel)?.responsavel ?? item.responsavel ?? null,
  };
}

/** O passo que tem dono: cabe a `dono` e, com `ouProduto`, também a quem tem produto. */
function doDono(c, dono, ouProduto = false) {
  const usuarios = [...new Set([dono, ...(ouProduto ? c.com("produto") : [])])];
  return { usuarios, texto: `Cabe a ${c.nome(dono)}${ouProduto ? ", ou a quem tem produto" : ""}.`, ok: Boolean(c.usuario) && usuarios.includes(c.usuario.usuario) && (c.temPapel || (ouProduto && c.usuario.produto === true)) };
}
/** O passo sem dono: cabe a `usuarios` (nulo: a equipe toda). */
const semDono = (c, usuarios, texto) => ({ usuarios, texto, ok: Boolean(c.usuario) && c.temPapel && (usuarios === null || usuarios.includes(c.usuario.usuario)) });

/** A quem cabe cada `quem` da tabela dos passos: (consultas) → { usuarios, texto, ok }. */
const REGRAS = {
  equipe: (c) => ({ usuarios: null, texto: DA_EQUIPE, ok: Boolean(c.usuario) }),
  situacao: (c) => ({ usuarios: [...new Set([...c.com("produto"), ...(c.emCurso ? [c.emCurso] : [])])], texto: "Cabe a quem tem produto ou ao responsável da tarefa em curso.", ok: c.item.pode === true }),
  // o texto já foi aprovado: publica quem encerra (desenvolvedor) ou o especificador
  publicar: (c) => {
    const usuarios = [...new Set([...c.com("desenvolvedor"), ...c.com("especificador"), ...c.com("produto")])];
    return { usuarios, texto: "Cabe a quem é desenvolvedor ou especificador, ou a quem tem produto.", ok: Boolean(c.usuario) && usuarios.includes(c.usuario.usuario) };
  },
  prototipo: (c) => { const dono = c.aberta("prototipação"); return dono ? doDono(c, dono, true) : semDono(c, null, DA_EQUIPE); },
  especificacao: (c) => { const dono = c.aberta("especificação"); return dono ? doDono(c, dono, true) : semDono(c, null, DA_EQUIPE); },
  desenvolvimento: (c) => { const dono = c.aberta("desenvolvimento"); return dono ? doDono(c, dono) : semDono(c, c.com("desenvolvedor"), "A tarefa de desenvolvimento está sem responsável: cabe a qualquer desenvolvedor."); },
  atendimento: (c) => { const dono = c.aberta("atendimento"); return dono ? doDono(c, dono) : semDono(c, null, "O atendimento está sem responsável: cabe a qualquer pessoa da equipe."); },
  "em-curso": (c) => (c.emCurso ? doDono(c, c.emCurso) : semDono(c, c.com("desenvolvedor"), "Sem responsável em curso: cabe a qualquer desenvolvedor.")),
  autor: (c) => (c.autor ? doDono(c, c.autor) : semDono(c, c.com("desenvolvedor"), "Sem autor conhecido: cabe a qualquer desenvolvedor.")),
  // a revisão de outro desenvolvedor é a recomendada, não a obrigatória: o autor também pode revisar (a sa-revisar.mr avisa)
  "nao-autor": (c) => {
    const devs = c.com("desenvolvedor"), usuarios = [...devs.filter((x) => x !== c.autor), ...devs.filter((x) => x === c.autor)];
    const texto = c.usuario && c.usuario.usuario === c.autor ? "Você é o autor do MR: o recomendado é a revisão de outro desenvolvedor, mas você também pode revisar."
      : `Cabe a um desenvolvedor; o recomendado é quem não é o autor do MR${c.autor ? ` (${c.nome(c.autor)})` : ""}.`;
    return { usuarios, texto, ok: Boolean(c.usuario) && c.temPapel };
  },
};

function motivoDaRecusa(c, usuarios) {
  if (!c.usuario) return TEXTO["fora-da-equipe"];
  if (!c.temPapel && !(usuarios ?? []).includes(c.usuario.usuario)) return `Você não é ${c.papel}.`;
  if (usuarios?.length) return `Cabe a ${lista(usuarios.map(c.nome))}.`;
  return c.temPapel ? "Não cabe a você." : `Você não é ${c.papel}.`;
}

/** A quem o passo cabe e se cabe a quem está na página. `ctx`: { usuario, membros, tarefas (as linhas do item nas
 *  sprints, da mais nova para a mais antiga), autor_mr }. Devolve { ok, regra, texto, usuarios, motivo }. */
export function quemPode(passo, item, ctx) {
  const regra = Object.hasOwn(REGRAS, passo.quem ?? "") ? passo.quem : "equipe", c = consultas(passo, item, ctx), r = REGRAS[regra](c);
  return { regra, ...r, motivo: r.ok ? null : motivoDaRecusa(c, r.usuarios) };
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
