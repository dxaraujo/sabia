// Desenha a cerimônia no estado de agora: a faixa das etapas e, em cada bloco, os itens.
import { numeros } from "./numeros.mjs";
import { AP, LEITURA, PONTOS, RETRO, sala } from "./sala.mjs";
import { CERTO, chave, iniciais, um, votos } from "./textos.mjs";
import { $, D } from "../comum.mjs";
import { SETA, esc } from "../texto.mjs";

export const sel = new Set();  // os pontos que o apresentador marcou para agrupar
// o esqueleto: os números do ciclo (retro) e um bloco por grupo, com o formulário de inclusão
export const opcoesDono = `<option value="">sem dono</option>${Object.entries(D.pessoas).map(([u, n]) => `<option value="${esc(u)}">${esc(n)}</option>`).join("")}`;
const donos = `<select name="dono" aria-label="Dono da ação">${opcoesDono}</select>`;
export function desenharEsqueleto() {
  $("#lista").innerHTML = numeros + D.grupos.map((g) =>
    `<details class="bloco${g.filho ? " filho" : ""}" open data-g="${esc(g.cor)}" data-grupo="${esc(g.id)}"><summary>${SETA}<h2>${esc(g.nome)}</h2><span class="n"></span>${g.sub ? `<span>${esc(g.sub)}</span>` : g.id === "licao" ? "<span>só as marcadas Sim viram Regra aprendida</span>" : g.id === "acao" ? "<span>as dos itens e as gerais</span>" : ""}`
    + (g.mr && /^https?:\/\//.test(g.mr.url) ? `<a href="${esc(g.mr.url)}" target="_blank" rel="noopener">MR !${esc(g.mr.iid)}</a>` : "")
    + `</summary><div class="rola"><table>${g.id === "acao" ? "<thead><tr><th>Ação</th><th>Item</th><th>Dono</th><th>Por</th><th></th></tr></thead>" : ""}<tbody></tbody></table><form class="novo"><input name="texto" maxlength="280" autocomplete="off" placeholder="${esc(g.id === "ideia" ? "Nova ideia ou necessidade" : D.modo === "review" ? "Feedback sobre esta entrega" : g.id === "acao" ? "Nova ação geral, sem item" : g.id === "licao" ? "Lição levantada agora" : "Novo ponto")}" aria-label="Novo ponto em ${esc(g.nome)}">`
    + `${g.dono ? donos : ""}${RETRO ? "" : '<input name="autor" class="de-quem" maxlength="40" list="equipe" autocomplete="off" placeholder="De quem (se não for seu)" aria-label="De quem é">'}<button type="submit" class="btn">Incluir</button></form></div></details>`).join("")
    + (RETRO ? "" : `<details class="bloco" open id="bloco-backlog" hidden><summary>${SETA}<h2>Backlog</h2><span class="n"></span><span>${esc(D.repriorizar ? "a nova ordem e os cancelamentos são gravados no Publicar" : `só leitura: ${D.sem_repriorizar}`)}</span></summary><div class="rola"><table><tbody></tbody></table></div></details>`);
}
// a faixa das etapas: a atual em destaque, o que se faz nela e, para quem apresenta, o botão que libera a próxima
function faixa(n, mais) {
  // a sprint passada não tem etapa: a faixa diz que a página só mostra o que foi publicado
  if (LEITURA) return void ($("#etapas").innerHTML = `<p><b>Sprint passada, só leitura.</b> ${D.publicada ? `A página mostra o que foi publicado na seção <code>## ${esc(D.secao)}</code> do <code>${esc(D.arquivo)}</code>.`
    : `A seção <code>## ${esc(D.secao)}</code> do <code>${esc(D.arquivo)}</code> está vazia: a ${esc(D.titulo.toLowerCase())} desta sprint não foi publicada.`}</p>`);
  $("#etapas").innerHTML = `<ol>${D.etapas.map((e, k) => `<li${k === n ? ' class="atual" aria-current="step"' : k < n ? ' class="feita"' : ""}><b>${k + 1}</b>${esc(e.nome)}</li>`).join("")}</ol><p>${esc(D.etapas[n].dica)}</p>`
    + (AP ? `<div class="config">${mais || ""}${D.etapas[n + 1] ? `<button type="button" class="btn pri" id="liberar">${esc(D.etapas[n + 1].liberar)}</button>` : ""}</div>` : "");
}
// a review: tudo à vista; só quem apresenta registra (inclui, altera e remove), no bloco que a etapa já liberou
function desenharReview() {
  const nDe = (id) => D.etapas.findIndex((e) => e.id === id), n = Math.max(0, nDe(sala.estado.etapa));
  faixa(n);
  for (const g of D.grupos) {
    const bloco = document.querySelector(`.bloco[data-grupo="${CSS.escape(g.id)}"]`), ideia = g.id === "ideia", nG = ideia ? nDe("ideias") : 0;
    bloco.hidden = n < nG;
    bloco.querySelector(".novo").hidden = !AP;
    const itens = sala.estado.itens.filter((i) => i.grupo === g.id).sort((a, b) => (a.em || 0) - (b.em || 0));
    bloco.querySelector("summary .n").textContent = `${itens.length} ${ideia ? (itens.length === 1 ? "item novo" : "itens novos") : um("feedback", itens.length)}`;
    bloco.querySelector("tbody").innerHTML = itens.map((i) => `<tr class="ponto-l" data-id="${esc(i.id)}"><td class="tit">${esc(i.texto)}${i.cadastrado ? `<span class="ja">${esc(i.cadastrado)}</span>` : ""}</td><td class="selo-c"><span class="selo">${esc(g.tag)}</span></td>`
      + `<td class="quem-c"><i class="av" title="${esc(i.autor ? `Criado por ${i.autor}` : `Veio do ${D.arquivo}`)}">${esc(i.autor ? iniciais(i.autor) : "md")}</i></td><td class="fim">`
      + `${AP ? '<button type="button" class="ac ed" aria-label="Alterar o texto">Alterar</button><button type="button" class="rm" title="Remover" aria-label="Remover">✕</button>' : ""}</td></tr>`).join("")
      || `<tr><td class="nada" colspan="5">${ideia ? "Nenhuma ideia ou necessidade nova." : LEITURA ? "Sem feedback registrado." : "Sem feedback ainda."}</td></tr>`;
  }
  // a repriorização: os itens abertos na ordem nova; quem pode sobe, desce (ou arrasta) e marca a cancelar
  const B = sala.estado.backlog, bl = $("#bloco-backlog"), naEtapa = D.etapas[n].id === "backlog" && !!B;
  bl.hidden = !naEtapa;
  if (naEtapa) {
    const porId = Object.fromEntries(B.itens.map((i) => [i.id, i])), ids = B.ordem || B.itens.map((i) => i.id), nc = Object.keys(B.cancelar).length;
    const bt = (cls, texto, rotulo, off) => `<button type="button" class="ac ${cls}" aria-label="${rotulo}"${off ? " disabled" : ""}>${texto}</button>`;
    bl.querySelector("summary .n").textContent = `${ids.length} ${ids.length === 1 ? "item aberto" : "itens abertos"}${B.ordem ? " · ordem alterada" : ""}${nc ? ` · ${nc} a cancelar` : ""}`;
    bl.querySelector("tbody").innerHTML = ids.map((id, k) => {
      const i = porId[id], motivo = B.cancelar[id];
      return `<tr class="ponto-l bl-l${motivo ? " a-cancelar" : ""}" data-item="${esc(id)}"${D.repriorizar ? ' draggable="true"' : ""}><td class="pos">${k + 1}</td><td class="id">${esc(id)}</td><td class="tit"><span class="t-tit">${esc(i.titulo || "")}</span>${motivo ? `<small>a cancelar: ${esc(motivo)}</small>` : ""}`
        + `</td><td class="nw">${esc([i.tipo, i.status].filter(Boolean).join(" · "))}${i.na_sprint ? '<span class="ja">na sprint</span>' : ""}</td><td class="fim">`
        + `${D.repriorizar ? bt("sobe", "↑", `Subir ${esc(id)}`, k === 0) + bt("desce", "↓", `Descer ${esc(id)}`, k === ids.length - 1) + (motivo ? bt("desfaz", "Manter", `Não cancelar ${esc(id)}`) : i.cancelavel ? bt("cancela", "Cancelar", `Cancelar ${esc(id)}`) : "") : ""}</td></tr>`;
    }).join("") || '<tr><td class="nada" colspan="5">Nenhum item aberto no backlog.</td></tr>';
  }
  // na sprint passada, o rastro da repriorização que a review dela publicou
  if (LEITURA && D.backlog_gravado.length) {
    bl.hidden = false;
    bl.querySelector("summary .n").textContent = "";
    bl.querySelector("tbody").innerHTML = D.backlog_gravado.map((l) => `<tr class="ponto-l"><td class="tit">${esc(l)}</td></tr>`).join("");
  }
  $("#pendente").hidden = !sala.estado.nao_publicado;
  const pub = $("#publicar");
  if (pub) { pub.disabled = n < D.etapas.length - 1; pub.title = pub.disabled ? "A review é publicada na última etapa" : ""; }
}
// a retrospectiva: a faixa das etapas e, em cada bloco, o que a etapa mostra e deixa fazer
function desenharRetro() {
  const eu = sala.nome ? chave(sala.nome) : null, nDe = (id) => D.etapas.findIndex((e) => e.id === id), n = Math.max(0, nDe(sala.estado.etapa)), E = D.etapas[n], etapa = E.id, depois = (id) => n >= nDe(id);
  const por = (id) => sala.estado.itens.find((i) => i.id === id), meu = (i) => !!eu && !!i.autor && chave(i.autor) === eu, chegada = (a, b) => (a.em || 0) - (b.em || 0);
  const tagDe = (grupo) => D.grupos.find((g) => g.id === grupo)?.tag ?? grupo;
  for (const id of [...sel]) { const i = por(id); if (etapa !== "agrupar" || !i || i.em_grupo) sel.delete(id); }
  faixa(n, etapa === "agrupar" ? `<button type="button" class="btn" id="agrupar"${sel.size < 2 ? " disabled" : ""}>Agrupar selecionados${sel.size ? ` (${sel.size})` : ""}</button>` : "");
  const max = Math.max(1, ...sala.estado.itens.map(votos));
  const quemTd = (i, nMembros) => `<td class="quem-c"><i class="av" title="${esc(i.agrupa ? `Grupo de ${nMembros} pontos` : i.autor ? `Criado por ${i.autor}` : i.do_ciclo ? `Lição de ${i.origem}` : `Veio do ${D.arquivo}`)}">${esc(i.agrupa ? `×${nMembros}` : i.autor ? iniciais(i.autor) : i.do_ciclo ? String(i.origem).slice(0, 2) : "md")}</i></td>`;
  const bt = (cls, texto, rotulo) => `<button type="button" class="ac ${cls}" aria-label="${esc(rotulo)}">${texto}</button>`;
  // alterar e remover: só de quem criou, e só enquanto dura a etapa do item
  const altera = (i, id) => (etapa === id && meu(i) ? `${bt("ed", "Alterar", "Alterar o texto")}<button type="button" class="rm" title="Remover" aria-label="Remover">✕</button>` : "");
  const seloTd = (grupo) => `<td class="selo-c"><span class="selo">${esc(tagDe(grupo))}</span></td>`;

  const ponto = (i) => {
    const membros = i.agrupa ? sala.estado.itens.filter((m) => m.em_grupo === i.id).sort(chegada) : [];
    const acoes = depois("acoes") ? sala.estado.itens.filter((a) => a.grupo === "acao" && a.sobre === i.id).sort(chegada) : [];
    const nv = votos(i), meuVoto = !!eu && i.votos.some((v) => v.chave === eu), quem = i.votos.map((v) => v.nome).join(", "), barra = `<span class="trilho"><i style="width:${Math.round(100 * nv / max)}%"></i></span><b>${nv}</b>`;
    let v = "";
    // na votação, cada um vê só o próprio voto; a contagem e os nomes, só o apresentador, até ele mostrar o resultado
    if (etapa === "votar") v = `<td class="votos"><div class="voto-l"><button type="button" class="voto" aria-pressed="${meuVoto}" aria-label="${meuVoto ? "Tirar o meu voto" : "Votar"}"${AP ? ` title="${esc(quem ? `Votaram: ${quem}` : "Ninguém votou ainda")}"` : ""}>${CERTO}</button>${AP ? barra : `<span class="meu-voto">${meuVoto ? "Você votou" : ""}</span>`}</div></td>`;
    else if (depois("acoes")) v = `<td class="votos"><div class="voto-l" title="${esc(quem ? `Votaram: ${quem}` : "Sem votos")}">${barra}</div></td>`;
    const fim = etapa === "pontos" ? altera(i, "pontos")
      : etapa === "agrupar" && AP && i.agrupa ? bt("gr-ed", "Alterar", "Alterar o grupo") + bt("gr-rm", "Desfazer", "Desfazer o grupo")
      : etapa === "acoes" || (AP && etapa === "licoes") ? bt("mais", "+ Ação", "Nova ação para este item") : "";
    return `<tr class="ponto-l" data-id="${esc(i.id)}">${AP && etapa === "agrupar" ? `<td class="sel-c"><input type="checkbox" class="sel" aria-label="Selecionar para agrupar"${sel.has(i.id) ? " checked" : ""}></td>` : ""}`
      + `<td class="tit">${esc(i.texto)}${i.agrupa ? `<span class="ja">grupo de ${membros.length}</span>` : ""}`
      + (membros.length ? `<ul class="membros">${membros.map((m) => `<li>${esc(m.texto)}${m.autor ? `<small>${esc(m.autor)}</small>` : ""}</li>`).join("")}</ul>` : "")
      + (acoes.length ? `<ul class="acoes-i">${acoes.map((a) => `<li><b>Ação</b>${esc(a.texto)}${a.dono ? `<small>dono: ${esc(D.pessoas[a.dono] || a.dono)}</small>` : ""}</li>`).join("")}</ul>` : "")
      + `</td>${seloTd(i.grupo)}${v}${quemTd(i, membros.length)}<td class="fim">${fim}</td></tr>`;
  };
  // a tabela consolidada das ações: as atreladas a um item e as gerais
  const acaoL = (i) => {
    const alvo = i.sobre && por(i.sobre);
    return `<tr class="ponto-l" data-id="${esc(i.id)}"><td class="tit">${esc(i.texto)}</td><td class="item-c">${alvo ? `<span class="selo" data-g="${esc(alvo.grupo)}">${esc(tagDe(alvo.grupo))}</span>${esc(alvo.texto)}` : '<span class="geral">geral</span>'}`
      + `</td><td class="nw">${i.dono ? esc(D.pessoas[i.dono] || i.dono) : '<span class="geral">sem dono</span>'}</td>${quemTd(i)}<td class="fim">${altera(i, "acoes")}</td></tr>`;
  };
  // a lição: o Sim ou Não é de quem apresenta; os demais veem a resposta
  const licaoL = (i) => {
    const resp = (rot, valor) => `<button type="button" class="manter" data-v="${valor ? "sim" : "nao"}" aria-pressed="${i.manter === valor}"${AP && !i.ja_esta ? "" : " disabled"}>${rot}</button>`;
    return `<tr class="ponto-l" data-id="${esc(i.id)}"><td class="tit">${esc(i.texto)}${i.ja_esta ? '<span class="ja">já é regra</span>' : ""}${i.origem ? `<small>origem ${esc(i.origem)}${i.detalhe ? ` · ${esc(i.detalhe)}` : ""}</small>` : ""}</td>${seloTd("licao")}`
      + `<td class="manter-c"><div class="seg" role="group" aria-label="Manter esta lição?">${resp("Sim", true)}${resp("Não", false)}</div></td>${quemTd(i)}<td class="fim">${altera(i, "licoes")}</td></tr>`;
  };

  let total = 0;
  for (const g of D.grupos) {
    const bloco = document.querySelector(`.bloco[data-grupo="${CSS.escape(g.id)}"]`), ehPonto = PONTOS.includes(g.id), nG = nDe(g.id === "acao" ? "acoes" : g.id === "licao" ? "licoes" : "pontos");
    // o bloco aparece na etapa dele; o formulário de incluir, enquanto ela dura e, depois, só para quem apresenta;
    // lição não se inclui na página: só as dos itens concluídos do ciclo
    bloco.hidden = n < nG;
    bloco.querySelector(".novo").hidden = g.id === "licao" || !(n === nG || (AP && n > nG));
    const itens = sala.estado.itens.filter((i) => i.grupo === g.id && !i.em_grupo).sort((a, b) => (ehPonto && depois("acoes") && sala.ordem === "votos" ? votos(b) - votos(a) : 0) || chegada(a, b));
    const nv = itens.reduce((s, i) => s + votos(i), 0);
    if (ehPonto) total += itens.length;
    bloco.querySelector("summary .n").textContent = g.id === "licao" ? `${itens.length} ${itens.length === 1 ? "lição" : "lições"} · ${itens.filter((i) => i.manter === true).length} a manter`
      : g.id === "acao" ? `${itens.length} ${itens.length === 1 ? "ação" : "ações"}`
      : `${itens.length} ${um("ponto", itens.length)}${depois("acoes") || (AP && etapa === "votar") ? ` · ${nv}${nv === 1 ? " voto" : " votos"}` : ""}`;
    bloco.querySelector("tbody").innerHTML = itens.map(g.id === "licao" ? licaoL : g.id === "acao" ? acaoL : ponto).join("")
      || `<tr><td class="nada" colspan="6">${g.id === "licao" ? "Nenhuma lição registrada nos itens concluídos do ciclo." : g.id === "acao" ? "Nenhuma ação ainda." : etapa === "pontos" && !AP ? "Você ainda não incluiu ponto aqui." : "Nenhum ponto."}</td></tr>`;
  }
  $("#pendente").hidden = !sala.estado.nao_publicado;
  $("#total").textContent = `${total} ${um("ponto", total)}`;
  $("#ordem").closest(".campo").hidden = !depois("acoes");
  const pub = $("#publicar");
  if (pub) { pub.disabled = etapa !== "licoes"; pub.title = pub.disabled ? "A retrospectiva é publicada na última etapa, a das lições aprendidas" : ""; }
}
export const desenhar = RETRO ? desenharRetro : desenharReview;
