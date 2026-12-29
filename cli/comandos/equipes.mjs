// `sabia equipe`, `sabia equipes` e `sabia perfil`.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { aplicarEquipe, conferirSigla, mensagemDoCommit, planoDaEquipe } from "../acoes/nova-equipe.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { cfgDe, descreverEquipe, equipeAtiva, lerEquipes, SEM_PERFIL, sugerirPerfil } from "../projeto/equipes.mjs";
import { tipoDe } from "../projeto/modo.mjs";
import { AUTONOMIAS, gravarPerfil, lerPerfil, PERFIL, raizDoPerfil } from "../projeto/perfil.mjs";
import { baseEm, lerRepositorios } from "../projeto/repositorios.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { lerJsonOu } from "../projeto/json.mjs";
import { colunas, confirmar, ctx, raizDe } from "./contexto.mjs";
import { comEquipesERepos } from "./toolkits/sabia-md.mjs";

/** `sabia equipe`: a equipe ativa pela ordem do equipes.mjs; sem resolver, o código 2 e as candidatas (pergunte). */
function equipeDoProjeto(o) {
  const raiz = raizDe(o);
  const cfg = lerJsonOu(path.join(raiz, ".sabia", "config", "agentes.json"), null);
  if (!cfg) throw new Error(".sabia/config/agentes.json não existe ou não é JSON: configure o projeto pela sa-setup");
  const d = descreverEquipe(equipeAtiva({ raiz, exec: ctx.exec, equipe: o.equipe, id: o.id, cfg }), cfg,
    (e) => lerRepositorios(cfg, raiz).filter((r) => !r.principal).map((r) => ({ nome: r.nome, caminho: r.caminho, pasta: r.pasta, remoto: r.remoto, branch_base: baseEm(e, r) })));
  // o modo e o escopo, e o arquivo das linhas do trabalho: o kanban.md, ou a sprint aberta (nulo sem sprint)
  if (d.sigla || d.planejamento) {
    const { modo, escopo, meta, prazo } = tipoDe(raiz, d.planejamento);
    Object.assign(d, { modo, escopo, meta, prazo, trabalho: trabalhoDe(raiz, new Date().toISOString().slice(0, 10), d.planejamento)[0]?.arquivo ?? null });
  }
  if (o.json) ctx.log(JSON.stringify(d, null, 2));
  else if (!d.sigla && d.por === "pergunte") ctx.log(`equipe não resolvida: ${d.perfil === false ? `${SEM_PERFIL} — ` : "pergunte qual — "}${d.candidatas.join(", ")} (ou use --equipe <sigla>)`);
  else ctx.log(colunas([["equipe", d.sigla, d.nome ?? ""], ["planejamento", d.planejamento], ["modo", `${d.modo} · escopo ${d.escopo}${d.prazo ? ` · prazo ${d.prazo}` : ""}`], ...(d.meta ? [["meta", d.meta]] : []), ["trabalho", d.trabalho ?? "nenhuma sprint ainda"],
    ...Object.entries(d.bases).map(([r, b]) => ["branch base", b, r === "." ? "" : [r, d.repositorios?.find((x) => x.nome === r)?.pasta].filter(Boolean).join(" · ")]), ...(d.integracao ? [["integração", d.integracao]] : []), ["id", d.padrao_id],
    ["por", d.por]].map((l) => l.filter((x, i) => i < 2 || x))));
  return d.sigla || d.por !== "pergunte" ? 0 : 2;
}

/** `sabia equipes`: as equipes do projeto, com a pasta, a branch base e a de integração (só lê). */
function listarEquipes(o) {
  const raiz = raizDe(o), cfg = cfgDaEquipe(raiz), { equipes, integracao } = lerEquipes(cfg);
  if (o.json) return ctx.log(JSON.stringify({ equipes: equipes.map(({ sigla, nome, planejamento, branch_base }) => ({ sigla, nome, planejamento, branch_base })), integracao }, null, 2));
  ctx.log(colunas([["SIGLA", "EQUIPE", "PASTA", "BRANCH BASE"], ...equipes.map((e) => [e.sigla, e.nome, e.planejamento, e.branch_base])]) + (integracao ? `\nintegração: ${integracao}` : ""));
}

/** Sem o perfil desta máquina: no terminal, pergunta e grava (o mesmo da sa-status.perfil); sem terminal, lança com
 *  o comando que o preenche. → o perfil. */
