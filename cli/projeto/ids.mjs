// O padrão do id do item. Puro, sem nada do Node: o painel serve este arquivo também ao navegador.

const FONTE_ID = "([A-Za-z0-9]{3,10})-([A-Za-z]{2,3})-(\\d{1,5})";
/** O id do item (`pab-ft-031`): o Sabiá grava em minúsculas, e a leitura aceita o que a pessoa digitou em maiúsculas. */
export const ID_ITEM = new RegExp(`^${FONTE_ID}$`);
/** O id sem âncoras nem grupos, para compor outro padrão. */
export const ID_FONTE = "[A-Za-z0-9]{3,10}-[A-Za-z]{2,3}-\\d{1,5}";
/** O mesmo id dentro de um texto (sem grupos: serve ao replace, ao split e ao match). */
export const ID_NO_TEXTO = new RegExp(`\\b${ID_FONTE}\\b`);
