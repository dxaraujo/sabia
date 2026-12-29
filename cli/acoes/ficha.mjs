// A aprovação da ficha (`sa-refinar.detalhar`, passo ficha), que deixa a fatia ou o bug elegível, e a retirada dela. O
// conteúdo é de quem aprova: qualquer pessoa da equipe.
import { limpo } from "../projeto/texto.mjs";
import { concluirTarefa } from "./tarefas.mjs";
import { ehFatiaOuBug } from "./tipos.mjs";

export const aprovarFicha = {
  rotulo: () => "Aprovar a ficha",
  oferece: (item) => ehFatiaOuBug(item) && item.status === "aceita",
  conferir(p) {
    p.exigirEquipe();
    if (!ehFatiaOuBug(p.item) || p.item.status !== "aceita") throw new Error(`${p.item.id} não é uma fatia ou um bug aceita`);
    if (p.documento("ficha") === null) throw new Error("o item ainda não tem ficha");
  },
  mudar(p) {
    p.mudarDocumento("ficha", { aprovado_por: p.usuario.usuario, aprovado_em: p.hoje });
    p.naLinha((l) => { l.status = "elegivel"; });
    concluirTarefa(p, "especificação", { iniciada: true });
    p.avisar("puxar o item é da sa-desenvolver.iniciar");
    return `backlog: refinamento ${p.item.id}`;
  },
};

export const desaprovarFicha = {
  rotulo: () => "Tirar a aprovação da ficha",
  oferece: (item) => ehFatiaOuBug(item) && item.status === "elegivel",
  conferir(p) {
    p.exigirEquipe();
    if (!ehFatiaOuBug(p.item) || p.item.status !== "elegivel") throw new Error(`${p.item.id} não é uma fatia ou um bug elegível`);
  },
  mudar(p) {
    const motivo = limpo(p.dados.motivo);
    if (!motivo) throw new Error("diga por que a aprovação sai");
    if (p.documento("ficha") !== null) p.mudarDocumento("ficha", { aprovado_por: null, aprovado_em: null });
    p.naLinha((l) => { l.status = "aceita"; p.comentarNaObs(l, `aprovação retirada em ${p.hoje}: ${motivo}`); });
    if (!p.ciclo?.kanban && p.tarefasAbertas.some((x) => x.Trabalho === "desenvolvimento")) p.avisar("a tarefa de desenvolvimento segue na sprint: devolva o item ao backlog se ele não entra mais");
    return `backlog: refinamento ${p.item.id}`;
  },
};
