// As decisões do épico, de quem tem produto: investir ou não (`sa-refinar.moldar`, passo decisao) e aprovar o PRD
// (`sa-prd.prd`, passo aprovar).
import { abrir } from "../projeto/ficha.mjs";
import { limpo } from "../projeto/texto.mjs";
import { iniciarTarefa } from "./tarefas.mjs";
import { junta } from "./texto.mjs";
import { ehEpico } from "./tipos.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";

/** A ficha do épico, que precisa existir. */
function fichaDoEpico(p) {
  const texto = p.documento("epico");
  if (texto === null) throw new Error(`o ${p.item.id} não tem a ficha (${p.documentos.epico.split("/").at(-1)}): rode npx sabia atualizar`);
  return abrir(p.documentos.epico, texto);
}

/** A última fatia aberta do épico fecha o épico, como a sa-desenvolver.encerrar e a sa-refinar.ajustar. */
export function fecharEpico(p, linhas, data = p.hoje) {
  const pai = p.item.pai && linhas.find((l) => l.id === p.item.pai);
  if (!pai || pai.status !== "fatiado") return;
  const irmas = linhas.filter((l) => l.pai === pai.id);
  if (irmas.some((l) => !TERMINAL.has(l.status))) return;
  if (irmas.some((l) => l.status === "concluida")) { pai.status = "concluido"; pai.concluida_em = data; }
  else { pai.status = "cancelado"; pai.motivo = junta("fatias canceladas", `desde ${p.hoje}`); }
  p.avisar(`o épico ${pai.id} ficou ${pai.status}`);
}

function conferirInvestimento(p) {
  p.exigirProduto();
  if (!ehEpico(p.item) || p.item.status !== "a-moldar") throw new Error(`${p.item.id} não é um épico a moldar`);
  if (p.documento("pitch") === null) throw new Error("o épico ainda não tem pitch.md: o pitch é da sa-refinar.moldar");
  const { investimento } = fichaDoEpico(p);
  if (investimento) throw new Error(`o épico já tem a decisão (${investimento.decisao})`);
}

const decidir = (p, decisao, motivo) => p.mudarDocumento("epico", { investimento: { decisao, por: p.usuario.usuario, em: p.hoje, ...(motivo ? { motivo } : {}) } });

/** A decisão negativa, na ficha e na linha do épico. */
export function gravarNaoInvestir(p, motivo) {
  decidir(p, "cancelar", motivo);
  p.naLinha((l) => { l.status = "cancelado"; l.motivo = junta(`não investir: ${motivo}`, `desde ${p.hoje}`); });
}

/** O épico tem o pitch escrito e ninguém decidiu ainda: cancelar é não investir. */
export const esperaDecisao = (p) => ehEpico(p.item) && p.item.status === "a-moldar" && !!p.usuario.produto && p.documento("pitch") !== null && !fichaDoEpico(p).investimento;

export const investir = {
  rotulo: () => "Investir no épico",
  oferece: (item) => ehEpico(item) && item.status === "a-moldar",
  conferir: conferirInvestimento,
  mudar(p) {
    decidir(p, "investir");
    p.naLinha((l) => { l.status = "em-especificacao"; });
    iniciarTarefa(p, "especificação");
    p.avisar("o PRD é da sa-prd.prd");
    return `${p.item.id} investir`;
  },
};

export const naoInvestir = {
  rotulo: () => "Não investir",
  oferece: investir.oferece,
  conferir: conferirInvestimento,
  mudar(p) {
    const motivo = limpo(p.dados.motivo);
    if (!motivo) throw new Error("diga por que não investir");
    if (p.temFatiaAberta) throw new Error(`${p.item.id} tem fatias abertas: cancele o épico pela sa-refinar.ajustar`);
    gravarNaoInvestir(p, motivo);
    return `${p.item.id} cancelar`;
  },
};

/** A aprovação fica na ficha. O status não muda: ela destrava o fatiamento. */
export const aprovarPrd = {
  rotulo: () => "Aprovar o PRD",
  oferece: (item) => ehEpico(item) && item.status === "em-especificacao",
  conferir(p) {
    p.exigirProduto();
    if (!ehEpico(p.item) || p.item.status !== "em-especificacao") throw new Error(`${p.item.id} não é um épico em especificação`);
    if (p.documento("prd") === null) throw new Error("o épico ainda não tem prd.md: o PRD é da sa-prd.prd");
    const { prd, investimento } = fichaDoEpico(p);
    if (prd) throw new Error(`o PRD já está aprovado (${prd.aprovado_por} · ${prd.aprovado_em})`);
    if (investimento?.decisao !== "investir") throw new Error("a ficha do épico não diz que é para investir");
  },
  mudar(p) {
    p.mudarDocumento("epico", { prd: { aprovado_por: p.usuario.usuario, aprovado_em: p.hoje } });
    p.avisar("o fatiamento é da sa-refinar.fatiar");
    return `${p.item.id} aprovar PRD`;
  },
};
