// O que o `sabia projeto` avisa sem travar: requisito sem item, item sem fonte ou sem release, e a virada.
import { avisoDoContextoGrande } from "../../migracao/alvo.mjs";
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
  ].filter(Boolean);
}
