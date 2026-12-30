// Os arquivos que o projeto grava no planejamento: as fichas curtas e, na migração, a cobertura, o molde e a foto da extração.
import fs from "node:fs";
import path from "node:path";
import { CENARIOS, dosCenarios, FOTO, fotoDaExtracao, mapaDaAtualizacao, textoDaFoto } from "../../migracao/mapa.mjs";
import { textoDaCobertura } from "../../migracao/reversa.mjs";
import { fichaDaPasta, serializar } from "../../projeto/ficha.mjs";
import { lerTexto, minusculas, slugDe } from "../../projeto/texto.mjs";
import { descartadasDoRascunho, moldeComIds } from "./migracao.mjs";
import { requisitosAfetados } from "./requisitos.mjs";
import { cfgDe } from "../../projeto/equipes.mjs";
import { arquivoNoOficial, specBaseDaMigracao } from "../../requisitos/requisitos.mjs";
import { dataBr, somarDias } from "../../projeto/datas.mjs";
import { featureDaFatia, verificacaoDe } from "../../migracao/fatias.mjs";
import { lerFeature, nomeCt } from "../../projeto/cenarios.mjs";
import { epicoDaFonte } from "../../migracao/alvo.mjs";
import { pitchDoEpico, prdDoEpico } from "../../migracao/epico.mjs";

const vespera = (data) => somarDias(data, -1);

/** As perguntas com o prazo: sem um, vence na véspera do período do primeiro item que ela segura, e nunca antes de hoje. Na
 *  migração, a que segura uma release vence na véspera da primeira fatia dela (a do item, a do pai ou a sub-release). */
function perguntasComPrazo({ rascunho, hoje }, idDe, plano) {
  const r = rascunho, mesma = (a, b) => a && b && minusculas(a) === minusculas(b), dentro = (nome) => r.releases.filter((x) => mesma(x.dentro_de, nome)).map((x) => x.release);
  const daRelease = (s) => r.itens.filter((i) => { const rel = i.release ?? r.itens.find((p) => mesma(p.ref, i.pai))?.release; return i.tipo !== "épico" && [s, ...dentro(s)].some((n) => mesma(rel, n)); }).map((i) => i.ref);
  const itensDe = (s) => (r.itens.some((i) => mesma(i.ref, s)) || !r.releases.some((x) => mesma(x.release, s)) ? [s] : daRelease(s));
  const prazo = (p) => { const inicio = p.segura.flatMap(itensDe).map((s) => plano.onde.get(idDe(s))?.inicio).filter(Boolean).sort()[0]; return inicio ? [vespera(inicio), hoje].sort()[1] : ""; };
  return rascunho.perguntas.map((p) => ({ ...p, ate: p.ate || prazo(p) }));
}

/** Os cenários de parity_tests/ das regras, cada um uma vez e inteiro, lidos de novo do arquivo de lá, na ordem do `.feature` da fatia;
 *  `regras`: os ids (os da unit) das regras de `rs` que ele cobre. */
