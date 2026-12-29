// O projeto que vem da engenharia reversa: a extração, o molde e a cobertura das regras do legado pelos itens do rascunho.
import fs from "node:fs";
import path from "node:path";
import { casasDoMolde, comIdNasCasas, gradeDe, lerMolde } from "../../migracao/molde.mjs";
import { coberturaDe, errosDaCobertura, fotoDaPasta, lerExtracao, pastaDaExtracao } from "../../migracao/reversa.mjs";
import { mesmoId } from "../../projeto/equipes.mjs";
import { lerTexto, plural } from "../../projeto/texto.mjs";

/** O molde: o da linha do rascunho, o que está sendo montado ou o que já está no planejamento. */
const arquivoDoMolde = (raiz, plan, rascunho) => rascunho.molde ?? [".sabia/local/molde-migracao.md", `${plan}/molde-migracao.md`].find((f) => fs.existsSync(path.join(raiz, f)));

/** A migração do rascunho: { ext, arqMolde, grade, cob }, tudo nulo no projeto que não veio da extração. */
export function lerMigracao({ raiz, plan, rascunho: r, linhas }) {
  const sdd = r.extracao ? pastaDaExtracao(raiz, r.extracao) : null;
  const ext = sdd ? lerExtracao(sdd, { confronto: r.confronto && path.resolve(raiz, r.confronto), raiz, foto: fotoDaPasta(raiz, plan, sdd) }) : null;
  if (!ext) return { ext: null, arqMolde: null, grade: null, cob: null };
  const arqMolde = arquivoDoMolde(raiz, plan, r), grade = arqMolde ? gradeDe(ext, lerMolde(lerTexto(path.resolve(raiz, arqMolde)))) : null;
  const ehEpico = (i) => i.tipo === "épico" || linhas.find((l) => mesmoId(l.id, i.ref))?.tipo === "épico";
  const cob = coberturaDe(ext, { itens: r.itens.filter((i) => !ehEpico(i)).map((i) => ({ item: i.ref, texto: i.fonte })), existe: r.existe.map((x) => x.regras), fora: r.fora.map((f) => f.regras), perguntas: r.perguntas.map((p) => p.fonte) });
  return { ext, arqMolde, grade, cob };
}

function errosDaGrade(grade) {
  if (grade.erros.length) return grade.erros.map((e) => `molde: ${e}`);
  const semCasa = grade.sem.length ? [`molde: ${plural(grade.sem.length, "regra sem casa", "regras sem casa")} (sabia reversa grade)`] : [];
  return [...semCasa, ...grade.vazias.map((v) => `molde: a casa ${v} está vazia e sem resposta (tabela Casa vazia)`)];
}

/** Nenhuma regra 🟢 fica de fora sem a pessoa dizer, e toda lacuna 🔴 tem dono. */
export const errosDaMigracao = ({ grade, cob }) => [...(grade ? errosDaGrade(grade) : []), ...(cob ? errosDaCobertura(cob) : [])];

/** O molde com os ids das casas, e as casas de cada item: { texto, casasDe(item) }. */
export function moldeComIds({ raiz, migracao: { arqMolde, grade, cob } }) {
  const original = arqMolde && lerTexto(path.resolve(raiz, arqMolde)), texto = original && (comIdNasCasas(original) ?? original), casas = texto ? casasDoMolde(texto) : [];
  const idDaCasa = (c) => casas.find((x) => x.grupo === c.grupo && x.categoria === c.categoria)?.id;
  return { texto, casasDe: (i) => [...new Set((cob?.porItem.get(i.ref) ?? []).map((regra) => grade?.de.get(regra)).filter(Boolean).map(idDaCasa).filter(Boolean))] };
}
