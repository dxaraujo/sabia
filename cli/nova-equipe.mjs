// `sabia equipes adicionar`: a equipe nova no agentes.json e a pasta de planejamento dela. Na segunda equipe, o
// planejamento da primeira desce para a subpasta com a sigla dela (git mv: nenhum id muda e o histórico segue). Não faz
// commit nem push: deixa tudo no índice do git, e quem pediu faz o commit.
import fs from "node:fs";
import path from "node:path";
import { AGENTES_JSON, PLANEJAMENTO, errosDeEquipes } from "./equipes.mjs";
import { ORIENTACAO } from "./migracao.mjs";
import { OFICIAL } from "./requisitos.mjs";

const SABIA_MD = ".sabia/sabia.md", PASSAGEM = `${PLANEJAMENTO}.mover`;
/** O que o comando muda: precisa estar sem alteração antes, para o commit levar só a equipe nova. */
const TOCA = [PLANEJAMENTO, AGENTES_JSON, SABIA_MD, ".kiro/agents", ".opencode/agents", "opencode.json"];
// o oficial dos requisitos é um só para todas as equipes: não desce para a pasta da primeira
const REQUISITOS = "requisitos";
const PASTAS = ["epicos", "fatias", "sprints", "sustentacao", "atas", "prototipos"];
const COLUNAS = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"];
export const BACKLOG_VAZIO = `# Backlog\n\n| ${COLUNAS.join(" | ")} |\n|${"---|".repeat(COLUNAS.length)}\n`;

const nomes = (d) => { try { return fs.readdirSync(d).filter((n) => n !== ".DS_Store"); } catch { return []; } };
const gitDe = (raiz, exec) => (...a) => { const r = exec("git", ["-C", raiz, ...a]); return { ok: r?.status === 0, texto: String(r?.stdout ?? ""), erro: String(r?.stderr ?? "").trim() }; };
/** O git precisa aceitar: sem isso o comando para com o motivo dele. */
const exige = (r, oque) => { if (!r.ok) throw new Error(`${oque}: ${r.erro || "o git recusou"}`); return r.texto; };

/** A sigla pode entrar no projeto? Lança com o motivo. Vem antes das perguntas e do plano. */
export function conferirSigla(cfg, sigla) {
  if (cfg.ids_com_sigla === false) throw new Error(`a migração para o Sabiá 3 não terminou (ids_com_sigla false): conclua a ${ORIENTACAO} antes da segunda equipe`);
  const erros = errosDeEquipes({ ...cfg, equipes: [{ sigla, nome: sigla, planejamento: PLANEJAMENTO, branch_base: "x" }], integracao: undefined });
  if (erros.length) throw new Error(erros.join("; ").replace(/equipes\[0\](?: \([^)]*\))?: /g, ""));
  if (cfg.equipes.some((e) => e.sigla.toLowerCase() === sigla)) throw new Error(`a equipe ${sigla} já está no projeto`);
}

/** O plano, sem mudar nada: → { cfg (o agentes.json novo), nova, mover: { sigla, de, para } | null, avisos }. Lança com o
 *  que impede. */
export function planoDaEquipe(raiz, cfg, { sigla, nome, base, integracao = null, exec }) {
  sigla = String(sigla).toLowerCase();
  conferirSigla(cfg, sigla);
  const git = gitDe(raiz, exec), avisos = [];
  if (!git("rev-parse", "--is-inside-work-tree").ok) throw new Error("a pasta não é um repositório git");
  for (const b of [base, integracao].filter(Boolean)) if (!git("check-ref-format", "--branch", b).ok) throw new Error(`'${b}' não é nome de branch`);
  if (integracao && cfg.integracao && cfg.integracao !== integracao) throw new Error(`a branch de integração do projeto já é ${cfg.integracao}`);

  const primeira = cfg.equipes.length === 1 ? cfg.equipes[0] : null;
  const pastaDe = (s) => `${PLANEJAMENTO}/${s.toLowerCase()}`;
  const mover = primeira && { sigla: primeira.sigla.toLowerCase(), de: PLANEJAMENTO, para: pastaDe(primeira.sigla) };
  const equipes = cfg.equipes.map((e) => (mover ? { ...e, planejamento: mover.para } : e));
  const nova = { sigla, nome: nome || sigla, planejamento: pastaDe(sigla), branch_base: base };
  const novo = { ...cfg, equipes: [...equipes, nova], ...(integracao ? { integracao } : {}) };
  const erros = errosDeEquipes(novo);
  if (erros.length) throw new Error(erros.join("; "));

  // mistura de arquivos soltos e subpastas de equipe: não dá para saber de quem é cada coisa
  const dir = path.join(raiz, PLANEJAMENTO);
  if (primeira) {
    const deEquipe = nomes(dir).filter((n) => ["backlog.md", "equipe.json"].some((f) => fs.existsSync(path.join(dir, n, f))));
    if (deEquipe.length) throw new Error(`${PLANEJAMENTO} mistura o planejamento da ${mover.sigla} com subpastas de equipe (${deEquipe.join(", ")}): deixe só o da ${mover.sigla}`);
  } else {
    const pastas = new Set(cfg.equipes.map((e) => path.posix.relative(PLANEJAMENTO, e.planejamento).split("/")[0]));
    const soltos = nomes(dir).filter((n) => !pastas.has(n) && `${PLANEJAMENTO}/${n}` !== OFICIAL);
    if (soltos.length) throw new Error(`${PLANEJAMENTO} tem o que não é pasta de equipe (${soltos.join(", ")}): leve para a pasta da equipe dona antes`);
  }

  if (git("diff", "--cached", "--quiet").ok === false) throw new Error("há mudança no índice do git (git add sem commit): faça o commit ou tire-a do índice antes");
  const sujo = exige(git("status", "--porcelain", "--untracked-files=all", "--", ...TOCA), "git status").split("\n").filter(Boolean).map((l) => l.slice(3));
  if (sujo.length) throw new Error(`há alteração sem commit no que o comando muda (${sujo.slice(0, 3).join(", ")}${sujo.length > 3 ? "…" : ""}): faça o commit antes`);
  if (mover && !exige(git("ls-files", "--", PLANEJAMENTO), "git ls-files").trim()) throw new Error(`o planejamento da ${mover.sigla} não está no git (${PLANEJAMENTO}): faça o commit dele antes`);
  if (fs.existsSync(path.join(raiz, PASSAGEM))) throw new Error(`${PASSAGEM} sobrou de uma execução interrompida: confira e devolva o conteúdo antes`);

  const branch = git("rev-parse", "--abbrev-ref", "HEAD").texto.trim(), bases = cfg.equipes.map((e) => e.branch_base);
  if (!bases.includes(branch)) avisos.push(`você está em ${branch}: este commit é da branch base (${[...new Set(bases)].join(" ou ")})`);
  if (bases.includes(base)) avisos.push(`a branch base ${base} já é de outra equipe: o planejamento das duas vai para a mesma branch`);
  if (mover) {
    const r = citamOLugarAntigo(raiz, git);
    if (r.caminho.length) avisos.push(`citam ${PLANEJAMENTO}/ e não são trocados (revise): ${r.caminho.join(", ")}`);
    if (r.link.length) avisos.push(`têm link relativo para fora do planejamento, que quebra ao descer um nível (revise): ${r.link.map((f) => f.replace(PLANEJAMENTO, mover.para)).join(", ")}`);
  }
  return { cfg: novo, nova, mover, avisos };
}

