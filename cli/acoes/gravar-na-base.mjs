// `sabia gravar`: o commit direto na branch base da equipe, no lugar do texto que o agente seguia. Cada pergunta à
// pessoa é uma saída com o código 2 e o comando do "sim"; o que não se resolve sozinho para com o código 3, de volta à
// branch anterior. Nunca faz stash, reset --hard, --force nem commit de merge.
//   preparar [<arquivos>]     vai para a branch base e a põe em dia com o remoto
//   commit "<msg>" <arquivos> o commit só desses caminhos (sem eles, do que já está no índice), nunca do planejamento
//                             de outra equipe; o que foge das regras do backlog (conferencia.mjs) é recusado
//   publicar                  o push (o "sim" da pessoa é chamar este comando) e a volta à branch anterior
//   voltar                    só a volta, com o commit local
import fs from "node:fs";
import path from "node:path";
import { fontesDaPasta, fontesDoGit, linhaDoProblema, problemasNovos } from "../conferencia/conferencia.mjs";
import { AGENTES_JSON, equipeDoCli, integracaoDe, lerEquipes, proximoId } from "../projeto/equipes.mjs";
import { raizDoPerfil } from "../projeto/perfil.mjs";
import { refazerMapa, sincroniaDoProjeto } from "../migracao/sincronia.mjs";
import { OFICIAL, acertarMarcas } from "../requisitos/requisitos.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { tabela } from "../projeto/tabela.mjs";

const PERGUNTA = 2, PAROU = 3;
const ESTADO = ".sabia/local/gravar.json";
const pronto = (...l) => ({ codigo: 0, texto: l.filter(Boolean).join("\n") });
const pergunta = (texto, sim, ...antes) => ({ codigo: PERGUNTA, texto: [...antes.filter(Boolean), `pergunte: ${texto}`, `com o sim: npx sabia gravar ${sim}`].join("\n") });
const parou = (texto, ...mais) => ({ codigo: PAROU, texto: [`parou: ${texto}`, ...mais.filter(Boolean)].join("\n") });

function contexto(o, exec) {
  const dir = path.resolve(o.projeto || process.cwd()), raiz = raizDoPerfil(dir);
  const git = (...a) => { const r = exec("git", ["-C", raiz, "-c", "core.quotePath=false", ...a], { env: { ...process.env, GIT_EDITOR: "true", GIT_TERMINAL_PROMPT: "0" } }); return { ok: r?.status === 0, texto: String(r?.stdout ?? "").replace(/\s+$/, ""), erro: String(r?.stderr || r?.stdout || r?.error?.message || "falhou").trim().split("\n").slice(-3).join(" ") }; };
  const eq = equipeDoCli(raiz, { equipe: o.equipe, id: o.id });
  if (!eq) throw new Error(`${AGENTES_JSON} não existe: configure o projeto pela sa-setup`);
  const f = path.join(raiz, ESTADO);
  let estado = null; try { estado = JSON.parse(lerTexto(f)); } catch { /* nada em curso */ }
  return { raiz, naWorktree: raiz !== dir, git, eq, base: eq.branch_base, remota: `origin/${eq.branch_base}`, integracao: integracaoDe(raiz), estado,
    guardar(e) { this.estado = e; if (e) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(e)); } else fs.rmSync(f, { force: true }); },
    atual: () => git("branch", "--show-current").texto };
}

