// Os requisitos já escritos que o rascunho leva: quais estão soltos e qual item cita cada um.
import { situacao as situacaoDosRequisitos } from "../../requisitos/requisitos.mjs";
import { minusculas } from "../../projeto/texto.mjs";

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
