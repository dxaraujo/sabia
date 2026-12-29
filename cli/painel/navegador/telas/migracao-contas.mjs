// O que as partes da tela Migração dividem: os dados, como se chama o que ela conta (a regra do legado ou o cenário da
// atualização) e os totais.
import { DOC } from "./dados.mjs";

export const { migracao } = DOC;
export const ehAtualizacao = Boolean(migracao) && migracao.tipo === "atualização";
export const UM = ehAtualizacao ? "cenário" : "regra";
export const UNS = `${UM}s`;

/** Quantas regras (ou cenários) estão na situação. */
export const contaDe = (situacao) => migracao.contas[situacao] || 0;
/** → { aMigrar (sem as que não vão), prontas (provadas ou aceitas sem prova), semDestino }. */
export const totais = () => ({ aMigrar: migracao.linhas.length - contaDe("não vai"), prontas: contaDe("provada") + contaDe("exceção"), semDestino: contaDe("sem destino") + contaDe("a confirmar") });
