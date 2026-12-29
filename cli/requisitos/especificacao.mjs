// O que um item muda nos requisitos: os Artefatos afetados da ficha e os arquivos dos requisitos; e os avisos do cartão que
// saem dos arquivos do item (requisito sem aprovação, dois itens no mesmo requisito, pergunta em aberto e spec
// grande, com a pesquisa). São avisos: orientam quem desenvolve e nunca seguram o item. Só lê.
import fs from "node:fs";
import { artefatosAfetados, fichaDaPasta, lerDoc, pastaComFicha, queBloqueiam } from "../projeto/ficha.mjs";
import path from "node:path";
import { asCopias, doOficial, requisitosDoItem } from "./requisitos.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { pastasDaFatia, pastasDaSpec } from "../projeto/spec.mjs";
import { semValor } from "../projeto/tabela.mjs";

/** O alvo da pasta da spec, em palavras, por trilha: o requisito, o desenho e as tarefas. */
export const ALVO_DA_SPEC = { rapida: 1200, completo: 2500 };

const palavrasDe = (f) => { try { return (lerTexto(f).replace(/<!--[\s\S]*?-->/g, "").match(/\S+/g) ?? []).length; } catch { return 0; } };
/** A pesquisa conta no alvo da spec: é lida junto, e fica na pasta da fatia. */
const palavrasDaPesquisa = (raiz, id, plan) => { const [p] = pastasDaFatia(raiz, id, plan); return p ? palavrasDe(path.join(raiz, p.pasta, "research.md")) : 0; };
/** As palavras dos `.md` de uma pasta da spec (a raiz e os deltas do OpenSpec), sem os comentários do modelo. */
export function palavrasDaSpec(pasta) {
  let nomes = [];
  try { nomes = fs.readdirSync(pasta, { recursive: true }).map((f) => String(f).split(path.sep).join("/")); } catch { return 0; }
  return nomes.filter((f) => /\.md$/i.test(f) && (!f.includes("/") || f.startsWith("specs/"))).reduce((n, f) => n + palavrasDe(path.join(pasta, f)), 0);
}

const TOCAM = ["altera", "exclui"], COMECAVEL = ["elegivel", "em-andamento"], ABERTOS = ["aceita", "elegivel", "em-andamento", "impedida"];

/** Os avisos que saem dos arquivos de cada fatia e bug em aberto. `itens`: [{ id, tipo, status, trilha }]; `comElm`: o
 *  projeto tem a chave `elm`. → Map do id para [{ tipo, mensagem }]. */
export function avisosDosArquivos(raiz, plan, itens, { comElm = false } = {}) {
  const out = new Map(), dir = path.join(raiz, plan, "fatias");
  const abertos = itens.filter((i) => (i.tipo === "fatia" || i.tipo === "bug") && ABERTOS.includes(i.status));
  if (!abertos.length || !fs.existsSync(dir)) return out;
  const nomes = fs.readdirSync(dir).sort(), aviso = (id, tipo, mensagem) => out.set(id, [...(out.get(id) ?? []), { tipo, mensagem }]);
  const lidos = abertos.map((i) => {
    const f = pastaComFicha(nomes, i.id, (x) => fs.existsSync(path.join(dir, x)));
    let ficha = {}; try { if (f) ficha = lerDoc(fichaDaPasta(`${dir}/${f}`)); } catch { /* sem ficha legível */ }
    return { ...i, ficha, afetados: artefatosAfetados(ficha) };
  });
  // dois itens em aberto que mudam o mesmo requisito
  const donos = new Map();
  for (const i of lidos) for (const a of i.afetados) if (TOCAM.includes(a.acao)) { const k = a.id.toLowerCase(); donos.set(k, { id: a.id, itens: [...(donos.get(k)?.itens ?? []), i.id] }); }
  for (const { id, itens: quais } of donos.values()) if (quais.length > 1) for (const q of quais) { const com = quais.filter((x) => x !== q && lidos.find((l) => l.id === x).status === "em-andamento"), eu = lidos.find((l) => l.id === q).status === "em-andamento"; aviso(q, "mesmo-requisito", com.length && !eu ? `espera a ${com.join(", ")}, que está com a ${id}` : `${id} também muda em ${quais.filter((x) => x !== q).join(", ")}`); };
  const todos = lidos.some((i) => i.afetados.length) ? { copias: asCopias(raiz), oficiais: doOficial(raiz) } : null;
  for (const i of lidos) {
    const naPergunta = (re) => (i.status === "aceita" ? (i.ficha.em_aberto ?? []).map((x) => x.pergunta?.match(re)?.[1]).find(Boolean) : null);
    const daTela = naPergunta(/^aprovação do cliente da (v\d+)/), ajuste = naPergunta(/^ajuste da (v\d+)/);
    if (daTela) aviso(i.id, "prototipo", `a ${daTela} do protótipo espera o cliente`);
    if (ajuste) aviso(i.id, "prototipo", `o cliente pediu ajuste na ${ajuste} do protótipo`);
    if (!COMECAVEL.includes(i.status)) continue;
    const pastas = pastasDaSpec(raiz, i.id);
    if (i.afetados.length) {
      const reqs = requisitosDoItem(raiz, i.id, { afetados: i.afetados, todos });
      // sem ELM, só o que já tem arquivo; o que sai (exclui) não tem texto a aprovar
      const falta = i.afetados.filter((a) => a.acao !== "exclui").filter((a) => { const req = reqs.find((r) => r.id === a.id)?.req; return req && req.onde !== "elm" ? !req.aprovado : comElm && !req?.aprovado; });
      if (falta.length) aviso(i.id, "requisito-sem-aprovacao", `${falta.map((a) => a.id).join(", ")} sem aprovação${comElm ? ": precisa dela para subir ao ELM" : ""}`);
    }
    const perguntas = queBloqueiam(i.ficha);
    if (perguntas.length) aviso(i.id, "pergunta-em-aberto", perguntas.length === 1 ? `pergunta em aberto${semValor(perguntas[0].para_quem) ? "" : ` para ${perguntas[0].para_quem}`}: ${perguntas[0].pergunta}` : `${perguntas.length} perguntas em aberto na ficha`);
    const alvo = ALVO_DA_SPEC[i.trilha];
    if (alvo && pastas.length) { const n = palavrasDaSpec(path.join(raiz, pastas[0].pasta)) + palavrasDaPesquisa(raiz, i.id, plan); if (n > alvo) aviso(i.id, "spec-grande", `a spec com a pesquisa tem ${n.toLocaleString("pt-BR")} palavras (o alvo é ${alvo.toLocaleString("pt-BR")}): veja o que está repetido`); }
  }
  return out;
}
