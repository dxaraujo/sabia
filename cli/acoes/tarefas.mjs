// As tarefas do item no ciclo aberto (a sprint ou o kanban.md), pela regra do template `sa-planejamento/sprint.md`.
import { KANBAN_VAZIO } from "../projeto/ciclo.mjs";
import { ehData } from "../projeto/datas.mjs";
import { editarTabela } from "../projeto/tabela.mjs";

export const tarefaNova = (id, trabalho, responsavel = "—") => ({ Item: id, Trabalho: trabalho, "Responsável": responsavel, Tarefas: "", iniciada_em: "", concluida_em: "" });

/** Muda as linhas da tabela do ciclo. O kanban.md nasce vazio na primeira tarefa. */
export function editarTarefas(p, fn) {
  const { arquivo, kanban } = p.ciclo, antes = kanban && !p.temTexto(arquivo) ? KANBAN_VAZIO : p.textoAtual(arquivo), depois = editarTabela(antes, "Item", fn);
  if (depois !== antes) p.gravar(arquivo, depois);
}

/** A linha aberta do trabalho passa por `fn`; com `nasce`, é criada se falta. Sem ciclo aberto, a tarefa segue sem datas. */
export function naTarefa(p, trabalho, fn, { nasce = true } = {}) {
  if (!p.ciclo?.aberta) return;
  editarTarefas(p, (linhas) => {
    const aberta = linhas.find((x) => x.Item === p.item.id && x.Trabalho === trabalho && !ehData(x.concluida_em));
    if (!aberta && !nasce) return linhas;
    const linha = aberta ?? tarefaNova(p.item.id, trabalho);
    fn(linha);
    return aberta ? linhas : [...linhas, linha];
  });
}

export function iniciarTarefa(p, trabalho, responsavel = null) {
  naTarefa(p, trabalho, (l) => {
    if (responsavel) l["Responsável"] = responsavel;
    if (!ehData(l.iniciada_em)) l.iniciada_em = p.hoje;
  });
}

/** Com `iniciada`, a tarefa que se conclui sem ter começado ganha também o início. */
export function concluirTarefa(p, trabalho, { data = p.hoje, iniciada = false } = {}) {
  naTarefa(p, trabalho, (l) => {
    if (iniciada && !ehData(l.iniciada_em)) l.iniciada_em = data;
    l.concluida_em = data;
  }, { nasce: false });
}
