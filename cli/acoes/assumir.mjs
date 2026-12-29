// Assumir o atendimento (`sa-atender.atender`, passos puxar e assumir) ou a especificação do épico (`sa-prd.prd`, passo
// assumir). Puxar a fatia ou o bug é da `sa-desenvolver.iniciar`.
import { iniciarTarefa } from "./tarefas.mjs";
import { ehEpico, ehFatiaOuBug, ehSustentacao } from "./tipos.mjs";

const ehAtendimento = (item) => ehSustentacao(item) && item.status === "nova";
const ehEspecificacao = (item) => ehEpico(item) && item.status === "em-especificacao";

export const assumir = {
  rotulo: (item) => (ehSustentacao(item) ? "Assumir o atendimento" : "Assumir a especificação"),
  oferece: (item) => ehAtendimento(item) || ehEspecificacao(item),
  conferir(p) {
    const { item, usuario } = p;
    p.exigirEquipe();
    if (ehAtendimento(item)) return conferirReserva(p);
    if (!ehEspecificacao(item)) throw new Error(ehFatiaOuBug(item) ? "puxar a fatia ou o bug é da sa-desenvolver.iniciar: escolhe trilha e autonomia e cria a branch" : `${p.descricao} não se assume pelo quadro`);
    if (item["responsável"] === usuario.usuario && p.tarefasAbertas.some((x) => x.Trabalho === "especificação" && x["Responsável"] === usuario.usuario)) throw new Error("a especificação do épico já está com você");
    return {};
  },
  mudar(p, { estouro }) { return ehAtendimento(p.item) ? assumirAtendimento(p, estouro) : assumirEspecificacao(p); },
};

/** O atendimento cabe na reserva de capacidade da sprint, é urgente ou já estava nela. Estourada, a pessoa confirma. */
function conferirReserva(p) {
  const { ciclo, item } = p, consumida = (ciclo?.itens ?? []).filter((x) => x.Trabalho === "atendimento").length;
  const cabe = !ciclo?.aberta || ciclo.reserva == null || item.prioridade === "crítica" || consumida < ciclo.reserva || p.tarefas.some((x) => x.Trabalho === "atendimento");
  if (cabe) return {};
  const estouro = `${consumida} de ${ciclo.reserva}`;
  return { estouro, alerta: { farol: "amarelo", titulo: "Reserva de capacidade estourada", linhas: [`${ciclo.chave}: ${estouro} no atendimento, sem contar este`], botao: "Aceito puxar assim mesmo" } };
}

function assumirAtendimento(p, estouro) {
  const eu = p.usuario.usuario;
  p.naLinha((l) => {
    l.status = "em-andamento"; l["responsável"] = eu;
    if (estouro) p.comentarNaObs(l, `reserva de capacidade estourada, ${estouro}: puxar assim mesmo (${eu}, ${p.hoje})`);
  });
  if (p.documento("registro") !== null) p.mudarDocumento("registro", { responsavel: eu });
  iniciarTarefa(p, "atendimento", eu);
  p.avisar("com ELM, a tarefa ATD é pela sa-elm.item");
  return `${p.item.id} iniciar`;
}

function assumirEspecificacao(p) {
  const eu = p.usuario.usuario;
  p.naLinha((l) => { l["responsável"] = eu; });
  iniciarTarefa(p, "especificação", eu);
  p.avisar("com ELM, a tarefa ESP é pela sa-elm.item");
  return `backlog: especificação ${p.item.id}`;
}
