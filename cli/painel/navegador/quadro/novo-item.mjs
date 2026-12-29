// O formulário do item novo.
import { usoDaTag } from "../../../projeto/tags.mjs";
import { ligarCampoDeTags } from "../campo-de-tags.mjs";
import { gravarAcao, mostrarGravado } from "../comum.mjs";
import { EPICOS, modal } from "./acao.mjs";
import { BASE, gravacao, Q } from "./estado.mjs";
import { esc } from "../texto.mjs";
import { TERMINAL } from "../../../projeto/backlog.mjs";

// o item novo: o cadastro comum, sem agente — a linha no fim do backlog e o corpo mínimo, num commit
const CATS = [["AT", "atendimento"], ["IM", "implantação"], ["BD", "banco de dados"], ["IN", "infraestrutura"], ["OP", "operação"], ["EX", "apoio a outras equipes"]];
export function novoItem() {
  const eu = gravacao.usuario?.usuario ?? "", produto = gravacao.usuario?.produto === true, outros = (Q.ativos ?? []).filter((u) => u !== eu);
  const TIPOS = [["fatia", "Fatia"], ["bug", "Bug"], ["sustentação", "Sustentação"], ["épico", "Épico"]];
  modal.innerHTML = `<form method="dialog" class="novo-item"><h2 id="modal-titulo">Novo item</h2><p class="sub">Entra no fim do Product Backlog.${eu ? ` Você (${esc(eu)}) fica como quem cadastrou.` : ""}</p>`
    + `<div class="tipos" role="radiogroup" aria-label="Tipo">${TIPOS.map(([v, n], k) => `<button type="button" role="radio" data-tipo="${v}" aria-checked="${k === 0}"><i class="t" aria-hidden="true"></i>${n}</button>`).join("")}</div>`
    // os campos curtos lado a lado; o texto mais longo vai em caixa de várias linhas, na largura toda
    + '<div class="linha-tit"><label data-so="sustentação">Categoria<select name="categoria">' + CATS.map(([id, n]) => `<option value="${id}">${id} · ${n}</option>`).join("") + "</select></label>"
    + '<label>Título<input type="text" name="titulo" required maxlength="120" autocomplete="off"></label></div><ul class="parecidos" hidden></ul>'
    + '<label><span data-rotulo>O pedido</span><textarea name="pedido" rows="4" maxlength="600" required></textarea></label>'
    + '<label>Tags <small>opcional · separadas por vírgula</small><input type="text" name="tags" maxlength="160" list="tags-novo" placeholder="pagamento, legado" autocomplete="off"></label><ul class="parece-tag" hidden></ul>'
    + '<datalist id="tags-novo">' + (Q.tags ?? []).map((x) => `<option value="${esc(x.tag)}">${usoDaTag(x)}</option>`).join("") + "</datalist>"
    + '<label data-so="bug">Esperado<textarea name="esperado" rows="3" maxlength="300" placeholder="o que deveria acontecer"></textarea></label>'
    + '<label data-so="bug">Passos para reproduzir <small>opcional</small><textarea name="passos" rows="3" maxlength="300" placeholder="1. … 2. …"></textarea></label>'
    + '<div class="dois centro"><fieldset class="quem-p"><legend>Quem pediu</legend><div class="seg-q" role="group" aria-label="Quem pediu">'
    + '<button type="button" data-q="eu" aria-pressed="true">Eu</button>' + (outros.length ? '<button type="button" data-q="equipe" aria-pressed="false">Alguém da equipe</button>' : "") + '<button type="button" data-q="externo" aria-pressed="false">Externo</button></div>'
    + (outros.length ? `<select name="membro" aria-label="Quem da equipe" hidden>${outros.map((u) => `<option value="${esc(u)}">${esc(Q.pessoas[u] ? `${Q.pessoas[u]} · ${u}` : u)}</option>`).join("")}</select>` : "")
    + '<input type="text" name="externo" maxlength="70" placeholder="área ou pessoa de fora" aria-label="Área ou pessoa de fora" hidden><small class="ajuda" data-ajuda></small></fieldset>'
    + '<div class="urgente" data-menos="épico"><label class="sw"><input type="checkbox" name="urgente"><span class="trilho" aria-hidden="true"><i></i></span><span><b>Urgente</b><small>prioridade crítica · passa por cima do limite de WIP (acordos.json)</small></span></label>'
    + '<p class="aviso" data-urg hidden><span class="ponto ' + (produto ? "critico" : "atencao") + '"></span>' + (produto ? "Entra com prioridade <b>crítica</b>: a política de urgente do <code>acordos.json</code> deixa puxar acima do WIP."
      : "Você não tem o papel produto: o item entra <b>pedido como urgente</b> e quem tem produto confirma na triagem.") + "</p></div></div>"
    + '<label data-urg hidden>Por que é urgente<textarea name="porque" rows="3" maxlength="200"></textarea></label>'
    + '<details class="mais"><summary>Mais detalhes <small>opcional</small></summary><div class="dois">'
    + '<label>Nº no EWM (IB)<input type="text" name="ib" inputmode="numeric" pattern="\\d*" maxlength="12" placeholder="só o número"></label>'
    + (EPICOS.length ? `<label data-so="fatia bug">Épico pai<select name="pai"><option value="">— nenhum —</option>${EPICOS.map((x) => `<option value="${esc(x.id)}">${esc(x.id)} · ${esc(x.titulo ?? "")}</option>`).join("")}</select></label>` : "")
    + '<label data-so="sustentação">Prazo<input type="date" name="prazo"></label>'
    + '<label>Nasceu de outro item (origem)<input type="text" name="origem" maxlength="20" list="ids-novo" placeholder="pab-ft-011" autocomplete="off"></label>'
    + '</div><label data-so="sustentação">Origem do pedido<textarea name="origem_pedido" rows="3" maxlength="120" placeholder="chamado ESC…, EWM DM.…"></textarea></label><datalist id="ids-novo">' + Q.itens.map((c) => `<option value="${esc(c.id)}">${esc(c.titulo ?? "")}</option>`).join("") + "</datalist></details>"
    + '<p class="nota" data-nota></p><p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="submit" class="btn pri">Gravar e enviar</button></div></form>';
  const f = modal.querySelector("form"), erro = f.querySelector(".erro"), el = f.elements;
  const campoTags = ligarCampoDeTags(el.tags, f.querySelector(".parece-tag"), Q.tags ?? []);
  const NOTA = { fatia: "Entra como <b>nova</b>, com a ficha curta: a triagem é da <code>sa-triar</code>.", bug: "Entra como <b>nova</b>, com a ficha curta do bug: a triagem é da <code>sa-triar</code>.",
    "épico": "Entra <b>a moldar</b>, com a ficha e o pedido: o pitch é da <code>sa-refinar.moldar</code>.", "sustentação": "Entra como <b>nova</b>, com o registro: já fica na fila da <code>sa-atender</code>. Dado de cliente não vai aqui." };
  let tp = "fatia", q = "eu";
  const relator = () => (q === "equipe" ? el.membro.value : q === "externo" ? `externo: ${el.externo.value.trim()}` : eu);
  const acertar = () => {
    for (const b of f.querySelectorAll(".tipos button")) b.setAttribute("aria-checked", String(b.dataset.tipo === tp));
    for (const x of f.querySelectorAll("[data-so]")) x.hidden = !x.dataset.so.split(" ").includes(tp);
    for (const x of f.querySelectorAll('[data-menos="épico"]')) x.hidden = tp === "épico";
    for (const b of f.querySelectorAll(".seg-q button")) b.setAttribute("aria-pressed", String(b.dataset.q === q));
    if (el.membro) el.membro.hidden = q !== "equipe";
    el.externo.hidden = q !== "externo"; el.externo.required = q === "externo";
    f.querySelector("[data-ajuda]").innerHTML = `Vai para o <code>relator</code> do backlog como <code>${esc(relator() || "—")}</code>.`;
    f.querySelector(".linha-tit").classList.toggle("com-cat", tp === "sustentação");
    for (const x of f.querySelectorAll("[data-urg]")) x.hidden = !el.urgente.checked || tp === "épico";
    el.porque.required = el.urgente.checked && tp !== "épico";
    f.querySelector("[data-rotulo]").textContent = tp === "bug" ? "O que acontece hoje" : "O pedido";
    f.querySelector("[data-nota]").innerHTML = NOTA[tp];
  };
  // o duplicado: os itens abertos de título parecido e, no épico, também de pedido parecido, para a pessoa decidir
  const parecidos = () => {
    const palavras = el.titulo.value.toLowerCase().split(/\s+/).filter((p) => p.length > 3), ul = f.querySelector(".parecidos");
    const noTitulo = (c) => palavras.some((p) => (c.titulo ?? "").toLowerCase().includes(p));
    // o pedido é longo e quase sempre tem uma das palavras: parecido é o que tem ao menos metade delas
    const noPedido = (c) => palavras.length > 0 && palavras.filter((p) => (c.pedido ?? "").toLowerCase().includes(p)).length * 2 >= palavras.length;
    const abertos = Q.itens.filter((c) => !TERMINAL.has(c.status)), achados = [...new Set([...abertos.filter(noTitulo), ...abertos.filter(noPedido)])].slice(0, 3);
    ul.hidden = !achados.length;
    ul.innerHTML = achados.map((c) => `<li>Parecido: <a href="/item/${encodeURIComponent(c.id)}" target="_blank" rel="noopener">${esc(c.id)}</a> · ${esc(c.titulo ?? "")}</li>`).join("");
  };
  f.querySelector(".tipos").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { tp = b.dataset.tipo; acertar(); } });
  f.querySelector(".seg-q").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { q = b.dataset.q; acertar(); (q === "externo" ? el.externo : q === "equipe" ? el.membro : b).focus(); } });
  f.addEventListener("input", (e) => (e.target === el.titulo ? parecidos() : acertar()));
  el.urgente.addEventListener("change", () => { acertar(); if (el.urgente.checked) el.porque.focus(); });
  acertar();
  f.querySelector("[data-fechar]").addEventListener("click", () => modal.close());
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    // só vai o que vale para o tipo; o servidor confere tudo de novo
    const v = (n) => (el[n] ? el[n].value.trim() : ""), fb = tp === "fatia" || tp === "bug", sust = tp === "sustentação", ep = tp === "épico";
    if (campoTags.pendentes().length) { erro.textContent = "Escolha, para cada tag nova parecida com uma que já existe, a que já existe ou criar a nova."; erro.hidden = false; el.tags.focus(); return; }
    const acao = { tipo: "criar", item: tp, titulo: el.titulo.value, pedido: el.pedido.value, quem: relator(), ib: v("ib"), origem: v("origem"),
      ...(sust ? { categoria: el.categoria.value, prazo: v("prazo"), origem_pedido: v("origem_pedido") } : {}), ...(fb ? { pai: v("pai") } : {}),
      ...(tp === "bug" ? { esperado: v("esperado"), passos: v("passos") } : {}), ...(!ep && el.urgente.checked ? { urgente: true, porque: v("porque") } : {}),
      ...(campoTags.tags().length ? { tags: campoTags.tags(), tags_novas_confirmadas: campoTags.confirmadas() } : {}) };
    const botao = f.querySelector('[type="submit"]');
    botao.disabled = true; botao.textContent = "Gravando…"; erro.hidden = true;
    try {
      const r = await gravarAcao(BASE, acao);
      mostrarGravado(modal, `${esc(r.id)} criado`, r, "Atualizar o quadro");

    } catch (x) { erro.textContent = x.message; erro.hidden = false; botao.disabled = false; botao.textContent = "Gravar e enviar"; }
  });
  modal.classList.add("largo");
  modal.addEventListener("close", () => modal.classList.remove("largo"), { once: true });
  modal.showModal(); el.titulo.focus();
}
