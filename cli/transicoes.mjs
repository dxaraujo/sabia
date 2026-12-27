// O diálogo das ações sem agente, o mesmo no quadro e na página do item: mostra o que vai mudar, pede o que falta e
// só grava com a confirmação, pelo `POST /acao` (as regras estão no `acoes.mjs`). Roda no navegador: a função vai
// serializada na página, que precisa ter o `<dialog id="modal">`.

/** Define `window.sabiaTransicao(tipo, item, ctx)`. `item`: { id, titulo, tipo, status, motivo, relator, responsavel };
 *  `ctx`: { token, hoje, rotulo, pessoas (usuario → nome), epicos [{ id, titulo }], sprint (a chave da aberta),
 *  trabalho (o da tarefa que entra na sprint), alerta (o desvio que a pessoa aceita ao gravar: farol, titulo, linhas, botao), nomeDe(status), usuario, extra (o que vai junto na ação: antes, depois) }. */
export function clienteTransicoes() {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const dataBr = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") ? d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : d ?? "");
  const nota = (t) => '<p class="nota">' + t + "</p>";
  const texto = (rotulo, nome, max, mais = "") => "<label>" + rotulo + '<textarea name="' + nome + '" maxlength="' + max + '"' + mais + "></textarea></label>";
  const ROTULO = { impedir: "Impedir", liberar: "Liberar", cancelar: "Cancelar o item", "para-sprint": "Levar para a sprint", "para-backlog": "Devolver ao backlog", ordenar: "Mudar a prioridade",
    aceitar: "Aceitar na triagem", "pedir-informacao": "Pedir informação", investir: "Investir no épico", "nao-investir": "Não investir", "aprovar-prd": "Aprovar o PRD",
    "aprovar-ficha": "Aprovar a ficha", "desaprovar-ficha": "Tirar a aprovação da ficha", assumir: "Assumir", concluir: "Concluir",
    prototipar: "Abrir a tarefa de protótipo", "encerrar-prototipo": "Encerrar o protótipo" };
  window.sabiaTransicao = (tipo, c, ctx = {}) => {
    const modal = document.querySelector("#modal"), hoje = ctx.hoje, m = c.motivo, sp = ctx.sprint, extra = ctx.extra ?? {};
    const nomeDe = ctx.nomeDe ?? ((s) => s), nova = c.status === "nova", sust = c.tipo === "sustentação", eu = ctx.usuario?.usuario;
    const pessoas = Object.entries(ctx.pessoas ?? {});
    const al = ctx.alerta, cor = al?.farol === "vermelho" ? "critico" : "atencao", enviar = al?.botao ?? "Gravar e enviar";
    let campos = "";
    if (tipo === "impedir") campos = texto(nova ? "Por que agora não, ou o que impede" : "O que impede", "motivo", 300, " required")
      + "<label>Quem impede (itens, áreas ou pessoas, separados por vírgula)" + (nova ? " — dispensável ao adiar" : "") + '<input type="text" name="por" maxlength="200" placeholder="pag-ft-012, externo: infraestrutura" autocomplete="off"' + (nova ? "" : " required") + "></label>"
      + "<label>Até quando (" + (nova ? "para adiar" : "opcional; use para adiar") + ')<input type="date" name="ate" min="' + hoje + '"></label>'
      + nota("O item volta para " + esc(nomeDe(c.status)) + " quando for liberado." + (c.status === "em-andamento" ? " Branch, MR e tarefa ficam como estão, e o item segue contando no WIP." : ""));
    else if (tipo === "liberar") campos = nota(esc(m?.texto ?? "sem motivo registrado") + (m?.por ? " · por " + esc(m.por) : "") + (m?.desde ? " · desde " + dataBr(m.desde) : "") + (m?.ate ? " · até " + dataBr(m.ate) : ""))
      + "<p>O item volta para <b>" + esc(m?.de ? nomeDe(m.de) : "o status anterior") + "</b>.</p>";
    else if (tipo === "cancelar") campos = texto(nova ? "Motivo da recusa" : "Motivo do cancelamento", "motivo", 300, nova ? "" : " required")
      + (nova ? '<label>Ou é duplicado de (id do item que fica)<input type="text" name="duplicada" maxlength="20" placeholder="pab-ft-031" autocomplete="off"></label>' : "")
      + nota("O cancelamento não se desfaz pelo quadro." + (c.tipo === "épico" ? " No épico a moldar, a decisão de não investir fica também na ficha dele." : sust ? " O motivo vai também à Resposta do registro." : " A pasta da spec sai da branch base; MR, branch e tarefa do EWM você fecha à parte."));
    else if (tipo === "para-sprint") campos = "<p>Entra uma tarefa de <b>" + esc(ctx.trabalho ?? "trabalho") + "</b> na " + esc(sp) + ", sem data de início.</p>"
      + '<label>Responsável<select name="responsavel"><option value="">sem responsável</option>' + pessoas.map(([u, n]) => '<option value="' + esc(u) + '">' + esc(n) + "</option>").join("") + "</select></label>"
      + nota("O status não muda: o item continua <b>" + esc(nomeDe(c.status)) + "</b>.");
    else if (tipo === "para-backlog") campos = nota("As tarefas abertas do item saem da " + esc(sp) + (c.status === "em-andamento" ? ", e ele volta a " + esc(nomeDe(sust ? "nova" : "elegivel")) : "") + ". O início e a tarefa do EWM ficam anotados na obs do item.");
    else if (tipo === "ordenar") campos = nota(esc(c.id) + (extra.antes ? " passa para antes de " + esc(extra.antes) : extra.depois ? " passa para depois de " + esc(extra.depois) : " vai para o fim") + " na ordem do backlog.");
    else if (tipo === "aceitar") campos = '<label>Tamanho<select name="tamanho" required><option value="">escolha</option><option value="P">P · horas</option><option value="M">M · cerca de 1 dia</option><option value="G">G · 2 a 3 dias</option></select></label>'
      + '<label>Prioridade<select name="prioridade"><option value="">vale a ordem do backlog</option><option value="crítica">crítica (urgente)</option></select></label>'
      + '<label>Épico pai<select name="pai"><option value="">sem pai</option>' + (ctx.epicos ?? []).map((e) => '<option value="' + esc(e.id) + '"' + (e.id === c.pai ? " selected" : "") + ">" + esc(e.id) + " · " + esc(e.titulo ?? "") + "</option>").join("") + "</select></label>"
      + nota("O item fica <b>aceita</b>. Maior que G é épico, e trocar o tipo ou procurar duplicado é da <code>sa-triar</code>. A ficha (regras e cenários) é da <code>sa-refinar.detalhar</code>.");
    else if (tipo === "pedir-informacao") campos = texto("A pergunta", "pergunta", 200, " required")
      + '<label>Para quem<input type="text" name="para" maxlength="80" value="' + esc(c.relator ?? "") + '"></label>' + nota("O item continua <b>nova</b>, com a pergunta na obs, e volta à fila quando ela for respondida.");
    else if (tipo === "investir") campos = "<p>A decisão de investimento é sua: a ficha do épico guarda a decisão com o seu nome, e o épico vai para <b>" + esc(nomeDe("em-especificacao")) + "</b>" + (sp ? ", com a tarefa de especificação na " + esc(sp) : "") + ".</p>"
      + nota("O código conferiu que o pitch existe e está sem decisão; se ele está bom é de quem aprova. O PRD é da <code>sa-prd.prd</code>.");
    else if (tipo === "nao-investir") campos = texto("Por que não investir", "motivo", 300, " required") + nota("A ficha do épico guarda a decisão com o seu nome, e o épico fica cancelado. A pasta do épico fica.");
    else if (tipo === "aprovar-prd") campos = "<p>A sua aprovação do PRD fica na ficha do épico. O épico continua em " + esc(nomeDe("em-especificacao")) + ": a aprovação destrava o fatiamento.</p>" + nota("Em aberto não impede a aprovação: bloqueia só o que depende dele. Mudança depois da aprovação pede a aprovação de novo.");
    else if (tipo === "aprovar-ficha") campos = "<p>A ficha ganha o seu <b>Aprovado</b>, e o item fica <b>" + esc(nomeDe("elegivel")) + "</b>.</p>" + nota("As regras e os cenários são de quem aprova.");
    else if (tipo === "prototipar") campos = "<p>Entra uma tarefa de <b>prototipação</b>" + (sp ? " na " + esc(sp) : "") + ".</p>"
      + '<label>Responsável<select name="responsavel"><option value="">sem responsável</option>' + pessoas.map(([u, n]) => '<option value="' + esc(u) + '"' + (u === eu ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select></label>"
      + '<label>Quando<select name="quando"><option value="hoje">começa hoje</option><option value="planejar">só planejar</option></select></label>'
      + nota("O status não muda: quem leva o item a <b>" + esc(nomeDe("elegivel")) + "</b> é a especificação, com a ficha aprovada.");
    else if (tipo === "encerrar-prototipo") campos = "<p>A tarefa de prototipação termina hoje, e o item continua <b>" + esc(nomeDe(c.status)) + "</b>.</p>" + nota("A resposta do cliente fica registrada pela <code>sa-especificar.prototipo</code>.");
    else if (tipo === "desaprovar-ficha") campos = texto("Por que a aprovação sai", "motivo", 300, " required") + nota("A ficha fica sem aprovação, e o item volta a <b>" + esc(nomeDe("aceita")) + "</b>, com o porquê na obs.");
    else if (tipo === "assumir") campos = sust ? "<p>O atendimento fica com você: o item vai para <b>em andamento</b>, com o seu usuário no backlog, no registro e na tarefa de atendimento" + (sp ? " da " + esc(sp) : "") + ", iniciada hoje.</p>" + ""
      : "<p>A especificação do épico fica com você: o responsável no backlog e a tarefa de especificação" + (sp ? " da " + esc(sp) : "") + ".</p>" + (c.responsavel && c.responsavel !== eu ? nota("Hoje está com <b>" + esc(ctx.pessoas?.[c.responsavel] ?? c.responsavel) + "</b>: gravar troca o responsável.") : "");
    else if (tipo === "concluir") campos = sust ? texto("A resposta enviada", "resposta", 4000, ' required style="min-height:140px"') + nota("<b>Sem dado que identifique pessoas:</b> o registro vai para o git. O item fica concluído hoje, no backlog e na sprint.")
      : "<p>" + (c.mrs?.length > 1 ? "Os " + c.mrs.length + " MRs do item já foram mesclados" : "O MR do item já foi mesclado") + (c.mesclado?.em ? " em " + dataBr(c.mesclado.em) : "") + ": o item fica <b>concluído</b>, no backlog e na sprint" + (c.pai ? ", e o épico " + esc(c.pai) + " fecha se esta era a última fatia" : "") + ".</p>"
        + nota("Só a conclusão é registrada aqui. O archive da spec, a publicação no ELM e a worktree seguem pela <code>sa-desenvolver.encerrar</code>: o card avisa o que ficou por fechar.");
    modal.innerHTML = '<form method="dialog"><h2 id="modal-titulo">' + esc(ctx.rotulo ?? ROTULO[tipo] ?? tipo) + '</h2><p class="sub">' + esc(c.id) + " · " + esc(c.titulo ?? "") + "</p>" + (al ? '<div class="alerta" role="alert" style="display:grid;gap:8px;padding:12px;border-radius:8px;background:color-mix(in srgb,var(--' + cor + ') 12%,var(--card))">'
        + '<b style="display:flex;align-items:center;gap:8px"><span class="ponto ' + cor + '" aria-hidden="true"></span>' + esc(al.titulo) + "</b><ul>" + al.linhas.map((l) => "<li>" + esc(l) + "</li>").join("") + "</ul></div>" : "") + campos
      + (al?.motivo ? texto("Por que seguir assim (opcional)", "motivo", 300) : "") + (al ? nota("Fica registrado: o que está acima, o seu usuário e a data.") : "")
      + '<p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="submit" class="btn pri">' + esc(enviar) + "</button></div></form>";
    const f = modal.querySelector("form"), erro = f.querySelector(".erro");
    f.querySelector("[data-fechar]").addEventListener("click", () => modal.close());
    // na recusa da triagem vale o motivo ou o duplicado
    const dup = f.elements.duplicada, mot = f.elements.motivo;
    if (dup) { const acerta = () => { mot.required = !dup.value.trim(); }; dup.addEventListener("input", acerta); acerta(); }
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(f), acao = { tipo, id: c.id, ...extra, ...(al?.visto && { visto: al.visto }) };
      for (const k of ["quando", "motivo", "por", "ate", "responsavel", "tamanho", "prioridade", "pai", "pergunta", "para", "duplicada", "resposta"]) if (d.get(k)) acao[k] = d.get(k);
      const botao = f.querySelector('[type="submit"]');
      botao.disabled = true; botao.textContent = "Gravando…"; erro.hidden = true;
      try {
        const r = await (await fetch((ctx.base ?? "") + "/acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": ctx.token ?? "" }, body: JSON.stringify(acao) })).json();
        if (!r.ok) throw new Error(r.erro || "não gravou");
        modal.innerHTML = '<form method="dialog"><h2 id="modal-titulo">Gravado</h2><p class="sub">Commit “' + esc(r.commit) + "”, enviado para a branch base.</p>"
          + (r.avisos?.length ? "<ul>" + r.avisos.map((a) => "<li>" + esc(a) + "</li>").join("") + "</ul>" : "") + '<div class="botoes"><button type="submit" class="btn pri">Atualizar</button></div></form>';
        modal.addEventListener("close", () => location.reload(), { once: true });
        modal.querySelector("button").focus();
      } catch (x) { erro.textContent = x.message; erro.hidden = false; botao.disabled = false; botao.textContent = enviar; }
    });
    modal.showModal();
    f.querySelector("textarea,input,select")?.focus();
  };
}
