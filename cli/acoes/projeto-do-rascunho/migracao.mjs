// O projeto que vem da engenharia reversa: a extração, o molde (ou, com a migration/, os épicos por contexto) e a cobertura das
// regras do legado pelos itens do rascunho.
import fs from "node:fs";
import path from "node:path";
import { epicoDaFonte, epicosDoAlvo, lerAlvo, palavra } from "../../migracao/alvo.mjs";
import { epicoNumerado, tituloDePrefixo } from "../../migracao/fatias.mjs";
import { casasDoMolde, comIdNasCasas, gradeDe, lerMolde } from "../../migracao/molde.mjs";
import { coberturaDe, compacta, errosDaCobertura, fotoDaPasta, leitorDeIds, lerExtracao, pastaDaExtracao } from "../../migracao/reversa.mjs";
import { mesmoId } from "../../projeto/equipes.mjs";
import { schemaDe } from "../../projeto/ficha.mjs";
import { lerTexto, minusculas, plural } from "../../projeto/texto.mjs";

/** O molde: o da linha do rascunho, o que está sendo montado ou o que já está no planejamento. */
const arquivoDoMolde = (raiz, plan, rascunho) => rascunho.molde ?? [".sabia/local/molde-migracao.md", `${plan}/molde-migracao.md`].find((f) => fs.existsSync(path.join(raiz, f)));

/** A migração do rascunho: { ext, arqMolde, grade, cob, epicos, processos, alvo }, tudo nulo no projeto que não veio da extração.
 *  Com a `migration/`, não há molde: os épicos são os de `epicosDoAlvo`, `processos` os do escopo sem extração e `alvo` o `lerAlvo`. */
export function lerMigracao({ raiz, plan, rascunho: r, linhas }) {
  const sdd = r.extracao ? pastaDaExtracao(raiz, r.extracao) : null;
  const ext = sdd ? lerExtracao(sdd, { confronto: r.confronto && path.resolve(raiz, r.confronto), raiz, foto: fotoDaPasta(raiz, plan, sdd) }) : null;
  if (!ext) return { ext: null, arqMolde: null, grade: null, cob: null, epicos: null, processos: null, alvo: null };
  const arqMolde = ext.decidida ? null : arquivoDoMolde(raiz, plan, r), grade = arqMolde ? gradeDe(ext, lerMolde(lerTexto(path.resolve(raiz, arqMolde)))) : null;
  const ehEpico = (i) => i.tipo === "épico" || linhas.find((l) => mesmoId(l.id, i.ref))?.tipo === "épico";
  const cob = coberturaDe(ext, { itens: r.itens.filter((i) => !ehEpico(i)).map((i) => ({ item: i.ref, texto: i.fonte })), existe: r.existe.map((x) => x.regras), fora: r.fora.map((f) => f.regras), perguntas: r.perguntas.map((p) => p.fonte) });
  const alvo = ext.decidida ? lerAlvo(ext.pasta) : null;
  return { ext, arqMolde, grade, cob, epicos: alvo ? epicosDoAlvo(ext, alvo).epicos : null, processos: alvo?.processosSemExtracao ?? null, alvo };
}

/** Com a `migration/`: a Fonte do épico diz o contexto (ou fundação, paridade, troca), a fatia que cita regra está sob o épico do
 *  contexto da unit dela, e a que não cita está sob o de fundação, paridade ou troca (a de especificação, sob o do contexto). */
function errosDosEpicos({ rascunho: r, ext, cob, epicos }) {
  const erros = [], deRef = new Map(), dito = (e) => e.contexto ? `${e.contexto} ${e.nome}` : e.tipo === "contexto" ? e.units.join(", ") : e.tipo;
  const contexto = epicos.find((e) => e.tipo === "contexto");
  for (const i of r.itens.filter((x) => x.tipo === "épico")) {
    const e = epicoDaFonte(epicos, i.fonte);
    if (e) deRef.set(i.ref.toLowerCase(), e); else erros.push(`${i.ref}: a Fonte do épico diz o contexto${contexto ? ` (${dito(contexto)})` : ""} ou fundação, paridade ou troca`);
  }
  const unitDe = new Map(ext.regras.map((x) => [x.id, x.unit]));
  for (const i of r.itens.filter((x) => x.tipo !== "épico" && x.pai)) {
    const e = deRef.get(i.pai.toLowerCase()), ids = cob.porItem.get(i.ref) ?? [];
    if (e?.tipo !== "contexto") continue;
    if (!ids.length && i.tipo_fatia !== "especificação") erros.push(`${i.ref} não cita regra: fica sob o épico de fundação, paridade ou troca, não sob ${i.pai} (${dito(e)})`);
    for (const id of ids) {
      const u = unitDe.get(id);
      if (!u || e.units.includes(u)) continue;
      const de = epicos.filter((x) => x.tipo === "contexto" && x.units.includes(u)).map(dito);
      erros.push(`${i.ref} cita ${id}, da unit ${u}${de.length ? `, do ${de.join(" e do ")}` : ""}, mas está sob ${i.pai} (${dito(e)})`);
    }
  }
  return erros;
}

