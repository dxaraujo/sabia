// O plano em texto: os ids definitivos, o backlog e o roadmap que saem do rascunho.
import { dependeDasReleases, itensDaRede, redeDe } from "../../calculo/rede.mjs";
import { TERMINAL } from "../../projeto/backlog.mjs";
import { mesmoId, proximoId, siglaDe } from "../../projeto/equipes.mjs";
import { editarTabela, semValor, tabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { minusculas } from "../../projeto/texto.mjs";
import { comRastro } from "../texto.mjs";

const CABECALHO = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |";
export const BACKLOG_VAZIO = `# Backlog\n\n${CABECALHO}\n${"|---".repeat(17)}|\n`;

/** Dá os ids definitivos, na ordem do rascunho → a função que leva da referência ao id. */
export function numerar({ raiz, eq, rascunho, linhas }) {
  const sigla = eq?.sigla ?? siglaDe(raiz), usados = linhas.map((l) => l.id), ids = new Map();
  for (const i of rascunho.itens) {
    const velho = linhas.find((l) => mesmoId(l.id, i.ref)), id = velho?.id ?? proximoId(usados, i.tipo === "épico" ? "EP" : "FT", sigla);
    if (!velho) usados.push(id);
    ids.set(minusculas(i.ref), id);
  }
  return (ref) => ids.get(minusculas(ref)) ?? linhas.find((l) => mesmoId(l.id, ref))?.id ?? ref;
}

/** O nome da release como está escrito no roadmap ou no rascunho, qualquer que seja a caixa de quem a cita. */
const nomesDasReleases = ({ road, rascunho }) => new Map([...road, ...rascunho.releases].map((x) => [minusculas(x.release), x.release]));

/** O backlog com os itens do rascunho. No item que já existia, a célula vazia do rascunho não apaga nada. */
export function montarBacklog(c, idDe) {
  const { rascunho: r, antes, quem, hoje } = c, nomes = nomesDasReleases(c), pais = new Set(r.itens.filter((i) => i.pai).map((i) => idDe(i.pai)));
  const rastro = quem ? comRastro(comRastro("", "cadastro", quem, hoje), "triagem", quem, hoje) : "";
  const release = (i) => i.release && nomes.get(minusculas(i.release)), pai = (i) => i.pai && idDe(i.pai), depende = (i) => i.depende.map(idDe).join(", ");
  const rever = (velho, i) => {
    const dados = { "título": i.titulo, tamanho: velho.tipo === "épico" ? "" : i.tamanho, pai: pai(i), release: release(i), "depende de": depende(i) };
    Object.assign(velho, Object.fromEntries(Object.entries(dados).filter(([, v]) => v)), velho.status === "nova" ? { status: "aceita" } : {});
  };
  const criar = (i, id) => ({ id, "título": i.titulo.replace(/\|/g, "/"), tipo: i.tipo, status: i.tipo !== "épico" ? "aceita" : pais.has(id) ? "fatiado" : "a-moldar", tamanho: i.tipo === "épico" ? "" : i.tamanho,
    pai: pai(i) || "", release: release(i) || "", "depende de": depende(i), relator: quem, obs: rastro, entrou_em: hoje });
  return editarTabela(antes, "id", (linhas) => {
    const novas = [];
    for (const i of r.itens) {
      const id = idDe(i.ref), velho = linhas.find((l) => l.id === id);
      if (velho) rever(velho, i); else novas.push(criar(i, id));
    }
    for (const l of linhas) if (l.tipo === "épico" && pais.has(l.id) && !TERMINAL.has(l.status)) l.status = "fatiado";
    return [...linhas, ...novas];
  });
}

/** O roadmap com as releases novas. A precedência entre elas sai da dos itens: a release do item é a dele ou a do épico pai. */
export function montarRoadmap(c, backlog) {
  const { rascunho: r, roadAntes } = c;
  if (!r.releases.length) return roadAntes;
  const nomes = nomesDasReleases(c), linhas = tabela(backlog, "id"), doPai = (l) => valorDaCelula(linhas.find((e) => !semValor(l.pai) && mesmoId(e.id, l.pai))?.release);
  const releaseDe = new Map(linhas.map((l) => [l.id, valorDaCelula(l.release) || doPai(l)]));
  const pares = [...redeDe(itensDaRede(linhas)).deps].flatMap(([id, ds]) => ds.map((d) => [releaseDe.get(d), releaseDe.get(id)])).filter(([a, b]) => a && b && a !== b);
  const esperas = dependeDasReleases([...nomes.values()], pares);
  const secao = (x) => {
    const campos = [x.dentro_de && ["Dentro de", nomes.get(minusculas(x.dentro_de))], ["Objetivos", x.objetivos], esperas.get(x.release)?.length && ["Depende de", esperas.get(x.release).join(", ")]].filter(Boolean);
    return `## ${x.release}\n\n| Campo | Valor |\n|---|---|\n${campos.map(([campo, valor]) => `| ${campo} | ${valor} |\n`).join("")}| Concluída em | |\n`;
  };
  return `${(roadAntes ?? "# Roadmap\n").trimEnd()}\n\n${r.releases.map(secao).join("\n")}`;
}
