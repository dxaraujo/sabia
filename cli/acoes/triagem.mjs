// A triagem do caso óbvio (`sa-triar.triar`), de qualquer pessoa da equipe: aceitar e pedir informação. Recusar e adiar são
// o cancelar e o impedir do item que ainda está nova (`situacao.mjs`).
import { abrir } from "../projeto/ficha.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { limpo } from "../projeto/texto.mjs";
import { comRastro, junta, semFalta } from "./texto.mjs";
import { ehEpico, ehFatiaOuBug, ehSustentacao } from "./tipos.mjs";
import { TERMINAL } from "../projeto/backlog.mjs";

/** A fatia ou o bug fica aceita, com o tamanho, a prioridade e o pai. */
export const aceitar = {
  rotulo: () => "Aceitar na triagem",
  oferece: (item) => ehFatiaOuBug(item) && item.status === "nova",
  conferir(p) {
    p.exigirEquipe();
    if (!ehFatiaOuBug(p.item) || !p.naTriagem) throw new Error(`${p.item.id} não está na triagem: aceita-se a fatia ou o bug que está nova`);
  },
  mudar(p) {
    const { dados, item } = p, tamanho = String(dados.tamanho ?? "").trim().toUpperCase(), pai = p.idDoBacklog(String(dados.pai ?? "").trim());
    if (!["P", "M", "G"].includes(tamanho)) throw new Error("escolha o tamanho: P, M ou G (maior que G é épico)");
    if (pai && !p.itens.some((l) => l.id === pai && ehEpico(l) && !TERMINAL.has(l.status))) throw new Error(`${pai} não é um épico aberto`);
    p.naLinha((l) => {
      Object.assign(l, { status: "aceita", tamanho, prioridade: dados.prioridade === "crítica" ? "crítica" : "", pai });
      l.obs = comRastro(semFalta(l.obs), "triagem", p.usuario.usuario, p.hoje);
    });
    const ficha = p.documento("ficha");
    if (ficha !== null && (abrir(p.documentos.ficha, ficha).pai ?? "") !== pai) p.mudarDocumento("ficha", { pai });
    p.avisar("a ficha (regras e cenários) é da sa-refinar.detalhar");
    return `backlog: triagem ${item.id}`;
  },
};

/** O item fica nova, com a pergunta na obs: `falta: <pergunta> · para <quem responde>`. */
export const pedirInformacao = {
  rotulo: () => "Pedir informação",
  oferece: (item) => (ehFatiaOuBug(item) || ehSustentacao(item)) && item.status === "nova",
  conferir(p) {
    p.exigirEquipe();
    if (!p.naTriagem) throw new Error(`${p.item.id} não está na triagem`);
  },
  mudar(p) {
    const pergunta = limpo(p.dados.pergunta, 200), para = limpo(p.dados.para, 80) || (semValor(p.item.relator) ? "" : p.item.relator);
    if (!pergunta) throw new Error("escreva a pergunta");
    p.naLinha((l) => { l.obs = junta(semFalta(l.obs), `falta: ${pergunta}`, para && `para ${para}`); });
    return `backlog: triagem ${p.item.id}`;
  },
};