/** Com a `migration/`: a regra sem cenário em `parity_tests/` vai a uma fatia de implementação, que espera (Depende de) a fatia de
 *  especificação do épico dela, uma por épico: é a de especificação que escreve os cenários. */
function errosDaEspecificacao({ rascunho: r, ext, cob }) {
  const erros = [], semCenario = new Map(ext.regras.filter((x) => !x.riscada && !x.cenarios.length).map((x) => [x.id, x])), mesmo = (a, b) => a && b && minusculas(a) === minusculas(b);
  const especificacao = r.itens.filter((i) => i.tipo === "fatia" && i.tipo_fatia === "especificação"), deEpico = new Map();
  for (const i of especificacao) deEpico.set(minusculas(i.pai ?? ""), [...(deEpico.get(minusculas(i.pai ?? "")) ?? []), i.ref]);
  for (const [pai, refs] of deEpico) if (pai && refs.length > 1) erros.push(`${r.itens.find((i) => mesmo(i.ref, pai))?.ref ?? pai} tem ${refs.length} fatias de especificação (${refs.join(", ")}): é uma por épico`);
  const emImplementacao = new Set();
  for (const i of r.itens.filter((x) => x.tipo === "fatia" && x.tipo_fatia === "implementação")) {
    const ids = (cob.porItem.get(i.ref) ?? []).filter((id) => semCenario.has(id));
    ids.forEach((id) => emImplementacao.add(id));
    if (ids.length && !i.depende.some((d) => especificacao.some((e) => mesmo(e.ref, d) && mesmo(e.pai, i.pai)))) erros.push(`${i.ref} leva ${compacta(ids)}, sem cenário: dependa da fatia de especificação de ${i.pai ?? "seu épico"} (uma por épico), que os escreve`);
  }
  // a fatia sem Tipo de fatia, ou com um fora da ficha, já é erro do rascunho
  const comTipo = [...cob.porItem].filter(([ref]) => r.itens.some((i) => i.ref === ref && schemaDe("ficha").properties.tipo_fatia.enum.includes(i.tipo_fatia)));
  for (const id of [...new Set(comTipo.flatMap(([, ids]) => ids))].filter((x) => semCenario.has(x) && !emImplementacao.has(x))) erros.push(`${id} não tem cenário: vai a uma fatia de implementação da unit ${semCenario.get(id).unit ?? "dela"}, não só a ${comTipo.filter(([, ids]) => ids.includes(id)).map(([ref]) => ref).join(", ")}`);
  return erros;
}

/** Com a `migration/`: o título da fatia diz o comportamento, não o prefixo das regras; o do épico, sem número de sequência. */
function errosDosTitulos({ rascunho: r, ext }) {
  const ids = [...ext.regras.map((x) => x.id), ...ext.descartadas.map((d) => d.id), ...ext.apelidos.keys()];
  return r.itens.filter((i) => i.titulo).flatMap((i) => i.tipo === "épico"
    ? (epicoNumerado(i.titulo) ? [`${i.ref}: o título do épico "${i.titulo}" tem número de sequência; diga só o contexto`] : [])
    : (tituloDePrefixo(i.titulo, ids) ? [`${i.ref}: o título "${i.titulo}" é o prefixo das regras; diga o comportamento (ex.: "Empréstimo bloqueado para quem tem multa em aberto")`] : []));
}

/** As descartadas que um texto cita (`ids(texto)`) e as que o Não vai marca como código morto (`mortas`). */
export function descartadasDoRascunho({ rascunho: r, ext }) {
  const descartadas = new Set(ext.descartadas.map((d) => d.id)), abre = leitorDeIds(new Set([...descartadas, ...ext.apelidos.keys()]), ext.apelidos);
  const ids = (t) => [...abre(t)].filter((id) => descartadas.has(id));
  return { ids, mortas: [...new Set(r.fora.filter((f) => f.morto).flatMap((f) => ids(f.regras)))] };
}

