// O planejamento das equipes como está publicado: o que cada uma tem na branch base dela, no remoto. A cópia local de
// outra equipe pode estar velha ou nem existir. Só lê: um `git fetch` com validade curta, e `git show` dali em diante.
// Sem acesso ao remoto, vale o que a máquina tem, marcado como não atualizado, com o motivo.
import fs from "node:fs";
import path from "node:path";
import { equipesDe } from "../projeto/equipes.mjs";
import { INSTALACAO, motivoDaVersao } from "../projeto/framework.mjs";
import { lerCronograma } from "../calculo/cronograma.mjs";
import { acompanhamentoDaEquipe, paradosDe } from "../calculo/gerencial.mjs";
import { porDe } from "../projeto/impedimentos.mjs";
import { cenariosDoBurnup, conferenciaDe, semFatiaDosEpicos } from "../migracao/mapa.mjs";
import { aPartirDe, escopoGravado, metaDe, modoGravado } from "../projeto/modo.mjs";
import { crescimentoDe } from "../calculo/burnup.mjs";
import { itensDoBacklog, roadmapDaEquipe } from "../calculo/roadmap.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { lerKanban, lerSprint } from "../projeto/ciclo.mjs";
import { lerMotivo, statusColuna } from "../projeto/backlog.mjs";
import { tabela } from "../projeto/tabela.mjs";

const VALIDADE = 60000, VALIDADE_DA_FALHA = 300000, ESPERA = 15000;

/** O leitor do remoto do projeto: `da(equipe)` → { ler(arquivo), listar(pasta), atualizada, motivo }, com os caminhos
 *  relativos à pasta de planejamento dela. A branch em outra versão do Sabiá não é lida: o motivo diz o que fazer. O fetch é um para todas as equipes e vale por um minuto; o que
 *  falhou só se repete depois de cinco, para o quadro não esperar a rede a cada carga. */
export function remotoDe(raiz, exec, { relogio = Date.now } = {}) {
  raiz = path.resolve(raiz);
  let ultimo = null;
  const git = (args, opcoes) => { try { const r = exec("git", ["-C", raiz, ...args], opcoes); return { ok: r?.status === 0, texto: String(r?.stdout ?? "") }; } catch { return { ok: false, texto: "" }; } };
  const buscar = () => {
    if (!ultimo || relogio() - ultimo.em >= (ultimo.ok ? VALIDADE : VALIDADE_DA_FALHA)) ultimo = { ok: git(["fetch", "--quiet", "origin"], { timeout: ESPERA, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }).ok, em: relogio() };
    return ultimo.ok;
  };
  const versaoNo = (ref) => { try { return JSON.parse(git(["show", `${ref}:${INSTALACAO}`]).texto).versao; } catch { return null; } };
  return {
    da({ planejamento, branch_base }) {
      const buscou = buscar(), ref = `refs/remotes/origin/${branch_base}`;
      const existe = branch_base && git(["rev-parse", "-q", "--verify", ref]).ok;
      const fora = existe && motivoDaVersao(versaoNo(ref), `a branch ${branch_base} do remoto está`);
      if (fora) return { atualizada: false, motivo: fora, ler: () => null, listar: () => [] };
      if (existe) return {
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

/** O trabalho da equipe no remoto, como o `trabalhoDe` da pasta: no kanban, o `kanban.md`; no scrum, as sprints, da
 *  mais nova para a mais antiga (`lerSprint`). */
function sprintsDoRemoto(r, hoje) {
  const chave = (f) => f.split("/").slice(-2).join("/");
  let acordos = null; try { acordos = JSON.parse(r.ler("acordos.json") ?? "null"); } catch { /* sem acordos legíveis: pelo que há */ }
  if (modoGravado(acordos) !== "scrum") return [lerKanban(r.ler("kanban.md"), "kanban.md")];
  return r.listar("sprints").filter((f) => /(^|\/)sprint-\d+\.md$/.test(f)).sort((a, b) => chave(b).localeCompare(chave(a), "en", { numeric: true }))
    .map((f) => lerSprint(r.ler(f) ?? "", f, hoje)).filter(Boolean);
}

const conferenciaCurta = (c) => c && { conta: c.conta, provadas: c.provadas, total: c.total, pct: c.pct };

/** Todas as equipes, lidas da branch base de cada uma no remoto, com a previsão pela vazão de cada uma:
 *  → { hoje, equipes: [{ sigla, nome, branch_base, atualizada, motivo, modo, escopo, meta, prazo, roadmap, acompanhamento,
 *  conferencia, parados }] }. `conferencia` só existe na migração: as regras do legado já provadas. `roadmap` é nulo na equipe sem `roadmap.md`, e `acompanhamento`, na sem backlog. A falha de uma não tira
 *  as outras. */
export function roadmapCompleto(raiz, remoto, { hoje = new Date().toISOString().slice(0, 10) } = {}) {
  const lidas = equipesDe(path.resolve(raiz)).map((e) => {
    const r = remoto.da(e), texto = r.ler("roadmap.md"), backlog = r.ler("backlog.md"), acordosMd = r.ler("acordos.json"), ciclos = sprintsDoRemoto(r, hoje), a_partir = aPartirDe(acordosMd);
    let acordos = null; try { acordos = JSON.parse(acordosMd ?? "null"); } catch { /* ilegível: vale o padrão */ }
    const escopo = escopoGravado(acordos) ?? "aberto", fechado = escopo === "fechado", { meta, prazo } = metaDe(acordos), cron = lerCronograma(r.ler("cronograma.md")), linhas = tabela(backlog ?? "", "id").map((l) => ({ ...l, status: statusColuna(l.status) })), cenarios = fechado ? cenariosDoBurnup({ fonte: r, backlog: linhas }) : null;
    return [{ sigla: e.sigla, nome: e.nome, branch_base: e.branch_base, atualizada: r.atualizada, motivo: r.motivo, modo: ciclos.some((c) => c.kanban) ? "kanban" : "scrum", escopo, meta, prazo,
      roadmap: texto == null ? null : roadmapDaEquipe(texto, { itens: itensDoBacklog(backlog), sprints: ciclos, hoje, aPartirDe: a_partir, fechado, prazo, planejado: cron?.onde, crescimento: fechado ? crescimentoDe(linhas, cron?.base, hoje) : 0, cenarios, semFatia: cenarios && semFatiaDosEpicos({ fonte: r }) }),
      acompanhamento: linhas.length ? acompanhamentoDaEquipe({ itens: linhas, ciclos, hoje, fechado, prazo, aPartirDe: a_partir, base: cron?.base, acordos, cenarios }) : null, conferencia: conferenciaCurta(conferenciaDe({ fonte: r, backlog: linhas, hoje })) }, linhas];
  });
  const parados = paradosDe(lidas.map(([e, itens]) => ({ sigla: e.sigla, itens })), (x) => porDe(lerMotivo(x.motivo)?.por).map((q) => q.id).filter(Boolean));
  return { hoje, equipes: lidas.map(([e]) => ({ ...e, parados: parados.get(e.sigla) })) };
}
