// fatias.mjs — as contas da fatia da migração, sem disco: o tamanho pelos cenários, a verificação e a tag que diz de que cenário
// de `migration/parity_tests/` veio a cópia no `.feature` da fatia.
import { escreverFeature } from "../projeto/cenarios.mjs";

/** O tamanho pelos cenários de `lerFeature` (o Esquema do Cenário vale 1; o cenário-meta, com `@meta`, não conta): P até 5, M de 6
 *  a 12, G acima de 12. Com decisão aberta ou com a marca de integração externa ou sincronização com o legado, G. → "P" | "M" | "G" */
export function tamanhoPorCenarios(cenarios, { aberta = false, integracao = false } = {}) {
  const n = pesoDosCenarios(cenarios);
  return aberta || integracao || n > 12 ? "G" : n > 5 ? "M" : "P";
}

/** Quantos cenários contam: os de `lerFeature` sem o `@meta` (o Esquema do Cenário vale 1). → número */
export const pesoDosCenarios = (cenarios) => cenarios.filter((c) => !(c.tags ?? []).includes("@meta")).length;

/** O dia em que o cenário entra no burn-up: o copiado de `parity_tests/` (com `@paridade:`) entra com a fatia (`entrou_em`); o escrito
 *  pela de especificação, no `concluida_em` dela (aberta: ainda não entrou, `null`); sem fatia de especificação, com a fatia. A fatia
 *  sem `entrou_em` está desde o início: `0000`, como no burn-up. */
export function entradaDoCenario(c, { fatia, especificacao }) {
  if ((c.tags ?? []).some((t) => t.startsWith("@paridade:")) || !especificacao) return fatia.entrou_em || "0000";
  return especificacao.concluida_em ?? null;
}

/** O "pronto quando" de cada tipo de fatia, curto: a aba Itens da planilha; o template `sa-planejamento/projeto.md` repete o texto. */
export const PRONTO_QUANDO = {
  "fundação": "o critério conferido (build passando, deploy no ar)",
  "especificação": "os cenários escritos, ainda falhando, e o artefato aprovado",
  "implementação": "os cenários passando, a revisão aprovada e a conferência em homologação",
  "paridade": "os cenários de paridade passando e as divergências revisadas com o dono do negócio",
};

/** A verificação: reforçada na G, na de paridade e na que tem a marca de integração externa ou sincronização com o legado; senão,
 *  padrão. → "padrão" | "reforçada" */
export const verificacaoDe = ({ tamanho, tipo_fatia, integracao = false }) => (tamanho === "G" || tipo_fatia === "paridade" || integracao ? "reforçada" : "padrão");

/** A tag de origem do cenário copiado: `@paridade:<caminho em parity_tests/>:<título>`, com o espaço, o `:` e o `@` do título
 *  trocados por `_`. */
export const tagDeOrigem = (caminho, titulo) => `@paridade:${caminho}:${String(titulo).trim().replace(/[\s:@]/g, "_")}`;

/** O `.feature` da fatia com os cenários de `parity_tests/` que ela leva, inteiros, na ordem: `@CT-001…` no lugar do CT de lá, as
 *  tags de regra mantidas, a do id da unit de cada regra da fatia que ele cobre (`@EMP-01`, sem repetir) e a tag de origem (E3-G).
 *  `cenarios`: os de `lerFeature`, cada um com `caminho` (o caminho em `parity_tests/`) e `regras` (os ids da unit). */
export const featureDaFatia = ({ id, titulo, cenarios }) => escreverFeature({ id, titulo,
  cenarios: cenarios.map(({ caminho, cts, numero, regras = [], ...c }, k) => {
    const tags = c.tags.filter((t) => !/^@CT-/i.test(t)), tem = new Set(tags.map((t) => t.toLowerCase()));
    return { ...c, numero: k + 1, tags: [...tags, ...regras.map((r) => `@${r}`).filter((t) => !tem.has(t.toLowerCase()) && tem.add(t.toLowerCase())), tagDeOrigem(caminho, c.titulo)] };
  }) });

/** O título da fatia feito do prefixo das regras, e não do comportamento: cita um id de regra (`EMP-01..03`, `BR-MIGRAR-001`) ou
 *  o prefixo dos ids das regras como palavra, na caixa dele (`Regras EMP`, `EMP e MUL`). `ids`: os ids das regras da extração. */
export function tituloDePrefixo(titulo, ids) {
  const prefixos = new Set([...ids].map((id) => String(id).replace(/^.*\//, "").replace(/-\d+[a-z]?$/, "")).filter((p) => /^[A-Z][A-Z0-9-]*$/.test(p)));
  return String(titulo).split(/[^\p{L}\p{N}-]+/u).some((p) => prefixos.has(p) || prefixos.has(p.replace(/-\d+[a-z]?$/, "")));
}

/** O título do épico com número de sequência: na frente (`1. Empréstimo`, `E1 - Empréstimo`, `Épico 3`, `Parte 2: Multa`) ou no
 *  fim (`Empréstimo 2`, `Empréstimo (2)`, `Empréstimo - parte 2`), com até dois algarismos. */
export const epicoNumerado = (titulo) => /^\s*(?:(?:e|[ée]pico|parte)\s*\d{1,2}\b|\d{1,2}\s*[.)\-–—:·])/iu.test(titulo) || /(?:^|\s)(?:parte\s*)?\(?\d{1,2}\)?\s*$/iu.test(titulo);
