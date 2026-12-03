// As telas de documentação do `sabia kanban`: o que o projeto guarda em arquivo (equipe, acordos, histórico de entregas
// e regras aprendidas), lido e arrumado para a página desenhar ao lado do quadro. Só lê: quem muda cada arquivo é o
// fluxo dele (sa-planejamento). O arquivo que falta deixa a tela de fora (`null`).
import fs from "node:fs";
import path from "node:path";
import { sprintsDe, tabela } from "./status.mjs";
import { resumoDaSprint, historicoDe } from "./metricas.mjs";
import { licoesDoCiclo, lerSecao } from "./cerimonia.mjs";

export const ARQUIVOS = { equipe: ".sabia/planejamento/equipe.json", acordos: ".sabia/planejamento/acordos.json", entregas: ".sabia/planejamento/historico-de-entregas.md", regras: ".sabia/sabia.md" };
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");

/** O `historico-de-entregas.md` em seções: uma por sprint (`## <chave> · <início> → <fim>`), com a meta, o resultado
 *  dela (`— atingida` ou `— não atingida`, quando há) e os grupos (`### Novidades`…) com as linhas de cada um. */
export function entregasDoHistorico(texto) {
  const sprints = [];
  let sp = null, grupo = null;
  for (const l of String(texto ?? "").split("\n")) {
    const s = l.match(/^## (.+?)(?: · (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2}))?\s*$/), g = l.match(/^### (.+?)\s*$/), meta = l.match(/^\*\*Meta:\*\* (.*?)(?: — (atingida|não atingida))?\s*$/), item = l.match(/^- (.+?)\s*$/);
    if (s) { sp = { chave: s[1], inicio: s[2] ?? null, fim: s[3] ?? null, meta: null, resultado: null, grupos: [] }; sprints.push(sp); grupo = null; }
    else if (!sp) continue;
    else if (g) { grupo = { titulo: g[1], itens: [] }; sp.grupos.push(grupo); }
    else if (meta && !grupo) { sp.meta = meta[1]; sp.resultado = meta[2] ?? null; }
    else if (item && grupo) grupo.itens.push(item[1]);
  }
  return sprints;
}

/** As Regras aprendidas do `.sabia/sabia.md`: `- <regra> · origem <id> · AAAA-MM-DD` (a origem e a data podem faltar). */
export function regrasAprendidas(texto) {
  return lerSecao(String(texto ?? ""), "Regras aprendidas").filter((l) => /^- /.test(l)).map((l) => {
    const [regra, ...partes] = l.slice(2).split(" · ");
    return { regra: regra.trim(), origem: partes.map((p) => p.match(/^origem (\S+)$/)?.[1]).find(Boolean) ?? null, desde: partes.map((p) => p.trim()).find(ehData) ?? null };
  });
}

/** O que as telas desenham. `itens` são os cards do quadro (`statusDoProjeto().quadro.itens`): as lições que esperam a
 *  próxima retrospectiva saem dos concluídos da sprint atual, como na página `sabia retrospective`. */
export function documentosDoProjeto(raiz, itens = [], { agora = new Date() } = {}) {
  const ler = (f) => { try { return fs.readFileSync(path.join(raiz, f), "utf8"); } catch { return null; } };
  const json = (f) => { try { return JSON.parse(ler(f)); } catch { return null; } };
  const hoje = agora.toISOString().slice(0, 10), sprints = sprintsDe(raiz, hoje), sprint = sprints[0] ?? null;
  const eq = json(ARQUIVOS.equipe), ac = json(ARQUIVOS.acordos), hist = ler(ARQUIVOS.entregas), sabia = ler(ARQUIVOS.regras);
  const sle = Number.isFinite(ac?.sle?.dias) ? { dias: ac.sle.dias, percentual: ac.sle.percentual ?? null } : null;
  const regras = sabia == null ? [] : regrasAprendidas(sabia), licoes = sprint ? licoesDoCiclo(raiz, sprint, itens).filter((l) => !l.ja_esta) : [];
  return {
    hoje, arquivos: ARQUIVOS, sprint: sprint && { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim },
    equipe: Array.isArray(eq?.membros) ? eq.membros.map((m) => ({ nome: m.nome ?? m.usuario ?? "?", usuario: m.usuario ?? null, elm_login: m.elm_login ?? null, desenvolvedor: m.desenvolvedor === true, especificador: m.especificador === true,
      produto: m.produto === true, horas_semana: Number.isFinite(m.horas_semana) ? m.horas_semana : null, ativo: m.ativo !== false,
      ausencias: (Array.isArray(m.ausencias) ? m.ausencias : []).filter((a) => ehData(a?.inicio) && ehData(a?.fim)).map((a) => ({ inicio: a.inicio, fim: a.fim })) })) : null,
    // os acordos como estão no arquivo e, ao lado, o que a sprint atual mede (SLE e a parte do atendimento) e a duração real por tamanho
    acordos: ac && typeof ac === "object" ? { valores: ac, medido: sprint ? resumoDaSprint(sprint, { sle, reservaPct: ac.reserva_capacidade_pct ?? null }) : null,
      duracao_por_tamanho: historicoDe(sprints, tabela(ler(".sabia/planejamento/backlog.md") ?? "", "id")).duracao_por_tamanho } : null,
    entregas: hist == null ? null : entregasDoHistorico(hist),
    regras: regras.length || licoes.length ? { regras, licoes: licoes.map((l) => ({ origem: l.origem, texto: l.texto, detalhe: l.detalhe })) } : null,
  };
}