export async function garantirPerfil(raiz) {
  const cfg = cfgDaEquipe(raiz), siglas = lerEquipes(cfg).equipes.map((e) => e.sigla), atual = lerPerfil(raiz, siglas);
  if (atual) return atual;
  if (!ctx.interativo) throw new Error(SEM_PERFIL);
  ctx.tela.abrir(`Seu perfil nesta máquina (${PERFIL}, fora do git)`);
  const sug = sugerirPerfil(raiz, cfg, ctx.exec);
  ctx.tela.passo(`sugestão pelo git (${sug.de})${sug.equipes.length ? `: ${sug.usuario} no equipe.json de ${sug.equipes.join(", ")}` : ": ninguém casou no equipe.json"}`);
  const usuario = (await ctx.perguntar(`Seu usuário do GitLab (o mesmo do equipe.json; enter aceita ${sug.usuario ?? "—"})`, sug.usuario ?? "ana.souza")) || sug.usuario;
  const equipes = siglas.length === 1 ? siglas : await ctx.escolher({ mensagem: "Suas equipes", opcoes: siglas.map((s) => ({ valor: s, rotulo: s, marcado: sug.equipes.includes(s) })), minimo: 1 });
  const ativa = equipes.length === 1 ? equipes[0] : await ctx.escolherUm({ mensagem: "A equipe ativa (a da conversa quando o pedido não diz qual)", opcoes: equipes.map((s) => ({ valor: s, rotulo: s })) });
  const autonomia = await ctx.escolherUm({ mensagem: "A autonomia que você prefere (ao assumir cada tarefa, você confirma)", opcoes: [
    { valor: "IA supervisionada", rotulo: "IA supervisionada", dica: "o sa-desenvolvedor codifica na sua sessão" },
    { valor: "IA autopilot", rotulo: "IA autopilot", dica: "o sa-desenvolvedor segue sozinho numa worktree e para quando precisa de você" },
    { valor: "manual", rotulo: "manual", dica: "você escreve o código; o resto do fluxo segue igual" }] });
  const p = gravarPerfil(raiz, { usuario, equipes, ativa, autonomia }, siglas);
  ctx.tela.fechar(`gravado em ${PERFIL}`);
  return p;
}

/** `sabia perfil`: o perfil desta máquina; com --usuario, --equipes, --ativa ou --autonomia, grava (junta ao que já há).
 *  Sem o arquivo: no terminal, pergunta e grava; sem terminal, o código 2. */
