// Os índices de toolkits: onde estão, o que cada um oferece e a versão pedida.
import fs from "node:fs";
import path from "node:path";
import { sabia } from "../../instalacao/copias.mjs";
import { ordemVersao, versaoMenor } from "../../projeto/framework.mjs";
import { ctx, qt } from "../contexto.mjs";
import { baixar, dentro } from "../fontes.mjs";

// Um índice vem no código, o público (as receitas do ECC por stack, sem nada de casa nenhuma); o de cada casa, com os
// endereços dos repositórios dela, não entra: cada pessoa o configura com `sabia toolkits indice <url-git|pasta>`, e a
// lista junta os dois. O público vem depois dos da pessoa (no mesmo nome, vale o da casa) e sai com `indice rm`,
// que grava { "padrao": false, "indices": [...] }; com o público, o arquivo é a lista simples.
const INDICE_PUBLICO = "https://github.com/dxaraujo/sabia-toolkits.git";

const indicePadrao = () => process.env.SABIA_INDICE_PADRAO ?? INDICE_PUBLICO;  // vazio: sem o público (testes)

function lerIndices() {
  const f = sabia("indices.json");
  const d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  return Array.isArray(d) ? { padrao: true, proprios: d } : { padrao: d.padrao !== false, proprios: d.indices || [] };
}

export function indices() {
  const { padrao, proprios } = lerIndices(), p = indicePadrao();
  return [...proprios.filter((x) => x !== p), ...(padrao && p ? [p] : [])];
}

const gravarIndices = (lista, padrao = lerIndices().padrao) => {
  const p = indicePadrao(), proprios = lista.filter((x) => x !== p);
  fs.mkdirSync(sabia(), { recursive: true });
  fs.writeFileSync(sabia("indices.json"), JSON.stringify(padrao ? proprios : { padrao: false, indices: proprios }, null, 2) + "\n");
};

/**
 * Sem índice configurado, no terminal: pergunta o endereço do repositório onde está o índice da casa (GitLab, GitHub ou
 * pasta) e o configura. Vazio segue sem índice; fora do terminal, nada pergunta.
 */
export async function pedirIndice(opcoes) {
  if (opcoes.indice || indices().length || opcoes.sim || !ctx.interativo) return;
  ctx.tela.aviso("nenhum índice de toolkits configurado");
  const url = await ctx.perguntar("Endereço do repositório do índice de toolkits (vazio: seguir sem)", "https://<servidor-git>/<grupo>/<índice>.git");
  if (url) configurarIndice([url]);
}

/** `sabia toolkits indice [<url-git|pasta>] | indice rm <url-git|pasta>`: lista, acrescenta ou tira um índice de ~/.sabia/indices.json. */
export function configurarIndice([a, b] = [], { silencioso = false } = {}) {
  const lista = indices();
  if (!a) {
    ctx.log(lista.length ? lista.map((x) => (x === indicePadrao() ? `${x}  (o público, que vem no Sabiá)` : x)).join("\n") : SEM_CONFIG);
    return;
  }
  if (a === "rm" || a === "remover") {
    if (!b) throw new Error("diga o índice — use: sabia toolkits indice rm <url-git|pasta>");
    if (!lista.includes(b)) throw new Error(`${b} não está nos índices — veja: sabia toolkits indice`);
    gravarIndices(lista.filter((x) => x !== b), b === indicePadrao() ? false : undefined);
    ctx.log(`índice removido: ${b}`);
    return;
  }
  // a pasta vale pelo caminho absoluto: o CLI roda de qualquer pasta
  const fonte = !ehUrl(a) || fs.existsSync(a) ? path.resolve(a) : a;
  if (lista.includes(fonte)) { ctx.log(`${fonte} já está nos índices`); return; }
  if (fonte === indicePadrao()) { gravarIndices(lista, true); if (!silencioso) ctx.log(`índice configurado: ${fonte} (o público, que vem no Sabiá)`); return; }
  // só grava o índice que abre: url errada ou sem acesso aparece agora, não no próximo instalar
  const n = ctx.tela.esperar("lendo o índice …", () => lerIndice(fonte), (l) => `${qt(l.length, "toolkit")} no índice`).length;
  gravarIndices([...lista, fonte]);
  if (!silencioso) ctx.log(`índice configurado: ${fonte} (${qt(n, "toolkit")})`);
}