const alvo = (o) => [o.equipe && `--equipe ${o.equipe}`, !o.equipe && o.id && `--id ${o.id}`].filter(Boolean).map((x) => ` ${x}`).join("");
const aspas = (a) => (/^[\w@%+=:,./~-]+$/.test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`);
const caminhoLimpo = (c) => path.posix.normalize(c.split(path.sep).join("/")).replace(/^\.\//, "").replace(/\/$/, "");
const cobre = (pedidos, f) => pedidos.some((p) => f === p || f.startsWith(`${p}/`) || (f.endsWith("/") && p.startsWith(f)));

/** A branch já publicada que saiu do remoto (o MR entrou, com "apagar a branch de origem"). Sem rede, não se sabe: false. */
function saiuDoRemoto(c, branch) {
  if (!c.git("config", "--get", `branch.${branch}.remote`).ok || c.git("config", "--get", `branch.${branch}.merge`).texto !== `refs/heads/${branch}`) return false;
  const r = c.git("ls-remote", "--heads", "origin", `refs/heads/${branch}`);
  return r.ok && !r.texto;
}

/** A volta à branch de antes; sem troca feita por aqui, nada. A que já saiu do remoto ficou para trás: a sessão segue na base. */
function voltar(c) {
  const antes = c.estado?.anterior;
  if (!antes || c.atual() === antes) { c.guardar(null); return null; }
  if (c.atual() === c.base && saiuDoRemoto(c, antes)) { c.guardar(null); return `a sessão fica na ${c.base}: a ${antes} já saiu do remoto`; }
  const r = c.git("switch", "--quiet", antes);
  if (!r.ok) return `não voltou à ${antes}: ${r.erro}`;
  c.guardar(null);
  return `de volta à ${antes}`;
}
const paraEVolta = (c, texto, ...mais) => parou(texto, ...mais, voltar(c));

/** O conflito de linhas que as duas pontas acrescentaram no mesmo lugar: ficam as duas, a do remoto primeiro. Com
 *  base no trecho (as duas mudaram o mesmo texto), devolve null: quem decide é a pessoa. Precisa do estilo diff3. */
export function juntarAcrescimos(texto) {
  const out = []; let onde = null, base = false;
  for (const l of texto.split("\n")) {
    if (/^<{7}( |$)/.test(l)) { if (onde) return null; onde = "remoto"; base = false; continue; }
    if (onde && /^\|{7}( |$)/.test(l)) { onde = "base"; base = true; continue; }
    if (onde && /^={7}\r?$/.test(l)) { if (!base) return null; onde = "local"; continue; }
    if (onde && /^>{7}( |$)/.test(l)) { onde = null; continue; }
    if (onde === "base") return null;
    out.push(l);
  }
  return onde ? null : out.join("\n");
}

/** O JSON em que a junção das duas pontas deixou de ser JSON vale como conflito: quem decide é a pessoa. */
const inteiro = (f, t) => { if (t == null || !f.endsWith(".json")) return t; try { JSON.parse(t); return t; } catch { return null; } };

/** Os commits locais para cima do remoto, sem commit de merge. Devolve null se deu, ou o motivo (e a base fica como estava). */
function rebase(c) {
  let r = c.git("-c", "merge.conflictStyle=diff3", "rebase", c.remota);
  while (!r.ok) {
    const arquivos = c.git("diff", "--name-only", "--diff-filter=U").texto.split("\n").filter(Boolean);
    if (!arquivos.length) { c.git("rebase", "--abort"); return `o rebase não fechou: ${r.erro}`; }
    const novos = arquivos.map((f) => { try { return [f, inteiro(f, juntarAcrescimos(fs.readFileSync(path.join(c.raiz, f), "utf8")))]; } catch { return [f, null]; } });
    if (novos.some(([, t]) => t == null)) { c.git("rebase", "--abort"); return `as duas pontas mudaram o mesmo trecho de ${novos.filter(([, t]) => t == null).map(([f]) => f).join(", ")}: a branch base ficou como estava, e a pessoa decide`; }
    for (const [f, t] of novos) fs.writeFileSync(path.join(c.raiz, f), t);
    c.git("add", "--", ...arquivos);
    r = c.git("-c", "merge.conflictStyle=diff3", "rebase", "--continue");
  }
  return null;
}

const contar = (c) => { const [atras, frente] = c.git("rev-list", "--left-right", "--count", `${c.remota}...HEAD`).texto.split(/\s+/).map(Number); return { atras: atras || 0, frente: frente || 0 }; };
const locais = (c) => c.git("log", "--oneline", `${c.remota}..HEAD`).texto;

/** O merge local na base: só passa o que veio da integração, e só enquanto o remoto não andou. */
function mergeRecusado(c, atras) {
  const merges = c.git("rev-list", "--merges", `${c.remota}..HEAD`).texto.split("\n").filter(Boolean);
  if (!merges.length) return null;
  const daIntegracao = (m) => c.integracao && c.git("merge-base", "--is-ancestor", `${m}^2`, `origin/${c.integracao}`).ok;
  if (merges.some((m) => !daIntegracao(m))) return `há commit de merge ainda não publicado na ${c.base}${c.integracao ? `, que não veio da ${c.integracao}` : ""}: a pessoa decide`;
  return atras ? `há um merge da ${c.integracao} ainda não publicado, e o remoto andou: refaça o merge sobre o remoto e publique antes de gravar` : null;
}

/** Põe a base em dia. → null (em dia) ou a resposta a devolver. */
function emDia(c, o, repetir) {
  if (!c.git("remote", "get-url", "origin").ok) return null;  // sem remoto, vale a branch local
  const f = c.git("fetch", "--quiet", "origin");
  if (!c.git("rev-parse", "-q", "--verify", c.remota).ok) return f.ok ? null : paraEVolta(c, `git fetch: ${f.erro}`);
  if (!f.ok) return paraEVolta(c, `git fetch: ${f.erro}`);
  const { atras, frente } = contar(c);
  if (atras && !frente) { const r = c.git("merge", "--ff-only", "--quiet", c.remota); return r.ok ? null : paraEVolta(c, `a ${c.base} não avançou até o remoto: ${r.erro}`); }
  if (!frente) return null;
  const recusa = mergeRecusado(c, atras);
  if (recusa) return paraEVolta(c, recusa, locais(c));
  if (atras) {
    if (!o.rebase) return pergunta(`a ${c.base} tem commit que só está nesta máquina, e o remoto andou. Ponho estes commits em cima do remoto (rebase)?`, `${repetir} --rebase`, locais(c));
    const erro = rebase(c);
    if (erro) return paraEVolta(c, erro, locais(c));
  }
  if (o.semPublicar) return null;
  if (!o.publicar) return pergunta(`publico na ${c.base} o que já está gravado só nesta máquina?`, `${repetir}${o.rebase ? " --rebase" : ""} --publicar`, locais(c), `(com o não: --sem-publicar, e o commit segue local)`);
  const p = c.git("push", "--quiet", "origin", `HEAD:refs/heads/${c.base}`);
  return p.ok ? null : paraEVolta(c, `git push: ${p.erro}`);
}

/** Os próximos ids de cada série, do backlog já em dia: quem cadastra usa o daqui. */
function proximos(c) {
  try {
    const ids = tabela(lerTexto(path.join(c.raiz, c.eq.planejamento, "backlog.md")), "id").map((l) => l.id);
    return `próximos ids: ${["ep", "ft", "at", "im", "bd", "in", "op", "ex"].map((s) => proximoId(ids, s, c.eq.sigla)).join(" · ")}`;
  } catch { return null; }
}

export function preparar(arquivos, o = {}, { exec } = {}) {
  const c = contexto(o, exec), pedidos = arquivos.map(caminhoLimpo), atual = c.atual();
  const repetir = ["preparar", ...arquivos.map(aspas)].join(" ") + alvo(o);
  if (c.naWorktree) return parou("na worktree da IA autopilot não se grava na branch base: anote em Em aberto do status.json o que gravaria (`cadastrar: <tipo> · <título> · origem <id>` ou a linha) e siga");
  if (!atual) return parou("o repositório está sem branch (HEAD solta, ou um rebase no meio)");
  if (atual !== c.base) {
    const outros = c.git("status", "--porcelain").texto.split("\n").filter(Boolean).map((l) => l.slice(3).split(" -> ").at(-1).replace(/^"|"$/g, "")).filter((f) => !cobre(pedidos, f));
    if (outros.length) return parou(`há alteração que não é deste fluxo na ${atual}`, ...outros.slice(0, 20), "é deste fluxo? diga o arquivo no comando: npx sabia gravar preparar <arquivos>");
    const r = c.git("switch", "--quiet", c.base);
    if (!r.ok) return parou(`a troca para a ${c.base} foi recusada: ${r.erro}`);
    c.guardar({ anterior: atual });
  }
  return emDia(c, o, `${repetir}`) ??
    pronto(`pronto: na ${c.base}, em dia${c.estado?.anterior ? ` (volta depois à ${c.estado.anterior})` : ""}`, `planejamento: ${c.eq.planejamento}`, proximos(c));
}

/** Os requisitos oficiais em que só a marca de quem está com eles mudou (o `requisitos abrir` a acerta sem commit): sem isto
 *  ficariam alterados na árvore e segurariam a próxima troca de branch. */
function marcasSoltas(c) {
  return c.git("diff", "--name-only", "--", OFICIAL).texto.split("\n").filter(Boolean)
    .filter((f) => c.git("diff", "--unified=0", "--", f).texto.split("\n").filter((l) => /^[+-](?![+-]{2} )/.test(l)).every((l) => /^[+-]em_alteracao:/.test(l)));
}

/** As linhas de um comando do git que lista arquivos, sem as vazias. */
const linhas = (r) => r.texto.split("\n").filter(Boolean);

/** O que as regras do backlog.md recusam, só do que este commit traz de novo: valem também para quem escreve nele à mão. */
function recusaDoBacklog(c) {
  const novos = problemasNovos(fontesDoGit(c.git, c.eq.planejamento, "HEAD", c.raiz), fontesDaPasta(c.raiz, c.eq.planejamento));
  return novos.length ? parou("o planejamento não segue as regras: corrija e grave de novo", ...novos.map((p) => `  ${linhaDoProblema(p)}`)) : null;
}

/** Os arquivos do planejamento de outra equipe, que se gravam na base dela. A exceção é a equipe nova, que ainda não está no git. */
function deOutraEquipe(c, arquivos) {
  const outras = lerEquipes(JSON.parse(lerTexto(path.join(c.raiz, AGENTES_JSON)))).equipes.filter((e) => e.sigla !== c.eq.sigla && c.git("cat-file", "-e", `HEAD:${e.planejamento}/backlog.md`).ok);
  // o planejamento desta equipe pode ficar dentro do da outra
  const desta = (e, f) => c.eq.planejamento.startsWith(`${e.planejamento}/`) && cobre([c.eq.planejamento], f);
  return arquivos.filter((f) => !cobre([OFICIAL], f) && outras.some((e) => cobre([e.planejamento], f) && !desta(e, f)));
}

/** O que o `sabia requisitos` mudou no oficial e não veio na lista: fica fora do commit, e quem grava precisa saber. */
const oficialForaDaLista = (c, pedidos) => linhas(c.git("status", "--porcelain", "--untracked-files=all", "--no-renames", "--", OFICIAL)).map((l) => l.slice(3).replace(/^"|"$/g, "")).filter((f) => !cobre(pedidos, f));

/** O que o próprio Sabiá acerta e vai no mesmo commit → { mapa, arquivos }. Na migração, o mapa, que é calculado dos outros
 *  arquivos; e a marca de quem está com cada requisito, que segue o backlog. */
function acertosDoSabia(c, mudaPlanejamento) {
  const mapa = mudaPlanejamento ? refazerMapa(c.raiz, c.eq.planejamento, { hoje: new Date().toISOString().slice(0, 10), equipe: c.eq.sigla }) : null;
  return { mapa, arquivos: [...(mapa ? [mapa] : []), ...acertarMarcas(c.raiz, `${c.eq.sigla}-ft-0`), ...marcasSoltas(c)] };
}

/** A resposta do commit feito: o que entrou, o que ficou fora e o próximo comando. */
function depoisDoCommit(c, o, { vai, mapa, fora }) {
  const feito = [
    c.git("show", "--stat", "--format=%h %s", "HEAD").texto,
    mapa && "o mapa da migração foi refeito e entrou neste commit",
    vai.some((f) => cobre([c.eq.planejamento], f)) && foraDeSincronia(c),
    fora.length && `ficou fora deste commit, no requisito oficial: ${fora.join(", ")} — se foi este fluxo que mudou, grave também`,
  ].filter(Boolean).join("\n");
  if (!c.git("remote", "get-url", "origin").ok) return pronto(feito, "gravado (o projeto não tem remoto)", voltarSePode(c, o));
  // o "sim" que a pessoa deu no fluxo cobre a troca, o commit e o push (commit-na-branch-base): aqui não se pergunta de novo
  return pronto(feito, `publique, pelo sim já dado no fluxo: npx sabia gravar publicar${alvo(o)}${o.ficar ? " --ficar" : ""}`,
    o.ficar ? "(só se a pessoa pediu para não publicar: pare aqui, e o commit fica local)" : `(só se a pessoa pediu para não publicar: npx sabia gravar voltar${alvo(o)}, e o commit fica local)`);
}

export function commit(mensagem, arquivos, o = {}, { exec } = {}) {
  // sem os arquivos, vale o que já está no índice
  const c = contexto(o, exec), doIndice = !arquivos.length, pedidos = doIndice ? linhas(c.git("diff", "--cached", "--name-only", "--no-renames")) : arquivos.map(caminhoLimpo);
  if (!mensagem || !pedidos.length) throw new Error('diga a mensagem e os arquivos: sabia gravar commit "<mensagem>" <arquivos>');
  if (c.naWorktree) return parou("na worktree da IA autopilot não se grava na branch base: anote em Em aberto do status.json");
  if (c.atual() !== c.base) return parou(`a sessão está na ${c.atual() || "HEAD solta"}, não na ${c.base}: rode antes npx sabia gravar preparar`);
  if (pedidos.some((p) => p === "." || p.startsWith("..") || path.isAbsolute(p))) throw new Error("diga cada arquivo do fluxo, com o caminho a partir da raiz do projeto (nunca a pasta toda)");

  const mudaPlanejamento = pedidos.some((p) => cobre([c.eq.planejamento], p)), recusa = mudaPlanejamento ? recusaDoBacklog(c) : null;
  if (recusa) return recusa;
  const { mapa, arquivos: acertados } = acertosDoSabia(c, mudaPlanejamento);
  for (const f of acertados) if (!cobre(pedidos, f)) { pedidos.push(f); if (doIndice) c.git("add", "--", f); }
  const fora = oficialForaDaLista(c, pedidos), add = doIndice ? { ok: true } : c.git("add", "-A", "--", ...pedidos);
  if (!add.ok) return parou(`git add: ${add.erro}`);

  const vai = linhas(c.git("diff", "--cached", "--name-only", "--no-renames", "--", ...pedidos)), alheio = deOutraEquipe(c, vai);
  if (alheio.length) { c.git("reset", "--quiet", "--", ...alheio); return parou("arquivo do planejamento de outra equipe, que se grava na base dela, por um pedido próprio", ...alheio); }
  if (!vai.length) return pronto("nada a gravar: esses arquivos já estão no git como estão", voltarSePode(c, o));
  const r = c.git("commit", "--quiet", "-m", mensagem, "--only", "--", ...vai);
  return r.ok ? depoisDoCommit(c, o, { vai, mapa, fora }) : parou(`git commit: ${r.erro}`);
}
/** O que esta gravação deixou para acertar entre os arquivos da migração. É aviso: nada para por causa dele. */
function foraDeSincronia(c) {
  let s = null; try { s = sincroniaDoProjeto({ projeto: c.raiz, equipe: c.eq.sigla }); } catch { return null; }
  return s?.pontos.length ? [`! fora de sincronia na ${s.tipo}, diga à pessoa:`, ...s.pontos.slice(0, 5).map((p) => `  ${p.texto} → ${p.acertar}`), s.pontos.length > 5 && "  o resto: npx sabia reversa sincronia"].filter(Boolean).join("\n") : null;
}
const voltarSePode = (c, o) => (o.ficar ? null : voltar(c));

export function publicar(o = {}, { exec } = {}) {
  const c = contexto(o, exec);
  if (c.atual() !== c.base) return parou(`a sessão está na ${c.atual() || "HEAD solta"}, não na ${c.base}`);
  if (c.git("rev-parse", "-q", "--verify", c.remota).ok && !contar(c).frente) return parou(`nada a publicar: a ${c.base} não tem commit novo; o que mudou se grava antes com npx sabia gravar commit`);
  let emCima = false;
  const push = () => c.git("push", "--quiet", "origin", `HEAD:refs/heads/${c.base}`);
  const feito = () => pronto(`publicado na ${c.base}${emCima ? " (o remoto tinha andado: o commit foi posto em cima dele)" : ""}`, o.ficar ? null : voltar(c));
  let r = push();
  if (r.ok) return feito();
  c.git("fetch", "--quiet", "origin");
  const { atras } = contar(c);
  if (!atras) return paraEVolta(c, `o push falhou, e o commit ficou só nesta máquina: ${r.erro}`);
  const recusa = mergeRecusado(c, atras);
  if (recusa) return paraEVolta(c, recusa);
  // o remoto andou no meio: o sim de publicar já vale; o rebase é só dos commits desta gravação e, no conflito, se desfaz
  const erro = rebase(c);
  if (erro) return paraEVolta(c, erro, locais(c));
  emCima = true;
  const repetidos = idsRepetidos(c);
  if (repetidos.length) return parou(`o id ${repetidos.join(", ")} já foi usado por outro commit: renumere o seu (o arquivo e as referências), grave com npx sabia gravar commit e publique`, proximos(c));
  r = push();
  return r.ok ? feito() : paraEVolta(c, `o push foi recusado de novo, e o commit ficou só nesta máquina: ${r.erro}`);
}

/** Depois do rebase, a linha nova pode ter o id que outra pessoa usou. */
function idsRepetidos(c) {
  try { const ids = tabela(lerTexto(path.join(c.raiz, c.eq.planejamento, "backlog.md")), "id").map((l) => l.id.toLowerCase()); return [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))]; } catch { return []; }
}

export function voltarDaBase(o = {}, { exec } = {}) {
  const c = contexto(o, exec);
  return pronto(voltar(c) ?? "a sessão já está na branch de antes");
}

export const COMANDOS_GRAVAR = {
  preparar: (p, o, x) => preparar(p, o, x),
  commit: ([m, ...a], o, x) => commit(m, a, o, x),
  publicar: (_, o, x) => publicar(o, x),
  voltar: (_, o, x) => voltarDaBase(o, x),
};
