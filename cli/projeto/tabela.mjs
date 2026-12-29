// As tabelas em Markdown do planejamento: ler as linhas e mudar só as que mudaram.

/** Edita a primeira tabela cujo cabeçalho começa com `coluna`: `fn` recebe as linhas como objetos (pelo nome da
 *  coluna) e pode alterá-las ou devolver outra lista. Só a linha que mudou é reescrita; as outras ficam como estão.
 *  O valor numa coluna que a tabela não tem lança: não se perde calado. */
export function editarTabela(texto, coluna, fn) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) throw new Error(`tabela ${coluna} não encontrada`);
  const cab = celulas(ls[i]);
  let j = i + 2;
  while (j < ls.length && ls[j].trim().startsWith("|")) j++;
  const linhas = ls.slice(i + 2, j).map((l) => { const o = Object.fromEntries(celulas(l).map((v, k) => [cab[k], v])); return Object.defineProperties(o, { _texto: { value: l }, _antes: { value: JSON.stringify(o) } }); });
  const novas = fn(linhas, cab) ?? linhas;
  const fora = [...new Set(novas.flatMap((o) => Object.keys(o).filter((c) => o[c] && !cab.includes(c))))];
  if (fora.length) throw new Error(`a tabela ${coluna} não tem a coluna ${fora.join(", ")}: rode npx sabia atualizar`);
  const escrita = novas.map((o) => (o._texto && JSON.stringify(o) === o._antes ? o._texto : `| ${cab.map((c) => o[c] ?? "").join(" | ")} |`));
  return [...ls.slice(0, i + 2), ...escrita, ...ls.slice(j)].join("\n");
}

export const celulas = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim());

export const semValor = (x) => !x || x === "—";

/** As linhas da primeira tabela cujo cabeçalho começa com `coluna`, como objetos pelo nome da coluna. */
export function tabela(texto, coluna) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) return [];
  const cab = celulas(ls[i]), out = [];
  for (let j = i + 2; j < ls.length && ls[j].trim().startsWith("|"); j++) out.push(Object.fromEntries(celulas(ls[j]).map((v, k) => [cab[k], v.replace(/\\\|/g, "|")])));
  return out;
}

/** O valor da célula numa linha só; vazio com `—` ou sem nada. */
export const valorDaCelula = (x) => (semValor(x) ? "" : String(x).replace(/\s+/g, " ").trim());

/** O valor da célula sem as marcas de negrito e de código. */
export const valorSemMarcas = (x) => (semValor(x) ? "" : String(x).replace(/[*`]/g, "").replace(/\s+/g, " ").trim());