/** Entradas do índice (`index.json`), cada uma resolvida para { nome, versao, url, ref, sha, subpasta }. */
export function lerIndice(fonte) {
  const local = fs.existsSync(fonte);
  const raiz = local ? fonte : baixar(fonte).pasta;
  const m = JSON.parse(fs.readFileSync(path.join(raiz, "index.json"), "utf8"));
  return (m.toolkits || []).map((t) => {
    const f = t.fonte;
    const base = { nome: t.nome, versao: t.versao, descricao: t.descricao, customiza: t.customiza, autor: t.autor, "tipos-de-projeto": t["tipos-de-projeto"], deteccao: t.deteccao, indice: fonte };
    if (f?.caminho) {
      const c = f.caminho.replace(/^\.\//, "");
      return { ...base, url: local ? path.resolve(raiz, dentro(c, fonte)) : fonte, subpasta: local ? null : c };
    }
    if (f?.url && f.ref && f.sha) return { ...base, url: f.url, ref: f.ref, sha: f.sha, subpasta: f.subpasta };
    throw new Error(`${fonte}: fonte de ${t.nome} inválida (${JSON.stringify(f)}); use caminho, ou url, ref e sha`);
  });
}

export function acharNoIndice(nome, versao, opcoes) {
  const falhas = [], todos = opcoes.indice ? [opcoes.indice] : indices();
  if (!todos.length) throw new Error(SEM_CONFIG);
  for (const i of todos) {
    // índice que não abre não impede os outros; com --indice, o erro é dele
    let es;
    try { es = lerIndice(i); } catch (err) { if (opcoes.indice) throw err; falhas.push(`índice ${i}: ${err.message}`); continue; }
    // o índice pode listar várias versões: sem pedir uma, vale a maior
    const e = es.filter((x) => x.nome === nome && (!versao || x.versao === versao)).sort((a, b) => ordemVersao(b.versao, a.versao))[0];
    if (e) return e;
  }
  throw new Error(`toolkit ${nome}${versao ? "@" + versao : ""} não está nos índices — veja: sabia toolkits${falhas.map((f) => `\n- ${f}`).join("")}`);
}

/** Uma entrada por toolkit, a de maior versão: o índice guarda todas as versões publicadas. */
export const maisNovas = (es) => Object.values(es.reduce((o, e) => { if (!o[e.nome] || versaoMenor(o[e.nome].versao, e.versao)) o[e.nome] = e; return o; }, {}));

const SEM_INDICE = "nenhum toolkit nos índices — confira o --indice ou ~/.sabia/indices.json";

export const SEM_CONFIG = "nenhum índice de toolkits configurado — configure com: sabia toolkits indice <url-git|pasta> (o endereço está na documentação da sua casa), ou passe --indice";

/** Sem toolkit nos índices: diz se falta configurar ou se os configurados estão vazios. */
export const semIndice = (opcoes) => (opcoes.indice || indices().length ? SEM_INDICE : SEM_CONFIG);

/** As entradas de todos os índices (ou do --indice); índice que não abre vira aviso. */
export function entradasDosIndices(opcoes) {
  return (opcoes.indice ? [opcoes.indice] : indices()).flatMap((i) => {
    try { return lerIndice(i); } catch (e) { ctx.tela.aviso(`índice ${i}: ${e.message}`); return []; }
  });
}

export const ehUrl = (alvo) => /[:/]/.test(alvo) && !/^[a-z0-9-]+(@[\w.-]+)?$/.test(alvo);