async function perfilDoProjeto(o) {
  const raiz = raizDe(o), siglas = lerEquipes(cfgDaEquipe(raiz)).equipes.map((e) => e.sigla);
  const pedido = Object.fromEntries(["usuario", "ativa", "autonomia"].filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  if (o.equipes !== undefined) pedido.equipes = o.equipes.split(",").map((s) => s.trim()).filter(Boolean);
  const gravar = Object.keys(pedido).length > 0;
  const p = gravar ? gravarPerfil(raiz, pedido, siglas) : lerPerfil(raiz, siglas) ?? (ctx.interativo && !o.json ? await garantirPerfil(raiz) : null);
  const r = ctx.exec("git", ["-C", raizDoPerfil(raiz), "check-ignore", "-q", PERFIL]);
  const aviso = p && r?.status === 1 ? "o .sabia/local/ não está no .gitignore: acrescente-o, senão o perfil vai para o git" : null;
  const sugestao = p ? null : sugerirPerfil(raiz, cfgDaEquipe(raiz), ctx.exec);
  if (o.json) ctx.log(JSON.stringify({ arquivo: PERFIL, existe: Boolean(p), ...(p ?? {}), equipes_do_projeto: siglas, ...(sugestao ? { sugestao } : {}), ...(aviso ? { aviso } : {}) }, null, 2));
  else if (!p) ctx.log(`${SEM_PERFIL}\nequipes do projeto: ${siglas.join(", ")} · autonomias: ${AUTONOMIAS.map((a) => `"${a}"`).join(", ")}\nsugestão pelo git (${sugestao.de}): usuario ${sugestao.usuario ?? "—"}${sugestao.equipes.length ? `, no equipe.json de ${sugestao.equipes.join(", ")}` : ", em nenhum equipe.json"}`);
  else ctx.log(colunas([["usuário", p.usuario], ["equipes", p.equipes.join(", ")], ["ativa", p.ativa], ["autonomia", p.autonomia], ["arquivo", PERFIL, gravar ? "gravado" : ""]].map((l) => l.filter(Boolean))) + (aviso ? `\naviso: ${aviso}` : ""));
  return p ? 0 : 2;
}

export function cfgDaEquipe(raiz) {
  const cfg = cfgDe(raiz);
  if (!cfg) throw new Error(".sabia/config/agentes.json não existe ou não é JSON: configure o projeto pela sa-setup");
  lerEquipes(cfg);  // o que já está errado aparece antes
  return cfg;
}

/** `sabia equipes adicionar <sigla>`: valida, mostra, pede a confirmação, move e cria. Não faz commit. */
async function adicionarEquipe([pedida], o) {
  const raiz = raizDe(o), cfg = cfgDaEquipe(raiz), uso = "sabia equipes adicionar <sigla> --base <branch>";
  if (!pedida) throw new Error(`diga a sigla da equipe — use: ${uso}`);
  const sigla = pedida.toLowerCase();
  conferirSigla(cfg, sigla);
  ctx.tela.abrir(`sabia equipes adicionar ${sigla}`);
  const pergunta = !o.sim && ctx.interativo;
  const nome = o.nome || (pergunta && await ctx.perguntar("Nome da equipe (vazio: a sigla)", "Pagamentos")) || sigla;
  const base = o.base || (pergunta && await ctx.perguntar("Branch base da equipe", `develop-${sigla}`));
  if (!base) throw new Error(`falta a branch base da equipe — use: ${uso}`);
  const integracao = o.integracao || (pergunta && !cfg.integracao && await ctx.perguntar("Branch de integração entre as equipes (vazio: sem ela)", "develop")) || null;
  const plano = planoDaEquipe(raiz, cfg, { sigla, nome, base, integracao, exec: ctx.exec }), { mover, nova } = plano;
  // o gerador roda antes sem gravar, com o agentes.json novo: o que ele recusa aparece sem nada alterado
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-equipe-"));
  try {
    fs.writeFileSync(path.join(tmp, "agentes.json"), JSON.stringify(plano.cfg));
    ctx.gerarAgentes({ projeto: raiz, config: path.join(tmp, "agentes.json") });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  ctx.tela.nota(colunas([...(mover ? [["move", `o planejamento da ${mover.sigla} para ${mover.para}/`]] : []), ["cria", `${nova.planejamento}/`],
    ["equipe", `${nova.sigla} · ${nova.nome}`], ["branch base", nova.branch_base], ...(plano.cfg.integracao ? [["integração", plano.cfg.integracao]] : []),
    ["regrava", "o agentes.json, o sabia.md e os agentes"]]), "Resumo");
  if (mover) plano.avisos.push(`quem tem commit local no planejamento da ${mover.sigla} publica antes, e atualiza a branch base depois`);
  for (const a of plano.avisos) ctx.tela.aviso(a);
  await confirmar(o, "Adicionar a equipe?", true, `${uso} -y`);
  const r = aplicarEquipe(raiz, plano, { exec: ctx.exec, regerar: () => {
    const f = path.join(raiz, ".sabia", "sabia.md");
    if (fs.existsSync(f)) fs.writeFileSync(f, comFimDeLinha(comEquipesERepos(lerTexto(f), plano.cfg), fs.readFileSync(f, "utf8")));
    return ctx.gerarAgentes({ projeto: raiz, gravar: true });
  } });
  for (const a of r.avisos) ctx.tela.aviso(a);
  const existe = ["refs/heads/", "refs/remotes/origin/"].some((x) => ctx.exec("git", ["-C", raiz, "rev-parse", "-q", "--verify", x + base]).status === 0);
  ctx.tela.fechar(`Pronto: tudo no índice do git, sem commit.\n   → git commit -m "${mensagemDoCommit(plano)}"\n   → git push`
    + (existe ? `\n   → leve este commit à ${base} (a branch base da ${sigla} já existe)` : `\n   → a branch base da ${sigla} nasce deste commit: git push origin HEAD:refs/heads/${base}`)
    + `\n   → a equipe e os acordos da ${sigla}: peça "monta o planejamento" na ${base}`);
}

export const COMANDOS_EQUIPES = {
  equipe: (_, o) => equipeDoProjeto(o),
  perfil: (_, o) => perfilDoProjeto(o),
  "equipes listar": (_, o) => listarEquipes(o),
  "equipes adicionar": adicionarEquipe,
};
