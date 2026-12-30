// O rascunho do projeto de escopo fechado: a leitura e o que está errado nele antes de planejar.
import { lerPartes } from "../../migracao/reversa.mjs";
import { mesmoId } from "../../projeto/equipes.mjs";
import { schemaDe } from "../../projeto/ficha.mjs";
import { tabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { minusculas } from "../../projeto/texto.mjs";
import { TERMINAL, lerDepende } from "../../projeto/backlog.mjs";

const TIPOS = new Set(["épico", "fatia", "bug"]);

/** O rascunho lido: { releases: [{ release, dentro_de, objetivos }], itens: [{ ref, tipo, titulo, tamanho, pai, release,
 *  depende, fonte, tipo_fatia, verificacao, integracao }], extracao, confronto, existe: [{ regras, onde }],
 *  perguntas: [{ pergunta, dono, segura, fonte }], fora: [{ regras, motivo }], politica, virada, molde }. A `Ref` é
 *  provisória (E1, F1) ou o id de um item que já está no backlog; as últimas são da origem Reversa. */
export function lerRascunho(texto) {
  return {
    ...lerPartes(texto),
    releases: tabela(texto, "Release").filter((l) => valorDaCelula(l.Release)).map((l) => ({ release: valorDaCelula(l.Release), dentro_de: valorDaCelula(l["Dentro de"]) || null, objetivos: valorDaCelula(l.Objetivos) })),
    itens: tabela(texto, "Ref").filter((l) => valorDaCelula(l.Ref)).map((l) => ({ ref: valorDaCelula(l.Ref), tipo: minusculas(valorDaCelula(l.Tipo)), titulo: valorDaCelula(l["Título"]), tamanho: valorDaCelula(l["Tam."]).toUpperCase(), pai: valorDaCelula(l.Pai) || null, release: valorDaCelula(l.Release) || null, depende: lerDepende(l["Depende de"]), fonte: valorDaCelula(l.Fonte), tipo_fatia: minusculas(valorDaCelula(l["Tipo de fatia"])) || null, verificacao: minusculas(valorDaCelula(l["Verificação"])) || null, integracao: minusculas(valorDaCelula(l["Integração"])) === "sim" })),
  };
}

/** O que está errado no rascunho, antes de planejar: [texto]. O ciclo quem acha é o cronograma. Na migração com a `migration/`
 *  (`migration`), a pergunta pode segurar uma release: a do processo do escopo que não tem extração; e toda fatia diz o Tipo de
 *  fatia, e a Verificação, quando diz, com os valores da ficha. */
export function errosDoRascunho({ releases, itens, perguntas, existe, fora, extracao, politica, virada }, linhas, road, { migration = false } = {}) {
  const erros = [], refs = new Map(), noBacklog = (x) => linhas.find((l) => mesmoId(l.id, x));
  for (const i of itens) {
    if (refs.has(minusculas(i.ref))) erros.push(`${i.ref} aparece duas vezes`);
    refs.set(minusculas(i.ref), i);
  }
  const nomes = new Map(road.map((r) => [minusculas(r.release), r.dentro_de]));
  for (const r of releases) {
    if (nomes.has(minusculas(r.release))) erros.push(`a release ${r.release} ${road.some((x) => minusculas(x.release) === minusculas(r.release)) ? "já está no roadmap.md" : "aparece duas vezes"}`);
    nomes.set(minusculas(r.release), r.dentro_de);
    if (!r.objetivos) erros.push(`${r.release}: faltam os Objetivos`);
  }
  for (const r of releases) if (r.dentro_de) {
    if (!nomes.has(minusculas(r.dentro_de))) erros.push(`${r.release}: a release ${r.dentro_de} não existe`);
    else if (nomes.get(minusculas(r.dentro_de))) erros.push(`${r.release}: ${r.dentro_de} já é uma sub-release (há um nível só)`);
  }
  const comSubs = new Set([...nomes.values()].filter(Boolean).map(minusculas));
  for (const i of itens) {
    const antigo = noBacklog(i.ref), tipo = antigo?.tipo ?? i.tipo;
    if (antigo && TERMINAL.has(antigo.status)) erros.push(`${i.ref} está ${antigo.status}`);
    if (!antigo && !/^[A-Z]{1,2}\d+$/i.test(i.ref)) erros.push(`${i.ref} não está no backlog; para o item novo, use E1, E2… e F1, F2…`);
    if (!TIPOS.has(tipo)) erros.push(`${i.ref}: o tipo é épico, fatia ou bug`);
    if (!antigo && !i.titulo) erros.push(`${i.ref}: falta o título`);
    if (tipo !== "épico" && !["P", "M", "G"].includes(i.tamanho || antigo?.tamanho)) erros.push(`${i.ref}: o tamanho é P, M ou G (maior que G é épico)`);
    if (i.pai) {
      const ep = refs.get(minusculas(i.pai)), t = noBacklog(i.pai)?.tipo ?? ep?.tipo;
      if (tipo === "épico") erros.push(`${i.ref}: o épico não tem pai`);
      else if (t !== "épico") erros.push(`${i.ref}: o pai ${i.pai} ${t ? "não é um épico" : "não existe"}`);
    }
    if (i.release && !nomes.has(minusculas(i.release))) erros.push(`${i.ref}: a release ${i.release} não existe`);
    else if (i.release && comSubs.has(minusculas(i.release))) erros.push(`${i.ref}: a ${i.release} tem sub-releases, escolha uma delas`);
    for (const d of i.depende) if (!refs.has(minusculas(d)) && !noBacklog(d)) erros.push(`${i.ref} depende de ${d}, que não existe`);
    if (migration) for (const [campo, coluna] of [["tipo_fatia", "Tipo de fatia"], ["verificacao", "Verificação"]]) {
      const valores = schemaDe("ficha").properties[campo].enum;
      if (i[campo] ? !valores.includes(i[campo]) : campo === "tipo_fatia" && tipo === "fatia") erros.push(`${i.ref}: ${i[campo] ? `${coluna} ${i[campo]}; ` : `falta o ${coluna}; `}é ${valores.slice(0, -1).join(", ")} ou ${valores.at(-1)}`);
    }
  }
  for (const p of perguntas) {
    const nome = `a pergunta "${p.pergunta.slice(0, 60)}"`;
    if (!p.dono) erros.push(`${nome}: falta o dono`);
    if (!p.segura.length) erros.push(`${nome}: falta o item${migration ? " ou a release" : ""} que ela segura`);
    for (const s of p.segura) {
      const i = refs.get(minusculas(s));
      if (!i && migration && nomes.has(minusculas(s))) continue;
      if (!i) erros.push(`${nome}: segura ${s}, que não está no rascunho`);
      else if ((noBacklog(s)?.tipo ?? i.tipo) === "épico") erros.push(`${nome}: segura o épico ${s}; diga as fatias`);
    }
  }
  if (extracao && !politica) erros.push("falta a linha **Quando discordam:** (o legado e o sistema novo, ou a norma, dizem coisas diferentes: vale o legado, vale o novo, ou o legado com exceções?)");
  if (virada && !refs.has(minusculas(virada))) erros.push(`a virada ${virada} não está no rascunho`);
  for (const x of existe) if (!x.onde) erros.push(`já existe ${x.regras}: falta onde (a classe, a tabela ou a tela do destino)`);
  for (const f of fora) if (!f.motivo) erros.push(`não vai ${f.regras}: falta o motivo`);
  return erros;
}
