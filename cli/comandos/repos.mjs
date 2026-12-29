// `sabia repos`: os outros repositórios do projeto.
import path from "node:path";
import { equipeAtiva, lerEquipes } from "../projeto/equipes.mjs";
import { atualizar as atualizarRepo, baseEm, clonar as clonarRepo, estadoDe, lerRepositorios } from "../projeto/repositorios.mjs";
import { colunas, ctx, raizDe } from "./contexto.mjs";
import { cfgDaEquipe } from "./equipes.mjs";

const SITUACAO_DO_REPO = { "sem-pasta": "não está nesta máquina (sabia repos clonar)", "nao-e-git": "a pasta não é um repositório git", "outro-remoto": "a pasta é de outro repositório" };

/** Os repositórios do projeto e as equipes; os `nomes` pedidos, conferidos. */
function reposDoProjeto(o, nomes = []) {
  const raiz = raizDe(o), cfg = cfgDaEquipe(raiz), repos = lerRepositorios(cfg, raiz), { equipes } = lerEquipes(cfg);
  for (const n of nomes) if (!repos.some((r) => r.nome === n)) throw new Error(repos.length ? `${n}: não é repositório do projeto (${repos.map((r) => r.nome).join(", ")})` : "o projeto tem um repositório só: sem a chave repositorios no agentes.json, não há o que clonar");
  return { raiz, cfg, repos, equipes };
}

/** `sabia repos`: os repositórios, onde ficam nesta máquina e como estão (só lê, sem ir à rede). */
function listarRepos(o) {
  const { raiz, repos, equipes } = reposDoProjeto(o);
  const linhas = repos.map((r) => ({ ...r, bases: Object.fromEntries(equipes.map((e) => [e.sigla, baseEm(e, r)])), ...estadoDe(r, ctx.exec) }));
  if (o.json) return ctx.log(JSON.stringify({ repositorios: linhas }, null, 2));
  if (!repos.length) return ctx.log("o projeto tem um repositório só, o atual");
  ctx.log(colunas([["REPOSITÓRIO", "PASTA", "BRANCH BASE", "SITUAÇÃO"], ...linhas.map((r) => [`${r.nome}${r.principal ? " (principal)" : ""}`, r.local ? r.pasta : path.relative(raiz, r.pasta).split(path.sep).join("/") || ".",
    [...new Set(Object.values(r.bases))].length === 1 ? Object.values(r.bases)[0] : Object.entries(r.bases).map(([s, b]) => `${s} ${b}`).join(" · "),
    r.situacao === "ok" ? `${r.branch ?? "sem branch"}${r.sujo ? " · com alteração sem commit" : ""}` : SITUACAO_DO_REPO[r.situacao]])]));
}

/** Faz em cada repositório pedido (sem nome, todos menos o principal); o que falha não para os outros. */
function emCadaRepo(nomes, o, verbo, fn) {
  const { raiz, cfg, repos, equipes } = reposDoProjeto(o, nomes), falhas = [];
  const alvo = repos.filter((r) => !r.principal && (!nomes.length || nomes.includes(r.nome)));
  for (const n of nomes) if (repos.find((r) => r.nome === n).principal) throw new Error(`${n} é o principal: é esta pasta, e quem cuida dele é o git dela`);
  if (!alvo.length) return ctx.log("o projeto tem um repositório só, o atual");
  ctx.tela.abrir(`sabia repos ${verbo}`);
  for (const r of alvo) {
    try {
      const x = fn(r, { raiz, cfg, equipes });
      ctx.tela.passo(`${r.nome}: ${x.texto}`);
      for (const a of x.avisos) ctx.tela.aviso(`${r.nome}: ${a}`);
    } catch (e) { falhas.push(r.nome); ctx.tela.aviso(`${r.nome}: ${e.message}`); }
  }
  if (falhas.length) throw new Error(`não deu em ${falhas.join(", ")}`);
  ctx.tela.fechar("pronto");
}

/** `sabia repos clonar`: traz os que faltam, na branch base da equipe ativa (sem saber qual, na padrão do repositório). */
function clonarRepos(nomes, o) {
  emCadaRepo(nomes, o, "clonar", (r, { raiz, cfg, equipes }) => {
    const { equipe } = equipes.length === 1 && !o.equipe ? { equipe: equipes[0] } : equipeAtiva({ raiz, exec: ctx.exec, equipe: o.equipe, cfg });
    if (estadoDe(r, ctx.exec).situacao === "sem-pasta") ctx.tela.passo(`${r.nome}: clonando ${r.remoto} …`);
    const x = clonarRepo(r, { exec: ctx.exec, raiz, base: equipe && baseEm(equipe, r) });
    if (x.feito && !equipe) x.avisos.push("não deu para saber a sua equipe: ficou na branch padrão (com --equipe <sigla>, na base dela)");
    return x;
  });
}

/** `sabia repos atualizar`: busca em todos e avança só o que está parado numa branch base, sem nada por publicar. */
const atualizarRepos = (nomes, o) => emCadaRepo(nomes, o, "atualizar", (r, { equipes }) => atualizarRepo(r, { exec: ctx.exec, bases: equipes.map((e) => baseEm(e, r)) }));

export const COMANDOS_REPOS = {
  "repos listar": (_, o) => listarRepos(o),
  "repos clonar": clonarRepos,
  "repos atualizar": atualizarRepos,
};
