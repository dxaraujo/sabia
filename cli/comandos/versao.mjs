// A versão deste CLI, e a trava de quem roda com um framework de outra.
import fs from "node:fs";
import { curto } from "../instalacao/copias.mjs";

export const VERSAO = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;

/** Este CLI só converte para o formato dele: o framework de outra versão deixaria as skills e os arquivos em formatos diferentes. */
export function conferirVersao({ versao, fonte }) {
  if (versao !== VERSAO) throw new Error(`${curto(fonte)} tem o Sabiá ${versao}, e este é o ${VERSAO}: rode com o CLI de lá (npx sabia@${versao}, ou node <pasta>/cli/sabia.mjs)`);
}
