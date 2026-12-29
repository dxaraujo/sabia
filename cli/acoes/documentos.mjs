// Onde estão os documentos do item (a ficha, o pitch, o PRD, o registro) na pasta do planejamento.
import fs from "node:fs";
import path from "node:path";
import { nomeDoId } from "../projeto/equipes.mjs";
import { ehDocumento, fichaDaPasta, pastaComFicha } from "../projeto/ficha.mjs";

/** Os caminhos dos documentos do item, pelo id: { ficha } (fatia e bug), { epico, pitch, prd } (épico) ou { registro }
 *  (sustentação). O arquivo pode ainda não existir (o PRD, antes de investir). */
export function arquivosDoItem(raiz, item, pasta) {
  const achar = (sub, serve) => {
    const dir = path.join(raiz, pasta, sub);
    const nome = fs.existsSync(dir) && fs.readdirSync(dir).filter((f) => nomeDoId(f, item.id) && serve(f)).sort()[0];
    return nome ? `${pasta}/${sub}/${nome}` : null;
  };
  if (item.tipo === "épico") {
    const dela = achar("epicos", () => true);  // uma pasta por item
    return dela ? { epico: fichaDaPasta(dela), pitch: `${dela}/pitch.md`, prd: `${dela}/prd.md` } : {};
  }
  if (item.tipo === "sustentação") {
    const registro = achar("sustentacao", ehDocumento);
    return registro ? { registro } : {};
  }
  const dir = path.join(raiz, pasta, "fatias"), dela = fs.existsSync(dir) && pastaComFicha(fs.readdirSync(dir), item.id, (f) => fs.existsSync(path.join(dir, f)));
  return dela ? { ficha: fichaDaPasta(`${pasta}/fatias/${dela}`) } : {};
}
