// Os arquivos que o projeto grava no planejamento: as fichas curtas e, na migração, a cobertura, o molde e a foto da extração.
import path from "node:path";
import { CENARIOS, dosCenarios, FOTO, fotoDaExtracao, mapaDaAtualizacao, textoDaFoto } from "../../migracao/mapa.mjs";
import { textoDaCobertura } from "../../migracao/reversa.mjs";
import { fichaDaPasta, serializar } from "../../projeto/ficha.mjs";
import { lerTexto, minusculas, slugDe } from "../../projeto/texto.mjs";
import { moldeComIds } from "./migracao.mjs";
import { requisitosAfetados } from "./requisitos.mjs";
import { dataBr, somarDias } from "../../projeto/datas.mjs";

const vespera = (data) => somarDias(data, -1);

/** As perguntas com o prazo: sem um, vence na véspera do período do primeiro item que ela segura, e nunca antes de hoje. */
function perguntasComPrazo({ rascunho, hoje }, idDe, plano) {
  const prazo = (p) => { const inicio = p.segura.map((s) => plano.onde.get(idDe(s))?.inicio).filter(Boolean).sort()[0]; return inicio ? [vespera(inicio), hoje].sort()[1] : ""; };
  return rascunho.perguntas.map((p) => ({ ...p, ate: p.ate || prazo(p) }));
}

/** As fichas dos itens novos: { caminho: texto }. Na migração, a ficha só cita: os ids das regras, a casa do molde e a
 *  pergunta. O que eles dizem fica no `cobertura.md`, no `confronto.md` e no mapa. */
function fichas(c, idDe, perguntas, casasDe) {
  const migra = !!c.migracao.cob, arquivos = {};
  const emAberto = (p, k) => ({
    pergunta: migra ? `PER-${String(k + 1).padStart(2, "0")}` : p.pergunta + (p.fonte ? ` (${p.fonte})` : ""), para_quem: p.dono,
    bloqueia: `esta fatia${p.ate && !migra ? `, até ${dataBr(p.ate)}` : ""}`,
  });
  for (const i of c.novos) {
    const id = idDe(i.ref), fonte = i.fonte && `Fonte: ${[i.fonte, ...casasDe(i)].join(" · ")}`;
    // o pedido do épico é uma linha só
    if (i.tipo === "épico") { arquivos[fichaDaPasta(`epicos/${id}-${slugDe(i.titulo)}`)] = serializar("epico", { id, titulo: i.titulo, pedido: [i.titulo, fonte].filter(Boolean).join(" · ") }); continue; }
    const pedido = [i.titulo, fonte].filter(Boolean).join("\n\n");
    const duvidas = perguntas.flatMap((p, k) => (p.segura.some((s) => minusculas(s) === minusculas(i.ref)) ? [emAberto(p, k)] : []));
    arquivos[fichaDaPasta(`fatias/${id}-${slugDe(i.titulo)}`)] = serializar("ficha", { id, titulo: i.titulo, tipo: i.tipo, pai: i.pai ? idDe(i.pai) : null,
      ...(i.tipo === "bug" ? { atual: pedido, reproduzido: "detalhe insuficiente" } : { pedido }), artefatos_afetados: requisitosAfetados(i, c), em_aberto: duvidas });
  }
  return arquivos;
}

/** Os arquivos da migração: { caminho: texto }. O confronto e o molde feitos nesta conversa passam a ser do projeto. */
function daMigracao(c, idDe, perguntas, molde) {
  const { raiz, plan, hoje, quem, rascunho: r, migracao: { ext, arqMolde, cob } } = c, arquivos = {};
  const levar = (f, nome) => {
    if (!f || !f.replace(/^\.\//, "").startsWith(".sabia/local/")) return f;
    arquivos[nome] = lerTexto(path.resolve(raiz, f)); return `${plan}/${nome}`;
  };
  const confronto = levar(r.confronto, "confronto.md"), doMolde = levar(arqMolde, "molde-migracao.md"), assinado = (x) => ({ ...x, em: x.em || hoje, por: x.por || quem });
  arquivos["cobertura.md"] = textoDaCobertura({ extracao: r.extracao, em: ext.em, confronto, molde: doMolde, politica: r.politica, virada: r.virada && idDe(r.virada),
    existe: r.existe.map(assinado), itens: r.itens.filter((i) => i.fonte && cob.porItem.has(i.ref)).map((i) => ({ item: idDe(i.ref), texto: i.fonte })),
    perguntas: perguntas.map((p) => ({ ...p, segura: p.segura.map(idDe) })), fora: r.fora.map(assinado) });
  if (molde && (arquivos["molde-migracao.md"] || arqMolde === `${plan}/molde-migracao.md`)) arquivos["molde-migracao.md"] = molde;
  arquivos[FOTO] = textoDaFoto(fotoDaExtracao(ext, { hoje }));
  return arquivos;
}

/** Tudo o que o projeto grava, por caminho dentro do planejamento: { caminho: texto }. */
export function arquivosDoProjeto(c, idDe, { backlog, roadmap, cronograma }) {
  const perguntas = perguntasComPrazo(c, idDe, cronograma.plano), molde = moldeComIds(c);
  return {
    "backlog.md": backlog, ...(c.rascunho.releases.length ? { "roadmap.md": roadmap } : {}), "cronograma.md": cronograma.texto,
    ...fichas(c, idDe, perguntas, molde.casasDe),
    ...(c.migracao.cob ? daMigracao(c, idDe, perguntas, molde.texto) : {}),
    ...(c.atualiza && c.rascunho.virada && dosCenarios(c.ler) == null ? { [CENARIOS]: mapaDaAtualizacao(idDe(c.rascunho.virada)) } : {}),
  };
}
