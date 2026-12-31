// O roadmap.md: as releases, com as datas e as sub-releases, e a release de cada item.
import { celulas, semValor } from "./tabela.mjs";
import { lerDepende } from "./backlog.mjs";
import { dataLegivel } from "./datas.mjs";

export const valor = (x) => { const v = String(x ?? "").trim(); return semValor(v) ? null : v; };

/** O estado da barra, só pelas datas e pela conclusão declarada (as regras do sabia-app): `andamento`, `futura`,
 *  `passou` (passou do Fim sem concluir), `prazo` (concluída no Fim), `antes`, `depois`. Sem Fim, nulo. */
export function estadoDaRelease(r, hoje) {
  const c = r.concluida_em;
  if (!r.fim) return null;
  if (c) return c > r.fim ? "depois" : c < r.fim ? "antes" : "prazo";
  if (r.fim < hoje) return "passou";
  return r.inicio && r.inicio > hoje ? "futura" : "andamento";
}

/** `atrasada`: passou do Fim sem concluir; `em risco`: a previsão (o P85 do Monte Carlo) depois do Fim. A concluída, nenhum. */
export function prazoDaRelease(r, hoje) {
  if (r.calculada) return null; // a data calculada não é compromisso
  if (r.concluida_em || !r.fim) return null;
  if (r.fim < hoje) return "atrasada";
  return r.previsao?.data && r.previsao.data > r.fim ? "em risco" : null;
}

/** O texto do `roadmap.md` em releases, sem o que o backlog sabe: → { releases: [{ release, dentro_de, depende, objetivos,
 *  inicio, fim, concluida_em, prova, prerequisitos, portao, fonte }], avisos }, na ordem do arquivo. Cada uma é `## <release>` e a
 *  tabela `Campo | Valor` (Dentro de, Objetivos, Depende de, Início, Fim, Concluída em; na migração, Prova, Pré-requisitos, Portão e
 *  Fonte, em texto, `null` sem a linha). A sub-release é a seção com `Dentro de` (o nome da release dela): um nível
 *  só, logo depois da release; na release com sub-releases, os itens vão numa delas. */
export function lerRoadmap(texto, { fechado = false } = {}) {
  const releases = [], avisos = [];
  let r = null;
  for (const l of String(texto ?? "").split("\n")) {
    const h2 = l.match(/^## (.+?)\s*$/);
    if (h2) { r = { release: h2[1], dentro_de: null, depende: [], objetivos: [], inicio: null, fim: null, concluida_em: null, prova: null, prerequisitos: null, portao: null, fonte: null }; releases.push(r); continue; }
    if (!r || !l.trim().startsWith("|")) continue;
    const [campo, v] = celulas(l);
    const c = String(campo ?? "").toLowerCase();
    if (c === "dentro de") r.dentro_de = valor(v);
    else if (c === "depende de") r.depende = lerDepende(v);
    else if (c === "objetivos") r.objetivos = String(v ?? "").split(" · ").map((x) => x.trim()).filter((x) => x && !semValor(x));
    else if (c === "início") r.inicio = dataLegivel(v) ? v : null;
    else if (c === "fim") r.fim = dataLegivel(v) ? v : null;
    else if (c === "concluída em") r.concluida_em = dataLegivel(v) ? v : null;
    else if (["prova", "pré-requisitos", "portão", "fonte"].includes(c)) r[{ "pré-requisitos": "prerequisitos", "portão": "portao" }[c] ?? c] = valor(v);
  }
  // a sub-release: o Dentro de aponta para uma release (não para uma sub-release, nem para ela mesma, nem para o que não
  // existe; aí ela é lida como release). Fica logo depois da release dela, ou das irmãs
  const nomes = new Map(releases.map((x) => [x.release.toLowerCase(), x]));
  for (const x of releases) {
    if (!x.dentro_de) continue;
    const pai = nomes.get(x.dentro_de.toLowerCase());
    const erro = !pai ? `a release ${x.dentro_de} não existe` : pai === x ? "ela mesma" : pai.dentro_de ? `${pai.release} já é uma sub-release (um nível só)` : null;
    if (erro) { avisos.push(`${x.release}: Dentro de ${x.dentro_de}, mas ${erro}: lida como release`); x.dentro_de = null; }
    else x.dentro_de = pai.release;
  }
  releases.forEach((x, k) => {
    if (!x.dentro_de) return;
    const antes = releases[k - 1];
    if (!antes || (antes.release !== x.dentro_de && antes.dentro_de !== x.dentro_de)) avisos.push(`${x.release} fora de ordem: a sub-release fica logo depois da ${x.dentro_de}`);
  });
  for (const x of releases) {
    const subs = releases.filter((s) => s.dentro_de === x.release);
    if (!subs.length) continue;
    for (const s of subs) if (!fechado && s.inicio && s.fim && x.inicio && x.fim && (s.inicio < x.inicio || s.fim > x.fim)) avisos.push(`${s.release}: as datas (${s.inicio} a ${s.fim}) saem do período da ${x.release} (${x.inicio} a ${x.fim})`);
  }
  for (const x of releases) {
    const falta = [!x.objetivos.length && "Objetivos", !fechado && !x.inicio && "Início", !fechado && !x.fim && "Fim"].filter(Boolean);
    if (falta.length) avisos.push(`${x.release} sem ${falta.join(", ")}`);
    else if (!fechado && x.inicio > x.fim) avisos.push(`${x.release}: o Início (${x.inicio}) depois do Fim (${x.fim})`);
  }
  return { releases, avisos };
}

/** A release de cada item: a coluna `release` do backlog; sem ela, a do épico pai. `lido`, o do `lerRoadmap`; `itens`,
 *  { id, pai, release }. → { de: Map(id minúsculo → release), avisos }. A release que não existe e a que tem sub-releases viram
 *  aviso, e o item fica sem release. */
export function releasesDosItens(lido, itens = []) {
  const de = new Map(), avisos = [], nomes = new Map((lido?.releases ?? []).map((r) => [r.release.toLowerCase(), r])), comSubs = new Set((lido?.releases ?? []).map((r) => r.dentro_de).filter(Boolean)), ruins = new Map();
  for (const c of itens) {
    const k = c.id.toLowerCase(), r = c.release ? nomes.get(c.release.toLowerCase()) : null;
    if (c.release && (!r || comSubs.has(r.release))) { const m = !r ? `a release ${c.release} não existe no roadmap.md` : `a ${r.release} tem sub-releases, e o item vai numa delas`; ruins.set(m, [...(ruins.get(m) ?? []), c.id]); }
    else if (r) de.set(k, r.release);
  }
  for (const [m, ids] of ruins) avisos.push(`${ids.slice(0, 5).join(", ")}${ids.length > 5 ? ` e mais ${ids.length - 5}` : ""}: ${m}`);
  for (const c of itens) { const k = c.id.toLowerCase(); if (!de.has(k) && !c.release && c.pai && de.has(c.pai.toLowerCase())) de.set(k, de.get(c.pai.toLowerCase())); }
  return { de, avisos };
}
