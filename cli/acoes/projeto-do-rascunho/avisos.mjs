// O que o `sabia projeto` avisa sem travar: requisito sem item, item sem fonte ou sem release, e a virada.
import { avisoDoContextoGrande, epicoDaFonte, faltamNaTroca } from "../../migracao/alvo.mjs";
import { tamanhoPorCenarios, verificacaoDe } from "../../migracao/fatias.mjs";
import { avisosDaCobertura } from "../../migracao/reversa.mjs";
import { mesmoId } from "../../projeto/equipes.mjs";
import { semValor } from "../../projeto/tabela.mjs";
import { minusculas, plural } from "../../projeto/texto.mjs";
import { requisitosCitados } from "./requisitos.mjs";

/** A última conferência ou o item que desliga o legado: sem ela, nada impede fechar o projeto com algo sem prova. */
function avisoDaVirada({ rascunho, migracao, atualiza }) {
  if (migracao.ext) return !rascunho.virada && "sem a linha **Virada:** (o item que desliga o legado): nada impede fechar o projeto com regra sem prova";
  if (atualiza) return !rascunho.virada && "sem a linha **Virada:** (a última conferência): nada impede fechar a atualização com cenário sem prova";
  return rascunho.virada && "a linha **Virada:** foi ignorada: ela só vale na migração pelo Reversa ou na atualização de versão (com o atualizacao.md no planejamento)";
}

function avisoDosRequisitos({ rascunho, requisitos }) {
  const fora = requisitos.filter((id) => !rascunho.itens.some((i) => requisitosCitados(i, [id]).length));
  return fora.length && `${plural(fora.length, "requisito já escrito", "requisitos já escritos")} sem item, e por isso sem release: ${fora.slice(0, 12).join(", ")}${fora.length > 12 ? ` e mais ${fora.length - 12}` : ""}`;
}

/** Os itens que ficam sem release: nem a deles, nem a do pai no rascunho, nem a que já estava no backlog. */
function semRelease({ rascunho, linhas }) {
  const doPai = (i) => rascunho.itens.find((e) => i.pai && minusculas(e.ref) === minusculas(i.pai))?.release;
  return rascunho.itens.filter((i) => i.tipo !== "épico" && !i.release && !doPai(i) && semValor(linhas.find((l) => mesmoId(l.id, i.ref))?.release)).map((i) => i.ref);
}

const INTEGRACAO = "integração externa ou sincronização com o legado";

/** Com a `migration/`: o tamanho da fatia que leva cenários, ou que tem a marca de integração, é o da conta (`tamanhoPorCenarios`),
 *  mas vale o declarado; a fatia G, de paridade ou de integração não fica com a verificação padrão. */
function avisosDoTamanho({ rascunho: r, migracao: { ext, cob } }) {
  const regras = new Map(ext.regras.map((x) => [x.id, x]));
  return r.itens.filter((i) => i.tipo === "fatia").flatMap((i) => {
    const rs = (cob.porItem.get(i.ref) ?? []).map((id) => regras.get(id)).filter(Boolean), vistos = new Set();
    const cenarios = rs.flatMap((x) => x.cenarios).filter((c) => !vistos.has(`${c.arquivo}\n${c.titulo}`) && vistos.add(`${c.arquivo}\n${c.titulo}`));
    const n = cenarios.filter((c) => !c.tags.includes("@meta")).length, calculado = (n || i.integracao) && tamanhoPorCenarios(cenarios, { aberta: rs.some((x) => x.decisao?.aberta), integracao: i.integracao });
    const porque = i.integracao ? `${i.ref} é de ${INTEGRACAO}` : `${i.ref} tem ${plural(n, "cenário", "cenários")}${calculado === "G" && n <= 12 ? " e decisão aberta" : ""}`;
    return [
      calculado && i.tamanho && calculado !== i.tamanho && `${porque}: ${calculado}, não ${i.tamanho} (vale o declarado)`,
      i.verificacao === "padrão" && verificacaoDe({ tamanho: i.tamanho, tipo_fatia: i.tipo_fatia, integracao: i.integracao }) === "reforçada" && `${i.ref} é ${i.tipo_fatia === "paridade" ? "de paridade" : i.tamanho === "G" ? "G" : `de ${INTEGRACAO}`} e está com verificação padrão: a reforçada pede dupla revisão e homologação`,
    ];
  });
}

/** Com a `migration/`: o épico de troca (a Fonte diz `troca`) traz as seis fatias do plano; o plano pode juntar duas, então só avisa. */
function avisoDaTroca({ rascunho: r, migracao: { epicos } }) {
  return r.itens.filter((i) => i.tipo === "épico" && epicoDaFonte(epicos, i.fonte)?.tipo === "troca").map((e) => {
    const fatias = r.itens.filter((i) => i.tipo !== "épico" && minusculas(i.pai ?? "") === minusculas(e.ref));
    const faltam = faltamNaTroca(fatias.map((i) => i.titulo), { virada: fatias.some((i) => r.virada && minusculas(i.ref) === minusculas(r.virada)) });
    return faltam.length && `o épico de troca ${e.ref} não tem ${plural(faltam.length, "fatia do plano", "fatias do plano")}: ${faltam.join("; ")} (npx sabia reversa migracao, Fatias da troca)`;
  });
}

/** Com a `migration/`: o "já existe" sem quem aprovou nasce a aprovar, não implementado. */
function avisoDoJaExiste({ rascunho: r }) {
  const sem = r.existe.filter((x) => !x.por).map((x) => x.regras);
  return sem.length && `"já existe" sem quem aprovou: ${sem.join(", ")} (o requisito nasce a aprovar; diga o Aprovado por para nascer implementado)`;
}

/** Todos os avisos, na ordem em que aparecem: [texto]. */
export function avisosDoProjeto(c) {
  const { rascunho: r, novos, migracao: { grade, cob, epicos } } = c, soltos = semRelease(c);
  const semFonte = novos.filter((i) => i.tipo !== "épico" && !i.fonte).map((i) => i.ref);
  // a ficha do item que já existia é da equipe: as perguntas dele vão à mão
  const comPergunta = r.itens.filter((i) => !novos.includes(i) && r.perguntas.some((p) => p.segura.some((s) => minusculas(s) === minusculas(i.ref))));
  return [
    avisoDosRequisitos(c),
    semFonte.length && `sem a Fonte (de onde saiu): ${semFonte.join(", ")}`,
    ...comPergunta.map((i) => `leve ao Em aberto da ficha de ${i.ref} as perguntas que o seguram`),
    avisoDaVirada(c),
    ...(grade?.grandes ?? []).map((g) => `a casa ${g.casa} tem ${g.regras} regras: divida-a em mais de um épico`),
    ...(epicos ?? []).filter((e) => e.grande).map(avisoDoContextoGrande),
    soltos.length && `sem release: ${soltos.join(", ")}`,
    ...(cob ? avisosDaCobertura(cob) : []),
    ...(epicos ? [...avisosDoTamanho(c), ...avisoDaTroca(c), avisoDoJaExiste(c)] : []),
  ].filter(Boolean);
}
