// O que um item muda nos requisitos: os Artefatos afetados da ficha e os arquivos de `elm/`; e os avisos do cartão que
// saem dos arquivos do item (requisito sem aprovação, dois itens no mesmo requisito, pergunta em aberto e pasta da spec
// grande). São avisos: orientam quem desenvolve e nunca seguram o item. Só lê.
import fs from "node:fs";
import path from "node:path";
import { nomeDoId } from "./equipes.mjs";
import { asCopias, doOficial, requisitosDoItem } from "./requisitos.mjs";
import { lerTexto, pastasDaSpec, semValor, tabela } from "./status.mjs";

/** O texto de uma seção `## <titulo>`, sem os comentários; vazio se ela não existe. */
export function secaoDoTexto(texto, titulo) {
  const ls = String(texto ?? "").split("\n"), i = ls.findIndex((l) => l.trim().toLowerCase() === `## ${titulo}`.toLowerCase());
  if (i < 0) return "";
  const j = ls.findIndex((l, k) => k > i && /^##\s/.test(l));
  return ls.slice(i + 1, j < 0 ? undefined : j).join("\n").replace(/<!--[\s\S]*?-->/g, "").trim();
}

/** Os Artefatos afetados da ficha que tocam requisito: `- <sigla>-<id> · inclui | altera | exclui · versão de
 *  referência <modificado_em | —>`. → [{ id, acao, versao }] (a versão `—` vira nulo); o `nenhum requisito` não entra. */
export function artefatosAfetados(ficha) {
  const texto = ficha?.secoes?.find((x) => x.titulo.toLowerCase() === "artefatos afetados")?.texto ?? "";
  return texto.split("\n").map((l) => l.match(/^\s*[-*]\s*([A-Z]{2,3}-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)\s*·\s*(inclui|altera|exclui)\b(.*)$/)).filter(Boolean).map((m) => {
    const v = m[3].match(/versão de referência\s*(\S.*?)\s*$/)?.[1] ?? null;
    return { id: m[1], acao: m[2], versao: semValor(v) ? null : v };
  });
}

/** O id que mora no nome do arquivo do `elm/`: `2101-REG-limite-saque.md` → `REG-2101`; o provisório
 *  `ep03-01-REG-limite-saque.md` → `REG-ep03-01` (o tipo em maiúsculas; o item, em minúsculas), e com a sigla da equipe
 *  `cor-ft031-01-HF-x.md` → `HF-cor-ft031-01`.
 *  Nulo no nome fora do padrão. → { id, slug }. */
export function idDoArquivoElm(nome) {
  const m = String(nome ?? "").match(/^(\d+|(?:[A-Z0-9]{3,10}-)?(?:EP|FT)\d+-\d+)-([A-Za-z]{2,3})-(.+)\.md$/i);
  return m ? { id: `${m[2].toUpperCase()}-${m[1].toLowerCase()}`, slug: m[3] } : null;
}

/** Um arquivo do `elm/` (template `sa-elm/elm-arquivo.md`): o frontmatter (`type`, `title`, `status`, `verified`,
 *  `sources`, `publicado`) e o corpo, que é o que sobe ao DOORS. O estado: `aprovado` (`stable` com `verified`),
 *  `vigente` (`stable` sem ele: o original do commit de referência), `rascunho` (`draft`) ou `sem-status`. */
export function lerArquivoElm(texto) {
  const t = String(texto ?? ""), m = t.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/), fm = {};
  for (const l of (m?.[1] ?? "").split("\n")) { const c = l.match(/^([A-Za-z_]+):\s*(.*?)\s*$/); if (c) fm[c[1]] = c[2].replace(/\s+#\s.*$/, "").trim(); }
  const valor = (x) => { const v = (x ?? "").replace(/^(["'])(.*)\1$/, "$2").trim(); return v || null; };
  const v = (fm.verified ?? "").match(/\{\s*by:\s*(?:human:)?([^,}\s]+)\s*,\s*at:\s*(\d{4}-\d{2}-\d{2})\s*(?:,[^}]*)?\}/), status = valor(fm.status);
  return { tipo: valor(fm.type), titulo: valor(fm.title), status, aprovado: status === "stable" && v ? { por: v[1], em: v[2] } : null,
    estado: status === "stable" ? (v ? "aprovado" : "vigente") : status === "draft" ? "rascunho" : "sem-status",
    fontes: [...(fm.sources ?? "").matchAll(/\{\s*id:\s*([^}]*?)\s*\}/g)].map((x) => x[1]).filter(Boolean), publicado: valor(fm.publicado), corpo: m ? t.slice(m[0].length) : t };
}

/** O alvo da pasta da spec, em palavras, por trilha: o requisito, o desenho e as tarefas, sem o `elm/`. */
export const ALVO_DA_SPEC = { rapida: 1200, completo: 2500 };

/** As palavras dos `.md` de uma pasta da spec (a raiz e os deltas do OpenSpec), sem os comentários do modelo e sem o
 *  `elm/`, que é o texto oficial. */
export function palavrasDaSpec(pasta) {
  let nomes = [];
  try { nomes = fs.readdirSync(pasta, { recursive: true }).map((f) => String(f).split(path.sep).join("/")); } catch { return 0; }
  let n = 0;
  for (const f of nomes) if (/\.md$/i.test(f) && (!f.includes("/") || f.startsWith("specs/"))) {
    try { n += (lerTexto(path.join(pasta, f)).replace(/<!--[\s\S]*?-->/g, "").match(/\S+/g) ?? []).length; } catch { /* sumiu no meio da leitura */ }
  }
  return n;
}

const TOCAM = ["altera", "exclui"], COMECAVEL = ["elegivel", "em-andamento"], ABERTOS = ["aceita", "elegivel", "em-andamento", "impedida"];

/** Os avisos que saem dos arquivos de cada fatia e bug em aberto. `itens`: [{ id, tipo, status, trilha }]; `comElm`: o
 *  projeto tem a chave `elm`. → Map do id para [{ tipo, mensagem }]. */
export function avisosDosArquivos(raiz, plan, itens, { comElm = false } = {}) {
  const out = new Map(), dir = path.join(raiz, plan, "fatias");
  const abertos = itens.filter((i) => (i.tipo === "fatia" || i.tipo === "bug") && ABERTOS.includes(i.status));
  if (!abertos.length || !fs.existsSync(dir)) return out;
  const nomes = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort(), aviso = (id, tipo, mensagem) => out.set(id, [...(out.get(id) ?? []), { tipo, mensagem }]);
  const lidos = abertos.map((i) => {
    const f = nomes.find((x) => nomeDoId(x, i.id));
    let texto = ""; try { texto = f ? lerTexto(path.join(dir, f)) : ""; } catch { /* sem ficha legível */ }
    return { ...i, texto, afetados: artefatosAfetados({ secoes: [{ titulo: "Artefatos afetados", texto: secaoDoTexto(texto, "Artefatos afetados") }] }) };
  });
  // dois itens em aberto que mudam o mesmo requisito
  const donos = new Map();
  for (const i of lidos) for (const a of i.afetados) if (TOCAM.includes(a.acao)) { const k = a.id.toLowerCase(); donos.set(k, { id: a.id, itens: [...(donos.get(k)?.itens ?? []), i.id] }); }
  for (const { id, itens: quais } of donos.values()) if (quais.length > 1) for (const q of quais) { const com = quais.filter((x) => x !== q && lidos.find((l) => l.id === x).status === "em-andamento"), eu = lidos.find((l) => l.id === q).status === "em-andamento"; aviso(q, "mesmo-requisito", com.length && !eu ? `espera a ${com.join(", ")}, que está com a ${id}` : `${id} também muda em ${quais.filter((x) => x !== q).join(", ")}`); };
  // o arquivo do requisito: a cópia do item, o oficial ou o elm/ da 3.1
  const todos = lidos.some((i) => i.afetados.length) ? { copias: asCopias(raiz), oficiais: doOficial(raiz) } : null;
  for (const i of lidos) {
    const daTela = i.status === "aceita" ? tabela(secaoDoTexto(i.texto, "Em aberto"), "Pergunta").map((l) => l.Pergunta?.match(/^aprovação do cliente da (v\d+)/)?.[1]).find(Boolean) : null;
    if (daTela) aviso(i.id, "prototipo", `a ${daTela} do protótipo espera o cliente`);
    const ajuste = i.status === "aceita" ? tabela(secaoDoTexto(i.texto, "Em aberto"), "Pergunta").map((l) => l.Pergunta?.match(/^ajuste da (v\d+)/)?.[1]).find(Boolean) : null;
    if (ajuste) aviso(i.id, "prototipo", `o cliente pediu ajuste na ${ajuste} do protótipo`);
    if (!COMECAVEL.includes(i.status)) continue;
    const pastas = pastasDaSpec(raiz, i.id);
    if (i.afetados.length) {
      const reqs = requisitosDoItem(raiz, i.id, { afetados: i.afetados, todos });
      // sem ELM, só o que já tem arquivo; o que sai (exclui) não tem texto a aprovar
      const falta = i.afetados.filter((a) => a.acao !== "exclui").filter((a) => { const req = reqs.find((r) => r.id === a.id)?.req; return req && !["elm", "item"].includes(req.onde) ? !req.aprovado : comElm && !req?.aprovado; });
      if (falta.length) aviso(i.id, "requisito-sem-aprovacao", `${falta.map((a) => a.id).join(", ")} sem aprovação${comElm ? ": precisa dela para subir ao ELM" : ""}`);
    }
    const perguntas = tabela(secaoDoTexto(i.texto, "Em aberto"), "Pergunta").filter((l) => !semValor(l.Pergunta) && l.Bloqueia !== "nada");
    if (perguntas.length) aviso(i.id, "pergunta-em-aberto", perguntas.length === 1 ? `pergunta em aberto${semValor(perguntas[0]["Para quem"]) ? "" : ` para ${perguntas[0]["Para quem"]}`}: ${perguntas[0].Pergunta}` : `${perguntas.length} perguntas em aberto na ficha`);
    const alvo = ALVO_DA_SPEC[i.trilha];
    if (alvo && pastas.length) { const n = palavrasDaSpec(path.join(raiz, pastas[0].pasta)); if (n > alvo) aviso(i.id, "spec-grande", `pasta da spec com ${n.toLocaleString("pt-BR")} palavras (o alvo é ${alvo.toLocaleString("pt-BR")}): veja o que está repetido`); }
  }
  return out;
}
