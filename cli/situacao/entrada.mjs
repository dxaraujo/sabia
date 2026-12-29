// `sabia entrada`: a entrada comum de quem pega um item, no lugar do texto que o agente seguia. Lê o backlog da branch
// base publicada e diz, nesta ordem, o primeiro caso que casa: não registrado, terminal, impedido, papel, branch. O que
// só o fluxo sabe (os desvios dele) o agente confere com os fatos impressos. Só lê: nunca grava nem troca de branch.
import path from "node:path";
import { branchDoId, equipeDoCli, mesmoId } from "../projeto/equipes.mjs";
import { ID_ITEM } from "../projeto/ids.mjs";
import { porDe } from "../projeto/impedimentos.mjs";
import { lerPerfil, PERFIL, raizDoPerfil } from "../projeto/perfil.mjs";
import { frameworkDoProjeto } from "../projeto/framework.mjs";
import { statusDaBranch } from "./status.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { TERMINAL, lerMotivo } from "../projeto/backlog.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { pastasDaSpec } from "../projeto/spec.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { carregar } from "../instalacao/fonte.mjs";

const SEGUE = 0, PERGUNTA = 2, PAROU = 3;
const vale = (x) => (semValor(x) ? null : x);

/** O papel e a branch que o fluxo pede no passo `entrada` dele. */
function doFluxo(raiz, o) {
  if (!o.fluxo) throw new Error("diga o fluxo: --fluxo <skill.fluxo> (ex.: sa-desenvolver.codificar)");
  const m = carregar(o.framework ? path.resolve(o.framework) : frameworkDoProjeto(raiz)), fl = m.fluxos[o.fluxo.replace("/", ".")];
  if (!fl) throw new Error(`o fluxo ${o.fluxo} não existe`);
  const e = fl.passos.find((x) => x.de === "entrada");
  if (!e) throw new Error(`o fluxo ${o.fluxo} não tem o passo da entrada comum`);
  return { papel: e.papel ?? "nenhuma", branch: e.branch ?? "nao" };
}

