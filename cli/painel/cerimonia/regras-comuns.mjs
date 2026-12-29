// O que as regras da review e da retrospectiva dividem.

/** O máximo de pontos de uma cerimônia. */
export const LIMITE = 500;

/** A recusa que a pessoa lê na página. */
export function exige(ok, mensagem) { if (!ok) throw new Error(mensagem); }

export function acharItem(estado, id) {
  const item = estado.itens.find((x) => x.id === id);
  exige(item, "esse ponto não existe mais");
  return item;
}

export const remover = (estado, item) => { estado.itens.splice(estado.itens.indexOf(item), 1); };

/** Libera a próxima etapa. `acao.de` é a etapa que a página mostrava: com outra, alguém já avançou. */
export function avancar({ estado, acao, n, etapa }, etapas, cerimonia) {
  exige(acao.de === etapa, "a etapa já mudou: confira a página");
  exige(n < etapas.length - 1, `${cerimonia} já está na última etapa`);
  estado.etapa = etapas[n + 1].id;
}
