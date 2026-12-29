// A tarefa de protótipo: uma linha própria no ciclo, com responsável e datas. O status do item não muda: quem o leva de
// aceita a elegivel é a especificação (`sa-refinar.detalhar`).
import { ehData } from "../projeto/datas.mjs";
import { comTelas } from "../projeto/perfil.mjs";
import { limpo } from "../projeto/texto.mjs";
import { concluirTarefa, naTarefa } from "./tarefas.mjs";
import { ehEpico, ehFatiaOuBug } from "./tipos.mjs";

const TRABALHO = "prototipação";
const aceitaPrototipo = (item) => (ehFatiaOuBug(item) && ["aceita", "elegivel"].includes(item.status)) || (ehEpico(item) && ["a-moldar", "em-especificacao"].includes(item.status));
const emCurso = (p) => p.tarefasAbertas.some((x) => x.Trabalho === TRABALHO && ehData(x.iniciada_em));

export const abrirPrototipo = {
  rotulo: () => "Abrir a tarefa de protótipo",
  // só no projeto que tem telas
  oferece: (item, { raiz, memo }) => aceitaPrototipo(item) && (memo["#telas"] ??= comTelas(raiz)),
  soSeVale: true,
  conferir(p) {
    const { item } = p;
    p.exigirEquipe();
    if (!aceitaPrototipo(item)) throw new Error(`${p.descricao} não abre tarefa de protótipo: abrem a fatia ou o bug aceita ou elegivel e o épico antes de fatiado`);
    if (!p.ciclo?.aberta) throw new Error("não há sprint aberta: planeje pela sa-planejamento.sprint");
    if (emCurso(p)) throw new Error(`${item.id} já tem protótipo em curso`);
  },
  mudar(p) {
    const responsavel = limpo(p.dados.responsavel, 60);
    naTarefa(p, TRABALHO, (l) => { if (responsavel) l["Responsável"] = responsavel; if (p.dados.quando !== "planejar") l.iniciada_em = p.hoje; });
    p.avisar("o protótipo se gera e se registra pela sa-especificar.prototipo; com ELM, as horas vão na tarefa ESP");
    return `backlog: protótipo ${p.item.id}`;
  },
};

export const encerrarPrototipo = {
  rotulo: () => "Encerrar o protótipo",
  oferece: aceitaPrototipo,
  soSeVale: true,
  conferir(p) {
    p.exigirEquipe();
    if (!emCurso(p)) throw new Error(`${p.item.id} não tem protótipo em curso`);
  },
  mudar(p) {
    concluirTarefa(p, TRABALHO);
    p.avisar("a resposta do cliente se registra pela sa-especificar.prototipo");
    return `backlog: protótipo ${p.item.id}`;
  },
};
