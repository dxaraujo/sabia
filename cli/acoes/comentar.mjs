// O comentário é do item, não da tarefa: vai para o fim dos comentários do documento dele, em qualquer status.
import { ehEpico } from "./tipos.mjs";

/** O documento que guarda os comentários de cada tipo de item. */
export const DOC_DOS_COMENTARIOS = { fatia: "ficha", bug: "ficha", "sustentação": "registro", "épico": "epico" };

export const comentar = {
  conferir(p) {
    p.exigirEquipe();
    const tipo = DOC_DOS_COMENTARIOS[p.item.tipo];
    if (!tipo || p.documento(tipo) === null) throw new Error(ehEpico(p.item) ? "o épico ainda não tem ficha: é de antes de ela nascer no cadastro, e nasce ao moldar" : `${p.item.id} não tem ${tipo ?? "documento"} em ${p.pasta}/`);
    return { tipo };
  },
  mudar(p, { tipo }) {
    // sem título no meio (o `###` é a marca do comentário) e sem comentário HTML, que a página não mostra
    const texto = String(p.dados.texto ?? "").replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "").replace(/^[ \t]*#+[ \t]*/gm, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2000);
    if (!texto) throw new Error("escreva o comentário");
    p.mudarDocumento(tipo, (d) => ({ comentarios: [...(d.comentarios ?? []), { autor: p.usuario.usuario, quando: dataHora(p.agora), texto }] }));
    return `${p.item.id} comentário`;
  },
};

/** A data e a hora no relógio da máquina de quem comenta. */
function dataHora(d) {
  const dois = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
