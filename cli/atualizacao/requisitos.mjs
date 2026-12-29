// As fatias que terminaram com requisito ainda na pasta delas.
import fs from "node:fs";
import path from "node:path";
import { listar } from "../requisitos/requisitos.mjs";
import { itensDoBacklog } from "../calculo/roadmap.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { pastasDaFatia } from "../projeto/spec.mjs";

/** As fatias que terminaram com requisito ainda na pasta delas: falta dizer a funcionalidade. → [texto] */
export function porLevar(raiz, plan) {
  const backlog = path.join(raiz, plan, "backlog.md"); if (!fs.existsSync(backlog)) return [];
  return itensDoBacklog(lerTexto(backlog)).filter((l) => /^concluid[ao]$/.test(l.status) && pastasDaFatia(raiz, l.id, plan).some((p) => p.origem === "projeto" && listar(path.join(raiz, p.pasta, "requisitos")).some((f) => f.endsWith(".md"))))
    .map((l) => `${l.id} terminou com requisito na pasta dela: rode npx sabia requisitos levar ${l.id} --funcionalidade <nome>`);
}
