// fatias.mjs — as contas da fatia da migração, sem disco: o tamanho pelos cenários, a verificação e a tag que diz de que cenário
// de `migration/parity_tests/` veio a cópia no `.feature` da fatia.

/** O tamanho pelos cenários de `lerFeature` (o Esquema do Cenário vale 1; o cenário-meta, com `@meta`, não conta): P até 5, M de 6
 *  a 12, G acima de 12. Com decisão aberta ou com a marca de integração externa ou sincronização com o legado, G. → "P" | "M" | "G" */
export function tamanhoPorCenarios(cenarios, { aberta = false, integracao = false } = {}) {
  const n = cenarios.filter((c) => !(c.tags ?? []).includes("@meta")).length;
  return aberta || integracao || n > 12 ? "G" : n > 5 ? "M" : "P";
}

/** A verificação: reforçada na G, na de paridade e na que tem a marca de integração externa ou sincronização com o legado; senão,
 *  padrão. → "padrão" | "reforçada" */
export const verificacaoDe = ({ tamanho, tipo_fatia, integracao = false }) => (tamanho === "G" || tipo_fatia === "paridade" || integracao ? "reforçada" : "padrão");

/** A tag de origem do cenário copiado: `@paridade:<caminho em parity_tests/>:<título>`, com o espaço, o `:` e o `@` do título
 *  trocados por `_`. */
export const tagDeOrigem = (caminho, titulo) => `@paridade:${caminho}:${String(titulo).trim().replace(/[\s:@]/g, "_")}`;