/** Com a `migration/`: a descartada que a pessoa marca como código morto no Não vai (coluna Código morto) ganha o cenário negativo
 *  numa fatia de paridade do épico de paridade; as outras descartadas só vão ao Não implementar. */
function errosDoCodigoMorto({ rascunho: r, ext, epicos }) {
  const { ids, mortas } = descartadasDoRascunho({ rascunho: r, ext });
  const paridade = new Set(r.itens.filter((i) => i.tipo === "épico" && epicoDaFonte(epicos, i.fonte)?.tipo === "paridade").map((i) => minusculas(i.ref)));
  const provadas = new Set(r.itens.filter((i) => i.tipo === "fatia" && i.tipo_fatia === "paridade" && paridade.has(minusculas(i.pai ?? ""))).flatMap((i) => ids(i.fonte)));
  return mortas.filter((id) => !provadas.has(id)).map((id) => `${id} é código morto: cite-a numa fatia de paridade do épico de paridade, com o cenário negativo que falha se ela voltar`);
}

/** Com a `migration/`: a pergunta que cita (na Fonte) uma regra que está numa fatia segura essa fatia, para o prazo dela sair da fatia certa. */
function errosDasPerguntas({ rascunho: r, cob, ext }) {
  const regras = new Set(ext.regras.map((x) => x.id)), abre = leitorDeIds(new Set([...regras, ...ext.apelidos.keys()]), ext.apelidos), erros = [];
  for (const p of r.perguntas) for (const id of [...abre(p.fonte ?? "")].filter((x) => regras.has(x)))
    for (const [ref, ids] of cob.porItem) if (ids.includes(id) && !p.segura.some((s) => mesmoId(s, ref))) erros.push(`a pergunta "${p.pergunta.slice(0, 60)}" cita ${id}, que está em ${ref}: ela segura ${ref}`);
  return erros;
}

/** Com a `migration/`: o processo do escopo sem extração não se assume: pergunta "nova extração ou fora?" ou linha do Não vai. */
const errosDosProcessos = ({ rascunho: r, processos }) => processos.filter((p) => ![...r.perguntas.map((x) => `${x.pergunta} ${x.fonte}`), ...r.fora.map((f) => `${f.regras} ${f.motivo}`)].some((t) => palavra(p, t)))
  .map((p) => `o processo "${p}" está no escopo e não tem extração: pergunte a quem tem produto (nova extração ou fora desta migração?), com o processo na Fonte, ou ponha-o no Não vai`);

function errosDaGrade(grade) {
  if (grade.erros.length) return grade.erros.map((e) => `molde: ${e}`);
  const semCasa = grade.sem.length ? [`molde: ${plural(grade.sem.length, "regra sem casa", "regras sem casa")} (sabia reversa grade)`] : [];
  return [...semCasa, ...grade.vazias.map((v) => `molde: a casa ${v} está vazia e sem resposta (tabela Casa vazia)`)];
}

/** Nenhuma regra 🟢 fica de fora sem a pessoa dizer, e toda lacuna 🔴 tem dono. */
export const errosDaMigracao = (c) => [...(c.migracao.grade ? errosDaGrade(c.migracao.grade) : []), ...(c.migracao.epicos ? [...errosDosTitulos({ rascunho: c.rascunho, ...c.migracao }), ...errosDosEpicos({ rascunho: c.rascunho, ...c.migracao }), ...errosDaEspecificacao({ rascunho: c.rascunho, ...c.migracao }), ...errosDoCodigoMorto({ rascunho: c.rascunho, ...c.migracao }), ...errosDosProcessos({ rascunho: c.rascunho, ...c.migracao }), ...errosDasPerguntas({ rascunho: c.rascunho, ...c.migracao })] : []), ...(c.migracao.cob ? errosDaCobertura(c.migracao.cob) : [])];

/** O molde com os ids das casas, e as casas de cada item: { texto, casasDe(item) }. */
export function moldeComIds({ raiz, migracao: { arqMolde, grade, cob } }) {
  const original = arqMolde && lerTexto(path.resolve(raiz, arqMolde)), texto = original && (comIdNasCasas(original) ?? original), casas = texto ? casasDoMolde(texto) : [];
  const idDaCasa = (c) => casas.find((x) => x.grupo === c.grupo && x.categoria === c.categoria)?.id;
  return { texto, casasDe: (i) => [...new Set((cob?.porItem.get(i.ref) ?? []).map((regra) => grade?.de.get(regra)).filter(Boolean).map(idDaCasa).filter(Boolean))] };
}
