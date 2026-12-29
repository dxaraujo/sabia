// O arrasto no quadro: a coluna, pelo cabeçalho, e o card, de raia para raia.
import { abrir } from "./acao.mjs";
import { NO_ESPEC, grupoDaRaia } from "./colunas.mjs";
import { quadro } from "./desenhar.mjs";
import { porId, produto } from "./estado.mjs";
import { mover } from "./mudar-colunas.mjs";
import { acoesDe, raia } from "./raias.mjs";

// arrastar pelo cabeçalho: a coluna solta e o bloco do em andamento trocam entre si; as do bloco, dentro dele
let arrastando = null;
const limpar = () => quadro.querySelectorAll(".solta-e,.solta-d").forEach((e) => e.classList.remove("solta-e", "solta-d"));
const alvoDe = (e) => {
  if (!arrastando) return null;
  const el = e.target.closest(grupoDaRaia(arrastando) ? ".coluna.sub" : ".grupo,.coluna:not(.sub)");
  if (!el || el.dataset.id === arrastando) return null;
  const r = el.getBoundingClientRect();
  return { el, id: el.dataset.id, depois: e.clientX > r.left + r.width / 2 };
};
// arrastar o card: a raia de destino diz a ação (Backlog devolve, Impedido impede, Cancelada cancela; do Backlog
// para a raia do status leva para a sprint; do Impedido para fora libera; dentro do Backlog muda a prioridade;
// na Concluída, conclui o que `acoesDe` deixa concluir).
let cardArr = null;
const limparAlvo = () => quadro.querySelectorAll(".alvo,.antes-de").forEach((e) => e.classList.remove("alvo", "antes-de"));
const alvoCard = (e) => {
  const el = e.target.closest(".coluna,.grupo.recolhido");
  if (!el || !cardArr) return null;
  const para = el.dataset.id, de = raia(cardArr), c0 = cardArr, tem = (t) => acoesDe(cardArr).some(([x]) => x === t), ok = (tipo, mais) => (tipo === "ordenar" || tem(tipo) ? { el, tipo, ...mais } : null);
  if (para === de || (para[0] === "@" && grupoDaRaia(de) === para)) {
    if (de !== "backlog" || !produto) return null;
    const outros = [...el.querySelectorAll(".cartao")].filter((x) => x.dataset.card !== cardArr.id), prox = outros.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    return prox ? ok("ordenar", { antes: prox.dataset.card, marca: prox }) : outros.length ? ok("ordenar", { depois: outros.at(-1).dataset.card }) : null;
  }
  if (para === "backlog") return ok("para-backlog");
  if (para === "impedida") return ok("impedir");
  if (para === "cancelada") return ok("cancelar");
  // as transições que a raia de destino diz sozinha: investir (A moldar → Em especificação), assumir o atendimento
  // (a sustentação nova → Iniciada) e concluir (o atendimento, ou o item com o MR mesclado → Concluída)
  if (para === "em-especificacao" && c0.status === "a-moldar") return ok("investir");
  if ((para === "iniciada" || para === "@grupo") && c0.tipo === "sustentação" && c0.status === "nova") return ok("assumir");
  if (para === "concluida" && c0.status === "em-andamento") return ok("concluir");
  // as da triagem e da ficha, de raia para raia: aceitar (Sprint Backlog → Aceita), aprovar a ficha (Aceita →
  // Elegível) e tirar a aprovação (Elegível → Aceita)
  if (de === "nova" && (para === "aceita" || para === "@espec")) return ok("aceitar");
  if (NO_ESPEC.has(de) && para === "elegivel") return ok("aprovar-ficha");
  // a tarefa de protótipo: abre na raia dela e, terminada, o item volta a Aceita
  if ((de === "aceita" || de === "especificando") && para === "em-prototipacao") return ok("prototipar");
  if (de === "em-prototipacao" && (para === "aceita" || para === "especificando")) return ok("encerrar-prototipo");
  if (de === "elegivel" && (para === "aceita" || para === "@espec")) return ok("desaprovar-ficha");
  // do Product Backlog para a sprint o item entra com o status que já tem: recebe-o a raia desse status (o Sprint
  // Backlog é a de `nova`), aberta ou no grupo recolhido
  return de === "backlog" ? (para === cardArr.coluna || para === grupoDaRaia(cardArr.coluna) ? ok("para-sprint") : null) : cardArr.status === "impedida" ? ok("liberar") : null;
};
export function ligarArrasto() {
  quadro.addEventListener("dragstart", (e) => {
    const ca = e.target.closest?.('.cartao[draggable="true"]');
    if (ca) { cardArr = porId(ca.dataset.card); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", cardArr.id); ca.classList.add("indo"); return; }
    const h = e.target.closest?.("[data-arrasta]");
    if (!h) return;
    arrastando = h.dataset.arrasta;
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", arrastando);
    h.parentElement.classList.add("indo");
  });
  quadro.addEventListener("dragover", (e) => {
    if (!cardArr) return;
    limparAlvo();
    const a = alvoCard(e);
    if (a) { e.preventDefault(); (a.marca ?? a.el).classList.add(a.marca ? "antes-de" : "alvo"); }
  });
  quadro.addEventListener("drop", (e) => {
    if (!cardArr) return;
    const a = alvoCard(e), c = cardArr;
    if (a) { e.preventDefault(); const { el, marca, tipo, ...extra } = a; abrir(tipo, c, extra); }
  });
  quadro.addEventListener("dragover", (e) => { if (cardArr) return; limpar(); const a = alvoDe(e); if (a) { e.preventDefault(); a.el.classList.add(a.depois ? "solta-d" : "solta-e"); } });
  quadro.addEventListener("drop", (e) => { if (cardArr) return; const a = alvoDe(e); if (a) { e.preventDefault(); mover(arrastando, a.id, a.depois); } });
  quadro.addEventListener("dragend", () => { cardArr = null; limparAlvo(); arrastando = null; limpar(); quadro.querySelector(".indo")?.classList.remove("indo"); });
}