/** Quem aponta para o lugar antigo: os arquivos de fora com o caminho e os do planejamento com link que sai dele. O que
 *  o Sabiá gera ou o comando já troca fica de fora. */
function citamOLugarAntigo(raiz, git) {
  const gerados = [AGENTES_JSON, SABIA_MD, ".sabia/instalacao.json", ORIENTACAO], pastas = [".agents/", ".kiro/agents/", ".opencode/agents/", ".sabia/toolkits/"];
  const lista = (r) => r.texto.split("\0").filter(Boolean);
  const caminho = lista(git("grep", "-z", "-l", "-I", "-F", `${PLANEJAMENTO}/`)).filter((f) => !gerados.includes(f) && !pastas.some((p) => f.startsWith(p)));
  const link = lista(git("ls-files", "-z", "--", PLANEJAMENTO)).filter((f) => f.endsWith(".md")).filter((f) => {
    let t;
    try { t = fs.readFileSync(path.join(raiz, f), "utf8"); } catch { return false; }
    return [...t.matchAll(/\]\(<?((?:\.\.\/)+[^)\s>]*)/g)].some((m) => !path.posix.join(path.posix.dirname(f), m[1]).startsWith(`${PLANEJAMENTO}/`));
  });
  return { caminho, link };
}

/** Executa o plano: move, cria, grava o agentes.json, chama `regerar` (o sabia.md e os agentes) e põe tudo no índice.
 *  Falhou no meio → desfaz e lança. */
export function aplicarEquipe(raiz, plano, { exec, regerar }) {
  const git = gitDe(raiz, exec), p = (x) => path.join(raiz, x), { mover, nova } = plano, desfazer = [];
  const mv = (de, para) => { exige(git("mv", de, para), `git mv ${de} ${para}`); desfazer.push(() => { git("mv", para, de); }); };
  const guardar = (f) => { const antes = fs.existsSync(p(f)) ? fs.readFileSync(p(f)) : null; desfazer.push(() => { if (antes) fs.writeFileSync(p(f), antes); }); };
  try {
    if (mover) {  // por uma pasta de passagem: a sigla pode ter o nome de uma subpasta do planejamento (`atas`)
      mv(PLANEJAMENTO, PASSAGEM);
      fs.mkdirSync(p(PLANEJAMENTO));
      desfazer.push(() => fs.rmdirSync(p(PLANEJAMENTO)));
      mv(PASSAGEM, mover.para);
      // os requisitos oficiais são um só para todas as equipes: não descem com o planejamento da primeira
      const levado = `${mover.para}/${path.posix.relative(PLANEJAMENTO, OFICIAL)}`;
      if (git("ls-files", "--", levado).texto.trim()) mv(levado, OFICIAL);
    }
    desfazer.push(() => fs.rmSync(p(nova.planejamento), { recursive: true, force: true }));
    for (const d of PASTAS) fs.mkdirSync(p(`${nova.planejamento}/${d}`), { recursive: true });
    fs.writeFileSync(p(`${nova.planejamento}/backlog.md`), BACKLOG_VAZIO);
    guardar(AGENTES_JSON); guardar(SABIA_MD);
    fs.writeFileSync(p(AGENTES_JSON), JSON.stringify(plano.cfg, null, 2) + "\n");
    const r = regerar();
    const meus = TOCA.filter((f) => fs.existsSync(p(f)) && !git("check-ignore", "-q", f).ok);
    exige(git("add", "-A", "--", ...meus), "git add");
    return r;
  } catch (e) {
    git("reset", "-q", "--", nova.planejamento, AGENTES_JSON, SABIA_MD);
    for (const f of desfazer.reverse()) f();
    throw new Error(`nada foi alterado — ${e.message}`);
  }
}

/** A mensagem do commit da equipe nova. */
export const mensagemDoCommit = ({ nova, mover }) => `equipes: ${nova.sigla} entra${mover ? `; planejamento da ${mover.sigla} em ${mover.para}` : ""}`;
