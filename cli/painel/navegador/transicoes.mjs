// O diálogo das ações sem agente, o mesmo no quadro e na página do item: mostra o que vai mudar, pede o que falta e
// só grava com a confirmação, pelo `POST /acao` (as regras estão no `acoes/`). A página precisa ter o `<dialog id="modal">`.
import { gravarAcao, mostrarGravado } from "./comum.mjs";
import { camposDaAcao, nota, texto } from "./campos-da-acao.mjs";
import { esc } from "./texto.mjs";

const ROTULO = { impedir: "Impedir", liberar: "Liberar", cancelar: "Cancelar o item", "para-sprint": "Levar para a sprint", "para-backlog": "Devolver ao backlog", ordenar: "Mudar a prioridade",
  aceitar: "Aceitar na triagem", "pedir-informacao": "Pedir informação", investir: "Investir no épico", "nao-investir": "Não investir", "aprovar-prd": "Aprovar o PRD",
  "aprovar-ficha": "Aprovar a ficha", "desaprovar-ficha": "Tirar a aprovação da ficha", assumir: "Assumir", concluir: "Concluir",
  prototipar: "Abrir a tarefa de protótipo", "encerrar-prototipo": "Encerrar o protótipo" };
/** Abre o diálogo da ação `tipo` do item `c`: { id, titulo, tipo, status, motivo, relator, responsavel };
 *  `ctx`: { base, hoje, rotulo, pessoas (usuario → nome), epicos [{ id, titulo }], sprint (a chave da aberta),
 *  trabalho (o da tarefa que entra na sprint), alerta (o desvio que a pessoa aceita ao gravar: farol, titulo, linhas, botao), nomeDe(status), usuario, extra (o que vai junto na ação: antes, depois) }. */
export function abrirTransicao(tipo, c, ctx = {}) {
  const modal = document.querySelector("#modal"), extra = ctx.extra ?? {}, campos = camposDaAcao(tipo, c, ctx);
  const al = ctx.alerta, cor = al?.farol === "vermelho" ? "critico" : "atencao", enviar = al?.botao ?? "Gravar e enviar";
  modal.innerHTML = `<form method="dialog"><h2 id="modal-titulo">${esc(ctx.rotulo ?? ROTULO[tipo] ?? tipo)}</h2><p class="sub">${esc(c.id)} · ${esc(c.titulo ?? "")}</p>${al ? `<div class="alerta" role="alert" style="display:grid;gap:8px;padding:12px;border-radius:8px;background:color-mix(in srgb,var(--${cor}) 12%,var(--card))">`
      + `<b style="display:flex;align-items:center;gap:8px"><span class="ponto ${cor}" aria-hidden="true"></span>${esc(al.titulo)}</b><ul>${al.linhas.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>` : ""}${campos}`
    + `${al?.motivo ? texto("Por que seguir assim (opcional)", "motivo", 300) : ""}${al ? nota("Fica registrado: o que está acima, o seu usuário e a data.") : ""}`
    + `<p class="erro" role="alert" hidden></p><div class="botoes"><button type="button" class="btn" data-fechar>Voltar</button><button type="submit" class="btn pri">${esc(enviar)}</button></div></form>`;
  const f = modal.querySelector("form"), erro = f.querySelector(".erro");
  f.querySelector("[data-fechar]").addEventListener("click", () => modal.close());
  // na recusa da triagem vale o motivo ou o duplicado
  const dup = f.elements.duplicada, mot = f.elements.motivo;
  if (dup) { const acerta = () => { mot.required = !dup.value.trim(); }; dup.addEventListener("input", acerta); acerta(); }
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = new FormData(f), acao = { tipo, id: c.id, ...extra, ...(al?.visto && { visto: al.visto }) };
    for (const nome of new Set(d.keys())) if (d.get(nome)) acao[nome] = d.get(nome);
    const botao = f.querySelector('[type="submit"]');
    botao.disabled = true; botao.textContent = "Gravando…"; erro.hidden = true;
    try {
      const r = await gravarAcao(ctx.base ?? "", acao);
      mostrarGravado(modal, "Gravado", r, "Atualizar");
    } catch (x) { erro.textContent = x.message; erro.hidden = false; botao.disabled = false; botao.textContent = enviar; }
  });
  modal.showModal();
  f.querySelector("textarea,input,select")?.focus();
}
