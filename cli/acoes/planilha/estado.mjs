// O projeto como está agora, do jeito que a planilha usa: o que sai nela e o que pode voltar.
import path from "node:path";
import { documentosDoProjeto } from "../../conferencia/documentos.mjs";
import { statusColuna } from "../../projeto/backlog.mjs";
import { equipeDoCli, planDe } from "../../projeto/equipes.mjs";
import { tabela, valorDaCelula } from "../../projeto/tabela.mjs";
import { lerTexto } from "../../projeto/texto.mjs";
import { statusDoProjeto } from "../../situacao/status.mjs";
import { fichasDaMigracao } from "../../migracao/reversa.mjs";

/** Cada status como a planilha o escreve. */
export const NOMES = { nova: "nova", aceita: "aceita", elegivel: "elegível", "em-andamento": "em andamento", impedida: "impedida", concluida: "concluída", cancelada: "cancelada", "a-moldar": "a moldar" };
export const chave = (x) => valorDaCelula(x).toLowerCase();

/** O que a planilha leva e pode voltar, como o projeto está agora: Map(chave → { rotulo, valor }). */
function valoresDe({ backlog, releaseDe, cobertura }) {
  const v = new Map();
  for (const l of backlog) {
    v.set(`item|${chave(l.id)}|Prioridade`, valorDaCelula(l.prioridade));
    v.set(`item|${chave(l.id)}|Release`, releaseDe[l.id] ?? releaseDe[l.id.toLowerCase()] ?? "");
  }
  for (const p of tabela(cobertura ?? "", "Pergunta")) if (valorDaCelula(p.Pergunta)) for (const c of ["Dono", "Até", "Resposta"]) v.set(`pergunta|${chave(p.Pergunta)}|${c}`, valorDaCelula(p[c]));
  for (const p of tabela(cobertura ?? "", "Não vai")) if (valorDaCelula(p["Não vai"])) v.set(`nao|${chave(p["Não vai"])}|Aprovado por`, valorDaCelula(p["Aprovado por"]));
  return v;
}

/** → { raiz, plan, sigla, nome, ler, st, doc, backlog, cobertura, valores, fichas }; `fichas`, as da migração (com `tipo_fatia`), pelo id. */
export function estadoDo({ projeto, equipe, agora, exec }) {
  const raiz = path.resolve(projeto ?? "."), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const st = statusDoProjeto({ projeto: raiz, equipe, agora, exec }), doc = documentosDoProjeto(raiz, st.quadro.itens, { agora, equipe });
  const backlog = tabela(ler("backlog.md"), "id").map((l) => ({ ...l, status: statusColuna(l.status) })), cobertura = ler("cobertura.md");
  const fichas = new Map(fichasDaMigracao(raiz, plan).map((f) => [chave(f.id), f]));
  return { raiz, plan, sigla: eq?.sigla, nome: eq?.nome, ler, st, doc, backlog, cobertura, valores: valoresDe({ backlog, releaseDe: doc.release_de, cobertura }), fichas };
}
