// O que o diálogo de cada ação sem agente mostra e pede. Ação nova: uma entrada aqui, com os campos que o `acoes/` espera.
import { dataBr, esc } from "./texto.mjs";

export const nota = (t) => `<p class="nota">${t}</p>`;
export const texto = (rotulo, nome, max, mais = "") => `<label>${rotulo}<textarea name="${nome}" maxlength="${max}"${mais}></textarea></label>`;

/** ação → (o que ela usa) → o HTML. `c` é o item e `ctx`, o do `abrirTransicao`; `m` é o motivo do impedimento, `sp` a sprint
 *  aberta, `nova` e `sust` dizem se o item é novo e se é sustentação, e `eu` é quem está no painel. */
const CAMPOS = {
  impedir: ({ c, hoje, nomeDe, nova }) => texto(nova ? "Por que agora não, ou o que impede" : "O que impede", "motivo", 300, " required")
    + `<label>Quem impede (itens, áreas ou pessoas, separados por vírgula)${nova ? " — dispensável ao adiar" : ""}<input type="text" name="por" maxlength="200" placeholder="pag-ft-012, externo: infraestrutura" autocomplete="off"${nova ? "" : " required"}></label>`
    + `<label>Até quando (${nova ? "para adiar" : "opcional; use para adiar"})<input type="date" name="ate" min="${hoje}"></label>`
    + nota(`O item volta para ${esc(nomeDe(c.status))} quando for liberado.${c.status === "em-andamento" ? " Branch, MR e tarefa ficam como estão, e o item segue contando no WIP." : ""}`),
  liberar: ({ m, nomeDe }) => nota(esc(m?.texto ?? "sem motivo registrado") + (m?.por ? ` · por ${esc(m.por)}` : "") + (m?.desde ? ` · desde ${dataBr(m.desde)}` : "") + (m?.ate ? ` · até ${dataBr(m.ate)}` : ""))
    + `<p>O item volta para <b>${esc(m?.de ? nomeDe(m.de) : "o status anterior")}</b>.</p>`,
  cancelar: ({ c, nova, sust }) => texto(nova ? "Motivo da recusa" : "Motivo do cancelamento", "motivo", 300, nova ? "" : " required")
    + (nova ? '<label>Ou é duplicado de (id do item que fica)<input type="text" name="duplicada" maxlength="20" placeholder="pab-ft-031" autocomplete="off"></label>' : "")
    + nota(`O cancelamento não se desfaz pelo quadro.${c.tipo === "épico" ? " No épico a moldar, a decisão de não investir fica também na ficha dele." : sust ? " O motivo vai também à Resposta do registro." : " A pasta da spec sai da branch base; MR, branch e tarefa do EWM você fecha à parte."}`),
  "para-sprint": ({ c, ctx, sp, nomeDe, pessoas }) => `<p>Entra uma tarefa de <b>${esc(ctx.trabalho ?? "trabalho")}</b> na ${esc(sp)}, sem data de início.</p>`
    + `<label>Responsável<select name="responsavel"><option value="">sem responsável</option>${pessoas.map(([u, n]) => `<option value="${esc(u)}">${esc(n)}</option>`).join("")}</select></label>`
    + nota(`O status não muda: o item continua <b>${esc(nomeDe(c.status))}</b>.`),
  "para-backlog": ({ c, sp, nomeDe, sust }) => nota(`As tarefas abertas do item saem da ${esc(sp)}${c.status === "em-andamento" ? `, e ele volta a ${esc(nomeDe(sust ? "nova" : "elegivel"))}` : ""}. O início e a tarefa do EWM ficam anotados na obs do item.`),
  ordenar: ({ c, extra }) => nota(esc(c.id) + (extra.antes ? ` passa para antes de ${esc(extra.antes)}` : extra.depois ? ` passa para depois de ${esc(extra.depois)}` : " vai para o fim") + " na ordem do backlog."),
  aceitar: ({ c, ctx }) => '<label>Tamanho<select name="tamanho" required><option value="">escolha</option><option value="P">P · horas</option><option value="M">M · cerca de 1 dia</option><option value="G">G · 2 a 3 dias</option></select></label>'
    + '<label>Prioridade<select name="prioridade"><option value="">vale a ordem do backlog</option><option value="crítica">crítica (urgente)</option></select></label>'
    + `<label>Épico pai<select name="pai"><option value="">sem pai</option>${(ctx.epicos ?? []).map((e) => `<option value="${esc(e.id)}"${e.id === c.pai ? " selected" : ""}>${esc(e.id)} · ${esc(e.titulo ?? "")}</option>`).join("")}</select></label>`
    + nota("O item fica <b>aceita</b>. Maior que G é épico, e trocar o tipo ou procurar duplicado é da <code>sa-triar</code>. A ficha (regras e cenários) é da <code>sa-refinar.detalhar</code>."),
  "pedir-informacao": ({ c }) => texto("A pergunta", "pergunta", 200, " required")
    + `<label>Para quem<input type="text" name="para" maxlength="80" value="${esc(c.relator ?? "")}"></label>${nota("O item continua <b>nova</b>, com a pergunta na obs, e volta à fila quando ela for respondida.")}`,
  investir: ({ sp, nomeDe }) => `<p>A decisão de investimento é sua: a ficha do épico guarda a decisão com o seu nome, e o épico vai para <b>${esc(nomeDe("em-especificacao"))}</b>${sp ? `, com a tarefa de especificação na ${esc(sp)}` : ""}.</p>`
    + nota("O código conferiu que o pitch existe e está sem decisão; se ele está bom é de quem aprova. O PRD é da <code>sa-prd.prd</code>."),
  "nao-investir": () => texto("Por que não investir", "motivo", 300, " required") + nota("A ficha do épico guarda a decisão com o seu nome, e o épico fica cancelado. A pasta do épico fica."),
  "aprovar-prd": ({ nomeDe }) => `<p>A sua aprovação do PRD fica na ficha do épico. O épico continua em ${esc(nomeDe("em-especificacao"))}: a aprovação destrava o fatiamento.</p>${nota("Em aberto não impede a aprovação: bloqueia só o que depende dele. Mudança depois da aprovação pede a aprovação de novo.")}`,
  "aprovar-ficha": ({ nomeDe }) => `<p>A ficha ganha o seu <b>Aprovado</b>, e o item fica <b>${esc(nomeDe("elegivel"))}</b>.</p>${nota("As regras e os cenários são de quem aprova.")}`,
  prototipar: ({ sp, nomeDe, eu, pessoas }) => `<p>Entra uma tarefa de <b>prototipação</b>${sp ? ` na ${esc(sp)}` : ""}.</p>`
    + `<label>Responsável<select name="responsavel"><option value="">sem responsável</option>${pessoas.map(([u, n]) => `<option value="${esc(u)}"${u === eu ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`
    + '<label>Quando<select name="quando"><option value="hoje">começa hoje</option><option value="planejar">só planejar</option></select></label>'
    + nota(`O status não muda: quem leva o item a <b>${esc(nomeDe("elegivel"))}</b> é a especificação, com a ficha aprovada.`),
  "encerrar-prototipo": ({ c, nomeDe }) => `<p>A tarefa de prototipação termina hoje, e o item continua <b>${esc(nomeDe(c.status))}</b>.</p>${nota("A resposta do cliente fica registrada pela <code>sa-especificar.prototipo</code>.")}`,
  "desaprovar-ficha": ({ nomeDe }) => texto("Por que a aprovação sai", "motivo", 300, " required") + nota(`A ficha fica sem aprovação, e o item volta a <b>${esc(nomeDe("aceita"))}</b>, com o porquê na obs.`),
  assumir: ({ c, ctx, sp, sust, eu }) => sust ? `<p>O atendimento fica com você: o item vai para <b>em andamento</b>, com o seu usuário no backlog, no registro e na tarefa de atendimento${sp ? ` da ${esc(sp)}` : ""}, iniciada hoje.</p>`
    : `<p>A especificação do épico fica com você: o responsável no backlog e a tarefa de especificação${sp ? ` da ${esc(sp)}` : ""}.</p>${c.responsavel && c.responsavel !== eu ? nota(`Hoje está com <b>${esc(ctx.pessoas?.[c.responsavel] ?? c.responsavel)}</b>: gravar troca o responsável.`) : ""}`,
  concluir: ({ c, sust }) => sust ? texto("A resposta enviada", "resposta", 4000, ' required style="min-height:140px"') + nota("<b>Sem dado que identifique pessoas:</b> o registro vai para o git. O item fica concluído hoje, no backlog e na sprint.")
    : `<p>${c.mrs?.length > 1 ? `Os ${c.mrs.length} MRs do item já foram mesclados` : "O MR do item já foi mesclado"}${c.mesclado?.em ? ` em ${dataBr(c.mesclado.em)}` : ""}: o item fica <b>concluído</b>, no backlog e na sprint${c.pai ? `, e o épico ${esc(c.pai)} fecha se esta era a última fatia` : ""}.</p>`
      + nota("Só a conclusão é registrada aqui. O archive da spec, a publicação no ELM e a worktree seguem pela <code>sa-desenvolver.encerrar</code>: o card avisa o que ficou por fechar."),
};

/** Os campos do diálogo da ação `tipo`, em HTML. */
export function camposDaAcao(tipo, c, ctx) {
  return CAMPOS[tipo]?.({ c, ctx, hoje: ctx.hoje, m: c.motivo, sp: ctx.sprint, extra: ctx.extra ?? {}, nomeDe: ctx.nomeDe ?? ((s) => s), nova: c.status === "nova", sust: c.tipo === "sustentação",
    eu: ctx.usuario?.usuario, pessoas: Object.entries(ctx.pessoas ?? {}) }) ?? "";
}
