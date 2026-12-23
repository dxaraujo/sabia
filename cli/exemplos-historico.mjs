// O histórico do backlog.md dos projetos de exemplo: um commit por dia de trabalho, com a data do dia, para o gráfico Onde
// o trabalho está parando ter o que mostrar. Sai das datas de cada item (entrou, especificado, começou, parou, terminou),
// num fluxo só do `git fast-import`. Fica fora do pacote, como os outros `exemplos*.mjs`.
import { execFileSync } from "node:child_process";

const mais = (d, q) => new Date(Date.parse(`${d}T00:00:00Z`) + q * 864e5).toISOString().slice(0, 10);
const noDia = (x, d) => (x.fim && d >= x.fim ? "concluida" : (x.parou ?? []).some(([a, b]) => d >= a && (!b || d < b)) ? "impedida" : x.ini && d >= x.ini ? "em-andamento" : x.pronto && d >= x.pronto ? "elegivel" : "aceita");

/** Grava na `main` de `raiz`, ainda sem commit, os dias de `inicio` à véspera de `hoje`. `itens`: [{ id, titulo, tipo,
 *  entrou, pronto, ini, fim, parou: [[de, até]] }]. */
export function historicoDoBacklog(raiz, arquivo, itens, { inicio, hoje }) {
  const quem = execFileSync("git", ["-C", raiz, "var", "GIT_COMMITTER_IDENT"], { encoding: "utf8" }).trim().replace(/ \d+ [+-]\d{4}$/, ""), bloco = (t) => `data ${Buffer.byteLength(t)}\n${t}\n`, out = [];
  for (let d = inicio, antes = null; d < hoje; d = mais(d, 1)) {
    const texto = `# Backlog\n\n| id | título | tipo | status | entrou_em | concluida_em |\n|---|---|---|---|---|---|\n${itens.filter((x) => x.entrou <= d).map((x) => { const s = noDia(x, d); return `| ${x.id} | ${x.titulo} | ${x.tipo} | ${s} | ${x.entrou} | ${s === "concluida" ? x.fim : ""} |\n`; }).join("")}`;
    if (texto === antes) continue;
    antes = texto;
    out.push(`commit refs/heads/main\ncommitter ${quem} ${Date.parse(`${d}T15:00:00Z`) / 1000} +0000\n${bloco(`backlog de ${d}`)}M 100644 inline ${arquivo}\n${bloco(texto)}`);
  }
  if (!out.length) return;
  execFileSync("git", ["-C", raiz, "fast-import", "--quiet"], { input: out.join("\n") });
  execFileSync("git", ["-C", raiz, "reset", "-q"]);
}
