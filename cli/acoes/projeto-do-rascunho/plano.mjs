// O plano em texto: os ids definitivos, o backlog e o roadmap que saem do rascunho.
import { dependeDasReleases, itensDaRede, redeDe } from "../../calculo/rede.mjs";
import { TERMINAL } from "../../projeto/backlog.mjs";
import { mesmoId, proximoId, siglaDe } from "../../projeto/equipes.mjs";
import { editarTabela, semValor, tabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { limpo, minusculas, plural } from "../../projeto/texto.mjs";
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

/** Na migração, os cenários de parity_tests/ das fatias de cada release (a do item, ou a do épico pai; a release com sub-releases soma
 *  as delas), cada um uma vez, sem o `@meta`. → Map(release em minúsculas → n) */
function cenariosDasReleases({ rascunho: r, linhas, migracao: { ext, cob } }) {
  const regras = new Map(ext.regras.map((x) => [x.id, x])), pai = (i) => r.itens.find((e) => mesmoId(e.ref, i.pai)) ?? linhas.find((e) => mesmoId(e.id, i.pai));
  const topo = new Map(r.releases.map((x) => [minusculas(x.release), x.dentro_de ? minusculas(x.dentro_de) : null])), porRelease = new Map();
  for (const i of r.itens.filter((x) => x.tipo === "fatia")) {
    const rel = minusculas(valorDaCelula(i.release) || valorDaCelula(i.pai ? pai(i)?.release : "") || "");
    for (const k of [rel, topo.get(rel)].filter(Boolean)) {
      const vistos = porRelease.get(k) ?? new Set(); porRelease.set(k, vistos);
      for (const id of cob.porItem.get(i.ref) ?? []) for (const x of regras.get(id)?.cenarios ?? []) if (!(x.tags ?? []).includes("@meta")) vistos.add(`${x.arquivo}\n${x.titulo}`);
    }
  }
  return new Map([...porRelease].map(([k, v]) => [k, v.size]));
}

/** As linhas do marco da release na migração: a prova (os cenários dela; na última, a troca), os pré-requisitos (as releases de que
 *  depende; na última, os do cutover_plan.md), o portão (os cenários passando; na última, o go / no-go e os riscos abertos e em
 *  mitigação) e a fonte de cada parte (na última, também a estratégia do migration_strategy.md). → { Prova, "Pré-requisitos", "Portão", Fonte } */
function marcoDaRelease({ release, ultima, cenarios, depende, alvo }) {
  const prova = `${plural(cenarios, "cenário", "cenários")} de parity_tests/`, lista = (xs) => xs.map((x) => limpo(x)).join(", ");
  if (!ultima) return { Prova: prova, "Pré-requisitos": depende.length ? depende.join(", ") : "—", "Portão": `os cenários da ${release} passando`, Fonte: "Prova e Portão: parity_tests/ · Pré-requisitos: as precedências dos itens" };
  const { go = [], nogo = [] } = alvo?.gonogo ?? {}, riscos = (alvo?.riscos ?? []).map((x) => limpo(`${x.id}${x.grau ? ` [${x.grau}]` : ""} ${x.texto}${x.status ? ` (${x.status})` : ""}`));
  const portao = [go.length && `Go: ${lista(go)}`, nogo.length && `No-go: ${lista(nogo)}`, riscos.length && `os riscos abertos e em mitigação: ${riscos.join(", ")}`].filter(Boolean);
  return { Prova: `${prova}; a suíte inteira passando, o lote de paridade, a homologação com usuários e a troca`, "Pré-requisitos": alvo?.prerequisitos?.length ? lista(alvo.prerequisitos) : "—",
    "Portão": portao.length ? portao.join("; ") : "—", Fonte: `Prova: parity_tests/ · Pré-requisitos: cutover_plan.md › Pré-requisitos · Portão: cutover_plan.md › Critérios de go / no-go e risk_register.md${alvo?.estrategia ? ` · Releases da troca: migration_strategy.md › ${alvo.estrategia.nome}` : ""}` };
}

/** O roadmap com as releases novas. A precedência entre elas sai da dos itens: a release do item é a dele ou a do épico pai. */
export function montarRoadmap(c, backlog) {
  const { rascunho: r, roadAntes } = c;
  if (!r.releases.length) return roadAntes;
  const nomes = nomesDasReleases(c), linhas = tabela(backlog, "id"), doPai = (l) => valorDaCelula(linhas.find((e) => !semValor(l.pai) && mesmoId(e.id, l.pai))?.release);
  const releaseDe = new Map(linhas.map((l) => [l.id, valorDaCelula(l.release) || doPai(l)]));
  const pares = [...redeDe(itensDaRede(linhas)).deps].flatMap(([id, ds]) => ds.map((d) => [releaseDe.get(d), releaseDe.get(id)])).filter(([a, b]) => a && b && a !== b);
  const esperas = dependeDasReleases([...nomes.values()], pares);
  const cenarios = c.migracao?.epicos ? cenariosDasReleases(c) : null, ultima = r.releases.filter((x) => !x.dentro_de).at(-1)?.release;
  const secao = (x) => {
    const campos = [x.dentro_de && ["Dentro de", nomes.get(minusculas(x.dentro_de))], ["Objetivos", x.objetivos], esperas.get(x.release)?.length && ["Depende de", esperas.get(x.release).join(", ")],
      ...(cenarios ? Object.entries(marcoDaRelease({ release: x.release, ultima: x.release === ultima, cenarios: cenarios.get(minusculas(x.release)) ?? 0, depende: esperas.get(x.release) ?? [], alvo: c.migracao.alvo })) : [])].filter(Boolean);
    return `## ${x.release}\n\n| Campo | Valor |\n|---|---|\n${campos.map(([campo, valor]) => `| ${campo} | ${valor} |\n`).join("")}| Concluída em | |\n`;
  };
  return `${(roadAntes ?? "# Roadmap\n").trimEnd()}\n\n${r.releases.map(secao).join("\n")}`;
}
