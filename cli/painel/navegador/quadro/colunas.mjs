// As colunas do quadro: a ordem, o nome, a cor e os grupos, na configuração servida (o padrão do Sabiá ou a do projeto) e no
// rascunho, que fica neste navegador. Mudam `arranjo.cfg` e `recolhidos` o `mudar-colunas.mjs` e o `menus.mjs`; o resto só lê.
import { Q, local } from "./estado.mjs";

// ---------- a cor de cada raia: a do projeto ou a padrão (só os dois grupos têm) ----------
export const COR_PADRAO = Q.cores_padrao ?? {};
export const NOMES_COR = {"violeta":"Violeta","verde":"Verde","azul":"Azul","marinho":"Azul-marinho","ceu":"Azul-céu","amarelo":"Amarelo","laranja":"Laranja","rosa":"Rosa","cinza":"Cinza","turquesa":"Turquesa","indigo":"Índigo","vinho":"Vinho","oliva":"Oliva","areia":"Areia","nenhuma":"Sem cor"};
const COR_DO_GRUPO = { "@grupo": "em-andamento", "@epico": "epico", "@espec": "especificacao" };
export const chaveCor = (id) => COR_DO_GRUPO[id] ?? id;
export const corDe = (id, c = arranjo.cfg) => c.cores?.[chaveCor(id)] ?? COR_PADRAO[chaveCor(id)] ?? "nenhuma";

// ---------- a configuração que vai para o kanban.json ----------
/** As cores que saíram do padrão: só elas vão no JSON. */
const coresFora = (c) => Object.fromEntries(Object.entries(c.cores ?? {}).filter(([k, v]) => v !== (COR_PADRAO[k] ?? "nenhuma")).sort(([a], [b]) => (a < b ? -1 : 1)));
export function exportar(c) {
  const cores = coresFora(c), colunas = c.colunas.map((x) => ({ id: x.id, nome: x.nome, ...(x.oculta ? { oculta: true } : {}) }));
  return { grupo: c.grupo, grupo_epico: c.grupo_epico, grupo_especificacao: c.grupo_especificacao, ...(Object.keys(cores).length ? { cores } : {}), colunas };
}
export const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const servido = exportar(Q);
const ids = (c) => (c?.colunas ?? []).map((x) => x.id).sort().join("|");
/** A configuração de trabalho: a servida ou, se ainda vale para as mesmas colunas, o rascunho. */
export const arranjo = { cfg: ids(local.rascunho) === ids(servido) && !igual(local.rascunho, servido) ? local.rascunho : structuredClone(servido) };
export const col = (id) => arranjo.cfg.colunas.find((c) => c.id === id);
export const nomeDe = (s) => (s === "em-andamento" ? arranjo.cfg.grupo : col(s)?.nome ?? s);

// ---------- os grupos de raias ----------
// O da especificação (@espec) e o do em andamento (@grupo) abrem recolhidos, uma raia só com a situação em cada card, e a
// escolha da pessoa fica no navegador. As raias do épico (@epico) ficam soltas, na vista Épicos.
const doGrupoServido = (grupo) => new Set(Q.colunas.filter((c) => c.grupo === grupo).map((c) => c.id));
export const NO_GRUPO = doGrupoServido("andamento");
export const NO_EPICO = doGrupoServido("epico");
export const NO_ESPEC = doGrupoServido("especificacao");
export const CHAVE_DO_GRUPO = { "@epico": "grupo_epico", "@espec": "grupo_especificacao", "@grupo": "grupo" };
export const grupoDaRaia = (id) => (NO_GRUPO.has(id) ? "@grupo" : NO_EPICO.has(id) ? "@epico" : NO_ESPEC.has(id) ? "@espec" : null);
export const nomeDoGrupo = (g) => arranjo.cfg[CHAVE_DO_GRUPO[g]];
export const raiasDoGrupo = (g) => arranjo.cfg.colunas.filter((c) => grupoDaRaia(c.id) === g);
export const recolhidos = { "@grupo": true, "@espec": true, ...local.grupos };
