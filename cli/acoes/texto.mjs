// O texto que a pessoa digita, do jeito que cabe numa célula de tabela, e as anotações da coluna `obs`.
import { semValor } from "../projeto/tabela.mjs";

export const umaLinha = (x, max) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);
export const junta = (...partes) => partes.filter(Boolean).join(" · ");

/** A `obs` com quem fez a etapa e quando: `cadastro | triagem | refinamento por <usuario> em AAAA-MM-DD`. A etapa refeita
 *  troca a anotação anterior: fica a última. */
export const comRastro = (obs, etapa, usuario, hoje) => junta(...(semValor(obs) ? [] : obs.split(" · ").filter((x) => !x.startsWith(`${etapa} por `))), `${etapa} por ${usuario} em ${hoje}`);

/** A `obs` sem o `falta: <pergunta> · para <quem>` da triagem. */
export function semFalta(obs) {
  const partes = semValor(obs) ? [] : obs.split(" · "), k = partes.findIndex((x) => /^falta:/.test(x));
  if (k >= 0) partes.splice(k, /^para /.test(partes[k + 1] ?? "") ? 2 : 1);
  return partes.join(" · ");
}
