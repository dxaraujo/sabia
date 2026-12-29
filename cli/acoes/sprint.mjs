// A entrada do item na sprint e a volta dele ao backlog, pelas regras da `sa-planejamento.sprint`.
import { lerMotivo, trabalhoNaSprint } from "../projeto/backlog.mjs";
import { ehData } from "../projeto/datas.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { limpo } from "../projeto/texto.mjs";
import { editarTarefas, tarefaNova } from "./tarefas.mjs";
import { junta } from "./texto.mjs";
import { ehSustentacao } from "./tipos.mjs";

const soComSprint = (p) => { if (p.ciclo?.kanban) throw new Error("a equipe está no modo kanban: não há sprint"); };

export const levarParaSprint = {
  rotulo: () => "Levar para a sprint",
  oferece: () => true,
  soSeVale: true,
  conferir(p) {
    soComSprint(p); p.exigirProduto();
    if (!p.ciclo?.aberta) throw new Error("não há sprint aberta: planeje pela sa-planejamento.sprint");
    const { item } = p, trabalho = trabalhoNaSprint(item);
    if (!trabalho) throw new Error(`${p.descricao} não entra na sprint: entram fatia ou bug elegivel (desenvolvimento) ou aceita (especificação), épico a-moldar ou em-especificacao (especificação) e sustentação nova ou em-andamento (atendimento)`);
    if (p.tarefasAbertas.some((x) => x.Trabalho === trabalho)) throw new Error(`${item.id} já tem a tarefa de ${trabalho} na sprint`);
    return { trabalho };
  },
  mudar(p, { trabalho }) {
    editarTarefas(p, (ls) => [...ls, tarefaNova(p.item.id, trabalho, limpo(p.dados.responsavel, 60) || "—")]);
    return `${p.ciclo.chave}: reabastecimento`;
  },
};

/** As tarefas abertas saem da sprint; o que elas guardavam (o início, a tarefa do EWM) vai para a obs do item. */
export const devolverAoBacklog = {
  rotulo: () => "Devolver ao backlog",
  oferece: () => true,
  soSeVale: true,
  conferir(p) {
    soComSprint(p); p.exigirProdutoOuResponsavel();
    if (!p.ciclo?.aberta || !p.tarefasAbertas.length) throw new Error(`${p.item.id} não tem tarefa aberta na sprint`);
  },
  mudar(p) {
    const { item } = p, abertas = p.tarefasAbertas, volta = ehSustentacao(item) ? "nova" : "elegivel";
    const rastro = abertas.map((x) => junta(x.Trabalho, ehData(x.iniciada_em) && `iniciada em ${x.iniciada_em}`, !semValor(x.Tarefas) && x.Tarefas)).join("; ");
    editarTarefas(p, (ls) => ls.filter((x) => !(x.Item === item.id && !ehData(x.concluida_em))));
    p.naLinha((l) => {
      if (l.status === "em-andamento") l.status = volta;
      else if (p.impedido && lerMotivo(l.motivo)?.de === "em-andamento") l.motivo = l.motivo.replace(/de em-andamento$/, `de ${volta}`);
      p.comentarNaObs(l, `saiu da ${p.ciclo.chave} em ${p.hoje} (${rastro})`);
    });
    if (abertas.some((x) => !semValor(x.Tarefas))) p.avisar("com ELM, cancele a tarefa do item pela sa-elm.finalizar");
    return `${item.id} devolver ao backlog`;
  },
};
