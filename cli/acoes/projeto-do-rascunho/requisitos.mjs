// Os requisitos já escritos que o rascunho leva: quais estão soltos e qual item cita cada um; na migração, os que a montagem cria.
import { leitorDeIds } from "../../migracao/reversa.mjs";
import { proximoId, situacao as situacaoDosRequisitos } from "../../requisitos/requisitos.mjs";
import { minusculas, slugDe } from "../../projeto/texto.mjs";

/** Os requisitos já escritos que ainda não estão prontos nem em nenhuma fatia. */
export function requisitosAbertos(raiz, hoje) {
  try { return situacaoDosRequisitos(raiz, { hoje }).linhas.filter((l) => l.estado !== "implementado" && !l.com.length && !l.historico.length).map((l) => l.id); } catch { return []; }
}

/** Dos `ids`, os que a Fonte ou o título do item cita. */
export function requisitosCitados(item, ids) {
  const texto = ` ${item.fonte} ${item.titulo} `.toLowerCase();
  return ids.filter((id) => new RegExp(`(^|[^a-z0-9-])${minusculas(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9-])`).test(texto));
}

/** O que a ficha da fatia já nasce afetando: a primeira que cita o requisito o inclui, a seguinte o altera. */
export function requisitosAfetados(item, { rascunho, requisitos }) {
  if (item.tipo !== "fatia") return [];
  const primeira = (id) => rascunho.itens.find((x) => x.tipo === "fatia" && requisitosCitados(x, [id]).length) === item;
  return requisitosCitados(item, requisitos).map((id) => ({ requisito: id, acao: primeira(id) ? "inclui" : "altera" }));
}

const fonteDe = (x) => (x.unit ? `${x.unit}/requirements.md § ${x.id}` : x.id);
const funcionalidadeDe = (unit) => (unit ? slugDe(unit) : "_comum");
const corpoDaReg = (rs) => `**Validação:**\n\n| N | Condição | O que acontece |\n|---|---|---|\n${rs.map((x, k) => `| R${k + 1} | ${x.texto.replace(/\|/g, "\\|")} | |`).join("\n")}\n`;

/** Na migração, os requisitos que a montagem cria (R1 a R4, R8): uma REG por fatia e unit, com as regras 🟢 sem decisão aberta que
 *  a fatia leva (a regra que duas fatias citam fica na primeira), título o da fatia, as regras num bloco só; e um RF por requisito
 *  funcional das units que migram, com o item de cada REG que ele cita. Fora: o Não vai, as descartadas, a 🟡 e a 🔴; nem HF nem UC.
 *  O id segue o `proximoId` sobre `todos` (os requisitos que já existem). → [{ id, tipo, titulo, funcionalidade, corpo, sources,
 *  situacao, verified, fatias }] */
export function requisitosDaMigracao({ rascunho: r, migracao: { ext, cob } }, todos = []) {
  const regras = new Map(ext.regras.map((x) => [x.id, x])), abre = leitorDeIds(new Set([...regras.keys(), ...ext.descartadas.map((d) => d.id), ...ext.apelidos.keys()]), ext.apelidos);
  const naoVai = new Set(r.fora.flatMap((f) => [...abre(f.regras)])), existe = new Set(r.existe.flatMap((x) => [...abre(x.regras)]));
  const migra = (x) => !x.riscada && (x.cor ?? "🟢") === "🟢" && !x.decisao?.aberta && !naoVai.has(x.id) && !existe.has(x.id);
  const fatias = r.itens.filter((i) => i.tipo === "fatia"), deFatias = (ids) => fatias.filter((i) => (cob.porItem.get(i.ref) ?? []).some((id) => ids.includes(id))).map((i) => i.ref);
  const ja = [...todos], out = [], numerar = (sigla, func) => { const id = proximoId(null, sigla, func, ja); ja.push({ id }); return id; }, usadas = new Set();
  for (const i of fatias) {
    const rs = (cob.porItem.get(i.ref) ?? []).map((id) => regras.get(id)).filter((x) => x && migra(x) && !usadas.has(x.id));
    for (const unit of [...new Set(rs.map((x) => x.unit ?? null))]) {
      const daUnit = rs.filter((x) => (x.unit ?? null) === unit), funcionalidade = funcionalidadeDe(unit);
      daUnit.forEach((x) => usadas.add(x.id));
      out.push({ id: numerar("REG", funcionalidade), tipo: "REG", titulo: i.titulo, funcionalidade, corpo: corpoDaReg(daUnit), sources: daUnit.map(fonteDe), situacao: "em-analise", verified: null,
        fatias: deFatias(daUnit.map((x) => x.id)), regras: daUnit.map((x) => x.id) });
    }
  }
  const vivas = new Set(ext.regras.filter((x) => !x.riscada).map((x) => x.unit));
  for (const u of ext.units.filter((x) => vivas.has(x.nome))) for (const rf of u.requisitos) {
    const ids = [...abre(`${rf.id} ${rf.texto}`)].filter((id) => regras.has(id) || ext.descartadas.some((d) => d.id === id)), fora = (id) => naoVai.has(id) || !regras.has(id);
    if (naoVai.has(rf.id) || (ids.length && ids.every(fora))) continue;
    const regs = out.filter((x) => x.tipo === "REG" && x.regras.some((id) => ids.includes(id))), funcionalidade = funcionalidadeDe(u.nome), frase = rf.texto.replace(/\.$/, "");
    const corpo = `${/^o sistema deve\b/i.test(frase) ? frase : `O sistema deve ${frase.charAt(0).toLowerCase()}${frase.slice(1)}`}.\n${regs.length ? `\n${regs.map((x) => `- ${x.id} ${x.titulo}`).join("\n")}\n` : ""}`;
    out.push({ id: numerar("RF", funcionalidade), tipo: "RF", titulo: rf.texto, funcionalidade, corpo, sources: [`${u.nome}/requirements.md § ${rf.id.split("/").at(-1)}`], situacao: "em-analise", verified: null,
      fatias: deFatias(ids.filter((id) => regras.has(id) && migra(regras.get(id)))), regras: ids });
  }
  return out;
}
