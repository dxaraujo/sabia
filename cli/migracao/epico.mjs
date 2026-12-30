// epico.mjs — o pitch e o PRD do épico da migração, sem disco, nos formatos de `template/sa-refinar/pitch.md` e
// `template/sa-prd/prd.md`. A seção sem conteúdo não aparece.

const secao = (titulo, linhas) => (linhas.length ? ["", `## ${titulo}`, ...linhas] : []);
const lista = (xs) => xs.filter(Boolean).map((x) => `- ${x}`);
const texto = (titulo, partes) => [`# ${titulo}`, ...partes].join("\n") + "\n";

/** O pitch: o Problema (o texto do contexto), o Esboço da solução (as regras que migram, ou as fatias no épico sem regras) e o
 *  Fora do escopo (as descartadas, com o motivo, e o que o brief exclui). Os riscos não entram (vão ao portão da última release).
 *  → texto */
export const pitchDoEpico = ({ id, titulo, problema = "", esboco = [], fora = [] }) =>
  texto(`${id} · ${titulo}`, [...secao("Problema", problema ? [problema] : []), ...secao("Esboço da solução", lista(esboco)), ...secao("Fora do escopo", lista(fora))]);

/** O PRD: o Problema (o do pitch), os Objetivos e métricas pelos Critérios de "paridade aceita" do parity_specs.md e o Fora do
 *  escopo (o do pitch). O target_screens.md não diz o ator da tela: sem Atores. → texto */
export function prdDoEpico({ id, titulo, problema = "", paridade = {}, fora = [] }) {
  const objetivos = [paridade.metrica && `paridade aceita · ${paridade.metrica}${paridade.janela ? `, na janela de ${paridade.janela}` : ""}`,
    paridade.bloqueio && `paridade insuficiente bloqueia a troca · ${paridade.bloqueio}`];
  return texto(`${id} · ${titulo}`, [...secao("Problema", problema ? [problema] : []), ...secao("Objetivos e métricas", lista(objetivos)), ...secao("Fora do escopo", lista(fora))]);
}