export function entrada(pedido, o = {}, { exec, hoje = new Date().toISOString().slice(0, 10) } = {}) {
  if (!pedido) throw new Error("diga o id do item, o número do EWM ou a tarefa (ex.: sabia entrada pab-ft-031 --fluxo sa-desenvolver.codificar)");
  const dir = path.resolve(o.projeto || process.cwd()), raiz = raizDoPerfil(dir), fluxo = doFluxo(raiz, o);
  const git = (onde, ...a) => { const r = exec("git", ["-C", onde, "-c", "core.quotePath=false", ...a], { env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }); return { ok: r?.status === 0, texto: String(r?.stdout ?? "").replace(/\s+$/, "") }; };
  const id = ID_ITEM.test(pedido) ? pedido : null, eq = equipeDoCli(raiz, { equipe: o.equipe, id }), plan = eq.planejamento;
  if (/^(?:ep|ft|at|im|bd|in|op|ex)-\d+$/i.test(pedido)) throw new Error(`falta a sigla da equipe no id: use ${eq.sigla}-${pedido.toLowerCase()}`);
  const fatos = [], fim = (codigo, ...l) => ({ codigo, texto: [...fatos, ...l.filter(Boolean)].join("\n") });

  // o backlog como está na branch base: o do remoto, quando a cópia local ficou para trás
  const buscou = git(raiz, "fetch", "--quiet", "origin").ok, remota = `origin/${eq.branch_base}`, atual = git(dir, "branch", "--show-current").texto;
  const tem = (r) => git(raiz, "rev-parse", "-q", "--verify", r).ok;
  const local = tem(`refs/heads/${eq.branch_base}`), noRemoto = tem(`refs/remotes/${remota}`);
  const atrasada = noRemoto && (!local || !git(raiz, "merge-base", "--is-ancestor", remota, eq.branch_base).ok);
  const daBase = (f) => {
    if (!atrasada && (!local || git(raiz, "branch", "--show-current").texto === eq.branch_base)) { try { return lerTexto(path.join(raiz, f)); } catch { return null; } }
    const r = git(raiz, "show", `${atrasada ? remota : eq.branch_base}:${f}`); return r.ok ? r.texto.replace(/\r\n/g, "\n") : null;
  };
  const backlog = daBase(`${plan}/backlog.md`);
  if (backlog == null) return fim(PAROU, `parou: ${plan}/backlog.md não existe na ${eq.branch_base}: rode a sa-setup`);
  const linhas = tabela(backlog, "id");
  if (noRemoto && !buscou) fatos.push("aviso: sem acesso ao remoto; vale o que esta máquina tem");

  // 1. existe?
  const ciclos = trabalhoDe(raiz, hoje, plan), tarefa = pedido.match(/^(?:[A-Z]{2,3})[ -]?(\d+)$/i)?.[1];
  let l = id ? linhas.find((x) => mesmoId(x.id, id)) : /^\d+$/.test(pedido) ? linhas.find((x) => x.ib === pedido) : null;
  if (!id && !l && (tarefa || /^\d+$/.test(pedido))) {
    const n = tarefa ?? pedido, t = ciclos.flatMap((s) => s.itens).find((x) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(x.Tarefas ?? ""));
    l = t && linhas.find((x) => mesmoId(x.id, t.Item));
  }
  if (!l) return fim(PERGUNTA, `"${pedido}" não está no backlog`, "pergunte: não está registrado; cadastro agora? (com o sim, o cadastro comum; sem ele, pare)");

  const st = l.status || "nova", noCiclo = ciclos[0]?.itens.filter((x) => mesmoId(x.Item, l.id)) ?? [];
  fatos.push(`item: ${l.id} · ${l.tipo} · ${l["título"] ?? ""}`,
    `status: ${[st, vale(l.tamanho) && `tamanho ${l.tamanho}`, vale(l.prioridade) && `prioridade ${l.prioridade}`, vale(l.pai) && `pai ${l.pai}`, vale(l.ib) && `IB ${l.ib}`, vale(l["depende de"]) && `depende de ${l["depende de"]}`].filter(Boolean).join(" · ")}`);
  if (vale(l.obs)) fatos.push(`obs: ${l.obs}`);
  const fatia = ["fatia", "bug"].includes(l.tipo);
  const refs = fatia ? git(raiz, "for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes/origin").texto.split("\n").filter((r) => branchDoId(r.replace(/^refs\/(heads|remotes\/origin)\//, ""), l.id)) : [];
  const nomes = [...new Set(refs.map((r) => r.replace(/^refs\/(heads|remotes\/origin)\//, "")))], branch = nomes[0] ?? null;
  const md = fatia ? statusDaBranch(raiz, exec, l.id, plan) : null, wt = fatia ? git(raiz, "worktree", "list", "--porcelain").texto.split("\n").filter((x) => x.startsWith("worktree ")).map((x) => x.slice(9)).find((x) => x.replace(/\\/g, "/").toLowerCase().endsWith(`/.sabia/local/wt/${l.id.toLowerCase()}`)) : null;
  if (fatia) {
    fatos.push(`branch: ${branch ? `${branch} (${refs.some((r) => r.startsWith("refs/remotes/")) ? "publicada" : "só nesta máquina"})${wt ? " · na worktree da IA autopilot" : ""}` : "não existe"}`);
    const [spec] = pastasDaSpec(raiz, l.id), arquivada = spec?.origem === "arquivada" ? " (já arquivada)" : "";
    if (md) fatos.push(`spec: ${spec ? `${spec.pasta}${arquivada}` : "na branch"} · trilha ${md.trilha ?? "—"} · Fase ${md.fase ?? "—"} · autonomia ${md.autonomia ?? "—"}${md.mr ? ` · MR ${md.mr.iid ? `!${md.mr.iid} ` : ""}${md.mr.url} (o estado dele vem do GitLab)` : ""}`);
    else if (spec) fatos.push(`spec: ${spec.pasta}${arquivada}`);
    else if (branch) fatos.push("spec: sem status.json na pasta da fatia (trilha trivial, ou o item ainda não foi assumido)");
  }
  if (noCiclo.length) fatos.push(`${ciclos[0].kanban ? "kanban.md" : ciclos[0].chave}: ${noCiclo.map((x) => `${x.Trabalho}${vale(x["Responsável"]) ? ` de ${x["Responsável"]}` : ""}${vale(x.Tarefas) ? ` (${x.Tarefas})` : ""}`).join(" · ")}`);
  else fatos.push(ciclos[0]?.kanban ? "kanban.md: sem linha" : ciclos[0] ? `${ciclos[0].chave}: fora dela` : "sprint: nenhuma");

  // 2. terminal
  const virou = l.obs?.match(/virou (\S+)/)?.[1];
  if (TERMINAL.has(st)) return fim(PAROU, `terminal: ${virou ? `o item seguiu como ${virou}` : `está ${st}; pedido novo é item novo, com origem ${l.id}`}`);

  // 3. impedido
  if (/^impedid[ao]$/.test(st)) {
    const m = lerMotivo(l.motivo) ?? {}, volta = m.de ?? "aceita", obs = `impedida ${m.desde ?? "?"} a ${hoje}: ${m.texto ?? "?"}`;
    const porIds = porDe(m.por).filter((x) => x.id).map((x) => { const y = linhas.find((k) => mesmoId(k.id, x.id)); return `${x.id} está ${y?.status ?? "fora deste backlog"}`; });
    const liberar = `liberar: status ${volta}, motivo vazio e obs + "${obs}", junto com a próxima gravação do fluxo`;
    fatos.push(`impedido: ${l.motivo || "sem motivo gravado"}`, ...porIds);
    if (m.ate && m.ate < hoje) fatos.push(`o prazo ${m.ate} venceu; não pergunte. ${liberar}`);
    else return fim(PERGUNTA, "pergunte: o que impedia foi resolvido? libero? (só quem tem produto ou é o responsável; sem o sim, pare)", liberar);
  }

  // 5. o papel
  const perfil = lerPerfil(raiz);
  if (!perfil) return fim(PAROU, `parou: esta máquina não tem o ${PERFIL}: rode antes a sa-status.perfil e volte`);
  let membros = []; try { membros = JSON.parse(daBase(`${plan}/equipe.json`) ?? "{}").membros ?? []; } catch { return fim(PAROU, `parou: ${plan}/equipe.json não pôde ser lido`); }
  const eu = membros.find((m) => m.usuario === perfil.usuario && m.ativo !== false), serve = (m) => m[fluxo.papel] === true || (fluxo.papel === "especificador" && m.produto === true);
  if (fluxo.papel !== "nenhuma" && !eu) return fim(PAROU, `parou: ${perfil.usuario} não está no equipe.json; peça a inclusão na equipe (sa-planejamento.inicial)`);
  if (fluxo.papel !== "nenhuma" && !serve(eu)) return fim(PAROU, `parou: isso é de quem tem ${fluxo.papel}: ${membros.filter((m) => m.ativo !== false && serve(m)).map((m) => m.nome ?? m.usuario).join(", ") || "ninguém na equipe"}`);
  fatos.push(`você: ${perfil.usuario}${eu ? ` (${["produto", "especificador", "desenvolvedor"].filter((k) => eu[k]).join(", ") || "sem papel"})` : `, fora do equipe.json (relator externo: ${perfil.usuario})`}`);

  // 6. o dono
  const dono = vale(l["responsável"]);
  if (dono) fatos.push(dono === perfil.usuario ? "responsável: você" : `responsável: ${dono}, não você: se este fluxo grava o responsável, só siga com o sim`);

  // 7. a branch
  if (fluxo.branch === "fatia" && branch && !nomes.includes(atual)) {
    if (wt) return fim(PAROU, `parou: ${l.id} está na IA autopilot em .sabia/local/wt/${l.id.toLowerCase()} (só quem o retoma com "autopilot ${l.id}" segue, nela)`);
    const sujo = git(dir, "status", "--porcelain").texto;
    if (sujo) return fim(PAROU, `parou: a ${atual} tem alteração por gravar, e o item é da ${branch}`, sujo.split("\n").slice(0, 10).join("\n"));
    return fim(SEGUE, `troque, sem perguntar (nada por gravar aqui): git switch ${branch}${md?.repositorios?.length > 1 ? `, e o mesmo em cada repositório do item (${md.repositorios.map((r) => r.nome).join(", ")})` : ""}`, "depois, confira os desvios do fluxo com estes fatos e siga");
  }
  return fim(SEGUE, "sem impedimento: confira os desvios do fluxo com estes fatos e siga");
}