function cenariosDasRegras(ext, rs, lidos = new Map()) {
  const vistos = new Set();
  return rs.flatMap((x) => x.cenarios).filter((c) => !vistos.has(`${c.arquivo}\n${c.titulo}`) && vistos.add(`${c.arquivo}\n${c.titulo}`)).flatMap((c) => {
    if (!lidos.has(c.arquivo)) lidos.set(c.arquivo, lerFeature(lerTexto(path.join(ext.pasta, c.arquivo))).cenarios);
    const lido = lidos.get(c.arquivo).find((x) => x.titulo === c.titulo);
    const regras = rs.filter((x) => x.cenarios.some((y) => y.arquivo === c.arquivo && y.titulo === c.titulo)).map((x) => x.id);
    return lido ? [{ ...lido, arquivo: c.arquivo, caminho: c.arquivo.replace(/^migration\/parity_tests\//, ""), regras }] : [];
  });
}

/** Na migração, o que a fatia leva além do pedido: o tipo, a verificação (a do rascunho, ou a da conta, com a marca de integração),
 *  as regras com o texto inteiro e a fonte no `requirements.md`, e o Não implementar: na de implementação, as descartadas da unit
 *  das regras dela, fora as de código morto, que vão à fatia de paridade que as cita. */
function daFatiaMigrada(i, { migracao: { ext, cob }, rascunho }, nome) {
  const regras = new Map(ext.regras.map((x) => [x.id, x])), rs = (cob.porItem.get(i.ref) ?? []).map((id) => regras.get(id)).filter(Boolean);
  const { ids, mortas } = descartadasDoRascunho({ rascunho, ext }), units = new Set(rs.map((x) => x.unit).filter(Boolean));
  const naoImplementar = i.tipo_fatia === "implementação" ? ext.descartadas.filter((d) => units.has(d.unit) && !mortas.includes(d.id)).map((d) => d.id)
    : i.tipo_fatia === "paridade" ? ids(i.fonte ?? "").filter((id) => mortas.includes(id)) : [];
  const cenarios = cenariosDasRegras(ext, rs);
  return { campos: { tipo_fatia: i.tipo_fatia, verificacao: i.verificacao || verificacaoDe(i), regras: rs.map((x, k) => ({ numero: k + 1, texto: x.texto, fonte: x.unit ? `${x.unit}/requirements.md § ${x.id}` : x.id })),
    ...(cenarios.length ? { cenarios: `${nome}.feature` } : {}), nao_implementar: naoImplementar }, cenarios };
}

/** O que o pitch do épico da migração diz: o Problema é o texto do contexto; o Esboço, as regras que migram das units dele (sem
 *  units, as fatias do épico); o Fora do escopo, as descartadas delas, com o motivo, e o que o brief exclui. → { problema, esboco, fora } */
export function pitchDaMigracao(i, { migracao: { ext, epicos, alvo }, rascunho }) {
  const e = epicoDaFonte(epicos, i.fonte ?? ""), us = e?.units ?? [];
  const problema = e?.tipo === "contexto" ? alvo.contextos.find((c) => (c.id ? c.id === e.contexto : c.nome === e.nome))?.texto ?? "" : "";
  const regras = ext.regras.filter((r) => !r.riscada && !r.decisao?.aberta && us.includes(r.unit)).map((r) => `${r.texto} (${r.id})`);
  const esboco = us.length ? regras : rascunho.itens.filter((x) => x.pai && minusculas(x.pai) === minusculas(i.ref)).map((x) => x.titulo);
  return { problema, esboco, fora: [...ext.descartadas.filter((d) => us.includes(d.unit)).map((d) => [d.id, d.motivo].filter(Boolean).join(": ")), ...(alvo.escopo.exclui ? [alvo.escopo.exclui] : [])] };
}

/** Na migração, o épico nasce com o pitch e o PRD e aprovado: o "ok" de quem grava (tem `produto`) é a decisão de investir e a
 *  aprovação do PRD. → { campos, arquivos: { nome: texto } } */
function doEpicoMigrado(i, id, c) {
  const { hoje, quem, migracao: { alvo } } = c, { problema, esboco, fora } = pitchDaMigracao(i, c), titulo = { id, titulo: i.titulo };
  return { campos: { investimento: { decisao: "investir", por: quem, em: hoje }, prd: { aprovado_por: quem, aprovado_em: hoje } },
    arquivos: { "pitch.md": pitchDoEpico({ ...titulo, problema, esboco, fora }), "prd.md": prdDoEpico({ ...titulo, problema, paridade: alvo.paridade, fora }) } };
}

/** As fichas dos itens novos: { caminho: texto }. Na migração, a ficha cita os ids das regras, a casa do molde e a pergunta; a
 *  fatia da `migration/` leva também as regras (`daFatiaMigrada`). O resto fica no `cobertura.md`, no `confronto.md` e no mapa. */
function fichas(c, idDe, perguntas, casasDe) {
  const migra = !!c.migracao.cob, decidida = !!c.migracao.epicos, arquivos = {};
  const emAberto = (p, k) => ({
    pergunta: migra ? `PER-${String(k + 1).padStart(2, "0")}` : p.pergunta + (p.fonte ? ` (${p.fonte})` : ""), para_quem: p.dono,
    bloqueia: `esta fatia${p.ate && !migra ? `, até ${dataBr(p.ate)}` : ""}`,
  });
  for (const i of c.novos) {
    const id = idDe(i.ref), fonte = i.fonte && `Fonte: ${[i.fonte, ...casasDe(i)].join(" · ")}`;
    // o pedido do épico é uma linha só
    if (i.tipo === "épico") {
      const pasta = `epicos/${id}-${slugDe(i.titulo)}`, mig = decidida ? doEpicoMigrado(i, id, c) : null;
      for (const [nome, texto] of Object.entries(mig?.arquivos ?? {})) arquivos[`${pasta}/${nome}`] = texto;
      arquivos[fichaDaPasta(pasta)] = serializar("epico", { id, titulo: i.titulo, pedido: [i.titulo, fonte].filter(Boolean).join(" · "), ...mig?.campos }); continue;
    }
    const pedido = [i.titulo, fonte].filter(Boolean).join("\n\n");
    const duvidas = perguntas.flatMap((p, k) => (p.segura.some((s) => minusculas(s) === minusculas(i.ref)) ? [emAberto(p, k)] : []));
    const pasta = `fatias/${id}-${slugDe(i.titulo)}`, mig = decidida && i.tipo === "fatia" ? daFatiaMigrada(i, c, pasta.split("/").at(-1)) : null;
    if (mig?.cenarios.length) arquivos[`${pasta}/${mig.campos.cenarios}`] = featureDaFatia({ id, titulo: i.titulo, cenarios: mig.cenarios });
    arquivos[fichaDaPasta(pasta)] = serializar("ficha", { id, titulo: i.titulo, tipo: i.tipo, pai: i.pai ? idDe(i.pai) : null,
      ...(i.tipo === "bug" ? { atual: pedido, reproduzido: "detalhe insuficiente" } : { pedido }), ...mig?.campos,
      artefatos_afetados: requisitosAfetados(i, c), em_aberto: duvidas });
  }
  return arquivos;
}

/** Os arquivos da migração: { caminho: texto }. O confronto e o molde feitos nesta conversa passam a ser do projeto; a foto guarda
 *  os cenários de cada fatia, dos `.feature` que as `fichas` gravam. */
/** Os candidatos a RNF das units que migram (as que têm regra), para a tabela do cobertura.md: quem tem `produto` decide. */
const candidatosARnf = (ext) => { const vivas = new Set(ext.regras.filter((x) => !x.riscada).map((x) => x.unit)); return ext.units.filter((u) => vivas.has(u.nome)).flatMap((u) => (u.rnf ?? []).map((x) => ({ ...x, unit: u.nome }))); };
function daMigracao(c, idDe, perguntas, molde, dasFichas) {
  const { raiz, plan, hoje, quem, rascunho: r, migracao: { ext, arqMolde, cob, epicos } } = c, arquivos = {};
  const levar = (f, nome) => {
    if (!f || !f.replace(/^\.\//, "").startsWith(".sabia/local/")) return f;
    arquivos[nome] = lerTexto(path.resolve(raiz, f)); return `${plan}/${nome}`;
  };
  const confronto = levar(r.confronto, "confronto.md"), doMolde = levar(arqMolde, "molde-migracao.md"), assinado = (x) => ({ ...x, em: x.em || hoje, por: x.por || quem });
  // com a migration/, o "já existe" sem quem aprovou nasce a aprovar: quem grava não o aprova
  const daLinha = (x) => (!epicos ? assinado(x) : x.por ? { ...x, em: x.em || hoje } : x);
  arquivos["cobertura.md"] = textoDaCobertura({ extracao: r.extracao, em: ext.em, confronto, molde: epicos ? null : doMolde, politica: r.politica, virada: r.virada && idDe(r.virada),
    existe: r.existe.map(daLinha), itens: epicos ? null : r.itens.filter((i) => i.fonte && cob.porItem.has(i.ref)).map((i) => ({ item: idDe(i.ref), texto: i.fonte })),
    perguntas: perguntas.map((p) => ({ ...p, segura: p.segura.map(idDe) })), fora: r.fora.map(assinado), rnf: epicos ? candidatosARnf(ext) : [] });
  if (molde && (arquivos["molde-migracao.md"] || arqMolde === `${plan}/molde-migracao.md`)) arquivos["molde-migracao.md"] = molde;
  const cenarios = Object.fromEntries(Object.entries(dasFichas).filter(([f]) => f.endsWith(".feature")).map(([f, t]) => [JSON.parse(dasFichas[f.replace(/\.feature$/, ".json")]).id, lerFeature(t).cenarios.filter((x) => x.numero != null).map((x) => nomeCt(x.numero))]).filter(([, cts]) => cts.length));
  arquivos[FOTO] = textoDaFoto(fotoDaExtracao(ext, { hoje, cenarios }));
  return arquivos;
}

/** Na migração, os requisitos que a montagem cria (`c.criados`), por caminho a partir da raiz: { caminho: texto }. Cada um no oficial
 *  e, no OpenSpec, também na spec base da funcionalidade, com os cenários de `parity_tests/` das suas regras (R1, E3-A), com o nome
 *  que o delta vai dar (o `CT-nnn` do `.feature` da fatia que leva a regra; sem fatia, só o título), para o `archive` casá-los (E3-F). */
export function requisitosDoProjeto({ raiz, criados, rascunho: r, migracao: { ext, cob } }) {
  const arquivos = Object.fromEntries((criados ?? []).map(arquivoNoOficial));
  if (!criados?.length || cfgDe(raiz)?.formato_spec !== "openspec") return arquivos;
  const regras = new Map(ext.regras.map((x) => [x.id, x])), lidos = new Map(), daFatia = new Map(), mesmo = (a, b) => a.arquivo === b.arquivo && a.titulo === b.titulo;
  const doFeature = (ref) => { if (!daFatia.has(ref)) daFatia.set(ref, cenariosDasRegras(ext, (cob.porItem.get(ref) ?? []).map((id) => regras.get(id)).filter(Boolean), lidos)); return daFatia.get(ref); };
  const fatias = r.itens.filter((i) => i.tipo === "fatia"), leva = (id) => fatias.find((i) => (cob.porItem.get(i.ref) ?? []).includes(id))?.ref;
  const cenariosDe = (ids) => { const vistos = []; return ids.flatMap((id) => { const ref = leva(id), feature = ref ? doFeature(ref) : [];
    return cenariosDasRegras(ext, [regras.get(id)].filter(Boolean), lidos).filter((c) => !vistos.some((v) => mesmo(v, c)) && vistos.push(c)).map((c) => {
      const k = feature.findIndex((x) => mesmo(x, c)); return { ...c, nome: k < 0 ? "" : `${nomeCt(k + 1)} ` };
    }); }); };
  for (const func of [...new Set(criados.map((x) => x.funcionalidade))]) {
    const rs = criados.filter((x) => x.funcionalidade === func).map((x) => ({ ...x, cenarios: cenariosDe(x.regras) })), [f] = specBaseDaMigracao(func, []);
    const [caminho, texto] = specBaseDaMigracao(func, rs, fs.existsSync(path.join(raiz, f)) ? lerTexto(path.join(raiz, f)) : null);
    arquivos[caminho] = texto;
  }
  return arquivos;
}

/** Tudo o que o projeto grava, por caminho dentro do planejamento: { caminho: texto }. */
export function arquivosDoProjeto(c, idDe, { backlog, roadmap, cronograma }) {
  const perguntas = perguntasComPrazo(c, idDe, cronograma.plano), molde = moldeComIds(c), dasFichas = fichas(c, idDe, perguntas, molde.casasDe);
  return {
    "backlog.md": backlog, ...(c.rascunho.releases.length ? { "roadmap.md": roadmap } : {}), "cronograma.md": cronograma.texto,
    ...dasFichas,
    ...(c.migracao.cob ? daMigracao(c, idDe, perguntas, molde.texto, dasFichas) : {}),
    ...(c.atualiza && c.rascunho.virada && dosCenarios(c.ler) == null ? { [CENARIOS]: mapaDaAtualizacao(idDe(c.rascunho.virada)) } : {}),
  };
}
