// As duas cerimônias, as etapas de cada uma e os nomes que a seção do arquivo da sprint usa.
import { limpo } from "../../projeto/texto.mjs";

export const MODOS = {
  retrospective: { titulo: "Retrospectiva", secao: "Retro", commit: "retrospectiva", caminho: "retrospectiva" },
  review: { titulo: "Review", secao: "Review", commit: "review", caminho: "review" },
};

// os cinco grupos da retro, na ordem da página e a palavra de cada um na linha do sprint-<nn>.md (template sa-planejamento/sprint.md)
export const RETRO = [
  { id: "positivo", nome: "Pontos positivos", tag: "Positivo", linha: "Positivo" },
  { id: "negativo", nome: "Pontos negativos", tag: "Negativo", linha: "Negativo" },
  { id: "melhoria", nome: "Pontos de melhoria", tag: "Melhoria", linha: "Melhoria" },
  { id: "licao", nome: "Lições aprendidas", tag: "Lição", linha: "Lição" },
  { id: "acao", nome: "Ações propostas", tag: "Ação", linha: "Ação" },
];

// os grupos em que se levanta ponto, se agrupa e se vota; ação e lição têm a etapa delas
export const PONTOS = ["positivo", "negativo", "melhoria"];

// as etapas da retrospectiva, na ordem: `liberar` é o botão do apresentador que entra nela, `confirma` o que ele lê
// antes de confirmar (não há volta) e `dica` o que todos leem enquanto ela dura
export const ETAPAS = [
  { id: "pontos", nome: "Pontos", dica: "Inclua os seus pontos. Até a liberação, só você e quem apresenta veem o que você escreveu." },
  { id: "agrupar", nome: "Agrupamento", liberar: "Mostrar os pontos", confirma: "Os pontos de todos ficam à vista e ninguém mais os altera. Quem apresenta junta os repetidos ou correlatos.",
    dica: "Os pontos de todos estão à vista. Quem apresenta junta os repetidos ou correlatos num item só." },
  { id: "votar", nome: "Votação", liberar: "Abrir a votação", confirma: "O agrupamento termina e todos votam nos itens. Até a liberação, só quem apresenta vê os votos.",
    dica: "Vote nos itens. Até a liberação, só você e quem apresenta veem o seu voto." },
  { id: "acoes", nome: "Ações", liberar: "Mostrar o resultado", confirma: "A votação termina, o resultado aparece para todos e o time passa a propor as ações.",
    dica: "O resultado da votação está à vista. Proponha ações para os itens ou ações gerais." },
  { id: "licoes", nome: "Lições aprendidas", liberar: "Ir às lições aprendidas", confirma: "O cadastro das ações termina e aparecem as lições aprendidas do ciclo.",
    dica: "Quem apresenta marca Sim ou Não em cada lição: só as marcadas Sim são gravadas. Depois, publica." },
];

// as etapas da review: nada é oculto e só quem apresenta registra; a etapa diz o que se registra agora
export const ETAPAS_REVIEW = [
  { id: "feedback", nome: "Feedback", dica: "Quem apresenta registra o feedback de cada entrega; os demais acompanham na página." },
  { id: "ideias", nome: "Novas ideias e necessidades", liberar: "Ir às novas ideias e necessidades", confirma: "O feedback das entregas foi registrado. Agora entram as novas ideias e necessidades.",
    dica: "Quem apresenta registra as novas ideias e necessidades: cada uma entra no backlog como item novo, para a triagem depois." },
  { id: "backlog", nome: "Repriorização do backlog", liberar: "Ir à repriorização do backlog", confirma: "As novas ideias e necessidades foram registradas. Agora o backlog é reordenado e o que saiu do plano é cancelado.",
    dica: "Quem apresenta, com produto no equipe.json, reordena o backlog e marca o que será cancelado. Tudo é gravado no Publicar." },
];

export const ETAPAS_DE = { retrospective: ETAPAS, review: ETAPAS_REVIEW };

export const ETAPA_DE = { acao: "acoes", licao: "licoes" };

export const linhaDe = (i) => `${RETRO.find((g) => g.id === i.grupo).linha}: ${i.texto}`;

export const votavel = (i) => PONTOS.includes(i.grupo) && !i.em_grupo;

// o grupo das novas ideias e necessidades da review
export const IDEIA = "ideia", LINHA_IDEIA = "ideia ou necessidade";

// o nome da pessoa vai dentro da linha do ponto: sem os sinais que separam as partes dela
export const nomeLimpo = (x) => limpo(x, 40).replace(/[(),;]|—/g, " ").replace(/\s+/g, " ").trim();

export const chaveDe = (nome) => String(nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const votosDe = (i) => i.votos.length + (i.base ?? 0);
