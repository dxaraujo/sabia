// O planejamento das equipes como está publicado: o que cada uma tem na branch base dela, no remoto. A cópia local de
// outra equipe pode estar velha ou nem existir. Só lê: um `git fetch` com validade curta, e `git show` dali em diante.
// Sem acesso ao remoto, vale o que a máquina tem, marcado como não atualizado, com o motivo.
import fs from "node:fs";
import path from "node:path";
import { equipesDe } from "./equipes.mjs";
import { lerTexto, statusColuna, tabela } from "./status.mjs";
import { releasesDoRoadmap } from "./documentos.mjs";

const VALIDADE = 60000, VALIDADE_DA_FALHA = 300000, ESPERA = 15000;

/** O leitor do remoto do projeto: `da(equipe)` → { ler(arquivo), listar(pasta), atualizada, motivo }, com os caminhos
 *  relativos à pasta de planejamento dela. O fetch é um para todas as equipes e vale por um minuto; o que
 *  falhou só se repete depois de cinco, para o quadro não esperar a rede a cada carga. */
export function remotoDe(raiz, exec, { relogio = Date.now } = {}) {
  raiz = path.resolve(raiz);
  let ultimo = null;
  const git = (args, opcoes) => { try { const r = exec("git", ["-C", raiz, ...args], opcoes); return { ok: r?.status === 0, texto: String(r?.stdout ?? "") }; } catch { return { ok: false, texto: "" }; } };
  const buscar = () => {
    if (!ultimo || relogio() - ultimo.em >= (ultimo.ok ? VALIDADE : VALIDADE_DA_FALHA)) ultimo = { ok: git(["fetch", "--quiet", "origin"], { timeout: ESPERA, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }).ok, em: relogio() };
    return ultimo.ok;
  };
  return {
    da({ planejamento, branch_base }) {
      const buscou = buscar(), ref = `refs/remotes/origin/${branch_base}`;
      if (branch_base && git(["rev-parse", "-q", "--verify", ref]).ok) return {
        atualizada: buscou, motivo: buscou ? null : "sem acesso ao remoto: mostra o que esta máquina buscou da última vez",
        ler: (f) => { const r = git(["show", `${ref}:${planejamento}/${f}`]); return r.ok ? r.texto.replace(/\r\n/g, "\n") : null; },
        listar: (d) => git(["ls-tree", "-r", "-z", "--name-only", ref, "--", `${planejamento}/${d}`]).texto.split("\0").filter(Boolean).map((f) => path.posix.relative(planejamento, f)),
      };
      const dir = path.join(raiz, planejamento);
      return {
        atualizada: false, motivo: `${buscou ? `a branch ${branch_base} não está no remoto` : "sem acesso ao remoto"}: mostra a pasta desta máquina`,
        ler: (f) => { try { return lerTexto(path.join(dir, f)); } catch { return null; } },
        listar: (d) => { try { return fs.readdirSync(path.join(dir, d), { recursive: true }).map((f) => `${d}/${String(f).split(path.sep).join("/")}`); } catch { return []; } },
      };
    },
  };
}

/** O leitor de um projeto, o mesmo para o quadro, a página do item e o roadmap: assim o fetch é um só. */
const leitores = new WeakMap();
export function remotoDoProjeto(raiz, exec) {
  raiz = path.resolve(raiz);
  if (typeof exec !== "function") return remotoDe(raiz, exec);
  const dele = leitores.get(exec) ?? leitores.set(exec, new Map()).get(exec);
  return dele.get(raiz) ?? dele.set(raiz, remotoDe(raiz, exec)).get(raiz);
}

const DIA = 864e5, maisDias = (d, n) => new Date(Date.parse(d) + n * DIA).toISOString().slice(0, 10);

/** Quando a previsão de uma release termina, para pôr as equipes na mesma linha do tempo (cada uma conta as suas
 *  sprints): a data escrita nela; o fim da sprint citada, se ela existe; ou a conta a partir da última sprint da
 *  equipe, com a mesma duração, recomeçando do 1 na virada do ano. → { data, estimada } ou nulo. */
export function fimDaPrevisao(previsao, sprints) {
  const dia = String(previsao ?? "").match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (dia && !Number.isNaN(Date.parse(dia[1]))) return { data: dia[1], estimada: false };
  const m = String(previsao ?? "").match(/(\d{4})\/Sprint 0*(\d+)/);
  if (!m || !sprints.length) return null;
  const ano = +m[1], n = +m[2], feita = sprints.find((s) => s.ano === ano && s.n === n);
  if (feita) return { data: feita.fim, estimada: false };
  let s = sprints[0];
  const passo = Math.max(1, Math.ceil((Date.parse(s.fim) - Date.parse(s.inicio) + DIA) / (7 * DIA))) * 7, dura = Math.round((Date.parse(s.fim) - Date.parse(s.inicio)) / DIA);
  while (s.ano < ano || (s.ano === ano && s.n < n)) {
    const inicio = maisDias(s.inicio, passo), a = Math.max(s.ano, +inicio.slice(0, 4));
    s = { ano: a, n: a > s.ano ? 1 : s.n + 1, inicio, fim: maisDias(inicio, dura) };
    if (s.ano > ano) return null;
  }
  return s.ano === ano && s.n === n ? { data: s.fim, estimada: true } : null;
}

/** As sprints da equipe no remoto, da mais nova para a mais antiga: só o número e as datas. */
function sprintsDoRemoto(r) {
  return r.listar("sprints").filter((f) => /(^|\/)sprint-\d+\.md$/.test(f)).map((f) => r.ler(f)?.match(/^# (\d{4})\/Sprint (\d+) · (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})/m)).filter(Boolean)
    .map((c) => ({ ano: +c[1], n: +c[2], inicio: c[3], fim: c[4] })).sort((a, b) => b.ano - a.ano || b.n - a.n);
}

/** O roadmap de todas as equipes, lido da branch base de cada uma no remoto: → { equipes: [{ sigla, nome, branch_base,
 *  atualizada, motivo, releases }] }. `releases` é nulo na equipe sem `roadmap.md`. A falha de uma não tira as outras. */
export function roadmapDeTodas(raiz, remoto) {
  return { equipes: equipesDe(path.resolve(raiz)).map((e) => {
    const r = remoto.da(e), texto = r.ler("roadmap.md");
    const itens = tabela(r.ler("backlog.md") ?? "", "id").map((l) => ({ id: l.id, titulo: l["título"] || null, status: statusColuna(l.status), pai: l.pai || null }));
    const sprints = texto == null ? [] : sprintsDoRemoto(r);
    return { sigla: e.sigla, nome: e.nome, branch_base: e.branch_base, atualizada: r.atualizada, motivo: r.motivo,
      releases: texto == null ? null : releasesDoRoadmap(texto, itens).map((x) => ({ ...x, quando: fimDaPrevisao(x.previsao, sprints) })) };
  }) };
}
