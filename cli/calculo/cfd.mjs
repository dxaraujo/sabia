// O fluxo acumulado (CFD): quantas fatias e bugs havia em cada etapa, dia a dia, pelo histórico do `backlog.md` no git
// (`sabia metricas --cfd` e a tela Entregas do `sabia painel`). Ninguém preenche nada, e o que o git não tem não se inventa:
// o gráfico começa onde o histórico começa. Só lê.
import path from "node:path";
import { statusColuna } from "../projeto/backlog.mjs";
import { tabela } from "../projeto/tabela.mjs";

/** As etapas, de baixo para cima no gráfico. A revisão fica de fora: vem do MR e não está no backlog. */
const ETAPAS = [["concluida", "Concluída"], ["impedida", "Impedida"], ["em-andamento", "Em andamento"], ["elegivel", "Elegível"], ["aceita", "Aceita"], ["nova", "Nova"]];
const POSICAO = new Map(ETAPAS.map(([e], k) => [e, k])), DIA = 86400000, maisUm = (d) => new Date(Date.parse(d) + DIA).toISOString().slice(0, 10);

/** Quantas fatias e bugs há em cada etapa, na ordem de `ETAPAS`; a cancelada fica fora. Nulo sem a tabela do backlog. */
export function contagemDe(texto) {
  const linhas = tabela(String(texto ?? "").replace(/\r\n/g, "\n"), "id");
  if (!linhas.length && !/^\|\s*id\s*\|/m.test(String(texto ?? ""))) return null;
  const q = ETAPAS.map(() => 0);
  for (const l of linhas) {
    if (l.tipo !== "fatia" && l.tipo !== "bug") continue;
    const k = POSICAO.get(statusColuna(l.status) || "nova");
    if (k != null) q[k]++;
  }
  return q;
}

/** A série por dia, dos retratos `[{ em, q }]` (do mais antigo ao mais novo) até hoje: vale o último retrato do dia, e o
 *  dia sem commit repete o anterior. */
export function serieDe(retratos, hoje) {
  const doDia = new Map(retratos.filter((r) => r.q && r.em <= hoje).map((r) => [r.em, r.q]));
  if (!doDia.size) return null;
  const inicio = [...doDia.keys()].sort()[0], dias = [];
  for (let d = inicio, q = null; d <= hoje; d = maisUm(d)) dias.push(q = doDia.get(d) ?? q);
  return { inicio, dias };
}

// o que já foi contado não muda: a contagem de cada versão do backlog e a lista de versões de cada ponta da branch
const contadas = new Map(), listas = new Map();

/** O CFD da equipe. `atual`, o texto do backlog de agora, que vale por hoje. A branch é a base da equipe (a do remoto, se
 *  há), só pela linha principal. → { etapas, inicio, dias: [[…]], aviso } ou nulo sem backlog. */
export function cfdDe(raiz, { plan, base = null, atual, hoje, exec }) {
  const agora = contagemDe(atual);
  if (!agora || !exec) return null;
  const git = (args, opcoes = {}) => { try { const r = exec("git", ["-C", raiz, ...args], { maxBuffer: 1 << 29, ...opcoes }); return r?.status === 0 ? String(r.stdout ?? "") : null; } catch { return null; } };
  const ponta = (r) => git(["rev-parse", "-q", "--verify", `${r}^{commit}`])?.trim() || null;
  const ref = (base && (ponta(`refs/remotes/origin/${base}`) || ponta(`refs/heads/${base}`))) || ponta("HEAD"), etapas = ETAPAS.map(([chave, nome]) => ({ chave, nome }));
  const so = (aviso) => ({ etapas, inicio: hoje, dias: [agora], aviso });
  if (!ref) return so("O projeto não está no git: sem o histórico do backlog, não há dias anteriores.");
  const chave = `${path.resolve(raiz)}\0${plan}\0${ref}`;
  if (!listas.has(chave)) {
    // o arquivo que mudou de pasta continua (--follow); do mais novo ao mais antigo: o primeiro de cada dia é o que vale
    const log = git(["-c", "core.quotepath=off", "log", "--first-parent", "-m", "--follow", "--name-only", "--format=%x01%H %cs", ref, "--", `${plan}/backlog.md`]) ?? "", doDia = new Map();
    for (const bloco of log.split("\x01").slice(1)) {
      const [cab, ...resto] = bloco.split("\n"), [hash, em] = cab.split(" "), arquivo = resto.find((l) => l.trim());
      if (arquivo && !doDia.has(em)) doDia.set(em, `${hash}:${arquivo}`);
    }
    const lista = [...doDia].map(([em, onde]) => ({ em, onde })).sort((a, b) => a.em.localeCompare(b.em)), faltam = lista.map((x) => x.onde).filter((o) => !contadas.has(o));
    if (faltam.length) ler(git(["cat-file", "--batch"], { input: faltam.join("\n") + "\n" }), faltam);
    for (const k of listas.keys()) if (k.startsWith(`${path.resolve(raiz)}\0${plan}\0`)) listas.delete(k);
    listas.set(chave, lista);
  }
  const s = serieDe([...listas.get(chave).map(({ em, onde }) => ({ em, q: contadas.get(onde) })).filter((r) => r.em < hoje), { em: hoje, q: agora }], hoje);
  const raso = git(["rev-parse", "--is-shallow-repository"])?.trim() === "true";
  return { etapas, ...s, aviso: raso ? "A cópia do projeto nesta máquina não tem todo o histórico: o gráfico começa onde ele começa. O comando git fetch --unshallow traz o resto."
    : s.dias.length < 2 ? "O histórico do backlog começa hoje: o gráfico aparece a partir de amanhã." : null };
}

/** A saída do `git cat-file --batch`: `<hash> blob <tamanho>`, o conteúdo e uma quebra, na ordem pedida. O tamanho é em bytes. */
function ler(saida, pedidos) {
  const b = Buffer.from(saida ?? "", "utf8");
  let i = 0;
  for (const onde of pedidos) {
    const f = b.indexOf(10, i);
    if (f < 0) return;
    const m = b.toString("utf8", i, f).match(/ blob (\d+)$/);
    i = f + 1;
    if (!m) { contadas.set(onde, null); continue; }
    contadas.set(onde, contagemDe(b.toString("utf8", i, i + Number(m[1]))));
    i += Number(m[1]) + 1;
  }
}
