// projeto.mjs — o projeto de escopo fechado nasce inteiro: o rascunho (as releases e todos os épicos e fatias, com o
// tamanho, a release e quem espera quem) vira o backlog, o roadmap, as fichas curtas, o cronograma e a linha de base.
// O rascunho é do agente com a pessoa; aqui ele é conferido, planejado e, só com `gravar`, escrito. Nunca faz commit.
// Cada etapa está em `projeto/`: o rascunho, a migração, os requisitos, o plano, os avisos e os arquivos.
import fs from "node:fs";
import path from "node:path";
import { cronogramaDoProjeto, textoDoCronograma } from "../calculo/cronograma.mjs";
import { MAPA, mapaDoProjeto } from "../migracao/mapa.mjs";
import { resumoDaCobertura } from "../migracao/reversa.mjs";
import { equipeDoCli, mesmoId, planDe } from "../projeto/equipes.mjs";
import { tipoDe } from "../projeto/modo.mjs";
import { lerRoadmap } from "../projeto/releases.mjs";
import { tabela } from "../projeto/tabela.mjs";
import { lerTexto, plural } from "../projeto/texto.mjs";
import { todosOsRequisitos } from "../requisitos/requisitos.mjs";
import { arquivosDoProjeto, pitchDaMigracao, requisitosDoProjeto } from "./projeto-do-rascunho/arquivos.mjs";
import { avisosDoProjeto } from "./projeto-do-rascunho/avisos.mjs";
import { errosDaMigracao, lerMigracao } from "./projeto-do-rascunho/migracao.mjs";
import { BACKLOG_VAZIO, montarBacklog, montarRoadmap, numerar } from "./projeto-do-rascunho/plano.mjs";
import { errosDoRascunho, lerRascunho } from "./projeto-do-rascunho/rascunho.mjs";
import { requisitosAbertos, requisitosDaMigracao } from "./projeto-do-rascunho/requisitos.mjs";

/** O que as etapas usam: o rascunho lido e o planejamento de hoje. Lança quando o projeto não pode nascer aqui. */
function lerContexto({ raiz, equipe, arquivo, hoje, quem }) {
  const eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  if (tipoDe(raiz, plan).escopo !== "fechado") throw new Error("o projeto planejado até o fim é o de escopo fechado: grave antes escopo e meta no acordos.json (sa-planejamento.inicial)");
  if (ler("cronograma.md") != null) throw new Error(`${plan}/cronograma.md já existe: o projeto já foi planejado; o item novo entra pela triagem, e o plano se refaz com sabia cronograma --refazer`);
  const rascunho = lerRascunho(lerTexto(path.resolve(raiz, arquivo)));
  if (!rascunho.itens.length) throw new Error(`${arquivo} não tem a tabela de itens (Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte)`);
  const antes = ler("backlog.md") ?? BACKLOG_VAZIO, linhas = tabela(antes, "id"), roadAntes = ler("roadmap.md"), road = lerRoadmap(roadAntes ?? "").releases;
  const base = { raiz, plan, eq, ler, hoje, quem, rascunho, antes, linhas, roadAntes, road, novos: rascunho.itens.filter((i) => !linhas.some((l) => mesmoId(l.id, i.ref))) }, migracao = lerMigracao(base);
  // na atualização de versão não há extração: a virada fica no mapa dos cenários, que nasce aqui, vazio
  return { ...base, migracao, atualiza: !migracao.ext && ler("atualizacao.md") != null, requisitos: migracao.ext ? [] : requisitosAbertos(raiz, hoje) };
}

/** Escreve os arquivos no planejamento e, os `daRaiz` (os requisitos da migração), a partir da raiz. A ficha ou o requisito que já
 *  existe recusa tudo, antes da primeira escrita. */
function escrever({ raiz, plan }, arquivos, daRaiz = {}) {
  const todos = [...Object.entries(arquivos).map(([f, t]) => [`${plan}/${f}`, t, f.startsWith("fatias/")]), ...Object.entries(daRaiz).map(([f, t]) => [f, t, !f.startsWith("openspec/")])];
  for (const [f, , novo] of todos) if (novo && fs.existsSync(path.join(raiz, f))) throw new Error(`${f} já existe`);
  for (const [f, texto] of todos) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), texto); }
}

function resumir({ rascunho, novos }) {
  const conta = (tipo) => novos.filter((i) => i.tipo === tipo).length;
  return { epicos: conta("épico"), fatias: conta("fatia"), bugs: conta("bug"), revistos: rascunho.itens.length - novos.length, releases: rascunho.releases.length };
}

/** Na migração, o que o "ok" aprova: cada épico novo com o pitch numa linha (o problema, ou o começo do esboço). → [{ ref, titulo, linha }] */
const pitchesDoOk = (c) => c.novos.filter((i) => i.tipo === "épico").map((i) => {
  const { problema, esboco } = pitchDaMigracao(i, c), linha = problema || esboco.join("; ");
  return { ref: i.ref, titulo: i.titulo, linha: linha.length > 100 ? `${linha.slice(0, 99)}…` : linha };
});

/** O `sabia projeto`: confere o rascunho, troca as referências pelos ids e monta o cronograma. Com `gravar`, escreve tudo,
 *  sem commit. → { erros, avisos, ids: { ref: id }, arquivos: [caminhos], cronograma, resumo, gravou }. */
export function projetoDoRascunho({ projeto = ".", equipe = null, agora = new Date(), arquivo, inicio = null, usuario = null, gravar = false }) {
  const raiz = path.resolve(projeto), hoje = agora.toISOString().slice(0, 10), quem = usuario?.usuario ?? "", c = lerContexto({ raiz, equipe, arquivo, hoje, quem });
  const erros = [...errosDoRascunho(c.rascunho, c.linhas, c.road, { migration: Boolean(c.migracao.ext?.decidida) }), ...errosDaMigracao(c)];
  if (erros.length) return { erros, avisos: [], ids: {}, arquivos: [], cronograma: null, gravou: false };

  const idDe = numerar(c), backlog = montarBacklog(c, idDe), roadmap = montarRoadmap(c, backlog), { cob } = c.migracao;
  const cronograma = cronogramaDoProjeto({ projeto: raiz, equipe, agora, inicio, textos: { "backlog.md": backlog, "roadmap.md": roadmap } });
  const saida = { erros: cronograma.erros, avisos: avisosDoProjeto(c), ids: Object.fromEntries(c.rascunho.itens.map((i) => [i.ref, idDe(i.ref)])), cronograma, resumo: resumir(c),
    ...(cob ? { cobertura: resumoDaCobertura(cob) } : {}), ...(c.migracao.epicos ? { pitches: pitchesDoOk(c) } : {}), arquivos: [], gravou: false };
  if (cronograma.erros.length || !gravar) return saida;

  if (!quem) throw new Error("para gravar, esta máquina precisa do perfil de quem tem produto");
  if (!cronograma.plano.periodos.length) throw new Error("não há item aberto para planejar");
  // com a migration/, os requisitos nascem aqui, e as fichas os citam
  if (c.migracao.epicos) c.criados = requisitosDaMigracao(c, todosOsRequisitos(raiz));
  const arquivos = arquivosDoProjeto(c, idDe, { backlog, roadmap, cronograma }), daRaiz = requisitosDoProjeto(c);
  escrever(c, arquivos, daRaiz);
  if (cob) mapaDoProjeto({ projeto: raiz, equipe, hoje, gravar: true });
  return { ...saida, arquivos: [...[...Object.keys(arquivos), ...(cob ? [MAPA] : [])].map((f) => `${c.plan}/${f}`), ...Object.keys(daRaiz)], gravou: true };
}

/** O que o `sabia projeto` diz no terminal. */
export function textoDoProjeto(r) {
  if (!r.cronograma || r.erros.length) return [...r.erros.map((e) => `✗ ${e}`), `${plural(r.erros.length, "erro", "erros")}: corrija o rascunho`].join("\n");
  const s = r.resumo, troca = new Map(Object.entries(r.ids).filter(([a, b]) => a !== b).map(([a, b]) => [b, a]));
  const partes = [s.epicos && plural(s.epicos, "épico", "épicos"), s.fatias && plural(s.fatias, "fatia", "fatias"), s.bugs && plural(s.bugs, "bug", "bugs"), s.revistos && plural(s.revistos, "item que já existia", "itens que já existiam"), s.releases && plural(s.releases, "release", "releases")].filter(Boolean);
  // antes de gravar, o plano fala as referências do rascunho, que a pessoa conhece
  const plano = textoDoCronograma({ ...r.cronograma, gravou: r.gravou, arquivo: r.cronograma.arquivo }), nome = r.gravou ? plano : plano.replace(/[\wÀ-ÿ]+(?:-[\wÀ-ÿ]+)+/g, (id) => troca.get(id) ?? id);
  const ok = r.pitches?.length && !r.gravou ? ["", `o "ok" aprova o pitch e o PRD ${r.pitches.length === 1 ? "deste épico" : `destes ${r.pitches.length} épicos`} (vale como investir):`, ...r.pitches.map((p) => `   ${p.ref} ${p.titulo}${p.linha ? ` · ${p.linha}` : ""}`)] : [];
  return [partes.join(" · "), ...(r.cobertura ? [r.cobertura] : []), ...r.avisos.map((a) => `! ${a}`), "", nome, ...ok, ...(r.gravou ? [`✓ ${plural(r.arquivos.length, "arquivo gravado", "arquivos gravados")}, sem commit`] : [])].join("\n");
}
